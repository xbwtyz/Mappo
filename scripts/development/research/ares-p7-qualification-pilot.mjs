// Staged detached qualification. Ordinary wrappers and review/main CI always run unfiltered.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawnSync,execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {qualificationPlan,verifyCompactEvidence,UNIVERSE,TREASURY_UNIVERSE} from './ares-p7-qualification.mjs';
export const SHARDS=16;
export const STAGES=Object.freeze(['scout','vanguard','grand']);
// Exactly one explicit marker is allowed; the original all-cohort pilot remains reproducible.
export function requestedStages(message){
 const markers=String(message).toLowerCase().match(/\[ares-qualification-(?:pilot|scout|vanguard|grand|treasury)\]/g)??[];
 assert.equal(markers.length,1,'Expected exactly one explicit ARES qualification marker');
 const stage=markers[0].slice('[ares-qualification-'.length,-1);
 return stage==='pilot'?[...STAGES]:stage==='treasury'?['grand','treasury']:[stage];
}
function exactStages(){
 return requestedStages(execFileSync('git',['log','-1','--format=%B'],{encoding:'utf8'}));
}
function validateStages(stages){
 assert.ok(Array.isArray(stages)&&(stages.length===1&&STAGES.includes(stages[0])||
   JSON.stringify(stages)===JSON.stringify(STAGES)||JSON.stringify(stages)===JSON.stringify(['grand','treasury'])),'Invalid qualification stages');
}
const TARGET='p7:fresh:p6-linear-03:16000000';
export const pilotPlan=stage=>qualificationPlan(stage,stage==='vanguard'?[TARGET]:[],4);
export function assigned(plan,shard){
 assert.ok(Number.isSafeInteger(shard)&&shard>=1&&shard<=SHARDS);
 const universe=plan.stage==='treasury'?TREASURY_UNIVERSE:UNIVERSE;
 return plan.selected.filter(k=>universe.indexOf(k)%SHARDS===shard-1);
}
const types=['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS','P7_GRAND_SCHEMA11'];
const key=r=>r.id+':'+r.trialWork;
export const caseName=k=>{const p=k.lastIndexOf(':');return 'Schema 11 CD-4/CD-5 physical scheduling '+k.slice(p+1)+' '+k.slice(0,p);};
export function verifyShard(report,identity,stage,shard){
 const plan=pilotPlan(stage),selected=assigned(plan,shard);
 for(const k of ['head','run','attempt'])assert.equal(report[k],identity[k]);
 assert.equal(report.stage,stage);assert.equal(report.shard,shard);
 assert.deepEqual(report.selected,selected);
 assert.equal(report.exitCode,0);
 assert.ok(Array.isArray(report.native));
 assert.deepEqual(report.native.map(r=>r.name).sort(),selected.map(caseName).sort(),'Native pass inventory differs');
 assert.ok(report.native.every(r=>r.type==='test:pass'&&!r.skip&&!r.todo));
 assert.deepEqual(Object.keys(report.records).sort(),[...types].sort());
 for(const t of types){
  assert.ok(Array.isArray(report.records[t]));
  assert.deepEqual(report.records[t].map(key).sort(),selected,'Evidence inventory differs: '+t);
 }
 assert.equal(report.detail,selected.length);assert.equal(report.truncatedDetail,0);
 return report;
}
export function verifyPilot(reports,identity,stages=STAGES){
 validateStages(stages);
 assert.equal(reports.length,SHARDS*stages.length);
 const summaries=[];
 for(const stage of stages){
  const rows=reports.filter(r=>r.stage===stage);
  assert.equal(rows.length,SHARDS);
  for(let shard=1;shard<=SHARDS;shard++){
   const found=rows.filter(r=>r.shard===shard);
   assert.equal(found.length,1);verifyShard(found[0],identity,stage,shard);
  }
  const plan=pilotPlan(stage);
  summaries.push(verifyCompactEvidence(plan,{...identity,jobs:rows.map(r=>({id:r.shard,records:r.records,detail:r.detail,truncatedDetail:r.truncatedDetail}))},identity));
 }
 // All stages are independently executed, not reused or inferred from Grand.
 return summaries;
}
function identity(){
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 assert.equal(head,process.env.GITHUB_SHA);assert.match(head,/^[a-f0-9]{40}$/);
 const run=Number(process.env.GITHUB_RUN_ID),attempt=Number(process.env.GITHUB_RUN_ATTEMPT);
 assert.ok(Number.isSafeInteger(run)&&run>0&&Number.isSafeInteger(attempt)&&attempt>0);
 return {head,run,attempt};
}
function runShard(shard){
 const id=identity();const dir=resolve('artifacts/ares-qualification');mkdirSync(dir,{recursive:true});
 for(const stage of exactStages()){
  const selected=assigned(pilotPlan(stage),shard);
  const prefix=resolve(dir,stage+'-'+shard);
  const records=Object.fromEntries(types.map(t=>[t,[]]));
  let native=[];
  if(selected.length){
   const raw=prefix+'.records.ndjson',nativePath=prefix+'.native.ndjson';
   const result=spawnSync(process.execPath,['--test','--test-reporter=./scripts/development/research/ares-p7-qualification-native-reporter.mjs','--test-reporter-destination='+nativePath,'scripts/development/research/ares-p7-qualification-driver.mjs'],{stdio:'inherit',env:{...process.env,ARES_PILOT_STAGE:stage,ARES_PILOT_SHARD:String(shard),ARES_PILOT_RECORDS:raw}});
   // Read native failure evidence before asserting exit. Preserve raw files
   // for failure-only artifact upload; never accept a failing process.
   if(existsSync(nativePath)){
    native=readFileSync(nativePath,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
    for(const e of native.filter(r=>r.type==='test:fail'))console.error('ARES_NATIVE_FAILURE '+JSON.stringify({stage,shard,...e}));
   }
   if(result.error)throw result.error;
   assert.equal(result.status,0,'Native test failure '+stage+' shard '+shard);assert.equal(result.signal,null);
   for(const line of readFileSync(raw,'utf8').trim().split('\n')){
    const r=JSON.parse(line);assert.ok(types.includes(r.type));records[r.type].push(r.record);
   }
   assert.ok(existsSync(nativePath),'Missing native evidence');
  }
  const report={...id,stage,shard,selected,exitCode:0,native,records,detail:records.P7_GRAND_SCHEMA11.length,truncatedDetail:0};
  verifyShard(report,id,stage,shard);
  writeFileSync(prefix+'.json',JSON.stringify(report)+'\n');
  console.log('ARES_PILOT_SHARD '+JSON.stringify({stage,shard,executed:native.length}));
 }
}
function aggregate(directory){
 const id=identity();
 const reports=readdirSync(directory).filter(f=>/^(scout|vanguard|grand|treasury)-\d+\.json$/.test(f)).map(f=>JSON.parse(readFileSync(resolve(directory,f),'utf8')));
 const summary=verifyPilot(reports,id,exactStages());
 mkdirSync('artifacts/ares-qualification',{recursive:true});
 writeFileSync('artifacts/ares-qualification/qualified.json',JSON.stringify({...id,summary,reports})+'\n');
 console.log('ARES_PILOT_QUALIFICATION '+JSON.stringify({...id,summary}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='shard')runShard(Number(process.argv[3]));
 else if(process.argv[2]==='aggregate')aggregate(process.argv[3]);
 else throw Error('Expected qualification pilot mode');
}


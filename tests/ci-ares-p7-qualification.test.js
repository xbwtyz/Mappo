import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOCKS,UNIVERSE,qualificationPlan,verifyTournamentEvidence,verifyCompactEvidence} from '../scripts/development/research/ares-p7-qualification.mjs';
const archive=JSON.parse(readFileSync(new URL('../docs/research/evidence/p7-deregulation-d01-46331906404-compact.json',import.meta.url),'utf8'));
const identity={head:'443798a2e7dca8ad85407062252197672bb2b4e2',run:46331906404,attempt:1};
const grand=qualificationPlan('grand');
test('shadow cohorts are exact, deterministic, and preserve all locked cases in Vanguard',()=>{
 assert.equal(UNIVERSE.length,200);assert.equal(LOCKS.length,57);
 const scout=qualificationPlan('scout');assert.equal(scout.selected.length,8);assert.equal(scout.locks.length,4);
 const target=UNIVERSE.find(k=>!LOCKS.includes(k)&&!scout.selected.includes(k));
 const v=qualificationPlan('vanguard',[target]);assert.equal(v.selected.length,62);assert.deepEqual(v.locks,LOCKS);
 assert.equal(grand.selected.length,200);assert.deepEqual(grand.locks,LOCKS);
 for(const args of [['vanguard'],['scout',['bogus']],['vanguard',[target,target]],['vanguard',[LOCKS[0]]],['grand',[target]],['unknown']])assert.throws(()=>qualificationPlan(...args));
});
test('real D-01 exact-run evidence satisfies shadow grand verification',()=>{
 assert.deepEqual(verifyTournamentEvidence(grand,archive,identity),{stage:'grand',selected:200,executed:200,locks:57,wins:57,detail:196,truncatedDetail:4});
 const wins=archive.jobs.flatMap(j=>j.records.P7_GRAND_SCORE).filter(r=>r.landVerified).map(r=>r.id+':'+r.trialWork).sort();
 assert.deepEqual(wins,LOCKS);
});
test('shadow verification refuses missing, duplicate, stale, altered and regressed evidence',()=>{
 const scoreJob=a=>a.jobs.find(j=>j.records.P7_GRAND_SCORE.length);
 for(const mutate of [
 a=>a.head='a'.repeat(40),a=>a.attempt=2,a=>a.jobs.push(a.jobs[0]),
 a=>scoreJob(a).records.P7_GRAND_SCORE.pop(),
 a=>scoreJob(a).records.P7_CD_CENSUS.pop(),
 a=>scoreJob(a).records.P7_RL_CENSUS.push(scoreJob(a).records.P7_RL_CENSUS[0]),
 a=>scoreJob(a).records.P7_GRAND_SCORE[0].configVersion=2,
 a=>scoreJob(a).detail++,
 a=>{const r=a.jobs.flatMap(j=>j.records.P7_GRAND_SCORE).find(r=>r.landVerified);r.landVerified=false;r.status='refused';},
 a=>{const c=a.jobs.find(j=>j.records.FOCUSED_COMPLETENESS.length).records.FOCUSED_COMPLETENESS[0];c.files=c.files.filter(f=>f.file!=='tests/ares-p7-grand-schema11-linear-1.test.js');}
 ]){
  const bad=structuredClone(archive);mutate(bad);assert.throws(()=>verifyTournamentEvidence(grand,bad,identity));
 }
 const bad={...grand,selected:grand.selected.slice(1)};assert.throws(()=>verifyTournamentEvidence(bad,archive,identity));
});

import {assigned,pilotPlan,SHARDS,STAGES,caseName,verifyShard,verifyPilot,requestedStages} from '../scripts/development/research/ares-p7-qualification-pilot.mjs';
test('pilot partitions every matched stage exactly once and preserves 60 Vanguard locks',()=>{
 for(const stage of STAGES){
  const p=pilotPlan(stage),parts=Array.from({length:SHARDS},(_,i)=>assigned(p,i+1)).flat();
  assert.deepEqual(parts.sort(),p.selected);assert.equal(new Set(parts).size,p.selected.length);
 }
 assert.equal(pilotPlan('vanguard').locks.length,60);
 assert.equal(pilotPlan('scout').selected.length,8);assert.equal(pilotPlan('vanguard').selected.length,65);
});
test('pilot rejects skipped native tests, missing evidence and stale shard identity',()=>{
 const stage='scout',shard=Array.from({length:SHARDS},(_,i)=>i+1).find(i=>assigned(pilotPlan(stage),i).length);
 const selected=assigned(pilotPlan(stage),shard);
 const records=Object.fromEntries(['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS','P7_GRAND_SCHEMA11'].map(t=>[t,selected.map(k=>({id:k.slice(0,k.lastIndexOf(':')),trialWork:Number(k.slice(k.lastIndexOf(':')+1))}))]));
 const report={...identity,stage,shard,selected,exitCode:0,native:selected.map(k=>({type:'test:pass',name:caseName(k),skip:false,todo:false})),records,detail:selected.length,truncatedDetail:0};
 verifyShard(report,identity,stage,shard);
 for(const mutate of [x=>x.native.pop(),x=>x.native[0].skip=true,x=>x.records.P7_GRAND_SCORE.pop(),x=>x.attempt++,x=>x.shard++,x=>x.selected.pop(),x=>x.truncatedDetail++]){const b=structuredClone(report);mutate(b);assert.throws(()=>verifyShard(b,identity,stage,shard));}
});

test('explicit qualification markers select only their exact stage and reject ambiguity',()=>{
 assert.deepEqual(requestedStages('baseline [ares-qualification-pilot]'),STAGES);
 for(const stage of STAGES)assert.deepEqual(requestedStages('batch [ares-qualification-'+stage+']'),[stage]);
 for(const message of ['', '[ares-qualification-unknown]', '[ares-qualification-scout] [ares-qualification-grand]', '[ares-qualification-scout] [ares-qualification-scout]'])assert.throws(()=>requestedStages(message));
});
test('staged aggregation requires every exact requested shard and rejects mixed or incomplete cohorts',()=>{
 const stage='scout',p=pilotPlan(stage);
 const source=Object.fromEntries(['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS'].map(t=>[t,new Map(archive.jobs.flatMap(j=>j.records[t]).map(r=>[r.id+':'+r.trialWork,r]))]));
 const reports=Array.from({length:SHARDS},(_,i)=>{
  const shard=i+1,selected=assigned(p,shard);
  const records=Object.fromEntries(Object.entries(source).map(([t,rows])=>[t,selected.map(k=>rows.get(k))]));
  records.P7_GRAND_SCHEMA11=selected.map(k=>({id:k.slice(0,k.lastIndexOf(':')),trialWork:Number(k.slice(k.lastIndexOf(':')+1))}));
  return {...identity,stage,shard,selected,exitCode:0,native:selected.map(k=>({type:'test:pass',name:caseName(k),skip:false,todo:false})),records,detail:selected.length,truncatedDetail:0};
 });
 assert.deepEqual(verifyPilot(reports,identity,[stage]),[{stage,selected:8,executed:8,locks:4,wins:4,detail:8,truncatedDetail:0}]);
 assert.throws(()=>verifyPilot(reports,identity));
 assert.throws(()=>verifyPilot(reports,identity,['grand']));
 assert.throws(()=>verifyPilot(reports.slice(1),identity,[stage]));
 assert.throws(()=>verifyPilot([...reports.slice(1),reports[1]],identity,[stage]));
 assert.throws(()=>verifyPilot(reports,identity,[]));
 assert.throws(()=>verifyPilot(reports,identity,['scout','grand']));
});

import nativeReporter from '../scripts/development/research/ares-p7-qualification-native-reporter.mjs';
test('native reporter retains failed case and wrapper assertions while excluding wrapper passes',async()=>{
 const name=caseName(UNIVERSE[0]);
 const error=new Error('native wrapper',{cause:new Error('specific failed assertion')});
 const events=[{type:'test:pass',data:{name:'file-wrapper'}},{type:'test:pass',data:{name}},{type:'test:fail',data:{name,details:{error}}},{type:'test:fail',data:{name:'file-wrapper',details:{error}}}];
 const rows=[];for await(const line of nativeReporter(events))rows.push(JSON.parse(line));
 assert.equal(rows.length,3);assert.equal(rows[0].type,'test:pass');assert.equal(rows[1].error.cause.message,'specific failed assertion');assert.equal(rows[2].name,'file-wrapper');
 assert.equal(rows[2].type,'test:fail');
});

test('D-06 treasury marker preserves the matched grand and adds an exact independent 300-case cohort',()=>{
 assert.deepEqual(requestedStages('[ares-qualification-treasury]'),['grand','treasury']);
 assert.throws(()=>requestedStages('[ares-qualification-treasury] [ares-qualification-grand]'));
 const matched=pilotPlan('grand'),expanded=pilotPlan('treasury');
 assert.equal(matched.selected.length,200);assert.equal(matched.locks.length,60);
 assert.ok(matched.locks.includes('p7:fresh:p6-linear-13:16000000'));
 assert.ok(matched.locks.includes('p7:fresh:p6-planned-04:16000000'));
 assert.equal(expanded.selected.length,300);assert.equal(expanded.locks.length,195);
 assert.equal(qualificationPlan('treasury',[],5).locks.length,181);
 assert.equal(qualificationPlan('grand',[],5).locks.length,59);
 assert.ok(matched.locks.includes('p7:fresh:p6-planned-22:8000000'));
 assert.equal(qualificationPlan('treasury',[],4).locks.length,178);
 assert.equal(qualificationPlan('treasury',[],3).locks.length,177);
 assert.ok(expanded.locks.includes('p7:fresh:p6-radial-21:128000000'));
 assert.equal(qualificationPlan('treasury',[],2).locks.length,0);
 const all=Array.from({length:SHARDS},(_,i)=>assigned(expanded,i+1)).flat();
 assert.deepEqual(all.sort(),expanded.selected);assert.equal(new Set(all).size,300);
 for(const tier of [32000000,64000000,128000000])assert.equal(all.filter(k=>k.endsWith(':'+tier)).length,100);
 assert.ok(expanded.selected.every(k=>!matched.selected.includes(k)));
});

test('Spatial version 6 retains historical oracles and rejects loss of the new Organic-18 tier win',()=>{
 const p=pilotPlan('treasury'),locked='p7:fresh:p6-organic-18:64000000';
 assert.equal(p.version,6);assert.equal(qualificationPlan('treasury',[],5).locks.includes(locked),false);
 assert.ok(qualificationPlan('treasury',[],5).locks.includes('p7:fresh:p6-linear-06:128000000'));
 assert.ok(qualificationPlan('treasury',[],4).locks.includes('p7:fresh:p6-radial-21:128000000'));
 const records=Object.fromEntries(['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS'].map(t=>[t,p.selected.map(k=>({id:k.slice(0,k.lastIndexOf(':')),trialWork:Number(k.slice(k.lastIndexOf(':')+1)),configVersion:1,source:'a'.repeat(64),landVerified:p.locks.includes(k),status:p.locks.includes(k)?'verified-detached-structural-city':'refused'}))]));
 const evidence={...identity,jobs:[{id:1,records,detail:300,truncatedDetail:0}]};
 assert.equal(verifyCompactEvidence(p,evidence,identity).wins,195);
 const r=records.P7_GRAND_SCORE.find(r=>r.id+':'+r.trialWork===locked);r.landVerified=false;r.status='refused';
 assert.throws(()=>verifyCompactEvidence(p,evidence,identity),/Locked victory lost/);
});


test('Spatial version 6 rejects loss of the additional matched Planned-22 win',()=>{
 const p=pilotPlan('grand'),locked='p7:fresh:p6-planned-22:8000000';
 const records=Object.fromEntries(['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS'].map(t=>[t,p.selected.map(k=>({id:k.slice(0,k.lastIndexOf(':')),trialWork:Number(k.slice(k.lastIndexOf(':')+1)),configVersion:1,source:'a'.repeat(64),landVerified:p.locks.includes(k),status:p.locks.includes(k)?'verified-detached-structural-city':'refused'}))]));
 const evidence={...identity,jobs:[{id:1,records,detail:200,truncatedDetail:0}]};
 assert.equal(verifyCompactEvidence(p,evidence,identity).wins,60);
 const lost=records.P7_GRAND_SCORE.find(r=>r.id+':'+r.trialWork===locked);lost.landVerified=false;lost.status='refused';
 assert.throws(()=>verifyCompactEvidence(p,evidence,identity),/Locked victory lost/);
});

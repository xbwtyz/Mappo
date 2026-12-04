// Owner-dispatched exploration only. Not part of ordinary Node test inventory.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,renameSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {assignment,seedFor,presetFor} from './royal-inquisition-plan.mjs';
import {verifyRequestedGeometry} from './royal-inquisition-witness.mjs';
import {runSensitivity,isDetected} from './royal-inquisition-mutation.mjs';
import {mutants} from './royal-inquisition-mutants.mjs';
import {runUrban,urbanTrials} from './royal-inquisition-urban.mjs';

const profiles={focused:[4,12],standard:[12,24],deep:[24,36]};
const profile=process.env.MAPPO_INQUISITION_PROFILE;
if(!Object.hasOwn(profiles,profile))throw Error('Explicit bounded investigation profile required');
const [,steps]=profiles[profile],dir='artifacts/royal-inquisition',lane=assignment(profile,'engine',process.env.MAPPO_INQUISITION_LANE),count=lane.cases.length;
mkdirSync(dir,{recursive:true});
const families=['translate','rotate','scale-uniform','scale-independent'],presets=['small','medium','large'];
const report={version:2,source:process.env.GITHUB_SHA??null,profile,lane:lane.lane,assignedCases:lane.cases,plannedScenarios:count,randomStepsPerScenario:steps,chainStepsPerScenario:steps/2,cases:[],failures:[],work:[],urban:[],coverage:{reversible:{},chain:{},network:{},presets:{}},refusals:[]};
const bump=(bucket,key,field='attempted')=>{const r=report.coverage[bucket][key]??={attempted:0,accepted:0,refused:0};r[field]++;};
const family=q=>q.operation==='group-translate'?'translate':q.operation==='rotate'?'rotate':Object.hasOwn(q,'factorX')?'scale-independent':'scale-uniform';
function atomicJson(name,value){const path=dir+'/'+name;writeFileSync(path+'.tmp',JSON.stringify(value,null,2)+'\n');renameSync(path+'.tmp',path);}
const save=()=>atomicJson('engine-report.json',report);
let active=null;
function progress(phase,intent=null){atomicJson('engine-progress.json',{source:report.source,profile,planned:count,completed:report.cases.length,active,phase,intent});}
save();progress('starting');
// Preserve exact accepted state for a bounded sample of distinct refusals.
// Every refusal remains in the report, even when the screenshot cap is hit.
const refusalEvidence=new Map();
function captureErrorArchive(h,name){
 try{writeFileSync(dir+'/'+name,h.save());return {archive:name};}
 catch(error){return {archiveError:String(error.message).slice(0,1000)};}
}
const project=h=>h.view().document.project,bytes=p=>nwCanonicalWorldBytes(p);
const eq=(a,b)=>assert.deepEqual(bytes(a),bytes(b));
const record=(p,id)=>p.world.entities.find(e=>e.id===id);
const sameExisting=(before,after,ids)=>{const selected=new Set(ids);for(const e of before.world.entities)if(!selected.has(e.id))assert.deepEqual(record(after,e.id),e);assert.deepEqual(after.world.relations,before.world.relations);assert.deepEqual(after.world.policies,before.world.policies);};
// Use the full unsigned state, not the highly correlated low bits. A shuffled
// deck enforces exactly equal counts in every complete four-trial block.
function random(seed){let state=seed>>>0;return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};}
function deck(length,rng){const out=[];while(out.length<length){const batch=[0,1,2,3];for(let i=batch.length-1;i>0;i--){const j=rng(i+1);[batch[i],batch[j]]=[batch[j],batch[i]];}out.push(...batch);}return out.slice(0,length);}
const pick=(a,rng)=>a[rng(a.length)];
function intent(op,ids,pivot,rng,{chain=false,offset={x:0,y:0}}={}){
 if(op===0){
  const axis=rng(2)?'x':'y',max=chain?250:250,amount=pick([.1,1,12,48,250],rng),sign=rng(2)?1:-1;
  let delta=amount*sign;
  if(chain&&Math.abs(offset[axis]+delta)>max)delta=-delta;
  return {operation:'group-translate',targetIds:ids,dx:axis==='x'?delta:0,dy:axis==='y'?delta:0};
 }
 if(op===1)return {operation:'rotate',targetIds:ids,angleDegrees:pick([15,37,90,-45,179,-179],rng),pivot:{...pivot}};
 if(op===2)return {operation:'scale',mode:'group',targetIds:ids,factor:pick(chain?[.95,1.05]:[.5,1.25,2],rng),pivot:{...pivot}};
 return {operation:'scale',mode:'group',targetIds:ids,factorX:pick(chain?[.95,1.05]:[.5,2],rng),factorY:pick(chain?[.95,1.05]:[.5,2],rng),pivot:{...pivot}};
}
function apply(h,review){return h.applyMove(review,review.effects.map(e=>e.id));}
function create(h,q){const r=h.previewLand(q);apply(h,r);return r.effects.find(e=>['building','parcel','region','settlement'].includes(e.kind)&&e.action==='create').id;}
function preview(h,q){
 if(q.operation==='group-translate')return h.previewGroup(q,false,true);
 if(q.operation==='rotate')return h.previewRotation(q,false);
 if(q.operation==='scale')return h.previewScale(q);
 if(q.operation==='translate')return h.previewMove({targetId:q.targetId,dx:q.dx,dy:q.dy});
 throw Error('Unknown exploratory operation');
}
function transaction(h,q,trace,ids,phase='fixed',prepared=null){
 const before=h.view(),start=prepared?.start??performance.now();
 if(!prepared){progress(phase,q);trace.push({phase,attempt:q});}
 const r=prepared?.review??preview(h,q);
 assert.equal(h.view(),before,'review mutated accepted state');
 assert.deepEqual(r.effects.map(e=>e.id).sort(),[...ids].sort(),'unselected effect');
 const result=apply(h,r),after=result.document.project;
 assert.equal(result.revision,before.revision+1);
 sameExisting(before.document.project,after,ids);
 assert.deepEqual(after.world.allocation,before.document.project.world.allocation);
 verifyRequestedGeometry(before.document.project,after,q,ids);
 nwValidateRelationships(after,nwCreateStructureMeter());
 const work=h.attemptWork();assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
 const row={phase,operation:q.operation,family:family(q),independentWitness:true,review:work.review.spent,apply:work.apply.spent,elapsedMs:Math.round(performance.now()-start)};
 report.work.push(row);trace.push({q,...row});return result;
}
function refuse(h,fn,expected){
 const before=h.view(),history=h.history();
 assert.throws(fn,e=>e?.diagnostic?.code===expected,'expected '+expected);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
}
// Network checks permit only reviewed effects; independently inspect all
// unaffected entity/relation records and the published relationship graph.
function network(h,q,trace,reviewer=()=>h.previewRoad(q)){
 const before=h.view(),start=performance.now(),key=q.operation;progress('network',q);trace.push({phase:'network',attempt:q});bump('network',key);
 const r=reviewer();assert.equal(h.view(),before);
 const affected=new Set(r.effects.map(e=>e.id)),result=apply(h,r),after=result.document.project;
 assert.equal(result.revision,before.revision+1);
 for(const list of ['entities','relations']){
  const old=before.document.project.world[list],now=after.world[list];
  for(const e of old)if(!affected.has(e.id))assert.deepEqual(now.find(x=>x.id===e.id),e);
  for(const e of now)if(!old.some(x=>x.id===e.id))assert(affected.has(e.id),'undeclared creation');
 }
 assert.deepEqual(after.world.policies,before.document.project.world.policies);
 nwValidateRelationships(after,nwCreateStructureMeter());
 const work=h.attemptWork();assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
 const row={phase:'network',operation:key,review:work.review.spent,apply:work.apply.spent,elapsedMs:Math.round(performance.now()-start)};
 report.work.push(row);trace.push({q,...row});bump('network',key,'accepted');return r;
}
for(const i of lane.cases){
 const seed=seedFor(i),rng=random(seed),trace=[],preset=presetFor(i),row={case:i,seed,preset,steps,trace};
 bump('presets',preset);active={case:i,seed,preset};progress('fixture');
 let h,fixture;
 try{
  runUrban({seed,preset,caseId:i,capture:captureErrorArchive,progress,onRow:row=>{report.urban.push(row);save();}});
  h=nwCreateEditorHost();h.generate({preset,seed,name:'Royal Inquisition '+seed});
  const bounds={minX:1000,minY:1000,maxX:1010,maxY:1010};
  const building=create(h,{operation:'building-create',...bounds,height:3});
  const parcel=create(h,{operation:'create',minX:1020,minY:1000,maxX:1030,maxY:1010});
  const region=create(h,{operation:'container-create',containerKind:'region',minX:990,minY:990,maxX:1050,maxY:1050});
  const settlement=create(h,{operation:'container-create',containerKind:'settlement',minX:980,minY:980,maxX:1060,maxY:1060});
  const ids=[building,parcel,region,settlement],pivot={x:1020,y:1020};
  fixture=h.save();const initial=project(h);
  // Equivalent net displacement via one step versus two, on integer coordinates.
  const other=nwCreateEditorHost();other.open(fixture);
  const move=(dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
  transaction(h,move(8,6),trace,ids);transaction(other,move(3,2),trace,ids);transaction(other,move(5,4),trace,ids);
  eq(project(h),project(other));
  transaction(h,move(-8,-6),trace,ids);eq(project(h),initial);
  // Four quarter turns are a full circle, no geometric drift.
  for(let n=0;n<4;n++)transaction(h,{operation:'rotate',targetIds:ids,angleDegrees:90,pivot},trace,ids);
  eq(project(h),initial);
  // Deliberately invalid consent, canceled review, stale review, protected pose.
  let r=preview(h,move(1,1));refuse(h,()=>h.applyMove(r,[]),'CONSENT_REQUIRED');
  r=preview(h,move(1,1));const unchanged=h.view();h.cancelMove();assert.equal(h.view(),unchanged);refuse(h,()=>apply(h,r),'STALE_REVIEW');
  apply(h,h.previewPolicy({operation:'policy',kind:'lock',targetId:region,aspect:'pose',enabled:true}));
  refuse(h,()=>preview(h,move(1,1)),'AUTHORITY_RESTRICTION');
  apply(h,h.previewPolicy({operation:'policy',kind:'lock',targetId:region,aspect:'pose',enabled:false}));
  // Exact stratified coverage for the reversible cohort.
  const reversible=deck(steps,rng);
  for(let n=0;n<steps;n++){
   const op=reversible[n],before=project(h),q=intent(op,ids,pivot,rng),key=families[op];
   bump('reversible',key);transaction(h,q,trace,ids,'reversible');bump('reversible',key,'accepted');const after=project(h);
   h.undo();eq(project(h),before);h.redo();eq(project(h),after);
   if(n%4===0){const archived=h.save(),copy=nwCreateEditorHost();copy.open(archived);eq(project(copy),after);}
   h.undo();eq(project(h),before);
  }
  // Independent persistent chain: never restore the original pose between
  // successful edits. Bounded translations and mild scale factors keep this
  // challenge isolated. Preserve every refusal as a reviewable finding.
  const chain=deck(steps/2,rng),offset={x:0,y:0};let last=null;
  for(let n=0;n<chain.length;n++){
   const op=chain[n],key=families[op],q=intent(op,ids,{x:pivot.x+offset.x,y:pivot.y+offset.y},rng,{chain:true,offset});
   const before=h.view(),history=h.history(),start=performance.now();bump('chain',key);
   progress('chain-review',q);trace.push({phase:'chain',attempt:q});
   let reviewed;
   try{
    // Keep the exact valid review for Apply; no redundant second review.
    // Only clean review refusals are classified separately.
    reviewed=preview(h,q);assert.equal(h.view(),before);
   }catch(error){
    if(!['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','NO_VERIFIED_CANDIDATE','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED'].includes(error.diagnostic?.code))throw error;
    assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
    const finding={seed,preset,step:n,q,code:error.diagnostic.code,message:error.message};
    const signature=JSON.stringify([preset,key,finding.code,finding.message]);
    if(!refusalEvidence.has(signature)&&refusalEvidence.size<12){
     const evidence=captureErrorArchive(h,'engine-'+i+'-refusal-'+n+'.mappo.json');Object.assign(finding,evidence);refusalEvidence.set(signature,evidence.archive??null);
    }else if(refusalEvidence.has(signature))finding.representativeArchive=refusalEvidence.get(signature);
    report.refusals.push(finding);trace.push({phase:'chain',refusal:finding});bump('chain',key,'refused');save();continue;
   }
   progress('chain-apply',q);transaction(h,q,trace,ids,'chain',{review:reviewed,start});bump('chain',key,'accepted');
   if(op===0){offset.x+=q.dx;offset.y+=q.dy;}
   last={before:before.document.project,after:project(h)};
   if(n%4===0){const copy=nwCreateEditorHost();copy.open(h.save());eq(project(copy),last.after);}
  }
  assert(last,'no accepted cumulative edits');
  h.undo();eq(project(h),last.before);h.redo();eq(project(h),last.after);
  {const copy=nwCreateEditorHost();copy.open(h.save());eq(project(copy),last.after);}

  // Functional construction on an isolated public road. Entire closure must
  // appear in one revision and preserve every pre-existing record.
  network(h,{operation:'road-draw',nodes:[{x:2000,y:2000},{x:2040,y:2000}],width:6},trace);
  const base=h.view(),q={operation:'building-create',minX:2015,minY:2010,maxX:2025,maxY:2020,height:3,frontage:'auto'};
  progress('functional-construction',q);trace.push({phase:'functional-construction',attempt:q});const rr=h.previewLand(q);
  assert.equal(h.view(),base);assert.deepEqual(rr.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());
  const out=apply(h,rr).document.project,newId=rr.effects.find(e=>e.kind==='building').id;
  const binding=out.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===newId);
  assert(binding);assert(out.world.relations.some(r=>r.kind==='connection'&&r.sourceId===binding.targetId));
  for(const e of base.document.project.world.entities)assert.deepEqual(record(out,e.id),e);
  nwValidateRelationships(out,nwCreateStructureMeter());
  // Duplicate footprint must refuse without publishing any partial building.
  const accepted=h.view(),history=h.history();assert.throws(()=>h.previewLand(q),e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE','NO_VERIFIED_CANDIDATE'].includes(e?.diagnostic?.code));
  assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);
  // Functional movement along the existing provider: keep access and validate
  // the entire new graph rather than relying on the engine's success flag.
  const access={operation:'translate-access',targetId:newId,dx:pick([-5,5],rng),dy:0};
  network(h,access,trace,()=>h.previewAccess({targetId:access.targetId,dx:access.dx,dy:access.dy}));
  const current=project(h),liveBinding=current.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===newId);
  assert(liveBinding&&current.world.relations.some(r=>r.kind==='connection'&&r.sourceId===liveBinding.targetId));
  // Separate unserved network: width, split/merge, weld and crossing.
  const drawn=network(h,{operation:'road-draw',nodes:[{x:3000,y:3000},{x:3040,y:3000}],width:6},trace);
  const roadId=drawn.effects.find(e=>e.kind==='road'&&e.action==='create').id;
  network(h,{operation:'road-width',targetId:roadId,width:8},trace);
  const split=network(h,{operation:'road-split',targetId:roadId,distance:20},trace);
  const joint=split.effects.find(e=>e.kind==='junction'&&e.action==='create').id;
  network(h,{operation:'road-merge',targetId:joint},trace);
  const target=project(h).world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===3040&&e.geometry.position.y===3000);
  assert(target,'missing retained endpoint');
  network(h,{operation:'road-draw',nodes:[{x:3100,y:3000},{x:3140,y:3000}],width:8},trace);
  const source=project(h).world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===3100&&e.geometry.position.y===3000);
  assert(source,'missing weld source');
  network(h,{operation:'junction-weld',sourceId:source.id,targetId:target.id},trace);
  assert(!record(project(h),source.id));
  network(h,{operation:'road-draw',nodes:[{x:3020,y:2960},{x:3020,y:3040}],width:6},trace);
  assert(project(h).world.entities.some(e=>e.kind==='junction'&&e.geometry.position.x===3020&&e.geometry.position.y===3000),'missing crossing junction');
  {const copy=nwCreateEditorHost();copy.open(h.save());eq(project(copy),project(h));}
  row.status='passed';bump('presets',preset,'accepted');
 }catch(error){
  row.status='failed';row.error={message:String(error.message).slice(0,2000),code:error.diagnostic?.code??null,stack:String(error.stack).slice(0,4000)};
  const finding={seed,preset,case:i,error:row.error,trace,lastRecordedIntent:trace.findLast(t=>t.attempt)?.attempt??null};
  if(fixture)writeFileSync(dir+'/engine-'+i+'-initial.mappo.json',fixture);
  if(h?.view())Object.assign(finding,captureErrorArchive(h,'engine-'+i+'-failure.mappo.json'));
  report.failures.push(finding);
 }
 report.cases.push(row);save();active=null;progress('case-complete');
}
if(lane.lane===1){progress('mutation-sensitivity');report.sensitivity=runSensitivity(rows=>{report.sensitivity=[...rows];save();});}
const urbanComplete=report.urban.length===count*urbanTrials.length&&report.urban.every(r=>['accepted','expected-refusal'].includes(r.status));
const sensitivityComplete=lane.lane!==1||(report.sensitivity.length===mutants.length&&report.sensitivity.every(isDetected));
const stats=key=>{const values=report.work.map(r=>r[key]).sort((a,b)=>a-b);return {count:values.length,p50:values.length?values[Math.floor((values.length-1)*.5)]:null,p95:values.length?values[Math.ceil(values.length*.95)-1]:null,max:values.at(-1)??null};};
const complete=families.every(key=>report.coverage.reversible[key]?.attempted===count*steps/4&&report.coverage.reversible[key]?.accepted===count*steps/4)
 &&Object.values(report.coverage.chain).reduce((sum,r)=>sum+r.attempted,0)===count*steps/2
 &&Object.values(report.coverage.chain).every(r=>r.attempted===r.accepted+r.refused)
 &&lane.cases.every(i=>report.cases.some(r=>r.case===i&&r.status==='passed'));
report.summary={sensitivityComplete,urbanComplete,urban:{planned:count*urbanTrials.length,observed:report.urban.length,statuses:report.urban.reduce((a,r)=>(a[r.status]=(a[r.status]??0)+1,a),{})},passed:report.cases.filter(r=>r.status==='passed').length,failed:report.failures.length,coverageComplete:complete,coverage:report.coverage,reviewableRefusals:report.refusals.length,reviewWork:stats('review'),applyWork:stats('apply'),elapsedMs:stats('elapsedMs')};
save();progress('complete');console.log('ROYAL_INQUISITION_ENGINE '+JSON.stringify(report.summary));
if(report.cases.length!==count||report.failures.length||!complete||report.refusals.length||!sensitivityComplete||!urbanComplete)process.exitCode=1;

// Owner-dispatched exploration only. Not part of ordinary Node test inventory.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';

const profiles={focused:[4,12],standard:[12,24],deep:[24,36]};
const profile=process.env.MAPPO_INQUISITION_PROFILE;
if(!Object.hasOwn(profiles,profile))throw Error('Explicit bounded investigation profile required');
const [count,steps]=profiles[profile],dir='artifacts/royal-inquisition';
mkdirSync(dir,{recursive:true});
const report={source:process.env.GITHUB_SHA??null,profile,plannedScenarios:count,randomStepsPerScenario:steps,cases:[],failures:[],work:[]};
const save=()=>writeFileSync(dir+'/engine-report.json',JSON.stringify(report,null,2)+'\n');
const project=h=>h.view().document.project,bytes=p=>nwCanonicalWorldBytes(p);
const eq=(a,b)=>assert.deepEqual(bytes(a),bytes(b));
const record=(p,id)=>p.world.entities.find(e=>e.id===id);
const sameExisting=(before,after,ids)=>{const selected=new Set(ids);for(const e of before.world.entities)if(!selected.has(e.id))assert.deepEqual(record(after,e.id),e);assert.deepEqual(after.world.relations,before.world.relations);assert.deepEqual(after.world.policies,before.world.policies);};
function random(seed){let state=seed>>>0;return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%n;};}
function apply(h,review){return h.applyMove(review,review.effects.map(e=>e.id));}
function create(h,q){const r=h.previewLand(q);apply(h,r);return r.effects.find(e=>['building','parcel','region','settlement'].includes(e.kind)&&e.action==='create').id;}
function preview(h,q){
 if(q.operation==='group-translate')return h.previewGroup(q,false,true);
 if(q.operation==='rotate')return h.previewRotation(q,false);
 if(q.operation==='scale')return h.previewScale(q);
 if(q.operation==='translate')return h.previewMove({targetId:q.targetId,dx:q.dx,dy:q.dy});
 throw Error('Unknown exploratory operation');
}
function transaction(h,q,trace,ids){
 const before=h.view(),start=performance.now(),r=preview(h,q);
 assert.equal(h.view(),before,'review mutated accepted state');
 assert.deepEqual(r.effects.map(e=>e.id).sort(),[...ids].sort(),'unselected effect');
 const result=apply(h,r),after=result.document.project;
 assert.equal(result.revision,before.revision+1);
 sameExisting(before.document.project,after,ids);
 assert.deepEqual(after.world.allocation,before.document.project.world.allocation);
 nwValidateRelationships(after,nwCreateStructureMeter());
 const work=h.attemptWork();assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
 const row={operation:q.operation,review:work.review.spent,apply:work.apply.spent,elapsedMs:Math.round(performance.now()-start)};
 report.work.push(row);trace.push({q,...row});return result;
}
function refuse(h,fn,expected){
 const before=h.view(),history=h.history();
 assert.throws(fn,e=>e?.diagnostic?.code===expected,'expected '+expected);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
}
for(let i=0;i<count;i++){
 const seed=(42+Math.imul(i,2654435761))>>>0,rng=random(seed),trace=[],row={seed,steps,trace};
 let h,fixture;
 try{
  h=nwCreateEditorHost();h.generate({preset:'small',seed,name:'Royal Inquisition '+seed});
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
  // Seeded reversible pairs keep footprints in a controlled isolated area.
  for(let n=0;n<steps;n++){
   const op=rng(4),before=project(h);let q;
   if(op===0)q=move(1+rng(16),1+rng(16));
   else if(op===1)q={operation:'rotate',targetIds:ids,angleDegrees:[15,37,90,-45,179][rng(5)],pivot};
   else if(op===2)q={operation:'scale',mode:'group',targetIds:ids,factor:[.5,1.25,2][rng(3)],pivot};
   else q={operation:'scale',mode:'group',targetIds:ids,factorX:[.5,2][rng(2)],factorY:[.5,2][rng(2)],pivot};
   transaction(h,q,trace,ids);const after=project(h);
   h.undo();eq(project(h),before);h.redo();eq(project(h),after);
   if(n%4===0){const archived=h.save(),copy=nwCreateEditorHost();copy.open(archived);eq(project(copy),after);}
   h.undo();eq(project(h),before);
  }
  // Functional construction on an isolated public road. Entire closure must
  // appear in one revision and preserve every pre-existing record.
  const road=h.previewRoad({operation:'road-draw',nodes:[{x:2000,y:2000},{x:2040,y:2000}],width:6});apply(h,road);
  const base=h.view(),q={operation:'building-create',minX:2015,minY:2010,maxX:2025,maxY:2020,height:3,frontage:'auto'},rr=h.previewLand(q);
  assert.equal(h.view(),base);assert.deepEqual(rr.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());
  const out=apply(h,rr).document.project,newId=rr.effects.find(e=>e.kind==='building').id;
  const binding=out.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===newId);
  assert(binding);assert(out.world.relations.some(r=>r.kind==='connection'&&r.sourceId===binding.targetId));
  for(const e of base.document.project.world.entities)assert.deepEqual(record(out,e.id),e);
  nwValidateRelationships(out,nwCreateStructureMeter());
  // Duplicate footprint must refuse without publishing any partial building.
  const accepted=h.view(),history=h.history();assert.throws(()=>h.previewLand(q),e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE','NO_VERIFIED_CANDIDATE'].includes(e?.diagnostic?.code));
  assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);
  row.status='passed';
 }catch(error){
  row.status='failed';row.error={message:String(error.message).slice(0,2000),code:error.diagnostic?.code??null,stack:String(error.stack).slice(0,4000)};
  report.failures.push({seed,error:row.error,trace});
  if(fixture)writeFileSync(dir+'/engine-'+i+'-initial.mappo.json',fixture);
  if(h?.view())writeFileSync(dir+'/engine-'+i+'-failure.mappo.json',h.save());
 }
 report.cases.push(row);save();
}
const stats=key=>{const values=report.work.map(r=>r[key]).sort((a,b)=>a-b);return {count:values.length,p50:values.length?values[Math.floor((values.length-1)*.5)]:null,p95:values.length?values[Math.ceil(values.length*.95)-1]:null,max:values.at(-1)??null};};
report.summary={passed:report.cases.filter(r=>r.status==='passed').length,failed:report.failures.length,reviewWork:stats('review'),applyWork:stats('apply'),elapsedMs:stats('elapsedMs')};
save();console.log('ROYAL_INQUISITION_ENGINE '+JSON.stringify(report.summary));
if(report.cases.length!==count||report.failures.length)process.exitCode=1;

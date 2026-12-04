// V2 frozen displacement ladder, separate from V1 and historical ARES.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCanonicalWorldBytes,nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {qualificationTier,qualificationVectors} from './native-world-qualification-tiers.test.js';
const KINDS=Object.freeze(['road','junction','building','parcel']);
const canonical=p=>nwCanonicalWorldBytes(p),digest=p=>createHash('sha256').update(canonical(p)).digest('hex');
function vector(direction,d){
 if(direction==='longitudinal')return {dx:d,dy:0};
 if(direction==='perpendicular')return {dx:0,dy:d};
 return {dx:d/Math.SQRT2,dy:d/Math.SQRT2};
}
function fixture(preset,seed){
 let n=0;
 const host=nwCreatePreviewHost({factMode:'warm',entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const base=host.generate({preset,seed,name:'Native displacement V2'}).document.project,w=base.world;
 const building=w.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id);
 const connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
 const road=w.entities.find(e=>e.id===connection.targetId);
 const junction=w.entities.find(e=>e.id===road.payload.endId);
 const parcel=w.entities.find(e=>e.kind==='parcel');
 assert.equal(road.kind,'road');assert.equal(junction.kind,'junction');
 assert(w.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(junction.id)).length>=2);
 return {host,base,targets:{road,junction,building,parcel}};
}
function verifyMove(base,after,target,q){
 const old=new Map(base.world.entities.map(e=>[e.id,e])),next=new Map(after.world.entities.map(e=>[e.id,e]));
 const shift=p=>({...p,x:p.x+q.dx||0,y:p.y+q.dy||0});
 const actual=next.get(target.id);assert(actual,'selected target retired');
 if(target.kind==='road'){
  assert.deepEqual(actual,target);
  for(const id of [target.payload.startId,target.payload.endId]){
   assert.deepEqual(next.get(id).geometry.position,shift(old.get(id).geometry.position));
  }
 }else if(target.kind==='junction')assert.deepEqual(actual.geometry.position,shift(target.geometry.position));
 else if(target.kind==='building')assert.deepEqual(actual.geometry.transform,shift(target.geometry.transform));
 else if(target.kind==='parcel'){
  const expected=target.geometry.polygons.map(p=>({outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))}));
  assert.deepEqual(actual.geometry.polygons,expected);
 }
 assert.equal(actual.id,target.id);assert.equal(actual.origin,target.origin);
}
function trial(preset,seed,kind,direction,distance){
 const {host:h,base,targets}=fixture(preset,seed),target=targets[kind];
 const q={targetId:target.id,...vector(direction,distance),allowClearance:kind!=='parcel'};
 const before=h.view(),history=h.history(),baseHash=digest(base),adoption=h.factStats().adoptionWork,maintenance=h.factStats().maintenanceWork;
 let review=null,after=null,reason=null;
 try{
  review=h.previewCoordinated(q);
  assert.equal(h.view(),before);
  after=h.applyMove(review,review.effects.map(e=>e.id)).document.project;
 }catch(e){
  // Never count a verifier discrepancy, assertion or unexpected exception
  // as an ordinary difficult edit. Only known bounded refusals count.
  if(e.code==='ERR_ASSERTION'||!/^(Native coordination: (no verified |search work exhausted)|Native world structure: work exhausted)/.test(e.message))throw e;
  reason=e.message;
 }
 const work=h.attemptWork();
 assert(work.review);assert(work.review.spent<=2000000);
 if(work.apply)assert(work.apply.spent<=4000000);
 const row={preset,seed,kind,direction,distance,mode:'warm',intent:q,base:baseHash,adoptionWork:adoption,review:work.review,apply:work.apply,outcome:after?'committed':'refused',strategy:review?.strategy||null};
 if(!after){
  assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.equal(digest(h.view().document.project),baseHash);
  row.result=baseHash;row.reason=reason;row.phase=review?'apply':'review';
 }else{
  nwValidateRelationships(after);
  verifyMove(base,after,target,q);
  assert.deepEqual(after.world.policies,base.world.policies);assert.deepEqual(after.world.allocation,base.world.allocation);
  const retired=base.world.entities.filter(e=>!after.world.entities.some(n=>n.id===e.id));
  if(!q.allowClearance)assert.equal(retired.length,0);
  assert(retired.every(e=>e.origin==='generated'&&['building','accessPath'].includes(e.kind)));
  assert(!retired.some(e=>e.id===target.id));
  const reported=review.effects.filter(e=>e.action==='retire').map(e=>e.id).sort();
  const actualRemoved=[...base.world.entities,...base.world.relations].filter(e=>![...after.world.entities,...after.world.relations].some(n=>n.id===e.id)).map(e=>e.id).sort();
  assert.deepEqual(reported,actualRemoved);
  assert.equal(work.review.success,true);assert.equal(work.apply.success,true);
  const expected=canonical(after);
  assert.deepEqual(canonical(nwDecodeNativeDocument(h.save()).document.project),expected);
  assert.deepEqual(canonical(h.undo().document.project),canonical(base));
  assert.deepEqual(canonical(h.redo().document.project),expected);
  row.result=digest(after);row.effects=review.effects;row.retiredBuildings=retired.filter(e=>e.kind==='building').length;row.retiredPaths=retired.filter(e=>e.kind==='accessPath').length;
 }
 row.maintenanceWork=h.factStats().maintenanceWork-maintenance;
 return row;
}
export function registerDisplacementGroup(preset,seed){
 const tier=qualificationTier(),vectors=qualificationVectors(tier,preset,seed);
 if(!vectors.length){
  test('V2 '+preset+' '+seed+' excluded by '+tier,()=>assert.equal(qualificationVectors(tier,preset,seed).length,0));
  return;
 }
 for(const kind of KINDS)test('V2 '+preset+' '+seed+' '+kind+' '+tier,()=>{
  const rows=[];
  for(const [direction,distance] of vectors){
   const r=trial(preset,seed,kind,direction,distance);
   rows.push(r);console.log('NATIVE_DISPLACEMENT_CASE '+JSON.stringify(r));
  }
  assert.equal(rows.length,vectors.length);assert.deepEqual(rows.map(r=>[r.direction,r.distance]),vectors);
  console.log('NATIVE_DISPLACEMENT_GROUP '+JSON.stringify({tier,preset,seed,kind,scheduled:vectors.length,executed:rows.length,committed:rows.filter(r=>r.outcome==='committed').length,refused:rows.filter(r=>r.outcome==='refused').length,reviewWork:rows.reduce((s,r)=>s+r.review.spent,0),applyWork:rows.reduce((s,r)=>s+(r.apply?.spent||0),0)}));
 });
}
// This module also supplies the first cohort group when executed directly by
// Node's test runner. Imports by the other five groups register no extra cases.
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)registerDisplacementGroup('small',42);

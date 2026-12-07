import {nwChooseAccessRecoveryCollection,nwInventoryAccessRecovery} from '../src/native/world-access-recovery.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { nwRoadCentreline,nwRoadSegmentLength,nwRoadSegmentMetrics,nwRoadLocateStation,nwOrientation,nwBoundedStraightInterior,nwConstructRoadSplitPoint,NW_ROAD_CONSTRUCTION_DEVIATION } from '../src/native/world-geometry.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwNormalizeRoadEdit,nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta,nwChooseRoadReshapeLifecycle,nwStageRoadReshapeAccessRecovery } from '../src/native/world-road-edit.js';
import { nwCanonicalWorldBytes,nwDecodeNativeDocument } from '../src/native/world-archive.js';
function fixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const base=host.generate({preset:'medium',seed:42,name:'Road Dominion'}).document.project,w=base.world;
 const ends=w.entities.filter(e=>e.kind==='junction'&&e.geometry.position.x===144).sort((a,b)=>a.geometry.position.y-b.geometry.position.y);
 const served=w.entities.find(e=>e.id===w.relations.find(r=>r.kind==='connection').targetId);
 return {host,base,served,ends,intent:nwNormalizeRoadEdit({operation:'road-create',startId:ends[0].id,endId:ends[1].id,width:6})};
}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
test('Road Dominion creates and retires one road with no dependent mutations or identity reuse',()=>{
 const {host:h,base,intent}=fixture(),r=h.previewRoad(intent);
 assert.equal(h.view().document.project,base);assert.equal(r.effects.length,1);
 h.cancelMove();assert.throws(()=>apply(h,r),/Stale/);
 const review=h.previewRoad(intent);assert.throws(()=>h.applyMove(review,[]),/consent/);
 const p=apply(h,h.previewRoad(intent)),newRoad=p.world.entities.find(e=>!base.world.entities.some(x=>x.id===e.id));
 assert.equal(newRoad.kind,'road');assert.equal(newRoad.origin,'authored');
 assert.deepEqual(p.world.entities.filter(e=>e.id!==newRoad.id),base.world.entities);
 assert.deepEqual(p.world.relations,base.world.relations);assert.deepEqual(p.world.policies,base.world.policies);
 assert.equal(p.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+1);
 const q=apply(h,h.previewRoad({operation:'road-retire',targetId:newRoad.id}));
 assert.deepEqual(q.world.entities,base.world.entities);assert.deepEqual(q.world.relations,base.world.relations);
 assert.deepEqual(q.world.allocation,p.world.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(q));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(p));
 const u=h.undo().document.project;assert.deepEqual(u.world.entities,base.world.entities);assert.deepEqual(u.world.allocation,p.world.allocation);
 h.redo();assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(q));
 h.undo();h.undo();
 const p2=apply(h,h.previewRoad(intent));assert(!p2.world.entities.some(e=>e.id===newRoad.id));
 assert.equal(p2.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+2);
});
test('road lifecycle refuses occupied providers, duplicate roads and protected endpoints',()=>{
 const {host:h,base,intent,served,ends}=fixture();
 assert.throws(()=>h.previewRoad({operation:'road-retire',targetId:served.id}),/dependent relationships/);
 assert.throws(()=>h.previewRoad({operation:'road-create',startId:served.payload.startId,endId:served.payload.endId,width:6}),/road|intersection/);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:ends[0].id,aspect:'function'});
 assert.throws(()=>nwReserveRoadEdit(locked,intent),/hard-protected/);
 const scope=structuredClone(base);scope.world.policies.rules.push({targetId:scope.world.entities.find(e=>e.kind==='region').id,actor:'manual',action:'create',decision:'deny'});
 assert.throws(()=>nwReserveRoadEdit(scope,intent),/scope permission/);
 assert.equal(h.view().document.project,base);
});
test('independent road verifier rejects wrong effects, allocation and unrelated mutations',()=>{
 const {base,intent}=fixture(),res=nwReserveRoadEdit(base,intent),r=nwBuildRoadEdit(base,intent,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,r.project,intent,res,r.effects),r.effects);
 assert.throws(()=>nwVerifyRoadEditDelta(base,r.project,intent,res,[]),/inventory/);
 const bad=structuredClone(r.project);bad.world.entities.find(e=>e.kind==='parcel').geometry.polygons[0].outer[0].x+=1;
 assert.throws(()=>nwVerifyRoadEditDelta(base,bad,intent,res,r.effects),/unrelated/);
 const wrong=structuredClone(r.project);wrong.world.allocation.namespaces[0].highWater++;
 assert.throws(()=>nwVerifyRoadEditDelta(base,wrong,intent,res,r.effects),/allocation/);
 const id=r.effects[0].id,i=nwNormalizeRoadEdit({operation:'road-retire',targetId:id}),locked=structuredClone(r.project);
 locked.world.policies.locks.push({targetId:id,aspect:'existence'});
 assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
});

test('junction lifecycle creates a new road endpoint and retires only isolated junctions',()=>{
 const {host:h,base,ends}=fixture(),intent=nwNormalizeRoadEdit({operation:'junction-create',x:170,y:44});
 const review=h.previewRoad(intent);assert.equal(h.view().document.project,base);
 const p=apply(h,review),id=review.effects[0].id;
 assert.deepEqual(p.world.entities.find(e=>e.id===id),{id,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:170,y:44,z:0}},payload:{}});
 assert.throws(()=>h.previewRoad(intent),/already occupies/);
 assert.throws(()=>h.previewRoad({operation:'junction-create',x:24,y:0}),/requires split/);
 assert.throws(()=>h.previewRoad({operation:'junction-retire',targetId:ends[0].id}),/incident roads/);
 const rr=h.previewRoad({operation:'road-create',startId:ends[1].id,endId:id,width:6}),q=apply(h,rr);
 assert.throws(()=>h.previewRoad({operation:'junction-retire',targetId:id}),/incident roads/);
 const r=apply(h,h.previewRoad({operation:'road-retire',targetId:rr.effects[0].id}));
 const i=nwNormalizeRoadEdit({operation:'junction-retire',targetId:id}),res=nwReserveRoadEdit(r,i),candidate=nwBuildRoadEdit(r,i,res);
 const locked=structuredClone(r);locked.world.policies.locks.push({targetId:id,aspect:'existence'});
 assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
 const bad=structuredClone(candidate.project);bad.world.entities=bad.world.entities.filter(e=>e.id!==ends[0].id);
 assert.throws(()=>nwVerifyRoadEditDelta(r,bad,i,res,candidate.effects),/unrelated/);
 const s=apply(h,h.previewRoad(i));assert.deepEqual(s.world.entities,base.world.entities);assert.deepEqual(s.world.relations,base.world.relations);
 assert.equal(s.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+2);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(s));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(r));assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(s));
});

test('RD-3 splits a served road atomically, preserving access geometry, IDs and history',()=>{
 const {host:h,base,served}=fixture(),i=nwNormalizeRoadEdit({operation:'road-split',targetId:served.id,distance:24});
 const review=h.previewRoad(i),w=base.world;
 assert.equal(h.view().document.project,base);
 const j=review.effects.find(e=>e.kind==='junction'&&e.action==='create').id,r=review.effects.find(e=>e.kind==='road'&&e.action==='create').id;
 assert(review.effects.some(e=>e.kind==='connection'&&e.action==='rebind'));
 assert.throws(()=>h.applyMove(review,[served.id]),/consent/);
 const p=apply(h,h.previewRoad(i)),s=p.world;
 const first=s.entities.find(e=>e.id===served.id),second=s.entities.find(e=>e.id===r);
 assert.deepEqual(first,{...served,payload:{...served.payload,endId:j}});
 assert.deepEqual(second,{...served,id:r,origin:'authored',payload:{...served.payload,startId:j}});
 assert.deepEqual(s.entities.filter(e=>![served.id,j,r].includes(e.id)),w.entities.filter(e=>e.id!==served.id));
 assert.deepEqual(s.policies,w.policies);
 assert.equal(s.allocation.namespaces[0].highWater,w.allocation.namespaces[0].highWater+2);
 for(const rel of w.relations){
  const next=s.relations.find(x=>x.id===rel.id);
  if(rel.kind==='connection'&&rel.targetId===served.id&&rel.payload.targetPort.distance>24)assert.deepEqual(next,{...rel,targetId:r,payload:{...rel.payload,targetPort:{...rel.payload.targetPort,distance:rel.payload.targetPort.distance-24}}});
  else assert.deepEqual(next,rel);
 }
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(p));
 const u=h.undo().document.project;assert.deepEqual(u.world.entities,w.entities);assert.deepEqual(u.world.relations,w.relations);assert.deepEqual(u.world.allocation,s.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 h.undo();const again=apply(h,h.previewRoad(i));assert(!again.world.entities.some(e=>e.id===j||e.id===r));
});
test('RD-3 refuses ambiguous stations and protections; verifier rejects forged effects and records',()=>{
 const {host:h,base,served}=fixture(),i=nwNormalizeRoadEdit({operation:'road-split',targetId:served.id,distance:24});
 const station=base.world.relations.find(x=>x.kind==='connection'&&x.targetId===served.id).payload.targetPort.distance;
 assert.throws(()=>h.previewRoad({...i,distance:station}),/access station/);
 assert.throws(()=>h.previewRoad({...i,distance:48}),/inside road/);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:served.id,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
 const res=nwReserveRoadEdit(base,i),candidate=nwBuildRoadEdit(base,i,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,candidate.project,i,res,candidate.effects),candidate.effects);
 assert.throws(()=>nwVerifyRoadEditDelta(base,candidate.project,i,res,candidate.effects.slice(0,3)),/inventory/);
 const bad=structuredClone(candidate.project),rel=bad.world.relations.find(x=>x.id===candidate.effects.find(e=>e.kind==='connection').id);
 rel.payload.targetPort.distance+=1;
 assert.throws(()=>nwVerifyRoadEditDelta(base,bad,i,res,candidate.effects),/station remapping/);
 const changed=structuredClone(candidate.project);changed.world.entities.find(e=>e.id===served.id).payload.width+=1;
 assert.throws(()=>nwVerifyRoadEditDelta(base,changed,i,res,candidate.effects),/entity delta/);
 assert.equal(h.view().document.project,base);
});

function crossroadsFixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 h.generate({preset:'small',seed:42,name:'Crossroads'});
 const add=(x,y)=>{const r=h.previewRoad({operation:'junction-create',x,y});apply(h,r);return r.effects[0].id;};
 const a=add(200,200),b=add(240,200),c=add(220,180),d=add(220,220);
 const r=h.previewRoad({operation:'road-create',startId:a,endId:b,width:6});apply(h,r);
 return {h,a,b,c,d,add,targetId:r.effects[0].id,intent:{operation:'road-create-crossroads',targetId:r.effects[0].id,startId:c,endId:d,width:4}};
}
test('RD-4B1 creates an exact X junction atomically, retains old road and verifies unrelated delta',()=>{
 const {h,a,targetId,intent}=crossroadsFixture(),before=h.view(),base=before.document.project,history=h.history();
 const r=h.previewRoad(intent);assert.equal(h.view(),before);assert.equal(r.effects.length,5);
 assert.throws(()=>h.applyMove(r,r.effects.slice(1).map(e=>e.id)),/consent/);
 const res=nwReserveRoadEdit(base,intent),proposal=nwBuildRoadEdit(base,intent,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,proposal.project,intent,res,proposal.effects),proposal.effects);
 const bad=structuredClone(proposal.project);bad.world.entities.find(e=>e.id===targetId).payload.width++;
 assert.throws(()=>nwVerifyRoadEditDelta(base,bad,intent,res,proposal.effects),/delta/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 assert.throws(()=>apply(h,r),e=>e.diagnostic?.code==='STALE_REVIEW');
 const fresh=h.previewRoad(intent);assert.deepEqual(fresh.effects,r.effects);
 const result=apply(h,fresh),junction=fresh.effects.find(e=>e.kind==='junction').id;
 assert.deepEqual(result.world.entities.find(e=>e.id===junction).geometry.position,{x:220,y:200,z:0});
 const incident=result.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(junction));
 assert.equal(incident.length,4);assert.equal(incident.filter(e=>e.payload.width===6).length,2);assert.equal(incident.filter(e=>e.payload.width===4).length,2);
 assert.equal(result.world.entities.find(e=>e.id===targetId).payload.startId,a);
 assert.equal(h.history().undo,history.undo+1);assert.equal(result.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+4);
 const restored=h.undo().document.project;assert.deepEqual(restored.world.entities,base.world.entities);assert.deepEqual(restored.world.relations,base.world.relations);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(result));
});
test('RD-4B1 reuses existing T junction; refuses protected old road and noncrossing input',()=>{
 const {h,a,b,add,targetId,intent}=crossroadsFixture(),base=h.view().document.project;
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(locked,intent),/hard-protected/);
 assert.throws(()=>h.previewRoad({...intent,startId:a,endId:b}),/exact T or X crossing/);
 const low=add(240,180),high=add(240,220),before=h.view().document.project;
 const r=h.previewRoad({...intent,startId:low,endId:high});assert.equal(r.effects.length,2);assert(r.effects.every(e=>e.kind==='road'&&e.action==='create'));
 const after=apply(h,r);assert.deepEqual(after.world.entities.find(e=>e.id===targetId),before.world.entities.find(e=>e.id===targetId));
 assert.equal(after.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(b)).length,3);
});

test('RD-4B2 crosses a served street and remaps stations without moving a building or path',()=>{
 const {host:h,served}=fixture(),add=(x,y)=>{const r=h.previewRoad({operation:'junction-create',x,y});apply(h,r);return r.effects[0].id;};
 const a=h.view().document.project.world.entities.find(e=>e.id===served.payload.startId).geometry.position;
 const x=a.x+24,startId=add(x,a.y-24),endId=add(x,a.y+24),i={operation:'road-create-crossroads',targetId:served.id,startId,endId,width:2};
 const before=h.view(),base=before.document.project,w=base.world;
 const stations=w.relations.filter(r=>r.kind==='connection'&&r.targetId===served.id);
 const downstream=stations.filter(r=>r.payload.targetPort.distance>24);assert(downstream.length>0);
 for(const r of downstream){
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:r.sourceId,aspect:'function'});
  assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
 }
 const r=h.previewRoad(i);assert.equal(h.view(),before);assert.equal(r.effects.filter(e=>e.kind==='connection'&&e.action==='rebind').length,downstream.length);
 const after=apply(h,r),s=after.world,junction=r.effects.find(e=>e.kind==='junction').id,tail=s.entities.find(e=>e.kind==='road'&&e.payload.startId===junction&&e.payload.width===served.payload.width);
 assert(tail);assert.deepEqual(s.entities.filter(e=>!['road','junction'].includes(e.kind)),w.entities.filter(e=>!['road','junction'].includes(e.kind)));
 for(const rel of w.relations){
  const actual=s.relations.find(e=>e.id===rel.id);
  assert.deepEqual(actual,downstream.includes(rel)?{...rel,targetId:tail.id,payload:{...rel.payload,targetPort:{...rel.payload.targetPort,distance:rel.payload.targetPort.distance-24}}}:rel);
 }
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
 const undone=h.undo().document.project;assert.deepEqual(undone.world.entities,w.entities);assert.deepEqual(undone.world.relations,w.relations);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
});
test('RD-4B2 rejects another crossing, overlap and near miss without changing world/history',()=>{
 const {h,a,b,add,intent}=crossroadsFixture(),extraStart=add(200,210),extraEnd=add(240,210);
 apply(h,h.previewRoad({operation:'road-create',startId:extraStart,endId:extraEnd,width:4}));
 const farStart=add(250,180),farEnd=add(250,220),before=h.view(),history=h.history();
 assert.throws(()=>h.previewRoad(intent),/intersection lacks compatible shared junction/);
 assert.throws(()=>h.previewRoad({...intent,startId:a,endId:b}),/exact T or X crossing/);
 assert.throws(()=>h.previewRoad({...intent,startId:farStart,endId:farEnd}),/exact T or X crossing/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
});

test('Royal Unification merges a split served road, retaining authored identity and physical access',()=>{
 const {host:h,served}=fixture();
 const split=h.previewRoad({operation:'road-split',targetId:served.id,distance:24});const divided=apply(h,split),j=split.effects.find(e=>e.kind==='junction').id,tail=split.effects.find(e=>e.kind==='road'&&e.action==='create').id;
 const i={operation:'road-merge',targetId:j},before=h.view(),history=h.history(),r=h.previewRoad(i);
 assert.equal(h.view(),before);assert.deepEqual(r.effects.slice(0,3),[{id:tail,kind:'road',action:'reshape',actor:'manual'},{id:served.id,kind:'road',action:'retire',actor:'manual'},{id:j,kind:'junction',action:'retire',actor:'manual'}]);
 assert.throws(()=>h.applyMove(r,[]),/consent/);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const res=nwReserveRoadEdit(divided,i),candidate=nwBuildRoadEdit(divided,i,res);
 assert.deepEqual(nwVerifyRoadEditDelta(divided,candidate.project,i,res,candidate.effects),candidate.effects);
 const bad=structuredClone(candidate.project);bad.world.entities.find(e=>e.id===tail).payload.width++;
 assert.throws(()=>nwVerifyRoadEditDelta(divided,bad,i,res,candidate.effects),/merge entity delta/);
 const locked=structuredClone(divided);locked.world.policies.locks.push({targetId:j,aspect:'existence'});
 assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
 const fresh=h.previewRoad(i),after=apply(h,fresh),w=after.world;
 assert.deepEqual(w.entities.find(e=>e.id===tail).payload,served.payload);
 assert(!w.entities.some(e=>e.id===j||e.id===served.id));
 assert.deepEqual(w.entities.filter(e=>!['road','junction'].includes(e.kind)),divided.world.entities.filter(e=>!['road','junction'].includes(e.kind)));
 assert.deepEqual(w.allocation,divided.world.allocation);
 for(const rel of divided.world.relations){
  const actual=w.relations.find(x=>x.id===rel.id);
  if(rel.kind==='connection'&&[tail,served.id].includes(rel.targetId))assert.deepEqual(actual,{...rel,targetId:tail,payload:{...rel.payload,targetPort:{...rel.payload.targetPort,distance:rel.payload.targetPort.distance+(rel.targetId===tail?24:0)}}});
  else assert.deepEqual(actual,rel);
 }
 assert.equal(h.history().undo,history.undo+1);assert.deepEqual(h.undo().document.project,divided);assert.deepEqual(h.redo().document.project,after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
});
test('Royal Unification rejects branching, bent and incompatible chains',()=>{
 const {h,b,add,targetId}=crossroadsFixture(),c=add(280,200);
 const second=h.previewRoad({operation:'road-create',startId:b,endId:c,width:4});apply(h,second);
 const i={operation:'road-merge',targetId:b},before=h.view();
 assert.throws(()=>h.previewRoad(i),/identical width/);assert.equal(h.view(),before);
 const w=structuredClone(before.document.project);w.world.entities.find(e=>e.id===second.effects[0].id).payload.width=6;
 w.world.entities.find(e=>e.id===c).geometry.position.y=210;
 assert.throws(()=>nwReserveRoadEdit(w,i),/collinear/);
 const d=add(240,240);apply(h,h.previewRoad({operation:'road-create',startId:b,endId:d,width:6}));
 assert.throws(()=>h.previewRoad(i),/exactly two incident roads/);
});
test('Royal Unification accepts reverse-oriented compatible straight chains',()=>{
 const {h,b,add,targetId}=crossroadsFixture(),c=add(280,200);
 const second=h.previewRoad({operation:'road-create',startId:c,endId:b,width:6});apply(h,second);
 const before=h.view().document.project,r=h.previewRoad({operation:'road-merge',targetId:b}),after=apply(h,r),kept=r.effects[0].id,retired=r.effects[1].id;
 assert(!after.world.entities.some(e=>e.id===b||e.id===retired));
 const old=before.world.entities.find(e=>e.id===kept),next=after.world.entities.find(e=>e.id===kept);
 if(old.payload.startId===b)assert.equal(next.payload.endId,old.payload.endId);else assert.equal(next.payload.startId,old.payload.startId);
 assert.equal(next.payload.width,6);
});

test('Royal Unification B preserves served-road terminals for reversed segment orientations',()=>{
 const {host:h,served}=fixture(),split=h.previewRoad({operation:'road-split',targetId:served.id,distance:24}),divided=apply(h,split),j=split.effects.find(e=>e.kind==='junction').id,tail=split.effects.find(e=>e.kind==='road'&&e.action==='create').id;
 for(const reverseKeep of [false,true]){
  const base=structuredClone(divided),w=base.world,flip=reverseKeep?tail:served.id,road=w.entities.find(e=>e.id===flip);
  [road.payload.startId,road.payload.endId]=[road.payload.endId,road.payload.startId];
  for(const r of w.relations)if(r.kind==='connection'&&r.targetId===flip){
   const loc=r.payload.targetPort;loc.distance=24-loc.distance;loc.side=loc.side==='left'?'right':'left';
  }
  // Complete canonical validation establishes that both input orientations
  // represent the same accepted physical access before attempting merge.
  nwCanonicalWorldBytes(base);
  const q={operation:'road-merge',targetId:j},res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res);
  assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
  const original=h.undo().document.project;h.redo();
  assert.deepEqual(out.project.world.entities.filter(e=>!['road','junction'].includes(e.kind)),w.entities.filter(e=>!['road','junction'].includes(e.kind)));
  const retained=out.project.world.entities.find(e=>e.id===tail);
  assert.equal(retained.payload.startId,reverseKeep?served.payload.endId:served.payload.startId);
  assert.equal(retained.payload.endId,reverseKeep?served.payload.startId:served.payload.endId);
  for(const r of original.world.relations){
   const actual=out.project.world.relations.find(e=>e.id===r.id);
   if(r.kind==='connection'&&r.targetId===served.id){
    const loc=r.payload.targetPort;
    assert.deepEqual(actual,{...r,targetId:tail,payload:{...r.payload,targetPort:{...loc,distance:reverseKeep?48-loc.distance:loc.distance,side:reverseKeep?(loc.side==='left'?'right':'left'):loc.side}}});
   }else assert.deepEqual(actual,r);
  }
  const changed=out.effects.find(e=>e.kind==='connection'&&e.action==='rebind');assert(changed);
  const bad=structuredClone(out.project);bad.world.relations.find(r=>r.id===changed.id).payload.targetPort.side=bad.world.relations.find(r=>r.id===changed.id).payload.targetPort.side==='left'?'right':'left';
  assert.throws(()=>nwVerifyRoadEditDelta(base,bad,q,res,out.effects),/merge station delta/);
 }
});

test('Royal Curvature A1 edits detached road interior, preserving exact endpoint and relation identity',()=>{
 const {h,targetId}=crossroadsFixture(),before=h.view(),base=before.document.project,history=h.history(),q=nwNormalizeRoadEdit({operation:'road-reshape',targetId,interior:[{x:220,y:215}]});
 const res=nwReserveRoadEdit(base,q),proposal=nwBuildRoadEdit(base,q,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,proposal.project,q,res,proposal.effects),proposal.effects);
 const tampered=structuredClone(proposal.project);tampered.world.entities.find(e=>e.id===targetId).payload.width++;
 assert.throws(()=>nwVerifyRoadEditDelta(base,tampered,q,res,proposal.effects),/road reshape entity delta/);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(locked,q),/hard-protected/);
 const r=h.previewRoad(q);assert.equal(h.view(),before);h.cancelMove();assert.deepEqual(h.history(),history);
 const after=apply(h,h.previewRoad(q)),old=base.world.entities.find(e=>e.id===targetId),next=after.world.entities.find(e=>e.id===targetId);
 assert.deepEqual(next,{...old,geometry:{...old.geometry,interior:[{x:220,y:215,z:0}]}});
 assert.deepEqual(after.world.allocation,base.world.allocation);assert.deepEqual(after.world.relations,base.world.relations);
 assert.deepEqual(h.undo().document.project,base);assert.deepEqual(h.redo().document.project,after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
 assert.throws(()=>h.previewRoad(q),/no actual road geometry change/);
 const straight=apply(h,h.previewRoad({...q,interior:[]}));assert.deepEqual(straight,base);
});
test('Royal Curvature refuses invalid bends and malformed input even on served roads',()=>{
 const {h,targetId}=crossroadsFixture(),before=h.view(),q={operation:'road-reshape',targetId,interior:[{x:220,y:215}]};
 for(const interior of [[{x:200,y:200}],[{x:240,y:200},{x:220,y:215}],[{x:220,y:215,z:0}],Array(1),Array.from({length:127},()=>({x:1,y:1})),[{x:Infinity,y:0}]]){
  assert.throws(()=>h.previewRoad({...q,interior}));assert.equal(h.view(),before);
 }
 const {host:s,served}=fixture(),original=s.view();
 const start=original.document.project.world.entities.find(e=>e.id===served.payload.startId).geometry.position;
 assert.throws(()=>s.previewRoad({operation:'road-reshape',targetId:served.id,interior:[{x:start.x,y:start.y}]}));
 assert.equal(s.view(),original);
});


test('Royal Curvature A2: shared centreline preserves authoritative terminals and ordered interiors',()=>{
 const {h,targetId}=crossroadsFixture(),base=h.view().document.project;
 const old=base.world.entities.find(e=>e.id===targetId),oldMap=new Map(base.world.entities.map(e=>[e.id,e]));
 const initial=nwRoadCentreline(old,oldMap);
 assert.deepEqual(initial,[oldMap.get(old.payload.startId).geometry.position,oldMap.get(old.payload.endId).geometry.position]);
 const shaped=apply(h,h.previewRoad({operation:'road-reshape',targetId,interior:[{x:215,y:210},{x:225,y:210}]}));
 const map=new Map(shaped.world.entities.map(e=>[e.id,e])),root=map.get(targetId),points=nwRoadCentreline(root,map);
 assert.deepEqual(points,[initial[0],{x:215,y:210,z:0},{x:225,y:210,z:0},initial[1]]);
 assert.equal(points[0],map.get(root.payload.startId).geometry.position);
 assert.equal(points.at(-1),map.get(root.payload.endId).geometry.position);
 points.pop();assert.equal(nwRoadCentreline(root,map).length,4);
 assert.equal(root.geometry.interior.length,2);
});


test('Royal Curvature A2b: cumulative segments, both station sides, bend and cap refusal, bounded scan',()=>{
 const points=[{x:0,y:0,z:0},{x:3,y:4,z:0},{x:3,y:14,z:0},{x:11,y:14,z:0}];
 let prefix=0;
 for(const [index,length] of [5,10,8].entries()){
  const s=nwRoadSegmentMetrics(points,index,prefix);
  assert.deepEqual(s,{a:points[index],b:points[index+1],index,length,prefix,end:prefix+length});
  assert.equal(nwRoadSegmentLength(s.a,s.b),length);prefix=s.end;
 }
 assert.equal(prefix,23);
 const left=nwRoadLocateStation(points,9,'left',6,.001,nwCreateStructureMeter(2));
 assert.deepEqual(left,{point:{x:0,y:8},normal:{x:-1,y:0},segment:1,points});
 const right=nwRoadLocateStation(points,9,'right',6,.001,nwCreateStructureMeter(2));
 assert.equal(right.point.x,6);assert.equal(right.point.y,8);assert.equal(right.normal.x,1);assert.equal(right.normal.y,-0); // Preserve existing IEEE-754 signed-zero arithmetic.
 const tail=nwRoadLocateStation(points,19,'left',6,.001,nwCreateStructureMeter(3));
 assert.equal(tail.segment,2);assert.deepEqual(tail.point,{x:7,y:17});
 for(const d of [0,.0005,5,5.0005,14.9995,15,23])assert.equal(nwRoadLocateStation(points,d,'left',6,.001,nwCreateStructureMeter()),'ambiguous');
 assert.equal(nwRoadLocateStation(points,24,'left',6,.001,nwCreateStructureMeter()),'outside');
 assert.throws(()=>nwRoadLocateStation(points,19,'left',6,.001,nwCreateStructureMeter(2)));
 const early=nwCreateStructureMeter(1);assert.equal(nwRoadLocateStation(points,2,'left',6,.001,early).segment,0);assert.equal(early.snapshot().spent,1);
 const reversed=[...points].reverse(),rev=nwRoadLocateStation(reversed,14,'right',6,.001,nwCreateStructureMeter());
 assert.deepEqual(rev.point,left.point);
});

test('Royal Curvature A2b: station arithmetic matches the pre-extraction implementation exactly',()=>{
 const points=[{x:.1,y:.2},{x:3.4,y:5.6},{x:7.2,y:9.3},{x:18.1,y:-2.4}];
 const legacy=(distance,side,width)=>{
  let remaining=distance;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],len=Math.hypot(a.x-b.x,a.y-b.y);
   if(remaining<=len){
    if(remaining<=.001||len-remaining<=.001)return 'ambiguous';
    const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,s=side==='left'?1:-1,r=width/2;
    return {point:{x:a.x+ux*remaining-uy*r*s,y:a.y+uy*remaining+ux*r*s},normal:{x:-uy*s,y:ux*s},segment:i,points};
   }
   remaining-=len;
  }
  return 'outside';
 };
 for(const side of ['left','right'])for(let i=0;i<=100;i++){
  const distance=i*.317;
  assert.deepEqual(nwRoadLocateStation(points,distance,side,5.7,.001,nwCreateStructureMeter()),legacy(distance,side,5.7));
 }
});

test('Royal Highways A1: width-only exact independent delta, narrowing, history, archive and refusal',()=>{
 const {h,targetId,add}=crossroadsFixture(),before=h.view(),base=before.document.project;
 const q=nwNormalizeRoadEdit({operation:'road-width',targetId,width:10}),res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res);
 assert.deepEqual(out.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
 const bad=structuredClone(out.project);bad.world.entities.find(e=>e.id===targetId).payload.width=11;
 assert.throws(()=>nwVerifyRoadEditDelta(base,bad,q,res,out.effects),/road width entity delta/);
 assert.throws(()=>nwVerifyRoadEditDelta(base,out.project,q,res,[]),/inventory/);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(locked,q),/hard-protected/);
 for(const width of [0,-1,.001,Infinity,NaN,100001])assert.throws(()=>nwNormalizeRoadEdit({operation:'road-width',targetId,width}));
 assert.throws(()=>nwNormalizeRoadEdit({...q,extra:true}),/exact road width/);
 assert.throws(()=>h.previewRoad({...q,width:6}),/no actual/);
 const cancelled=h.previewRoad(q);assert.equal(h.view(),before);h.cancelMove();assert.throws(()=>apply(h,cancelled),/Stale/);
 const preview=h.previewRoad(q);assert.throws(()=>h.applyMove(preview,[]),/consent/);
 const wide=apply(h,h.previewRoad(q));assert.deepEqual(wide,out.project);
 assert.deepEqual(wide.world.allocation,base.world.allocation);
 const narrow=apply(h,h.previewRoad({...q,width:3}));assert.equal(narrow.world.entities.find(e=>e.id===targetId).payload.width,3);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(narrow));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(wide));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(narrow));
 const a=add(200,212),b=add(240,212);apply(h,h.previewRoad({operation:'road-create',startId:a,endId:b,width:6}));
 const intact=h.view();assert.throws(()=>h.previewRoad({...q,width:22}),/widened road corridor/);assert.equal(h.view(),intact);
 const road=intact.document.project.world.entities.find(e=>e.id===targetId),c=add(180,200);
 apply(h,h.previewRoad({operation:'road-create',startId:c,endId:road.payload.startId,width:3}));
 const connected=h.view(),connectedReview=h.previewRoad(q);
 assert.equal(h.view(),connected);assert.deepEqual(connectedReview.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 const connectedExpected=structuredClone(connected.document.project);connectedExpected.world.entities.find(e=>e.id===targetId).payload.width=10;
 assert.deepEqual(apply(h,connectedReview),connectedExpected);
 assert.deepEqual(h.undo().document.project,connected.document.project);assert.deepEqual(h.redo().document.project,connectedExpected);
 const {base:servedBase,served}=fixture(),protectedServed=structuredClone(servedBase);
 protectedServed.world.policies.locks.push({targetId:served.id,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(protectedServed,{operation:'road-width',targetId:served.id,width:served.payload.width+1}),/hard-protected/);
});

test('bounded split construction at arbitrary angles and large coordinates retains exact orientation',()=>{
 const bound=NW_ROAD_CONSTRUCTION_DEVIATION;assert.equal(bound,1e-9);let noncollinear=0;
 for(const a of [{x:0,y:0},{x:200,y:200},{x:99900.12345,y:-99900.23456}]){
  for(const [dx,dy] of [[40,3],[3,40],[-40,3],[40,-3],[-3,-40],[.01,40],[40,.01],[40,0],[0,40]]){
   const b={x:a.x+dx,y:a.y+dy};
   for(const d of [1,Math.PI,Math.hypot(dx,dy)-1]){
    const q=nwConstructRoadSplitPoint(a,b,d);assert(q);assert(Math.abs(q.cut-d)<=bound);
    assert(nwBoundedStraightInterior(a,b,q.p));if(nwOrientation(a,b,q.p)!==0)noncollinear++;
   }
  }
 }
 assert(noncollinear>0);
 assert.equal(nwBoundedStraightInterior({x:0,y:0},{x:40,y:0},{x:1,y:1e-8}),false);
 assert.equal(nwBoundedStraightInterior({x:0,y:0},{x:40,y:0},{x:-1,y:0}),false);
 assert.equal(nwBoundedStraightInterior({x:0,y:0},{x:40,y:0},{x:40,y:0}),false);
 assert.equal(nwConstructRoadSplitPoint({x:0,y:0},{x:40,y:0},40),null);
});
test('angled one-metre road split is an atomic reviewed edit with stable endpoints, bounded geometry and reversible merge',()=>{
 const {h,add}=crossroadsFixture(),a=add(300,300),b=add(340,303),roadReview=h.previewRoad({operation:'road-create',startId:a,endId:b,width:6});
 apply(h,roadReview);const id=roadReview.effects[0].id,before=h.view(),base=before.document.project,history=h.history(),q={operation:'road-split',targetId:id,distance:1};
 const start=base.world.entities.find(e=>e.id===a).geometry.position,end=base.world.entities.find(e=>e.id===b).geometry.position;
 const t=1/Math.hypot(end.x-start.x,end.y-start.y),oldPoint={x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t};
 assert.notEqual(nwOrientation(start,end,oldPoint),0);
 const review=h.previewRoad(q);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 h.cancelMove();assert.throws(()=>apply(h,review),/Stale/);
 const r=h.previewRoad(q),after=apply(h,r),jid=r.effects.find(e=>e.kind==='junction').id,tail=r.effects.find(e=>e.kind==='road'&&e.action==='create').id;
 const point=after.world.entities.find(e=>e.id===jid).geometry.position;
 assert(nwBoundedStraightInterior(start,end,point));assert(Math.abs(Math.hypot(point.x-start.x,point.y-start.y)-1)<=NW_ROAD_CONSTRUCTION_DEVIATION);
 assert.deepEqual(after.world.entities.filter(e=>![id,jid,tail].includes(e.id)),base.world.entities.filter(e=>e.id!==id));
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.policies,base.world.policies);
 assert.equal(after.world.entities.find(e=>e.id===id).payload.endId,jid);assert.equal(after.world.entities.find(e=>e.id===tail).payload.startId,jid);
 assert.equal(after.world.entities.find(e=>e.id===tail).payload.endId,b);
 const res=nwReserveRoadEdit(base,q),forged=structuredClone(after);
 forged.world.entities.find(e=>e.id===jid).geometry.position.y+=1e-5;
 assert.throws(()=>nwVerifyRoadEditDelta(base,forged,q,res,r.effects),/split entity delta/);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
 assert.deepEqual(h.undo().document.project.world.entities,base.world.entities);assert.deepEqual(h.redo().document.project,after);
 const merge=h.previewRoad({operation:'road-merge',targetId:jid}),merged=apply(h,merge);
 assert(!merged.world.entities.some(e=>e.id===jid));
 assert.equal(merged.world.entities.filter(e=>e.kind==='road'&&[a,b].includes(e.payload.startId)&&[a,b].includes(e.payload.endId)).length,1);
});


// U-08C uses an existing qualified served-road fixture. Replay the
// collection independently even when the preservation agenda wins.
test('U-08C road reshaping uses exact staged provider inventory and fixed lifecycle replay',()=>{
 const {base,served}=fixture(),get=(p,id)=>p.world.entities.find(e=>e.id===id),a=get(base,served.payload.startId).geometry.position,b=get(base,served.payload.endId).geometry.position;
 const i=nwNormalizeRoadEdit({operation:'road-reshape',targetId:served.id,interior:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2+.5}],allowAccessLoss:true}),m=nwCreateStructureMeter();
 const stage=(p,m)=>nwStageRoadReshapeAccessRecovery(p,i,m),build=(p,m)=>nwBuildRoadEdit(p,i,nwReserveRoadEdit(p,i,m),m);
 const rows=nwInventoryAccessRecovery(base,stage(base,m),m);
 assert(rows.length>0);assert(rows.some(r=>r.causes.includes('provider')));
 const chosen=nwChooseAccessRecoveryCollection(base,stage,build,m,true),p=chosen.proposal.project;
 assert.equal(chosen.plan.rows.length,rows.length);
 assert.deepEqual(get(p,served.id),{...served,geometry:{...served.geometry,interior:i.interior.map(v=>({...v,z:0}))}});
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildRoadEdit(base,i,chosen.plan).project),nwCanonicalWorldBytes(p));
 assert.deepEqual(nwVerifyRoadEditDelta(base,p,i,chosen.plan,chosen.proposal.effects),chosen.proposal.effects);
 assert.throws(()=>nwBuildRoadEdit(base,{...i,allowAccessLoss:false},chosen.plan),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:rows[0].pathId,aspect:'existence'});
 assert.throws(()=>nwBuildRoadEdit(locked,i,chosen.plan),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 const altered=structuredClone(p);get(altered,served.id).payload.width+=.1;
 assert.throws(()=>nwVerifyRoadEditDelta(base,altered,i,chosen.plan,chosen.proposal.effects));
});
test('U-08C host road reshape preserves exact roots and truthful access outcomes',()=>{
 const {host:h,base,served}=fixture(),get=(p,id)=>p.world.entities.find(e=>e.id===id),a=get(base,served.payload.startId).geometry.position,b=get(base,served.payload.endId).geometry.position;
 const q={operation:'road-reshape',targetId:served.id,interior:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2+.5}],allowAccessLoss:true},before=h.view();
 const chosen=nwChooseRoadReshapeLifecycle(base,q),r=h.previewRoad(q);
 assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');
 assert.equal(h.view(),before);
 assert.throws(()=>h.applyMove(r,r.effects.slice(1).map(e=>e.id)),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.equal(h.view(),before);
 const after=apply(h,h.previewRoad(q));
 assert.deepEqual(nwCanonicalWorldBytes(after),nwCanonicalWorldBytes(chosen.proposal.project));
 const lost=base.world.entities.filter(e=>e.kind==='building'&&!after.world.relations.some(x=>x.kind==='access-binding'&&x.sourceId===e.id)).map(e=>e.id).sort();
 assert.deepEqual(lost,r.connectivity.authorizedLossIds);
 const undone=h.undo().document.project;assert.deepEqual(undone.world.entities,base.world.entities);assert.deepEqual(undone.world.relations,base.world.relations);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
});
test('U-08C invalid root geometry, protected root and invalid opt-in never become recovery successes',()=>{
 const {host:h,base,served}=fixture(),a=base.world.entities.find(e=>e.id===served.payload.startId).geometry.position,b=base.world.entities.find(e=>e.id===served.payload.endId).geometry.position;
 const q={operation:'road-reshape',targetId:served.id,interior:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2+.5}],allowAccessLoss:true},before=h.view();
 assert.throws(()=>h.previewRoad({...q,allowAccessLoss:'yes'}),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>h.previewRoad({...q,interior:[{x:a.x,y:a.y}]}));assert.equal(h.view(),before);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:served.id,aspect:'geometry'});
 assert.throws(()=>nwChooseRoadReshapeLifecycle(locked,q),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 assert.throws(()=>nwChooseRoadReshapeLifecycle(base,q,nwCreateStructureMeter(600001)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
});

test('CW-2 connected unequal-width bend, T, Y and X edits preserve every other record and exact history',()=>{
 for(const layout of [[[0,-40]],[[40,0],[0,-40]],[[40,25],[0,-40]],[[40,0],[0,-40],[0,40]]]){
  const {h,add}=crossroadsFixture(),j=add(400,400),end=add(340,420);
  const make=(startId,endId,width)=>{const r=h.previewRoad({operation:'road-create',startId,endId,width});apply(h,r);return r.effects[0].id;};
  const targetId=make(j,end,6);
  apply(h,h.previewRoad({operation:'road-reshape',targetId,interior:[{x:365,y:400}]}));
  for(const [i,[x,y]] of layout.entries())make(add(400+x,400+y),j,4+i);
  for(const width of [12,3]){
   const before=h.view(),base=before.document.project,q=nwNormalizeRoadEdit({operation:'road-width',targetId,width});
   const res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res),expected=structuredClone(base);
   expected.world.entities.find(e=>e.id===targetId).payload.width=width;
   assert.deepEqual(out.project,expected);assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
   const wrong=structuredClone(out.project);wrong.world.entities.find(e=>e.kind==='road'&&e.id!==targetId).payload.width+=1;
   assert.throws(()=>nwVerifyRoadEditDelta(base,wrong,q,res,out.effects),/entity delta/);
   let r=h.previewRoad(q);assert.equal(h.view(),before);h.cancelMove();assert.throws(()=>apply(h,r),/Stale/);
   r=h.previewRoad(q);assert.deepEqual(apply(h,r),expected);
   assert.deepEqual(h.undo().document.project,base);assert.deepEqual(h.redo().document.project,expected);
   assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(expected));
  }
 }
});
test('CW-2 refuses connected corridor recontact and insufficient local separation atomically',()=>{
 for(const acute of [false,true]){
  const {h,add}=crossroadsFixture(),j=add(400,400),end=add(440,400),otherEnd=add(acute?440:430,acute?403:405);
  const make=(startId,endId,width)=>{const r=h.previewRoad({operation:'road-create',startId,endId,width});apply(h,r);return r.effects[0].id;};
  const targetId=make(j,end,2),other=make(j,otherEnd,2);
  if(!acute)apply(h,h.previewRoad({operation:'road-reshape',targetId:other,interior:[{x:400,y:430},{x:430,y:430}]}));
  const before=h.view();
  assert.throws(()=>h.previewRoad({operation:'road-width',targetId,width:12}),/junction corridor contact|outside permitted shared junction/);
  assert.equal(h.view(),before);
  assert.doesNotThrow(()=>h.previewRoad({operation:'road-width',targetId,width:1}));
  assert.equal(h.view(),before);h.cancelMove();
 }
});


test('DC-3A host review atomically applies multiple exact crossings and preserves allocation through undo',()=>{
 const {host:h}=fixture(),add=q=>{const r=h.previewRoad(q);apply(h,r);return r.effects.find(e=>e.action==='create').id;};
 const j=(x,y)=>add({operation:'junction-create',x,y});
 const r=add({operation:'road-create',startId:j(400,400),endId:j(500,400),width:6});
 for(const x of [430,470])add({operation:'road-create',startId:j(x,410),endId:j(x,470),width:6});
 const before=h.view(),q={operation:'road-reshape',targetId:r,interior:[{x:410,y:440},{x:490,y:440}]};
 let review=h.previewRoad(q);assert.equal(h.view(),before);assert.equal(review.effects.filter(e=>e.action==='create').length,6);
 h.cancelMove();assert.equal(h.view(),before);assert.throws(()=>apply(h,review),/Stale/);
 review=h.previewRoad(q);assert.throws(()=>h.applyMove(review,[r]),/consent/);assert.equal(h.view(),before);
 const after=apply(h,h.previewRoad(q)),allocation=after.world.allocation;
 assert.equal(allocation.namespaces[0].highWater,before.document.project.world.allocation.namespaces[0].highWater+6);
 assert.deepEqual(h.undo().document.project,{...before.document.project,world:{...before.document.project.world,allocation}});
 assert.deepEqual(h.redo().document.project,after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
});


test('DC-4A dynamic crossroads retains stationary served-road paths and remaps downstream stations',()=>{
 const {host:h,served}=fixture(),add=q=>{const r=h.previewRoad(q);apply(h,r);return r.effects.find(e=>e.action==='create').id;};
 const a=h.view().document.project.world.entities.find(e=>e.id===served.payload.startId).geometry.position;
 const x=a.x+24,j1=add({operation:'junction-create',x,y:a.y-24}),j2=add({operation:'junction-create',x,y:a.y-12});
 add({operation:'road-create',startId:j1,endId:j2,width:2});
 const before=h.view(),base=before.document.project,q={targetId:j2,dx:0,dy:36,allowClearance:false};
 const stations=base.world.relations.filter(r=>r.kind==='connection'&&r.targetId===served.id);
 assert(stations.some(r=>r.payload.targetPort.distance>24));
 const review=h.previewCoordinated(q);assert.equal(review.strategy,'dynamic-crossroads');assert.equal(h.view(),before);
 assert(review.effects.some(e=>e.kind==='connection'&&e.action==='rebind'));
 assert(review.effects.every(e=>e.kind!=='building'&&e.kind!=='accessPath'));
 const after=apply(h,review),tail=after.world.entities.find(e=>e.kind==='road'&&e.id!==served.id&&e.payload.endId===served.payload.endId&&!base.world.entities.some(x=>x.id===e.id));assert(tail);
 for(const edge of base.world.relations){
  const next=after.world.relations.find(e=>e.id===edge.id);
  if(edge.kind==='connection'&&edge.targetId===served.id&&edge.payload.targetPort.distance>24)assert.deepEqual(next,{...edge,targetId:tail.id,payload:{...edge.payload,targetPort:{...edge.payload.targetPort,distance:edge.payload.targetPort.distance-24}}});
  else assert.deepEqual(next,edge);
 }
 assert.deepEqual(after.world.entities.filter(e=>['building','accessPath'].includes(e.kind)),base.world.entities.filter(e=>['building','accessPath'].includes(e.kind)));
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
 assert.deepEqual(h.undo().document.project.world.relations,base.world.relations);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
});


test('junction weld of a reopened native archive preserves allocation and verifies exact consent',()=>{
 const {h,a,c,add}=crossroadsFixture(),end=add(180,180);
 const r=h.previewRoad({operation:'road-create',startId:c,endId:end,width:4});apply(h,r);
 const roadId=r.effects[0].id,q=nwNormalizeRoadEdit({operation:'junction-weld',sourceId:c,targetId:a});
 // Canonical archive serialization orders object keys differently from
 // nwPlanAddresses. A no-allocation weld must preserve the accepted bytes.
 h.open(h.save());
 const before=h.view(),base=before.document.project,res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res);
 assert.deepEqual(res.addresses,[]);
 assert.notEqual(JSON.stringify(base.world.allocation),JSON.stringify(res.allocation));
 assert.deepEqual(out.project.world.allocation,base.world.allocation);
 assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
 const altered=structuredClone(out.project);altered.world.allocation.namespaces[0].highWater++;
 assert.throws(()=>nwVerifyRoadEditDelta(base,altered,q,res,out.effects),e=>e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');
 const falseReservation=structuredClone(res);falseReservation.allocation.namespaces[0].highWater++;
 assert.throws(()=>nwVerifyRoadEditDelta(base,out.project,q,falseReservation,out.effects),/allocation reservation differs/);
 const review=h.previewRoad(q);assert.equal(h.view(),before);
 assert.throws(()=>h.applyMove(review,[roadId]),/consent/);assert.equal(h.view(),before);
 const committed=apply(h,h.previewRoad(q));
 assert(!committed.world.entities.some(e=>e.id===c));
 assert.equal(committed.world.entities.find(e=>e.id===roadId).payload.startId,a);
 assert.deepEqual(committed.world.allocation,base.world.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(committed));
});


test('Royal Roadbuilder creates detached chain and standalone junction with exact effects, consent and history',()=>{
 const {host:h}=fixture(),q={operation:'road-draw',nodes:[{x:300,y:300},{x:340,y:300},{x:340,y:340}],width:6},before=h.view(),base=before.document.project;
 const review=h.previewRoad(q);assert.equal(h.view(),before);assert.equal(review.effects.filter(e=>e.kind==='junction').length,3);assert.equal(review.effects.filter(e=>e.kind==='road').length,2);
 const res=nwReserveRoadEdit(base,nwNormalizeRoadEdit(q)),proposal=nwBuildRoadEdit(base,nwNormalizeRoadEdit(q),res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,proposal.project,proposal.intent,res,proposal.effects),proposal.effects);
 assert.throws(()=>nwVerifyRoadEditDelta(base,proposal.project,proposal.intent,res,proposal.effects.slice(1)),/drawing exact delta/);
 assert.throws(()=>h.applyMove(review,review.effects.slice(1).map(e=>e.id)),/consent/);
 assert.equal(h.view(),before);const committed=apply(h,h.previewRoad(q));
 assert.equal(committed.world.entities.length,base.world.entities.length+5);
 const created=committed.world.entities.filter(e=>!base.world.entities.some(x=>x.id===e.id)),end=created.find(e=>e.kind==='junction'&&e.geometry.position.x===340&&e.geometry.position.y===340);
 const ext=apply(h,h.previewRoad({operation:'road-draw',nodes:[{junctionId:end.id},{x:380,y:340}],width:6}));
 assert(ext.world.entities.some(e=>e.kind==='road'&&e.payload.startId===end.id));
 const single=apply(h,h.previewRoad({operation:'road-draw',nodes:[{x:420,y:420}],width:6}));
 assert.equal(single.world.entities.length,ext.world.entities.length+1);
 assert.deepEqual(h.undo().document.project.world.entities,ext.world.entities);
 assert.deepEqual(h.redo().document.project.world.entities,single.world.entities);
 const crossing=h.previewRoad({operation:'road-draw',nodes:[{x:320,y:280},{x:320,y:320}],width:6});
 assert.equal(crossing.effects.filter(e=>e.action==='create').length,6);h.cancelMove();
 assert.throws(()=>h.previewRoad({operation:'road-draw',nodes:[{x:310,y:300},{x:330,y:300}],width:6}),/overlap|corridor/);
 assert.throws(()=>nwNormalizeRoadEdit({operation:'road-draw',nodes:[{x:0,y:0,extra:true}],width:6}),/drawing node/);
});

// RR-B05: actual owner archive, proposed eastern connector between saved junctions.
test('RR-B05 road draw and road-create recover obstructed access without retiring identities',async()=>{
 const {readFileSync}=await import('node:fs');
 const raw=readFileSync(new URL('./fixtures/royal-renovations/rr-b05.json',import.meta.url));
 const base=JSON.parse(raw.toString()).project,w=base.world,id=n=>w.entities.find(e=>e.id.endsWith(':'+n)).id;
 const a=id(104),b=id(100),path=id(192),building=id(189),edge=w.relations.find(r=>r.id.endsWith(':191'));
 const draw={operation:'road-draw',nodes:[{junctionId:a},{junctionId:b}],width:6};
 for(const q of [draw,{operation:'road-create',startId:b,endId:a,width:6}]){
  const i=nwNormalizeRoadEdit(q),res=nwReserveRoadEdit(base,i),out=nwBuildRoadEdit(base,i,res);
  assert.equal(res.strategy,'road-creation-access');
  const newRoad=out.project.world.entities.find(e=>!w.entities.some(x=>x.id===e.id)),next=out.project.world.entities.find(e=>e.id===path),conn=out.project.world.relations.find(r=>r.id===edge.id);
  assert.equal(newRoad.kind,'road');assert.equal(conn.targetId,newRoad.id);assert.equal(next.geometry.points.length,2);
  assert.deepEqual(next.geometry.points[0],w.entities.find(e=>e.id===path).geometry.points[0]);
  assert.equal(next.geometry.points[1].x,147);assert.equal(next.geometry.points[1].y,next.geometry.points[0].y);
  assert.deepEqual(out.effects.map(e=>[e.kind,e.action]).sort(),[['accessPath','reshape'],['connection','rebind'],['road','create']]);
  for(const e of w.entities)if(e.id!==path)assert.deepEqual(out.project.world.entities.find(x=>x.id===e.id),e);
  for(const r of w.relations)if(r.id!==edge.id)assert.deepEqual(out.project.world.relations.find(x=>x.id===r.id),r);
  nwVerifyRoadEditDelta(base,out.project,i,res,out.effects);
  assert.throws(()=>nwVerifyRoadEditDelta(base,out.project,i,res,out.effects.slice(1)),/delta differs/);
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:path,aspect:'geometry'});
  assert.throws(()=>nwReserveRoadEdit(locked,i),/hard-protected/);
 }
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});host.open(raw);
 const before=host.view().document.project,review=host.previewRoad(draw);
 assert.equal(host.view().document.project,before);assert.throws(()=>host.applyMove(review,[]),/consent/);
 const after=apply(host,host.previewRoad(draw));assert.equal(after.world.entities.length,before.world.entities.length+1);
 const undo=host.undo().document.project;assert.deepEqual(undo.world.entities,before.world.entities);assert.deepEqual(undo.world.relations,before.world.relations);
 assert.deepEqual(nwCanonicalWorldBytes(host.redo().document.project),nwCanonicalWorldBytes(after));
});

test('Royal Cut II partitions a polyline exactly, promotes vertices and rejects forged deltas',()=>{
 for(const [distance,point,left,right] of [
  [35,{x:328,y:309,z:0},[{x:320,y:315,z:0}],[{x:340,y:300,z:0}]],
  [25,{x:320,y:315,z:0},[],[{x:340,y:300,z:0}]],
  [50,{x:340,y:300,z:0},[{x:320,y:315,z:0}],[]],
  [80,{x:370,y:300,z:0},[{x:320,y:315,z:0},{x:340,y:300,z:0}],[]]
 ]){
  const {h,add}=crossroadsFixture(),startId=add(300,300),endId=add(400,300);
  const r=h.previewRoad({operation:'road-create',startId,endId,width:2});apply(h,r);const targetId=r.effects[0].id;
  apply(h,h.previewRoad({operation:'road-reshape',targetId,interior:[{x:320,y:315},{x:340,y:300}]}));
  const before=h.view(),base=before.document.project,q={operation:'road-split',targetId,distance};
  const res=nwReserveRoadEdit(base,q),candidate=nwBuildRoadEdit(base,q,res);
  assert.deepEqual(nwVerifyRoadEditDelta(base,candidate.project,q,res,candidate.effects),candidate.effects);
  let review=h.previewRoad(q);assert.equal(h.view(),before);h.cancelMove();assert.throws(()=>apply(h,review),/Stale/);
  review=h.previewRoad(q);assert.throws(()=>h.applyMove(review,[targetId]),/consent/);
  const after=apply(h,h.previewRoad(q)),find=(p,id)=>p.world.entities.find(e=>e.id===id),j=review.effects.find(e=>e.kind==='junction').id,tail=review.effects.find(e=>e.kind==='road'&&e.action==='create').id;
  assert.deepEqual(find(after,j).geometry.position,point);
  const old=find(base,targetId);
  assert.deepEqual(find(after,targetId),{...old,geometry:{...old.geometry,interior:left},payload:{...old.payload,endId:j}});
  assert.deepEqual(find(after,tail),{...old,id:tail,origin:'authored',geometry:{...old.geometry,interior:right},payload:{...old.payload,startId:j}});
  const forged=structuredClone(candidate.project);find(forged,targetId).geometry.interior.push({x:301,y:301,z:0});
  assert.throws(()=>nwVerifyRoadEditDelta(base,forged,q,res,candidate.effects),/split entity delta/);
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId,aspect:'geometry'});
  assert.throws(()=>nwReserveRoadEdit(locked,q),/hard-protected/);
  assert.deepEqual(h.undo().document.project,{...base,world:{...base.world,allocation:after.world.allocation}});
  assert.deepEqual(h.redo().document.project,after);
  assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(after));
 }
});

test('Inactive native F complex actual2Klayout preserves all six lifecycles and original independent law',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('complex',{runtime:inactiveFRuntime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert(x[k].success);assert.equal(x[k].limit,4000000);}}console.log('NATIVE_F_LAYOUT '+JSON.stringify(r));
});

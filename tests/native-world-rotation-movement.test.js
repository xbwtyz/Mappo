import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(){let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});h.generate({preset:'small',seed:42,name:'Rotation Then Movement'});const w=h.view().document.project.world,road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);const r=h.previewRotation({operation:'rotate',targetIds:[road.id],angleDegrees:1});h.applyMove(r,r.effects.map(e=>e.id));const away=h.previewRotation({operation:'rotate',targetIds:[binding.sourceId],angleDegrees:180});h.applyMove(away,away.effects.map(e=>e.id));assert.equal(h.view().document.project.world.entities.find(e=>e.id===binding.targetId).geometry.points.length,4);return {h,road,buildingId:binding.sourceId,pathId:binding.targetId};}
function commit(h,r){const base=h.view(),before=base.document.project,after=h.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(after.document.project,nwCreateStructureMeter());assert.equal(after.revision,base.revision+1);assert(!r.effects.some(e=>e.action==='retire'||e.action==='create'));h.undo();assert.deepEqual(h.view().document.project,before);h.redo();assert.deepEqual(h.view().document.project,after.document.project);return after;}
test('road rotation leaves four-point access routes movable by repeated single-building translations',()=>{
 const {h,buildingId,pathId}=fixture();
 for(const dx of [1,-1,0.5,-0.5]){
  const before=h.view(),b=before.document.project.world.entities.find(e=>e.id===buildingId);
  const r=h.previewCoordinated({targetId:buildingId,dx,dy:0,allowClearance:false});assert.equal(h.view(),before);
  const after=commit(h,r);assert.equal(after.document.project.world.entities.find(e=>e.id===buildingId).geometry.transform.x,b.geometry.transform.x+dx);
  assert(after.document.project.world.entities.find(e=>e.id===pathId).geometry.points.length<=4);
 }
});
test('roads and junctions remain movable after their rotation created two-bend access',()=>{
 const {h,road}=fixture();
 for(const q of [{targetId:road.id,dx:0,dy:0.5},{targetId:road.payload.endId,dx:0,dy:0.5}])commit(h,h.previewCoordinated({...q,allowClearance:false}));
});
test('group movement uses the same expanded route contract after road and building rotations',()=>{
 const {h,buildingId}=fixture(),parcel=h.view().document.project.world.entities.find(e=>e.kind==='parcel');
 commit(h,h.previewGroup({operation:'group-translate',targetIds:[buildingId,parcel.id],dx:1,dy:0}));
 const turn=h.previewRotation({operation:'rotate',targetIds:[buildingId],angleDegrees:37});commit(h,turn);
 commit(h,h.previewCoordinated({targetId:buildingId,dx:0.5,dy:0,allowClearance:false}));
 commit(h,h.previewGroup({operation:'group-translate',targetIds:[buildingId,parcel.id],dx:-0.5,dy:0}));
});
test('expanded route geometry locks still refuse later movement atomically',()=>{
 const {h,buildingId,pathId}=fixture(),p=h.previewPolicy({kind:'lock',targetId:pathId,aspect:'geometry',enabled:true});h.applyMove(p,p.effects.map(e=>e.id));const base=h.view(),history=h.history();
 assert.throws(()=>h.previewCoordinated({targetId:buildingId,dx:1,dy:0,allowClearance:false}));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
});

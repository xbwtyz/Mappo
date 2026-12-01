import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(){let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});h.generate({preset:'medium',seed:42,name:'Simple Access'});const w=h.view().document.project.world,road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);return {h,road,buildingId:binding.sourceId,pathId:binding.targetId};}
function apply(h,r){return h.applyMove(r,r.effects.map(e=>e.id));}
test('slightly angled road uses one access bend and straight alignment restores a straight route',()=>{
 const {h,road,buildingId,pathId}=fixture();
 assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,2);
 apply(h,h.previewRotation({operation:'rotate',targetIds:[road.id],angleDegrees:1}));
 assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,3);
 const before=h.view();apply(h,h.previewCoordinated({targetId:buildingId,dx:1,dy:0,allowClearance:false}));
 assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,3);
 h.undo();assert.deepEqual(h.view().document.project,before.document.project);h.redo();
 apply(h,h.previewRotation({operation:'rotate',targetIds:[road.id],angleDegrees:-1}));
 assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,2);
 const restored=h.view().document.project;
 nwValidateRelationships(restored,nwCreateStructureMeter());
 h.undo();assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,3);
 h.redo();assert.deepEqual(h.view().document.project,restored);
});
test('turning an entrance away from its road retains the required two-bend bypass',()=>{
 const {h,buildingId,pathId}=fixture(),before=h.view();
 const r=h.previewRotation({operation:'rotate',targetIds:[buildingId],angleDegrees:180});assert.equal(h.view(),before);apply(h,r);
 assert.equal(h.view().document.project.world.entities.find(e=>e.id===pathId).geometry.points.length,4);
 nwValidateRelationships(h.view().document.project,nwCreateStructureMeter());
 h.undo();assert.deepEqual(h.view().document.project,before.document.project);
});

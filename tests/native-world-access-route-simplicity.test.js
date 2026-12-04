import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildRotation,nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwGroupRouteScores,nwGroupRouteImproves } from '../src/native/world-access.js';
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
test('turning an entrance away preserves the original two-bend fallback and admits only a better verified replacement',()=>{
 const {h,buildingId,pathId}=fixture(),before=h.view(),base=before.document.project,q={operation:'rotate',targetIds:[buildingId],angleDegrees:180},m=nwCreateStructureMeter();
 const fallback=nwBuildRotation(base,q,m,'same-provider');
 assert.equal(fallback.project.world.entities.find(e=>e.id===pathId).geometry.points.length,4);
 nwVerifyRotationDelta(base,fallback.project,q,fallback.effects,m,'same-provider');
 const binding=base.world.relations.find(e=>e.kind==='access-binding'&&e.targetId===pathId),edge=base.world.relations.find(e=>e.kind==='connection'&&e.sourceId===pathId);
 const paths=new Map([[pathId,{connectionId:edge.id,originalId:edge.targetId,entranceEnd:binding.payload.providerPort.end}]]);
 const r=h.previewRotation(q);assert.equal(h.view(),before);apply(h,r);
 const after=h.view().document.project;
 if(r.strategy==='same-provider')assert.deepEqual(after,fallback.project);
 else{
  assert.equal(r.strategy,'alternate-provider');
  assert(nwGroupRouteImproves(nwGroupRouteScores(paths,fallback.project,m).scores,nwGroupRouteScores(paths,after,m).scores,m));
 }
 nwValidateRelationships(after,nwCreateStructureMeter());
 h.undo();assert.deepEqual(h.view().document.project,before.document.project);
 h.redo();assert.deepEqual(h.view().document.project,after);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwBuildRotation,nwChooseRotation,nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwGroupRouteScores,nwGroupRouteImproves } from '../src/native/world-access.js';
function fixture(){let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});h.generate({preset:'small',seed:42,name:'Rotation Recovery'});return h;}
const code=name=>e=>e.diagnostic?.code===name;
test('same-provider rotation repair restores access at the exact road angle with atomic history',()=>{
 const h=fixture(),base=h.view(),road=base.document.project.world.entities.find(e=>e.kind==='road'),q={operation:'rotate',targetIds:[road.id],angleDegrees:1};
 assert.throws(()=>nwBuildRotation(base.document.project,q,nwCreateStructureMeter()));
 const review=h.previewRotation(q);assert.equal(review.strategy,'same-provider');assert.equal(h.view(),base);
 assert(review.effects.some(e=>e.kind==='accessPath'));assert(review.effects.some(e=>e.kind==='connection'));
 const after=h.applyMove(review,review.effects.map(e=>e.id));assert.equal(h.history().undo,1);
 assert.equal(after.document.project.world.entities.length,base.document.project.world.entities.length);
 assert.deepEqual(after.document.project.world.relations.map(r=>[r.id,r.sourceId,r.targetId]),base.document.project.world.relations.map(r=>[r.id,r.sourceId,r.targetId]));
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
});
test('reviewed preservation strategy replays deterministically and independent admission catches forged stations',()=>{
 const h=fixture(),base=h.view().document.project,road=base.world.entities.find(e=>e.kind==='road'),q={operation:'rotate',targetIds:[road.id],angleDegrees:1};
 const chosen=nwChooseRotation(base,q,nwCreateStructureMeter());assert.equal(chosen.strategy,'same-provider');
 const replay=nwBuildRotation(base,q,nwCreateStructureMeter(),chosen.strategy);
 assert.deepEqual(replay.project,chosen.proposal.project);assert.deepEqual(replay.effects,chosen.proposal.effects);
 nwVerifyRotationDelta(base,replay.project,q,replay.effects,nwCreateStructureMeter(),chosen.strategy);
 const forged=structuredClone(replay.project);forged.world.relations.find(r=>r.kind==='connection').payload.targetPort.distance+=1;
 assert.throws(()=>nwVerifyRotationDelta(base,forged,q,replay.effects,nwCreateStructureMeter(),chosen.strategy),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwChooseRotation(base,q,nwCreateStructureMeter(10)),code('RESOURCE_EXHAUSTED'));
});
test('route permission denial aborts recovery without accepted changes',()=>{
 const h=fixture(),w=h.view().document.project.world,road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id),pathId=connection.sourceId;
 const p=h.previewPolicy({kind:'rule',targetId:pathId,actor:'automated',action:'reshape',decision:'deny'});h.applyMove(p,p.effects.map(e=>e.id));const base=h.view(),history=h.history();
 assert.throws(()=>h.previewRotation({operation:'rotate',targetIds:[road.id],angleDegrees:1}),code('AUTHORITY_RESTRICTION'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
});

test('fresh-city quarter-turn buildings retain a verified perpendicular fallback or strictly improve it',()=>{
 for(const preset of ['small','medium','large'])for(const angleDegrees of [90,-90]){
  const h=fixture();h.generate({preset,seed:42,name:'Fresh Quarter Turn'});const base=h.view(),building=base.document.project.world.entities.find(e=>e.kind==='building');
  const binding=base.document.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=base.document.project.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
  const q={operation:'rotate',targetIds:[building.id],angleDegrees},m=nwCreateStructureMeter();
  const fallback=nwBuildRotation(base.document.project,q,m,'same-provider'),fp=fallback.project.world.entities.find(e=>e.id===binding.targetId);
  assert.equal(fp.geometry.points.length,3);assert.equal(fallback.project.world.relations.find(r=>r.id===connection.id).targetId,connection.targetId);
  nwVerifyRotationDelta(base.document.project,fallback.project,q,fallback.effects,m,'same-provider');
  const review=h.previewRotation(q);assert.equal(h.view(),base);
  const after=h.applyMove(review,review.effects.map(e=>e.id)),project=after.document.project;
  if(review.strategy==='same-provider')assert.deepEqual(project,fallback.project);
  else{
   assert.equal(review.strategy,'alternate-provider');
   const paths=new Map([[binding.targetId,{connectionId:connection.id,originalId:connection.targetId,entranceEnd:binding.payload.providerPort.end}]]);
   assert(nwGroupRouteImproves(nwGroupRouteScores(paths,fallback.project,m).scores,nwGroupRouteScores(paths,project,m).scores,m));
  }
  assert.equal(after.document.project.world.entities.length,base.document.project.world.entities.length);
  h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
 }
});

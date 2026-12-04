import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwPosePoint } from '../src/native/world-pose.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(){let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});h.generate({preset:'medium',seed:42,name:'Full Rotation'});return h;}
function check(h,id){
 const p=h.view().document.project,w=p.world,b=w.entities.find(e=>e.id===id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=w.entities.find(e=>e.id===binding.targetId),entry=path.geometry.points[binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1],port=b.payload.ports.find(e=>e.key===binding.payload.entrance.key);
 assert.deepEqual({x:entry.x,y:entry.y},nwPosePoint(port.point,b.geometry.transform));nwValidateRelationships(p,nwCreateStructureMeter());
 assert(path.geometry.points.length<=4);assert.equal(w.entities.length,90);
}
test('owner regression four consecutive quarter turns retain functional access and exact history',()=>{
 const h=fixture(),id=h.view().document.project.world.entities.find(e=>e.kind==='building').id;
 for(let turn=0;turn<4;turn++){
  const base=h.view(),r=h.previewRotation({operation:'rotate',targetIds:[id],angleDegrees:90});assert.equal(h.view(),base);
  const after=h.applyMove(r,r.effects.map(e=>e.id));check(h,id);h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
 }
 assert.equal(h.history().undo,4);
});
test('generated building can face every ten-degree heading around the full circle',()=>{
 const h=fixture(),bytes=h.save(),id=h.view().document.project.world.entities.find(e=>e.kind==='building').id;
 for(let heading=10;heading<360;heading+=10){
  h.open(bytes);const angleDegrees=heading>180?heading-360:heading;
  const r=h.previewRotation({operation:'rotate',targetIds:[id],angleDegrees});h.applyMove(r,r.effects.map(e=>e.id));check(h,id);
 }
});
test('arbitrary repeated turns preserve access and invalid departure still fails independent world validation',()=>{
 const h=fixture(),id=h.view().document.project.world.entities.find(e=>e.kind==='building').id;
 for(const angleDegrees of [17,39,71,53,-29,109,-77]){
  const r=h.previewRotation({operation:'rotate',targetIds:[id],angleDegrees});h.applyMove(r,r.effects.map(e=>e.id));check(h,id);
 }
 const forged=structuredClone(h.view().document.project),binding=forged.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=forged.world.entities.find(e=>e.id===binding.targetId),index=binding.payload.providerPort.end==='start'?1:path.geometry.points.length-2;
 path.geometry.points[index].x+=0.1;
 assert.throws(()=>nwValidateRelationships(forged,nwCreateStructureMeter()));
});

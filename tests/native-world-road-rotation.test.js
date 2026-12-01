import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
function fixture(clear=true){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 h.generate({preset:'small',seed:42,name:'Road Rotation'});
 if(clear){
  const doc=structuredClone(h.view().document),w=doc.project.world;
  w.entities=w.entities.filter(e=>!['building','accessPath'].includes(e.kind));const ids=new Set(w.entities.map(e=>e.id));
  w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));h.open(nwEncodeNativeDocument(doc));
 }
 return h;
}
const request=id=>({operation:'rotate',targetIds:[id],angleDegrees:90});
const code=name=>e=>e.diagnostic?.code===name;
test('road rotation changes real shared junctions and inventories neighboring road effects once',()=>{
 const h=fixture(),base=h.view(),w=base.document.project.world,road=w.entities.find(e=>e.kind==='road'),q=request(road.id),review=h.previewRotation(q);
 const ends=[road.payload.startId,road.payload.endId],neighbor=w.entities.find(e=>e.kind==='road'&&e.id!==road.id);
 assert.equal(h.view(),base);assert.equal(new Set(review.effects.map(e=>e.id)).size,review.effects.length);
 for(const id of [road.id,...ends])assert.equal(review.effects.find(e=>e.id===id).action,'rotate');
 assert.equal(review.effects.find(e=>e.id===neighbor.id).action,'reshape');
 const after=h.applyMove(review,review.effects.map(e=>e.id)),rows=after.document.project.world.entities;
 const start=w.entities.find(e=>e.id===ends[0]).geometry.position,end=w.entities.find(e=>e.id===ends[1]).geometry.position;
 const cx=(start.x+end.x)/2,cy=(start.y+end.y)/2;
 for(const id of ends){const old=w.entities.find(e=>e.id===id).geometry.position,next=rows.find(e=>e.id===id).geometry.position;assert.deepEqual(next,{x:cx-(old.y-cy),y:cy+(old.x-cx),z:0});}
 assert.deepEqual(rows.find(e=>e.id===neighbor.id),neighbor);
 assert.equal(h.history().undo,1);h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
 const withoutNeighbor=review.effects.filter(e=>e.id!==neighbor.id);
 assert.throws(()=>nwVerifyRotationDelta(base.document.project,after.document.project,q,withoutNeighbor,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('implicit endpoint rotate rules and adjacent road locks reject the entire transaction',()=>{
 for(const mode of ['endpoint','neighbor']){
  const h=fixture(),w=h.view().document.project.world,road=w.entities.find(e=>e.kind==='road'),neighbor=w.entities.find(e=>e.kind==='road'&&e.id!==road.id);
  const policy=mode==='endpoint'?{kind:'rule',targetId:road.payload.startId,actor:'automated',action:'rotate',decision:'deny'}:{kind:'lock',targetId:neighbor.id,aspect:'geometry',enabled:true};
  const p=h.previewPolicy(policy);h.applyMove(p,p.effects.map(e=>e.id));const base=h.view(),history=h.history();
  assert.throws(()=>h.previewRotation(request(road.id)),code('AUTHORITY_RESTRICTION'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 }
});
test('existing required access must remain valid before a road turn can be reviewed',()=>{
 const h=fixture(false),base=h.view(),road=base.document.project.world.entities.find(e=>e.kind==='road');
 assert.throws(()=>h.previewRotation(request(road.id)));assert.equal(h.view(),base);assert.equal(h.history().undo,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildRotation,nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
function fixture(mode='roads'){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 h.generate({preset:'small',seed:42,name:'Group Rotation'});
 const doc=structuredClone(h.view().document),w=doc.project.world;
 if(mode==='roads')w.entities=w.entities.filter(e=>!['building','accessPath'].includes(e.kind));
 if(mode==='buildings'){
  w.entities=w.entities.filter(e=>e.kind!=='accessPath');
  for(const e of w.entities)if(e.kind==='building')e.payload.functionalClass='decorative';
 }
 const ids=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));
 h.open(nwEncodeNativeDocument(doc));return h;
}
const request=ids=>({operation:'rotate',targetIds:ids,angleDegrees:90});
const code=name=>e=>e.diagnostic?.code===name;
test('connected roads rotate about one pivot with a deduplicated explicitly selected junction',()=>{
 const h=fixture(),base=h.view(),w=base.document.project.world,roads=w.entities.filter(e=>e.kind==='road');
 const shared=[roads[0].payload.startId,roads[0].payload.endId].find(id=>[roads[1].payload.startId,roads[1].payload.endId].includes(id));
 const parcel=w.entities.find(e=>e.kind==='parcel'&&e.geometry.polygons[0].outer[0].y>0);
 const ids=[roads[1].id,shared,roads[0].id,parcel.id],q=request(ids),r=h.previewRotation(q),first=structuredClone(r.plan);
 assert.equal(h.view(),base);assert.equal(new Set(r.effects.map(e=>e.id)).size,r.effects.length);
 assert.equal(r.effects.filter(e=>e.id===shared).length,1);
 const reversed=h.previewRotation(request([...ids].reverse()));assert.deepEqual(reversed.plan,first);assert.deepEqual(reversed.effects,r.effects);
 const after=h.applyMove(reversed,reversed.effects.map(e=>e.id));
 const oldJunctions=w.entities.filter(e=>e.kind==='junction');
 for(const old of oldJunctions){const next=after.document.project.world.entities.find(e=>e.id===old.id);assert.deepEqual(next.geometry.position,{x:58-old.geometry.position.y,y:old.geometry.position.x-38,z:0});}
 assert.equal(h.history().undo,1);h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
 assert.throws(()=>nwVerifyRotationDelta(base.document.project,after.document.project,q,reversed.effects.filter(e=>e.id!==shared),nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('explicit selected endpoint retains manual authority while a shared implicit endpoint remains automated',()=>{
 const h=fixture(),w=h.view().document.project.world,road=w.entities.find(e=>e.kind==='road'),id=road.payload.startId;
 const p=h.previewPolicy({kind:'rule',targetId:id,actor:'automated',action:'rotate',decision:'deny'});h.applyMove(p,p.effects.map(e=>e.id));
 assert.throws(()=>h.previewRotation(request([road.id])),code('AUTHORITY_RESTRICTION'));
 const r=h.previewRotation(request([road.id,id]));assert(r.effects.some(e=>e.id===id));
 h.applyMove(r,r.effects.map(e=>e.id));
});
test('multiple independent parcels rotate together and a forged companion transform is refused',()=>{
 const h=fixture(),base=h.view().document.project,ids=base.world.entities.filter(e=>e.kind==='parcel').slice(0,3).map(e=>e.id),q=request(ids),m=nwCreateStructureMeter(),proposal=nwBuildRotation(base,q,m);
 assert.equal(proposal.effects.length,3);assert.deepEqual(proposal.effects.map(e=>e.id).sort(),[...ids].sort());
 const tampered=structuredClone(proposal.project);tampered.world.entities.find(e=>e.id===ids[1]).geometry.polygons[0].outer[0].x+=1;
 assert.throws(()=>nwVerifyRotationDelta(base,tampered,q,proposal.effects,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 const cost=m.snapshot().spent,exact=nwCreateStructureMeter(cost);
 const reversed=nwBuildRotation(base,request([...ids].reverse()),exact);
 assert.deepEqual(reversed.project,proposal.project);assert.deepEqual(reversed.intent,proposal.intent);assert.deepEqual(reversed.effects,proposal.effects);
 assert.equal(reversed.evidence.work.spent,proposal.evidence.work.spent);assert.equal(exact.snapshot().remaining,0);
 assert.throws(()=>nwBuildRotation(base,q,nwCreateStructureMeter(cost-1)),code('RESOURCE_EXHAUSTED'));
});
test('multiple buildings keep local footprints and rotate their positions about a common pivot',()=>{
 const h=fixture('buildings'),base=h.view(),buildings=base.document.project.world.entities.filter(e=>e.kind==='building').slice(0,2),ids=buildings.map(e=>e.id),q={...request(ids),angleDegrees:180};
 const r=h.previewRotation(q),after=h.applyMove(r,r.effects.map(e=>e.id));
 for(const b of buildings){const next=after.document.project.world.entities.find(e=>e.id===b.id);assert.deepEqual(next.geometry.polygons,b.geometry.polygons);assert.equal(next.geometry.transform.rotation,-Math.PI);}
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildRotation,nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
function fixture(){let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});host.generate({preset:'small',seed:42,name:'Rotation'});return host;}
const request=id=>({operation:'rotate',targetIds:[id],angleDegrees:90});
const diagnostic=code=>e=>e.diagnostic?.code===code;
test('parcel rotation commits one independently verified transaction and restores exact history',()=>{
 const h=fixture(),base=h.view(),parcel=base.document.project.world.entities.find(e=>e.kind==='parcel'),q=request(parcel.id);
 const r=h.previewRotation(q);assert.equal(h.view(),base);assert.equal(h.history().undo,0);
 assert.deepEqual(r.effects,[{id:parcel.id,kind:'parcel',action:'rotate'}]);
 const result=h.applyMove(r,r.effects.map(e=>e.id));assert.equal(result.revision,base.revision+1);assert.equal(h.history().undo,1);
 assert.notDeepEqual(result.document.project,base.document.project);
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,result.document.project);
 assert.throws(()=>h.applyMove(r,r.effects.map(e=>e.id)),diagnostic('STALE_REVIEW'));
});
test('building retains its local footprint while its world pose rotates',()=>{
 const h=fixture(),document=structuredClone(h.view().document),w=document.project.world,b=w.entities.find(e=>e.kind==='building');
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),pathId=binding.targetId;
 b.payload.functionalClass='decorative';w.entities=w.entities.filter(e=>e.id!==pathId);w.relations=w.relations.filter(r=>r.sourceId!==pathId&&r.targetId!==pathId);
 h.open(nwEncodeNativeDocument(document));const base=h.view(),r=h.previewRotation(request(b.id)),after=h.applyMove(r,r.effects.map(e=>e.id));
 const next=after.document.project.world.entities.find(e=>e.id===b.id);
 assert.deepEqual(next.geometry.polygons,b.geometry.polygons);assert.equal(next.geometry.transform.rotation,Math.PI/2);
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);
});
test('rotation policies, hard locks and access conflicts refuse without changing the accepted world',()=>{
 for(const policy of ['pose','geometry','deny']){
  const h=fixture(),id=h.view().document.project.world.entities.find(e=>e.kind==='parcel').id;
  const p=h.previewPolicy(policy==='deny'?{kind:'rule',targetId:id,actor:'manual',action:'rotate',decision:'deny'}:{kind:'lock',targetId:id,aspect:policy,enabled:true});
  h.applyMove(p,p.effects.map(e=>e.id));const base=h.view(),history=h.history();
  assert.throws(()=>h.previewRotation(request(id)),diagnostic('AUTHORITY_RESTRICTION'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 }
 const h=fixture(),b=h.view().document.project.world.entities.find(e=>e.kind==='building'),binding=h.view().document.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);
 const locked=h.previewPolicy({kind:'lock',targetId:binding.targetId,aspect:'geometry',enabled:true});h.applyMove(locked,locked.effects.map(e=>e.id));const base=h.view(),history=h.history();
 assert.throws(()=>h.previewRotation({...request(b.id),angleDegrees:180}),diagnostic('AUTHORITY_RESTRICTION'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
});
test('independent delta verification refuses unrelated writes, incorrect geometry and concealed effects',()=>{
 const h=fixture(),base=h.view().document.project,id=base.world.entities.find(e=>e.kind==='parcel').id,q=request(id),m=nwCreateStructureMeter(),proposal=nwBuildRotation(base,q,m);
 assert.deepEqual(nwVerifyRotationDelta(base,proposal.project,q,proposal.effects,m),proposal.effects);
 for(const mutate of [p=>p.world.name='forged',p=>p.world.entities.find(e=>e.id===id).geometry.polygons[0].outer[0].x+=1,p=>p.world.entities.find(e=>e.kind==='junction').geometry.position.x+=1]){
  const altered=structuredClone(proposal.project);mutate(altered);assert.throws(()=>nwVerifyRotationDelta(base,altered,q,proposal.effects,nwCreateStructureMeter()),diagnostic('INTERNAL_VERIFICATION_DEFECT'));
 }
 assert.throws(()=>nwVerifyRotationDelta(base,proposal.project,q,[],nwCreateStructureMeter()),diagnostic('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwBuildRotation(base,q,nwCreateStructureMeter(10)),diagnostic('RESOURCE_EXHAUSTED'));
});

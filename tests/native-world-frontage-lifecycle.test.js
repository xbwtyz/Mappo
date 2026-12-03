import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwEncodeNativeDocument,nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwChooseFrontage,nwBuildReviewedFrontage,nwVerifyFrontageDelta} from '../src/native/world-frontage.js';
import {nwChooseVertexFrontage,nwBuildReviewedVertexFrontage,nwVerifyVertexFrontageDelta} from '../src/native/world-vertices.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
const meter=()=>nwCreateStructureMeter(),code=c=>e=>e.diagnostic?.code===c,bytes=nwCanonicalWorldBytes;
const get=(p,id)=>p.world.entities.find(e=>e.id===id);
function fixture(blocked=false){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const generated=h.generate({preset:'small',seed:42,name:'Frontage Accord'}),doc=structuredClone(generated.document),p=doc.project;
 const bs=p.world.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0),first=bs[0],neighbor=bs[1];
 if(blocked){
  const b=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===neighbor.id);
  p.world.entities=p.world.entities.filter(e=>e.id!==b.targetId);
  p.world.relations=p.world.relations.filter(r=>r.sourceId!==b.targetId&&r.targetId!==b.targetId);
  neighbor.payload.functionalClass='decorative';
  const center=first.geometry.transform.x+first.payload.ports[0].point.x;
  neighbor.geometry.transform.x=center-neighbor.payload.ports[0].point.x;
  neighbor.geometry.transform.y=first.geometry.transform.y+Math.max(...first.geometry.polygons[0].outer.map(v=>v.y))+.1;
  nwValidateRelationships(p,meter());h.open(nwEncodeNativeDocument(doc));
 }
 return {h,base:h.view().document.project,id:first.id};
}
const req=(id,edgeIndex=2)=>({operation:'frontage',targetId:id,polygonIndex:0,edgeIndex});
test('U-08B blocked selected face can be reviewed disconnected without altering footprint or port key',()=>{
 const {h,base,id}=fixture(true),q=req(id),old=get(base,id),ring=old.geometry.polygons[0].outer;
 assert.throws(()=>h.previewFrontage(q));
 const r=h.previewFrontage({...q,allowAccessLoss:true}),before=h.view();
 assert.equal(r.frontageStation.strategy,'access-lifecycle-collection');assert.deepEqual(r.connectivity.authorizedLossIds,[id]);
 assert.throws(()=>h.applyMove(r,r.effects.slice(1).map(e=>e.id)),code('CONSENT_REQUIRED'));assert.equal(h.view(),before);
 const fresh=h.previewFrontage({...q,allowAccessLoss:true}),after=h.applyMove(fresh,fresh.effects.map(e=>e.id)).document.project,b=get(after,id);
 assert.deepEqual(b.geometry,old.geometry);assert.equal(b.payload.ports[0].key,old.payload.ports[0].key);
 assert.deepEqual(b.payload.ports[0].point,{x:(ring[2].x+ring[3].x)/2,y:(ring[2].y+ring[3].y)/2});
 assert(!after.world.relations.some(e=>e.kind==='access-binding'&&e.sourceId===id));
 nwValidateRelationships(after,meter());assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});
test('U-08B fixed blocked frontage lifecycle refuses forged roots, loss without permission and protected path',()=>{
 const {base,id}=fixture(true),q={...req(id),allowAccessLoss:true},r=nwChooseFrontage(base,q,meter());
 assert.equal(r.plan.strategy,'access-lifecycle-collection');
 assert.deepEqual(bytes(nwBuildReviewedFrontage(base,q,r.plan,meter()).project),bytes(r.proposal.project));
 assert.deepEqual(nwVerifyFrontageDelta(base,r.proposal.project,q,r.plan,r.proposal.effects,meter()),r.proposal.effects);
 assert.throws(()=>nwBuildReviewedFrontage(base,req(id),r.plan,meter()),code('CONSENT_REQUIRED'));
 const forged=structuredClone(r.proposal.project);get(forged,id).payload.height+=1;
 assert.throws(()=>nwVerifyFrontageDelta(base,forged,q,r.plan,r.proposal.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 const locked=structuredClone(base),binding=locked.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===id);
 locked.world.policies.locks.push({targetId:binding.targetId,aspect:'existence'});
 assert.throws(()=>nwBuildReviewedFrontage(locked,q,r.plan,meter()),code('AUTHORITY_RESTRICTION'));
});
test('U-08B vertex frontage derives exact lineage and selected replacement face through lifecycle replay',()=>{
 const {base,id}=fixture(true),old=get(base,id),q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},dx:0,dy:.25},replacementEdge:2,allowAccessLoss:true};
 const r=nwChooseVertexFrontage(base,q,meter()),b=get(r.proposal.project,id);
 assert.equal(r.plan.strategy,'access-lifecycle-collection');assert.deepEqual(r.proposal.accessLossIds,[id]);
 assert.deepEqual(b.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map((v,i)=>i<2?{...v,y:v.y+.25}:v));
 assert.deepEqual(bytes(nwBuildReviewedVertexFrontage(base,q,r.plan,meter()).project),bytes(r.proposal.project));
 assert.deepEqual(nwVerifyVertexFrontageDelta(base,r.proposal.project,q,r.plan,r.proposal.effects,r.proposal.lineage,meter()),r.proposal.effects);
 assert.throws(()=>nwVerifyVertexFrontageDelta(base,r.proposal.project,q,r.plan,r.proposal.effects,[],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('U-08B valid frontage preservation still qualifies and invalid flag refuses',()=>{
 const {base,id}=fixture(),q=req(id,1),strict=nwChooseFrontage(base,q,meter()),permissive=nwChooseFrontage(base,{...q,allowAccessLoss:true},meter());
 assert.deepEqual(permissive.proposal.accessLossIds??[],[]);
 nwVerifyFrontageDelta(base,permissive.proposal.project,{...q,allowAccessLoss:true},permissive.plan,permissive.proposal.effects,meter());
 assert.deepEqual(get(strict.proposal.project,id),get(permissive.proposal.project,id));
 assert.throws(()=>nwChooseFrontage(base,{...q,allowAccessLoss:'yes'},meter()),code('INVALID_INPUT'));
});

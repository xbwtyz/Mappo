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

 
import {nwFrontageGuide} from '../src/native/preview-frontage.js';
test('U-08D2: already disconnected frontage changes only the named port and supports exact host history',()=>{
 const {h,id}=fixture(),cut=h.previewAccessService({operation:'access-disconnect',targetId:id});
 h.applyMove(cut,cut.effects.map(e=>e.id));const before=h.view(),base=before.document.project,old=get(base,id),q=req(id,1),ring=old.geometry.polygons[0].outer;
 const guide=nwFrontageGuide(before,id);assert(guide&&guide.current&&guide.edges.length===ring.length);
 const {proposal,plan}=nwChooseFrontage(base,q,meter());assert.deepEqual(plan,{strategy:'disconnected-frontage'});
 assert.deepEqual(proposal.effects,[{id,kind:'building',action:'rebind',actor:'manual'}]);
 assert.deepEqual(get(proposal.project,id),{...old,payload:{...old.payload,ports:[{...old.payload.ports[0],point:{x:(ring[1].x+ring[2].x)/2,y:(ring[1].y+ring[2].y)/2}}]}});
 assert.deepEqual(proposal.project.world.relations,base.world.relations);assert.deepEqual(proposal.project.world.allocation,base.world.allocation);
 assert.deepEqual(nwBuildReviewedFrontage(base,q,plan,meter()).project,proposal.project);
 assert.deepEqual(nwVerifyFrontageDelta(base,proposal.project,q,plan,proposal.effects,meter()),proposal.effects);
 const altered=structuredClone(proposal.project);get(altered,id).payload.height+=1;
 assert.throws(()=>nwVerifyFrontageDelta(base,altered,q,plan,proposal.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyFrontageDelta(base,proposal.project,q,{...plan,distance:5},proposal.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 const r=h.previewFrontage({...q,allowAccessLoss:true});assert.deepEqual(r.connectivity.authorizedLossIds,[]);assert.equal(h.view(),before);
 assert.throws(()=>h.applyMove(r,[]),code('CONSENT_REQUIRED'));assert.equal(h.view(),before);
 const fresh=h.previewFrontage(q),after=h.applyMove(fresh,fresh.effects.map(e=>e.id));
 assert.deepEqual(bytes(after.document.project),bytes(proposal.project));assert.equal(nwFrontageGuide(after,id).current.edgeIndex,1);
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(proposal.project));
 const reopened=h.open(h.save());assert.deepEqual(bytes(reopened.document.project),bytes(proposal.project));
 const back=h.previewFrontage(req(id,guide.current.edgeIndex));h.applyMove(back,back.effects.map(e=>e.id));
 const reconnect=h.previewAccessService({operation:'access-reconnect',targetId:id});const on=h.applyMove(reconnect,reconnect.effects.map(e=>e.id));
 assert(on.document.project.world.relations.some(e=>e.kind==='access-binding'&&e.sourceId===id));
});
test('U-08D2: disconnected frontage retains authority, no-op, exact face and exhaustion checks',()=>{
 const {h,id}=fixture(),cut=h.previewAccessService({operation:'access-disconnect',targetId:id});
 const base=h.applyMove(cut,cut.effects.map(e=>e.id)).document.project,q=req(id,1),locked=structuredClone(base);
 locked.world.policies.locks.push({targetId:id,aspect:'function'});
 assert.throws(()=>nwChooseFrontage(locked,q,meter()),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwChooseFrontage(base,req(id,99),meter()),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseFrontage(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
 const edited=nwChooseFrontage(base,q,meter()).proposal.project;
 assert.throws(()=>nwChooseFrontage(edited,q,meter()),code('INVALID_INPUT'));
});

 
import {nwVertexFrontageWitness} from '../src/native/world-vertices.js';
import {nwChooseVertexEdit,nwBuildReviewedVertexEdit,nwVerifyVertexEditDelta} from '../src/native/world-vertex-edit.js';
test('U-08D3: disconnected ordinary polygon edits preserve the port and do not invent access',()=>{
 const {h,id}=fixture(),cut=h.previewAccessService({operation:'access-disconnect',targetId:id});
 const base=h.applyMove(cut,cut.effects.map(e=>e.id)).document.project,b=get(base,id),front=nwVertexFrontageWitness(base,id,meter()),n=b.geometry.polygons[0].outer.length;
 assert.equal(front.status,'unique-exterior');assert.equal(front.pathId,null);assert.equal(front.bindingId,null);
 const q={operation:'vertex-insert',edge:{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:(front.edgeIndex+2)%n},fraction:.5};
 const strict=nwChooseVertexEdit(base,q,meter()),permissive=nwChooseVertexEdit(base,{...q,allowAccessLoss:true},meter());
 assert.deepEqual(bytes(strict.proposal.project),bytes(permissive.proposal.project));
 for(const [request,r] of [[q,strict],[{...q,allowAccessLoss:true},permissive]]){
  assert.deepEqual(get(r.proposal.project,id).payload,b.payload);
  assert.deepEqual(r.proposal.project.world.relations,base.world.relations);assert.deepEqual(r.proposal.accessLossIds??[],[]);
  assert.deepEqual(bytes(nwBuildReviewedVertexEdit(base,request,r.plan,meter()).project),bytes(r.proposal.project));
  assert.deepEqual(nwVerifyVertexEditDelta(base,r.proposal.project,request,r.plan,r.proposal.effects,meter()),r.proposal.effects);
 }
});
test('U-08D3: disconnected combined vertex frontage has exact shape, named port, history and no new loss',()=>{
 const {h,id}=fixture(),cut=h.previewAccessService({operation:'access-disconnect',targetId:id});
 const base=h.applyMove(cut,cut.effects.map(e=>e.id)).document.project,b=get(base,id),ring=b.geometry.polygons[0].outer,front=nwVertexFrontageWitness(base,id,meter());
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},dx:0,dy:.25},replacementEdge:2};
 const strict=nwChooseVertexFrontage(base,q,meter()),intent={...q,allowAccessLoss:true},r=nwChooseVertexFrontage(base,intent,meter());
 assert.deepEqual(r.plan,{strategy:'disconnected-frontage'});assert.deepEqual(bytes(strict.proposal.project),bytes(r.proposal.project));
 const next=get(r.proposal.project,id);
 assert.deepEqual(next.geometry.polygons[0].outer,ring.map((v,i)=>i<2?{...v,y:v.y+.25}:v));
 const witness=nwVertexFrontageWitness(r.proposal.project,id,meter());
 assert.equal(witness.edgeIndex,2);assert.equal(witness.portKey,front.portKey);assert.equal(witness.pathId,null);
 assert.deepEqual(r.proposal.project.world.relations,base.world.relations);assert.deepEqual(r.proposal.project.world.allocation,base.world.allocation);
 assert.deepEqual(bytes(nwBuildReviewedVertexFrontage(base,intent,r.plan,meter()).project),bytes(r.proposal.project));
 assert.deepEqual(nwVerifyVertexFrontageDelta(base,r.proposal.project,intent,r.plan,r.proposal.effects,r.proposal.lineage,meter()),r.proposal.effects);
 assert.throws(()=>nwVerifyVertexFrontageDelta(base,r.proposal.project,intent,r.plan,r.proposal.effects,[],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 for(const aspect of ['geometry','function']){
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:id,aspect});assert.throws(()=>nwChooseVertexFrontage(locked,intent,meter()),code('AUTHORITY_RESTRICTION'));
 }
 const review=h.previewVertex(intent);assert.deepEqual(review.connectivity.authorizedLossIds,[]);
 const after=h.applyMove(review,review.effects.map(e=>e.id)).document.project;assert.deepEqual(bytes(after),bytes(r.proposal.project));
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});

import {nwVertexGuide,nwBoundarySide,nwBoundaryIntent,nwBoundaryDisplacement,nwBoundaryCorner,nwCornerIntent} from '../src/native/preview-vertices.js';
test('Royal Boundary B2: grip on functional frontage preserves its edge, named entrance and access through reviewed Apply',()=>{
 const {h,base,id}=fixture(),before=h.view(),old=get(base,id),front=nwFrontageGuide(before,id).current;
 assert(front);const guide=nwVertexGuide(before.plan,id),side=['e','w','n','s'].map(s=>nwBoundarySide(guide,s)).find(s=>s?.edge.address.vertexIndex===front.edgeIndex);
 assert(side,'fixture requires an axis-aligned frontage');
 const d=nwBoundaryDisplacement(side,-side.axis.x*.25,-side.axis.y*.25),q=nwBoundaryIntent(old,side,d.dx,d.dy,front);
 assert.equal(q.operation,'vertex-frontage');assert.equal(q.allowAccessLoss,false);assert(!Object.hasOwn(q,'replacementEdge'));
 const binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),r=h.previewVertex(q);
 assert.equal(r.connectivity.mode,'strict');assert.deepEqual(r.connectivity.authorizedLossIds,[]);assert(r.effects.every(e=>!['create','retire'].includes(e.action)));
 assert.equal(h.view(),before);const accepted=h.applyMove(r,r.effects.map(e=>e.id)),after=accepted.document.project,b=get(after,id);
 const nextFront=nwFrontageGuide(accepted,id).current;
 assert.equal(nextFront.edgeIndex,front.edgeIndex);assert.equal(b.payload.ports[0].key,old.payload.ports[0].key);
 assert.deepEqual(after.world.relations.find(e=>e.id===binding.id),binding);
 assert(get(after,binding.targetId));assert.deepEqual(b.geometry.transform,old.geometry.transform);
 const ring=old.geometry.polygons[0].outer,indices=[front.edgeIndex,(front.edgeIndex+1)%ring.length];
 assert.deepEqual(b.geometry.polygons[0].outer,ring.map((v,i)=>indices.includes(i)?{x:v.x+d.dx||0,y:v.y+d.dy||0}:v));
 nwValidateRelationships(after,meter());assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});

test('Royal Diagonals: functional building corner contraction retains frontage and exact undo/redo',()=>{
 const {h,base,id}=fixture(),before=h.view(),old=get(base,id),front=nwFrontageGuide(before,id).current,guide=nwVertexGuide(before.plan,id),corner=nwBoundaryCorner(guide,'se');
 assert(corner&&front);const q=nwCornerIntent(old,corner,-.25,.25,front);
 assert.equal(q.operation,'vertex-frontage');assert.equal(q.edit.operation,'corner-move');
 const binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),review=h.previewVertex(q);assert.equal(review.connectivity.mode,'strict');assert.deepEqual(review.connectivity.authorizedLossIds,[]);assert.equal(h.view(),before);
 const accepted=h.applyMove(review,review.effects.map(e=>e.id)),after=accepted.document.project,b=get(after,id),ring=old.geometry.polygons[0].outer,maxX=Math.max(...ring.map(v=>v.x)),minY=Math.min(...ring.map(v=>v.y));
 assert.deepEqual(b.geometry.polygons[0].outer,ring.map(v=>({x:v.x+(v.x===maxX?-.25:0),y:v.y+(v.y===minY?.25:0)})));
 assert.deepEqual(b.geometry.transform,old.geometry.transform);assert.equal(nwFrontageGuide(accepted,id).current.edgeIndex,front.edgeIndex);
 assert.deepEqual(after.world.relations.find(e=>e.id===binding.id),binding);assert(get(after,binding.targetId));nwValidateRelationships(after,meter());
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});

test('Royal Instruments IV P2C: contiguous split side of a parcel reviews and commits through existing multi-vertex operation',()=>{
 const {h,base}=fixture(),parcel=base.world.entities.find(e=>e.kind==='parcel'),id=parcel.id,initial=h.view(),guide=nwVertexGuide(initial.plan,id),edge=nwBoundarySide(guide,'e').edge.address;
 const insert=h.previewVertex({operation:'vertex-insert',edge,fraction:.5});const inserted=h.applyMove(insert,insert.effects.map(e=>e.id)),old=get(inserted.document.project,id),g=nwVertexGuide(inserted.plan,id),side=nwBoundarySide(g,'e');
 assert(side&&side.vertices.length===3);
 const q=nwBoundaryIntent(old,side,.25,0);assert.equal(q.operation,'vertex-move');const review=h.previewVertex(q);assert.equal(h.view(),inserted);
 const next=h.applyMove(review,review.effects.map(e=>e.id)),after=get(next.document.project,id),selected=new Set(side.vertices.map(v=>v.vertexIndex));
 assert.deepEqual(after.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map((v,i)=>selected.has(i)?{x:v.x+.25,y:v.y}:v));
 assert.deepEqual(next.document.project.world.relations,inserted.document.project.world.relations);
 assert.deepEqual(bytes(h.undo().document.project),bytes(inserted.document.project));assert.deepEqual(bytes(h.redo().document.project),bytes(next.document.project));
});

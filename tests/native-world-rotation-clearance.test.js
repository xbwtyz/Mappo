import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwChooseRotation,nwBuildReviewedRotation,nwVerifyReviewedRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(origin='generated'){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const doc=structuredClone(host.generate({preset:'small',seed:42,name:'Clearance Rotation'}).document),w=doc.project.world,buildings=w.entities.filter(e=>e.kind==='building').slice(0,2),[target,blocker]=buildings;
 const rect=(width,height)=>[{outer:[{x:0,y:0},{x:width,y:0},{x:width,y:height},{x:0,y:height}],holes:[]}];
 target.geometry.polygons=rect(20,4);target.geometry.transform={x:0,y:0,z:0,rotation:0};
 blocker.geometry.polygons=rect(4,4);blocker.geometry.transform={x:8,y:8,z:0,rotation:0};blocker.origin=origin;
 for(const e of buildings){e.payload.functionalClass='decorative';e.payload.ports=[];}
 const keep=new Set(buildings.map(e=>e.id));w.entities=w.entities.filter(e=>!['road','junction','accessPath','building'].includes(e.kind)||keep.has(e.id));
 const ids=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));
 host.open(nwEncodeNativeDocument(doc));return {host,target,blocker,q:{operation:'rotate',targetIds:[target.id],angleDegrees:90}};
}
const code=name=>e=>e.diagnostic?.code===name;
test('rotation clearance requires explicit opt-in and exact retirement consent, with one reversible commit',()=>{
 const {host:h,target,blocker,q}=fixture(),base=h.view();
 assert.throws(()=>h.previewRotation(q));assert.equal(h.view(),base);
 const r=h.previewRotation(q,true);assert.match(r.strategy,/^clearance-/);assert.equal(r.allowClearance,true);assert.equal(h.view(),base);
 assert(r.effects.some(e=>e.id===blocker.id&&e.action==='retire'));assert(!r.effects.some(e=>e.id===target.id&&e.action==='retire'));
 assert.throws(()=>h.applyMove(r,r.effects.filter(e=>e.action!=='retire').map(e=>e.id)),code('CONSENT_REQUIRED'));assert.equal(h.view(),base);
 const review=h.previewRotation(q,true),after=h.applyMove(review,review.effects.map(e=>e.id));assert.equal(h.history().undo,1);
 assert(!after.document.project.world.entities.some(e=>e.id===blocker.id));assert(after.document.project.world.entities.some(e=>e.id===target.id));
 assert.deepEqual(after.document.project.world.allocation,base.document.project.world.allocation);
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
});
test('authored blockers, hard locks and explicit policies cannot be cleared',()=>{
 for(const mode of ['authored','lock','policy']){
  const {host:h,blocker,q}=fixture(mode==='authored'?'authored':'generated');
  if(mode!=='authored'){
   const p=h.previewPolicy(mode==='lock'?{kind:'lock',targetId:blocker.id,aspect:'existence',enabled:true}:{kind:'rule',targetId:blocker.id,actor:'automated',action:'retire',decision:'allow'});h.applyMove(p,p.effects.map(e=>e.id));
  }
  const base=h.view(),history=h.history();assert.throws(()=>h.previewRotation(q,true),code('AUTHORITY_RESTRICTION'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 }
});
test('reviewed clearance cannot change retirement roots, conceal effects or run without its permission',()=>{
 const {host,q}=fixture(),base=host.view().document.project,chosen=nwChooseRotation(base,q,nwCreateStructureMeter(),true),plan=chosen.plan;
 const replay=nwBuildReviewedRotation(base,q,plan,nwCreateStructureMeter(),true);assert.deepEqual(replay.project,chosen.proposal.project);
 nwVerifyReviewedRotationDelta(base,replay.project,q,plan,replay.effects,nwCreateStructureMeter(),true);
 assert.throws(()=>nwBuildReviewedRotation(base,q,plan,nwCreateStructureMeter(),false),code('CONSENT_REQUIRED'));
 const forged=structuredClone(plan);forged.clearance.roots=[q.targetIds[0]];
 assert.throws(()=>nwBuildReviewedRotation(base,q,forged,nwCreateStructureMeter(),true),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyReviewedRotationDelta(base,replay.project,q,plan,replay.effects.filter(e=>e.action!=='retire'),nwCreateStructureMeter(),true),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwChooseRotation(base,q,nwCreateStructureMeter(20),true),code('RESOURCE_EXHAUSTED'));
});

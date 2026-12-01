import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwChooseGroupCandidate,nwBuildReviewedGroup } from '../src/native/world-coordinator.js';
import { nwVerifyGroupDelta } from '../src/native/world-group-delta.js';
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
const bytes=p=>nwCanonicalWorldBytes(p);
const approve=r=>r.effects.map(e=>e.id);
function fixture(factMode='warm'){
 let n=0;const h=nwCreatePreviewHost({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const base=h.generate({preset:'small',seed:42,name:'Royal Seal'}).document.project;
 return {h,base};
}
function cases(p){
 const roads=es(p,'road'),parcel=es(p,'parcel')[0],bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2);
 return [
 ['direct',req(p.world.entities.filter(e=>['road','junction','building','parcel'].includes(e.kind)).map(e=>e.id),22,2)],
 ['same-provider',req(roads.map(e=>e.id),0,1)],
 ['same-provider',req(bs.map(e=>e.id),1,0)],
 ['alternate-provider',req([roads[0].payload.endId,parcel.id],16,0)]
 ];
}
test('host group direct and recovery commit once, preserve exact bytes, undo redo and save load',()=>{
 for(const mode of ['off','warm'])for(let k=0;k<4;k++){
  const {h,base}=fixture(mode),[strategy,q]=cases(base)[k],before=h.view(),history=h.history(),r=h.previewGroup(q);
  assert.equal(r.strategy,strategy);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
  assert(Object.isFrozen(r)&&Object.isFrozen(r.intent.targetIds)&&Object.isFrozen(r.effects));
  const chosen=nwChooseGroupCandidate(base,q),accepted=h.applyMove(r,approve(r));
  assert.deepEqual(bytes(accepted.document.project),bytes(chosen.proposal.project));
  assert.equal(accepted.revision,before.revision+1);assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
  assert.equal(h.attemptWork().review.limit,2000000);assert.equal(h.attemptWork().apply.limit,4000000);assert(h.attemptWork().apply.success);
  assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.equal(h.history().redo,1);
  assert.deepEqual(bytes(h.redo().document.project),bytes(accepted.document.project));
  assert.deepEqual(bytes(nwDecodeNativeDocument(h.save()).document.project),bytes(accepted.document.project));
  assert.deepEqual(bytes(h.open(h.save()).document.project),bytes(accepted.document.project));assert.equal(h.history().undo,0);
 }
});
test('clearance requires explicit permission, retires only reviewed obstructions and undo restores all',()=>{
 const {h}=fixture(),doc=structuredClone(h.view().document),p=doc.project,b=es(p,'building').find(e=>e.geometry.transform.y>0),binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=get(p,binding.targetId);
 b.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 const base=h.open(nwEncodeNativeDocument(doc)).document.project,q=req(es(base,'road').map(e=>e.id),0,2),before=h.view();
 assert.throws(()=>h.previewGroup(q),/no group candidate/);assert.equal(h.view(),before);
 const r=h.previewGroup(q,true);assert.equal(r.strategy,'clearance-same-provider');assert.equal(r.allowClearance,true);
 assert(r.effects.some(e=>e.id===b.id&&e.action==='retire'));assert.equal(h.view(),before);
 const after=h.applyMove(r,approve(r)).document.project;assert(!get(after,b.id)&&!get(after,path.id));assert.equal(h.history().undo,1);
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));
 assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});
test('stale, forged, canceled and incomplete consent refuse atomically with unchanged history',()=>{
 const {h,base}=fixture(),q=cases(base)[0][1],before=h.view(),history=h.history();
 const reject=(r,ids,reason)=>{assert.throws(()=>h.applyMove(r,ids),reason);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 let r=h.previewGroup(q);reject({...r},approve(r),/Stale/);
 r=h.previewGroup(q);reject(r,approve(r).slice(1),/consent/);
 r=h.previewGroup(q);reject(r,[...approve(r)].reverse(),/consent/);
 r=h.previewGroup(q);h.cancelMove();reject(r,approve(r),/Stale/);
 r=h.previewGroup(q);h.previewGroup(q);reject(r,approve(r),/Stale/);
 assert.throws(()=>h.previewGroup(req([q.targetIds[0],q.targetIds[0]],1,0)),/duplicate/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
});
test('cold alternate replay binds exact rows, rejects altered plans and exhausted meter',()=>{
 const {base}=fixture(),q=cases(base)[3][1],chosen=nwChooseGroupCandidate(base,q),r=nwBuildReviewedGroup(base,q,chosen.plan);
 assert.deepEqual(bytes(r.project),bytes(chosen.proposal.project));assert.deepEqual(r.effects,chosen.proposal.effects);
 nwVerifyGroupDelta(base,r.project,q,chosen.plan,r.effects);
 const rows=chosen.plan.reassignments;
 for(const bad of [[],rows.slice(1),[...rows,rows[0]],rows.map(x=>({...x,distance:x.distance+1}))])assert.throws(()=>nwBuildReviewedGroup(base,q,{...chosen.plan,reassignments:bad}),/reviewed alternate|reviewed group reassignment/);
 assert.throws(()=>nwBuildReviewedGroup(base,q,chosen.plan,nwCreateStructureMeter(1)),/work exhausted/);
});
test('failed group review preserves redo; successful group commit clears redo once',()=>{
 const {h,base}=fixture(),q=cases(base)[0][1],r=h.previewGroup(q);h.applyMove(r,approve(r));h.undo();
 const before=h.view(),history=h.history();assert.equal(history.redo,1);
 assert.throws(()=>h.previewGroup(req([q.targetIds[0],q.targetIds[0]],1,0)),/duplicate/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const next=h.previewGroup(q);h.applyMove(next,approve(next));assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
});

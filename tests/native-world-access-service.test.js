import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwChooseAccessService,nwBuildAccessService,nwVerifyAccessServiceDelta,nwDisconnectedIds} from '../src/native/world-access-service.js';
import {nwAssertExactConnectivityLoss} from '../src/native/world-connectivity-policy.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {nwCanonicalWorldBytes,nwEncodeNativeDocument} from '../src/native/world-archive.js';
function serviceFixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const initial=host.generate({preset:'small',seed:42,name:'Access Liberation'}),base=initial.document.project,w=base.world;
 const b=w.entities.find(e=>e.kind==='building'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 return {host,initial,base,b,binding,path,edge};
}
const meter=()=>nwCreateStructureMeter(),q=(operation,b)=>({operation,targetId:b.id}),apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)),code=c=>e=>e.diagnostic?.code===c;
test('Liberation explicit disconnect, exact consent, reconnect, new IDs and history/archives',()=>{
 const {host:h,base,initial,b,path,binding,edge}=serviceFixture(),r=h.previewAccessService(q('access-disconnect',b));
 assert.equal(h.view(),initial);assert.equal(r.effects.length,4);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[b.id]});
 assert.throws(()=>h.applyMove(r,[]),code('CONSENT_REQUIRED'));assert.equal(h.view(),initial);
 const disconnected=apply(h,h.previewAccessService(q('access-disconnect',b))).document.project;
 assert(nwDisconnectedIds(disconnected,meter()).has(b.id));assert.deepEqual(disconnected.world.entities.find(e=>e.id===b.id),b);
 for(const id of [path.id,binding.id,edge.id])assert(![...disconnected.world.entities,...disconnected.world.relations].some(e=>e.id===id));
 assert.throws(()=>nwAssertExactConnectivityLoss(base,disconnected,[],meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwValidateRelationships(disconnected,meter(),{strictConnectivity:true}),code('RELATIONSHIP_CONFLICT'));
 const saved=h.save();const connected=apply(h,h.previewAccessService(q('access-reconnect',b))).document.project;
 assert.equal(nwDisconnectedIds(connected,meter()).size,0);assert.deepEqual(connected.world.entities.find(e=>e.id===b.id),b);
 const newBinding=connected.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),newPath=connected.world.entities.find(e=>e.id===newBinding.targetId);
 assert.notEqual(newPath.id,path.id);assert.equal(newPath.origin,'reconstructed');assert.equal(newPath.payload.width,1);nwValidateRelationships(connected,meter());
 const newEdge=connected.world.relations.find(r=>r.kind==='connection'&&r.sourceId===newPath.id);assert.equal(newEdge.targetId,edge.targetId);
 assert(nwDisconnectedIds(h.undo().document.project,meter()).has(b.id));assert.deepEqual(h.redo().document.project,connected);
 const reopened=h.open(saved);assert.deepEqual(nwCanonicalWorldBytes(reopened.document.project),nwCanonicalWorldBytes(disconnected));
 assert(nwDisconnectedIds(reopened.document.project,meter()).has(b.id));
});
test('Liberation exact regeneration and independent verifier reject unreviewed mutation',()=>{
 const {base,b,path}=serviceFixture(),request=q('access-regenerate',b),{plan,proposal}=nwChooseAccessService(base,request,meter());
 assert.equal(proposal.effects.length,7);assert.deepEqual(nwBuildAccessService(base,request,plan,meter()).project,proposal.project);
 assert.deepEqual(nwVerifyAccessServiceDelta(base,proposal.project,request,plan,proposal.effects,meter()),proposal.effects);
 const changed=structuredClone(proposal.project);changed.world.entities.find(e=>e.id===b.id).payload.height++;
 assert.throws(()=>nwVerifyAccessServiceDelta(base,changed,request,plan,proposal.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyAccessServiceDelta(base,proposal.project,request,plan,[],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert(!proposal.project.world.entities.some(e=>e.id===path.id));
});
test('Liberation manual and protected service cannot be silently retired, exhaustion propagates',()=>{
 const {base,b,path,edge}=serviceFixture(),request=q('access-disconnect',b);
 for(const origin of ['authored','imported','duplicated']){
  const p=structuredClone(base);p.world.entities.find(e=>e.id===path.id).origin=origin;
  assert.throws(()=>nwChooseAccessService(p,request,meter()),e=>['AUTHORITY_RESTRICTION','UNSUPPORTED_CAPABILITY'].includes(e.diagnostic?.code));
 }
 for(const id of [path.id,edge.id,b.id]){
  const p=structuredClone(base);p.world.policies.locks.push({targetId:id,aspect:'function'});
  assert.throws(()=>nwChooseAccessService(p,request,meter()),code('AUTHORITY_RESTRICTION'));
 }
 assert.throws(()=>nwChooseAccessService(base,request,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('Liberation already-disconnected building can move without gaining fictitious access',()=>{
 const {host:h,b}=serviceFixture();apply(h,h.previewAccessService(q('access-disconnect',b)));
 const moved=apply(h,h.previewMove({targetId:b.id,dx:1,dy:0})).document.project;
 assert(nwDisconnectedIds(moved,meter()).has(b.id));assert.equal(moved.world.entities.find(e=>e.id===b.id).geometry.transform.x,b.geometry.transform.x+1);
});

function authorizedManualService(){
 const f=serviceFixture(),p=structuredClone(f.base),{b,path,binding,edge}=f;
 p.world.entities.find(e=>e.id===path.id).origin='authored';
 const rule=(targetId,action,decision='allow')=>({targetId,actor:'automated',action,decision});
 p.world.policies.rules.push(rule(path.id,'retire'),rule(path.id,'reconstruct'),rule(path.id,'reshape','deny'),...([binding,edge].flatMap(r=>['detach','retire'].map(action=>rule(r.id,action)))));
 return {...f,p,rule,request:{operation:'access-regenerate',targetId:b.id,transferPolicy:true}};
}
test('U-05 authorized manual regeneration transfers all direct rules exactly, never relabels original',()=>{
 const {p,b,path,binding,edge,request}=authorizedManualService(),before=nwCanonicalWorldBytes(p);
 assert.throws(()=>nwChooseAccessService(p,q('access-regenerate',b),meter()),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwChooseAccessService(p,q('access-disconnect',b),meter()),code('AUTHORITY_RESTRICTION'));
 const {plan,proposal}=nwChooseAccessService(p,request,meter());
 assert.equal(proposal.policyTransfers.length,7);assert.equal(proposal.effects.length,7);
 const nb=proposal.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),np=proposal.project.world.entities.find(e=>e.id===nb.targetId),ne=proposal.project.world.relations.find(r=>r.kind==='connection'&&r.sourceId===np.id);
 const ids=new Map([[path.id,np.id],[binding.id,nb.id],[edge.id,ne.id]]);
 assert.equal(np.origin,'reconstructed');assert.equal(p.world.entities.find(e=>e.id===path.id).origin,'authored');
 assert.deepEqual(proposal.project.world.policies.rules,p.world.policies.rules.map(r=>({...r,targetId:ids.get(r.targetId)??r.targetId})));
 assert(proposal.policyTransfers.every(r=>ids.get(r.from)===r.to));
 assert.deepEqual(nwBuildAccessService(p,request,plan,meter()).project,proposal.project);
 assert.deepEqual(nwVerifyAccessServiceDelta(p,proposal.project,request,plan,proposal.effects,meter()),proposal.effects);
 const tampered=structuredClone(proposal.project);tampered.world.policies.rules.find(r=>r.action==='reshape').decision='allow';
 assert.throws(()=>nwVerifyAccessServiceDelta(p,tampered,request,plan,proposal.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.deepEqual(nwCanonicalWorldBytes(p),before);
});
test('U-05 explicit transfer does not override missing permission, locks, creation denial or unsupported requests',()=>{
 const {p,b,path,edge,rule,request}=authorizedManualService();
 const missing=structuredClone(p);missing.world.policies.rules=missing.world.policies.rules.filter(r=>!(r.targetId===edge.id&&r.action==='retire'));
 assert.throws(()=>nwChooseAccessService(missing,request,meter()),code('AUTHORITY_RESTRICTION'));
 const locked=structuredClone(p);locked.world.policies.locks.push({targetId:path.id,aspect:'existence'});
 assert.throws(()=>nwChooseAccessService(locked,request,meter()),code('AUTHORITY_RESTRICTION'));
 const denied=structuredClone(p);denied.world.policies.rules.push(rule(path.id,'create','deny'));
 assert.throws(()=>nwChooseAccessService(denied,request,meter()),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwChooseAccessService(p,{operation:'access-disconnect',targetId:b.id,transferPolicy:true},meter()),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseAccessService(p,{...request,transferPolicy:'yes'},meter()),code('INVALID_INPUT'));
});

test('U-05 host exposes immutable rule transfer review and commits/undoes it atomically',()=>{
 const {host:h,initial,p,request}=authorizedManualService(),loaded=h.open(nwEncodeNativeDocument({...initial.document,project:p})),base=loaded.document.project;
 const review=h.previewAccessService(request);
 assert.equal(review.policyTransfers.length,7);assert(Object.isFrozen(review.policyTransfers));assert.equal(h.view(),loaded);
 assert.throws(()=>h.applyMove(review,review.effects.slice(1).map(e=>e.id)),code('CONSENT_REQUIRED'));assert.equal(h.view(),loaded);
 const fresh=h.previewAccessService(request),accepted=apply(h,fresh).document.project;
 assert.deepEqual(accepted.world.policies.rules.map(r=>[r.actor,r.action,r.decision]).sort(),base.world.policies.rules.map(r=>[r.actor,r.action,r.decision]).sort());
 assert.deepEqual(h.undo().document.project.world.policies,base.world.policies);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(accepted));
 const saved=h.save();assert.deepEqual(nwCanonicalWorldBytes(h.open(saved).document.project),nwCanonicalWorldBytes(accepted));
});

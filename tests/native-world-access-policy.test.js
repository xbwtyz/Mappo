import test from 'node:test';
import assert from 'node:assert/strict';
import {nwGenerateTown} from '../src/native/town-generator.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwInspectAccessPolicy,nwAccessOriginClass,nwIsAutomaticPublicAccess} from '../src/native/world-access-policy.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
function accessPolicyFixture(){
 const p=nwGenerateTown({preset:'small',seed:42,name:'Access Emancipation',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project,w=p.world;
 const building=w.entities.find(e=>e.kind==='building'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),path=w.entities.find(e=>e.id===binding.targetId),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=w.entities.find(e=>e.id===edge.targetId),region=w.entities.find(e=>e.id===w.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===building.id).targetId);
 return {p,w,building,binding,path,edge,road,region};
}
const accessRule=(targetId,action,decision,actor='automated')=>({targetId,action,decision,actor});
test('AE-1 automatic path origins share the existing route eligibility predicate, no mutation or grant',()=>{
 const {p,path}=accessPolicyFixture();
 for(const origin of ['generated','reconstructed','authored','imported','duplicated']){
  path.origin=origin;const before=structuredClone(p),automatic=['generated','reconstructed'].includes(origin),r=nwInspectAccessPolicy(p,path.id);
  assert.equal(nwAccessOriginClass(path),automatic?'automatic':'manual');
  assert.equal(nwIsAutomaticPublicAccess(path),automatic);assert.equal(r.classification,automatic?'automatic':'manual');assert.equal(r.exclusive,true);
  assert.equal(r.eligibleForAutomaticLifecycle,automatic);
  for(const decision of Object.values(r.decisions))assert.equal(decision.allowed,automatic);
  assert.deepEqual(p,before);nwValidateRelationships(p,nwCreateStructureMeter());
 }
 assert.equal(nwAccessOriginClass(null),null);assert.equal(nwIsAutomaticPublicAccess(null),false);
 path.payload.rights='closed';assert.equal(nwIsAutomaticPublicAccess(path),false);assert.equal(nwInspectAccessPolicy(p,path.id).exclusive,false);
});
test('AE-1 manual reshape permission is not retirement or reconstruction permission',()=>{
 const {p,w,path}=accessPolicyFixture();path.origin='authored';
 w.policies.rules.push(accessRule(path.id,'reshape','allow'));
 let r=nwInspectAccessPolicy(p,path.id);assert.equal(r.classification,'manual');assert.equal(r.decisions.reshape.allowed,true);
 assert.equal(r.decisions.disconnect.allowed,false);assert.equal(r.decisions.reconstruct.allowed,false);assert.equal(r.eligibleForAutomaticLifecycle,false);
 w.policies.rules.push(accessRule(path.id,'reshape','deny','manual'));
 r=nwInspectAccessPolicy(p,path.id);assert.equal(r.decisions.reshape.allowed,true);
});
test('AE-1 explicit denial and hard locks override automatic default, including dependency and inherited guards',()=>{
 for(const key of ['path','binding','edge','road','building','region']){
  const f=accessPolicyFixture(),{p,w,path}=f,id=f[key].id;
  const action=key==='path'?'retire':'rebind';
  w.policies.rules.push(accessRule(id,action,'deny'));
  const denied=nwInspectAccessPolicy(p,path.id);
  assert.equal(denied.classification,'protected',key);assert(denied.explicitDenials.includes(id),key);assert.equal(denied.eligibleForAutomaticLifecycle,false,key);
  w.policies.rules[0].decision='allow';w.policies.locks.push({targetId:id,aspect:'function'});
  const locked=nwInspectAccessPolicy(p,path.id);
  assert.equal(locked.classification,'protected',key);assert(locked.hardProtections.includes(id),key);assert.equal(locked.eligibleForAutomaticLifecycle,false,key);
 }
});
test('AE-1 separate actions do not manufacture broader protection or permission',()=>{
 const {p,w,path}=accessPolicyFixture();
 w.policies.rules.push(accessRule(path.id,'retire','deny'));
 const r=nwInspectAccessPolicy(p,path.id);
 assert.equal(r.decisions.reshape.allowed,true);assert.equal(r.decisions.rebind.allowed,true);assert.equal(r.decisions.disconnect.allowed,false);
 w.policies.rules[0].decision='allow';assert.equal(nwInspectAccessPolicy(p,path.id).eligibleForAutomaticLifecycle,true);
});
test('AE-1 incomplete/shared/referenced closures stay ineligible; exhaustion and invalid roots propagate',()=>{
 const {p,w,path,binding,edge,building}=accessPolicyFixture();
 assert.throws(()=>nwInspectAccessPolicy(p,building.id),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>nwInspectAccessPolicy(p,path.id,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
 w.relations=w.relations.filter(r=>r.id!==edge.id);assert.equal(nwInspectAccessPolicy(p,path.id).exclusive,false);assert.equal(nwInspectAccessPolicy(p,path.id).eligibleForAutomaticLifecycle,false);
 w.relations.push(edge,{...binding,id:'synthetic-shared-binding'});assert.equal(nwInspectAccessPolicy(p,path.id).exclusive,false);
 w.relations.pop();w.relations.push({id:'synthetic-membership',kind:'member-of',sourceId:path.id,targetId:building.id,payload:{role:'member'}});
 assert.equal(nwInspectAccessPolicy(p,path.id).eligibleForAutomaticLifecycle,false);
});

test('U-05 authorized lifecycle depends on action permissions, not provenance',()=>{
 for(const origin of ['authored','imported','duplicated']){
  const {p,w,path,binding,edge}=accessPolicyFixture();path.origin=origin;
  const rules=[accessRule(path.id,'retire','allow'),accessRule(path.id,'reconstruct','allow'),...([binding,edge].flatMap(r=>['detach','retire'].map(action=>accessRule(r.id,action,'allow'))))];
  w.policies.rules.push(...rules);
  const before=structuredClone(p),r=nwInspectAccessPolicy(p,path.id);
  assert.equal(r.originClass,'manual');assert.equal(r.eligibleForAutomaticLifecycle,false);assert.equal(r.eligibleForAuthorizedLifecycle,true);
  assert.equal(r.decisions.reshape.allowed,false);assert.deepEqual(p,before);
  w.policies.rules.find(r=>r.targetId===edge.id&&r.action==='retire').decision='deny';
  assert.equal(nwInspectAccessPolicy(p,path.id).eligibleForAuthorizedLifecycle,false);
 }
});

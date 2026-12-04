import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwChooseGroupCandidate } from '../src/native/world-coordinator.js';
import { nwVerifyGroupMovementDelta } from '../src/native/world-group-delta.js';
const gen=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Seal',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
function fixtures(p){
 const roads=es(p,'road'),parcel=es(p,'parcel')[0],bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2);
 return [
  ['direct',req(p.world.entities.filter(e=>['road','junction','building','parcel'].includes(e.kind)).map(e=>e.id),22,2)],
  ['direct',req(roads.map(e=>e.id),1,0)],
  ['same-provider',req(roads.map(e=>e.id),0,1)],
  ['same-provider',req(bs.map(e=>e.id),1,0)],
  ['alternate-provider',req([roads[0].payload.endId,parcel.id],16,0)]
 ];
}
test('independent verifier accepts exact direct and recovered deltas without replay',()=>{
 const p=gen(),before=structuredClone(p);
 for(const [strategy,q] of fixtures(p)){
  const r=nwChooseGroupCandidate(p,q),m=nwCreateStructureMeter(600000);
  assert.equal(r.plan.strategy,strategy);
  assert.deepEqual(nwVerifyGroupMovementDelta(p,r.proposal.project,q,r.plan,r.proposal.effects,m),r.proposal.effects);
  assert(m.snapshot().spent>0);assert.deepEqual(p,before);
 }
});
test('independent verifier rejects missing duplicate forged or misclassified effects',()=>{
 const p=gen(),q=fixtures(p)[0][1],r=nwChooseGroupCandidate(p,q),{project,effects}=r.proposal;
 for(const bad of [effects.slice(1),[...effects,effects[0]],effects.map((e,k)=>k===0?{...e,actor:'owner'}:e),effects.map((e,k)=>k===0?{...e,action:'retire'}:e)])assert.throws(()=>nwVerifyGroupMovementDelta(p,project,q,r.plan,bad),/effect inventory/);
});
test('independent verifier rejects wrong displacement, metadata, unrelated writes and lifecycle even if effects unchanged',()=>{
 const p=gen(),q=fixtures(p)[0][1],r=nwChooseGroupCandidate(p,q),{project,effects}=r.proposal;
 for(const [change,reason] of [
  [x=>get(x,es(p,'building')[0].id).geometry.transform.x+=1,/exact building displacement/],
  [x=>get(x,es(p,'junction')[0].id).geometry.position.y+=1,/exact junction displacement/],
  [x=>get(x,es(p,'parcel')[0].id).geometry.polygons[0].outer[0].x+=1,/exact parcel displacement/],
  [x=>get(x,es(p,'accessPath')[0].id).geometry.points[0].x+=1,/exact direct path/],
  [x=>get(x,es(p,'region')[0].id).geometry.polygons[0].outer[0].x+=1,/unrelated entity/],
  [x=>x.world.name='tampered',/metadata/],
  [x=>x.world.entities.pop(),/lifecycle/],
  [x=>x.world.relations[0].payload={tamper:true},/unrelated relation/]
 ]){
  const bad=structuredClone(project);change(bad);assert.throws(()=>nwVerifyGroupMovementDelta(p,bad,q,r.plan,effects),reason);
 }
});
test('recovered route geometry and alternate plan are independently constrained',()=>{
 const p=gen(),q=fixtures(p)[4][1],r=nwChooseGroupCandidate(p,q),{project,effects}=r.proposal,row=r.plan.reassignments[0],edge=p.world.relations.find(e=>e.id===row.connectionId);
 const bad=structuredClone(project);get(bad,edge.sourceId).geometry.points[0].x+=1;
 assert.throws(()=>nwVerifyGroupMovementDelta(p,bad,q,r.plan,effects),/entrance displacement/);
 for(const plan of [{...r.plan,reassignments:[]},{...r.plan,reassignments:[...r.plan.reassignments,row]},{...r.plan,reassignments:r.plan.reassignments.map(x=>({...x,distance:x.distance+1}))}])assert.throws(()=>nwVerifyGroupMovementDelta(p,project,q,plan,effects),/alternate plan/);
 const same=fixtures(p)[3][1],s=nwChooseGroupCandidate(p,same),next=structuredClone(s.proposal.project),changed=s.proposal.effects.find(e=>e.kind==='connection');
 next.world.relations.find(e=>e.id===changed.id).payload.targetPort.distance+=1;
 assert.throws(()=>nwVerifyGroupMovementDelta(p,next,same,s.plan,s.proposal.effects),/station differs/);
});
test('independent authority and shared budget fail closed',()=>{
 const p=gen(),q=fixtures(p)[0][1],r=nwChooseGroupCandidate(p,q),before=structuredClone(p);
 assert.throws(()=>nwVerifyGroupMovementDelta(p,r.proposal.project,q,r.plan,r.proposal.effects,nwCreateStructureMeter(1)),/work exhausted/);
 const locked=structuredClone(p);locked.world.policies.locks.push({targetId:q.targetIds[0],aspect:'pose'});
 const next=structuredClone(r.proposal.project);next.world.policies=locked.world.policies;
 assert.throws(()=>nwVerifyGroupMovementDelta(locked,next,q,r.plan,r.proposal.effects),/hard-protected/);
 assert.deepEqual(p,before);
});

test('RL-A2 verifier rejects tampered region and settlement displacement independently',()=>{
 const p=gen(),before=structuredClone(p),ids=['region','settlement','parcel'].map(kind=>es(p,kind)[0].id),q=req(ids,10,5);
 const r=nwChooseGroupCandidate(p,q),{project,effects}=r.proposal;
 assert.equal(r.plan.strategy,'direct');
 assert.deepEqual(nwVerifyGroupMovementDelta(p,project,q,r.plan,effects),effects);
 for(const kind of ['region','settlement']){
  const bad=structuredClone(project),target=get(bad,es(p,kind)[0].id);
  target.geometry.polygons[0].outer[0].x+=1;
  assert.throws(()=>nwVerifyGroupMovementDelta(p,bad,q,r.plan,effects),new RegExp('exact '+kind+' displacement'));
 }
 assert.deepEqual(p,before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwPlanGroupClearance } from '../src/native/world-clearance.js';
import { nwInventoryGroupTranslation } from '../src/native/world-group-intent.js';
import { nwChooseGroupCandidate } from '../src/native/world-coordinator.js';
import { nwVerifyGroupDelta } from '../src/native/world-group-delta.js';
const gen=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Bulldozers',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
const binding=(p,id)=>p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
function roadFixture(){
 const p=gen(),b=es(p,'building').find(e=>e.geometry.transform.y>0),path=get(p,binding(p,b.id).targetId);
 b.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 nwValidateRelationships(p);
 return {p,b,path,q:req(es(p,'road').map(e=>e.id),0,2)};
}
test('group road clearance retires exact unselected occupied obstruction, repairing surviving access atomically',()=>{
 const {p,b,path,q}=roadFixture(),before=structuredClone(p),root=nwCreateStructureMeter(2000000);
 assert.throws(()=>nwChooseGroupCandidate(p,q),/no group candidate/);
 assert.throws(()=>nwPlanGroupClearance(p,q,false),/not authorized/);
 const plan=nwPlanGroupClearance(p,q,true);assert.deepEqual(plan.roots,[b.id]);
 const r=nwChooseGroupCandidate(p,q,root,true),after=r.proposal.project;
 assert.equal(r.plan.strategy,'clearance-same-provider');assert.deepEqual(r.plan.clearance,plan);
 assert(!get(after,b.id)&&!get(after,path.id));
 assert.deepEqual(r.proposal.effects.filter(e=>e.action==='retire'),plan.effects);
 for(const id of nwInventoryGroupTranslation(p,q).protectedIds)assert(!plan.effects.some(e=>e.id===id));
 for(const j of es(p,'junction'))assert.equal(get(after,j.id).geometry.position.y,j.geometry.position.y+2);
 for(const e of es(p,'building').filter(e=>e.id!==b.id))assert.equal(get(after,e.id),e);
 assert.equal(after.world.allocation,p.world.allocation);assert.equal(after.world.policies,p.world.policies);
 assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 nwValidateRelationships(after);assert.deepEqual(p,before);
});
test('group building clearance uses simultaneous destination rather than old occupied positions',()=>{
 const p=gen(),[a,b]=es(p,'building').filter(e=>e.geometry.transform.y>0),parcel=es(p,'parcel')[0],dx=b.geometry.transform.x-a.geometry.transform.x,dy=b.geometry.transform.y-a.geometry.transform.y,q=req([a.id,parcel.id],dx,dy),before=structuredClone(p);
 const plan=nwPlanGroupClearance(p,q,true);assert.deepEqual(plan.roots,[b.id]);
 const r=nwChooseGroupCandidate(p,q,nwCreateStructureMeter(2000000),true);
 assert(r.plan.strategy.startsWith('clearance-'));assert.equal(get(r.proposal.project,a.id).geometry.transform.x,b.geometry.transform.x);
 assert(!get(r.proposal.project,b.id));assert(get(r.proposal.project,binding(p,a.id).targetId));
 const all=req(p.world.entities.filter(e=>['building','road','junction','parcel'].includes(e.kind)).map(e=>e.id),dx,dy);
 assert.throws(()=>nwPlanGroupClearance(p,all,true),/no group destination/);
 const direct=nwChooseGroupCandidate(p,all,nwCreateStructureMeter(2000000),true);
 assert.equal(direct.plan.strategy,'direct');assert(!direct.proposal.effects.some(e=>e.action==='retire'));assert.deepEqual(p,before);
});
test('authored obstruction, hard lock, denied retirement and protected access cannot be cleared',()=>{
 const {p,b,path,q}=roadFixture();
 b.origin='authored';assert.throws(()=>nwPlanGroupClearance(p,q,true),/authored or ineligible/);
 b.origin='generated';p.world.policies.locks.push({targetId:b.id,aspect:'existence'});
 assert.throws(()=>nwPlanGroupClearance(p,q,true),/hard-protected/);
 p.world.policies.locks=[];p.world.policies.rules.push({targetId:b.id,actor:'automated',action:'retire',decision:'deny'});
 assert.throws(()=>nwPlanGroupClearance(p,q,true),/permission denied/);
 p.world.policies.rules=[];path.origin='authored';
 assert.throws(()=>nwPlanGroupClearance(p,q,true),/protected or unsupported access/);
 const meter=nwCreateStructureMeter(600001);assert.throws(()=>nwChooseGroupCandidate(p,q,meter,true),/search work exhausted/);assert(meter.snapshot().remaining>=600000);
});
test('clearance opt-in does not permit selected building retirement or speculative deletion',()=>{
 const {p,b,q}=roadFixture(),group=req([...q.targetIds,b.id],q.dx,q.dy),before=structuredClone(p);
 assert.throws(()=>nwPlanGroupClearance(p,group,true),/no group destination/);
 const r=nwChooseGroupCandidate(p,group,nwCreateStructureMeter(2000000),true);
 assert(get(r.proposal.project,b.id));assert(get(r.proposal.project,binding(p,b.id).targetId));
 assert(!r.proposal.effects.some(e=>e.action==='retire'));assert.deepEqual(p,before);
});

test('independent clearance verifier derives exact retirement and surviving movement',()=>{
 const {p,q}=roadFixture(),r=nwChooseGroupCandidate(p,q,nwCreateStructureMeter(2000000),true),m=nwCreateStructureMeter(600000);
 assert.deepEqual(nwVerifyGroupDelta(p,r.proposal.project,q,r.plan,r.proposal.effects,m,true),r.proposal.effects);
 assert.throws(()=>nwVerifyGroupDelta(p,r.proposal.project,q,r.plan,r.proposal.effects),/not authorized/);
 assert(m.snapshot().spent>0);
 assert.throws(()=>nwVerifyGroupDelta(p,r.proposal.project,q,r.plan,r.proposal.effects,nwCreateStructureMeter(1),true),/work exhausted/);
});
test('independent clearance rejects fabricated plan, lost selected objects, unrelated deletion and changed effects',()=>{
 const {p,b,q}=roadFixture(),r=nwChooseGroupCandidate(p,q,nwCreateStructureMeter(2000000),true),{project,effects}=r.proposal,verify=(after,plan=r.plan,reported=effects)=>nwVerifyGroupDelta(p,after,q,plan,reported,nwCreateStructureMeter(600000),true);
 assert.throws(()=>verify(project,{...r.plan,clearance:{...r.plan.clearance,roots:[]}}),/clearance plan differs/);
 assert.throws(()=>verify(project,{...r.plan,clearance:{...r.plan.clearance,effects:r.plan.clearance.effects.slice(1)}}),/clearance plan differs/);
 const unrelated=structuredClone(project);unrelated.world.entities=unrelated.world.entities.filter(e=>e.id!==es(p,'parcel')[0].id);
 assert.throws(()=>verify(unrelated),/actual retirement inventory/);
 const lost=structuredClone(project);lost.world.entities=lost.world.entities.filter(e=>e.id!==q.targetIds[0]);
 assert.throws(()=>verify(lost),/selected root missing/);
 const restored=structuredClone(project);restored.world.entities.push(structuredClone(b));
 assert.throws(()=>verify(restored),/actual retirement inventory/);
 assert.throws(()=>verify(project,r.plan,effects.filter(e=>e.id!==b.id)),/clearance effect inventory/);
 assert.throws(()=>verify(project,r.plan,[...effects,effects[0]]),/effect inventory/);
 const locked=structuredClone(p);locked.world.policies.locks.push({targetId:b.id,aspect:'existence'});
 const samePolicies=structuredClone(project);samePolicies.world.policies=locked.world.policies;
 assert.throws(()=>nwVerifyGroupDelta(locked,samePolicies,q,r.plan,effects,nwCreateStructureMeter(600000),true),/hard-protected/);
});
test('clearance verifier checks selected access companions and independently admits building obstruction recovery',()=>{
 const p=gen(),[a,b]=es(p,'building').filter(e=>e.geometry.transform.y>0),parcel=es(p,'parcel')[0],q=req([a.id,parcel.id],b.geometry.transform.x-a.geometry.transform.x,b.geometry.transform.y-a.geometry.transform.y);
 const r=nwChooseGroupCandidate(p,q,nwCreateStructureMeter(2000000),true);
 assert.deepEqual(nwVerifyGroupDelta(p,r.proposal.project,q,r.plan,r.proposal.effects,nwCreateStructureMeter(600000),true),r.proposal.effects);
 const bad=structuredClone(r.proposal.project),path=binding(p,a.id).targetId;bad.world.entities=bad.world.entities.filter(e=>e.id!==path);
 assert.throws(()=>nwVerifyGroupDelta(p,bad,q,r.plan,r.proposal.effects,nwCreateStructureMeter(600000),true),/protected group companion missing/);
});

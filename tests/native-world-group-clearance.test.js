import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwPlanGroupClearance } from '../src/native/world-clearance.js';
import { nwInventoryGroupTranslation } from '../src/native/world-group-intent.js';
import { nwChooseGroupCandidate } from '../src/native/world-coordinator.js';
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

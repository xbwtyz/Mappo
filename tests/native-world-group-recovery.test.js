import { nwGetDiagnostic } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildGroupTranslation } from '../src/native/world-group-translation.js';
import { nwChooseGroupCandidate,nwBuildReviewedGroup } from '../src/native/world-coordinator.js';
import { nwGroupRouteImproves } from '../src/native/world-access.js';
import { nwVerifyGroupDelta } from '../src/native/world-group-delta.js';
const gen=()=>nwGenerateTown({preset:'small',seed:42,name:'Group recovery',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
test('same-provider joint road repair succeeds where direct disconnects, with one shared lease',()=>{
 const p=gen(),before=structuredClone(p),roads=es(p,'road'),q=req(roads.map(e=>e.id),0,1),root=nwCreateStructureMeter(2000000);
 assert.throws(()=>nwBuildGroupTranslation(p,q),/station|disconnect/);
 const r=nwChooseGroupCandidate(p,q,root),after=r.proposal.project;
 assert.deepEqual(r.attempts.map(a=>[a.strategy,a.result]),[['direct','refused'],['same-provider','candidate']]);
 assert.equal(r.plan.strategy,'same-provider');assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 for(const j of es(p,'junction'))assert.deepEqual(get(after,j.id).geometry.position,{...j.geometry.position,y:j.geometry.position.y+1});
 for(const b of es(p,'building'))assert.equal(get(after,b.id),b);
 for(const path of es(p,'accessPath')){
  const points=path.geometry.points,next=get(after,path.id).geometry.points;
  assert.deepEqual(next[0],points[0]);assert.deepEqual(next.at(-1),{...points.at(-1),y:points.at(-1).y+1});
 }
 assert.deepEqual(after.world.relations,p.world.relations);assert.equal(after.world.allocation,p.world.allocation);assert.equal(after.world.policies,p.world.policies);
 assert.deepEqual(after.world.entities.map(e=>e.id),p.world.entities.map(e=>e.id));assert.deepEqual(p,before);
});
test('selected buildings move simultaneously with existing road station remapping',()=>{
 const p=gen(),bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),q=req(bs.map(e=>e.id),1,0);
 assert.throws(()=>nwBuildGroupTranslation(p,q),/entrance|route|corridor|approach/);
 const r=nwChooseGroupCandidate(p,q),after=r.proposal.project;assert.equal(r.plan.strategy,'same-provider');
 for(const b of bs){
  assert.equal(get(after,b.id).geometry.transform.x,b.geometry.transform.x+1);
  const binding=p.world.relations.find(x=>x.kind==='access-binding'&&x.sourceId===b.id),edge=p.world.relations.find(x=>x.kind==='connection'&&x.sourceId===binding.targetId),next=after.world.relations.find(x=>x.id===edge.id);
  assert.equal(next.targetId,edge.targetId);assert.equal(next.payload.targetPort.side,edge.payload.targetPort.side);assert.equal(next.payload.targetPort.distance,edge.payload.targetPort.distance+1);
  assert.equal(get(after,binding.targetId).geometry.points[0].x,get(p,binding.targetId).geometry.points[0].x+1);
 }
 assert.deepEqual(nwChooseGroupCandidate(p,req([...q.targetIds].reverse(),1,0)),r);
});
test('direct wins without recovery; co-moved routes keep existing station and geometry',()=>{
 const p=gen(),ids=p.world.entities.filter(e=>['road','building','junction','parcel'].includes(e.kind)).map(e=>e.id),r=nwChooseGroupCandidate(p,req(ids,1,1));
 assert.equal(r.plan.strategy,'direct');assert.equal(r.attempts.length,1);
 assert.deepEqual(r.proposal.project.world.relations,p.world.relations);
});
test('authority, authored routes, final overlap and reserve are not bypassed',()=>{
 const p=gen(),roads=es(p,'road'),q=req(roads.map(e=>e.id),0,1),path=es(p,'accessPath')[0];
 path.origin='authored';const before=structuredClone(p);
 assert.throws(()=>nwChooseGroupCandidate(p,q),/no group candidate.*exclusive/);assert.deepEqual(p,before);
 path.origin='generated';p.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),e=>/hard-protected/.test(e.message)&&nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 p.world.policies.locks=[];const root=nwCreateStructureMeter(600001);assert.throws(()=>nwChooseGroupCandidate(p,q,root),/search work exhausted/);assert(root.snapshot().remaining>=600000);
 const [a,b]=es(p,'building'),parcel=es(p,'parcel')[0],collision=req([a.id,parcel.id],b.geometry.transform.x-a.geometry.transform.x,b.geometry.transform.y-a.geometry.transform.y);
 assert.throws(()=>nwChooseGroupCandidate(p,collision),/no group candidate/);
});

test('joint junction and parcel move reassigns disconnected entrances to the extended road',()=>{
 const p=gen(),before=structuredClone(p),[road,adjacent]=es(p,'road'),parcel=es(p,'parcel')[0],j=get(p,road.payload.endId);
 assert.equal(adjacent.payload.startId,j.id);
 const q=req([j.id,parcel.id],16,0),root=nwCreateStructureMeter(2000000);
 assert.throws(()=>nwBuildGroupTranslation(p,q));
 assert.throws(()=>nwBuildGroupTranslation(p,q,nwCreateStructureMeter(),'same-provider'),/station/);
 const r=nwChooseGroupCandidate(p,q,root),after=r.proposal.project;
 assert.deepEqual(r.attempts.map(a=>[a.strategy,a.result]),[['direct','refused'],['same-provider','refused'],['alternate-provider','candidate']]);
 assert(r.plan.reassignments.length>=2);
 assert.deepEqual(r.plan.reassignments,r.proposal.reassignments);
 for(const row of r.plan.reassignments){
  const old=p.world.relations.find(e=>e.id===row.connectionId),next=after.world.relations.find(e=>e.id===row.connectionId);
  assert.equal(old.targetId,adjacent.id);assert.equal(next.targetId,road.id);
  assert.equal(next.sourceId,old.sourceId);assert.equal(next.payload.targetPort.distance,row.distance);assert.equal(next.payload.targetPort.side,row.side);
  assert.deepEqual(r.proposal.effects.find(e=>e.id===row.connectionId),{id:row.connectionId,kind:'connection',action:'rebind',actor:'automated'});
 }
 assert.equal(get(after,j.id).geometry.position.x,j.geometry.position.x+16);
 assert.equal(get(after,parcel.id).geometry.polygons[0].outer[0].x,parcel.geometry.polygons[0].outer[0].x+16);
 for(const e of es(p,'building').concat(es(p,'road')))assert.equal(get(after,e.id),e);
 assert.deepEqual(after.world.entities.map(e=>e.id),p.world.entities.map(e=>e.id));
 assert.deepEqual(after.world.relations.map(e=>e.id),p.world.relations.map(e=>e.id));
 assert.equal(after.world.policies,p.world.policies);assert.equal(after.world.allocation,p.world.allocation);
 assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 assert.deepEqual(nwChooseGroupCandidate(p,req([parcel.id,j.id],16,0)),r);assert.deepEqual(p,before);
});
test('alternate provider cannot bypass original connection or new road authority',()=>{
 const p=gen(),[road,adjacent]=es(p,'road'),parcel=es(p,'parcel')[0],q=req([road.payload.endId,parcel.id],16,0);
 const r=nwChooseGroupCandidate(p,q),row=r.plan.reassignments[0];
 p.world.policies.locks.push({targetId:row.connectionId,aspect:'function'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),e=>/hard-protected/.test(e.message)&&nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 p.world.policies.locks=[];p.world.policies.rules.push({targetId:road.id,actor:'automated',action:'rebind',decision:'deny'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),/permission denied|no group candidate/);
 p.world.policies.rules=[];const root=nwCreateStructureMeter(600001);
 assert.throws(()=>nwChooseGroupCandidate(p,q,root),/search work exhausted/);assert(root.snapshot().remaining>=600000);
});

test('Royal Access B2b: group comparison is strict, Pareto-safe and metered',()=>{
 const score=(proximity,length,bends=0,continuity=0,roadId='r')=>({score:{proximity,length,bends,continuity,roadId}});
 const a=new Map([['a',score(3,5)],['b',score(4,6)]]),b=new Map([['a',score(2,5)],['b',score(4,6)]]),c=new Map([['a',score(2,5)],['b',score(4,7)]]);
 const m=nwCreateStructureMeter();
 assert(nwGroupRouteImproves(a,b,m));assert(!nwGroupRouteImproves(a,a,m));assert(!nwGroupRouteImproves(a,c,m));
 assert.throws(()=>nwGroupRouteImproves(a,b,nwCreateStructureMeter(1)),/work exhausted/);
});
test('Royal Access B2b: non-rigid group candidate work includes comparison and cold replay',()=>{
 const p=gen(),before=structuredClone(p),bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),q=req(bs.map(e=>e.id),1,0),root=nwCreateStructureMeter(2000000);
 const r=nwChooseGroupCandidate(p,q,root),replayed=nwBuildReviewedGroup(p,q,r.plan);
 assert.deepEqual(replayed.project,r.proposal.project);assert.deepEqual(replayed.effects,r.proposal.effects);
 nwVerifyGroupDelta(p,replayed.project,q,r.plan,replayed.effects);
 assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 assert.deepEqual(p,before);
});

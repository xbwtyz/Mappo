import test from 'node:test';
import assert from 'node:assert/strict';
import { nwEmptyProject,nwValidateStructure,nwPlanAddresses,nwAssertMonotoneAllocation,nwParseAddress,nwCreateStructureMeter,NW_LIMITS } from '../src/native/world-structure.js';

const ns='0123456789abcdef0123456789abcdef',world='fedcba9876543210fedcba9876543210';
const id=n=>'e:'+ns+':'+n;
const point=(x,y)=>({x,y,z:0});
const entity=(n,kind,geometry,payload)=>({id:id(n),kind,origin:'generated',geometry,payload});
function fixture(){
 const p=nwEmptyProject(world,ns,'Native city'),w=p.world;
 w.allocation.namespaces[0].highWater=9;
 w.entities=[
  entity(1,'junction',{kind:'point',position:point(0,0)},{}),
  entity(2,'junction',{kind:'point',position:point(20,0)},{}),
  entity(3,'road',{kind:'path',interior:[]},{startId:id(1),endId:id(2),width:6,class:'ordinary',rights:'public'}),
  entity(4,'parcel',{kind:'area',z:0,polygons:[{outer:[{x:0,y:1},{x:10,y:1},{x:10,y:10},{x:0,y:10}],holes:[]}]},{role:'independent'}),
  entity(5,'building',{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:4,y:5,z:0,rotation:0}},{functionalClass:'access-required',height:4,ports:[{key:'entry',point:{x:1,y:0},role:'entrance'}]}),
  entity(6,'accessPath',{kind:'freePath',points:[point(5,5),point(5,3)]},{width:1,rights:'public'})
 ];
 w.relations=[
 {id:id(7),kind:'access-binding',sourceId:id(5),targetId:id(6),payload:{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}},
 {id:id(8),kind:'connection',sourceId:id(6),targetId:id(3),payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:5,side:'left'},mode:'pedestrian'}}
 ];
 w.policies.locks=[{targetId:id(4),aspect:'existence'}];return p;
}
test('native empty world uses a separate identity and starts with an empty allocation',()=>{
 const p=nwEmptyProject(world,ns,'Empty');const r=nwValidateStructure(p);
 assert.equal(r.stage,'structure');assert.equal(r.entityCount,0);assert.equal(r.relationCount,0);
 assert.equal(p.world.id,'w:'+world);assert.equal(p.world.allocation.namespaces[0].highWater,0);
 assert.throws(()=>nwEmptyProject(ns,ns,'Bad'),/distinct/);
});
test('native records share one address space; independent land and degree-one roads are structural facts',()=>{
 const p=fixture(),prior=structuredClone(p),r=nwValidateStructure(p);
 assert.equal(r.entityCount,6);assert.equal(r.relationCount,2);assert.deepEqual(p,prior);
 p.world.entities.reverse();p.world.relations.reverse();
 assert.equal(nwValidateStructure(p).entityCount,6);
 assert.equal(nwValidateStructure(JSON.parse(JSON.stringify(p))).relationCount,2);
});
test('native structural validator rejects unsupported data, bad references and duplicate IDs without repair',()=>{
 const cases=[
 [p=>p.schemaVersion=11,/schema version/],
 [p=>p.world.entities[0].id=id(10),/outside allocation/],
 [p=>p.world.relations[0].id=id(1),/duplicate address/],
 [p=>p.world.relations[0].targetId=id(9),/dangling/],
 [p=>p.world.entities[2].payload.endId=id(4),/endpoint kind/],
 [p=>p.world.entities[2].payload.endId=id(1),/same road endpoints/],
 [p=>p.world.entities[0].geometry.position.z=1,/first-slice z/],
 [p=>p.world.entities[0].geometry.position.x=Infinity,/x/],
 [p=>p.world.entities[0].geometry.position.x=-0,/x/],
 [p=>p.world.entities[0].geometry.position.y=100001,/y/],
 [p=>p.world.entities[2].payload.rights='unknown',/rights/],
 [p=>p.world.entities[4].payload.ports.push({...p.world.entities[4].payload.ports[0]}),/duplicate port/],
 [p=>p.world.entities[0].cache={},/keys/],
 [p=>p.world.relations[0].payload.entrance={kind:'magic'},/locator/],
 [p=>p.world.policies.locks.push({...p.world.policies.locks[0]}),/duplicate lock/],
 [p=>p.world.policies.locks[0].targetId=id(9),/unknown lock/],
 [p=>p.world.policies.locks[0]={targetId:id(7),aspect:'geometry'},/relation geometry lock/],
 [p=>p.world.allocation.namespaces.push({...p.world.allocation.namespaces[0]}),/duplicate namespace/],
 [p=>p.world.allocation.namespaces[0].highWater=-1,/high water/],
 [p=>delete p.world.entities[0],/sparse|extra keys/],
 [p=>p.world.entities[3].geometry.polygons[0].outer=Array(129).fill({x:0,y:0}),/ring length/]
 ];
 for(const [mutate,expected] of cases){const p=fixture();mutate(p);assert.throws(()=>nwValidateStructure(p),expected);}
});
test('structural stage rejects accessors and unsupported object prototypes without evaluating a getter',()=>{
 const p=fixture();let accessed=false;
 Object.defineProperty(p.world.entities[0],'origin',{enumerable:true,get(){accessed=true;throw Error('getter');}});
 assert.throws(()=>nwValidateStructure(p),/field origin/);assert.equal(accessed,false);
 const q=fixture();Object.setPrototypeOf(q.world,{});
 assert.throws(()=>nwValidateStructure(q),/world record/);
});
test('allocation plan stable across request order, no mutation, shared IDs and retired-only high water',()=>{
 const p=fixture(),before=structuredClone(p.world.allocation),a=nwPlanAddresses(before,ns,['road:2','entity:1','edge:1']);
 const b=nwPlanAddresses(before,ns,['edge:1','road:2','entity:1']);
 assert.deepEqual(a,b);assert.deepEqual(before,p.world.allocation);
 assert.deepEqual(a.addresses.map(x=>x.id),[id(10),id(11),id(12)]);
 assert.equal(a.allocation.namespaces[0].highWater,12);
 assert(nwAssertMonotoneAllocation(before,a.allocation));assert.throws(()=>nwAssertMonotoneAllocation(a.allocation,before),/rollback/);
 assert.throws(()=>nwPlanAddresses(before,ns,['duplicate','duplicate']),/duplicate/);
 assert.throws(()=>nwPlanAddresses(before,world,['x']),/unknown/);
 const retired={version:1,namespaces:[{namespace:ns,highWater:20},{namespace:world,highWater:30}]};
 const next=nwPlanAddresses(retired,ns,['new']);assert.equal(next.addresses[0].id,id(21));assert.equal(next.allocation.namespaces[1].highWater,30);
 assert.throws(()=>nwAssertMonotoneAllocation(retired,{version:1,namespaces:[{namespace:ns,highWater:21}]}),/rollback/);
});
test('canonical addresses refuse unsafe counters, leading zeros and unsupported namespaces',()=>{
 assert.deepEqual(nwParseAddress(id(Number.MAX_SAFE_INTEGER)),{namespace:ns,sequence:Number.MAX_SAFE_INTEGER});
 for(const bad of [id(0),id('01'),id('9007199254740992'),'r:'+ns+':1','e:'+ns.toUpperCase()+':1','e:'+ns+':1\n'])assert.throws(()=>nwParseAddress(bad),/address|sequence/);
 const a={version:1,namespaces:[{namespace:ns,highWater:Number.MAX_SAFE_INTEGER}]};
 assert.throws(()=>nwPlanAddresses(a,ns,['new']),/exhausted/);
});
test('bounded structure stage charges before work and refuses without changing input',()=>{
 const p=fixture(),before=structuredClone(p),r=nwValidateStructure(p);
 assert(r.work.spent>0);assert(r.work.spent<NW_LIMITS.work);
 const exact=nwCreateStructureMeter(r.work.spent);assert.equal(nwValidateStructure(p,exact).work.remaining,0);
 const small=nwCreateStructureMeter(r.work.spent-1);assert.throws(()=>nwValidateStructure(p,small),/work exhausted/);
 assert.deepEqual(p,before);assert.throws(()=>nwCreateStructureMeter(NW_LIMITS.work+1),/invalid work/);
});

test('Ratification: approved4608 entity boundary leaves all other native limits unchanged',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),{limits:NW_LIMITS,structure:nwValidateStructure}=await accelerationLawFactory({historicalCapacity:true});
 assert.deepEqual(NW_LIMITS,{coordinate:100000,entities:4608,relations:8192,namespaces:256,vertices:128,rings:16,polygons:8,path:128,ports:64,rules:8192,locks:8192,work:6000000});
 const p=nwEmptyProject(world,ns,'Exact structural headroom');
 p.world.allocation.namespaces[0].highWater=4609;
 p.world.entities=Array.from({length:4608},(_,i)=>entity(i+1,'junction',{kind:'point',position:point(i,0)},{}));
 assert.equal(nwValidateStructure(p).entityCount,4608);
 p.world.entities.push(entity(4609,'junction',{kind:'point',position:point(4608,0)},{}));
 assert.throws(()=>nwValidateStructure(p),/entities length/);
});

test('Royal Two Thousand: approved9216 entity and10240 relation boundaries preserve all other native limits',()=>{
 assert.deepEqual(NW_LIMITS,{coordinate:100000,entities:9216,relations:10240,namespaces:256,vertices:128,rings:16,polygons:8,path:128,ports:64,rules:8192,locks:8192,work:6000000});
 const p=nwEmptyProject(world,ns,'Approved2K entity headroom');p.world.allocation.namespaces[0].highWater=9217;p.world.entities=Array.from({length:9216},(_,i)=>entity(i+1,'junction',{kind:'point',position:point(i,0)},{}));assert.equal(nwValidateStructure(p).entityCount,9216);p.world.entities.push(entity(9217,'junction',{kind:'point',position:point(9216,0)},{}));let before=structuredClone(p);assert.throws(()=>nwValidateStructure(p),/entities length/);assert.deepEqual(p,before);
 // Structural cardinality only: relationship semantic validity remains the
 // separate full-law gate; these duplicate logical links grant no authority.
 const q=nwEmptyProject(world,ns,'Approved2K relation headroom');q.world.allocation.namespaces[0].highWater=10243;q.world.entities=[entity(1,'junction',{kind:'point',position:point(0,0)},{}),entity(2,'junction',{kind:'point',position:point(1,0)}, {})];q.world.relations=Array.from({length:10240},(_,i)=>({id:id(i+3),kind:'admin-owner',sourceId:id(1),targetId:id(2),payload:{}}));assert.equal(nwValidateStructure(q).relationCount,10240);q.world.relations.push({id:id(10243),kind:'admin-owner',sourceId:id(1),targetId:id(2),payload:{}});before=structuredClone(q);assert.throws(()=>nwValidateStructure(q),/relations length/);assert.deepEqual(q,before);
});

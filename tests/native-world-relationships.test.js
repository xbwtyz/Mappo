import test from 'node:test';
import assert from 'node:assert/strict';
import { nwEmptyProject,nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwValidateRelationships,nwDirectEligibility } from '../src/native/world-relationships.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210';
const id=n=>'e:'+ns+':'+n,p=(x,y)=>({x,y}),xyz=(x,y)=>({x,y,z:0});
const rect=(x,y,w,h)=>[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
const area=(x,y,w,h)=>({kind:'area',z:0,polygons:[{outer:rect(x,y,w,h),holes:[]}]});
function fixture(){
 const f=nwEmptyProject(wn,ns,'Royal Law'),w=f.world;
 w.allocation.namespaces[0].highWater=9;
 const e=(n,kind,geometry,payload,origin='generated')=>({id:id(n),kind,origin,geometry,payload});
 w.entities=[
 e(1,'junction',{kind:'point',position:xyz(0,0)},{}),
 e(2,'junction',{kind:'point',position:xyz(20,0)},{}),
 e(3,'road',{kind:'path',interior:[]},{startId:id(1),endId:id(2),width:6,class:'ordinary',rights:'public'}),
 e(4,'parcel',area(2,1,12,14),{role:'independent'}),
 e(5,'building',{kind:'localArea',polygons:[{outer:rect(0,0,4,4),holes:[]}],transform:{x:8,y:8,z:0,rotation:0}},{functionalClass:'access-required',height:3,ports:[{key:'entry',point:p(2,0),role:'entrance'}]},'authored'),
 e(6,'accessPath',{kind:'freePath',points:[xyz(10,8),xyz(10,3)]},{width:1,rights:'public'}),
 e(7,'region',area(-10,-10,40,40),{role:'conceptual'})
 ];
 w.relations=[
 {id:id(8),kind:'access-binding',sourceId:id(5),targetId:id(6),payload:{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}},
 {id:id(9),kind:'connection',sourceId:id(6),targetId:id(3),payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:10,side:'left'},mode:'pedestrian'}}
 ];
 return f;
}
function edge(f,kind,a,b,payload={}){const w=f.world,n=++w.allocation.namespaces[0].highWater;w.relations.push({id:id(n),kind,sourceId:id(a),targetId:id(b),payload});}
test('native independent land and real pedestrian corridor validate without mutation',()=>{
 const f=fixture(),before=structuredClone(f),r=nwValidateRelationships(f);
 assert.equal(r.stage,'relationships');assert.equal(r.requiredBindings,1);assert.deepEqual(f,before);
 f.world.entities.reverse();f.world.relations.reverse();assert.equal(nwValidateRelationships(f).requiredBindings,1);
});
test('ownership cycles and duplicate logical relationships refuse but membership cycles do not imply ownership',()=>{
 const f=fixture();edge(f,'admin-owner',4,7);edge(f,'member-of',5,7,{role:'member'});
 assert.equal(nwValidateRelationships(f).relationCount,4);
 edge(f,'member-of',5,7,{role:'member'});assert.throws(()=>nwValidateRelationships(f),/duplicate membership/);
 const g=fixture();edge(g,'admin-owner',4,7);edge(g,'admin-owner',4,7);assert.throws(()=>nwValidateRelationships(g),/multiple administrative/);
 const h=fixture();h.world.allocation.namespaces[0].highWater=10;
 h.world.entities.push({id:id(10),kind:'region',origin:'generated',geometry:area(-8,-8,30,30),payload:{role:'conceptual'}});
 edge(h,'member-of',7,10,{role:'member'});edge(h,'member-of',10,7,{role:'member'});nwValidateRelationships(h);
 edge(h,'admin-owner',7,10);edge(h,'admin-owner',10,7);assert.throws(()=>nwValidateRelationships(h),/ownership cycle/);
});
test('required access cannot be satisfied with a dangling, closed, duplicate or geometrically false binding',()=>{
 const cases=[
 [w=>w.relations.pop(),/does not terminate/],
 [w=>w.entities[2].payload.rights='closed',/closed/],
 [w=>w.entities[5].payload.rights='closed',/closed/],
 [w=>w.entities[4].payload.ports[0].point=p(2,2),/entrance not on/],
 [w=>w.entities[5].geometry.points[0]=xyz(10.1,8),/do not coincide/],
 [w=>w.relations[1].payload.targetPort.distance=11,/disconnected/],
 [w=>w.relations[1].payload.targetPort.side='right',/disconnected/],
 [w=>w.relations[1].payload.targetPort.distance=0,/ambiguous/],
 [w=>w.entities[4].payload.functionalClass='decorative',/ineligible/],
 [w=>w.entities[5].payload.width=5,/straight face/]
 ];
 for(const [mutate,regex] of cases){const f=fixture();mutate(f.world);assert.throws(()=>nwValidateRelationships(f),regex);}
 const f=fixture();edge(f,'access-binding',5,6,structuredClone(f.world.relations[0].payload));
 assert.throws(()=>nwValidateRelationships(f),/duplicate required/);
});
test('physical access clearance checks unrelated building obstacles',()=>{
 const f=fixture(),w=f.world;
 w.allocation.namespaces[0].highWater=10;
 w.entities.push({id:id(10),kind:'building',origin:'generated',geometry:{kind:'localArea',polygons:[{outer:rect(0,0,1,1),holes:[]}],transform:{x:9.5,y:5,z:0,rotation:0}},payload:{functionalClass:'decorative',height:2,ports:[]}});
 assert.throws(()=>nwValidateRelationships(f),/obstructed by building/);
 w.entities.at(-1).geometry.transform.x=12;
 assert.equal(nwValidateRelationships(f).requiredBindings,1);
});
test('direct-target eligibility observes explicit deny, hard lock and disabled destructive automation',()=>{
 const f=fixture(),q={targetId:id(5),actor:'manual',action:'translate'};
 assert.equal(nwDirectEligibility(f,q).allowed,true);
 f.world.policies.rules.push({...q,decision:'deny'});
 assert.equal(nwDirectEligibility(f,q).reason,'direct-rule');assert.equal(nwDirectEligibility(f,q).allowed,false);
 f.world.policies.rules[0].decision='allow';f.world.policies.locks.push({targetId:id(5),aspect:'pose'});
 assert.equal(nwDirectEligibility(f,q).reason,'hard-lock');
 assert.equal(nwDirectEligibility(f,{...q,action:'retire'}).reason,'hard-lock');
 assert.equal(nwDirectEligibility(f,{targetId:id(4),actor:'automated',action:'reshape'}).allowed,false);
 f.world.policies.rules.push({targetId:id(4),actor:'automated',action:'retire',decision:'allow'});
 assert.equal(nwDirectEligibility(f,{targetId:id(4),actor:'automated',action:'retire'}).reason,'destructive-capability-disabled');
});
test('integrated relationship validation shares one bounded meter and refuses incomplete scans',()=>{
 const f=fixture(),prior=structuredClone(f),r=nwValidateRelationships(f);
 assert.equal(nwValidateRelationships(f,nwCreateStructureMeter(r.work.spent)).work.remaining,0);
 assert.throws(()=>nwValidateRelationships(f,nwCreateStructureMeter(r.work.spent-1)),/work exhausted/);
 assert.deepEqual(f,prior);
});

test('AE-D04 explicit unmet requirement is valid editor state, but strict admission refuses it',()=>{
 const f=fixture(),w=f.world;w.entities=w.entities.filter(e=>e.id!==id(6));w.relations=[];
 assert.equal(nwValidateRelationships(f).requiredBindings,0);
 assert.throws(()=>nwValidateRelationships(f,nwCreateStructureMeter(),{strictConnectivity:true}),/missing required/);
 w.entities.find(e=>e.id===id(5)).payload.ports=[];assert.throws(()=>nwValidateRelationships(f),/missing required entrance/);
});

test('Inactive native F completes the original forty mixed edits and exact nineteenth road-width witness',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationSession}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationSession({runtime:inactiveFRuntime});assert.equal(r.rows.length,40);assert.equal(r.status,'passed');assert.deepEqual(r.blocked,[]);assert.equal(r.rows[18].id,'road-width');assert.equal(r.rows[18].request.width,6.5);assert.equal(r.rows[18].request.targetId,'e:00000000000000000000000000000002:70');assert.equal(r.replays.length,2*r.retained);for(const x of r.replays){assert(x.work.success);assert.equal(x.work.limit,4000000);}for(const k of ['consent','stale','branch','invalidImport','reopened','consumedAllocation'])assert.equal(r[k],true);assert.equal(r.independent.status,'passed');console.log('NATIVE_F_SESSION '+JSON.stringify(r));
});

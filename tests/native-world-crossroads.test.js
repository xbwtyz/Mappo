import test from 'node:test';
import assert from 'node:assert/strict';
import {nwNormalizeRoadEdit,nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta} from '../src/native/world-road-edit.js';
import {nwEmptyProject,nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwValidateGeometry} from '../src/native/world-geometry.js';
import {nwInspectCrossroads,nwSurveyStagedCrossroads,nwBuildStagedCrossroads,nwVerifyStagedCrossroads,nwBuildJunctionWeld,nwVerifyJunctionWeld} from '../src/native/world-crossroads.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {nwNormalizeCoordinated,nwChooseCoordinated,nwVerifyCoordinatedDelta,nwChooseGroupCandidate} from '../src/native/world-coordinator.js';
import {nwVerifyGroupDelta} from '../src/native/world-group-delta.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210';
const p=(x,y)=>({x,y,z:0});
function fixture(){return nwEmptyProject(wn,ns,'Crossroads');}
function add(f,kind,geometry,payload){
 const w=f.world,id='e:'+ns+':'+(++w.allocation.namespaces[0].highWater);
 const e={id,kind,origin:'authored',geometry,payload};w.entities.push(e);return e;
}
function junction(f,pt){return add(f,'junction',{kind:'point',position:pt},{});}
function road(f,a,b,interior=[]){return add(f,'road',{kind:'path',interior},{startId:a.id,endId:b.id,width:6,class:'ordinary',rights:'public'});}
function pair(a,b,c,d,{shared=false,bends=[]}={}){
 const f=fixture(),j1=junction(f,a),j2=junction(f,b),r1=road(f,j1,j2);
 const j3=shared?j2:junction(f,c),j4=junction(f,d),r2=road(f,j3,j4,bends);
 return {f,r1,r2,j1,j2,j3,j4};
}
const inspect=({f,r1,r2},nearMetres=0,m)=>nwInspectCrossroads(f,{roadIds:[r1.id,r2.id],nearMetres},m);
test('Crossroads identifies X, T, endpoint identity, overlap and near-miss without weakening admission',()=>{
 const cases=[
  [pair(p(0,0),p(20,0),p(10,-10),p(10,10)),'x-crossing','exact-witness',{x:10,y:0}],
  [pair(p(0,0),p(20,0),p(10,0),p(10,10)),'t-junction','exact-witness',{x:10,y:0}],
  [pair(p(0,0),p(20,0),p(20,0),p(20,10)),'endpoint-touch','distinct-junction-identities',{x:20,y:0}],
  [pair(p(0,0),p(20,0),p(20,0),p(20,10),{shared:true}),'shared-junction','already-connected',{x:20,y:0}],
  [pair(p(0,0),p(20,0),p(10,0),p(30,0)),'overlap','ambiguous-overlap',undefined],
  [pair(p(0,0),p(20,0),p(10,.5),p(10,10)),'near-miss','no-automatic-connection',undefined]
 ];
 for(const [world,kind,disposition,point] of cases){
  const before=structuredClone(world.f),result=inspect(world,1),[row]=result.contacts;
  assert.equal(result.contacts.length,1);assert.equal(row.kind,kind);assert.equal(row.disposition,disposition);assert.deepEqual(row.point,point);
  assert.deepEqual(world.f,before);assert(Object.isFrozen(result)&&Object.isFrozen(row)&&Object.isFrozen(row.roadIds));
  if(kind==='shared-junction'||kind==='near-miss')nwValidateGeometry(world.f);
  else assert.throws(()=>nwValidateGeometry(world.f),/road intersection lacks compatible shared junction/);
 }
});
test('Crossroads refuses to invent a representable junction for a non-dyadic crossing',()=>{
 const world=pair(p(0,0),p(3,1),p(0,1),p(1,0));
 const [row]=inspect(world).contacts;
 assert.equal(row.kind,'x-crossing');assert.equal(row.disposition,'exact-witness');assert.deepEqual(row.point,{x:.75,y:.25});
 const other=pair(p(0,0),p(2,1),p(0,1),p(1,0));
 const [bad]=inspect(other).contacts;
 assert.equal(bad.kind,'x-crossing');assert.equal(bad.disposition,'unrepresentable-witness');assert.equal(bad.point,null);
});
test('Crossroads detects ambiguous interior bend touches and retains segment evidence',()=>{
 const world=pair(p(0,0),p(20,0),p(5,5),p(15,5),{bends:[p(10,0)]});
 const rows=inspect(world).contacts;
 assert.equal(rows.length,2);assert(rows.every(r=>r.kind==='interior-touch'&&r.disposition==='ambiguous-interior-touch'));
 assert.deepEqual(rows.map(r=>r.segmentIndices),[[0,0],[0,1]]);
});
test('Crossroads canonical order, selected-road scan, explicit protection and bounded meter',()=>{
 const world=pair(p(0,0),p(20,0),p(10,-10),p(10,10));
 const {f,r1,r2}=world;
 f.world.policies.locks.push({targetId:r2.id,aspect:'function'});
 f.world.policies.rules.push({targetId:r1.id,actor:'manual',action:'reshape',decision:'deny'});
 const extra=road(f,junction(f,p(100,100)),junction(f,p(120,100)));
 const original=inspect(world);
 assert.deepEqual(original.explicitRuleTargets,[r1.id]);assert.deepEqual(original.explicitLockTargets,[r2.id]);
 assert.deepEqual(nwInspectCrossroads(f,{roadIds:[r1.id],nearMetres:0}).contacts,original.contacts);
 f.world.entities.reverse();
 assert.deepEqual(nwInspectCrossroads(f,{roadIds:[r2.id,r1.id],nearMetres:0}),original);
 assert.deepEqual(nwInspectCrossroads(f,{roadIds:[extra.id],nearMetres:0}).contacts,[]);
 const before=structuredClone(f);
 assert.throws(()=>inspect(world,0,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
 assert.deepEqual(f,before);
 for(const q of [{roadIds:[],nearMetres:0},{roadIds:[r1.id,r1.id],nearMetres:0},{roadIds:[r1.id],nearMetres:-1},{roadIds:[r1.id],nearMetres:101},{roadIds:[r1.id],nearMetres:0,extra:true}])assert.throws(()=>nwInspectCrossroads(f,q));
});
test('Crossroads does not connect near misses outside chosen radius or admit unsupported elevation',()=>{
 const world=pair(p(0,0),p(20,0),p(10,.5),p(10,10));
 assert.deepEqual(inspect(world,.49).contacts,[]);assert.equal(inspect(world,.5).contacts[0].kind,'near-miss');
 world.j3.geometry.position.z=1;assert.throws(()=>inspect(world,1),/first-slice z/);
});

function weldFixture(){
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(20,0)),r1=road(f,a,b),c=junction(f,p(30,10)),d=junction(f,p(50,10)),r2=road(f,c,d,[p(40,14)]),e=junction(f,p(30,30)),r3=road(f,e,c);
 nwValidateRelationships(f);
 return {f,a,b,c,d,e,r1,r2,r3,q:{sourceId:c.id,targetId:b.id}};
}
test('Crossroads Revisited A1 weld retains explicit target, rewires both incident roads, preserves bend and allocation',()=>{
 const {f,b,c,r1,r2,r3,q}=weldFixture(),before=structuredClone(f),r=nwBuildJunctionWeld(f,q),after=r.project;
 const get=id=>after.world.entities.find(e=>e.id===id);
 assert.equal(get(c.id),undefined);assert.deepEqual(get(b.id),b);assert.deepEqual(get(r1.id),r1);
 assert.deepEqual(get(r2.id),{...r2,payload:{...r2.payload,startId:b.id}});
 assert.deepEqual(get(r3.id),{...r3,payload:{...r3.payload,endId:b.id}});
 assert.deepEqual(after.world.allocation,f.world.allocation);assert.deepEqual(after.world.relations,f.world.relations);assert.deepEqual(after.world.policies,f.world.policies);
 assert.deepEqual(r.effects.map(e=>[e.id,e.action]).sort(),[[c.id,'retire'],[r2.id,'reshape'],[r3.id,'reshape']].sort());
 assert.deepEqual(nwVerifyJunctionWeld(f,after,q,r.effects),r.effects);
 assert.deepEqual(nwBuildJunctionWeld(f,q),r);assert.deepEqual(f,before);
 const forged=structuredClone(after);forged.world.entities.find(e=>e.id===r2.id).geometry.interior[0].y++;
 assert.throws(()=>nwVerifyJunctionWeld(f,forged,q,r.effects),/entity delta differs/);
 assert.throws(()=>nwVerifyJunctionWeld(f,after,q,r.effects.slice(1)),/effect inventory differs/);
});
test('Crossroads Revisited A1 refuses self-loops, protected topology, unsupported dependencies and exhaustion',()=>{
 const {f,b,c,d,r2,q}=weldFixture();
 assert.throws(()=>nwBuildJunctionWeld(f,{sourceId:c.id,targetId:d.id}),/self-loop/);
 for(const id of [b.id,c.id,r2.id]){
  f.world.policies.locks.push({targetId:id,aspect:'function'});const before=structuredClone(f);
  assert.throws(()=>nwBuildJunctionWeld(f,q),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(f,before);f.world.policies.locks.pop();
 }
 f.world.policies.rules.push({targetId:c.id,actor:'manual',action:'retire',decision:'allow'});
 assert.throws(()=>nwBuildJunctionWeld(f,q),/explicit policy/);f.world.policies.rules.pop();
 const before=structuredClone(f);assert.throws(()=>nwBuildJunctionWeld(f,q,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');assert.deepEqual(f,before);
 assert.throws(()=>nwBuildJunctionWeld(f,{sourceId:c.id,targetId:c.id}),/distinct/);
});
test('Crossroads Revisited A1 rejects unresolved overlap after rewiring without mutating original',()=>{
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(20,0)),c=junction(f,p(0,10));
 // Two roads share b; welding c into a would duplicate their edge.
 road(f,a,b);road(f,c,b);nwValidateRelationships(f);const before=structuredClone(f);
 assert.throws(()=>nwBuildJunctionWeld(f,{sourceId:c.id,targetId:a.id}),/intersection|overlap|duplicate/);
 assert.deepEqual(f,before);
});


test('DC-1 derives changed road scope from staged endpoint closure and inventories each new crossing once',()=>{
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(60,0)),horizontal=road(f,a,b);
 const c=junction(f,p(20,-40)),d=junction(f,p(20,-10)),e=junction(f,p(40,-40)),r1=road(f,c,d),r2=road(f,e,d);
 const extra=road(f,junction(f,p(100,100)),junction(f,p(120,100)));
 nwValidateRelationships(f);
 const staged=structuredClone(f);staged.world.entities.find(x=>x.id===d.id).geometry.position.y=20;
 const prior=structuredClone(f),candidate=structuredClone(staged),r=nwSurveyStagedCrossroads(f,staged);
 assert.deepEqual(r.roadIds,[r1.id,r2.id].sort());
 assert.deepEqual(r.sites.map(s=>s.point),[{x:20,y:0}]); // r2 intersects at x=26.666..., which is not exact
 assert.equal(r.sites[0].disposition,'exact-site');
 assert.deepEqual(r.sites[0].roadIds,[horizontal.id,r1.id].sort());
 assert.equal(r.blockedContactIndices.length,1);
 assert.equal(r.contacts[r.blockedContactIndices[0]].disposition,'unrepresentable-witness');
 assert.equal(r.contacts.filter(c=>c.kind==='shared-junction').length,1);
 assert(!r.contacts.some(c=>c.roadIds.includes(extra.id)));
 assert.deepEqual(f,prior);assert.deepEqual(staged,candidate);
 assert(Object.isFrozen(r)&&Object.isFrozen(r.sites[0].contactIndices));
 staged.world.entities.reverse();assert.deepEqual(nwSurveyStagedCrossroads(f,staged),r);
 assert.throws(()=>nwSurveyStagedCrossroads(f,staged,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
});
test('DC-1 collects multiple exact X sites on one bent staged road and ignores near misses',()=>{
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(60,0)),r=road(f,a,b);
 const v1=road(f,junction(f,p(20,10)),junction(f,p(20,40)));
 const v2=road(f,junction(f,p(40,10)),junction(f,p(40,40)));
 const near=road(f,junction(f,p(55,21)),junction(f,p(55,40)));
 nwValidateRelationships(f);
 const staged=structuredClone(f);staged.world.entities.find(e=>e.id===r.id).geometry.interior=[p(10,20),p(50,20)];
 const s=nwSurveyStagedCrossroads(f,staged);
 assert.deepEqual(s.roadIds,[r.id]);assert.deepEqual(s.sites.map(x=>x.point),[{x:20,y:20},{x:40,y:20}]);
 assert.deepEqual(s.sites.map(x=>x.roadIds),[[r.id,v1.id].sort(),[r.id,v2.id].sort()]);
 assert.deepEqual(s.blockedContactIndices,[]);assert(!s.contacts.some(c=>c.roadIds.includes(near.id)));
 assert.deepEqual(nwSurveyStagedCrossroads(f,f).sites,[]);
});
test('DC-1 coalesces T contacts with both branches of an existing junction into one exact site',()=>{
 const f=fixture(),j=junction(f,p(20,0)),a=road(f,junction(f,p(0,0)),j),b=road(f,j,junction(f,p(40,0)));
 const lo=junction(f,p(20,10)),hi=junction(f,p(20,40)),moving=road(f,lo,hi);
 nwValidateRelationships(f);
 const staged=structuredClone(f);staged.world.entities.find(e=>e.id===lo.id).geometry.position.y=-20;
 const r=nwSurveyStagedCrossroads(f,staged);
 assert.deepEqual(r.sites,[{point:{x:20,y:0},roadIds:[a.id,b.id,moving.id].sort(),junctionIds:[j.id],contactIndices:[0,1],disposition:'exact-site'}]);
 assert.deepEqual(r.blockedContactIndices,[]);
 // Endpoint coincidence is not permission to retire one identity.
 staged.world.entities.find(e=>e.id===lo.id).geometry.position.y=0;
 const touch=nwSurveyStagedCrossroads(f,staged);assert.deepEqual(touch.sites,[]);
 assert(touch.contacts.every(c=>c.kind==='endpoint-touch'));assert.deepEqual(touch.blockedContactIndices,[0,1]);
 // Changed identity inventory is not a geometry-only root stage.
 const created=structuredClone(f);road(created,junction(created,p(100,0)),junction(created,p(120,0)));
 assert.throws(()=>nwSurveyStagedCrossroads(f,created),/unchanged road identity inventory/);
});


function forgeFixture(t=false){
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(80,0)),r=road(f,a,b,[p(10,0),p(70,0)]);
 const lo=junction(f,p(40,20)),hi=junction(f,p(40,60)),v=road(f,lo,hi);
 r.payload.width=8;v.payload.width=4;
 const extra=road(f,junction(f,p(100,100)),junction(f,p(140,100)));
 nwValidateRelationships(f);
 const staged=structuredClone(f);staged.world.entities.find(e=>e.id===lo.id).geometry.position.y=t?0:-40;
 return {f,staged,a,b,r,v,lo,hi,extra};
}
test('DC-2 exact bent X splits preserve start identities, bends, width, properties and deterministic allocation',()=>{
 const {f,staged,r,v,extra}=forgeFixture(),before=structuredClone(f),draft=structuredClone(staged);
 const out=nwBuildStagedCrossroads(f,staged),w=out.project.world,get=id=>w.entities.find(e=>e.id===id);
 const j=get(out.junctionId);assert.deepEqual(j.geometry.position,p(40,0));
 assert.deepEqual(get(r.id),{...r,geometry:{kind:'path',interior:[p(10,0)]},payload:{...r.payload,endId:j.id}});
 assert.deepEqual(get(v.id),{...v,payload:{...v.payload,endId:j.id}});
 const tail=w.entities.find(e=>e.kind==='road'&&e.payload.startId===j.id&&e.payload.endId===r.payload.endId);
 assert.deepEqual(tail.geometry.interior,[p(70,0)]);assert.equal(tail.payload.width,8);
 const vt=w.entities.find(e=>e.kind==='road'&&e.payload.startId===j.id&&e.payload.endId===v.payload.endId);
 assert.equal(vt.payload.width,4);assert.deepEqual(get(extra.id),extra);
 assert.equal(w.allocation.namespaces[0].highWater,f.world.allocation.namespaces[0].highWater+3);
 assert.deepEqual(out.effects.map(e=>e.action).sort(),['create','create','create','reshape','reshape']);
 assert(out.effects.every(e=>e.actor==='automated'));assert.deepEqual(nwVerifyStagedCrossroads(f,staged,out.project,out.effects),out.effects);
 assert.deepEqual(nwBuildStagedCrossroads(f,staged),out);assert.deepEqual(f,before);assert.deepEqual(staged,draft);
 const bad=structuredClone(out.project);bad.world.entities.find(e=>e.id===tail.id).payload.width++;
 assert.throws(()=>nwVerifyStagedCrossroads(f,staged,bad,out.effects),/created entity delta differs/);
 assert.throws(()=>nwVerifyStagedCrossroads(f,staged,out.project,out.effects.slice(1)),/effect inventory differs/);
 const badAllocation=structuredClone(out.project);badAllocation.world.allocation.namespaces[0].highWater++;
 assert.throws(()=>nwVerifyStagedCrossroads(f,staged,badAllocation,out.effects),/allocation delta differs/);
});
test('DC-2 exact T reuses existing junction, does not split its terminating road or spend a junction ID',()=>{
 const {f,staged,r,v,lo}=forgeFixture(true),out=nwBuildStagedCrossroads(f,staged),w=out.project.world;
 assert.equal(out.junctionId,lo.id);assert.deepEqual(w.entities.find(e=>e.id===v.id),v);
 assert.equal(w.entities.find(e=>e.id===r.id).payload.endId,lo.id);
 assert.equal(w.allocation.namespaces[0].highWater,f.world.allocation.namespaces[0].highWater+1);
 assert.deepEqual(out.effects.map(e=>e.action).sort(),['create','reshape']);
 assert.deepEqual(nwVerifyStagedCrossroads(f,staged,out.project,out.effects),out.effects);
});
test('DC-2 refuses hard locks, policy-bearing splits, unsupported short junction approaches, unrelated staged mutation and exhausted work',()=>{
 const {f,staged,r,lo,extra}=forgeFixture(),before=structuredClone(f);
 for(const id of [r.id,r.payload.endId]){
  const a=structuredClone(f),b=structuredClone(staged);for(const x of [a,b])x.world.policies.locks.push({targetId:id,aspect:'geometry'});
  assert.throws(()=>nwBuildStagedCrossroads(a,b),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 }
 const a=structuredClone(f),b=structuredClone(staged);
 for(const x of [a,b])x.world.policies.rules.push({targetId:r.id,actor:'manual',action:'reshape',decision:'allow'});
 assert.throws(()=>nwBuildStagedCrossroads(a,b),/policy-bearing split/);
 const short=structuredClone(staged);short.world.entities.find(e=>e.id===lo.id).geometry.position.y=-1;
 // A one-metre straight dead end is a valid junction-local cap.
 const capped=nwBuildStagedCrossroads(f,short);
 assert.deepEqual(nwVerifyStagedCrossroads(f,short,capped.project,capped.effects),capped.effects);
 assert.equal(capped.project.world.entities.find(e=>e.id===lo.id).geometry.position.y,-1);
 // Add an actual second road at the short terminal. It is no longer a
 // dead-end cap, so the conservative non-shared junction gate remains.
 const connected=structuredClone(f),connectedStage=structuredClone(short),anchor=junction(connected,p(20,20)),branch=road(connected,lo,anchor);
 connectedStage.world.allocation=structuredClone(connected.world.allocation);
 connectedStage.world.entities.push(structuredClone(anchor),structuredClone(branch));
 connectedStage.world.entities.find(e=>e.id===anchor.id).geometry.position.y=-20;
 assert.throws(()=>nwBuildStagedCrossroads(connected,connectedStage),/junction corridor contact/);
 const forged=structuredClone(staged);forged.world.entities.find(e=>e.id===extra.id).payload.width++;
 assert.throws(()=>nwBuildStagedCrossroads(f,forged),/road\/junction-only geometric staging/);
 assert.throws(()=>nwBuildStagedCrossroads(f,staged,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');
 assert.throws(()=>nwBuildStagedCrossroads(f,f),/one unambiguous exact site/);
 assert.deepEqual(f,before);
});

test('DC-3A multiple exact sites split each original road in directed order with unique identities',()=>{
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(100,0)),r=road(f,b,a);
 const v1=road(f,junction(f,p(30,10)),junction(f,p(30,70))),v2=road(f,junction(f,p(70,10)),junction(f,p(70,70)));
 nwValidateRelationships(f);const staged=structuredClone(f);
 staged.world.entities.find(e=>e.id===r.id).geometry.interior=[p(90,40),p(10,40)];
 const out=nwBuildStagedCrossroads(f,staged),w=out.project.world,get=id=>w.entities.find(e=>e.id===id);
 const [left,right]=out.junctionIds;assert.deepEqual(get(left).geometry.position,p(30,40));assert.deepEqual(get(right).geometry.position,p(70,40));
 assert.equal(get(r.id).payload.endId,right);assert.deepEqual(get(r.id).geometry.interior,[p(90,40)]);
 const middle=w.entities.find(e=>e.kind==='road'&&e.payload.startId===right&&e.payload.endId===left);
 const tail=w.entities.find(e=>e.kind==='road'&&e.payload.startId===left&&e.payload.endId===a.id);
 assert.deepEqual(middle.geometry.interior,[]);assert.deepEqual(tail.geometry.interior,[p(10,40)]);
 assert.equal(w.entities.filter(e=>e.kind==='road').length,7);assert.equal(w.allocation.namespaces[0].highWater,f.world.allocation.namespaces[0].highWater+6);
 assert.equal(new Set(out.effects.map(e=>e.id)).size,9);assert.deepEqual(nwVerifyStagedCrossroads(f,staged,out.project,out.effects),out.effects);
 assert.deepEqual(nwBuildStagedCrossroads(f,staged),out);
});

test('DC-3A strict road reshape uses reviewed topology reservation, manual root and automated companions',()=>{
 const f=fixture(),r=road(f,junction(f,p(0,0)),junction(f,p(100,0)));
 road(f,junction(f,p(30,10)),junction(f,p(30,70)));road(f,junction(f,p(70,10)),junction(f,p(70,70)));
 nwValidateRelationships(f);const before=structuredClone(f),q=nwNormalizeRoadEdit({operation:'road-reshape',targetId:r.id,interior:[{x:10,y:40},{x:90,y:40}]});
 const res=nwReserveRoadEdit(f,q);assert.deepEqual(res,{strategy:'road-reshape-crossroads'});
 const out=nwBuildRoadEdit(f,q,res);
 assert.equal(out.effects.find(e=>e.id===r.id).actor,'manual');
 assert(out.effects.filter(e=>e.id!==r.id).every(e=>e.actor==='automated'));
 assert.deepEqual(nwVerifyRoadEditDelta(f,out.project,q,res,out.effects),out.effects);
 assert.throws(()=>nwVerifyRoadEditDelta(f,out.project,q,res,out.effects.slice(1)),/effect inventory differs/);
 assert.deepEqual(f,before);
});


function servedMovingCrossroads(){
 const f=fixture(),a=junction(f,p(0,0)),b=junction(f,p(100,0)),r=road(f,a,b);
 const crossing=road(f,junction(f,p(40,8)),junction(f,p(40,70)));
 const building=add(f,'building',{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}],transform:{x:70,y:35,z:0,rotation:0}},{functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:2,y:0},role:'entrance'}]});
 const path=add(f,'accessPath',{kind:'freePath',points:[p(72,35),p(72,3)]},{width:1,rights:'public'});path.origin='generated';
 const relation=(kind,sourceId,targetId,payload)=>{const e={id:'e:'+ns+':'+(++f.world.allocation.namespaces[0].highWater),kind,sourceId,targetId,payload};f.world.relations.push(e);return e;};
 const binding=relation('access-binding',building.id,path.id,{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'});
 const edge=relation('connection',path.id,r.id,{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:72,side:'left'},mode:'pedestrian'});
 nwValidateRelationships(f);return {f,a,b,r,crossing,path,building,binding,edge};
}
test('DC-4B moved served road forges crossing and repairs only original access and station identities',()=>{
 const {f,a,r,path,building,binding,edge}=servedMovingCrossroads(),before=structuredClone(f),q=nwNormalizeCoordinated({targetId:r.id,dx:0,dy:20,allowClearance:false});
 const winner=nwChooseCoordinated(f,q);assert.equal(winner.plan.strategy,'dynamic-crossroads');
 const out=winner.proposal,w=out.project.world,get=id=>w.entities.find(e=>e.id===id),c=w.relations.find(e=>e.id===edge.id);
 assert.deepEqual(get(path.id).geometry.points,[p(72,35),p(72,23)]);
 assert.notEqual(c.targetId,r.id);assert.equal(c.payload.targetPort.distance,32);assert.equal(c.payload.targetPort.side,'left');
 assert.deepEqual(get(building.id),building);assert.deepEqual(w.relations.find(e=>e.id===binding.id),binding);
 assert.equal(out.effects.filter(e=>e.action==='create').length,3);assert(out.effects.some(e=>e.id===path.id&&e.action==='reshape'));
 assert.deepEqual(nwVerifyCoordinatedDelta(f,out.project,q,winner.plan,out.effects),out.effects);
 const bad=structuredClone(out.project);bad.world.relations.find(e=>e.id===edge.id).payload.targetPort.distance++;
 assert.throws(()=>nwVerifyCoordinatedDelta(f,bad,q,winner.plan,out.effects),/station delta differs/);
 const locked=structuredClone(f);locked.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwChooseCoordinated(locked,q),/no verified/);
 const g={operation:'group-translate',targetIds:[r.id,a.id],dx:0,dy:20};
 const group=nwChooseGroupCandidate(f,g);assert.equal(group.plan.strategy,'dynamic-crossroads');
 assert.deepEqual(group.proposal.project,out.project);assert.deepEqual(nwVerifyGroupDelta(f,group.proposal.project,g,group.plan,group.proposal.effects),group.proposal.effects);
 assert.deepEqual(f,before);
});


test('DC corrective: ordinary fractional pointer translation constructs one bounded perpendicular crossing',()=>{
 const f=fixture(),r=road(f,junction(f,p(0,0)),junction(f,p(100,0)));
 const v=road(f,junction(f,p(40,10)),junction(f,p(40,90)));
 nwValidateRelationships(f);
 const q=nwNormalizeCoordinated({targetId:r.id,dx:.123456789,dy:20.123456789,allowClearance:false});
 const before=structuredClone(f),winner=nwChooseCoordinated(f,q),out=winner.proposal;
 assert.equal(winner.plan.strategy,'dynamic-crossroads');assert.equal(out.effects.filter(e=>e.action==='create').length,3);
 const site=out.project.world.entities.find(e=>e.kind==='junction'&&!f.world.entities.some(x=>x.id===e.id));
 assert.deepEqual(site.geometry.position,p(40,q.dy));
 assert.deepEqual(nwVerifyCoordinatedDelta(f,out.project,q,winner.plan,out.effects),out.effects);
 assert.deepEqual(f,before);
});
test('DC corrective: non-dyadic slanted intersection uses existing bounded construction, not a global tolerance',()=>{
 const f=fixture(),r=road(f,junction(f,p(0,0)),junction(f,p(80,40)));
 const v=road(f,junction(f,p(0,50)),junction(f,p(40,10)));
 r.payload.width=2;v.payload.width=2;
 // Move the second road from an initially disjoint position.
 for(const id of [v.payload.startId,v.payload.endId])f.world.entities.find(e=>e.id===id).geometry.position.y+=100;
 nwValidateRelationships(f);const staged=structuredClone(f);
 for(const id of [v.payload.startId,v.payload.endId])staged.world.entities.find(e=>e.id===id).geometry.position.y-=100;
 assert.equal(nwSurveyStagedCrossroads(f,staged).contacts[0].disposition,'unrepresentable-witness');
 const survey=nwSurveyStagedCrossroads(f,staged,nwCreateStructureMeter(),true);
 assert.equal(survey.sites[0].disposition,'bounded-site');
 const result=nwBuildStagedCrossroads(f,staged);
 assert.deepEqual(nwVerifyStagedCrossroads(f,staged,result.project,result.effects),result.effects);
 const bad=structuredClone(result.project);bad.world.entities.find(e=>e.id===result.junctionId).geometry.position.x+=.00001;
 assert.throws(()=>nwVerifyStagedCrossroads(f,staged,bad,result.effects),/entity delta differs/);
 nwValidateRelationships(result.project);
});
test('DC corrective: overlapping roads remain refused with actionable blocker evidence',()=>{
 const f=fixture(),a=road(f,junction(f,p(0,0)),junction(f,p(80,0))),b=road(f,junction(f,p(20,20)),junction(f,p(100,20)));
 nwValidateRelationships(f);const staged=structuredClone(f);
 for(const id of [b.payload.startId,b.payload.endId])staged.world.entities.find(e=>e.id===id).geometry.position.y=0;
 assert.throws(()=>nwBuildStagedCrossroads(f,staged),e=>/ambiguous-overlap/.test(e.message)&&e.diagnostic.affectedRecordIds.includes(a.id)&&e.diagnostic.affectedRecordIds.includes(b.id));
});


test('DC corrective: short cap crossing after fractional road drag preserves terminal identity and history-ready effects',()=>{
 const f=fixture(),r=road(f,junction(f,p(0,0)),junction(f,p(100,0))),v=road(f,junction(f,p(40,10)),junction(f,p(40,90)));
 nwValidateRelationships(f);const q=nwNormalizeCoordinated({targetId:r.id,dx:.123456789,dy:11.25,allowClearance:false}),before=structuredClone(f);
 const winner=nwChooseCoordinated(f,q),out=winner.proposal;
 assert.equal(winner.plan.strategy,'dynamic-crossroads');
 assert.equal(out.effects.filter(e=>e.action==='create').length,3);
 const cap=out.project.world.entities.find(e=>e.id===v.id);
 assert.equal(cap.payload.startId,v.payload.startId);assert.notEqual(cap.payload.endId,v.payload.endId);
 assert.deepEqual(out.project.world.entities.find(e=>e.id===v.payload.startId),f.world.entities.find(e=>e.id===v.payload.startId));
 assert.deepEqual(nwVerifyCoordinatedDelta(f,out.project,q,winner.plan,out.effects),out.effects);assert.deepEqual(f,before);
});


// Owner archive geometry reproduced without document identity or workspace.
// Screenshot target inferred at (28.8,-2.8) from the visible 48m grid;
// actual pointer release coordinates were not saved in the archive.
test('owner two-crossing bent playground drag preserves the near-junction interior vertex',()=>{
 const f=fixture(),js=[[0,0],[48,0],[96,0],[144,0],[0,44],[48,44],[96,44],[144,44]].map(([x,y])=>junction(f,p(x,y)));
 const roads=[
  road(f,js[0],js[4]),road(f,js[0],js[1],[p(24,7)]),road(f,js[1],js[2]),road(f,js[2],js[3],[p(120,5)]),
  road(f,js[4],js[5]),road(f,js[5],js[6],[p(72,37)]),road(f,js[6],js[7])
 ];
 nwValidateRelationships(f);const before=structuredClone(f),q=nwNormalizeCoordinated({targetId:js[5].id,dx:-19.2,dy:-46.8,allowClearance:false});
 const winner=nwChooseCoordinated(f,q),out=winner.proposal;
 assert.equal(winner.plan.strategy,'dynamic-crossroads');
 assert.equal(out.effects.filter(e=>e.action==='create').length,6);
 assert.equal(out.project.world.entities.filter(e=>e.kind==='road').length,11);
 assert.equal(out.project.world.entities.filter(e=>e.kind==='junction').length,10);
 assert(out.project.world.entities.some(e=>e.kind==='road'&&e.geometry.interior.some(v=>v.x===24&&v.y===7)));
 assert.deepEqual(nwVerifyCoordinatedDelta(f,out.project,q,winner.plan,out.effects),out.effects);
 assert.deepEqual(f,before);
});


test('RB-2 draws across a served road, retains access and verifies all crossing effects',()=>{
 const {f,r,path,building,binding,edge}=servedMovingCrossroads(),before=structuredClone(f),q=nwNormalizeRoadEdit({operation:'road-draw',nodes:[{x:20,y:-20},{x:20,y:20}],width:4});
 const res=nwReserveRoadEdit(f,q),out=nwBuildRoadEdit(f,q,res),w=out.project.world;
 assert.equal(out.effects.filter(e=>e.action==='create').length,6);
 assert(out.effects.some(e=>e.id===r.id&&e.action==='reshape'));
 assert.deepEqual(w.entities.find(e=>e.id===path.id),path);assert.deepEqual(w.entities.find(e=>e.id===building.id),building);
 assert.deepEqual(w.relations.find(e=>e.id===binding.id),binding);
 const remap=w.relations.find(e=>e.id===edge.id);assert.notEqual(remap.targetId,r.id);assert.equal(remap.payload.targetPort.distance,52);
 assert.deepEqual(nwVerifyRoadEditDelta(f,out.project,q,res,out.effects),out.effects);
 assert.throws(()=>nwVerifyRoadEditDelta(f,out.project,q,res,out.effects.slice(1)),/inventory/);
 const bad=structuredClone(out.project);bad.world.relations.find(e=>e.id===edge.id).payload.targetPort.distance++;
 assert.throws(()=>nwVerifyRoadEditDelta(f,bad,q,res,out.effects),/station delta/);
 const locked=structuredClone(f);locked.world.policies.locks.push({targetId:r.id,aspect:'geometry'});
 assert.throws(()=>nwBuildRoadEdit(locked,q,nwReserveRoadEdit(locked,q)),/hard-protected/);
 assert.deepEqual(f,before);
});
test('RB-2 supports exact T termination, multi-site construction and refuses overlap',()=>{
 const f=fixture(),a=road(f,junction(f,p(0,0)),junction(f,p(100,0))),b=road(f,junction(f,p(0,40)),junction(f,p(100,40)));
 nwValidateRelationships(f);const build=nodes=>{const q=nwNormalizeRoadEdit({operation:'road-draw',nodes,width:4}),res=nwReserveRoadEdit(f,q),out=nwBuildRoadEdit(f,q,res);assert.deepEqual(nwVerifyRoadEditDelta(f,out.project,q,res,out.effects),out.effects);return out;};
 const t=build([{x:30,y:-20},{x:30,y:0}]);assert.equal(t.effects.filter(e=>e.action==='create').length,4);
 const j=t.project.world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===30&&e.geometry.position.y===0);
 assert.equal(t.project.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(j.id)).length,3);
 const multi=build([{x:60,y:-20},{x:60,y:60}]);assert.equal(multi.effects.filter(e=>e.action==='create').length,9);
 assert(multi.effects.some(e=>e.id===a.id&&e.action==='reshape'));assert(multi.effects.some(e=>e.id===b.id&&e.action==='reshape'));
 assert.throws(()=>build([{x:20,y:0},{x:80,y:0}]),/ambiguous-overlap/);
});

test('II-C4 composed road drawing recovers a blocked stationary provider via final crossroads fragments',()=>{
 const {f,r,crossing,path,building,binding,edge}=servedMovingCrossroads(),before=structuredClone(f);
 const q=nwNormalizeRoadEdit({operation:'road-draw',nodes:[{x:-20,y:20},{x:120,y:20}],width:6});
 const res=nwReserveRoadEdit(f,q),out=nwBuildRoadEdit(f,q,res),w=out.project.world,get=id=>w.entities.find(e=>e.id===id);
 const c=w.relations.find(e=>e.id===edge.id),provider=get(c.targetId);
 assert.notEqual(c.targetId,r.id);assert.deepEqual(get(path.id).geometry.points,[p(72,35),p(72,23)]);
 assert.equal(c.payload.targetPort.side,'left');
 assert.equal(get(provider.payload.startId).geometry.position.y,20);assert.equal(get(provider.payload.endId).geometry.position.y,20);
 assert(w.entities.some(e=>e.kind==='junction'&&e.geometry.position.x===40&&e.geometry.position.y===20));
 assert.deepEqual(get(building.id),building);assert.deepEqual(w.relations.find(e=>e.id===binding.id),binding);
 assert.deepEqual(get(r.id),r);assert.notDeepEqual(get(crossing.id),crossing);
 assert(out.effects.some(e=>e.id===path.id&&e.action==='reshape'));assert(out.effects.some(e=>e.id===edge.id&&e.action==='rebind'));
 assert(!out.effects.some(e=>e.action==='retire'));
 assert.deepEqual(nwBuildRoadEdit(f,q,res).project,out.project);
 assert.deepEqual(nwVerifyRoadEditDelta(f,out.project,q,res,out.effects),out.effects);
 const tampered=structuredClone(out.project);tampered.world.relations.find(e=>e.id===edge.id).payload.targetPort.distance++;
 assert.throws(()=>nwVerifyRoadEditDelta(f,tampered,q,res,out.effects),/station delta differs/);
 const locked=structuredClone(f);locked.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwBuildRoadEdit(locked,q,nwReserveRoadEdit(locked,q)),/hard-protected|permission denied/);
 assert.deepEqual(f,before);
});

test('Royal Passage U2: explicit exact crossing repairs blocked unrelated provider with reviewed station',()=>{
 const {f,r,crossing,path,building,binding,edge}=servedMovingCrossroads();
 const a=junction(f,p(-20,20)),b=junction(f,p(120,20));
 nwValidateRelationships(f);const before=structuredClone(f);
 const q=nwNormalizeRoadEdit({operation:'road-create-crossroads',targetId:crossing.id,startId:a.id,endId:b.id,width:6});
 const res=nwReserveRoadEdit(f,q);assert.equal(res.strategy,'road-creation-access');assert.equal(res.rows.length,1);
 const out=nwBuildRoadEdit(f,q,res),w=out.project.world,get=id=>w.entities.find(e=>e.id===id);
 const c=w.relations.find(e=>e.id===edge.id),provider=get(c.targetId);
 assert.notEqual(c.targetId,r.id);assert.deepEqual(get(path.id).geometry.points,[p(72,35),p(72,23)]);
 assert.equal(c.payload.targetPort.side,'left');
 assert.equal(get(provider.payload.startId).geometry.position.y,20);assert.equal(get(provider.payload.endId).geometry.position.y,20);
 assert(w.entities.some(e=>e.kind==='junction'&&e.geometry.position.x===40&&e.geometry.position.y===20));
 assert.deepEqual(get(building.id),building);assert.deepEqual(w.relations.find(e=>e.id===binding.id),binding);assert.deepEqual(get(r.id),r);
 assert(out.effects.some(e=>e.id===path.id&&e.action==='reshape'&&e.actor==='automated'));
 assert(out.effects.some(e=>e.id===edge.id&&e.action==='rebind'&&e.actor==='automated'));
 assert(!out.effects.some(e=>e.action==='retire'));
 assert.deepEqual(nwBuildRoadEdit(f,q,res).project,out.project);
 assert.deepEqual(nwVerifyRoadEditDelta(f,out.project,q,res,out.effects),out.effects);
 const bad=structuredClone(out.project);bad.world.relations.find(e=>e.id===edge.id).payload.targetPort.distance++;
 assert.throws(()=>nwVerifyRoadEditDelta(f,bad,q,res,out.effects),/delta differs/);
 const wrong=structuredClone(res);wrong.rows[0].distance++;
 assert.throws(()=>nwBuildRoadEdit(f,q,wrong),/reviewed.*station/);
 const locked=structuredClone(f);locked.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwReserveRoadEdit(locked,q),/hard-protected|permission denied/);
 assert.deepEqual(f,before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {nwGenerateTown} from '../src/native/town-generator.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseFrontage} from '../src/native/world-frontage.js';
import {nwNormalizeVertexAddress,nwResolveVertexAddress,nwResolveVertexSelection,nwVertexFrontageWitness,nwBuildVertexMove,nwVerifyVertexMoveDelta} from '../src/native/world-vertices.js';
const city=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Vertices',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const code=c=>e=>e.diagnostic?.code===c;
const address=(e,vertexIndex=0,ringIndex=0,polygonIndex=0)=>({targetId:e.id,polygonIndex,ringIndex,vertexIndex});
test('vertex addresses distinguish world parcel and local building geometry, with immutable detached adjacency',()=>{
 const p=city(),before=structuredClone(p);
 for(const kind of ['parcel','building']){
  const e=p.world.entities.find(e=>e.kind===kind),ring=e.geometry.polygons[0].outer,a=address(e),v=nwResolveVertexAddress(p,a);
  assert.deepEqual(v.address,a);assert(Object.isFrozen(v)&&Object.isFrozen(v.address)&&Object.isFrozen(v.point)&&Object.isFrozen(v.worldPoint));
  assert.notEqual(v.point,ring[0]);assert.deepEqual(v.point,ring[0]);assert.equal(v.previousIndex,ring.length-1);assert.equal(v.nextIndex,1);
  assert.equal(v.frame,kind==='building'?'local':'world');
  assert.deepEqual(v.worldPoint,kind==='building'?nwPosePoint(ring[0],e.geometry.transform):ring[0]);
 }
 assert.deepEqual(p,before);
});
test('vertex selection is canonical, rejects duplicates and stale/out-of-range addresses and meters work',()=>{
 const p=city(),a=p.world.entities.find(e=>e.kind==='parcel'),b=p.world.entities.find(e=>e.kind==='building'),road=p.world.entities.find(e=>e.kind==='road'),q=address(a);
 const selected=nwResolveVertexSelection(p,[address(a,2),q,address(a,1)]);
 assert(Object.isFrozen(selected));assert.deepEqual(selected.map(v=>v.address.vertexIndex),[0,1,2]);
 assert.deepEqual(selected,nwResolveVertexSelection(p,[q,address(a,1),address(a,2)]));
 for(const bad of [{...q,vertexIndex:-1},{...q,vertexIndex:-0},{...q,vertexIndex:1.5},{...q,polygonIndex:7},{...q,ringIndex:1},{...q,vertexIndex:99},{...q,point:{x:0,y:0}}])
  assert.throws(()=>nwResolveVertexAddress(p,bad),code('INVALID_INPUT'));
 const getter={...q};Object.defineProperty(getter,'vertexIndex',{enumerable:true,get(){throw Error('getter called');}});
 assert.throws(()=>nwNormalizeVertexAddress(getter),code('INVALID_INPUT'));
 assert.throws(()=>nwResolveVertexSelection(p,[q,q]),code('INVALID_INPUT'));
 assert.throws(()=>nwResolveVertexSelection(p,[q,address(b)]),code('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>nwResolveVertexAddress(p,address(road)),code('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>nwResolveVertexSelection(p,[q,,]),code('INVALID_INPUT'));
 assert.throws(()=>nwResolveVertexSelection(p,[q],nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('frontage witness derives the chosen exterior face and fraction from the actual entrance and bound route',()=>{
 const base=city(),b=base.world.entities.find(e=>e.kind==='building'),before=structuredClone(base);
 const original=nwVertexFrontageWitness(base,b.id);
 assert.equal(original.status,'unique-exterior');assert.equal(original.portKey,b.payload.ports[0].key);
 const {proposal}=nwChooseFrontage(base,{operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1},nwCreateStructureMeter());
 const chosen=nwVertexFrontageWitness(proposal.project,b.id);
 assert.deepEqual(chosen,{...original,polygonIndex:0,ringIndex:0,edgeIndex:1,fraction:.5});
 assert(Object.isFrozen(chosen));assert.deepEqual(base,before);
 // Detached negative witness: a port at a corner matches two edges.
 // This intentionally malformed relationship is NOT admitted as a world.
 const corner=structuredClone(proposal.project),root=corner.world.entities.find(e=>e.id===b.id);
 root.payload.ports[0].point={...root.geometry.polygons[0].outer[1]};
 assert.deepEqual(nwVertexFrontageWitness(corner,b.id),{status:'replacement-required'});
 const parcel=base.world.entities.find(e=>e.kind==='parcel');
 assert.deepEqual(nwVertexFrontageWitness(base,parcel.id),{status:'unsupported'});
});


test('single and multi exterior vertex displacement preserve exact unrelated records and verify independently',()=>{
 const base=city(),before=structuredClone(base),parcel=base.world.entities.find(e=>e.kind==='parcel'),id=parcel.id;
 const ring=parcel.geometry.polygons[0].outer;
 const center={x:(Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2,y:(Math.min(...ring.map(v=>v.y))+Math.max(...ring.map(v=>v.y)))/2};
 for(const vertices of [[address(parcel)],[address(parcel,3),address(parcel,0)]]){
  const first=ring[0],q={operation:'vertex-move',vertices,dx:(center.x>first.x?.25:-.25),dy:vertices.length===1?(center.y>first.y?.25:-.25):0};
  const proposal=nwBuildVertexMove(base,q),root=proposal.project.world.entities.find(e=>e.id===id);
  const chosen=new Set(vertices.map(v=>v.vertexIndex));
  assert.deepEqual(root.geometry.polygons[0].outer,ring.map((v,i)=>chosen.has(i)?{x:v.x+q.dx||0,y:v.y+q.dy||0}:v));
  assert.deepEqual(nwVerifyVertexMoveDelta(base,proposal.project,q,proposal.effects),proposal.effects);
  assert.deepEqual(base,before);
  const forged=structuredClone(proposal.project);forged.world.entities.find(e=>e.id===id).geometry.polygons[0].outer[1].x+=.25;
  assert.throws(()=>nwVerifyVertexMoveDelta(base,forged,q,proposal.effects),code('INTERNAL_VERIFICATION_DEFECT'));
  assert.throws(()=>nwVerifyVertexMoveDelta(base,proposal.project,q,[]),code('INTERNAL_VERIFICATION_DEFECT'));
 }
});
test('vertex move refuses protected geometry, degenerate shapes, frontage endpoints and exhausted work',()=>{
 const base=city(),parcel=base.world.entities.find(e=>e.kind==='parcel'),b=base.world.entities.find(e=>e.kind==='building'),ring=parcel.geometry.polygons[0].outer;
 const q={operation:'vertex-move',vertices:[address(parcel)],dx:.25,dy:.25};
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:parcel.id,aspect:'geometry'});
 assert.throws(()=>nwBuildVertexMove(locked,q),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwBuildVertexMove(base,{...q,dx:ring[1].x-ring[0].x,dy:ring[1].y-ring[0].y}),code('GEOMETRIC_CONFLICT'));
 const front=nwVertexFrontageWitness(base,b.id);
 assert.throws(()=>nwBuildVertexMove(base,{...q,vertices:[address(b,front.edgeIndex)]}),code('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>nwBuildVertexMove(base,{...q,dx:0,dy:0}),code('INVALID_INPUT'));
 assert.throws(()=>nwBuildVertexMove(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});

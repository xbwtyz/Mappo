import test from 'node:test';
import assert from 'node:assert/strict';
import {nwGenerateTown} from '../src/native/town-generator.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseFrontage} from '../src/native/world-frontage.js';
import {nwNormalizeVertexAddress,nwResolveVertexAddress,nwResolveVertexSelection,nwVertexFrontageWitness} from '../src/native/world-vertices.js';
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

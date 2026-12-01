import test from 'node:test';
import assert from 'node:assert/strict';
import {nwGenerateTown} from '../src/native/town-generator.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseFrontage} from '../src/native/world-frontage.js';
import {nwNormalizeVertexAddress,nwResolveVertexAddress,nwResolveVertexSelection,nwVertexFrontageWitness,nwBuildVertexMove,nwVerifyVertexMoveDelta,nwBuildVertexTopology,nwVerifyVertexTopologyDelta,nwChooseVertexFrontage,nwBuildReviewedVertexFrontage,nwVerifyVertexFrontageDelta} from '../src/native/world-vertices.js';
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


test('split and remove an exterior vertex, including wraparound, with exact transient edge ancestry',()=>{
 const base=city(),before=structuredClone(base),parcel=base.world.entities.find(e=>e.kind==='parcel'),id=parcel.id,ring=parcel.geometry.polygons[0].outer,n=ring.length;
 for(const i of [0,n-1]){
  const q={operation:'vertex-insert',edge:address(parcel,i),fraction:.5},proposal=nwBuildVertexTopology(base,q);
  const a=ring[i],b=ring[(i+1)%n],point={x:(a.x+b.x)/2||0,y:(a.y+b.y)/2||0};
  const expected=[...ring];expected.splice(i+1,0,point);
  assert.deepEqual(proposal.project.world.entities.find(e=>e.id===id).geometry.polygons[0].outer,expected);
  assert.deepEqual(proposal.lineage[i].oldEdgeIndices,[i]);assert.deepEqual(proposal.lineage[i+1].oldEdgeIndices,[i]);assert(Object.isFrozen(proposal.lineage)&&Object.isFrozen(proposal.lineage[i].oldEdgeIndices));
  assert.deepEqual(nwVerifyVertexTopologyDelta(base,proposal.project,q,proposal.effects,proposal.lineage),proposal.effects);
  const bad=structuredClone(proposal.lineage);bad[i].oldEdgeIndices=[(i+1)%n];
  assert.throws(()=>nwVerifyVertexTopologyDelta(base,proposal.project,q,proposal.effects,bad),code('INTERNAL_VERIFICATION_DEFECT'));
  const remove={operation:'vertex-delete',vertices:[address(parcel,i+1)]},merged=nwBuildVertexTopology(proposal.project,remove);
  assert.deepEqual(merged.project,base);assert.deepEqual(merged.lineage[i].oldEdgeIndices,[i,i+1]);
  assert.deepEqual(nwVerifyVertexTopologyDelta(proposal.project,merged.project,remove,merged.effects,merged.lineage),merged.effects);
 }
 assert.deepEqual(base,before);
});
test('edge adjustment moves exactly both endpoints and preserves ordered edge identity',()=>{
 const base=city(),parcel=base.world.entities.find(e=>e.kind==='parcel'),ring=parcel.geometry.polygons[0].outer,i=0,a=ring[i],b=ring[1],center={x:(Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2,y:(Math.min(...ring.map(v=>v.y))+Math.max(...ring.map(v=>v.y)))/2},mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 const q={operation:'edge-move',edge:address(parcel,i),dx:Math.sign(center.x-mid.x)*.25,dy:Math.sign(center.y-mid.y)*.25};
 const proposal=nwBuildVertexTopology(base,q),expected=ring.map((v,j)=>j===i||j===1?{x:v.x+q.dx||0,y:v.y+q.dy||0}:v);
 assert.deepEqual(proposal.project.world.entities.find(e=>e.id===parcel.id).geometry.polygons[0].outer,expected);
 assert.deepEqual(proposal.lineage.map(v=>v.oldEdgeIndices),ring.map((_,j)=>[j]));
 assert.deepEqual(nwVerifyVertexTopologyDelta(base,proposal.project,q,proposal.effects,proposal.lineage),proposal.effects);
});
test('topology edits preserve actual functional frontage or refuse, never select unrelated face',()=>{
 const base=city(),b=base.world.entities.find(e=>e.kind==='building'),front=nwVertexFrontageWitness(base,b.id),n=b.geometry.polygons[0].outer.length;
 const other=(front.edgeIndex+2)%n,q={operation:'vertex-insert',edge:address(b,other),fraction:.5};
 const proposal=nwBuildVertexTopology(base,q),after=nwVertexFrontageWitness(proposal.project,b.id);
 assert.equal(after.portKey,front.portKey);assert.equal(after.bindingId,front.bindingId);assert.equal(after.pathId,front.pathId);
 assert.deepEqual(proposal.lineage[after.edgeIndex].oldEdgeIndices,[front.edgeIndex]);
 assert.deepEqual(nwVerifyVertexTopologyDelta(base,proposal.project,q,proposal.effects,proposal.lineage),proposal.effects);
 assert.throws(()=>nwBuildVertexTopology(base,{...q,edge:address(b,front.edgeIndex),fraction:front.fraction}),code('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>nwBuildVertexTopology(base,{operation:'edge-move',edge:address(b,front.edgeIndex),dx:.25,dy:0}),code('UNSUPPORTED_CAPABILITY'));
 const parcel=base.world.entities.find(e=>e.kind==='parcel'),split={operation:'vertex-insert',edge:address(parcel),fraction:.5};
 for(const fraction of [0,1,Infinity,-.1])assert.throws(()=>nwBuildVertexTopology(base,{...split,fraction}),code('INVALID_INPUT'));
 assert.throws(()=>nwBuildVertexTopology(base,{operation:'vertex-delete',vertices:[address(parcel),address(parcel,1)]}),code('GEOMETRIC_CONFLICT'));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:parcel.id,aspect:'geometry'});
 assert.throws(()=>nwBuildVertexTopology(locked,split),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwBuildVertexTopology(base,split,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});


test('frontage recovery reshapes the selected face and reroutes the same entrance atomically',()=>{
 const base=city(),before=structuredClone(base),b=base.world.entities.find(e=>e.kind==='building'),front=nwVertexFrontageWitness(base,b.id),ring=b.geometry.polygons[0].outer,n=ring.length,a=ring[front.edgeIndex],d=ring[(front.edgeIndex+1)%n],len=Math.hypot(d.x-a.x,d.y-a.y);
 const dx=-(d.y-a.y)/len*.25,dy=(d.x-a.x)/len*.25;
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:address(b,front.edgeIndex),dx,dy}};
 const {proposal,plan}=nwChooseVertexFrontage(base,q),next=proposal.project.world.entities.find(e=>e.id===b.id),port=next.payload.ports[0],path=proposal.project.world.entities.find(e=>e.id===front.pathId);
 assert.deepEqual(next.geometry.polygons[0].outer,ring.map((p,i)=>[front.edgeIndex,(front.edgeIndex+1)%n].includes(i)?{x:p.x+dx||0,y:p.y+dy||0}:p));
 assert.deepEqual(port.point,{x:b.payload.ports[0].point.x+dx||0,y:b.payload.ports[0].point.y+dy||0});
 assert.equal(port.key,front.portKey);assert.deepEqual(path.geometry.points[0],{...nwPosePoint(port.point,next.geometry.transform),z:0});
 const witness=nwVertexFrontageWitness(proposal.project,b.id);
 assert.deepEqual(witness,front);
 assert(proposal.effects.some(e=>e.id===b.id&&e.action==='reshape'));assert(proposal.effects.some(e=>e.id===front.pathId&&e.action==='reshape'));
 assert.deepEqual(nwBuildReviewedVertexFrontage(base,q,plan).project,proposal.project);
 assert.deepEqual(nwVerifyVertexFrontageDelta(base,proposal.project,q,plan,proposal.effects,proposal.lineage),proposal.effects);
 const forged=structuredClone(proposal.project);forged.world.entities.find(e=>e.id===b.id).payload.height+=1;
 assert.throws(()=>nwVerifyVertexFrontageDelta(base,forged,q,plan,proposal.effects,proposal.lineage),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwBuildReviewedVertexFrontage(base,q,{...plan,distance:plan.distance+1}),code('INTERNAL_VERIFICATION_DEFECT'));
 for(const [id,aspect] of [[b.id,'geometry'],[b.id,'function'],[front.pathId,'geometry']]){
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:id,aspect});
  assert.throws(()=>nwChooseVertexFrontage(locked,q),code('AUTHORITY_RESTRICTION'));
 }
 assert.deepEqual(base,before);
});
test('splitting at the entrance requires explicit replacement; selected child is not silently changed',()=>{
 const base=city(),b=base.world.entities.find(e=>e.kind==='building'),front=nwVertexFrontageWitness(base,b.id),q={operation:'vertex-frontage',edit:{operation:'vertex-insert',edge:address(b,front.edgeIndex),fraction:front.fraction}};
 assert.throws(()=>nwChooseVertexFrontage(base,q),code('UNSUPPORTED_CAPABILITY'));
 const explicit={...q,replacementEdge:front.edgeIndex},result=nwChooseVertexFrontage(base,explicit),next=nwVertexFrontageWitness(result.proposal.project,b.id);
 assert.equal(next.edgeIndex,front.edgeIndex);assert.equal(next.portKey,front.portKey);assert.equal(next.bindingId,front.bindingId);assert.equal(next.pathId,front.pathId);
 assert.deepEqual(nwVerifyVertexFrontageDelta(base,result.proposal.project,explicit,result.plan,result.proposal.effects,result.proposal.lineage),result.proposal.effects);
 assert.throws(()=>nwChooseVertexFrontage(base,{...q,replacementEdge:99}),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseVertexFrontage(base,explicit,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});

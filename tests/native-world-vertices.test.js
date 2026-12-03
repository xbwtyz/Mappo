import test from 'node:test';
import assert from 'node:assert/strict';
import {nwGenerateTown} from '../src/native/town-generator.js';
import {nwCreateStructureMeter,nwEmptyProject} from '../src/native/world-structure.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseFrontage} from '../src/native/world-frontage.js';
import {nwNormalizeVertexAddress,nwResolveVertexAddress,nwResolveVertexSelection,nwVertexFrontageWitness,nwBuildVertexMove,nwVerifyVertexMoveDelta,nwBuildVertexTopology,nwVerifyVertexTopologyDelta,nwChooseVertexFrontage,nwBuildReviewedVertexFrontage,nwVerifyVertexFrontageDelta,nwBuildComplexVertexEdit,nwVerifyComplexVertexDelta} from '../src/native/world-vertices.js';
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


function complexFixture(building=false){
 const ns='0123456789abcdef0123456789abcdef',base=nwEmptyProject('fedcba9876543210fedcba9876543210',ns,'Complex Vertices');
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const polygons=[{outer:rect(0,0,20,20),holes:[rect(4,4,5,5).reverse(),rect(12,12,3,3).reverse()]},{outer:rect(30,0,8,8),holes:[]}];
 const entity={id:'e:'+ns+':1',kind:building?'building':'parcel',origin:'authored',geometry:building?{kind:'localArea',polygons,transform:{x:100,y:100,z:0,rotation:Math.PI/2}}:{kind:'area',z:0,polygons},payload:building?{functionalClass:'decorative',height:3,ports:[]}:{role:'independent'}};
 base.world.allocation.namespaces[0].highWater=1;base.world.entities.push(entity);
 return {base,entity};
}
test('complex vertex displacement edits multiple rings and components in one intent with world-axis building motion',()=>{
 for(const building of [false,true]){
  const {base,entity}=complexFixture(building),before=structuredClone(base),old=entity.geometry.polygons;
  const q={operation:'vertex-move',vertices:[address(entity,0,0,1),address(entity,0,1,0)],dx:0,dy:.25};
  const {project,effects,lineage,intent}=nwBuildComplexVertexEdit(base,q),next=project.world.entities[0].geometry.polygons;
  const expected=structuredClone(old),delta=building?{x:.25,y:0}:{x:0,y:.25};
  for(const v of [expected[0].holes[0][0],expected[1].outer[0]]){v.x+=delta.x;v.y+=delta.y;}
  assert.deepEqual(next,expected);assert.deepEqual(intent.vertices.map(a=>[a.polygonIndex,a.ringIndex]),[[0,1],[1,0]]);
  assert.deepEqual(lineage.map(a=>[a.polygonIndex,a.ringIndex]),[[0,1],[1,0]]);
  assert.deepEqual(nwVerifyComplexVertexDelta(base,project,q,effects,lineage),effects);
  const forged=structuredClone(project);forged.world.entities[0].geometry.polygons[0].holes[1][0].x+=.25;
  assert.throws(()=>nwVerifyComplexVertexDelta(base,forged,q,effects,lineage),code('INTERNAL_VERIFICATION_DEFECT'));
  assert.deepEqual(base,before);
 }
});
test('complex hole split and delete preserve winding, ring ordering and other components',()=>{
 const {base,entity}=complexFixture(),q={operation:'vertex-insert',edge:address(entity,3,1),fraction:.5};
 const split=nwBuildComplexVertexEdit(base,q);
 assert.equal(split.project.world.entities[0].geometry.polygons[0].holes[0].length,5);
 assert.deepEqual(split.lineage[0].edges[4].oldEdgeIndices,[3]);
 assert.deepEqual(nwVerifyComplexVertexDelta(base,split.project,q,split.effects,split.lineage),split.effects);
 const remove={operation:'vertex-delete',vertices:[address(entity,4,1)]},merged=nwBuildComplexVertexEdit(split.project,remove);
 assert.deepEqual(merged.project,base);assert.deepEqual(merged.lineage[0].edges[3].oldEdgeIndices,[3,4]);
 assert.deepEqual(nwVerifyComplexVertexDelta(split.project,merged.project,remove,merged.effects,merged.lineage),merged.effects);
 const edge={operation:'edge-move',edge:address(entity,0,2),dx:0,dy:-.25},moved=nwBuildComplexVertexEdit(base,edge);
 assert.deepEqual(nwVerifyComplexVertexDelta(base,moved.project,edge,moved.effects,moved.lineage),moved.effects);
 assert.throws(()=>nwBuildComplexVertexEdit(base,{operation:'vertex-delete',vertices:[address(entity,0,1),address(entity,1,1)]}),code('GEOMETRIC_CONFLICT'));
 assert.throws(()=>nwBuildComplexVertexEdit(base,{operation:'vertex-move',vertices:[address(entity,0,1)],dx:-15,dy:0}),code('GEOMETRIC_CONFLICT'));
 assert.throws(()=>nwBuildComplexVertexEdit(base,{operation:'vertex-move',vertices:[0,1,2,3].map(i=>address(entity,i,0,1)),dx:-25,dy:0}),code('GEOMETRIC_CONFLICT'));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:entity.id,aspect:'geometry'});
 assert.throws(()=>nwBuildComplexVertexEdit(locked,q),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwBuildComplexVertexEdit(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('editing a courtyard in an occupied building retains its actual entrance and route',()=>{
 const base=city(),building=base.world.entities.find(e=>e.kind==='building'),outer=building.geometry.polygons[0].outer;
 const mx=Math.max(...outer.map(p=>p.x))/2,my=Math.max(...outer.map(p=>p.y))/2;
 building.geometry.polygons[0].holes.push([{x:mx-1,y:my+1},{x:mx+1,y:my+1},{x:mx+1,y:my-1},{x:mx-1,y:my-1}]);
 const front=nwVertexFrontageWitness(base,building.id),q={operation:'vertex-move',vertices:[address(building,0,1)],dx:.25,dy:0},result=nwBuildComplexVertexEdit(base,q);
 assert.deepEqual(nwVertexFrontageWitness(result.project,building.id),front);
 assert.deepEqual(result.project.world.relations,base.world.relations);
 assert.deepEqual(result.project.world.entities.find(e=>e.id===front.pathId),base.world.entities.find(e=>e.id===front.pathId));
 assert.deepEqual(nwVerifyComplexVertexDelta(base,result.project,q,result.effects,result.lineage),result.effects);
 assert.throws(()=>nwBuildComplexVertexEdit(base,{...q,vertices:[address(building,front.edgeIndex)]}),code('UNSUPPORTED_CAPABILITY'));
});


import {nwBuildPathPointEdit,nwVerifyPathPointDelta} from '../src/native/world-path-vertices.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
function pathFixture(){
 const ns='0123456789abcdef0123456789abcdef',base=nwEmptyProject('fedcba9876543210fedcba9876543210',ns,'Royal Road Sculpting'),id=n=>'e:'+ns+':'+n,p=(x,y)=>({x,y}),xyz=(x,y)=>({x,y,z:0}),w=base.world;
 const add=(n,kind,geometry,payload)=>({id:id(n),kind,origin:'authored',geometry,payload});
 const road=add(3,'road',{kind:'path',interior:[xyz(10,0),xyz(20,0)]},{startId:id(1),endId:id(2),width:2,class:'ordinary',rights:'public'});
 const path=add(5,'accessPath',{kind:'freePath',points:[xyz(30,12),xyz(30,9),xyz(30,6),xyz(30,3),xyz(30,1)]},{width:.5,rights:'public'});
 w.entities=[add(1,'junction',{kind:'point',position:xyz(0,0)},{}),add(2,'junction',{kind:'point',position:xyz(40,0)},{}),road,add(4,'building',{kind:'localArea',polygons:[{outer:[p(0,0),p(4,0),p(4,4),p(0,4)],holes:[]}],transform:{x:28,y:12,z:0,rotation:0}},{functionalClass:'access-required',height:3,ports:[{key:'entry',point:p(2,0),role:'entrance'}]}),path];
 w.relations=[{id:id(6),kind:'access-binding',sourceId:id(4),targetId:id(5),payload:{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}},{id:id(7),kind:'connection',sourceId:id(5),targetId:id(3),payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:30,side:'left'},mode:'pedestrian'}}];
 w.allocation.namespaces[0].highWater=7;nwValidateRelationships(base);
 return {base,road,path};
}
test('road point insertion and deletion retain junctions, station and exact path identities',()=>{
 const {base,road}=pathFixture(),before=structuredClone(base),q={operation:'path-point-insert',targetId:road.id,segmentIndex:0,fraction:.5},split=nwBuildPathPointEdit(base,q);
 assert.deepEqual(split.project.world.entities[2].geometry.interior,[{x:5,y:0,z:0},...road.geometry.interior]);
 assert.deepEqual(split.project.world.relations,base.world.relations);
 assert.deepEqual(nwVerifyPathPointDelta(base,split.project,q,split.effects),split.effects);
 const remove={operation:'path-point-delete',targetId:road.id,pointIndices:[1]},merged=nwBuildPathPointEdit(split.project,remove);
 assert.deepEqual(merged.project,base);assert.deepEqual(nwVerifyPathPointDelta(split.project,merged.project,remove,merged.effects),merged.effects);
 assert.deepEqual(base,before);
});
test('road control-point movement updates distance along the road without moving the served terminal',()=>{
 const {base,road,path}=pathFixture(),q={operation:'path-point-move',targetId:road.id,pointIndices:[1],dx:0,dy:1},result=nwBuildPathPointEdit(base,q),connection=result.project.world.relations[1];
 assert.deepEqual(result.project.world.entities[2].geometry.interior,[{x:10,y:1,z:0},{x:20,y:0,z:0}]);
 assert.deepEqual(result.project.world.entities[4],path);
 assert.equal(connection.payload.targetPort.side,'left');
 assert(Math.abs(connection.payload.targetPort.distance-(2*Math.hypot(10,1)+10))<1e-10);
 assert.deepEqual(result.effects.map(e=>e.action).sort(),['rebind','reshape']);
 assert.deepEqual(nwVerifyPathPointDelta(base,result.project,q,result.effects),result.effects);
 const forged=structuredClone(result.project);forged.world.relations[1].payload.targetPort.distance+=.25;
 assert.throws(()=>nwVerifyPathPointDelta(base,forged,q,result.effects),code('INTERNAL_VERIFICATION_DEFECT'));
 // Authored five-point access is outside automated reconstruction eligibility.
 assert.throws(()=>nwBuildPathPointEdit(base,{...q,pointIndices:[2]}),code('RELATIONSHIP_CONFLICT'));
});
test('access path control points admit exact bends and preserve both fixed endpoints',()=>{
 const {base,path}=pathFixture(),q={operation:'path-point-move',targetId:path.id,pointIndices:[2],dx:1,dy:0},result=nwBuildPathPointEdit(base,q),next=result.project.world.entities[4].geometry.points;
 assert.deepEqual(next,path.geometry.points.map((p,i)=>i===2?{...p,x:p.x+1}:p));
 assert.deepEqual(result.project.world.relations,base.world.relations);
 assert.deepEqual(nwVerifyPathPointDelta(base,result.project,q,result.effects),result.effects);
 const insert={operation:'path-point-insert',targetId:path.id,segmentIndex:0,fraction:.5},split=nwBuildPathPointEdit(base,insert);
 const del={operation:'path-point-delete',targetId:path.id,pointIndices:[1,2]},merged=nwBuildPathPointEdit(split.project,del);
 assert.deepEqual(nwVerifyPathPointDelta(split.project,merged.project,del,merged.effects),merged.effects);
 for(const indices of [[0],[4],[1,1]])assert.throws(()=>nwBuildPathPointEdit(base,{...q,pointIndices:indices}),code('INVALID_INPUT'));
 assert.throws(()=>nwBuildPathPointEdit(base,{...q,pointIndices:[1]}),code('RELATIONSHIP_CONFLICT'));
 const lock=structuredClone(base);lock.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwBuildPathPointEdit(lock,q),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwBuildPathPointEdit(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});


import {nwVertexGuide,nwVertexPick,nwVertexVisual} from '../src/native/preview-vertices.js';
import {nwRenderPlan,nwWorldToScreen} from '../src/native/preview-renderer.js';
test('vertex screen guides distinguish editable path points, endpoints and polygon rings without mutating render plan',()=>{
 const {base,entity}=complexFixture(),plan=nwRenderPlan(base),before=structuredClone(plan),guide=nwVertexGuide(plan,entity.id),key='p:0:1:0',row=guide.points.find(p=>p.key===key),cam={x:0,y:0,zoom:10},screen=nwWorldToScreen(row.point,cam,500,500);
 assert.equal(nwVertexPick(guide,'points',screen,cam,500,500).key,key);
 const visual=nwVertexVisual(plan,guide,[key],.25,0);assert.equal(visual.areas[0].polygons[0].holes[0][0].x,row.point.x+.25);assert.deepEqual(plan,before);
 const f=pathFixture(),p=nwRenderPlan(f.base),g=nwVertexGuide(p,f.road.id),start=g.points[0];assert.equal(start.editable,false);assert.equal(nwVertexPick(g,'points',nwWorldToScreen(start.point,cam,500,500),cam,500,500),null);
 assert.deepEqual(nwVertexVisual(p,g,[start.key],2,2),p);
});


import {nwEntranceFacePosition} from '../src/native/world-geometry.js';
test('frontage endpoint displacement keeps the same oblique face and repairs the actual named entrance',()=>{
 const base=city(),before=structuredClone(base),b=base.world.entities.find(e=>e.kind==='building'),front=nwVertexFrontageWitness(base,b.id),ring=b.geometry.polygons[0].outer,a=ring[front.edgeIndex],d=ring[(front.edgeIndex+1)%ring.length],len=Math.hypot(d.x-a.x,d.y-a.y);
 // A single dragged endpoint yields a slanted local frontage, not a
 // rotated rectangle. Use non-dyadic displacement as produced by UI drag.
 for(const amount of [.137,.375,.731]){
  const dx=-(d.y-a.y)/len*amount,dy=(d.x-a.x)/len*amount,q={operation:'vertex-frontage',edit:{operation:'vertex-move',vertices:[address(b,front.edgeIndex)],dx,dy}};
  const {proposal,plan}=nwChooseVertexFrontage(base,q),next=proposal.project.world.entities.find(e=>e.id===b.id),witness=nwVertexFrontageWitness(proposal.project,b.id);
  assert.equal(witness.edgeIndex,front.edgeIndex);assert.equal(witness.portKey,front.portKey);assert.equal(witness.bindingId,front.bindingId);assert.equal(witness.pathId,front.pathId);
  const outer=next.geometry.polygons[0].outer,p=next.payload.ports[0].point,f=nwEntranceFacePosition(outer[front.edgeIndex],outer[(front.edgeIndex+1)%ring.length],p,nwCreateStructureMeter());
  assert(f&&Math.abs(f.fraction-front.fraction)<1e-12);
  assert.deepEqual(nwBuildReviewedVertexFrontage(base,q,plan).project,proposal.project);
  assert.deepEqual(nwVerifyVertexFrontageDelta(base,proposal.project,q,plan,proposal.effects,proposal.lineage),proposal.effects);
  nwValidateRelationships(proposal.project);
  const forged=structuredClone(proposal.project),root=forged.world.entities.find(e=>e.id===b.id);root.payload.ports[0].point.y+=.01;
  assert.throws(()=>nwValidateRelationships(forged),code('RELATIONSHIP_CONFLICT'));
 }
 assert.deepEqual(base,before);
});
test('oblique face witness admits binary64 interpolation roundoff but not geometric displacement',()=>{
 const a={x:0,y:.137},b={x:8,y:0},p={x:3.2,y:a.y+(b.y-a.y)*.4},m=nwCreateStructureMeter();
 assert(nwEntranceFacePosition(a,b,p,m));
 assert.equal(nwEntranceFacePosition(a,b,{...p,y:p.y+1e-8},m),null);
 assert.equal(nwEntranceFacePosition({x:0,y:0},{x:8,y:0},{x:4,y:1e-12},m),null);
});


import {nwInteriorSplitPoint,nwOrientation} from '../src/native/world-geometry.js';
test('ordinary fractional insertion works on non-dyadic slanted polygon edges without relaxing topology',()=>{
 const {base,entity}=complexFixture(),ring=entity.geometry.polygons[0].outer;
 ring[0]={x:.137,y:.731};ring[1]={x:20,y:0};
 const before=structuredClone(base),a=ring[0],b=ring[1],f=.37,m=nwCreateStructureMeter(),point=nwInteriorSplitPoint(a,b,f,m);
 assert(point);assert.notEqual(nwOrientation(a,b,point,m),0,'fixture must exercise rounded rather than exact collinearity');
 const q={operation:'vertex-insert',edge:address(entity,0),fraction:f};
 for(const [build,verify] of [[nwBuildComplexVertexEdit,nwVerifyComplexVertexDelta]]){
  const result=build(base,q);
  assert.deepEqual(result.project.world.entities[0].geometry.polygons[0].outer,[a,point,...ring.slice(1)]);
  assert.deepEqual(verify(base,result.project,q,result.effects,result.lineage),result.effects);
  nwValidateRelationships(result.project);
  const del={operation:'vertex-delete',vertices:[address(entity,1)]},merged=build(result.project,del);assert.deepEqual(merged.project,base);
 }
 assert.deepEqual(base,before);
 assert.equal(nwInteriorSplitPoint(a,b,0,m),null);assert.equal(nwInteriorSplitPoint(a,b,1,m),null);
 assert.equal(nwInteriorSplitPoint({x:1,y:1},{x:1,y:1},.5,m),null);
});
test('slanted exterior insertion and bent path insertion use represented geometry and preserve endpoints',()=>{
 const base=city(),parcel=base.world.entities.find(e=>e.kind==='parcel'),ring=parcel.geometry.polygons[0].outer;
 const a=ring[0],center={x:ring.reduce((s,p)=>s+p.x,0)/ring.length,y:ring.reduce((s,p)=>s+p.y,0)/ring.length};
 const move={operation:'vertex-move',vertices:[address(parcel,0)],dx:Math.sign(center.x-a.x)*.137,dy:Math.sign(center.y-a.y)*.731};
 const reshaped=nwBuildComplexVertexEdit(base,move).project,q={operation:'vertex-insert',edge:address(parcel,0),fraction:.37};
 const result=nwBuildVertexTopology(reshaped,q);
 assert.deepEqual(nwVerifyVertexTopologyDelta(reshaped,result.project,q,result.effects,result.lineage),result.effects);
 const {base:pb,path}=pathFixture(),bend={operation:'path-point-move',targetId:path.id,pointIndices:[2],dx:.731,dy:0},bent=nwBuildPathPointEdit(pb,bend).project;
 const split={operation:'path-point-insert',targetId:path.id,segmentIndex:1,fraction:.37},inserted=nwBuildPathPointEdit(bent,split),points=inserted.project.world.entities.find(e=>e.id===path.id).geometry.points;
 assert.deepEqual([points[0],points.at(-1)],[path.geometry.points[0],path.geometry.points.at(-1)]);
 assert.deepEqual(nwVerifyPathPointDelta(bent,inserted.project,split,inserted.effects),inserted.effects);
 nwValidateRelationships(inserted.project);
});

 
import {nwChooseVertexEdit,nwBuildReviewedVertexEdit,nwVerifyVertexEditDelta} from '../src/native/world-vertex-edit.js';
import {nwReviewConnectivity} from '../src/native/world-connectivity-policy.js';
test('U-08D1: unrelated corridor obstruction uses shared recovery and exact polygon lineage',()=>{
 const {base,path}=pathFixture(),w=base.world,ns=w.allocation.namespaces[0].namespace;
 path.origin='generated';
 const blocker={id:'e:'+ns+':8',kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}],transform:{x:24,y:4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}};
 w.entities.push(blocker);w.allocation.namespaces[0].highWater=8;
 nwValidateRelationships(base);const before=structuredClone(base),q={operation:'edge-move',edge:address(blocker,1),dx:3,dy:0},m=()=>nwCreateStructureMeter(2000000);
 assert.throws(()=>nwChooseVertexEdit(base,q,m()),e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT'].includes(e.diagnostic?.code));
 const intent={...q,allowAccessLoss:true},chosen=nwChooseVertexEdit(base,intent,m()),{proposal,plan}=chosen;
 assert.equal(plan.lifecycle.strategy,'access-lifecycle-collection');
 assert.deepEqual(proposal.project.world.entities.find(e=>e.id===blocker.id).geometry.polygons[0].outer,[{x:0,y:0},{x:7,y:0},{x:7,y:4},{x:0,y:4}]);
 assert.deepEqual(nwBuildReviewedVertexEdit(base,intent,plan,m()).project,proposal.project);
 assert.deepEqual(nwVerifyVertexEditDelta(base,proposal.project,intent,plan,proposal.effects,m()),proposal.effects);
 assert.deepEqual(nwReviewConnectivity(base,proposal.project,proposal.intent,proposal.accessLossIds,proposal.effects,m()).authorizedLossIds,proposal.accessLossIds);
 assert.throws(()=>nwVerifyVertexEditDelta(base,proposal.project,intent,{...plan,lineage:[]},proposal.effects,m()),code('INTERNAL_VERIFICATION_DEFECT'));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:path.id,aspect:'existence'});
 assert.throws(()=>nwChooseVertexEdit(locked,intent,m()),code('AUTHORITY_RESTRICTION'));
 assert.throws(()=>nwChooseVertexEdit(base,{...q,allowAccessLoss:'true'},m()),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseVertexEdit(base,intent,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
 assert.deepEqual(base,before);
});

 
test('U-08D3: disconnected frontage root can obstruct another corridor without reconnecting itself',()=>{
 const {base,path}=pathFixture(),w=base.world,ns=w.allocation.namespaces[0].namespace;
 path.origin='generated';
 const blocker={id:'e:'+ns+':8',kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}],transform:{x:24,y:4,z:0,rotation:0}},payload:{functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:2,y:4},role:'entrance'}]}};
 w.entities.push(blocker);w.allocation.namespaces[0].highWater=8;
 nwValidateRelationships(base);const before=structuredClone(base),m=()=>nwCreateStructureMeter(2000000);
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:address(blocker,1),dx:3,dy:0},replacementEdge:3};
 assert.throws(()=>nwChooseVertexEdit(base,q,m()),e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT'].includes(e.diagnostic?.code));
 const intent={...q,allowAccessLoss:true},{proposal,plan}=nwChooseVertexEdit(base,intent,m());
 assert.equal(plan.station.strategy,'access-lifecycle-collection');
 assert.equal(nwVertexFrontageWitness(proposal.project,blocker.id,m()).pathId,null);
 assert(!proposal.accessLossIds.includes(blocker.id));
 assert.deepEqual(proposal.project.world.entities.find(e=>e.id===blocker.id).geometry.polygons[0].outer,[{x:0,y:0},{x:7,y:0},{x:7,y:4},{x:0,y:4}]);
 assert.deepEqual(nwBuildReviewedVertexEdit(base,intent,plan,m()).project,proposal.project);
 assert.deepEqual(nwVerifyVertexEditDelta(base,proposal.project,intent,plan,proposal.effects,m()),proposal.effects);
 assert.deepEqual(nwReviewConnectivity(base,proposal.project,proposal.intent,proposal.accessLossIds,proposal.effects,m()).authorizedLossIds,proposal.accessLossIds);
 assert.throws(()=>nwBuildReviewedVertexEdit(base,q,plan,m()),code('CONSENT_REQUIRED'));
 assert.deepEqual(base,before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { NW_LIMITS,nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwNormalizeScaleIntent,nwResolveScalePivot,nwScalePoint,nwScaleSpacingDelta,nwStageScaleRoots } from '../src/native/world-scale.js';

import { nwPosePoint } from '../src/native/world-pose.js';
import { nwGeometryPointLocation,nwEntranceFacePosition } from '../src/native/world-geometry.js';

const ns='0123456789abcdef0123456789abcdef';
const id=n=>'e:'+ns+':'+n;
const request=(targetIds,mode='group',factor=2)=>({operation:'scale',mode,targetIds,factor});
const diagnostic=code=>error=>error.diagnostic?.code===code;
const city=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Proportions',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:ns}).project;

test('scaling intent is canonical, immutable and strict about modes, factors and root counts',()=>{
 const m=nwCreateStructureMeter(),a=id(1),b=id(2),q=request([b,a]),intent=nwNormalizeScaleIntent(q,m);
 assert.deepEqual(intent,request([a,b]));assert.deepEqual(q,request([b,a]));
 assert(Object.isFrozen(intent)&&Object.isFrozen(intent.targetIds));
 assert.deepEqual(nwNormalizeScaleIntent(request([a],'resize',0.5),m),request([a],'resize',0.5));
 assert.deepEqual(nwNormalizeScaleIntent(request([a,b],'spacing',0.01),m),request([a,b],'spacing',0.01));
 const getter=[a,b];Object.defineProperty(getter,'0',{get(){throw Error('unexpected getter');}});
 for(const bad of [request([a]),request([a,b],'resize'),request([a,a]),request([,a]),request(getter),request([a,'invalid']),
  ...[0,-1,1,0.009,101,Infinity,NaN,'2'].map(f=>request([a,b],'group',f)),{...q,pivot:{x:0,y:NaN}}]){
  assert.throws(()=>nwNormalizeScaleIntent(bad,m),diagnostic('INVALID_INPUT'));
 }
 assert.throws(()=>nwNormalizeScaleIntent(request([a,b],'mirror'),m),diagnostic('UNSUPPORTED_CAPABILITY'));
});
test('uniform scaling and spacing preserve height coordinates and accepted pivot',()=>{
 const m=nwCreateStructureMeter(),pivot={x:10,y:20},p={x:14,y:23,z:0};
 assert.deepEqual(nwScalePoint(p,pivot,2,m),{x:18,y:26,z:0});
 assert.deepEqual(nwScalePoint(p,pivot,0.5,m),{x:12,y:21.5,z:0});
 assert.deepEqual(nwScalePoint(pivot,pivot,2,m),pivot);
 const delta=nwScaleSpacingDelta(p,pivot,2,m);
 assert.deepEqual(delta,{dx:4,dy:3});
 const other={x:16,y:24};
 assert.deepEqual({x:other.x+delta.dx-(p.x+delta.dx),y:other.y+delta.dy-(p.y+delta.dy)},{x:2,y:1});
 assert.deepEqual(p,{x:14,y:23,z:0});
 assert.throws(()=>nwScalePoint({x:NW_LIMITS.coordinate,y:0},{x:0,y:0},2,m),diagnostic('GEOMETRIC_CONFLICT'));
});
test('scale pivot depends only on accepted supported roots, not ordering or recovery companions',()=>{
 const project=city(),before=structuredClone(project),m=nwCreateStructureMeter();
 const [a,b]=project.world.entities.filter(e=>e.kind==='parcel');
 const building=project.world.entities.find(e=>e.kind==='building'),road=project.world.entities.find(e=>e.kind==='road');
 const resolve=ids=>nwResolveScalePivot(project,nwNormalizeScaleIntent(request(ids,ids.length===1?'resize':'group'),m),m);
 const points=[...a.geometry.polygons,...b.geometry.polygons].flatMap(p=>p.outer);
 assert.deepEqual(resolve([a.id,b.id]),{x:(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2,y:(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2});
 assert.deepEqual(resolve([a.id,building.id]),resolve([building.id,a.id]));
 assert.throws(()=>resolve([road.id]),diagnostic('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>resolve([id(999)]),diagnostic('INVALID_INPUT'));
 assert.deepEqual(project,before);
});
test('intent, pivot and arithmetic draw from one metered allowance',()=>{
 const project=city(),[a,b]=project.world.entities.filter(e=>e.kind==='parcel');
 function run(ids,m){const q=nwNormalizeScaleIntent(request(ids),m),p=nwResolveScalePivot(project,q,m);return nwScalePoint(a.geometry.polygons[0].outer[0],p,q.factor,m);}
 const m=nwCreateStructureMeter(),result=run([a.id,b.id],m),spent=m.snapshot().spent;
 const exact=nwCreateStructureMeter(spent);assert.deepEqual(run([b.id,a.id],exact),result);assert.equal(exact.snapshot().remaining,0);
 assert.throws(()=>run([a.id,b.id],nwCreateStructureMeter(spent-1)),diagnostic('RESOURCE_EXHAUSTED'));
});

test('rotated building resizes footprint and named port about the accepted world pivot',()=>{
 const project=structuredClone(city()),building=project.world.entities.find(e=>e.kind==='building');
 // Detached fixture only: existing access route is intentionally not repaired here.
 building.geometry.transform.rotation=Math.PI/2;
 const before=structuredClone(project),m=nwCreateStructureMeter();
 const stage=nwStageScaleRoots(project,request([building.id],'resize',2),m);
 const next=stage.project.world.entities.find(e=>e.id===building.id);
 assert.deepEqual(stage.changedIds,[building.id]);
 assert.equal(next.geometry.transform.rotation,Math.PI/2);
 assert.equal(next.payload.height,building.payload.height);
 assert.equal(next.payload.ports[0].key,building.payload.ports[0].key);
 assert.deepEqual(next.payload.ports[0].point,{x:building.payload.ports[0].point.x*2,y:building.payload.ports[0].point.y*2});
 for(let i=0;i<building.geometry.polygons[0].outer.length;i++){
  const old=nwPosePoint(building.geometry.polygons[0].outer[i],building.geometry.transform);
  const actual=nwPosePoint(next.geometry.polygons[0].outer[i],next.geometry.transform);
  assert.deepEqual(actual,{x:2*old.x-stage.pivot.x,y:2*old.y-stage.pivot.y});
 }
 assert.equal(stage.project.world.relations,project.world.relations);
 assert.equal(stage.project.world.allocation,project.world.allocation);
 assert.deepEqual(project,before);
});
test('spacing preserves local shape and ports while group scaling changes dimensions',()=>{
 const project=city(),[a,b]=project.world.entities.filter(e=>e.kind==='building'),m=nwCreateStructureMeter();
 const spacing=nwStageScaleRoots(project,request([b.id,a.id],'spacing',2),m);
 const group=nwStageScaleRoots(project,request([a.id,b.id],'group',2),m);
 assert.deepEqual(spacing.pivot,group.pivot);
 for(const old of [a,b]){
  const s=spacing.project.world.entities.find(e=>e.id===old.id),g=group.project.world.entities.find(e=>e.id===old.id);
  assert.equal(s.geometry.polygons,old.geometry.polygons);
  assert.equal(s.payload,old.payload);
  assert.deepEqual(g.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map(p=>({x:p.x*2,y:p.y*2})));
  assert.equal(s.geometry.transform.rotation,old.geometry.transform.rotation);
 }
 const first=spacing.project.world.entities.find(e=>e.id===a.id),second=spacing.project.world.entities.find(e=>e.id===b.id);
 // Compare accepted footprint centres independently, not local origins.
 const center=e=>{const p=e.geometry.polygons[0].outer.map(v=>nwPosePoint(v,e.geometry.transform));return {x:(Math.min(...p.map(v=>v.x))+Math.max(...p.map(v=>v.x)))/2,y:(Math.min(...p.map(v=>v.y))+Math.max(...p.map(v=>v.y)))/2};};
 assert.equal(center(second).x-center(first).x,2*(center(b).x-center(a).x));
 assert.equal(center(second).y-center(first).y,2*(center(b).y-center(a).y));
 assert.deepEqual(nwStageScaleRoots(project,request([a.id,b.id],'spacing',2),nwCreateStructureMeter()).project,spacing.project);
});
test('parcel outer and interior rings scale together; sub-floor shapes refuse',()=>{
 const project=structuredClone(city()),parcel=project.world.entities.find(e=>e.kind==='parcel');
 const outer=[{x:0,y:0},{x:8,y:0},{x:8,y:8},{x:0,y:8}];
 const holes=[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]];
 parcel.geometry.polygons=[{outer,holes}];
 const stage=nwStageScaleRoots(project,request([parcel.id],'resize',0.5),nwCreateStructureMeter());
 const scaled=stage.project.world.entities.find(e=>e.id===parcel.id);
 assert.deepEqual(scaled.geometry.polygons,[{outer:outer.map(p=>({x:2+p.x/2,y:2+p.y/2})),holes:holes.map(r=>r.map(p=>({x:2+p.x/2,y:2+p.y/2})))}]);
 parcel.geometry.polygons=[{outer:[{x:0,y:0},{x:0.5,y:0},{x:0.5,y:0.5},{x:0,y:0.5}],holes:[]}];
 assert.throws(()=>nwStageScaleRoots(project,request([parcel.id],'resize',0.01),nwCreateStructureMeter()),diagnostic('GEOMETRIC_CONFLICT'));
});

test('custom scale pivot moves an independent footprint around an explicit world point',()=>{
 const project=city(),a=project.world.entities.find(e=>e.kind==='parcel'),q={...request([a.id],'resize',0.5),pivot:{x:0,y:0}};
 const stage=nwStageScaleRoots(project,q,nwCreateStructureMeter()),next=stage.project.world.entities.find(e=>e.id===a.id);
 assert.deepEqual(stage.pivot,q.pivot);assert.deepEqual(stage.intent,q);
 assert.deepEqual(next.geometry.polygons[0].outer,a.geometry.polygons[0].outer.map(p=>({x:p.x*.5,y:p.y*.5})));
});

test('independent world-axis scale preserves quarter-turned building pose and named ports',()=>{
 const base=city(),p=base.world.entities.find(e=>e.kind==='parcel'),b=base.world.entities.find(e=>e.kind==='building');
 const q={operation:'scale',mode:'resize',targetIds:[p.id],factorX:.5,factorY:.75,pivot:{x:0,y:0}};
 assert.deepEqual(nwNormalizeScaleIntent(q,nwCreateStructureMeter()),q);
 for(const bad of [{...q,factor:2},{...q,factorX:1,factorY:1},{...q,factorX:0},{...q,factorY:-1},{...q,factorY:Infinity}])assert.throws(()=>nwNormalizeScaleIntent(bad,nwCreateStructureMeter()),diagnostic('INVALID_INPUT'));
 const staged=nwStageScaleRoots(base,q,nwCreateStructureMeter());
 assert.deepEqual(staged.project.world.entities.find(e=>e.id===p.id).geometry.polygons[0].outer,p.geometry.polygons[0].outer.map(v=>({x:v.x*.5,y:v.y*.75})));
 const rotated=structuredClone(base),root=rotated.world.entities.find(e=>e.id===b.id);root.geometry.transform.rotation=Math.PI/2;
 const next=nwStageScaleRoots(rotated,{...q,targetIds:[root.id]},nwCreateStructureMeter()).project.world.entities.find(e=>e.id===root.id);
 assert.equal(next.geometry.transform.rotation,root.geometry.transform.rotation);assert.equal(next.payload.height,root.payload.height);
 for(const [before,after] of [[root.geometry.polygons[0].outer,next.geometry.polygons[0].outer],[root.payload.ports.map(p=>p.point),next.payload.ports.map(p=>p.point)]]){
  for(let i=0;i<before.length;i++){const old=nwPosePoint(before[i],root.geometry.transform),actual=nwPosePoint(after[i],next.geometry.transform);assert.deepEqual(actual,{x:old.x*.5,y:old.y*.75});}
 }
 const p2=base.world.entities.filter(e=>e.kind==='parcel')[1],g={...q,mode:'group',targetIds:[p.id,p2.id]};
 assert.deepEqual(nwStageScaleRoots(base,g,nwCreateStructureMeter()).project,nwStageScaleRoots(base,{...g,targetIds:[p2.id,p.id]},nwCreateStructureMeter()).project);
});

test('local-axis independent scale uses the accepted building pose, preserves ports and rejects unsupported roots',()=>{
 const project=structuredClone(city()),b=project.world.entities.find(e=>e.kind==='building'),p=project.world.entities.find(e=>e.kind==='parcel');
 b.geometry.transform.rotation=Math.PI/2;
 const q={operation:'scale',mode:'resize',targetIds:[b.id],factorX:.5,factorY:.75,axisSpace:'local',pivot:{x:0,y:0}};
 const stage=nwStageScaleRoots(project,q,nwCreateStructureMeter()),next=stage.project.world.entities.find(e=>e.id===b.id);
 assert.deepEqual(stage.intent,q);assert.equal(next.geometry.transform.rotation,Math.PI/2);
 assert.deepEqual(next.geometry.transform,{...b.geometry.transform,x:b.geometry.transform.x*.75||0,y:b.geometry.transform.y*.5||0});
 assert.deepEqual(next.geometry.polygons[0].outer,b.geometry.polygons[0].outer.map(v=>({x:v.x*.5||0,y:v.y*.75||0})));
 assert.deepEqual(next.payload.ports.map(v=>v.point),b.payload.ports.map(v=>({x:v.point.x*.5||0,y:v.point.y*.75||0})));
 assert.throws(()=>nwStageScaleRoots(project,{...q,targetIds:[p.id]},nwCreateStructureMeter()),diagnostic('UNSUPPORTED_CAPABILITY'));
 for(const bad of [{...q,axisSpace:'world'},{...q,mode:'group',targetIds:[p.id,b.id]}])assert.throws(()=>nwNormalizeScaleIntent(bad,nwCreateStructureMeter()),diagnostic('INVALID_INPUT'));
});

test('owner near-quarter-turn horizontal resize retains the same oblique entrance face without relaxing exact topology',()=>{
 const base=structuredClone(city()),building=base.world.entities.find(e=>e.kind==='building');
 building.geometry={kind:'localArea',polygons:[{holes:[],outer:[{x:0,y:0},{x:8,y:0},{x:8,y:7},{x:0,y:7}]}],transform:{rotation:1.5870453421309638,x:178.84064304747514,y:71.7451970884115,z:0}};
 building.payload.ports[0].point={x:4,y:7};
 const before=structuredClone(base),points=building.geometry.polygons[0].outer.map(p=>nwPosePoint(p,building.geometry.transform));
 const pivot={x:Math.max(...points.map(p=>p.x)),y:(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2};
 let rounded=0;
 for(const factorX of [1.2,1.25,1.35,1.5,1.53,1.6]){
  const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX,factorY:1,pivot},m=nwCreateStructureMeter();
  const staged=nwStageScaleRoots(base,q,m).project,next=staged.world.entities.find(e=>e.id===building.id),ring=next.geometry.polygons[0].outer,port=next.payload.ports[0].point;
  if(nwGeometryPointLocation(port,next.geometry.polygons,m)!=='boundary')rounded++;
  const witness=nwEntranceFacePosition(ring[2],ring[3],port,m);
  assert(witness);assert(Math.abs(witness.fraction-.5)<1e-12);
  assert.equal(ring.filter((p,i)=>nwEntranceFacePosition(p,ring[(i+1)%ring.length],port,m)).length,1);
  for(const [a,b] of [[building.payload.ports[0].point,port],...building.geometry.polygons[0].outer.map((p,i)=>[p,ring[i]])]){
   const old=nwPosePoint(a,building.geometry.transform),actual=nwPosePoint(b,next.geometry.transform);
   assert(Math.abs(actual.x-(pivot.x+(old.x-pivot.x)*factorX))<1e-10);assert(Math.abs(actual.y-old.y)<1e-10);
  }
  const again=nwStageScaleRoots(staged,{...q,factorX:.9},nwCreateStructureMeter()).project,repeat=again.world.entities.find(e=>e.id===building.id),rr=repeat.geometry.polygons[0].outer;
  assert(nwEntranceFacePosition(rr[2],rr[3],repeat.payload.ports[0].point,nwCreateStructureMeter()));
 }
 assert(rounded>0,'at least one actual noncollinear binary64 entrance must exercise the regression');
 assert.deepEqual(base,before);
});

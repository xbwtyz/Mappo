import test from 'node:test';
import assert from 'node:assert/strict';
import { nwEmptyProject,nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwOrientation,nwSegmentRelation,nwValidateGeometry,nwValidateRoadCorridorContact,nwRoadTerminalDegrees } from '../src/native/world-geometry.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210',id=n=>'e:'+ns+':'+n;
const p=(x,y)=>({x,y}),xyz=(x,y)=>({x,y,z:0});
const rect=(x,y,w,h)=>[p(x,y),p(x+w,y),p(x+w,y+h),p(x,y+h)];
const poly=(outer,holes=[])=>({outer,holes});
function fixture(){return nwEmptyProject(wn,ns,'Geometry');}
function add(f,kind,geometry,payload){
 const w=f.world,n=++w.allocation.namespaces[0].highWater;
 const e={id:id(n),kind,origin:'generated',geometry,payload};w.entities.push(e);return e;
}
function junction(f,x,y){return add(f,'junction',{kind:'point',position:xyz(x,y)},{});}
function road(f,a,b,interior=[],width=6){return add(f,'road',{kind:'path',interior},{startId:a.id,endId:b.id,width,class:'ordinary',rights:'public'});}
function land(f,ps,kind='parcel'){return add(f,kind,{kind:'area',z:0,polygons:ps},kind==='parcel'?{role:'independent'}:kind==='region'?{role:'conceptual'}:{});}
function building(f,x,y,ps=[poly(rect(0,0,4,4))],rotation=0){
 return add(f,'building',{kind:'localArea',polygons:ps,transform:{x,y,z:0,rotation}},{functionalClass:'decorative',height:3,ports:[]});
}
function base(){const f=fixture(),a=junction(f,0,0),b=junction(f,20,0);road(f,a,b);return {f,a,b};}
test('filtered orientation handles exact sign, near collinearity and underflow',()=>{
 assert.equal(nwOrientation(p(0,0),p(1,0),p(0,1)),1);
 assert.equal(nwOrientation(p(0,0),p(1,0),p(0,-1)),-1);
 assert.equal(nwOrientation(p(99990,99990),p(99991,99991),p(99992,99992)),0);
 assert.equal(nwOrientation(p(0,0),p(Number.MIN_VALUE,0),p(0,Number.MIN_VALUE)),1);
 assert.equal(nwOrientation(p(0,0),p(1,1),p(2,2+Number.EPSILON*2)),1);
 assert.throws(()=>nwOrientation(p(Infinity,0),p(0,0),p(1,1)),/coordinate/);
});
test('native predicate preserves calibrated intersection classifications across scales and permutations',()=>{
 let cases=0;
 for(const o of [0,1000,99990])for(const s of [0.00001,0.001,0.01,1]){
  const q=(x,y)=>p(o+x*s,o+y*s);
  for(const [a,b,c,d,expected] of [
   [q(0,0),q(2,2),q(0,2),q(2,0),'cross'],
   [q(0,0),q(2,0),q(2,0),q(3,1),'touch'],
   [q(0,0),q(2,0),q(1,0),q(3,0),'overlap'],
   [q(0,0),q(2,0),q(0,0.001),q(2,0.001),'disjoint'],
   [q(0,0),q(2,0),q(1,-0.001),q(1,0.001),'cross'],
   [q(0,0),q(2,0),q(3,0),q(4,0),'disjoint']
  ]){
   assert.equal(nwSegmentRelation(a,b,c,d),expected);
   assert.equal(nwSegmentRelation(c,d,a,b),expected);
   assert.equal(nwSegmentRelation(b,a,d,c),expected);cases++;
  }
 }
 assert.equal(cases,72);
});
test('native geometry permits independent land, conceptual overlap, dead ends and compatible junctions',()=>{
 const {f,b}=base();
 land(f,[poly(rect(2,-2,8,14))]);land(f,[poly(rect(-5,-5,40,30))],'settlement');
 land(f,[poly(rect(0,0,12,12))],'region');land(f,[poly(rect(4,4,12,12))],'region');
 road(f,b,junction(f,20,20));building(f,5,5);
 const before=structuredClone(f),r=nwValidateGeometry(f);
 assert.equal(r.stage,'geometry');assert.equal(r.roads,2);assert.equal(r.buildings,1);assert.deepEqual(f,before);
 f.world.entities.reverse();assert.equal(nwValidateGeometry(f).entityCount,r.entityCount);
});
test('native rings accept concavity, holes, multipart and distant local geometry',()=>{
 const f=fixture();
 land(f,[poly([p(0,0),p(10,0),p(10,10),p(6,10),p(6,5),p(0,5)]),poly(rect(20,0,3,4))]);
 land(f,[poly(rect(40,40,20,20),[rect(45,45,5,5).reverse()])]);
 land(f,[poly(rect(99990,99990,0.02,0.02))]);
 building(f,90,90,[poly(rect(0,0,4,4))],0.7);
 assert.equal(nwValidateGeometry(f).buildings,1);
});
test('native rings refuse winding, repeated vertices, crossing, holes and multipart conflicts',()=>{
 const cases=[
 [poly(rect(0,0,10,10).reverse())],
 [poly([...rect(0,0,10,10),p(0,0)])],
 [poly([p(0,0),p(5,5),p(0,5),p(4,0)])],
 [poly(rect(0,0,10,10),[rect(8,8,4,4).reverse()])],
 [poly(rect(0,0,10,10),[rect(0,2,3,3).reverse()])],
 [poly(rect(0,0,10,10),[rect(2,2,4,4).reverse(),rect(3,3,2,2).reverse()])],
 [poly(rect(0,0,10,10),[rect(2,2,3,3)])],
 [poly(rect(0,0,10,10)),poly(rect(9,9,3,3))],
 [poly(rect(0,0,10,10)),poly(rect(2,2,3,3))],
 [poly(rect(0,0,0.001,1))]
 ];
 for(const ps of cases){const f=fixture();land(f,ps);assert.throws(()=>nwValidateGeometry(f),/Native world geometry/);}
});
test('road crossings, overlap, false shared endpoints and self-crossing paths refuse',()=>{
 for(const [a,b,interior] of [[xyz(10,-10),xyz(10,10),[]],[xyz(10,0),xyz(30,0),[]],[xyz(20,0),xyz(20,10),[]]]){
  const {f}=base();road(f,junction(f,a.x,a.y),junction(f,b.x,b.y),interior);
  assert.throws(()=>nwValidateGeometry(f),/shared junction/);
 }
 const {f,b}=base();road(f,b,junction(f,30,0),[xyz(25,5),xyz(25,-5),xyz(22,5)]);
 assert.throws(()=>nwValidateGeometry(f),/non-simple path/);
 const same=fixture();road(same,junction(same,0,0),junction(same,0,0));
 assert.throws(()=>nwValidateGeometry(same),/edge below/);
});
test('road occupancy checks physical width, not just centerline; near misses remain valid',()=>{
 for(const y of [2.9,3,-1]){
  const {f}=base();building(f,5,y);
  assert.throws(()=>nwValidateGeometry(f),/road intersects building/);
 }
 const {f}=base();building(f,5,3.0001);assert.equal(nwValidateGeometry(f).buildings,1);
 const g=fixture();road(g,junction(g,0,0),junction(g,10,0));building(g,10.5,1,[poly(rect(0,0,1,1))]);
 assert.throws(()=>nwValidateGeometry(g),/road intersects building/);
});
test('building overlap/contact rejects but a building inside a courtyard hole is independent',()=>{
 for(const x of [2,4]){const f=fixture();building(f,0,0);building(f,x,0);assert.throws(()=>nwValidateGeometry(f),/building overlap/);}
 const f=fixture();building(f,0,0,[poly(rect(0,0,20,20),[rect(4,4,12,12).reverse()])]);building(f,7,7);
 assert.equal(nwValidateGeometry(f).buildings,2);
 const g=fixture();building(g,99999,0);assert.throws(()=>nwValidateGeometry(g),/coordinate outside/);
});
test('geometry uses the shared structure meter and fails before budget overflow without mutation',()=>{
 const {f}=base();building(f,5,5);const original=structuredClone(f),r=nwValidateGeometry(f);
 assert(r.work.spent>0);
 assert.equal(nwValidateGeometry(f,nwCreateStructureMeter(r.work.spent)).work.remaining,0);
 const m=nwCreateStructureMeter(r.work.spent-1);
 assert.throws(()=>nwValidateGeometry(f,m),/work exhausted/);
 assert(m.snapshot().remaining>=0);assert.deepEqual(f,original);
});

 
// CW-1 witnesses are independent of the width transaction guard. They use
// authoritative native records and the same exact predicates and treasury.
function cwCheck(f,a,b,m){
 const es=new Map(f.world.entities.map(e=>[e.id,e]));
 return nwValidateRoadCorridorContact(a,b,es,m);
}
test('CW-1 unequal width straight, bent, T, Y and X junction contact is local and direction independent',()=>{
 const layouts=[
  [[-40,0],[40,0]],
  [[-40,0],[30,25]],
  [[-40,0],[40,0],[0,40]],
  [[-40,-25],[40,-25],[0,40]],
  [[-40,0],[40,0],[0,-40],[0,40]],
  [[40,0],[40,12]]
 ];
 for(const layout of layouts){
  const f=fixture(),j=junction(f,0,0);
  const roads=layout.map(([x,y],i)=>{
   const k=junction(f,x,y);
   return i%2?road(f,k,j,[],10):road(f,j,k,[],4);
  });
  assert.equal(nwValidateGeometry(f).roads,roads.length);
  for(let i=0;i<roads.length;i++)for(let k=i+1;k<roads.length;k++){
   assert.doesNotThrow(()=>cwCheck(f,roads[i],roads[k]));
   assert.doesNotThrow(()=>cwCheck(f,roads[k],roads[i]));
  }
 }
 // Approximation of the reported bent connected road, not the owner's archive.
 const f=fixture(),j=junction(f,0,0);
 const a=road(f,j,junction(f,60,20),[xyz(35,0)],8);
 const b=road(f,junction(f,0,-40),j,[],4);
 assert.doesNotThrow(()=>cwCheck(f,a,b));
 assert.doesNotThrow(()=>cwCheck(f,b,a));
});
test('CW-1 acute or short junction approaches require witnessed separation before the next vertex',()=>{
 for(const [x,y] of [[40,2],[2,0],[0,4]]){
  const f=fixture(),j=junction(f,0,0);
  const a=road(f,j,junction(f,40,0),[],4);
  // For the short collinear example use an opposite ray, not centreline overlap.
  const b=road(f,j,junction(f,x===2?-2:x,y),[],4);
  assert.equal(nwValidateGeometry(f).roads,2);
  assert.throws(()=>cwCheck(f,a,b),/junction corridor contact reaches a non-shared vertex/);
  assert.throws(()=>cwCheck(f,b,a),/junction corridor contact reaches a non-shared vertex/);
 }
 // A first short segment that turns away is not a proof of local escape.
 const f=fixture(),j=junction(f,0,0);
 const a=road(f,j,junction(f,40,0),[],4);
 const b=road(f,j,junction(f,0,40),[xyz(0,2)],4);
 assert.throws(()=>cwCheck(f,a,b),/junction corridor contact reaches a non-shared vertex/);
});
test('CW-1 rejects recontact, unrelated touch, crossing, overlap and physical near misses inside corridor',()=>{
 {
  const f=fixture(),j=junction(f,0,0);
  const a=road(f,j,junction(f,40,0),[],4);
  const b=road(f,j,junction(f,30,3),[xyz(0,25),xyz(30,25)],4);
  assert.equal(nwValidateGeometry(f).roads,2);
  assert.throws(()=>cwCheck(f,a,b),/outside permitted shared junction/);
  assert.throws(()=>cwCheck(f,b,a),/outside permitted shared junction/);
 }
 for(const [x1,y1,x2,y2] of [[5,4,35,4],[5,3,35,3],[40,0,40,20],[20,-10,20,10],[10,0,30,0]]){
  const f=fixture(),a=road(f,junction(f,0,0),junction(f,40,0),[],4);
  const b=road(f,junction(f,x1,y1),junction(f,x2,y2),[],4);
  assert.throws(()=>cwCheck(f,a,b),/outside permitted shared junction/);
 }
 const f=fixture(),a=road(f,junction(f,0,0),junction(f,40,0),[],4);
 const b=road(f,junction(f,5,4.001),junction(f,35,4.001),[],4);
 assert.doesNotThrow(()=>cwCheck(f,a,b));
});
test('CW-1 consumes the caller treasury deterministically and never mutates records',()=>{
 const f=fixture(),j=junction(f,0,0),a=road(f,j,junction(f,40,0),[],8),b=road(f,j,junction(f,0,40),[],4);
 const before=structuredClone(f),m=nwCreateStructureMeter();
 cwCheck(f,a,b,m);const spent=m.snapshot().spent;
 assert(spent>0);
 const exact=nwCreateStructureMeter(spent);cwCheck(f,a,b,exact);assert.equal(exact.snapshot().remaining,0);
 const insufficient=nwCreateStructureMeter(spent-1);
 assert.throws(()=>cwCheck(f,a,b,insufficient),/work exhausted/);
 assert.deepEqual(f,before);
});


test('junction-local dead-end cap requires actual incidence, straight geometry and open rays',()=>{
 const f=fixture(),j=junction(f,0,0),a=road(f,j,junction(f,40,0),[],4),end=junction(f,0,2),b=road(f,j,end,[],4);
 const es=()=>new Map(f.world.entities.map(e=>[e.id,e]));
 const check=(a,b)=>{const m=nwCreateStructureMeter(),e=es();return nwValidateRoadCorridorContact(a,b,e,m,nwRoadTerminalDegrees(e,m));};
 nwValidateGeometry(f);assert.doesNotThrow(()=>check(a,b));assert.doesNotThrow(()=>check(b,a));
 // A genuine second incident road at the short terminal cannot use cap permission.
 const c=road(f,end,junction(f,0,20),[],4);assert.throws(()=>check(a,b),/non-shared vertex/);
 f.world.entities=f.world.entities.filter(e=>e.id!==c.id);
 end.geometry.position=xyz(2,.2);assert.throws(()=>check(a,b),/non-shared vertex/);
 end.geometry.position=xyz(0,20);b.geometry.interior=[xyz(0,2)];assert.doesNotThrow(()=>check(a,b));
 // Actual bend returns close to the first road after escaping the local disc.
 end.geometry.position=xyz(30,3);b.geometry.interior=[xyz(0,2),xyz(0,20),xyz(30,20)];
 assert.throws(()=>check(a,b),/non-shared vertex|outside permitted shared junction/);
});

test('Inactive native F compact actual2Klayout preserves all six lifecycles and original independent law',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('compact',{runtime:inactiveFRuntime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert(x[k].success);assert.equal(x[k].limit,4000000);}}console.log('NATIVE_F_LAYOUT '+JSON.stringify(r));
});

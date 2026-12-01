import test from 'node:test';
import assert from 'node:assert/strict';
import { nwEmptyProject,nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwOrientation,nwSegmentRelation,nwValidateGeometry } from '../src/native/world-geometry.js';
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

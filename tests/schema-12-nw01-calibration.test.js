import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { polygonSignedArea, properPolygonEdgeIntersection, roadFrameLength } from '../src/core/geometry.js';
import { createLareBudget, LareBudgetExceeded } from '../src/core/reconciliation-budget.js';

// Detached NW-01b experiment, not production geometry or a native validator.
const xy=(x,y)=>({x,y});
const square=(o,s)=>[xy(o,o),xy(o+s,o),xy(o+s,o+s),xy(o,o+s)];
function localArea(r){const p=r[0];return polygonSignedArea(r.map(q=>xy(q.x-p.x,q.y-p.y)));}
const id=n=>'e:0123456789abcdef0123456789abcdef:'+n;
const pt=(x,y,z=0)=>({x,y,z});
const area=(outer)=>({kind:'area',z:0,polygons:[{outer,holes:[]}]});
const entity=(n,kind,geometry,payload={},origin='generated')=>({id:id(n),kind,origin,geometry,payload});
function fixture(){
 const entities=[
 entity(1,'settlement',area([xy(0,0),xy(80,0),xy(80,60),xy(0,60)])),
 entity(2,'junction',{kind:'point',position:pt(10,20)}),
 entity(3,'junction',{kind:'point',position:pt(70,20)}),
 entity(4,'road',{kind:'path',interior:[]},{startId:id(2),endId:id(3),width:6,class:'ordinary',rights:'public'}),
 entity(5,'parcel',area([xy(20,22),xy(40,22),xy(40,45),xy(30,45),xy(30,42),xy(20,42)])),
 entity(6,'building',{kind:'localArea',polygons:[{outer:[xy(0,0),xy(8,0),xy(8,6),xy(0,6)],holes:[]}],transform:{x:26,y:30,z:0,rotation:0}},{functionalClass:'access-required',height:4,ports:[{key:'entry',point:xy(4,0),role:'entrance'}]}),
 entity(7,'accessPath',{kind:'freePath',points:[pt(30,30),pt(30,23)]},{width:1,rights:'public'}),
 entity(8,'building',{kind:'localArea',polygons:[{outer:[xy(0,0),xy(4,0),xy(4,4),xy(0,4)],holes:[]}],transform:{x:50,y:45,z:0,rotation:0}},{functionalClass:'decorative',height:3,ports:[]},'authored')
 ];
 return {schemaVersion:12,world:{id:'calibration-world',name:'First native fixture',units:'m',coordinateSystem:'cartesian-xyz',allocation:{version:1,namespaces:[{namespace:'0123456789abcdef0123456789abcdef',highWater:10}]},entities,relations:[
 {id:id(9),kind:'access-binding',sourceId:id(6),targetId:id(7),payload:{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}},
 {id:id(10),kind:'connection',sourceId:id(7),targetId:id(4),payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:20,side:'left'},mode:'pedestrian'}}
 ],policies:{profile:'adaptive-clearance',rules:[],locks:[{targetId:id(8),aspect:'existence'}]}}};
}
// Narrow structural reference only; no claim to validate full physical or functional world.
function checkFixture(p){
 const w=p.world;assert.equal(p.schemaVersion,12);assert.equal(w.units,'m');
 const records=[...w.entities,...w.relations],ids=new Set();
 for(const r of records){assert.match(r.id,/^e:[a-f0-9]{32}:[1-9][0-9]*$/);assert(!ids.has(r.id));ids.add(r.id);}
 const es=new Map(w.entities.map(e=>[e.id,e]));
 for(const r of w.relations){assert(es.has(r.sourceId));assert(es.has(r.targetId));}
 for(const r of w.entities.filter(e=>e.kind==='road')){
  assert.equal(es.get(r.payload.startId)?.kind,'junction');assert.equal(es.get(r.payload.endId)?.kind,'junction');assert.notEqual(r.payload.startId,r.payload.endId);
 }
 for(const e of w.entities.filter(e=>e.geometry.kind==='area'))for(const p of e.geometry.polygons)assert(localArea(p.outer)>0);
 for(const lock of w.policies.locks)assert(es.has(lock.targetId));
 assert(records.every(r=>Number(r.id.split(':')[2])<=w.allocation.namespaces[0].highWater));
}
test('NW-01b detached native fixture structural reference and negatives',()=>{
 const f=fixture();checkFixture(f);assert.deepEqual(JSON.parse(JSON.stringify(f)),f);
 const bad=mutate=>{const copy=structuredClone(f);mutate(copy.world);assert.throws(()=>checkFixture(copy));};
 bad(w=>w.entities[1].id=w.entities[0].id);bad(w=>w.relations[0].targetId=id(99));
 bad(w=>w.entities[3].payload.endId=w.entities[3].payload.startId);
 bad(w=>w.allocation.namespaces[0].highWater=9);
 bad(w=>w.entities[4].geometry.polygons[0].outer.reverse());
 bad(w=>w.entities.pop());
 assert.equal(f.world.entities[4].geometry.polygons[0].outer[0].y,22);
 // Parcel crosses the road's footprint edge at y=23; independent land remains valid structurally.
 assert.equal(f.world.entities[3].payload.width,6);
});
test('NW-01b coordinate scale, area cancellation and crossing calibration',t=>{
 const rows=[];const start=performance.now();
 for(const o of [0,1000,99990])for(const s of [0.001,0.01,0.1,1]){
  const ring=square(o,s);const represented=ring[1].x-ring[0].x;
  const expected=represented*represented,local=localArea(ring),global=polygonSignedArea(ring);
  assert(expected>0);assert(Math.abs(local-expected)<=expected*1e-12);
  assert.deepEqual(JSON.parse(JSON.stringify(ring)),ring);
  const crossing=properPolygonEdgeIntersection(ring[0],ring[2],ring[1],ring[3]);
  rows.push({offset:o,side:s,represented,local,global,globalRelativeError:Math.abs(global-expected)/expected,legacyCrossing:crossing});
 }
 // Probe rather than assume existing strict thresholds appropriate for every scale.
 assert.equal(rows.length,12);assert(rows.every(r=>Number.isFinite(r.globalRelativeError)));
 const delta=99990*Number.EPSILON;
 t.diagnostic('NW01_AREA '+JSON.stringify({rows,spacingUpperEstimate:delta,elapsedMs:performance.now()-start}));
});
test('NW-01b finite local transform and metering probes',t=>{
 const start=performance.now(),theta=0.37,c=Math.cos(theta),s=Math.sin(theta);
 let maxError=0;for(const o of [0,1000,99990])for(let n=0;n<100;n++){
  const x=n/100,y=2+n/100,wx=o+x*c-y*s,wy=o+x*s+y*c;
  const dx=wx-o,dy=wy-o;maxError=Math.max(maxError,Math.abs(dx*c+dy*s-x),Math.abs(-dx*s+dy*c-y));
 }
 assert(Number.isFinite(maxError));assert(maxError<1e-8);assert.equal(roadFrameLength(3,4),5);
 const root=createLareBudget({work:100,stateExpansions:10});
 const child=createLareBudget({work:70,stateExpansions:8},{parent:root});
 child.spend(50);child.expand();root.spend(49);
 assert.equal(root.snapshot().remainingWork,0);assert.throws(()=>child.spend(1),LareBudgetExceeded);
 assert.equal(child.snapshot().work,51);assert.equal(root.snapshot().work,100);
 t.diagnostic('NW01_TRANSFORM_METER '+JSON.stringify({maxError,root:root.snapshot(),child:child.snapshot(),elapsedMs:performance.now()-start}));
});


// Independent exact binary64 orientation oracle, deliberately test-only.
// Scale each finite double by 2^1074 using its stored IEEE-754 bits.
// BigInt cost is bounded for the restricted calibration fixture coordinates.
const nwBits=new DataView(new ArrayBuffer(8));
function nwDyadic(v){
 if(!Number.isFinite(v))throw Error('nonfinite coordinate');
 nwBits.setFloat64(0,v,false);
 const bits=nwBits.getBigUint64(0,false), exp=Number((bits>>52n)&2047n);
 const fraction=bits&((1n<<52n)-1n);
 const magnitude=exp===0?fraction:((1n<<52n)|fraction)<<BigInt(exp-1);
 return (bits>>63n)===1n?-magnitude:magnitude;
}
function nwOrient(a,b,c){
 const ax=nwDyadic(a.x),ay=nwDyadic(a.y),bx=nwDyadic(b.x),by=nwDyadic(b.y),cx=nwDyadic(c.x),cy=nwDyadic(c.y);
 const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
 return det>0n?1:det<0n?-1:0;
}
function nwOn(a,b,p){
 return nwOrient(a,b,p)===0&&p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
}
function nwIntersection(a,b,c,d){
 const o=[nwOrient(a,b,c),nwOrient(a,b,d),nwOrient(c,d,a),nwOrient(c,d,b)];
 if(o[0]*o[1]<0&&o[2]*o[3]<0)return 'cross';
 if(o.every(v=>v===0)){
  const key=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'x':'y';
  const lo=Math.max(Math.min(a[key],b[key]),Math.min(c[key],d[key]));
  const hi=Math.min(Math.max(a[key],b[key]),Math.max(c[key],d[key]));
  return hi>lo?'overlap':hi===lo?'touch':'disjoint';
 }
 return nwOn(a,b,c)||nwOn(a,b,d)||nwOn(c,d,a)||nwOn(c,d,b)?'touch':'disjoint';
}
test('NW-01b exact orientation reference distinguishes crossing, contact and near misses',t=>{
 const start=performance.now();let count=0,legacyMisses=0;
 for(const o of [0,1000,99990])for(const s of [0.00001,0.001,0.01,1]){
  const p=(x,y)=>xy(o+x*s,o+y*s);
  const cases=[
   [p(0,0),p(2,2),p(0,2),p(2,0),'cross'],
   [p(0,0),p(2,0),p(2,0),p(3,1),'touch'],
   [p(0,0),p(2,0),p(1,0),p(3,0),'overlap'],
   [p(0,0),p(2,0),p(0,0.001),p(2,0.001),'disjoint'],
   [p(0,0),p(2,0),p(1,-0.001),p(1,0.001),'cross'],
   [p(0,0),p(2,0),p(3,0),p(4,0),'disjoint']
  ];
  for(const [a,b,c,d,expected] of cases){
   assert.equal(nwIntersection(a,b,c,d),expected);
   assert.equal(nwIntersection(c,d,a,b),expected);
   assert.equal(nwIntersection(b,a,d,c),expected);
   if(expected==='cross'&&!properPolygonEdgeIntersection(a,b,c,d))legacyMisses++;
   count++;
  }
 }
 assert.equal(count,72);assert(legacyMisses>0);
 assert.throws(()=>nwOrient(xy(Infinity,0),xy(0,0),xy(1,1)));
 t.diagnostic('NW01_EXACT '+JSON.stringify({cases:count,permutations:count*3,legacyMisses,elapsedMs:performance.now()-start}));
});
test('NW-01b bounded reference ring checks charge before pair testing',t=>{
 const start=performance.now();
 function check(r,limit){
  if(!Array.isArray(r)||r.length<3||r.length>128)throw Error('ring count');
  const n=r.length;for(const p of r)if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>100000||Math.abs(p.y)>100000)throw Error('coordinate');
  let spent=0;
  for(let i=0;i<n;i++){
   const a=r[i],b=r[(i+1)%n];
   if(a.x===b.x&&a.y===b.y)throw Error('duplicate edge');
   for(let j=i+1;j<n;j++){
    if(j===i+1||(i===0&&j===n-1))continue;
    if(spent>=limit)throw Error('work exhausted');
    spent++;
    if(nwIntersection(a,b,r[j],r[(j+1)%n])!=='disjoint')throw Error('non-simple ring');
   }
  }
  return spent;
 }
 const simple=Array.from({length:128},(_,i)=>xy(99900+20*Math.cos(i*2*Math.PI/128),99900+20*Math.sin(i*2*Math.PI/128)));
 const pairs=128*(128-3)/2;
 assert.equal(check(simple,pairs),pairs);
 assert.throws(()=>check(simple,pairs-1),/work exhausted/);
 assert.throws(()=>check([...simple,xy(0,0)],pairs),/ring count/);
 assert.throws(()=>check([xy(0,0),xy(2,2),xy(0,2),xy(2,0)],10),/non-simple/);
 assert.throws(()=>check([xy(0,0),xy(0,0),xy(1,1)],10),/duplicate/);
 assert.throws(()=>check([xy(0,0),xy(100001,0),xy(1,1)],10),/coordinate/);
 t.diagnostic('NW01_RING '+JSON.stringify({vertices:128,pairChecks:pairs,elapsedMs:performance.now()-start}));
});
test('NW-01b native access fixture reaches road edge and resolves independent parcel',()=>{
 const f=fixture(),es=new Map(f.world.entities.map(e=>[e.id,e]));
 const road=es.get(id(4)),a=es.get(road.payload.startId).geometry.position,b=es.get(road.payload.endId).geometry.position;
 const path=es.get(id(7)),binding=f.world.relations[0],link=f.world.relations[1],building=es.get(id(6));
 const entry=building.payload.ports.find(p=>p.key===binding.payload.entrance.key).point;
 const tr=building.geometry.transform;
 assert.deepEqual(path.geometry.points[0],pt(tr.x+entry.x,tr.y+entry.y,tr.z));
 const distance=link.payload.targetPort.distance;
 assert.equal(link.payload.targetPort.side,'left');assert.equal(a.y,b.y);
 assert.deepEqual(path.geometry.points[1],pt(a.x+distance,a.y+road.payload.width/2));
 assert.equal(path.payload.rights,'public');assert.equal(road.payload.rights,'public');
 const parcel=es.get(id(5)).geometry.polygons[0].outer;
 assert(Math.min(...parcel.map(p=>p.y))<a.y+road.payload.width/2);
 assert(Math.max(...parcel.map(p=>p.y))>a.y+road.payload.width/2);
 // Actual physical and permission validation still belongs to the native foundation.
});

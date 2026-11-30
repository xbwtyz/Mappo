import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {roadFaceOverlapArea} from '../src/core/road-face-geometry.js';
import {polygonSignedArea} from '../src/core/geometry.js';
import {createP7OverlapPreparation,P7_OVERLAP_PREPARATION_LIMITS} from '../scripts/development/research/ares-p7-overlap-preparation.mjs';
import {measureBlockAncestry} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {freshStageBudget,freshOverlapPreparation} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
const ceiling={work:10000000,stateExpansions:1000};
const budget=(work=ceiling.work)=>createLareBudget({work,stateExpansions:1000},{ceiling});
const ring=(n=24,dx=0,dy=0,concave=false)=>Array.from({length:n},(_,i)=>{
 const t=2*Math.PI*i/n,r=concave&&i%2?5:10;
 return {x:dx+r*Math.cos(t),y:dy+r*Math.sin(t)};
});
const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const raw=(a,z,b=budget())=>roadFaceOverlapArea(a,z,n=>b.spend(n??1));
const exact=(memo,a,z,b=budget())=>assert.equal(memo.overlap(a,z,b),raw(a,z));
test('Exact overlap arithmetic for convex, concave, collinear, small, crossing, touching and disjoint rings',()=>{
 const m=createP7OverlapPreparation(),b=budget();
 const a=ring(),c=ring(24,2,1,true),col=[{x:0,y:0},{x:2,y:0},{x:4,y:0},{x:4,y:1},{x:4,y:2},{x:4,y:4},{x:2,y:4},{x:0,y:4},{x:0,y:2}];
 for(const [p,q] of [[a,c],[c,a],[a,ring(24,50)],[a,ring(24,20)],[col,rect(1,1,4,4)],[rect(0,0,4,4),rect(4,0,3,4)],[rect(0,0,4,4),rect(5,0,3,4)]]){
  exact(m,p,q,b);exact(m,p.map(v=>({...v})),q.map(v=>({...v})),b);
 }
 assert.ok(m.snapshot().hits>0);assert.ok(m.snapshot().bypasses>0);
});
test('Changed coordinates and signed zero rekey; independent roots and mutable records remain isolated',()=>{
 const m=createP7OverlapPreparation(),b=budget(),a=ring(),z=ring(24,3);
 a[0].y=0;exact(m,a,z,b);const before=m.snapshot();
 a[0].y=-0;exact(m,a,z,b);assert.equal(m.snapshot().misses,before.misses+1);
 a[0].x+=1;exact(m,a,z,b);assert.equal(m.snapshot().misses,before.misses+2);
 a[0].x-=1;exact(m,a,z,b);assert.ok(m.snapshot().hits>before.hits);
 const root=freshStageBudget(ceiling),other=freshStageBudget(ceiling);
 const first=freshOverlapPreparation(root),second=freshOverlapPreparation(other);
 exact(first,a,z,root);assert.notEqual(first,second);assert.equal(second.snapshot().entries,0);
 assert.equal(freshOverlapPreparation(freshStageBudget(ceiling,root)),first);
});
test('Invalid orientation and non-data/custom array inputs preserve original behavior',()=>{
 const m=createP7OverlapPreparation(),b=budget(),a=ring(),z=ring(24,2);
 for(const bad of [a.slice().reverse(),[{x:0,y:0},{x:1,y:0}]]){
  let expected;try{raw(bad,z);}catch(e){expected=e.message;}
  assert.ok(expected);assert.throws(()=>m.overlap(bad,z,b),e=>e.message===expected);
 }
 assert.equal(m.snapshot().entries,0);
 let reads=0;const getter=ring();const x=getter[0].x;
 Object.defineProperty(getter[0],'x',{get(){reads++;return x;}});
 const value=m.overlap(getter,z,b);assert.equal(reads,1);assert.equal(value,raw(getter,z));
 const custom=ring();let maps=0;custom.map=function(fn){maps++;return Array.prototype.map.call(this,fn);};
 exact(m,custom,z,b);assert.equal(maps,2);
 assert.ok(m.snapshot().bypasses>=2);
});
test('Budget interruption in audit, triangulation and storage never retains partial preparation',()=>{
 const a=ring(),z=ring(24,3),probe=createP7OverlapPreparation(),b=budget();
 probe.overlap(a,a,b);const stats=probe.snapshot();
 const lookup=1+3*a.length+Math.max(1,Math.ceil(a.flatMap(p=>[Object.is(p.x,-0)?'-0':String(p.x),Object.is(p.y,-0)?'-0':String(p.y)]).join('|').length/64));
 assert.ok(stats.storageWork>0);
 for(const cap of [1,lookup+1,lookup+stats.grossWorkAvoided+stats.storageWork-1]){
  const m=createP7OverlapPreparation();assert.throws(()=>m.overlap(a,z,budget(cap)),LareBudgetExceeded);
  assert.equal(m.snapshot().entries,0);
 }
});
test('Entry, key, triangle-point and ring caps compute without retention',()=>{
 const a=ring(),z=ring(24,3);
 for(const [caps,entries] of [[{entries:1},1],[{keyChars:1},0],[{points:1},0],[{ring:9},0]]){
  const m=createP7OverlapPreparation(caps),b=budget();exact(m,a,z,b);exact(m,a,z,b);
  assert.equal(m.snapshot().entries,entries);
  for(const k of ['entries','keyChars','points'])assert.ok(m.snapshot()[k]<=(caps[k]??P7_OVERLAP_PREPARATION_LIMITS[k]));
 }
 const oversized=ring(1025),m=createP7OverlapPreparation();exact(m,oversized,rect(30,30,1,1));assert.equal(m.snapshot().entries,0);
 assert.throws(()=>createP7OverlapPreparation({entries:2049}),/Invalid overlap/);
});
test('Full ancestry parity on block splits, merges and missing coverage',()=>{
 const longRect=(x,w)=>Array.from({length:5},(_,i)=>({x:x+i*w/5,y:0})).concat([{x:x+w,y:0},{x:x+w,y:10}],Array.from({length:5},(_,i)=>({x:x+w-(i+1)*w/5,y:10})));
 const city=polys=>({nodes:polys.flatMap((p,j)=>p.map((v,i)=>({...v,id:j+':'+i}))),blocks:polys.map((p,j)=>({id:'b'+j,vertices:p.map((_,i)=>j+':'+i),usage:'residential',districtId:'d'}))});
 const face=(p,i)=>({kind:'block',key:'f'+i,polygon:p,area:polygonSignedArea(p)});
 for(const [old,next,valid] of [[[longRect(0,20)],[longRect(0,10),longRect(10,10)],true],[[longRect(0,10),longRect(10,10)],[longRect(0,20)],true],[[longRect(0,20)],[longRect(0,10)],false]]){
  const c=city(old),f=next.map(face),m=createP7OverlapPreparation(),expected=measureBlockAncestry(c,f,budget());
  assert.equal(expected.valid,valid);assert.deepEqual(measureBlockAncestry(c,f,budget(),{overlapPreparation:m}),expected);
  assert.deepEqual(measureBlockAncestry(c,f,budget(),{overlapPreparation:m}),expected);assert.ok(m.snapshot().hits>0);
 }
});
test('Repeated preparation pays lookup and storage but decreases actual work under repeated complex overlap',()=>{
 const a=ring(48),z=ring(48,2,1,true),m=createP7OverlapPreparation(),b=budget(),r=budget();
 for(let i=0;i<12;i++)assert.equal(m.overlap(a,z,b),raw(a,z,r));
 const s=m.snapshot();assert.ok(s.hits>0&&s.lookupWork>0&&s.storageWork>0);
 assert.ok(s.grossWorkAvoided>s.lookupWork+s.storageWork);
 assert.ok(b.snapshot().work<r.snapshot().work);
});

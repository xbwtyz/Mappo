import test from 'node:test';
import assert from 'node:assert/strict';
import {createP7CapacityScreen} from '../scripts/development/research/ares-p7-capacity-screen.mjs';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {qualifyP7LandAwareP4Movement,qualifyP7FreshP4Movement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {createSpatialPreservationBudget} from '../src/core/spatial-recovery-contract.js';
const rect=(w,h)=>[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
test('P7 capacity rejects crushed occupied blocks, then admits a different road shape',()=>{
 const nodes=rect(100,100).map((p,i)=>({id:String(i),...p}));
 const city={nodes,blocks:[{id:'b',vertices:nodes.map(n=>n.id)}],buildings:[{blockId:'b',geometry:{regions:[{kind:'solid',ring:rect(40,40)}]}}]};
 const b=createSpatialPreservationBudget(),check=createP7CapacityScreen(city,b);
 const bad=check(new Map([['1',{x:1,y:0}],['2',{x:1,y:100}]]));
 const good=check(new Map([['1',{x:80,y:0}],['2',{x:80,y:100}]]));
 assert.equal(bad.passed,false);assert.equal(bad.blockers[0].area,100);assert.equal(bad.blockers[0].required,1600);assert.equal(good.passed,true);
 assert.ok(b.snapshot().work>0);
});
test('P7 actual complete movement through fresh road search and existing independent city gate',async()=>{
 const r=await qualifyP7LandAwareP4Movement(P7_SMALL_CONTROL);
 console.log('P7_COMPLETE_CONTROL '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.equal(r.stage,'complete');
 assert.equal(r.landVerified,true);assert.ok(r.delta&&r.counts.modified>0);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);
 assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
});
test('P7 land-aware road search tries real alternatives on adjusted controls',async()=>{
 let checked=0,rejected=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7LandAwareP4Movement(id);
  assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
  if(r.road?.landFeedback){const f=r.road.landFeedback;checked+=f.checked;rejected+=f.rejected;assert.ok(f.checked>=f.rejected);if(f.rejected){assert.ok(f.firstRejected.blockers.length);assert.ok(f.lastRejected.blockers.length);}}
  if(r.status==='refused'){assert.equal(r.landVerified,false);assert.equal(r.delta,null);}
  else{assert.equal(r.stage,'complete');assert.ok(r.delta);assert.equal(r.landVerified,true);}
  console.log('P7_LAND_AWARE '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(checked>0);
 console.log('P7_LAND_AWARE_SUMMARY '+JSON.stringify({checked,rejected}));
});
test('P7 first-valid adjusted lineage evidence retained for direct comparison',async()=>{
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7FreshP4Movement(id);
  if(r.reason==='unproven-lineage')assert.ok(r.landRefusal?.issues.length);
  console.log('P7_FIRST_VALID_COMPARISON '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
});

test('P7 capacity uses canonical solid and void regions, including nested solid islands',()=>{
 const nodes=rect(100,100).map((p,i)=>({id:String(i),...p}));
 const shifted=(w,h,x,y)=>rect(w,h).map(p=>({x:p.x+x,y:p.y+y}));
 const regions=[
  {id:'outer',parentId:null,kind:'solid',ring:rect(40,40)},
  {id:'courtyard',parentId:'outer',kind:'void',ring:shifted(20,20,10,10)},
  {id:'island',parentId:'courtyard',kind:'solid',ring:shifted(10,10,15,15)}
 ];
 const city={nodes,blocks:[{id:'b',vertices:nodes.map(n=>n.id)}],buildings:[{blockId:'b',geometry:{regions}}]};
 const b=createSpatialPreservationBudget(),check=createP7CapacityScreen(city,b);
 const narrow=check(new Map([['1',{x:12,y:0}],['2',{x:12,y:100}]]));
 assert.equal(narrow.passed,false);assert.equal(narrow.blockers[0].required,1300);
 assert.equal(check(new Map([['1',{x:14,y:0}],['2',{x:14,y:100}]] )).passed,true);
 const invalid=structuredClone(city);invalid.buildings[0].geometry.regions[1].kind='hole';
 assert.throws(()=>createP7CapacityScreen(invalid,b),/Unknown building region role/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7TargetedMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {createP7CapacityScreen} from '../scripts/development/research/ares-p7-capacity-screen.mjs';
import {createSpatialPreservationBudget} from '../src/core/spatial-recovery-contract.js';
test('P7 clearance preference is advisory, not a new refusal',()=>{
 const nodes=[{id:'a',x:0,y:0},{id:'b',x:40,y:0},{id:'c',x:40,y:40},{id:'d',x:0,y:40}];
 const city={nodes,roads:nodes.map((n,i)=>({id:'r'+i,a:n.id,b:nodes[(i+1)%4].id,kind:'primary'})),blocks:[{id:'b',vertices:nodes.map(n=>n.id)}],buildings:[{blockId:'b',geometry:{regions:[{kind:'solid',ring:[{x:0,y:0},{x:39,y:0},{x:39,y:39},{x:0,y:39}]}]}}]};
 const check=createP7CapacityScreen(city,createSpatialPreservationBudget(),{advisory:true})(new Map([['b',nodes[1]]]));
 assert.equal(check.passed,true);assert.equal(check.blockers.length,0);assert.equal(check.pressures.length,1);
 assert.ok(check.pressures[0].clearanceEstimate<check.pressures[0].required);
});
function inspect(r){
 assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);assert.ok((r.roadSearch?.attempts??0)<=256);
 assert.ok(r.retained.length<=2&&r.attempts.length<=r.retained.length);
 assert.equal(r.stats.work,(r.searchStats?.work??0)+r.attempts.reduce((n,a)=>n+a.stats.work,0));
 assert.equal(r.stats.expansions,(r.searchStats?.expansions??0)+r.attempts.reduce((n,a)=>n+a.stats.expansions,0));
 const t=r.roadSearch?.targeting;if(t){assert.ok(t.attempted<=32);assert.ok(t.capacityPassed<=t.geometryPassed&&t.geometryPassed<=t.attempted);}
 if(r.status==='verified-detached-road-movement'){assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
 else{assert.equal(r.delta,null);assert.equal(r.landVerified,false);}
}
test('P7 targeted portfolio preserves the verified small control',async()=>{
 const r=await qualifyP7TargetedMovement(P7_SMALL_CONTROL);inspect(r);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.equal(r.attempts.length,1);
 console.log('P7_TARGET_SMALL '+JSON.stringify({...r,delta:'verified-delta'}));
});
test('P7 reacts to specific land deficits with bounded connected road proposals',async()=>{
 let targeted=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7TargetedMovement(id);inspect(r);
  const t=r.roadSearch?.targeting;
  if(t?.attempted){targeted+=t.attempted;assert.ok(t.blocks.length&&t.trigger);assert.ok(t.firstDeficit>0);}
  console.log('P7_TARGET_PILOT '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(targeted>0,'Actual capacity feedback must trigger at least one new targeted trial.');
});

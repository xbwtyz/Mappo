import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7RetirementControl,qualifyP7DestructiveMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {sameP6DirectedBoundary} from '../scripts/development/research/ares-p6-detached-city.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
test('P6 assembly binds the exact directed face regardless of stored ring rotation',()=>{
 const b=createLareBudget(),face={vertices:['A','B','C','D'],key:'["A","B","C","D"]'};
 assert.equal(sameP6DirectedBoundary(['C','D','A','B'],face,b),true);
 assert.equal(sameP6DirectedBoundary(['A','D','C','B'],face,b),false);
 assert.equal(sameP6DirectedBoundary(['A','B','C','E'],face,b),false);
 assert.equal(sameP6DirectedBoundary(['A','B','B','D'],face,b),false);
 assert.equal(sameP6DirectedBoundary(['A','B','C','D'],{...face,key:'wrong'},b),false);
});
function inspect(r){
 assert.equal(r.authority,'none');
 if(r.stats){assert.ok(r.stats.work<=32000000&&r.stats.expansions<=131072);}
 if(r.reason==='no-eligible-retirement'){
  assert.deepEqual([r.eligible.buildings,r.eligible.properties],[0,0]);
  assert.equal(r.attempts.length,0);
  const e=r.eligible.diagnostics;
  assert.ok(e,'Empty retirement eligibility must include legacy gate evidence.');
  assert.equal(e.graphValid,true);
  assert.equal(typeof e.facesValid,'boolean');
  assert.equal(typeof e.identityValid,'boolean');
  assert.equal(typeof e.identityRequiresReview,'boolean');
  assert.equal(typeof e.impactComplete,'boolean');
  assert.equal(typeof e.impactStatus,'string');
  assert.ok(Array.isArray(e.identityIssues));
  assert.equal(typeof e.exactIdentityValid,'boolean');
  assert.equal(typeof e.exactRequiresReview,'boolean');
  assert.ok(Array.isArray(e.exactIdentityIssues));
 }
 for(const a of r.attempts){
  assert.ok(a.stats.work<=a.allocation);
  const keys=a.refs.map(x=>x.collection+':'+x.id);
  assert.equal(new Set(keys).size,keys.length);
  if(a.tier==='building')assert.deepEqual(a.refs.map(x=>x.collection),['buildings']);
  if(a.tier==='property')assert.equal(a.refs.filter(x=>x.collection==='properties').length,1);
  if(a.tier==='neighborhood'){
   const count=a.refs.filter(x=>x.collection==='properties').length;
   assert.ok(count>=2&&count<=8);
  }
  if(a.tier==='neighborhood-deep'){
   const count=a.refs.filter(x=>x.collection==='properties').length;
   assert.ok(count>8&&count<=16);
   assert.ok(r.attempts.slice(0,-1).some(x=>x.tier==='neighborhood'));
   const {observedEligible,selectedObserved}=a.selection;
   assert.equal(new Set(observedEligible).size,observedEligible.length);
   const selected=new Set(a.refs.filter(x=>x.collection==='properties').map(x=>x.id));
   assert.deepEqual([...selectedObserved].sort(),observedEligible.filter(id=>selected.has(id)).sort());
   assert.equal(selectedObserved.length,Math.min(count,observedEligible.length));
   const historical=new Set(r.attempts.slice(0,-1).flatMap(x=>x.feedback?.unresolved??[]));
   if(historical.size)assert.ok(observedEligible.every(id=>historical.has(id)));
  }
  if(a.feedback)assert.ok(Array.isArray(a.feedback.unresolved));
 }
 if(r.status==='refused'){assert.equal(r.delta,null);assert.equal(r.ledger,null);assert.equal(r.landVerified,false);}
 else{assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.delta.added.length,0);assert.deepEqual(r.delta.retired,r.ledger.retired);}
}
test('P7 destruction requires explicit permission; successful preservation never retires',async()=>{
 const refused=await qualifyP7DestructiveMovement(P7_SMALL_CONTROL);inspect(refused);assert.equal(refused.stage,'permission');
 const r=await qualifyP7DestructiveMovement(P7_SMALL_CONTROL,{destruction:true});inspect(r);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.equal(r.attempts.length,0);assert.equal(r.delta.retired.length,0);
});
// Separate tests ensure that a failing building control cannot prevent
// execution of the complete-property control.
for(const tier of ['building','property']){
 test('P7 forced generated '+tier+' retirement control with adaptive roads',async()=>{
  const r=await qualifyP7RetirementControl(tier,{destruction:true});inspect(r);
  console.log('P7_RETIREMENT_CONTROL '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
  assert.equal(r.status,'verified-detached-retirement',JSON.stringify(r));assert.ok(r.road.neighbors>=2);
  assert.ok(r.delta.retired.length>0);assert.equal(r.attempts.length,1);
  if(tier==='building')assert.equal(r.delta.retired.length,1);
  else{assert.ok(r.delta.retired.some(x=>x.collection==='properties'));assert.ok(r.delta.retired.some(x=>x.collection==='plots'));}
 });
}
test('P7 first actual destructive escalation on difficult radial pilot',async()=>{
 const r=await qualifyP7DestructiveMovement(P7_ADJUSTED_CONTROLS[0],{destruction:true});inspect(r);
 assert.equal(r.control,null);assert.equal(r.preservation.status,'refused');assert.ok(r.attempts.length<=4);
 // D2e established an actual hard-case recovery. Protect that capability,
 // without requiring the same demolition count if a better witness is found.
 assert.equal(r.status,'verified-detached-retirement',JSON.stringify({reason:r.reason,stage:r.stage}));
 assert.equal(r.road.audit.status,'geometry-verified');
 assert.equal(r.road.audit.sweptUnresolved,0);
 assert.ok(r.delta.retired.length>0);
 assert.deepEqual(r.delta.retired.map(x=>x.collection+':'+x.id).sort(),
  r.attempts.at(-1).refs.map(x=>x.collection+':'+x.id).sort());
 assert.ok(r.ledger.demolishedFootprint>0);
 if(r.status==='refused'&&r.attempts.length===3&&r.eligible.properties>8&&r.stats.remainingWork>=4100000&&r.stats.remainingExpansions>=512)
  assert.fail('Deeper eligible subset was not attempted despite available allowance.');
 const deep=r.attempts.find(a=>a.tier==='neighborhood-deep');
 if(deep){
  const first=r.attempts.find(a=>a.feedback?.unresolved.length);
  assert.ok(first);
  const selected=new Set(deep.refs.filter(x=>x.collection==='properties').map(x=>x.id));
  for(const id of first.feedback.unresolved)assert.ok(selected.has(id),'Radial historical blocked owner omitted: '+id);
  if(deep.feedback?.selectionRefusal){
   const e=deep.feedback.selectionRefusal;
   assert.equal(typeof e.propertyId,'string');
   assert.equal(typeof e.optionValid,'boolean');
   assert.equal(typeof e.frontageValid,'boolean');
   assert.equal(typeof e.boundaryValid,'boolean');
  }
 }
 console.log('P7_RETIREMENT_PILOT '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
});

// Complete the four-morphology escalation pilot. No hard-case success is
// assumed; each positive result must contain an exact independently
// verified retirement ledger, not a partially assembled city.
for(const id of P7_ADJUSTED_CONTROLS.slice(1)){
 test('P7 destructive escalation: '+id,async()=>{
  const r=await qualifyP7DestructiveMovement(id,{destruction:true});inspect(r);
  assert.equal(r.control,null);assert.equal(r.preservation.status,'refused');
  assert.ok(r.attempts.length<=4);
  assert.ok(r.eligible?.properties>0||r.eligible?.buildings>0,
   'Previously disjoint but unchanged topology must reach original SRE retirement scope: '+JSON.stringify(r.eligible));
  assert.ok(r.attempts.length>0);
  if(r.status==='verified-detached-retirement'){
   assert.equal(r.road.audit.status,'geometry-verified');
   assert.equal(r.road.audit.sweptUnresolved,0);
   assert.ok(r.delta.retired.length);
   assert.ok(r.delta.retired.every(x=>['buildings','plots','properties'].includes(x.collection)));
   assert.ok(r.ledger.demolishedFootprint>=0);
  }
  console.log('P7_RETIREMENT_PILOT '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 });
}
test('P7 destructive operation exhaustion cannot produce a partial retirement',async()=>{
 const r=await qualifyP7DestructiveMovement(P7_SMALL_CONTROL,{destruction:true,limits:{work:10,stateExpansions:1}});
 inspect(r);assert.equal(r.status,'refused');assert.equal(r.attempts.length,0);
});

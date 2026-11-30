import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {treasuryDemolitionWork,treasuryPhysicalReserve,treasuryAdaptiveP4Reserve,treasurySearchBudget,treasuryStopOptional,treasuryPhases,treasuryAllowsProjection,treasuryOrder} from '../scripts/development/research/ares-p7-treasury-reform.mjs';
test('Treasury protects shared boundary work without raising an arm ceiling',()=>{
 assert.equal(treasuryDemolitionWork(40000000,32000000,true),32000000);
 assert.equal(treasuryDemolitionWork(30000000,32000000,true),22000000);
 assert.equal(treasuryDemolitionWork(30000000,12000000,true),12000000);
 assert.equal(treasuryDemolitionWork(7999999,32000000,true),0);
 assert.equal(treasuryDemolitionWork(30000000,32000000),30000000);
});
test('Independent replay reserve shares the original parent and fails closed',()=>{
 const limits={work:5000000,stateExpansions:100};
 const parent=createLareBudget(limits,{ceiling:limits});
 parent.spend(100000);
 const child=treasurySearchBudget(parent);
 child.spend(2900000);
 assert.throws(()=>child.spend(),LareBudgetExceeded);
 assert.equal(parent.snapshot().remainingWork,2000000);
 assert.throws(()=>treasurySearchBudget(parent),LareBudgetExceeded);
 parent.spend(2000000);
 assert.equal(parent.snapshot().remainingWork,0);
});
test('Only optional incumbent improvement may stop early',()=>{
 for(const phase of ['restoration','optimization']){
  assert.equal(treasuryStopOptional({phase,hasIncumbent:true,stats:{remainingWork:8000000}}),'stop');
  assert.equal(treasuryStopOptional({phase,hasIncumbent:false,stats:{remainingWork:1}}),'continue');
  assert.equal(treasuryStopOptional({phase,hasIncumbent:true,stats:{remainingWork:8000001}}),'continue');
 }
 assert.equal(treasuryStopOptional({phase:'grouped-retirement',hasIncumbent:true,stats:{remainingWork:1}}),'continue');
});
test('Physical envelopes precede virtual trials without dropping candidates',()=>{
 const rows=['other','padded-reclaimed-envelope','reclaimed-envelope','another'].map(strategy=>({strategy}));
 assert.equal(treasuryOrder(rows,false),rows);
 assert.deepEqual(treasuryOrder(rows,true).map(x=>x.strategy),['reclaimed-envelope','padded-reclaimed-envelope','other','another']);
 assert.deepEqual(rows.map(x=>x.strategy),['other','padded-reclaimed-envelope','reclaimed-envelope','another']);
 const modes=['physical-perimeter','retain-all','retain-frontage'];
 assert.deepEqual(treasuryPhases(true).flatMap(p=>modes.filter(m=>treasuryAllowsProjection(p,m))),modes);
 assert.deepEqual(treasuryPhases(false).flatMap(p=>modes.filter(m=>treasuryAllowsProjection(p,m))),modes);
});

import {createP7BoundaryTrialBudget} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
test('LL-2 reassigns only the physical trial reserve; preparation and independent verification share the unchanged root',()=>{
 for(const [available,requested,physical,expectedReserve,expectedWork] of [
  [64000000,8000000,true,1000000,8000000],
  [64000000,16000000,true,2000000,16000000],
  [6000000,16000000,true,1000000,6000000],
  [3000000,16000000,true,750000,3000000],
  [64000000,16000000,false,0,4000000],
  [64000000,4000000,true,0,4000000]
 ]){
  const limits={work:64000000,stateExpansions:262144},root=createLareBudget(limits,{ceiling:limits});
  if(available<limits.work)root.spend(limits.work-available);
  const {trial,preparation,allocation}=createP7BoundaryTrialBudget(root,requested,{physical,landAllocation:true});
  assert.equal(allocation.work,expectedWork);assert.equal(allocation.verificationReserve,expectedReserve);
  assert.equal(allocation.preparationWork+expectedReserve,expectedWork);
  const before=root.snapshot().work;
  preparation.spend(allocation.preparationWork);
  assert.throws(()=>preparation.spend(),LareBudgetExceeded);
  assert.equal(trial.snapshot().remainingWork,expectedReserve);
  if(expectedReserve)trial.spend(expectedReserve);
  assert.throws(()=>trial.spend(),LareBudgetExceeded);
  assert.equal(root.snapshot().work-before,expectedWork);
 }
});
test('LL-2 default-off retains old 25 percent reserve; verifier can use unused preparation allowance',()=>{
 const limits={work:64000000,stateExpansions:262144};
 const root=createLareBudget(limits,{ceiling:limits});
 const old=createP7BoundaryTrialBudget(root,16000000,{physical:true});
 assert.equal(old.allocation.verificationReserve,4000000);
 const {trial,preparation,allocation}=createP7BoundaryTrialBudget(root,16000000,{physical:true,landAllocation:true});
 preparation.spend(1000000);trial.spend(3000000);
 assert.equal(root.snapshot().work,4000000);assert.equal(trial.snapshot().work,4000000);
 assert.equal(allocation.verificationReserve,2000000);
});

test('CD-4 preserves two requested physical trial allowances without expanding earlier demolition or root limits',()=>{
 for(const [trial,reserve] of [[8000000,16000000],[16000000,32000000]]){
  assert.equal(treasuryPhysicalReserve(trial,true),reserve);
  assert.equal(treasuryPhysicalReserve(trial,false),8000000);
  for(const remaining of [0,8000000,16000000,24000000,32000000,40000000,64000000])for(const arm of [0,5000000,32000000]){
   const allowance=treasuryDemolitionWork(remaining,arm,true,reserve);
   assert.equal(allowance,Math.max(0,Math.min(arm,remaining-reserve)));
   assert.ok(allowance<=treasuryDemolitionWork(remaining,arm,true));
   if(remaining>=reserve)assert.ok(remaining-allowance>=reserve);
  }
 }
 assert.throws(()=>treasuryPhysicalReserve(4000000,true),/Unsupported/);
 assert.equal(treasuryDemolitionWork(40000000,32000000,false,32000000),32000000);
});

test('TS-1/2 topology-adaptive P4 reserve preserves admitted SRE paths and a bounded P4 opportunity',()=>{
 for(const trial of [8000000,16000000])for(const remaining of [0,7999999,8000000,12000000,16000000,24000000,32000000,40000000,48000000,64000000])for(const arm of [0,5000000,8000000,16000000,32000000]){
  const baseline=treasuryDemolitionWork(remaining,arm,true);
  for(const [strict,sre,enabled] of [['unresolved-road-intent','unsupported-or-unresolved-road-topology',true],['blocked-owner','unsupported-or-unresolved-road-topology',true],['unresolved-road-intent','budget-exhausted:work',true],['unresolved-road-intent',null,true],['unresolved-road-intent','unsupported-or-unresolved-road-topology',false]]){
   const reserve=treasuryAdaptiveP4Reserve(trial,remaining,arm,strict,sre,enabled);
   const work=treasuryDemolitionWork(remaining,arm,true,reserve);
   assert.ok(reserve>=8000000&&reserve<=2*trial+8000000);
   assert.ok(work<=baseline&&work>=Math.min(8000000,baseline));
   if(!enabled||strict!=='unresolved-road-intent'||sre!=='unsupported-or-unresolved-road-topology')assert.equal(work,baseline);
  }
 }
 assert.equal(treasuryAdaptiveP4Reserve(16000000,48000000,32000000,'unresolved-road-intent','unsupported-or-unresolved-road-topology',true),40000000);
 assert.equal(treasuryAdaptiveP4Reserve(16000000,30000000,32000000,'unresolved-road-intent','unsupported-or-unresolved-road-topology',true),22000000);
});

// TS-1/2 exact-head qualification includes the allocation unit tests.

// TS-3: guarded scheduling reserves measured preflight work for the 16M arm only.
test('TS-3 expanded physical preflight protects P4 minimum and preserves all other allocations',()=>{
 const strict='unresolved-road-intent',sre='unsupported-or-unresolved-road-topology';
 for(const trial of [8000000,16000000])for(const remaining of [0,7999999,8000000,12000000,24000000,40000000,48000000,50274175,54134220,64000000])for(const arm of [0,5000000,8000000,16000000,32000000]){
  for(const [a,b,enabled] of [[strict,sre,true],['blocked-owner',sre,true],[strict,'budget-exhausted:work',true],[strict,null,true],[strict,sre,false]]){
   const prior=treasuryAdaptiveP4Reserve(trial,remaining,arm,a,b,enabled);
   const next=treasuryAdaptiveP4Reserve(trial,remaining,arm,a,b,enabled,true);
   const baseline=treasuryDemolitionWork(remaining,arm,true);
   const work=treasuryDemolitionWork(remaining,arm,true,next);
   assert.ok(work>=Math.min(8000000,baseline));
   assert.ok(work<=treasuryDemolitionWork(remaining,arm,true,prior));
   if(trial!==16000000||a!==strict||b!==sre||!enabled)assert.equal(next,prior);
  }
 }
 assert.equal(treasuryAdaptiveP4Reserve(16000000,64000000,32000000,strict,sre,true,true),56000000);
 assert.equal(treasuryDemolitionWork(54134220,31990918,true,treasuryAdaptiveP4Reserve(16000000,54134220,31990918,strict,sre,true,true)),8000000);
 assert.equal(treasuryDemolitionWork(50274175,31994966,true,treasuryAdaptiveP4Reserve(16000000,50274175,31994966,strict,sre,true,true)),8000000);
});

import {treasuryRootLimits} from '../scripts/development/research/ares-p7-treasury-tiers.mjs';
test('D-06 experimental roots and physical trial budgets are finite, shared and reserve verifier work and expansions',()=>{
 for(const requested of [32000000,64000000,128000000]){
  assert.throws(()=>treasuryRootLimits(requested),/Unsupported/);
  const limits=treasuryRootLimits(requested,true);
  assert.equal(limits.work,4*requested);assert.equal(limits.stateExpansions,262144*requested/16000000);
  const root=createLareBudget(limits,{ceiling:limits});
  assert.throws(()=>createP7BoundaryTrialBudget(root,requested,{physical:true}),/Unsupported/);
  const {trial,preparation,allocation:a}=createP7BoundaryTrialBudget(root,requested,{physical:true,experimentalTreasury:true});
  assert.equal(a.work,requested);assert.equal(a.verificationReserve,requested/4);
  assert.equal(a.stateExpansions,16384*requested/16000000);
  assert.equal(a.verificationExpansionReserve,a.stateExpansions/4);
  preparation.spend(a.preparationWork);
  assert.throws(()=>preparation.spend(),LareBudgetExceeded);
  assert.equal(trial.snapshot().remainingWork,a.verificationReserve);
  trial.spend(a.verificationReserve);assert.throws(()=>trial.spend(),LareBudgetExceeded);
  assert.equal(root.snapshot().work,requested);
  const b=createP7BoundaryTrialBudget(root,requested,{physical:true,experimentalTreasury:true});
  for(let i=0;i<b.allocation.preparationExpansions;i++)b.preparation.expand();
  assert.throws(()=>b.preparation.expand(),LareBudgetExceeded);
  assert.equal(b.trial.snapshot().remainingExpansions,b.allocation.verificationExpansionReserve);
  b.trial.expand();
  assert.equal(root.snapshot().expansions,b.allocation.preparationExpansions+1);
  const v=createP7BoundaryTrialBudget(root,requested,{experimentalTreasury:true});
  assert.equal(v.allocation.work,4000000);assert.equal(v.allocation.stateExpansions,16384);
  assert.equal(treasuryPhysicalReserve(requested,true),2*requested);
 }
 assert.deepEqual(treasuryRootLimits(16000000),{work:64000000,stateExpansions:262144});
 assert.throws(()=>treasuryRootLimits(256000000,true),/Unsupported/);
});

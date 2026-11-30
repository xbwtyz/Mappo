import test from 'node:test';
import assert from 'node:assert/strict';
import {composeUnifiedRouteRepairs} from '../scripts/development/research/ares-p7-border-broadening-unification.mjs';
import {planDependentRetirement,prepareDependentRetirement,retryDependentAdaptation} from '../scripts/development/research/ares-p7-dependent-retirement.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
const limits={work:64000000,stateExpansions:262144},budget=()=>createLareBudget(limits,{ceiling:limits});
test('Adaptation retirement opt-in preserves every other generated or protected group',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-organic-01'),before=aresReplayJson(project);
 const physical={roads:project.city.roads};
 let row;
 for(const p of project.city.properties){
  const failures=[{id:p.id,reason:'property-face-or-frontage'}];
  if(planDependentRetirement(project,physical,[],budget(),{approved:true,adaptationDemolition:true,adaptationFailures:failures}).status==='retirement-planned'){row=failures[0];break;}
 }
 assert.ok(row);
 assert.equal(planDependentRetirement(project,physical,[],budget(),{approved:true,adaptationFailures:[row]}).status,'nothing-to-retire');
 const reduced=prepareDependentRetirement(project,physical,[],budget(),{approved:true,adaptationDemolition:true,adaptationFailures:[row]});
 assert.equal(reduced.plan.status,'retirement-verified-on-source');assert.equal(reduced.plan.groups.length,1);assert.equal(reduced.plan.groups[0].propertyId,row.id);
 assert.equal(reduced.city.properties.length,project.city.properties.length-1);
 const custom=JSON.parse(JSON.stringify(project));custom.city.properties.find(p=>p.id===row.id).customName='Protected';
 assert.equal(planDependentRetirement(custom,physical,[],budget(),{approved:true,adaptationDemolition:true,adaptationFailures:[row]}).status,'protected-dependents-held');
 assert.throws(()=>planDependentRetirement(project,physical,[],budget(),{approved:true,adaptationDemolition:true,adaptationFailures:[{...row,reason:'budget-exhausted'}]}),/Invalid adaptation retirement evidence/);
 assert.equal(aresReplayJson(project),before);
});
test('Whole inventory route composition preserves source and rejects protected or foreign frontage',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-organic-01'),city=project.city,before=aresReplayJson(city);
 let proposal,result;
 for(const q of city.buildings){
  const p={id:q.id,propertyId:q.propertyId,route:{frontageRoadId:q.frontageRoadId,entrance:q.entrance,accessPath:q.accessPath}};
  const candidate=composeUnifiedRouteRepairs(city,city,[p],budget());
  if(candidate){proposal=p;result=candidate;break;}
 }
 assert.ok(proposal);assert.ok(result);assert.equal(aresReplayJson(city),before);
 assert.deepEqual(result.properties,city.properties);assert.deepEqual(result.plots,city.plots);
 assert.deepEqual(result.buildings.filter(q=>q.id!==proposal.id),city.buildings.filter(q=>q.id!==proposal.id));
 assert.equal(composeUnifiedRouteRepairs(city,city,[{...proposal,route:{...proposal.route,frontageRoadId:'foreign'}}],budget()),null);
 assert.equal(composeUnifiedRouteRepairs(city,city,[proposal,proposal],budget()),null);
 const custom=JSON.parse(JSON.stringify(city));custom.properties.find(p=>p.id===proposal.propertyId).customName='Protected';
 assert.equal(composeUnifiedRouteRepairs(custom,custom,[proposal],budget()),null);
});
for(const m of ['radial','organic','planned','linear'])test('Grand Tournament last resort adaptation demolition '+m,{timeout:240000},async()=>{
 const id='p7:fresh:p6-'+m+'-01',parent=budget();
 const options={research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true};
 await assert.rejects(measureNewLands(id,{...options,adaptationDemolition:true}),/requires fresh dependent demolition/);
 const r=await measureNewLands(id,{...options,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,parent});
 assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.deepEqual(r.stats,parent.snapshot());
 if(m!=='planned')assert.ok(r.trials.some(t=>t.adaptationRetry),'expected actual adaptation failure evidence');
 for(const t of r.trials){
  if(t.stats)assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
  const a=t.adaptationRetry;if(!a)continue;
  assert.ok(a.failures.length);
  if(a.plan?.status==='retirement-verified-on-source'){
   assert.equal(a.plan.blocked.length,0);
   assert.ok(a.plan.groups.every(g=>g.adaptationFailures?.length&&a.failures.some(f=>f.id===g.propertyId)));
  }
  if(a.result?.complete)assert.equal(a.result.complete.landVerified,false);
 }
 console.log('P7_GRAND_ADAPTATION_DEMOLITION '+JSON.stringify({id,status:r.status,reason:r.reason,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,initial:t.adaptationRetry?.initialReason??null,failures:t.adaptationRetry?.failures.length??0,retry:t.adaptationRetry?.status??null,retiredGroups:t.adaptationRetry?.plan?.groups.length??0,retiredRecords:t.adaptationRetry?.plan?.retired?.length??0,blocked:t.adaptationRetry?.plan?.blocked.length??0,result:t.adaptationRetry?.result?.complete?.reason??null,routeClasses:t.adaptationRetry?.result?.complete?.routeClassifications??null,routeObservationRefusal:t.adaptationRetry?.result?.complete?.routeObservationRefusal??null,routeComposition:t.adaptationRetry?.result?.complete?.routeComposition??null,landStatus:t.combinedFrontage?.completeCandidate?.status??null,stats:t.stats}))}));
});

test('Relentless demolition schedules distinct verified groups and commits only the complete witness',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-organic-01'),before=aresReplayJson(project),physical={roads:project.city.roads};
 const eligible=[];for(const p of project.city.properties){if(planDependentRetirement(project,physical,[],budget(),{approved:true,adaptationDemolition:true,adaptationFailures:[{id:p.id,reason:'property-face-or-frontage'}]}).status==='retirement-planned')eligible.push(p);if(eligible.length===2)break;}
 assert.equal(eligible.length,2);
 const failure=id=>({status:'local-witnesses-observed',completeCandidate:{status:'land-refused',reason:'incomplete-land-inventory',adaptationFailures:[{id,reason:'property-face-or-frontage'}]}});
 let calls=0;
 const r=retryDependentAdaptation(project,physical,[],budget(),failure(eligible[0].id),(city,target)=>{
  calls++;assert.equal(city.properties.length,project.city.properties.length-calls);
  target.combinedFrontage=calls===1?failure(eligible[1].id):{status:'local-witnesses-observed',completeCandidate:{status:'complete-detached-land-witness'}};
 });
 assert.equal(r.status,'complete-detached-land-witness');assert.equal(r.rounds.length,2);assert.equal(r.plans.length,2);
 assert.deepEqual(r.plans.map(p=>p.groups[0].propertyId),eligible.map(p=>p.id));
 assert.equal(aresReplayJson(project),before);
 const stale=retryDependentAdaptation(project,physical,[],budget(),failure(eligible[0].id),(city,target)=>{target.combinedFrontage=failure(eligible[0].id);});
 assert.equal(stale.reason,'stale-adaptation-failure');assert.equal(stale.rounds.length,1);assert.deepEqual(stale.plans,[]);assert.equal(stale.target,null);
 const exhausted=retryDependentAdaptation(project,physical,[],budget(),failure(eligible[0].id),(city,target)=>{target.combinedFrontage={status:'budget-refused',reason:'work'};});
 assert.equal(exhausted.status,'budget-refused');assert.equal(exhausted.rounds.length,1);assert.deepEqual(exhausted.plans,[]);
 const denied=retryDependentAdaptation(project,physical,[],budget(),{status:'budget-refused',reason:'work'},()=>assert.fail('Budget refusal cannot authorize retirement'));
 assert.equal(denied.status,'budget-refused');assert.equal(denied.rounds.length,0);
 const custom=JSON.parse(JSON.stringify(project));custom.city.properties.find(p=>p.id===eligible[0].id).customName='Protected';
 const protectedResult=retryDependentAdaptation(custom,physical,[],budget(),failure(eligible[0].id),()=>assert.fail('Protected retirement must not proceed'));
 assert.equal(protectedResult.status,'protected-dependents-held');assert.deepEqual(protectedResult.plans,[]);
 assert.equal(aresReplayJson(project),before);
});
test('Fresh repeated adaptation runs in the original cumulative and trial budgets',{timeout:240000},async()=>{
 const parent=budget(),options={research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true,structuralVerification:true,generatedRedistricting:true,repeatedAdaptationDemolition:true,parent};
 const r=await measureNewLands('p7:fresh:p6-linear-01',options);
 assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.deepEqual(r.stats,parent.snapshot());
 assert.ok(r.trials.some(t=>t.adaptationRetry?.rounds?.length));
 for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);if(t.structuralVerification?.certificate)assert.equal(t.structuralVerification.status,'verified-detached-structural-city');}
});

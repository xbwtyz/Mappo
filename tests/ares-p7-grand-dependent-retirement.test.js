import test from 'node:test';
import assert from 'node:assert/strict';
import {planDependentRetirement,prepareDependentRetirement} from '../scripts/development/research/ares-p7-dependent-retirement.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {classifyRoad} from '../src/core/road-graph.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
const limits={work:64000000,stateExpansions:262144};
const budget=()=>createLareBudget(limits,{ceiling:limits});
test('Dependent retirement requires explicit permission, missing verified road and complete generated groups',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-organic-01');
 const before=aresReplayJson(project);
 let chosen;
 for(const road of project.city.roads){
  if(classifyRoad(road).protected||!project.city.properties.some(p=>p.frontageRoadId===road.id))continue;
  const physical={roads:project.city.roads.filter(r=>r.id!==road.id)};
  const plan=planDependentRetirement(project,physical,[road.id],budget(),{approved:true});
  if(plan.status==='retirement-planned'){chosen={road,physical,plan};break;}
 }
 assert.ok(chosen,'generated positive control required');
 const {road,physical,plan}=chosen;
 assert.equal(planDependentRetirement(project,physical,[road.id],budget()).status,'permission-refused');
 assert.equal(planDependentRetirement(project,{roads:project.city.roads},[road.id],budget(),{approved:true}).status,'nothing-to-retire');
 assert.equal(planDependentRetirement(project,physical,[],budget(),{approved:true}).status,'protected-dependents-held');
 const reduced=prepareDependentRetirement(project,physical,[road.id],budget(),{approved:true});
 assert.equal(reduced.plan.status,'retirement-verified-on-source');
 assert.ok(reduced.plan.releasedParcelArea>0);
 for(const g of plan.groups)for(const r of g.refs)assert.ok(!reduced.city[r.collection].some(q=>q.id===r.id));
 const custom=JSON.parse(JSON.stringify(project));
 custom.city.properties.find(p=>p.id===plan.groups[0].propertyId).customName='Protected house';
 assert.equal(planDependentRetirement(custom,physical,[road.id],budget(),{approved:true}).status,'protected-dependents-held');
 const referenced={...project,customReference:plan.groups[0].refs.at(-1).id};
 assert.equal(planDependentRetirement(referenced,physical,[road.id],budget(),{approved:true}).status,'protected-dependents-held');
 assert.equal(aresReplayJson(project),before);
});
for(const m of ['radial','organic','planned','linear'])test('Grand Tournament dependent demolition '+m,{timeout:240000},async()=>{
 const id='p7:fresh:p6-'+m+'-01';
 const parent=budget();
 const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,parent});
 assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.deepEqual(r.stats,parent.snapshot());
 if(m==='radial'||m==='organic')assert.ok(r.trials.some(t=>t.dependentRetirement?.missingOwners>0));
 for(const t of r.trials){
  const d=t.dependentRetirement;
  if(d?.status==='retirement-verified-on-source'){assert.ok(d.retired.length>0);assert.equal(d.blocked.length,0);assert.ok(d.releasedParcelArea>0);}
  if(d?.status==='protected-dependents-held')assert.ok(!t.combinedFrontage);
  if(t.combinedFrontage?.completeCandidate)assert.equal(t.combinedFrontage.completeCandidate.landVerified,false);
 }
 console.log('P7_GRAND_DEPENDENT_RETIREMENT '+JSON.stringify({id,status:r.status,reason:r.reason,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,reason:t.reason,retirement:t.dependentRetirement&&{status:t.dependentRetirement.status,missingOwners:t.dependentRetirement.missingOwners,groups:t.dependentRetirement.groups.length,blocked:t.dependentRetirement.blocked,retired:t.dependentRetirement.retired?.length,releasedParcelArea:t.dependentRetirement.releasedParcelArea,demolishedBuildingArea:t.dependentRetirement.demolishedBuildingArea},land:t.combinedFrontage?.completeCandidate&&{status:t.combinedFrontage.completeCandidate.status,reason:t.combinedFrontage.completeCandidate.reason,blockers:t.combinedFrontage.completeCandidate.blockers},stats:t.stats}))}));
});

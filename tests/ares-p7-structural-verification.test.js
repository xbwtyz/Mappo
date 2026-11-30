import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {verifyP7StoredStructuralProject,verifyP7StructuralCity,verifyP7ReassignedRigidGeometry,verifyP7RetainedTerminalFrontage} from '../scripts/development/research/ares-p7-structural-verification.mjs';
import {measureNewLands,createP7BoundaryTrialBudget} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
const budget=()=>createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
test('Independent structural storage gate validates real Schema 11 city and refuses forged block geometry',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=JSON.stringify(p);
 const r=verifyP7StoredStructuralProject(p,budget());assert.equal(r.status,'stored-structural-project-verified',JSON.stringify(r));assert.equal(r.landVerified,false);
 const q=structuredClone(p);q.city.blocks[0].area+=1000;
 const bad=verifyP7StoredStructuralProject(q,budget());assert.equal(bad.status,'structural-verification-refused');assert.match(bad.reason,/stored-project:/);assert.equal(bad.certificate,null);
 assert.throws(()=>verifyP7StoredStructuralProject(p,createLareBudget({work:1,stateExpansions:1})),LareBudgetExceeded);
 assert.equal(JSON.stringify(p),before);
});
test('Incomplete assembly cannot emit a structural certificate',()=>{
 const r=verifyP7StructuralCity({},null,null,null,null,{status:'structural-assembly-refused'},[],budget());
 assert.equal(r.reason,'incomplete-structural-assembly');assert.equal(r.certificate,null);assert.equal(r.landVerified,false);
});
test('Fresh structural verification runs in original shared root and trial ceilings',{timeout:240000},async()=>{
 const cap={work:64000000,stateExpansions:262144},parent=createLareBudget(cap,{ceiling:cap});
 const r=await measureNewLands('p7:fresh:p6-linear-01',{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true,structuralVerification:true,parent});
 assert.equal(r.authority,'none');assert.equal(r.delta,null);
 assert.equal(r.stats.work,parent.snapshot().work);assert.equal(r.stats.expansions,parent.snapshot().expansions);
 assert.ok(r.trials.some(t=>t.structuralBlocks));
 for(const t of r.trials){
  assert.ok(t.stats,'Every attempted trial must finalize its budget before returning');
  assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
  if(t.structuralVerification?.certificate)assert.equal(t.structuralVerification.status,'verified-detached-structural-city');
 }
 const verified=r.trials.filter(t=>t.structuralVerification?.status==='verified-detached-structural-city');
 assert.equal(verified.length,r.status==='verified-detached-structural-city'?1:0);
 if(verified.length){
  assert.equal(verified[0],r.trials.at(-1),'Stop only after the verified trial has finalized its accounting');
  assert.ok(verified[0].structuralVerification.certificate);
  assert.ok(Object.isFrozen(verified[0]));
  assert.ok(Object.isFrozen(r));
 }
});

test('Royal Treasury reserves final verification work within a single charged root',()=>{
 const cap={work:64000000,stateExpansions:262144};
 for(const requested of [8000000,16000000]){
  const parent=createLareBudget(cap,{ceiling:cap});
  const {trial,preparation,allocation:a}=createP7BoundaryTrialBudget(parent,requested,{physical:true});
  assert.equal(a.work,requested);assert.equal(a.verificationReserve,requested/4);
  preparation.spend(a.preparationWork);
  assert.throws(()=>preparation.spend(),LareBudgetExceeded);
  assert.equal(trial.snapshot().remainingWork,a.verificationReserve);
  trial.spend(a.verificationReserve);
  assert.equal(trial.snapshot().work,requested);assert.equal(parent.snapshot().work,requested);
  assert.throws(()=>trial.spend(),LareBudgetExceeded);
  const virtual=createP7BoundaryTrialBudget(parent,requested,{physical:false});
  assert.equal(virtual.allocation.work,4000000);assert.equal(virtual.allocation.verificationReserve,0);
 }
 const parent=createLareBudget({work:2000000,stateExpansions:100},{ceiling:cap});
 const {trial,preparation,allocation:a}=createP7BoundaryTrialBudget(parent,16000000,{physical:true});
 assert.equal(a.work,2000000);assert.equal(a.verificationReserve,500000);assert.equal(a.stateExpansions,100);
 preparation.spend(1500000);trial.spend(500000);assert.equal(parent.snapshot().remainingWork,0);
 assert.throws(()=>createP7BoundaryTrialBudget(parent,16000000,{physical:true}),LareBudgetExceeded);
 assert.throws(()=>createP7BoundaryTrialBudget(parent,32000000,{physical:true}),/Unsupported Treasury/);
});
test('Expanded Treasury allowances require complete detached fresh research',async()=>{
 await assert.rejects(measureNewLands('p7:fresh:p6-linear-01',{research:true,structuralTrialWork:8000000}),/Treasury requires complete fresh structural research/);
});

test('Approved district transport does not masquerade as a rigid geometry mutation',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 const h=p.city.buildings.find(q=>[1,3].includes(q.geometry.version)&&!q.geometry.courtyardAccess);
 assert.ok(h);
 const moved={...structuredClone(h),blockId:'successor',districtId:'successor-district'};
 assert.equal(verifyP7ReassignedRigidGeometry(h,moved,budget()),false);
 assert.equal(verifyP7ReassignedRigidGeometry(h,moved,budget(),{redistrict:true}),true);
 moved.geometry.regions[0].ring[0].x+=10;
 assert.equal(verifyP7ReassignedRigidGeometry(h,moved,budget(),{redistrict:true}),false);
 const custom={...structuredClone(h),customName:'changed'};
 assert.equal(verifyP7ReassignedRigidGeometry(h,custom,budget(),{redistrict:true}),false);
});

test('Terminal exception requires the original exact owner and physical road identity',async()=>{
 const {retainedTerminalFrontageMatches}=await import('../scripts/development/research/ares-p7-retained-terminal-storage.mjs');
 const road={id:'r',a:'a',b:'b',kind:'lane'},owner={id:'p',frontageRoadId:'r'};
 assert.equal(retainedTerminalFrontageMatches(owner,{...owner},road,{...road}),true);
 assert.equal(retainedTerminalFrontageMatches(owner,null,road,road),false);
 assert.equal(retainedTerminalFrontageMatches(owner,{...owner,frontageRoadId:'other'},road,road),false);
 assert.equal(retainedTerminalFrontageMatches(owner,{...owner,id:'new'},road,road),false);
 assert.equal(retainedTerminalFrontageMatches(owner,owner,road,{...road,b:'changed'}),false);
 assert.equal(retainedTerminalFrontageMatches(owner,owner,road,{...road,kind:'primary'}),false);
});
test('Terminal proof on actual geometry refuses new frontage, wrong road, or invalid route',()=>{
 const source={city:{nodes:[{id:'a',x:50,y:0},{id:'b',x:50,y:70},{id:'c',x:0,y:0},{id:'d',x:100,y:0},{id:'e',x:100,y:100},{id:'f',x:0,y:100}],roads:[{id:'r',a:'a',b:'b',kind:'lane'},...['c:a','a:d','d:e','e:f','f:c'].map((s,i)=>{const [a,b]=s.split(':');return {id:'per'+i,a,b,kind:'lane',boundary:true};})],blocks:[{id:'block',vertices:['c','a','d','e','f']}],properties:[{id:'p',blockId:'block',frontageRoadId:'r',boundary:[{x:65,y:20},{x:65,y:40},{x:85,y:40},{x:85,y:20}].reverse(),plotIds:[],buildingIds:[]}],plots:[],buildings:[]}};
 // Front edge aligned along the right side of the corridor, CCW interior.
 source.city.properties[0].boundary=[{x:65,y:40},{x:65,y:20},{x:85,y:20},{x:85,y:40}];
 const next=structuredClone(source);
 assert.equal(verifyP7RetainedTerminalFrontage(source,next,budget()),true);
 const other=structuredClone(source);other.city.properties[0].frontageRoadId='per1';
 assert.equal(verifyP7RetainedTerminalFrontage(other,next,budget()),false);
 next.city.properties[0].boundary[0].x=51;
 assert.equal(verifyP7RetainedTerminalFrontage(source,next,budget()),false);
});

test('Detached storage variant differs only at the approved retained-frontage checks',async()=>{
 const {readFileSync}=await import('node:fs');
 const original=readFileSync(new URL('../src/data/project-validation.js',import.meta.url),'utf8');
 const variant=readFileSync(new URL('../scripts/development/research/ares-p7-retained-terminal-storage.mjs',import.meta.url),'utf8');
 let normalized=variant.slice(225).replaceAll("from '../../../src/core/","from '../core/").replaceAll("from '../../../src/editor/","from '../editor/");
 assert.ok(normalized.includes("// A detached recovery may prove that existing frontage survived a road\n// becoming terminal. Ordinary persistence never supplies this source.\n// No new owner, street identity, or new frontage is admitted.\nexport function retainedTerminalFrontageMatches(record,original,road,originalRoad) {\n return !!original&&!!road&&!!originalRoad&&record.id===original.id&&\n  record.frontageRoadId===original.frontageRoadId&&record.frontageRoadId===road.id&&\n  originalRoad.id===road.id&&originalRoad.a===road.a&&originalRoad.b===road.b&&originalRoad.kind===road.kind;\n}\nexport function* iterateStoredProjectValidation(project,{retainedTerminalSource=null}={}) {\n"));
 normalized=normalized.replace("// A detached recovery may prove that existing frontage survived a road\n// becoming terminal. Ordinary persistence never supplies this source.\n// No new owner, street identity, or new frontage is admitted.\nexport function retainedTerminalFrontageMatches(record,original,road,originalRoad) {\n return !!original&&!!road&&!!originalRoad&&record.id===original.id&&\n  record.frontageRoadId===original.frontageRoadId&&record.frontageRoadId===road.id&&\n  originalRoad.id===road.id&&originalRoad.a===road.a&&originalRoad.b===road.b&&originalRoad.kind===road.kind;\n}\nexport function* iterateStoredProjectValidation(project,{retainedTerminalSource=null}={}) {\n","export function* iterateStoredProjectValidation(project) {\n");
 assert.ok(normalized.includes("  const original = retainedTerminalSource?.city;\n  const originalMaps = original && terminalIds.size ? Object.fromEntries(\n    ['roads','properties','plots','buildings'].map(c=>[c,indexedRecords(original[c], 'Retained terminal source '+c)])) : null;\n  const retained = (record,collection) => originalMaps &&\n    retainedTerminalFrontageMatches(record,originalMaps[collection].get(record.id),\n      maps.roads.get(record.frontageRoadId),originalMaps.roads.get(record.frontageRoadId));\n"));
 normalized=normalized.replace("  const original = retainedTerminalSource?.city;\n  const originalMaps = original && terminalIds.size ? Object.fromEntries(\n    ['roads','properties','plots','buildings'].map(c=>[c,indexedRecords(original[c], 'Retained terminal source '+c)])) : null;\n  const retained = (record,collection) => originalMaps &&\n    retainedTerminalFrontageMatches(record,originalMaps[collection].get(record.id),\n      maps.roads.get(record.frontageRoadId),originalMaps.roads.get(record.frontageRoadId));\n","");
 assert.ok(normalized.includes("if (terminalIds.has(property.frontageRoadId) && !retained(property,'properties'))"));
 normalized=normalized.replace("if (terminalIds.has(property.frontageRoadId) && !retained(property,'properties'))","if (terminalIds.has(property.frontageRoadId))");
 assert.ok(normalized.includes("      if (terminalIds.has(property.frontageRoadId) &&\n          (plot.frontageRoadId!==property.frontageRoadId||!retained(plot,'plots')||\n           originalMaps.plots.get(plot.id).propertyId!==property.id))\n        throw new Error('A terminal corridor cannot grant new plot frontage.');\n"));
 normalized=normalized.replace("      if (terminalIds.has(property.frontageRoadId) &&\n          (plot.frontageRoadId!==property.frontageRoadId||!retained(plot,'plots')||\n           originalMaps.plots.get(plot.id).propertyId!==property.id))\n        throw new Error('A terminal corridor cannot grant new plot frontage.');\n","");
 assert.ok(normalized.includes("if ((terminalIds.has(building.frontageRoadId)||terminalIds.has(property.frontageRoadId)) &&\n          (building.frontageRoadId!==property.frontageRoadId||!retained(building,'buildings')||\n           originalMaps.buildings.get(building.id).propertyId!==property.id))\n"));
 normalized=normalized.replace("if ((terminalIds.has(building.frontageRoadId)||terminalIds.has(property.frontageRoadId)) &&\n          (building.frontageRoadId!==property.frontageRoadId||!retained(building,'buildings')||\n           originalMaps.buildings.get(building.id).propertyId!==property.id))\n","if (terminalIds.has(building.frontageRoadId))\n");
 assert.equal(normalized,original,'Detached variant must retain all other production validation checks');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {verifyP7StoredStructuralProject,verifyP7StructuralCity} from '../scripts/development/research/ares-p7-structural-verification.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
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

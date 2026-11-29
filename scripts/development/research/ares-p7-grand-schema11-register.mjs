// Exact fresh-city Schema 11 tournament, five deterministic cases per file.
// No pass threshold: all refusals count, and only independent stored-city
// witnesses can score. No alternative frontage or new destructive authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {freshBoundaryRecipes} from './ares-p7-fresh-boundary-input.mjs';
import {qualifyGrandRecovery} from './ares-p7-grand-recovery.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
const limits={work:64000000,stateExpansions:262144};
export function registerGrandSchema11(morphology,part,{adaptiveFixed,coordinatedP5,sreDemolition,demolitionAdmission,p4Demolition,p4FaceAdmission,physicalDemolitionBridge}={}){
 assert.equal(adaptiveFixed,true,'Explicit Reunification rematch selection required.');
 assert.equal(coordinatedP5,true,'Explicit P5 arm selection required.');
 assert.equal(sreDemolition,true,'Explicit detached SRE demolition arm required.');
 assert.equal(demolitionAdmission,true,'Explicit corrected demolition admission rematch required.');
 assert.equal(p4Demolition,true,'Explicit P4 demolition rematch selection required.');
 assert.equal(p4FaceAdmission,true,'Explicit corrected P4 face admission rematch required.');
 assert.equal(physicalDemolitionBridge,true,'Explicit physical road demolition connection required.');
 const recipes=freshBoundaryRecipes();
 assert.equal(recipes.length,100);assert.equal(new Set(recipes.map(r=>r.id)).size,100);
 const rows=recipes.filter(r=>r.options.morphology===morphology).slice(part*5,(part+1)*5);
 assert.equal(rows.length,5);
 for(const row of rows)test('Schema 11 Royal Grand Tournament '+row.id,{timeout:240000},async()=>{
  const parent=createLareBudget(limits,{ceiling:limits});
  const r=await qualifyGrandRecovery(row.id,{research:true,schema11Tournament:true,adaptiveFixed,coordinatedP5,sreDemolition,p4Demolition,physicalDemolitionBridge,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,parent});
  assert.equal(r.id,row.id);assert.equal(r.authority,'none');assert.deepEqual(r.stats,parent.snapshot());
  assert.ok(r.stats.work<=limits.work&&r.stats.expansions<=limits.stateExpansions);
  for(const a of [r.strict,r.sre,r.adaptive,r.topology])if(a){assert.ok(a.stats.work<=8000000&&a.stats.expansions<=32768);}
  if(r.destructive){
   assert.ok(r.destructive.stats.work<=32000000&&r.destructive.stats.expansions<=131072);
   if(r.destructive.reason==='unsupported-or-unresolved-road-topology'){
    assert.equal(r.destructive.status,'refused');assert.equal(r.destructive.attempts.length,0);assert.equal(r.destructive.retired,null);
   }
   if(r.destructive.status==='verified')assert.ok(Object.isFrozen(r.destructive)&&Object.isFrozen(r.destructive.stats));
  }
  if(r.p4Destructive){
   assert.ok(r.p4Destructive.stats.work+(r.destructive?.stats.work??0)<=32000000);
   assert.ok(r.p4Destructive.stats.expansions+(r.destructive?.stats.expansions??0)<=131072);
   assert.ok(Object.isFrozen(r.p4Destructive)&&Object.isFrozen(r.p4Destructive.stats));
   if(r.p4Destructive.status==='refused')assert.equal(r.p4Destructive.retired,null);
   if(r.p4Destructive.reason==='adaptive-face-census-refused'){assert.equal(r.p4Destructive.status,'refused');assert.equal(r.p4Destructive.attempts.length,0);assert.equal(r.p4Destructive.eligible,null);assert.equal(r.p4Destructive.stage,'retirement-eligibility');}
  }
  if(r.status==='verified-detached-road-movement'){
   assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);
   assert.equal(r.counts.retired,r.delta.retired.length);
   if(r.counts.retired){const arm=r.destructive?.status==='verified'?r.destructive:r.p4Destructive;assert.ok(arm?.status==='verified'||arm?.status==='verified-detached-retirement');if(arm===r.destructive)assert.equal(arm.kind,'retirement');assert.ok(r.delta.retired.every(x=>['properties','plots','buildings'].includes(x.collection)));assert.equal(Object.values(arm.retired).reduce((a,b)=>a+b,0),r.counts.retired);}
   assert.ok(r.counts.modified>0);assert.ok(r.strict.status==='verified-detached-road-movement'||r.sre?.status==='verified'||r.adaptive?.status==='verified-detached-road-movement'||r.topology?.status==='verified-detached-road-movement'||r.destructive?.status==='verified'||r.p4Destructive?.status==='verified-detached-retirement');
   assert.equal(r.boundary,null);
  }else{assert.equal(r.status,'refused');assert.equal(r.landVerified,false);assert.equal(r.delta,null);assert.ok(r.reason);}
  const trials=r.boundary?.trials??[];
  for(const t of trials)if(t.roadDemolition){assert.equal(t.projection,'physical-perimeter');assert.equal(t.roadDemolition.status,'independently-verified-graph-only');assert.ok(t.roadDemolition.retired.length>0);assert.equal(new Set(t.roadDemolition.retired).size,t.roadDemolition.retired.length);assert.equal(t.virtualEdges??0,0);assert.notEqual(t.schema11Gate,'virtual-face-edges');}
  for(const t of trials)if(t.schema11Gate==='virtual-face-edges'){assert.ok(t.virtualEdges>0);assert.equal(t.landStatus,null);}
  console.log('P7_GRAND_SCHEMA11 '+JSON.stringify({id:r.id,source:r.source,morphology,group:r.group??null,offset:row.offset,status:r.status,reason:r.reason,landVerified:r.landVerified,counts:r.counts,strict:r.strict,sre:r.sre,adaptive:r.adaptive??null,topology:r.topology??null,destructive:r.destructive??null,p4Destructive:r.p4Destructive??null,boundary:r.boundary?{status:r.boundary.status,reason:r.boundary.reason,trials:trials.length,schemaBlocked:trials.filter(t=>t.schema11Gate==='virtual-face-edges').length,otherReasons:trials.filter(t=>!t.schema11Gate).map(t=>t.reason),physicalDemolition:trials.filter(t=>t.roadDemolition).map(t=>({roadDemolition:t.roadDemolition,reason:t.reason,landStatus:t.landStatus,landBlockers:t.landBlockers,retirement:t.retirement,adaptationRetry:t.adaptationRetry,storageGate:t.storageGate}))}:null,stats:r.stats,deltaHash:r.delta?createHash('sha256').update(JSON.stringify(r.delta)).digest('hex'):null}));
 });
}

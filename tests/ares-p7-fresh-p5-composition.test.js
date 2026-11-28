import test from 'node:test';
import assert from 'node:assert/strict';
import {observeP7FreshP5Composition} from '../scripts/development/research/ares-p7-fresh-p5-composition.mjs';
import {summarizeP7LandRefusal} from '../scripts/development/research/ares-p7-land-refusal-summary.mjs';
import {createSpatialPreservationBudget} from '../src/core/spatial-recovery-contract.js';
test('P7 fresh P5 topology search and audit hand exact roads to P6 under one root',async()=>{
 let reached=0,contacts=0;
 for(const id of ['t:t-linear-04','t:t-linear-08','t:t-radial-09','t:t-radial-01']){
  const r=await observeP7FreshP5Composition(id);
  assert.equal(r.authority,'none');assert.equal(r.landVerified,false);assert.equal(r.delta,null);
  assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);assert.ok(r.reason);
  if(r.bindingMatched){reached++;assert.equal(r.audit.status,'topology-final-verified');assert.equal(r.audit.sweptUnresolved,0);assert.ok(r.audit.fingerprint);assert.equal(r.stage,'land-reconstruction');contacts+=r.road.contacts;
   const used=r.road.constructionStats.work+r.audit.stats.work+(r.landStats?.work??0);
   assert.ok(r.stats.work>=used);
  }
  if(id==='t:t-radial-01'){assert.equal(r.bindingMatched,false);assert.equal(r.landStats,null);}
  console.log('P7_FRESH_P5 '+JSON.stringify(r));
 }
 assert.ok(reached>0,'No fresh P5 road candidate reached P6.');
 console.log('P7_FRESH_P5_SUMMARY '+JSON.stringify({reached,contacts}));
});
test('P7 P5 exhausted root cannot restart audit or land',async()=>{
 const r=await observeP7FreshP5Composition('t:t-linear-08',{work:10,stateExpansions:1});
 assert.equal(r.bindingMatched,false);assert.equal(r.landStats,null);assert.equal(r.delta,null);assert.ok(r.stats.work<=10);
});
test('P7 lineage refusal summary preserves same-boundary evidence without claiming identity',()=>{
 const b=createSpatialPreservationBudget();
 const r=summarizeP7LandRefusal({evidence:{issues:[{code:'lineage-unproven',message:'missing'}],added:[{}],removed:[{}],split:[],merged:[],ambiguous:[],unmatchedGeometry:{rows:[{oldId:'B-1',candidateKey:'cycle',oldArea:20,newArea:30,overlap:0,sameVertexSet:true,sameRoadSet:true,meanDisplacement:50,sharedVertices:['a','b','c'],sharedRoads:['1','2','3']}]},topologyIdentity:{status:'not-proven',reason:'not-isolated-one-to-one'}}},b);
 assert.equal(r.added,1);assert.equal(r.removed,1);assert.equal(r.matchedBoundaryPairs[0].overlap,0);assert.equal(r.topology,'not-proven');assert.ok(b.snapshot().work>0);
});

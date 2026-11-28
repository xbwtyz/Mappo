import test from 'node:test';
import assert from 'node:assert/strict';
import {observeP7LockedComposition} from '../scripts/development/research/ares-p6-locked-pipeline.mjs';
import {createSpatialPreservationBudget} from '../src/core/spatial-recovery-contract.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';

test('P7 shared root charges audit and land children and never resets capacity',()=>{
 const root=createSpatialPreservationBudget({work:12,stateExpansions:3});
 const child=()=>createLareBudget({work:10,stateExpansions:3},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
 const road=child(),land=child();
 road.spend(5);road.expand();land.spend(4);land.expand();
 assert.equal(root.snapshot().work,11);
 assert.equal(root.snapshot().expansions,2);
 assert.throws(()=>land.spend(2),LareBudgetExceeded);
 assert.equal(land.snapshot().work,5);
 land.expand();
 assert.throws(()=>road.expand(),LareBudgetExceeded);
 assert.deepEqual(root.snapshot(),{work:12,expansions:3,remainingWork:0,remainingExpansions:0});
 assert.throws(()=>child().spend(),LareBudgetExceeded);
});
test('P7 shared root independently replays archived road and reaches P6 binding',async()=>{
 const r=await observeP7LockedComposition('t:t-linear-08');
 assert.equal(r.authority,'none');assert.equal(r.landVerified,false);assert.equal(r.valid,false);
 assert.equal(r.construction,'archived-not-metered-as-search');
 assert.equal(r.roadAudit,'topology-final-verified');
 assert.ok(r.roadAuditWork>0);
 assert.ok(r.bindingMatched,JSON.stringify({status:r.status,reason:r.reason,stats:r.sharedStats}));
 assert.ok(['diagnostics-complete','pipeline-refused','work-limit'].includes(r.status));
 assert.ok(r.sharedStats.work>=r.roadAuditWork+r.bindingWork);
 assert.ok(r.sharedStats.work<=8000000&&r.sharedStats.expansions<=32768);
 if(r.pipeline){assert.equal(r.pipeline.authority,'none');assert.equal(r.sourceUnchanged,true);}
 console.log('P7_LOCKED_COMPOSITION '+JSON.stringify({status:r.status,roadAuditWork:r.roadAuditWork,bindingWork:r.bindingWork,assembly:r.pipeline?.assembly?.status??null,stats:r.sharedStats,authority:r.authority}));
});
test('P7 tiny root cannot bypass road audit or restart with a land allowance',async()=>{
 const r=await observeP7LockedComposition('t:t-linear-08',{work:10,stateExpansions:1});
 assert.equal(r.status,'road-replay-refused');assert.equal(r.reason,'work-limit');
 assert.equal(r.authority,'none');assert.equal(r.landVerified,false);assert.equal(r.pipeline,undefined);
 assert.ok(r.sharedStats.work<=10);assert.equal(r.sharedStats.work,r.roadAuditWork);
});
test('P7 archived road refusal remains refusal, no land attempt',async()=>{
 const r=await observeP7LockedComposition('t:t-radial-01');
 assert.equal(r.status,'road-refused');assert.equal(r.pipeline,undefined);
 assert.equal(r.landVerified,false);assert.equal(r.sharedStats.work,0);
});

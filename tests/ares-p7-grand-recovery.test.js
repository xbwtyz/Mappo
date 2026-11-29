import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyGrandRecovery} from '../scripts/development/research/ares-p7-grand-recovery.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
const limits={work:64000000,stateExpansions:262144};
for(const m of ['radial','organic','planned','linear'])test('Grand cumulative recovery preserves strict fallback '+m,{timeout:240000},async()=>{
 const id='p7:fresh:p6-'+m+'-01',input=materializeFreshBoundaryCase(id);
 const parent=createLareBudget(limits,{ceiling:limits});
 assert.equal((await qualifyGrandRecovery(id)).status,'permission-refused');
 const r=await qualifyGrandRecovery(id,{research:true,dependentDemolition:true,parent});
 assert.equal(r.source,input.source);assert.equal(r.authority,'none');assert.deepEqual(r.stats,parent.snapshot());
 assert.ok(r.stats.work<=limits.work&&r.stats.expansions<=limits.stateExpansions);
 assert.ok(r.strict.stats.work<=8000000&&r.strict.stats.expansions<=32768);
 if(r.status==='verified-detached-road-movement'){assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.boundary,null);}
 else{assert.equal(r.status,'refused');assert.equal(r.landVerified,false);assert.equal(r.delta,null);assert.ok(r.reason);assert.ok(r.boundary);}
 const {delta,...summary}=r;console.log('P7_GRAND_CUMULATIVE_RECOVERY '+JSON.stringify(summary));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {measureBoundaryAnchorRelaxation} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
const limits={work:64000000,stateExpansions:262144};
for(const m of ['radial','organic','planned','linear'])test('Grand Tournament cumulative road recovery '+m,{timeout:240000},async()=>{
 const id='p7:fresh:p6-'+m+'-01',before=materializeFreshBoundaryCase(id);
 const parent=createLareBudget(limits,{ceiling:limits});
 assert.equal((await measureBoundaryAnchorRelaxation(id,{research:true})).status,'permission-refused');
 const r=await measureBoundaryAnchorRelaxation(id,{research:true,relaxBoundaryAnchors:true,looseyGooseyMode:'combined',relaxAdditionalProtections:true,parent});
 assert.equal(r.source,before.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
 if(r.stats){assert.deepEqual(r.stats,parent.snapshot());assert.ok(r.stats.work<=limits.work&&r.stats.expansions<=limits.stateExpansions);}
 assert.ok(['measured','selection-unavailable','budget-refused','protected-movement-held','protected-change-held','unsupported-landscape'].includes(r.status));
 for(const t of r.trials){if(t.verifiedGraph){assert.equal(t.status,'verified-graph-only');assert.equal(t.components,1);assert.equal(t.conflicts,0);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}if(t.stats){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);}}
 if(r.status==='measured')assert.ok(r.stats.work>0);
 console.log('P7_GRAND_ROAD_BRIDGE '+JSON.stringify({id,source:r.source,status:r.status,reason:r.reason,trials:r.trials.map(t=>({strategy:t.strategy,status:t.status,reason:t.reason,verifiedGraph:t.verifiedGraph,conflicts:t.conflicts,components:t.components,stats:t.stats})),stats:r.stats}));
});

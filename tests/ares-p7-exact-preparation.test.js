import test from 'node:test';
import assert from 'node:assert/strict';
import {freshStageBudget,freshExactIntentPreparation} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryExpansion} from '../scripts/development/research/ares-p7-boundary-expansion.mjs';
const limits={work:64000000,stateExpansions:262144};
test('An operation preparation purpose is explicit, immutable, inherited, and isolated',()=>{
 const ordinary=freshStageBudget(limits),exact=freshStageBudget(limits,null,{exactIntentPreparation:true});
 assert.equal(freshExactIntentPreparation(ordinary),false);assert.equal(freshExactIntentPreparation(exact),true);
 assert.equal(freshStageBudget(limits,exact),exact);assert.equal(freshExactIntentPreparation(exact),true);
 assert.throws(()=>freshStageBudget(limits,ordinary,{exactIntentPreparation:true}),/active fresh session purpose/);
 assert.throws(()=>freshStageBudget(limits,null,{exactIntentPreparation:'yes'}),/Invalid fresh preparation/);
 assert.equal(freshExactIntentPreparation(freshStageBudget(limits)),false);
});
test('Exact expansion preserves real proposals while unrequested fractional diagnostics stay explicitly unmeasured',async()=>{
 const id='p7:fresh:p6-linear-01';
 const full=await measureBoundaryExpansion(id,{research:true,parent:freshStageBudget(limits)});
 const exact=await measureBoundaryExpansion(id,{research:true,parent:freshStageBudget(limits,null,{exactIntentPreparation:true})});
 assert.equal(full.status,'measured');assert.equal(exact.status,'measured');assert.equal(exact.source,full.source);
 assert.deepEqual(exact.exact,full.exact);
 const geometry=r=>r.proposals.map(p=>Object.fromEntries(['strategy','status','outline','remainingEscape','oldOutlineContained','perimeterRoadsOffNewOutline','graphValid','conflicts','reason'].map(k=>[k,p[k]])));
 assert.deepEqual(geometry(exact),geometry(full));
 assert.deepEqual(exact.prior,{status:'not-requested',reason:'exact-intent-preparation',fraction:null,geometryFraction:null});
 assert.ok(Number.isFinite(full.prior.fraction)&&Number.isFinite(full.prior.geometryFraction));
 assert.ok(exact.stats.work<full.stats.work,'Removing unused diagnostic work should reduce preparation expenditure');
});

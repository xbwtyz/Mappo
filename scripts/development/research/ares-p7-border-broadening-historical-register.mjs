import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {measureHistoricalEnvelope,recordHistoricalBudgetRefusal} from './ares-p7-border-broadening-historical.mjs';
export function registerHistoricalEnvelope(m,{expectedCases,expectedHistorical}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases,'Frozen cohort count changed');
 assert.equal(new Set(ids).size,expectedCases,'Duplicate cohort IDs');
 const completed=new Map();
 test.after(()=>{
  assert.equal(completed.size,expectedCases,'Incomplete historical replay cohort');
  assert.equal([...completed.values()].filter(r=>r.trials.length>0).length,expectedHistorical,'Historical positive cohort not fully attempted');
 });
 if(m==='radial')test('BB05B detached authority controls',async()=>{
  const complete={mode:'retain-all',status:'graph-and-envelope-only',reason:null,fingerprint:'verified'};
  const pending={mode:'selective',status:'refused',reason:null};
  const interrupted={status:'refused',reason:null,projections:[complete,pending]};
  const completedBefore=structuredClone(complete);
  recordHistoricalBudgetRefusal(interrupted,new LareBudgetExceeded('work'));
  assert.deepEqual(complete,completedBefore);
  assert.equal(interrupted.reason,'budget-exhausted:work');
  assert.deepEqual(pending,{mode:'selective',status:'refused',reason:'budget-exhausted:work',budgetInterrupted:true});
  const refused={mode:'retain-all',status:'refused',reason:'containment-refused'};
  recordHistoricalBudgetRefusal({projections:[refused]},new LareBudgetExceeded('expansions'));
  assert.equal(refused.reason,'containment-refused');
  assert.throws(()=>recordHistoricalBudgetRefusal(interrupted,new Error('unexpected')),/unexpected/);
  assert.equal((await measureHistoricalEnvelope(ids[0])).status,'permission-refused');
  await assert.rejects(measureHistoricalEnvelope('arbitrary',{research:true}),/Frozen/);
 });
 for(const id of ids)test('BB05B historical graph replay '+id,{timeout:240000},async()=>{
  const r=await measureHistoricalEnvelope(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   assert.match(t.historicalFingerprint,/^[a-f0-9]{64}$/);
   if(t.status==='measured'){assert.ok(t.historicalVerified);assert.deepEqual(t.projections.map(q=>q.mode),['retain-all','selective']);}
   else assert.ok(t.reason);
   for(const q of t.projections){if(q.status==='graph-and-envelope-only'){assert.ok(q.graphValid);assert.equal(q.components,1);assert.equal(q.conflicts,0);assert.ok(q.addedAreaRatio>=-1e-6);assert.equal(q.frontageReferencesPreserved,q.missingFrontageIds.length===0);}else {assert.ok(q.reason);if(q.budgetInterrupted)assert.equal(q.reason,t.reason);}}
  }
  assert.equal(r.id,id);assert.ok(!completed.has(id));completed.set(id,r);
  console.log('P7_HISTORICAL_ENVELOPE '+JSON.stringify(r));
 });
}

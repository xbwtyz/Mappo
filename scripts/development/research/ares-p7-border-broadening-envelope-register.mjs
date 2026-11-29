import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {measureAdaptiveEnvelope,measureAdaptiveOutline} from './ares-p7-border-broadening-envelope.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerAdaptiveEnvelope(m){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 if(m==='radial')test('BB03 virtual envelope contains complete segments, not just endpoints',async()=>{
  assert.equal((await measureAdaptiveEnvelope(ids[0])).status,'permission-refused');
  await assert.rejects(measureAdaptiveEnvelope('arbitrary',{research:true}),/Frozen/);
  const ring=[{x:0,y:0},{x:300,y:0},{x:300,y:300},{x:200,y:300},{x:200,y:100},{x:100,y:100},{x:100,y:300},{x:0,y:300}];
  const a={x:50,y:250},z={x:250,y:250};
  assert.equal(fixedOutlineSegment(a,z,ring,createLareBudget()),false);
  const t=measureAdaptiveOutline(ring,[[a,z]],[a,z],'convex',createLareBudget());
  assert.equal(t.status,'outline-feasible-only');assert.ok(t.originalContained&&t.contained);assert.ok(t.areaAfter>=t.areaBefore);
 });
 for(const id of ids)test('BB03 independent adaptive envelope '+id,{timeout:240000},async()=>{
  const r=await measureAdaptiveEnvelope(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured')assert.deepEqual(r.trials.map(t=>t.strategy),['local','convex','reclaimed']);
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='outline-feasible-only'){assert.ok(t.originalContained&&t.contained&&t.connected&&t.exactIntent&&t.frontageReferencesPreserved);assert.equal(t.outsideAfter,0);assert.ok(t.areaAfter>=t.areaBefore-1e-6);assert.equal(t.virtualEdges.length,t.outline.length);assert.match(t.physicalFingerprint,/^[a-f0-9]{64}$/);}
   else assert.ok(t.reason);
  }
  const positives=r.trials.filter(t=>t.status==='outline-feasible-only');assert.ok(new Set(positives.map(t=>t.physicalFingerprint)).size<=1);
  console.log('P7_ADAPTIVE_ENVELOPE '+JSON.stringify(r));
 });
}

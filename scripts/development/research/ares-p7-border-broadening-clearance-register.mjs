import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {measureEnvelopeClearance,strokeFits,strokeSupport,boundingRectangle} from './ares-p7-border-broadening-clearance.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerEnvelopeClearance(m){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 if(m==='radial')test('BB04 stroke and round-cap negative controls',async()=>{
  assert.equal((await measureEnvelopeClearance(ids[0])).status,'permission-refused');
  await assert.rejects(measureEnvelopeClearance('arbitrary',{research:true}),/Frozen/);
  const ring=[{x:0,y:0},{x:300,y:0},{x:300,y:300},{x:0,y:300}],a={x:1,y:100},z={x:200,y:100};
  assert.ok(fixedOutlineSegment(a,z,ring,createLareBudget()));
  assert.equal(strokeFits(a,z,5,ring,createLareBudget()),false);
  const expanded=boundingRectangle([...ring,...strokeSupport(a,z,5)],createLareBudget());
  assert.ok(strokeFits(a,z,5,expanded,createLareBudget()));
  const notch=[{x:0,y:0},{x:300,y:0},{x:300,y:300},{x:200,y:300},{x:200,y:100},{x:100,y:100},{x:100,y:300},{x:0,y:300}];
  assert.equal(strokeFits({x:50,y:95},{x:250,y:95},6,notch,createLareBudget()),false);
 });
 for(const id of ids)test('BB04 envelope clearance '+id,{timeout:240000},async()=>{
  const r=await measureEnvelopeClearance(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured'){assert.deepEqual(r.trials.map(t=>t.strategy),['previous-centerline','stroke-hull','stroke-rectangle']);assert.ok(r.inventory.connected);}
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='clearance-feasible-only'){assert.ok(t.originalContained);assert.deepEqual(t.centerlineEscapes,[]);assert.deepEqual(t.strokeEscapes,[]);assert.deepEqual(t.footprintEscapes,[]);assert.equal(t.physicalFingerprint,r.inventory.physicalFingerprint);}
   else assert.ok(t.reason);
  }
  console.log('P7_ENVELOPE_CLEARANCE '+JSON.stringify(r));
 });
}

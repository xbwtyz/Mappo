import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureAdaptiveRoadRepair} from './ares-p7-border-broadening-road-repair.mjs';
export function registerAdaptiveRoadRepair(m){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 if(m==='radial')test('BB05 detached authority controls',async()=>{
  assert.equal((await measureAdaptiveRoadRepair(ids[0])).status,'permission-refused');
  await assert.rejects(measureAdaptiveRoadRepair('arbitrary',{research:true}),/Frozen/);
 });
 for(const id of ids)test('BB05 bounded physical obstruction repair '+id,{timeout:240000},async()=>{
  const r=await measureAdaptiveRoadRepair(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured')assert.deepEqual(r.trials.map(t=>t.mode),['remove-only','remove-and-reconnect']);
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);assert.ok(t.graphTrials<=24&&t.removed.length<=16&&t.links.length<=8);
   assert.ok(t.removed.every(id=>r.diagnostic.eligible.includes(id)));
   if(t.status==='measured'){assert.equal(t.components,1);assert.ok(t.conflicts<=t.initialConflicts);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);if(t.verifiedGraph)assert.equal(t.conflicts,0);if(r.inventory.graphOnly)assert.ok(t.verifiedGraph);}
   else assert.ok(t.reason);
  }
  console.log('P7_ADAPTIVE_ROAD_REPAIR '+JSON.stringify(r));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
// Minimal milestone assembly pilot, not a fresh tournament or qualification score.
export function registerWholeLandPilot(m,ids){
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-optimized-frontage-46233632223-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'c91d1483ed11cd3f4d0f08a808504ec9529949c2');assert.equal(ev.completenessJob,141255034520);
 for(const id of ids)test('Whole land milestone assembly '+id,{timeout:240000},async()=>{
  const old=ev.rows.find(r=>r.id===id);assert.ok(old);
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true});
  assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  let reached=0;
  for(const t of r.trials){
   const p=old.trials.find(q=>q.strategy===t.strategy&&q.axis===t.axis&&q.projection===t.projection);assert.ok(p);
   if(t.physicalFingerprint)assert.equal(t.physicalFingerprint,p.physicalFingerprint);
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   const c=t.combinedFrontage;
   if(c?.completeCandidate){
    reached++;assert.equal(c.completeCandidate.authority,'none');assert.equal(c.completeCandidate.landVerified,false);
    assert.ok(['assembly-refused','land-refused','budget-refused','complete-detached-land-witness'].includes(c.completeCandidate.status));
    assert.deepEqual(c.selected,p.combinedFrontage.selected);
    assert.deepEqual(c.qualifiedLocalOwners,p.combinedFrontage.qualifiedLocalOwners);
   }
  }
  // Each selected pilot has a completed U4-D1 trial. Require actual
  // assembly observation, not simply a green test of an earlier refusal.
  assert.ok(reached>0,'Assembly milestone not reached');
  console.log('P7_WHOLE_LAND_PILOT '+JSON.stringify({id:r.id,source:r.source,authority:r.authority,delta:r.delta,status:r.status,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,combinedStatus:t.combinedFrontage?.status,completeCandidate:t.combinedFrontage?.completeCandidate}))}));
 });
}

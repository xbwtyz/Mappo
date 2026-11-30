import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7EfficientMovement,qualifyP7EfficientAdjustedControl,qualifyP7SmallAdjustedControl,qualifyP7CombinedMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
test('P7 efficient strict land preserves independently verified adaptive control and exact delta',async()=>{
 const old=await qualifyP7SmallAdjustedControl(),next=await qualifyP7EfficientAdjustedControl();
 assert.equal(old.status,'verified-detached-road-movement');assert.equal(next.status,old.status,JSON.stringify(next));
 assert.deepEqual(next.delta,old.delta);assert.deepEqual(next.counts,old.counts);
 assert.equal(next.audit.fingerprint,old.audit.fingerprint);assert.ok(next.stats.work<old.stats.work);
 assert.ok(!next.landProfile.stages.some(s=>s.name==='same-frontage-access-observation'||s.name==='alternative-frontage-observation'));
 assert.ok(next.landProfile.stages.some(s=>s.name==='relocated-access-observation'));
 console.log('P7_EFFICIENT_SMALL '+JSON.stringify({before:old.stats,after:next.stats,counts:next.counts,neighbors:next.road.neighbors,stages:next.landProfile.stages}));
});
test('P7 matched strict optimization on four difficult pilots retains full independent gate',async()=>{
 for(const id of P7_ADJUSTED_CONTROLS){
  const old=await qualifyP7CombinedMovement(id),next=await qualifyP7EfficientMovement(id);
  assert.equal(next.authority,'none');assert.ok(next.stats.work<=8000000&&next.stats.expansions<=32768);
  assert.equal(next.road.status,old.road.status);assert.equal(next.audit?.fingerprint,old.audit?.fingerprint);
  if(next.status==='refused'){assert.equal(next.delta,null);assert.equal(next.landVerified,false);}
  else {assert.equal(next.stage,'complete');assert.ok(next.delta);assert.equal(next.landVerified,true);assert.equal(next.counts.added,0);assert.equal(next.counts.retired,0);}
  if(old.status==='verified-detached-road-movement')assert.equal(next.status,old.status);
  console.log('P7_EFFICIENT_PILOT '+JSON.stringify({id,before:{stage:old.stage,reason:old.reason,status:old.status,stats:old.stats,profile:old.landProfile},after:{stage:next.stage,reason:next.reason,status:next.status,stats:next.stats,profile:next.landProfile,counts:next.counts}}));
 }
});
test('P7 strict optimization refuses alternative-frontage arm rather than skip its evidence',async()=>{
 await assert.rejects(qualifyP7EfficientMovement('p7:frontage:p6-planned-19'),/Strict optimization/);
});

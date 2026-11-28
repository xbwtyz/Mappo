import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7ScheduledMovement,qualifyP7TargetedMovement,qualifyP7EfficientAdjustedControl} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
function inspect(r){
 assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
 assert.equal(r.stats.work,(r.searchStats?.work??0)+(r.scheduling?.work??0)+r.attempts.reduce((n,a)=>n+a.stats.work,0));
 assert.equal(r.stats.expansions,(r.searchStats?.expansions??0)+(r.scheduling?.expansions??0)+r.attempts.reduce((n,a)=>n+a.stats.expansions,0));
 if(r.scheduling?.ranked.length&&r.attempts.length)assert.equal(r.attempts[0].proposalAttempt,r.scheduling.ranked[0].attempt);
 if(r.scheduling?.retry&&!r.scheduling.retry.attempted)assert.equal(r.attempts.length,1);
 if(r.status==='verified-detached-road-movement'){assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
 else {assert.equal(r.delta,null);assert.equal(r.landVerified,false);}
}
test('P7 scheduled control retains direct preference, exact verified delta and adaptive control',async()=>{
 const r=await qualifyP7ScheduledMovement(P7_SMALL_CONTROL),old=await qualifyP7TargetedMovement(P7_SMALL_CONTROL);inspect(r);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.deepEqual(r.delta,old.delta);
 assert.equal(r.attempts.length,1);assert.equal(r.scheduling.ranked[0].attempt,0);
 const adaptive=await qualifyP7EfficientAdjustedControl();
 assert.equal(adaptive.status,'verified-detached-road-movement');assert.ok(adaptive.road.neighbors>=2);
 console.log('P7_SCHEDULE_SMALL '+JSON.stringify({...r,delta:'verified-delta'}));
});
test('P7 U8 combined nondestructive pilots prioritize preservation and avoid underfunded retries',async()=>{
 let skipped=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7ScheduledMovement(id);inspect(r);
  if(r.scheduling?.retry&&!r.scheduling.retry.attempted)skipped++;
  console.log('P7_SCHEDULE_PILOT '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(skipped>0,'Actual scheduling must avoid at least one underfunded retry.');
});
test('P7 scheduled root exhaustion remains a refusal',async()=>{
 const r=await qualifyP7ScheduledMovement(P7_SMALL_CONTROL,{work:10,stateExpansions:1});inspect(r);
 assert.equal(r.status,'refused');assert.equal(r.attempts.length,0);
});

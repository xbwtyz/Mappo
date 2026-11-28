import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7SmallAdjustedControl,qualifyP7CombinedMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
test('P7 complete city with actual independently audited neighbor adjustments',async()=>{
 const r=await qualifyP7SmallAdjustedControl();
 console.log('P7_SMALL_ADJUSTED '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 assert.equal(r.control,'deliberate-neighbor-adjustment');
 assert.ok(r.road?.neighbors>=2,JSON.stringify(r));
 assert.equal(r.audit?.status,'geometry-verified');assert.equal(r.audit?.sweptUnresolved,0);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));
 assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);
 assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);
 assert.ok(r.delta.modified.filter(x=>x.ref.collection==='nodes').length>r.road.neighbors);
 assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
});
test('P7 topology continuity and capacity feedback combine under the same root',async()=>{
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7CombinedMovement(id);
  assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
  if(r.status==='verified-detached-road-movement'){assert.equal(r.landVerified,true);assert.equal(r.stage,'complete');assert.ok(r.delta);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
  else{assert.equal(r.status,'refused');assert.equal(r.landVerified,false);assert.equal(r.delta,null);}
  if(r.landProfile){assert.ok(r.landProfile.stages.length);assert.ok(r.landProfile.stages.reduce((n,s)=>n+s.work,0)<=r.landStats.work);}
  console.log('P7_COMBINED '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
});

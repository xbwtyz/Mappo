import test from 'node:test';
import assert from 'node:assert/strict';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {qualifyP7TopologyAwareMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
test('P7 topology continuity preserves the actual end-to-end small control',async()=>{
 const r=await qualifyP7TopologyAwareMovement(P7_SMALL_CONTROL);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.equal(r.landVerified,true);
 assert.equal(r.topologyContinuity.complete,true);assert.equal(r.counts.retired,0);assert.equal(r.counts.added,0);
 console.log('P7_TOPOLOGY_SMALL '+JSON.stringify({...r,delta:'verified-delta'}));
});
test('P7 same directed road boundaries retain identities across disjoint footprints',async()=>{
 let retained=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7TopologyAwareMovement(id);
  assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
  if(r.topologyContinuity?.complete)retained+=r.topologyContinuity.retainedWithoutOverlap.length;
  if(r.status==='verified-detached-road-movement'){assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
  else{assert.equal(r.status,'refused');assert.equal(r.delta,null);assert.equal(r.landVerified,false);}
  console.log('P7_TOPOLOGY_AWARE '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(retained>=4,'Previously observed four disjoint same-boundary linear blocks must retain identity in detached pipeline.');
});

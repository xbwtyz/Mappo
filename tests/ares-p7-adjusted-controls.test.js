import test from 'node:test';
import assert from 'node:assert/strict';
import {P7_ADJUSTED_CONTROLS,p7TournamentLock} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {qualifyP7FreshP4Movement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';

test('P7 actual adjusted roads reach P6 on known geometry-positive controls',async()=>{
 let reached=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const lock=p7TournamentLock(id);assert.equal(lock.control,true);
  const r=await qualifyP7FreshP4Movement(id);
  assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
  if(r.road?.neighbors>0&&r.audit?.status==='geometry-verified'&&r.landStats){
   reached++;assert.equal(r.audit.sweptUnresolved,0);assert.ok(r.audit.fingerprint);
   assert.equal(r.road.status,'geometry-recovered');
  }
  if(r.status==='refused'){assert.equal(r.delta,null);assert.equal(r.landVerified,false);}
  else{assert.equal(r.stage,'complete');assert.ok(r.delta);assert.equal(r.landVerified,true);}
  console.log('P7_ADJUSTED_CONTROL '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(reached>0,'No freshly adjusted road reached P6; do not claim adjustment composition.');
});
test('P7 land child advertises actual remaining operation capacity',async()=>{
 const r=await qualifyP7FreshP4Movement('p7:strict:p6-planned-08');
 assert.ok(r.landStats&&r.auditStats&&r.searchStats);
 const prior=r.searchStats.work+r.auditStats.work;
 assert.ok(r.landStats.work+r.landStats.remainingWork<=8000000-prior);
 assert.ok(r.landStats.expansions+r.landStats.remainingExpansions<=32768-r.searchStats.expansions-r.auditStats.expansions);
 assert.ok(r.stats.work<=8000000);
 if(r.status==='refused')assert.equal(r.delta,null);
 console.log('P7_RESERVE_CORRECTION '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
});

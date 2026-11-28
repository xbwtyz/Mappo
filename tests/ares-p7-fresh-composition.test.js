import test from 'node:test';
import assert from 'node:assert/strict';
import {p7TournamentLock,materializeP7TournamentCase} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {qualifyP7FreshP4Movement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
test('P7 frozen fresh-source recipes retain exact intent and no scaling or destruction',()=>{
 const a=materializeP7TournamentCase('p7:strict:p6-planned-19'),b=materializeP7TournamentCase('p7:frontage:p6-planned-19');
 assert.equal(aresReplayJson(a.project),aresReplayJson(b.project));
 assert.deepEqual(a.context.operation.editedRefs,b.context.operation.editedRefs);
 assert.deepEqual(a.context.operation.geometry,b.context.operation.geometry);
 assert.equal(a.context.operation.permissions.alternativeFrontage,false);assert.equal(b.context.operation.permissions.alternativeFrontage,true);
 for(const f of [a,b])for(const k of ['uniformScaling','destruction','regeneration'])assert.equal(f.context.operation.permissions[k],false);
 assert.throws(()=>p7TournamentLock('p7:strict:forged'));
 assert.throws(()=>p7TournamentLock({id:'p7:strict:p6-planned-19'}));
});
test('P7 fresh P4 to P6 pilot on frozen tournament cases',async()=>{
 let reached=0;
 for(const id of ['p7:strict:p6-planned-19','p7:strict:p6-planned-08','p7:strict:p6-linear-09','p7:strict:p6-linear-01']){
  const r=await qualifyP7FreshP4Movement(id);
  assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
  assert.ok(r.stats.work>0&&r.searchStats);
  const stages=[r.searchStats,r.auditStats,r.landStats].filter(Boolean);
  assert.ok(stages.reduce((n,s)=>n+s.work,0)<=r.stats.work);
  assert.ok(stages.reduce((n,s)=>n+s.expansions,0)<=r.stats.expansions);
  if(['land-reconstruction','independent-verification','complete'].includes(r.stage)){
   reached++;assert.equal(r.audit.status,'geometry-verified');assert.equal(r.audit.sweptUnresolved,0);assert.ok(r.audit.fingerprint);assert.ok(r.landStats);
  }
  if(r.status==='verified-detached-road-movement'){assert.equal(r.stage,'complete');assert.ok(r.delta);assert.equal(r.landVerified,true);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
  else{assert.equal(r.status,'refused');assert.ok(r.reason);assert.equal(r.landVerified,false);assert.equal(r.delta,null);}
  console.log('P7_FRESH_COMPOSITION '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(reached>0,'No fresh independently audited road reached P6; investigate before qualifying U3.');
});
test('P7 tiny shared root refuses before land without reset',async()=>{
 const r=await qualifyP7FreshP4Movement('p7:strict:p6-planned-19',{work:10,stateExpansions:1});
 assert.equal(r.status,'refused');assert.equal(r.stage,'road-search');assert.equal(r.delta,null);assert.equal(r.landStats,null);assert.ok(r.stats.work<=10);
});

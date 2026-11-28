import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7NegotiatedMovement} from '../scripts/development/research/ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
function inspect(r){
 assert.equal(r.authority,'none');assert.ok(r.stats.work<=8000000&&r.stats.expansions<=32768);
 assert.ok(r.retained.length<=2&&r.attempts.length<=r.retained.length);
 assert.ok((r.roadSearch?.attempts??0)<=256);
 const work=(r.searchStats?.work??0)+r.attempts.reduce((n,x)=>n+x.stats.work,0);
 const expansions=(r.searchStats?.expansions??0)+r.attempts.reduce((n,x)=>n+x.stats.expansions,0);
 assert.equal(r.stats.work,work);assert.equal(r.stats.expansions,expansions);
 if(r.status==='verified-detached-road-movement'){assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);assert.equal(r.counts.retired,0);}
 else {assert.equal(r.delta,null);assert.equal(r.landVerified,false);}
 for(const a of r.attempts){assert.equal(a.authority,'none');assert.equal(a.searchStats,null);assert.ok(!Object.hasOwn(a,'delta'));}
}
test('P7 negotiated small control verifies without unnecessary second land trial',async()=>{
 const r=await qualifyP7NegotiatedMovement(P7_SMALL_CONTROL);inspect(r);
 assert.equal(r.status,'verified-detached-road-movement',JSON.stringify(r));assert.equal(r.retained[0].neighbors,0);
 assert.equal(r.attempts.length,1);assert.equal(r.attempts[0].road.neighbors,0);
 console.log('P7_NEGOTIATED_SMALL '+JSON.stringify({...r,delta:'verified-delta'}));
});
test('P7 retains distinct road alternatives and attempts another on land refusal under one budget',async()=>{
 let retries=0;
 for(const id of P7_ADJUSTED_CONTROLS){
  const r=await qualifyP7NegotiatedMovement(id);inspect(r);
  if(r.attempts.length===2){
   retries++;
   assert.equal(r.attempts[0].status,'refused');
   assert.ok(r.retained[0].attempt<r.retained[1].attempt);
   if(r.attempts.every(a=>a.audit?.fingerprint))assert.notEqual(r.attempts[0].audit.fingerprint,r.attempts[1].audit.fingerprint);
  }
  console.log('P7_NEGOTIATED_PILOT '+JSON.stringify({...r,delta:r.delta?'verified-delta':null}));
 }
 assert.ok(retries>0,'At least one genuine retry must occur.');
});
test('P7 negotiation refuses exhausted budget and unapproved concession arm',async()=>{
 const r=await qualifyP7NegotiatedMovement(P7_SMALL_CONTROL,{work:10,stateExpansions:1});
 inspect(r);assert.equal(r.status,'refused');assert.equal(r.attempts.length,0);
 await assert.rejects(qualifyP7NegotiatedMovement('p7:frontage:p6-planned-19'),/Strict negotiation/);
});

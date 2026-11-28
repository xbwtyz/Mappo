import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
import {qualifyP7BudgetTournament} from './ares-p7-fresh-p4-composition.mjs';
export function registerBudgetTournament(multiplier){
 if(multiplier===1)test('Budget tournament requires permission and rejects unsupported levels',async()=>{
  await assert.rejects(qualifyP7BudgetTournament(P7_ADJUSTED_CONTROLS[0],{destruction:true,multiplier:3}),/Unsupported/);
  const r=await qualifyP7BudgetTournament(P7_ADJUSTED_CONTROLS[0],{multiplier:8});
  assert.equal(r.stage,'permission');assert.equal(r.delta,null);assert.equal(r.attempts.length,0);
 });
 for(const id of P7_ADJUSTED_CONTROLS)test('P7 budget '+multiplier+'x '+id,{timeout:240000},()=>{
  const path=fileURLToPath(new URL('./ares-p7-budget-tournament.mjs',import.meta.url));
  const r=JSON.parse(execFileSync(process.execPath,[path,id,String(multiplier)],{encoding:'utf8',timeout:220000,maxBuffer:4000000}));
  assert.equal(r.id,id);assert.equal(r.multiplier,multiplier);assert.equal(r.authority,'none');
  assert.equal(r.stats.work+r.stats.remainingWork,32000000*multiplier);
  assert.equal(r.stats.expansions+r.stats.remainingExpansions,131072*multiplier);
  assert.ok(r.stats.remainingWork>=0&&r.stats.remainingExpansions>=0);
  assert.ok(r.elapsedMs>0&&r.peakRssKiB>0);
  assert.ok(r.attempts.length<=4);
  for(const a of r.attempts){
   const cap=(a.tier==='building'?3000000:a.tier==='property'?5000000:8000000)*multiplier;
   assert.ok(a.allocation<=cap&&a.stats.work<=a.allocation&&a.stats.expansions<=32768*multiplier);
   assert.ok(a.refs.filter(x=>x.collection==='properties').length<=16);
   assert.equal(new Set(a.refs.map(x=>x.collection+':'+x.id)).size,a.refs.length);
  }
  if(r.status==='verified-detached-retirement'){
   assert.equal(r.landVerified,true);assert.equal(r.stage,'complete');
   assert.equal(r.road.audit.status,'geometry-verified');assert.equal(r.road.audit.sweptUnresolved,0);
   assert.equal(r.delta.added,0);assert.deepEqual(r.delta.retired,r.ledger.retired);
   assert.deepEqual(r.delta.retired.map(x=>x.collection+':'+x.id).sort(),r.attempts.at(-1).refs.map(x=>x.collection+':'+x.id).sort());
   assert.ok(r.delta.retired.every(x=>['properties','plots','buildings'].includes(x.collection)));
  }else if(r.status==='verified-detached-road-movement'){
   assert.equal(r.landVerified,true);assert.equal(r.delta.retired.length,0);assert.equal(r.attempts.length,0);
  }else{
   assert.equal(r.status,'refused');assert.equal(r.landVerified,false);assert.equal(r.delta,null);assert.equal(r.ledger,null);
  }
  if(multiplier===1&&id===P7_ADJUSTED_CONTROLS[0])assert.equal(r.status,'verified-detached-retirement');
  console.log('P7_BUDGET_TOURNAMENT '+JSON.stringify({id,multiplier,status:r.status,reason:r.reason,stage:r.stage,counts:r.counts,ledger:r.ledger,road:r.road,stats:r.stats,elapsedMs:r.elapsedMs,peakRssKiB:r.peakRssKiB,node:r.node,platform:r.platform,attempts:r.attempts.map(a=>({tier:a.tier,reason:a.reason,allocation:a.allocation,stats:a.stats,properties:a.refs.filter(x=>x.collection==='properties').length,unresolved:a.feedback?.unresolved?.length??null,collectiveStage:a.feedback?.collectiveStage??null}))}));
 });
}

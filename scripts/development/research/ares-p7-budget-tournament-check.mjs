import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
import {qualifyP7BudgetTournament,qualifyP7ClearanceTournament} from './ares-p7-fresh-p4-composition.mjs';
export function registerBudgetTournament(multiplier,depth=null){
 if(multiplier===1)test('Budget tournament requires permission and rejects unsupported levels',async()=>{
  await assert.rejects(qualifyP7BudgetTournament(P7_ADJUSTED_CONTROLS[0],{destruction:true,multiplier:3}),/Unsupported/);
  const r=await qualifyP7BudgetTournament(P7_ADJUSTED_CONTROLS[0],{multiplier:8});
  assert.equal(r.stage,'permission');assert.equal(r.delta,null);assert.equal(r.attempts.length,0);
 });
 if(depth===16)test('Clearance tournament requires permission and fixed case/depth',async()=>{
  await assert.rejects(qualifyP7ClearanceTournament(P7_ADJUSTED_CONTROLS[0],{destruction:true,depth:49}),/Unsupported/);
  await assert.rejects(qualifyP7ClearanceTournament('arbitrary',{destruction:true,depth:48}),/Unsupported/);
  const r=await qualifyP7ClearanceTournament(P7_ADJUSTED_CONTROLS[0],{depth:48});
  assert.equal(r.stage,'permission');assert.equal(r.delta,null);assert.equal(r.attempts.length,0);
 });
 if(depth===50)test('Final Conquest deeper clearance stays exclusive to linear and explicitly permission-gated',async()=>{
  for(const id of P7_ADJUSTED_CONTROLS.filter((_,i)=>i!==2))
   await assert.rejects(qualifyP7ClearanceTournament(id,{destruction:true,depth:50}),/Unsupported/);
  await assert.rejects(qualifyP7ClearanceTournament(P7_ADJUSTED_CONTROLS[2],{destruction:true,depth:56}),/Unsupported/);
  const r=await qualifyP7ClearanceTournament(P7_ADJUSTED_CONTROLS[2],{depth:54});
  assert.equal(r.stage,'permission');assert.equal(r.delta,null);assert.equal(r.attempts.length,0);
 });
 const cases=depth!==null&&depth>48?[P7_ADJUSTED_CONTROLS[2]]:P7_ADJUSTED_CONTROLS;
 for(const id of cases)test('P7 '+(depth===null?'budget '+multiplier+'x':'clearance '+depth)+' '+id,{timeout:240000},()=>{
  const path=fileURLToPath(new URL('./ares-p7-budget-tournament.mjs',import.meta.url));
  const r=JSON.parse(execFileSync(process.execPath,[path,id,String(multiplier),...(depth===null?[]:[String(depth)])],{encoding:'utf8',timeout:220000,maxBuffer:4000000}));
  assert.equal(r.id,id);assert.equal(r.multiplier,multiplier);assert.equal(r.authority,'none');
  if(depth!==null)assert.equal(r.depth,depth);
  assert.equal(r.stats.work+r.stats.remainingWork,32000000*multiplier);
  assert.equal(r.stats.expansions+r.stats.remainingExpansions,131072*multiplier);
  assert.ok(r.stats.remainingWork>=0&&r.stats.remainingExpansions>=0);
  assert.ok(r.elapsedMs>0&&r.peakRssKiB>0);
  assert.ok(r.attempts.length<=4);
  for(const a of r.attempts){
   const cap=(a.tier==='building'?3000000:a.tier==='property'?5000000:8000000)*multiplier;
   assert.ok(a.allocation<=cap&&a.stats.work<=a.allocation&&a.stats.expansions<=32768*multiplier);
   const count=a.refs.filter(x=>x.collection==='properties').length;
   assert.ok(count<=(a.tier==='neighborhood-deep'?(depth??16):a.tier==='neighborhood'?8:a.tier==='property'?1:0));
   if(a.tier==='neighborhood-deep'){
    assert.equal(count,Math.min(depth??16,r.eligible.properties));
    const {observedEligible,selectedObserved}=a.selection;
    assert.equal(selectedObserved.length,Math.min(count,observedEligible.length));
    assert.deepEqual([...selectedObserved].sort(),observedEligible.filter(id=>a.refs.some(x=>x.collection==='properties'&&x.id===id)).sort());
   }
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
  if((multiplier===1||depth===16)&&id===P7_ADJUSTED_CONTROLS[0])assert.equal(r.status,'verified-detached-retirement');
  if(depth===48&&id!==P7_ADJUSTED_CONTROLS[2])assert.equal(r.status,'verified-detached-retirement','Previously qualified hard recovery regressed: '+id);
  if(depth!==null&&depth>48){
   assert.equal(r.road.audit.status,'geometry-verified');
   assert.equal(r.road.audit.sweptUnresolved,0);
   assert.equal(r.road.audit.fingerprint,'f098e2a28fe984afd7b9bd50e29017eabd3a9eebb46e5d9eca7634b7f697ca41');
   assert.equal(r.eligible.properties,61);
   assert.ok(r.attempts.some(a=>a.tier==='neighborhood-deep'),'Linear clearance trial did not execute.');
  }
  console.log((depth===null?'P7_BUDGET_TOURNAMENT ':'P7_CLEARANCE_TOURNAMENT ')+JSON.stringify({id,multiplier,...(depth===null?{}:{depth}),status:r.status,reason:r.reason,stage:r.stage,counts:r.counts,ledger:r.ledger,road:r.road,stats:r.stats,elapsedMs:r.elapsedMs,peakRssKiB:r.peakRssKiB,node:r.node,platform:r.platform,attempts:r.attempts.map(a=>({tier:a.tier,reason:a.reason,allocation:a.allocation,stats:a.stats,properties:a.refs.filter(x=>x.collection==='properties').length,unresolved:a.feedback?.unresolved?.length??null,collectiveStage:a.feedback?.collectiveStage??null,...(depth!==null&&depth>=48&&a.tier==='neighborhood-deep'?{unresolvedIds:a.feedback?.unresolved??null,selectedProperties:a.refs.filter(x=>x.collection==='properties').map(x=>x.id),historicalEligible:a.selection?.observedEligible??null}:{})}))}));
 });
}

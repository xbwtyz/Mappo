import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {p7TournamentLock,materializeP7TournamentCase,P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL} from './ares-p7-tournament-lock.mjs';
import {qualifyP7RoyalRematch,proposedP7RematchDepth} from './ares-p7-fresh-p4-composition.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const manifest=JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p6-tournament-v1.json',import.meta.url),'utf8'));
const sha=v=>createHash('sha256').update(aresReplayJson(v)).digest('hex');
const key=r=>r.collection+':'+r.id;
const tally=refs=>refs.reduce((a,r)=>(a[r.collection]=(a[r.collection]??0)+1,a),{});
const brief=r=>({status:r.status,stage:r.stage,reason:r.reason,counts:r.counts,stats:r.stats});
export function registerP7RoyalRematch(type,part){
 const cases=manifest.rows.filter(r=>r.options.morphology===type).slice(part*5,(part+1)*5);
 assert.equal(cases.length,5);
 if(type==='radial'&&part===0)test('Royal rematch frozen inventory, formula and explicit permission',async()=>{
  assert.equal(manifest.rows.length,100);assert.equal(new Set(manifest.rows.map(r=>r.id)).size,100);
  for(const m of ['radial','organic','planned','linear'])assert.equal(manifest.rows.filter(r=>r.options.morphology===m).length,25);
  for(const [e,o,w] of [[0,0,0],[10,2,10],[26,16,18],[54,35,37],[70,46,48],[61,53,54],[90,90,54]])assert.equal(proposedP7RematchDepth(e,o),w);
  for(const args of [[-1,0],[4,5],[4,1.5],[Infinity,1]])assert.throws(()=>proposedP7RematchDepth(...args),/Invalid/);
  for(const id of [...P7_ADJUSTED_CONTROLS,P7_SMALL_CONTROL,'p7:frontage:'+cases[0].id])await assert.rejects(qualifyP7RoyalRematch(id,{destruction:true}),/frozen strict/);
  await assert.rejects(qualifyP7RoyalRematch('arbitrary',{destruction:true}),/Frozen/);
  const refused=await qualifyP7RoyalRematch('p7:strict:'+cases[0].id);
  assert.equal(refused.stage,'permission');assert.equal(refused.delta,null);assert.equal(refused.attempts.length,0);
 });
 for(const row of cases)test('P7 Royal Rematch '+row.id,{timeout:240000},async()=>{
  const id='p7:strict:'+row.id,lock=p7TournamentLock(id);
  // Independently regenerate the preregistered source and road selection.
  const {project,context}=materializeP7TournamentCase(id);
  assert.equal(sha(project),lock.source);
  assert.equal(project.options.morphology,type);assert.equal(project.options.size,row.options.size);
  assert.deepEqual(context.operation.geometry.offset,row.offset);
  assert.deepEqual(context.operation.editedRefs.map(r=>r.id),lock.selectedRoadIds);
  assert.ok(lock.selectedRoadIds.length>0);assert.equal(lock.permissions.alternativeFrontage,false);
  const start=performance.now(),r=await qualifyP7RoyalRematch(id,{destruction:true}),elapsedMs=performance.now()-start;
  assert.equal(sha(project),lock.source);assert.equal(r.id,id);assert.equal(r.authority,'none');
  const baseline=r.preservation;
  assert.ok(baseline);assert.equal(baseline.source,lock.source);assert.equal(baseline.authority,'none');
  assert.equal(baseline.stats.work+baseline.stats.remainingWork,8000000);
  assert.equal(baseline.stats.expansions+baseline.stats.remainingExpansions,32768);
  assert.ok(baseline.stats.remainingWork>=0&&baseline.stats.remainingExpansions>=0);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(r.stats.remainingWork>=0&&r.stats.remainingExpansions>=0&&r.stats.work>=baseline.stats.work);
  assert.ok(r.attempts.length<=4);
  for(const a of r.attempts){
   const properties=a.refs.filter(x=>x.collection==='properties').length;
   const cap=a.tier==='building'?6000000:a.tier==='property'?10000000:16000000;
   assert.ok(a.allocation<=cap&&a.stats.work<=a.allocation&&a.stats.expansions<=65536);
   assert.equal(new Set(a.refs.map(key)).size,a.refs.length);
   if(a.tier==='neighborhood-deep'){
    assert.equal(properties,proposedP7RematchDepth(r.eligible.properties,a.selection.observedEligible.length));
    assert.equal(a.selection.selectedObserved.length,Math.min(properties,a.selection.observedEligible.length));
   }else assert.ok(properties<=(a.tier==='neighborhood'?8:a.tier==='property'?1:0));
  }
  if(baseline.status==='verified-detached-road-movement'){
   assert.equal(baseline.landVerified,true);assert.equal(r.status,baseline.status);
   assert.equal(r.attempts.length,0);assert.equal(r.delta.retired.length,0);
   assert.equal(r.delta.added.length,0);assert.deepEqual(r.counts,baseline.counts);
   assert.equal(r.ledger.retired.length,0);
  }else assert.equal(baseline.status,'refused');
  if(r.status==='verified-detached-retirement'){
   assert.equal(baseline.status,'refused');assert.equal(r.stage,'complete');assert.equal(r.landVerified,true);
   assert.equal(r.road.audit.status,'geometry-verified');assert.equal(r.road.audit.sweptUnresolved,0);
   assert.equal(r.delta.added.length,0);assert.deepEqual(r.delta.retired,r.ledger.retired);
   assert.ok(r.delta.retired.length>0&&r.delta.retired.every(x=>['properties','plots','buildings'].includes(x.collection)));
   const z=r.restoration;assert.ok(z);assert.equal(z.schedule,'conflict-guided');assert.ok(z.attempts.length<=8);
   let prior=z.baseline.ledger.retired,footprint=z.baseline.ledger.demolishedFootprint;
   assert.deepEqual(prior.map(key).sort(),r.attempts.at(-1).refs.map(key).sort());
   let work=z.baseline.stats.work,expansions=z.baseline.stats.expansions;
   for(const a of z.attempts){
    assert.ok(a.restore.length>=1&&a.restore.length<=4);
    assert.ok(a.stats.work<=16000000&&a.stats.expansions<=65536);
    work+=a.stats.work;expansions+=a.stats.expansions;
    const previous=new Set(prior.map(key));
    assert.ok(a.restore.every(id=>previous.has('properties:'+id)));
    assert.equal(a.proposedProperties,prior.filter(x=>x.collection==='properties').length-a.restore.length);
    if(a.accepted){
     assert.equal(a.reason,null);assert.ok(a.retired.length<prior.length&&a.retired.every(x=>previous.has(key(x))));
     assert.ok(a.footprint<=footprint);prior=a.retired;footprint=a.footprint;
    }else{assert.equal(a.retired,null);assert.equal(a.footprint,null);assert.ok(a.reason);}
   }
   assert.deepEqual(r.ledger.retired,prior);assert.equal(r.ledger.demolishedFootprint,footprint);
   assert.ok(r.stats.work>=work&&r.stats.expansions>=expansions);
  }else if(r.status==='verified-detached-road-movement'){
   assert.equal(baseline.status,r.status);assert.equal(r.landVerified,true);
  }else{
   assert.equal(r.status,'refused');assert.equal(r.delta,null);assert.equal(r.ledger,null);assert.equal(r.landVerified,false);assert.ok(r.reason);
  }
  const last=baseline.attempts?.at(-1);
  console.log('P7_ROYAL_REMATCH '+JSON.stringify({id,source:lock.source,recipe:row.options,offset:row.offset,group:lock.group,selectedRoadIds:lock.selectedRoadIds,city:{properties:project.city.properties.length,plots:project.city.plots.length,buildings:project.city.buildings.length},baseline:{...brief(baseline),roadSearch:baseline.roadSearch?.status??null,audit:last?.audit??null},candidate:{...brief(r),road:r.road?{status:r.road.status,neighbors:r.road.neighbors,audit:r.road.audit??null}:null,eligible:r.eligible?{buildings:r.eligible.buildings,properties:r.eligible.properties}:null,attempts:r.attempts.map(a=>({tier:a.tier,reason:a.reason,retired:tally(a.refs),stats:a.stats,unresolved:a.feedback?.unresolved?.length??null,observedEligible:a.selection?.observedEligible?.length??null})),ledger:r.ledger,seedLedger:r.restoration?.baseline.ledger??null,restoration:r.restoration?{stop:r.restoration.stop,attempts:r.restoration.attempts.map(a=>({restore:a.restore,accepted:a.accepted,reason:a.reason,stats:a.stats}))}:null},elapsedMs}));
 });
}

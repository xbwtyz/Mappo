import test from 'node:test';
import assert from 'node:assert/strict';
import {qualifyP7Restoration} from './ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
const key=r=>r.collection+':'+r.id;
export function registerRestoration(index,schedule='depth-first'){
 const id=P7_ADJUSTED_CONTROLS[index];
 if(index===0)test('Rebirth '+schedule+' is permission gated and fixed to pilot IDs',async()=>{
  await assert.rejects(qualifyP7Restoration('arbitrary',{destruction:true}),/Fixed/);
  await assert.rejects(qualifyP7Restoration(id,{destruction:true,schedule:'arbitrary'}),/Unsupported/);
  const r=await qualifyP7Restoration(id,{schedule});assert.equal(r.stage,'permission');assert.equal(r.delta,null);assert.equal(r.attempts.length,0);
 });
 test('Rebirth '+schedule+' '+id,{timeout:240000},async()=>{
  const r=await qualifyP7Restoration(id,{destruction:true,schedule});
  assert.equal(r.status,'verified-detached-retirement');assert.equal(r.landVerified,true);assert.equal(r.authority,'none');assert.equal(r.stage,'complete');
  assert.equal(r.road.audit.status,'geometry-verified');assert.equal(r.road.audit.sweptUnresolved,0);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(r.stats.remainingWork>=0&&r.stats.remainingExpansions>=0);
  assert.equal(r.delta.added.length,0);assert.deepEqual(r.delta.retired,r.ledger.retired);
  const z=r.restoration;
  assert.ok(z&&z.attempts.length>0&&z.attempts.length<=8);assert.equal(z.schedule,schedule);
  assert.equal(z.baseline.ledger.retired.filter(x=>x.collection==='properties').length,[16,48,52,48][index]);
  assert.deepEqual(z.baseline.ledger.retired.map(key).sort(),r.attempts.at(-1).refs.map(key).sort());
  let refs=z.baseline.ledger.retired,footprint=z.baseline.ledger.demolishedFootprint;
  let totalWork=0,totalExpansions=0;
  for(const a of z.attempts){
   assert.ok(a.restore.length>=1&&a.restore.length<=4);
   assert.ok(a.stats.work<=16000000&&a.stats.expansions<=65536);
   totalWork+=a.stats.work;totalExpansions+=a.stats.expansions;
   const previous=new Set(refs.map(key));
   assert.ok(a.restore.every(id=>previous.has('properties:'+id)));
   assert.equal(a.proposedProperties,refs.filter(x=>x.collection==='properties').length-a.restore.length);
   if(a.accepted){
    assert.equal(a.reason,null);assert.ok(a.retired.length<refs.length&&a.retired.every(x=>previous.has(key(x))));
    assert.ok(a.footprint<=footprint);assert.ok(a.restore.every(id=>!a.retired.some(x=>x.collection==='properties'&&x.id===id)));
    refs=a.retired;footprint=a.footprint;
   }else{assert.equal(a.retired,null);assert.equal(a.footprint,null);assert.ok(a.reason);}
   if(a.split){assert.equal(schedule,'conflict-guided');assert.equal(a.accepted,false);assert.ok(a.split.front.length&&a.split.back.length);assert.deepEqual([...a.split.front,...a.split.back].sort(),[...a.restore].sort());const hit=new Set(a.split.observed);if(a.restore.some(id=>hit.has(id))&&a.restore.some(id=>!hit.has(id))){assert.ok(a.split.front.every(id=>!hit.has(id)));assert.ok(a.split.back.every(id=>hit.has(id)));}}
  }
  assert.deepEqual(r.ledger.retired,refs);assert.equal(r.ledger.demolishedFootprint,footprint);
  assert.ok(r.stats.work>=z.baseline.stats.work+totalWork);assert.ok(r.stats.expansions>=z.baseline.stats.expansions+totalExpansions);
  console.log('P7_RESTORATION '+JSON.stringify({id,schedule,status:r.status,road:r.road,baseline:z.baseline,attempts:z.attempts,stop:z.stop,ledger:r.ledger,counts:r.counts,stats:r.stats}));
 });
}

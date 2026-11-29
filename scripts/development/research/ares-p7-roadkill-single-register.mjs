import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureRoadkillSingles} from './ares-p7-roadkill-single.mjs';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-independent-46208333859-'+m+'.json',import.meta.url),'utf8'));
export function registerRoadkillSingles(m){
 const e=read(m);assert.equal(e.source,'336739014f05650c333855bde6e3c10ea84ff978');assert.equal(e.runId,46208333859);
 if(m==='radial')test('Single road trial requires explicit permission and frozen source',async()=>{
  const r=await measureRoadkillSingles(e.rows[0].id);assert.equal(r.status,'permission-refused');assert.equal(r.delta,null);assert.deepEqual(r.trials,[]);
  await assert.rejects(measureRoadkillSingles('arbitrary',{roadDemolition:true}),/Frozen/);
 });
 for(const original of e.rows.filter(q=>q.status==='observed'))test('RK03A single road '+original.id,{timeout:240000},async()=>{
  const r=await measureRoadkillSingles(original.id,{roadDemolition:true});
  assert.equal(r.id,original.id);assert.equal(r.source,original.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  const expected=original.roads.filter(x=>x.status==='single-edge-review').map(x=>x.id);
  assert.equal(r.eligible,expected.length);
  assert.ok(['measured','no-eligible-road','budget-refused','unsupported-landscape'].includes(r.status));
  assert.equal(new Set(r.trials.map(x=>x.road)).size,r.trials.length);
  assert.ok(r.trials.every(x=>expected.includes(x.road)));
  if(r.status==='measured')assert.deepEqual(r.trials.map(x=>x.road).sort(),expected.sort());
  if(r.status==='no-eligible-road')assert.equal(expected.length,0);
  let work=r.audit.stats.work,expansions=r.audit.stats.expansions;
  for(const x of r.trials){
   assert.ok(x.stats.work<=4000000&&x.stats.expansions<=16384);
   work+=x.stats.work;expansions+=x.stats.expansions;
   if(x.verifiedGraph){assert.equal(x.status,'verified-graph-only');assert.equal(x.reason,null);assert.equal(x.conflicts,0);assert.deepEqual(x.issues,[]);assert.match(x.fingerprint,/^[a-f0-9]{64}$/);}
   else{assert.equal(x.status,'refused');assert.ok(x.reason);}
  }
  assert.ok(r.stats.work>=work&&r.stats.expansions>=expansions);
  console.log('P7_ROADKILL_SINGLE '+JSON.stringify(r));
 });
}

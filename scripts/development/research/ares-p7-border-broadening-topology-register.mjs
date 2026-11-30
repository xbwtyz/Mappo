import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureVirtualTopology,chooseRingConnections} from './ares-p7-border-broadening-topology.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerVirtualTopology(m){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 if(m==='radial')test('BB02 deterministic mandatory physical connectivity',async()=>{
  assert.equal((await measureVirtualTopology(ids[0])).status,'permission-refused');
  await assert.rejects(measureVirtualTopology('arbitrary',{research:true}),/Frozen/);
  const n=['a','b','c','d','e','f'].map(id=>({id}));
  const edge=(id,a,b)=>({id,a,b});
  const mandatory=[edge('ab','a','b'),edge('de','d','e')],optional=[edge('bc','b','c'),edge('cd','c','d'),edge('ef','e','f')];
  assert.deepEqual(chooseRingConnections(n,mandatory,optional,createLareBudget()),['bc','cd']);
  assert.deepEqual(chooseRingConnections(n,mandatory,[...optional].reverse(),createLareBudget()),['bc','cd']);
 });
 for(const id of ids)test('BB02 physical frontage and virtual topology '+id,{timeout:240000},async()=>{
  const r=await measureVirtualTopology(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.deepEqual(r.trials.map(t=>t.mode),['virtual-only','frontage-and-connectivity','retain-all']);
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);if(t.status!=='measured'){assert.match(t.reason,/budget/);continue;}
   assert.ok(t.exactIntent);assert.equal(t.faceValid,true);
   assert.equal(new Set([...t.retainedRingIds,...t.virtualOnlyIds]).size,t.retainedRingIds.length+t.virtualOnlyIds.length);
   assert.ok(t.retainedRingIds.every(id=>t.virtualClosureIds.includes(id)));
   assert.ok(t.virtualOnlyIds.every(id=>t.virtualClosureIds.includes(id)));
   if(t.mode!=='virtual-only')assert.deepEqual(t.missingFrontageIds,[]);
   if(t.mode==='retain-all')assert.deepEqual(t.virtualOnlyIds,[]);
   if(t.graphOnly){assert.equal(t.physicalAfter.components,1);assert.equal(t.collisions,0);}
  }
  console.log('P7_VIRTUAL_TOPOLOGY '+JSON.stringify(r));
 });
}

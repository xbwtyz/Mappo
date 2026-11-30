import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands,virtualArrangement} from './ares-p7-border-broadening-new-lands.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
export function registerNewLands(m,{expectedCases,expectedHistorical}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);assert.equal(new Set(ids).size,expectedCases);
 const completed=new Map();
 test.after(()=>{assert.equal(completed.size,expectedCases);assert.equal([...completed.values()].filter(r=>r.trials.length).length,expectedHistorical);});
 if(m==='radial')test('New Lands virtual partition authority and geometry controls',async()=>{
  assert.equal((await measureNewLands(ids[0])).status,'permission-refused');
  await assert.rejects(measureNewLands('arbitrary',{research:true}),/Frozen/);
  const physical={nodes:[{id:'a',x:50,y:50},{id:'b',x:250,y:50},{id:'c',x:250,y:250},{id:'d',x:50,y:250}],roads:[{id:'ab',a:'a',b:'b',kind:'lane'},{id:'bc',a:'b',b:'c',kind:'lane'},{id:'cd',a:'c',b:'d',kind:'lane'},{id:'da',a:'d',b:'a',kind:'lane'}]};
  const ring=[{x:0,y:0},{x:300,y:0},{x:300,y:300},{x:0,y:300}],before=JSON.stringify(physical);
  const arr=virtualArrangement(physical,ring,'x',createLareBudget());
  assert.equal(arr.seams.length,2);assert.ok(arr.virtualIds.length>=6);assert.ok(buildP6BudgetedRoadGraph(arr,createLareBudget()).valid);
  assert.equal(JSON.stringify(physical),before);assert.ok(physical.roads.every(r=>!arr.virtualIds.includes(r.id)));
 });
 for(const id of ids)test('New Lands '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true});
  assert.equal(r.id,id);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  for(const t of r.trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);assert.match(t.physicalFingerprint,/^[a-f0-9]{64}$/);
   if(t.status==='arrangement-and-lineage-only'){assert.ok(t.lineage.valid);assert.ok(t.coverage.error<=0.02);assert.equal(t.seams.length,2);assert.ok(t.faces.every(f=>f.physicalRoadIds.every(id=>!f.virtualEdgeIds.includes(id))));assert.ok(t.newArea>=0);}
   else assert.ok(t.reason);
  }
  completed.set(id,r);console.log('P7_NEW_LANDS '+JSON.stringify(r));
 });
}

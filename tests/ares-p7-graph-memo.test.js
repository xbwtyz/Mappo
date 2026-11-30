import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from '../scripts/development/research/ares-p6-budgeted-graph.mjs';
import {createP7GraphMemo,buildP7MemoGraph,P7_GRAPH_MEMO_LIMITS} from '../scripts/development/research/ares-p7-graph-memo.mjs';
const budget=work=>createLareBudget({work,stateExpansions:1000},{ceiling:{work:10000000,stateExpansions:1000}});
const city=()=>({nodes:[{id:'a',x:0,y:0},{id:'b',x:10,y:0},{id:'c',x:0,y:10}],roads:[{id:'ab',a:'a',b:'b',kind:'lane'},{id:'bc',a:'b',b:'c',kind:'lane'},{id:'ca',a:'c',b:'a',kind:'lane'}]});
const plain=g=>({...g,...Object.fromEntries(['nodesById','roadsById','adjacency','incidentRoads','roadClasses'].map(k=>[k,[...g[k]]]))});
test('Exact cloned graph reuses immutable search result with charged lookup; independent builder remains fresh',()=>{
 const memo=createP7GraphMemo(),b=budget(1000000),c=city(),g=buildP7MemoGraph(c,b,memo),first=b.snapshot().work;
 assert.equal(g.valid,true);
 const reused=buildP7MemoGraph(structuredClone(c),b,memo),delta=b.snapshot().work-first;
 assert.equal(reused,g);assert.ok(delta>0&&delta<first);
 assert.equal(memo.snapshot().hits,1);assert.ok(memo.snapshot().grossWorkAvoided>delta);
 assert.ok(Object.isFrozen(g));assert.equal(g.nodesById.set,undefined);
 assert.throws(()=>{g.nodesById.get('a').x=5;},TypeError);
 const independentBudget=budget(1000000),independent=buildP6BudgetedRoadGraph(c,independentBudget);
 assert.notEqual(independent,g);assert.deepEqual(plain(independent),plain(g));
 assert.equal(memo.snapshot().grossWorkAvoided,independentBudget.snapshot().work);
 assert.equal(first,independentBudget.snapshot().work+memo.snapshot().lookupWork/2);
});
test('Coordinates, signed zero, protection, unknown metadata, order and invalid graphs do not alias',()=>{
 const memo=createP7GraphMemo(),b=budget(10000000),c=city(),g=buildP7MemoGraph(c,b,memo);
 for(const change of [x=>{x.nodes[0].x=-0;},x=>{x.nodes[0].x=1;},x=>{x.roads[0].boundary=true;},x=>{x.roads[0].extension={value:1};},x=>{x.nodes.reverse();},x=>{x.roads.push({...x.roads[0]});}]){
  const changed=structuredClone(c);change(changed);
  const cached=buildP7MemoGraph(changed,b,memo),independent=buildP6BudgetedRoadGraph(changed,b);
  assert.notEqual(cached,g);assert.deepEqual(plain(cached),plain(independent));
 }
 assert.equal(memo.snapshot().hits,0);assert.equal(memo.snapshot().misses,7);
 c.nodes[0].x=2;const moved=buildP7MemoGraph(c,b,memo);assert.notEqual(moved,g);
 assert.equal(g.nodesById.get('a').x,0);
});
test('Interrupted construction cannot populate cache; cache scopes and storage are bounded',()=>{
 const probe=createP7GraphMemo();buildP7MemoGraph(city(),budget(1000000),probe);
 const memo=createP7GraphMemo();
 assert.throws(()=>buildP7MemoGraph(city(),budget(probe.snapshot().lookupWork+1),memo),LareBudgetExceeded);
 assert.equal(memo.snapshot().entries,0);
 buildP7MemoGraph(city(),budget(1000000),memo);assert.equal(memo.snapshot().misses,2);
 const separate=createP7GraphMemo();buildP7MemoGraph(city(),budget(1000000),separate);assert.equal(separate.snapshot().hits,0);
 for(let i=0;i<P7_GRAPH_MEMO_LIMITS.entries+1;i++){
  const c=city();c.nodes[0].extension=i;buildP7MemoGraph(c,budget(1000000),memo);
 }
 assert.ok(memo.snapshot().evictions>0);assert.equal(memo.snapshot().entries,P7_GRAPH_MEMO_LIMITS.entries);
 assert.ok(memo.snapshot().keyChars<=P7_GRAPH_MEMO_LIMITS.keyChars);
 const before=memo.snapshot().misses;buildP7MemoGraph(city(),budget(1000000),memo);assert.equal(memo.snapshot().misses,before+1);
});
test('Oversized keys are charged and computed without retention',()=>{
 const memo=createP7GraphMemo(),c=city();c.nodes[0].extension='x'.repeat(P7_GRAPH_MEMO_LIMITS.entryChars);
 const b=budget(10000000),g=buildP7MemoGraph(c,b,memo);
 assert.equal(g.valid,true);assert.equal(memo.snapshot().entries,0);
 assert.ok(memo.snapshot().lookupWork>0);assert.ok(b.snapshot().work>memo.snapshot().lookupWork);
});

test('Record-reuse option remains scoped to its own graph memo and default graph construction is fresh',()=>{
 const a=createP7GraphMemo({recordReuse:true}),z=createP7GraphMemo({recordReuse:true}),ordinary=createP7GraphMemo(),b=budget(1000000),c=city();
 const g=a.build(c,b),h=z.build(c,b),raw=ordinary.build(c,b);
 assert.deepEqual(plain(g),plain(h));assert.deepEqual(plain(g),plain(raw));
 assert.notEqual(g.nodesById.get('a'),h.nodesById.get('a'));assert.notEqual(g.nodesById.get('a'),raw.nodesById.get('a'));
 assert.equal(ordinary.snapshot().recordHits,undefined);
 assert.equal(a.snapshot().recordHits,0);assert.equal(z.snapshot().recordHits,0);
});

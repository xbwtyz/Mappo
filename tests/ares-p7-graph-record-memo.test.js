import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from '../scripts/development/research/ares-p6-budgeted-graph.mjs';
import {createP7GraphMemo} from '../scripts/development/research/ares-p7-graph-memo.mjs';
import {createP7GraphRecordMemo,P7_GRAPH_RECORD_MEMO_LIMITS} from '../scripts/development/research/ares-p7-graph-record-memo.mjs';
const budget=(work=10000000)=>createLareBudget({work,stateExpansions:1000},{ceiling:{work:10000000,stateExpansions:1000}});
const city=()=>({nodes:[{id:'a',x:0,y:0},{id:'b',x:10,y:0},{id:'c',x:0,y:10}],roads:[{id:'ab',a:'a',b:'b',kind:'lane'},{id:'bc',a:'b',b:'c',kind:'lane'},{id:'ca',a:'c',b:'a',kind:'lane'}]});
const plain=g=>({...g,...Object.fromEntries(['nodesById','roadsById','adjacency','incidentRoads','roadClasses'].map(k=>[k,[...g[k]]]))});
test('Changed graphs reuse exact record copies while full graph analysis and independent parity remain',()=>{
 const memo=createP7GraphMemo({recordReuse:true}),c=city(),b=budget(),g=memo.build(c,b);
 const next=structuredClone(c);next.nodes[1].x=12;
 const h=memo.build(next,b),raw=buildP6BudgetedRoadGraph(next,budget());
 assert.notEqual(h,g);assert.deepEqual(plain(h),plain(raw));
 assert.equal(h.nodesById.get('a'),g.nodesById.get('a'));
 assert.notEqual(h.nodesById.get('b'),g.nodesById.get('b'));
 assert.equal(h.roadsById.get('ab'),g.roadsById.get('ab'));
 assert.notEqual(raw.roadsById.get('ab'),h.roadsById.get('ab'));
 assert.throws(()=>{h.nodesById.get('a').x=2;},TypeError);
 const stats=memo.snapshot();assert.equal(stats.hits,0);assert.equal(stats.misses,2);assert.equal(stats.recordHits,5);assert.equal(stats.recordMisses,7);
 for(let i=0;i<10;i++){const variant=structuredClone(c);variant.nodes[1].x=20+i;memo.build(variant,b);}
 const repeated=memo.snapshot();assert.ok(repeated.recordGrossWorkAvoided>repeated.recordLookupWork+repeated.recordStorageWork);
});
test('Mutable coordinates, signed zero, nested unknown metadata and duplicate identities retain raw behavior',()=>{
 const memo=createP7GraphMemo({recordReuse:true}),b=budget(),c=city();c.roads[0].extension={name:'original',values:[-0,1]};
 const first=memo.build(c,b);
 for(const change of [x=>{x.nodes[0].x=-0;},x=>{x.roads[0].extension.values[0]=0;},x=>{x.roads[0].extension.name='changed';},x=>{x.roads[0].boundary=true;},x=>{x.roads.push({...x.roads[0]});},x=>{x.roads.pop();}]){
  const next=structuredClone(c);change(next);assert.deepEqual(plain(memo.build(next,b)),plain(buildP6BudgetedRoadGraph(next,budget())));
 }
 c.roads[0].extension.values[1]=9;const changed=memo.build(c,b);
 assert.equal(first.roadsById.get('ab').extension.values[1],1);
 assert.equal(changed.roadsById.get('ab').extension.values[1],9);
 assert.ok(Object.isFrozen(changed.roadsById.get('ab').extension.values));
});
test('Interrupted copies and storage do not populate results; accessors bypass without evaluation by memo',()=>{
 const memo=createP7GraphRecordMemo(),b=budget(),record={id:'n',x:0,y:0};
 assert.throws(()=>memo.copy(record,b,()=>{b.spend();throw Error('copy failed');}),/copy failed/);
 assert.equal(memo.snapshot().recordEntries,0);
 const lookup=memo.snapshot().recordLookupWork;
 assert.throws(()=>memo.copy(record,budget(lookup),()=>{return Object.freeze({...record});}),LareBudgetExceeded);
 assert.equal(memo.snapshot().recordEntries,0);
 let reads=0;const accessor={id:'getter',get x(){reads++;return 1;},y:0};
 memo.copy(accessor,b,()=>Object.freeze({...accessor}));assert.equal(reads,1);assert.equal(memo.snapshot().recordBypasses,1);
 const saved=memo.copy(record,b,()=>Object.freeze({...record}));
 assert.equal(memo.copy({...record},b,()=>{throw Error('unexpected copy');}),saved);
 const other=createP7GraphRecordMemo();assert.equal(other.snapshot().recordEntries,0);
});
test('Entry and key capacity are bounded; oversized records compute without retention',()=>{
 const memo=createP7GraphRecordMemo(),b=budget();let copies=0;
 const copy=r=>memo.copy(r,b,()=>{copies++;return Object.freeze({...r});});
 for(let i=0;i<=P7_GRAPH_RECORD_MEMO_LIMITS.entries;i++)copy({id:String(i),x:i,y:0});
 const s=memo.snapshot();assert.equal(s.recordEntries,P7_GRAPH_RECORD_MEMO_LIMITS.entries);assert.ok(s.recordKeyChars<=P7_GRAPH_RECORD_MEMO_LIMITS.keyChars);
 const over={id:'oversized',text:'x'.repeat(P7_GRAPH_RECORD_MEMO_LIMITS.entryChars)};copy(over);copy(over);
 assert.equal(copies,P7_GRAPH_RECORD_MEMO_LIMITS.entries+3);assert.equal(memo.snapshot().recordEntries,s.recordEntries);
 const empty=createP7GraphRecordMemo();empty.copy(over,b,()=>Object.freeze({...over}));assert.equal(empty.snapshot().recordEntries,0);
});

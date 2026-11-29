import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from '../scripts/development/research/ares-p6-budgeted-graph.mjs';
import {reconstructConflictRegion,regionalRetirableJunctions} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
const budget=()=>createLareBudget({work:4000000,stateExpansions:16384});
const fixture=()=>{
 const nodes=[{id:'a',x:0,y:0},{id:'b',x:100,y:0},{id:'c',x:100,y:100},{id:'d',x:0,y:100}];
 const roads=[{id:'ab',a:'a',b:'b',kind:'secondary',boundary:true},{id:'bc',a:'b',b:'c',kind:'secondary',boundary:true},{id:'cd',a:'c',b:'d',kind:'secondary',boundary:true},{id:'da',a:'d',b:'a',kind:'secondary',boundary:true},{id:'ac',a:'a',b:'c',kind:'secondary'},{id:'bd',a:'b',b:'d',kind:'secondary'}];
 return {nodes,roads,graph:buildP6BudgetedRoadGraph({nodes,roads},budget()),eligible:new Set(['ac','bd']),heldNodes:new Set(),ring:nodes.map(({x,y})=>({x,y})),originalIds:roads.map(r=>r.id)};
};
test('Regional clearance can remove all conflicting eligible roads in one detached step',()=>{
 const f=fixture(),before=JSON.stringify(f.roads);assert.equal(f.graph.valid,false);
 const r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only',JSON.stringify(r.reason));
 assert.deepEqual(r.removed,['ac','bd']);assert.equal(r.graph.valid,true);
 assert.deepEqual(r.roads,f.roads.slice(0,4));assert.equal(JSON.stringify(f.roads),before);
});
test('Regional clearance refuses when neither road is eligible',()=>{
 const f=fixture();f.eligible.clear();const r=reconstructConflictRegion(f,budget());
 assert.equal(r.reason,'protected-residual-conflict');assert.equal(r.graphTrials,0);assert.deepEqual(r.links,[]);
});
test('Regional clearance keeps the selected conflicting road when only its obstruction is eligible',()=>{
 const f=fixture();f.eligible=new Set(['bd']);const r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only');assert.deepEqual(r.removed,['bd']);assert.ok(r.roads.some(q=>q.id==='ac'));
});

test('Cleared ordinary orphan junction may be retired without forcing a replacement street',()=>{
 const f=fixture(),e={id:'e',x:25,y:75};
 f.nodes.push(e);f.roads=f.roads.filter(r=>r.id!=='bd').concat({id:'be',a:'b',b:'e',kind:'secondary'});
 f.graph=buildP6BudgetedRoadGraph({nodes:f.nodes,roads:f.roads},budget());
 f.eligible=new Set(['be']);f.retirableNodes=new Set(['e']);f.originalIds=f.roads.map(r=>r.id);
 const before=JSON.stringify(f.nodes),r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only',r.reason);
 assert.deepEqual(r.retiredNodes,['e']);assert.deepEqual(r.removed,['be']);assert.equal(r.graph.valid,true);
 assert.ok(!r.nodes.some(n=>n.id==='e'));assert.equal(JSON.stringify(f.nodes),before);
});
test('Source junction eligibility holds protected, custom and externally referenced identities',()=>{
 const p={city:{nodes:[{id:'N-0001',x:0,y:0},{id:'N-0002',x:1,y:0},{id:'N-0003',x:2,y:0,name:'custom'},{id:'N-0004',x:3,y:0}],roads:[{id:'RD-0001',a:'N-0001',b:'N-0002'}],blocks:[{id:'BLK-0001',vertices:['N-0001','N-0002','N-0003']}],properties:[{id:'PROP-00001',customRef:'N-0004'}]}};
 const ids=new Set(['N-0001','N-0002','N-0003','N-0004']);
 const allowed=regionalRetirableJunctions(p,ids,new Set(['N-0002']),budget());
 assert.deepEqual([...allowed],['N-0001']);
 p.extensions={'N-0001':'opaque-key'};
 assert.equal(regionalRetirableJunctions(p,new Set(['N-0001']),new Set(),budget()).size,0);
});

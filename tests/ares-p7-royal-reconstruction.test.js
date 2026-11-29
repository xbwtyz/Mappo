import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from '../scripts/development/research/ares-p6-budgeted-graph.mjs';
import {reconstructConflictRegion} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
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

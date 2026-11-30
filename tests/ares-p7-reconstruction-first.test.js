import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {createP7FirstReconstructionBudget} from '../scripts/development/research/ares-p7-reconstruction-first.mjs';
const make=(work,stateExpansions=100)=>createLareBudget({work,stateExpansions},{ceiling:{work:128000000,stateExpansions:1000}});
test('First reconstruction is opt-in and cannot change matched tier scheduling',()=>{
 const p=make(12000000);
 assert.equal(createP7FirstReconstructionBudget(p,128000000),null);
 for(const tier of [8000000,16000000])assert.throws(()=>createP7FirstReconstructionBudget(p,tier,{enabled:true,experimentalTreasury:true}),/experimental Treasury/);
 assert.throws(()=>createP7FirstReconstructionBudget(p,128000000,{enabled:true}),/experimental Treasury/);
 assert.equal(p.snapshot().work,0);
});
test('First attempt shares the existing preparation parent and leaves at least half for fallback',()=>{
 const root=make(32000000),p=createLareBudget({work:24000000,stateExpansions:80},{parent:root,ceiling:{work:32000000,stateExpansions:100}});
 p.spend(2000000);p.expand();const before=p.snapshot();
 const first=createP7FirstReconstructionBudget(p,32000000,{enabled:true,experimentalTreasury:true});
 assert.equal(first.snapshot().remainingWork,Math.floor(before.remainingWork/2));
 const allowance=first.snapshot().remainingWork;first.spend(allowance);
 assert.equal(root.snapshot().work,p.snapshot().work);assert.equal(p.snapshot().remainingWork,before.remainingWork-allowance);
 assert.ok(root.snapshot().remainingWork>=8000000);assert.throws(()=>first.spend(),LareBudgetExceeded);
 const tiny=make(1999999);assert.equal(createP7FirstReconstructionBudget(tiny,32000000,{enabled:true,experimentalTreasury:true}),null);
 const noExpansions=make(12000000,1);assert.equal(createP7FirstReconstructionBudget(noExpansions,32000000,{enabled:true,experimentalTreasury:true}),null);
});

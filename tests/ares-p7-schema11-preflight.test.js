import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {schema11VirtualFaceBlocker} from '../scripts/development/research/ares-p7-schema11-preflight.mjs';
const budget=work=>createLareBudget({work,stateExpansions:100},{ceiling:{work:10000,stateExpansions:100}});
test('An actual virtual face edge supplies a representation blocker before ancestry work',()=>{
 const faces={valid:true,faces:[{key:'physical',roadIds:['a','b','c']},{key:'annulus',roadIds:['a','virtual-ring','seam']}]};
 const before=JSON.stringify(faces),b=budget(100);
 const proof=schema11VirtualFaceBlocker(faces,new Set(['virtual-ring','seam']),b);
 assert.deepEqual(proof,{faceKey:'annulus',roadId:'virtual-ring'});assert.ok(Object.isFrozen(proof));
 assert.equal(JSON.stringify(faces),before);assert.equal(b.snapshot().work,7);
});
test('Virtual records outside the extracted faces do not justify refusing a physical face',()=>{
 const census={valid:true,faces:[{key:'physical',roadIds:['a','b','c']}]};
 assert.equal(schema11VirtualFaceBlocker(census,new Set(['unused-virtual']),budget(100)),null);
 assert.equal(schema11VirtualFaceBlocker(census,new Set(),budget(100)),null);
 // A graph/face refusal retains its original classification; it is not
 // rebranded as an established Schema 11 blocker without valid extraction.
 assert.equal(schema11VirtualFaceBlocker({valid:false,faces:[{key:'bad',roadIds:['virtual']}]},new Set(['virtual']),budget(1)),null);
});
test('Exhaustion cannot be turned into a completed preflight result',()=>{
 assert.throws(()=>schema11VirtualFaceBlocker({valid:true,faces:[{key:'face',roadIds:['a','b']}]},new Set(['b']),budget(2)),LareBudgetExceeded);
});

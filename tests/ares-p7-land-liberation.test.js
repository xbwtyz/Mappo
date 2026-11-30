import test from 'node:test';
import assert from 'node:assert/strict';
import {createUnifiedLocalGeometryMemo} from '../scripts/development/research/ares-p7-border-broadening-unification.mjs';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
const limits={work:1000000,stateExpansions:100};
const make=()=>createLareBudget(limits,{ceiling:limits});
test('LL-4 exact local geometry success is reused with shared charged work',()=>{
 const b=make(),memo=createUnifiedLocalGeometryMemo(),input={ring:[{x:0,y:1}],plots:['p']};
 let calls=0;const verify=()=>{calls++;b.spend(10000);return null;};
 assert.equal(memo.check('plot-tiling',input,b,verify),null);
 const before=b.snapshot().work;
 assert.equal(memo.check('plot-tiling',structuredClone(input),b,verify),null);
 assert.equal(calls,1);assert.ok(b.snapshot().work>before&&b.snapshot().work-before<10000);
 assert.equal(memo.snapshot().hits,1);assert.equal(memo.snapshot().grossWorkAvoided,10000);
 for(const changed of [{ring:[{x:-0,y:1}],plots:['p']},{ring:[{x:0,y:2}],plots:['p']},{ring:[{x:0,y:1}],plots:['q']}])memo.check('plot-tiling',changed,b,verify);
 memo.check('building-geometry',input,b,verify);
 assert.equal(calls,5);assert.equal(memo.snapshot().stored,5);
});
test('LL-4 never caches negative, throwing or interrupted checks or logical expansions',()=>{
 const b=make(),memo=createUnifiedLocalGeometryMemo();let calls=0;
 for(let i=0;i<2;i++)assert.equal(memo.check('building-geometry',[1],b,()=>{calls++;return 'building-containment';}),'building-containment');
 for(let i=0;i<2;i++)assert.throws(()=>memo.check('plot-tiling',[2],b,()=>{calls++;throw Error('invalid');}),/invalid/);
 for(let i=0;i<2;i++)memo.check('plot-tiling',[3],b,()=>{calls++;b.expand();return null;});
 assert.equal(calls,6);assert.equal(memo.snapshot().stored,0);assert.equal(memo.snapshot().hits,0);
 const small=createLareBudget({work:30,stateExpansions:10},{ceiling:limits});
 assert.throws(()=>memo.check('plot-tiling',[4],small,()=>{small.spend(100);return null;}),LareBudgetExceeded);
 assert.equal(memo.snapshot().stored,0);
});
test('LL-4 memo is bounded and isolated by physical trial',()=>{
 const b=make(),memo=createUnifiedLocalGeometryMemo();
 for(let i=0;i<4100;i++)memo.check('plot-tiling',[i],b,()=>null);
 assert.equal(memo.snapshot().stored,4096);assert.ok(memo.snapshot().bytes<=4194304);
 let calls=0;createUnifiedLocalGeometryMemo().check('plot-tiling',[0],b,()=>{calls++;return null;});assert.equal(calls,1);
});

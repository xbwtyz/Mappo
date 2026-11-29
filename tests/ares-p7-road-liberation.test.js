import test from 'node:test';
import assert from 'node:assert/strict';
import {searchRoadPair} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
test('Road pair fallback is deterministic and bounded',()=>{
 let attempts=0,charges=0;
 const result=searchRoadPair(['a','b','a','c'],{remaining:()=>3-attempts,charge:()=>charges++,tryPair:p=>{attempts++;return p.join(',')==='a,c'?{valid:true}:null;}});
 assert.deepEqual(result,{pair:['a','c'],result:{valid:true}});assert.equal(attempts,2);assert.equal(charges,2);
});
test('Road pair fallback cannot spend past existing trial ceiling',()=>{
 let attempts=0;
 assert.equal(searchRoadPair(['a','b','c'],{remaining:()=>1-attempts,charge:()=>{},tryPair:()=>{attempts++;return null;}}),null);
 assert.equal(attempts,1);
});
test('Road pair fallback needs two eligible roads',()=>{
 let attempts=0;
 assert.equal(searchRoadPair(['eligible'],{remaining:()=>24,charge:()=>{},tryPair:()=>{attempts++;return null;}}),null);
 assert.equal(attempts,0);
});

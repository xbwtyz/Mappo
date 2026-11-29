import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdentityAllocationState,formatAllocatedIdentity} from '../src/core/identity-allocation.js';
import {issueIdentityReservation,verifyIdentityReservation,verifyIdentityAdditions,validateActiveIdentityInventory} from '../src/core/identity-verification.js';
const context={projectId:'detached-structural',revision:1,namespace:'a'.repeat(32)};
const options={structural:true};
const state=createIdentityAllocationState();
const before={nodes:[{id:'N-0001'}],roads:[{id:'RD-0001'}],blocks:[{id:'BLK-0001'}],buildings:[],plots:[],properties:[]};
const req=[{type:'road',key:'road/one'},{type:'node',key:'node/one'},{type:'block',key:'block/one'}];
const map={node:'nodes',road:'roads',block:'blocks'};
function prepared(){
 const receipt=issueIdentityReservation(state,before,context,req,options),candidate=structuredClone(before);
 for(const a of receipt.allocations)candidate[map[a.type]].push({id:a.id});
 return {receipt,candidate};
}
test('Structural IDA requires explicit narrow mode and refuses mixed scope',()=>{
 assert.throws(()=>issueIdentityReservation(state,before,context,req));
 assert.throws(()=>issueIdentityReservation(state,before,context,[...req,{type:'property',key:'p'}],options));
 const {receipt}=prepared();
 assert.throws(()=>verifyIdentityReservation(state,before,context,req,receipt));
});
test('Structural IDA independently verifies exact membership and advances retired high water',()=>{
 const {receipt,candidate}=prepared();
 const next=verifyIdentityAdditions(state,before,context,req,receipt,candidate,options);
 assert.deepEqual(next,receipt.nextState);
 assert.equal(validateActiveIdentityInventory(next,candidate),true);
 const retired=structuredClone(candidate);retired.roads.pop();
 const later=issueIdentityReservation(next,retired,{...context,revision:2},[{type:'road',key:'road/two'}],options);
 assert.equal(later.allocations[0].sequence,2);
 assert.notEqual(later.allocations[0].id,receipt.allocations.find(a=>a.type==='road').id);
});
test('Structural IDA rejects forged membership, type, counter and stale revision',()=>{
 const {receipt,candidate}=prepared();
 const wrong=structuredClone(candidate);wrong.nodes.push(wrong.roads.pop());
 assert.throws(()=>verifyIdentityAdditions(state,before,context,req,receipt,wrong,options));
 const missing=structuredClone(candidate);missing.blocks.pop();
 assert.throws(()=>verifyIdentityAdditions(state,before,context,req,receipt,missing,options));
 const invented=structuredClone(candidate);invented.roads.push({id:'RD-new-unreserved'});
 assert.throws(()=>verifyIdentityAdditions(state,before,context,req,receipt,invented,options));
 assert.throws(()=>verifyIdentityReservation(state,before,{...context,revision:2},req,receipt,options));
 const bad=structuredClone(receipt);bad.nextState.namespaces[context.namespace].road++;
 assert.throws(()=>verifyIdentityReservation(state,before,context,req,bad,options));
 const fake=structuredClone(before);fake.roads.push({id:formatAllocatedIdentity('road',context.namespace,1)});
 assert.throws(()=>validateActiveIdentityInventory(state,fake));
});

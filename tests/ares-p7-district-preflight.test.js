import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {buildDistrictTopology,districtIsConnected} from '../src/core/district-topology.js';
import {validateDistricts} from '../src/core/district-model.js';
import {p7DistrictConnectivityBlocker} from '../scripts/development/research/ares-p7-district-preflight.mjs';
const budget=(work=100000)=>createLareBudget({work,stateExpansions:100},{ceiling:{work:100000,stateExpansions:100}});
const nodes=Array.from({length:12},(_,i)=>({id:String(i),x:i%4,y:Math.floor(i/4)}));
const rect=(id,x,y,districtId)=>({id,districtId,vertices:[y*4+x,y*4+x+1,(y+1)*4+x+1,(y+1)*4+x].map(String),area:1});
const district=id=>({id,name:id,kind:'neighborhood',dataVersion:1,color:'#123456',blockIds:[]});
const city=()=>({districtState:{version:1,status:'assigned'},districts:[district('a'),district('b')],nodes,roads:[],blocks:[],properties:[],buildings:[]});
const plan=blocks=>({status:'blocks-reconstructed',blocks});
const assembled=(source,blocks)=>({...source,blocks,districts:source.districts.map(d=>({...d,blockIds:blocks.filter(b=>b.districtId===d.id).map(b=>b.id)}))});
test('Proof agrees with production connectivity on shared edges, corner contact and separated blocks',()=>{
 const source=city();
 for(const [blocks,reason] of [
  [[rect('1',0,0,'a'),rect('2',1,0,'a'),rect('3',2,0,'b')],null],
  [[rect('1',0,0,'a'),rect('2',1,1,'a'),rect('3',1,0,'b')],'disconnected-district-successor'],
  [[rect('1',0,0,'a'),rect('2',2,0,'a'),rect('3',1,0,'b')],'disconnected-district-successor'],
  [[rect('1',0,0,'a'),rect('2',1,0,'a')],'empty-district-successor']
 ]){
  const next=assembled(source,blocks),before=JSON.stringify({source,blocks}),b=budget();
  const proof=p7DistrictConnectivityBlocker(source,plan(blocks),b);
  assert.equal(proof?.reason??null,reason);
  const topology=buildDistrictTopology(next),first=next.districts.find(d=>!districtIsConnected(d.blockIds,topology));
  assert.equal(proof?.districtId,first?.id);
  if(reason)assert.throws(()=>validateDistricts(next),/disconnected|unique blocks/);
  else assert.equal(validateDistricts(next),next);
  assert.equal(JSON.stringify({source,blocks}),before);assert.ok(b.snapshot().work>0);
 }
});
test('Alternative candidate with connected districts remains eligible; insufficient or invalid input never asserts a proof',()=>{
 const source=city(),split=[rect('1',0,0,'a'),rect('2',2,0,'a'),rect('3',1,0,'b')];
 assert.ok(p7DistrictConnectivityBlocker(source,plan(split),budget()));
 const corrected=split.map(b=>({...b,districtId:b.id==='1'?'a':'b'}));
 assert.equal(p7DistrictConnectivityBlocker(source,plan(corrected),budget()),null);
 assert.equal(p7DistrictConnectivityBlocker({...source,districtState:{status:'unassigned'}},plan(split),budget()),null);
 assert.equal(p7DistrictConnectivityBlocker(source,{status:'refused'},budget()),null);
 assert.equal(p7DistrictConnectivityBlocker(source,plan([{...split[0],districtId:'unknown'}]),budget()),null);
 assert.throws(()=>p7DistrictConnectivityBlocker(source,plan(split),budget(2)),LareBudgetExceeded);
});

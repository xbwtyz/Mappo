// Same-run scheduling only. Original browser witnesses and native budgets stay intact.
import assert from 'node:assert/strict';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {verifyCoronationBrowserReceipt} from './royal-coronation.mjs';
import {verifyInactiveTwoKBrowserReceipt} from './native-inactive-two-k.mjs';
export function scoutExecutionLanes(inactiveTwoK=false,{coronation=false}={}){
 if(typeof inactiveTwoK!=='boolean')throw Error('Invalid inactive browser scope');
 if(typeof coronation!=='boolean'||coronation&&!inactiveTwoK)throw Error('Invalid Coronation worker scope');
 const lanes=inactiveTwoK?['scout','inactive-chromium','inactive-firefox']:['scout'];
 return coronation?[...lanes,...['chromium','firefox'].flatMap(engine=>['stretched','sparse','complex'].map(layout=>'coronation-'+engine+'-'+layout))]:lanes;
}
export function combineScoutWorkers(workers,manifest,identity,{inactiveTwoK=false,nativeIdentity=null,coronation=false,coronationInputs=null}={}){
 const expected=scoutExecutionLanes(inactiveTwoK,{coronation});assert.equal(identity.tier,'scout');assert.equal(workers.length,expected.length);
 assert.deepEqual(workers.map(w=>w.lane).sort(),[...expected].sort());const core=workers.find(w=>w.lane==='scout').payload;
 assert.equal(core.version,3);assert.equal(core.tier,'scout');assert.equal(core.mode,'scout');for(const k of ['source','runId','attempt'])assert.equal(core[k],identity[k]);assert.deepEqual(core.manifest,manifest);verifyScoutWitnesses(core.results);verifyRotationWitnesses(core.representativeRotation,'scout');
 if(inactiveTwoK){assert(nativeIdentity);for(const engine of ['chromium','firefox'])verifyInactiveTwoKBrowserReceipt(workers.find(w=>w.lane==='inactive-'+engine).payload,{...nativeIdentity,source:identity.source,runId:identity.runId,attempt:identity.attempt,engine});}
 if(coronation){assert(coronationInputs);for(const engine of ['chromium','firefox']){
  const parts=coronationInputs.map(input=>{const part=workers.find(w=>w.lane==='coronation-'+engine+'-'+input.layout).payload;verifyCoronationBrowserReceipt(part,{...nativeIdentity,...identity,engine},[input],{layouts:[input.layout]});return part;});
  const merged={...parts[0],rows:parts.flatMap(x=>x.rows)};merged.status=merged.rows.every(x=>x.status==='passed')?'passed':'partial';verifyCoronationBrowserReceipt(merged,{...nativeIdentity,...identity,engine},coronationInputs);
 }}
 return core;
}

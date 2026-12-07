// Same-run scheduling only. Original browser witnesses and native budgets stay intact.
import assert from 'node:assert/strict';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {verifyInactiveTwoKBrowserReceipt} from './native-inactive-two-k.mjs';
export function scoutExecutionLanes(inactiveTwoK=false){
 if(typeof inactiveTwoK!=='boolean')throw Error('Invalid inactive browser scope');
 return inactiveTwoK?['scout','inactive-chromium','inactive-firefox']:['scout'];
}
export function combineScoutWorkers(workers,manifest,identity,{inactiveTwoK=false,nativeIdentity=null}={}){
 const expected=scoutExecutionLanes(inactiveTwoK);assert.equal(identity.tier,'scout');assert.equal(workers.length,expected.length);
 assert.deepEqual(workers.map(w=>w.lane).sort(),[...expected].sort());const core=workers.find(w=>w.lane==='scout').payload;
 assert.equal(core.version,3);assert.equal(core.tier,'scout');assert.equal(core.mode,'scout');for(const k of ['source','runId','attempt'])assert.equal(core[k],identity[k]);assert.deepEqual(core.manifest,manifest);verifyScoutWitnesses(core.results);verifyRotationWitnesses(core.representativeRotation,'scout');
 if(inactiveTwoK){assert(nativeIdentity);for(const engine of ['chromium','firefox'])verifyInactiveTwoKBrowserReceipt(workers.find(w=>w.lane==='inactive-'+engine).payload,{...nativeIdentity,source:identity.source,runId:identity.runId,attempt:identity.attempt,engine});}
 return core;
}

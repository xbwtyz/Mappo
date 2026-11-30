import test from 'node:test';
import assert from 'node:assert/strict';
import {freshStageBudget,freshBoundaryReplayEnabled,freshBoundaryRecipes} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryAnchorRelaxation} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
import {retainedReplayStats,P7_RETAINED_REPLAY_LIMITS} from '../scripts/development/research/ares-p7-retained-replay.mjs';
const limits={work:64000000,stateExpansions:262144};
const root=reuseBoundaryReplay=>freshStageBudget(limits,null,{exactIntentPreparation:true,reuseBoundaryReplay});
const strip=x=>Array.isArray(x)?x.map(strip):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k])=>!['stats','elapsedMs'].includes(k)).map(([k,v])=>[k,strip(v)])):x;
test('Retained replay purpose is isolated and inherited; ordinary sessions stay fresh',()=>{
 const a=root(true),z=root(false);
 assert.equal(freshBoundaryReplayEnabled(a),true);assert.equal(freshBoundaryReplayEnabled(z),false);
 assert.equal(freshStageBudget(limits,z),z);assert.equal(freshBoundaryReplayEnabled(z),false);
 assert.equal(freshBoundaryReplayEnabled(freshStageBudget(limits)),false);
 assert.throws(()=>freshStageBudget(limits,null,{reuseBoundaryReplay:'yes'}),/Invalid boundary replay/);
 assert.equal(retainedReplayStats(a).hits,0);assert.equal(retainedReplayStats(z).entries,0);
});
test('Shared replay preserves full anchor result and reduces charged work in independent exact sessions',async()=>{
 let hits=0,baseline=0,candidate=0;
 const recipes=freshBoundaryRecipes().filter(r=>/-0[123]$/.test(r.id));
 for(const {id} of recipes){
  const a=root(false),z=root(true);
  const old=await measureBoundaryAnchorRelaxation(id,{research:true,relaxBoundaryAnchors:true,parent:a});
  const next=await measureBoundaryAnchorRelaxation(id,{research:true,relaxBoundaryAnchors:true,parent:z});
  assert.deepEqual(strip(next),strip(old),id);
  const s=retainedReplayStats(z);assert.equal(retainedReplayStats(a).entries,0);
  assert.ok(s.entries<=P7_RETAINED_REPLAY_LIMITS.entries&&s.records<=P7_RETAINED_REPLAY_LIMITS.records);
  assert.ok(s.lookupWork+s.storageWork<=z.snapshot().work);
  hits+=s.hits;baseline+=a.snapshot().work;candidate+=z.snapshot().work;
  if(hits>=3)break;
 }
 assert.ok(hits>=1,'Expected repeated completed retained replay');
 assert.ok(candidate<baseline,'Shared replay must save net work');
});

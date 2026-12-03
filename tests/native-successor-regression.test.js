import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEGACY_ANCHOR,LEGACY_TREE,SUCCESSOR_NATIVE,SUCCESSOR_SHARED} from '../scripts/development/native-successor-inventory.mjs';
import {deriveSuccessorPlan,verifySuccessorPlan,verifySuccessorReports} from '../scripts/development/native-successor-regression.mjs';
const source='a'.repeat(40),identity={source,runId:'42',attempt:'1',tier:'scout'};
const inventory={version:1,head:source,legacyAnchor:LEGACY_ANCHOR,legacyTree:LEGACY_TREE,native:SUCCESSOR_NATIVE,shared:SUCCESSOR_SHARED,historical:['tests/old-engine.test.js']};
const weights=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
const plan=deriveSuccessorPlan(inventory,weights,identity);
const manifest={source,sha256:'b'.repeat(64),bytes:123,stage:'NW-09 development preview'};
const counts=n=>({tests:n,passed:n,failed:0,cancelled:0,skipped:0,todo:0});
const envelopes=plan.execution.groups.map(g=>({version:1,...identity,shard:g.shard,lane:g.lane,manifest:{...manifest},
 report:{version:1,source,runId:'42',attempt:'1',shard:g.shard,shards:plan.execution.shards,node:'v22',platform:'linux',arch:'x64',parallelism:4,exitCode:0,
  files:g.files.map(file=>({file,duration_ms:1,success:true,counts:counts(1)})),total:{success:true,duration_ms:1,counts:counts(g.files.length)}}}));
test('successor regression plans all native and shared files, not historical candidates',()=>{
 assert.deepEqual(plan.tests,[...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED].sort());
 assert.deepEqual(plan.execution.groups.flatMap(g=>g.files).sort(),plan.tests);
 assert(!plan.tests.includes(inventory.historical[0]));
 assert.deepEqual(verifySuccessorPlan(plan,inventory,weights,identity),plan);
 const proof=verifySuccessorReports(plan,envelopes,manifest,inventory,weights,identity);
 assert.equal(proof.activeFiles,plan.tests.length);assert.equal(proof.historicalCount,1);
 assert.equal(proof.fullExperimentalCorpus,false);
 assert.equal(proof.node.tests,plan.tests.length);
 assert.equal(deriveSuccessorPlan(inventory,weights,{...identity,tier:'grand'}).tier,'grand');
 for(const tier of [undefined,'','full'])assert.throws(()=>deriveSuccessorPlan(inventory,weights,{...identity,tier}),/Invalid/);
});
test('successor rejects narrowed plans, stale reports, wrong lanes and substituted builds',()=>{
 for(const mutate of [p=>p.tests.pop(),p=>p.execution.groups[0].files.pop(),p=>p.historical.pop(),p=>p.tier='grand',p=>p.attempt='2']){
  const bad=structuredClone(plan);mutate(bad);assert.throws(()=>verifySuccessorPlan(bad,inventory,weights,identity),/differs/);
 }
 for(const mutate of [e=>e[0].source='c'.repeat(40),e=>e[0].tier='grand',e=>e[0].attempt='2',e=>e[0].manifest.sha256='c'.repeat(64),e=>e[0].lane='wrong',e=>e[0].report.files.pop(),e=>e[0].report.exitCode=1,e=>e[0].report.runId='43',e=>e[0].report.files[0].counts.failed=1,e=>e[0]=e[1]]){
  const bad=structuredClone(envelopes);mutate(bad);assert.throws(()=>verifySuccessorReports(plan,bad,manifest,inventory,weights,identity));
 }
 assert.throws(()=>verifySuccessorReports(plan,envelopes.slice(1),manifest,inventory,weights,identity));
 assert.throws(()=>verifySuccessorReports(plan,envelopes,{...manifest,source:'d'.repeat(40)},inventory,weights,identity));
 const empty=structuredClone(envelopes);empty[0].report.files[0].counts=counts(0);empty[0].report.total.counts=counts(empty[0].report.files.length-1);
 assert.throws(()=>verifySuccessorReports(plan,empty,manifest,inventory,weights,identity),/no executed cases/);
});

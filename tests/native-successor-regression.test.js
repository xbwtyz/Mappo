import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEGACY_ANCHOR,LEGACY_TREE,SUCCESSOR_NATIVE,SUCCESSOR_SHARED} from '../scripts/development/native-successor-inventory.mjs';
import {deriveSuccessorPlan,verifySuccessorPlan,verifySuccessorReports,verifySuccessorCombined} from '../scripts/development/native-successor-regression.mjs';
import {SCOUT_WITNESSES} from '../scripts/development/native-browser-tiers.mjs';
import {rotationCases} from '../scripts/development/native-browser-rotation.mjs';
const source='a'.repeat(40),identity={source,runId:'42',attempt:'1',tier:'scout'};
const inventory={version:1,head:source,legacyAnchor:LEGACY_ANCHOR,legacyTree:LEGACY_TREE,native:SUCCESSOR_NATIVE,shared:SUCCESSOR_SHARED,historical:['tests/old-engine.test.js']};
const weights=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
const plan=deriveSuccessorPlan(inventory,weights,identity);
const manifest={source,sha256:'b'.repeat(64),bytes:123,stage:'NW-09 development preview'};
const counts=n=>({tests:n,passed:n,failed:0,cancelled:0,skipped:0,todo:0});
const envelopes=plan.execution.groups.map(g=>({version:1,...identity,shard:g.shard,lane:g.lane,manifest:{...manifest},
 report:{version:1,source,runId:'42',attempt:'1',shard:g.shard,shards:plan.execution.shards,node:'v22.23.5',platform:'linux',arch:'x64',parallelism:4,exitCode:0,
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


test('successor hosted candidate is opt-in Scout only, not a full or release gate',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 for(const part of ["branches: ['feature/new-world-native-foundation']","'[native-successor-scout]'","MAPPO_SUCCESSOR_TIER: scout","gh api repos/xbwtyz/Mappo/pulls/165","fetch-depth: 0","native-successor-regression.mjs plan","native-successor-regression.mjs lane","native-successor-regression.mjs run","native-successor-regression.mjs combined","needs: [plan, node, browser]","test \"$NODE_RESULT\" = success","steps.lane.outputs.lane != 'native'","npm run build","github.run_attempt"])assert(workflow.includes(part),part);
 assert(!workflow.includes('workflow_dispatch:'));assert(!workflow.includes('merge_group:'));assert(!workflow.includes('MAPPO_SUCCESSOR_TIER: grand'));
 const script=readFileSync(new URL('../scripts/development/native-successor-regression.mjs',import.meta.url),'utf8');
 assert(script.includes("appendFileSync(env.GITHUB_OUTPUT,'matrix='"));
 assert(script.includes("mode==='lane'"));
 assert(script.includes("appendFileSync(env.GITHUB_OUTPUT,'lane='+group.lane"));
});


test('combined successor evidence independently binds Node and browser Scout to the same source, run, attempt and artifact',()=>{
 const browser={version:3,...identity,mode:'scout',manifest:{...manifest},
  results:['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),
  representativeRotation:['chromium','firefox'].map(browser=>({browser,trials:rotationCases('scout').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))};
 const proof=verifySuccessorCombined(plan,envelopes,browser,manifest,inventory,weights,identity);
 assert.equal(proof.node.activeFiles,plan.tests.length);
 assert.equal(proof.browser.representativeTrials,2);
 assert.deepEqual(proof.browser.engines,['chromium','firefox']);
 assert.equal(proof.fullBrowserCoverage,false);assert.equal(proof.fullExperimentalCorpus,false);assert.equal(proof.legacyGateCredit,false);
 for(const mutate of [b=>b.version=2,b=>b.mode='vanguard-rotation',b=>b.source='d'.repeat(40),b=>b.runId='43',b=>b.attempt='2',b=>b.manifest.sha256='c'.repeat(64),b=>b.results.pop(),b=>b.results[0].archive=false,b=>b.representativeRotation[0].trials[0].accepted=false]){
  const bad=structuredClone(browser);mutate(bad);assert.throws(()=>verifySuccessorCombined(plan,envelopes,bad,manifest,inventory,weights,identity));
 }
 assert.throws(()=>verifySuccessorCombined(plan,envelopes.slice(1),browser,manifest,inventory,weights,identity));
 assert.throws(()=>verifySuccessorCombined(plan,envelopes,browser,manifest,inventory,weights,{...identity,tier:'grand'}),/Scout tier/);
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 for(const part of ['MAPPO_PREVIEW_MODE: scout','browser-scout-evidence.json','successor-browser-','successor-combined-evidence.json','node scripts/development/native-standalone.mjs --verify','test "$BROWSER_RESULT" = success'])assert(workflow.includes(part),part);
});


test('Royal Guard rejects skip-only, TODO, inconsistent per-file and aggregate outcome evidence',()=>{
 const bads=[
  r=>{r.files[0].counts.passed=0;r.files[0].counts.skipped=1;r.total.counts.passed--;r.total.counts.skipped++;},
  r=>{r.files[0].counts.passed=0;r.files[0].counts.todo=1;r.total.counts.passed--;r.total.counts.todo++;},
  r=>{r.files[0].counts.passed=0;r.total.counts.passed--;},
  r=>{r.files[0].counts.passed=2;r.total.counts.passed++;},
  r=>{r.total.counts.passed--;r.total.counts.skipped++;},
  r=>{r.total.counts.todo=1;}
 ];
 for(const mutate of bads){
  const bad=structuredClone(envelopes);mutate(bad[0].report);
  assert.throws(()=>verifySuccessorReports(plan,bad,manifest,inventory,weights,identity),/Unexecuted or inconsistent|outcome counts differ/);
 }
 assert.equal(verifySuccessorReports(plan,envelopes,manifest,inventory,weights,identity).node.tests,plan.tests.length);
});


test('Royal Inquisition: rejects foreign environments, contradictory evidence and incomplete rotation receipts',()=>{
 const browser={version:3,...identity,mode:'scout',manifest:{...manifest},
  results:['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),
  representativeRotation:['chromium','firefox'].map(browser=>({browser,trials:rotationCases('scout').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))};
 assert.equal(verifySuccessorCombined(plan,envelopes,browser,manifest,inventory,weights,identity).browser.representativeTrials,2);
 for(const mutate of [r=>r.forEach(e=>e.report.node='v22.0.0'),r=>r.forEach(e=>e.report.platform='win32'),r=>r.forEach(e=>e.report.arch='arm64'),r=>r[0].fullBrowserCoverage=true,r=>r[0].report=null]){
  const bad=structuredClone(envelopes);mutate(bad);
  assert.throws(()=>verifySuccessorCombined(plan,bad,browser,manifest,inventory,weights,identity));
 }
 for(const mutate of [b=>b.fullBrowserCoverage=true,b=>b.representativeRotation[0].extra=true,b=>delete b.representativeRotation[0].trials[0].reviewWork,b=>b.representativeRotation[0].trials[0].applyWork=4000001,b=>b.representativeRotation[0].trials[0].reviewWork=-1,b=>b.representativeRotation[0].trials[0].elapsedMs=-1,b=>b.representativeRotation.forEach(r=>r.trials[0].effects=[]),b=>b.representativeRotation.forEach(r=>r.trials[0].effects[0].action='retire'),b=>b.representativeRotation.forEach(r=>r.trials[0].strategy='')]){
  const bad=structuredClone(browser);mutate(bad);
  assert.throws(()=>verifySuccessorCombined(plan,envelopes,bad,manifest,inventory,weights,identity));
 }
});

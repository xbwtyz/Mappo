import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {PILOT_APPROVAL,PILOT_FILES,PILOT_ARCHIVE_TREE,exactPilotPaths,parseRetirementDiff,verifyPilotRetirement,inspectPilotRetirement,DIST_APPROVAL,DIST_FILES,exactRetirementPaths,verifyDistributionRetirement,inspectApprovedRetirement} from '../scripts/development/native-retirement-permit.mjs';
import {execFileSync} from 'node:child_process';
import {literalNames,referenceClass,auditDistReferences,emitAudit} from '../scripts/development/native-dist-reference-audit.mjs';
import {researchReferenceClass,researchDisposition,auditResearchReferences,emitResearchAudit} from '../scripts/development/native-research-reference-audit.mjs';
import {credentialKinds,workflowFindings,auditCounts} from '../scripts/development/native-security-sentinel.mjs';
import { nativeFoundationRoute, changeRange, selectTests, verifiedMainRun, MAIN_JOBS, adaptiveFocusGroups, verifyFocusPlan, verifyFocusReports, NATIVE_SMOKE_TESTS, verifyNativeSmoke, nativeBuildLane, partitionNativeGroups, focusedShardBuildLane } from '../scripts/ci-focused.mjs';
const head='a'.repeat(40),before='b'.repeat(40),main='c'.repeat(40),old='d'.repeat(40);
const range={head,before,parents:[before,main],mainAncestor:main,verifiedMain:main,isAncestor:()=>true};
test('only a verified exact-main two-parent reconciliation narrows the range',()=>{
  assert.deepEqual(changeRange(range),{base:main,mode:'verified-main-reconciliation'});
  for(const delta of [{verifiedMain:null},{verifiedMain:old},{mainAncestor:null},{parents:[before,main,old]},{parents:[old,main]}])
    assert.deepEqual(changeRange({...range,...delta}),{base:before,mode:'push-range'});
});
test('linear and multi-commit pushes use the actual before SHA, not HEAD parent',()=>{
  assert.deepEqual(changeRange({...range,parents:[old]}),{base:before,mode:'push-range'});
  assert.deepEqual(changeRange({...range,isAncestor:()=>false}),{base:null,mode:'conservative-inventory'});
  assert.deepEqual(changeRange({...range,before:head}),{base:null,mode:'conservative-inventory'});
  assert.throws(()=>changeRange({...range,head:'bad'}));
});
test('new branches narrow only from a verified main parent',()=>{
  const x={...range,before:'0'.repeat(40),parents:[main]};
  assert.deepEqual(changeRange(x),{base:main,mode:'verified-new-branch'});
  assert.deepEqual(changeRange({...x,verifiedMain:null}),{base:null,mode:'conservative-inventory'});
});
test('main evidence requires the exact successful push and every same-attempt mandatory job',()=>{
  const run={head_sha:main,head_branch:'main',event:'push',name:'Mappo CI',status:'completed',conclusion:'success',id:12,run_attempt:2};
  const jobs=MAIN_JOBS.map(name=>({name,run_id:12,run_attempt:2,status:'completed',conclusion:'success'}));
  const report={total_count:jobs.length,jobs};
  assert.equal(verifiedMainRun(main,run,report),true);
  for(const delta of [{head_sha:old},{event:'pull_request'},{head_branch:'other'},{conclusion:'cancelled'},{status:'in_progress'},{run_attempt:1}])
    assert.equal(verifiedMainRun(main,{...run,...delta},report),false);
  for(const delta of [{jobs:jobs.slice(1)},{total_count:99},{jobs:[...jobs.slice(1),jobs[1]]},{jobs:[{...jobs[0],conclusion:'skipped'},...jobs.slice(1)]},{jobs:[{...jobs[0],run_attempt:1},...jobs.slice(1)]}])
    assert.equal(verifiedMainRun(main,run,{...report,...delta}),false);
});
const inv=['build','core','persistence','ci-trigger','road-preview','ci-focused','dev-opt-sre-pilot','spatial-recovery-quality','road-group-b1','property-edit','building-validation','schema11-migration','geometry','workspace','other'].map(x=>'tests/'+x+'.test.js');
test('infrastructure branch retains smoke and own tests without unrelated heavy SRE files',()=>{
  const p=selectTests(['.github/workflows/ci-fast.yml','scripts/ci-focused.mjs','tests/dev-opt-sre-pilot.test.js','docs/plans/dev-opt/approved-plan.md'],inv);
  assert.deepEqual(p.profiles,['infrastructure']);
  for(const n of ['build','core','persistence','ci-trigger','road-preview','ci-focused','dev-opt-sre-pilot']) assert.ok(p.tests.includes('tests/'+n+'.test.js'));
  assert.ok(!p.tests.includes('tests/spatial-recovery-quality.test.js'));
});
test('directly modified tests and cross-domain profiles are always included',()=>{
  assert.ok(selectTests(['tests/other.test.js'],inv).tests.includes('tests/other.test.js'));
  const p=selectTests(['src/editor/road-application.js'],inv);
  for(const n of ['spatial-recovery-quality','road-group-b1','property-edit','building-validation','schema11-migration']) assert.ok(p.tests.includes('tests/'+n+'.test.js'));
  assert.ok(selectTests(['src/core/spatial-recovery-quality.js'],inv).tests.includes('tests/spatial-recovery-quality.test.js'));
  assert.ok(selectTests(['src/data/project-format.js'],inv).tests.includes('tests/schema11-migration.test.js'));
  assert.ok(selectTests(['styles/editor.css'],inv).tests.includes('tests/workspace.test.js'));
});
test('unknown, shared, deleted fixture, and missing range escalate; direct tests cannot vanish silently',()=>{
  for(const path of ['src/core/geometry.js','src/core/validate-layout.js','tests/fixtures/new.json','scripts/build.mjs','unknown/path']) {
    const p=selectTests([path],inv);
    assert.deepEqual(p.profiles,['all']);assert.deepEqual(p.tests,[...inv].sort());
  }
  assert.deepEqual(selectTests([],inv,true).tests,[...inv].sort());
  assert.deepEqual(selectTests(['tests/deleted.test.js'],inv).tests,[...inv].sort());
  assert.throws(()=>selectTests([],inv.slice(1)),/Missing required smoke/);
  assert.throws(()=>selectTests([], [...inv,inv[0]]),/Duplicate/);
});
test('workflow retains parity, exact gate precedence, and independent full CI',()=>{
  const quick=readFileSync(new URL('../.github/workflows/ci-fast.yml',import.meta.url),'utf8');
  const full=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
  assert.doesNotMatch(quick,/runner\.temp/);
  assert.match(quick,/fetch-depth: 0/);assert.match(quick,/run: node scripts\/ci-trigger\.mjs fast/);
  assert.match(quick,/run: node scripts\/ci-focused\.mjs plan/);
  assert.match(quick,/run: node scripts\/ci-focused\.mjs syntax/);
  assert.match(quick,/run: node scripts\/ci-focused\.mjs test/);
  assert.match(quick,/git diff --exit-code -- index\.html/);
  assert.match(full,/shard: \[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16\]/);assert.match(full,/suite: \[desktop, roads, property, integration\]/);
  assert.match(full,/name: Build, Node tests and browser QA/);
});

test('sixteen-runner current gate rejects old or mixed architecture and missing late shards',()=>{
  const run={head_sha:main,head_branch:'main',event:'push',name:'Mappo CI',status:'completed',conclusion:'success',id:12,run_attempt:2};
  const jobs=MAIN_JOBS.map(name=>({name,run_id:12,run_attempt:2,status:'completed',conclusion:'success'}));
  assert.equal(MAIN_JOBS.length,22);
  const oldJobs=jobs.filter(j=>!j.name.startsWith('Node regression')).concat([1,2].map(i=>({...jobs[0],name:'Node regression (shard '+i+'/2)'})));
  assert.equal(verifiedMainRun(main,run,{total_count:oldJobs.length,jobs:oldJobs}),false);
  assert.equal(verifiedMainRun(main,run,{total_count:oldJobs.length,jobs:oldJobs},2),true);
  for(const changed of [jobs.filter(j=>j.name!=='Node regression (shard 16/16)'),[...jobs,oldJobs.at(-1)],jobs.map(j=>j.name==='Node regression (shard 16/16)'?{...j,run_attempt:1}:j)]){
    assert.equal(verifiedMainRun(main,run,{total_count:changed.length,jobs:changed}),false);
  }
});

test('adaptive focused assignment keeps selected files exactly once and rejects stale or tampered plans',()=>{
  const weights=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
  const light=adaptiveFocusGroups(weights,['tests/ci-trigger.test.js']);
  assert.equal(light.shards,1);
  const broad=adaptiveFocusGroups(weights,weights.files.map(x=>x.file),{broad:true});
  assert.equal(broad.shards,16);
  const selection=selectTests(['scripts/build.mjs'],inv);
  const execution=adaptiveFocusGroups(weights,selection.tests,{broad:true});
  const plan={version:2,head,runId:'42',attempt:'1',base:before,changedPaths:['scripts/build.mjs'],...selection,execution};
  const context={head,runId:'42',attempt:'1',inventory:inv,weights};
  assert.deepEqual(verifyFocusPlan(plan,context),execution);
  assert.deepEqual(execution.groups.flatMap(g=>g.files).sort(),selection.tests);
  for(const change of [x=>x.attempt='2',x=>x.head=old,x=>x.tests.pop(),x=>x.execution.groups[0].files.pop()]){
    const bad=structuredClone(plan);change(bad);assert.throws(()=>verifyFocusPlan(bad,context));
  }
  const counts={tests:1,passed:1,failed:0,cancelled:0,skipped:0,todo:0};
  const reports=execution.groups.map(g=>({version:1,source:head,runId:'42',attempt:'1',shard:g.shard,shards:execution.shards,node:'v22',platform:'linux',arch:'x64',parallelism:4,exitCode:0,
    files:g.files.map(file=>({file,duration_ms:1,success:true,counts})),total:{success:true,duration_ms:1,counts:{...counts,tests:g.files.length,passed:g.files.length}}}));
  assert.equal(verifyFocusReports(plan,reports).files.length,selection.tests.length);
  assert.throws(()=>verifyFocusReports(plan,reports.slice(1)));
  const bad=structuredClone(reports);bad[0].attempt='2';assert.throws(()=>verifyFocusReports(plan,bad));
});
test('adaptive focused workflow preserves light path and requires parallel completeness',()=>{
  const quick=readFileSync(new URL('../.github/workflows/ci-fast.yml',import.meta.url),'utf8');
  assert.match(quick,/max-parallel: 16/);
  assert.match(quick,/needs: \[fast, parallel\]/);
  assert.match(quick,/node scripts\/ci-focused\.mjs complete/);
  assert.match(quick,/test "\$PARALLEL_RESULT" = success/);
  assert.match(quick,/focused-plan-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}/);
});

test('focused plan upload uses the runtime-resolved step output, not runner context',()=>{
  const quick=readFileSync(new URL('../.github/workflows/ci-fast.yml',import.meta.url),'utf8');
  const planner=readFileSync(new URL('../scripts/ci-focused.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(quick,/runner\.temp/);
  assert.match(quick,/path: \$\{\{ steps\.plan\.outputs\.plan_path \}\}/);
  assert.match(planner,/plan_path='\+planPath\(env\)/);
});

test('isolated visualization workflow and renderer changes select all visual and infrastructure suites, not unrelated engines',()=>{
  const visual=['research-atlas-clearance','research-atlas-full','research-atlas-html','research-city-land','research-city-svg','research-roadkill-replay','research-visuals-export'].map(n=>'tests/'+n+'.test.js');
  const inventory=[...inv,...visual];
  const expected=selectTests(['scripts/ci-focused.mjs'],inventory).tests.concat(visual).sort();
  for(const path of ['.github/workflows/research-visuals.yml',
    ...['atlas-browser-qa','atlas-html','city-svg','export-roadkill-atlas','roadkill-replay','verify-atlas'].map(n=>'scripts/development/research/visualization/'+n+'.mjs'),...visual]){
    const p=selectTests([path],inventory);
    assert.deepEqual(p.profiles,['infrastructure','research-visualization']);
    assert.deepEqual(p.tests,expected);
    assert.ok(!p.tests.includes('tests/spatial-recovery-quality.test.js'));
  }
  const mixed=selectTests(['.github/workflows/research-visuals.yml','src/core/geometry.js'],inventory);
  assert.ok(mixed.profiles.includes('all'));assert.deepEqual(mixed.tests,[...inventory].sort());
  const unknown=selectTests(['.github/workflows/research-visuals-extra.yml'],inventory);
  assert.deepEqual(unknown.profiles,['all']);assert.deepEqual(unknown.tests,[...inventory].sort());
  assert.deepEqual(selectTests(['.github/workflows/research-visuals.yml'],inventory,true).tests,[...inventory].sort());
  assert.deepEqual(selectTests(['tests/research-atlas-deleted.test.js'],inventory).profiles,['all']);
  const roads=selectTests(['.github/workflows/research-visuals.yml','src/editor/road-application.js'],inventory);
  assert.ok(roads.tests.includes('tests/spatial-recovery-quality.test.js'));
  assert.ok(visual.every(x=>roads.tests.includes(x)));
  assert.deepEqual(selectTests(['docs/research/evidence/archive.json'],inventory).profiles,[]);
});

test('isolated ARES worker and BB02 archive changes select their exact draft regression suites',()=>{
  const worker=['ares-road-commit-plan','ares-road-recovery-mounted','ares-p7-operation-input','ares-diagnostic-replay','ares-p7-retained-replay','ares-standard-refusal-replay'].map(n=>'tests/'+n+'.test.js');
  const topology=['linear','organic','planned','radial'].map(n=>'tests/ares-p7-border-broadening-topology-'+n+'.test.js');
  const inventory=[...inv,...worker,...topology];
  const base=selectTests(['scripts/ci-focused.mjs'],inventory).tests;
  for(const path of ['scripts/bundle-isolated-worker.mjs','src/worker/ares-recovery-worker.js','src/editor/ares-recovery-worker-client.js','src/editor/ares-road-recovery-mounted.js','src/editor/ares-road-commit-plan.js','scripts/development/research/ares-p7-browser-recovery.mjs']){
    const p=selectTests([path],inventory);
    assert.deepEqual(p.profiles,['ares-isolated-worker','infrastructure']);
    assert.deepEqual(p.tests,[...new Set([...base,...worker])].sort());
  }
  for(const path of ['scripts/development/research/ares-p7-border-broadening-topology.mjs','scripts/development/research/ares-p7-border-broadening-topology-register.mjs']){
    const p=selectTests([path],inventory);
    assert.deepEqual(p.profiles,['ares-bb02-topology','infrastructure']);
    assert.deepEqual(p.tests,[...new Set([...base,...topology])].sort());
  }
  const correction=selectTests(['scripts/ci-focused.mjs','tests/build.test.js','tests/ci-focused.test.js','scripts/development/research/ares-p7-border-broadening-topology.mjs'],inventory);
  assert.ok(topology.every(file=>correction.tests.includes(file)));
  for(const path of ['scripts/build.mjs','src/worker/unknown-worker.js','src/core/geometry.js'])
    assert.deepEqual(selectTests([path,'src/worker/ares-recovery-worker.js'],inventory).tests,[...inventory].sort());
  assert.deepEqual(selectTests(['src/worker/ares-recovery-worker.js'],inventory,true).tests,[...inventory].sort());
});

test('explicit bounded ARES interactive route includes exact Roads/SRE coverage and retry selection',()=>{
  const names=['ares-road-commit-plan','ares-road-recovery-mounted','ares-p7-operation-input','ares-diagnostic-replay','ares-p7-retained-replay','ares-standard-refusal-replay','ci-browser-suites','road-editor-acceptance','road-application','road-group-intent-b1','road-reconciliation-preview','spatial-recovery-mounted','spatial-recovery-review-gate','spatial-recovery-worker','draft-engine','selection-a1','undo-context','workspace-presentation','accepted-edit-history-d01','accepted-identity-session','secure-identity-host','identity-transaction','identity-verification','identity-structural-reservations','identity-road-bridge','district-workspace'];
  const inventory=[...new Set([...inv,...names.map(n=>'tests/'+n+'.test.js')])];
  const changed=['src/ui/road-inspection.js','src/editor/ares-road-recovery-mounted.js','scripts/ares-road-preview-browser-qa.mjs','tests/ares-road-recovery-mounted.test.js','index.html','dist/mappo-0.2.25-dev.html'];
  const expected=['ares-atomic-commit','ares-interactive-roads','ares-isolated-worker','infrastructure'];
  const selected=selectTests(changed,inventory,false,true);
  assert.deepEqual(selected.profiles,expected);
  for(const n of names)assert.ok(selected.tests.includes('tests/'+n+'.test.js'),n);
  for(const n of ['spatial-recovery-quality','building-validation','property-edit','geometry','other'])assert.ok(!selected.tests.includes('tests/'+n+'.test.js'),n);
  // The canceled integration run is replaced by an explicit same-scope
  // routing-only retry. All ARES and mounted regressions still execute.
  assert.deepEqual(selectTests(['scripts/ci-focused.mjs','tests/ci-focused.test.js'],inventory,false,true),selected);
  assert.ok(selectTests(changed,inventory).profiles.includes('buildings'));
  assert.deepEqual(selectTests(['scripts/ares-road-preview-browser-qa.mjs'],inventory).profiles,expected);
  for(const extra of ['src/core/geometry.js','scripts/build.mjs','tests/fixtures/changed.json','scripts/unknown.mjs']){
    const p=selectTests([...changed,extra],inventory,false,true);
    assert.ok(p.profiles.includes('all'),extra);assert.deepEqual(p.tests,[...inventory].sort());
  }
  const shared=['src/app.js','src/core/identity-transaction.js','src/core/accepted-identity-session.js',
    'src/core/accepted-edit-history-d01.js','src/editor/road-workspace.js'];
  assert.deepEqual(selectTests([...changed,...shared],inventory,false,true),selected);
  assert.deepEqual(selectTests([...changed,...shared],inventory).tests,[...inventory].sort());
  assert.deepEqual(selectTests([...changed,...shared,'src/core/secure-identity-host.js'],inventory,false,true).tests,[...inventory].sort());
  assert.ok(selectTests([...changed,'src/ui/controllers.js'],inventory,false,true).profiles.includes('buildings'));
  assert.deepEqual(selectTests(changed,inventory,true,true).tests,[...inventory].sort());
  assert.deepEqual(selectTests([...changed,'tests/deleted.test.js'],inventory,false,true).tests,[...inventory].sort());
  const weights=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
  const execution=adaptiveFocusGroups(weights,selected.tests);
  const plan={version:2,head,runId:'42',attempt:'1',base:before,changedPaths:changed,aresInteractive:true,...selected,execution};
  const context={head,runId:'42',attempt:'1',inventory,weights,aresInteractive:true};
  assert.deepEqual(verifyFocusPlan(plan,context),execution);
  assert.throws(()=>verifyFocusPlan(plan,{...context,aresInteractive:false}),/exact head/);
  assert.throws(()=>verifyFocusPlan({...plan,aresInteractive:false},context),/exact head/);
});

test('native foundation exact scope includes all native tests on a CI-only replacement push',()=>{
  const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
  const native=['tests/native-world-structure.test.js','tests/native-geometry.test.js','tests/schema-12-nw01-calibration.test.js'];
  const inventory=[...inv,...native];
  const correction=['scripts/ci-focused.mjs','tests/ci-focused.test.js','docs/contributing/ci-policy.md'];
  const cumulative=['src/native/world-structure.js','src/native/geometry.js',...native,...correction];
  const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:correction,inventory};
  assert.equal(nativeFoundationRoute(args),'isolated');
  const p=selectTests(correction,inventory,false,false,'isolated');
  assert.deepEqual(p.profiles,['infrastructure','native-foundation']);
  assert(native.every(f=>p.tests.includes(f)));
  assert(!p.tests.includes('tests/spatial-recovery-quality.test.js'));
  assert(!p.tests.includes('tests/geometry.test.js'));
  const future=selectTests(['src/native/geometry.js'],inventory,false,false,'isolated');
  assert.deepEqual(future.profiles,['native-foundation']);
  assert(native.every(f=>future.tests.includes(f)));
  assert(future.tests.includes('tests/ci-focused.test.js'));
  assert.deepEqual(selectTests(['src/native/geometry.js'],inventory).tests,[...inventory].sort());
  assert.deepEqual(selectTests(correction,inventory,true,false,'isolated').tests,[...inventory].sort());
  assert.deepEqual(selectTests([...correction,'tests/native-deleted.test.js'],inventory,false,false,'isolated').tests,[...inventory].sort());
  assert.equal(nativeFoundationRoute({...args,requested:false}),'none');
  for(const change of [{base:null},{mainTip:head},{baseline:head},{cumulative:correction},
    {cumulative:[...cumulative,'src/app.js']},{cumulative:[...cumulative,'src/core/geometry.js']},
    {cumulative:[...cumulative,'tests/other.test.js']},{cumulative:[...cumulative,'scripts/build.mjs']},
    {push:[...correction,'src/renderer/camera.js']},{inventory:inventory.filter(f=>f!==native[0])}]){
    assert.equal(nativeFoundationRoute({...args,...change}),'fallback');
    assert.deepEqual(selectTests(correction,inventory,false,false,'fallback').tests,[...inventory].sort());
  }
  const weights=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
  const execution=adaptiveFocusGroups(weights,p.tests,{nativeFoundation:'isolated'});
  const plan={version:2,head,runId:'42',attempt:'1',base:before,changedPaths:correction,nativeFoundation:'isolated',...p,execution};
  const context={head,runId:'42',attempt:'1',inventory,weights,nativeFoundation:'isolated'};
  assert.deepEqual(verifyFocusPlan(plan,context),execution);
  assert.throws(()=>verifyFocusPlan(plan,{...context,nativeFoundation:'fallback'}),/exact head/);
  assert.throws(()=>verifyFocusPlan({...plan,tests:plan.tests.filter(f=>f!==native[0])},context),/selected inventory/);
});

test('native preview-only tooling keeps native coverage without granting a shared app exemption',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const inventory=[...inv,'tests/native-world-structure.test.js','tests/native-preview.test.js'];
 const tools=['scripts/development/native-standalone.mjs','scripts/development/native-browser-qa.mjs','.github/workflows/native-preview.yml'];
 const paths=['src/native/preview-app.js',...tools,'tests/native-preview.test.js'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:paths,push:paths,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests(paths,inventory,false,false,'isolated').profiles,['native-foundation']);
 assert(selectTests(paths,inventory,false,false,'isolated').tests.includes('tests/native-world-structure.test.js'));
 assert.equal(nativeFoundationRoute({...args,cumulative:[...paths,'src/app.js']}),'fallback');
 assert.equal(nativeFoundationRoute({...args,push:[...paths,'scripts/build.mjs']}),'fallback');
});

test('native evidence archive stays isolated without granting arbitrary JSON or source exemptions',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const native=['tests/native-world-structure.test.js','tests/native-world-qualification-tiers.test.js'];
 const inventory=[...inv,...native],evidence=['docs/development/checkpoints/schema-12-nw10-cohort-v1.json','docs/development/checkpoints/schema-12-nw10-cohort-v2.json'];
 const cumulative=['src/native/world-structure.js',...native,...evidence,'scripts/ci-focused.mjs'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:['scripts/ci-focused.mjs'],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert(!selectTests(args.push,inventory,false,false,'isolated').tests.includes('tests/spatial-recovery-quality.test.js'));
 for(const file of ['docs/development/checkpoints/unknown.json','docs/development/checkpoints/schema-12-nw10-cohort-v3.json','src/core/geometry.js','scripts/build.mjs'])
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,file]}),'fallback');
});

test('Royal Procession exact tournament paths retain isolated native checks across canceled predecessor pushes',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const native=['tests/native-world-structure.test.js','tests/native-world-qualification-tiers.test.js'];
 const inventory=[...inv,...native];
 const tournament=['scripts/development/native-group-api-tournament.mjs','.github/workflows/royal-procession.yml','docs/development/checkpoints/schema-12-royal-procession-cohort-v1.json'];
 const cumulative=['src/native/world-structure.js',...native,...tournament,'scripts/ci-focused.mjs'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:['scripts/ci-focused.mjs','tests/ci-focused.test.js',tournament[1]],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const correction=selectTests(args.push,inventory,false,false,'isolated');
 assert.deepEqual(correction.profiles,['infrastructure','native-foundation']);
 assert(native.every(f=>correction.tests.includes(f)));
 assert(!correction.tests.includes('tests/spatial-recovery-quality.test.js'));
 for(const path of tournament){
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'isolated');
  const p=selectTests([path],inventory,false,false,'isolated');
  assert.deepEqual(p.profiles,['native-foundation']);
  assert(native.every(f=>p.tests.includes(f)));
  assert(!p.tests.includes('tests/geometry.test.js'));
 }
 for(const path of ['.github/workflows/unknown.yml','scripts/development/native-group-api-tournament-v2.mjs','docs/development/checkpoints/schema-12-royal-procession-cohort-v2.json','src/app.js']){
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,path]}),'fallback');
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'fallback');
  assert.deepEqual(selectTests([path],inventory,false,false,'isolated').tests,[...inventory].sort());
 }
 assert.equal(nativeFoundationRoute({...args,mainTip:head}),'fallback');
 assert.deepEqual(selectTests(args.push,inventory,false,false,'fallback').tests,[...inventory].sort());
});

// Royal Library: only the versioned public API manifest is an admitted JSON doc.
test('versioned Royal Library manifest retains isolated Scout qualification',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const native=['tests/native-world-structure.test.js','tests/native-public-api.test.js','tests/native-world-qualification-tiers.test.js'];
 const inventory=[...inv,...native];
 const manifests=['docs/api/0.18.0/manifest.json','docs/api/0.19.0/manifest.json'];
 const correction=['scripts/ci-focused.mjs','tests/ci-focused.test.js'];
 const cumulative=['src/native/public-api.js',...native,...manifests,...correction];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:correction,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const p=selectTests(correction,inventory,false,false,'isolated');
 assert.deepEqual(p.profiles,['infrastructure','native-foundation']);
 assert(native.every(f=>p.tests.includes(f)));assert(!p.tests.includes('tests/spatial-recovery-quality.test.js'));
 for(const path of manifests){assert.equal(nativeFoundationRoute({...args,push:[path]}),'isolated');assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['native-foundation']);}
 for(const path of ['docs/api/manifest.json','docs/api/latest/manifest.json','docs/api/0.18.0/other.json','docs/api/00.18.0/manifest.json','docs/api/0.18.0/schema.json','docs/unknown.json','src/core/geometry.js','scripts/build.mjs']){
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,path]}),'fallback');
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'fallback');
  assert.deepEqual(selectTests([path],inventory,false,false,'isolated').tests,[...inventory].sort());
 }
 assert.equal(nativeFoundationRoute({...args,mainTip:head}),'fallback');
});

test('exact Renaissance design documents preserve native Scout isolation and all guards',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const native=['tests/native-preview.test.js','tests/native-workbench.test.js','tests/native-public-api.test.js'];
 const inventory=[...inv,...native];
 const docs=['AGENTS.md','docs/designs/royal-renaissance/desktop.svg','docs/designs/royal-renaissance/ultrawide.svg'];
 const correction=['scripts/ci-focused.mjs','tests/ci-focused.test.js'];
 const cumulative=['src/native/preview-workbench.js',...native,...docs,...correction];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:correction,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const selected=selectTests(correction,inventory,false,false,'isolated');
 assert.deepEqual(selected.profiles,['infrastructure','native-foundation']);
 assert(native.every(path=>selected.tests.includes(path)));
 for(const path of docs){
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'isolated');
  const result=selectTests([path],inventory,false,false,'isolated');
  assert.deepEqual(result.profiles,['native-foundation']);
  assert(native.every(test=>result.tests.includes(test)));
 }
 for(const path of ['docs/designs/royal-renaissance/other.svg','docs/designs/royal-renaissance/desktop.svg.js',
  'docs/designs/other/desktop.svg','docs/designs/royal-renaissance/desktop.json','AGENTS.js',
  'src/app.js','src/core/geometry.js','scripts/build.mjs','.github/workflows/unknown.yml']){
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,path]}),'fallback',path);
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'fallback',path);
 }
 assert.equal(nativeFoundationRoute({...args,mainTip:head}),'fallback');
 assert.equal(nativeFoundationRoute({...args,baseline:head}),'fallback');
 assert.equal(nativeFoundationRoute({...args,inventory:inventory.filter(p=>p!==native[0])}),'fallback');
 assert.deepEqual(selectTests(correction,inventory,true,false,'isolated').tests,[...inventory].sort());
 assert.deepEqual(selectTests(correction,inventory,false,false,'fallback').tests,[...inventory].sort());
 assert.deepEqual(selectTests([...correction,'tests/native-deleted.test.js'],inventory,false,false,'isolated').tests,[...inventory].sort());
});

test('Fireproof exact browser helper retains isolated Scout across cumulative and corrective pushes',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const helper='scripts/development/native-browser-helpers.mjs',native=['tests/native-fireproof.test.js','tests/native-world-structure.test.js','tests/native-world-qualification-tiers.test.js'];
 const inventory=[...inv,...native],correction=['scripts/ci-focused.mjs','tests/ci-focused.test.js','docs/plans/0.4x/operation-fireproof.md','docs/contributing/ci-policy.md'];
 const cumulative=['src/native/preview-app.js','scripts/development/native-browser-qa.mjs',helper,...native,...correction];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:correction,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const result=selectTests(correction,inventory,false,false,'isolated');
 assert.deepEqual(result.profiles,['infrastructure','native-foundation']);assert(native.every(f=>result.tests.includes(f)));
 assert(!result.tests.includes('tests/spatial-recovery-quality.test.js'));assert(!result.tests.includes('tests/geometry.test.js'));
 for(const push of [[helper],[helper,native[0],'scripts/development/native-browser-qa.mjs']]){
  assert.equal(nativeFoundationRoute({...args,push}),'isolated');
  const selected=selectTests(push,inventory,false,false,'isolated');assert.deepEqual(selected.profiles,['native-foundation']);assert(native.every(f=>selected.tests.includes(f)));
 }
 for(const path of ['scripts/development/native-browser-helpers-v2.mjs','scripts/development/shared-browser-helpers.mjs','scripts/build.mjs','src/app.js','.github/workflows/unknown.yml']){
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,path]}),'fallback');
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'fallback');
  assert.deepEqual(selectTests([path],inventory,false,false,'isolated').tests,[...inventory].sort());
 }
 for(const change of [{mainTip:head},{baseline:head},{base:null},{inventory:inventory.filter(p=>p!==native[0])}])assert.equal(nativeFoundationRoute({...args,...change}),'fallback');
 assert.deepEqual(selectTests(correction,inventory,true,false,'isolated').tests,[...inventory].sort());
 assert.deepEqual(selectTests([...correction,'tests/native-deleted.test.js'],inventory,false,false,'isolated').tests,[...inventory].sort());
});


test('Housekeeping exact root README retains isolated Scout without admitting shared production paths',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const native=['tests/native-preview.test.js','tests/native-public-api.test.js'];
 const inventory=[...inv,...native],correction=['scripts/ci-focused.mjs','tests/ci-focused.test.js'];
 const cumulative=['src/native/preview-app.js',...native,'README.md',...correction];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative,push:correction,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const selected=selectTests(correction,inventory,false,false,'isolated');
 assert.deepEqual(selected.profiles,['infrastructure','native-foundation']);assert(native.every(f=>selected.tests.includes(f)));
 assert.equal(nativeFoundationRoute({...args,push:['README.md']}),'isolated');
 assert.deepEqual(selectTests(['README.md'],inventory,false,false,'isolated').profiles,['native-foundation']);
 for(const path of ['README.html','README-other.md','package.json','src/core/geometry.js','scripts/build.mjs','.github/workflows/unknown.yml']){
  assert.equal(nativeFoundationRoute({...args,cumulative:[...cumulative,path]}),'fallback');
  assert.equal(nativeFoundationRoute({...args,push:[path]}),'fallback');
 }
 for(const change of [{mainTip:head},{baseline:head},{base:null},{inventory:inventory.filter(p=>p!==native[0])}])assert.equal(nativeFoundationRoute({...args,...change}),'fallback');
});


test('Housekeeping minimum native smoke is explicit, mandatory, and additive to full native selection',()=>{
 const expected=['native-preview','native-town-generator','native-public-api','native-fireproof',
  'native-world-structure','native-world-geometry','native-world-relationships','native-world-authority',
  'native-world-archive','native-world-coordinator','native-world-connectivity-policy',
  'native-world-access-recovery-collection'].map(n=>'tests/'+n+'.test.js').sort();
 assert.deepEqual(NATIVE_SMOKE_TESTS,expected);assert(Object.isFrozen(NATIVE_SMOKE_TESTS));
 const extra=['tests/native-world-rotation.test.js','tests/schema-12-nw01-calibration.test.js'];
 const inventory=[...inv,...expected,...extra];
 const selected=selectTests(['src/native/preview-app.js'],inventory,false,false,'isolated').tests;
 assert.deepEqual(verifyNativeSmoke(inventory,selected),expected);
 for(const file of [...expected,...extra])assert(selected.includes(file));
 for(const file of inv.slice(0,5))assert(selected.includes(file));
 for(const file of expected){
  assert.throws(()=>verifyNativeSmoke(inventory.filter(p=>p!==file),selected),/Missing required native smoke/);
  assert.throws(()=>verifyNativeSmoke(inventory,selected.filter(p=>p!==file)),/Unselected required native smoke/);
 }
 assert.throws(()=>verifyNativeSmoke([...inventory,expected[0]],selected),/Invalid native smoke inventory/);
 assert.throws(()=>verifyNativeSmoke(inventory,[...selected,expected[0]]),/Invalid native smoke inventory/);
 const detached=verifyNativeSmoke(inventory,selected);detached.pop();assert.deepEqual(NATIVE_SMOKE_TESTS,expected);
});


test('Housekeeping native-only assignments separate audited tests from shared and unknown consumers without dropping coverage',()=>{
 const files=['tests/native-preview.test.js','tests/native-public-api.test.js','tests/native-world-structure.test.js',
  'tests/native-world-geometry.test.js','tests/native-world-archive.test.js','tests/build.test.js',
  'tests/schema-12-nw01-calibration.test.js','tests/native-world-qualification-tiers.test.js','tests/native-new-unreviewed.test.js'];
 const weights=files.map((file,i)=>({file,ms:(i+1)*1000}));
 assert.equal(nativeBuildLane(files.slice(0,5)),'native');
 for(const file of files.slice(5))assert.equal(nativeBuildLane([file]),'shared');
 assert.equal(nativeBuildLane(files),'shared');
 assert.throws(()=>nativeBuildLane([]),/Invalid build lane/);
 assert.throws(()=>nativeBuildLane([files[0],files[0]]),/Invalid build lane/);
 for(let shards=2;shards<=files.length;shards++){
  const groups=partitionNativeGroups(weights,shards);
  assert.equal(groups.length,shards);
  assert.deepEqual(groups.map(g=>g.shard),Array.from({length:shards},(_,i)=>i+1));
  assert.deepEqual(groups.flatMap(g=>g.files).sort(),[...files].sort());
  assert(groups.every(g=>g.files.every(f=>nativeBuildLane([f])===nativeBuildLane(g.files))));
  assert.equal(groups.reduce((n,g)=>n+g.ms,0),weights.reduce((n,w)=>n+w.ms,0));
  assert.deepEqual(partitionNativeGroups([...weights].reverse(),shards),groups);
 }
 assert.equal(nativeBuildLane(partitionNativeGroups(weights,1)[0].files),'shared');
 const zero=weights.map(w=>({...w,ms:0}));
 assert.deepEqual(partitionNativeGroups(zero,4).flatMap(g=>g.files).sort(),[...files].sort());
 const manifest=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));
 assert.deepEqual(adaptiveFocusGroups(manifest,files,{broad:true,nativeFoundation:'isolated'}),adaptiveFocusGroups(manifest,files,{broad:true}));
 const isolated=adaptiveFocusGroups(manifest,files,{nativeFoundation:'isolated'});
 assert.deepEqual(isolated.groups.flatMap(g=>g.files).sort(),[...files].sort());
 if(isolated.shards>1)assert(isolated.groups.every(g=>g.files.every(f=>nativeBuildLane([f])===nativeBuildLane(g.files))));
});


test('Housekeeping exact reconstructed shard lane admits only audited native isolated assignments',()=>{
 const native=['tests/native-preview.test.js','tests/native-world-geometry.test.js'];
 const shared=['tests/build.test.js','tests/schema-12-nw01-calibration.test.js'];
 const selection={nativeFoundation:'isolated',profiles:['native-foundation'],execution:{shards:2,groups:[{shard:1,files:native},{shard:2,files:shared}]}};
 assert.equal(focusedShardBuildLane(selection,1),'native');
 assert.equal(focusedShardBuildLane(selection,2),'shared');
 for(const route of ['none','fallback',undefined])assert.equal(focusedShardBuildLane({...selection,nativeFoundation:route},1),'shared');
 assert.equal(focusedShardBuildLane({...selection,profiles:['all','native-foundation']},1),'shared');
 assert.equal(focusedShardBuildLane({...selection,profiles:[]},1),'shared');
 for(const file of ['tests/native-new-unreviewed.test.js',...shared]){
  const mixed=structuredClone(selection);mixed.execution.groups[0].files.push(file);
  assert.equal(focusedShardBuildLane(mixed,1),'shared');
 }
 for(const shard of [0,3,1.5,NaN,'1'])assert.throws(()=>focusedShardBuildLane(selection,shard),/Invalid focused shard/);
 const malformed=structuredClone(selection);malformed.execution.groups[0].shard=2;
 assert.throws(()=>focusedShardBuildLane(malformed,1),/Invalid focused shard/);
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',path='.github/workflows/ci-fast.yml';
 const inventory=[...inv,...native,...shared.filter(f=>!inv.includes(f))];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 for(const bad of ['.github/workflows/ci.yml','.github/workflows/ci-fast-extra.yml','scripts/build.mjs']){
  assert.equal(nativeFoundationRoute({...args,push:[bad]}),'fallback');
 }
 const workflow=readFileSync(new URL('../.github/workflows/ci-fast.yml',import.meta.url),'utf8');
 assert(workflow.includes("if: steps.build-lane.outputs.lane != 'native'"));
 assert(workflow.includes("if: steps.build-lane.outputs.lane == 'native'"));
 assert.match(workflow,/node scripts\/ci-focused\.mjs build-lane/);
 assert.match(workflow,/node scripts\/development\/native-standalone\.mjs --verify/);
 assert.match(workflow,/npm run build/);
 const planner=readFileSync(new URL('../scripts/ci-focused.mjs',import.meta.url),'utf8');
 assert(planner.indexOf('Focused plan differs from exact push evidence')<planner.indexOf("mode==='build-lane'"));
 assert(planner.includes('focusedShardBuildLane(independentlyDerived,shard)'));
});


test('Housekeeping successor inventory tool is the exact admitted native draft infrastructure path',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',path='scripts/development/native-successor-inventory.mjs',native=['tests/native-successor-inventory.test.js','tests/native-preview.test.js'];
 const inventory=[...inv,...native];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 const selection=selectTests([path],inventory,false,false,'isolated');
 assert.deepEqual(selection.profiles,['infrastructure','native-foundation']);
 assert(native.every(f=>selection.tests.includes(f)));
 assert.equal(nativeFoundationRoute({...args,push:['scripts/development/native-successor-inventory-extra.mjs']}),'fallback');
});


test('Housekeeping exact successor regression script admits additive native and infrastructure tests',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',path='scripts/development/native-successor-regression.mjs',native=['tests/native-successor-regression.test.js','tests/native-preview.test.js'];
 const inventory=[...inv,...native];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:['scripts/development/native-successor-regression-extra.mjs']}),'fallback');
});


test('Swift Preview exact new browser tools retain isolated draft routing',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',native=['tests/native-browser-tiers.test.js','tests/native-preview.test.js'];
 const inventory=[...inv,...native],tools=['scripts/development/native-browser-tiers.mjs','scripts/development/native-browser-scout.mjs'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,...tools],push:tools,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests(tools,inventory,false,false,'isolated').profiles,['native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:['scripts/development/native-browser-unknown.mjs']}),'fallback');
});


test('HK-04C4A exact successor workflow path selects isolated native plus infrastructure coverage',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',path='.github/workflows/native-successor.yml',native=['tests/native-successor-regression.test.js','tests/native-preview.test.js'];
 const inventory=[...inv,...native];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:['.github/workflows/native-successor-extra.yml']}),'fallback');
});


test('Royal Guard active draft workflow external actions and browser containers are immutable',()=>{
 const refs={"checkout":"11d5960a326750d5838078e36cf38b85af677262","setup-node":"49933ea5288caeca8642d1e84afbd3f7d6820020","upload-artifact":"ea165f8d65b6e75b540449e92b4886f43607fa02","download-artifact":"d3f86a106a0bac45b974a628896c90dbdf5c8093"};
 for(const name of ['ci-fast.yml','native-preview.yml','native-successor.yml']){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  const actions=[...workflow.matchAll(/\buses:\s*([^\s#]+)/g)].map(m=>m[1]);
  assert(actions.length>0,name);
  for(const action of actions){
   const m=/^actions\/([^@]+)@([0-9a-f]{40})$/.exec(action);
   assert(m&&refs[m[1]]===m[2],name+': unreviewed action '+action);
  }
  const images=[...workflow.matchAll(/^\s*image:\s*(\S+)/gm)].map(m=>m[1]);
  assert.deepEqual(images,name==='ci-fast.yml'?[]:['mcr.microsoft.com/playwright:v1.56.1-noble@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a']);
 }
});


test('Royal Guard browser dependency manifests are exact isolated paths, not directory exemptions',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',native=['tests/native-browser-tiers.test.js','tests/native-preview.test.js'];
 const inventory=[...inv,...native],tools=['scripts/development/native-browser-deps/package.json','scripts/development/native-browser-deps/package-lock.json'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,...tools],push:tools,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests(tools,inventory,false,false,'isolated').profiles,['native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:['scripts/development/native-browser-deps/unreviewed.json']}),'fallback');
});


test('Royal Guard every active CI setup-node step pins and verifies the exact toolchain',()=>{
 for(const [name,count] of [['ci-fast.yml',3],['native-preview.yml',2],['native-successor.yml',4]]){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.equal([...workflow.matchAll(/^\s*node-version:\s*'22\.23\.5'\s*$/gm)].length,count,name);
  assert.equal([...workflow.matchAll(/^\s*node-version:/gm)].length,count,name);
  const verified=[...workflow.matchAll(/node-version: '22\.23\.5'\n      - name: Verify qualified Node and npm toolchain\n        run: \|\n          test "\$\(node --version\)" = v22\.23\.5\n          test "\$\(npm --version\)" = 10\.9\.9/g)];
  assert.equal(verified.length,count,name);
 }
});


test('Royal Guard Sentinel recognizes credential patterns without emitting token values',()=>{
 const tokens=[['github-token','gh'+'p_'+'a'.repeat(36)],['aws-access-key','AK'+'IA'+'A'.repeat(16)],['private-key','-----BEGIN '+'PRIVATE KEY-----'],['stripe-live-secret','sk_'+'live_'+'a'.repeat(24)],['openai-project-key','sk-'+'proj-'+'a'.repeat(40)],['slack-token','xox'+'b-'+'a'.repeat(24)],['resend-key','re_'+'a'.repeat(8)+'_'+'b'.repeat(24)]];
 for(const [kind,token] of tokens)assert.deepEqual(credentialKinds(token),[kind]);
 assert.deepEqual(credentialKinds('ordinary documentation and a fake placeholder'),[]);
});
test('Royal Guard Sentinel checks active workflows and fails closed on malformed audit responses',()=>{
 for(const name of ['ci-fast.yml','native-preview.yml','native-successor.yml','native-security-sentinel.yml']){
  const text=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.deepEqual(workflowFindings(text),[],name);
  assert(workflowFindings(text.replace(/actions\/checkout@[a-f0-9]{40}/,'actions/checkout@v4')).includes('unapproved-action-reference'));
  assert(workflowFindings(text.replace('contents: read','contents: write')).includes('non-readonly-permissions'));
  assert(workflowFindings(text.replace('persist-credentials: false','persist-credentials: true')).includes('checkout-credential-persistence'));
 }
 // Block permission declarations must not consume the first read-only entry.
 const base=readFileSync(new URL('../.github/workflows/native-security-sentinel.yml',import.meta.url),'utf8');
 for(const prefix of ['permissions:\n','permissions:  \n','permissions:\r\n'])
  assert.deepEqual(workflowFindings(base.replace('permissions:\n',prefix)),[]);
 for(const value of ['write-all','read-all','{contents: write}','{}'])
  assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions: '+value)).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions:\n  contents: write')).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','')).includes('non-readonly-permissions'));
 const v={info:0,low:0,moderate:1,high:0,critical:0,total:1};
 const report={auditReportVersion:2,metadata:{vulnerabilities:v}};
 assert.deepEqual(auditCounts(report),v);
 for(const bad of [null,{}, {...report,error:{}},{...report,metadata:{vulnerabilities:{...v,total:0}}}])assert.throws(()=>auditCounts(bad));
});
test('Royal Guard Sentinel has exact isolated infrastructure admission',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',native=['tests/native-preview.test.js'],inventory=[...inv,...native];
 const tools=['scripts/development/native-security-sentinel.mjs','.github/workflows/native-security-sentinel.yml'];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,...tools],push:tools,inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests(tools,inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:['scripts/development/native-security-sentinel-other.mjs']}),'fallback');
});


test('HK-05B1 reference audit exact path admission and literal matching',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',native=['tests/native-preview.test.js'],inventory=[...inv,...native],path='scripts/development/native-dist-reference-audit.mjs';
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:[path+'.extra']}),'fallback');
 const names=['mappo-0.1.0.html','mappo-0.2.0.html'];
 assert.deepEqual(literalNames('../dist/MAPPO-0.1.0.HTML and mappo-0.2.0.html',names),names);
 assert.deepEqual(literalNames('mappo-0.1.0Xhtml',names),[]);
 assert.equal(referenceClass('dist/mappo-0.1.0.html'),'generated');
 assert.equal(referenceClass('docs/history.md'),'documentation-or-evidence');
 assert.equal(referenceClass('tests/ci-focused.test.js'),'potential-active-consumer');
});
test('HK-05B1 explicitly requested hosted distribution reference census',()=>{
 // Never add a recurring repository-wide scan to ordinary Scout or full CI.
 if(process.env.GITHUB_ACTIONS!=='true')return;
 const message=execFileSync('git',['log','-1','--format=%B'],{encoding:'utf8'});
 if(!message.includes('[native-dist-audit]'))return;
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),process.env.GITHUB_SHA);
 const report=auditDistReferences();
 assert.equal(report.rows.length,130);
 assert.equal(report.rows.filter(r=>!r.protected).length,128);
 emitAudit(report);
});


test('HK-05B2 research reference classification and exact path admission',()=>{
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',native=['tests/native-preview.test.js'],inventory=[...inv,...native],path='scripts/development/native-research-reference-audit.mjs';
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:[path+'.extra']}),'fallback');
 assert.equal(researchReferenceClass('docs/research/evidence/test.json'),'research-internal');
 assert.equal(researchReferenceClass('docs/history.md'),'documentation');
 assert.equal(researchReferenceClass('tests/example.test.js'),'potential-active-consumer');
 assert.equal(researchReferenceClass('index.html'),'generated');
 assert.equal(researchDisposition([]),'no-literal-reference');
 assert.equal(researchDisposition([{kind:'documentation'},{kind:'potential-active-consumer'}]),'potential-active-consumer');
});
test('HK-05B2 explicitly requested hosted research reference census',()=>{
 if(process.env.GITHUB_ACTIONS!=='true')return;
 const message=execFileSync('git',['log','-1','--format=%B'],{encoding:'utf8'});
 if(!message.includes('[native-research-audit]'))return;
 assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),process.env.GITHUB_SHA);
 const r=auditResearchReferences();
 assert.equal(r.rows.length,920);
 assert.equal(r.rows.reduce((s,x)=>s+x.bytes,0),97640251);
 assert.equal(Object.values(r.groups).reduce((s,g)=>s+g.count,0),920);
 emitResearchAudit(r);
});


test('Royal Demolition Permit binds the exact owner-approved source and only its exact tooling path is admitted',()=>{
 assert.equal(PILOT_APPROVAL,'8319348fb47f8ea38adba91a87bb19788c12565c');
 assert.equal(inspectPilotRetirement({git:()=>{throw Error('Must not inspect invalid source');}}),null);
 const pin='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9',path='scripts/development/native-retirement-permit.mjs',native=['tests/native-preview.test.js'],inventory=[...inv,...native];
 const args={requested:true,base:before,mainTip:pin,baseline:pin,cumulative:['src/native/preview-app.js',...native,path],push:[path],inventory};
 assert.equal(nativeFoundationRoute(args),'isolated');
 assert.deepEqual(selectTests([path],inventory,false,false,'isolated').profiles,['infrastructure','native-foundation']);
 assert.equal(nativeFoundationRoute({...args,push:[path+'.extra']}),'fallback');
});
test('Royal Demolition Permit rejects wrong objects, scope, types and mixed changes',()=>{
 const files=Object.keys(PILOT_FILES).sort(),present={...PILOT_FILES},absent=Object.fromEntries(files.map(p=>[p,null]));
 const deletes=files.map(path=>({status:'D',path}));
 const good={approval:head,approvalAncestor:true,branch:'feature/new-world-native-foundation',archiveTree:PILOT_ARCHIVE_TREE,archive:present,approvedTree:present,before:present,current:absent,cumulative:deletes,push:deletes,pushPaths:files,singleParent:true};
 assert.deepEqual(verifyPilotRetirement(good),files);
 assert.deepEqual(verifyPilotRetirement({...good,pushPaths:[...files,'docs/plans/0.4x/housekeeping-retirement-decree.md']}),files);
 assert.deepEqual(verifyPilotRetirement({...good,before:absent,push:[],pushPaths:['src/native/preview-app.js'],singleParent:false}),files);
 for(const delta of [
  {approval:null},{approvalAncestor:false},{branch:'main'},{archiveTree:head},{archive:{...present,[files[0]]:head}},{approvedTree:{...present,[files[0]]:head}},
  {current:{...absent,[files[0]]:head}},{current:{}},{before:{...present,[files[0]]:null}},{before:{...present,[files[0]]:head}},
  {cumulative:deletes.slice(1)},{cumulative:[...deletes,{status:'D',path:'dist/mappo-0.3.0.html'}]},
  {cumulative:[...deletes,{status:'D',path:'tests/old.test.js'}]},{cumulative:[...deletes,{status:'T',path:'src/app.js'}]},
  {push:deletes.slice(1)},{push:[...deletes,{status:'T',path:files[0]}]},{pushPaths:[...files,'src/native/preview-app.js']},
  {pushPaths:[...files,'docs/unapproved.md']},{pushPaths:files.slice(1)},{singleParent:false},
  {before:absent,push:[],pushPaths:[files[0]]},{before:absent,push:[{status:'D',path:'docs/x.md'}],pushPaths:['docs/x.md']}
 ])assert.equal(verifyPilotRetirement({...good,...delta}),null,JSON.stringify(delta));
 assert.deepEqual(parseRetirementDiff(deletes.map(r=>'D\0'+r.path+'\0').join('')),deletes);
 for(const bad of ['D\0','M\0a\0','D\0a','D\0a\0D\0a\0'])assert.throws(()=>parseRetirementDiff(bad));
 assert(!exactPilotPaths([...files,files[0]]));
 const native=['tests/native-preview.test.js'],inventory=[...inv,...native];
 assert.deepEqual(selectTests(files,inventory,false,false,'isolated',files).profiles,['infrastructure','native-foundation']);
 assert.deepEqual(selectTests(files,inventory,false,false,'fallback').tests,[...inventory].sort());
 assert.throws(()=>selectTests(files,inventory,false,false,'isolated',files.slice(1)));
 assert.throws(()=>selectTests(files,inventory,false,false,'fallback',files));
});

test('Royal Demolition Permit active inspection requires the exact deletion and approval ancestry',()=>{
 const files=Object.keys(PILOT_FILES).sort(),baseline='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
 const raw=files.map(path=>'D\0'+path+'\0').join('');
 const inspect=({deleted=true,approved=true,extra=false,wrongBlob=false}={})=>inspectPilotRetirement({
  branch:'feature/new-world-native-foundation',head,base:before,baseline,pushPaths:deleted?files:[],
  ancestor:(a,b)=>approved&&a===PILOT_APPROVAL&&b===before,
  git:args=>{
   if(args[0]==='diff')return deleted?raw+(extra?'D\0dist/mappo-0.3.0.html\0':''):'';
   if(args[0]==='show')return before+'\n';
   if(args[0]==='rev-parse'){assert.equal(args[1],baseline+'^{tree}');return PILOT_ARCHIVE_TREE+'\n';}
   if(args[0]==='ls-tree'){
    const [,ref,,path]=args;assert(files.includes(path));
    if(ref===head&&deleted)return '';
    assert([head,before,baseline,PILOT_APPROVAL].includes(ref));
    const blob=wrongBlob&&ref===PILOT_APPROVAL&&path===files[0]?head:PILOT_FILES[path];
    return '100644 blob '+blob+'\t'+path+'\n';
   }
   throw Error('Unexpected Git inspection: '+args.join(' '));
  }
 });
 assert.deepEqual(inspect(),files);
 assert.equal(inspect({deleted:false}),null);
 assert.equal(inspect({approved:false}),null);
 assert.equal(inspect({extra:true}),null);
 assert.equal(inspect({wrongBlob:true}),null);
});

test('Great Demolition binds exact distribution objects, parent and atomic scope',()=>{
 const pilot=Object.keys(PILOT_FILES).sort(),batch=Object.keys(DIST_FILES).sort(),all=[...pilot,...batch].sort();
 const companions=["scripts/development/native-retirement-permit.mjs","scripts/ci-focused.mjs","tests/ci-focused.test.js"];
 assert.equal(DIST_APPROVAL,'d20504dae111d099c846d80e4ee59ebf82e0d849');
 assert.equal(batch.length,99);assert.equal(new Set(all).size,104);
 assert(batch.every(p=>/^dist\/mappo-.*-dev.*\.html$/.test(p)));
 assert(!batch.includes('dist/mappo-0.1-dev.3e6.html'));
 for(const p of ['0.2.14','0.2.15','0.2.16','0.2.19','0.2.25'])assert(!batch.includes('dist/mappo-'+p+'-dev.html'));
 assert(exactRetirementPaths(pilot));assert(exactRetirementPaths(all));assert(!exactRetirementPaths(batch));
 const present={...PILOT_FILES,...DIST_FILES},missing=paths=>Object.fromEntries(paths.map(p=>[p,null]));
 const beforeState={...present,...missing(pilot)},current=missing(all),deletes=paths=>paths.map(path=>({status:'D',path}));
 const good={branch:'feature/new-world-native-foundation',base:DIST_APPROVAL,archiveTree:PILOT_ARCHIVE_TREE,
  pilotAncestor:true,distAncestor:true,pilotApproved:PILOT_FILES,distApproved:beforeState,archive:present,before:beforeState,current,
  cumulative:deletes(all),push:deletes(batch),pushPaths:[...batch,...companions],singleParent:true};
 assert.deepEqual(verifyDistributionRetirement(good),all);
 assert.deepEqual(verifyDistributionRetirement({...good,before:current,push:[],pushPaths:['src/native/preview-app.js']}),all);
 for(const delta of [
  {base:head},{pilotAncestor:false},{distAncestor:false},{distApproved:{...beforeState,[batch[0]]:head}},
  {distApproved:present},{archive:{...present,[batch[0]]:head}},{before:present},
  {before:{...beforeState,[batch[0]]:null}},{current:{...current,[batch[0]]:head}},
  {cumulative:deletes(batch)},{cumulative:deletes(all.slice(1))},{cumulative:[...deletes(all),{status:'D',path:'dist/mappo-0.3.0.html'}]},
  {push:deletes(batch.slice(1))},{pushPaths:[...batch,...companions,'src/native/preview-app.js']},
  {pushPaths:batch},{singleParent:false},{branch:'main'},{before:current,push:[],pushPaths:[pilot[0]]}
 ])assert.equal(verifyDistributionRetirement({...good,...delta}),null);
 const inventory=[...inv,'tests/native-preview.test.js'];
 assert.deepEqual(selectTests(batch,inventory,false,false,'isolated',all).profiles,['infrastructure','native-foundation']);
 assert.throws(()=>selectTests(batch,inventory,false,false,'isolated',batch));
 const raw=paths=>paths.map(path=>'D\0'+path+'\0').join('');
 const git=args=>{
  if(args[0]==='diff')return args[5]===DIST_APPROVAL?raw(batch):raw(all);
  if(args[0]==='show')return DIST_APPROVAL+'\n';
  if(args[0]==='rev-parse')return PILOT_ARCHIVE_TREE+'\n';
  if(args[0]==='ls-tree'){
   const source=args[3],map=source===DIST_APPROVAL?beforeState:source===head?current:present;
   return args.slice(5).filter(p=>map[p]).map(p=>'100644 blob '+map[p]+'\t'+p+'\0').join('');
  }
  throw Error('Unexpected Git command '+args.join(' '));
 };
 assert.deepEqual(inspectApprovedRetirement({git,ancestor:()=>true,branch:good.branch,head,base:DIST_APPROVAL,pushPaths:good.pushPaths,baseline:'66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9'}),all);
});

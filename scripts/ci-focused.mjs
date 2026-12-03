// Incremental checks only. Full review-ready/main CI remains independent.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join, resolve } from 'node:path';

const SHA = /^[0-9a-f]{40}$/;
const VALID = x => typeof x === 'string' && SHA.test(x) && !/^0+$/.test(x);
import { exactRetirementPaths,inspectApprovedRetirement } from './development/native-retirement-permit.mjs';
import { mandatoryJobNames, completeFullJobs, NODE_SHARDS } from './ci-full-contract.mjs';
import { currentWeights, proposeBalanced, trackedNodeInventory, runTimedSelection, verifyTimingReports } from './ci-node-timing.mjs';
export const MAIN_JOBS = mandatoryJobNames();
export function verifiedMainRun(sha, run, response, shards=NODE_SHARDS) {
  if (!VALID(sha) || run?.head_sha !== sha || run.head_branch !== 'main' || run.event !== 'push' ||
      run.name !== 'Mappo CI' || run.status !== 'completed' || run.conclusion !== 'success' ||
      !Number.isSafeInteger(run.id) || run.id < 1 || !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1 ||
      !Array.isArray(response?.jobs) || response.total_count !== response.jobs.length) return false;
  return completeFullJobs(response.jobs,run,shards);
}
export function changeRange({head,before,parents,mainAncestor,verifiedMain,isAncestor}) {
  if (!VALID(head) || !Array.isArray(parents) || parents.some(x=>!VALID(x))) throw Error('Invalid checkout identity');
  // Only a single, ordinary two-parent reconciliation of the old branch
  // with independently qualified main can use the second parent.
  if (parents.length===2 && before===parents[0] && mainAncestor===parents[1] &&
      verifiedMain===parents[1] && isAncestor(before,head) && isAncestor(mainAncestor,head))
    return {base:mainAncestor,mode:'verified-main-reconciliation'};
  if (VALID(before) && before!==head && isAncestor(before,head)) return {base:before,mode:'push-range'};
  // New branch with one parent on main, verified by the same full gate.
  if (/^0{40}$/.test(before || '') && parents.length===1 && mainAncestor===parents[0] &&
      verifiedMain===parents[0] && isAncestor(mainAncestor,head))
    return {base:mainAncestor,mode:'verified-new-branch'};
  return {base:null,mode:'conservative-inventory'};
}

const smoke = [
  'build','core','persistence','ci-trigger','road-preview','c7-junction-preview-worker','c7-p2-worker-cancellation'
];
// HK-03B: minimum native verification contract; never a substitute for
// the complete selected native inventory or legacy/full gates.
export const NATIVE_SMOKE_TESTS=Object.freeze([
  'native-preview','native-town-generator','native-public-api','native-fireproof',
  'native-world-structure','native-world-geometry','native-world-relationships',
  'native-world-authority','native-world-archive','native-world-coordinator',
  'native-world-connectivity-policy','native-world-access-recovery-collection'
].map(name=>'tests/'+name+'.test.js').sort());
export function verifyNativeSmoke(inventory,selected){
  if(!Array.isArray(inventory)||!Array.isArray(selected)||
     new Set(inventory).size!==inventory.length||new Set(selected).size!==selected.length)
    throw Error('Invalid native smoke inventory');
  const available=new Set(inventory),assigned=new Set(selected);
  for(const file of NATIVE_SMOKE_TESTS){
    if(!available.has(file))throw Error('Missing required native smoke: '+file);
    if(!assigned.has(file))throw Error('Unselected required native smoke: '+file);
  }
  return [...NATIVE_SMOKE_TESTS];
}
const profiles = {
  'native-foundation':/^(?:native-[a-z0-9-]+|schema-12-nw[a-z0-9-]+|ci-focused)\.test\.js$/,
  infrastructure:/^(ci-|dev-opt-|h1-release-policy)/,
  'ares-isolated-worker':/^(?:build|ares-road-commit-plan|ares-road-recovery-mounted|ares-p7-operation-input|ares-diagnostic-replay|ares-p7-retained-replay|ares-standard-refusal-replay)\.test\.js$/,
  'ares-interactive-roads':/^(?:draft-engine|input-controller-a2|pending-changes|road-application|road-editor-acceptance|road-group-b1|road-group-intent-b1|road-preview|road-reconciliation-preview|selection-a1|selection-information|spatial-recovery-mounted|spatial-recovery-review-gate|spatial-recovery-worker|undo-context|workspace-menus|workspace-presentation|workspace)\.test\.js$/,
  'ares-atomic-commit':/^(?:accepted-edit-history-d01|accepted-identity-session|secure-identity-host|identity-allocation|identity-reservations|identity-structural-reservations|identity-verification|identity-transaction|identity-road-bridge|identity-road-delta|identity-central-publication|identity-history-replay|identity-live-adoption|identity-local-editor-record|identity-mounted-activation|identity-mounted-transaction|identity-publication-view|identity-staged-adoption|identity-editor-batch1|allocated-land-edit|allocated-land-subdivision|allocated-property-creation|district-workspace|schema11-runtime-adoption|schema11-runtime-audit|schema11-bundle-preflight|persistence|transaction-profile)\.test\.js$/,
  'ares-bb02-topology':/^ares-p7-border-broadening-topology-(?:linear|organic|planned|radial)\.test\.js$/,
  'research-visualization':/^research-(?:atlas-|city-|roadkill-replay\.|visuals-export\.)/,
  'compression-partition':/^spatial-recovery-compression(?:\.test|-single-pass-history|-fixed-reuse|-unified-progressive|-unified-history|-inventory-reuse)/,
  geometry:/^(geometry|adjustment-audit|road-|property-|plot-|building|courtyard|local-reconciliation|spatial-recovery|neighborhood-reflow|parcel-reconciliation|dead-end|junction-|c7-)/,
  sre:/^(spatial-recovery|local-reconciliation|lare-|neighborhood-reflow|parcel-reconciliation|road-group|road-reconciliation|identity-qualification|identity-generation)/,
  roads:/^(road-|dead-end|junction-|c7-|neighborhood-reflow|parcel-reconciliation|local-reconciliation|spatial-recovery|lare-|identity-road)/,
  properties:/^(property-|plot-|parcel-reconciliation|building|courtyard|allocated-land|allocated-property|identity-|local-reconciliation|spatial-recovery)/,
  buildings:/^(building|courtyard|allocated-building|property-|plot-|identity-|local-reconciliation|spatial-recovery)/,
  schema:/^(schema|identity|allocated-|persistence|h2-|accepted-|transaction-|building-project|spatial-recovery|local-reconciliation)/,
  serialization:/^(persistence|h2-|schema|identity-|accepted-|whole-city-png|dev4f-|workspace)/,
  ui:/^(canvas-|input-|inspector-|selection-|shortcut-|map-interaction|workspace|responsive-|readability|editing-precision|draft-engine|pending-changes|undo-context|validation-feedback|inspection-|phase7-|.*-workflow|.*-application|road-preview|road-editor|property-selection|building-selection)/
};
// Explicitly approved draft integration route, never a full-CI exemption.
// The shared Roads inspector is narrowed only for an opted-in, bounded ARES
// push; any other production source retains the established broad profiles.
// Royal Commitment's exact shared-path exceptions. Ordinary broad
// classification is retained without the bounded current-head marker.
const aresCommitSharedPaths=new Set([
  'src/app.js','src/core/identity-transaction.js','src/core/accepted-identity-session.js',
  'src/core/accepted-edit-history-d01.js','src/editor/road-workspace.js'
]);
const aresInteractivePaths=new Set([
  ...aresCommitSharedPaths,
  'scripts/ci-focused.mjs','scripts/ares-road-preview-browser-qa.mjs',
  'src/editor/ares-road-recovery-mounted.js','src/editor/ares-recovery-worker-client.js','src/editor/ares-road-commit-plan.js',
  'src/ui/road-inspection.js'
]);
function aresInteractiveScope(paths,requested) {
  return requested===true&&paths.every(path=>aresInteractivePaths.has(path)||
    path.startsWith('docs/')||/^tests\/[^/]+\.test\.js$/.test(path)||
    path==='index.html'||/^dist\/mappo-[^/]+\.html$/.test(path));
}
// Owner-approved isolated native foundation route. Pinned to the qualified
// Ascension baseline; expire automatically at integration or main movement.
const NATIVE_FOUNDATION_BASE='66fbd5bf43e93c5724e9fe5e3dc7a1a8b41fa8f9';
const nativeSource=path=>/^src\/native\/[a-z0-9-]+\.js$/.test(path);
const nativeTest=path=>/^tests\/(?:native-[a-z0-9-]+|schema-12-nw[a-z0-9-]+|ci-focused)\.test\.js$/.test(path);
const nativePreviewTool=path=>['src/native/package.json','scripts/development/native-standalone.mjs','scripts/development/native-browser-qa.mjs','scripts/development/native-browser-helpers.mjs','scripts/development/native-browser-tiers.mjs','scripts/development/native-browser-scout.mjs','scripts/development/native-browser-rotation.mjs','scripts/development/native-browser-deps/package.json','scripts/development/native-browser-deps/package-lock.json','.github/workflows/native-preview.yml'].includes(path);
// Frozen Royal Procession browser-only diagnostics, not a general tooling exemption.
const nativeTournamentTool=path=>['scripts/development/native-group-api-tournament.mjs','.github/workflows/royal-procession.yml','docs/development/checkpoints/schema-12-royal-procession-cohort-v1.json'].includes(path);
// Owner-approved exact non-runtime Renaissance documentation admission.
const nativeDesignDocs=new Set(['AGENTS.md','README.md','docs/designs/royal-renaissance/desktop.svg','docs/designs/royal-renaissance/ultrawide.svg']);
const nativeAllowed=path=>nativeSource(path)||nativeTest(path)||nativePreviewTool(path)||nativeTournamentTool(path)||nativeDesignDocs.has(path)||
  path==='scripts/ci-focused.mjs'||path==='scripts/development/native-successor-inventory.mjs'||path==='scripts/development/native-successor-regression.mjs'||path==='scripts/development/native-security-sentinel.mjs'||path==='scripts/development/native-dist-reference-audit.mjs'||path==='scripts/development/native-research-reference-audit.mjs'||path==='scripts/development/native-retirement-permit.mjs'||path==='.github/workflows/native-security-sentinel.yml'||path==='.github/workflows/native-successor.yml'||path==='.github/workflows/ci-fast.yml'||/^docs\/.+\.md$/.test(path)||
  /^docs\/development\/checkpoints\/schema-12-nw10-cohort-v[12]\.json$/.test(path)||
  /^docs\/api\/(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\/manifest\.json$/.test(path);
export function nativeFoundationRoute({requested,base,mainTip,baseline,cumulative,push,inventory}){
  if(!requested)return 'none';
  if(!base||mainTip!==NATIVE_FOUNDATION_BASE||baseline!==NATIVE_FOUNDATION_BASE||
     !Array.isArray(cumulative)||!Array.isArray(push)||!Array.isArray(inventory)||
     !cumulative.some(nativeSource)||!cumulative.some(p=>nativeTest(p)&&p!=='tests/ci-focused.test.js')||
     ![...cumulative,...push].every(nativeAllowed)||
     [...cumulative,...push].some(p=>nativeTest(p)&&!inventory.includes(p)))
    return 'fallback';
  return 'isolated';
}
function classify(path) {
  if (path.startsWith('docs/') || /^(AGENTS|README|LICENSE|CHANGELOG)(\..*)?$/.test(path)) return [];
  // Explicitly scoped detached atlas infrastructure. Unknown workflows and
  // unclassified shared production files retain the conservative fallback.
  if (path==='.github/workflows/ares-qualification-pilot.yml'||path==='.github/workflows/native-successor.yml'||path==='.github/workflows/native-security-sentinel.yml') return ['infrastructure'];
  if (path==='scripts/ares-road-preview-browser-qa.mjs') return ['infrastructure','ares-isolated-worker','ares-interactive-roads','ares-atomic-commit'];
  // Only the isolated ARES worker boundary has scoped draft checks. Shared
  // build.mjs, unknown source, missing ranges and review/main gates stay broad.
  if (['scripts/bundle-isolated-worker.mjs','src/worker/ares-recovery-worker.js',
      'src/editor/ares-recovery-worker-client.js','src/editor/ares-road-recovery-mounted.js','src/editor/ares-road-commit-plan.js','scripts/development/research/ares-p7-browser-recovery.mjs'].includes(path))
    return ['infrastructure','ares-isolated-worker'];
  // Preserve all four historical BB02 suites for the Node-only archive reader.
  if (['scripts/development/research/ares-p7-border-broadening-topology.mjs',
      'scripts/development/research/ares-p7-border-broadening-topology-register.mjs'].includes(path))
    return ['infrastructure','ares-bb02-topology'];
  if (path==='.github/workflows/research-visuals.yml' ||
      /^scripts\/development\/research\/visualization\/(?:atlas-browser-qa|atlas-html|city-svg|export-roadkill-atlas|roadkill-replay|verify-atlas)\.mjs$/.test(path))
    return ['infrastructure','research-visualization'];
  if (/^tests\/research-(?:atlas-|city-|roadkill-replay\.|visuals-export\.).*test\.js$/.test(path))
    return ['infrastructure','research-visualization'];
  if (path==='tests/spatial-recovery-compression-support.js') return ['compression-partition'];
  if (/^tests\/[^/]+\.test\.js$/.test(path)) return [];
  if (path==='index.html' || /^dist\/mappo-[^/]+\.html$/.test(path)) return [];
  if (/^(scripts\/ci-(trigger|focused|archive|full-contract|node-timing|node-timing-reporter)\.mjs|\.github\/workflows\/(ci(-fast|-node-timing|-evidence)?|release)\.yml|scripts\/ci-node-weights\.json|scripts\/browser-suites\.json|scripts\/run-browser-suite\.mjs|scripts\/development\/.+)$/.test(path)) return ['infrastructure'];
  if (/^src\/core\/(geometry|validate-|identity|secure-identity|accepted-|city-model|project-schema|prng|boundary|placement|reconciliation-|neighborhood-reflow|parcel-reconciliation|road-group-preservation)/.test(path) ||
      /^src\/data\/project-validation/.test(path)) return ['all'];
  if (/^src\/core\/spatial-recovery-/.test(path)) return ['sre','roads','schema'];
  if (/^src\/(core|editor)\/(road-|junction-)/.test(path)) return ['roads','properties','buildings','schema'];
  if (/^src\/(core|editor)\/(property-|plot-)/.test(path)) return ['properties','roads','buildings','schema'];
  if (/^src\/(core|editor)\/(building|courtyard-)/.test(path)) return ['buildings','properties','roads','schema'];
  if (/^src\/data\/(migrate|migrations|project-format|file-io|recovery-store)/.test(path)) return ['schema','serialization'];
  if (/^(src\/ui\/|styles\/)/.test(path)) return ['ui','roads','properties','buildings'];
  // Build/template, unclassified shared source, tests/fixtures, and unknown
  // tooling may affect anything. Never silently narrow them.
  return ['all'];
}
export function selectTests(paths, inventory, broad=false, aresInteractive=false,nativeFoundation='none',retiredPaths=[]) {
  if (!Array.isArray(paths) || !Array.isArray(inventory) || !inventory.length ||
      inventory.some(p=>typeof p!=='string'||!/^tests\/[^/]+\.test\.js$/.test(p)) ||
      paths.some(p=>typeof p!=='string'||!p)) throw Error('Invalid incremental inventory');
  if(!Array.isArray(retiredPaths)||(retiredPaths.length&&(!exactRetirementPaths(retiredPaths)||nativeFoundation!=='isolated'||broad)))throw Error('Invalid retirement scope');
  const retirementPush=paths.some(p=>retiredPaths.includes(p));
  paths=paths.filter(p=>!retiredPaths.includes(p));
  const names = new Set(inventory);
  if (names.size!==inventory.length) throw Error('Duplicate test inventory');
  const deletedTest=paths.some(p=>/^tests\/[^/]+\.test\.js$/.test(p)&&!names.has(p));
  const scoped=!broad&&!deletedTest&&aresInteractiveScope(paths,aresInteractive);
  if(!['none','isolated','fallback'].includes(nativeFoundation))throw Error('Invalid native foundation route');
  const nativeScoped=!broad&&!deletedTest&&nativeFoundation==='isolated'&&paths.every(nativeAllowed);
  const nativeFallback=nativeFoundation!=='none'&&!nativeScoped;
  const tags = new Set(broad||deletedTest||nativeFallback?['all']:paths.flatMap(path=>
    nativeScoped&&(nativeSource(path)||nativePreviewTool(path)||nativeTournamentTool(path))?['native-foundation']:
    scoped&&aresCommitSharedPaths.has(path)?['ares-atomic-commit']:
    scoped&&path==='src/ui/road-inspection.js'?['ares-interactive-roads']:classify(path)));
  if(nativeScoped)tags.add('native-foundation');
  if(nativeScoped&&retirementPush)tags.add('infrastructure');
  if(scoped)for(const profile of ['infrastructure','ares-isolated-worker','ares-interactive-roads','ares-atomic-commit'])tags.add(profile);
  const selected = new Set(smoke.map(n=>'tests/'+n+'.test.js').filter(p=>names.has(p)));
  // Required base smoke tests cannot disappear silently.
  for(const n of smoke.slice(0,4)) if(!selected.has('tests/'+n+'.test.js')) throw Error('Missing required smoke: '+n);
  for(const p of paths) if(names.has(p)) selected.add(p);
  if(tags.has('all')) for(const p of names) selected.add(p);
  else for(const tag of tags) for(const p of names)
    if(profiles[tag].test(p.slice(6))) selected.add(p);
  return {profiles:[...tags].sort(),tests:[...selected].sort()};
}

const git = args => execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
const nul = text => text.split('\0').filter(Boolean);
const ancestor = (a,b) => VALID(a)&&VALID(b)&&spawnSync('git',['merge-base','--is-ancestor',a,b],{stdio:'ignore'}).status===0;
function mainEvidence(sha,env) {
  if (!VALID(sha)) return null;
  try {
    const api = path => JSON.parse(execFileSync('gh',['api','--method','GET','repos/'+env.GITHUB_REPOSITORY+'/'+path],{encoding:'utf8',maxBuffer:8*1024*1024}));
    // Read the exact historical commit's workflow, not the present branch's policy.
    const workflow=git(['show',sha+':.github/workflows/ci.yml']);
    const matrix=workflow.match(/^\s+shard: \[([\d, ]+)\]\s*$/m);
    const shards=matrix?matrix[1].split(',').map(Number):[];
    if(![2,NODE_SHARDS].includes(shards.length)||shards.some((n,i)=>n!==i+1))return null;
    const result=api('actions/workflows/ci.yml/runs?branch=main&event=push&head_sha='+sha+'&status=success&per_page=10');
    for(const run of result.workflow_runs || []) {
      if(run.head_sha!==sha || !Number.isSafeInteger(run.id) || !Number.isSafeInteger(run.run_attempt)) continue;
      const jobs=api('actions/runs/'+run.id+'/attempts/'+run.run_attempt+'/jobs?per_page=100');
      if(verifiedMainRun(sha,run,jobs,shards.length)) return sha;
    }
  } catch(error) { console.warn('::warning::Exact-main qualification lookup unavailable; keep conservative push selection.'); }
  return null;
}

// HK-03C1: audited exact native build consumers. Unknown/new native-named
// tests, legacy calibration and qualification-routing consumers stay shared
// until independently reviewed. This only schedules tests; no build skips.
const NATIVE_BUILD_TESTS=new Set([
  'tests/native-editor-commands.test.js',
  'tests/native-fireproof.test.js',
  'tests/native-preview-diagnostics.test.js',
  'tests/native-preview-handles.test.js',
  'tests/native-preview.test.js',
  'tests/native-public-api.test.js',
  'tests/native-town-generator.test.js',
  'tests/native-workbench.test.js',
  'tests/native-world-access-policy.test.js',
  'tests/native-world-access-recovery-collection.test.js',
  'tests/native-world-access-route-simplicity.test.js',
  'tests/native-world-access-service.test.js',
  'tests/native-world-access-treasury.test.js',
  'tests/native-world-access.test.js',
  'tests/native-world-archive.test.js',
  'tests/native-world-authority.test.js',
  'tests/native-world-clearance.test.js',
  'tests/native-world-connectivity-policy.test.js',
  'tests/native-world-coordinator.test.js',
  'tests/native-world-crossroads.test.js',
  'tests/native-world-diagnostic.test.js',
  'tests/native-world-facts.test.js',
  'tests/native-world-frontage-lifecycle.test.js',
  'tests/native-world-frontage.test.js',
  'tests/native-world-geometry.test.js',
  'tests/native-world-group-clearance.test.js',
  'tests/native-world-group-delta.test.js',
  'tests/native-world-group-host.test.js',
  'tests/native-world-group-intent.test.js',
  'tests/native-world-group-recovery.test.js',
  'tests/native-world-group-rotation.test.js',
  'tests/native-world-group-translation.test.js',
  'tests/native-world-land.test.js',
  'tests/native-world-network-lifecycle.test.js',
  'tests/native-world-relationships.test.js',
  'tests/native-world-road-edit.test.js',
  'tests/native-world-road-rotation.test.js',
  'tests/native-world-rotated-entrance.test.js',
  'tests/native-world-rotation-alternate.test.js',
  'tests/native-world-rotation-clearance.test.js',
  'tests/native-world-rotation-edit.test.js',
  'tests/native-world-rotation-full-circle.test.js',
  'tests/native-world-rotation-movement.test.js',
  'tests/native-world-rotation-recovery.test.js',
  'tests/native-world-rotation.test.js',
  'tests/native-world-scale-recovery.test.js',
  'tests/native-world-scale.test.js',
  'tests/native-world-structure.test.js',
  'tests/native-world-transform-lifecycle.test.js',
  'tests/native-world-transformation.test.js',
  'tests/native-world-vertices.test.js'
]);
export function nativeBuildLane(files){
  if(!Array.isArray(files)||!files.length||new Set(files).size!==files.length||
     files.some(f=>typeof f!=='string'))throw Error('Invalid build lane assignment');
  return files.every(f=>NATIVE_BUILD_TESTS.has(f))?'native':'shared';
}
// Only a reconstructed isolated parallel assignment may use native parity.
export function focusedShardBuildLane(selection,shard){
  const e=selection?.execution;
  if(!Number.isSafeInteger(shard)||!Number.isSafeInteger(e?.shards)||
     e.shards<2||shard<1||shard>e.shards||!Array.isArray(e.groups)||
     e.groups.length!==e.shards||e.groups[shard-1]?.shard!==shard)
    throw Error('Invalid focused shard');
  const lane=nativeBuildLane(e.groups[shard-1].files);
  return selection.nativeFoundation==='isolated'&&Array.isArray(selection.profiles)&&
    selection.profiles.includes('native-foundation')&&!selection.profiles.includes('all')&&lane==='native'?'native':'shared';
}
export function partitionNativeGroups(weights,shards){
  const native=weights.filter(w=>nativeBuildLane([w.file])==='native');
  const shared=weights.filter(w=>nativeBuildLane([w.file])==='shared');
  if(shards<2||!native.length||!shared.length)return proposeBalanced(weights,shards);
  const total=weights.reduce((n,w)=>n+w.ms,0),nativeMs=native.reduce((n,w)=>n+w.ms,0);
  const ratio=total>0?nativeMs/total:native.length/weights.length;
  const low=Math.max(1,shards-shared.length),high=Math.min(native.length,shards-1);
  const count=Math.max(low,Math.min(high,Math.round(shards*ratio)));
  return [...proposeBalanced(native,count),...proposeBalanced(shared,shards-count)]
    .map((g,i)=>({...g,shard:i+1}));
}
export function adaptiveFocusGroups(manifest,tests,{broad=false,nativeFoundation='none'}={}){
  const weights=currentWeights(manifest,tests);
  const total=weights.reduce((n,x)=>n+x.ms,0);
  // Target <=240s summed file weights per runner (not wall-time prediction).
  const desired=broad?16:total<=240000?1:total<=480000?2:total<=960000?4:total<=1920000?8:16;
  const shards=Math.min(desired,weights.length);
  const groups=!broad&&nativeFoundation==='isolated'?partitionNativeGroups(weights,shards):proposeBalanced(weights,shards);
  return {shards,estimatedMs:total,unknown:weights.filter(x=>x.estimated).map(x=>x.file),groups};
}
function exactInventory(){return trackedNodeInventory();}
const manifest=()=>JSON.parse(readFileSync('scripts/ci-node-weights.json','utf8'));
export function verifyFocusPlan(selection,{head,runId,attempt,inventory,weights,aresInteractive=false,nativeFoundation='none',retiredPaths=[]}){
  if(selection?.version!==2||selection.head!==head||selection.runId!==runId||selection.attempt!==attempt||
     !VALID(head)||!Array.isArray(selection.changedPaths))throw Error('Stale or invalid focus plan');
  if((selection.aresInteractive??false)!==aresInteractive)throw Error('Focused ARES request differs from exact head');
  if((selection.nativeFoundation??'none')!==nativeFoundation)throw Error('Focused native foundation route differs from exact head');
  if(JSON.stringify(selection.retiredPaths??[])!==JSON.stringify(retiredPaths))throw Error('Retirement scope differs from exact head');
  const selected=selectTests(selection.changedPaths,inventory,!selection.base,aresInteractive,nativeFoundation,retiredPaths);
  const expected=adaptiveFocusGroups(weights,selected.tests,{broad:selected.profiles.includes('all'),nativeFoundation});
  if(JSON.stringify(selection.tests)!==JSON.stringify(selected.tests)||
     JSON.stringify(selection.profiles)!==JSON.stringify(selected.profiles)||
     JSON.stringify(selection.execution)!==JSON.stringify(expected))throw Error('Focused assignment differs from selected inventory');
  return expected;
}
export function verifyFocusReports(selection,reports){
  const {execution:e}=selection;
  const evidence=verifyTimingReports(reports,{inventory:selection.tests,source:selection.head,
    runId:selection.runId,attempt:selection.attempt,shards:e.shards});
  for(const r of reports)if(JSON.stringify(r.files.map(x=>x.file).sort())!==JSON.stringify(e.groups[r.shard-1].files))
    throw Error('Focused shard executed wrong assignment');
  return evidence;
}

function planPath(env) {
  if(env.FOCUS_PLAN_PATH)return env.FOCUS_PLAN_PATH;
  if (!env.RUNNER_TEMP) throw Error('Missing runner temporary directory');
  return join(env.RUNNER_TEMP,'mappo-focus-plan.json');
}
// Literal opt-in on the exact checked-out draft branch head. Never inferred
// from a prior commit or a downloaded plan. Ready/full routing is independent.
function requestedAresInteractive(env,head) {
  return env.GITHUB_REF_NAME==='feature/ares-p1-diagnostics'&&
    git(['show','-s','--format=%B',head]).toLowerCase().includes('[ares-interactive]');
}
function requestedNativeFoundation(env,head,range,paths,inventory){
  const requested=env.GITHUB_REF_NAME==='feature/new-world-native-foundation'&&
    git(['show','-s','--format=%B',head]).toLowerCase().includes('[native-foundation]');
  if(!requested)return {route:'none',retiredPaths:[]};
  // Examine the whole branch delta, not merely the correction push. This
  // retains native coverage after a canceled predecessor, and disallows any
  // mounting/shared change even if it was made in an earlier commit.
  try{
    const mainTip=git(['rev-parse','--verify','refs/remotes/origin/main']).trim();
    const baseline=git(['merge-base',mainTip,head]).trim();
    const cumulative=nul(git(['diff','--no-renames','--name-only','-z',baseline,head,'--']));
    const changedModes=nul(git(['diff','--no-renames','--diff-filter=DT','--name-only','-z',baseline,head,'--']));
    const pushModes=range.base?nul(git(['diff','--no-renames','--diff-filter=DT','--name-only','-z',range.base,head,'--'])):['missing-range'];
    let retiredPaths=[];
    if(changedModes.length||pushModes.length){
      retiredPaths=inspectApprovedRetirement({git,ancestor,branch:env.GITHUB_REF_NAME,head,base:range.base,pushPaths:paths,baseline});
      if(!retiredPaths)return {route:'fallback',retiredPaths:[]};
    }
    const route=nativeFoundationRoute({requested,base:range.base,mainTip,baseline,cumulative:cumulative.filter(p=>!retiredPaths.includes(p)),push:paths.filter(p=>!retiredPaths.includes(p)),inventory});
    return {route,retiredPaths:route==='isolated'?retiredPaths:[]};
  }catch(error){console.warn('::warning::Native isolation evidence unavailable; keep complete Node inventory.');return {route:'fallback',retiredPaths:[]};}
}
// Only exact isolated draft qualification can select a smaller corpus.
export function nativeQualificationTier(message,route){
 if(route!=='isolated')return 'grand';
 const markers=[...message.toLowerCase().matchAll(/\[native-qualification-([^\]]+)\]/g)].map(x=>x[1]);
 if(markers.length>1||markers.some(x=>!['scout','vanguard','grand'].includes(x)))throw Error('Invalid or ambiguous native qualification tier');
 return markers[0]||'scout';
}
function deriveFocusPlan(env) {
  const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
  const head=git(['rev-parse','HEAD']).trim();
  if (env.GITHUB_EVENT_NAME!=='push'||head!==env.GITHUB_SHA||head!==event.after) throw Error('Not exact pushed revision');
  const parents=git(['show','-s','--format=%P',head]).trim().split(/\s+/).filter(Boolean);
  const possible=parents.length===2&&event.before===parents[0]?parents[1]:
    parents.length===1&&/^0{40}$/.test(event.before||'')?parents[0]:null;
  // The candidate must be reachable from the fetched, trusted main ref.
  const mainTip=spawnSync('git',['rev-parse','--verify','refs/remotes/origin/main'],{encoding:'utf8'});
  const mainAncestor=mainTip.status===0&&ancestor(possible,mainTip.stdout.trim())?possible:null;
  const range=changeRange({head,before:event.before,parents,mainAncestor,
    verifiedMain:mainEvidence(mainAncestor,env),isAncestor:ancestor});
  const inventory=exactInventory();
  const paths=range.base?nul(git(['diff','--no-renames','--name-only','-z',range.base,head,'--'])):nul(git(['ls-files','-z']));
  const aresInteractive=requestedAresInteractive(env,head);
  const {route:nativeFoundation,retiredPaths}=requestedNativeFoundation(env,head,range,paths,inventory);
  const selection=selectTests(paths,inventory,!range.base,aresInteractive,nativeFoundation,retiredPaths);
  const nativeSmoke=nativeFoundation==='isolated'?verifyNativeSmoke(inventory,selection.tests):null;
  const qualificationTier=nativeQualificationTier(git(['show','-s','--format=%B',head]),nativeFoundation);
  const execution=adaptiveFocusGroups(manifest(),selection.tests,{broad:selection.profiles.includes('all'),nativeFoundation});
  const output={version:2,head,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,...range,changedPaths:paths,...(aresInteractive?{aresInteractive:true}:{}),...(nativeFoundation!=='none'?{nativeFoundation}:{}),...(retiredPaths.length?{retiredPaths}:{}),...selection,execution,...(nativeFoundation==='isolated'?{qualificationTier,nativeSmoke}:{})};
  return output;
}
function plan(env){
  const output=deriveFocusPlan(env),execution=output.execution;
  writeFileSync(planPath(env),JSON.stringify(output,null,2));
  console.log('CI_FOCUS '+JSON.stringify(output));
  if(env.GITHUB_OUTPUT)writeFileSync(env.GITHUB_OUTPUT,'parallel='+(execution.shards>1)+'\nmatrix='+JSON.stringify(execution.groups.map(g=>g.shard))+'\nplan_path='+planPath(env)+'\n',{flag:'a'});
}
function runNode(args) {
  const result=spawnSync(process.execPath,args,{stdio:'inherit'});
  if(result.error) throw result.error;
  if(result.status!==0) process.exit(result.status||1);
}
function runCLI(mode,env=process.env) {
  if(mode==='plan') return plan(env);
  const selection=JSON.parse(readFileSync(planPath(env),'utf8'));
  const head=git(['rev-parse','HEAD']).trim();
  if(head!==env.GITHUB_SHA)throw Error('Stale focus checkout');
  // Independent reconstruction from the event and exact checked-out history.
  // A self-consistent but narrowed artifact must not omit changed tests.
  const independentlyDerived=deriveFocusPlan(env);
  const execution=verifyFocusPlan(selection,{head,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,inventory:exactInventory(),weights:manifest(),aresInteractive:requestedAresInteractive(env,head),nativeFoundation:independentlyDerived.nativeFoundation??'none',retiredPaths:independentlyDerived.retiredPaths??[]});
  if(JSON.stringify(selection)!==JSON.stringify(independentlyDerived))throw Error('Focused plan differs from exact push evidence');
  // The subprocess inherits only the independently reconstructed tier, not
  // a caller-supplied environment override. Non-isolated routes run Grand.
  process.env.MAPPO_NATIVE_QUALIFICATION_TIER=independentlyDerived.qualificationTier||'grand';
  if(mode==='syntax') {
    for(const p of selection.changedPaths) if(/^(src|scripts|tests)\/.*\.(js|mjs)$/.test(p)&&existsSync(p)) runNode(['--check',p]);
  } else if(mode==='test') {
    if(!selection.tests.length||selection.tests.some(p=>!/^tests\/[^/]+\.test\.js$/.test(p)||!existsSync(p))) throw Error('Invalid selected tests');
    if(execution.shards!==1)throw Error('Parallel plan cannot run as single job');
    runTimedSelection({selected:selection.tests,shard:1,shards:1,commit:head});
  } else if(mode==='build-lane') {
    // Reached only after exact plan and push evidence reconstruction above.
    const shard=Number(env.FOCUS_SHARD),lane=focusedShardBuildLane(independentlyDerived,shard);
    if(!env.GITHUB_OUTPUT)throw Error('Missing build lane output path');
    writeFileSync(env.GITHUB_OUTPUT,'lane='+lane+'\n',{flag:'a'});
    console.log('FOCUSED_BUILD_LANE '+JSON.stringify({head,shard,lane}));
  } else if(mode==='shard') {
    const shard=Number(env.FOCUS_SHARD);
    if(!Number.isSafeInteger(shard)||shard<1||shard>execution.shards||execution.shards<2)throw Error('Invalid focused shard');
    runTimedSelection({selected:execution.groups[shard-1].files,shard,shards:execution.shards,commit:head});
  } else if(mode==='complete') {
    const directory=resolve('focused-reports');
    const reports=readdirSync(directory).filter(p=>/^node-\d+\.json$/.test(p)).map(p=>JSON.parse(readFileSync(join(directory,p),'utf8')));
    const evidence=verifyFocusReports(selection,reports);
    console.log('FOCUSED_COMPLETENESS '+JSON.stringify(evidence));
  } else throw Error('Unknown focused CI mode');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) runCLI(process.argv[2]);

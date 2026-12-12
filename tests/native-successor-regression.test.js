import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LEGACY_ANCHOR,LEGACY_TREE,SUCCESSOR_NATIVE,SUCCESSOR_SHARED} from '../scripts/development/native-successor-inventory.mjs';
import {deriveSuccessorPlan,verifySuccessorPlan,verifySuccessorReports,verifySuccessorCombined,verifySuccessorFull,successorRequestedTier,FULL_BROWSER_WITNESSES,successorBrowserLanes,combineFullBrowserLanes} from '../scripts/development/native-successor-regression.mjs';
import {SCOUT_WITNESSES} from '../scripts/development/native-browser-tiers.mjs';
import {rotationCases} from '../scripts/development/native-browser-rotation.mjs';
function clipboardReceipt(columns){
 const work={review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}};
 return {version:1,viewport:columns===1?{width:1920,height:1080}:{width:2560,height:720},saveMs:1,cancelReview:true,cancelStamp:true,twoCopyHistory:true,sourceChangeInvalidates:true,undoRestoresClipboard:true,saveReopen:true,replacementClears:true,placements:['numeric','pointer'].map((mode,i)=>({mode,reviewMs:1,applyMs:1,firstReviewMs:1,sourcePreserved:true,access:true,ids:Array.from({length:5},(_,j)=>'e:'+('1'.repeat(32))+':'+(i*5+j+1)),actualOffset:{dx:i?35:11,dy:0},expectedOffset:{dx:i?35:11,dy:0,tolerance:i?1/16+1e-7:0},...(i?{cameraZoom:16}:{}),work}))};
}
function momentumReceipt(columns){
 const h=(undo,redo=0,bytes=3700)=>({undo,redo,limit:32,byteLimit:16777216,bytes}),summary={samples:32,min:1,median:1,max:1};
 return {version:1,input:'clipboard-controls',viewport:columns===1?{width:1920,height:1080}:{width:2560,height:720},baseOffset:{dx:11,dy:0},initialBuildings:1024,finalBuildings:1056,copies:32,cancelPreserves:true,allocationPreserved:true,sourcePreserved:true,exactReplay:true,saveReopen:true,replacementClears:true,saveMs:1,history:h(32),timing:{review:summary,apply:summary,undo:summary,redo:summary},
  copyRows:Array.from({length:32},(_,i)=>{const tile=Math.floor(i/3);return {step:i+1,offset:{dx:11+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64},reviewMs:1,applyMs:1,reviewWork:{success:true,limit:2000000,spent:1,remaining:1999999},applyWork:{success:true,limit:4000000,spent:1,remaining:3999999},createdIds:Array.from({length:5},(_,j)=>'e:'+('2'.repeat(32))+':'+(i*5+j+1)),history:h(i+1,0,(i+1)*100+500)};}),
  replayRows:['undo','redo'].flatMap(direction=>Array.from({length:32},(_,i)=>{const step=direction==='undo'?31-i:i+1;return {direction,step,ms:1,exact:true,history:h(step,32-step)};}))};
}
const source='a'.repeat(40),identity={source,runId:'42',attempt:'1',tier:'scout'};
const inventory={version:1,head:source,legacyAnchor:LEGACY_ANCHOR,legacyTree:LEGACY_TREE,native:SUCCESSOR_NATIVE,shared:SUCCESSOR_SHARED,historical:['tests/old-engine.test.js']};
const weights=JSON.parse(readFileSync(new URL('../scripts/development/native-node-weights.json',import.meta.url),'utf8'));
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


test('native Scout is the routine draft gate; deeper qualification remains explicit',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 for(const part of ["branches: ['feature/new-world-native-foundation']","'[native-successor-full]'","MAPPO_SUCCESSOR_TIER: ${{ needs.plan.outputs.tier }}","gh api repos/Onyxiadust/Mappo/pulls/165","fetch-depth: 0","native-successor-regression.mjs plan","native-successor-regression.mjs lane","native-successor-regression.mjs run","native-successor-regression.mjs combined","needs: [plan, node, browser]","test \"$NODE_RESULT\" = success","github.run_attempt"])assert(workflow.includes(part),part);
 assert(!workflow.includes('workflow_dispatch:'));assert(!workflow.includes('merge_group:'));assert(!workflow.includes('MAPPO_SUCCESSOR_TIER: grand'));assert(workflow.includes("if: needs.plan.outputs.tier == 'grand'"));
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


test('full successor request is exclusive and never inferred from a Scout or default',()=>{
 assert.equal(successorRequestedTier('x [native-successor-scout]'),'scout');
 assert.equal(successorRequestedTier('x [native-successor-full]'),'grand');
 assert.equal(successorRequestedTier('ordinary development commit'),'scout');
 for(const bad of ['[native-successor-grand]', '[native-successor-full] [native-successor-scout]', '[native-successor-full] [native-successor-full]'])assert.throws(()=>successorRequestedTier(bad));
});
test('full successor candidate independently binds full native Node and both complete browser cohorts',()=>{
 const id={...identity,tier:'grand'},p=deriveSuccessorPlan(inventory,weights,id),reports=envelopes.map(e=>({...e,tier:'grand'}));
 const browser={version:1,...id,mode:'full-browser',manifest:{...manifest},
  ratification:['chromium','firefox'].flatMap(browser=>[1,4].map(columns=>({browser,columns,clipboard:clipboardReceipt(columns),momentum:momentumReceipt(columns),buildings:1024,initialEntities:4095,entityLimit:9216,panZoom:true,saveReopen:true,times:{open:1,save:1},operations:[...['near','far'].map(target=>({operation:'drag-cancel',target,pickingMs:1,visualDragMs:1,releaseReviewMs:1,acceptedUnchanged:true})),{operation:'numeric-cancel',ms:1,acceptedUnchanged:true},{operation:'keyboard-direct',reviewMs:1,applyMs:1,undoMs:1,redoMs:1,roundtrip:true},{operation:'access',reviewMs:1,applyMs:1,strategy:'access',roundtrip:true,work:{review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}}},{operation:'copy',outcome:'complete-roundtrip',reviewMs:1,applyMs:1,undoMs:1,redoMs:1,roundtrip:true,consumedIds:true,freshIds:true,sourcePreserved:true,access:true,work:{review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}}},{operation:'unsupported-road-copy',code:'UNSUPPORTED_CAPABILITY',acceptedUnchanged:true},...['road-split','connector-split'].map(operation=>({operation,reviewMs:1,applyMs:1,undoMs:1,redoMs:1,roundtrip:true,consumedIds:true}))]}))),
  results:['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(FULL_BROWSER_WITNESSES.map(k=>[k,true]))})),
  rotation:{version:1,worlds:[['small',42],['medium',2026],['large',42]],angles:[15,90,-135,180],totalTrials:144,
   browsers:['chromium','firefox'].map(browser=>({browser,trials:rotationCases('grand').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))}};
 const result=verifySuccessorFull(p,reports,browser,manifest,inventory,weights,id);
 assert.equal(result.fullBrowserCoverage,true);assert.equal(result.fullExperimentalCorpus,true);assert.equal(result.legacyGateCredit,false);
 assert.deepEqual(result.browser.momentum,{layouts:4,copies:128,replays:256});
 assert.equal(result.browser.rotationTrials,144);assert.equal(result.node.activeFiles,p.tests.length);
 // Each complete proof is reconstructed from four disjoint same-attempt
 // worker envelopes;neither duplicate cores nor partial large evidence pass.
 const lanes=['chromium','firefox'].flatMap(engine=>{
  const core={...browser.results.find(r=>r.engine===engine)};delete core.largeCityRatification;
  const shared={version:1,...id,mode:'full-browser-lane',manifest:{...manifest}};
  return [{...shared,lane:engine+'-core',results:[core],rotation:browser.rotation.browsers.filter(r=>r.browser===engine),ratification:[],quickening:[],performance:Array.from({length:8},()=>({engine}))},
   {...shared,lane:engine+'-large',results:[],rotation:[],performance:[],ratification:browser.ratification.filter(r=>r.browser===engine),quickening:[1,4].flatMap(columns=>[0,1,2].map(sample=>({browser:engine,columns,sample,initialBuildings:1024,exactParity:true,referenceParity:true,applyWork:{reference:1,candidate:1},modes:Object.fromEntries(['quiet','observed','rebuilt','reference'].map(mode=>[mode,{optionSemantics:true,times:{firstReview:1,repeatReview:1,apply:1,undo:1,redo:1}}]))})))}];
 });
 assert.deepEqual(combineFullBrowserLanes(lanes,manifest,id),browser);
 for(const mutate of [r=>r.pop(),r=>r[1]=r[0],r=>r[0].attempt='2',r=>r[0].source='d'.repeat(40),r=>r[0].manifest.sha256='d'.repeat(64),r=>r[0].results[0].publicApi=false,r=>r[0].rotation[0].trials.pop(),r=>r[0].performance.pop(),r=>r[1].ratification[0].momentum.replayRows.pop(),r=>r[1].quickening.pop(),r=>r[1].quickening[0].sample=1,r=>r[1].quickening[0].referenceParity=false,r=>r[1].quickening[0].modes.quiet.times.apply=NaN,r=>r[1].quickening[0].applyWork.candidate=4000001]){
  const bad=structuredClone(lanes);mutate(bad);assert.throws(()=>combineFullBrowserLanes(bad,manifest,id));
 }
 assert.deepEqual(successorBrowserLanes('scout'),['scout']);assert.deepEqual(successorBrowserLanes('grand'),['chromium-core','firefox-core','chromium-large','firefox-large']);assert.throws(()=>successorBrowserLanes('unknown'));

 assert.equal(FULL_BROWSER_WITNESSES.length,49);
 assert.throws(()=>verifySuccessorFull(p,reports,{version:1,browser:'chromium',source,qualification:false,message:'diagnostic only'},manifest,inventory,weights,id));
 for(const mutate of [b=>b.ratification[0].entityLimit=4608,b=>b.tier='scout',b=>b.mode='scout',b=>b.attempt='2',b=>b.source='d'.repeat(40),b=>b.manifest.sha256='d'.repeat(64),b=>b.results.pop(),b=>b.results[0].publicApi=false,b=>delete b.ratification,b=>delete b.ratification[0].clipboard,b=>delete b.ratification[0].momentum,b=>b.ratification[0].momentum.copies=31,b=>b.ratification[0].momentum.copyRows.pop(),b=>b.ratification[0].momentum.replayRows.pop(),b=>b.ratification[0].momentum.copyRows[0].step=2,b=>b.ratification[0].momentum.copyRows[1].createdIds[0]=b.ratification[0].momentum.copyRows[0].createdIds[0],b=>b.ratification[0].momentum.copyRows[0].applyWork.spent=4000001,b=>b.ratification[0].momentum.copyRows[0].history.byteLimit*=2,b=>b.ratification[0].momentum.copyRows[0].offset.dx++,b=>b.ratification[0].momentum.replayRows[0].exact=false,b=>b.ratification[0].momentum.replayRows[0].step=0,b=>b.ratification[0].momentum.replayRows[0].history.bytes++,b=>b.ratification[0].momentum.input='api',b=>b.ratification[0].momentum.timing.apply.median=0,b=>b.ratification[0].momentum.cancelPreserves=false,b=>b.ratification[0].momentum.allocationPreserved=false,b=>b.ratification[0].momentum.replacementClears=false,b=>b.ratification[0].momentum.copyRows[0].reviewWork.remaining++,b=>b.ratification[0].momentum.history.bytes=16777217,b=>b.ratification[0].momentum.copyRows[0].history.limit=64,b=>b.ratification[0].momentum.copyRows[0].reviewMs=NaN,b=>b.ratification[0].momentum.sourcePreserved=false,b=>b.ratification[0].momentum.finalBuildings=1055,b=>b.ratification[0].clipboard.cancelStamp=false,b=>b.ratification[0].clipboard.twoCopyHistory=false,b=>b.ratification[0].clipboard.placements.pop(),b=>b.ratification[0].clipboard.placements[1].mode='api',b=>b.ratification[0].clipboard.placements[1].ids[0]=b.ratification[0].clipboard.placements[0].ids[0],b=>b.ratification[0].clipboard.placements[0].firstReviewMs=-1,b=>b.ratification[0].clipboard.placements[1].actualOffset.dx+=100,b=>b.ratification[0].clipboard.placements[0].work.apply.spent=4000001,b=>b.ratification[0].clipboard.placements[1].expectedOffset.tolerance=100,b=>b.ratification[0].clipboard.saveReopen=false,b=>b.ratification.pop(),b=>b.ratification[1].columns=1,b=>b.ratification[0].operations.pop(),b=>b.ratification[0].operations[0].acceptedUnchanged=false,b=>b.ratification[0].operations[4].work.apply.spent=4000001,b=>b.ratification[0].operations[5].outcome='review-work-refusal',b=>b.ratification[0].operations[5].freshIds=false,b=>b.ratification[0].operations[5].sourcePreserved=false,b=>b.ratification[0].operations[5].access=false,b=>b.ratification[0].operations[5].work.review.spent=2000001,b=>delete b.results[1].roadSplit,b=>b.rotation.totalTrials=48,b=>b.rotation.browsers[0].trials.pop(),b=>b.rotation.browsers[0].trials[0].applyWork=4000001,b=>b.rotation.browsers.forEach(r=>r.trials[0].effects[0].action='retire')]){
  const bad=structuredClone(browser);mutate(bad);assert.throws(()=>verifySuccessorFull(p,reports,bad,manifest,inventory,weights,id));
 }
 assert.throws(()=>verifySuccessorFull(p,reports.slice(1),browser,manifest,inventory,weights,id));
 assert.throws(()=>verifySuccessorFull(p,reports,browser,manifest,inventory,weights,identity));
 const refused=structuredClone(browser);
 for(const r of refused.rotation.browsers){
  const i=r.trials.findIndex(t=>t.group==='roads'),t=r.trials[i];
  r.trials[i]={preset:t.preset,seed:t.seed,group:t.group,angleDegrees:t.angleDegrees,accepted:false,code:'RELATIONSHIP_CONFLICT',causes:[],work:{spent:1,limit:2000000},elapsedMs:1};
 }
 assert.equal(verifySuccessorFull(p,reports,refused,manifest,inventory,weights,id).browser.rotationTrials,144);
 refused.rotation.browsers.forEach(r=>r.trials.find(t=>!t.accepted).code='RESOURCE_EXHAUSTED');
 assert.throws(()=>verifySuccessorFull(p,reports,refused,manifest,inventory,weights,id));
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 for(const part of ['[native-successor-full]','full-browser','browser-full-evidence.json','needs.plan.outputs.tier','needs: [plan, node, browser]'])assert(workflow.includes(part),part);
});


test('browser diagnostics upload on failure while all qualification job results remain mandatory',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8'),browser=workflow.slice(workflow.indexOf('  browser:'),workflow.indexOf('  complete:'));
 assert.deepEqual(workflow.match(/^    timeout-minutes: .+$/gm),['    timeout-minutes: 5','    timeout-minutes: 30','    timeout-minutes: 30','    timeout-minutes: 5']);
 assert.match(browser,/- uses: actions\/upload-artifact@[a-f0-9]{40}[^\n]*\n        if: always\(\)\n        with:\n          name: successor-browser-/);
 assert(!workflow.includes('continue-on-error:'));
 for(const result of ['PLAN_RESULT','NODE_RESULT','BROWSER_RESULT'])assert(workflow.includes('test "$'+result+'" = success'));
 assert(workflow.includes('needs: [plan, node, browser]'));
});

test('native scheduling uses qualified native weights and conserves derived split timing without changing the shared historical manifest',()=>{
 const native=JSON.parse(readFileSync(new URL('../scripts/development/native-node-weights.json',import.meta.url),'utf8'));
 assert.equal(native.source,'1c7adb270af97ddeb03b90500f4a6df8173a3d34');assert.equal(native.runId,'47619556752');assert.equal(native.files.length,77);assert.equal(new Set(native.files.map(r=>r.file)).size,77);
 const partition=native.files.filter(r=>r.sourceFile===native.partitionSource.file);assert.equal(partition.length,13);assert(Math.abs(partition.reduce((n,r)=>n+r.ms,0)-native.partitionSource.ms)<.001);
 assert(partition.every(r=>r.basis.includes('estimate')));assert.deepEqual(deriveSuccessorPlan(inventory,native,identity).execution.shards,16);
 const producer=readFileSync(new URL('../scripts/development/native-successor-regression.mjs',import.meta.url),'utf8');assert(producer.includes("json('scripts/development/native-node-weights.json')"));
 const historical=JSON.parse(readFileSync(new URL('../scripts/ci-node-weights.json',import.meta.url),'utf8'));assert.equal(historical.source,'c959c45cb8cfdc64984187f664924ddd568b4327');
});


test('parallel browser workflow requires every worker and preserves timeouts,toolchain and failure diagnostics',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 for(const text of ['browser_matrix: ${{ steps.plan.outputs.browser_matrix }}','max-parallel: 23','fail-fast: false','lane: ${{ fromJSON(needs.plan.outputs.browser_matrix) }}','MAPPO_BROWSER_LANE: ${{ matrix.lane }}','successor-browser-${{ github.run_id }}-${{ github.run_attempt }}-${{ matrix.lane }}','merge-multiple: false','browser-combine browser-workers'])assert(workflow.includes(text),text);
 const source=readFileSync(new URL('../scripts/development/native-browser-qa.mjs',import.meta.url),'utf8');
 for(const text of ["if(cohort!=='large')","if(cohort!=='core')","engines.length*8","engines.length*6","witness.unchanged('before')","witness.project('state'+step,'state32')",'BROWSER_HARNESS_OVERHEAD','BROWSER_ENDURANCE_PROGRESS'])assert(source.includes(text),text);
 assert(!workflow.includes('continue-on-error:'));assert(!source.includes('waitForTimeout'));
});

test('CI rebalance requires all source-bound Scout and inactive browser workers without changing Grand',async()=>{
 const {scoutExecutionLanes,combineScoutWorkers}=await import('../scripts/development/native-scout-balance.mjs');assert.deepEqual(scoutExecutionLanes(false),['scout']);assert.deepEqual(successorBrowserLanes('scout',{inactiveTwoK:true}),['scout','inactive-chromium','inactive-firefox']);assert.deepEqual(successorBrowserLanes('grand',{inactiveTwoK:true}),successorBrowserLanes('grand'));assert.throws(()=>scoutExecutionLanes('true'));
 const core={version:3,...identity,mode:'scout',manifest:{...manifest},results:['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),representativeRotation:['chromium','firefox'].map(browser=>({browser,trials:rotationCases('scout').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))};assert.deepEqual(combineScoutWorkers([{lane:'scout',payload:core}],manifest,identity),core);
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),ids=twoThousandOperationCases(buildUnitedCityDocument(4,{columns:4})).map(x=>x.id),nativeIdentity={source,sha256:'c'.repeat(64),playableSha256:'b'.repeat(64),inventorySha256:'d'.repeat(64),baseInputSha256:'e'.repeat(64),mixedInputSha256:'f'.repeat(64),targetId:'e:00000000000000000000000000000002:16713'},work={review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}},independent={status:'passed',work:{limit:6000000,spent:1}},row=id=>({id,status:'passed',cancel:true,consent:true,stale:true,exactReplay:true,reopened:true,archiveBytes:1,work,independent,times:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo','save','reopen'].map(k=>[k,1]))}),native=engine=>({version:1,source,runId:identity.runId,attempt:identity.attempt,engine,profile:'royal-breakthrough-e-inactive',active:false,rectangles:false,artifactSha256:nativeIdentity.sha256,playableSha256:nativeIdentity.playableSha256,inventorySha256:nativeIdentity.inventorySha256,baseInputSha256:nativeIdentity.baseInputSha256,mixedInputSha256:nativeIdentity.mixedInputSha256,targetId:nativeIdentity.targetId,offline:true,errors:[],network:[],counts:{buildings:2048,entities:8191,relations:8448},mixedCounts:{buildings:2049,entities:8201,relations:8451},workflows:ids.map(row),mixed:[1600,2560].map(width=>({...row('mixed-copy-move'),width,height:900})),controls:[1600,2560].map(width=>({width,height:900,actualControls:true,cancel:true,exactReplay:true,elapsedMs:1,work:work.apply,independent}))}),workers=[{lane:'scout',payload:core},...['chromium','firefox'].map(e=>({lane:'inactive-'+e,payload:native(e)}))];assert.deepEqual(combineScoutWorkers(workers,manifest,identity,{inactiveTwoK:true,nativeIdentity}),core);
 for(const mutate of [x=>x.pop(),x=>x.push(x[0]),x=>x[1].lane='inactive-firefox',x=>x[1].payload.engine='firefox',x=>x[1].payload.source='0'.repeat(40),x=>x[2].payload.attempt='2',x=>x[2].payload.workflows.pop(),x=>x[2].payload.targetId='wrong',x=>x[1].payload.workflows[0].work.apply.spent=4000001,x=>x[0].payload.results.pop(),x=>x[1].payload.artifactSha256='a'.repeat(64)]){const bad=structuredClone(workers);mutate(bad);assert.throws(()=>combineScoutWorkers(bad,manifest,identity,{inactiveTwoK:true,nativeIdentity}));}
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');assert(workflow.includes('inactive-chromium|inactive-firefox'));assert(workflow.includes('MAPPO_INACTIVE_TWO_K_OFFLOAD=1'));assert(workflow.includes('max-parallel: 23'));assert(workflow.includes("timeout-minutes: 30"));
});

test('Royal Coronation legal small controls cover all layouts and forty mixed edits without engine changes',async()=>{
 const {CORONATION_LAYOUTS,measureCoronationLayout,measureCoronationSession}=await import('../scripts/development/royal-coronation.mjs');for(const layout of CORONATION_LAYOUTS){const r=await measureCoronationLayout(layout,{buildings:32});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);}const r=await measureCoronationSession({buildings:32});assert.equal(r.status,'passed');assert.equal(r.rows.length,40);assert.equal(r.notAttempted,0);assert.equal(r.blocked.length,0);assert(r.replays.every(x=>x.work.success&&x.work.limit===4000000));
});

test('Royal Coronation browser evidence distinguishes complete lifecycles from atomic budget gaps',async()=>{
 const {verifyCoronationBrowserReceipt}=await import('../scripts/development/royal-coronation.mjs'),seal=JSON.parse(readFileSync(new URL('../docs/development/metrics/royal-coronation-seal.json',import.meta.url),'utf8')),base=seal.receipts[0],m={source:base.source,runId:base.runId,attempt:base.attempt,engine:base.engine,sha256:base.artifactSha256,playableSha256:base.playableSha256,inventorySha256:base.inventorySha256},inputs=['stretched','sparse','complex'].map((layout,i)=>({layout,id:['direct-far','copy-functional','access-repair'][i],inputSha256:String(i+1).repeat(64),targetId:'e:00000000000000000000000000000002:72'})),r={version:1,...m,artifactSha256:m.sha256,status:'passed',active:false,rectangles:false,offline:true,errors:[],network:[],rows:inputs.map(e=>({...structuredClone(base.workflows.find(x=>x.id===e.id)),...e,buildings:2048}))};assert(verifyCoronationBrowserReceipt(r,m,inputs));const partial=structuredClone(r);partial.status='partial';const e=inputs[1];partial.rows[1]={...e,buildings:2048,status:'refused',diagnostic:{code:'RESOURCE_EXHAUSTED'},atomic:true,stage:'apply',failureWork:{success:false,limit:4000000,spent:4000000},elapsedMs:1,independent:r.rows[1].independent};assert(verifyCoronationBrowserReceipt(partial,m,inputs));for(const mutate of [x=>x.source='0'.repeat(40),x=>x.rows.pop(),x=>x.rows[0].inputSha256='f'.repeat(64),x=>x.rows[1].targetId='wrong',x=>x.rows[0].work.review.limit++,x=>x.rows[1].diagnostic.code='INVALID_INPUT',x=>x.status='passed',x=>x.rows[1].exactReplay=true,x=>x.active=true,x=>x.artifactSha256=m.playableSha256]){const x=structuredClone(partial);mutate(x);assert.throws(()=>verifyCoronationBrowserReceipt(x,m,inputs));}assert.throws(()=>verifyCoronationBrowserReceipt({...r,source:undefined},{...m,source:undefined},inputs));
 const source=readFileSync(new URL('../scripts/development/native-successor-regression.mjs',import.meta.url),'utf8');assert(source.includes("coronation-'+engine+'.json'"));assert(source.includes('verifyCoronationBrowserReceipt'));assert(source.includes('Coronation requires explicit inactive native Scout'));
});

test('Coronation browser CLI imports its complete module graph without a top-level await cycle',async()=>{
 const {spawnSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url'),entry=fileURLToPath(new URL('../scripts/development/native-inactive-browser-worker.mjs',import.meta.url)),r=spawnSync(process.execPath,[entry,'--check-modules'],{encoding:'utf8',timeout:5000});assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr);assert(r.stdout.includes('NATIVE_BROWSER_WORKER_IMPORT_READY'));const library=readFileSync(new URL('../scripts/development/native-inactive-two-k.mjs',import.meta.url),'utf8');assert(!library.includes("args[0]==='--browser'"));const bad=spawnSync(process.execPath,[entry,'coronation-invalid'],{encoding:'utf8',timeout:5000});assert.notEqual(bad.status,0);assert(!bad.stdout.includes('ROYAL_CORONATION_BROWSER'));
});

test('Coronation parallel layout workers require complete nonduplicate engine and layout coverage',async()=>{
 const {scoutExecutionLanes,combineScoutWorkers}=await import('../scripts/development/native-scout-balance.mjs'),{coronationWorkerReceiptFile}=await import('../scripts/development/native-successor-regression.mjs'),seal=JSON.parse(readFileSync(new URL('../docs/development/metrics/royal-coronation-seal.json',import.meta.url),'utf8')),base=seal.receipts[0],id={source:base.source,runId:base.runId,attempt:base.attempt,tier:'scout'},m={source:id.source,sha256:base.playableSha256,bytes:1142592,stage:'NW-09 development preview'},nativeIdentity={source:id.source,sha256:base.artifactSha256,playableSha256:base.playableSha256,inventorySha256:base.inventorySha256,baseInputSha256:base.baseInputSha256,mixedInputSha256:base.mixedInputSha256,targetId:base.targetId},inputs=['stretched','sparse','complex'].map((layout,i)=>({layout,id:['direct-far','copy-functional','access-repair'][i],inputSha256:String(i+1).repeat(64),targetId:'e:00000000000000000000000000000002:72'})),core={version:3,...id,mode:'scout',manifest:m,results:['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),representativeRotation:['chromium','firefox'].map(browser=>({browser,trials:rotationCases('scout').map(c=>({...c,accepted:true,strategy:'direct',effects:[{kind:'building',action:'rotate'}],reviewWork:1,applyWork:1,elapsedMs:1}))}))},workers=[{lane:'scout',payload:core},...seal.receipts.map(payload=>({lane:'inactive-'+payload.engine,payload})),...['chromium','firefox'].flatMap(engine=>inputs.map(e=>({lane:'coronation-'+engine+'-'+e.layout,payload:{version:1,...id,engine,artifactSha256:nativeIdentity.sha256,playableSha256:nativeIdentity.playableSha256,inventorySha256:nativeIdentity.inventorySha256,status:'passed',active:false,rectangles:false,offline:true,errors:[],network:[],rows:[{...structuredClone(base.workflows.find(x=>x.id===e.id)),...e,buildings:2048}]}})))];
 assert.equal(scoutExecutionLanes(true,{coronation:true}).length,9);assert.deepEqual(successorBrowserLanes('scout',{inactiveTwoK:true,coronation:true}),scoutExecutionLanes(true,{coronation:true}));assert.throws(()=>scoutExecutionLanes(false,{coronation:true}));assert.equal(coronationWorkerReceiptFile('chromium','sparse'),'coronation-chromium-sparse.json');assert.equal(coronationWorkerReceiptFile('firefox'),'coronation-firefox.json');assert.throws(()=>coronationWorkerReceiptFile('firefox','wrong'));assert.deepEqual(combineScoutWorkers(workers,m,id,{inactiveTwoK:true,nativeIdentity,coronation:true,coronationInputs:inputs}),core);
 for(const mutate of [x=>x.pop(),x=>x.push(x[3]),x=>x[3].lane=x[4].lane,x=>x[3].payload.engine='firefox',x=>x[4].payload.rows[0].layout='complex',x=>x[6].payload.source='f'.repeat(40),x=>x[7].payload.rows[0].inputSha256='f'.repeat(64),x=>x[8].payload.rows[0].work.apply.spent=4000001,x=>x[3].payload.rows.push(x[3].payload.rows[0]),x=>x[1].payload.workflows.pop()]){const bad=structuredClone(workers);mutate(bad);assert.throws(()=>combineScoutWorkers(bad,m,id,{inactiveTwoK:true,nativeIdentity,coronation:true,coronationInputs:inputs}));}
 const partial=structuredClone(workers),p=partial.find(x=>x.lane==='coronation-firefox-sparse').payload;p.status='partial';p.rows=[{...inputs[1],buildings:2048,status:'refused',diagnostic:{code:'RESOURCE_EXHAUSTED'},stage:'apply',atomic:true,elapsedMs:1,failureWork:{success:false,limit:4000000,spent:4000000},independent:p.rows[0].independent}];assert.deepEqual(combineScoutWorkers(partial,m,id,{inactiveTwoK:true,nativeIdentity,coronation:true,coronationInputs:inputs}),core);p.status='passed';assert.throws(()=>combineScoutWorkers(partial,m,id,{inactiveTwoK:true,nativeIdentity,coronation:true,coronationInputs:inputs}));
});

test('Coronation single-layout producer writes only its assigned exact-build receipt (Node protocol)',async()=>{
 const {mkdtemp,rm,readFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm'),{writeNativePreview}=await import('../scripts/development/native-standalone.mjs'),{writeInactiveTwoKPreview,buildInactiveTwoKPreview}=await import('../scripts/development/native-inactive-two-k.mjs'),{qualifyCoronationBrowser}=await import('../scripts/development/royal-coronation.mjs'),dir=await mkdtemp(join(tmpdir(),'coronation-layout-protocol-')),savedEnv={GITHUB_SHA:process.env.GITHUB_SHA,GITHUB_RUN_ID:process.env.GITHUB_RUN_ID,GITHUB_RUN_ATTEMPT:process.env.GITHUB_RUN_ATTEMPT},oldWindow=globalThis.window,oldNative=globalThis.__coronationProtocolNative,oldOracle=globalThis.__coronationOracle;let closed=false;
 try{process.env.GITHUB_SHA=source;process.env.GITHUB_RUN_ID='42';process.env.GITHUB_RUN_ATTEMPT='1';await writeNativePreview(dir,source);await writeInactiveTwoKPreview(dir,source);const html=await buildInactiveTwoKPreview(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));new Script(script.replace('\nnwMountPreview();\n})();','\nglobalThis.__coronationProtocolNative={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();const native=globalThis.__coronationProtocolNative;let n=960000;const h=native.create({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Coronation protocol'});const api=native.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>q.operation==='replicate'?h.previewReplication(q):h.previewCoordinated(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w),requestGenerate:q=>h.generate(q)}).api;globalThis.window={Mappo:api};const page={on(){},async goto(){},async waitForFunction(){},async addScriptTag({content}){new Script(content).runInThisContext();window.__coronationOracle=globalThis.__coronationOracle;},async evaluate(fn,args){return fn(args);},async close(){closed=true;}},browser={async newPage(){return page;}},result=await qualifyCoronationBrowser(browser,'chromium',pathToFileURL(dir+'/'),{layout:'stretched'});assert.equal(result.rows.length,1);assert.equal(result.rows[0].layout,'stretched');assert.equal(result.rows[0].status,'passed');assert(closed);const receipt=JSON.parse(await readFile(join(dir,'coronation-chromium-stretched.json'),'utf8'));assert.equal(receipt.source,source);assert.equal(receipt.rows.length,1);await assert.rejects(()=>readFile(join(dir,'coronation-chromium.json')));
 }finally{for(const [k,v]of Object.entries(savedEnv))if(v===undefined)delete process.env[k];else process.env[k]=v;for(const [k,v]of [['window',oldWindow],['__coronationProtocolNative',oldNative],['__coronationOracle',oldOracle]])if(v===undefined)delete globalThis[k];else globalThis[k]=v;await rm(dir,{recursive:true,force:true});}
});

test('Detached F receipts bind the exact candidate, unchanged references, engine, input, prefix and all lifecycle budgets',async()=>{
 const {verifyBudgetFBrowserReceipt,budgetFBuild}=await import('../scripts/development/royal-budget-f.mjs'),{identity:b}=await budgetFBuild();assert.equal(b.playableSha256,'84e50b8eaa7383a0816fd8419ec86daa6c26a320015f0850dde45e68fd84d2d3');assert.equal(b.referenceSha256,'98940d4d2fe71232c552b66cffa0b04b8c68c383f0704be513e01a2b5ea59ceb');assert.notEqual(b.sha256,b.referenceSha256);assert.notEqual(b.sha256,b.playableSha256);
 const m={...b,source,runId:'42',attempt:'1',engine:'firefox'},e={kind:'mixed-road',layout:'mixed',id:'road-width',inputSha256:'a'.repeat(64),targetId:'e:'+'1'.repeat(32)+':70',prefix:18},r={version:1,...identity,source,runId:'42',attempt:'1',engine:'firefox',profile:b.profile,kind:e.kind,artifactSha256:b.sha256,referenceSha256:b.referenceSha256,playableSha256:b.playableSha256,inventorySha256:b.inventorySha256,status:'passed',active:false,rectangles:false,offline:true,errors:[],network:[],rows:[{...e,buildings:2048,status:'passed',cancel:true,consent:true,stale:true,exactReplay:true,reopened:true,archiveBytes:1,work:{review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1}},independent:{status:'passed',work:{limit:6000000,spent:1}},times:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo','save','reopen'].map(k=>[k,1]))}]};assert(verifyBudgetFBrowserReceipt(r,m,e));
 for(const mutate of [x=>x.rows.pop(),x=>x.rows.push(x.rows[0]),x=>x.profile='royal-breakthrough-e-inactive',x=>x.source='0'.repeat(40),x=>x.runId='43',x=>x.attempt='2',x=>x.engine='chromium',x=>x.referenceSha256='b'.repeat(64),x=>x.artifactSha256=b.referenceSha256,x=>x.inventorySha256='b'.repeat(64),x=>x.rows[0].prefix=17,x=>x.rows[0].inputSha256='b'.repeat(64),x=>x.rows[0].targetId='wrong',x=>x.rows[0].id='copy-functional',x=>x.rows[0].kind='sparse',x=>x.rows[0].work.review.limit++,x=>x.rows[0].work.apply.spent=4000001,x=>x.rows[0].independent.work.spent=6000001,x=>x.rows[0].exactReplay=false,x=>x.rows[0].times.undo=NaN,x=>x.rows[0].archiveBytes=20971521,x=>x.errors.push('error'),x=>x.network.push('https://example.test'),x=>x.active=true,x=>x.rectangles=true,x=>x.status='partial']){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyBudgetFBrowserReceipt(bad,m,e));}
 const worker=readFileSync(new URL('../scripts/development/native-inactive-browser-worker.mjs',import.meta.url),'utf8'),combined=readFileSync(new URL('../scripts/development/native-successor-regression.mjs',import.meta.url),'utf8');assert(worker.includes('await runInactiveTwoKWorker(args[0])'));assert(worker.includes('[royal-budget-f]'));assert(combined.includes('Budget F requires explicit Coronation Scout'));assert(combined.includes('verifyBudgetFBrowserReceipt(receipt'));assert(combined.includes("for(const engine of ['chromium','firefox'])for(const input of inputs)"));
});

test('Detached F mounted source executes complete copy and road-width lifecycles through the public API (Node protocol)',async()=>{
 const {Script}=await import('node:vm'),{budgetFBuild}=await import('../scripts/development/royal-budget-f.mjs'),{runInactivePublicOperation}=await import('../scripts/development/native-inactive-two-k.mjs'),{coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),{twoThousandOperationCases,breakthroughPublicRequest}=await import('../scripts/development/royal-memory-baseline.mjs'),{html}=await budgetFBuild(),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]),saved=new Map(['__fProtocol','__nwTwoKResearch','__nwTwoKOriginalDecode'].map(k=>[k,globalThis[k]]));assert.equal(scripts.length,2);
 try{new Script(scripts[0].replace('\nnwMountPreview();\n})();','\nglobalThis.__fProtocol={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();new Script(scripts[1]).runInThisContext();let n=960000;const h=globalThis.__fProtocol.create({entropy:()=>String(++n).padStart(32,'0')});const a=globalThis.__fProtocol.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>q.operation==='replicate'?h.previewReplication(q):h.previewRoad(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w)}).api;
 const input=await coronationFixture('sparse',{buildings:32});for(const id of ['copy-functional','road-width']){h.open(new TextEncoder().encode(JSON.stringify(input.document)));const spec=twoThousandOperationCases(input).find(x=>x.id===id),r=await runInactivePublicOperation(a,{...spec,publicRequest:breakthroughPublicRequest(spec)},globalThis.__nwTwoKOriginalDecode);assert.equal(r.status,'passed');assert.equal(r.exactReplay,true);assert.equal(r.independent.status,'passed');assert.equal(r.work.review.limit,2000000);assert.equal(r.work.apply.limit,4000000);}
 }finally{for(const [k,v]of saved)if(v===undefined)delete globalThis[k];else globalThis[k]=v;}
});

test('Budget F browser producer preserves exact mixed-prefix counts after the earlier copy (Node protocol)',async()=>{
 const {mkdtemp,rm,readFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm'),{budgetFBuild,budgetFInput,budgetFInputIdentity,qualifyBudgetFBrowser,verifyBudgetFBrowserReceipt}=await import('../scripts/development/royal-budget-f.mjs'),dir=await mkdtemp(join(tmpdir(),'budget-f-prefix-protocol-')),envKeys=['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT'],savedEnv=new Map(envKeys.map(k=>[k,process.env[k]])),savedGlobals=new Map(['window','__fCountProtocol','__nwTwoKResearch','__nwTwoKOriginalDecode'].map(k=>[k,globalThis[k]]));let closed=false;
 try{process.env.GITHUB_SHA=source;process.env.GITHUB_RUN_ID='42';process.env.GITHUB_RUN_ATTEMPT='1';const {html,identity:build}=await budgetFBuild(),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);new Script(scripts[0].replace('\nnwMountPreview();\n})();','\nglobalThis.__fCountProtocol={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();new Script(scripts[1]).runInThisContext();let n=990000;const h=globalThis.__fCountProtocol.create({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'F mixed count protocol'});const api=globalThis.__fCountProtocol.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>h.previewRoad(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w)}).api;globalThis.window={Mappo:api,__nwTwoKOriginalDecode:globalThis.__nwTwoKOriginalDecode};
 const page={on(){},async goto(){},async waitForFunction(){},async evaluate(fn,args){return fn(args);},async close(){closed=true;}},browser={async newPage(){return page;}},r=await qualifyBudgetFBrowser(browser,'chromium',pathToFileURL(dir+'/'),'mixed-road');assert(closed);assert.equal(r.rows[0].buildings,2049);assert.deepEqual(r.rows[0].counts,{buildings:2049,entities:8201});assert.equal(r.rows[0].prefix,18);assert.equal(r.rows[0].inputSha256,'27879e370b46de602b4ed956fc6093b0766012d4b3942b90f764aecb911a0ada');assert.equal(r.rows[0].work.review.limit,2000000);assert.equal(r.rows[0].work.apply.limit,4000000);assert.equal(r.rows[0].exactReplay,true);assert.equal(r.rows[0].independent.status,'passed');const input=await budgetFInput('mixed-road'),e=budgetFInputIdentity(input,'mixed-road'),m={...build,source,runId:'42',attempt:'1',engine:'chromium'};assert(verifyBudgetFBrowserReceipt(r,m,e));for(const mutate of [x=>x.rows[0].buildings=2048,x=>x.rows[0].counts.buildings=2048,x=>x.rows[0].counts.entities--,x=>delete x.rows[0].counts]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyBudgetFBrowserReceipt(bad,m,e));}assert.deepEqual(JSON.parse(await readFile(join(dir,'budget-f-chromium-mixed-road.json'),'utf8')),r);
 }finally{for(const [k,v]of savedEnv)if(v===undefined)delete process.env[k];else process.env[k]=v;for(const [k,v]of savedGlobals)if(v===undefined)delete globalThis[k];else globalThis[k]=v;await rm(dir,{recursive:true,force:true});}
});

test('Inactive F artifact inventory and deterministic compiler preserve playable and frozen E, and reject substituted artifacts',async()=>{
 const {mkdtemp,readFile,writeFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{createHash}=await import('node:crypto'),{writeInactiveFPreview,verifyInactiveFPreview,inactiveFInventory}=await import('../scripts/development/native-inactive-f.mjs'),dir=await mkdtemp(join(tmpdir(),'inactive-f-artifact-'));try{const m=await writeInactiveFPreview(dir,source),i=await inactiveFInventory();assert.equal(m.profile,'royal-budget-f-inactive');assert.equal(m.active,false);assert.equal(m.rectangles,false);assert.equal(m.playableSha256,'84e50b8eaa7383a0816fd8419ec86daa6c26a320015f0850dde45e68fd84d2d3');assert.equal(m.referenceSha256,'98940d4d2fe71232c552b66cffa0b04b8c68c383f0704be513e01a2b5ea59ceb');assert.equal(i.modules.length,43);assert.notEqual(m.sha256,m.referenceSha256);assert.deepEqual(await verifyInactiveFPreview(dir,source),m);await assert.rejects(()=>verifyInactiveFPreview(dir,'0'.repeat(40)));const html=await readFile(join(dir,'inactive-f.html'),'utf8'),bad=html+'\n';await writeFile(join(dir,'inactive-f.html'),bad);await writeFile(join(dir,'inactive-f-manifest.json'),JSON.stringify({...m,sha256:createHash('sha256').update(bad).digest('hex'),bytes:Buffer.byteLength(bad)}));await assert.rejects(()=>verifyInactiveFPreview(dir,source));await writeInactiveFPreview(dir,source);assert.deepEqual(await verifyInactiveFPreview(dir,source),m);}finally{await rm(dir,{recursive:true,force:true});}
});

test('Inactive F browser routing retains all old workers and strictly requires four exact-build native receipts',async()=>{
 const {inactiveFBrowserLanes,verifyInactiveFWorkers,writeInactiveFPreview}=await import('../scripts/development/native-inactive-f.mjs'),{mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),dir=await mkdtemp(join(tmpdir(),'inactive-f-receipts-'));try{const build=await writeInactiveFPreview(dir,source),base=JSON.parse(readFileSync(new URL('../docs/development/metrics/royal-coronation-seal.json',import.meta.url),'utf8')).receipts[0],id={source,runId:'42',attempt:'1'},m={...build,...id},baseInputs=Object.fromEntries(['baseInputSha256','mixedInputSha256','targetId'].map(k=>[k,base[k]])),inputs=['sparse','mixed-road'].map((kind,i)=>({kind,layout:i?'mixed':'sparse',id:i?'road-width':'copy-functional',prefix:i?18:0,inputSha256:String(i+1).repeat(64),targetId:'e:'+'1'.repeat(32)+':70',counts:{buildings:i?2049:2048,entities:i?8201:8191}})),common=engine=>({version:1,...id,engine,profile:build.profile,active:false,rectangles:false,artifactSha256:build.sha256,playableSha256:build.playableSha256,referenceSha256:build.referenceSha256,inventorySha256:build.inventorySha256,qualifiedDetachedSha256:build.qualifiedDetachedSha256,offline:true,errors:[],network:[]}),workers=['chromium','firefox'].flatMap(engine=>[{lane:'native-f-'+engine,payload:{...structuredClone(base),...common(engine)}},{lane:'native-f-blockers-'+engine,payload:{...common(engine),status:'passed',rows:inputs.map(e=>({...structuredClone(base.workflows.find(x=>x.id===e.id)),...e,buildings:e.counts.buildings}))}}]);assert(verifyInactiveFWorkers(workers,m,inputs,baseInputs));assert.equal(inactiveFBrowserLanes().length,4);assert.equal(successorBrowserLanes('scout',{inactiveTwoK:true,coronation:true,inactiveF:true}).length,13);assert.deepEqual(successorBrowserLanes('scout',{inactiveTwoK:true,coronation:true,inactiveF:true}).slice(0,9),successorBrowserLanes('scout',{inactiveTwoK:true,coronation:true}));assert.throws(()=>successorBrowserLanes('scout',{inactiveF:true}));assert.throws(()=>successorBrowserLanes('grand',{inactiveTwoK:true,coronation:true,inactiveF:true}));
 for(const mutate of [x=>x.pop(),x=>x.push(x[0]),x=>x[0].lane=x[1].lane,x=>x[0].payload.profile='royal-breakthrough-e-inactive',x=>x[0].payload.source='0'.repeat(40),x=>x[1].payload.engine='firefox',x=>x[1].payload.artifactSha256=build.referenceSha256,x=>x[1].payload.referenceSha256='0'.repeat(64),x=>x[1].payload.qualifiedDetachedSha256='0'.repeat(64),x=>x[0].payload.workflows.pop(),x=>x[0].payload.controls.pop(),x=>x[1].payload.rows.pop(),x=>x[1].payload.rows[1].buildings=2048,x=>delete x[1].payload.rows[1].counts,x=>x[1].payload.rows[1].work.review.limit++,x=>x[1].payload.rows[0].work.apply.spent=4000001,x=>x[1].payload.rows[0].inputSha256='0'.repeat(64),x=>x[1].payload.rows[1].prefix=17,x=>x[1].payload.rows[0].exactReplay=false,x=>x[1].payload.network.push('https://example.test')]){const bad=structuredClone(workers);mutate(bad);assert.throws(()=>verifyInactiveFWorkers(bad,m,inputs,baseInputs));}
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8'),cli=readFileSync(new URL('../scripts/development/native-successor-regression.mjs',import.meta.url),'utf8');assert(workflow.includes('native-f-*)'));assert(workflow.includes('max-parallel: 23'));assert(cli.includes('Inactive F requires detached F reference qualification'));assert(cli.includes('verifyInactiveFWorkers(workers'));assert(cli.includes('await verifyInactiveFPreview(resolve(args[0],name),identity.source)'));
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('Exact inactive F HTML completes both former blockers through the full browser producer protocol',async()=>{
 const {mkdtemp,readFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm'),{writeNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildInactiveFPreview,qualifyInactiveFBlockers}=await import('../scripts/development/native-inactive-f.mjs'),dir=await mkdtemp(join(tmpdir(),'native-f-blockers-protocol-')),envKeys=['GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT'],savedEnv=new Map(envKeys.map(k=>[k,process.env[k]])),savedGlobals=new Map(['window','__nativeFProtocol','__nwInactiveFOracle'].map(k=>[k,globalThis[k]]));let closed=false;
 try{process.env.GITHUB_SHA=source;process.env.GITHUB_RUN_ID='42';process.env.GITHUB_RUN_ATTEMPT='1';await writeNativePreview(dir,source);const html=await buildInactiveFPreview(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));new Script(script.replace('\nnwMountPreview();\n})();','\nglobalThis.__nativeFProtocol={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();let n=990000;const h=globalThis.__nativeFProtocol.create({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Native F blocker protocol'});const a=globalThis.__nativeFProtocol.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>q.operation==='replicate'?h.previewReplication(q):h.previewRoad(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w)}).api;globalThis.window={Mappo:a};const page={on(){},async goto(url){assert(url.endsWith('/inactive-f.html'));},async waitForFunction(){},async addScriptTag({content}){new Script(content).runInThisContext();window.__nwInactiveFOracle=globalThis.__nwInactiveFOracle;},async evaluate(fn,args){return fn(args);},async close(){closed=true;}},browser={async newPage(){return page;}},r=await qualifyInactiveFBlockers(browser,'chromium',pathToFileURL(dir+'/'));assert(closed);assert.equal(r.profile,'royal-budget-f-inactive');assert.deepEqual(r.rows.map(x=>x.status),['passed','passed']);assert.deepEqual(r.rows.map(x=>x.buildings),[2048,2049]);assert.equal(r.rows[1].counts.entities,8201);assert.equal(r.rows[1].inputSha256,'27879e370b46de602b4ed956fc6093b0766012d4b3942b90f764aecb911a0ada');for(const x of r.rows){assert.equal(x.exactReplay,true);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);}assert.equal(await readFile(join(dir,'inactive-f.html'),'utf8'),html);assert.deepEqual(JSON.parse(await readFile(join(dir,'native-f-blockers-chromium.json'),'utf8')),r);
 }finally{for(const [k,v]of savedEnv)if(v===undefined)delete process.env[k];else process.env[k]=v;for(const [k,v]of savedGlobals)if(v===undefined)delete globalThis[k];else globalThis[k]=v;await rm(dir,{recursive:true,force:true});}
});

test('RE-08 Scout pairs preserve independent logical reports, isolated outputs and failure propagation',async()=>{
 const {successorNodeJobs}=await import('../scripts/development/native-successor-regression.mjs');
 const pairs=successorNodeJobs(plan);
 assert.deepEqual(pairs.map(({shard,second})=>[shard,second]),
  [[1,9],[14,5],[11,13],[6,16],[8,10],[2,12],[3,4],[15,7]]);
 const singles=plan.execution.groups.map(({shard})=>({shard,second:0}));
 for(const tier of ['grand','vanguard'])assert.deepEqual(successorNodeJobs({...plan,tier}),singles);
 for(const change of [p=>p.execution.groups.pop(),p=>p.execution.groups.reverse(),
  p=>p.execution.groups[0].shard=2,p=>p.execution.shards=8,p=>p.tier='unknown']){
  const broken=structuredClone(plan);change(broken);assert.throws(()=>successorNodeJobs(broken));
 }
 const reports=pairs.flatMap(({shard,second})=>[envelopes[shard-1],envelopes[second-1]]);
 const check=rows=>verifySuccessorReports(plan,rows,manifest,inventory,weights,identity);
 assert.equal(check(reports).node.tests,plan.tests.length);
 for(let i=0;i<reports.length;i++){
  assert.throws(()=>check(reports.filter((_,index)=>index!==i)));
  assert.throws(()=>check(reports.map((r,index)=>index===i?reports[i^1]:r)));
 }
 const workflow=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8');
 const job=workflow.slice(workflow.indexOf('\n  node:\n'),workflow.indexOf('\n  browser:\n'));
 assert(job.includes('include: ${{ fromJSON(needs.plan.outputs.matrix) }}'));
 assert(job.includes('fail-fast: false'));
 assert(!job.includes('continue-on-error'));
 assert(job.includes('git worktree add --quiet --detach "$other" "$GITHUB_SHA"'));
 assert(job.includes("if: ${{ !cancelled() && steps.isolate.outcome == 'success' }}"));
 assert(job.includes("if: ${{ !cancelled() && steps.paired.outcome == 'success' }}"));
 for(const field of ['shard','second']){
  const id='${{ matrix.'+field+' }}';
  assert(job.includes('mjs run successor-plan/successor-plan.json '+id+' successor-'+id+'.json'));
  assert(job.includes('name: successor-report-${{ github.run_id }}-${{ github.run_attempt }}-'+id));
 }
 assert(job.includes('path: ${{ runner.temp }}/second-shard/successor-${{ matrix.second }}.json'));
});

test('RS-07 requires the named behavior on the same build and distinguishes out-of-tier omissions',async()=>{
 const {catalogue,keyOf}=await import('../scripts/development/royal-stewardship-rs07-catalogue.mjs');
 const {indexRows,verifyIndex,verifyBrowserUnion,observation}=await import('../scripts/development/royal-stewardship-rs07-coverage.mjs');
 const {digest}=await import('../scripts/development/royal-stewardship-rs07-parity.mjs');
 const required=await catalogue();
 const cases=JSON.parse(readFileSync(new URL('../scripts/development/royal-stewardship-rs07-cases.json',import.meta.url)));
 assert.deepEqual(cases.grand,FULL_BROWSER_WITNESSES);
 for(const file of new Set(required.map(r=>r.test)))assert(readFileSync(new URL('../'+file,import.meta.url)).length);
 // Pin names, parameters, expected values, selectors, browser and assignment.
 assert.equal(digest(required),'dcd57952af381d36efb438ff80c0374366a4503e9313ad1587ec1123571442dc');
 const build={source:'a'.repeat(40),sha256:'b'.repeat(64),graphSha256:'c'.repeat(64),attempt:'1'};
 // In-memory protocol fixtures only. They never reach an artifact or the CLI.
 const fixture=r=>({inputKind:'test',inputSha256:digest(keyOf(r)),receiptSha256:digest(r),observed:true});
 const scout=indexRows(required,{...build,runId:'11',tier:'scout'},fixture);
 const grand=indexRows(required,{...build,runId:'12',tier:'grand'},fixture);
 assert.equal(scout.rows.length,1912);assert.equal(grand.rows.length,288);
 assert.equal(scout.omissions.length,288);assert.equal(grand.omissions.length,1912);
 const expected={scout,grand};
 assert.equal(verifyBrowserUnion(required,[scout,grand],expected),2200);
 for(const index of [scout,grand])assert.throws(()=>verifyBrowserUnion(required,[index],expected),/both tiers/);
 const broken=structuredClone(grand);broken.build.sha256='d'.repeat(64);
 assert.throws(()=>verifyBrowserUnion(required,[scout,broken],expected),/different sha256|wrong build/);
 const sp=r=>r.scenario==='SP09'&&r.engine==='firefox';
 const rotation=r=>r.feature==='rotation'&&r.scenario.startsWith('large:')&&r.engine==='chromium';
 for(const [index,remove] of [[scout,sp],[grand,rotation]]){
  const changed=structuredClone(index);
  changed.rows=changed.rows.filter(r=>!remove(r));
  assert.throws(()=>verifyIndex(changed,index),/missing/);
 }
 assert.throws(()=>indexRows(required,scout.build,r=>sp(r)?null:fixture(r)),/missing required/);
 for(const [mutate,reason] of [
  [i=>i.rows.push(i.rows[0]),/duplicate/],
  [i=>i.rows.find(sp).engine='chromium',/duplicate/],
  [i=>i.rows.find(sp).historical=true,/historical/],
  [i=>i.rows.find(sp).attempt='2',/wrong evidence/],
  [i=>i.rows.find(sp).runId='17',/wrong evidence/],
  [i=>i.rows.find(sp).inputSha256='d'.repeat(64),/wrong evidence/],
  [i=>i.rows.find(sp).observed=false,/wrong evidence/],
  [i=>i.build.source='d'.repeat(40),/wrong build/],
  [i=>i.build.sha256='d'.repeat(64),/wrong build/],
  [i=>i.build.graphSha256='d'.repeat(64),/wrong build/],
  [i=>i.omissions.pop(),/incorrect omission/],
  [i=>i.omissions.push({key:keyOf(i.rows.pop()),reason:'waived'}),/missing/]
 ]){
  const changed=structuredClone(scout);mutate(changed);
  assert.throws(()=>verifyIndex(changed,scout),reason);
 }
 const requirement=required.find(sp),row={id:'SP09',...requirement.expected};
 observation(requirement,{rows:[row]});
 assert.throws(()=>observation(requirement,{rows:[row,row]}),/duplicate scenario/);
 assert.throws(()=>observation(requirement,{rows:[{...row,evidence:{}}]}),/SP09/);
});

test('RS-07 independently links Engine F, rejects broken bindings and repeats the clean offline build',async t=>{
 const {execFileSync}=await import('node:child_process');
 const {mkdtemp,rm}=await import('node:fs/promises');
 const {tmpdir}=await import('node:os');
 const {join}=await import('node:path');
 const {writeNativePreview,verifyNativePreview}=await import('../scripts/development/native-playable.mjs');
 const {checkParity}=await import('../scripts/development/royal-stewardship-rs07-parity.mjs');
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 execFileSync(process.execPath,['--no-warnings','--experimental-vm-modules','scripts/development/royal-stewardship-rs07-graph.mjs','controls'],{env});
 const {graph,profiles}=checkParity();
 assert.notEqual(profiles.current.results.omitted.result,profiles.historical.results.omitted.result);
 const root=await mkdtemp(join(tmpdir(),'rs07-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const builds=[];
 for(const name of ['first','second']){
  const dir=join(root,name),m=await writeNativePreview(dir);
  assert.deepEqual(await verifyNativePreview(dir),m);
  assert.equal(m.sha256,graph.htmlSha256);
  builds.push(readFileSync(join(dir,'mappo-new-world.html')));
 }
 assert(builds[0].equals(builds[1]));
});

import {currentBrowserLanes,combineCurrentWorkflow} from './native-current-evidence.mjs';
import {inspectPushRoute} from './native-push-routing.mjs';
import {scoutExecutionLanes,combineScoutWorkers} from './native-scout-balance.mjs';
// HK-04C2: independent successor Node regression contract. No workflow trigger.
import {readFileSync,writeFileSync,rmSync,readdirSync,appendFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {inspectSuccessorInventory,LEGACY_ANCHOR,LEGACY_TREE,SUCCESSOR_NATIVE,SUCCESSOR_SHARED} from './native-successor-inventory.mjs';
import {verifyTimingReports,runTimedSelection,measuredAssignments} from '../ci-node-timing.mjs';
import {verifyNativePreview} from './native-playable.mjs';
import {verifyScoutWitnesses,SCOUT_WITNESSES} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';

const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)&&!/^0+$/.test(s);
const positive=s=>typeof s==='string'&&/^[1-9]\d*$/.test(s);
const file=p=>typeof p==='string'&&/^tests\/[^/]+\.test\.js$/.test(p);
const tiers=Object.freeze(['scout','vanguard','grand']);
const same=(a,b)=>isDeepStrictEqual(a,b);
const exactKeys=(value,keys)=>value!==null&&typeof value==='object'&&!Array.isArray(value)&&same(Object.keys(value).sort(),[...keys].sort());
const integerWithin=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
// RE-08 packs physical Scout jobs only. Logical assignments, artifact IDs and
// the independent sixteen-report verifier are shared with the other tiers.
export function successorNodeJobs(plan){
 const shards=plan.execution.groups.map(g=>g.shard);
 if(plan.execution.shards!==16||!same(shards,Array.from({length:16},(_,i)=>i+1)))
  throw Error('Expected the complete ordered Node inventory');
 if(!tiers.includes(plan.tier))throw Error('Unknown Node tier');
 const pairs=plan.tier==='scout'
  ?[[1,9],[14,5],[11,13],[6,16],[8,10],[2,12],[3,4],[15,7]]
  :shards.map(shard=>[shard]);
 if(!same(pairs.flat().sort((a,b)=>a-b),shards))throw Error('Invalid Node partition');
 return pairs.map(([shard,second=0])=>({shard,second}));
}

export function deriveSuccessorPlan(inventory,weights,{source,runId,attempt,tier}){
 if(!sha(source)||!positive(runId)||!positive(attempt)||!tiers.includes(tier)||
    inventory?.version!==1||inventory.head!==source||inventory.legacyAnchor!==LEGACY_ANCHOR||inventory.legacyTree!==LEGACY_TREE||
    !same(inventory.native,SUCCESSOR_NATIVE)||!same(inventory.shared,SUCCESSOR_SHARED)||
    !Array.isArray(inventory.historical)||!inventory.historical.length)
  throw Error('Invalid successor regression identity or inventory');
 const all=[...inventory.native,...inventory.shared,...inventory.historical];
 if(all.some(p=>!file(p))||new Set(all).size!==all.length||
    !same(inventory.historical,[...inventory.historical].sort()))
  throw Error('Invalid successor regression classification');
 const tests=[...inventory.native,...inventory.shared].sort();
 const execution={shards:16,groups:measuredAssignments(weights,tests,16)};
 const groups=execution.groups.map(g=>({...g,lane:'native'}));
 return {version:1,source,runId,attempt,tier,legacyAnchor:LEGACY_ANCHOR,legacyTree:LEGACY_TREE,
  tests,historical:[...inventory.historical],execution:{...execution,groups}};
}
export function verifySuccessorPlan(plan,inventory,weights,identity){
 const expected=deriveSuccessorPlan(inventory,weights,identity);
 if(!same(plan,expected))throw Error('Successor plan differs from exact inventory and run identity');
 return expected;
}
function manifestValid(m,source){
 return m&&same(Object.keys(m).sort(),['bytes','sha256','source','stage'])&&m.source===source&&
  typeof m.sha256==='string'&&/^[a-f0-9]{64}$/.test(m.sha256)&&Number.isSafeInteger(m.bytes)&&m.bytes>0&&
  m.stage==='NW-09 development preview';
}
export function verifySuccessorReports(plan,envelopes,manifest,inventory,weights,identity){
 const expected=verifySuccessorPlan(plan,inventory,weights,identity);
 if(!manifestValid(manifest,expected.source)||!Array.isArray(envelopes)||envelopes.length!==expected.execution.shards)
  throw Error('Invalid successor build or report inventory');
 for(const e of envelopes){
  if(!exactKeys(e,['version','source','runId','attempt','tier','shard','lane','manifest','report'])||
    e.version!==1||e.source!==expected.source||e.runId!==expected.runId||e.attempt!==expected.attempt||
    e.tier!==expected.tier||!same(e.manifest,manifest)||!Number.isSafeInteger(e.shard))
   throw Error('Stale or mismatched successor shard evidence');
  if(e.report?.node!=='v22.23.5'||e.report.platform!=='linux'||e.report.arch!=='x64')
   throw Error('Unqualified successor execution environment');
  const g=expected.execution.groups[e.shard-1];
  if(!g||g.shard!==e.shard||e.lane!==g.lane||e.report?.shard!==e.shard||
     !Array.isArray(e.report.files)||!same(e.report.files.map(r=>r.file).sort(),g.files))
   throw Error('Successor shard assignment differs');
 }
 const evidence=verifyTimingReports(envelopes.map(e=>e.report),{
  inventory:expected.tests,source:expected.source,runId:expected.runId,attempt:expected.attempt,shards:expected.execution.shards});
 if(evidence.files.some(r=>r.tests<1))throw Error('Successor test file has no executed cases');
 // The bounded cohort is selected before execution. Skipped/TODO tests
 // are not proof of qualification; no exception is currently approved.
 const keys=['tests','passed','failed','cancelled','skipped','todo'];
 for(const {report:r} of envelopes){
  for(const row of r.files){
   if(row.counts.passed!==row.counts.tests||row.counts.skipped!==0||row.counts.todo!==0)
    throw Error('Unexecuted or inconsistent successor test cases: '+row.file);
  }
  if(keys.some(k=>r.files.reduce((sum,row)=>sum+row.counts[k],0)!==r.total.counts[k]))
   throw Error('Successor file/aggregate outcome counts differ');
 }
 return {version:1,source:expected.source,runId:expected.runId,attempt:expected.attempt,tier:expected.tier,
  manifest:{...manifest},historicalCount:expected.historical.length,activeFiles:expected.tests.length,
  fullExperimentalCorpus:expected.tier==='grand',node:evidence};
}
// Combined candidate evidence is intentionally Scout-only. Reconstruct Node
// evidence from original envelopes rather than trusting a summary artifact.
export function verifySuccessorCombined(plan,envelopes,browser,manifest,inventory,weights,identity){
 if(identity.tier!=='scout')throw Error('Combined candidate requires explicit Scout tier');
 const node=verifySuccessorReports(plan,envelopes,manifest,inventory,weights,identity);
 if(!exactKeys(browser,['version','tier','mode','source','runId','attempt','manifest','results','representativeRotation'])||
    browser.version!==3||browser.tier!=='scout'||browser.mode!=='scout'||
    browser.source!==identity.source||browser.runId!==identity.runId||browser.attempt!==identity.attempt||
    !same(browser.manifest,manifest))
  throw Error('Stale or mismatched successor browser evidence');
 verifyScoutWitnesses(browser.results);
 const representativeTrials=verifyRotationWitnesses(browser.representativeRotation,'scout');
 // The mounted representative trial is more than a boolean assertion:
 // require its actual bounded-work and effect receipt fields.
 for(const row of browser.representativeRotation){
  if(!exactKeys(row,['browser','trials']))throw Error('Malformed representative browser row');
  const t=row.trials[0];
  if(!exactKeys(t,['preset','seed','group','angleDegrees','accepted','strategy','effects','reviewWork','applyWork','elapsedMs'])||
    typeof t.strategy!=='string'||!t.strategy.length||!Array.isArray(t.effects)||!t.effects.length||
    t.effects.some(e=>!exactKeys(e,['kind','action'])||![e.kind,e.action].every(v=>typeof v==='string'&&v.length)||['retire','create'].includes(e.action))||
    !integerWithin(t.reviewWork,2000000)||!integerWithin(t.applyWork,4000000)||!Number.isFinite(t.elapsedMs)||t.elapsedMs<0)
   throw Error('Malformed or over-budget representative rotation receipt');
 }
 return {version:1,kind:'native-successor-scout-candidate',source:identity.source,runId:identity.runId,
  attempt:identity.attempt,tier:'scout',manifest:{...manifest},node,
  browser:{engines:browser.results.map(r=>r.engine),witnesses:[...SCOUT_WITNESSES],representativeTrials},
  fullBrowserCoverage:false,fullExperimentalCorpus:false,legacyGateCredit:false};
}

export const FULL_BROWSER_WITNESSES=Object.freeze(["offline","generation","render","saveOpen","invalidPreserved","inspection","panZoom","ultrawide","transformation","history","dragPreview","landLifecycle","adaptiveClearance","accessRepair","royalAuthority","engineReunification","roadLiberation","roadReassignment","roadClearance","roadReconstruction","reconstructedLifecycle","royalForeknowledge","roadDominion","publicApi","junctionLifecycle","roadSplit","livingCanvas","liveFeedback","livePerformance","royalEtiquette","repeatDragContinuity","keyboardApply","hoverSelection","overlapCycle","qDrag","shiftReserved","precisionMovement","multiSelection","boxSelection","groupEditGuard","groupNumericKeyboard","groupQDrag","groupRepeatedGrab","groupPublicApi","publicAtomicCommit","apiTournamentLifecycle","rotationControls","rotationPublicApi","largeCityRatification"]);
export function successorRequestedTier(message){
 if(typeof message!=='string')throw Error('Missing successor request');
 const markers=[...message.matchAll(/\[native-successor-([^\]]+)\]/g)].map(m=>m[1]);
 if(markers.length>1||markers.some(m=>!['scout','full'].includes(m)))throw Error('Require exactly one successor request');
 return markers[0]==='full'?'grand':'scout';
}
export function verifyFullBrowserPayload(results,rotation){
 if(!Array.isArray(results)||results.length!==2||!same(results.map(r=>r.engine),['chromium','firefox']))throw Error('Full browser inventory differs');
 for(const r of results)if(!exactKeys(r,['engine',...FULL_BROWSER_WITNESSES])||FULL_BROWSER_WITNESSES.some(k=>r[k]!==true))throw Error('Missing full browser witness');
 if(!exactKeys(rotation,['version','worlds','angles','totalTrials','browsers'])||rotation.version!==1||!same(rotation.worlds,[['small',42],['medium',2026],['large',42]])||!same(rotation.angles,[15,90,-135,180])||rotation.totalTrials!==144)throw Error('Full rotation cohort differs');
 const total=verifyRotationWitnesses(rotation.browsers,'grand');
 for(const r of rotation.browsers){
  if(!exactKeys(r,['browser','trials']))throw Error('Malformed full rotation row');
  for(const t of r.trials){
   if(!Number.isFinite(t.elapsedMs)||t.elapsedMs<0)throw Error('Invalid full rotation timing');
   if(t.accepted){
    if(!exactKeys(t,['preset','seed','group','angleDegrees','accepted','strategy','effects','reviewWork','applyWork','elapsedMs'])||typeof t.strategy!=='string'||!t.strategy||!Array.isArray(t.effects)||!t.effects.length||t.effects.some(e=>!exactKeys(e,['kind','action'])||![e.kind,e.action].every(v=>typeof v==='string'&&v.length)||['retire','create'].includes(e.action))||!integerWithin(t.reviewWork,2000000)||!integerWithin(t.applyWork,4000000))throw Error('Invalid accepted full rotation receipt');
   }else{
    if(!exactKeys(t,['preset','seed','group','angleDegrees','accepted','code','causes','work','elapsedMs'])||typeof t.code!=='string'||!t.code||['INTERNAL_VERIFICATION_DEFECT','RESOURCE_EXHAUSTED','INVALID_INPUT','CONSENT_REQUIRED','STALE_REVIEW'].includes(t.code)||!Array.isArray(t.causes)||!t.work||!integerWithin(t.work.spent,2000000)||!integerWithin(t.work.limit,2000000)||t.work.spent>t.work.limit||t.group==='parcels'||(t.preset==='small'&&t.group==='first-building'&&t.angleDegrees===90))throw Error('Invalid refused full rotation receipt');
   }
  }
 }
 return total;
}
// Copy Caravan UI receipts cannot be replaced by API-only copies or refusals.
function verifyClipboardPayload(c,columns){
 const finite=n=>Number.isFinite(n)&&n>=0;
 if(!c||c.version!==1||c.viewport?.width!==(columns===1?1920:2560)||c.viewport?.height!==(columns===1?1080:720)||!finite(c.saveMs)||!Array.isArray(c.placements)||c.placements.length!==2)throw Error('Missing clipboard layout');
 for(const key of ['cancelReview','cancelStamp','twoCopyHistory','sourceChangeInvalidates','undoRestoresClipboard','saveReopen','replacementClears'])if(c[key]!==true)throw Error('Missing clipboard witness: '+key);
 const ids=new Set();
 for(const [i,p] of c.placements.entries()){
  if(p.mode!==(i===0?'numeric':'pointer')||p.sourcePreserved!==true||p.access!==true||!finite(p.reviewMs)||!finite(p.applyMs)||!Array.isArray(p.ids)||p.ids.length!==5)throw Error('Invalid clipboard placement');
  if(i===0&&!finite(p.firstReviewMs))throw Error('Missing first clipboard Review timing');
  for(const id of p.ids){if(typeof id!=='string'||id.length>51||!/^e:[a-f0-9]{32}:[1-9][0-9]*$/.test(id)||ids.has(id))throw Error('Clipboard IDs are not fresh');ids.add(id);}
  for(const [stage,limit] of [['review',2000000],['apply',4000000]]){const w=p.work?.[stage];if(w?.success!==true||w.limit!==limit||!integerWithin(w.spent,limit))throw Error('Invalid clipboard work');}
  const expected=p.expectedOffset,actual=p.actualOffset;
  if(!expected||!actual||![expected.dx,expected.dy,actual.dx,actual.dy].every(Number.isFinite)||!finite(expected.tolerance)||i===0&&expected.tolerance!==0||i===1&&(!Number.isFinite(p.cameraZoom)||p.cameraZoom<=0||Math.abs(expected.tolerance-(1/p.cameraZoom+1e-7))>1e-12))throw Error('Invalid clipboard pointer precision');
  if(Math.abs(actual.dx-expected.dx)>expected.tolerance||Math.abs(actual.dy-expected.dy)>expected.tolerance)throw Error('Clipboard destination differs');
 }
}

// Mandatory Momentum receipts: exact sequence,unchanged limits and raw timings.
function verifyMomentumPayload(c,columns){
 const finite=n=>Number.isFinite(n)&&n>=0;
 if(!exactKeys(c,['version','input','viewport','baseOffset','initialBuildings','finalBuildings','copies','copyRows','replayRows','timing','history','cancelPreserves','allocationPreserved','sourcePreserved','exactReplay','saveReopen','replacementClears','saveMs'])||c.version!==1||c.input!=='clipboard-controls'||c.initialBuildings!==1024||c.finalBuildings!==1056||c.copies!==32||!same(c.viewport,columns===1?{width:1920,height:1080}:{width:2560,height:720})||!finite(c.saveMs)||!Array.isArray(c.copyRows)||c.copyRows.length!==32||!Array.isArray(c.replayRows)||c.replayRows.length!==64||!exactKeys(c.baseOffset,['dx','dy'])||!Number.isFinite(c.baseOffset.dx)||c.baseOffset.dy!==0)throw Error('Invalid Momentum layout');
 for(const k of ['cancelPreserves','allocationPreserved','sourcePreserved','exactReplay','saveReopen','replacementClears'])if(c[k]!==true)throw Error('Missing Momentum witness: '+k);
 const history=(h,undo,redo)=>{
  if(!exactKeys(h,['undo','redo','limit','bytes','byteLimit'])||h.undo!==undo||h.redo!==redo||h.limit!==32||h.byteLimit!==16777216||!Number.isSafeInteger(h.bytes)||h.bytes<1||h.bytes>16777216)throw Error('Invalid Momentum retained history');
 };
 const ids=new Set();
 for(const [i,r] of c.copyRows.entries()){
  const tile=Math.floor(i/3),expected={dx:c.baseOffset.dx+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64};
  if(!exactKeys(r,['step','offset','reviewMs','applyMs','reviewWork','applyWork','createdIds','history'])||r.step!==i+1||!same(r.offset,expected)||!finite(r.reviewMs)||!finite(r.applyMs)||!Array.isArray(r.createdIds)||r.createdIds.length!==5)throw Error('Invalid Momentum copy');
  for(const id of r.createdIds){if(typeof id!=='string'||id.length>51||!/^e:[a-f0-9]{32}:[1-9][0-9]*$/.test(id)||ids.has(id))throw Error('Momentum copy IDs are not fresh');ids.add(id);}
  for(const [key,limit] of [['reviewWork',2000000],['applyWork',4000000]]){const w=r[key];if(w?.success!==true||w.limit!==limit||!integerWithin(w.spent,limit)||w.remaining!==limit-w.spent)throw Error('Invalid Momentum work');}
  history(r.history,i+1,0);
 }
 history(c.history,32,0);if(!same(c.history,c.copyRows.at(-1).history))throw Error('Momentum final retention differs');
 for(const [i,r] of c.replayRows.entries()){
  const direction=i<32?'undo':'redo',step=i<32?31-i:i-31;
  if(!exactKeys(r,['direction','step','ms','exact','history'])||r.direction!==direction||r.step!==step||r.exact!==true||!finite(r.ms))throw Error('Invalid Momentum replay');
  history(r.history,step,32-step);if(r.history.bytes!==c.history.bytes)throw Error('Momentum replay storage differs');
 }
 if(!exactKeys(c.timing,['review','apply','undo','redo']))throw Error('Invalid Momentum timings');
 const summarize=values=>{const v=[...values].sort((a,b)=>a-b);return {samples:v.length,min:v[0],median:(v[(v.length-1)>>1]+v[v.length>>1])/2,max:v.at(-1)};};
 for(const stage of ['review','apply','undo','redo']){
  const values=['review','apply'].includes(stage)?c.copyRows.map(r=>r[stage+'Ms']):c.replayRows.filter(r=>r.direction===stage).map(r=>r.ms);
  if(!same(c.timing[stage],summarize(values)))throw Error('Momentum timing summary differs');
 }
}

// R3 evidence must contain every actual layout and operation, not only a boolean.
export function verifyRatificationPayload(rows){
 if(!Array.isArray(rows)||rows.length!==4)throw Error('Missing Ratification layouts');
 const seen=new Set(),finite=n=>Number.isFinite(n)&&n>=0;
 for(const r of rows){
  const key=r.browser+':'+r.columns;
  if(!['chromium','firefox'].includes(r.browser)||![1,4].includes(r.columns)||seen.has(key)||r.buildings!==1024||r.initialEntities!==4095||r.entityLimit!==9216||r.panZoom!==true||r.saveReopen!==true||!finite(r.times?.open)||!finite(r.times?.save)||!Array.isArray(r.operations)||r.operations.length!==9)throw Error('Invalid Ratification layout');seen.add(key);
  verifyClipboardPayload(r.clipboard,r.columns);
  verifyMomentumPayload(r.momentum,r.columns);
  const expected=['drag-cancel:near','drag-cancel:far','numeric-cancel','keyboard-direct','access','copy','unsupported-road-copy','road-split','connector-split'];
  if(!same(r.operations.map(o=>o.operation+(o.operation==='drag-cancel'?':'+o.target:'')),expected))throw Error('Missing Ratification operation');
  for(const o of r.operations){
   if(o.operation==='drag-cancel'){
    if(o.acceptedUnchanged!==true||![o.pickingMs,o.visualDragMs,o.releaseReviewMs].every(finite))throw Error('Invalid Ratification drag');
   }else if(o.operation==='numeric-cancel'){
    if(o.acceptedUnchanged!==true||!finite(o.ms))throw Error('Invalid Ratification numeric cancel');
   }else if(o.operation==='unsupported-road-copy'){
    if(o.code!=='UNSUPPORTED_CAPABILITY'||o.acceptedUnchanged!==true)throw Error('Invalid Ratification unsupported refusal');
   }else if(o.operation==='copy'){
    if(o.outcome!=='complete-roundtrip'||o.roundtrip!==true||o.consumedIds!==true||o.freshIds!==true||o.sourcePreserved!==true||o.access!==true||![o.reviewMs,o.applyMs,o.undoMs,o.redoMs].every(finite)||o.work?.review?.success!==true||o.work?.apply?.success!==true||o.work.review.limit!==2000000||o.work.apply.limit!==4000000||!integerWithin(o.work.review.spent,2000000)||!integerWithin(o.work.apply.spent,4000000))throw Error('Invalid Ratification copy roundtrip');
   }else{
    if(o.roundtrip!==true||![o.reviewMs,o.applyMs].every(finite))throw Error('Invalid Ratification roundtrip');
    if(o.operation==='access'){
     if(o.strategy!=='access'||o.work?.review?.success!==true||o.work?.apply?.success!==true||o.work.review.limit!==2000000||o.work.apply.limit!==4000000||!integerWithin(o.work.review.spent,2000000)||!integerWithin(o.work.apply.spent,4000000))throw Error('Invalid Ratification access work');
    }else if(![o.undoMs,o.redoMs].every(finite)||o.operation.endsWith('split')&&o.consumedIds!==true)throw Error('Invalid Ratification history');
   }
  }
 }
 return rows.length;
}
export function verifySuccessorFull(plan,envelopes,browser,manifest,inventory,weights,identity){
 if(identity.tier!=='grand')throw Error('Full successor requires explicit Grand native tier');
 const node=verifySuccessorReports(plan,envelopes,manifest,inventory,weights,identity);
 if(!exactKeys(browser,['version','tier','mode','source','runId','attempt','manifest','results','rotation','ratification'])||browser.version!==1||browser.tier!=='grand'||browser.mode!=='full-browser'||browser.source!==identity.source||browser.runId!==identity.runId||browser.attempt!==identity.attempt||!same(browser.manifest,manifest))throw Error('Full browser identity differs');
 const rotationTrials=verifyFullBrowserPayload(browser.results,browser.rotation);
 const ratificationLayouts=verifyRatificationPayload(browser.ratification);
 return {version:1,kind:'native-successor-full-candidate',source:identity.source,runId:identity.runId,attempt:identity.attempt,tier:'grand',manifest:{...manifest},node,browser:{engines:browser.results.map(r=>r.engine),witnesses:[...FULL_BROWSER_WITNESSES],rotationTrials,ratificationLayouts,momentum:{layouts:ratificationLayouts,copies:browser.ratification.reduce((n,r)=>n+r.momentum.copyRows.length,0),replays:browser.ratification.reduce((n,r)=>n+r.momentum.replayRows.length,0)}},fullBrowserCoverage:true,fullExperimentalCorpus:true,legacyGateCredit:false};
}
export function coronationWorkerReceiptFile(engine,layout=null){
 if(!['chromium','firefox'].includes(engine)||layout!==null&&!['stretched','sparse','complex'].includes(layout))throw Error('Invalid Coronation receipt lane');
 return layout?'coronation-'+engine+'-'+layout+'.json':'coronation-'+engine+'.json';
}
export function successorBrowserLanes(tier,{inactiveTwoK=false,coronation=false,inactiveF=false}={}){
 if(typeof inactiveF!=='boolean'||inactiveF&&(!inactiveTwoK||!coronation||tier!=='scout'))throw Error('Inactive F requires Coronation Scout');
 if(tier==='scout')return [...scoutExecutionLanes(inactiveTwoK,{coronation}),...(inactiveF?['native-f-chromium','native-f-firefox','native-f-blockers-chromium','native-f-blockers-firefox']:[])];
 if(tier==='grand')return ['chromium-core','firefox-core','chromium-large','firefox-large'];
 throw Error('Invalid browser execution tier');
}
export function combineFullBrowserLanes(lanes,manifest,identity){
 const expected=successorBrowserLanes('grand');
 if(identity.tier!=='grand'||!sha(identity.source)||!positive(identity.runId)||!positive(identity.attempt)||!manifestValid(manifest,identity.source)||!Array.isArray(lanes)||lanes.length!==4||new Set(lanes.map(x=>x.lane)).size!==4)throw Error('Missing or duplicate full browser lane');
 for(const e of lanes){
  if(!exactKeys(e,['version','tier','mode','source','runId','attempt','manifest','lane','results','rotation','ratification','quickening','performance'])||e.version!==1||e.mode!=='full-browser-lane'||e.tier!=='grand'||e.source!==identity.source||e.runId!==identity.runId||e.attempt!==identity.attempt||!same(e.manifest,manifest)||!expected.includes(e.lane))throw Error('Foreign full browser lane identity');
 }
 const results=[],rotation=[],ratification=[],quickening=[];
 for(const engine of ['chromium','firefox']){
  const core=lanes.find(x=>x.lane===engine+'-core'),large=lanes.find(x=>x.lane===engine+'-large');
  const keys=FULL_BROWSER_WITNESSES.filter(k=>k!=='largeCityRatification');
  if(!Array.isArray(core.results)||core.results.length!==1||!exactKeys(core.results[0],['engine',...keys])||core.results[0].engine!==engine||keys.some(k=>core.results[0][k]!==true)||!Array.isArray(core.rotation)||core.rotation.length!==1||core.rotation[0].browser!==engine||core.ratification.length!==0||core.quickening.length!==0||!Array.isArray(core.performance)||core.performance.length!==8||core.performance.some(r=>r.engine!==engine))throw Error('Incomplete core browser lane');
  if(large.results.length!==0||large.rotation.length!==0||large.performance.length!==0||!Array.isArray(large.ratification)||large.ratification.length!==2||!same(large.ratification.map(r=>[r.browser,r.columns]),[[engine,1],[engine,4]])||!Array.isArray(large.quickening)||large.quickening.length!==6)throw Error('Incomplete large browser lane');
  for(const [i,q]of large.quickening.entries()){
   const columns=i<3?1:4,sample=i%3;
   if(q.browser!==engine||q.columns!==columns||q.sample!==sample||q.initialBuildings!==1024||q.exactParity!==true||q.referenceParity!==true||!exactKeys(q.modes,['quiet','observed','rebuilt','reference'])||!q.applyWork||!integerWithin(q.applyWork.reference,4000000)||!integerWithin(q.applyWork.candidate,4000000))throw Error('Missing matched Quickening trial');
   for(const m of Object.values(q.modes))if(m.optionSemantics!==true||!exactKeys(m.times,['firstReview','repeatReview','apply','undo','redo'])||Object.values(m.times).some(n=>!Number.isFinite(n)||n<0))throw Error('Invalid Quickening timing/option witness');
  }
  results.push({...core.results[0],largeCityRatification:true});rotation.push(core.rotation[0]);ratification.push(...large.ratification);quickening.push(...large.quickening);
 }
 const rotationPayload={version:1,worlds:[['small',42],['medium',2026],['large',42]],angles:[15,90,-135,180],totalTrials:144,browsers:rotation};
 verifyFullBrowserPayload(results,rotationPayload);verifyRatificationPayload(ratification);
 return {version:1,...identity,mode:'full-browser',manifest,results,rotation:rotationPayload,ratification};
}
async function fullBrowser(env){
 const source=env.GITHUB_SHA,runId=env.GITHUB_RUN_ID,attempt=env.GITHUB_RUN_ATTEMPT;
 const git=args=>execFileSync('git',['-c','safe.directory='+process.cwd(),...args],{encoding:'utf8'}).trim();
 if(env.GITHUB_REF_NAME!=='feature/new-world-native-foundation'||!sha(source)||!positive(runId)||!positive(attempt)||git(['rev-parse','HEAD'])!==source||successorRequestedTier(git(['show','-s','--format=%B',source]))!=='grand'||env.MAPPO_SUCCESSOR_TIER!=='grand')throw Error('Require exact full successor browser request');
 const dir=resolve('artifacts/native-preview'),manifest=await verifyNativePreview(dir,source);
 const lane=env.MAPPO_BROWSER_LANE;
 if(lane){
  if(!successorBrowserLanes('grand').includes(lane))throw Error('Invalid full browser worker');
  const out=resolve(dir,'lanes',lane);mkdirSync(out,{recursive:true});
  for(const name of ['mappo-new-world.html','manifest.json'])copyFileSync(resolve(dir,name),resolve(out,name));
  for(const name of ['browser-results.json','rotation-qualification.json','ratification-results.json','quickening-final.json','living-canvas-performance.json','browser-lane.json'])rmSync(resolve(out,name),{force:true});
  execFileSync(process.execPath,['scripts/development/native-browser-qa.mjs'],{stdio:'inherit',env});
  if(!same(await verifyNativePreview(out,source),manifest))throw Error('Lane browser artifact changed');
  const payload={version:1,tier:'grand',mode:'full-browser-lane',source,runId,attempt,manifest,lane,results:json(resolve(out,'browser-results.json')),rotation:json(resolve(out,'rotation-qualification.json')).browsers,ratification:json(resolve(out,'ratification-results.json')),quickening:json(resolve(out,'quickening-final.json')).results,performance:json(resolve(out,'living-canvas-performance.json')).trials};
  writeFileSync(resolve(out,'browser-lane.json'),JSON.stringify(payload,null,2)+'\n');return;
 }

 for(const f of ['browser-results.json','rotation-qualification.json','browser-full-evidence.json','ratification-results.json'])rmSync(resolve(dir,f),{force:true});
 execFileSync(process.execPath,['scripts/development/native-browser-qa.mjs'],{stdio:'inherit'});
 const results=json(resolve(dir,'browser-results.json')),rotation=json(resolve(dir,'rotation-qualification.json')),ratification=json(resolve(dir,'ratification-results.json'));
 verifyFullBrowserPayload(results,rotation);verifyRatificationPayload(ratification);
 if(!same(await verifyNativePreview(dir,source),manifest))throw Error('Full browser artifact changed');
 writeFileSync(resolve(dir,'browser-full-evidence.json'),JSON.stringify({version:1,tier:'grand',mode:'full-browser',source,runId,attempt,manifest,results,rotation,ratification},null,2)+'\n');
}

const json=p=>JSON.parse(readFileSync(p,'utf8'));
function context(env){
 const identity={source:env.GITHUB_SHA,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,tier:env.MAPPO_SUCCESSOR_TIER};
 if(env.GITHUB_REF_NAME!=='feature/new-world-native-foundation'||!sha(identity.source)||
    !positive(identity.runId)||!positive(identity.attempt)||!tiers.includes(identity.tier))
  throw Error('Successor requires explicit hosted draft branch identity and tier');
 const message=execFileSync('git',['show','-s','--format=%B',identity.source],{encoding:'utf8'});
 if(successorRequestedTier(message)!==identity.tier)throw Error('Successor tier differs from exact request');
 const inventory=inspectSuccessorInventory(process.cwd(),identity.source);
 const historicalWeights=json('scripts/development/native-node-weights.json');
 const weights=json('scripts/development/native-node-weights-20261207.json');
 if(weights.previousWeightSource!==historicalWeights.source)throw Error('Scheduling baseline differs from retained historical weights');
 const pushRoute=inspectPushRoute(env);if(pushRoute.mode!=='complete')throw Error('Fast checks cannot enter full qualification');const broad=pushRoute.currentProfiles;
 const inactiveTwoK=broad||message.includes('[native-inactive-two-k]'),coronation=broad||message.includes('[royal-coronation]');if(coronation&&(!inactiveTwoK||identity.tier!=='scout'))throw Error('Coronation requires explicit inactive native Scout');
 const budgetF=broad||message.includes('[royal-budget-f]');if(budgetF&&(!coronation||identity.tier!=='scout'))throw Error('Budget F requires explicit Coronation Scout');
 const inactiveF=broad||message.includes('[native-inactive-f]');if(inactiveF&&!budgetF)throw Error('Inactive F requires detached F reference qualification');
 return {identity,inventory,weights,inactiveTwoK,coronation,budgetF,inactiveF};
}
async function cli(mode,args,env=process.env){
 if(mode==='full-browser'&&args.length===0)return fullBrowser(env);
 const {identity,inventory,weights,inactiveTwoK,coronation,budgetF,inactiveF}=context(env);
 if(mode==='browser-combine'&&args.length===1&&identity.tier==='scout'){
  await combineCurrentWorkflow(args[0],identity);
  const {sealBrowser}=await import('./royal-stewardship-rs07-coverage.mjs');
  await sealBrowser(args[0],identity,await verifyNativePreview(undefined,identity.source));
  return;
 }
 if(mode==='browser-combine'&&args.length===1){
  const manifest=await verifyNativePreview(undefined,identity.source),expected=currentBrowserLanes(identity.tier).map(lane=>'successor-browser-'+identity.runId+'-'+identity.attempt+'-'+lane).sort();
  if(!same(readdirSync(args[0]).sort(),expected))throw Error('Missing,extra or duplicate browser artifacts');
  const payloads=[];
  for(const name of expected){const dir=resolve(args[0],name);if(!same(await verifyNativePreview(dir,identity.source),manifest))throw Error('Worker artifact differs');const p=json(resolve(dir,identity.tier==='grand'?'browser-lane.json':name.endsWith('-scout')?'browser-scout-evidence.json':name.includes('-native-f-')?name.slice(('successor-browser-'+identity.runId+'-'+identity.attempt+'-').length).replace(/^native-f-(chromium|firefox)$/,'inactive-f-$1')+'.json':name.includes('-coronation-')?name.slice(('successor-browser-'+identity.runId+'-'+identity.attempt+'-').length)+'.json':'inactive-two-k-'+(name.endsWith('-chromium')?'chromium':'firefox')+'.json'));if(identity.tier==='grand'&&name!=='successor-browser-'+identity.runId+'-'+identity.attempt+'-'+p.lane)throw Error('Misnamed browser worker artifact');payloads.push(p);}
  let nativeIdentity=null;
  if(identity.tier==='scout'&&inactiveTwoK){
   const {verifyInactiveTwoKPreview,inactiveTwoKReceiptInputs}=await import('./native-inactive-two-k.mjs');
   const hashes=[];for(const lane of ['inactive-chromium','inactive-firefox'])hashes.push(await verifyInactiveTwoKPreview(resolve(args[0],'successor-browser-'+identity.runId+'-'+identity.attempt+'-'+lane),identity.source));
   if(!same(hashes[0],hashes[1]))throw Error('Inactive browser workers built different candidates');
   nativeIdentity={...hashes[0],...await inactiveTwoKReceiptInputs()};
  }
  let coronationInputs=null;
  if(coronation){
   const {coronationReceiptInputs,verifyCoronationBrowserReceipt}=await import('./royal-coronation.mjs');coronationInputs=await coronationReceiptInputs();const workers=[];
   for(const engine of ['chromium','firefox'])for(const input of coronationInputs){const lane='coronation-'+engine+'-'+input.layout,dir=resolve(args[0],'successor-browser-'+identity.runId+'-'+identity.attempt+'-'+lane),{verifyInactiveTwoKPreview}=await import('./native-inactive-two-k.mjs'),m=await verifyInactiveTwoKPreview(dir,identity.source);for(const k of ['sha256','playableSha256','inventorySha256'])if(m[k]!==nativeIdentity[k])throw Error('Coronation build differs from native workers');const receipt=json(resolve(dir,coronationWorkerReceiptFile(engine,input.layout)));verifyCoronationBrowserReceipt(receipt,{...nativeIdentity,...identity,engine},[input],{layouts:[input.layout]});workers.push({engine,layout:input.layout,status:receipt.status,passed:receipt.rows.filter(x=>x.status==='passed').length,blocked:receipt.rows.filter(x=>x.status==='refused').length});}
   console.log('ROYAL_CORONATION_COMBINED '+JSON.stringify({...identity,engines:['chromium','firefox'],layouts:coronationInputs.map(x=>x.layout),workers,artifactSha256:nativeIdentity.sha256,active:false}));
  }
  if(budgetF){
   const {budgetFBuild,budgetFInput,budgetFInputIdentity,verifyBudgetFBrowserReceipt}=await import('./royal-budget-f.mjs'),{identity:build}=await budgetFBuild(),inputs=[];
   for(const kind of ['sparse','mixed-road'])inputs.push(budgetFInputIdentity(await budgetFInput(kind),kind));
   for(const engine of ['chromium','firefox'])for(const input of inputs){const lane='coronation-'+engine+'-'+(input.kind==='sparse'?'sparse':'complex'),receipt=json(resolve(args[0],'successor-browser-'+identity.runId+'-'+identity.attempt+'-'+lane,'budget-f-'+engine+'-'+input.kind+'.json'));verifyBudgetFBrowserReceipt(receipt,{...build,...identity,engine},input);}
   console.log('ROYAL_BUDGET_F_COMBINED '+JSON.stringify({...identity,...build,engines:['chromium','firefox'],kinds:inputs.map(x=>x.kind),active:false,receipts:4}));
  }
  if(inactiveF){
   const {verifyInactiveFPreview,inactiveFBlockerInputs,verifyInactiveFWorkers}=await import('./native-inactive-f.mjs'),{inactiveTwoKReceiptInputs}=await import('./native-inactive-two-k.mjs'),workers=[];let build=null;
   for(const [i,name]of expected.entries())if(name.includes('-native-f-')){const current=await verifyInactiveFPreview(resolve(args[0],name),identity.source);if(build&&!same(build,current))throw Error('Inactive F browser builds differ');build=current;workers.push({lane:name.slice(('successor-browser-'+identity.runId+'-'+identity.attempt+'-').length),payload:payloads[i]});}
   verifyInactiveFWorkers(workers,{...build,...identity},await inactiveFBlockerInputs(),await inactiveTwoKReceiptInputs());console.log('NATIVE_F_COMBINED '+JSON.stringify({...identity,...build,engines:['chromium','firefox'],workers:4,apiPerEngine:30,mixedPerEngine:2,controlsPerEngine:2,blockersPerEngine:2,active:false}));
  }
  const browser=identity.tier==='grand'?combineFullBrowserLanes(payloads,manifest,identity):combineScoutWorkers(payloads.map((payload,i)=>({lane:expected[i].slice(('successor-browser-'+identity.runId+'-'+identity.attempt+'-').length),payload})).filter(w=>!w.lane.startsWith('native-f-')),manifest,identity,{inactiveTwoK,nativeIdentity,coronation,coronationInputs});
  if(nativeIdentity)console.log('NATIVE_INACTIVE_COMBINED '+JSON.stringify({...identity,artifactSha256:nativeIdentity.sha256,playableSha256:nativeIdentity.playableSha256,inventorySha256:nativeIdentity.inventorySha256,active:false,workers:payloads.filter(p=>p.profile==='royal-breakthrough-e-inactive').map(p=>({engine:p.engine,workflows:p.workflows.length,mixed:p.mixed.length,controls:p.controls.length}))}));
  writeFileSync(resolve('artifacts/native-preview',identity.tier==='grand'?'browser-full-evidence.json':'browser-scout-evidence.json'),JSON.stringify(browser,null,2)+'\n');
  const {sealBrowser}=await import('./royal-stewardship-rs07-coverage.mjs');
  await sealBrowser(args[0],identity,manifest);
  return;
 }
 if(mode==='plan'&&args.length===1){
  const plan=deriveSuccessorPlan(inventory,weights,identity);
  writeFileSync(args[0],JSON.stringify(plan,null,2)+'\n');
  if(env.GITHUB_OUTPUT)appendFileSync(env.GITHUB_OUTPUT,'matrix='+JSON.stringify(successorNodeJobs(plan))+'\n'+'tier='+identity.tier+'\n'+'browser_matrix='+JSON.stringify(currentBrowserLanes(identity.tier))+'\n');
  console.log('NATIVE_SUCCESSOR_PLAN '+JSON.stringify({source:plan.source,tier:plan.tier,files:plan.tests.length,shards:plan.execution.shards}));
  return;
 }
 if(mode==='lane'&&args.length===3){
  const plan=verifySuccessorPlan(json(args[0]),inventory,weights,identity);
  const shard=Number(args[1]),group=plan.execution.groups[shard-1];
  if(!Number.isSafeInteger(shard)||!group||group.shard!==shard||!env.GITHUB_OUTPUT)throw Error('Invalid successor lane context');
  if(!successorNodeJobs(plan).some(job=>job.shard===shard&&String(job.second)===args[2]))throw Error('Unexpected Node job assignment');
  appendFileSync(env.GITHUB_OUTPUT,'lane='+group.lane+'\n');
  console.log('NATIVE_SUCCESSOR_LANE '+JSON.stringify({source:identity.source,shard,lane:group.lane}));
  return;
 }
 if(!['run','complete','combined'].includes(mode)||args.length!==(mode==='combined'?4:3))throw Error('Invalid successor regression arguments');
 const plan=verifySuccessorPlan(json(args[0]),inventory,weights,identity);
 const manifest=await verifyNativePreview(undefined,identity.source);
 if(mode==='run'){
  const shard=Number(args[1]),group=plan.execution.groups[shard-1];
  if(!Number.isSafeInteger(shard)||!group||group.shard!==shard)throw Error('Invalid successor shard');
  // Every active test now runs against native-only packaging.
  process.env.MAPPO_NATIVE_QUALIFICATION_TIER=identity.tier;
  const reportPath=resolve('artifacts/ci-timings/node-'+shard+'.json');
  rmSync(reportPath,{force:true});rmSync(args[2],{force:true});
  runTimedSelection({selected:group.files,shard,shards:plan.execution.shards,commit:identity.source});
  if(process.exitCode)return;
  const after=await verifyNativePreview(undefined,identity.source);
  if(!same(manifest,after))throw Error('Native artifact changed during successor tests');
  const envelope={version:1,...identity,shard,lane:group.lane,manifest,report:json(reportPath)};
  writeFileSync(args[2],JSON.stringify(envelope,null,2)+'\n');
 }else{
  const names=readdirSync(args[1]).sort();
  const expectedNames=plan.execution.groups.map(g=>'successor-'+g.shard+'.json').sort();
  if(!same(names,expectedNames))throw Error('Unexpected or missing successor report artifact names');
  const reports=names.map(n=>json(resolve(args[1],n)));
  if(mode==='combined'){
   const evidence=(identity.tier==='grand'?verifySuccessorFull:verifySuccessorCombined)(plan,reports,json(args[2]),manifest,inventory,weights,identity);
   const {verifyBrowserIndex}=await import('./royal-stewardship-rs07-coverage.mjs');
   evidence.qualification=await verifyBrowserIndex('browser-workers',identity,manifest,args[2]);
   writeFileSync(args[3],JSON.stringify(evidence,null,2)+'\n');
   console.log('NATIVE_SUCCESSOR_COMBINED '+JSON.stringify({source:evidence.source,tier:evidence.tier,files:evidence.node.activeFiles,tests:evidence.node.node.tests,engines:evidence.browser.engines,witnesses:evidence.browser.witnesses.length,representativeTrials:evidence.browser.representativeTrials,rotationTrials:evidence.browser.rotationTrials,momentum:evidence.browser.momentum}));
  }else{
   const evidence=verifySuccessorReports(plan,reports,manifest,inventory,weights,identity);
   writeFileSync(args[2],JSON.stringify(evidence,null,2)+'\n');
   console.log('NATIVE_SUCCESSOR_REGRESSION '+JSON.stringify({source:evidence.source,tier:evidence.tier,files:evidence.activeFiles,tests:evidence.node.tests}));
  }
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await cli(process.argv[2],process.argv.slice(3));

import {browserClock,publishBrowserSummary} from './royal-express-timing.mjs';
import {qualifyRcv09c3a,verifyRcv09c3a,rcv09c3aIdentity,RCV09C3A_GROUPS} from './royal-canvas-rcv09c3a.mjs';
import {qualifyRcv09b4,verifyRcv09b4,rcv09b4Identity,RCV09B4_GROUPS} from './royal-canvas-rcv09b4.mjs';
import {qualifyRcv09b3,verifyRcv09b3,rcv09b3Identity,RCV09B3_GROUPS} from './royal-canvas-rcv09b3.mjs';
import {qualifyRcv09b2,verifyRcv09b2,rcv09b2Identity,RCV09B2_GROUPS} from './royal-canvas-rcv09b2.mjs';
import {qualifyRcv09c2,verifyRcv09c2,rcv09c2Identity,RCV09C2_GROUPS} from './royal-canvas-rcv09c2.mjs';
import {qualifyRcv09c1,verifyRcv09c1,rcv09c1Identity,RCV09C1_GROUPS} from './royal-canvas-rcv09c1.mjs';
import {qualifyRcv09b1,verifyRcv09b1,rcv09b1Identity,RCV09B1_GROUPS} from './royal-canvas-rcv09b1.mjs';
import {qualifyRcv09a,verifyRcv09a,rcv09aIdentity,RCV09A_GROUPS} from './royal-canvas-rcv09a.mjs';
import {qualifyRcv08e,verifyRcv08e,rcv08eIdentity,RCV08E_GROUPS} from './royal-canvas-rcv08e.mjs';
import {qualifyRcv08d,verifyRcv08d,rcv08dIdentity,RCV08D_GROUPS} from './royal-canvas-rcv08d.mjs';
import {qualifyRcv08c,verifyRcv08c,rcv08cIdentity,RCV08C_GROUPS} from './royal-canvas-rcv08c.mjs';
import {qualifyRcv08b,verifyRcv08b,rcv08bIdentity,RCV08B_GROUPS} from './royal-canvas-rcv08b.mjs';
import {rcv05RoadWitness,verifyRcv05Roads,rcv05Identity} from './royal-canvas-rcv05.mjs';
import {rcv07ScatterWitness,verifyRcv07Scatter,rcv07Identity} from './royal-canvas-rcv07.mjs';
import {rcv06RoofWitness,verifyRcv06Roof,rcv06Identity} from './royal-canvas-rcv06.mjs';
import {rcv04WaterWitness,verifyRcv04Water,rcv04Identity} from './royal-canvas-rcv04.mjs';
import {rcv03GroundWitness,verifyRcv03Ground,rcv03Identity} from './royal-canvas-rcv03.mjs';
import {rcv02WorkflowWitness,rcv02WitnessIdentity,verifyRcv02WorkflowWitness} from './royal-canvas-rcv02-evidence.mjs';
import {writeRp10Report} from './royal-palette-rp10-report.mjs';
import {RP10_LANES,qualifyRp10Primary,verifyRp10Primary,rp10ProducerIdentity} from './royal-palette-rp10-browser.mjs';
import {qualifyRp10Supplement,verifyRp10Supplement} from './royal-palette-rp10-supplement.mjs';
import {rp10Fixture} from './royal-palette-rp10-fixture.mjs';
import {qualifyCreatorHandbook,verifyCreatorReceipt,creatorBrowserIdentity,qualifyPaletteBrowser,qualifyPaletteDesk,qualifyPaletteTapestry,qualifyPaintedGround,qualifyLivingBrush,qualifyDressedHighways,qualifyPaintedWaters,qualifyStyleExchange,verifyStyleExchangeReceipt,verifyPaintedWatersReceipt,paintedWatersIdentity,verifyDressedHighwaysReceipt,dressedHighwaysIdentity,verifyPaintedGroundReceipt,verifyLivingBrushReceipt,verifyPaletteReceipt,verifyPaletteDeskReceipt,verifyPaletteTapestryReceipt,paletteBrowserIdentity,paletteTapestryIdentity} from './royal-palette-browser.mjs';
import {IMAGERY_2K_LANES,qualifyImagery2kBrowser,verifyImagery2kReceipt,imagery2kIdentity,qualifyPortableBrowser,verifyPortableReceipt,portableBrowserIdentity,qualifyIllustratedBrowser,verifyIllustratedReceipt,illustratedBrowserIdentity,qualifyArtworkBrowser,verifyArtworkReceipt,artworkBrowserIdentity,qualifyImageryBrowser,verifyImageryReceipt,imageryBrowserIdentity} from './royal-imagery-browser.mjs';
import {qualifyFunctional2kBrowser,verifyFunctional2kReceipt,functional2kIdentity} from './royal-functional-assets-2k-browser.mjs';
import {qualifyAssetsBrowser,verifyAssetsBrowserReceipt,assetsBrowserIdentity} from './royal-assets-browser.mjs';
import {qualifyBridgeMatrixBrowser,verifyBridgeMatrixBrowserReceipt,bridgeMatrixBrowserIdentity} from './royal-bridge-matrix-browser.mjs';
import {qualifyWaterUsabilityBrowser,verifyWaterUsabilityReceipt,waterUsabilityInputs} from './royal-water-usability-browser.mjs';
import {qualifyWaters2kBrowser,verifyWaters2kReceipt,waters2kInputs} from './royal-waters-2k-browser.mjs';
import {qualifyWetJunctionBrowser,verifyWetJunctionReceipt,wetJunctionInputs} from './royal-wet-junctions-browser.mjs';
import {qualifyWatersLifecycleBrowser,verifyWatersLifecycleReceipt,watersLifecycleInputs} from './royal-waters-lifecycle-browser.mjs';
import {qualifyGroupBridgeBrowser,verifyGroupBridgeReceipt,groupBridgeInputs} from './royal-group-bridge-browser.mjs';
import {qualifyUsefulDiagnosticsBrowser,verifyUsefulDiagnosticsReceipt,usefulDiagnosticsInputs} from './royal-useful-diagnostics-browser.mjs';
import {qualifyWaterMovementBrowser,verifyWaterMovementReceipt,waterMovementInputs} from './royal-water-movement-browser.mjs';
import {qualifyAutomaticBridgesBrowser,verifyAutomaticBridgesReceipt,automaticBridgesInputs} from './royal-automatic-bridges-browser.mjs';
import {qualifyBridgesBrowser,verifyBridgesReceipt,bridgesBrowserInputs} from './royal-bridges-browser.mjs';
import {qualifyWatersBrowser,verifyWatersReceipt,watersBrowserInputs} from './royal-waters-browser.mjs';
import {qualifyRoyalLawBrowser,verifyRoyalLawReceipt,lawBrowserInput} from './royal-law-browser.mjs';
import {runPlayabilityScenes,verifyPlayabilityWorkers,PLAYABILITY_SCENES} from './royal-playability-browser.mjs';
import {qualifyHandsOnBrowser,verifyHandsOnWorkers,handsOnInputIdentity} from './royal-hands-on-browser.mjs';
import {verifyRealityReceipt} from './royal-reality-browser.mjs';
import {qualifyResponsivenessBrowser,verifyResponsivenessReceipt} from './royal-responsiveness-browser.mjs';
import {qualifyFluencySession,verifyFluencySession} from './royal-fluency-browser.mjs';
// Complete current-engine evidence. Old E/contender browser work is retired.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {CURRENT_PROFILE,runCurrentPublicOperation,writeCurrentApiPreview,verifyCurrentApiPreview,qualifyCurrentApi,verifyCurrentApiReceipt,currentMixedInput} from './native-current-browser.mjs';
import {verifyNativePreview,currentEngineInventory} from './native-playable.mjs';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {breakthroughPublicRequest} from './royal-memory-baseline.mjs';
const BUDGET_F_KINDS=['sparse','mixed-road'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const CORE_LANES=['scout','current-api-chromium','current-api-firefox','current-blockers-chromium','current-blockers-firefox'];
export const SESSION_LANES=Object.freeze(['chromium','firefox'].flatMap(engine=>[...PLAYABILITY_SCENES.map(scene=>'current-playability-'+engine+'-'+scene),'current-law-'+engine]));
export function currentBrowserLanes(tier='scout'){if(tier==='grand')return ['chromium-core','firefox-core','chromium-large','firefox-large'];assert.equal(tier,'scout');return [...CORE_LANES,...SESSION_LANES,...RP10_LANES.map(r=>r.lane),'palette-rp10-chromium-supplement','palette-rp10-firefox-supplement'];}
export function verifyCurrentWorkerLanes(lanes){assert.deepEqual([...lanes].sort(),currentBrowserLanes().sort());return true;}
export async function currentBlockerInput(kind){const {coronationFixture,measureCoronationSession}=await import('./native-current-fixtures.mjs'),{nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js'),{nwGetDiagnostic}=await import('../../src/native/engine/world-diagnostic.js'),{twoThousandOperationCases}=await import('./royal-memory-baseline.mjs');assert(['sparse','mixed-road'].includes(kind));if(kind==='sparse'){const input=await coronationFixture('sparse');return {document:input.document,spec:twoThousandOperationCases(input).find(x=>x.id==='copy-functional'),prefix:0};}let captured=null;const stop=new Error('current exact prefix captured');try{await measureCoronationSession({runtime:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},beforeStep:(document,spec,step)=>{if(step===19){captured={document:structuredClone(document),spec:structuredClone(spec),prefix:18};throw stop;}}});}catch(e){if(e!==stop)throw e;}assert(captured);assert.equal(captured.spec.request.targetId,'e:00000000000000000000000000000002:70');assert.equal(captured.spec.request.width,6.5);return captured;}
export function currentBlockerIdentity(input,kind){const es=input.document.project.world.entities;return {kind,layout:kind==='sparse'?'sparse':'mixed',id:input.spec.id,prefix:input.prefix,inputSha256:hash(JSON.stringify(input.document)),targetId:input.spec.request.targetId??input.spec.request.targetIds[0],counts:{buildings:es.filter(e=>e.kind==='building').length,entities:es.length}};}
export function verifyCurrentBlockers(r,m,inputs){verifyFluencySession(r.fluency);assert.equal(r.fluency.inputSha256,m.baseInputSha256);assert.equal(r.profile,CURRENT_PROFILE);assert.equal(r.rows.length,2);assert.deepEqual(inputs.map(x=>x.kind),['sparse','mixed-road']);for(const [i,e]of inputs.entries()){assert(e.counts);verifyCurrentBlockerRow({...r,kind:e.kind,rows:[r.rows[i]]},{...m,referenceSha256:m.rollbackSha256},e);}return true;}
export function verifyCurrentWorkers(workers,manifest,identity,build,baseInputs,blockerInputs){assert.deepEqual(workers.map(w=>w.lane).sort(),[...CORE_LANES].sort());assert.equal(workers.length,5);const core=workers.find(w=>w.lane==='scout').payload;for(const k of ['source','runId','attempt'])assert.equal(core[k],identity[k]);assert.deepEqual(core.manifest,manifest);assert.equal(core.mode,'scout');assert.equal(core.version,3);verifyScoutWitnesses(core.results);verifyRotationWitnesses(core.representativeRotation,'scout');assert.equal(build.sha256,manifest.sha256);assert.equal(build.active,true);assert.equal(build.profile,CURRENT_PROFILE);for(const engine of ['chromium','firefox']){verifyCurrentApiReceipt(workers.find(w=>w.lane==='current-api-'+engine).payload,{...build,...identity,...baseInputs,engine});verifyRealityReceipt(workers.find(w=>w.lane==='current-api-'+engine).reality,{...identity,engine,sha256:build.sha256,inputSha256:baseInputs.baseInputSha256});verifyResponsivenessReceipt(workers.find(w=>w.lane==='current-api-'+engine).responsiveness,{...identity,engine,candidateSha256:build.sha256,baselineSha256:'b8845eae9fc04ec467f633671d46529b9e2362c94bfc3fc066657b540a3be9d4',inputSha256:baseInputs.baseInputSha256});verifyCurrentBlockers(workers.find(w=>w.lane==='current-blockers-'+engine).payload,{...build,...identity,...baseInputs,engine},blockerInputs);}return core;}
export async function combineCurrentWorkflow(directory,identity){const {readdir}=await import('node:fs/promises'),{resolve}=await import('node:path');const expected=currentBrowserLanes(),prefix='successor-browser-'+identity.runId+'-'+identity.attempt+'-',dirs=await readdir(directory);assert(dirs.every(d=>d.startsWith(prefix)));verifyCurrentWorkerLanes(dirs.map(d=>d.slice(prefix.length)));const manifest=await verifyNativePreview(),workers=[];for(const lane of SESSION_LANES)assert.deepEqual(await verifyNativePreview(resolve(directory,prefix+lane),identity.source),manifest);let build=null;for(const lane of CORE_LANES){const dir=resolve(directory,prefix+lane);assert.deepEqual(await verifyNativePreview(dir,identity.source),manifest);const file=lane==='scout'?'browser-scout-evidence.json':lane.replace('current-api-','current-f-')+'.json';workers.push({lane,payload:JSON.parse(await readFile(resolve(dir,file))),...(lane.startsWith('current-api-')?{reality:JSON.parse(await readFile(resolve(directory,prefix+'scout','reality-'+lane.slice('current-api-'.length)+'.json'))),responsiveness:JSON.parse(await readFile(resolve(dir,'responsiveness-'+lane.slice('current-api-'.length)+'.json')))}:{})});if(lane!=='scout'){const m=await verifyCurrentApiPreview(dir,identity.source);if(build)assert.deepEqual(m,build);else build=m;}}const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs'),base=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),mixed=await currentMixedInput(),baseInputs={baseInputSha256:hash(JSON.stringify(base.document)),mixedInputSha256:hash(mixed.archive),targetId:mixed.spec.request.targetId},inputs=[];for(const kind of ['sparse','mixed-road'])inputs.push(currentBlockerIdentity(await currentBlockerInput(kind),kind));const core=verifyCurrentWorkers(workers,manifest,identity,build,baseInputs,inputs);const gestures=[];for(const engine of ['chromium','firefox'])for(const part of ['direct','editing']){const lane=part==='direct'?'scout':'current-blockers-'+engine;gestures.push(JSON.parse(await readFile(resolve(directory,prefix+lane,'hands-on-'+engine+'-'+part+'.json'))));}const inputsHandsOn=await handsOnInputIdentity();verifyHandsOnWorkers(gestures,manifest,identity,inputsHandsOn);
 const playability=[];for(const engine of ['chromium','firefox'])for(const scene of PLAYABILITY_SCENES){const lane='current-playability-'+engine+'-'+scene;playability.push(JSON.parse(await readFile(resolve(directory,prefix+lane,'playability-'+engine+'-'+scene+'.json'))));}verifyPlayabilityWorkers(playability,manifest,identity,inputsHandsOn);
const lawInput=lawBrowserInput();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-law-'+engine+'.json')));verifyRoyalLawReceipt(receipt,{...identity,sha256:manifest.sha256,engine,inputSha256:lawInput.inputSha256});}
const watersInput=watersBrowserInputs();for(const engine of ['chromium','firefox'])verifyWatersReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-waters-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:watersInput.inputSha256});
const bridgesInput=bridgesBrowserInputs();for(const engine of ['chromium','firefox'])verifyBridgesReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-bridges-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:bridgesInput.inputSha256});
for(const engine of ['chromium','firefox'])verifyAutomaticBridgesReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-automatic-bridges-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:automaticBridgesInputs().inputSha256});
for(const engine of ['chromium','firefox'])verifyWaterMovementReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-water-movement-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waterMovementInputs().inputSha256});
for(const engine of ['chromium','firefox'])verifyUsefulDiagnosticsReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-useful-diagnostics-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:usefulDiagnosticsInputs({closedStub:true}).inputSha256});
for(const engine of ['chromium','firefox'])verifyGroupBridgeReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-group-bridge-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:groupBridgeInputs().inputSha256});
for(const engine of ['chromium','firefox'])verifyWatersLifecycleReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-waters-lifecycle-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:watersLifecycleInputs().inputSha256});
for(const engine of ['chromium','firefox'])verifyWetJunctionReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-wet-junctions-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:wetJunctionInputs().inputSha256});
const waters2k=waters2kInputs();for(const engine of ['chromium','firefox'])verifyWaters2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-waters-2k-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waters2k.inputSha256});
for(const engine of ['chromium','firefox'])verifyWaterUsabilityReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-water-usability-'+engine+'.json'))),{...identity,sha256:manifest.sha256,engine,inputSha256:waterUsabilityInputs().inputSha256});
for(const engine of ['chromium','firefox'])verifyBridgeMatrixBrowserReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'bridge-lifecycle-matrix-'+engine+'.json'))),{...identity,...bridgeMatrixBrowserIdentity(),sha256:manifest.sha256,engine});
for(const engine of ['chromium','firefox'])verifyAssetsBrowserReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-assets-'+engine+'.json'))),{...identity,...assetsBrowserIdentity(),sha256:manifest.sha256,engine});
const portableIdentity=await portableBrowserIdentity();for(const engine of ['chromium','firefox'])verifyPortableReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-portable-'+engine+'.json'))),{...identity,...portableIdentity,sha256:manifest.sha256,engine});
const illustratedIdentity=await illustratedBrowserIdentity();for(const engine of ['chromium','firefox'])verifyIllustratedReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-illustrated-'+engine+'.json'))),{...identity,...illustratedIdentity,sha256:manifest.sha256,engine});
for(const engine of ['chromium','firefox'])verifyArtworkReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-artwork-'+engine+'.json'))),{...identity,...artworkBrowserIdentity(),sha256:manifest.sha256,engine});
for(const engine of ['chromium','firefox'])verifyImageryReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-law-'+engine,'royal-imagery-'+engine+'.json'))),{...identity,...imageryBrowserIdentity(),sha256:manifest.sha256,engine});
for(const engine of ['chromium','firefox'])for(const [scene,layout]of [['connected','connected'],['sparse','sparse'],['edited-courtyard','irregular']])verifyFunctional2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+'current-playability-'+engine+'-'+scene,'royal-functional-assets-2k-'+engine+'-'+layout+'.json'))),{...identity,...functional2kIdentity(),sha256:manifest.sha256,engine,layouts:[layout]});
for(const {lane,engine,layout}of IMAGERY_2K_LANES)verifyImagery2kReceipt(JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-imagery-2k-'+engine+'-'+layout+'.json'))),{...identity,...imagery2kIdentity(),sha256:manifest.sha256,engine,layouts:[layout]});
const paletteIdentity=await paletteBrowserIdentity();
for(const engine of ['chromium','firefox']){
 const lane=resolve(directory,prefix+'current-law-'+engine),expected={...identity,...paletteIdentity,sha256:manifest.sha256,engine};
 verifyPaletteReceipt(JSON.parse(await readFile(resolve(lane,'royal-palette-'+engine+'.json'))),expected);
 verifyPaletteDeskReceipt(JSON.parse(await readFile(resolve(lane,'royal-palette-desk-'+engine+'.json'))),expected);
 verifyPaletteTapestryReceipt(JSON.parse(await readFile(resolve(lane,'royal-palette-tapestry-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyPaintedGroundReceipt(JSON.parse(await readFile(resolve(lane,'royal-painted-ground-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyLivingBrushReceipt(JSON.parse(await readFile(resolve(lane,'royal-living-brush-'+engine+'.json'))),{...expected,...paletteTapestryIdentity()});
 verifyDressedHighwaysReceipt(JSON.parse(await readFile(resolve(lane,'royal-dressed-highways-'+engine+'.json'))),{...expected,...dressedHighwaysIdentity()});
 verifyPaintedWatersReceipt(JSON.parse(await readFile(resolve(lane,'royal-painted-waters-'+engine+'.json'))),{...expected,...paintedWatersIdentity()});
 verifyStyleExchangeReceipt(JSON.parse(await readFile(resolve(lane,'royal-style-exchange-'+engine+'.json'))),expected);
 verifyCreatorReceipt(JSON.parse(await readFile(resolve(lane,'royal-creator-handbook-'+engine+'.json'))),{...expected,...await creatorBrowserIdentity()});
}
 const canvasIdentity=await rcv02WitnessIdentity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv02-'+engine+'.json')));verifyRcv02WorkflowWitness(receipt,{...manifest,...identity,...canvasIdentity,engine});}
 const roadsIdentity=await rcv05Identity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv05-'+engine+'.json')));verifyRcv05Roads(receipt,{...manifest,...identity,engine,...roadsIdentity});}
 const scatterIdentity=await rcv07Identity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv07-'+engine+'.json')));verifyRcv07Scatter(receipt,{...manifest,...identity,engine,...scatterIdentity});}
 const roofIdentity=await rcv06Identity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv06-'+engine+'.json')));verifyRcv06Roof(receipt,{...manifest,...identity,engine,...roofIdentity});}
 const waterIdentity=await rcv04Identity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv04-'+engine+'.json')));verifyRcv04Water(receipt,{...manifest,...identity,engine,...waterIdentity});}
 const earthIdentity=await rcv03Identity();for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'current-api-'+engine,'royal-canvas-rcv03-'+engine+'.json')));verifyRcv03Ground(receipt,{...manifest,...identity,engine,...earthIdentity});}
 const rp10Producer=await rp10ProducerIdentity(),rp10Primary=[],rp10Supplements=[];for(const lane of [...RP10_LANES.map(r=>r.lane),'palette-rp10-chromium-supplement','palette-rp10-firefox-supplement'])assert.deepEqual(await verifyNativePreview(resolve(directory,prefix+lane),identity.source),manifest);
 for(const row of RP10_LANES){const receipt=JSON.parse(await readFile(resolve(directory,prefix+row.lane,'royal-palette-rp10-'+row.engine+'-'+row.scene+'.json')));verifyRp10Primary(receipt,{...manifest,...identity,...rp10Producer,engine:row.engine,scene:row.scene,inputSha256:rp10Fixture(row.scene).inputSha256});rp10Primary.push(receipt);}
 for(const engine of ['chromium','firefox']){const receipt=JSON.parse(await readFile(resolve(directory,prefix+'palette-rp10-'+engine+'-supplement','royal-palette-rp10-supplement-'+engine+'.json')));verifyRp10Supplement(receipt,{...manifest,...identity,engine});rp10Supplements.push(receipt);}await writeRp10Report(rp10Primary,rp10Supplements,identity);
 const canvas08bIdentity=await rcv08bIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV08B_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08b-'+engine+'-'+group+'.json')));verifyRcv08b(receipt,{...manifest,...identity,...canvas08bIdentity,engine,group});}
 const catalogueIdentity=await rcv08cIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV08C_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08c-'+engine+'-'+group+'.json')));verifyRcv08c(receipt,{...manifest,...identity,...catalogueIdentity,engine,group});}
 const matchingIdentity=await rcv08dIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV08D_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08d-'+engine+'-'+group+'.json')));verifyRcv08d(receipt,{...manifest,...identity,...matchingIdentity,engine,group});}
 const bulkIdentity=await rcv08eIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV08E_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv08e-'+engine+'-'+group+'.json')));verifyRcv08e(receipt,{...manifest,...identity,...bulkIdentity,engine,group});}
 const galleryIdentity=await rcv09aIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09A_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09a-'+engine+'-'+group+'.json')));verifyRcv09a(receipt,{...manifest,...identity,...galleryIdentity,engine,group});}
 const presetIdentity=await rcv09b1Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09B1_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b1-'+engine+'-'+group+'.json')));verifyRcv09b1(receipt,{...manifest,...identity,...presetIdentity,engine,group});}
 const trackingIdentity=await rcv09c1Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09C1_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c1-'+engine+'-'+group+'.json')));verifyRcv09c1(receipt,{...manifest,...identity,...trackingIdentity,engine,group});}
 const artworkTrackingIdentity=await rcv09c2Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09C2_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c2-'+engine+'-'+group+'.json')));verifyRcv09c2(receipt,{...manifest,...identity,...artworkTrackingIdentity,engine,group});}
 const themeIdentity=await rcv09b2Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09B2_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b2-'+engine+'-'+group+'.json')));verifyRcv09b2(receipt,{...manifest,...identity,...themeIdentity,engine,group});}
 const scatterPresetIdentity=await rcv09b3Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09B3_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b3-'+engine+'-'+group+'.json')));verifyRcv09b3(receipt,{...manifest,...identity,...scatterPresetIdentity,engine,group});}
 const scatterThemeIdentity=await rcv09b4Identity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09B4_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09b4-'+engine+'-'+group+'.json')));verifyRcv09b4(receipt,{...manifest,...identity,...scatterThemeIdentity,engine,group});}
 const themeUpdateIdentity=await rcv09c3aIdentity();for(const engine of ['chromium','firefox'])for(const group of Object.keys(RCV09C3A_GROUPS)){const lane=group==='supplement'?'palette-rp10-'+engine+'-supplement':'current-'+group+'-'+engine,receipt=JSON.parse(await readFile(resolve(directory,prefix+lane,'royal-canvas-rcv09c3a-'+engine+'-'+group+'.json')));verifyRcv09c3a(receipt,{...manifest,...identity,...themeUpdateIdentity,engine,group});}
 publishBrowserSummary(directory,prefix,expected,{...identity,sha256:manifest.sha256});
 await writeFile('artifacts/native-preview/browser-scout-evidence.json',JSON.stringify(core,null,2)+'\n');console.log('CURRENT_F_COMBINED '+JSON.stringify({...identity,sha256:manifest.sha256,active:true,workers:expected.length,apiPerEngine:30,mixedPerEngine:2,controlsPerEngine:2,blockersPerEngine:2}));return core;}
export async function runCurrentWorker(lane){
 assert(currentBrowserLanes().includes(lane)&&lane!=='scout');assert.equal(process.env.MAPPO_BROWSER_LANE,lane);
 const {inspectPushRoute}=await import('./native-push-routing.mjs');assert.equal(inspectPushRoute().mode,'complete');
 const clock=browserClock(lane,await verifyNativePreview());
 let passed=false;
 try{
  const result=await executeCurrentWorker(lane,clock.measure);
  passed=true;
  return result;
 }finally{clock.publish(passed);}
}

async function executeCurrentWorker(lane,measure){
 // Reconstruct the long deterministic prefix before any browser timer starts.
 const {chromium,firefox}=await import('playwright'),engines={chromium,firefox},dir=new URL('../../artifacts/native-preview/',import.meta.url),directory=fileURLToPath(dir);
 if(lane.startsWith('palette-rp10-')){const row=RP10_LANES.find(r=>r.lane===lane),engine=row?.engine??(lane==='palette-rp10-chromium-supplement'?'chromium':lane==='palette-rp10-firefox-supplement'?'firefox':null);assert(engine,'Unknown RP-10 worker');const browser=await engines[engine].launch({headless:true});try{
   if(row)return await measure('qualifyRp10Primary',engine,()=>qualifyRp10Primary(browser,engine,row.scene,directory));
   const result=await measure('qualifyRp10Supplement',engine,()=>qualifyRp10Supplement(browser,engine,directory));
   await measure('qualifyRcv08b',engine,()=>qualifyRcv08b(browser,engine,'supplement',directory));
   await measure('qualifyRcv08c',engine,()=>qualifyRcv08c(browser,engine,'supplement',directory));
   await measure('qualifyRcv08d',engine,()=>qualifyRcv08d(browser,engine,'supplement',directory));
   await measure('qualifyRcv08e',engine,()=>qualifyRcv08e(browser,engine,'supplement',directory));
   await measure('qualifyRcv09a',engine,()=>qualifyRcv09a(browser,engine,'supplement',directory));
   await measure('qualifyRcv09b1',engine,()=>qualifyRcv09b1(browser,engine,'supplement',directory));
   await measure('qualifyRcv09c1',engine,()=>qualifyRcv09c1(browser,engine,'supplement',directory));
   await measure('qualifyRcv09c2',engine,()=>qualifyRcv09c2(browser,engine,'supplement',directory));
   await measure('qualifyRcv09b2',engine,()=>qualifyRcv09b2(browser,engine,'supplement',directory));
   await measure('qualifyRcv09b3',engine,()=>qualifyRcv09b3(browser,engine,'supplement',directory));
   await measure('qualifyRcv09b4',engine,()=>qualifyRcv09b4(browser,engine,'supplement',directory));
   await measure('qualifyRcv09c3a',engine,()=>qualifyRcv09c3a(browser,engine,'supplement',directory));
   return result;
  }finally{await browser.close();}
 }
 // Six additive imagery sessions use measured spare capacity in existing lanes.
 const imagery=async()=>{const t=IMAGERY_2K_LANES.find(t=>t.lane===lane);if(!t)return;const b=await engines[t.engine].launch({headless:true});try{await measure('qualifyImagery2kBrowser',t.engine,()=>qualifyImagery2kBrowser(b,t.engine,directory,[t.layout]));}finally{await b.close();}};
 if(lane.startsWith('current-playability-')){
  const engine=lane.split('-')[2],scene=lane.slice(('current-playability-'+engine+'-').length);
  assert(PLAYABILITY_SCENES.includes(scene));
   const result=await measure('runPlayabilityScenes',engine,()=>runPlayabilityScenes(engines[engine],engine,[scene],directory)),browser=await engines[engine].launch({headless:true});try{await measure('qualifyFunctional2kBrowser',engine,()=>qualifyFunctional2kBrowser(browser,engine,directory,[scene==='edited-courtyard'?'irregular':scene]));}finally{await browser.close();}await imagery();return result;
 }
 const engine=lane.endsWith('chromium')?'chromium':'firefox';
 // Prepare the deterministic prefix before launching a browser; each cumulative
 // Playability/Law journey now owns an isolated job with the same timeout.
 const preparedMixed=lane.startsWith('current-api-')?await measure('currentMixedInput',engine,()=>currentMixedInput()):null;
 console.log('CURRENT_WORKER_FIXTURE_READY '+lane);
 const browser=await engines[engine].launch({headless:true});
 try{
  let result;
  if(lane.startsWith('current-law-')){
   const r=await measure('qualifyRoyalLawBrowser',engine,()=>qualifyRoyalLawBrowser(browser,engine,directory));
   await measure('qualifyWatersBrowser',engine,()=>qualifyWatersBrowser(browser,engine,directory));
   await measure('qualifyBridgesBrowser',engine,()=>qualifyBridgesBrowser(browser,engine,directory));
   await measure('qualifyAutomaticBridgesBrowser',engine,()=>qualifyAutomaticBridgesBrowser(browser,engine,directory));
   await measure('qualifyWaterMovementBrowser',engine,()=>qualifyWaterMovementBrowser(browser,engine,directory));
   await measure('qualifyUsefulDiagnosticsBrowser',engine,()=>qualifyUsefulDiagnosticsBrowser(browser,engine,directory));
   await measure('qualifyGroupBridgeBrowser',engine,()=>qualifyGroupBridgeBrowser(browser,engine,directory));
   await measure('qualifyWatersLifecycleBrowser',engine,()=>qualifyWatersLifecycleBrowser(browser,engine,directory));
   await measure('qualifyWetJunctionBrowser',engine,()=>qualifyWetJunctionBrowser(browser,engine,directory));
   await measure('qualifyWaters2kBrowser',engine,()=>qualifyWaters2kBrowser(browser,engine,directory));
   await measure('qualifyWaterUsabilityBrowser',engine,()=>qualifyWaterUsabilityBrowser(browser,engine,directory));
   await measure('qualifyBridgeMatrixBrowser',engine,()=>qualifyBridgeMatrixBrowser(browser,engine,directory));
   await measure('qualifyAssetsBrowser',engine,()=>qualifyAssetsBrowser(browser,engine,directory));
   await measure('qualifyImageryBrowser',engine,()=>qualifyImageryBrowser(browser,engine,directory));
   await measure('qualifyArtworkBrowser',engine,()=>qualifyArtworkBrowser(browser,engine,directory));
   await measure('qualifyIllustratedBrowser',engine,()=>qualifyIllustratedBrowser(browser,engine,directory));
   await measure('qualifyPortableBrowser',engine,()=>qualifyPortableBrowser(browser,engine,directory));
   await measure('qualifyPaletteBrowser',engine,()=>qualifyPaletteBrowser(browser,engine,directory));
   await measure('qualifyPaletteDesk',engine,()=>qualifyPaletteDesk(browser,engine,directory));
   await measure('qualifyPaletteTapestry',engine,()=>qualifyPaletteTapestry(browser,engine,directory));
   await measure('qualifyPaintedGround',engine,()=>qualifyPaintedGround(browser,engine,directory));
   await measure('qualifyLivingBrush',engine,()=>qualifyLivingBrush(browser,engine,directory));
   await measure('qualifyDressedHighways',engine,()=>qualifyDressedHighways(browser,engine,directory));
   await measure('qualifyPaintedWaters',engine,()=>qualifyPaintedWaters(browser,engine,directory));
   await measure('qualifyStyleExchange',engine,()=>qualifyStyleExchange(browser,engine,directory));
   await measure('qualifyCreatorHandbook',engine,()=>qualifyCreatorHandbook(browser,engine,directory));
   await measure('qualifyRcv08b',engine,()=>qualifyRcv08b(browser,engine,'law',directory));
   await measure('qualifyRcv08c',engine,()=>qualifyRcv08c(browser,engine,'law',directory));
   await measure('qualifyRcv08d',engine,()=>qualifyRcv08d(browser,engine,'law',directory));
   await measure('qualifyRcv08e',engine,()=>qualifyRcv08e(browser,engine,'law',directory));
   await measure('qualifyRcv09a',engine,()=>qualifyRcv09a(browser,engine,'law',directory));
   await measure('qualifyRcv09b1',engine,()=>qualifyRcv09b1(browser,engine,'law',directory));
   await measure('qualifyRcv09c1',engine,()=>qualifyRcv09c1(browser,engine,'law',directory));
   await measure('qualifyRcv09c2',engine,()=>qualifyRcv09c2(browser,engine,'law',directory));
   await measure('qualifyRcv09b2',engine,()=>qualifyRcv09b2(browser,engine,'law',directory));
   await measure('qualifyRcv09b3',engine,()=>qualifyRcv09b3(browser,engine,'law',directory));
   await measure('qualifyRcv09b4',engine,()=>qualifyRcv09b4(browser,engine,'law',directory));
   await measure('qualifyRcv09c3a',engine,()=>qualifyRcv09c3a(browser,engine,'law',directory));
   result=r;
  }
  else if(lane.startsWith('current-api-')){
   const r=await measure('qualifyCurrentApi',engine,()=>qualifyCurrentApi(browser,engine,dir,null,preparedMixed));
   await measure('qualifyResponsivenessBrowser',engine,()=>qualifyResponsivenessBrowser(browser,engine,directory));
   await measure('rcv02WorkflowWitness',engine,()=>rcv02WorkflowWitness(browser,engine,directory));
   await measure('rcv03GroundWitness',engine,()=>rcv03GroundWitness(browser,engine,directory));
   await measure('rcv04WaterWitness',engine,()=>rcv04WaterWitness(browser,engine,directory));
   await measure('rcv06RoofWitness',engine,()=>rcv06RoofWitness(browser,engine,directory));
   await measure('rcv07ScatterWitness',engine,()=>rcv07ScatterWitness(browser,engine,directory));
   await measure('rcv05RoadWitness',engine,()=>rcv05RoadWitness(browser,engine,directory));
   await measure('qualifyRcv08b',engine,()=>qualifyRcv08b(browser,engine,'api',directory));
   await measure('qualifyRcv08c',engine,()=>qualifyRcv08c(browser,engine,'api',directory));
   await measure('qualifyRcv08d',engine,()=>qualifyRcv08d(browser,engine,'api',directory));
   await measure('qualifyRcv08e',engine,()=>qualifyRcv08e(browser,engine,'api',directory));
   await measure('qualifyRcv09a',engine,()=>qualifyRcv09a(browser,engine,'api',directory));
   await measure('qualifyRcv09b1',engine,()=>qualifyRcv09b1(browser,engine,'api',directory));
   await measure('qualifyRcv09c1',engine,()=>qualifyRcv09c1(browser,engine,'api',directory));
   await measure('qualifyRcv09c2',engine,()=>qualifyRcv09c2(browser,engine,'api',directory));
   await measure('qualifyRcv09b2',engine,()=>qualifyRcv09b2(browser,engine,'api',directory));
   await measure('qualifyRcv09b3',engine,()=>qualifyRcv09b3(browser,engine,'api',directory));
   await measure('qualifyRcv09b4',engine,()=>qualifyRcv09b4(browser,engine,'api',directory));
   await measure('qualifyRcv09c3a',engine,()=>qualifyRcv09c3a(browser,engine,'api',directory));
   result=r;
  }
  else {const r=await measure('qualifyCurrentBlockers',engine,()=>qualifyCurrentBlockers(browser,engine,dir));
   await measure('qualifyHandsOnBrowser',engine,()=>qualifyHandsOnBrowser(browser,engine,directory,{part:'editing'}));
   result=r;
  }
  await browser.close();await imagery();return result;
 }finally{await browser.close();}
}

export function verifyCurrentBlockerRow(r,m,e){
 assert(BUDGET_F_KINDS.includes(e.kind));assert.equal(e.prefix,e.kind==='mixed-road'?18:0);assert.equal(e.id,e.kind==='sparse'?'copy-functional':'road-width');assert.equal(e.layout,e.kind==='sparse'?'sparse':'mixed');
 assert(/^[a-f0-9]{40}$/.test(m.source));assert(/^[1-9][0-9]*$/.test(m.runId));assert(/^[1-9][0-9]*$/.test(m.attempt));assert(['chromium','firefox'].includes(m.engine));for(const k of ['sha256','playableSha256','referenceSha256','inventorySha256'])assert(/^[a-f0-9]{64}$/.test(m[k]));assert.notEqual(m.sha256,m.referenceSha256);assert.equal(m.sha256,m.playableSha256);
 assert.equal(r.version,1);assert.equal(r.profile,CURRENT_PROFILE);for(const k of ['source','runId','attempt','engine'])assert.equal(r[k],m[k]);assert.equal(r.artifactSha256,m.sha256);for(const k of ['playableSha256','referenceSha256','inventorySha256'])assert.equal(r[k],m[k]);assert.equal(r.kind,e.kind);assert.equal(r.status,'passed');assert.equal(r.active,true);assert.equal(r.rectangles,false);assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.rows.length,1);
 assert(/^[a-f0-9]{64}$/.test(e.inputSha256));assert(/^e:[a-f0-9]{32}:[1-9][0-9]*$/.test(e.targetId));const x=r.rows[0];for(const k of ['kind','layout','id','inputSha256','targetId','prefix'])assert.equal(x[k],e[k]);assert.equal(x.status,'passed');if(e.counts!==undefined){assert.equal(e.counts.buildings,e.kind==='mixed-road'?2049:2048);assert(Number.isSafeInteger(e.counts.entities)&&e.counts.entities>=e.counts.buildings&&e.counts.entities<=9216);assert.deepEqual(x.counts,e.counts);}assert.equal(x.buildings,e.counts?.buildings??2048);for(const k of ['cancel','consent','stale','exactReplay','reopened'])assert.equal(x[k],true);assert(Number.isSafeInteger(x.archiveBytes)&&x.archiveBytes>0&&x.archiveBytes<=20971520);
 for(const [k,limit]of [['review',2000000],['apply',4000000]]){assert.equal(x.work[k].success,true);assert.equal(x.work[k].limit,limit);assert(Number.isSafeInteger(x.work[k].spent)&&x.work[k].spent>=0&&x.work[k].spent<=limit);}assert.equal(x.independent.status,'passed');assert.equal(x.independent.work.limit,6000000);assert(Number.isSafeInteger(x.independent.work.spent)&&x.independent.work.spent>=0&&x.independent.work.spent<=6000000);for(const k of ['firstReview','repeatReview','apply','undo','redo','save','reopen'])assert(Number.isFinite(x.times[k])&&x.times[k]>=0);return true;
}
function originalOracle(html){const anchor='\nnwMountPreview();\n})();',script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));assert.equal(script.split(anchor).length,2);return script.replace(anchor,()=>`\nglobalThis.__nwInactiveFOracle=bytes=>{const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);try{return {project:nwWithResearchRelationshipGrid(m,()=>nwDecodeNativeDocument(bytes,m)).document.project,work:{limit:6000000,...m.snapshot()}};}finally{scope.close();nwResetGeometryIndexContext(token);}};\n})();`);}
export async function qualifyCurrentBlockers(browser,engine,dir){
 const m=await writeCurrentApiPreview(fileURLToPath(dir)),oracle=originalOracle(await readFile(new URL('../../rollback/MappoStudio-before-F.html',import.meta.url),'utf8')),page=await browser.newPage({viewport:{width:2560,height:900},offline:true}),errors=[],network=[],inputs=[],r={version:1,source:m.source,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,profile:CURRENT_PROFILE,active:true,rectangles:false,artifactSha256:m.sha256,playableSha256:m.playableSha256,referenceSha256:m.rollbackSha256,inventorySha256:m.inventorySha256,rows:[]};page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))network.push(q.url());});
 try{await page.goto(new URL('current-f.html',dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');assert(await page.evaluate(()=>!window.__nwTwoKHost&&!window.__nwTwoKResearch));await page.addScriptTag({content:oracle});for(const kind of ['sparse','mixed-road']){const input=await currentBlockerInput(kind),meta=currentBlockerIdentity(input,kind);inputs.push(meta);await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));const counts=await page.evaluate(()=>{const es=window.Mappo.world.getSnapshot().project.world.entities;return {buildings:es.filter(e=>e.kind==='building').length,entities:es.length};});assert.deepEqual(counts,meta.counts);const row=await page.evaluate(async({spec,code})=>(0,eval)('('+code+')')(window.Mappo,spec,window.__nwInactiveFOracle),{spec:{...input.spec,publicRequest:breakthroughPublicRequest(input.spec)},code:runCurrentPublicOperation.toString()});r.rows.push({...row,...meta,buildings:counts.buildings});}r.fluency=await qualifyFluencySession(page);Object.assign(r,{status:'passed',offline:true,errors,network});const {buildUnitedCityDocument}=await import('./royal-connected-fixture.mjs'),baseInputSha256=hash(JSON.stringify(buildUnitedCityDocument(256,{columns:4,capacityAudit:true}).document));verifyCurrentBlockers(r,{...m,baseInputSha256,engine,runId:r.runId,attempt:r.attempt},inputs);await writeFile(new URL('current-blockers-'+engine+'.json',dir),JSON.stringify(r,null,2)+'\n');console.log('CURRENT_F_BLOCKERS '+JSON.stringify(r));}catch(e){await writeFile(new URL('current-blockers-'+engine+'-failed.json',dir),JSON.stringify({...r,failure:String(e.message),errors,network},null,2)+'\n');throw e;}finally{await page.close();}await verifyCurrentApiPreview(fileURLToPath(dir));return r;
}

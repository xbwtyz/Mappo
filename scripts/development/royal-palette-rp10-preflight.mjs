// Bounded RP-10 feasibility evidence; never final campaign acceptance.
import assert from 'node:assert/strict';
import {verifyNativePreview} from './native-playable.mjs';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rp10AdmissionPreflight,rp10PressureDocument,rp10Bytes,rp10Hash,rp10Fixture,rp10Pack,RP10_SCENES} from './royal-palette-rp10-fixture.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwCreateStructureMeter,NW_IMAGE_LIMITS} from '../../src/native/engine/world-structure.js';
import {nwEncodeCityPaletteValue} from '../../src/native/engine/world-archive.js';
import {nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {admitRoyalAssets} from './royal-assets-fixture.mjs';

export function rp10MeasurePressureEdit(pixels){
 const document=rp10PressureDocument({pixels}),bytes=rp10Bytes(document),h=nwCreateEditorHost();h.open(bytes);
 const base=h.view(),beforeHistory=h.history(),after=structuredClone(base.document.palette);after.libraries[0].pack.recipes[0].opacity=.5;
 const beforeBytes=nwEncodeCityPaletteValue(base.document.palette,nwCreateStructureMeter()).length,afterBytes=nwEncodeCityPaletteValue(after,nwCreateStructureMeter()).length;
 const ownedPixels=document.project.world.entities.reduce((n,e)=>n+(e.payload.imagery?e.payload.imagery.width*e.payload.imagery.height:0),0);
 const row={palettePixels:pixels,physicalResourcePixels:ownedPixels,totalDecodedPixels:pixels+ownedPixels,inputSha256:rp10Hash(bytes),archiveBytes:bytes.length,beforePaletteBytes:beforeBytes,afterPaletteBytes:afterBytes,historyRequiredBytes:beforeBytes+afterBytes,historyByteLimit:beforeHistory.byteLimit,reviewLimit:2000000,applyLimit:4000000,independentAdmissionLimit:6000000};
 let stage='review';
 try{const review=h.previewPalette(JSON.stringify(after),base);stage='apply';h.applyPalette(review);row.outcome='applied';assert.equal(h.history().undo,1);assert.equal(h.view().document.palette.libraries[0].pack.recipes[0].opacity,.5);h.undo();assert.deepEqual(h.view().document.palette,base.document.palette);h.redo();assert.deepEqual(h.view().document.palette,after);admitRoyalAssets(h.save());row.historyReplay=true;row.saveAdmission=true;}
 catch(e){if(!e.diagnostic)throw e;row.outcome='refused';row.stage=stage;row.diagnostic=e.diagnostic;assert.equal(e.diagnostic.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),base);assert.deepEqual(h.history(),beforeHistory);row.acceptedStateExact=true;row.historyExact=true;}
 return row;
}

export function rp10FirstTransactionPreflight(){
 return RP10_SCENES.map(scene=>{const input=rp10Fixture(scene),h=nwCreateEditorHost();h.open(rp10Bytes(input.document));const base=h.view(),palette=nwPaletteInstall(null,[rp10Pack()],['rp10-pack-A'],base.document.project),review=h.previewPalette(JSON.stringify(palette),base);assert.equal(h.view(),base);h.applyPalette(review);assert.deepEqual(h.view().document.project,base.document.project);h.undo();assert.equal(h.view().document.palette,undefined);h.redo();assert.deepEqual(h.view().document.palette,palette);const admitted=admitRoyalAssets(h.save());return {scene,buildings:input.counts.buildings,inputSha256:input.inputSha256,packInstall:true,physicalExact:true,undoRedo:true,saveAdmission:admitted.work};});
}

export async function writeRp10Preflight(path='docs/development/metrics/royal-palette-rp10-preflight.json'){
 const report={version:1,campaign:'RP-10',status:'renderer-repair-implemented-current-browser-preflight-pending',qualification:false,baselineSource:'2493d16126f29530fa44fead640d2d33c9b80fc4',runtimeBaselineSource:'e3005d0ae1e0ebcded5008e1795f6f572e99ca9b',candidateBuild:await verifyNativePreview(),environment:{node:process.version,platform:process.platform,architecture:process.arch},invariants:{runtimeChanged:true,testsRemoved:0,limitsChanged:false,canvasPaused:true},admission:rp10AdmissionPreflight(),firstTransactions:rp10FirstTransactionPreflight(),pressureEdits:[1000000,1500000,1600000,3407360].map(rp10MeasurePressureEdit),openIssues:[
  'Isolated revised Chromium connected journey completed in1353390.863ms, beyond900000ms. It is timing evidence only; later intent-oracle changes require new producer-bound evidence. Owner subsequently approved bounded renderer repair. This preceding result has no repaired-candidate qualification credit.',
  'P1 expected-positive opacity edit is not feasible at the proposed near-pixel load: Review exhausts unchanged work; lower load also reveals the independent16MiB history-entry ceiling.',
  'Owner approved: retain all limits; qualify editable pressure at1.5M Palette pixels, and high-load admission/recovery plus atomic edit refusal. Ordinary expected-positive actions remain mandatory.',
  'P1 initial draft conflated shared budget with cross-domain resource identity: building/stamp resources are shared physically; Palette resources are collection-local and counted separately. Explicit accounting must replace a claim of automatic cross-domain deduplication.',
  'Updated admitted galleries are connected to the main road graph; the RP-10 fixture test independently traverses every road junction. Sparse describes geographical layout, not an invented connectivity guarantee.',
  'Browser journeys, supplemental/pressure browser coverage, mandatory receipt integration, timing/scheduling preflight and full exact-candidate CI remain unqualified.'
 ]};
 assert.equal(report.pressureEdits[0].outcome,'applied');assert.equal(report.pressureEdits[1].outcome,'applied');assert.equal(report.pressureEdits[2].stage,'apply');assert.equal(report.pressureEdits[3].stage,'review');
 assert(report.pressureEdits[3].totalDecodedPixels<=NW_IMAGE_LIMITS.worldPixels);
 await writeFile(resolve(path),JSON.stringify(report,null,2)+'\n');return report;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const r=await writeRp10Preflight(process.argv[2]);console.log(JSON.stringify({status:r.status,scenes:r.firstTransactions.map(s=>({scene:s.scene,buildings:s.buildings})),pressure:r.pressureEdits.map(p=>({pixels:p.totalDecodedPixels,outcome:p.outcome,stage:p.stage??'complete',historyRequiredBytes:p.historyRequiredBytes})),qualification:false}));}

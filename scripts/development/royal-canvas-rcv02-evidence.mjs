// Additive witnesses on the two existing current-api lanes; no new workers.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyNativePreview} from './native-playable.mjs';
import {rp10RenderFixture} from './royal-palette-rp10-render-parity.mjs';
import {rcv02UiWitness} from './royal-canvas-rcv02.mjs';
export async function rcv02WitnessIdentity(){
 const files=['src/native/preview-scene.js','src/native/preview-app.js','src/native/preview-workspace-controls.js','src/native/engine/manifest.json','scripts/development/royal-canvas-rcv02.mjs','scripts/development/royal-canvas-rcv02-evidence.mjs'],rows=[];
 for(const path of files)rows.push({path,sha256:createHash('sha256').update(await readFile(new URL('../../'+path,import.meta.url))).digest('hex')});
 return {producerSha256:createHash('sha256').update(JSON.stringify(rows)).digest('hex'),inputSha256:rp10RenderFixture('styled').inputSha256};
}
export function verifyRcv02WorkflowWitness(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-canvas-rcv02-worker');
 for(const key of ['source','sha256','bytes','runId','attempt','engine','producerSha256','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert(/^[a-f0-9]{40}$/.test(receipt.source));assert(/^[1-9][0-9]*$/.test(receipt.runId));assert(/^[1-9][0-9]*$/.test(receipt.attempt));assert(['chromium','firefox'].includes(receipt.engine));
 const r=receipt.witness;assert.equal(r.kind,'RCV-02 mounted local witness');assert.equal(r.engine,receipt.engine);assert.equal(r.fixtureSha256,receipt.inputSha256);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);
 assert.deepEqual(r.modes.map(x=>x.mode),['artistic','hybrid','physical','artistic']);
 for(const row of r.modes){assert.match(row.sha256,/^[a-f0-9]{64}$/);for(const key of ['physicalExact','pickingExact','historyExact','cameraExact'])assert.equal(row[key],true,key);}
 assert.equal(r.modes[0].sha256,r.modes[3].sha256);assert.notEqual(r.modes[0].sha256,r.modes[1].sha256);assert.notEqual(r.modes[0].sha256,r.modes[2].sha256);
 for(const key of ['paletteReviewCancelApplyUndoRedo','physicalGestureUndoRedo','saveOpenExact','sessionOnly','compactControl','sharedProfile'])assert.equal(r[key],true,key);
 return true;
}
export async function rcv02SharedProfileWitness(browser,engine,directory){
 // Both pages share storage. A fresh isolated context would not detect a
 // display preference accidentally persisted by the first page.
 const context=await browser.newContext({viewport:{width:1800,height:1100},deviceScaleFactor:1,offline:true});
 const shared={version:()=>browser.version(),newPage:()=>context.newPage()};
 try{return {...await rcv02UiWitness(shared,engine,directory),sharedProfile:true};}finally{await context.close();}
}
export async function rcv02WorkflowWitness(browser,engine,directory){
 const manifest=await verifyNativePreview(directory),identity=await rcv02WitnessIdentity(),expected={...manifest,...identity,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null},witness=await rcv02SharedProfileWitness(browser,engine,directory),receipt={version:1,kind:'royal-canvas-rcv02-worker',...expected,witness};
 verifyRcv02WorkflowWitness(receipt,expected);await writeFile(resolve(directory,'royal-canvas-rcv02-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');return receipt;
}

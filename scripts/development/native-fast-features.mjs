// Producer and independent verifier use the existing feature contracts.
// No browser dependencies are loaded in the evidence verification job.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fastBrowserScope} from './native-fast-scope.mjs';

async function feature(profile){
 if(profile==='controls')return {verify:r=>assert.deepEqual(r,{selection:true,staleRejected:true,shortcut:true,rebound:true})};
 if(profile==='water'){
  const m=await import('./royal-waters-browser.mjs');
  return {run:m.qualifyWatersBrowser,verify:m.verifyWatersReceipt,file:'royal-waters',identity:{inputSha256:m.watersBrowserInputs().inputSha256}};
 }
 if(profile==='stamps'){
  const m=await import('./royal-assets-browser.mjs');
  return {run:m.qualifyAssetsBrowser,verify:m.verifyAssetsBrowserReceipt,file:'royal-assets',identity:m.assetsBrowserIdentity()};
 }
 if(profile==='imagery'){
  const m=await import('./royal-imagery-browser.mjs');
  return {run:m.qualifyImageryBrowser,verify:m.verifyImageryReceipt,file:'royal-imagery',identity:m.imageryBrowserIdentity()};
 }
 if(profile==='scatter'){
  const m=await import('./royal-canvas-rcv07.mjs');
  return {run:m.rcv07ScatterWitness,verify:m.verifyRcv07Scatter,file:'royal-canvas-rcv07',identity:await m.rcv07Identity()};
 }
 if(/^0[89]/.test(profile)){
  const m=await import('./royal-canvas-rcv'+profile+'.mjs');
  return {run:(browser,engine,dir)=>m['qualifyRcv'+profile](browser,engine,'law',dir),
   verify:m['verifyRcv'+profile],file:'royal-canvas-rcv'+profile,suffix:'-law',
   identity:{...await m['rcv'+profile+'Identity'](),group:'law'}};
 }
 const m=await import('./royal-palette-browser.mjs');
 const [run,verify,file]={
  palette:[m.qualifyPaletteDesk,m.verifyPaletteDeskReceipt,'royal-palette-desk'],
  ground:[m.qualifyPaintedGround,m.verifyPaintedGroundReceipt,'royal-painted-ground'],
  exchange:[m.qualifyStyleExchange,m.verifyStyleExchangeReceipt,'royal-style-exchange'],
  handbook:[m.qualifyCreatorHandbook,m.verifyCreatorReceipt,'royal-creator-handbook']
 }[profile];
 const identity=await m.paletteBrowserIdentity();
 if(profile==='ground')Object.assign(identity,m.paletteTapestryIdentity());
 if(profile==='handbook')Object.assign(identity,await m.creatorBrowserIdentity());
 return {run,verify,file,identity};
}

export async function prepareFastFeatures(plan){
 assert.equal(plan.mode,'fast');
 assert.equal(plan.browser,true);
 const scope=fastBrowserScope(plan.paths);
 assert.deepEqual(plan.browserScope,scope);
 assert(scope);
 const checks=new Map();
 for(const profile of scope.profiles)checks.set(profile,await feature(profile));
 return checks;
}

export async function runFeature(check,browser,engine,directory){
 const path=resolve(directory,check.file+'-'+engine+(check.suffix??'')+'.json');
 await check.run(browser,engine,directory);
 return JSON.parse(await readFile(path,'utf8'));
}

export function verifyFastFeatures(plan,browser,manifest,checks){
 const scope=fastBrowserScope(plan.paths);
 assert(scope);
 assert.deepEqual(plan.browserScope,scope);
 assert.equal(browser.mode,scope.mode);
 if(scope.mode==='scout'){
  assert.equal(browser.version,3);
  assert.equal(browser.tier,'scout');
  return;
 }
 assert.equal(browser.version,1);
 assert.equal(browser.tier,'fast');
 assert.equal(browser.qualification,false);
 assert.deepEqual(browser.paths,plan.paths);
 assert.deepEqual([...checks.keys()],scope.profiles);
 const expected=['chromium','firefox'].flatMap(engine=>scope.profiles.map(profile=>({engine,profile})));
 assert.deepEqual(browser.features.map(({engine,profile})=>({engine,profile})),expected);
 for(const {engine,profile,receipt} of browser.features){
  const check=checks.get(profile);
  check.verify(receipt,{...manifest,...check.identity,engine,runId:plan.runId,attempt:plan.attempt});
 }
}

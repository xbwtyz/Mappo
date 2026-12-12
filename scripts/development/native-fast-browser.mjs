// Draft-only browser smoke. Qualification continues to use the original Scout.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwExpectedApiInventory} from './native-browser-helpers.mjs';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {openReplacingCity} from './native-replacement-actions.mjs';
import {qualifyRotationApi,verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {prepareFastFeatures,runFeature,verifyFastFeatures} from './native-fast-features.mjs';

const dir=new URL('../../artifacts/native-preview/',import.meta.url);

async function controls(page,get,base){
 const ids=base.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id);
 await get('nw-kind').selectOption('parcel');
 await get('nw-entity').selectOption(ids[0]);
 const review=await page.evaluate(id=>Mappo.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),ids[0]);
 await get('nw-entity').selectOption(ids[1]);
 assert.equal(await get('nw-selected-id').textContent(),ids[1]);
 assert(await get('nw-apply').isDisabled());
 const rejected=await page.evaluate(r=>{
  try{Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));return 'accepted';}
  catch(e){return e.diagnostic?.code;}
 },review);
 assert.equal(rejected,'STALE_REVIEW');
 await get('nw-map').focus();
 await page.keyboard.press('v');
 assert.equal(await get('nw-vertex-mode').inputValue(),'points');
 await page.keyboard.press('Escape');
 assert.equal(await get('nw-vertex-mode').inputValue(),'off');
 await get('nw-preferences').evaluate(el=>{el.open=true;});
 await get('nw-pref-vertices').fill('b');
 await get('nw-pref-save').click();
 await get('nw-map').focus();
 await page.keyboard.press('v');
 assert.equal(await get('nw-vertex-mode').inputValue(),'off');
 await page.keyboard.press('b');
 assert.equal(await get('nw-vertex-mode').inputValue(),'points');
 await page.keyboard.press('b');
 assert.equal(await get('nw-vertex-mode').inputValue(),'off');
 await get('nw-pref-reset').click();
 assert.equal(await get('nw-pref-vertices').inputValue(),'v');
 await get('nw-preferences').evaluate(el=>{el.open=false;});
 assert.deepEqual(await page.evaluate(()=>Mappo.world.getSnapshot()),base);
 return {selection:true,staleRejected:true,shortcut:true,rebound:true};
}

async function core(browser,engine,contract,features){
 const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1600,height:900}});
 const errors=[],network=[];
 page.setDefaultTimeout(15000);
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 const get=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 try{
  await page.goto(new URL('mappo-new-world.html',dir).href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  assert.match(await get('nw-counts').textContent(),/7 roads · 24 buildings · 24 parcels/);
  const surface=await page.evaluate(({methods,capabilities})=>{
   const c=document.getElementById('nw-map'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const colors=new Set();
   for(let i=0;i<data.length;i+=400)colors.add(data.slice(i,i+3).join(','));
   return {render:colors.size>=4,api:Mappo.apiVersion,schema:Mappo.schemaVersion,diagnostic:Mappo.diagnosticVersion,
    frozen:Object.isFrozen(Mappo),methods:methods.every(n=>{const [g,k]=n.split('.');return typeof Mappo[g]?.[k]==='function';}),
    capabilities:capabilities.every(n=>Mappo.capabilities.includes(n))};
  },nwExpectedApiInventory(contract));
  assert.deepEqual(surface,{render:true,api:contract.apiVersion,schema:contract.schemaVersion,diagnostic:contract.diagnosticVersion,
   frozen:true,methods:true,capabilities:true});
  await get('nw-auto-commit-gesture').uncheck();
  await get('nw-all-controls').click();
  const base=await snapshot(),download=page.waitForEvent('download');
  await get('nw-save').click();
  const buffer=await readFile(await (await download).path()),saved=JSON.parse(buffer.toString());
  assert.equal(saved.project.schemaVersion,12);
  assert.deepEqual(nwCanonicalWorldBytes(saved.project),nwCanonicalWorldBytes(base.project));
  const preview=()=>page.evaluate(()=>Mappo.edit.preview({
   operation:'translate',targetId:Mappo.world.getEntities('parcel')[0].id,dx:1,dy:0
  }));
  const review=await preview();
  assert(review.requiresConsent&&review.strategy==='direct');
  assert.deepEqual(await snapshot(),base);
  await get('nw-cancel').click();
  assert.deepEqual(await snapshot(),base);
  let controlReceipt;
  if(features.has('controls'))controlReceipt=await controls(page,get,base);
  await preview();
  await get('nw-apply').click();
  const moved=await snapshot();
  assert.equal(moved.revision,base.revision+1);
  assert.notDeepEqual(moved.project,base.project);
  await get('nw-undo').click();
  assert.deepEqual((await snapshot()).project,base.project);
  await get('nw-redo').click();
  assert.deepEqual((await snapshot()).project,moved.project);
  await openReplacingCity(get('nw-open'),{name:'smoke.mappo.json',mimeType:'application/json',buffer});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const restored=await snapshot();
  assert.deepEqual(nwCanonicalWorldBytes(restored.project),nwCanonicalWorldBytes(base.project));
  await openReplacingCity(get('nw-open'),{name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"format":1,"format":2}')});
  await page.waitForFunction(()=>document.getElementById('nw-status').dataset.error==='true');
  assert.deepEqual(await snapshot(),restored);
  const rotation=await qualifyRotationApi(page,engine,'scout');
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  return {controlReceipt,rotation,result:{engine,offline:true,generation:true,render:true,publicApi:true,
   review:true,history:true,archive:true,invalidPreserved:true,rotation:true}};
 }catch(error){
  await page.screenshot({path:fileURLToPath(new URL(engine+'-fast-failure.png',dir))}).catch(()=>{});
  throw error;
 }finally{await page.close();}
}

export async function runFastBrowser(plan){
 const checks=await prepareFastFeatures(plan);
 if(plan.browserScope.mode==='scout'){
  await import('./native-browser-scout.mjs');
  return;
 }
 const {chromium,firefox}=await import('playwright');
 const contract=JSON.parse(await readFile(new URL('../../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 const manifest=await verifyNativePreview(),results=[],representativeRotation=[],features=[];
 assert.equal(manifest.source,plan.source);
 for(const type of [chromium,firefox]){
  const engine=type.name(),browser=await type.launch(),start=performance.now();
  try{
   const {controlReceipt,rotation,result}=await core(browser,engine,contract,checks);
   representativeRotation.push(rotation);
   results.push(result);
   for(const [profile,check] of checks){
    const receipt=profile==='controls'?controlReceipt:await runFeature(check,browser,engine,fileURLToPath(dir));
    features.push({engine,profile,receipt});
   }
   console.log('FAST_BROWSER',engine,[...checks.keys()].join(','),Math.round(performance.now()-start),'ms');
  }finally{await browser.close();}
 }
 assert.deepEqual(await verifyNativePreview(),manifest);
 verifyScoutWitnesses(results);
 verifyRotationWitnesses(representativeRotation,'scout');
 const report={version:1,tier:'fast',mode:'focused',qualification:false,source:plan.source,runId:plan.runId,
  attempt:plan.attempt,paths:plan.paths,manifest,results,representativeRotation,features};
 verifyFastFeatures(plan,report,manifest,checks);
 await writeFile(new URL('browser-scout-evidence.json',dir),JSON.stringify(report,null,2)+'\n');
}

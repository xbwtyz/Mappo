import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {NW_PUBLIC_API_VERSION} from '../../src/native/version.js';
import {parityInputs,accepted,expectedStates,digest,scaleError} from './royal-stewardship-rs07-parity.mjs';

const root=resolve(import.meta.dirname,'../..'),file=engine=>'rs07-parity-'+engine+'.json';
const apiBook=async()=>JSON.parse(await readFile(resolve(root,'docs/api',NW_PUBLIC_API_VERSION,'manifest.json'),'utf8'));
const methods=book=>Object.keys(book.methods).sort();
export async function verifyParityReceipt(r,expected){
 const inputs=parityInputs(),states=expectedStates(inputs),book=await apiBook();
 assert.match(r.browserVersion,/^\d+(?:\.\d+)+$/);
 assert.deepEqual(r,{version:1,...expected,browserVersion:r.browserVersion,inputSha256:digest(inputs),apiVersion:book.apiVersion,
  methodsSha256:digest(methods(book)),states,refusal:'unsupported required domain',scaleError,offline:true});
}
export async function qualifyParity(browser,engine,directory,manifest,env=process.env){
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:960}});
 const faults=[],inputs=parityInputs(),states={},book=await apiBook();
 page.setDefaultTimeout(10000);
 page.on('request',r=>{if(/^https?:/.test(r.url()))faults.push(r.url());});
 page.on('pageerror',e=>faults.push(e.message));
 try{
  const get=id=>page.locator('#nw-'+id);
  const open=async key=>{
   await get('open').setInputFiles({name:key+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(inputs[key]))});
   await page.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
   assert(await get('replace').isHidden());
   return get('status').textContent();
  };
  const read=async()=>page.evaluate(()=>({document:JSON.parse(Mappo.world.exportArchive()),history:Mappo.edit.history(),snapshot:Mappo.world.getSnapshot()}));
  const capture=async key=>{
   const v=await read();states[key]=accepted(v.document,v.history);
   return {state:states[key],history:v.history,snapshot:v.snapshot};
  };
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await page.waitForFunction(()=>!!globalThis.Mappo);
  const api=await page.evaluate(()=>({version:Mappo.apiVersion,capabilities:Mappo.capabilities,
   names:['world','edit','events'].flatMap(k=>Object.keys(Mappo[k]).map(n=>k+'.'+n)).sort()}));
  assert.deepEqual(api.names,methods(book));assert.deepEqual(api.capabilities,book.capabilities);
  assert.equal(await open('legal'),'Native archive opened');
  const id=inputs.legal.project.world.entities[5].id;
  await page.evaluate(targetId=>{
   const r=Mappo.edit.preview({operation:'road-width',targetId,width:5});
   Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  },id);
  const before=await capture('legal');
  const error=await page.evaluate(id=>{
   try{Mappo.edit.preview({operation:'scale',mode:'resize',factor:1,targetIds:[id]});}
   catch(e){return {code:e.diagnostic?.code,message:e.message};}
  },id);
  assert.deepEqual(error,scaleError);
  assert.deepEqual(await capture('legal'),before);
  const refusal=await open('unknown');
  assert.match(refusal,/required domain missing or unsupported/);
  assert.deepEqual(await capture('unknown'),before);
  // Replace a fresh document only after checking the failed Open on a dirty city.
  await page.reload();
  await page.waitForFunction(()=>!!globalThis.Mappo);
  assert.equal(await open('declared'),'Native archive opened');await capture('declared');
  assert.match(await open('omitted'),/Added mappo\.waters\/1 .*in memory/);await capture('omitted');
  assert.deepEqual(faults,[]);
  const identity={engine,source:manifest.source,sha256:manifest.sha256,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT};
  const receipt={version:1,...identity,browserVersion:browser.version(),inputSha256:digest(inputs),apiVersion:api.version,methodsSha256:digest(api.names),
   states,refusal:'unsupported required domain',scaleError:error,offline:true};
  await verifyParityReceipt(receipt,identity);
  await writeFile(resolve(directory,file(engine)),JSON.stringify(receipt,null,2)+'\n');
  return receipt;
 }finally{await page.close();}
}

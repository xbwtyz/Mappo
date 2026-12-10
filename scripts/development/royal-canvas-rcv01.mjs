// Detached baseline tooling only. No runtime source, format, meter or CI changes.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import os from 'node:os';
import {resolve,dirname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {rp10Fixture,rp10Pack,RP10_SLOTS,rp10Bytes} from './royal-palette-rp10-fixture.mjs';
import {admitRoyalAssets} from './royal-assets-fixture.mjs';
import {nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {currentEngineInventory,buildPlayable} from './native-playable.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';
const root=resolve(import.meta.dirname,'../..');
export const rcv01Hash=x=>createHash('sha256').update(x).digest('hex');
export const RCV01_COUNTS=Object.freeze([13,100,1000,2000]);
export function rcv01Fixture(count,styled=false){
 assert(RCV01_COUNTS.includes(count));assert.equal(typeof styled,'boolean');let document;
 if(count===13)document=rp10Fixture().document;
 else{
  document=buildUnitedCityDocument(Math.ceil(count/8),{columns:count===100?4:10,capacityAudit:true}).document;
  const w=document.project.world,remove=new Set(w.entities.filter(e=>e.kind==='building').slice(count).map(e=>e.id));
  for(const r of w.relations)if(r.kind==='access-binding'&&remove.has(r.sourceId))remove.add(r.targetId);
  w.entities=w.entities.filter(e=>!remove.has(e.id));w.relations=w.relations.filter(r=>!remove.has(r.sourceId)&&!remove.has(r.targetId));
  document.workspace={schemaVersion:2,view:{camera:{x:48,y:0,zoom:3},fitOnLoad:false}};
 }
 if(styled){const h=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'});h.open(rp10Bytes(document));const palette=nwPackCityDefaults(nwPaletteInstall(null,[rp10Pack()],['baseline'],document.project),'baseline',RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;h.applyPalette(h.previewPalette(JSON.stringify(palette),h.view()));document=JSON.parse(new TextDecoder().decode(h.save()));}
 const bytes=rp10Bytes(document),admission=admitRoyalAssets(bytes),w=document.project.world;
 assert.equal(w.entities.filter(e=>e.kind==='building').length,count);
 const resources=[...w.entities.map(e=>e.payload.imagery).filter(Boolean),...(document.palette?.libraries.flatMap(l=>l.pack.resources.map(r=>r.imagery))??[])];
 return {id:count+(styled?'-palette':'-builtin'),document,inputSha256:rcv01Hash(bytes),archiveBytes:bytes.length,counts:{buildings:count,entities:w.entities.length,relations:w.relations.length,resources:resources.length},decodedRgbaBytes:resources.reduce((n,r)=>n+4*r.width*r.height,0),admission:admission.work};
}
// This function is injected into a separate diagnostic artifact, never buildPlayable().
export function rcv01BrowserProbe(document){
 const host=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'}),bytes=new TextEncoder().encode(JSON.stringify(document)),timings={};
 function timed(key,run){const t=performance.now(),value=run();timings[key]=performance.now()-t;console.log('RCV01_STAGE '+key+' '+Math.round(timings[key]));return value;}
 timed('openColdMs',()=>host.open(bytes));const view=host.view(),canvas=globalThis.document.createElement('canvas');canvas.id='rcv01-reference';canvas.width=1280;canvas.height=720;canvas.style.cssText='position:fixed;inset:0;width:1280px;height:720px;z-index:99999';globalThis.document.body.append(canvas);
 const ctx=canvas.getContext('2d'),local={...document.workspace.view.camera},overview=nwFitCamera(view.plan.bounds,1280,720),rows=[];
 const draw=camera=>nwDrawNative(ctx,view.plan,camera,1280,720,null,null,null,null,view.document.palette,view.document.project.world.entities);
 timed('firstDrawSubmissionMs',()=>draw(local));
 for(const [name,camera]of [['local',local],['overview',overview]]){
  const samples=[];for(let i=0;i<12;i++){const t=performance.now();draw(camera);samples.push(performance.now()-t);}rows.push({name,camera,samples});console.log('RCV01_STAGE draw-'+name+' '+Math.round(samples.reduce((a,b)=>a+b,0)));
 }
 const panZoom=[];for(let i=0;i<8;i++){const c={x:local.x+(i%5-2)*14,y:local.y,zoom:local.zoom*(i%2?1:.8)},t=performance.now();draw(c);panZoom.push(performance.now()-t);}
 const submittedCalls={};for(const key of ['fill','stroke','createPattern','drawImage']){const original=ctx[key];ctx[key]=function(...args){submittedCalls[key]=(submittedCalls[key]??0)+1;return original.apply(this,args);};}draw(local);for(const key of Object.keys(submittedCalls))delete ctx[key];
 // Readback is deliberately outside draw timings; this includes raster flush cost.
 timed('readbackMs',()=>ctx.getImageData(0,0,1280,720));
 const canonical=project=>JSON.stringify(project,(key,value)=>['entities','relations'].includes(key)&&Array.isArray(value)?[...value].sort((a,b)=>a.id.localeCompare(b.id)):value&&typeof value==='object'&&!Array.isArray(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value),physical=canonical(view.document.project),palette=structuredClone(view.document.palette??{format:'mappo-palette-state',formatVersion:1,requiredDomains:['mappo.palette/1'],libraries:[],city:[],regions:[],objects:[],paintLayers:[]});
 let review=null;if(palette.city.length){palette.libraries[0].pack.recipes[0].opacity=.75;review=timed('paletteReviewMs',()=>host.previewPalette(JSON.stringify(palette),host.view()));timed('paletteApplyMs',()=>host.applyPalette(review));assertPhysical();timed('undoMs',()=>host.undo());timed('redoMs',()=>host.redo());assertPhysical();}
 function assertPhysical(){if(canonical(host.view().document.project)!==physical)throw Error('Visual edit changed physical world');}
 const saved=timed('saveMs',()=>host.save()),cycles=[];
 for(let i=0;i<3;i++){const t=performance.now();host.open(saved);const openMs=performance.now()-t;const a=performance.now();const again=host.save();cycles.push({openMs,saveMs:performance.now()-a,bytes:again.length});assertPhysical();}
 draw(local);globalThis.__rcv01DrawOverview=()=>draw(overview);return {timings,rows,panZoom,submittedCalls,cycles,physicalExact:true,history:host.history(),canvas:{width:1280,height:720,dpr:devicePixelRatio},cacheBytes:null,retainedHeapBytes:null,gpuMs:null,limits:'unchanged',userAgent:navigator.userAgent};
}
export async function rcv01BuildProbe(directory){
 const manifest=await currentEngineInventory(),names=new Set(manifest.modules.map(r=>r.name)),native=resolve(root,'src/native'),engine=resolve(native,'engine'),production=await buildPlayable();
 const html=await buildNativePreviewGraph(file=>dirname(file)===native&&names.has(basename(file))?resolve(engine,basename(file)):file,async file=>{const source=await readFile(file,'utf8');return file===resolve(native,'preview-app.js')?source+'\nglobalThis.__rcv01 = '+rcv01BrowserProbe.toString()+';\n':source;});
 assert.notEqual(html,production);assert(!production.includes('globalThis.__rcv01'));
 await mkdir(directory,{recursive:true});const path=resolve(directory,'rcv01-diagnostic.html');await writeFile(path,html);
 return {path,productionSha256:rcv01Hash(production),productionBytes:Buffer.byteLength(production),probeSha256:rcv01Hash(html),engineManifestSha256:rcv01Hash(JSON.stringify(manifest))};
}
export async function rcv01Baseline(engine='chromium',counts=RCV01_COUNTS){
 assert(['chromium','firefox'].includes(engine));const directory=resolve(root,'artifacts/royal-canvas-rcv01'),build=await rcv01BuildProbe(directory),source=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),pw=await import('playwright'),browser=await pw[engine].launch({headless:true});
 const deadline=setTimeout(()=>{void browser.close();},900000);
 const result={producerSha256:rcv01Hash(await readFile(new URL(import.meta.url))),version:1,kind:'RCV-01 detached local baseline',qualification:false,source,build,environment:{engine,browser:browser.version(),node:process.version,platform:os.platform(),release:os.release(),cpu:os.cpus()[0]?.model,cpuCount:os.cpus().length,systemMemoryBytes:os.totalmem(),viewport:{width:1280,height:720},dpr:1,headless:true,hardwareAcceleration:'not established; no hardware/GPU timing claim'},cases:[]};
 try{for(const count of counts)for(const styled of [false,true]){
  const fixture=rcv01Fixture(count,styled),page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,offline:true}),errors=[],network=[];page.on('console',m=>{if(m.text().startsWith('RCV01_STAGE'))console.log(engine+' '+fixture.id+' '+m.text());});page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  try{await page.goto(pathToFileURL(build.path).href);await page.waitForFunction(()=>!!globalThis.__rcv01);const measured=await page.evaluate(d=>globalThis.__rcv01(d),fixture.document);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);const image=await page.locator('#rcv01-reference').screenshot({path:resolve(directory,engine+'-'+fixture.id+'.png')});await page.evaluate(()=>globalThis.__rcv01DrawOverview());const overviewImage=await page.locator('#rcv01-reference').screenshot({path:resolve(directory,engine+'-'+fixture.id+'-overview.png')});const {document,...inventory}=fixture;result.cases.push({...inventory,...measured,screenshot:engine+'-'+fixture.id+'.png',screenshotSha256:rcv01Hash(image),overviewScreenshot:engine+'-'+fixture.id+'-overview.png',overviewScreenshotSha256:rcv01Hash(overviewImage),errors,network});console.log('RCV01_BASELINE '+engine+' '+fixture.id);await writeFile(resolve(directory,engine+'.json'),JSON.stringify(result,null,2)+'\n');}finally{await page.close();}
 }}finally{clearTimeout(deadline);await browser.close();}rcv01VerifyBaseline(result,counts);return result;
}
export function rcv01VerifyBaseline(result,counts=RCV01_COUNTS){
 assert.equal(result.qualification,false);assert.match(result.producerSha256,/^[a-f0-9]{64}$/);assert.equal(result.build.productionSha256,'19fefc4aee8c4effa492d006c0e68fe6223476f628c2182675482fb6dad7c884');
 assert.deepEqual(result.cases.map(r=>r.id),counts.flatMap(n=>[n+'-builtin',n+'-palette']));
 for(const r of result.cases){assert.equal(r.physicalExact,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.match(r.inputSha256,/^[a-f0-9]{64}$/);assert.equal(r.admission.success,true);assert(r.admission.spent<=6000000);assert.equal(r.canvas.dpr,1);assert.deepEqual(r.rows.map(x=>x.name),['local','overview']);for(const row of r.rows){assert.equal(row.samples.length,12);assert(row.samples.every(n=>Number.isFinite(n)&&n>=0));}assert.equal(r.panZoom.length,8);assert.equal(r.cycles.length,3);assert.equal(new Set(r.cycles.map(x=>x.bytes)).size,1);assert.equal(r.cacheBytes,null);assert.equal(r.retainedHeapBytes,null);assert.equal(r.gpuMs,null);assert.match(r.screenshotSha256,/^[a-f0-9]{64}$/);assert.match(r.overviewScreenshotSha256,/^[a-f0-9]{64}$/);}
 return true;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await rcv01Baseline(process.argv[2]??'chromium',process.argv[3]?[Number(process.argv[3])]:RCV01_COUNTS);

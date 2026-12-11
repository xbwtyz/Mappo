import {openReplacingCity} from './native-replacement-actions.mjs';
// Focused local Canvas witnesses; never substitutes for the retained full gate.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {resolve,dirname,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {writeNativePreview,currentEngineInventory} from './native-playable.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';
import {rp10RenderFixture} from './royal-palette-rp10-render-parity.mjs';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {rcv01Fixture,RCV01_COUNTS} from './royal-canvas-rcv01.mjs';
const root=resolve(import.meta.dirname,'../..'),base='02a16805c7dfce27d8b02be478974b7bf21a939d',hash=x=>createHash('sha256').update(x).digest('hex');
export async function rcv02UiWitness(browser,engine,directory){
 const f=rp10RenderFixture('styled'),page=await browser.newPage({viewport:{width:1800,height:1100},deviceScaleFactor:1,offline:true}),errors=[],network=[],result={kind:'RCV-02 mounted local witness',engine,browserVersion:browser.version(),fixtureSha256:f.inputSha256,errors,network,modes:[]};page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 const get=id=>page.locator('#nw-'+id),wait=text=>page.waitForFunction(s=>document.getElementById('nw-status').textContent===s,text),snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot().project),palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette),history=()=>page.evaluate(()=>Mappo.edit.history()),settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))),frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>get('map').boundingBox());
 const load=async document=>{await openReplacingCity(get('open'),{name:'canvas.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});await wait('Native archive opened');await settle();};
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await wait('Native city generated');await get('all-controls').click();if(!await get('administration').getAttribute('open'))await get('administration').locator('summary').first().click();await get('kind').selectOption('road');await load(f.document);
  const camera=(await frame()).camera;assert.deepEqual(camera,f.document.workspace.view.camera);const before=await snapshot(),originalPalette=await palette(),originalHistory=await history(),pixels={};
  for(const mode of ['artistic','hybrid','physical','artistic']){
   await get('display-mode').selectOption(mode);await settle();const q=nwFramePoint(await frame(),{x:20,y:0});await page.mouse.click(q.x,q.y);await page.mouse.move(0,0);await settle();assert.equal(await get('entity').inputValue(),f.targets.road);assert.deepEqual((await frame()).camera,camera);assert.deepEqual(await snapshot(),before);assert.deepEqual(await palette(),originalPalette);assert.deepEqual(await history(),originalHistory);assert.equal(await get('tool-select').getAttribute('aria-pressed'),'true');
   const png=await get('map').screenshot({path:resolve(directory,engine+'-'+mode+'.png')});const digest=hash(png);if(pixels[mode])assert.equal(digest,pixels[mode],'Artistic returns to exact pixels');pixels[mode]=digest;result.modes.push({mode,sha256:digest,physicalExact:true,pickingExact:true,historyExact:true,cameraExact:true});
  }
  assert.notEqual(pixels.physical,pixels.artistic);assert.notEqual(pixels.hybrid,pixels.artistic);
  const review=async value=>{await get('palette-open').click();await get('palette-scope').selectOption('city');await get('palette-slot').selectOption('ground.fill');await get('palette-opacity').fill(value);await get('palette-review').click();await wait('Review city style, then Apply or Cancel');};
  await review('60');await get('display-mode').selectOption('physical');assert(await get('apply').isEnabled());assert.deepEqual(await snapshot(),before);await get('cancel').click();assert.deepEqual(await palette(),originalPalette);assert.deepEqual(await history(),originalHistory);
  await review('65');await get('display-mode').selectOption('hybrid');await get('apply').click();await wait('City style applied');const applied=await palette();assert.notDeepEqual(applied,originalPalette);assert.deepEqual(await snapshot(),before);await get('undo').click();assert.deepEqual(await palette(),originalPalette);await get('redo').click();assert.deepEqual(await palette(),applied);result.paletteReviewCancelApplyUndoRedo=true;
  await get('display-mode').selectOption('physical');await get('kind').selectOption('building');await get('entity').selectOption(f.targets.artwork);const start=nwFramePoint(await frame(),{x:-29.75,y:-39.75});start.x=Math.round(start.x);start.y=Math.round(start.y);await get('map').focus();await page.keyboard.down('q');await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+12,start.y,{steps:3});await page.mouse.up();await page.keyboard.up('q');await settle();if(await get('apply').isEnabled()){assert.deepEqual(await snapshot(),before,'Drag review remains unaccepted');await get('apply').click();await settle();}
  const after=await snapshot(),expected=structuredClone(before);expected.world.entities.find(e=>e.id===f.targets.artwork).geometry.transform.x+=4;if(JSON.stringify(after)!==JSON.stringify(expected)){await writeFile(resolve(directory,'gesture-failure-'+engine+'.json'),JSON.stringify({status:await get('status').textContent(),selected:await get('entity').inputValue(),camera:(await frame()).camera,actual:after,expected},null,2));throw Error('Physical gesture mismatch; see focused failure receipt');}await get('undo').click();assert.deepEqual(await snapshot(),before);await get('redo').click();assert.deepEqual(await snapshot(),after);result.physicalGestureUndoRedo=true;
  const archive=await page.evaluate(nwReadMountedArchive);assert.equal(JSON.stringify(archive).includes('displayMode'),false);await load(archive);assert.deepEqual(await snapshot(),after);assert.deepEqual(await palette(),applied);assert.equal(await get('display-mode').inputValue(),'physical');result.saveOpenExact=true;
  // Fresh page starts Artistic: view choice is not in saves or preferences.
  const fresh=await browser.newPage({viewport:{width:1800,height:1100},offline:true});try{await fresh.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await fresh.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');assert.equal(await fresh.locator('#nw-display-mode').inputValue(),'artistic');}finally{await fresh.close();}
  await get('all-controls').click();await get('tool-workspace').click();assert(await get('display-mode').isVisible(),'Compact Workspace exposes display choice');const compactCamera=(await frame()).camera;await get('display-mode').selectOption('hybrid');await settle();assert.deepEqual((await frame()).camera,compactCamera);assert.deepEqual(await snapshot(),after);result.compactControl=true;
  result.sessionOnly=true;assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await writeFile(resolve(directory,'rcv02-ui-'+engine+'.json'),JSON.stringify(result,null,2)+'\n');console.log('RCV02_UI '+engine+' passed');return result;
 }finally{await page.close();}
}
// Same-source existing compositor versus its presentation adapter. Timed
// order alternates inside each page; pixel readback is outside timing.
export function rcv02RenderProbe(document){
 const host=nwCreateEditorHost();host.open(new TextEncoder().encode(JSON.stringify(document)));const v=host.view(),before=JSON.stringify(v.document),presentation=nwCreatePresentation(),canvas=globalThis.document.createElement('canvas');canvas.width=1280;canvas.height=720;const ctx=canvas.getContext('2d'),rows=[];
 const cameraLocal=document.workspace.view.camera,cameraOverview=nwFitCamera(v.plan.bounds,1280,720),selected=[v.plan.areas.find(a=>a.kind==='building').id];
 const source={plan:v.plan,palette:v.document.palette??null,entities:v.document.project.world.entities,revision:v.revision};
 for(const [id,camera]of [['local',cameraLocal],['overview',cameraOverview]]){
  const direct=()=>nwDrawNative(ctx,v.plan,camera,1280,720,selected,null,null,null,v.document.palette,source.entities),adapted=()=>nwRenderPresentation(ctx,nwComposePresentation(presentation.scene(source),{camera,width:1280,height:720,groundDetail:false,waterDetail:false,roadDetail:false,architecture:{roofDetail:false}}),{selected});
  direct();adapted();const samples={direct:[],adapted:[]};
  for(let i=0;i<8;i++)for(const [key,run]of i%2?[['adapted',adapted],['direct',direct]]:[['direct',direct],['adapted',adapted]]){const t=performance.now();run();samples[key].push(performance.now()-t);}
  direct();const reference=canvas.toDataURL('image/png');adapted();const candidate=canvas.toDataURL('image/png');if(reference!==candidate)throw Error('Artistic pixel mismatch');
  rows.push({id,camera,samples,pixelsExact:true});console.log('RCV02_RENDER '+id);
 }
 if(JSON.stringify(v.document)!==before)throw Error('Rendering mutated accepted state');return {rows,physicalExact:true};
}
export async function rcv02Measure(browser,engine,directory,counts=RCV01_COUNTS){
 const inventory=await currentEngineInventory(),names=new Set(inventory.modules.map(r=>r.name)),native=resolve(root,'src/native'),engineRoot=resolve(native,'engine'),html=await buildNativePreviewGraph(file=>dirname(file)===native&&names.has(basename(file))?resolve(engineRoot,basename(file)):file,async file=>{const text=await readFile(file,'utf8');return file===resolve(native,'preview-app.js')?text+'\nglobalThis.__rcv02Render = '+rcv02RenderProbe.toString()+';\n':text;});
 const artifact=resolve(directory,'rcv02-measurement.html');await writeFile(artifact,html);const result={version:1,kind:'RCV-02 matched local adapter comparison',qualification:false,engine,browserVersion:browser.version(),probeSha256:hash(html),base,engineManifestSha256:hash(JSON.stringify(inventory)),viewport:{width:1280,height:720},dpr:1,samplesPerPath:8,order:'alternating direct/adapter pairs, one warmup each',cases:[]};
 for(const count of counts)for(const styled of [false,true]){
  const f=rcv01Fixture(count,styled),page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,offline:true}),errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});page.on('console',m=>{if(m.text().startsWith('RCV02_RENDER'))console.log(engine+' '+f.id+' '+m.text());});
  try{await page.goto(pathToFileURL(artifact).href);const data=await page.evaluate(d=>globalThis.__rcv02Render(d),f.document);assert.equal(data.physicalExact,true);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);for(const row of data.rows){const p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];row.directP95=p95(row.samples.direct);row.adaptedP95=p95(row.samples.adapted);row.proposedCeiling=row.directP95*1.1+2;row.withinProposedGuard=row.adaptedP95<=row.proposedCeiling;}
   result.cases.push({id:f.id,inputSha256:f.inputSha256,...data,errors,network});await writeFile(resolve(directory,'rcv02-overhead-'+engine+'.json'),JSON.stringify(result,null,2)+'\n');console.log('RCV02_PAIR '+engine+' '+f.id);
  }finally{await page.close();}
 }return result;
}
export async function rcv02Run(engine='chromium',mode='ui'){
 assert(['chromium','firefox'].includes(engine));const directory=resolve(root,'artifacts/royal-canvas-rcv02');await mkdir(directory,{recursive:true});const manifest=await writeNativePreview(directory),pw=await import('playwright'),browser=await pw[engine].launch({headless:true}),deadline=setTimeout(()=>{void browser.close();},900000);
 try{assert(['ui','measure'].includes(mode));const result=mode==='ui'?await rcv02UiWitness(browser,engine,directory):await rcv02Measure(browser,engine,directory,process.argv[4]?[Number(process.argv[4])]:RCV01_COUNTS);result.source=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();result.standalone=manifest;result.producerSha256=hash(await readFile(new URL(import.meta.url)));await writeFile(resolve(directory,(mode==='ui'?'rcv02-ui-':'rcv02-overhead-')+engine+'.json'),JSON.stringify(result,null,2)+'\n');return result;}finally{clearTimeout(deadline);await browser.close();}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await rcv02Run(process.argv[2]??'chromium',process.argv[3]??'ui');

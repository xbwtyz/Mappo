// Mounted pixel/physical comparison against the immutable pre-repair renderer.
// Reference bytes never come from the candidate implementation.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {rp10Fixture,rp10Pack,rp10Bytes,rp10Hash,RP10_SLOTS} from './royal-palette-rp10-fixture.mjs';
import {buildNativePreviewGraph} from './native-standalone.mjs';
import {currentEngineInventory,verifyNativePreview} from './native-playable.mjs';
import {nwPaletteInstall,nwPaletteStateDomains} from '../../src/native/engine/world-palette.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {admitRoyalAssets} from './royal-assets-fixture.mjs';
import {nwCaptureCameraFrame,nwReadMountedArchive,nwFramePoint} from './native-browser-helpers.mjs';
export const RP10_RENDER_BASE='2493d16126f29530fa44fead640d2d33c9b80fc4';
export const RP10_RENDER_BASE_SHA='8676e13df387c7a1c9914d587338f2fe095f88149064c1e2ed0abbfe3285691b';
export const RP10_RENDER_CASES=Object.freeze(['built-in','styled','concave-holed-rotated','wide-city-edge','wide-region-edge','wide-object-edge','warped-overhang','selected-hovered']);
export async function rp10ReferenceBuild(directory,suffix=''){
 const root=fileURLToPath(new URL('../../',import.meta.url)),native=resolve(root,'src/native'),engine=resolve(native,'engine'),manifest=await currentEngineInventory(),names=new Set(manifest.modules.map(r=>r.name));
 const reference=execFileSync('git',['-c','safe.directory='+resolve(root),'-C',root,'show',RP10_RENDER_BASE+':src/native/engine/preview-renderer.js'],{encoding:'utf8'});assert.equal(rp10Hash(reference),RP10_RENDER_BASE_SHA);
 const html=await buildNativePreviewGraph(file=>dirname(file)===native&&names.has(basename(file))?resolve(engine,basename(file)):file,file=>file===resolve(engine,'preview-renderer.js')?reference:readFile(file,'utf8'));
 const path=resolve(directory,'rp10-render-reference'+(suffix?'-'+suffix:'')+'.html');await writeFile(path,html);return {path,rendererSource:RP10_RENDER_BASE,rendererSha256:RP10_RENDER_BASE_SHA,htmlSha256:rp10Hash(html),scope:'current UI and engine graph with only the renderer replaced by immutable pre-repair source'};
}
export function verifyRp10RenderParity(r){
 assert.equal(r.reference.rendererSource,RP10_RENDER_BASE);assert.equal(r.reference.rendererSha256,RP10_RENDER_BASE_SHA);assert.match(r.reference.htmlSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(r.rows.map(p=>[p.dpr,p.id]),[1,2].flatMap(dpr=>RP10_RENDER_CASES.map(id=>[dpr,id])));
 for(const row of r.rows){assert.match(row.inputSha256,/^[a-f0-9]{64}$/);assert.equal(row.pixelsExact,true);assert.equal(row.physicalExact,true);assert.equal(row.pickingExact,true);assert.equal(row.referencePngSha256,row.candidatePngSha256);assert.match(row.referencePngSha256,/^[a-f0-9]{64}$/);}
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);return true;
}
function portable(d){if(!d.palette)return d;const {palette,...base}=d;base.requiredDomains=base.requiredDomains.filter(x=>!x.startsWith('mappo.palette-'));const h=nwCreateEditorHost({now:()=>'2026-12-09T00:00:00.000Z'});h.open(rp10Bytes(base));h.applyPalette(h.previewPalette(JSON.stringify(palette),h.view()));return JSON.parse(new TextDecoder().decode(h.save()));}
export function rp10RenderFixture(id){
 const f=rp10Fixture(),d=structuredClone(f.document),w=d.project.world;
 if(id!=='built-in')d.palette=nwPackCityDefaults(nwPaletteInstall(null,[rp10Pack()],['parity'],d.project),'parity',RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;
 if(d.palette)d.requiredDomains.push('mappo.palette-city/1');
 let document=JSON.parse(JSON.stringify(d));
 if(id==='concave-holed-rotated'){
  const b=w.entities.find(e=>e.kind==='building'&&e.id!==f.targets.artwork);b.geometry.transform.rotation=.63;
  const region=w.entities.find(e=>e.id===f.targets.west);region.geometry.polygons=[{outer:[{x:-100,y:-100},{x:70,y:-100},{x:70,y:100},{x:0,y:100},{x:0,y:600},{x:-100,y:600}],holes:[[{x:-80,y:-80},{x:-80,y:-40},{x:-40,y:-40},{x:-40,y:-80}]]}];
  document=JSON.parse(JSON.stringify(d));
 }
 if(id.startsWith('wide-')){
  const library=document.palette.libraries[0],edge=library.pack.recipes.find(r=>r.key==='road.edge');edge.edge={width:400,side:'outside'};edge.opacity=.4;
  document.workspace.view.camera={x:60,y:-240,zoom:3};
  if(id==='wide-region-edge')document.palette.regions=[{regionId:f.targets.west,bindings:[{slot:'road.edge',libraryKey:'parity',recipeKey:'road.edge'}]}];
  if(id==='wide-object-edge')document.palette.objects=[{targetId:f.targets.road,bindings:[{slot:'road.edge',libraryKey:'parity',recipeKey:'road.edge'}]}];
 }
 if(id==='warped-overhang'){
  const h=nwCreateEditorHost();h.open(rp10Bytes(portable(document)));
  let r=h.previewLand({operation:'building-image-align',targetId:f.targets.artwork,placement:{x:40,y:5,ux:90.630778703665,uy:42.26182617406994,vx:-25.357095704441963,vy:54.378467222199,opacity:.55,clip:false}});h.applyMove(r,r.effects.map(e=>e.id));
  r=h.previewVertex({operation:'vertex-move',vertices:[{targetId:f.targets.artwork,polygonIndex:0,ringIndex:0,vertexIndex:2}],dx:.2,dy:.2});h.applyMove(r,r.effects.map(e=>e.id));const physical=structuredClone(h.view().document.project),next=structuredClone(h.view().document.palette);next.libraries[0].pack.recipes.find(r=>r.key==='road.surface').opacity=.65;h.applyPalette(h.previewPalette(JSON.stringify(next),h.view()));assert.deepEqual(h.view().document.project,physical,'Palette change preserves accepted warp placement and shared pixels');document=JSON.parse(new TextDecoder().decode(h.save()));
 }
 if(document.palette)document.palette.requiredDomains=nwPaletteStateDomains(document.palette.libraries,document.palette.paintLayers);
 document=portable(document);admitRoyalAssets(rp10Bytes(document));return {...f,document,inputSha256:rp10Hash(document)};
}
export async function qualifyRp10RenderParity(browser,engine,directory='artifacts/native-preview'){
 const manifest=await verifyNativePreview(directory),reference=await rp10ReferenceBuild(directory,engine),r={...manifest,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,reference,rows:[],errors:[],network:[]};
 for(const dpr of [1,2]){
  const pages=await Promise.all([reference.path,resolve(directory,'mappo-new-world.html')].map(async path=>{const page=await browser.newPage({viewport:{width:1800,height:1100},deviceScaleFactor:dpr,offline:true});page.setDefaultTimeout(15000);page.on('pageerror',e=>r.errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});await page.goto(pathToFileURL(path).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await page.locator('#nw-all-controls').click();if(!await page.locator('#nw-administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await page.locator('#nw-ground-detail').uncheck();await page.locator('#nw-water-detail').uncheck();await page.locator('#nw-roof-detail').uncheck();await page.locator('#nw-road-detail').uncheck();return page;}));
  try{for(const id of RP10_RENDER_CASES){
   const f=rp10RenderFixture(id),frames=[],pixels=[],accepted=[],picks=[];
   for(const page of pages){
    await page.locator('#nw-open').setInputFiles({name:'render-parity.json',mimeType:'application/json',buffer:Buffer.from(rp10Bytes(f.document))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
    if(['selected-hovered','built-in','styled'].includes(id)){
     if(!await page.locator('#nw-kind').isVisible())await page.locator('#nw-all-controls').click();await page.locator('#nw-kind').selectOption('road');if(id==='selected-hovered')await page.locator('#nw-entity').selectOption(f.targets.road);
    }
    const frame=await nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>page.locator('#nw-map').boundingBox());frames.push(frame);
    const pos=nwFramePoint(frame,{x:60,y:0});if(pos.x>frame.rect.x&&pos.x<frame.rect.x+frame.rect.width&&pos.y>frame.rect.y&&pos.y<frame.rect.y+frame.rect.height){await page.mouse.move(pos.x,pos.y);if(id==='built-in'||id==='styled')await page.mouse.click(pos.x,pos.y);}
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    accepted.push(JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive())).project);
    picks.push(await page.locator('#nw-entity').inputValue());if(id==='built-in'||id==='styled')assert.equal(picks.at(-1),f.targets.road,'Actual road pick');
    pixels.push(await page.locator('#nw-map').evaluate(c=>c.toDataURL('image/png')));
   }
   assert.deepEqual(frames[0],frames[1],id+' camera');assert.deepEqual(accepted[0],accepted[1],id+' physical');assert.deepEqual(accepted[1],f.document.project,id+' accepted data');assert.equal(picks[0],picks[1],id+' picking');
   if(pixels[0]!==pixels[1]){for(const [i,page]of pages.entries())await page.locator('#nw-map').screenshot({path:resolve(directory,'rp10-parity-'+engine+'-'+id+'-'+dpr+'-'+i+'.png')});assert.equal(rp10Hash(pixels[0]),rp10Hash(pixels[1]),id+' pixels');}
   r.rows.push({id,dpr,inputSha256:f.inputSha256,pixelsExact:true,physicalExact:true,pickingExact:true,referencePngSha256:rp10Hash(pixels[0]),candidatePngSha256:rp10Hash(pixels[1])});
   console.log('RP10_RENDER_PARITY '+engine+' '+dpr+' '+id);
  }}finally{for(const page of pages)await page.close();}
 }
 verifyRp10RenderParity(r);await writeFile(resolve(directory,'royal-palette-rp10-render-parity-'+engine+'.json'),JSON.stringify(r,null,2)+'\n');return r;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const engine=process.argv[2]??'chromium',types=await import('playwright'),browser=await types[engine].launch({headless:true});try{await qualifyRp10RenderParity(browser,engine);}finally{await browser.close();}}

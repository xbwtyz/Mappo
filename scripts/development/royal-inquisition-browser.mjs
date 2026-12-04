// Independent mounted editor exploration, not the normal browser Scout.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-standalone.mjs';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
const profiles={focused:1,standard:2,deep:3},profile=process.env.MAPPO_INQUISITION_PROFILE;
if(!Object.hasOwn(profiles,profile))throw Error('Explicit bounded investigation profile required');
const count=profiles[profile],dir='artifacts/royal-inquisition';
await mkdir(dir,{recursive:true});await verifyNativePreview();
const report={source:process.env.GITHUB_SHA??null,profile,plannedCases:count*2,cases:[]};
const save=()=>writeFile(dir+'/browser-report.json',JSON.stringify(report,null,2)+'\n');
for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{for(let i=0;i<count;i++){
  const row={engine:engine.name(),case:i,viewport:i%2?{width:3840,height:1080}:{width:1600,height:900},trace:[]},context=await browser.newContext({viewport:row.viewport,offline:true,acceptDownloads:true}),page=await context.newPage();
  page.setDefaultTimeout(10000);const errors=[],network=[];
  page.on('pageerror',e=>errors.push(String(e.message)));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  const get=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
  const trace=s=>row.trace.push(s);
  try{
   await page.goto(new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href);
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
   await get('nw-all-controls').click();
   const ids=await page.evaluate(()=>{
    const a=window.Mappo,apply=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects.find(e=>e.action==='create').id;};
    const building=apply({operation:'building-create',minX:200,minY:100,maxX:210,maxY:110,height:3});
    const region=apply({operation:'container-create',containerKind:'region',minX:190,minY:90,maxX:220,maxY:120});
    return {building,region};
   });
   const base=await snapshot();trace('isolated overlapping building and region created');
   await get('nw-tool-select').click();await get('nw-transform-guides').uncheck();await get('nw-fit').click();
   await get('nw-kind').selectOption('auto');await get('nw-entity').selectOption(ids.region);
   const pending=page.waitForEvent('download');await get('nw-save').click();
   const archive=JSON.parse((await readFile(await (await pending).path())).toString('utf8'));
   const c=archive.workspace.view.camera,box=await get('nw-map').boundingBox(),p={x:box.x+box.width/2+(205-c.x)*c.zoom,y:box.y+box.height/2-(105-c.y)*c.zoom};
   assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',p),'overlap point obscured');
   await page.mouse.click(p.x,p.y,{button:'right'});assert(await get('nw-context-menu').isVisible());assert.equal(await get('nw-selected-id').textContent(),ids.region);
   await get('nw-context-add-overlap').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await page.mouse.click(p.x,p.y,{button:'right'});assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await get('nw-context-select-overlap').click();assert.equal(await get('nw-selected-id').textContent(),ids.building);assert.deepEqual(await snapshot(),base);trace('context overlap and group preservation');
   await get('nw-tool-move').click();await get('nw-map').focus();await page.keyboard.press('d');assert(await get('nw-apply').isEnabled());assert.deepEqual(await snapshot(),base);
   await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),base);trace('keyboard draft cancellation');
   await page.keyboard.press('d');assert(await get('nw-apply').isEnabled());await page.keyboard.press('e');
   const moved=await snapshot();assert.equal(moved.revision,base.revision+1);assert.notDeepEqual(moved.project,base.project);
   for(const e of base.project.world.entities)if(e.id!==ids.building)assert.deepEqual(moved.project.world.entities.find(x=>x.id===e.id),e);
   await get('nw-undo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(base.project));
   await get('nw-redo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(moved.project));trace('physical keyboard commit and history');
   await page.evaluate(()=>{const a=window.Mappo,text=a.world.exportArchive();a.world.importArchive({text,replace:true});});
   assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(moved.project));trace('archive round trip');
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);row.status='passed';
  }catch(error){
   row.status='failed';row.error=String(error.stack||error).slice(0,4000);
   row.pageErrors=errors;row.network=network;
   try{await page.screenshot({path:dir+'/'+engine.name()+'-'+i+'-failure.png'});}catch{}
   try{await writeFile(dir+'/'+engine.name()+'-'+i+'-failure.mappo.json',await page.evaluate(()=>window.Mappo.world.exportArchive()));}catch{}
  }finally{await context.close();report.cases.push(row);await save();}
 }}finally{await browser.close();}
}
report.summary={passed:report.cases.filter(r=>r.status==='passed').length,failed:report.cases.filter(r=>r.status==='failed').length};await save();
console.log('ROYAL_INQUISITION_BROWSER '+JSON.stringify(report.summary));
if(report.cases.length!==report.plannedCases||report.summary.failed)process.exitCode=1;

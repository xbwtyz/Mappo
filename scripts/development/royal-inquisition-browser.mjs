// Independent mounted editor exploration, not the normal browser Scout.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-standalone.mjs';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {assignment} from './royal-inquisition-plan.mjs';
import {runPointer} from './royal-inquisition-pointer.mjs';
import {pointerTrials} from './royal-inquisition-pointer-plan.mjs';
const profiles={focused:1,standard:2,deep:3},profile=process.env.MAPPO_INQUISITION_PROFILE;
if(!Object.hasOwn(profiles,profile))throw Error('Explicit bounded investigation profile required');
const lane=assignment(profile,'browser',process.env.MAPPO_INQUISITION_LANE),count=lane.cases.length,dir='artifacts/royal-inquisition',keyTrials={focused:4,standard:8,deep:12}[profile];
function random(seed){let state=seed>>>0;return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n);};}
function keys(n,rng){const result=[];while(result.length<n){const batch=['a','d','w','s'];for(let i=3;i>0;i--){const j=rng(i+1);[batch[i],batch[j]]=[batch[j],batch[i]];}result.push(...batch);}return result.slice(0,n);}
await mkdir(dir,{recursive:true});await verifyNativePreview();
const report={version:2,source:process.env.GITHUB_SHA??null,profile,lane:lane.lane,assignedCases:lane.cases,engine:lane.engine,plannedCases:count,keyTrialsPerCase:keyTrials,cases:[]};
const save=()=>writeFile(dir+'/browser-report.json',JSON.stringify(report,null,2)+'\n');
for(const engine of [lane.engine==='chromium'?chromium:firefox]){
 const browser=await engine.launch({headless:true});
 try{for(const i of lane.cases){
  const row={engine:engine.name(),case:i,seed:42+i*7919,viewport:[{width:1600,height:900},{width:3840,height:1080},{width:1280,height:800}][i],trace:[],keys:[],pointer:[]},context=await browser.newContext({viewport:row.viewport,offline:true,acceptDownloads:true}),page=await context.newPage();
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
   await get('nw-tool-select').click();await get('nw-map').focus();await page.keyboard.press('d');assert(await get('nw-apply').isEnabled());assert.deepEqual(await snapshot(),base);
   await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),base);trace('keyboard draft cancellation');
   await page.keyboard.press('d');assert(await get('nw-apply').isEnabled());await page.keyboard.press('e');
   const moved=await snapshot();assert.equal(moved.revision,base.revision+1);assert.notDeepEqual(moved.project,base.project);
   for(const e of base.project.world.entities)if(e.id!==ids.building)assert.deepEqual(moved.project.world.entities.find(x=>x.id===e.id),e);
   await get('nw-undo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(base.project));
   await get('nw-redo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(moved.project));trace('physical keyboard commit and history');
   await page.evaluate(()=>{const a=window.Mappo,text=a.world.exportArchive();a.world.importArchive({text,replace:true});});
   assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(moved.project));trace('archive round trip');
   // Vary actual keyboard ordering; retain accepted moves instead of resetting
   // the fixture between gestures. Cancel one in every four attempts.
   await get('nw-kind').selectOption('auto');await get('nw-entity').selectOption(ids.building);await get('nw-tool-select').click();await get('nw-map').focus();
   const rng=random(row.seed),sequence=keys(keyTrials,rng);
   for(let n=0;n<sequence.length;n++){
    const key=sequence[n],before=await snapshot(),cancel=n%4===row.seed%4;row.keys.push({key,cancel,status:'attempted'});
    await page.keyboard.press(key);assert(await get('nw-apply').isEnabled());assert.deepEqual(await snapshot(),before);
    await page.keyboard.press(cancel?'Escape':'e');assert(await get('nw-apply').isDisabled());
    const after=await snapshot();
    if(cancel)assert.deepEqual(after,before);
    else{
     assert.equal(after.revision,before.revision+1);assert.notDeepEqual(after.project,before.project);
     for(const e of before.project.world.entities)if(e.id!==ids.building)assert.deepEqual(after.project.world.entities.find(x=>x.id===e.id),e);
     if(n%3===0){await get('nw-undo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(before.project));await get('nw-redo').click();assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(after.project));await get('nw-map').focus();}
    }
    row.keys.at(-1).status=cancel?'canceled':'committed';
   }
   await runPointer({page,row,get,snapshot,ids,rng});
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);row.status='passed';
  }catch(error){
   row.status='failed';row.error=String(error.stack||error).slice(0,4000);
   row.pageErrors=errors;row.network=network;
   try{const name=engine.name()+'-'+i+'-failure.png';await page.screenshot({path:dir+'/'+name,timeout:5000});row.screenshot=name;}catch(e){row.screenshotError=String(e.message).slice(0,1000);}
   try{const name=engine.name()+'-'+i+'-failure.mappo.json';await writeFile(dir+'/'+name,await page.evaluate(()=>window.Mappo.world.exportArchive()));row.archive=name;}catch(e){row.archiveError=String(e.message).slice(0,1000);}
  }finally{await context.close();report.cases.push(row);await save();}
 }}finally{await browser.close();}
}
report.summary={pointerPlanned:report.plannedCases*pointerTrials.length,pointerPassed:report.cases.flatMap(r=>r.pointer).filter(r=>r.status==='passed').length,passed:report.cases.filter(r=>r.status==='passed').length,failed:report.cases.filter(r=>r.status==='failed').length,keys:report.cases.flatMap(r=>r.keys).reduce((a,r)=>(a[r.key]=(a[r.key]??0)+1,a),{}),committed:report.cases.flatMap(r=>r.keys).filter(r=>r.status==='committed').length,canceled:report.cases.flatMap(r=>r.keys).filter(r=>r.status==='canceled').length};await save();
console.log('ROYAL_INQUISITION_BROWSER '+JSON.stringify(report.summary));
if(report.cases.length!==report.plannedCases||report.summary.failed||report.summary.pointerPlanned!==report.summary.pointerPassed||report.summary.committed+report.summary.canceled!==report.plannedCases*keyTrials||['a','d','w','s'].some(k=>report.summary.keys[k]!==report.plannedCases*keyTrials/4))process.exitCode=1;

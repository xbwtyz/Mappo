// Q07/Q11 on the real offline HTML. No test-only application hooks.
import assert from 'node:assert/strict';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {rs06City} from './royal-stewardship-rs06-city.mjs';

const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const city=rs06City(),ids=city.project.world.entities.map(e=>e.id),targetId=ids[5];
for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:960}});
  const errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  page.setDefaultTimeout(7500);
  const get=id=>page.locator('#nw-'+id),notice=get('road-contact');
  const read=()=>page.evaluate(()=>{
   const {savedAt,...archive}=JSON.parse(Mappo.world.exportArchive());
   return {archive,snapshot:Mappo.world.getSnapshot(),history:Mappo.edit.history()};
  });
  const open=async d=>{
   await get('open').setInputFiles({name:'roads.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  };
  const move=dy=>page.evaluate(q=>Mappo.edit.preview(q),{operation:'translate',targetId,dx:0,dy,allowClearance:false,allowReconstruction:false});
  await page.goto(url);await page.waitForFunction(()=>!!globalThis.Mappo);
  await open(city);
  const baseline=await read();
  try{
   const review=await move(-9);
   assert.deepEqual(review.effects.map(e=>e.id),ids.slice(3));
   assert(!Object.hasOwn(review,'roadContact'));
   assert(await notice.isVisible());assert.match(await notice.textContent(),/Road #6 and Road #3.*overlap/);
   assert(!(await get('effects').textContent()).includes(ids[2]));
   assert.deepEqual(await read(),baseline);
   await get('cancel').click();assert(await notice.isHidden());assert.deepEqual(await read(),baseline);
   await move(-9);assert(await notice.isVisible());
   await get('entity').selectOption(ids[2],{force:true});assert(await notice.isHidden());
   assert.deepEqual(await read(),baseline);
   await move(-5);assert(await notice.isHidden());await get('cancel').click();
   await move(-9);await get('apply').click();assert(await notice.isHidden());
   const moved=await read();
   assert.equal(moved.archive.project.world.entities.find(e=>e.id===ids[3]).geometry.position.y,1);
   await page.evaluate(()=>Mappo.edit.undo());assert.deepEqual((await read()).archive.project,baseline.archive.project);
   await page.evaluate(()=>Mappo.edit.redo());assert.deepEqual((await read()).archive.project,moved.archive.project);
   const saved=await page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
   await page.reload();await page.waitForFunction(()=>!!globalThis.Mappo);await open(saved);
   const stable=await read();assert.deepEqual(stable.archive.project,moved.archive.project);
   await get('entity').selectOption(targetId,{force:true});
   await get('tool-road-shape').click();
   await get('road-edit-width').fill('4.01');
   await get('road-width-preview').click();
   assert(await get('diagnostic').isVisible());
   assert.equal(await get('diagnostic-code').textContent(),'GEOMETRIC_CONFLICT');
   const message=await get('diagnostic-issues').textContent();
   assert.match(message,/Road #6 and Road #3.*full proposed widths.*farther apart/s);
   assert(await notice.isHidden());assert.deepEqual(await read(),stable);
   const book=await get('style-handbook').textContent();
   for(const count of ['9,216','10,240','2,000,000','4,000,000'])assert(book.includes(count));
   assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
   console.log(engine.name(),browser.version(),build.sha256,'Q07 + Q11 passed',message.slice(0,220));
  }catch(error){
   console.error(engine.name(),errors,await get('status').textContent(),await notice.textContent(),await get('diagnostic-issues').textContent());
   throw error;
  }
 }finally{await browser.close();}
}

// Isolate the advisory cost from edit admission on the retained 2K fixture.
// Supplying every road here is a stress input, not an authorized group edit.
const {waters2kInputs}=await import('./royal-waters-2k-browser.mjs');
const {nwRoadReviewContact}=await import('../../src/native/engine/world-road-edit.js');
const {nwCreateStructureMeter}=await import('../../src/native/engine/world-structure.js');
const {document:{project}}=waters2kInputs(),roads=project.world.entities.filter(e=>e.kind==='road');
assert.equal(project.world.entities.filter(e=>e.kind==='building').length,2048);
for(const effects of [[roads[0]],[roads.at(-1)],roads]){
 const meter=nwCreateStructureMeter(2000000);
 const contact=nwRoadReviewContact({project,effects},meter);
 const {spent}=meter.snapshot();
 assert(spent>0&&spent<=100000);
 if(effects.length===1)assert.equal(contact,undefined);
 else if(contact?.incomplete)assert.match((await import('../../src/native/preview-diagnostics.js')).nwRoadReviewMessage(contact),/incomplete/);
 console.log('2K road advice',effects.length,spent,contact??'clear');
}

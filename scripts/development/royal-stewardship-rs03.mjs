// Offline RS-03 reproduction. Inspect real downloaded geometry, never private editor state.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {rcv07Fixture} from './royal-canvas-rcv07.mjs';
import {rcv08cState} from './royal-canvas-rcv08c.mjs';
import {rcv09b3Preset} from './royal-canvas-rcv09b3.mjs';

const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const file=(name,d)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(d))});
const transfers=[];
for(const engine of [chromium,firefox]){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:1600,height:950},offline:true,acceptDownloads:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  const get=id=>p.locator('#nw-'+id),click=id=>get(id).click(),value=id=>get(id).inputValue();
  const history=()=>p.evaluate(()=>Mappo.edit.history());
  const state=()=>p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  const save=async()=>{
   const download=p.waitForEvent('download');await click('save');
   return JSON.parse(await readFile(await(await download).path(),'utf8'));
  };
  const edit=async request=>p.evaluate(request=>{
   const {operation,...q}=request;
   const options={...q,expectedRevision:Mappo.world.getSnapshot().revision};
   const result=operation==='scatter-edit'?Mappo.edit.previewScatter(options):
    operation==='artwork-catalogue-edit'?Mappo.edit.previewArtworkCatalogue(options):Mappo.edit.preview(request);
   Mappo.edit.apply(result.reviewId,result.effects.map(e=>e.id));
  },request);
  const brush=async()=>{
   await get('scatter-radius').fill('6');await click('scatter-paint');
   const box=await get('map').boundingBox(),x=box.x+box.width*.35,y=box.y+box.height*.44;
   await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+60,y+25,{steps:4});await p.mouse.up();
   await click('scatter-stop');await click('scatter-close');
  };
  const move=async()=>{
   await get('entity').selectOption({label:'building · 49'},{force:true});
   await get('map').focus();await p.keyboard.press('ArrowRight');await click('apply');
  };
  const retained=async(key,name)=>{
   assert.equal(await value('scatter-source'),key);assert.equal(await value('scatter-name'),name);
   assert.equal(await value('scatter-radius'),'6');assert(await get('scatter-apply').isDisabled());
  };
  await p.goto(url);
  let control;
  for(const kind of ['control','move','preset']){
   await p.reload();await click('selection-picker summary');await click('scatter-toggle');
   const preset=kind==='preset'?rcv09b3Preset():null;
   if(preset){
    await click('scatter-preset-open-import');
    await get('scatter-preset-file').setInputFiles(file('preset.json',preset));await click('scatter-preset-add');
   }else{
    await click('scatter-new');await get('scatter-name').fill('Cedar');await get('scatter-density').fill('0.55');
   }
   const key=await value('scatter-source'),name=preset?.name??'Cedar';
   await brush();
   if(kind!=='control'){
    await move();assert.equal((await history()).undo,1);
    const before=await history();await click('generate');await click('replace-cancel');
    assert.equal((await save()).scatter,undefined);assert.deepEqual(await history(),before);
   }
   await click('scatter-toggle');await retained(key,name);
   await click('scatter-review');
   if(kind!=='control'){
    await retained(key,name);assert(await get('apply').isDisabled());
    assert.match(await get('scatter-message').textContent(),/Revalidate/);
    await click('scatter-revalidate');assert(await get('scatter-apply').isEnabled());
    await click('scatter-cancel');await retained(key,name);
    await click('scatter-review');await p.keyboard.press('Escape');await retained(key,name);
    await get('scatter-density').fill('2');await click('scatter-review');await retained(key,name);
    assert.match(await get('scatter-message').textContent(),/refused/);
    await get('scatter-density').fill(String(preset?.settings.density??0.55));await click('scatter-review');
   }
   assert(await get('scatter-apply').isEnabled());
   const before=await history();await click('scatter-close');await click('apply');
   assert.equal((await history()).undo,before.undo+1);
   const scatter=(await save()).scatter;
   assert.equal(scatter.sources.length,1);const [source]=scatter.sources;
   assert.equal(source.operations.length,1);assert.equal(source.key,key);assert.equal(source.name,name);
   assert.equal(source.operations[0].shape.points.length,5);assert.equal(source.operations[0].shape.radius,6);
   if(kind==='control')control=source;
   else if(!preset)assert.deepEqual(source,control);
   else{
    assert.deepEqual(source.operations,control.operations);
    assert.deepEqual(source.variants,preset.settings.variants);assert.equal(source.density,preset.settings.density);
   }
   await click('scatter-toggle');assert(await get('scatter-review').isDisabled());await click('scatter-close');
   await click('undo');assert.equal((await state()).scatter,undefined);
   await click('redo');assert.deepEqual((await state()).scatter,scatter);
   console.log(engine.name(),kind,key,JSON.stringify(source.operations[0].shape));
  }
  // Conflict with an accepted change to the same source. Undo only that
  // change, then explicitly check the retained draft on the new revision.
  await click('scatter-toggle');const key=await value('scatter-source');
  await get('scatter-name').fill('Keep me');await click('scatter-close');
  const changed=(await state()).scatter;changed.sources[0].name='Concurrent';
  await edit({operation:'scatter-edit',text:JSON.stringify(changed)});
  await click('scatter-toggle');await click('scatter-revalidate');
  await retained(key,'Keep me');assert.match(await get('scatter-message').textContent(),/Saved sources changed/);
  assert.deepEqual((await state()).scatter,changed);
  await p.evaluate(()=>Mappo.edit.undo());await click('scatter-revalidate');
  assert(await get('scatter-apply').isEnabled());
  await click('scatter-cancel');await click('scatter-reload');assert.equal(await value('scatter-name'),rcv09b3Preset().name);

  const {base,definitionId}=rcv07Fixture();await p.reload();
  await get('open').setInputFiles(file('props.json',base));await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await click('scatter-toggle');await click('scatter-new');
  await get('scatter-variant-0').selectOption('stamp:'+definitionId);await brush();
  await edit({operation:'asset-retire-definition',targetId:definitionId});
  await click('scatter-toggle');await click('scatter-revalidate');
  assert.equal(await value('scatter-variant-0'),'stamp:'+definitionId);
  assert.match(await get('scatter-message').textContent(),/Missing stamp/);assert(await get('scatter-apply').isDisabled());
  await get('scatter-variant-0').selectOption('rock');await click('scatter-revalidate');await click('scatter-apply');
  assert.equal((await state()).scatter.sources[0].variants[0].appearance.key,'rock');
  await click('scatter-new');await click('generate');await click('replace-discard');
  assert.equal(await get('scatter-source').locator('option').count(),0);
  assert(await get('scatter-apply').isDisabled());assert.equal((await history()).undo,0);
  console.log(engine.name(),'conflict, missing stamp, explicit replacement passed');
  // A second caller must never be able to consume or clear this editor's draft.
  await p.reload();await click('scatter-toggle');await click('scatter-new');await click('scatter-review');
  assert(await get('scatter-apply').isEnabled());
  const other=await p.evaluate(text=>Mappo.edit.previewScatter({text,expectedRevision:Mappo.world.getSnapshot().revision}).reviewId,JSON.stringify(rcv07Fixture().state));
  assert(await get('scatter-apply').isDisabled());assert(await get('scatter-cancel').isDisabled());
  await p.evaluate(id=>Mappo.edit.cancel(id),other);
  assert.equal(await value('scatter-name'),'Grove 1');await click('scatter-reload');
  assert.equal(await get('scatter-source').locator('option').count(),0);

  // Q12. Start by opening an actual download and keep this page alive for the
  // entire editing sequence. Finish a partly drawn polygon after hiding it.
  await click('scatter-close');const original=await save();
  await get('open').setInputFiles(file('original.json',original));
  await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await click('selection-picker summary');
  await get('entity').selectOption({label:'building · 49'},{force:true});
  const id=await value('entity');
  await edit({operation:'access-disconnect',targetId:id});
  await edit({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Witness',minX:220,minY:220,maxX:240,maxY:240});
  const lake=(await state()).project.world.entities.find(e=>e.kind==='waterBody');
  await edit({operation:'water-translate',targetId:lake.id,dx:1,dy:0});
  await edit({operation:'artwork-catalogue-edit',text:JSON.stringify(rcv08cState(id))});
  await click('scatter-toggle');await click('scatter-new');
  await get('scatter-shape').selectOption('polygon');await click('scatter-paint');
  const rect=await get('map').boundingBox(),point=(x,y)=>p.mouse.click(rect.x+x,rect.y+y);
  await point(400,300);await point(450,300);await click('scatter-close');await click('scatter-toggle');
  await point(450,350);await p.keyboard.press('e');
  assert.match(await get('scatter-counts').textContent(),/^1 paint/);
  assert(await get('scatter-apply').isDisabled());await click('scatter-stop');await click('scatter-close');
  const prior=await history();await click('generate');await click('replace-cancel');
  const pending=await save();assert.equal(pending.scatter,undefined);assert.deepEqual(await history(),prior);
  await click('scatter-toggle');await click('scatter-review');await click('scatter-apply');
  await click('scatter-close');const finished=await save();
  assert.equal(finished.scatter.sources[0].operations[0].shape.polygons[0].outer.length,3);
  assert.equal((await history()).undo,prior.undo+1);
  await click('undo');assert.equal((await state()).scatter,undefined);
  await click('redo');const replay=await save();
  for(const k of ['project','artwork','scatter'])assert.deepEqual(replay[k],finished[k]);
  transfers.push({engine:engine===chromium?firefox:chromium,finished});
  console.log(engine.name(),browser.version(),build.sha256,'Q01 Q04 Q12',id,lake.id);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
for(const {engine,finished} of transfers){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:1600,height:950},offline:true});
  await p.goto(url);
  await p.locator('#nw-open').setInputFiles(file('transfer.json',finished));
  await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const actual=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  for(const key of ['project','artwork','scatter'])assert.deepEqual(actual[key],finished[key]);
  assert(await p.locator('#nw-map').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0)));
  console.log(engine.name(),'cross-browser reopen passed');
 }finally{await browser.close();}
}

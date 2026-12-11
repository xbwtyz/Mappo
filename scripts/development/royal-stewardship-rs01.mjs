import {nwCanonicalWorldBytes} from '../../src/native/engine/world-archive.js';
const sameProject=(a,b)=>assert.deepEqual(nwCanonicalWorldBytes(a),nwCanonicalWorldBytes(b));
// Run after npm run build. Real offline file, real downloads, no host hooks.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {rcv07Fixture} from './royal-canvas-rcv07.mjs';
import {rcv08cState} from './royal-canvas-rcv08c.mjs';
const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const file=(name,text)=>({name,mimeType:'application/json',buffer:Buffer.from(text)});
const transfers=[];
for(const engine of [chromium,firefox]){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({viewport:{width:1600,height:950},offline:true,acceptDownloads:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6000);
  const get=id=>p.locator('#nw-'+id),click=id=>get(id).click(),dialog=()=>get('replace').isVisible();
  const snap=()=>p.evaluate(()=>({world:Mappo.world.getSnapshot(),history:Mappo.edit.history(),selection:document.getElementById('nw-entity').value}));
  const open=async(text,name='city.json')=>{
   await get('open').setInputFiles(file(name,text));
   await p.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
  };
  const save=async(id='save')=>{
   const download=p.waitForEvent('download');await click(id);
   return readFile(await (await download).path(),'utf8');
  };
  const move=async()=>{
   await get('entity').selectOption({label:'building · 49'}, {force:true});
   await get('map').focus();await p.keyboard.press('ArrowRight');assert(await get('apply').isEnabled());
  };
  await p.goto(url);
  await get('map').hover();await p.mouse.wheel(0,-90);await click('generate');assert(!await dialog());
  await click('generate');assert(await dialog());await p.keyboard.press('Escape');
  await p.reload();await click('selection-picker summary');await move();
  await get('map').focus();await p.keyboard.press('e');await click('undo');
  await click('generate');assert(!await dialog());
  await p.reload();await click('selection-picker summary');await move();
  const unedited=await snap(),first=await save();
  sameProject(JSON.parse(first).project,unedited.world.project);
  assert.equal(await get('status').textContent(),'Download prepared for revision 1. Pending edits were excluded.');
  assert(await get('apply').isEnabled());await get('map').focus();await p.keyboard.press('e');
  const edited=await snap();assert.equal(edited.history.undo,1);
  assert.equal(edited.world.project.world.entities.find(e=>e.id===edited.selection).geometry.transform.x,11);
  await click('generate');assert.equal(await p.evaluate(()=>document.activeElement.id),'nw-replace-cancel');
  await click('replace-cancel');assert.deepEqual(await snap(),edited);
  await click('generate');const second=await save('replace-save');
  sameProject(JSON.parse(second).project,edited.world.project);assert.deepEqual(await snap(),edited);
  await click('undo');sameProject((await snap()).world.project,unedited.world.project);
  await click('redo');const retained=await snap();
  await open('{');assert(!await dialog());assert.deepEqual(await snap(),retained);
  await click('all-controls');
  await get('seed').fill('4294967296');await click('generate');
  assert(!await dialog());assert.match(await get('status').textContent(),/unsigned/);
  assert.deepEqual(await snap(),retained);await get('seed').fill('42');
  await get('playground').check();await click('generate');assert(await dialog());await p.keyboard.press('Escape');
  await get('playground').uncheck();
  await p.evaluate(()=>{
   const read=File.prototype.arrayBuffer;
   File.prototype.arrayBuffer=async function(){
    if(this.name==='slow.json')await new Promise(resolve=>{window.finishedRead=false;window.releaseRead=resolve;});
    const bytes=await read.call(this);if(this.name==='slow.json')window.finishedRead=true;return bytes;
   };
  });
  const slow=async()=>{await get('open').setInputFiles(file('slow.json',first));await p.waitForFunction(()=>!!window.releaseRead);};
  const release=async()=>{await p.evaluate(()=>{window.releaseRead();delete window.releaseRead;});await p.waitForFunction(()=>window.finishedRead);};
  await slow();await click('undo');const newer=await snap();await release();assert.deepEqual(await snap(),newer);assert(!await dialog());
  await click('redo');await slow();await open(second,'latest.json');assert.match(await get('replace-title').textContent(),/latest.json/);
  await click('replace-discard');const latest=await snap();await release();assert.deepEqual(await snap(),latest);
  assert.equal(latest.history.undo+latest.history.redo,0);sameProject(latest.world.project,edited.world.project);
  await open(first);assert(!await dialog());await click('scatter-toggle');await click('scatter-new');
  const draft=await get('scatter-name').inputValue();await click('generate');assert(await dialog());
  await click('replace-cancel');assert.equal(await get('scatter-name').inputValue(),draft);assert(await get('scatter-review').isEnabled());
  await click('generate');await click('replace-discard');assert(await get('scatter-review').isDisabled());
  await click('generate');assert(await dialog());await click('replace-cancel');
  await p.reload();await click('all-controls');await get('recovery-enable').evaluate(el=>{el.closest('details').open=true;});
  await get('recovery-enable').check();await p.waitForFunction(()=>document.querySelector('#nw-recovery-status').textContent.includes('checkpoint saved'));
  await click('generate');await get('recovery-consent').check();await click('recovery-restore');assert(await dialog());
  const beforeRestore=await snap();await p.evaluate(()=>{localStorage.removeItem('mappo.native.recovery.v1');localStorage.removeItem('mappo.native.recovery.alternate.v2');});await click('replace-discard');
  assert.deepEqual(await snap(),beforeRestore);assert.match(await get('recovery-status').textContent(),/refused/);
  await p.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('Unavailable');}}));
  await p.reload();await open(first);await click('generate');assert(!await dialog());await click('generate');assert(await dialog());await p.keyboard.press('Escape');
  await p.reload();await click('selection-picker summary');await move();await get('map').focus();await p.keyboard.press('e');
  const unavailable=await snap();await click('generate');await click('replace-cancel');assert.deepEqual(await snap(),unavailable);
  await click('generate');await p.evaluate(()=>document.querySelector('#nw-replace').close());assert.deepEqual(await snap(),unavailable);
  await click('generate');await p.evaluate(()=>Mappo.edit.undo());assert(!await dialog());assert.equal((await snap()).history.undo,0);
  await p.reload();await open(first);
  const edit=request=>p.evaluate(request=>{
   const {operation,...q}=request;
   const r=operation==="artwork-catalogue-edit"?Mappo.edit.previewArtworkCatalogue(q):
    operation==="scatter-edit"?Mappo.edit.previewScatter(q):Mappo.edit.preview(request);Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  },request);
  const id=edited.selection;
  await edit({operation:'access-disconnect',targetId:id});
  await edit({operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Witness',minX:220,minY:220,maxX:240,maxY:240});
  const water=(await snap()).world.project.world.entities.find(e=>e.kind==='waterBody');
  await edit({operation:'water-translate',targetId:water.id,dx:1,dy:0});
  for(const [operation,state] of [['artwork-catalogue-edit',rcv08cState(id)],['scatter-edit',rcv07Fixture().state]]){
   await edit({operation,text:JSON.stringify(state),expectedRevision:(await snap()).world.revision});
  }
  await click('fit');const complete=await snap();await click('generate');await click('replace-cancel');assert.deepEqual(await snap(),complete);
  const text=await save();await click('undo');await click('redo');
  const again=JSON.parse(await save()),accepted=JSON.parse(text);
  for(const k of ['project','scatter','artwork']){assert(accepted[k]);assert.deepEqual(again[k],accepted[k]);}
  transfers.push({text,engine:engine===chromium?firefox:chromium});
  assert.deepEqual(errors,[]);console.log(engine.name(),browser.version(),build.sha256,edited.selection,'Q01 Q02 continuous edits passed');
 }finally{await browser.close();}
}
for(const {engine,text} of transfers){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1600,height:950}});await p.goto(url);
  await p.locator('#nw-open').setInputFiles(file('cross-browser.json',text));
  await p.waitForFunction(()=>document.querySelector('#nw-status').textContent==='Native archive opened');
  const actual=await p.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
  for(const k of ['project','scatter','artwork'])assert.deepEqual(actual[k],JSON.parse(text)[k]);
  assert(await p.locator('#nw-map').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(x=>x!==0)));
  console.log(engine.name(),'Q12 cross-browser reopen passed');
 }finally{await browser.close();}
}

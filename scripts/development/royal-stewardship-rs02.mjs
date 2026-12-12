// Focused offline qualification after npm run build. Use a disposable real
// profile so that closing and reopening tests disk persistence, not a mock.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {rcv01Fixture} from './royal-canvas-rcv01.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';

const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const keys=['mappo.native.recovery.v1','mappo.native.recovery.alternate.v2'];
const scenes=new Map([100,1000,2000].map(n=>{
 const d=rcv01Fixture(n).document;d.project.world.name='Harbor '+n;return [n,d];
}));
const city=name=>{const d=structuredClone(scenes.get(100));d.project.world.name=name;return JSON.stringify(d);};
for(const engine of [chromium,firefox]){
 const profile=await mkdtemp(join(tmpdir(),'rs02-')),errors=[];
 let context,p;
 const start=async()=>{
  context=await engine.launchPersistentContext(profile,{offline:true,acceptDownloads:true,viewport:{width:1600,height:950}});
  p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
  await p.goto(url);
 };
 const get=id=>p.locator('#nw-'+id),status=()=>get('recovery-status').textContent();
 const slots=()=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
 const wait=text=>p.waitForFunction(text=>document.getElementById('nw-recovery-status').textContent.includes(text),text);
 const open=text=>p.evaluate(text=>Mappo.world.importArchive({text,replace:true}),text);
 const toggle=id=>get(id).evaluate(el=>el.click());
 const warning=getWarning=>get('recovery-warning').isVisible().then(visible=>assert.equal(visible,getWarning));
 const save=async n=>{
  const download=p.waitForEvent('download');
  await (n===100?get('save'):get('recovery-warning').getByRole('button',{name:'Save current city'})).click();
  const bytes=await readFile(await(await download).path());
  const reader=nwCreateEditorHost();reader.open(new Uint8Array(bytes));
  assert(reader.matchesProject(scenes.get(n).project));
  return bytes.length;
 };
 const restore=async previous=>{
  await get('recovery-consent').evaluate(el=>{if(!el.checked)el.click();});
  await toggle(previous?'recovery-previous':'recovery-restore');
  if(await get('replace').isVisible())await get('replace-discard').click();
 };
 try{
  await start();
  const results={engine:engine.name(),version:context.browser().version(),sha256:build.sha256,downloads:[]};
  await open(city('Harbor 100'));assert.deepEqual(await slots(),[null,null]);
  await get('all-controls').click();await get('recovery-enable').evaluate(el=>{el.closest('details').open=true;});
  await get('recovery-enable').check();await wait('checkpoint saved');
  assert.match(await status(),/revision 2 protected by generation 1/);
  assert.match(await status(),/Harbor 100” · generation 1 · revision 2 · saved \d{4}-/);
  const first=await slots();assert.equal(first[1],null);
  assert.equal(JSON.parse(first[0].split('\n')[1]).project.world.name,'Harbor 100');
  results.downloads.push(await save(100));
  await get('recovery-enable').evaluate(el=>{el.closest('details').open=false;});
  await get('all-controls').click();
  for(const n of [1000,2000]){
   await open(JSON.stringify(scenes.get(n)));await wait('Checkpoint failed for “Harbor '+n+'”');
   assert.match(await status(),/not protected/);assert.match(await status(),/1 MiB/);
   assert.deepEqual(await slots(),first);await warning(true);
   assert.match(await get('recovery-warning').textContent(),/Last recoverable city is “Harbor 100”/);
   results.downloads.push(await save(n));await warning(true);
  }
  await open(city('Old queue'));await open(city('Island'));
  assert.match(await status(),/Queued revision/);
  await wait('checkpoint saved');await warning(false);assert.doesNotMatch(await status(),/failed/);
  const pair=await slots();assert.equal(pair[0],first[0]);assert.match(pair[1],/^mappo-recovery-v2:2\n/);
  assert.equal(JSON.parse(pair[1].split('\n')[1]).project.world.name,'Island');
  await context.close();await start();
  assert.deepEqual(await slots(),pair);assert.match(await status(),/Automatic checkpoints off/);
  assert.match(await status(),/Island” · generation 2 · revision unknown · time unknown/);
  assert.match(await status(),/Previous “Harbor 100” · generation 1 · revision unknown/);
  await toggle('recovery-enable');await p.waitForTimeout(950);assert.deepEqual(await slots(),pair);
  await restore(true);assert.match(await status(),/Previous checkpoint restored/);
  assert.match(await status(),/Harbor 100” · revision \d+ protected by generation 1/);
  await restore(false);assert.match(await status(),/Island” · revision \d+ protected by generation 2/);
  await p.waitForTimeout(950);assert.deepEqual(await slots(),pair);
  // A delayed confirmation must not evict the selected generation.
  await p.evaluate(()=>{
   document.getElementById('nw-generate').click();
   if(document.getElementById('nw-replace').open)document.getElementById('nw-replace-discard').click();
   document.getElementById('nw-recovery-consent').click();
   document.getElementById('nw-recovery-previous').click();
  });
  assert(await get('replace').isVisible());await p.waitForTimeout(950);assert.deepEqual(await slots(),pair);
  await get('replace-discard').click();assert.match(await status(),/Previous checkpoint restored/);
  await p.waitForTimeout(950);assert.deepEqual(await slots(),pair);
  await p.evaluate(keys=>{
   const set=Storage.prototype.setItem;
   Storage.prototype.setItem=function(k,v){
    if(keys.includes(k))throw new DOMException('fault','QuotaExceededError');
    return set.call(this,k,v);
   };
  },keys);
  await open(city('Quota'));await wait('Local storage is full');await warning(true);
  assert.deepEqual(await slots(),pair);assert.match(await status(),/Island” · generation 2/);
  await toggle('recovery-restore');assert.match(await status(),/Confirm/);await warning(true);
  await toggle('recovery-consent');await p.reload();
  assert.equal(await get('recovery-enable').isChecked(),false);
  assert.equal(await get('recovery-consent').isChecked(),false);
  await toggle('recovery-enable');
  await open(city('Disabled'));await toggle('recovery-enable');await p.waitForTimeout(950);
  assert.deepEqual(await slots(),pair);assert.doesNotMatch(await status(),/Queued/);
  await toggle('recovery-enable');await open(city('Leaving'));
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  await wait('checkpoint saved');assert.match(await status(),/Leaving” · generation 3/);
  await p.evaluate(k=>localStorage.setItem(k,'damaged newest'),keys[0]);
  await restore(false);assert.match(await status(),/surviving checkpoint/);
  assert.match(await status(),/Island” · revision \d+ protected by generation 2/);
  assert.match(await status(),/1 unreadable checkpoint/);
  const accepted=await p.evaluate(()=>[Mappo.world.getSnapshot(),Mappo.edit.history()]);
  await p.evaluate(k=>localStorage.setItem(k,'damaged previous'),keys[1]);
  await restore(false);assert.match(await status(),/No recoverable city/);
  assert.doesNotMatch(await status(),/protected by generation/);
  assert.deepEqual(await p.evaluate(()=>[Mappo.world.getSnapshot(),Mappo.edit.history()]),accepted);
  await open(city('Cleared'));await toggle('recovery-clear');await p.waitForTimeout(950);
  assert.deepEqual(await slots(),[null,null]);assert.match(await status(),/Automatic checkpoints off/);
  await p.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('unavailable');}}));
  await toggle('recovery-enable');await warning(true);assert.match(await status(),/Local storage unavailable/);
  assert.doesNotMatch(await status(),/No recoverable city/);
  assert.deepEqual(errors,[]);console.log('RS-02 passed',JSON.stringify(results));
 }finally{await context?.close();await rm(profile,{recursive:true,force:true});}
}

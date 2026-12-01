import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
const dir=new URL('../../artifacts/native-preview/',import.meta.url),file=new URL('mappo-new-world.html',dir);
const results=[];
for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true});
  const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(file.href);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const get=id=>page.locator('#'+id);
  assert.match(await get('nw-counts').textContent(),/7 roads · 24 buildings · 24 parcels/);
  const original=await get('nw-identity').textContent();
  const pixels=await page.evaluate(()=>{const c=document.getElementById('nw-map'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let colors=new Set();for(let i=0;i<data.length;i+=400)colors.add([data[i],data[i+1],data[i+2]].join(','));return colors.size;});
  assert(pixels>=4,'Expected visible native map colors');
  await page.screenshot({path:new URL(engine.name()+'-medium.png',dir).pathname});
  const pending=page.waitForEvent('download');await get('nw-save').click();const download=await pending;
  const saved=await readFile(await download.path());const d=JSON.parse(saved.toString('utf8'));assert.equal(d.project.schemaVersion,12);assert.equal(d.project.world.id,original);
  await get('nw-preset').selectOption('large');await get('nw-generate').click();
  assert.match(await get('nw-counts').textContent(),/14 roads · 48 buildings/);
  assert.notEqual(await get('nw-identity').textContent(),original);
  await get('nw-open').setInputFiles({name:'native.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.equal(await get('nw-identity').textContent(),original);
  assert.match(await get('nw-counts').textContent(),/24 buildings/);
  const revision=await get('nw-revision').textContent();
  await get('nw-open').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"format":1,"format":2}')});
  await page.waitForFunction(()=>document.getElementById('nw-status').dataset.error==='true');
  assert.equal(await get('nw-revision').textContent(),revision);assert.equal(await get('nw-identity').textContent(),original);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  results.push({engine:engine.name(),offline:true,generation:true,render:true,saveOpen:true,invalidPreserved:true});
 }finally{await browser.close();}
}
await writeFile(new URL('browser-results.json',dir),JSON.stringify(results,null,2)+'\n');
console.log('NATIVE_BROWSER '+JSON.stringify(results));

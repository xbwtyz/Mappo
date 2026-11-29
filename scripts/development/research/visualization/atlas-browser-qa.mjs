// Actual offline file:// browser qualification of the detached atlas, not Mappo UI.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {chromium,firefox} from 'playwright';
import {verifyFullAtlas} from './verify-atlas.mjs';
import {atlasViewBox,ATLAS_LAYERS} from './atlas-html.mjs';
const out=resolve(process.argv[2]??''),shots=resolve(process.argv[3]??'');
if(process.argv.length!==4)throw Error('Expected atlas and browser evidence directories.');
const source=process.env.EXPECTED_SOURCE;verifyFullAtlas(out,source,process.env.ATLAS_CAMPAIGN||'groups');
const m=JSON.parse(readFileSync(join(out,'manifest.json'),'utf8'));
mkdirSync(shots,{recursive:false});
const results=[];
for(const engine of [chromium,firefox]){
 const start=performance.now(),browser=await engine.launch({headless:true});
 try{
  const context=await browser.newContext({offline:true,viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))external.push(r.url());});
  const t=performance.now();await page.goto(pathToFileURL(join(out,'atlas.html')).href,{waitUntil:'domcontentloaded',timeout:60000});
  const initialMs=performance.now()-t;
  const mount=page.locator('#mount'),svgs=mount.locator('svg'),select=page.locator('#case-select');
  assert.equal(await select.locator('option').count(),28);
  const switching=performance.now();
  for(let i=0;i<m.cases.length;i++){
   await select.selectOption(String(i));const c=m.cases[i];assert.equal(await svgs.count(),c.panels.length);
   assert.equal(await mount.locator('h2').textContent(),c.id);
   const counts=await mount.locator('.count').allTextContents();
   assert.deepEqual(counts,c.panels.map(p=>p.stats.conflicts+' graph collisions · '+(p.stats.valid?'valid graph':'invalid graph')));
   assert.deepEqual(await svgs.evaluateAll(ns=>ns.map(n=>n.getAttribute('viewBox'))),Array(c.panels.length).fill('0 0 '+m.width+' '+m.height));
  }
  const switchMs=performance.now()-switching;
  await select.selectOption('0');
  await page.screenshot({path:join(shots,engine.name()+'-comparison.png'),fullPage:true});
  const set=async(id,value)=>page.locator('#'+id).evaluate((n,v)=>{n.value=v;n.dispatchEvent(new Event('input',{bubbles:true}));},String(value));
  await set('zoom',4);await set('pan-x',65);await set('pan-y',35);
  assert.deepEqual(await svgs.evaluateAll(ns=>ns.map(n=>n.getAttribute('viewBox'))),Array(3).fill(atlasViewBox(m.width,m.height,4,65,35)));
  for(const [id] of ATLAS_LAYERS){
   const control=page.locator('[data-toggle="'+id+'"]'),layers=mount.locator('g[data-layer="'+id+'"]');
   assert.ok(await layers.count()>0);
   await control.uncheck();assert.ok((await layers.evaluateAll(ns=>ns.map(n=>getComputedStyle(n).display))).every(v=>v==='none'));
   await control.check();assert.ok((await layers.evaluateAll(ns=>ns.map(n=>getComputedStyle(n).display))).every(v=>v!=='none'));
  }
  await page.screenshot({path:join(shots,engine.name()+'-zoomed.png'),fullPage:true});
  await page.locator('#reset').click();assert.deepEqual(await svgs.evaluateAll(ns=>ns.map(n=>n.getAttribute('viewBox'))),Array(3).fill('0 0 '+m.width+' '+m.height));
  await page.setViewportSize({width:5120,height:1440});
  assert.ok(await svgs.first().isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  results.push({browser:engine.name(),cases:28,panels:83,initialMs:Math.round(initialMs),switchMs:Math.round(switchMs),elapsedMs:Math.round(performance.now()-start),screenshots:2,offline:true});
 }finally{await browser.close();}
}
const report={source,results};writeFileSync(join(shots,'browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log('RC_ATLAS_BROWSER '+JSON.stringify(report));

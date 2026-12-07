// Test-only actual click/canvas observations. No production hooks or latency gates.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {buildFrozenFluency} from './royal-responsiveness.mjs';
import {verifyNativePreview} from './native-playable.mjs';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
export function responsivenessPaintProbe(){
 const probe={current:null,arm(id){this.current={id,eventAt:null,lastDrawAt:null,canvasAt:null,frameAt:null,trusted:false,scheduled:false,done:false};}};
 Object.defineProperty(window,'__responsivenessPaint',{value:probe});
 document.addEventListener('click',event=>{const p=probe.current;if(!p||p.eventAt!==null||event.target?.closest?.('button')?.id!==p.id)return;p.eventAt=performance.now();p.trusted=event.isTrusted;},true);
 for(const key of ['clearRect','fillRect','strokeRect','drawImage','fill','stroke','fillText','strokeText','putImageData']){const original=CanvasRenderingContext2D.prototype[key];CanvasRenderingContext2D.prototype[key]=function(...args){const value=Reflect.apply(original,this,args),p=probe.current;if(p?.eventAt!==null&&p?.eventAt!==undefined&&p.canvasAt===null&&this.canvas.id==='nw-map'){p.lastDrawAt=performance.now();if(!p.scheduled){p.scheduled=true;queueMicrotask(()=>{p.canvasAt=p.lastDrawAt;requestAnimationFrame(()=>requestAnimationFrame(()=>{p.frameAt=performance.now();p.done=true;}));});}}return value;};}
}
export function verifyResponsivenessReceipt(r,m){
 assert.equal(r.version,1);assert.equal(r.engine,m.engine);for(const key of ['source','runId','attempt','candidateSha256','baselineSha256','inputSha256'])assert.equal(r[key],m[key]);assert(['chromium','firefox'].includes(r.engine));assert(/^[a-f0-9]{40}$/.test(r.source));for(const key of ['runId','attempt'])assert(/^[1-9][0-9]*$/.test(r[key]));for(const key of ['candidateSha256','baselineSha256','inputSha256'])assert(/^[a-f0-9]{64}$/.test(r[key]));assert.equal(r.baselineSha256,'b8845eae9fc04ec467f633671d46529b9e2362c94bfc3fc066657b540a3be9d4');assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.rows.length,6);
 for(const [i,x]of r.rows.entries()){assert.equal(x.profile,i<3?'fluency-baseline':'responsive-candidate');assert.equal(x.sample,i%3);assert.equal(x.buildings,2048);assert.equal(x.entities,8191);assert.equal(x.status,'passed');for(const key of ['cancelAtomic','undoExact','redoExact','consumedAllocation'])assert.equal(x[key],true);assert(/^[a-f0-9]{64}$/.test(x.productSha256));for(const [key,id]of [['firstReview','nw-preview'],['repeatReview','nw-preview'],['apply','nw-apply'],['undo','nw-undo'],['redo','nw-redo']]){const q=x.paint[key];assert.equal(q.button,id);assert.equal(q.trusted,true);assert(Number.isFinite(q.eventToCanvasMs)&&q.eventToCanvasMs>=0);assert(Number.isFinite(q.eventToFrameOpportunityMs)&&q.eventToFrameOpportunityMs>=q.eventToCanvasMs);}for(const [key,limit]of [['review',2000000],['apply',4000000]]){assert.equal(x.work[key].limit,limit);assert.equal(x.work[key].success,true);assert(Number.isSafeInteger(x.work[key].spent)&&x.work[key].spent>=0&&x.work[key].spent<=limit);}}
 for(let i=0;i<3;i++)assert.equal(r.rows[i].productSha256,r.rows[i+3].productSha256);return true;
}
export async function qualifyResponsivenessBrowser(browser,engine,directory){
 const manifest=await verifyNativePreview(directory),baseline=await buildFrozenFluency(),cache=resolve('.cache/responsiveness'),baselinePath=resolve(cache,'fluency.html');await mkdir(cache,{recursive:true});await writeFile(baselinePath,baseline);const input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),target=input.document.project.world.entities.filter(e=>e.kind==='building').at(-1).id;
 const r={version:1,source:manifest.source,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,engine,candidateSha256:manifest.sha256,baselineSha256:hash(baseline),inputSha256:hash(JSON.stringify(input.document)),scope:'trusted click to main-canvas draw, then a two-animation-frame opportunity; not compositor presentation time, FPS or a latency guarantee',rows:[],errors:[],network:[],offline:true};
 const reveal=async(page,id)=>{const t=page.locator('#'+id),parents=t.locator('xpath=ancestor::details');for(let j=0;j<await parents.count();j++){const p=parents.nth(j);if(!await p.evaluate(e=>e.open))await p.locator(':scope > summary').click();}return t;};
 for(const profile of ['fluency-baseline','responsive-candidate']){
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:true});page.setDefaultTimeout(15000);page.on('pageerror',e=>r.errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});await page.addInitScript(responsivenessPaintProbe);
  try{
   await page.goto(pathToFileURL(profile==='fluency-baseline'?baselinePath:resolve(directory,'mappo-new-world.html')).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
   const click=async id=>{await page.evaluate(id=>window.__responsivenessPaint.arm(id),id);await page.locator('#'+id).click();await page.waitForFunction(()=>window.__responsivenessPaint.current?.done===true);return page.evaluate(()=>{const p=window.__responsivenessPaint.current;return {button:p.id,trusted:p.trusted,eventToCanvasMs:p.canvasAt-p.eventAt,eventToFrameOpportunityMs:p.frameAt-p.eventAt};});};
   for(let sample=0;sample<3;sample++){
    await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));await page.locator('#nw-tool-select').click();if(await page.locator('#nw-all-controls').getAttribute('aria-expanded')!=='true')await page.locator('#nw-all-controls').click();await page.locator('#nw-entity').selectOption(target);await (await reveal(page,'nw-dx')).fill('0');await (await reveal(page,'nw-dy')).fill('1');const unified=await reveal(page,'nw-unified'),adaptive=await reveal(page,'nw-adaptive');if(!await unified.isChecked())await unified.check();if(await adaptive.isChecked())await adaptive.uncheck();
    const before=await page.evaluate(()=>JSON.stringify(window.Mappo.world.getSnapshot().project)),paint={};paint.firstReview=await click('nw-preview');assert(await page.locator('#nw-apply').isEnabled());await page.locator('#nw-cancel').click();assert.equal(await page.evaluate(()=>JSON.stringify(window.Mappo.world.getSnapshot().project)),before);paint.repeatReview=await click('nw-preview');const reviewWork=await page.evaluate(()=>window.Mappo.edit.lastAttempt().work);paint.apply=await click('nw-apply');
    const applied=await page.evaluate(()=>({text:JSON.stringify(window.Mappo.world.getSnapshot().project),work:window.Mappo.edit.lastAttempt().work}));paint.undo=await click('nw-undo');const expectedUndo=JSON.parse(before);expectedUndo.world.allocation=JSON.parse(applied.text).world.allocation;assert.equal(await page.evaluate(()=>JSON.stringify(window.Mappo.world.getSnapshot().project)),JSON.stringify(expectedUndo));paint.redo=await click('nw-redo');assert.equal(await page.evaluate(()=>JSON.stringify(window.Mappo.world.getSnapshot().project)),applied.text);
    const work={review:reviewWork,apply:applied.work};
    const actual=JSON.parse(applied.text).world;assert.equal(actual.entities.filter(e=>e.kind==='building').length,2048);assert.equal(actual.entities.length,8191);
    r.rows.push({profile,sample,status:'passed',buildings:actual.entities.filter(e=>e.kind==='building').length,entities:actual.entities.length,productSha256:hash(applied.text),cancelAtomic:true,undoExact:true,redoExact:true,consumedAllocation:true,paint,work});
   }
  }finally{await page.close();}
 }
 verifyResponsivenessReceipt(r,{...r});await writeFile(resolve(directory,'responsiveness-'+engine+'.json'),JSON.stringify(r,null,2)+'\n');console.log('ROYAL_RESPONSIVENESS_BROWSER '+JSON.stringify(r));return r;
}

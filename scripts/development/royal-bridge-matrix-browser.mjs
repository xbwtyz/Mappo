import {openReplacingCity} from './native-replacement-actions.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {BRIDGE_MATRIX_SPECS,bridgeMatrixFixture,bridgePathMatrixFixture,bridgeMatrixSteps,bridgeTopologySteps,inspectBridgeMatrixState} from './royal-bridge-lifecycle-matrix.mjs';
import {verifyNativePreview} from './native-playable.mjs';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {waters2kCanonicalProject} from './royal-waters-2k-browser.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function bridgeMatrixBrowserCases(){
 const road=BRIDGE_MATRIX_SPECS.filter(s=>s.angle===(s.reverse?37:0)&&s.width===(s.reverse?8:4)).flatMap(spec=>['carrier-cycle','water-cycle','length-cycle','junction-cycle','topology-cycle','overlap-cycle','protected-carrier','protected-water','narrow-deck'].filter(f=>f!=='junction-cycle'||spec.legs>1).map(family=>({spec,family})));
 const path=BRIDGE_MATRIX_SPECS.filter(s=>s.legs===1&&(s.angle===0&&s.width===4||s.angle===37&&s.width===8)).flatMap(spec=>['path-bend-cycle','path-protection'].map(family=>({spec,family})));
 return [...road,...path].map(c=>{const fixture=c.family.startsWith('path-')?bridgePathMatrixFixture(c.spec,{lock:c.family==='path-protection'}):bridgeMatrixFixture(c.spec,{overlap:c.family==='overlap-cycle',lock:c.family.startsWith('protected-')});return {...c,id:c.spec.id+'/'+c.family,fixture,steps:c.family==='topology-cycle'?bridgeTopologySteps(c.spec,fixture):bridgeMatrixSteps(c.spec,fixture)[c.family]};});
}
export function bridgeMatrixBrowserIdentity(){const cases=bridgeMatrixBrowserCases();return {inputSha256:hash(cases.map(c=>({id:c.id,fixture:c.fixture.inputSha256}))),cases:cases.map(c=>({id:c.id,inputSha256:c.fixture.inputSha256,actions:c.steps.filter(s=>!s.refusal).length,refusals:c.steps.filter(s=>s.refusal).length}))};}
export function verifyBridgeMatrixBrowserReceipt(r,m){
 assert.equal(r.version,1);assert.equal(r.kind,'royal-bridge-lifecycle-browser');for(const k of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(r[k],m[k]);assert(['chromium','firefox'].includes(r.engine));assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);const expected=bridgeMatrixBrowserIdentity();assert.equal(r.inputSha256,expected.inputSha256);assert.deepEqual(r.rows.map(c=>c.id),expected.cases.map(c=>c.id));
 for(let k=0;k<r.rows.length;k++){const row=r.rows[k],want=expected.cases[k];assert.equal(row.inputSha256,want.inputSha256);assert.equal(row.proofs.length,want.actions);assert.equal(row.refusals.length,want.refusals);assert.deepEqual(row.proofs.map(x=>x.step),Array.from({length:want.actions},(_,i)=>i));for(const flag of ['preservation','cancel','history','saveOpen'])assert.equal(row[flag],true);for(const p of row.proofs){for(const [stage,limit]of [['review',2000000],['apply',4000000],['independent',6000000]]){assert.equal(p[stage].success,true);assert.equal(p[stage].limit,limit);assert(Number.isSafeInteger(p[stage].spent)&&p[stage].spent>=0&&p[stage].spent<=limit);}}for(const refusal of row.refusals){assert.equal(refusal.success,false);assert.equal(refusal.limit,2000000);assert(Number.isSafeInteger(refusal.spent)&&refusal.spent>=0&&refusal.spent<=2000000);}}
 assert(Number.isFinite(r.elapsedMs)&&r.elapsedMs>0);return true;
}
const logical=p=>{const {allocation,...world}=p.world;return {...p,world};};
export async function qualifyBridgeMatrixBrowser(browser,engine,directory='artifacts/native-preview'){
 const manifest=await verifyNativePreview(directory),identity=bridgeMatrixBrowserIdentity(),cases=bridgeMatrixBrowserCases(),page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),start=performance.now(),r={version:1,kind:'royal-bridge-lifecycle-browser',...manifest,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,inputSha256:identity.inputSha256,offline:true,errors:[],network:[],rows:[]};page.setDefaultTimeout(15000);page.on('pageerror',e=>r.errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});
 const get=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>get('nw-map').boundingBox()),click=async point=>{const p=nwFramePoint(await frame(),point);await page.mouse.click(p.x,p.y);};
 const exitVertices=async()=>{if(await get('nw-vertex-mode').inputValue()!=='off'){await get('nw-map').focus();await page.keyboard.press('v');}};
 const select=async(kind,id)=>{await exitVertices();await get('nw-kind').selectOption(kind);await get('nw-entity').selectOption(id);};
 const prepare=async(c,step,q,ctx)=>{
  if(step.kind==='vertex'){
   await select('accessPath',q.targetId);await get('nw-vertex-mode').selectOption('points');const path=(await snapshot()).project.world.entities.find(e=>e.id===q.targetId);await click(path.geometry.points[1]);await get('nw-vertex-dx').fill(String(q.dx));await get('nw-vertex-dy').fill(String(q.dy));await get('nw-vertex-move').click();return;
  }
  if(step.kind==='road'){
   if(q.operation==='road-split'){await select('road',q.targetId);await get('nw-road-split-distance').fill(String(q.distance));await get('nw-road-split').click();}
   else if(q.operation==='road-merge'){await select('junction',q.targetId);await get('nw-road-merge').click();}
   else if(q.operation==='junction-create'){await exitVertices();await get('nw-junction-x').fill(String(q.x));await get('nw-junction-y').fill(String(q.y));await get('nw-junction-create').click();}
   else{await select('junction',q.sourceId);await get('nw-junction-weld').click();await click((await snapshot()).project.world.entities.find(e=>e.id===q.targetId).geometry.position);}return;
  }
  if(q.operation==='bridge-customize'){await select('bridgeSpan',q.targetId);await get('nw-bridge-simple-width').fill(String(q.deckWidth));await get('nw-bridge-customize').click();return;}
  if(q.operation==='group-translate'){
   await exitVertices();await get('nw-kind').selectOption('road');await get('nw-clear').click();const s=await snapshot(),es=new Map(s.project.world.entities.map(e=>[e.id,e]));for(let k=0;k<q.targetIds.length;k++){const road=es.get(q.targetIds[k]),a=es.get(road.payload.startId).geometry.position,b=es.get(road.payload.endId).geometry.position;if(k)await page.keyboard.down('Shift');await click({x:(a.x+b.x)/2,y:(a.y+b.y)/2});if(k)await page.keyboard.up('Shift');}assert.match(await get('nw-selection-count').textContent(),new RegExp('^'+q.targetIds.length+' selected'));
  }else{const target=(await snapshot()).project.world.entities.find(e=>e.id===q.targetId);await select(target.kind,q.targetId);}
  await get('nw-dx').fill(String(q.dx));await get('nw-dy').fill(String(q.dy));await get('nw-preview').click();
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await get('nw-all-controls').click();
  for(const c of cases){
   await exitVertices();await openReplacingCity(get('nw-open'),{name:'bridge-matrix.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(c.fixture.document))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');await get('nw-fit').click();const row={id:c.id,inputSha256:c.fixture.inputSha256,proofs:[],refusals:[]},ctx={createdJunctionId:null},states=[(await snapshot()).project];r.rows.push(row);
   for(let k=0;k<c.steps.length;k++){
    const step=c.steps[k],q=typeof step.request==='function'?step.request(ctx):step.request,before=await snapshot();await prepare(c,step,q,ctx);assert.deepEqual(await snapshot(),before,'browser Review mutated city');const attempt=await page.evaluate(()=>window.Mappo.edit.lastAttempt());
    if(step.refusal){assert(await get('nw-apply').isDisabled());assert.equal(attempt.work.success,false);row.refusals.push(attempt.work);await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),before);continue;}
    assert(await get('nw-apply').isEnabled(),c.id+' step '+k+': '+await get('nw-status').textContent());await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),before);await prepare(c,step,q,ctx);const review=(await page.evaluate(()=>window.Mappo.edit.lastAttempt())).work;await get('nw-apply').click();const apply=(await page.evaluate(()=>window.Mappo.edit.lastAttempt())).work,after=await snapshot();assert(apply.success,c.id+' apply');
    if(step.kind==='road'){const prior=new Set(before.project.world.entities.map(e=>e.id));ctx.createdJunctionId=after.project.world.entities.find(e=>e.kind==='junction'&&!prior.has(e.id))?.id??ctx.createdJunctionId;}
    inspectBridgeMatrixState(after.project,c.spec,c.fixture,step);const archive=await page.evaluate(nwReadMountedArchive),m=nwCreateStructureMeter();nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify(archive)),m);row.proofs.push({step:k,review,apply,independent:{success:true,limit:6000000,...m.snapshot()}});states.push(after.project);
   }
   await exitVertices();for(let k=states.length-2;k>=0;k--){await get('nw-undo').click();assert.deepEqual(logical((await snapshot()).project),logical(states[k]));}for(let k=1;k<states.length;k++){await get('nw-redo').click();assert.deepEqual(logical((await snapshot()).project),logical(states[k]));}const final=(await snapshot()).project;assert.deepEqual(final,states.at(-1));const download=page.waitForEvent('download');await get('nw-save').click();await openReplacingCity(get('nw-open'),await(await download).path());await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');assert.deepEqual(waters2kCanonicalProject((await snapshot()).project),waters2kCanonicalProject(final));Object.assign(row,{preservation:true,cancel:true,history:true,saveOpen:true});console.log('BRIDGE_MATRIX_BROWSER_CASE '+engine+' '+c.id+' passed');
  }
  r.elapsedMs=performance.now()-start;verifyBridgeMatrixBrowserReceipt(r,{...manifest,...identity,engine,runId:r.runId,attempt:r.attempt});await writeFile(resolve(directory,'bridge-lifecycle-matrix-'+engine+'.json'),JSON.stringify(r,null,2)+'\n');console.log('BRIDGE_MATRIX_BROWSER '+engine+' passed '+Math.round(r.elapsedMs)+'ms');return r;
 }catch(e){await writeFile(resolve(directory,'bridge-lifecycle-matrix-'+engine+'-failed.json'),JSON.stringify({...r,failure:String(e.stack??e)},null,2));await page.screenshot({path:resolve(directory,'bridge-lifecycle-matrix-'+engine+'-failed.png')}).catch(()=>{});throw e;}finally{await page.close();}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const engine=process.argv[2],types=await import('playwright'),browser=await types[engine].launch({headless:true});try{await qualifyBridgeMatrixBrowser(browser,engine);}finally{await browser.close();}}

import {currentProfilesRequested} from './native-push-routing.mjs';
// Detached F budget qualification. No native module, playable artifact or limit changes.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS,twoThousandMountedHtml,twoThousandOperationCases,breakthroughPublicRequest} from './royal-memory-baseline.mjs';
import {coronationFixture,measureCoronationSession} from './royal-coronation.mjs';
import {buildNativePreview} from './native-standalone.mjs';
import {buildInactiveTwoKPreview,runInactivePublicOperation} from './native-inactive-two-k.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex');
export const BUDGET_F_KINDS=Object.freeze(['sparse','mixed-road']);
export async function budgetFBuild(){
 const playable=await buildNativePreview(),html=await twoThousandMountedHtml(playable,{candidateOptions:BREAKTHROUGH_F_OPTIONS}),modules=[];
 await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS,{captureSource:(name,source)=>modules.push({name,sha256:hash(source),bytes:Buffer.byteLength(source)})});
 return {html,identity:{profile:'royal-budget-f-detached',sha256:hash(html),bytes:Buffer.byteLength(html),playableSha256:hash(playable),referenceSha256:hash(await buildInactiveTwoKPreview()),inventorySha256:hash(JSON.stringify(modules))}};
}
export async function budgetFInput(kind,{buildings=2048}={}){
 assert(BUDGET_F_KINDS.includes(kind));
 if(kind==='sparse'){const input=await coronationFixture('sparse',{buildings});return {document:input.document,spec:twoThousandOperationCases(input).find(x=>x.id==='copy-functional'),prefix:0};}
 // Stop immediately before the original nineteenth edit: the same eighteen
 // accepted operations, targets and deltas, not a shorter substitute fixture.
 const stop=new Error('captured exact road-width prefix');let captured=null;
 try{await measureCoronationSession({buildings,beforeStep:(document,spec,step)=>{if(step===19){captured={document:structuredClone(document),spec:structuredClone(spec),prefix:18};throw stop;}}});}catch(error){if(error!==stop)throw error;}
 assert(captured);assert.equal(captured.spec.id,'road-width');assert.equal(captured.spec.request.width,6.5);assert.equal(captured.spec.request.targetId,'e:00000000000000000000000000000002:70');return captured;
}
export function budgetFInputIdentity(input,kind){const entities=input.document.project.world.entities,counts={buildings:entities.filter(e=>e.kind==='building').length,entities:entities.length};return {counts,kind,layout:kind==='sparse'?'sparse':'mixed',id:input.spec.id,inputSha256:hash(JSON.stringify(input.document)),targetId:input.spec.request.targetId??input.spec.request.targetIds[0],prefix:input.prefix};}
export function verifyBudgetFBrowserReceipt(r,m,e){
 assert(BUDGET_F_KINDS.includes(e.kind));assert.equal(e.prefix,e.kind==='mixed-road'?18:0);assert.equal(e.id,e.kind==='sparse'?'copy-functional':'road-width');assert.equal(e.layout,e.kind==='sparse'?'sparse':'mixed');
 assert(/^[a-f0-9]{40}$/.test(m.source));assert(/^[1-9][0-9]*$/.test(m.runId));assert(/^[1-9][0-9]*$/.test(m.attempt));assert(['chromium','firefox'].includes(m.engine));for(const k of ['sha256','playableSha256','referenceSha256','inventorySha256'])assert(/^[a-f0-9]{64}$/.test(m[k]));assert.notEqual(m.sha256,m.referenceSha256);assert.notEqual(m.sha256,m.playableSha256);
 assert.equal(r.version,1);assert.equal(r.profile,'royal-budget-f-detached');for(const k of ['source','runId','attempt','engine'])assert.equal(r[k],m[k]);assert.equal(r.artifactSha256,m.sha256);for(const k of ['playableSha256','referenceSha256','inventorySha256'])assert.equal(r[k],m[k]);assert.equal(r.kind,e.kind);assert.equal(r.status,'passed');assert.equal(r.active,false);assert.equal(r.rectangles,false);assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.rows.length,1);
 assert(/^[a-f0-9]{64}$/.test(e.inputSha256));assert(/^e:[a-f0-9]{32}:[1-9][0-9]*$/.test(e.targetId));const x=r.rows[0];for(const k of ['kind','layout','id','inputSha256','targetId','prefix'])assert.equal(x[k],e[k]);assert.equal(x.status,'passed');if(e.counts!==undefined){assert.equal(e.counts.buildings,e.kind==='mixed-road'?2049:2048);assert(Number.isSafeInteger(e.counts.entities)&&e.counts.entities>=e.counts.buildings&&e.counts.entities<=9216);assert.deepEqual(x.counts,e.counts);}assert.equal(x.buildings,e.counts?.buildings??2048);for(const k of ['cancel','consent','stale','exactReplay','reopened'])assert.equal(x[k],true);assert(Number.isSafeInteger(x.archiveBytes)&&x.archiveBytes>0&&x.archiveBytes<=20971520);
 for(const [k,limit]of [['review',2000000],['apply',4000000]]){assert.equal(x.work[k].success,true);assert.equal(x.work[k].limit,limit);assert(Number.isSafeInteger(x.work[k].spent)&&x.work[k].spent>=0&&x.work[k].spent<=limit);}assert.equal(x.independent.status,'passed');assert.equal(x.independent.work.limit,6000000);assert(Number.isSafeInteger(x.independent.work.spent)&&x.independent.work.spent>=0&&x.independent.work.spent<=6000000);for(const k of ['firstReview','repeatReview','apply','undo','redo','save','reopen'])assert(Number.isFinite(x.times[k])&&x.times[k]>=0);return true;
}
export async function qualifyBudgetFBrowser(browser,engine,dir,kind){
 const {html,identity}=await budgetFBuild(),input=await budgetFInput(kind),meta=budgetFInputIdentity(input,kind),file='budget-f-'+kind+'.html',receiptName='budget-f-'+engine+'-'+kind+'.json';await writeFile(new URL(file,dir),html);
 const page=await browser.newPage({viewport:{width:2560,height:900},offline:true}),errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))network.push(q.url());});
 const receipt={version:1,source:process.env.GITHUB_SHA??null,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,profile:identity.profile,kind,artifactSha256:identity.sha256,referenceSha256:identity.referenceSha256,playableSha256:identity.playableSha256,inventorySha256:identity.inventorySha256,active:false,rectangles:false,rows:[]};
 try{await page.goto(new URL(file,dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));const counts=await page.evaluate(()=>{const es=window.Mappo.world.getSnapshot().project.world.entities;return {buildings:es.filter(e=>e.kind==='building').length,entities:es.length};});assert.deepEqual(counts,meta.counts);const result=await page.evaluate(async({spec,code})=>(0,eval)('('+code+')')(window.Mappo,spec,window.__nwTwoKOriginalDecode),{spec:{...input.spec,publicRequest:breakthroughPublicRequest(input.spec)},code:runInactivePublicOperation.toString()});receipt.rows.push({...result,...meta,buildings:counts.buildings});receipt.status='passed';receipt.offline=true;receipt.errors=errors;receipt.network=network;verifyBudgetFBrowserReceipt(receipt,{...identity,source:receipt.source,runId:receipt.runId,attempt:receipt.attempt,engine},meta);await writeFile(new URL(receiptName,dir),JSON.stringify(receipt,null,2)+'\n');console.log('ROYAL_BUDGET_F_BROWSER '+JSON.stringify(receipt));}finally{await page.close();}
 return receipt;
}
export async function runBudgetFWorker(lane){
 assert(/^coronation-(chromium|firefox)-(sparse|complex)$/.test(lane));assert.equal(process.env.MAPPO_BROWSER_LANE,lane);assert.equal(process.env.GITHUB_EVENT_NAME,'push');assert.equal(process.env.GITHUB_REF_NAME,'feature/new-world-native-foundation');const event=JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8'));assert.equal(event.after,process.env.GITHUB_SHA);assert.equal(event.ref,'refs/heads/feature/new-world-native-foundation');for(const marker of ['[native-inactive-two-k]','[royal-coronation]','[royal-budget-f]'])assert(event.head_commit.message.includes(marker)||currentProfilesRequested());
 const {chromium,firefox}=await import('playwright'),engine=lane.split('-')[1],browser=await({chromium,firefox})[engine].launch({headless:true});try{return await qualifyBudgetFBrowser(browser,engine,new URL('../../artifacts/native-preview/',import.meta.url),lane.endsWith('-sparse')?'sparse':'mixed-road');}finally{await browser.close();}
}

// Q05. Transfer the actual offline Save downloads without re-serializing them.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {lakeVariants,envelopeCases} from './royal-stewardship-rs04-fixtures.mjs';

const build=await verifyNativePreview();
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const {A,B,C}=lakeVariants(),combined=envelopeCases()[7];
const bytes=d=>Buffer.from(JSON.stringify(d));
function comparable(d){
 const {savedAt,...copy}=structuredClone(d);
 assert.equal(new Date(savedAt).toISOString(),savedAt);
 for(const rows of [copy.project.world.entities,copy.project.world.relations]){
  rows.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 }
 return copy;
}
const sessions=[],errors=[];
try{
 for(const engine of [chromium,firefox]){
  const browser=await engine.launch();
  const s={browser,name:engine.name()};sessions.push(s);
  const p=await browser.newPage({viewport:{width:1600,height:950},offline:true,acceptDownloads:true});
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  const get=id=>p.locator('#nw-'+id);
  const open=async buffer=>{
   await get('open').setInputFiles({name:'city.mappo.json',mimeType:'application/json',buffer});
   await p.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
   assert.equal(await get('replace').isVisible(),false);
   return get('status').textContent();
  };
  s.exchange=async(buffer,expected,repair=false)=>{
   await p.reload();
   const status=await open(buffer);
   if(repair)assert.match(status,/Added mappo\.waters\/1 .*in memory/);
   else assert.equal(status,'Native archive opened');
   const waiting=p.waitForEvent('download');await get('save').click();
   const output=await readFile(await(await waiting).path());
   assert.deepEqual(comparable(JSON.parse(output)),comparable(expected));
   return output;
  };
  await p.goto(url);
  await get('generate').click();
  await get('entity').selectOption({label:'building · 49'},{force:true});
  await get('map').focus();await p.keyboard.press('ArrowRight');await get('apply').click();
  const snapshot=()=>p.evaluate(()=>({world:Mappo.world.getSnapshot(),history:Mappo.edit.history()}));
  const before=await snapshot();assert.equal(before.history.undo,1);
  assert.match(await open(bytes(C)),/unsupported/i);
  assert.deepEqual(await snapshot(),before);
  await s.exchange(bytes(A),A);
  console.log(s.name,browser.version(),build.sha256,'A preserved, C refused with edit and history intact');
 }
 for(const from of sessions){
  const to=sessions.find(s=>s!==from);
  for(const [input,expected,repair] of [[B,A,true],[combined,combined,false]]){
   const first=await from.exchange(bytes(input),expected,repair);
   const second=await to.exchange(first,expected);
   const third=await from.exchange(second,expected);
   assert.deepEqual(comparable(JSON.parse(first)),comparable(JSON.parse(third)));
   console.log(from.name,to.name,from.name,'format',input.formatVersion,'passed',first.length,second.length,third.length);
  }
 }
 assert.deepEqual(errors,[]);
}finally{await Promise.all(sessions.map(s=>s.browser.close()));}

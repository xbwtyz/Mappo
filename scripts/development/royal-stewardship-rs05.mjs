// Local RS-05 browser qualification. No test hooks in the shipped HTML.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {nwCaptureCameraFrame,nwFramePoint,nwReadMountedArchive} from './native-browser-helpers.mjs';
import {rs05Illustrated} from './royal-stewardship-rs05-city.mjs';
import {nwEvaluateScatter} from '../../src/native/engine/world-scatter.js';

const build=await verifyNativePreview();
const html=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
const original=JSON.parse(await readFile(new URL('../../tests/fixtures/royal-stewardship/rs05-original.json',import.meta.url)));
const originalRows=nwEvaluateScatter(original.scatter,original.project).instances;
const white=[255,255,255,255],clear=[0,0,0,0];
const bytes=d=>Buffer.from(JSON.stringify(d));
const stable=({savedAt,...document})=>document;
function rss(){
 if(process.platform!=='linux')return null;
 // A coarse browser-process sample. Shared pages may be counted more than once.
 const rows=execFileSync('ps',['-eo','pid=,ppid=,rss='],{encoding:'utf8'}).trim().split('\n').map(l=>l.trim().split(/\s+/).map(Number));
 const parents=new Set([process.pid]);
 let last=0;
 while(last!==parents.size){last=parents.size;for(const [pid,parent] of rows)if(parents.has(parent))parents.add(pid);}
 return rows.reduce((sum,[pid,,kb])=>sum+(parents.has(pid)&&pid!==process.pid?kb:0),0);
}
async function isolated(browser){
 const p=await browser.newPage();
 await p.route('http://rs05.test/**',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path==='/')return r.fulfill({body:'<canvas width="512" height="512"></canvas>',contentType:'text/html'});
  if(!/^\/(engine\/)?[a-z0-9-]+\.js$/.test(path))return r.abort();
  return r.fulfill({path:'src/native'+path,contentType:'text/javascript'});
 });
 await p.goto('http://rs05.test/');
 const samples=await p.evaluate(async({project,i})=>{
  const {nwDrawScatterInstances:draw}=await import('/preview-scatter.js');
  const c=document.querySelector('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
  const def=project.world.entities.find(e=>e.id===i.appearance.definitionId),placement=def.payload.imagePlacement;
  function sample(dx,dy,zoom=20,angle=0,scale=1){
   ctx.clearRect(0,0,512,512);
   const camera={x:i.x+dx,y:i.y+dy,zoom};
   draw(ctx,[{...i,rotationDegrees:angle,scale,radius:8.846*scale}],project,{width:512,height:512,camera});
   const x=angle===90?-10*scale:0,y=angle===90?0:10*scale;
   return [...ctx.getImageData(Math.round(256+(x-dx)*zoom),Math.round(256-(y-dy)*zoom),1,1).data];
  }
  const result=[sample(0,0),sample(0,22),sample(0,0,20,90),sample(-22,0,20,90),sample(0,34,10),sample(0,5.5,80,0,.25),sample(0,88,5,0,4)];
  // A canvas entirely outside the conservative circle must never reach the painter.
  draw({save(){throw Error('Offscreen stamp was painted');}},[i],project,{width:512,height:512,camera:{x:i.x,y:i.y+27,zoom:20}});
  placement.clip=true;result.push(sample(0,0));placement.clip=false;
  const image=project.world.entities.find(e=>e.id===def.payload.imageResourceId).payload.imagery;
  const buf=atob(image.rgba[0]).split('');
  for(let y=0;y<16;y++)for(let x=0;x<16;x++)if(x<3||y<3||x>=13||y>=13)buf[4*(y*16+x)+3]='\0';
  const replacement={...image,rgba:[btoa(buf.join(''))]};
  project.world.entities.find(e=>e.id===def.payload.imageResourceId).payload.imagery=replacement;
  result.push(sample(0,22));
  return result;
 },{project:original.project,i:originalRows[0]});
 const rotated=samples[2];assert.deepEqual(rotated.slice(0,3),white.slice(0,3));assert(rotated[3]>0);
 assert.deepEqual(samples,[white,white,rotated,rotated,white,white,white,clear,clear]);
 await p.close();console.log('Isolated RGBA',JSON.stringify(samples));
}
const city=rs05Illustrated(),transfers=[];
for(const engine of [chromium,firefox]){
 const browser=await engine.launch();
 try{
  console.log(engine.name(),browser.version(),build.sha256);
  await isolated(browser);
  const p=await browser.newPage({offline:true,viewport:{width:1600,height:1000},acceptDownloads:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  const get=id=>p.locator('#nw-'+id);
  const load=async buffer=>{
   await p.reload();
   await get('open').setInputFiles({name:'rs05.mappo.json',mimeType:'application/json',buffer});
   await p.waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
   assert.equal(await get('status').textContent(),'Native archive opened');
  };
  const save=async()=>{
   const waiting=p.waitForEvent('download');await get('save').click();
   return readFile(await(await waiting).path());
  };
  const frame=()=>nwCaptureCameraFrame(()=>p.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>get('map').boundingBox());
  const rows=()=>p.evaluate(()=>Mappo.world.inspectScatter({sourceKey:'forest-west'}).instances);
  const edit=state=>p.evaluate(s=>{
   const r=Mappo.edit.previewScatter({text:JSON.stringify(s),expectedRevision:Mappo.world.getSnapshot().revision});
   Mappo.edit.apply(r.reviewId,[]);
  },state);
  await p.goto(html);
  const first=originalRows[0],legacy=structuredClone(original);
  legacy.workspace.view.camera={x:first.x,y:first.y,zoom:20};
  await load(bytes(legacy));
  const map=get('map'),size=await map.boundingBox();
  const pixel=camera=>map.evaluate((c,{i,camera})=>{
   const x=c.width/2+(i.x-camera.x)*camera.zoom,y=c.height/2-(i.y+10-camera.y)*camera.zoom;
   return [...c.getContext('2d').getImageData(Math.floor(x),Math.floor(y),1,1).data];
  },{i:first,camera});
  assert.deepEqual(await rows(),originalRows);
  assert.deepEqual(await pixel(legacy.workspace.view.camera),white);
  // Move the center just beyond the old culling plane using a real drag.
  const startX=size.x+size.width*.45,startY=size.y+size.height*.18;
  await p.mouse.move(startX,startY);await p.mouse.down({button:'middle'});
  await p.mouse.move(startX,startY+size.height/2+184,{steps:5});await p.mouse.up({button:'middle'});
  await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const moved=await frame();
  assert.equal(moved.camera.zoom,20);
  const edgeDistance=moved.camera.y-first.y-size.height/40;
  assert(edgeDistance>8.846&&edgeDistance<10);
  assert.deepEqual(await pixel(moved.camera),white);
  legacy.workspace.view.camera=moved.camera;
  console.log('Pan past former cutoff',edgeDistance);
  const old=await save();assert.deepEqual(stable(JSON.parse(old)),stable(legacy));
  const blank=structuredClone(original);delete blank.scatter;blank.formatVersion=2;blank.requiredDomains.pop();
  await load(bytes(blank));await edit(original.scatter);
  const fresh=await rows();assert.equal(fresh.length,4);
  const target=fresh[0],state=JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive())).scatter;
  assert.equal(state.sources[0].algorithm,'grid-jitter-2');
  state.sources[0].exclusions.custom.push({kind:'stroke',points:[{x:target.x,y:target.y+10}],radius:.5});
  await edit(state);const masked=await rows();
  assert(!masked.some(i=>i.id===target.id));
  assert(masked.every(i=>Math.hypot(i.x-target.x,i.y-target.y-10)>i.radius+.5));
  await get('undo').click();assert.deepEqual(await rows(),fresh);
  await get('redo').click();assert.deepEqual(await rows(),masked);
  const current=await save();await load(current);assert.deepEqual(await rows(),masked);
  transfers.push({engine:engine===chromium?firefox:chromium,old,current,masked});
  console.log('Mounted white, legacy, fresh, excluded, Undo, Redo and reopen passed',target.id);
  const start=performance.now(),memory=[rss()];
  await load(city.bytes);const opened=performance.now();memory.push(rss());
  const local=await frame();console.log('Local',local.camera);const point=nwFramePoint(local,{x:13,y:12});
  assert.equal(await p.evaluate(q=>document.elementFromPoint(q.x,q.y)?.id,point),'nw-map');
  await p.mouse.click(point.x,point.y);assert.equal(await get('entity').inputValue(),city.roofId);
  await get('fit').click();const fitted=await frame();console.log('Cameras',local.camera,fitted.camera);assert(fitted.camera.zoom<local.camera.zoom);
  await map.hover();await p.mouse.wheel(0,-120);
  await p.waitForTimeout(250);assert((await frame()).camera.zoom>fitted.camera.zoom);
  const downloaded=await save();memory.push(rss());
  const saved=JSON.parse(downloaded),expected=JSON.parse(city.bytes);
  expected.workspace=saved.workspace;assert.deepEqual(stable(saved),stable(expected));
  await load(downloaded);const replay=JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive()));
  assert.deepEqual(stable(replay),stable(saved));memory.push(rss());
  console.log('Q10',JSON.stringify({startupAndOpenMs:Math.round(opened-start),local:local.camera,fitted:fitted.camera,roof:city.roofId,rssKiB:memory}));
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
for(const {engine,old,current,masked} of transfers){
 const browser=await engine.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1600,height:1000}});
  for(const [file,expected] of [[old,originalRows],[current,masked]]){
   await p.goto(html);await p.reload();
   await p.locator('#nw-open').setInputFiles({name:'exchange.json',mimeType:'application/json',buffer:file});
   await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   assert.deepEqual(await p.evaluate(()=>Mappo.world.inspectScatter({sourceKey:'forest-west'}).instances),expected);
   assert.deepEqual(stable(JSON.parse(await p.evaluate(()=>Mappo.world.exportArchive()))),stable(JSON.parse(file)));
  }
  console.log(engine.name(),'legacy and current cross-browser exchange passed');
 }finally{await browser.close();}
}

import {openReplacingCity} from './native-replacement-actions.mjs';
// Royal Playability cumulative visible-input producer. Test-only; hosted receipts
// join the unchanged five-worker qualification gate through exact identities.
// One initial mounted import per session; no reset between accepted edits.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nwPickNativeCandidates} from '../../src/native/preview-inspection.js';
import {nwBoundaryHandleLayout} from '../../src/native/preview-handles.js';
import {nwVertexGuide,nwExteriorGripLayout} from '../../src/native/preview-vertices.js';
import {createHandsOnPage,handsOnRotation,handsOnEdge,handsOnResize} from './royal-hands-on-browser.mjs';
import {nwFramePoint} from './native-browser-helpers.mjs';
import {nwRenderPlan,nwScreenToWorld} from '../../src/native/engine/preview-renderer.js';
import {isDeepStrictEqual} from 'node:util';
import {nwDecodeNativeDocument} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';
import {verifyNativePreview} from './native-playable.mjs';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const byId=(project,id)=>project.world.entities.find(e=>e.id===id);
const counts=project=>({buildings:project.world.entities.filter(e=>e.kind==='building').length,entities:project.world.entities.length,relations:project.world.relations.length});
const unchangedRecords=(before,after,ids)=>{
 const skip=new Set(ids);
 assert.deepEqual(after.world.entities.filter(e=>!skip.has(e.id)),before.world.entities.filter(e=>!skip.has(e.id)));
 assert.deepEqual(after.world.relations,before.world.relations);
};
const sameOldEntities=(before,after)=>{
 const ids=new Set(before.world.entities.map(e=>e.id));
 assert.deepEqual(after.world.entities.filter(e=>ids.has(e.id)),before.world.entities);
};
async function clickArea(h,id,kind,{shift=false,hover=true}={}){
 const before=await h.snapshot(),history=await h.history(),frame=await h.frame();
 const p=nwFramePoint(frame,h.areaPoint(before.project,id));
 await h.unobscured(p);
 // Disable guides during pure picking so a pivot is not mistaken for a hit.
 if(hover){
  await h.page.mouse.move(p.x,p.y);
  await h.page.waitForFunction(kind=>document.getElementById('nw-hover').textContent.startsWith('Hover: '+kind),kind);
  await h.unchanged(before);
 }
 if(shift)await h.page.keyboard.down('Shift');
 try{await h.page.mouse.click(p.x,p.y);}finally{if(shift)await h.page.keyboard.up('Shift');}
 if(!shift)assert.equal(await h.get('nw-entity').inputValue(),id);
 assert.equal(await h.page.evaluate(()=>document.activeElement?.id),'nw-map');
 await h.unchanged(before);assert.deepEqual(await h.history(),history);
 return {id,kind,shift,hover};
}
async function navigate(h,id,kind){
 // Inspector selection is used only for camera placement; actual selection is
 // cleared and re-established via a real canvas click before any edit.
 if(await h.get('nw-vertex-mode').inputValue()!=='off')await h.choose('nw-vertex-mode','off');
 await h.select(id,kind);await h.check('nw-transform-guides',false);await h.click('nw-clear');
 assert.equal(await h.get('nw-selection-count').textContent(),'0 selected');
}
async function canvasPicking(h,id){
 await navigate(h,id,'building');const selected=await clickArea(h,id,'building'),before=await h.snapshot(),history=await h.history(),frame=await h.frame(),plan=nwRenderPlan(before.project);let empty=null;
 for(const fx of [.15,.3,.7,.85])for(const fy of [.2,.4,.6]){const screen={x:fx*frame.rect.width,y:fy*frame.rect.height},world=nwScreenToWorld(screen,frame.camera,frame.rect.width,frame.rect.height);if(!nwPickNativeCandidates(plan,world,frame.camera,'building').length){empty={screen,world};break;}}
 assert(empty,'An independently empty visible building-pick target is required');const p={x:frame.rect.x+empty.screen.x,y:frame.rect.y+empty.screen.y};await h.unobscured(p);await h.page.mouse.click(p.x,p.y);assert.equal(await h.get('nw-selection-count').textContent(),'0 selected');await h.unchanged(before);assert.deepEqual(await h.history(),history);await clickArea(h,id,'building');return {...selected,emptySpaceClears:true,reselected:true,emptyPoint:empty.world};
}
async function verifiedMove(h,id){
 const base=await h.snapshot(),history=await h.history(),old=byId(base.project,id).geometry.transform;
 await h.qDrag(id,{dy:1});await h.click('nw-cancel');await h.unchanged(base);assert.deepEqual(await h.history(),history);
 const point=h.areaPoint(base.project,id);await h.qDrag(id,{dy:1});await h.qDrag(id,{dy:1,point:{x:point.x,y:point.y+1}});const after=await h.apply(),next=byId(after.project,id).geometry.transform;
 assert.equal(next.x,old.x);assert.equal(next.y,old.y+2);
 await h.recovery(base,after);
 return {id,delta:{x:0,y:2},pendingRegrab:true,canceledExactly:true,exactReplay:true};
}
async function groupMove(h){
 const ids=h.input.targets.parcelPair;
 await navigate(h,ids[0],'parcel');
 const base=await h.snapshot(),history=await h.history();
 await clickArea(h,ids[0],'parcel');await clickArea(h,ids[1],'parcel',{shift:true});
 assert.equal(await h.get('nw-selection-count').textContent(),'2 selected');
 await h.qDrag(ids[0],{dy:1});await h.click('nw-cancel');await h.unchanged(base);assert.deepEqual(await h.history(),history);
 await h.qDrag(ids[0],{dy:1});const after=await h.apply(),a=nwRenderPlan(base.project),b=nwRenderPlan(after.project);
 for(const id of ids){
  const old=a.areas.find(e=>e.id===id),next=b.areas.find(e=>e.id===id);
  assert(old&&next);
  assert.deepEqual(next.polygons,old.polygons.map(poly=>({outer:poly.outer.map(p=>({...p,y:p.y+1})),holes:poly.holes.map(r=>r.map(p=>({...p,y:p.y+1})))})));
 }
 unchangedRecords(base.project,after.project,ids);
 await h.recovery(base,after);
 return {ids,delta:{x:0,y:1},canceledExactly:true,exactReplay:true};
}
async function repeatPasteAndRetire(h){
 const source=h.input.targets.parcel;
 await navigate(h,source,'parcel');await clickArea(h,source,'parcel');
 for(let i=0;i<3;i++)await h.click('nw-zoom-out');
 const before=await h.snapshot(),original=byId(before.project,source),anchor=h.areaPoint(before.project,source);
 await h.get('nw-map').focus();await h.page.keyboard.press('Control+c');
 assert.match(await h.get('nw-clipboard-status').textContent(),/1 copied area/);
 const allocated=[];
 for(let i=0;i<2;i++){
  const base=await h.snapshot(),frame=await h.frame(),p=nwFramePoint(frame,{x:anchor.x+30,y:anchor.y+30});
  await h.unobscured(p);
  const paste=async()=>{
   await h.get('nw-map').focus();await h.page.keyboard.press('Control+v');await h.page.mouse.move(p.x,p.y);await h.page.mouse.click(p.x,p.y);
   assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(base);
  };
  const history=await h.history();await paste();await h.click('nw-cancel');await h.unchanged(base);assert.deepEqual(await h.history(),history);
  await paste();const delivered=await h.pointerDelta(),destination=nwScreenToWorld(delivered.end,frame.camera,delivered.end.width,delivered.end.height);
  const pasted=await h.apply(),ids=new Set(base.project.world.entities.map(e=>e.id));
  const copies=pasted.project.world.entities.filter(e=>e.kind==='parcel'&&!ids.has(e.id));
  assert.equal(copies.length,1);const copy=copies[0];assert(!allocated.includes(copy.id));allocated.push(copy.id);
  sameOldEntities(base.project,pasted.project);assert.deepEqual(byId(pasted.project,source),original);
  const a=nwRenderPlan(base.project).areas.find(e=>e.id===source),b=nwRenderPlan(pasted.project).areas.find(e=>e.id===copy.id),dx=destination.x-anchor.x,dy=destination.y-anchor.y;
  assert.deepEqual(b.polygons[0].outer,a.polygons[0].outer.map(p=>({...p,x:p.x+dx,y:p.y+dy})));
  assert.match(await h.get('nw-clipboard-status').textContent(),/reusable/);
  // Rearrange the new copy before deletion; retain exact source and replay.
  await navigate(h,copy.id,'parcel');await clickArea(h,copy.id,'parcel');await h.qDrag(copy.id,{dy:1});const moved=await h.apply();await h.recovery(pasted,moved);assert.deepEqual(byId(moved.project,source),original);
  // Exercise reviewed deletion through visible editor controls, not the API.
  const deleteBase=await h.snapshot();
  await h.click('nw-retire');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(deleteBase);
  const retired=await h.apply();assert(!byId(retired.project,copy.id));assert.deepEqual(retired.project.world.entities,base.project.world.entities);assert.deepEqual(retired.project.world.relations,base.project.world.relations);
  assert.deepEqual(byId(retired.project,source),original);await h.recovery(deleteBase,retired);
  // Restore the same camera framing via visible controls; never reimport.
  await navigate(h,source,'parcel');await clickArea(h,source,'parcel');for(let k=0;k<3;k++)await h.click('nw-zoom-out');
  assert.match(await h.get('nw-clipboard-status').textContent(),/reusable/);
 }
 return {source,allocated,iterations:2,copiesMoved:2,sourcePreserved:true,exactReplay:true};
}
export async function runPlayabilitySession(browser,engine,scene,directory='artifacts/native-preview',mounted=null){
 assert(['chromium','firefox'].includes(engine));assert(['connected','sparse','edited-courtyard'].includes(scene));
 const manifest=await verifyNativePreview(directory),h=mounted??await createHandsOnPage(browser,{directory,scene,engine,packedWitness:true});
 await h.page.evaluate(playabilityProbe);
 const receipt={version:2,kind:'royal-playability',engine,scene,source:manifest.source,sha256:manifest.sha256,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,inputSha256:h.input.inputSha256,initialCounts:h.input.counts,initialImports:1,snapshotWitnessTransport:'gzip lossless field tags with unchanged exact comparator',steps:[],proofs:h.proofs,qualification:false};
 const record=async(id,fn)=>{
  await h.page.evaluate(id=>window.__playabilityTiming.phase=id,id);const start=performance.now(),before=await h.snapshot(),prior=h.proofs.length;
  const result=await fn(),after=await h.snapshot();
  const {id:targetId,...detail}=result;receipt.steps.push({...detail,...(targetId?{targetId}:{}),id,status:'passed',before:digest(before.project),after:digest(after.project),elapsedMs:performance.now()-start,applies:h.proofs.length-prior});
  const retained=await h.retainWitness();Object.assign(receipt.steps.at(-1),{witnessesRetained:retained.retained,witnessStoredBytes:retained.storedBytes??null});console.log('PLAYABILITY_STEP '+engine+' '+scene+' '+id+' passed');
 };
 const out=resolve(directory,'playability-'+engine+'-'+scene+'.json');
 try{
  assert.equal(h.input.counts.buildings,2048);assert.equal(counts((await h.snapshot()).project).buildings,2048);
  const target=scene==='connected'?h.input.targets.building:h.input.targets.farBuilding;
  await record('canvas-select',()=>canvasPicking(h,target));
  await record('move-cancel-commit',()=>verifiedMove(h,target));
  if(scene==='connected'){
   await record('canvas-group-move',()=>groupMove(h));
   await record('repeat-paste-retire',()=>repeatPasteAndRetire(h));
  }
  if(scene!=='sparse'){
   await record('cumulative-transforms',()=>transforms(h));
   await record('pivot-gesture',()=>pivotGesture(h));
   await record('vertex-and-switch',()=>vertexAndSwitch(h));
   await record('visible-insertion',()=>insertLand(h));
  }else await record('living-roads',()=>livingRoad(h));
  await record('extended-rhythm',()=>extendedRhythm(h));
  await record('save-load',()=>saveLoad(h));
  receipt.timing=await h.page.evaluate(()=>window.__playabilityTiming);
  receipt.timingSummary={handler:stats(receipt.timing.rows.map(x=>x.handlerMs)),inputToCanvas:stats(receipt.timing.rows.map(x=>x.canvasMs)),frameIntervals:stats(receipt.timing.frames.map(x=>x.ms))};
  receipt.timingScope='Trusted browser input to synchronous handler/canvas completion and animation-frame opportunity; frame intervals include harness idle. Not compositor or pure engine timing.';
  receipt.status='passed';receipt.offline=true;receipt.errors=h.errors;receipt.network=h.network;receipt.meaningfulActions=receipt.steps.find(s=>s.id==='extended-rhythm').meaningfulActions;
  receipt.finalCounts=counts((await h.snapshot()).project);assert.equal(receipt.finalCounts.buildings,2048);
  assert.deepEqual(h.errors,[]);assert.deepEqual(h.network,[]);
  assert.deepEqual(await verifyNativePreview(directory),manifest);
  verifyPlayabilityReceipt(receipt,receipt,{local:manifest.source===null});await writeFile(out,JSON.stringify(receipt,null,2)+'\n');return receipt;
 }catch(error){
  await writeFile(out.replace(/\.json$/,'-failed.json'),JSON.stringify({...receipt,failure:String(error.stack??error),failedArchive:await h.page.evaluate(()=>window.Mappo.world.exportArchive()).catch(()=>null),errors:h.errors,network:h.network},null,2)+'\n');
  await h.page.screenshot({path:out.replace(/\.json$/,'-failed.png')}).catch(()=>{});
  throw error;
 }finally{await h.close();}
}
// Real delivered input observations. Canvas completion and a later animation-frame
// opportunity are observable; neither claims compositor presentation or pure engine time.
function playabilityProbe(){
 const rows=[],frames=[],pending=new WeakMap();let active=null,last=null;
 const sample=now=>{if(last!==null)frames.push({at:now,ms:now-last});last=now;requestAnimationFrame(sample);};requestAnimationFrame(sample);
 for(const type of ['pointermove','pointerdown','pointerup','click','keydown','change','input'])document.addEventListener(type,e=>{
  if(!e.isTrusted)return;const target=e.target?.id;if(target!=='nw-map'&&!target?.startsWith('nw-'))return;
  const row={phase:window.__playabilityTiming?.phase??null,type,target,key:e.key??null,start:performance.now(),handlerMs:null,canvasMs:null,frameOpportunityMs:null};rows.push(row);pending.set(e,row);active=row;
 },true);
 // Observe after the application's target listeners, not in a capture-phase
 // microtask (browsers can run such microtasks before the target handler).
 for(const type of ['pointermove','pointerdown','pointerup','click','keydown','change','input'])document.addEventListener(type,e=>{const row=pending.get(e);if(!row)return;row.handlerMs=performance.now()-row.start;requestAnimationFrame(()=>requestAnimationFrame(()=>{row.frameOpportunityMs=performance.now()-row.start;}));});
 for(const key of ['clearRect','fillRect','strokeRect','fill','stroke','fillText','drawImage']){const original=CanvasRenderingContext2D.prototype[key];CanvasRenderingContext2D.prototype[key]=function(...args){const result=Reflect.apply(original,this,args);if(active&&this.canvas.id==='nw-map')active.canvasMs=performance.now()-active.start;return result;};}
 window.__playabilityTiming={rows,frames};
}
const stats=values=>{const a=values.filter(Number.isFinite).sort((a,b)=>a-b);return {n:a.length,medianMs:a.length?a[Math.ceil(a.length*.5)-1]:null,p95Ms:a.length?a[Math.ceil(a.length*.95)-1]:null,worstMs:a.length?a.at(-1):null};};
async function fitPoints(h,points){
 for(let i=0;i<20;i++){
  const f=await h.frame(),screen=points.map(p=>nwFramePoint(f,p));
  if(screen.every(p=>p.x>=f.rect.x+30&&p.x<=f.rect.x+f.rect.width-30&&p.y>=f.rect.y+30&&p.y<=f.rect.y+f.rect.height-150))return f;
  await h.click('nw-zoom-out');
 }
 throw Error('Could not frame actual gesture targets through visible zoom controls');
}
async function reviewDrag(h,from,to){
 const base=await h.snapshot();await h.unobscured(from);await h.unobscured(to);await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:5});await h.page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));await h.unchanged(base);await h.page.mouse.up();assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());return h.pointerDelta();
}
async function transforms(h){
 // Retained exact handle oracles, now consecutive in one city. The adapter only
 // changes setup: it forbids reset and selects through the visible canvas.
 let selection=0;const zooms=[];
 const cumulative={...h,reset:async()=>{},select:async(id,kind)=>{await navigate(h,id,kind);await clickArea(h,id,kind);if(selection++%2)await h.click('nw-zoom-out');zooms.push((await h.frame()).camera.zoom);}};
 const rotations=await handsOnRotation(cumulative);
 const edges=await handsOnEdge(cumulative);
 if(h.input.name==='edited-courtyard'){
  // This retained branch performs no API fixture edit; it resizes the actual
  // courtyard consecutively, preserving every hole and independently admitted Apply.
  const sizes=await handsOnResize(cumulative);return {rotations,edges,sizes,zooms};
 }
 return {rotations,edges,zooms};
}
async function pivotGesture(h){
 const id=h.input.targets.parcel;await navigate(h,id,'parcel');await clickArea(h,id,'parcel');await h.check('nw-transform-guides',true);
 const base=await h.snapshot(),history=await h.history(),f=await h.frame(),plan=nwRenderPlan(base.project),layout=nwExteriorGripLayout(nwBoundaryHandleLayout(plan,[id],f.camera,f.rect.width,f.rect.height,null,0),nwVertexGuide(plan,id),f.camera,f.rect.width,f.rect.height),pivot=layout.handles.find(x=>x.kind==='pivot');assert(pivot);
 const from={x:f.rect.x+pivot.x,y:f.rect.y+pivot.y},to={x:from.x+15,y:from.y+10};await h.unobscured(from);await h.unobscured(to);await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:5});await h.page.mouse.up();assert.equal(await h.get('nw-pivot-mode').inputValue(),'custom');await h.unchanged(base);assert.deepEqual(await h.history(),history);await h.get('nw-map').focus();await h.page.keyboard.press('p');assert.equal(await h.get('nw-pivot-mode').inputValue(),'center');await h.unchanged(base);return {id,customPivot:true,centerReset:true,acceptedUnchanged:true};
}
async function vertexAndSwitch(h){
 const id=h.input.targets.parcel;await navigate(h,id,'parcel');await clickArea(h,id,'parcel');
 const initial=await h.snapshot(),target=nwVertexGuide(nwRenderPlan(initial.project),id).points.find(p=>p.editable).point,snap={x:target.x-1,y:target.y};
 await h.choose('nw-land-operation','create');for(const [field,value]of [['nw-land-minx',snap.x],['nw-land-maxx',snap.x+2],['nw-land-miny',snap.y],['nw-land-maxy',snap.y+2]])await h.fill(field,value);await h.click('nw-land-preview');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const helper=await h.apply();sameOldEntities(initial.project,helper.project);await h.recovery(initial,helper);
 await navigate(h,id,'parcel');await clickArea(h,id,'parcel');await h.choose('nw-geometry-snap','points');await h.fill('nw-snap-radius',.25);await h.fill('nw-snap-pixel-cap',0);await h.choose('nw-vertex-mode','points');
 const base=await h.snapshot(),camera=(await h.frame()).camera,plan=nwRenderPlan(base.project),guide=nwVertexGuide(plan,id),vertex=guide.points.find(p=>p.editable),f=await h.frame(),from=nwFramePoint(f,vertex.point),to={x:from.x-.9*f.camera.zoom,y:from.y};
 await reviewDrag(h,from,to);await h.click('nw-cancel');await h.unchanged(base);const delivered=await reviewDrag(h,from,to),dx=-1,dy=0,after=await h.apply(),old=plan.areas.find(a=>a.id===id),next=nwRenderPlan(after.project).areas.find(a=>a.id===id);
 const index=vertex.address.vertexIndex;assert.deepEqual(next.polygons[0].outer,old.polygons[0].outer.map((p,i)=>i===index?{...p,x:p.x+dx,y:p.y+dy}:p));assert.deepEqual((await h.frame()).camera,camera);await h.recovery(base,after);
 await h.choose('nw-vertex-mode','points');const other=h.input.targets.parcelPair[1];await clickArea(h,other,'parcel',{hover:false});assert.equal(await h.get('nw-vertex-mode').inputValue(),'off');return {id,other,delivered,exactReplay:true,cameraPreserved:true,snap,geometrySnap:true};
}
async function insertLand(h){
 const source=h.input.targets.parcel;await navigate(h,source,'parcel');await clickArea(h,source,'parcel');for(let i=0;i<4;i++)await h.click('nw-zoom-out');
 const base=await h.snapshot(),anchor=h.areaPoint(base.project,source),destination={x:anchor.x+45,y:anchor.y+45},f=await fitPoints(h,[destination]),p=nwFramePoint(f,destination);await h.unobscured(p);await h.page.mouse.click(p.x,p.y,{button:'right'});await h.click('nw-context-insert');await h.click('nw-context-insert-parcel');await h.fill('nw-insert-width',4);await h.fill('nw-insert-depth',4);await h.page.mouse.move(p.x,p.y);await h.page.mouse.click(p.x,p.y);assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(base);
 const after=await h.apply(),old=new Set(base.project.world.entities.map(e=>e.id)),added=after.project.world.entities.filter(e=>!old.has(e.id));assert.equal(added.filter(e=>e.kind==='parcel').length,1);sameOldEntities(base.project,after.project);await h.recovery(base,after);return {id:added.find(e=>e.kind==='parcel').id,sourcePreserved:true,visibleInsertion:true};
}
async function livingRoad(h){
 // Navigate with the existing inspector, then perform construction and edits
 // with visible controls. Free space is beyond this fixture's first parcel.
 await navigate(h,h.input.targets.parcel,'parcel');for(let i=0;i<10;i++)await h.click('nw-zoom-out');
 const base=await h.snapshot(),priorHistory=await h.history(),anchor=h.areaPoint(base.project,h.input.targets.parcel),points=[{x:anchor.x+80,y:anchor.y+80},{x:anchor.x+100,y:anchor.y+80},{x:anchor.x+120,y:anchor.y+80}];await fitPoints(h,points);
 const start=async()=>{const first=nwFramePoint(await h.frame(),points[0]);await h.unobscured(first);await h.page.mouse.click(first.x,first.y,{button:'right'});await h.click('nw-context-start-road');};
 await h.fill('nw-road-width',0);await start();assert.match(await h.get('nw-status').textContent(),/Choose a positive road width/);assert(await h.get('nw-apply').isDisabled());await h.unchanged(base);assert.deepEqual(await h.history(),priorHistory);
 await h.fill('nw-road-width',6);await start();for(const point of points.slice(1)){const p=nwFramePoint(await h.frame(),point);await h.unobscured(p);await h.page.mouse.click(p.x,p.y);}await h.get('nw-map').focus();await h.page.keyboard.press('e');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(base);
 const created=await h.apply(),old=new Set(base.project.world.entities.map(e=>e.id)),roads=created.project.world.entities.filter(e=>e.kind==='road'&&!old.has(e.id));assert.equal(roads.length,2);sameOldEntities(base.project,created.project);await h.recovery(base,created);
 const road=roads[0];await h.select(road.id,'road');await h.fill('nw-road-interior',`${anchor.x+90}, ${anchor.y+81}`);const bendBase=await h.snapshot();await h.click('nw-road-reshape');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const bent=await h.apply();assert.equal(byId(bent.project,road.id).geometry.interior.length,1);await h.recovery(bendBase,bent);
 await h.select(road.payload.startId,'junction');const jointBase=await h.snapshot(),joint=byId(jointBase.project,road.payload.startId).geometry.position;await h.qDrag(road.payload.startId,{dy:1,point:joint});const moved=await h.apply();assert.equal(byId(moved.project,road.payload.startId).geometry.position.y,joint.y+1);await h.recovery(jointBase,moved);
 // Split the straight second segment, with a fresh actual mounted frame.
 const second=roads[1];await h.select(second.id,'road');const splitBase=await h.snapshot(),plan=nwRenderPlan(splitBase.project).roads.find(e=>e.id===second.id),a=plan.points[0],b=plan.points.at(-1),p=nwFramePoint(await h.frame(),{x:(a.x+b.x)/2,y:(a.y+b.y)/2});await h.unobscured(p);await h.page.mouse.click(p.x,p.y,{button:'right'});await h.click('nw-context-split-road-context');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const split=await h.apply();assert.equal(counts(split.project).entities,counts(splitBase.project).entities+2);await h.recovery(splitBase,split);
 // Explicitly weld the new split junction back onto the existing middle
 // junction only if that would not collapse a road; use the outer endpoint
 // to the other road's distant endpoint instead.
 const source=road.payload.startId,destination=second.payload.endId;await h.select(source,'junction');for(let i=0;i<3;i++)await h.click('nw-zoom-out');const weldBase=await h.snapshot(),dest=byId(weldBase.project,destination).geometry.position,q=nwFramePoint(await h.frame(),dest);await h.click('nw-junction-weld');await h.unobscured(q);await h.page.mouse.click(q.x,q.y);assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const welded=await h.apply();assert(!byId(welded.project,source));await h.recovery(weldBase,welded);
 // A serving road is edited in the SAME session, retaining all original IDs
 // and access contracts through independent original-law admission.
 await h.select(h.input.targets.road,'road');const servingBase=await h.snapshot(),serving=byId(servingBase.project,h.input.targets.road);await h.fill('nw-road-edit-width',serving.payload.width+.1);await h.click('nw-road-width-preview');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const served=await h.apply();assert.equal(byId(served.project,serving.id).payload.width,serving.payload.width+.1);await h.recovery(servingBase,served);
 return {roads:roads.map(e=>e.id),source,destination,serving:serving.id,visibleConstruction:true,rejectionRecovered:true,exactReplay:true};
}
async function extendedRhythm(h){
 const rows=[],states=[];for(let i=0;i<12;i++){
  const id=h.input.targets.building;await navigate(h,id,'building');await clickArea(h,id,'building');const before=await h.snapshot(),history=await h.history(),dy=i%2?-1:1;const beforeLabel=i?states.at(-1).afterLabel:'rhythm-before-0',afterLabel='rhythm-after-'+i;if(!i)await h.witness.capture(beforeLabel);
  await h.qDrag(id,{dy});await h.click('nw-cancel');await h.unchanged(before);assert.deepEqual(await h.history(),history);await h.qDrag(id,{dy});const after=await h.apply();assert.equal(byId(after.project,id).geometry.transform.y,byId(before.project,id).geometry.transform.y+dy);await h.recovery(before,after);await h.witness.capture(afterLabel);states.push({beforeLabel,afterLabel});await h.retainWitness(states.flatMap(s=>[s.beforeLabel,s.afterLabel]));rows.push({id,dy,actions:['select','drag-preview','cancel','drag-preview','apply','undo','redo']});
  console.log('PLAYABILITY_RHYTHM '+h.engine+' '+h.input.name+' '+(i+1)+'/12');
 }
 const allocationLabel=states.at(-1).afterLabel;
 for(const state of [...states].reverse()){await h.click('nw-undo');assert.equal((await h.witness.project(state.beforeLabel,allocationLabel)).exact,true);}
 for(const state of states){await h.click('nw-redo');assert.equal((await h.witness.project(state.afterLabel,allocationLabel)).exact,true);}
 const meaningfulActions=rows.reduce((n,r)=>n+r.actions.length,0)+states.length*2;assert(meaningfulActions>=100);
 return {cycles:rows,meaningfulActions,extendedUndo:states.length,extendedRedo:states.length};
}
async function saveLoad(h){
 const before=await h.snapshot(),downloadPromise=h.page.waitForEvent('download');await h.click('nw-save');const download=await downloadPromise,path=await download.path();assert(path);await openReplacingCity(h.get('nw-open'),path);await h.page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
 const after=await h.freshSnapshot();
 // The existing format sorts five record rosters. Compare every field
 // exactly after ONLY those specified sorts; geometry arrays stay ordered.
 const canonical=project=>{const p=structuredClone(project),w=p.world,sort=(rows,key)=>rows.sort((a,b)=>key(a)<key(b)?-1:key(a)>key(b)?1:0);sort(w.entities,e=>e.id);sort(w.relations,e=>e.id);sort(w.allocation.namespaces,e=>e.namespace);sort(w.policies.rules,e=>[e.targetId,e.actor,e.action].join('|'));sort(w.policies.locks,e=>e.targetId+'|'+e.aspect);return p;};
 assert(isDeepStrictEqual(canonical(before.project),canonical(after.project)),'Save/Open changed exact canonical native project fields');
 const admissions=[];for(const project of [before.project,after.project]){const m=nwCreateStructureMeter();withUnitedAdmissionGrid(m,()=>nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify({...h.input.document,project})),m));admissions.push({limit:6000000,...m.snapshot()});}
 assert.equal((await h.history()).undo,0);assert.equal((await h.history()).redo,0);return {downloaded:true,visibleOpen:true,exactCanonicalProject:true,admissions};
}
export const PLAYABILITY_SCENES=Object.freeze(['connected','sparse','edited-courtyard']);
export function verifyPlayabilityReceipt(r,m,{local=false}={}){
 assert.equal(r.version,2);assert.equal(r.kind,'royal-playability');for(const key of ['source','sha256','engine','scene','runId','attempt','inputSha256'])assert.equal(r[key],m[key]);if(local)assert.equal(r.source,null);else assert(/^[a-f0-9]{40}$/.test(r.source));assert(/^[a-f0-9]{64}$/.test(r.sha256));assert(/^[a-f0-9]{64}$/.test(r.inputSha256));assert(['chromium','firefox'].includes(r.engine));assert(PLAYABILITY_SCENES.includes(r.scene));if(local){assert.equal(r.runId,null);assert.equal(r.attempt,null);}else assert(/^[1-9][0-9]*$/.test(r.runId)&&/^[1-9][0-9]*$/.test(r.attempt));assert.equal(r.status,'passed');assert.equal(r.qualification,false);assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.initialImports,1);assert.equal(r.initialCounts.buildings,2048);assert.equal(r.finalCounts.buildings,2048);
 const steps=['canvas-select','move-cancel-commit',...(r.scene==='connected'?['canvas-group-move','repeat-paste-retire']:[]),...(r.scene==='sparse'?['living-roads']:['cumulative-transforms','pivot-gesture','vertex-and-switch','visible-insertion']),'extended-rhythm','save-load'];assert.deepEqual(r.steps.map(x=>x.id),steps);
 const applyCounts={'canvas-select':0,'move-cancel-commit':1,'canvas-group-move':1,'repeat-paste-retire':6,'cumulative-transforms':r.scene==='connected'?4:6,'pivot-gesture':0,'vertex-and-switch':2,'visible-insertion':1,'living-roads':6,'extended-rhythm':12,'save-load':0};
 for(const s of r.steps){assert.equal(s.applies,applyCounts[s.id]);assert.equal(s.status,'passed');assert(/^[a-f0-9]{64}$/.test(s.before)&&/^[a-f0-9]{64}$/.test(s.after));assert(Number.isFinite(s.elapsedMs)&&s.elapsedMs>=0);assert(Number.isSafeInteger(s.applies)&&s.applies>=0);}
 assert(r.steps[0].emptySpaceClears&&r.steps[0].reselected);assert.equal(r.steps[1].pendingRegrab,true);if(r.scene==='sparse')assert.equal(r.steps.find(s=>s.id==='living-roads').rejectionRecovered,true);
 const expected=r.scene==='connected'?27:r.scene==='sparse'?19:22;assert.equal(r.proofs.length,expected);assert.equal(r.steps.reduce((n,s)=>n+s.applies,0),expected);
 for(const p of r.proofs){for(const [key,limit]of [['review',2000000],['apply',4000000]]){assert.equal(p[key].success,true);assert.equal(p[key].limit,limit);assert(Number.isSafeInteger(p[key].spent)&&p[key].spent>=0&&p[key].spent<=limit);}assert.equal(p.independent.status,'passed');assert.equal(p.independent.limit,6000000);assert(Number.isSafeInteger(p.independent.spent)&&p.independent.spent<=6000000);}
 const rhythm=r.steps.find(s=>s.id==='extended-rhythm');assert.equal(rhythm.cycles.length,12);assert.equal(rhythm.extendedUndo,12);assert.equal(rhythm.extendedRedo,12);assert.equal(rhythm.meaningfulActions,108);assert.equal(r.meaningfulActions,108);for(const c of rhythm.cycles)assert.deepEqual(c.actions,['select','drag-preview','cancel','drag-preview','apply','undo','redo']);const load=r.steps.at(-1);assert(load.downloaded&&load.visibleOpen&&load.exactCanonicalProject);
 assert(r.timing.rows.length>100);assert(r.timing.rows.filter(x=>Number.isFinite(x.canvasMs)).length>=100);assert(r.timing.rows.filter(x=>Number.isFinite(x.handlerMs)).length>=100);assert(r.timing.frames.length>=10);assert.deepEqual(r.timingSummary,{handler:stats(r.timing.rows.map(x=>x.handlerMs)),inputToCanvas:stats(r.timing.rows.map(x=>x.canvasMs)),frameIntervals:stats(r.timing.frames.map(x=>x.ms))});for(const row of r.timing.rows){if(row.handlerMs!==null)assert(Number.isFinite(row.handlerMs)&&row.handlerMs>=0);if(row.canvasMs!==null)assert(Number.isFinite(row.canvasMs)&&row.canvasMs>=0);}return true;
}
export function verifyPlayabilityWorkers(receipts,manifest,identity,inputs){
 assert.equal(receipts.length,6);assert.deepEqual(receipts.map(r=>r.engine+':'+r.scene).sort(),['chromium','firefox'].flatMap(e=>PLAYABILITY_SCENES.map(s=>e+':'+s)).sort());
 for(const r of receipts)verifyPlayabilityReceipt(r,{...identity,sha256:manifest.sha256,engine:r.engine,scene:r.scene,inputSha256:inputs[r.scene]});return true;
}
export async function runPlayabilityScenes(browserType,engine,scenes,directory,{companion=null}={}){
 // Complete each offline mount before starting competing CPU-heavy evidence.
 // A pending navigation must not spend its unchanged15s timeout behind fixture
 // reconstruction. Each session still owns an independent browser/input state.
 const prepared=[];
 try{
  for(const scene of scenes){const browser=await browserType.launch({headless:true}),slot={browser,scene};prepared.push(slot);slot.mounted=await createHandsOnPage(browser,{directory,scene,engine,packedWitness:true});console.log('PLAYABILITY_MOUNT '+engine+' '+scene+' ready');}
  const work=prepared.map(s=>runPlayabilitySession(s.browser,engine,s.scene,directory,s.mounted));
  if(companion)work.push(companion());
  const results=await Promise.allSettled(work);for(const result of results)if(result.status==='rejected')throw result.reason;
  const receipts=results.slice(0,prepared.length).map(r=>r.value);return companion?{receipts,companion:results.at(-1).value}:receipts;
 }finally{for(const slot of prepared)await slot.browser.close();}
}
export async function measurePlayabilityEngine(){
 const {handsOnScene}=await import('./royal-hands-on-scenes.mjs'),{nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js'),rows=[];
 for(const scene of ['connected','sparse','edited-courtyard']){
  const input=await handsOnScene(scene);let n=750000;const host=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});host.open(new TextEncoder().encode(JSON.stringify(input.document)));
  for(let sample=0;sample<12;sample++){
   const start=performance.now(),review=host.previewCoordinated({targetId:input.targets.building,dx:0,dy:sample%2?-1:1,allowClearance:false}),reviewMs=performance.now()-start,t=performance.now();host.applyMove(review,review.effects.map(e=>e.id));const applyMs=performance.now()-t,u=performance.now();host.undo();const undoMs=performance.now()-u,r=performance.now();host.redo();const redoMs=performance.now()-r,work=host.attemptWork();assert(work.review.success&&work.apply.success);rows.push({scene,sample,reviewMs,applyMs,undoMs,redoMs,work});console.log('PLAYABILITY_ENGINE '+scene+' '+sample+' '+JSON.stringify({reviewMs,applyMs,undoMs,redoMs}));
  }
 }
 const summary=Object.fromEntries(['reviewMs','applyMs','undoMs','redoMs'].map(k=>[k,stats(rows.map(x=>x[k]))]));return {scope:'Synchronous Node engine execution, separate from mounted browser input and harness; twelve successive edits per admitted2K scene; no performance guarantee or baseline speedup claim',rows,summary};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [engine,scene]=process.argv.slice(2);assert(['chromium','firefox'].includes(engine));assert(['connected','sparse','edited-courtyard'].includes(scene));
 const {chromium,firefox}=await import('playwright'),browser=await ({chromium,firefox})[engine].launch({headless:true});
 try{await mkdir('artifacts/native-preview',{recursive:true});await runPlayabilitySession(browser,engine,scene);}finally{await browser.close();}
}

export {vertexAndSwitch,insertLand,pivotGesture,saveLoad,repeatPasteAndRetire,canvasPicking,verifiedMove};

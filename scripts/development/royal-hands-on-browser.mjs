// Actual mouse/keyboard evidence, scoped to the approved Hands-On batch.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFile,mkdir} from 'node:fs/promises';
import {handsOnScene} from './royal-hands-on-scenes.mjs';
import {verifyNativePreview} from './native-playable.mjs';
import {withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';
import {nwDecodeNativeDocument} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint,nwInstallSnapshotWitness} from './native-browser-helpers.mjs';
import {nwRenderPlan,nwScreenToWorld} from '../../src/native/engine/preview-renderer.js';
import {nwBoundaryHandleLayout,nwAxisScaleGrip,nwSampleAxisScale,nwSampleAreaHandle} from '../../src/native/preview-handles.js';
import {nwVertexGuide,nwExteriorGripLayout,nwBoundarySide,nwBoundaryDisplacement,nwBoundaryIntent,nwBoundaryCorner,nwCornerIntent} from '../../src/native/preview-vertices.js';
import {nwFrontageGuide} from '../../src/native/preview-frontage.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
const wrappedAngle=x=>((x+180)%360+360)%360-180;
const stable=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export async function createHandsOnPage(browser,{directory='artifacts/native-preview',scene='connected',engine='chromium',width=1600,packedWitness=false}={}){
 const input=await handsOnScene(scene),page=await browser.newPage({viewport:{width,height:900},offline:true}),errors=[],network=[];page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))network.push(q.url());});await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await page.waitForFunction(()=>window.Mappo&&document.getElementById('nw-status').textContent==='Native city generated');
 const get=id=>page.locator('#'+id),reveal=async id=>{const t=get(id),ps=t.locator('xpath=ancestor::details');for(let i=0;i<await ps.count();i++){const p=ps.nth(i);if(!await p.evaluate(e=>e.open))await p.locator(':scope > summary').click();}return t;},click=async id=>(await reveal(id)).click(),fill=async(id,value)=>(await reveal(id)).fill(String(value)),check=async(id,value)=>{const t=await reveal(id);if(await t.isChecked()!==value)await t.setChecked(value);},choose=async(id,value)=>(await reveal(id)).selectOption(value);
 let witness,cache=null,sequence=0;const labels=new WeakMap();
 const snapshot=async()=>{if(cache)return cache;const label='hands-on-'+(++sequence),s=await witness.capture(label,true);labels.set(s,label);return cache=s;};
 const unchanged=async base=>{assert(labels.has(base));assert.equal((await witness.unchanged(labels.get(base))).exact,true);};
 const readArchive=()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),frame=()=>nwCaptureCameraFrame(readArchive,()=>get('nw-map').boundingBox()),history=()=>page.evaluate(()=>window.Mappo.edit.history());
 const reset=async()=>{cache=null;await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.document));await click('nw-tool-select');if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await click('nw-all-controls');await check('nw-auto-commit-gesture',false);await check('nw-live-snap',true);await fill('nw-grid-step',1);await choose('nw-geometry-snap','off');await choose('nw-drag-axis','free');await check('nw-unified',true);await check('nw-adaptive',false);await check('nw-reconstruct',false);};
 await reset();witness=await nwInstallSnapshotWitness(page,{packed:packedWitness});
 await page.evaluate(()=>{const canvas=document.getElementById('nw-map'),point=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top,width:r.width,height:r.height};};canvas.addEventListener('pointerdown',e=>{window.__handsOnPointer={start:point(e),end:null};},true);canvas.addEventListener('pointerup',e=>{if(window.__handsOnPointer)window.__handsOnPointer.end=point(e);},true);});
 const pointerDelta=()=>page.evaluate(()=>{const p=window.__handsOnPointer;if(!p?.start||!p.end)throw Error('Missing actual pointer endpoints');return {start:p.start,end:p.end,dx:p.end.x-p.start.x,dy:p.end.y-p.start.y};});
 const select=async(id,kind='auto')=>{await click('nw-tool-select');await choose('nw-kind',kind);await choose('nw-entity',id);await click('nw-focus-selection');await click('nw-zoom-out');await click('nw-zoom-out');};
 const areaPoint=(project,id)=>{const a=nwRenderPlan(project).areas.find(a=>a.id===id);assert(a);const ring=a.polygons[0].outer;return {x:ring.reduce((n,p)=>n+p.x,0)/ring.length,y:ring.reduce((n,p)=>n+p.y,0)/ring.length};};
 const unobscured=async p=>assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='nw-map',p),'Gesture point must be on visible canvas');
 const qDrag=async(id,{dx=0,dy=1,point=null}={})=>{const before=await snapshot(),f=await frame(),p=nwFramePoint(f,point??areaPoint(before.project,id)),to={x:p.x+dx*f.camera.zoom,y:p.y-dy*f.camera.zoom};await unobscured(p);await unobscured(to);await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));assert(await get('nw-apply').isDisabled());await unchanged(before);await page.mouse.up();await page.keyboard.up('q');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await unchanged(before);return {before,frame:f,from:p,to};};
 const proofs=[];
 const apply=async()=>{
  const review=await page.evaluate(()=>window.Mappo.edit.lastAttempt());assert.equal(review.stage,'review');assert(review.success&&review.work?.success);assert.equal(review.work.limit,2000000);
  await get('nw-map').focus();const started=performance.now();await page.keyboard.press('e');const applyMs=performance.now()-started;assert(await get('nw-apply').isDisabled());cache=null;const after=await snapshot(),applied=await page.evaluate(()=>window.Mappo.edit.lastAttempt());assert.equal(applied.stage,'apply');assert(applied.success&&applied.work?.success);assert.equal(applied.work.limit,4000000);
  const m=nwCreateStructureMeter(),decoded=withUnitedAdmissionGrid(m,()=>nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify({...input.document,project:after.project})),m));assert.equal(stable(decoded.document.project),stable(after.project));proofs.push({review:review.work,apply:applied.work,applyMs,independent:{status:'passed',limit:6000000,...m.snapshot()}});return after;
 };
 const recovery=async(before,after)=>{
  assert(labels.has(before)&&labels.has(after));await click('nw-undo');assert.equal((await witness.project(labels.get(before),labels.get(after))).exact,true);await click('nw-redo');assert.equal((await witness.project(labels.get(after))).exact,true);
  const label='hands-on-'+(++sequence),current=await witness.capture(label);cache={...after,revision:current.revision};labels.set(cache,label);
 };
 return {page,input,engine,errors,network,get,reveal,click,fill,check,choose,readArchive,frame,snapshot,history,reset,select,areaPoint,unobscured,qDrag,apply,recovery,witness,unchanged,pointerDelta,proofs,async freshSnapshot(){cache=null;return snapshot();},async retainWitness(keep=[]){const current=await snapshot();return witness.retain([...new Set([...keep,labels.get(current)])]);},async close(){assert.deepEqual(errors,[]);assert.deepEqual(network,[]);await page.close();}};
}
export async function handsOnMovement(h){
 const rows=[];
 for(const [label,id]of [['near',h.input.targets.building],['far',h.input.targets.farBuilding]]){
  await h.reset();await h.select(id,'building');const base=await h.snapshot(),old=base.project.world.entities.find(e=>e.id===id).geometry.transform,prior=await h.history();await h.qDrag(id,{dy:1});await h.click('nw-cancel');await h.unchanged(base);assert.deepEqual(await h.history(),prior);
  await h.qDrag(id,{dy:1});const after=await h.apply(),next=after.project.world.entities.find(e=>e.id===id).geometry.transform;assert.equal(next.x,old.x);assert.equal(next.y,old.y+1);await h.recovery(base,after);rows.push({id:label,status:'passed',liveAtomic:true,cancelAtomic:true,dy:1,exactReplay:true});console.log('HANDS_ON_PROGRESS '+h.engine+' movement-'+label+' passed');
 }
 return rows;
}

export async function handsOnRevisedMove(h){
 await h.reset();const id=h.input.targets.building;await h.select(id,'building');const base=await h.snapshot(),point=h.areaPoint(base.project,id),old=base.project.world.entities.find(e=>e.id===id).geometry.transform;
 await h.qDrag(id,{dy:1});await h.qDrag(id,{dy:1,point:{x:point.x,y:point.y+1}});const after=await h.apply(),next=after.project.world.entities.find(e=>e.id===id).geometry.transform;assert.equal(next.x,old.x);assert.equal(next.y,old.y+2);await h.recovery(base,after);console.log('HANDS_ON_PROGRESS '+h.engine+' revised-grab passed');return {id:'revised-grab',status:'passed',dy:2,liveAtomic:true,exactReplay:true};
}
export async function handsOnGroups(h){
 const rows=[];
 for(const kind of ['group','region','settlement']){
  await h.reset();const ids=kind==='group'?h.input.targets.parcelPair:[h.input.targets[kind]],id=ids[0];await h.select(id,kind==='group'?'parcel':kind);const base=await h.snapshot();
  if(kind==='group'){
   const f=await h.frame(),p=nwFramePoint(f,h.areaPoint(base.project,ids[1]));await h.unobscured(p);await h.page.keyboard.down('Shift');await h.page.mouse.click(p.x,p.y);await h.page.keyboard.up('Shift');assert.equal(await h.get('nw-selection-count').textContent(),'2 selected');
  }
  const plan=nwRenderPlan(base.project),priorAreas=new Map(ids.map(id=>[id,plan.areas.find(a=>a.id===id)]));await h.qDrag(id,{dy:1});await h.click('nw-cancel');await h.unchanged(base);await h.qDrag(id,{dy:1});const after=await h.apply(),next=nwRenderPlan(after.project);
  for(const id of ids){const a=priorAreas.get(id),b=next.areas.find(a=>a.id===id);assert.equal(b.polygons.length,a.polygons.length);for(let i=0;i<a.polygons.length;i++)for(let j=0;j<a.polygons[i].outer.length;j++){assert.equal(b.polygons[i].outer[j].x,a.polygons[i].outer[j].x);assert.equal(b.polygons[i].outer[j].y,a.polygons[i].outer[j].y+1);}}
  assert.deepEqual(after.project.world.entities.filter(e=>!ids.includes(e.id)),base.project.world.entities.filter(e=>!ids.includes(e.id)));assert.deepEqual(after.project.world.relations,base.project.world.relations);await h.recovery(base,after);rows.push({id:kind,status:'passed',roots:ids.length,dy:1,membersPreserved:true,exactReplay:true});console.log('HANDS_ON_PROGRESS '+h.engine+' '+kind+'-drag passed');
 }
 return rows;
}

export async function handsOnRotation(h){
 const rows=[],id=h.input.targets.parcel;
 for(const angle of [90,180,-90]){
  await h.reset();await h.select(id,'parcel');await h.check('nw-transform-guides',true);await h.choose('nw-angle-snap','off');const base=await h.snapshot(),f=await h.frame(),plan=nwRenderPlan(base.project),layout=nwExteriorGripLayout(nwBoundaryHandleLayout(plan,[id],f.camera,f.rect.width,f.rect.height,null,0),nwVertexGuide(plan,id),f.camera,f.rect.width,f.rect.height),center=layout.handles.find(x=>x.kind==='pivot'),grip=layout.handles.find(x=>x.kind==='rotate');assert(grip);
  const v={x:grip.x-center.x,y:grip.y-center.y},theta=angle*Math.PI/180,from={x:f.rect.x+grip.x,y:f.rect.y+grip.y},to={x:f.rect.x+center.x+Math.cos(theta)*v.x+Math.sin(theta)*v.y,y:f.rect.y+center.y-Math.sin(theta)*v.x+Math.cos(theta)*v.y};await h.unobscured(from);await h.unobscured(to);
  const drag=async()=>{await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:6});await h.page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));await h.unchanged(base);await h.page.mouse.up();assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());const delta=await h.pointerDelta(),expected=nwSampleAreaHandle('rotate',center,delta.start,delta.end);assert(expected);assert.equal(wrappedAngle(Number(await h.get('nw-angle').inputValue())),wrappedAngle(expected.angleDegrees));};
  await drag();await h.click('nw-cancel');await h.unchanged(base);await drag();const sampledAngle=Number(await h.get('nw-angle').inputValue()),after=await h.apply();assert.notEqual(stable(after.project),stable(base.project));assert.deepEqual(after.project.world.entities.find(e=>e.id===id).geometry,await expectedRoot(h,base,{operation:'rotate',targetIds:[id],angleDegrees:sampledAngle},id));await h.recovery(base,after);rows.push({angle,sampledAngle,status:'passed',liveAtomic:true,cancelAtomic:true,exactReplay:true});console.log('HANDS_ON_PROGRESS '+h.engine+' rotation-'+angle+' passed');
 }
 return rows;
}

async function expectedRoot(h,base,request,id){
 let n=170000;const host=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});host.open(new TextEncoder().encode(JSON.stringify({...h.input.document,project:base.project})));const r=request.operation==='scale'?host.previewScale(request):request.operation==='rotate'?host.previewRotation(request):host.previewVertex(request),a=host.applyMove(r,r.effects.map(e=>e.id));return a.document.project.world.entities.find(e=>e.id===id).geometry;
}
export async function handsOnResize(h){
 const rows=[],id=h.input.targets.building,courtyard=h.input.name==='edited-courtyard';
 for(const type of ['side','corner']){
  await h.reset();if(!courtyard)await h.page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'rotate',targetIds:[id],angleDegrees:30});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},id);await h.select(id,'building');await h.check('nw-transform-guides',true);const base=await h.snapshot(),entity=base.project.world.entities.find(e=>e.id===id),f=await h.frame(),plan=nwRenderPlan(base.project),guide=nwVertexGuide(plan,id),angle=entity.geometry.transform.rotation,layout=nwExteriorGripLayout(nwBoundaryHandleLayout(plan,[id],f.camera,f.rect.width,f.rect.height,null,angle),guide,f.camera,f.rect.width,f.rect.height,courtyard),grip=layout.handles.find(x=>x.kind==='scale'&&(type==='side'?x.edge==='e':x.corner==='ne'));assert(grip,'Reachable '+type+' grip required');
  let toLocal,request;const fromLocal={x:grip.x,y:grip.y};
  if(courtyard){const axis=nwAxisScaleGrip(layout,grip,f.camera,f.rect.width,f.rect.height,false);assert(axis);toLocal={x:axis.center.x+(grip.x-axis.center.x)*1.1,y:axis.center.y+(grip.y-axis.center.y)*1.1};const sample=nwSampleAxisScale(axis,fromLocal,toLocal);request={operation:'scale',mode:'resize',targetIds:[id],...sample,pivot:axis.pivot,...(axis.localFrame?{axisSpace:'local'}:{})};}
  else{
   const c=Math.cos(angle),s=Math.sin(angle),dx=type==='side'?.5*c:.5*(c-s),dy=type==='side'?.5*s:.5*(s+c);toLocal={x:grip.x+dx*f.camera.zoom,y:grip.y-dy*f.camera.zoom};const raw={dx:Math.round(dx*1000)/1000,dy:Math.round(dy*1000)/1000},frontage=nwFrontageGuide({document:{project:base.project},plan},id)?.current;
   if(type==='side'){const side=nwBoundarySide(guide,'e',angle),delta=nwBoundaryDisplacement(side,raw.dx,raw.dy);request=nwBoundaryIntent(entity,side,delta.dx,delta.dy,frontage);}else request=nwCornerIntent(entity,nwBoundaryCorner(guide,'ne',angle),raw.dx,raw.dy,frontage);
  }
  await mkdir('artifacts/royal-hands-on',{recursive:true});await writeFile('artifacts/royal-hands-on/resize-'+h.input.name+'-'+type+'-intent.json',JSON.stringify({scene:h.input.name,type,id,request},null,2));const from={x:f.rect.x+grip.x,y:f.rect.y+grip.y},to={x:f.rect.x+toLocal.x,y:f.rect.y+toLocal.y};await h.unobscured(from);await h.unobscured(to);
  const drag=async()=>{await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:6});await h.page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));await h.unchanged(base);await h.page.mouse.up();assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());};
  await drag();await h.click('nw-cancel');await h.unchanged(base);await drag();const delta=await h.pointerDelta();
  if(courtyard){const axis=nwAxisScaleGrip(layout,grip,f.camera,f.rect.width,f.rect.height,false),sample=nwSampleAxisScale(axis,delta.start,delta.end);request={operation:'scale',mode:'resize',targetIds:[id],...sample,pivot:axis.pivot,...(axis.localFrame?{axisSpace:'local'}:{})};}
  else{const raw={dx:Math.round(delta.dx/f.camera.zoom*1000)/1000,dy:Math.round(-delta.dy/f.camera.zoom*1000)/1000},frontage=nwFrontageGuide({document:{project:base.project},plan},id)?.current;if(type==='side'){const side=nwBoundarySide(guide,'e',angle),sample=nwBoundaryDisplacement(side,raw.dx,raw.dy);request=nwBoundaryIntent(entity,side,sample.dx,sample.dy,frontage);}else request=nwCornerIntent(entity,nwBoundaryCorner(guide,'ne',angle),raw.dx,raw.dy,frontage);}
  const after=await h.apply(),next=after.project.world.entities.find(e=>e.id===id).geometry,expected=await expectedRoot(h,base,request,id);assert.deepEqual(next,expected);assert.equal(next.polygons.reduce((n,p)=>n+p.holes.length,0),entity.geometry.polygons.reduce((n,p)=>n+p.holes.length,0));await h.recovery(base,after);rows.push({id:(courtyard?'courtyard':'rotated')+'-'+type,status:'passed',intent:request,liveAtomic:true,cancelAtomic:true,holesPreserved:true,exactReplay:true});console.log('HANDS_ON_PROGRESS '+h.engine+' '+rows.at(-1).id+' passed');
 }
 return rows;
}

export async function handsOnVertices(h){
 await h.reset();await h.page.evaluate(()=>{const a=window.Mappo,r=a.edit.preview({operation:'land-create',minX:0,minY:0,maxX:1,maxY:2});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));});const id=h.input.targets.parcel;await h.select(id,'parcel');await h.choose('nw-geometry-snap','points');await h.fill('nw-snap-radius',.25);await h.fill('nw-snap-pixel-cap',0);await h.get('nw-map').focus();await h.page.keyboard.press('v');assert.equal(await h.get('nw-vertex-mode').inputValue(),'points');const base=await h.snapshot(),plan=nwRenderPlan(base.project),guide=nwVertexGuide(plan,id),vertex=guide.points.find(p=>p.editable),f=await h.frame(),from=nwFramePoint(f,vertex.point),to={x:from.x-f.camera.zoom,y:from.y};await h.unobscured(from);await h.unobscured(to);
 const drag=async()=>{await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:5});await h.page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));await h.unchanged(base);await h.page.mouse.up();assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());};
 await drag();await h.click('nw-cancel');await h.unchanged(base);await drag();const after=await h.apply(),next=nwRenderPlan(after.project).areas.find(a=>a.id===id),old=plan.areas.find(a=>a.id===id);assert.equal(next.polygons[0].outer[0].x,old.polygons[0].outer[0].x-1);assert.equal(next.polygons[0].outer[0].y,old.polygons[0].outer[0].y);assert.deepEqual(next.polygons[0].outer.slice(1),old.polygons[0].outer.slice(1));await h.recovery(base,after);
 if(await h.get('nw-vertex-mode').inputValue()==='off'){await h.get('nw-map').focus();await h.page.keyboard.press('v');}const other=h.input.targets.parcelPair[1],fresh=await h.frame(),p=nwFramePoint(fresh,h.areaPoint(after.project,other));await h.unobscured(p);await h.page.mouse.click(p.x,p.y);assert.equal(await h.get('nw-entity').inputValue(),other);assert.equal(await h.get('nw-vertex-mode').inputValue(),'off');await h.unchanged(await h.snapshot());console.log('HANDS_ON_PROGRESS '+h.engine+' vertex-snap-and-switch passed');return {id:'vertex-snap-and-switch',status:'passed',dx:-1,unchangedOtherVertices:true,liveAtomic:true,cancelAtomic:true,geometrySnap:true,automaticObjectSwitch:true,exactReplay:true};
}

async function addHandsOnRoad(h,{bend=false,weld=false}={}){
 await h.reset();
 return h.page.evaluate(({bend,weld})=>{
  const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);return a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},old=new Set(a.world.getSnapshot().project.world.entities.map(e=>e.id));
  commit({operation:'road-draw',nodes:[{x:50000,y:50000},{x:50040,y:50000}],width:6});const added=a.world.getSnapshot().project.world.entities.filter(e=>!old.has(e.id)),road=added.find(e=>e.kind==='road');
  if(bend)commit({operation:'road-reshape',targetId:road.id,interior:[{x:50020,y:50000}]});let destination=null;
  if(weld){const prior=new Set(a.world.getSnapshot().project.world.entities.map(e=>e.id));commit({operation:'junction-create',x:50050,y:50000});destination=a.world.getSnapshot().project.world.entities.find(e=>!prior.has(e.id)).id;}
  return {road:road.id,start:road.payload.startId,end:road.payload.endId,destination};
 },{bend,weld});
}
async function reviewMouseDrag(h,from,to,base){
 await h.unobscured(from);await h.unobscured(to);await h.page.mouse.move(from.x,from.y);await h.page.mouse.down();await h.page.mouse.move(to.x,to.y,{steps:5});await h.page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));await h.unchanged(base);assert(await h.get('nw-apply').isDisabled());await h.page.mouse.up();assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());
}
export async function handsOnRoads(h){
 const rows=[];
 for(const step of ['junction','bend','split','weld']){
  const ids=await addHandsOnRoad(h,{bend:step==='bend',weld:step==='weld'}),id=step==='junction'?ids.start:step==='weld'?ids.end:ids.road;await h.select(id,step==='junction'||step==='weld'?'junction':'road');const base=await h.snapshot();let expectedBend=null;
  if(step==='junction'){
   await h.qDrag(id,{dy:1,point:{x:50000,y:50000}});await h.click('nw-cancel');await h.unchanged(base);await h.qDrag(id,{dy:1,point:{x:50000,y:50000}});
  }else if(step==='bend'){
   await h.get('nw-map').focus();await h.page.keyboard.press('v');assert.equal(await h.get('nw-vertex-mode').inputValue(),'points');const f=await h.frame(),from=nwFramePoint(f,{x:50020,y:50000}),to=nwFramePoint(f,{x:50020,y:50001});await reviewMouseDrag(h,from,to,base);await h.click('nw-cancel');await reviewMouseDrag(h,from,to,base);const delta=await h.pointerDelta();expectedBend={x:50020+Math.round(delta.dx/f.camera.zoom*1000)/1000,y:50000+Math.round(-delta.dy/f.camera.zoom*1000)/1000,z:0};
  }else if(step==='split'){
   const f=await h.frame(),p=nwFramePoint(f,{x:50020,y:50000}),review=async()=>{await h.unobscured(p);await h.page.mouse.click(p.x,p.y,{button:'right'});await h.click('nw-context-split-road-context');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());};await review();await h.click('nw-cancel');await h.unchanged(base);await review();
  }else{
   const f=await h.frame(),p=nwFramePoint(f,{x:50050,y:50000}),review=async()=>{await h.click('nw-junction-weld');await h.unobscured(p);await h.page.mouse.click(p.x,p.y);assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());};await review();await h.click('nw-cancel');await h.unchanged(base);await review();
  }
  const after=await h.apply(),world=after.project.world;
  if(step==='junction')assert.deepEqual(world.entities.find(e=>e.id===ids.start).geometry.position,{x:50000,y:50001,z:0});
  if(step==='bend')assert.deepEqual(world.entities.find(e=>e.id===ids.road).geometry.interior,[expectedBend]);
  if(step==='split'){assert.equal(world.entities.filter(e=>e.kind==='road').length,base.project.world.entities.filter(e=>e.kind==='road').length+1);assert.equal(world.entities.filter(e=>e.kind==='junction').length,base.project.world.entities.filter(e=>e.kind==='junction').length+1);}
  if(step==='weld'){assert(!world.entities.some(e=>e.id===ids.end));assert.equal(world.entities.find(e=>e.id===ids.road).payload.endId,ids.destination);}
  await h.recovery(base,after);rows.push({id:step,status:'passed',cancelAtomic:true,exactReplay:true});console.log('HANDS_ON_PROGRESS '+h.engine+' road-'+step+' passed');
 }
 return rows;
}
export async function handsOnPaste(h){
 await h.reset();const source=h.input.targets.parcel;await h.select(source,'parcel');for(let i=0;i<3;i++)await h.click('nw-zoom-out');const base=await h.snapshot(),f=await h.frame(),anchor=h.areaPoint(base.project,source),p=nwFramePoint(f,{x:anchor.x+30,y:anchor.y+30});await h.unobscured(p);await h.get('nw-map').focus();await h.page.keyboard.press('Control+c');assert.match(await h.get('nw-clipboard-status').textContent(),/1 copied area/);
 const paste=async()=>{await h.get('nw-map').focus();await h.page.keyboard.press('Control+v');await h.page.mouse.move(p.x,p.y);await h.page.mouse.click(p.x,p.y);assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(base);};await paste();await h.click('nw-cancel');await paste();const delivered=await h.pointerDelta(),destination=nwScreenToWorld(delivered.end,f.camera,delivered.end.width,delivered.end.height),translation={dx:destination.x-anchor.x,dy:destination.y-anchor.y},pasted=await h.apply(),old=new Set(base.project.world.entities.map(e=>e.id)),copy=pasted.project.world.entities.find(e=>e.kind==='parcel'&&!old.has(e.id));assert(copy);const priorArea=nwRenderPlan(base.project).areas.find(a=>a.id===source),copyArea=nwRenderPlan(pasted.project).areas.find(a=>a.id===copy.id);assert.deepEqual(copyArea.polygons[0].outer,priorArea.polygons[0].outer.map(p=>({...p,x:p.x+translation.dx,y:p.y+translation.dy})));assert.deepEqual(pasted.project.world.entities.find(e=>e.id===source),base.project.world.entities.find(e=>e.id===source));assert.match(await h.get('nw-clipboard-status').textContent(),/reusable/);await h.recovery(base,pasted);
 await h.select(copy.id,'parcel');await h.qDrag(copy.id,{dy:1});const moved=await h.apply();await h.recovery(pasted,moved);
 await h.check('nw-transform-guides',true);await h.choose('nw-angle-snap','off');const fresh=await h.frame(),plan=nwRenderPlan(moved.project),layout=nwExteriorGripLayout(nwBoundaryHandleLayout(plan,[copy.id],fresh.camera,fresh.rect.width,fresh.rect.height,null,0),nwVertexGuide(plan,copy.id),fresh.camera,fresh.rect.width,fresh.rect.height),pivot=layout.handles.find(x=>x.kind==='pivot'),grip=layout.handles.find(x=>x.kind==='rotate'),v={x:grip.x-pivot.x,y:grip.y-pivot.y},from={x:fresh.rect.x+grip.x,y:fresh.rect.y+grip.y},to={x:fresh.rect.x+pivot.x+v.y,y:fresh.rect.y+pivot.y-v.x};await reviewMouseDrag(h,from,to,await h.snapshot());const rotationDelta=await h.pointerDelta(),sample=nwSampleAreaHandle('rotate',pivot,rotationDelta.start,rotationDelta.end),sampled=Number(await h.get('nw-angle').inputValue());assert(sample);assert.equal(wrappedAngle(sampled),wrappedAngle(sample.angleDegrees));const rotated=await h.apply();assert.deepEqual(rotated.project.world.entities.find(e=>e.id===copy.id).geometry,await expectedRoot(h,moved,{operation:'rotate',targetIds:[copy.id],angleDegrees:sampled},copy.id));await h.recovery(moved,rotated);assert.deepEqual(rotated.project.world.entities.find(e=>e.id===source),base.project.world.entities.find(e=>e.id===source));console.log('HANDS_ON_PROGRESS '+h.engine+' mouse-paste-move-rotate passed');return {id:'mouse-paste-move-rotate',status:'passed',newIdentity:true,sourcePreserved:true,clipboardReusable:true,cancelAtomic:true,destination,exactReplay:true};
}

export async function handsOnEdge(h){
 await h.reset();const id=h.input.targets.parcel;await h.select(id,'parcel');await h.choose('nw-vertex-mode','edges');const base=await h.snapshot(),plan=nwRenderPlan(base.project),guide=nwVertexGuide(plan,id),edge=guide.edges.at(-1),f=await h.frame(),from=nwFramePoint(f,{x:(edge.a.x+edge.b.x)/2,y:(edge.a.y+edge.b.y)/2}),to={x:from.x-f.camera.zoom,y:from.y};await reviewMouseDrag(h,from,to,base);await h.click('nw-cancel');await reviewMouseDrag(h,from,to,base);const delta=await h.pointerDelta(),dx=Math.round(delta.dx/f.camera.zoom*1000)/1000,dy=Math.round(-delta.dy/f.camera.zoom*1000)/1000,after=await h.apply(),next=nwRenderPlan(after.project).areas.find(a=>a.id===id),old=plan.areas.find(a=>a.id===id);for(let i=0;i<old.polygons[0].outer.length;i++){const p=old.polygons[0].outer[i],q=next.polygons[0].outer[i];assert.equal(q.x,p.x+(i===0||i===3?dx:0));assert.equal(q.y,p.y+(i===0||i===3?dy:0));}await h.recovery(base,after);console.log('HANDS_ON_PROGRESS '+h.engine+' edge-drag passed');return {id:'edge-drag',status:'passed',millimetrePrecision:true,correctEndpointUnion:true,cancelAtomic:true,exactReplay:true};
}
export async function handsOnRotationRevision(h){
 await h.reset();const id=h.input.targets.parcel;await h.select(id,'parcel');await h.check('nw-transform-guides',true);await h.choose('nw-angle-snap','off');const base=await h.snapshot(),f=await h.frame(),layoutFor=project=>{const plan=nwRenderPlan(project);return nwExteriorGripLayout(nwBoundaryHandleLayout(plan,[id],f.camera,f.rect.width,f.rect.height,null,0),nwVertexGuide(plan,id),f.camera,f.rect.width,f.rect.height);},layout=layoutFor(base.project),pivot=layout.handles.find(x=>x.kind==='pivot'),grip=layout.handles.find(x=>x.kind==='rotate'),v={x:grip.x-pivot.x,y:grip.y-pivot.y},from={x:f.rect.x+grip.x,y:f.rect.y+grip.y},to={x:f.rect.x+pivot.x+v.y,y:f.rect.y+pivot.y-v.x};await reviewMouseDrag(h,from,to,base);const firstDelta=await h.pointerDelta(),first=nwSampleAreaHandle('rotate',pivot,firstDelta.start,firstDelta.end);assert(first);assert.equal(Number(await h.get('nw-angle').inputValue()),first.angleDegrees);
 let n=170000;const host=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});host.open(new TextEncoder().encode(JSON.stringify({...h.input.document,project:base.project})));let r=host.previewRotation({operation:'rotate',targetIds:[id],angleDegrees:first.angleDegrees});const proposal=host.applyMove(r,r.effects.map(e=>e.id)).document.project,visible=layoutFor(proposal).handles.find(x=>x.kind==='rotate'),start={x:f.rect.x+visible.x,y:f.rect.y+visible.y},end={x:start.x+20,y:start.y+10},sampleHint=nwSampleAreaHandle('rotate',pivot,grip,{x:grip.x+20,y:grip.y+10});assert(sampleHint&&sampleHint.angleDegrees!==0);await reviewMouseDrag(h,start,end,base);const secondDelta=await h.pointerDelta(),sample=nwSampleAreaHandle('rotate',pivot,{x:secondDelta.start.x+grip.x-visible.x,y:secondDelta.start.y+grip.y-visible.y},{x:secondDelta.end.x+grip.x-visible.x,y:secondDelta.end.y+grip.y-visible.y});assert(sample);assert.equal(Number(await h.get('nw-angle').inputValue()),sample.angleDegrees);host.open(new TextEncoder().encode(JSON.stringify({...h.input.document,project:base.project})));r=host.previewRotation({operation:'rotate',targetIds:[id],angleDegrees:sample.angleDegrees});const expected=host.applyMove(r,r.effects.map(e=>e.id)).document.project.world.entities.find(e=>e.id===id).geometry,after=await h.apply();assert.deepEqual(after.project.world.entities.find(e=>e.id===id).geometry,expected);await h.recovery(base,after);console.log('HANDS_ON_PROGRESS '+h.engine+' rotation-pending-revision passed');return {id:'rotation-pending-revision',status:'passed',liveAtomic:true,visibleHandle:true,sampledAngle:sample.angleDegrees,exactReplay:true};
}

export const HANDS_ON_TASKS=Object.freeze([
 {scene:'connected',task:'handsOnMovement',rows:2,applies:2},
 {scene:'connected',task:'handsOnRevisedMove',rows:1,applies:1},
 {scene:'connected',task:'handsOnGroups',rows:3,applies:3},
 {scene:'connected',task:'handsOnRotation',rows:3,applies:3},
 {scene:'connected',task:'handsOnRotationRevision',rows:1,applies:1},
 {scene:'connected',task:'handsOnResize',rows:2,applies:2},
 {scene:'connected',task:'handsOnVertices',rows:1,applies:1},
 {scene:'connected',task:'handsOnEdge',rows:1,applies:1},
 {scene:'connected',task:'handsOnRoads',rows:4,applies:4},
 {scene:'connected',task:'handsOnPaste',rows:1,applies:3},
 {scene:'sparse',task:'handsOnMovement',rows:2,applies:2},
 {scene:'edited-courtyard',task:'handsOnResize',rows:2,applies:2}
].map(Object.freeze));
const handsOnFunctions={handsOnMovement,handsOnRevisedMove,handsOnGroups,handsOnRotation,handsOnRotationRevision,handsOnResize,handsOnVertices,handsOnEdge,handsOnRoads,handsOnPaste};
export function verifyHandsOnReceipt(r,m){
 assert.equal(r.version,1);assert.equal(r.part,m.part);const specs=handsOnTasks(r.part);for(const key of ['source','runId','attempt','engine','sha256'])assert.equal(r[key],m[key]);assert(/^[a-f0-9]{40}$/.test(r.source));assert(/^[a-f0-9]{64}$/.test(r.sha256));assert(['chromium','firefox'].includes(r.engine));assert(/^[1-9][0-9]*$/.test(r.runId)&&/^[1-9][0-9]*$/.test(r.attempt));assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.equal(r.trials.length,specs.length);
 for(const [i,t]of r.trials.entries()){
  const spec=specs[i];assert.equal(t.scene,spec.scene);assert.equal(t.task,spec.task);assert.equal(t.inputSha256,m.inputs[spec.scene]);assert(/^[a-f0-9]{64}$/.test(t.inputSha256));assert.equal(t.buildings,2048);assert.equal(t.rows.length,spec.rows);assert.equal(t.proofs.length,spec.applies);assert(Number.isFinite(t.elapsedMs)&&t.elapsedMs>=0);
  for(const row of t.rows){assert.equal(row.status,'passed');assert.equal(row.exactReplay,true);}
  for(const proof of t.proofs){for(const [stage,limit]of [['review',2000000],['apply',4000000]]){const w=proof[stage];assert.equal(w.success,true);assert.equal(w.limit,limit);assert(Number.isSafeInteger(w.spent)&&w.spent>0&&w.spent<=limit);}assert.equal(proof.independent.status,'passed');assert.equal(proof.independent.limit,6000000);assert(Number.isSafeInteger(proof.independent.spent)&&proof.independent.spent>0&&proof.independent.spent<=6000000);assert(Number.isFinite(proof.applyMs)&&proof.applyMs>=0);}
 }
 return true;
}
export async function handsOnInputIdentity(){const entries=await Promise.all(['connected','sparse','edited-courtyard'].map(async name=>[name,(await handsOnScene(name)).inputSha256]));return Object.fromEntries(entries);}
export async function qualifyHandsOnBrowser(browser,engine,directory='artifacts/native-preview',{local=false,part='all'}={}){
 const manifest=await verifyNativePreview(directory),r={version:1,part,source:manifest.source,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,sha256:manifest.sha256,offline:true,errors:[],network:[],trials:[]},inputs={};let h=null;
 try{
  for(const spec of handsOnTasks(part)){
   if(h?.input.name!==spec.scene){if(h){r.errors.push(...h.errors);r.network.push(...h.network);await h.close();}h=await createHandsOnPage(browser,{directory,scene:spec.scene,engine});inputs[spec.scene]=h.input.inputSha256;}
   const started=performance.now(),prior=h.proofs.length,out=await handsOnFunctions[spec.task](h);r.trials.push({scene:spec.scene,task:spec.task,inputSha256:h.input.inputSha256,buildings:h.input.counts.buildings,rows:Array.isArray(out)?out:[out],proofs:h.proofs.slice(prior),elapsedMs:performance.now()-started});console.log('HANDS_ON_TASK_COMPLETE '+engine+' '+spec.scene+' '+spec.task+' '+Math.round(r.trials.at(-1).elapsedMs)+'ms');
  }
  r.errors.push(...h.errors);r.network.push(...h.network);if(!local)verifyHandsOnReceipt(r,{source:manifest.source,runId:process.env.GITHUB_RUN_ID,attempt:process.env.GITHUB_RUN_ATTEMPT,engine,sha256:manifest.sha256,inputs,part});await writeFile(resolve(directory,'hands-on-'+engine+'-'+part+'.json'),JSON.stringify(r,null,2)+'\n');assert.deepEqual(await verifyNativePreview(directory),manifest);console.log('HANDS_ON_COMPLETE '+engine+' '+JSON.stringify(r.trials.map(t=>({scene:t.scene,task:t.task,ms:t.elapsedMs}))));return r;
 }catch(error){await writeFile(resolve(directory,'hands-on-'+engine+'-'+part+'-failed.json'),JSON.stringify({...r,failure:String(error.message)},null,2)+'\n');if(h)await h.page.screenshot({path:resolve(directory,'hands-on-'+engine+'-'+part+'-failed.png')});throw error;}finally{if(h)await h.close();}
}

export function handsOnTasks(part){assert(['all','direct','editing'].includes(part));return HANDS_ON_TASKS.filter((_,i)=>part==='all'||(part==='direct'?i<4:i>=4));}
export function verifyHandsOnWorkers(workers,manifest,identity,inputs){
 assert.deepEqual(workers.map(w=>w.engine+':'+w.part).sort(),['chromium:direct','chromium:editing','firefox:direct','firefox:editing']);
 for(const r of workers)verifyHandsOnReceipt(r,{...identity,sha256:manifest.sha256,engine:r.engine,part:r.part,inputs});return true;
}

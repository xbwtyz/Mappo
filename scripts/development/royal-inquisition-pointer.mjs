// Physical mounted editor investigation. Render handles locate hit targets;
// expected transforms come from mouse coordinates, not the editor's intent.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nwRenderPlan} from '../../src/native/preview-renderer.js';
import {nwAreaHandleLayout,nwBoundaryHandleLayout} from '../../src/native/preview-handles.js';
import {nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {verifyRequestedGeometry} from './royal-inquisition-witness.mjs';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {pointerTrials,pointerMutation} from './royal-inquisition-pointer-plan.mjs';
const rounded=p=>({x:Math.round(p.x),y:Math.round(p.y)});
const round=(n,d)=>Math.round(n*d)/d||0;
const getEntity=(s,id)=>s.project.world.entities.find(e=>e.id===id);
const sameProject=(a,b)=>assert.deepEqual(nwCanonicalWorldBytes(a.project),nwCanonicalWorldBytes(b.project));
const centerOf=e=>{
 const g=e.geometry,p=g.polygons[0].outer,t=g.transform;
 const pts=p.map(p=>t?{x:t.x+p.x*Math.cos(t.rotation)-p.y*Math.sin(t.rotation),y:t.y+p.x*Math.sin(t.rotation)+p.y*Math.cos(t.rotation)}:p);
 return {x:(Math.min(...pts.map(p=>p.x))+Math.max(...pts.map(p=>p.x)))/2,y:(Math.min(...pts.map(p=>p.y))+Math.max(...pts.map(p=>p.y)))/2};
};
export async function runPointer({page,row,get,snapshot,ids,rng}){
 row.pointer=[];row.pointerSensitivity=null;
 const frame=()=>nwCaptureCameraFrame(async()=>{
  const event=page.waitForEvent('download');await get('nw-save').click();
  return JSON.parse((await readFile(await (await event).path())).toString('utf8'));
 },()=>get('nw-map').boundingBox());
 const focus=async(id,kind)=>{
  await get('nw-tool-select').click();
  await get('nw-kind').selectOption(kind);await get('nw-entity').selectOption(id);
  const admin=get('nw-administration'),wasOpen=await admin.evaluate(e=>e.open);
  if(!wasOpen)await admin.locator(':scope > summary').click();
  await get('nw-focus-selection').click();
  if(!wasOpen)await admin.locator(':scope > summary').click();
  await get('nw-zoom-out').click();await get('nw-zoom-out').click();
 };
 await get('nw-auto-commit-gesture').uncheck(); // retain explicit review semantics in this manual-Apply witness
 await focus(ids.building,'building');
 await get('nw-transform-guides').check();
 await get('nw-unified').check();
 if(await get('nw-adaptive').isEnabled())await get('nw-adaptive').uncheck();
 await get('nw-live-snap').uncheck();await get('nw-geometry-snap').selectOption('off');
 await get('nw-angle-snap').selectOption('off');await get('nw-drag-axis').selectOption('free');
 await get('nw-scale-space').selectOption('world');await get('nw-pivot-mode').selectOption('center');
 const hit=async p=>assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',p),'Pointer target obscured '+JSON.stringify(p));
 const drag=async(from,to,before,entry,{move=false,cancelLive=false,drop=false}={})=>{
  await hit(from);await hit(to);
  entry.samples??=[];entry.samples.push({from,to,move,cancelLive,drop});
  await get('nw-map').focus();if(move)await page.keyboard.down('q');
  let down=false;
  try{
   await page.mouse.move(from.x,from.y);await page.mouse.down();down=true;
   await page.mouse.move(to.x,to.y,{steps:5+rng(4)});
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);
   assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),before);
   if(cancelLive)await page.keyboard.press('Escape');
   if(drop)await page.evaluate(()=>window.addEventListener('pointerup',e=>e.stopImmediatePropagation(),{capture:true,once:true}));
   await page.mouse.up();down=false;
  }finally{if(down)await page.mouse.up();if(move)await page.keyboard.up('q');}
  assert.deepEqual(await snapshot(),before,'pointer published before Apply');
 };
 const ready=async()=>assert(await get('nw-apply').isEnabled(),'Pointer release did not produce Review: '+await get('nw-status').textContent());
 const commit=async(before,id,q)=>{
  await ready();await get('nw-map').focus();await page.keyboard.press('e');
  const after=await snapshot();assert.equal(after.revision,before.revision+1);
  verifyRequestedGeometry(before.project,after.project,q,[id]);assert(await get('nw-apply').isDisabled());
  return after;
 };
 const delta=(from,to,z)=>({dx:round((to.x-from.x)/z,1000),dy:round((from.y-to.y)/z,1000)});
 const checkHistory=async(before,after)=>{
  await get('nw-undo').click();sameProject(await snapshot(),before);
  await get('nw-redo').click();sameProject(await snapshot(),after);
 };
 const record=async(name,fn)=>{
  const entry={trial:name,status:'attempted'};row.pointer.push(entry);
  try{await fn(entry);entry.status='passed';}catch(e){entry.status='failed';entry.error=String(e.message).slice(0,2000);throw e;}
 };
 const shift=()=>({x:(rng(2)?1:-1)*(8+rng(7)),y:(rng(2)?1:-1)*(6+rng(5))});
 const shifted=(p,d)=>({x:p.x+d.x,y:p.y+d.y});
 for(const name of ['move-first','move-again','refine-uncommitted']){
  await record(name,async entry=>{
   const before=await snapshot(),f=await frame(),c=centerOf(getEntity(before,ids.building)),from=rounded(nwFramePoint(f,c)),to=shifted(from,shift());
   const q={operation:'translate',targetId:ids.building,...delta(from,to,f.camera.zoom)};
   await drag(from,to,before,entry,{move:true});await ready();
   if(name==='refine-uncommitted'){
    const second=shifted(to,shift()),d=delta(to,second,f.camera.zoom);
    await drag(to,second,before,entry,{move:true});await ready();
    q.dx=round(q.dx+d.dx,1000);q.dy=round(q.dy+d.dy,1000);
   }
   entry.expected=q;const after=await commit(before,ids.building,q);await checkHistory(before,after);
  });
 }
 for(const name of ['rotate-quarter-first','rotate-quarter-again','rotate-oblique']){
  await record(name,async entry=>{
   const before=await snapshot(),f=await frame(),layout=nwAreaHandleLayout(nwRenderPlan(before.project),[ids.building],f.camera,f.rect.width,f.rect.height);
   assert(layout);const c=layout.handles[0],worldPivot=layout.pivot;
   const screen=p=>({x:p.x+f.rect.x,y:p.y+f.rect.y}),center=screen(c),rotate=name.startsWith('rotate');
   const grip=layout.handles.find(h=>rotate?h.kind==='rotate'&&h.corner==='ne':h.kind==='scale'&&h.corner==='se');assert(grip);
   const from=rounded(screen(grip)),x=from.x-center.x,y=center.y-from.y;
   const angle=name==='rotate-oblique'?(rng(2)?37:-37):90,rad=angle*Math.PI/180,factor=.72+rng(9)/100;
   const to=rounded(rotate?{x:center.x+x*Math.cos(rad)-y*Math.sin(rad),y:center.y-(x*Math.sin(rad)+y*Math.cos(rad))}:{x:center.x+x*factor,y:center.y-y*factor});
   const bx=to.x-center.x,by=center.y-to.y;
   const q=rotate?{operation:'rotate',targetIds:[ids.building],pivot:worldPivot,angleDegrees:round(Math.atan2(x*by-y*bx,x*bx+y*by)*180/Math.PI,1000)}:{operation:'scale',mode:'resize',targetIds:[ids.building],pivot:worldPivot,factor:round(Math.hypot(bx,by)/Math.hypot(x,y),10000)};
   entry.expected=q;await drag(from,to,before,entry);const after=await commit(before,ids.building,q);await checkHistory(before,after);
  });
 }
 // A physical corner on a simple building now expands its two local
 // supporting boundaries, not a proportional world-aligned scale.
 await record('resize-corner',async entry=>{
  const before=await snapshot(),f=await frame(),e=getEntity(before,ids.building),g=e.geometry,angle=g.transform.rotation;
  const layout=nwBoundaryHandleLayout(nwRenderPlan(before.project),[e.id],f.camera,f.rect.width,f.rect.height,null,angle);
  const grip=layout?.handles.find(h=>h.kind==='scale'&&h.corner==='se');assert(grip,'Missing local southeast corner');
  const from=rounded({x:f.rect.x+grip.x,y:f.rect.y+grip.y}),c=Math.cos(angle),s=Math.sin(angle);
  // Move both sides outward by a small independent physical displacement.
  const u=.7+rng(4)/10,v=-.6-rng(4)/10;
  const to=rounded({x:from.x+(c*u-s*v)*f.camera.zoom,y:from.y-(s*u+c*v)*f.camera.zoom});
  const d=delta(from,to,f.camera.zoom),dx=c*d.dx+s*d.dy,dy=-s*d.dx+c*d.dy;
  assert(dx>0&&dy<0,'Expected outward local displacement');
  const outer=g.polygons[0].outer,mx=Math.max(...outer.map(p=>p.x)),my=Math.min(...outer.map(p=>p.y));
  assert.equal(outer.length,4);assert.equal(g.polygons.length,1);assert.equal(g.polygons[0].holes.length,0);
  entry.expected={operation:'corner-boundary',targetId:e.id,corner:'se',...d,localDx:dx,localDy:dy};
  await drag(from,to,before,entry);await ready();assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);
  await get('nw-map').focus();await page.keyboard.press('e');const after=await snapshot();
  assert.equal(after.revision,before.revision+1);assert(await get('nw-apply').isDisabled());
  const expected=structuredClone(before.project),target=expected.world.entities.find(x=>x.id===e.id),actual=getEntity(after,e.id);
  const next=actual.geometry.polygons[0].outer;assert.equal(next.length,outer.length);
  for(let i=0;i<outer.length;i++){
   const a=outer[i],b=next[i],x=a.x===mx?a.x+dx:a.x,y=a.y===my?a.y+dy:a.y;
   assert(Math.abs(b.x-x)<1e-8&&Math.abs(b.y-y)<1e-8,'Incorrect local corner vertex '+i);
   if(a.x!==mx)assert.equal(b.x,a.x);if(a.y!==my)assert.equal(b.y,a.y);
  }
  target.geometry.polygons[0].outer=next;assert.deepEqual(after.project,expected,'Corner changed unrelated geometry, pose or relations');
  await checkHistory(before,after);
 });
 await record('vertex-drag',async entry=>{
  await focus(ids.region,'region');await get('nw-tool-vertices').click();await get('nw-vertex-mode').selectOption('points');
  const before=await snapshot(),f=await frame(),region=getEntity(before,ids.region),v=region.geometry.polygons[0].outer[0];
  const from=rounded(nwFramePoint(f,v)),to=shifted(from,{x:-(8+rng(5)),y:6+rng(5)});
  const dx=(to.x-from.x)/f.camera.zoom,dy=(from.y-to.y)/f.camera.zoom;
  entry.expected={targetId:ids.region,vertex:0,dx,dy};await drag(from,to,before,entry);await ready();
  await get('nw-map').focus();await page.keyboard.press('e');const after=await snapshot();assert.equal(after.revision,before.revision+1);
  const expected=structuredClone(before.project),target=expected.world.entities.find(e=>e.id===ids.region),actual=getEntity(after,ids.region);
  const nv=actual.geometry.polygons[0].outer[0];
  assert(Math.abs(nv.x-v.x-dx)<=.001001&&Math.abs(nv.y-v.y-dy)<=.001001,'Incorrect sculpted vertex destination');
  target.geometry.polygons[0].outer[0]=nv;assert.deepEqual(after.project,expected,'Other vertex or record changed');
  await checkHistory(before,after);await get('nw-vertex-mode').selectOption('off');
 });
 await focus(ids.building,'building');await get('nw-tool-select').click();
 await record('cancel-live',async entry=>{
  const before=await snapshot(),f=await frame(),from=rounded(nwFramePoint(f,centerOf(getEntity(before,ids.building)))),to=shifted(from,shift());
  await drag(from,to,before,entry,{move:true,cancelLive:true});assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),before);
 });
 // Deliberately swallow one pointer release on this disposable browser page.
 // A passing baseline already exists above; ensure that the same Review
 // assertion detects the injected event fault. Never publish a mutated build.
 if(row.case===0&&row.engine==='chromium'){
  const before=await snapshot(),f=await frame(),from=rounded(nwFramePoint(f,centerOf(getEntity(before,ids.building)))),to=shifted(from,shift()),entry={trial:pointerMutation,status:'inconclusive'};
  row.pointerSensitivity=entry;
  await drag(from,to,before,entry,{move:true,drop:true});
  try{await ready();entry.status='survived';}catch(e){if(e.code!=='ERR_ASSERTION')throw e;entry.status='detected-by-assertion';entry.error=String(e.message).slice(0,1000);}
  await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),before);
  assert.equal(entry.status,'detected-by-assertion','Pointer mutation survived');
 }
 assert.deepEqual(row.pointer.map(r=>r.trial),pointerTrials);
}

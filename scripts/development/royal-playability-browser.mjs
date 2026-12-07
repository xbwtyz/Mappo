// Royal Playability RP-02/RP-05 incremental producer. Test-only, not a qualification gate.
// One initial mounted import per session; no reset between accepted edits.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHandsOnPage} from './royal-hands-on-browser.mjs';
import {nwFramePoint} from './native-browser-helpers.mjs';
import {nwRenderPlan,nwScreenToWorld} from '../../src/native/engine/preview-renderer.js';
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
 await h.select(id,kind);await h.check('nw-transform-guides',false);await h.click('nw-clear');
 assert.equal(await h.get('nw-selection-count').textContent(),'0 selected');
}
async function verifiedMove(h,id){
 const base=await h.snapshot(),history=await h.history(),old=byId(base.project,id).geometry.transform;
 await h.qDrag(id,{dy:1});await h.click('nw-cancel');await h.unchanged(base);assert.deepEqual(await h.history(),history);
 await h.qDrag(id,{dy:1});const after=await h.apply(),next=byId(after.project,id).geometry.transform;
 assert.equal(next.x,old.x);assert.equal(next.y,old.y+1);
 await h.recovery(base,after);
 return {id,delta:{x:0,y:1},canceledExactly:true,exactReplay:true};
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
  // Exercise reviewed deletion through visible editor controls, not the API.
  await navigate(h,copy.id,'parcel');await clickArea(h,copy.id,'parcel');const deleteBase=await h.snapshot();
  await h.click('nw-retire');assert(await h.get('nw-apply').isEnabled(),await h.get('nw-status').textContent());await h.unchanged(deleteBase);
  const retired=await h.apply();assert(!byId(retired.project,copy.id));assert.deepEqual(retired.project.world.entities,base.project.world.entities);assert.deepEqual(retired.project.world.relations,base.project.world.relations);
  assert.deepEqual(byId(retired.project,source),original);await h.recovery(deleteBase,retired);
  // Restore the same camera framing via visible controls; never reimport.
  await navigate(h,source,'parcel');await clickArea(h,source,'parcel');for(let k=0;k<3;k++)await h.click('nw-zoom-out');
  assert.match(await h.get('nw-clipboard-status').textContent(),/reusable/);
 }
 return {source,allocated,iterations:2,sourcePreserved:true,exactReplay:true};
}
export async function runPlayabilitySession(browser,engine,scene,directory='artifacts/native-preview'){
 assert(['chromium','firefox'].includes(engine));assert(['connected','sparse'].includes(scene));
 const manifest=await verifyNativePreview(directory),h=await createHandsOnPage(browser,{directory,scene,engine});
 const receipt={version:1,kind:'royal-playability-incremental',engine,scene,source:manifest.source,sha256:manifest.sha256,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,inputSha256:h.input.inputSha256,initialCounts:h.input.counts,initialImports:1,steps:[],proofs:h.proofs,qualification:false};
 const record=async(id,fn)=>{
  const start=performance.now(),before=await h.snapshot(),prior=h.proofs.length;
  const result=await fn(),after=await h.snapshot();
  receipt.steps.push({id,status:'passed',before:digest(before.project),after:digest(after.project),elapsedMs:performance.now()-start,applies:h.proofs.length-prior,...result});
  console.log('PLAYABILITY_STEP '+engine+' '+scene+' '+id+' passed');
 };
 const out=resolve(directory,'playability-'+engine+'-'+scene+'.json');
 try{
  assert.equal(h.input.counts.buildings,2048);assert.equal(counts((await h.snapshot()).project).buildings,2048);
  const target=scene==='connected'?h.input.targets.building:h.input.targets.farBuilding;
  await record('canvas-select',async()=>{await navigate(h,target,'building');return clickArea(h,target,'building');});
  await record('move-cancel-commit',()=>verifiedMove(h,target));
  if(scene==='connected'){
   await record('canvas-group-move',()=>groupMove(h));
   await record('repeat-paste-retire',()=>repeatPasteAndRetire(h));
  }
  receipt.finalCounts=counts((await h.snapshot()).project);assert.equal(receipt.finalCounts.buildings,2048);
  assert.deepEqual(h.errors,[]);assert.deepEqual(h.network,[]);
  assert.deepEqual(await verifyNativePreview(directory),manifest);
  await writeFile(out,JSON.stringify(receipt,null,2)+'\n');return receipt;
 }catch(error){
  await writeFile(out.replace(/\.json$/,'-failed.json'),JSON.stringify({...receipt,failure:String(error.stack??error),errors:h.errors,network:h.network},null,2)+'\n');
  await h.page.screenshot({path:out.replace(/\.json$/,'-failed.png')}).catch(()=>{});
  throw error;
 }finally{await h.close();}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [engine,scene]=process.argv.slice(2);assert(['chromium','firefox'].includes(engine));assert(['connected','sparse'].includes(scene));
 const {chromium,firefox}=await import('playwright'),browser=await ({chromium,firefox})[engine].launch({headless:true});
 try{await mkdir('artifacts/native-preview',{recursive:true});await runPlayabilitySession(browser,engine,scene);}finally{await browser.close();}
}

import { nwCreatePreviewHost } from './preview-host.js';
import { nwFitCamera,nwDrawNative } from './preview-renderer.js';
import { NW_ARCHIVE_LIMITS } from './world-archive.js';
export function nwMountPreview(doc=globalThis.document,win=globalThis.window){
 const el=id=>doc.getElementById(id),canvas=el('nw-map'),ctx=canvas.getContext('2d');
 const host=nwCreatePreviewHost();let camera=null,openRequest=0;
 const status=(s,error=false)=>{el('nw-status').textContent=s;el('nw-status').dataset.error=String(error);};
 function dimensions(){const r=canvas.getBoundingClientRect();return {width:Math.max(1,r.width),height:Math.max(1,r.height)};}
 function paint(){
  const view=host.view();if(!view)return;
  const {width,height}=dimensions(),dpr=win.devicePixelRatio||1;
  canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(!camera)camera=nwFitCamera(view.plan.bounds,width,height);
  nwDrawNative(ctx,view.plan,camera,width,height);
 }
 function show(view){
  const w=view.document.project.world,counts={};for(const e of w.entities)counts[e.kind]=(counts[e.kind]||0)+1;
  el('nw-title').textContent=w.name;
  el('nw-counts').textContent=(counts.road||0)+' roads · '+(counts.building||0)+' buildings · '+(counts.parcel||0)+' parcels';
  el('nw-identity').textContent=w.id;
  el('nw-revision').textContent=String(view.revision);
  const v=view.document.workspace?.view;
  camera=v&&!v.fitOnLoad?{...v.camera}:null;paint();
 }
 function generate(){
  openRequest++;
  try{
   const seedText=el('nw-seed').value.trim();
   if(!/^\d{1,10}$/.test(seedText))throw Error('Seed must be an unsigned 32-bit integer');
   const view=host.generate({preset:el('nw-preset').value,seed:Number(seedText),name:el('nw-name').value});
   show(view);status('Native city generated');
  }catch(e){status(e.message,true);}
 }
 el('nw-generate').addEventListener('click',generate);
 el('nw-fit').addEventListener('click',()=>{camera=null;paint();});
 el('nw-save').addEventListener('click',()=>{
  try{
   const bytes=host.save({schemaVersion:2,view:{camera:{...camera},fitOnLoad:false}});
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/json'})),a=doc.createElement('a');
   a.href=url;a.download='new-world.mappo.json';a.click();win.setTimeout(()=>URL.revokeObjectURL(url),1000);status('Native download prepared');
  }catch(e){status(e.message,true);}
 });
 el('nw-open').addEventListener('change',async()=>{
  const file=el('nw-open').files?.[0],request=++openRequest;el('nw-open').value='';
  if(!file)return;
  try{
   if(file.size>NW_ARCHIVE_LIMITS.bytes)throw Error('Native archive exceeds byte limit');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(request!==openRequest)return;
   const view=host.open(bytes);show(view);status('Native archive opened');
  }catch(e){if(request===openRequest)status(e.message,true);}
 });
 win.addEventListener('resize',paint);
 generate();
}

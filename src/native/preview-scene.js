import {nwDrawCarrier} from './preview-carriers.js';
import {nwDrawScatter} from './preview-scatter.js';
import {nwRoofOptions,nwDrawArchitecture} from './preview-architecture.js';
import {nwDrawWaterScene} from './preview-water.js';
import {nwDrawGroundSurface} from './preview-ground.js';
import {nwDrawNative,nwWorldToScreen} from './engine/preview-renderer.js';
// Royal Canvas presentation only. Borrow accepted immutable geometry; never
// create an editable world, validate an edit or serialize a display choice.
export const NW_PRESENTATION_MODES=Object.freeze(['artistic','hybrid','physical']);
export const NW_PRESENTATION_PASSES=Object.freeze(['ground','territories','paint','water','carriers','buildings','junctions','editor']);
const NW_CANVAS_PHYSICAL_PLANS=new WeakMap();
function nwCanvasPhysicalArea(area){
 if(!area.imagery)return area;
 const {imagery,imageAngle,imagePose,imagePlacement,imageWarpMesh,...physical}=area;
 return Object.freeze(physical);
}
function nwCanvasPhysicalPlan(plan){
 let result=NW_CANVAS_PHYSICAL_PLANS.get(plan);
 if(!result){result=Object.freeze({...plan,areas:Object.freeze(plan.areas.map(nwCanvasPhysicalArea)),images:Object.freeze([])});NW_CANVAS_PHYSICAL_PLANS.set(plan,result);}
 return result;
}
export function nwCreatePresentation(){
 let previous=null;
 return Object.freeze({
  scene({plan,palette=null,entities,revision,draft=false,worldId=null,scatter=null,project=null}){
   if(previous?.plan===plan&&previous.palette===palette&&previous.entities===entities&&previous.revision===revision&&previous.draft===draft&&previous.worldId===worldId&&previous.scatter===scatter&&previous.project===project)return previous;
   if(!plan||!Array.isArray(plan.areas)||!Array.isArray(plan.roads)||!Array.isArray(plan.paths)||!Array.isArray(plan.junctions)||!Array.isArray(entities)||!Number.isSafeInteger(revision)||revision<0||typeof draft!=='boolean')throw Error('Invalid presentation source');
   previous=Object.freeze({plan,palette,entities,revision,draft,worldId,scatter,project,passes:NW_PRESENTATION_PASSES});return previous;
  }
 });
}
export function nwComposePresentation(scene,{camera,width,height,dpr=1,mode='artistic',time=null,groundDetail=true,waterDetail=true,architecture={},scatterDetail=true,roadDetail=true}){
 if(!scene||!NW_PRESENTATION_MODES.includes(mode)||!camera||![camera.x,camera.y,camera.zoom,width,height,dpr].every(Number.isFinite)||camera.zoom<=0||width<=0||height<=0||dpr<=0||time!==null||typeof groundDetail!=='boolean'||typeof waterDetail!=='boolean'||typeof scatterDetail!=='boolean'||typeof roadDetail!=='boolean')throw Error('Unsupported presentation view');
 // Reserved time input stays null: this batch introduces no animation loop.
 return Object.freeze({scene,view:Object.freeze({camera:Object.freeze({...camera}),width,height,dpr,mode,time,groundDetail,waterDetail,scatterDetail,roadDetail,architecture:nwRoofOptions(architecture)})});
}
function nwCanvasPhysicalOutlines(ctx,plan,camera,width,height,selected,hover,live){
 // Selection/hover/live already receive their original physical highlight.
 const excluded=new Set(Array.isArray(selected)?selected:selected?[selected]:[]);if(hover)excluded.add(hover);for(const records of [live?.areas,live?.roads,live?.paths,live?.junctions])for(const row of records??[])excluded.add(row.id);
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 ctx.save();
 try{
  ctx.strokeStyle='#243b53';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.beginPath();
  for(const area of plan.areas){if(excluded.has(area.id))continue;for(const polygon of area.polygons)for(const ring of [polygon.outer,...polygon.holes]){if(!ring.length)continue;const first=xy(ring[0]);ctx.moveTo(first.x,first.y);for(const point of ring.slice(1)){const p=xy(point);ctx.lineTo(p.x,p.y);}ctx.closePath();}}
  for(const record of [...plan.roads,...plan.paths]){if(excluded.has(record.id)||!record.points.length)continue;const first=xy(record.points[0]);ctx.moveTo(first.x,first.y);for(const point of record.points.slice(1)){const p=xy(point);ctx.lineTo(p.x,p.y);}}
  for(const junction of plan.junctions){if(excluded.has(junction.id))continue;const p=xy(junction.position);ctx.moveTo(p.x+3,p.y);ctx.arc(p.x,p.y,3,0,2*Math.PI);}
  ctx.stroke();
 }finally{ctx.restore();}
}
export function nwRenderPresentation(ctx,{scene,view},{selected=null,live=null,hover=null,marquee=null}={}){
 const {camera,width,height,mode}=view,physical=mode==='physical',plan=physical?nwCanvasPhysicalPlan(scene.plan):scene.plan;
 const preview=physical&&live?{...live,areas:live.areas.map(nwCanvasPhysicalArea)}:live;
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,!physical&&view.groundDetail?((target,surface)=>nwDrawGroundSurface(target,surface,view,scene.worldId)):null,!physical&&view.waterDetail?((target,bodies)=>nwDrawWaterScene(target,bodies,view,scene.worldId)):null,!physical&&view.architecture.roofDetail?((target,areas,phase)=>nwDrawArchitecture(target,areas,view,scene.worldId,phase)):null,!physical&&view.scatterDetail&&scene.scatter&&scene.project?((target)=>nwDrawScatter(target,scene.scatter,scene.project,scene.palette,view)):null,!physical&&view.roadDetail?((target,record,kind,incident)=>nwDrawCarrier(target,record,kind,view,scene.worldId,incident)):null);
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,scene.plan,camera,width,height,selected,hover,live);
}

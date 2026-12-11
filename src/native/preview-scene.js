import {nwMatchingPlan} from './preview-matching.js';
import {nwCanvasContext} from './engine/world-canvas.js';
import {nwAppearanceLayers,nwAppearanceRoof,nwAppearanceOptions,nwAppearanceWaterLayers} from './preview-appearance-paint.js';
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
  scene({plan,palette=null,entities,revision,draft=false,worldId=null,scatter=null,project=null,appearance=null,artwork=null,matching=null}){
   if(previous?.plan===plan&&previous.palette===palette&&previous.entities===entities&&previous.revision===revision&&previous.draft===draft&&previous.worldId===worldId&&previous.scatter===scatter&&previous.project===project&&previous.appearance===appearance&&previous.artwork===artwork&&previous.matching===matching)return previous;
   if(!plan||!Array.isArray(plan.areas)||!Array.isArray(plan.roads)||!Array.isArray(plan.paths)||!Array.isArray(plan.junctions)||!Array.isArray(entities)||!Number.isSafeInteger(revision)||revision<0||typeof draft!=='boolean')throw Error('Invalid presentation source');
   previous=Object.freeze({plan,palette,entities,revision,draft,worldId,scatter,project,appearance,artwork,matching,passes:NW_PRESENTATION_PASSES});return previous;
  }
 });
}
export function nwComposePresentation(scene,{camera,width,height,dpr=1,mode='artistic',time=null,groundDetail=true,waterDetail=true,architecture={},scatterDetail=true,roadDetail=true,previewArchitecture=false}){
 if(!scene||!NW_PRESENTATION_MODES.includes(mode)||!camera||![camera.x,camera.y,camera.zoom,width,height,dpr].every(Number.isFinite)||camera.zoom<=0||width<=0||height<=0||dpr<=0||time!==null||typeof groundDetail!=='boolean'||typeof waterDetail!=='boolean'||typeof scatterDetail!=='boolean'||typeof roadDetail!=='boolean'||typeof previewArchitecture!=='boolean')throw Error('Unsupported presentation view');
 // Reserved time input stays null: this batch introduces no animation loop.
 return Object.freeze({scene,view:Object.freeze({camera:Object.freeze({...camera}),width,height,dpr,mode,time,groundDetail,waterDetail,scatterDetail,roadDetail,previewArchitecture,architecture:nwRoofOptions(architecture)})});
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
 const {camera,width,height,mode}=view,physical=mode==='physical',plan=physical?nwCanvasPhysicalPlan(scene.plan):nwMatchingPlan(scene.plan,scene.project,scene.artwork,scene.matching);
 const preview=physical&&live?{...live,areas:live.areas.map(nwCanvasPhysicalArea)}:live;
 const appearance=physical?null:nwCanvasContext(scene.appearance,scene.project,scene.palette);
 const ground=(target,surface)=>{const family='ground.'+(surface.kind==='ground'?'background':surface.kind);return nwAppearanceLayers(target,appearance,family,surface.id,view,options=>nwDrawGroundSurface(target,surface,view,scene.worldId,options));};
 const water=(target,bodies)=>nwAppearanceWaterLayers(target,appearance,view,waterOptions=>nwDrawWaterScene(target,bodies,{...view,waterOptions},scene.worldId));
 const carrier=(target,record,kind,incident)=>{const source=kind==='junction'?(incident??[]).slice().sort((a,b)=>a.id<b.id?-1:1)[0]:record,family=kind==='junction'||kind==='road'?'road':kind==='path'?'path':'bridge.'+(record.appearance??'wood');return nwAppearanceLayers(target,appearance,family,source?.id,view,options=>nwDrawCarrier(target,record,kind,view,scene.worldId,incident,options));};
 const architecture=(target,areas,phase)=>{if(!appearance)return nwDrawArchitecture(target,areas,view,scene.worldId,phase);for(const area of areas){const r=nwAppearanceRoof(appearance,area.id),l=appearance.state.defaults.lighting??{},saved={roofProfile:r.profile??'auto',roofMaterial:r.material??'auto',roofHeight:r.visualHeightMetres??3,lightAngle:l.directionDegrees??135,lightIntensity:l.intensity??.6,lightColor:(l.color??'#fff1d0ff').slice(0,7),roofShadows:l.shadows??true},options={...view.architecture,...saved,...(view.previewArchitecture?view.architecture:{})};nwDrawArchitecture(target,[area],{...view,architecture:options,roofColor:r.color},scene.worldId,phase);}return true;};
 // Preserve the existing compositor and its exact pass order. An adapter,
 // rather than new physical geometry, owns artistic/inspection composition.
 nwDrawNative(ctx,plan,camera,width,height,selected,preview,hover,marquee,physical?null:scene.palette,scene.entities,!physical&&view.groundDetail?ground:null,!physical&&view.waterDetail?water:null,!physical&&view.architecture.roofDetail?architecture:null,!physical&&view.scatterDetail&&scene.scatter&&scene.project?((target)=>nwDrawScatter(target,scene.scatter,scene.project,scene.palette,view)):null,!physical&&view.roadDetail?carrier:null);
 if(mode==='hybrid')nwCanvasPhysicalOutlines(ctx,scene.plan,camera,width,height,selected,hover,live);
}

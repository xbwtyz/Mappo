import {nwArtworkPlacement} from './engine/world-artwork.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
const NW_ARTWORK_PLANS=new WeakMap();
// Immutable derived facade records only; no second accepted project or picker.
export function nwArtworkPlan(plan,project,state){
 if(!state||!project||!state.objects.length)return plan;let by=NW_ARTWORK_PLANS.get(state);if(!by){by=new WeakMap();NW_ARTWORK_PLANS.set(state,by);}const cached=by.get(plan);if(cached?.project===project)return cached.plan;
 const es=new Map(project.world.entities.map(e=>[e.id,e])),entries=new Map(state.entries.map(e=>[e.key,e])),resources=new Map(state.resources.map(r=>[r.key,r.imagery])),bindings=new Map(state.objects.map(o=>[o.targetId,o])),images=new Set(plan.images??[]),areas=plan.areas.map(area=>{const b=bindings.get(area.id);if(!b||area.imagery)return area;const e=es.get(area.id),entry=entries.get(b.entryKey),imagery=resources.get(entry?.resourceKey);if(!entry||!imagery||!e)return area;const imagePlacement=nwArtworkPlacement(e,{...entry,quarterTurn:b.quarterTurn},nwCreateStructureMeter());images.add(imagery);return Object.freeze({...area,imagery,imagePlacement,imagePose:e.geometry.transform,imageAngle:e.geometry.transform.rotation,imageWarpMesh:null,catalogue:{entry:{...entry,quarterTurn:b.quarterTurn},entity:e}});});
 const result=Object.freeze({...plan,areas:Object.freeze(areas),images:Object.freeze([...images])});by.set(plan,{project,plan:result});return result;
}

// Native-size ghost follows the sampled pose but never stretches the image.
export function nwArtworkLiveArea(area,polygons,shift,angleDelta=0){
 if(!area.catalogue)return null;const old=area.imagePose,o=shift(old),rotation=old.rotation+angleDelta,c=Math.cos(rotation),s=Math.sin(rotation),pose={...old,x:o.x,y:o.y,rotation};const ring=r=>r.map(p=>{const x=p.x-pose.x,y=p.y-pose.y;return {x:c*x+s*y,y:-s*x+c*y};});const entity={...area.catalogue.entity,geometry:{...area.catalogue.entity.geometry,transform:pose,polygons:polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))}};
 try{return {...area,polygons,imagePose:pose,imageAngle:rotation,imagePlacement:nwArtworkPlacement(entity,area.catalogue.entry,nwCreateStructureMeter()),imageWarpMesh:null};}catch{const {imagery,catalogue,imagePlacement,imagePose,imageAngle,...physical}=area;return {...physical,polygons};}
}

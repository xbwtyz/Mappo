import { NwDiagnosticError } from './world-diagnostic.js';
// Read-only native inspection and camera operations. Screen hit tolerance is
// presentation only: it never participates in geometry or edit validation.
import { NW_LIMITS,nwCreateStructureMeter } from './world-structure.js';
import { NW_ARCHIVE_LIMITS } from './world-archive.js';
import { nwGeometryPointLocation } from './world-geometry.js';
import { nwScreenToWorld } from './preview-renderer.js';
export const NW_INSPECT_KINDS=Object.freeze(['auto','junction','building','bridgeSpan','accessPath','road','parcel','region','settlement','waterBody']);
const nwInspectClamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function nwInspectCamera(c){
 return {x:nwInspectClamp(c.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate),y:nwInspectClamp(c.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate),zoom:nwInspectClamp(c.zoom,NW_ARCHIVE_LIMITS.zoomMin,NW_ARCHIVE_LIMITS.zoomMax)};
}
export function nwPanCamera(camera,dx,dy){
 return nwInspectCamera({x:camera.x-dx/camera.zoom,y:camera.y+dy/camera.zoom,zoom:camera.zoom});
}
export function nwZoomCamera(camera,factor,screen,width,height){
 if(!Number.isFinite(factor)||factor<=0)throw new NwDiagnosticError('INVALID_INPUT','Invalid zoom factor',{},'inspection');
 const anchor=nwScreenToWorld(screen,camera,width,height);
 const zoom=nwInspectClamp(camera.zoom*factor,NW_ARCHIVE_LIMITS.zoomMin,NW_ARCHIVE_LIMITS.zoomMax);
 return nwInspectCamera({x:anchor.x-(screen.x-width/2)/zoom,y:anchor.y+(screen.y-height/2)/zoom,zoom});
}
function nwInspectDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,den=x*x+y*y,t=den?nwInspectClamp(((p.x-a.x)*x+(p.y-a.y)*y)/den,0,1):0;
 return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y);
}
function nwInspectHits(plan,p,camera,kind,m,firstOnly){
 if(!NW_INSPECT_KINDS.includes(kind)||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(camera.zoom)||camera.zoom<=0)throw new NwDiagnosticError('INVALID_INPUT','Invalid inspection query',{},'inspection');
 const kinds=kind==='auto'?NW_INSPECT_KINDS.slice(1):[kind],tolerance=5/camera.zoom,hits=[];
 for(const k of kinds){
  const candidates=[];
  if(k==='junction')for(const j of plan.junctions){m.spend();const d=Math.hypot(p.x-j.position.x,p.y-j.position.y);if(d<=(kind==='junction'?12:9)/camera.zoom)candidates.push({id:j.id,d});}
  else if(k==='road'||k==='accessPath'||k==='bridgeSpan')for(const l of k==='road'?plan.roads:plan.paths){
   m.spend();if((l.kind==='bridgeSpan')!==(k==='bridgeSpan'))continue;let d=Infinity;for(let i=0;i<l.points.length-1;i++){m.spend();d=Math.min(d,nwInspectDistance(p,l.points[i],l.points[i+1]));}
   if(d<=Math.max(l.width/2,tolerance))candidates.push({id:l.id,d});
  }else if(Math.abs(p.x)<=NW_LIMITS.coordinate&&Math.abs(p.y)<=NW_LIMITS.coordinate){
   for(const a of plan.areas){m.spend();if(a.kind===k&&nwGeometryPointLocation(p,a.polygons,m)!=='outside')candidates.push({id:a.id,d:0});}
  }
  if(candidates.length){
   candidates.sort((a,b)=>{m.spend();return a.d-b.d||(a.id<b.id?-1:a.id>b.id?1:0);});
   for(const c of candidates){hits.push({id:c.id,kind:k});if(firstOnly)return hits;}
  }
 }
 return hits;
}
// Ordered, read-only presentation hits: the normal picker retains its early exit.
export function nwPickNativeCandidates(plan,p,camera,kind='auto',m=nwCreateStructureMeter()){
 return nwInspectHits(plan,p,camera,kind,m,false);
}
export function nwPickNative(plan,p,camera,kind='auto',m=nwCreateStructureMeter()){
 return nwInspectHits(plan,p,camera,kind,m,true)[0]?.id||null;
}
// Full-containment marquee selection. Automatic boxes target editable map
// objects, not the enclosing settlement/region or dependent access paths.
export function nwBoxNativeCandidates(plan,a,b,kind='auto',m=nwCreateStructureMeter()){
 if(!NW_INSPECT_KINDS.includes(kind)||![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite))throw new NwDiagnosticError('INVALID_INPUT','Invalid box selection',{},'inspection');
 const minX=Math.min(a.x,b.x),maxX=Math.max(a.x,b.x),minY=Math.min(a.y,b.y),maxY=Math.max(a.y,b.y);
 const inside=(p,pad=0)=>{m.spend();return p.x-pad>=minX&&p.x+pad<=maxX&&p.y-pad>=minY&&p.y+pad<=maxY;};
 const kinds=kind==='auto'?['junction','building','road','parcel']:[kind],hits=[];
 for(const k of kinds){
  if(k==='junction'){for(const j of plan.junctions){m.spend();if(inside(j.position))hits.push({id:j.id,kind:k});}}
  else if(k==='road'||k==='accessPath'||k==='bridgeSpan'){for(const l of k==='road'?plan.roads:plan.paths){m.spend();if((l.kind==='bridgeSpan')!==(k==='bridgeSpan'))continue;if(l.points.length&&l.points.every(p=>inside(p,l.width/2)))hits.push({id:l.id,kind:k});}}
  else for(const a of plan.areas){m.spend();if(a.kind===k&&a.polygons.length&&a.polygons.every(p=>p.outer.length&&p.outer.every(v=>inside(v))))hits.push({id:a.id,kind:k});}
 }
 return hits.sort((a,b)=>{m.spend();return kinds.indexOf(a.kind)-kinds.indexOf(b.kind)||(a.id<b.id?-1:a.id>b.id?1:0);});
}
// Preserve selected lower layers/groups and the target of a pending Review.
// Proposed retirement or movement can remove the accepted target from hits.
export function nwContextSelection(current,hits,reviewPending=false){
 if(reviewPending)return current;
 const ids=new Set(current);
 if(hits.some(h=>ids.has(h.id))||!current.length&&!hits.length)return current;
 return hits.length?[hits[0].id]:[];
}
export function nwNextOverlap(hits,current,add=false){
 if(!hits.length)return null;
 if(add){const ids=new Set(current);return hits.find(h=>!ids.has(h.id))?.id??null;}
 const index=current.length===1?hits.findIndex(h=>h.id===current[0]):-1;
 return hits[(index+1)%hits.length].id;
}
export function nwSelectionIds(current,ids,mode='replace'){
 if(!['replace','add','toggle'].includes(mode))throw new NwDiagnosticError('INVALID_INPUT','Invalid selection mode',{},'inspection');
 const result=new Set(mode==='replace'?[]:current);
 for(const id of new Set(ids)){if(typeof id!=='string'||!id)continue;if(mode==='toggle'&&result.has(id))result.delete(id);else result.add(id);}
 return [...result];
}
export function nwInspectEntity(project,id,m=nwCreateStructureMeter()){
 const w=project.world;let entity=null;for(const e of w.entities){m.spend();if(e.id===id)entity=e;}
 if(!entity)return null;
 const relations=[],locks=[],rules=[];
 for(const r of w.relations){m.spend();if(r.sourceId===id||r.targetId===id)relations.push({kind:r.kind,id:r.id,otherId:r.sourceId===id?r.targetId:r.sourceId,direction:r.sourceId===id?'out':'in'});}
 for(const l of w.policies.locks){m.spend();if(l.targetId===id)locks.push(l.aspect);}
 for(const r of w.policies.rules){m.spend();if(r.targetId===id)rules.push({actor:r.actor,action:r.action,decision:r.decision});}
 return {id:entity.id,kind:entity.kind,origin:entity.origin,geometry:entity.geometry,payload:entity.payload,relations,locks,rules};
}

// RE-7C: simultaneous direct group candidate. No recovery, host or Apply authority.
import { nwCreateStructureMeter } from './world-structure.js';
import { nwInventoryGroupTranslation } from './world-group-intent.js';
import { nwMovePoint,nwMoveRoadEnds,nwMoveStation } from './world-transformation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwGroupDirectFail(s){throw Error('Native group direct: '+s);}
export function nwBuildGroupTranslation(base,request,m=nwCreateStructureMeter()){
 const inventory=nwInventoryGroupTranslation(base,request,m),{intent}=inventory,{dx,dy}=intent,w=base.world;
 const old=new Map(),after=new Map(),edges=new Map(),changedEdges=new Map(),effects=new Map();
 for(const e of w.entities){m.spend();old.set(e.id,e);after.set(e.id,e);}
 for(const r of w.relations){m.spend();edges.set(r.id,r);}
 const mark=e=>{m.spend();effects.set(e.id,e);};
 const movedPoint=p=>{
  m.spend();const q=nwMovePoint(p,dx,dy);
  if(dx&&q.x===p.x||dy&&q.y===p.y)nwGroupDirectFail('displacement below representable precision');
  return q;
 };
 const replace=(e,geometry)=>{m.spend();after.set(e.id,{...e,geometry});};
 // Stage all selected roots, plus the deduplicated endpoint closure, from
 // the same immutable base. Road geometry is derived from junction records.
 for(const e of inventory.mandatoryEffects){
  m.spend();const original=old.get(e.id);
  if(e.kind==='accessPath')continue;
  mark(e);
  if(e.kind==='junction')replace(original,{...original.geometry,position:movedPoint(original.geometry.position)});
  else if(e.kind==='building')replace(original,{...original.geometry,transform:movedPoint(original.geometry.transform)});
  else if(e.kind==='parcel'){
   const ring=ps=>ps.map(movedPoint);
   replace(original,{...original.geometry,polygons:original.geometry.polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};})});
  }
 }
 // Solve each affected access path only once, using both original terminal
 // constraints and the complete staged road geometry. Do not run a solver.
 // If both anchors move rigidly, preserve every point and station by translation.
 // Otherwise keep the existing road terminal point fixed, remapping the
 // station using the established direct-translation primitive if necessary.
 for(const dep of inventory.affectedAccessPaths){
  m.spend();const path=old.get(dep.id),bs=dep.entrances,ts=dep.terminals;
  if(bs.length>1||ts.length>1||bs.length&&(!ts.length||bs[0].end===ts[0].end))nwGroupDirectFail('unsupported shared or incomplete access route: '+path.id);
  const b=bs[0],t=ts[0],points=path.geometry.points;
  if(b?.moves){
   const next=t?.roadMotion==='rigid'?points.map(movedPoint):[...points];
   if(t?.roadMotion!=='rigid'){const i=b.end==='start'?0:next.length-1;next[i]=movedPoint(points[i]);}
   replace(path,{...path.geometry,points:next});
   mark({id:path.id,kind:path.kind,action:'reshape',actor:'automated'});
  }
  if(t&&t.roadMotion!=='stationary'&&!(b?.moves&&t.roadMotion==='rigid')){
   const road=old.get(t.roadId),r=edges.get(t.id);
   if(road.geometry.interior.length)nwGroupDirectFail('curved provider remapping not supported');
   const [a,z]=nwMoveRoadEnds(road,after),p=points[t.end==='start'?0:points.length-1];
   const distance=nwMoveStation(a,z,p,road.payload.width,t.side);
   if(distance!==t.distance){
    changedEdges.set(r.id,{...r,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance}}});
    mark({id:r.id,kind:r.kind,action:'rebind',actor:'automated'});
   }
  }
 }
 // Only actual effects require write permissions. Preserve original-world
 // incident relationship guards, including unchanged associations.
 const list=[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const authority=nwCreateAuthority(w,m);
 for(const e of list){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of w.relations){
  m.spend();
  if(effects.has(r.id)||!effects.has(r.sourceId)&&!effects.has(r.targetId))continue;
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 const project={...base,world:{...w,entities:w.entities.map(e=>{m.spend();return after.get(e.id);}),relations:w.relations.map(r=>{m.spend();return changedEdges.get(r.id)||r;})}};
 // Exactly one final-state structural, geometry and relationship validation.
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:list,evidence};
}

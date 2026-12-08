import {nwRepairMovedRoadBridges} from './world-water.js';
import { NwDiagnosticError } from './world-diagnostic.js';
import { nwPosePoint } from './world-pose.js';
// RE-7C/D: simultaneous detached group candidate; no host or Apply authority.
import { nwCreateStructureMeter } from './world-structure.js';
import { nwInventoryGroupTranslation } from './world-group-intent.js';
import { nwMovePoint,nwMoveRoadEnds,nwMoveStation,nwMoveBentStation } from './world-transformation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwAccessGroupSameProvider,nwAccessGroupReassign,nwAccessGroupReviewed } from './world-access.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwGroupDirectFail(s,code='CANDIDATE_UNAVAILABLE',evidence={}){throw new NwDiagnosticError(code,('Native group direct: '+s).slice(0,1000),evidence,'group');}
export function nwStageGroupRoots(base,request,m){
 const inventory=nwInventoryGroupTranslation(base,request,m),{intent}=inventory,{dx,dy}=intent,w=base.world;
 const old=new Map(),after=new Map(),edges=new Map(),changedEdges=new Map(),effects=new Map();let hasBridges=false;
 for(const e of w.entities){m.spend();old.set(e.id,e);after.set(e.id,e);if((e.kind==='bridgeSpan'||e.kind==='waterBody'))hasBridges=true;}
 for(const r of w.relations){m.spend();edges.set(r.id,r);}
 const mark=e=>{m.spend();effects.set(e.id,e);};
 const movedPoint=p=>{
  m.spend();const q=nwMovePoint(p,dx,dy);
  if(dx&&q.x===p.x||dy&&q.y===p.y)nwGroupDirectFail('displacement below representable precision','GEOMETRIC_CONFLICT');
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
  else if(e.kind==='road'&&e.actor==='manual'&&original.geometry.interior.length)replace(original,{...original.geometry,interior:original.geometry.interior.map(movedPoint)});
  else if(e.kind==='building')replace(original,{...original.geometry,transform:movedPoint(original.geometry.transform)});
  else if(['parcel','region','settlement'].includes(e.kind)){
   const ring=ps=>ps.map(movedPoint);
   replace(original,{...original.geometry,polygons:original.geometry.polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};})});
  }
 }
 return {inventory,intent,old,after,edges,changedEdges,effects,mark,movedPoint,replace,hasBridges};
}
export function nwStageGroupAccessRecovery(base,request,m){
 const s=nwStageGroupRoots(base,request,m);
 return {...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return s.after.get(e.id);})}};
}
export function nwBuildGroupTranslation(base,request,m=nwCreateStructureMeter(),strategy='direct',authorityBase=base,reviewed=null,preferBetter=false){
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwGroupDirectFail('unsupported candidate strategy','INTERNAL_VERIFICATION_DEFECT');
 const {inventory,intent,old,after,edges,changedEdges,effects,mark,movedPoint,replace,hasBridges}=nwStageGroupRoots(base,request,m),{dx,dy}=intent,w=base.world;
 const repairGuards=new Set(),reassignments=[],reviewedRows=new Map();let repairs=0;
 const followerAuthority=inventory.stubFollowers.length?nwCreateAuthority(authorityBase.world,m):null;for(const f of inventory.stubFollowers)for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(followerAuthority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 if(reviewed!==null){
  if(strategy!=='alternate-provider'||!Array.isArray(reviewed)||!reviewed.length)nwGroupDirectFail('invalid reviewed alternate plan','INTERNAL_VERIFICATION_DEFECT');
  for(const row of reviewed){m.spend();if(!row||typeof row.connectionId!=='string'||reviewedRows.has(row.connectionId))nwGroupDirectFail('duplicate or invalid reviewed alternate','INTERNAL_VERIFICATION_DEFECT');reviewedRows.set(row.connectionId,row);}
 }
 const authority=nwCreateAuthority(authorityBase.world,m);
 for(const id of intent.targetIds){m.spend();const e=old.get(id);if(e.kind==='road'&&e.geometry.interior.length)nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'},{defaultAllowed:true});}
 // Solve each affected access path only once, using both original terminal
 // constraints and the complete staged road geometry. Do not run a solver.
 // If both anchors move rigidly, preserve every point and station by translation.
 // Otherwise keep the existing road terminal point fixed, remapping the
 // station using the established direct-translation primitive if necessary.
 for(const dep of inventory.affectedAccessPaths){
  m.spend();const path=old.get(dep.id),bs=dep.entrances,ts=dep.terminals;
  if(bs.length>1||ts.length>1||bs.length&&(!ts.length||bs[0].end===ts[0].end))nwGroupDirectFail('unsupported shared or incomplete access route: '+path.id,'CANDIDATE_UNSUPPORTED',{affectedRecordIds:[path.id]});
  const b=bs[0],t=ts[0],points=path.geometry.points;
  if(strategy!=='direct'&&!(b?.moves&&t?.roadMotion==='rigid')&&(b?.moves||t&&t.roadMotion!=='stationary')){
   if(bs.length!==1||ts.length!==1)nwGroupDirectFail('repair requires an exclusive complete route: '+path.id,'CANDIDATE_UNSUPPORTED',{affectedRecordIds:[path.id]});
   const binding=edges.get(b.id),r=edges.get(t.id),road=after.get(t.roadId);
   const mx=b.moves?dx:0,my=b.moves?dy:0;
   const row=reviewedRows.get(r.id);
   // C1c: admit bent providers only when the entire road network stays stationary.
   const allowBent=inventory.movedJunctionIds.length===0||strategy==='same-provider'&&road.geometry.interior.length>0;
   const validateRoutes=inventory.movedJunctionIds.length===0?true:'moving-network';
   const repair=strategy==='alternate-provider'?(reviewed===null?nwAccessGroupReassign(path,binding,r,road,after,mx,my,authority,m,false,allowBent,preferBetter,validateRoutes):nwAccessGroupReviewed(path,binding,r,road,after,mx,my,row,m,false,allowBent,true,validateRoutes)):nwAccessGroupSameProvider(path,binding,r,road,after,mx,my,m,false,allowBent,validateRoutes);
   if(row)reviewedRows.delete(r.id);
   const roadId=repair.roadId||road.id;
   for(const id of new Set([binding.id,road.id,roadId])){m.spend();repairGuards.add(id);}
   // Preserve original records and effect list for unchanged route/station.
   let differs=points.length!==repair.points.length;
   if(!differs)for(let j=0;j<points.length;j++){m.spend();const p=points[j],q=repair.points[j];if(p.x!==q.x||p.y!==q.y||p.z!==q.z)differs=true;}
   if(differs){replace(path,{...path.geometry,points:repair.points});mark({id:path.id,kind:path.kind,action:'reshape',actor:'automated'});repairs++;}
   if(roadId!==road.id||repair.station.distance!==t.distance||repair.station.side!==t.side){
    const replacement={...r,targetId:roadId,payload:{...r.payload,targetPort:repair.station}};
    // A stationary provider side change is also a reviewed reassignment.
    if(roadId!==road.id||strategy==='alternate-provider'&&validateRoutes===true&&repair.station.side!==t.side){m.spend();reassignments.push({connectionId:r.id,roadId,side:repair.station.side,distance:repair.station.distance});nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:replacement});}
    changedEdges.set(r.id,replacement);
    mark({id:r.id,kind:r.kind,action:'rebind',actor:'automated'});repairs++;
   }
   continue;
  }
  if(b?.moves){
   const next=t?.roadMotion==='rigid'?points.map(movedPoint):[...points];
   const binding=edges.get(b.id),consumer=after.get(binding.sourceId),port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
   if(!port)nwGroupDirectFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');
   const i=b.end==='start'?0:next.length-1;next[i]={...points[i],...nwPosePoint(port.point,consumer.geometry.transform)};
   replace(path,{...path.geometry,points:next});
   mark({id:path.id,kind:path.kind,action:'reshape',actor:'automated'});
  }
  if(t&&t.roadMotion!=='stationary'&&!(b?.moves&&t.roadMotion==='rigid')){
   const road=old.get(t.roadId),r=edges.get(t.id);
   const [a,z]=nwMoveRoadEnds(road,after),p=points[t.end==='start'?0:points.length-1];
   const distance=road.geometry.interior.length||a.x!==z.x&&a.y!==z.y?nwMoveBentStation(after.get(road.id),after,p,r.payload.targetPort,m):nwMoveStation(a,z,p,road.payload.width,t.side);
   if(distance!==t.distance){
    changedEdges.set(r.id,{...r,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance}}});
    mark({id:r.id,kind:r.kind,action:'rebind',actor:'automated'});
   }
  }
 }
 // Only actual effects require write permissions. Preserve original-world
 // incident relationship guards, including unchanged associations.
 const list=[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(reviewedRows.size)nwGroupDirectFail('unused reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
 if(strategy==='same-provider'&&!repairs)nwGroupDirectFail('no access repair changed');
 if(strategy==='alternate-provider'&&!reassignments.length)nwGroupDirectFail('no alternate provider required');
 for(const id of repairGuards){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 for(const e of list){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of w.relations){
  m.spend();
  if(effects.has(r.id)||!effects.has(r.sourceId)&&!effects.has(r.targetId))continue;
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 let project={...base,world:{...w,entities:w.entities.map(e=>{m.spend();return after.get(e.id);}),relations:w.relations.map(r=>{m.spend();return changedEdges.get(r.id)||r;})}};
 if(hasBridges){const completion=nwRepairMovedRoadBridges(base,project,m,intent);project=completion.project;for(const e of completion.effects){m.spend();list.push({...e,actor:'automated'});}list.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});}
 // Exactly one final-state structural, geometry and relationship validation.
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:list,evidence,...(strategy==='alternate-provider'?{reassignments}: {})};
}

import {nwBridgeJunctionFollowers} from './world-geometry.js';
import {nwRepairMovedRoadBridges} from './world-water.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import { nwPosePoint } from './world-pose.js';
import { nwAccessGroupSameProvider,nwAccessProviderRows,nwAccessRouteScore,nwCompareAccessScores } from './world-access.js';
import { nwRoadCentreline,nwRoadLocateStation,nwRoadSegmentMetrics } from './world-geometry.js';
import { NwDiagnosticError, nwIsEngineRefusal, nwDiagnosticCodeIs } from './world-diagnostic.js';
// NW-04 A: bounded explicit translations, no solver-selected writes.
// The host independently derives the exact reviewed result again at Apply.
import { nwCreateStructureMeter,NW_LIMITS,nwIsProceduralOrigin } from './world-structure.js';
import { nwValidateRelationships,nwValidateExclusiveAccessRoute,nwPreflightMovementTerminal } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
function nwMoveFail(message,code='CANDIDATE_UNAVAILABLE',evidence={}){throw new NwDiagnosticError(code,('Native move: '+message).slice(0,1000),evidence,'move');}
export function nwMovePoint(p,dx,dy){return {...p,x:p.x+dx||0,y:p.y+dy||0};}
function nwMoveIntent(q){
 if(!q||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwMoveFail('invalid or zero displacement (outside native translation envelope)','INVALID_INPUT');
 return Object.freeze({targetId:q.targetId,dx:q.dx||0,dy:q.dy||0});
}
function nwMoveSorted(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
export function nwMovePolicy(w,effects,targetId,m){
 const authority=nwCreateAuthority(w,m),targets=new Set(effects.map(e=>e.id));
 for(const e of effects){m.spend();nwRequireAuthority(authority,{...e,actor:e.id===targetId?'manual':'automated'},{defaultAllowed:true});}
 // Incident associations may carry a function lock even if their stored
 // bytes do not change. Retain conservative guard for this capability.
 for(const r of w.relations){
  m.spend();if(!targets.has(r.sourceId)&&!targets.has(r.targetId)||targets.has(r.id))continue;
  const result=authority.resolve({targetId:r.id,actor:'automated',action:'rebind',defaultAllowed:true,guard:true});
  if(!result.allowed)nwMoveFail((result.reason==='hard-lock'?'protected incident relationship':'incident relationship permission denied')+': '+r.id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[r.id]});
 }
}
export function nwMoveRoadEnds(road,es){return [es.get(road.payload.startId).geometry.position,es.get(road.payload.endId).geometry.position];}
export function nwMoveStation(a,b,p,width,side){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!len)nwMoveFail('access station remapping needs nondegenerate road','MOVE_STATION_CONFLICT');
 const ux=dx/len,uy=dy/len,sign=side==='left'?1:-1,r=width/2;
 const distance=(p.x-a.x)*ux+(p.y-a.y)*uy;
 const x=a.x+ux*distance-uy*r*sign,y=a.y+uy*distance+ux*r*sign;
 if(Math.hypot(x-p.x,y-p.y)>0.001||distance<=0.001||distance>=len-0.001)nwMoveFail('road move would disconnect an existing access station','MOVE_STATION_CONFLICT');
 return distance;
}
// Locate a fixed access terminal against the complete staged centreline.
// Oblique straight roads use the same unique-station witness as bent roads.
// Require a unique interior station, preserving the original exact locator
// when its represented distance still resolves to the same physical point.
export function nwMoveBentStation(road,es,p,old,m){
 const points=nwRoadCentreline(road,es),matches=[];
 const same=w=>typeof w!=='string'&&Math.hypot(w.point.x-p.x,w.point.y-p.y)<=.001;
 const previous=nwRoadLocateStation(points,old.distance,old.side,road.payload.width,.001,m);
 let prefix=0;
 for(let k=0;k<points.length-1;k++){
  m.spend();const {a,b,length,end}=nwRoadSegmentMetrics(points,k,prefix);
  if(length>0){
   const along=((p.x-a.x)*(b.x-a.x)+(p.y-a.y)*(b.y-a.y))/length;
   if(along>.001&&length-along>.001){
    const distance=same(previous)&&previous.segment===k?old.distance:prefix+along;
    const witness=nwRoadLocateStation(points,distance,old.side,road.payload.width,.001,m);
    if(same(witness)&&witness.segment===k)matches.push(distance);
   }
  }
  prefix=end;
 }
 if(matches.length!==1)nwMoveFail('road move requires unique continuing access station','MOVE_STATION_CONFLICT');
 return matches[0];
}
// Repair existing exclusive generated routes. Keep the entrance and its
// departure direction. A reviewed alternate can change the terminal side
// according to its directed road geometry, without changing the binding.
function nwMoveRepairRoute(w,es,after,road,path,r,m,side=r.payload.targetPort.side){
 const bindings=[],connections=[];
 for(const edge of w.relations){
  m.spend();
  if(edge.kind==='access-binding'&&edge.targetId===path.id)bindings.push(edge);
  if(edge.kind==='connection'&&edge.sourceId===path.id)connections.push(edge);
 }
 const binding=bindings[0],end=r.payload.sourcePort.end,points=path.geometry.points;
 const accessEvidence={affectedRecordIds:[road.id,path.id,r.id,...(binding?[binding.id,binding.sourceId]:[])]};
 if(!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||road.payload.rights!=='public'||bindings.length!==1||connections.length!==1||binding.payload.providerPort.end===end||points.length<2||points.length>4)
  nwMoveFail('only exclusive generated or reconstructed public entrance routes supported for road repair','CANDIDATE_UNSUPPORTED');
 const entry=end==='end'?points[0]:points.at(-1),departure=end==='end'?points[1]:points.at(-2);
 const vx=departure.x-entry.x,vy=departure.y-entry.y;
 if(road.geometry.interior.length||points.length===4||vx!==0&&vy!==0){
  let repair;
  try{repair=nwAccessGroupSameProvider(path,binding,{...r,targetId:road.id,payload:{...r.payload,targetPort:{...r.payload.targetPort,side}}},after.get(road.id),after,0,0,m,false,road.geometry.interior.length>0);}
  catch(error){if(!nwIsEngineRefusal(error,'access'))throw error;nwMoveFail(error.message,'MOVE_ALTERNATE_CONFLICT',{affectedRecordIds:[path.id]});}
  const authority=nwCreateAuthority(w,m);
  for(const id of new Set([binding.id,r.targetId,road.id]))nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
  if(road.id!==r.targetId){nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true});nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:{...r,targetId:road.id}});}
  return {points:repair.points,distance:repair.station.distance};
 }

 // Parallel departure requires a turn; use the shared locally validated
 // sampler for that specific gap. Preserve the established alternate-road
 // priority when the ordinary projected station leaves the road span.
 const fallback=()=>{
  let repair;
  try{repair=nwAccessGroupSameProvider(path,binding,{...r,targetId:road.id,payload:{...r.payload,targetPort:{...r.payload.targetPort,side}}},after.get(road.id),after,0,0,m,false,true,true);}
  catch(error){if(!nwIsEngineRefusal(error,'access'))throw error;nwMoveFail(error.message,'MOVE_ALTERNATE_CONFLICT',{affectedRecordIds:[path.id]});}
  const authority=nwCreateAuthority(w,m);
  for(const id of new Set([binding.id,r.targetId,road.id]))nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
  if(road.id!==r.targetId){nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true});nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:{...r,targetId:road.id}});}
  return {points:repair.points,distance:repair.station.distance};
 };
 if((vx===0)===(vy===0))nwMoveFail('road repair requires cardinal entrance departure','CANDIDATE_UNSUPPORTED');
 const dx=Math.sign(vx),dy=Math.sign(vy),[a,b]=nwMoveRoadEnds(road,after);
 const len=Math.hypot(b.x-a.x,b.y-a.y),sign=side==='left'?1:-1;
 if(!len)nwMoveFail('degenerate provider','MOVE_ALTERNATE_CONFLICT');
 const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,nx=-uy*sign,ny=ux*sign;
 const height=(entry.x-a.x)*nx+(entry.y-a.y)*ny-road.payload.width/2;
 const approach=-(dx*nx+dy*ny),radius=path.payload.width/2;
 if(approach<0||height<=radius+0.001)nwMoveFail('entrance cannot reach original road side','MOVE_ALTERNATE_CONFLICT',accessEvidence);
 if(approach===0)return fallback();
 const straight=dx===-nx&&dy===-ny;
 const travel=straight?0:height/(2*approach);
 const bend={...entry,x:entry.x+dx*travel||0,y:entry.y+dy*travel||0};
 const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
 if(distance<=radius+0.001||len-distance<=radius+0.001)nwMoveFail('repaired road station outside usable span','MOVE_ALTERNATE_CONFLICT',accessEvidence);
 const terminal={...entry,x:a.x+ux*distance+nx*road.payload.width/2||0,y:a.y+uy*distance+ny*road.payload.width/2||0};
 if(!straight&&(travel<=radius+0.001||Math.hypot(terminal.x-bend.x,terminal.y-bend.y)<=radius+0.001))nwMoveFail('insufficient entrance or terminal clearance','MOVE_ALTERNATE_CONFLICT',accessEvidence);
 const next=straight?[entry,terminal]:[entry,bend,terminal];
 const authority=nwCreateAuthority(w,m);
 for(const id of new Set([binding.id,r.targetId,road.id]))nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 if(road.id!==r.targetId){
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true});
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:{...r,targetId:road.id}});
 }
 return {points:end==='end'?next:next.reverse(),distance};
}
// Admit each repaired route against the staged roads and buildings before
// ranking providers. Final joint validation and original authority remain mandatory.
function nwMoveValidatedRepair(w,es,after,road,path,r,m,side=r.payload.targetPort.side){
 const binding=w.relations.find(edge=>{m.spend();return edge.kind==='access-binding'&&edge.targetId===path.id;});
 const validate=repair=>{
  const proposed={...path,geometry:{...path.geometry,points:repair.points}};
  const connection={...r,targetId:road.id,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance:repair.distance,side}}};
  try{nwValidateExclusiveAccessRoute(proposed,binding,connection,after,m);}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;nwMoveFail(error.message,'MOVE_ALTERNATE_CONFLICT',{affectedRecordIds:[path.id,road.id]});}
  return repair;
 };
 try{return validate(nwMoveRepairRoute(w,es,after,road,path,r,m,side));}
 catch(error){
  // The established ordinary route and alternate ranking are unchanged.
  // An exclusive original straight provider with an existing bent route
  // may reuse the qualified group fixed-entrance recovery after refusal.
  if(!nwDiagnosticCodeIs(error,'MOVE_ALTERNATE_CONFLICT')||road.id!==r.targetId||side!==r.payload.targetPort.side||road.geometry.interior.length||path.geometry.points.length<3)throw error;
  let recovered;
  try{recovered=nwAccessGroupSameProvider(path,binding,r,after.get(road.id),after,0,0,m,false,false,'moving-network');}
  catch(e){if(!nwIsEngineRefusal(e,'access'))throw e;throw error;}
  const authority=nwCreateAuthority(w,m);
  for(const id of [binding.id,r.targetId])nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
  return validate({points:recovered.points,distance:recovered.station.distance});
 }
}
function nwMoveAlternateGeometry(e){return nwDiagnosticCodeIs(e,'MOVE_ALTERNATE_CONFLICT');}
function nwMoveAlternate(w,es,after,path,r,m,reviewed){
 const candidates=[];
 if(es.get(r.targetId)?.geometry.interior.length)nwMoveFail('bent road alternate provider recovery deferred','CANDIDATE_UNSUPPORTED');
 if(reviewed){
  const road=es.get(reviewed.roadId);
  if(road?.kind!=='road'||road.id===r.targetId||road.geometry.interior.length||!['left','right'].includes(reviewed.side))nwMoveFail('invalid reviewed alternate road','INTERNAL_VERIFICATION_DEFECT');
  return {...nwMoveValidatedRepair(w,es,after,road,path,r,m,reviewed.side),roadId:road.id,side:reviewed.side};
 }
 // Bounded locally validated discovery only. Final joint world validation
 // remains authoritative; no combinatorial retry or obstruction bypass.
 const entry=path.geometry.points[r.payload.sourcePort.end==='end'?0:path.geometry.points.length-1];
 for(const {road,proximity} of nwAccessProviderRows(after,entry,m)){
  m.spend();if(road.id===r.targetId||road.geometry.interior.length)continue;
  for(const side of ['left','right']){
   m.spend();
   try{
    const p=nwMoveValidatedRepair(w,es,after,road,path,r,m,side);
    const score=nwAccessRouteScore(p.points,road.id,r.targetId,m,proximity);
    candidates.push({...p,roadId:road.id,side,score});
   }catch(e){if(!nwMoveAlternateGeometry(e)&&!nwIsEngineRefusal(e,'authority'))throw e;}
  }
 }
 candidates.sort((a,b)=>{m.spend();return nwCompareAccessScores(a.score,b.score)||(a.side<b.side?-1:a.side>b.side?1:0);});
 if(!candidates.length)nwMoveFail('no eligible alternate road station');
 return candidates[0];
}
export function nwBuildTranslation(base,request,m=nwCreateStructureMeter(),repairRoadAccess=false,alternate=null,allowNoRepair=false,researchTerminalPreflight=false){
 const intent=nwMoveIntent(request),{dx,dy}=intent,w=base.world,es=new Map(),changed=new Map(),relations=new Map(),effects=new Map();
 let hasBridges=false;for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan'||e.kind==='waterBody')hasBridges=true;}
 const reassignments=[],reviewed=new Map();
 if(alternate&&!repairRoadAccess)nwMoveFail('alternate requires road repair','INTERNAL_VERIFICATION_DEFECT');
 if(alternate&&!alternate.discover){
  if(!Array.isArray(alternate.reassignments))nwMoveFail('invalid reviewed alternate list','INTERNAL_VERIFICATION_DEFECT');
  for(const row of alternate.reassignments){m.spend();if(!row||typeof row.connectionId!=='string'||reviewed.has(row.connectionId))nwMoveFail('duplicate reviewed alternate','INTERNAL_VERIFICATION_DEFECT');reviewed.set(row.connectionId,row);}
 }
 const target=es.get(intent.targetId);
 if(repairRoadAccess&&!['road','junction'].includes(target?.kind))nwMoveFail('road repair requires a road or junction','INTERNAL_VERIFICATION_DEFECT');
 if(!target||!['parcel','building','junction','road','region','settlement'].includes(target.kind))nwMoveFail('select a parcel, building, junction or road','INVALID_INPUT');
 function effect(id,kind,action){effects.set(id,{id,kind,action});}
 function replace(e,g,action){m.spend();changed.set(e.id,{...e,geometry:g});effect(e.id,e.kind,action);}
 function translatePoint(e){replace(e,{...e.geometry,position:nwMovePoint(e.geometry.position,dx,dy)},'translate');}
 const g=target.geometry;
 if(['parcel','region','settlement'].includes(target.kind)){
  const ring=ps=>ps.map(p=>{m.spend();return nwMovePoint(p,dx,dy);});
  replace(target,{...g,polygons:g.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))},'translate');
 }else if(target.kind==='building'){
  replace(target,{...g,transform:nwMovePoint(g.transform,dx,dy)},'translate');
  for(const r of w.relations){
   m.spend();if(r.kind!=='access-binding'||r.sourceId!==target.id)continue;
   const path=es.get(r.targetId);
   if(path.kind!=='accessPath')nwMoveFail('unsupported building provider','CANDIDATE_UNSUPPORTED');
   const points=[...path.geometry.points],i=r.payload.providerPort.end==='start'?0:points.length-1;
   const port=target.payload.ports.find(p=>{m.spend();return p.key===r.payload.entrance.key;});
   if(!port)nwMoveFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');
   points[i]={...points[i],...nwPosePoint(port.point,changed.get(target.id).geometry.transform)};
   replace(path,{...path.geometry,points},'reshape');
  }
 }else{
  if(target.kind==='junction')translatePoint(target);
  else{
   if(g.interior.length){
    const authority=nwCreateAuthority(w,m);
    nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
    replace(target,{...g,interior:g.interior.map(p=>{m.spend();return nwMovePoint(p,dx,dy);})},'translate');
   }else effect(target.id,'road','translate');
   for(const id of [target.payload.startId,target.payload.endId])translatePoint(es.get(id));
  }
  const movedJunctions=new Set(changed.keys());
  const stubFollowers=nwBridgeJunctionFollowers(w,movedJunctions,new Set([target.id]),m,es),followerRoads=new Set(stubFollowers.map(f=>f.roadId)),followerAuthority=stubFollowers.length?nwCreateAuthority(w,m):null;
  for(const f of stubFollowers){for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(followerAuthority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}translatePoint(es.get(f.junctionId));movedJunctions.add(f.junctionId);}
  const after=new Map(es);for(const [id,e] of changed)after.set(id,e);
  const affectedRoads=new Set();
  for(const road of w.entities){
   m.spend();if(road.kind!=='road'||(!movedJunctions.has(road.payload.startId)&&!movedJunctions.has(road.payload.endId)))continue;
   affectedRoads.add(road.id);if(road.id!==target.id)effect(road.id,'road',followerRoads.has(road.id)?'translate':'reshape');
  }
  for(const r of w.relations){
   m.spend();if(r.kind!=='connection'||!affectedRoads.has(r.targetId))continue;
   const road=es.get(r.targetId),path=es.get(r.sourceId);
   const p=path.geometry.points[r.payload.sourcePort.end==='start'?0:path.geometry.points.length-1];
   const [a,b]=nwMoveRoadEnds(road,after),old=r.payload.targetPort;
   let distance,roadId=road.id,side=old.side;
   try{distance=road.geometry.interior.length||a.x!==b.x&&a.y!==b.y?nwMoveBentStation(after.get(road.id),after,p,old,m):nwMoveStation(a,b,p,road.payload.width,old.side);}
   catch(e){
    if(!repairRoadAccess||!nwDiagnosticCodeIs(e,'MOVE_STATION_CONFLICT')){
     if(nwDiagnosticCodeIs(e,'MOVE_STATION_CONFLICT')){
      const ids=[road.id,path.id,r.id];for(const edge of w.relations){m.spend();if(edge.kind==='access-binding'&&edge.targetId===path.id)ids.push(edge.id,edge.sourceId);}
      throw new NwDiagnosticError(e.diagnostic.code,e.message,{affectedRecordIds:ids},'move');
     }
     throw e;
    }
    let repair;
    try{repair=nwMoveValidatedRepair(w,es,after,road,path,r,m);}
    catch(error){
     if(!alternate||!nwMoveAlternateGeometry(error))throw error;
     const row=reviewed.get(r.id);
     if(!alternate.discover&&!row)nwMoveFail('missing reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
     repair=nwMoveAlternate(w,es,after,path,r,m,row);
     roadId=repair.roadId;side=repair.side;
     reassignments.push({connectionId:r.id,roadId,side});
    }
    distance=repair.distance;
    if(JSON.stringify(repair.points)!==JSON.stringify(path.geometry.points))replace(path,{...path.geometry,points:repair.points},'reshape');
   }
   if(distance!==old.distance||roadId!==road.id||side!==old.side){relations.set(r.id,{...r,targetId:roadId,payload:{...r.payload,targetPort:{...old,distance,side}}});effect(r.id,r.kind,'rebind');}
  }
 }
 if(alternate){
  if(!reassignments.length)nwMoveFail('no alternate provider required');
  if(!alternate.discover&&JSON.stringify(reassignments)!==JSON.stringify(alternate.reassignments))nwMoveFail('reviewed alternate inventory differs','INTERNAL_VERIFICATION_DEFECT');
 }else if(repairRoadAccess&&!allowNoRepair&&![...effects.values()].some(e=>e.kind==='accessPath'))nwMoveFail('no access route requires repair');
 const list=nwMoveSorted(effects.values());
 nwMovePolicy(w,list,intent.targetId,m);
 if(repairRoadAccess)for(const e of list){m.spend();e.actor=e.id===intent.targetId?'manual':'automated';}
 if(researchTerminalPreflight&&!repairRoadAccess&&target.kind==='building')nwPreflightMovementTerminal(w,target,changed,es,m);
 // Exact bounded copy-on-write replacement: identity, ownership, policies
 // and all untouched entities are preserved. No create/retire/reconstruction.
 const entities=w.entities.map(e=>{m.spend();return changed.get(e.id)||e;});
 const edges=w.relations.map(e=>{m.spend();return relations.get(e.id)||e;});
 let project={...base,world:{...w,entities,relations:edges}},actual=list;
 if(hasBridges&&['road','junction','building'].includes(target.kind)){
  const completion=nwRepairMovedRoadBridges(base,project,m,intent);project=completion.project;
  if(completion.effects.length){
   // Retired bridges were guarded against the original accepted world by
   // completion; surviving/created companions still use destination scope.
   nwMovePolicy(project.world,completion.effects.filter(e=>{m.spend();return e.action!=='retire';}),intent.targetId,m);actual=nwMoveSorted([...list,...completion.effects.map(e=>repairRoadAccess?{...e,actor:'automated'}:e)]);
  }
 }
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:actual,evidence,...(alternate?{reassignments}:{})};
}

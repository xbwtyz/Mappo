// NW-04 A: bounded explicit translations, no solver-selected writes.
// The host independently derives the exact reviewed result again at Apply.
import { nwCreateStructureMeter,NW_LIMITS,nwIsProceduralOrigin } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
const NW_MOVE_MAX=100;
function nwMoveFail(message){throw Error('Native move: '+message);}
export function nwMovePoint(p,dx,dy){return {...p,x:p.x+dx||0,y:p.y+dy||0};}
function nwMoveIntent(q){
 if(!q||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_MOVE_MAX||Math.abs(q.dy)>NW_MOVE_MAX||(!q.dx&&!q.dy))nwMoveFail('invalid or zero displacement (maximum 100 m per axis)');
 return Object.freeze({targetId:q.targetId,dx:q.dx||0,dy:q.dy||0});
}
function nwMoveSorted(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
function nwMovePolicy(w,effects,targetId,m){
 const authority=nwCreateAuthority(w,m),targets=new Set(effects.map(e=>e.id));
 for(const e of effects){m.spend();nwRequireAuthority(authority,{...e,actor:e.id===targetId?'manual':'automated'},{defaultAllowed:true});}
 // Incident associations may carry a function lock even if their stored
 // bytes do not change. Retain conservative guard for this capability.
 for(const r of w.relations){
  m.spend();if(!targets.has(r.sourceId)&&!targets.has(r.targetId)||targets.has(r.id))continue;
  const result=authority.resolve({targetId:r.id,actor:'automated',action:'rebind',defaultAllowed:true,guard:true});
  if(!result.allowed)nwMoveFail((result.reason==='hard-lock'?'protected incident relationship':'incident relationship permission denied')+': '+r.id);
 }
}
export function nwMoveRoadEnds(road,es){return [es.get(road.payload.startId).geometry.position,es.get(road.payload.endId).geometry.position];}
export function nwMoveStation(a,b,p,width,side){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!len||dx!==0&&dy!==0)nwMoveFail('access station remapping needs straight axis-aligned road');
 const ux=dx/len,uy=dy/len,sign=side==='left'?1:-1,r=width/2;
 const distance=(p.x-a.x)*ux+(p.y-a.y)*uy;
 const x=a.x+ux*distance-uy*r*sign,y=a.y+uy*distance+ux*r*sign;
 if(Math.hypot(x-p.x,y-p.y)>0.001||distance<=0.001||distance>=len-0.001)nwMoveFail('road move would disconnect an existing access station');
 return distance;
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
 if(!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||road.payload.rights!=='public'||bindings.length!==1||connections.length!==1||binding.payload.providerPort.end===end||points.length<2||points.length>3)
  nwMoveFail('only exclusive generated or reconstructed public entrance routes supported for road repair');
 const entry=end==='end'?points[0]:points.at(-1),departure=end==='end'?points[1]:points.at(-2);
 const vx=departure.x-entry.x,vy=departure.y-entry.y;
 if((vx===0)===(vy===0))nwMoveFail('road repair requires cardinal entrance departure');
 const dx=Math.sign(vx),dy=Math.sign(vy),[a,b]=nwMoveRoadEnds(road,after);
 const len=Math.hypot(b.x-a.x,b.y-a.y),sign=side==='left'?1:-1;
 if(!len)nwMoveFail('degenerate provider');
 const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,nx=-uy*sign,ny=ux*sign;
 const height=(entry.x-a.x)*nx+(entry.y-a.y)*ny-road.payload.width/2;
 const approach=-(dx*nx+dy*ny),radius=path.payload.width/2;
 if(approach<=0||height<=radius+0.001)nwMoveFail('entrance cannot reach original road side');
 const straight=dx===-nx&&dy===-ny;
 const travel=straight?0:height/(2*approach);
 const bend={...entry,x:entry.x+dx*travel||0,y:entry.y+dy*travel||0};
 const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
 if(distance<=radius+0.001||len-distance<=radius+0.001)nwMoveFail('repaired road station outside usable span');
 const terminal={...entry,x:a.x+ux*distance+nx*road.payload.width/2||0,y:a.y+uy*distance+ny*road.payload.width/2||0};
 if(!straight&&(travel<=radius+0.001||Math.hypot(terminal.x-bend.x,terminal.y-bend.y)<=radius+0.001))nwMoveFail('insufficient entrance or terminal clearance');
 const next=straight?[entry,terminal]:[entry,bend,terminal];
 const authority=nwCreateAuthority(w,m);
 for(const id of new Set([binding.id,r.targetId,road.id]))nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 if(road.id!==r.targetId){
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true});
  nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:{...r,targetId:road.id}});
 }
 return {points:end==='end'?next:next.reverse(),distance};
}
function nwMoveAlternateGeometry(e){return /^Native move: (entrance cannot reach|repaired road station outside|insufficient entrance|degenerate provider)/.test(e.message);}
function nwMoveAlternate(w,es,after,path,r,m,reviewed){
 const candidates=[];
 if(reviewed){
  const road=es.get(reviewed.roadId);
  if(road?.kind!=='road'||road.id===r.targetId||road.geometry.interior.length||!['left','right'].includes(reviewed.side))nwMoveFail('invalid reviewed alternate road');
  return {...nwMoveRepairRoute(w,es,after,road,path,r,m,reviewed.side),roadId:road.id,side:reviewed.side};
 }
 // Bounded geometric discovery only. Final joint world validation remains
 // authoritative; no combinatorial retry or obstruction bypass.
 for(const road of w.entities){
  m.spend();if(road.kind!=='road'||road.id===r.targetId||road.payload.rights!=='public'||road.geometry.interior.length)continue;
  for(const side of ['left','right']){
   m.spend();
   try{
    const p=nwMoveRepairRoute(w,es,after,road,path,r,m,side);
    let length=0;for(let j=1;j<p.points.length;j++){m.spend();length+=Math.hypot(p.points[j].x-p.points[j-1].x,p.points[j].y-p.points[j-1].y);}
    candidates.push({...p,roadId:road.id,side,length});
   }catch(e){if(!nwMoveAlternateGeometry(e)&&!/^Native authority:/.test(e.message))throw e;}
  }
 }
 candidates.sort((a,b)=>{m.spend();return a.length-b.length||(a.roadId<b.roadId?-1:a.roadId>b.roadId?1:a.side<b.side?-1:a.side>b.side?1:0);});
 if(!candidates.length)nwMoveFail('no eligible alternate road station');
 return candidates[0];
}
export function nwBuildTranslation(base,request,m=nwCreateStructureMeter(),repairRoadAccess=false,alternate=null,allowNoRepair=false){
 const intent=nwMoveIntent(request),{dx,dy}=intent,w=base.world,es=new Map(),changed=new Map(),relations=new Map(),effects=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const reassignments=[],reviewed=new Map();
 if(alternate&&!repairRoadAccess)nwMoveFail('alternate requires road repair');
 if(alternate&&!alternate.discover){
  if(!Array.isArray(alternate.reassignments))nwMoveFail('invalid reviewed alternate list');
  for(const row of alternate.reassignments){m.spend();if(!row||typeof row.connectionId!=='string'||reviewed.has(row.connectionId))nwMoveFail('duplicate reviewed alternate');reviewed.set(row.connectionId,row);}
 }
 const target=es.get(intent.targetId);
 if(repairRoadAccess&&!['road','junction'].includes(target?.kind))nwMoveFail('road repair requires a road or junction');
 if(!target||!['parcel','building','junction','road'].includes(target.kind))nwMoveFail('select a parcel, building, junction or road');
 function effect(id,kind,action){effects.set(id,{id,kind,action});}
 function replace(e,g,action){m.spend();changed.set(e.id,{...e,geometry:g});effect(e.id,e.kind,action);}
 function translatePoint(e){replace(e,{...e.geometry,position:nwMovePoint(e.geometry.position,dx,dy)},'translate');}
 const g=target.geometry;
 if(target.kind==='parcel'){
  const ring=ps=>ps.map(p=>{m.spend();return nwMovePoint(p,dx,dy);});
  replace(target,{...g,polygons:g.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))},'translate');
 }else if(target.kind==='building'){
  replace(target,{...g,transform:nwMovePoint(g.transform,dx,dy)},'translate');
  for(const r of w.relations){
   m.spend();if(r.kind!=='access-binding'||r.sourceId!==target.id)continue;
   const path=es.get(r.targetId);
   if(path.kind!=='accessPath')nwMoveFail('unsupported building provider');
   const points=[...path.geometry.points],i=r.payload.providerPort.end==='start'?0:points.length-1;
   points[i]=nwMovePoint(points[i],dx,dy);
   replace(path,{...path.geometry,points},'reshape');
  }
 }else{
  if(target.kind==='junction')translatePoint(target);
  else{
   if(g.interior.length)nwMoveFail('curved road translation not yet supported');
   effect(target.id,'road','translate');
   for(const id of [target.payload.startId,target.payload.endId])translatePoint(es.get(id));
  }
  const movedJunctions=new Set(changed.keys());
  const after=new Map(es);for(const [id,e] of changed)after.set(id,e);
  const affectedRoads=new Set();
  for(const road of w.entities){
   m.spend();if(road.kind!=='road'||(!movedJunctions.has(road.payload.startId)&&!movedJunctions.has(road.payload.endId)))continue;
   affectedRoads.add(road.id);if(road.id!==target.id)effect(road.id,'road','reshape');
  }
  for(const r of w.relations){
   m.spend();if(r.kind!=='connection'||!affectedRoads.has(r.targetId))continue;
   const road=es.get(r.targetId),path=es.get(r.sourceId);
   if(road.geometry.interior.length)nwMoveFail('curved provider remapping not yet supported');
   const p=path.geometry.points[r.payload.sourcePort.end==='start'?0:path.geometry.points.length-1];
   const [a,b]=nwMoveRoadEnds(road,after),old=r.payload.targetPort;
   let distance,roadId=road.id,side=old.side;
   try{distance=nwMoveStation(a,b,p,road.payload.width,old.side);}
   catch(e){
    if(!repairRoadAccess||!/^Native move: (access station remapping|road move would disconnect)/.test(e.message))throw e;
    let repair;
    try{repair=nwMoveRepairRoute(w,es,after,road,path,r,m);}
    catch(error){
     if(!alternate||!nwMoveAlternateGeometry(error))throw error;
     const row=reviewed.get(r.id);
     if(!alternate.discover&&!row)nwMoveFail('missing reviewed alternate');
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
  if(!alternate.discover&&JSON.stringify(reassignments)!==JSON.stringify(alternate.reassignments))nwMoveFail('reviewed alternate inventory differs');
 }else if(repairRoadAccess&&!allowNoRepair&&![...effects.values()].some(e=>e.kind==='accessPath'))nwMoveFail('no access route requires repair');
 const list=nwMoveSorted(effects.values());
 nwMovePolicy(w,list,intent.targetId,m);
 if(repairRoadAccess)for(const e of list){m.spend();e.actor=e.id===intent.targetId?'manual':'automated';}
 // Exact bounded copy-on-write replacement: identity, ownership, policies
 // and all untouched entities are preserved. No create/retire/reconstruction.
 const entities=w.entities.map(e=>{m.spend();return changed.get(e.id)||e;});
 const edges=w.relations.map(e=>{m.spend();return relations.get(e.id)||e;});
 const project={...base,world:{...w,entities,relations:edges}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:list,evidence,...(alternate?{reassignments}:{})};
}

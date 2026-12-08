import {nwRepairMovedRoadBridges} from './world-water.js';
import {nwBridgeJunctionFollowers} from './world-geometry.js';
import {nwVerifyMovingBridges} from './world-transaction-delta.js';
import { nwMoveBentStation } from './world-transformation.js';
import { nwPosePoint } from './world-pose.js';
import {nwVerifyAccessRecoveryCollection} from './world-access-recovery.js';
import {nwStageGroupAccessRecovery,nwBuildGroupTranslation} from './world-group-translation.js';
import { nwAccessGroupSameProvider,nwAccessGroupReviewed } from './world-access.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// RE-7E1: independently derive non-destructive group admission from
// original graph, intent and actual delta. Never call the candidate builder,
// its staged roots, inventory, strategy discovery or proposed effect list.
import { nwCreateStructureMeter,nwIsProceduralOrigin } from './world-structure.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import {nwVerifyComposedCrossroads} from './world-crossroads.js';
import {nwStageGroupRoots} from './world-group-translation.js';
import { nwGeometryWorldPolygons,nwGeometryPolygonsContact,nwGeometryPathHitsPolygons } from './world-geometry.js';
import { NW_CLEARANCE_LIMIT } from './world-clearance.js';
function nwGroupDeltaFail(s,code='INTERNAL_VERIFICATION_DEFECT',evidence={}){throw new NwDiagnosticError(code,('Native group delta: '+s).slice(0,1000),evidence,'verification');}
function nwGroupDeltaEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);
 m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
// Archive canonicalization changes property insertion order. For a road
// station, compare the preserved fields separately from reviewed values,
// retaining unexpected fields for rejection rather than normalizing them away.
function nwGroupDeltaStationSemantics(edge,m){
 m.spend();
 const {distance,side,...fixed}=edge.payload.targetPort;
 return {...edge,targetId:null,payload:{...edge.payload,targetPort:fixed}};
}
function nwGroupDeltaIndex(records,m){
 const map=new Map();
 for(const r of records){m.spend();if(map.has(r.id))nwGroupDeltaFail('duplicate record: '+r.id);map.set(r.id,r);}
 return map;
}
function nwGroupDeltaPush(map,key,r,m){m.spend();const list=map.get(key)||[];list.push(r);map.set(key,list);}
function nwGroupDeltaSorted(rows,m,key=x=>x.id){
 return [...rows].sort((a,b)=>{m.spend();const x=key(a),y=key(b);return x<y?-1:x>y?1:0;});
}
// Derive a repaired route from the original cardinal doorway, final road
// and actual station. No search: prove the admissible one-bend contract
// independently using the road normal and the actual terminal projection.
function nwGroupDeltaRepair(path,binding,edge,originalRoad,road,positions,move,i,newPath,newEdge,m,allowBent=false,validateRoutes=false){
 const old=path.geometry.points,q=newPath.geometry.points;
 if(!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||originalRoad?.payload.rights!=='public'||road?.kind!=='road'||road.payload.rights!=='public'||(!allowBent&&road.geometry.interior.length)||old.length<2||old.length>4||q.length<2||q.length>4||binding.payload.providerPort.end===edge.payload.sourcePort.end)nwGroupDeltaFail('ineligible repaired route');
 const forward=binding.payload.providerPort.end==='start',p=forward?old:[...old].reverse(),r=forward?q:[...q].reverse();
 const vx=p[1].x-p[0].x,vy=p[1].y-p[0].y;
 const consumer=positions.get(binding.sourceId);
 const start=positions.get(road.payload.startId).geometry.position,end=positions.get(road.payload.endId).geometry.position;
 const parallel=validateRoutes==='moving-network'&&!road.geometry.interior.length&&vx*(end.y-start.y)===vy*(end.x-start.x);
 // Bent or parallel provider admission uses the same fixed-provider geometry kernel
 // with independently derived original records and actual staged roots.
 // No candidate builder, provider discovery or proposed effects trusted.
 if(validateRoutes===true||parallel||(allowBent&&(road.geometry.interior.length||originalRoad.geometry.interior.length))||old.length===4||vx!==0&&vy!==0||consumer.geometry.transform.rotation!==0){
  const dx=move?i.dx:0,dy=move?i.dy:0,alternate=road.id!==originalRoad.id||validateRoutes===true&&newEdge.payload.targetPort.side!==edge.payload.targetPort.side;
  const row=alternate?{connectionId:edge.id,roadId:road.id,side:newEdge.payload.targetPort.side,distance:newEdge.payload.targetPort.distance}:null;
  const repair=alternate?nwAccessGroupReviewed(path,binding,edge,positions.get(originalRoad.id),positions,dx,dy,row,m,false,allowBent,true,validateRoutes):nwAccessGroupSameProvider(path,binding,edge,road,positions,dx,dy,m,false,allowBent,validateRoutes);
  const station=newEdge.payload.targetPort;
  m.spend();
  if(!nwGroupDeltaEqual(repair.points,q,m)||repair.station.kind!==station.kind||repair.station.distance!==station.distance||repair.station.side!==station.side)nwGroupDeltaFail('expanded route or station differs');
  return;
 }

 // Cardinal geometry is still derived independently below. The fixed
 // alternate kernel additionally proves that an eligible original was
 // replaced only by a strictly better route (no provider rediscovery).
 if(road.id!==originalRoad.id){
  const row={connectionId:edge.id,roadId:road.id,side:newEdge.payload.targetPort.side,distance:newEdge.payload.targetPort.distance};
  nwAccessGroupReviewed(path,binding,edge,positions.get(originalRoad.id),positions,move?i.dx:0,move?i.dy:0,row,m,false,allowBent,true,validateRoutes);
 }
 if((vx===0)===(vy===0))nwGroupDeltaFail('invalid original entrance departure');
 const port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
 if(!port)nwGroupDeltaFail('missing entrance port');
 const {x:ex,y:ey}=nwPosePoint(port.point,consumer.geometry.transform);
 if(r[0].x!==ex||r[0].y!==ey||r[0].z!==0)nwGroupDeltaFail('repaired entrance displacement differs');
 const a=positions.get(road.payload.startId).geometry.position,b=positions.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,station=newEdge.payload.targetPort;
 if(!len||!['left','right'].includes(station.side))nwGroupDeltaFail('invalid repaired provider');
 const sign=station.side==='left'?1:-1,nx=-uy*sign,ny=ux*sign,sx=Math.sign(vx),sy=Math.sign(vy),width=road.payload.width/2,rad=path.payload.width/2;
 const approach=-(sx*nx+sy*ny),height=(ex-a.x)*nx+(ey-a.y)*ny-width;
 if(approach<=0||height<=rad+0.001)nwGroupDeltaFail('repaired entrance cannot reach provider');
 const straight=sx===-nx&&sy===-ny;
 if(r.length!==(straight?2:3))nwGroupDeltaFail('repaired bend count differs');
 const travel=straight?0:height/(2*approach),bend={x:ex+sx*travel||0,y:ey+sy*travel||0,z:0};
 const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
 if(distance<=rad+0.001||len-distance<=rad+0.001||station.distance!==distance)nwGroupDeltaFail('repaired station differs');
 const terminal={x:a.x+ux*distance+nx*width||0,y:a.y+uy*distance+ny*width||0,z:0};
 if(Math.hypot(terminal.x-bend.x,terminal.y-bend.y)<=rad+0.001||!straight&&travel<=rad+0.001)nwGroupDeltaFail('repaired route lacks clearance');
 if(!nwGroupDeltaEqual(r,straight?[{x:ex,y:ey,z:0},terminal]:[{x:ex,y:ey,z:0},bend,terminal],m))nwGroupDeltaFail('repaired route geometry differs');
}
function nwVerifyGroupMovementRecords(base,after,request,plan,reported,m,authorityBase,stagedNetworkOnly=false){
 const i=nwNormalizeGroupIntent(request,m),a=base.world,b=after.world,eq=(x,y)=>nwGroupDeltaEqual(x,y,m),strategy=plan?.strategy;
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwGroupDeltaFail('unsupported movement strategy');
 const fields=strategy==='alternate-provider'?['reassignments','strategy']:['strategy'];
 if(!eq(Object.keys(plan).sort(),fields))nwGroupDeltaFail('unexpected movement plan fields');
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))nwGroupDeltaFail('metadata, allocation or policy changed');
 const old=nwGroupDeltaIndex(a.entities,m),next=nwGroupDeltaIndex(b.entities,m),edges=nwGroupDeltaIndex(a.relations,m),newEdges=nwGroupDeltaIndex(b.relations,m);
 if(old.size!==next.size||edges.size!==newEdges.size)nwGroupDeltaFail('unexpected lifecycle change');
 const selected=new Set(i.targetIds),junctions=new Set(),roads=new Set(),effects=new Map(),bindings=new Map(),connections=new Map(),affected=new Set(),repairGuards=new Set(),reassigned=[],handled=new Set();
 const mark=(r,action)=>{m.spend();effects.set(r.id,{id:r.id,kind:r.kind,action,actor:selected.has(r.id)?'manual':'automated'});};
 const shift=p=>{m.spend();const x=p.x+i.dx||0,y=p.y+i.dy||0;if(i.dx&&x===p.x||i.dy&&y===p.y)nwGroupDeltaFail('unrepresentable displacement');return {...p,x,y};};
 for(const id of selected){
  m.spend();const e=old.get(id);
  if(!e||!['parcel','building','junction','road','region','settlement'].includes(e.kind))nwGroupDeltaFail('invalid selected root: '+id);
  if(e.kind==='junction')junctions.add(id);
  if(e.kind==='road'){junctions.add(e.payload.startId);junctions.add(e.payload.endId);}
 }
 const stubFollowers=nwBridgeJunctionFollowers(a,junctions,selected,m,old),followerRoads=new Set(stubFollowers.map(f=>f.roadId));for(const f of stubFollowers){m.spend();junctions.add(f.junctionId);}
 for(const e of old.values()){
  m.spend();const n=next.get(e.id);
  if(!n)nwGroupDeltaFail('missing entity: '+e.id);
  if(e.kind==='road'&&(junctions.has(e.payload.startId)||junctions.has(e.payload.endId))){roads.add(e.id);mark(e,selected.has(e.id)||followerRoads.has(e.id)?'translate':'reshape');}
  if(junctions.has(e.id)){
   if(e.kind!=='junction'||!eq({...e,geometry:{...e.geometry,position:shift(e.geometry.position)}},n))nwGroupDeltaFail('exact junction displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='road'){
   if(!eq({...e,geometry:{...e.geometry,interior:e.geometry.interior.map(shift)}},n))nwGroupDeltaFail('exact road interior displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='building'){
   if(!eq({...e,geometry:{...e.geometry,transform:shift(e.geometry.transform)}},n))nwGroupDeltaFail('exact building displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&['parcel','region','settlement'].includes(e.kind)){
   const polygons=e.geometry.polygons.map(p=>{m.spend();return {outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))};});
   if(!eq({...e,geometry:{...e.geometry,polygons}},n))nwGroupDeltaFail('exact '+e.kind+' displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(e.kind!=='accessPath'&&!eq(e,n))nwGroupDeltaFail('unrelated entity changed: '+e.id);
 }
 for(const r of edges.values()){
  m.spend();if(!newEdges.has(r.id))nwGroupDeltaFail('missing relation: '+r.id);
  if(r.kind==='access-binding'){
   nwGroupDeltaPush(bindings,r.targetId,r,m);if(selected.has(r.sourceId))affected.add(r.targetId);
  }else if(r.kind==='connection'){
   nwGroupDeltaPush(connections,r.sourceId,r,m);if(roads.has(r.targetId))affected.add(r.sourceId);
  }
 }
 let repairs=0;
 for(const path of old.values()){
  m.spend();if(path.kind!=='accessPath')continue;
  const n=next.get(path.id);
  if(stagedNetworkOnly||!affected.has(path.id)){if(!eq(path,n))nwGroupDeltaFail('unrelated or staged path changed');continue;}
  if(!eq({...path,geometry:{...path.geometry,points:null}},{...n,geometry:{...n.geometry,points:null}}))nwGroupDeltaFail('path payload or geometry metadata changed');
  const bs=bindings.get(path.id)||[],cs=connections.get(path.id)||[];
  if(bs.length>1||cs.length>1||bs.length&&(!cs.length||bs[0].payload.providerPort.end===cs[0].payload.sourcePort.end))nwGroupDeltaFail('unsupported route topology');
  const binding=bs[0],edge=cs[0],moves=!!binding&&selected.has(binding.sourceId),provider=edge&&old.get(edge.targetId),roadMoves=!!provider&&roads.has(provider.id);
  const rigid=roadMoves&&(selected.has(provider.id)||!provider.geometry.interior.length)&&junctions.has(provider.payload.startId)&&junctions.has(provider.payload.endId);
  const co=moves&&rigid,repair=strategy!=='direct'&&!co&&(moves||roadMoves);
  const points=path.geometry.points;
  if(repair){
   if(!binding||!edge)nwGroupDeltaFail('repair requires exclusive complete route');
   const nr=newEdges.get(edge.id),road=next.get(nr.targetId);
   if(!eq(nwGroupDeltaStationSemantics(edge,m),nwGroupDeltaStationSemantics(nr,m)))nwGroupDeltaFail('unexpected repaired relation semantics');
   const providerChanged=nr.targetId!==edge.targetId,sideChanged=nr.payload.targetPort.side!==edge.payload.targetPort.side;
   const alternate=providerChanged||junctions.size===0&&sideChanged;
   if(alternate&&strategy!=='alternate-provider'||!alternate&&sideChanged)nwGroupDeltaFail('unauthorized provider or side change');
   nwGroupDeltaRepair(path,binding,edge,provider,road,next,moves,i,n,nr,m,junctions.size===0||strategy==='same-provider'&&road.geometry.interior.length>0,junctions.size===0?true:'moving-network');
   for(const id of [binding.id,provider.id,road.id]){m.spend();repairGuards.add(id);}
   if(!eq(path,n)){mark(path,'reshape');repairs++;}
   if(!eq(edge,nr)){mark(edge,'rebind');repairs++;}
   if(alternate)reassigned.push({connectionId:edge.id,roadId:road.id,side:nr.payload.targetPort.side,distance:nr.payload.targetPort.distance});
   handled.add(edge.id);continue;
  }
  let expected=points;
  if(moves){
   expected=co?points.map(shift):[...points];
   const consumer=next.get(binding.sourceId),port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
   if(!port)nwGroupDeltaFail('missing entrance port');
   const k=binding.payload.providerPort.end==='start'?0:points.length-1;
   expected[k]={...points[k],...nwPosePoint(port.point,consumer.geometry.transform)};
   mark(path,'reshape');
  }
  if(!eq(expected,n.geometry.points))nwGroupDeltaFail('exact direct path displacement differs');
  if(edge&&roadMoves&&!co){
   const a=next.get(provider.payload.startId).geometry.position,b=next.get(provider.payload.endId).geometry.position;
   if(provider.geometry.interior.length||a.x!==b.x&&a.y!==b.y){
    const p=points[edge.payload.sourcePort.end==='start'?0:points.length-1],station=edge.payload.targetPort,distance=nwMoveBentStation(next.get(provider.id),next,p,station,m),nr=newEdges.get(edge.id);
    if(!eq({...edge,payload:{...edge.payload,targetPort:{...station,distance}}},nr))nwGroupDeltaFail('direct bent station delta differs');
    if(distance!==station.distance)mark(edge,'rebind');handled.add(edge.id);continue;
   }
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   if(!len)nwGroupDeltaFail('direct remap requires nondegenerate provider');
   const p=points[edge.payload.sourcePort.end==='start'?0:points.length-1],ux=dx/len,uy=dy/len,distance=(p.x-a.x)*ux+(p.y-a.y)*uy,station=edge.payload.targetPort,sign=station.side==='left'?1:-1,radius=provider.payload.width/2;
   if(distance<=0.001||distance>=len-0.001||Math.hypot(a.x+ux*distance-uy*radius*sign-p.x,a.y+uy*distance+ux*radius*sign-p.y)>0.001)nwGroupDeltaFail('direct station disconnected');
   const nr=newEdges.get(edge.id);
   if(!eq({...edge,payload:{...edge.payload,targetPort:{...station,distance}}},nr))nwGroupDeltaFail('direct station delta differs');
   if(distance!==station.distance)mark(edge,'rebind');handled.add(edge.id);
  }
 }
 for(const r of edges.values()){m.spend();if(!handled.has(r.id)&&!eq(r,newEdges.get(r.id)))nwGroupDeltaFail('unrelated relation changed: '+r.id);}
 if(strategy==='same-provider'&&!repairs)nwGroupDeltaFail('no repair effect');
 if(strategy==='alternate-provider'){
  if(!reassigned.length||!Array.isArray(plan.reassignments))nwGroupDeltaFail('missing alternate plan');
  // Plan uses path-ID ordering; compare exact row contents without relying
  // on builder enumeration, while rejecting duplicates and extra rows.
  const expected=nwGroupDeltaSorted(reassigned,m,x=>x.connectionId),actual=nwGroupDeltaSorted(plan.reassignments,m,x=>x.connectionId);
  if(!eq(expected,actual))nwGroupDeltaFail('alternate plan differs');
 }
 const authority=nwCreateAuthority(authorityBase.world,m),actual=nwGroupDeltaSorted(effects.values(),m);
 for(const f of stubFollowers)for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 for(const id of selected){m.spend();const e=old.get(id);if(e.kind==='road'&&e.geometry.interior.length)nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'},{defaultAllowed:true});}
 for(const e of actual){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of edges.values()){
  m.spend();if(!effects.has(r.id)&&(effects.has(r.sourceId)||effects.has(r.targetId)))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 for(const id of repairGuards){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 for(const row of reassigned){m.spend();nwRequireAuthority(authority,{id:row.connectionId,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:newEdges.get(row.connectionId)});}
 if(!eq(actual,reported))nwGroupDeltaFail('reported effect inventory differs');
 return actual;
}
export function nwVerifyGroupMovementDelta(base,after,request,plan,reported,m=nwCreateStructureMeter(),authorityBase=base){
 if(reported.some(e=>{m.spend();return e.kind==='bridgeSpan';})){const bridges=new Map();for(const e of base.world.entities){m.spend();if(e.kind==='bridgeSpan')bridges.set(e.id,e);}return nwVerifyMovingBridges(base,after,request,reported,m,bridges,true,(root,rows)=>nwVerifyGroupMovementRecords(base,root,request,plan,rows,m,authorityBase));}
 const actual=nwVerifyGroupMovementRecords(base,after,request,plan,reported,m,authorityBase);
 nwValidateRelationships(after,m);return actual;
}

// RE-7E2: derive actual retired records from original/final worlds, then
// independently prove the exact destination obstruction set and permitted
// retirement closure. No clearance planner or staged-root builder calls.
export function nwVerifyGroupDelta(base,after,request,plan,reported,m=nwCreateStructureMeter(),allowClearance=false){
 if(typeof allowClearance!=='boolean')nwGroupDeltaFail('invalid clearance permission');
 if(typeof plan?.strategy!=='string')nwGroupDeltaFail('missing group plan');
 if(plan.strategy==='access-lifecycle-collection'){
  const i=nwNormalizeGroupIntent(request,m);
  if(i.allowAccessLoss!==true)nwGroupDeltaFail('group lifecycle not authorized','CONSENT_REQUIRED');
  return nwVerifyAccessRecoveryCollection(base,after,(p,m)=>nwStageGroupAccessRecovery(p,i,m),(p,m)=>nwBuildGroupTranslation(p,i,m),(p,a,e,m)=>nwVerifyGroupMovementDelta(p,a,i,{strategy:'direct'},e,m),plan,reported,m,true);
 }
 if(plan.strategy==='dynamic-crossroads'){
  const i=nwNormalizeGroupIntent(request,m),s=nwStageGroupRoots(base,i,m);
  if(i.allowAccessLoss===true||!nwGroupDeltaEqual(plan,{strategy:'dynamic-crossroads'},m))nwGroupDeltaFail('invalid crossroads root or plan');
  for(const id of i.targetIds){m.spend();if(!['road','junction'].includes(s.old.get(id)?.kind))nwGroupDeltaFail('crossroads requires network-only group');}
  const staged={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return s.after.get(e.id);})}};
  const root=nwVerifyGroupMovementRecords(base,staged,i,{strategy:'direct'},s.inventory.mandatoryEffects,m,base,true),c=s.hasBridges?nwRepairMovedRoadBridges(base,staged,m,i):{project:staged,effects:[]},effects=[...root,...c.effects.map(e=>({...e,actor:'automated'}))];
  return nwVerifyComposedCrossroads(base,c.project,after,effects,reported,m);
 }
 if(!plan.strategy.startsWith('clearance-'))return nwVerifyGroupMovementDelta(base,after,request,plan,reported,m);
 if(!allowClearance)nwGroupDeltaFail('group clearance not authorized');
 const strategy=plan.strategy.slice('clearance-'.length),eq=(x,y)=>nwGroupDeltaEqual(x,y,m);
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwGroupDeltaFail('unsupported clearance strategy');
 if(!eq(Object.keys(plan).sort(),strategy==='alternate-provider'?['clearance','reassignments','strategy']:['clearance','strategy']))nwGroupDeltaFail('unexpected clearance plan fields');
 const i=nwNormalizeGroupIntent(request,m),a=base.world,b=after.world;
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))nwGroupDeltaFail('metadata, allocation or policy changed');
 const old=nwGroupDeltaIndex(a.entities,m),next=nwGroupDeltaIndex(b.entities,m),edges=nwGroupDeltaIndex(a.relations,m),newEdges=nwGroupDeltaIndex(b.relations,m),selected=new Set(i.targetIds),junctions=new Set(),protectedIds=new Set(i.targetIds),affectedRoads=[],movedBuildings=[],roots=[],consumers=new Map(),bindings=new Map();
 for(const id of selected){
  m.spend();const e=old.get(id),n=next.get(id);
  if(!e||!n||!['road','junction','building','parcel','region','settlement'].includes(e.kind)||e.kind==='road'&&e.geometry.interior.length)nwGroupDeltaFail('selected root missing or unsupported: '+id);
  if(e.kind==='junction')junctions.add(id);
  if(e.kind==='road'){junctions.add(e.payload.startId);junctions.add(e.payload.endId);}
  if(e.kind==='building')movedBuildings.push(nwGeometryWorldPolygons(n,m));
 }
 for(const id of junctions){m.spend();protectedIds.add(id);if(next.get(id)?.kind!=='junction')nwGroupDeltaFail('required junction missing');}
 for(const e of old.values()){
  m.spend();if(e.kind!=='road'||!junctions.has(e.payload.startId)&&!junctions.has(e.payload.endId))continue;
  if(!next.has(e.id)||e.geometry.interior.length)nwGroupDeltaFail('required road missing or curved clearance unsupported');
  protectedIds.add(e.id);affectedRoads.push({points:[next.get(e.payload.startId).geometry.position,next.get(e.payload.endId).geometry.position],radius:e.payload.width/2});
 }
 for(const r of edges.values()){
  m.spend();if(r.kind!=='access-binding')continue;
  nwGroupDeltaPush(bindings,r.sourceId,r,m);nwGroupDeltaPush(consumers,r.targetId,r,m);
  if(selected.has(r.sourceId)){protectedIds.add(r.id);protectedIds.add(r.targetId);}
 }
 for(const r of edges.values()){m.spend();if(r.kind==='connection'&&protectedIds.has(r.sourceId))protectedIds.add(r.id);}
 for(const id of protectedIds){m.spend();if(!next.has(id)&&!newEdges.has(id))nwGroupDeltaFail('protected group companion missing: '+id);}
 // Selected buildings are evaluated at their actual final pose; survivors
 // must subsequently prove exact movement or complete record preservation.
 // Unselected blockers are evaluated at their ORIGINAL pose, never a
 // forged moved pose that could conceal a gratuitous demolition.
 for(const e of old.values()){
  m.spend();if(e.kind!=='building')continue;
  const ps=nwGeometryWorldPolygons(selected.has(e.id)?next.get(e.id):e,m);
  const hitsRoad=affectedRoads.some(c=>{m.spend();return nwGeometryPathHitsPolygons(c.points,c.radius,ps,m);});
  if(selected.has(e.id)){if(hitsRoad)nwGroupDeltaFail('selected building intersects destination road');continue;}
  if(hitsRoad||movedBuildings.some(p=>{m.spend();return nwGeometryPolygonsContact(p,ps,m);})){
   if(!nwIsProceduralOrigin(e.origin))nwGroupDeltaFail('ineligible obstruction: '+e.id);
   roots.push(e.id);if(roots.length>NW_CLEARANCE_LIMIT)nwGroupDeltaFail('obstruction limit exceeded');
  }
 }
 if(!roots.length)nwGroupDeltaFail('no exact destination obstruction');
 const remove=new Map(),retire=r=>{m.spend();if(protectedIds.has(r.id))nwGroupDeltaFail('protected retirement: '+r.id);remove.set(r.id,{id:r.id,kind:r.kind,action:'retire',actor:'automated'});};
 for(const id of roots){
  retire(old.get(id));const bs=bindings.get(id)||[];
  if(bs.length>1)nwGroupDeltaFail('ambiguous retirement binding');
  if(bs.length){
   const path=old.get(bs[0].targetId);
   if(path?.kind!=='accessPath'||!nwIsProceduralOrigin(path.origin)||consumers.get(path.id)?.length!==1)nwGroupDeltaFail('ineligible retirement companion');
   retire(path);
  }
 }
 const authority=nwCreateAuthority(a,m);
 for(const r of edges.values()){
  m.spend();const source=remove.has(r.sourceId),dest=remove.has(r.targetId);
  if(!source&&!dest)continue;
  if(!source||r.kind==='access-binding'&&!dest||!['admin-owner','member-of','access-binding','connection'].includes(r.kind))nwGroupDeltaFail('unsupported retirement dependency');
  retire(r);
  if(r.kind==='connection')nwRequireAuthority(authority,{id:r.targetId,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 for(const e of remove.values()){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of a.policies.rules){m.spend();if(remove.has(r.targetId))nwGroupDeltaFail('explicit policy on retired record');}
 const retirement=nwGroupDeltaSorted(remove.values(),m),expected={roots:nwGroupDeltaSorted(roots,m,x=>x),effects:retirement};
 if(!eq(expected,plan.clearance))nwGroupDeltaFail('clearance plan differs');
 // Compare exact actual absence and forbid any new or substituted IDs.
 for(const [prior,later] of [[old,next],[edges,newEdges]]){
  for(const id of prior.keys()){m.spend();if(later.has(id)===remove.has(id))nwGroupDeltaFail('actual retirement inventory differs: '+id);}
  for(const id of later.keys()){m.spend();if(!prior.has(id))nwGroupDeltaFail('unexpected created record');}
 }
 const stripped={...base,world:{...a,entities:a.entities.filter(e=>{m.spend();return !remove.has(e.id);}),relations:a.relations.filter(r=>{m.spend();return !remove.has(r.id);})}};
 const movementPlan={strategy,...(strategy==='alternate-provider'?{reassignments:plan.reassignments}:{})};
 const movement=reported.filter(e=>{m.spend();return !remove.has(e.id);});
 const verified=nwVerifyGroupMovementDelta(stripped,after,request,movementPlan,movement,m,base);
 const actual=nwGroupDeltaSorted([...retirement,...verified],m);
 if(!eq(actual,reported))nwGroupDeltaFail('reported clearance effect inventory differs');
 return actual;
}

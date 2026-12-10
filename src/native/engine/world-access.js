import {nwLedgerDetail} from './world-ledger.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import { nwGeometryWorldPolygons,nwGeometrySegmentsNear,nwEntranceFacePosition,nwValidateCandidatePath,nwRoadCentreline,nwRoadSegmentMetrics,nwRoadLocateStation } from './world-geometry.js';
import { nwPosePoint,nwPoseBasis } from './world-pose.js';
import { NwDiagnosticError, nwIsEngineRefusal,nwRequireIndependentVerification } from './world-diagnostic.js';
// NW-06 / RE-2: bounded straight or one-bend access repair with stable consumer/path/edge IDs.
// No deletion, creation, change to road geometry or rights, or search at Apply.
import { nwCreateStructureMeter } from './world-structure.js';
import { nwIsAutomaticPublicAccess } from './world-access-policy.js';
import { nwValidateRelationships,nwValidateExclusiveAccessRoute,nwRetainRoadStation,nwWithResearchRouteInventory } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import {NW_ACCESS_TREASURY,nwAccessSearchLease} from './world-access-treasury.js';
const NW_ACCESS_CANDIDATES=NW_ACCESS_TREASURY.retainedCandidates;
function nwRepairFail(s,code='CANDIDATE_UNAVAILABLE',evidence={}){throw new NwDiagnosticError(code,('Native access repair: '+s).slice(0,1000),evidence,'access');}
function nwRepairEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwRepairSort(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
export function nwNormalizeAccess(q){
 if(!q||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwRepairFail('invalid or zero displacement','INVALID_INPUT');
 return Object.freeze({operation:'access-move',targetId:q.targetId,dx:q.dx||0,dy:q.dy||0});
}
// Royal Passage Consolidation: one explicit admission policy for the
// already qualified staged scale and rotation families. This is not a
// candidate generator, permission grant, budget, or expansion of scope.
// The independently derived root intent and accepted path determine flags.
export function nwTransformRouteAdmission(intent,path,consumer,isolatedBuilding=false){
 if(intent.operation==='scale'){
  const axis=Object.hasOwn(intent,'factorX'),rotated=consumer.geometry.transform.rotation!==0;
  return {validateRoutes:axis||path.geometry.points.length>2||rotated,stagedFace:axis?intent.axisSpace!=='local'&&intent.factorX!==intent.factorY:rotated,farFace:false};
 }
 if(intent.operation==='rotate'){
  const enabled=isolatedBuilding&&path.geometry.points.length>2;
  return {validateRoutes:enabled,stagedFace:enabled,farFace:enabled};
 }
 nwRepairFail('unknown staged transform admission','INTERNAL_VERIFICATION_DEFECT');
}
// Shared original route terminal and departure contract for single and group repair.
function nwRepairEntrance(path,binding,connection,dx,dy,directional=false){
 const entranceEnd=binding.payload.providerPort.end,pts=path.geometry.points;
 if(pts.length<2||pts.length>4||connection.payload.sourcePort.end===entranceEnd)nwRepairFail('only bounded exclusive routes with up to two bends supported','CANDIDATE_UNSUPPORTED');
 const start=pts[entranceEnd==='start'?0:pts.length-1],other=pts[entranceEnd==='start'?1:pts.length-2];
 const vx=other.x-start.x,vy=other.y-start.y;
 const length=Math.hypot(vx,vy);
 if(directional&&(!Number.isFinite(length)||length===0))nwRepairFail('invalid entrance departure','CANDIDATE_UNSUPPORTED');
 if(!directional&&(vx===0)===(vy===0))nwRepairFail('axis-aligned entrance departure required','CANDIDATE_UNSUPPORTED');
 return {entranceEnd,...(directional?{direction:{x:vx/length||0,y:vy/length||0},bounds:directional.bounds}:{}),axis:vx===0?'y':'x',sign:Math.sign(vx||vy),entry:{x:start.x+dx||0,y:start.y+dy||0,z:0}};
}
function nwAccessNeedsExpandedRoute(path,binding){
 const ps=path.geometry.points,k=binding.payload.providerPort.end==='start'?0:ps.length-1,j=k===0?1:k-1;
 return ps.length===4||(ps[j].x!==ps[k].x&&ps[j].y!==ps[k].y);
}
function nwAccessConsumerBounds(building,m){
 const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const polygon of nwGeometryWorldPolygons(building,m))for(const p of polygon.outer){m.spend();bounds.minX=Math.min(bounds.minX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.maxY=Math.max(bounds.maxY,p.y);}
 return bounds;
}
// Own-connector admission does not authorize changes to bridge crossings.
// Existing direct movement retains its original deck permission checks.
function nwRequireUnbridgedAuthoredAccess(path,entities,m){
 for(const e of entities){
  m.spend();if(e.kind!=='bridgeSpan')continue;
  for(const interval of e.geometry.intervals){m.spend();if(interval.carrierId===path.id)
   nwRepairFail('authored bridged connector requires the original crossing workflow','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[path.id,e.id]});}
 }
}
function nwRepairContext(base,intent,m){
 const w=base.world,es=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const building=es.get(intent.targetId);
 if(building?.kind!=='building'||building.payload.functionalClass!=='access-required')nwRepairFail('select an access-required building','CANDIDATE_UNSUPPORTED');
 const bindings=[],connections=[];
 for(const r of w.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
 if(bindings.length!==1)nwRepairFail('exactly one required binding supported','CANDIDATE_UNSUPPORTED');
 const binding=bindings[0],path=es.get(binding.targetId);
 // This context is the explicit single-building movement request. Its
 // exclusive public authored connector may follow that manual edit;
 // group/network and general automatic access admission remain separate.
 const manual=path?.kind==='accessPath'&&path.origin==='authored'&&path.payload.rights==='public';
 if(!nwIsAutomaticPublicAccess(path)&&!manual)nwRepairFail('only public generated reconstructed or own authored access paths supported','CANDIDATE_UNSUPPORTED');
 if(manual)nwRequireUnbridgedAuthoredAccess(path,w.entities,m);
 for(const r of w.relations){
  m.spend();if(r.kind==='access-binding'&&r.targetId===path.id&&r.id!==binding.id)nwRepairFail('shared path unsupported','CANDIDATE_UNSUPPORTED');
  if(r.kind==='connection'&&r.sourceId===path.id)connections.push(r);
 }
 if(connections.length!==1)nwRepairFail('exactly one road terminal supported','CANDIDATE_UNSUPPORTED');
 const connection=connections[0];
 if(manual)for(const r of w.relations){
  m.spend();if((r.sourceId===path.id||r.targetId===path.id)&&r.id!==binding.id&&r.id!==connection.id)
   nwRepairFail('authored connector has other dependencies','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[path.id]});
 }
 const t=building.geometry.transform,moved={...building,geometry:{...building.geometry,transform:{...t,x:t.x+intent.dx||0,y:t.y+intent.dy||0}}};
 es.set(building.id,moved);
 const expanded=nwAccessNeedsExpandedRoute(path,binding)||t.rotation!==0;
 const entrance=nwRepairEntrance(path,binding,connection,intent.dx,intent.dy,expanded?{bounds:nwAccessConsumerBounds(moved,m)}:false);
 // Construct the endpoint from the staged named port even for cardinal routes.
 const port=building.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});if(!port)nwRepairFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');
 entrance.entry={...nwPosePoint(port.point,moved.geometry.transform),z:0};
 return {w,es,building,path,binding,connection,...entrance,moved};
}
function nwRepairPolicy(c,plan,m){
 const roadId=plan.roadId;
 const authority=nwCreateAuthority(c.w,m);
 nwRequireAuthority(authority,{id:c.building.id,actor:'manual',action:'translate'});
 nwRequireAuthority(authority,{id:c.path.id,actor:'automated',action:'reshape'},{defaultAllowed:true});
 nwRequireAuthority(authority,{id:c.connection.id,actor:'automated',action:'rebind'},{defaultAllowed:true});
 nwRequireAuthority(authority,{id:c.connection.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:{...c.connection,targetId:roadId,payload:{...c.connection.payload,targetPort:plan.station}}});
 // Preserve explicit function protections on the service and binding.
 for(const id of new Set([c.binding.id,c.connection.targetId,roadId])){
  m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
}
function nwRepairStation(c,road,m){
 m.spend();
 if(road?.kind!=='road'||road.payload.rights!=='public'||road.geometry.interior.length)return null;
 const a=c.es.get(road.payload.startId).geometry.position,b=c.es.get(road.payload.endId).geometry.position;
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 // Preserve cardinal doorway departure and approach the physical road
 // edge perpendicularly. Same half-height bend construction already used
 // by road repair. A straight candidate retains the previous station math.
 if(!len)return null;
 const ux=dx/len,uy=dy/len,r=road.payload.width/2,rad=c.path.payload.width/2;
 const vx=c.direction?.x??(c.axis==='x'?c.sign:0),vy=c.direction?.y??(c.axis==='y'?c.sign:0);
 const facing=vx*(-uy)+vy*ux;
 const parallel=!!c.direction&&facing===0;
 const side=(c.direction?(c.entry.x-a.x)*(-uy)+(c.entry.y-a.y)*ux>0:facing<0)?'left':'right',s=side==='left'?1:-1;
 const nx=-uy*s,ny=ux*s,approach=-(vx*nx+vy*ny);
 const height=(c.entry.x-a.x)*nx+(c.entry.y-a.y)*ny-r;
 if(height<=rad+0.001)return null;
 const straight=vx===-nx&&vy===-ny;
 // The inverse of an oblique rotation need not restore bitwise cardinal
 // alignment. Try a straight ray in the actual entrance direction before
 // adding a corner, using the existing road approach/entrance predicates.
 // The dot threshold is only a prefilter, never a new validity tolerance.
 if(c.bounds&&!straight&&approach>=1-1e-12){
  const travel=height/approach;
  const end={x:c.entry.x+vx*travel||0,y:c.entry.y+vy*travel||0,z:0};
  const distance=(end.x-a.x)*ux+(end.y-a.y)*uy;
  if(travel>rad+0.001&&distance>rad+0.001&&len-distance>rad+0.001){
   const plan={roadId:road.id,station:{kind:'roadStation',distance,side},end,length:travel};
   const path={...c.path,geometry:{...c.path.geometry,points:nwRepairPoints(c,plan)}};
   const connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:plan.station}};
   try{nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);return plan;}
   catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;}
  }
 }
 if(c.bounds&&!straight&&approach>0){
  const travel=height/(2*approach),bend={x:c.entry.x+vx*travel||0,y:c.entry.y+vy*travel||0,z:0};
  const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
  const end={x:a.x+ux*distance+nx*r||0,y:a.y+uy*distance+ny*r||0,z:0};
  const terminal=Math.hypot(end.x-bend.x,end.y-bend.y);
  if(travel>rad+0.001&&terminal>rad+0.001&&distance>rad+0.001&&len-distance>rad+0.001){
   const plan={roadId:road.id,station:{kind:'roadStation',distance,side},end,bend,length:travel+terminal};
   const path={...c.path,geometry:{...c.path.geometry,points:nwRepairPoints(c,plan)}};
   const connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:plan.station}};
   try{nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);return plan;}
   catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;}
  }
 }
 if(c.bounds&&!straight){
  const corners=[{x:c.bounds.minX,y:c.bounds.minY},{x:c.bounds.minX,y:c.bounds.maxY},{x:c.bounds.maxX,y:c.bounds.minY},{x:c.bounds.maxX,y:c.bounds.maxY}];
  let minAlong=Infinity,maxAlong=-Infinity;
  for(const p of corners){m.spend();const along=(p.x-a.x)*ux+(p.y-a.y)*uy;minAlong=Math.min(minAlong,along);maxAlong=Math.max(maxAlong,along);}
  const travel=approach>0?Math.min(2*rad+1,height/(2*approach)):2*rad+1;
  if(travel<=rad+0.001)return null;
  const first={x:c.entry.x+vx*travel||0,y:c.entry.y+vy*travel||0,z:0},firstAlong=(first.x-a.x)*ux+(first.y-a.y)*uy,alongDirection=vx*ux+vy*uy;
  let best=null;
  for(const sign of [-1,1]){
   m.spend();if(alongDirection!==0&&Math.sign(alongDirection)!==sign)continue;
   const outside=sign<0?minAlong-rad-1:maxAlong+rad+1;
   const distance=sign<0?Math.min(outside,firstAlong):Math.max(outside,firstAlong);
   if(distance<=rad+0.001||len-distance<=rad+0.001)continue;
   const shift=distance-firstAlong,corner={x:first.x+ux*shift||0,y:first.y+uy*shift||0,z:0};
   const end={x:a.x+ux*distance+nx*r||0,y:a.y+uy*distance+ny*r||0,z:0};
   const length=travel+Math.abs(shift)+Math.hypot(end.x-corner.x,end.y-corner.y);
   const bends=Math.abs(shift)<0.01?[first]:[first,corner];
   if(!best||length<best.length)best={roadId:road.id,station:{kind:'roadStation',distance,side},end,bends,length};
  }
  return best;
 }
 if(parallel?approach<0:approach<=0)return null;
 const travel=straight?0:parallel?2*rad+1:height/(2*approach);
 const bend={x:c.entry.x+vx*travel||0,y:c.entry.y+vy*travel||0,z:0};
 const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
 if(distance<=rad+0.001||len-distance<=rad+0.001)return null;
 const end={x:a.x+ux*distance+nx*r||0,y:a.y+uy*distance+ny*r||0,z:0};
 const terminal=Math.hypot(end.x-bend.x,end.y-bend.y);
 if(terminal<=rad+0.001||!straight&&travel<=rad+0.001)return null;
 return {roadId:road.id,station:{kind:'roadStation',distance,side},end,...(!straight?{bend}:{}),length:travel+terminal};
}
function nwRepairPoints(c,plan){
 const points=plan.bends?[c.entry,...plan.bends,plan.end]:plan.bend?[c.entry,plan.bend,plan.end]:[c.entry,plan.end];
 return c.entranceEnd==='start'?points:points.reverse();
}
// Detached group recovery uses the existing station/departure kernel against
// the complete staged geometry. No lifecycle, world validation or permission
// changes here; authority is resolved against the original world by caller.
function nwGroupAccessContext(path,binding,connection,es,dx,dy,m,directional=false){
 m.spend();
 // Manual footprint recovery alone may reshape its consumer's authored
 // connector. The frontage coordinator proves exclusivity and authority;
 // ordinary automated movement/recovery retains its existing origin policy.
 const manual=path?.kind==='accessPath'&&path.origin==='authored'&&path.payload.rights==='public'&&typeof directional?.manualConsumerId==='string'&&directional.manualConsumerId===binding?.sourceId;
 if((!nwIsAutomaticPublicAccess(path)&&!manual)||binding?.kind!=='access-binding'||binding.targetId!==path.id||connection?.kind!=='connection'||connection.sourceId!==path.id)nwRepairFail('only exclusive generated or reconstructed public access paths supported','CANDIDATE_UNSUPPORTED');
 if(manual)nwRequireUnbridgedAuthoredAccess(path,es.values(),m);
 const building=es.get(binding.sourceId),expanded=!directional&&building?.kind==='building'&&(nwAccessNeedsExpandedRoute(path,binding)||building.geometry.transform.rotation!==0);
 const options=expanded?{bounds:nwAccessConsumerBounds(building,m)}:directional;
 const entrance=nwRepairEntrance(path,binding,connection,dx,dy,options);
 if(building?.kind==='building'){const port=building.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});if(!port)nwRepairFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');entrance.entry={...nwPosePoint(port.point,building.geometry.transform),z:0};}
 // A nonuniform world-axis scale changes the physical face normal, not
 // merely the entrance position. Reuse the uniquely witnessed staged
 // face used by relationship validation; the old route's direction is
 // not a witness for the changed shape. Preserve other callers' policy.
 if(directional?.stagedFace===true){
  const port=building.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
  if(!port)nwRepairFail('missing entrance port','INTERNAL_VERIFICATION_DEFECT');
  let normal=null;
  for(const polygon of building.geometry.polygons)for(const ring of [polygon.outer,...polygon.holes])for(let i=0;i<ring.length;i++){
   m.spend();const a=ring[i],b=ring[(i+1)%ring.length],face=nwEntranceFacePosition(a,b,port.point,m);
   if(!face)continue;
   if(normal)nwRepairFail('ambiguous staged entrance face','RELATIONSHIP_CONFLICT',{affectedRecordIds:[building.id]});
   normal={x:(b.y-a.y)/face.len,y:-(b.x-a.x)/face.len};
  }
  if(!normal)nwRepairFail('missing staged entrance face','RELATIONSHIP_CONFLICT',{affectedRecordIds:[building.id]});
  const {cos,sin}=nwPoseBasis(building.geometry.transform.rotation),x=cos*normal.x-sin*normal.y,y=sin*normal.x+cos*normal.y;
  entrance.direction={x:x||0,y:y||0};entrance.axis=x===0?'y':'x';entrance.sign=Math.sign(x||y);
 }
 return {path,binding,connection,es,...entrance,farFace:directional?.farFace===true};
}
// Shared stationary-network translation recovery (single and group). Preserve the
// ordinary valid route; otherwise try the bounded frontage turn families.
// Never rank a route that fails actual local clearance. No new authority.
// Last-resort two-bend route for a turned-away doorway. Extend the
// outward ray beyond the padded consumer envelope, then run parallel
// to the provider and enter its real edge perpendicularly. Unlike the
// ordinary station kernel, the side of the infinite supporting line
// at the doorway does not determine the side at a finite road end.
// No route is admitted unless the existing exact predicates accept it.
function nwFarFaceStation(c,road,m,requiredSide){
 if(road.geometry.interior.length)return null; // bounded straight-provider fallback
 const a=c.es.get(road.payload.startId).geometry.position,b=c.es.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),r=road.payload.width/2,rad=c.path.payload.width/2,pad=rad+.02;
 if(!(len>2*pad))return null;
 const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,{x:vx,y:vy}=c.direction,bb=c.bounds,span=Math.hypot(bb.maxX-bb.minX,bb.maxY-bb.minY);
 const point=(x,y)=>({x:x||0,y:y||0,z:0}),along=p=>(p.x-a.x)*ux+(p.y-a.y)*uy,candidates=[];
 for(const side of requiredSide===null?['left','right']:[requiredSide]){
  m.spend();const sign=side==='left'?1:-1,nx=-uy*sign,ny=ux*sign,away=vx*nx+vy*ny;
  if(!(away>0))continue;
  const normal=p=>(p.x-a.x)*nx+(p.y-a.y)*ny;
  let outer=-Infinity;
  for(const x of [bb.minX,bb.maxX])for(const y of [bb.minY,bb.maxY]){m.spend();outer=Math.max(outer,normal({x,y}));}
  const travel=Math.max(pad,(Math.max(outer+pad,r+pad)-normal(c.entry))/away);
  if(!Number.isFinite(travel)||travel>2*(span+r+pad))continue;
  for(const t of [travel,travel+2*rad+1]){
   m.spend();const first=point(c.entry.x+vx*t,c.entry.y+vy*t),h=normal(first),s=along(first);
   const inset=Math.min(len/2,r+pad);
   for(const distance of new Set([Math.max(pad,Math.min(len-pad,s)),Math.max(inset,Math.min(len-inset,s)),pad,len-pad])){
    m.spend();if(!(distance>rad+.001&&len-distance>rad+.001&&h-r>rad+.001))continue;
    const corner=point(a.x+ux*distance+nx*h,a.y+uy*distance+ny*h);
    if(Math.hypot(first.x-corner.x,first.y-corner.y)<=rad+.001)continue;
    const end=point(a.x+ux*distance+nx*r,a.y+uy*distance+ny*r);
    candidates.push({roadId:road.id,station:{kind:'roadStation',distance,side},end,bends:[first,corner],length:t+Math.hypot(first.x-corner.x,first.y-corner.y)+h-r});
   }
  }
 }
 candidates.sort((a,b)=>{m.spend();return a.length-b.length||a.station.distance-b.station.distance||(a.station.side<b.station.side?-1:a.station.side>b.station.side?1:0);});
 for(const plan of candidates){
  m.spend();const points=nwRepairPoints(c,plan),path={...c.path,geometry:{...c.path.geometry,points}},connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:plan.station}};
  try{nwValidateCandidatePath(points,m);nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);return plan;}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;}
 }
 return null;
}
function nwValidatedMovementStation(c,road,m,allowBent,requiredSide=null){
 if(road?.kind!=='road'||road.payload.rights!=='public'||!allowBent&&road.geometry.interior.length)return null;
 const original=allowBent?nwRepairMovementStation(c,road,m,requiredSide):nwRepairStation(c,road,m);
 if(original&&(requiredSide===null||original.station.side===requiredSide)){
  const points=nwRepairPoints(c,original),path={...c.path,geometry:{...c.path.geometry,points}},connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:original.station}};
  try{nwValidateCandidatePath(points,m);nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);return original;}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;}
 }
 // The same finite turn sampler also handles straight providers. The
 // fallback is used only after the ordinary candidate cannot be admitted.
 const direction=c.direction??{x:c.axis==='x'?c.sign:0,y:c.axis==='y'?c.sign:0};
 const bounds=c.bounds??nwAccessConsumerBounds(c.es.get(c.binding.sourceId),m);
 let route;
 try{route=nwAccessBentFrontage({...c,direction,bounds},road,m,requiredSide,true);}
 catch(error){if(!nwIsEngineRefusal(error,'access','geometry','relationships'))throw error;return c.farFace?nwFarFaceStation({...c,direction,bounds},road,m,requiredSide):null;}
 const points=c.entranceEnd==='start'?route.points:[...route.points].reverse();
 let length=0;for(let i=0;i<points.length-1;i++){m.spend();length+=nwRoadSegmentMetrics(points,i).length;}
 return {roadId:road.id,station:route.station,end:points.at(-1),...(points.length>2?{bends:points.slice(1,-1)}:{}),length};
}
// Last-resort bounded endpoint inset for an existing fixed entrance on its
// original straight provider. Preserve an existing oblique first leg or
// extend the parallel ray; do not discover providers or add new route families
// to ordinary successful candidates.
function nwGroupJunctionInsetStation(c,road,m,requiredSide){
 if(road?.id!==c.connection.targetId||road.payload.rights!=='public'||road.geometry.interior.length)return null;
 const old=c.entranceEnd==='start'?c.path.geometry.points:[...c.path.geometry.points].reverse();
 if(old.length<3||old.length>4||old[0].x!==c.entry.x||old[0].y!==c.entry.y)return null;
 const a=c.es.get(road.payload.startId).geometry.position,b=c.es.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),r=road.payload.width/2,rad=c.path.payload.width/2,inset=r+rad+.01;
 if(!(len>2*inset))return null;
 const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
 const side=(c.entry.x-a.x)*(-uy)+(c.entry.y-a.y)*ux>0?'left':'right',sign=side==='left'?1:-1,nx=-uy*sign,ny=ux*sign;
 if(requiredSide!==null&&side!==requiredSide)return null;
 const along=p=>(p.x-a.x)*ux+(p.y-a.y)*uy;
 const normal=p=>(p.x-a.x)*nx+(p.y-a.y)*ny;
 const point=(x,y)=>({x:x||0,y:y||0,z:0});
 const vx=old[1].x-old[0].x,vy=old[1].y-old[0].y,parallel=vx*(b.y-a.y)===vy*(b.x-a.x);
 if(!parallel&&old.length!==4)return null;
 const original=along(old.at(-1)),samples=[Math.max(inset,Math.min(len-inset,original)),inset,len-inset],candidates=[];
 for(const distance of new Set(samples)){
  m.spend();const end=point(a.x+ux*distance+nx*r,a.y+uy*distance+ny*r);
  let bends;
  if(parallel){
   const travel=(distance-along(c.entry))*(vx*ux+vy*uy)/Math.hypot(vx,vy);
   if(travel<=rad+.001)continue;
   const h=normal(c.entry);
   bends=[point(a.x+ux*distance+nx*h,a.y+uy*distance+ny*h)];
  }else{
   const first=old[1],h=normal(first);
   if(h<=r+rad+.001)continue;
   const corner=point(a.x+ux*distance+nx*h,a.y+uy*distance+ny*h);
   if(Math.hypot(corner.x-first.x,corner.y-first.y)<=rad+.001)continue;
   bends=[first,corner];
  }
  const plan={roadId:road.id,station:{kind:'roadStation',distance,side},end,bends};
  const points=nwRepairPoints(c,plan),path={...c.path,geometry:{...c.path.geometry,points}},edge={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:plan.station}};
  try{nwValidateCandidatePath(points,m);nwValidateExclusiveAccessRoute(path,c.binding,edge,c.es,m);}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;continue;}
  let length=0;for(let j=1;j<points.length;j++){m.spend();length+=nwRoadSegmentMetrics(points,j-1).length;}
  candidates.push({...plan,length});
 }
 candidates.sort((a,b)=>{m.spend();return a.length-b.length||a.station.distance-b.station.distance;});
 return candidates[0]??null;
}
function nwGroupStation(c,road,m,allowBent,requiredSide,validateRoutes){
 if(validateRoutes===true)return nwValidatedMovementStation(c,road,m,allowBent,requiredSide);
 // A parallel doorway cannot use the positive-approach cardinal projection.
 // Match the single-road correction, without enabling broad detours or
 // changing opposite-side policy for moving networks.
 if(validateRoutes==='moving-network'&&road?.kind==='road'&&!road.geometry.interior.length){
  m.spend();const a=c.es.get(road.payload.startId).geometry.position,b=c.es.get(road.payload.endId).geometry.position;
  const d=c.direction??{x:c.axis==='x'?c.sign:0,y:c.axis==='y'?c.sign:0};
  if(d.x*(b.y-a.y)===d.y*(b.x-a.x))return nwValidatedMovementStation(c,road,m,allowBent,requiredSide)??nwGroupJunctionInsetStation(c,road,m,requiredSide);
 }
 const plan=allowBent?nwRepairMovementStation(c,road,m,requiredSide):nwRepairStation(c,road,m);
 // Other moving-network candidates retain ordinary station admission.
 if(validateRoutes==='moving-network'&&plan){
  const points=nwRepairPoints(c,plan),path={...c.path,geometry:{...c.path.geometry,points}},connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:plan.station}};
  try{nwValidateCandidatePath(points,m);nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;return nwGroupJunctionInsetStation(c,road,m,requiredSide);}
 }
 return validateRoutes==='moving-network'&&!plan?nwGroupJunctionInsetStation(c,road,m,requiredSide):plan;
}
export function nwAccessGroupSameProvider(path,binding,connection,road,es,dx,dy,m,directional=false,allowBent=false,validateRoutes=false){
 const c=nwGroupAccessContext(path,binding,connection,es,dx,dy,m,directional);
 const plan=nwGroupStation(c,road,m,allowBent,connection.payload.targetPort.side,validateRoutes);
 if(road?.id!==connection.targetId||!plan||plan.station.side!==connection.payload.targetPort.side)nwRepairFail('no eligible same-provider same-side station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,road.id]});
 return {points:nwRepairPoints(c,plan),station:plan.station};
}
// Royal Access B2a: opt-in comparison against the eligible original.
// Existing callers retain preservation-first behavior until coordinated
// candidate admission is integrated. No Cartesian product or extra treasury.
export function nwAccessGroupReassign(path,binding,connection,road,es,dx,dy,authority,m,directional=false,allowBent=false,preferBetter=false,validateRoutes=false){
 const c=nwGroupAccessContext(path,binding,connection,es,dx,dy,m,directional);
 if(road?.id!==connection.targetId||road.kind!=='road'||road.payload.rights!=='public')nwRepairFail('invalid original provider','INTERNAL_VERIFICATION_DEFECT');
 const original=nwGroupStation(c,road,m,allowBent,connection.payload.targetPort.side,validateRoutes);
 const eligible=original&&original.station.side===connection.payload.targetPort.side;
 const retain=()=>({roadId:road.id,points:nwRepairPoints(c,original),station:original.station});
 if(eligible&&!preferBetter)return retain();
 // Denied optional improvement is not authority to abandon preservation.
 // A required repair with no eligible original retains the existing errors.
 for(const id of [binding.id,road.id]){
  m.spend();
  if(eligible){if(!authority.resolve({targetId:id,actor:'automated',action:'rebind',defaultAllowed:true,guard:true}).allowed)return retain();}
  else nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 for(const effect of [{id:path.id,action:'reshape'},{id:connection.id,action:'rebind'}]){
  m.spend();
  if(eligible){if(!authority.resolve({targetId:effect.id,actor:'automated',action:effect.action,defaultAllowed:true}).allowed)return retain();}
  else nwRequireAuthority(authority,{...effect,actor:'automated'},{defaultAllowed:true});
 }
 let best=eligible?original:null,bestScore=eligible?nwAccessRouteScore(nwRepairPoints(c,original),road.id,road.id,m,nwAccessRoadDistance(c.entry,road,es,m)):null;
 for(const {road:candidate,proximity} of nwAccessProviderRows(es,c.entry,m)){
  m.spend();
  // Sorted proximity is the primary score: strictly farther providers
  // cannot beat the incumbent. Equal-distance candidates remain eligible.
  if(preferBetter&&bestScore&&proximity>bestScore.proximity)break;
  const sameRoad=candidate.id===road.id;
  // Crossing a stationary road can invalidate the old side without
  // invalidating that provider. Admit the opposite side as an explicit
  // reviewed alternative; do not search it when the old side is valid.
  if(sameRoad&&(validateRoutes!==true||eligible)||!allowBent&&candidate.geometry.interior.length)continue;
  const opposite=connection.payload.targetPort.side==='left'?'right':'left';
  const plan=nwGroupStation(c,candidate,m,allowBent,sameRoad?opposite:null,validateRoutes);
  if(!plan||sameRoad&&plan.station.side!==opposite)continue;
  if(!authority.resolve({targetId:candidate.id,actor:'automated',action:'rebind',defaultAllowed:true,guard:true}).allowed)continue;
  const override={...connection,targetId:candidate.id,payload:{...connection.payload,targetPort:plan.station}};
  if(!authority.resolve({targetId:connection.id,actor:'automated',action:'rebind',defaultAllowed:true,recordOverride:override}).allowed)continue;
  const score=nwAccessRouteScore(nwRepairPoints(c,plan),candidate.id,road.id,m,proximity);
  m.spend();
  if(!best||nwCompareAccessScores(score,bestScore)<0){best=plan;bestScore=score;}
 }
 if(!best)nwRepairFail('no authorized alternate provider station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,road.id]});
 return {roadId:best.roadId,points:nwRepairPoints(c,best),station:best.station};
}
// Cold replay of an exact reviewed alternate. No provider discovery or retry.
// When improvement is enabled, compare only the reviewed and original routes.
// Independent delta verification and original-world authority remain mandatory.
export function nwAccessGroupReviewed(path,binding,connection,road,es,dx,dy,row,m,directional=false,allowBent=false,preferBetter=false,validateRoutes=false){
 const ctx=nwGroupAccessContext(path,binding,connection,es,dx,dy,m,directional);
 if(road?.id!==connection.targetId||road.kind!=='road'||road.payload.rights!=='public')nwRepairFail('invalid original provider','INTERNAL_VERIFICATION_DEFECT');
 if(!row){
  const plan=nwGroupStation(ctx,road,m,allowBent,connection.payload.targetPort.side,validateRoutes);
  if(!plan||plan.station.side!==connection.payload.targetPort.side)nwRepairFail('missing reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
  return {roadId:road.id,points:nwRepairPoints(ctx,plan),station:plan.station};
 }
 const sameRoad=row.roadId===road.id,opposite=connection.payload.targetPort.side==='left'?'right':'left';
 if(row.connectionId!==connection.id||sameRoad&&(validateRoutes!==true||row.side!==opposite))nwRepairFail('invalid reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
 const original=nwGroupStation(ctx,road,m,allowBent,connection.payload.targetPort.side,validateRoutes);
 const eligible=original&&original.station.side===connection.payload.targetPort.side;
 if(eligible&&(!preferBetter||sameRoad))nwRepairFail('reviewed alternate replaces eligible original','INTERNAL_VERIFICATION_DEFECT');
 const candidate=es.get(row.roadId),plan=nwGroupStation(ctx,candidate,m,allowBent,sameRoad?opposite:null,validateRoutes);
 if(!plan||plan.station.side!==row.side||plan.station.distance!==row.distance)nwRepairFail('reviewed alternate station differs','INTERNAL_VERIFICATION_DEFECT');
 if(eligible){
  const score=(p,r)=>nwAccessRouteScore(nwRepairPoints(ctx,p),r.id,road.id,m,nwAccessRoadDistance(ctx.entry,r,es,m));
  if(nwCompareAccessScores(score(plan,candidate),score(original,road))>=0)nwRepairFail('reviewed alternate does not improve original','INTERNAL_VERIFICATION_DEFECT');
 }
 return {roadId:plan.roadId,points:nwRepairPoints(ctx,plan),station:plan.station};
}
// Curvature C1a: single-building movement can use the proven local
// frontage route families on a bent provider. Keep the straight-road
// strategy and existing cross-provider ranking unchanged. Convert the
// chosen fully validated route to the established reviewed movement plan;
// cold replay recomputes that same provider under the shared meter.
function nwRepairMovementStation(c,road,m,requiredSide=null){
 if(road?.kind!=='road'||road.payload.rights!=='public'||!road.geometry.interior.length)return nwRepairStation(c,road,m);
 m.spend();
 const direction=c.direction??{x:c.axis==='x'?c.sign:0,y:c.axis==='y'?c.sign:0};
 const bounds=c.bounds??nwAccessConsumerBounds(c.moved??c.es.get(c.binding.sourceId),m);
 let route;
 try{route=nwAccessBentFrontage({...c,direction,bounds},road,m,requiredSide);}
 catch(error){if(!nwIsEngineRefusal(error,'access','geometry','relationships'))throw error;return null;}
 const points=c.entranceEnd==='start'?route.points:[...route.points].reverse();
 let length=0;for(let i=0;i<points.length-1;i++){m.spend();length+=nwRoadSegmentMetrics(points,i).length;}
 return {roadId:road.id,station:route.station,end:points.at(-1),...(points.length>2?{bends:points.slice(1,-1)}:{}),length};
}
// Single-root translation uses the same validated station/turn kernel as
// stationary-network group movement. Prefer the original side if it is
// still admissible; otherwise the opposite side is an explicit candidate.
// The obstruction-clearance agenda retains its original raw station
// contract, because its reviewed route must survive stripping obstructions.
function nwSingleMovementStation(c,road,m,clearance=false){
 if(clearance)return nwRepairMovementStation(c,road,m);
 if(road?.id!==c.connection.targetId)return nwValidatedMovementStation(c,road,m,true);
 const side=c.connection.payload.targetPort.side;
 return nwValidatedMovementStation(c,road,m,true,side)??nwValidatedMovementStation(c,road,m,true,side==='left'?'right':'left');
}
function nwRepairCandidate(base,intent,plan,m,clearance=false){
 const c=nwRepairContext(base,intent,m),station=clearance?nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance):nwWithResearchRouteInventory(m,c.es,'grid',()=>nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance));
 if(!station||!nwRepairEq(station,plan,m))nwRepairFail('invalid reviewed road station','INTERNAL_VERIFICATION_DEFECT');
 nwRepairPolicy(c,plan,m);
 const points=nwRepairPoints(c,plan);
 const path={...c.path,geometry:{...c.path.geometry,points}};
 const connection={...c.connection,targetId:plan.roadId,payload:{...c.connection.payload,targetPort:plan.station}};
 const effects=[{id:c.building.id,kind:'building',action:'translate',actor:'manual'}];
 if(!nwRepairEq(path,c.path,m))effects.push({id:path.id,kind:path.kind,action:'reshape',actor:'automated'});
 if(!nwRepairEq(connection,c.connection,m))effects.push({id:connection.id,kind:connection.kind,action:'rebind',actor:'automated'});
 const entities=c.w.entities.map(e=>{m.spend();return e.id===c.building.id?c.moved:e.id===path.id?path:e;});
 const relations=c.w.relations.map(r=>{m.spend();return r.id===connection.id?connection:r;});
 const project={...base,world:{...c.w,entities,relations}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:nwRepairSort(effects),evidence};
}
// Distance from the moved doorway to the physical road corridor.
export function nwAccessRoadDistance(entry,road,es,m){
 if(road?.kind!=='road'||road.payload.rights!=='public')return Infinity;
 const points=nwRoadCentreline(road,es);
 let best=Infinity;
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(!l)continue;
  const t=Math.max(0,Math.min(1,((entry.x-a.x)*dx+(entry.y-a.y)*dy)/l));
  best=Math.min(best,Math.max(0,Math.hypot(entry.x-a.x-t*dx,entry.y-a.y-t*dy)-road.payload.width/2));
 }
 return best;
}
// Royal Access A: shared route scoring is separate from route generation,
// eligibility/authority and whole-world validation. Movement discovery uses
// physical corridor proximity first; frontage uses length-first (proximity 0).
// Continuity is only a tie-break. Never round coordinates or route lengths.
export function nwAccessRouteScore(points,roadId,originalId,m,proximity=0){
 let length=0,bends=0;
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i];length+=Math.hypot(b.x-a.x,b.y-a.y);
  if(i+1<points.length){
   const c=points[i+1],ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y;
   if(ux*vy-uy*vx!==0||ux*vx+uy*vy<=0)bends++;
  }
 }
 return {proximity,length,bends,continuity:roadId===originalId?0:1,roadId};
}
export function nwCompareAccessScores(a,b){
 return a.proximity-b.proximity||a.length-b.length||a.bends-b.bends||a.continuity-b.continuity||(a.roadId<b.roadId?-1:a.roadId>b.roadId?1:0);
}
// One bounded provider pass with deterministic order. The caller selects
// either locally validated movement stations or raw obstruction-clearance
// stations; neither mode bypasses independent whole-world admission.
export function nwAccessProviderRows(es,entry,m){
 const rows=[];
 for(const road of es.values()){
  m.spend();if(road.kind!=='road'||road.payload.rights!=='public')continue;
  const proximity=nwAccessRoadDistance(entry,road,es,m);
  rows.push({road,proximity});
 }
 rows.sort((a,b)=>{m.spend();return a.proximity-b.proximity||(a.road.id<b.road.id?-1:a.road.id>b.road.id?1:0);});
 return rows;
}
export function nwAccessProviderDistances(base,intent,m){
 const c=nwRepairContext(base,intent,m),distances=new Map();
 for(const {road,proximity} of nwAccessProviderRows(c.es,c.entry,m)){m.spend();distances.set(road.id,proximity);}
 return {original:c.connection.targetId,distances};
}
export function nwAccessPlans(base,intent,m=nwCreateStructureMeter(),clearance=false,researchInventory=null){
 const c=nwRepairContext(base,intent,m),candidates=[];
 const discover=()=>{
 for(const {road,proximity} of nwAccessProviderRows(c.es,c.entry,m)){
  // Proximity is the primary score and rows are ordered. Keep equal
  // distances eligible, but do not spend on providers outside the top cap.
  if(candidates.length>=NW_ACCESS_CANDIDATES&&proximity>candidates[NW_ACCESS_CANDIDATES-1].score.proximity)break;
  m.spend();const plan=nwSingleMovementStation(c,road,m,clearance);
  if(plan)candidates.push({plan,score:nwAccessRouteScore(nwRepairPoints(c,plan),road.id,c.connection.targetId,m,proximity)});
 }
 candidates.sort((a,b)=>{m.spend();return nwCompareAccessScores(a.score,b.score);});
 return candidates.slice(0,NW_ACCESS_CANDIDATES).map(r=>{m.spend();return r.plan;});
 };
 // c.es is newly constructed by nwRepairContext. Search only reads it.
 return researchInventory&&!clearance?nwWithResearchRouteInventory(m,c.es,researchInventory,discover):discover();
}
// Experimental ranked agenda: equal-proximity tiers are fully generated
// and sorted before yielding. A later tier cannot beat an earlier one;
// the original global retained-candidate cap still applies across tiers.
// A verified direct route admits only providers that can match/beat its
// primary proximity score. This is a score bound, not a search radius.
export function nwResearchAccessPlanBatches(base,intent,m,researchInventory=null,directProject=null){
 const c=nwRepairContext(base,intent,m),rows=nwAccessProviderRows(c.es,c.entry,m);
 if(directProject)nwAccessBetterThanDirect(base,intent,directProject,[],m);
 const bound=directProject?nwAccessRoadDistance(c.entry,c.es.get(c.connection.targetId),c.es,m):Infinity;
 let cursor=0,retained=0;
 return Object.freeze({next(){
  if(retained>=NW_ACCESS_CANDIDATES)return null;
  const discover=()=>{
   while(cursor<rows.length){
    const proximity=rows[cursor].proximity;if(proximity>bound)return null;
    const candidates=[];
    do{
     m.spend();const {road}=rows[cursor++],plan=nwSingleMovementStation(c,road,m,false);
     if(plan)candidates.push({plan,score:nwAccessRouteScore(nwRepairPoints(c,plan),road.id,c.connection.targetId,m,proximity)});
    }while(cursor<rows.length&&rows[cursor].proximity===proximity);
    candidates.sort((a,b)=>{m.spend();return nwCompareAccessScores(a.score,b.score);});
    const plans=candidates.slice(0,NW_ACCESS_CANDIDATES-retained).map(r=>{m.spend();return r.plan;});
    retained+=plans.length;if(plans.length)return plans;
   }
   return null;
  };
  return researchInventory?nwWithResearchRouteInventory(m,c.es,researchInventory,discover):discover();
 }});
}
// Compare an already verified direct movement against generated repair plans.
// Score represented route points; independent candidate validation still
// precedes replacing direct. No new search at Apply.
export function nwAccessBetterThanDirect(base,intent,directProject,plans,m){
 const c=nwRepairContext(base,intent,m);
 let directPath=null,directEdge=null;
 for(const e of directProject.world.entities){m.spend();if(e.id===c.path.id){directPath=e;break;}}
 for(const r of directProject.world.relations){m.spend();if(r.id===c.connection.id){directEdge=r;break;}}
 if(!directPath||!directEdge||directEdge.targetId!==c.connection.targetId)nwRepairFail('direct route comparison records differ','INTERNAL_VERIFICATION_DEFECT');
 const proximity=nwAccessRoadDistance(c.entry,c.es.get(directEdge.targetId),c.es,m);
 const incumbent=nwAccessRouteScore(directPath.geometry.points,directEdge.targetId,c.connection.targetId,m,proximity);
 const better=[];
 for(const plan of plans){
  m.spend();const distance=nwAccessRoadDistance(c.entry,c.es.get(plan.roadId),c.es,m);
  const score=nwAccessRouteScore(nwRepairPoints(c,plan),plan.roadId,c.connection.targetId,m,distance);
  if(nwCompareAccessScores(score,incumbent)<0)better.push(plan);
 }
 return better;
}
export function nwAccessRoutePoints(base,intent,plan,m=nwCreateStructureMeter(),clearance=false){
 const c=nwRepairContext(base,intent,m),station=nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance);
 if(!station||!nwRepairEq(station,plan,m))nwRepairFail('invalid reviewed road station','INTERNAL_VERIFICATION_DEFECT');
 nwRepairPolicy(c,plan,m);
 return nwRepairPoints(c,station);
}
export function nwChooseAccess(base,intent,m=nwCreateStructureMeter()){
 const candidates=nwAccessPlans(base,intent,m);
 let last='no eligible road station';
 for(const plan of candidates){
  m.spend();
  try{const proposal=nwRepairCandidate(base,intent,plan,m);return {plan,proposal};}
  catch(e){if(!nwIsEngineRefusal(e,'access','geometry','relationships','authority'))throw e;last=e.message;}
 }
 nwRepairFail('no verified access route: '+last,'NO_VERIFIED_CANDIDATE');
}
export function nwBuildAccess(base,intent,plan,m=nwCreateStructureMeter(),clearance=false){return nwRepairCandidate(base,intent,plan,m,clearance);}
export function nwVerifyAccessDelta(base,after,intent,plan,reported,m=nwCreateStructureMeter(),clearance=false){
 const c=nwRepairContext(base,intent,m),a=base.world,b=after.world;
 nwRepairPolicy(c,plan,m);
 const eq=(x,y)=>nwRepairEq(x,y,m);
 if(base.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem||!eq(a.allocation,b.allocation)||!eq(a.policies,b.policies))nwRepairFail('delta metadata changed','INTERNAL_VERIFICATION_DEFECT');
 if(a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)nwRepairFail('delta lifecycle changed','INTERNAL_VERIFICATION_DEFECT');
 const seen=new Set(),actual=[];
 for(const e of b.entities){
  m.spend();const old=c.es.get(e.id);if(!old||seen.has(e.id))nwRepairFail('delta entity identity changed','INTERNAL_VERIFICATION_DEFECT');seen.add(e.id);
  if(e.id===c.building.id){if(!eq(c.moved,e))nwRepairFail('delta building displacement differs','INTERNAL_VERIFICATION_DEFECT');actual.push({id:e.id,kind:e.kind,action:'translate',actor:'manual'});}
  else if(e.id===c.path.id){
   const points=nwRepairPoints(c,plan);
   if(!eq({...old,geometry:{...old.geometry,points}},e))nwRepairFail('delta route differs','INTERNAL_VERIFICATION_DEFECT');
   if(!eq(old,e))actual.push({id:e.id,kind:e.kind,action:'reshape',actor:'automated'});
  }else if(!eq(old,e))nwRepairFail('delta unrelated entity changed','INTERNAL_VERIFICATION_DEFECT');
 }
 const prior=new Map(a.relations.map(r=>[r.id,r]));seen.clear();
 for(const e of b.relations){
  m.spend();const old=prior.get(e.id);if(!old||seen.has(e.id))nwRepairFail('delta relation identity changed','INTERNAL_VERIFICATION_DEFECT');seen.add(e.id);
  if(e.id===c.connection.id){
   if(!eq({...old,targetId:plan.roadId,payload:{...old.payload,targetPort:plan.station}},e))nwRepairFail('delta service rebind differs','INTERNAL_VERIFICATION_DEFECT');
   if(!eq(old,e))actual.push({id:e.id,kind:e.kind,action:'rebind',actor:'automated'});
  }else if(!eq(old,e))nwRepairFail('delta unrelated relation changed','INTERNAL_VERIFICATION_DEFECT');
 }
 if(!eq(nwRepairSort(actual),reported))nwRepairFail('delta effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 const road=c.es.get(plan.roadId),station=clearance?nwSingleMovementStation(c,road,m,clearance):nwWithResearchRouteInventory(m,c.es,'grid',()=>nwSingleMovementStation(c,road,m,clearance));
 if(!station||!eq(station,plan))nwRepairFail('delta reviewed station differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);
 return actual;
}

// Shared bounded turn-family samples in local segment coordinates. The
// caller converts local distance to the real provider station and verifies.
function nwAccessSampleFrontageTurns(c,a,ux,uy,nx,ny,r,rad,len,approach,height,route,m){
 const {x:vx,y:vy}=c.direction,bounds=c.bounds,minLeg=rad+.01;
 const point=(x,y)=>({x:x||0,y:y||0,z:0});
 const along=p=>(p.x-a.x)*ux+(p.y-a.y)*uy;
 const normal=p=>(p.x-a.x)*nx+(p.y-a.y)*ny-r;
 if(height>minLeg){
  const travels=[minLeg,rad*2+1];
  if(approach>0)travels.push(height/(2*approach));
  // At most three distinct first-leg lengths and a fixed set of station
  // samples. Test the shortest clear turn and the legacy half-height turn.
  let minAlong=Infinity,maxAlong=-Infinity;
  for(const x of [bounds.minX,bounds.maxX])for(const y of [bounds.minY,bounds.maxY]){
   m.spend();const t=along({x,y});minAlong=Math.min(minAlong,t);maxAlong=Math.max(maxAlong,t);
  }
  for(const travel of new Set(travels)){
   m.spend();if(!(travel>=minLeg))continue;
   const first=point(c.entry.x+vx*travel,c.entry.y+vy*travel),h=normal(first),s=along(first);
   if(h<=minLeg)continue;
   if(approach>0)route([first],s);
   // Two-bend approaches: try a diagonal middle leg to a short final
   // perpendicular approach, or a parallel middle leg when useful.
   // Stations include the nearest eligible projection and both sides of
   // the consumer's projected bounds. Exact predicates decide validity.
   const lo=minLeg,hi=len-minLeg;
   if(hi<=lo)continue;
   for(const distance of new Set([Math.max(lo+.01,Math.min(hi-.01,s)),minAlong-minLeg,maxAlong+minLeg])){
    if(!(distance>lo&&distance<hi))continue;
    for(const lastHeight of new Set([minLeg,h])){
     m.spend();const corner=point(a.x+ux*distance+nx*(r+lastHeight),a.y+uy*distance+ny*(r+lastHeight));
     if(Math.hypot(first.x-corner.x,first.y-corner.y)<.01)continue;
     route([first,corner],distance);
    }
   }
  }
 }
}

// Royal Curvature B2: direct and bounded turn families against individual segments of
// a real bent provider. The candidate station is cumulative along the
// complete road. Do not synthesize a temporary straight road or exempt
// neighbouring segments from clearance checks. No new authority.
// Research discovery radius is measured to the sampled service terminal, not route length.
function nwAccessWithinRadius(entry,terminal,radius,m){
 if(radius===null||radius===undefined)return true;
 return nwLedgerDetail(m,'radius-station-check',()=>{m.spend();return Math.hypot(terminal.x-entry.x,terminal.y-entry.y)<=radius;});
}
function nwAccessRoadMayReach(entry,road,es,radius,m){
 if(radius===null)return true;
 return nwLedgerDetail(m,'radius-provider-check',()=>{
  const points=nwRoadCentreline(road,es),pad=radius+road.payload.width/2+1e-7;
  for(let i=1;i<points.length;i++){m.spend();const a=points[i-1],b=points[i];if(entry.x>=Math.min(a.x,b.x)-pad&&entry.x<=Math.max(a.x,b.x)+pad&&entry.y>=Math.min(a.y,b.y)-pad&&entry.y<=Math.max(a.y,b.y)+pad)return true;}
  return false;
 });
}
function nwAccessBentFrontage(c,road,m,requiredSide=null,groupFallback=false){
 const points=nwRoadCentreline(road,c.es),rad=c.path.payload.width/2,r=road.payload.width/2;
 const vx=c.direction.x,vy=c.direction.y,minLeg=rad+.001,candidates=[],seen=new Set();
 const point=(x,y)=>({x:x||0,y:y||0,z:0});
 let prefix=0;
 for(let i=0;i<points.length-1;i++){
  m.spend();const {a,b,length:len,end}=nwRoadSegmentMetrics(points,i,prefix),start=prefix;prefix=end;
  if(!len)continue;
  const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len;
  const side=(c.entry.x-a.x)*(-uy)+(c.entry.y-a.y)*ux>0?'left':'right',s=side==='left'?1:-1;
  if(requiredSide!==null&&side!==requiredSide)continue;
  const nx=-uy*s,ny=ux*s,approach=-(vx*nx+vy*ny);
  const height=(c.entry.x-a.x)*nx+(c.entry.y-a.y)*ny-r;
  // This is only a prefilter; the exact existing terminal/entrance
  // validators decide whether the represented ray is admissible.

  function add(bends,local,terminal){
   m.spend();
   if(local<=minLeg||len-local<=minLeg||!nwAccessWithinRadius(c.entry,terminal,c.searchRadius,m))return;
   const station={kind:'roadStation',distance:start+local,side};
   const routePoints=nwRepairPoints(c,{end:terminal,bends});
   for(let j=1;j<routePoints.length-1;){
    m.spend();const a=routePoints[j-1],b=routePoints[j],d=routePoints[j+1],ux=b.x-a.x,uy=b.y-a.y,vx=d.x-b.x,vy=d.y-b.y;
    if(ux*vy-uy*vx===0&&ux*vx+uy*vy>0)routePoints.splice(j,1);else j++;
   }
   const key=JSON.stringify([station,routePoints]);if(seen.has(key))return;seen.add(key);
   let length=0;for(let j=0;j<routePoints.length-1;j++){m.spend();length+=nwRoadSegmentMetrics(routePoints,j).length;}
   if(Number.isFinite(length))candidates.push({roadId:road.id,station,points:routePoints,length,index:i,key});
  }
  if(approach>=1-1e-12&&height>minLeg){
   const travel=height/approach,terminal=point(c.entry.x+vx*travel,c.entry.y+vy*travel);
   const local=(terminal.x-a.x)*ux+(terminal.y-a.y)*uy;
   if(travel>minLeg)add([],local,terminal);
  }
  nwAccessSampleFrontageTurns(c,a,ux,uy,nx,ny,r,rad,len,approach,height,(bends,local)=>{
   m.spend();if(!(local>rad+.01&&len-local>rad+.01))return;
   add(bends,local,point(a.x+ux*local+nx*r,a.y+uy*local+ny*r));
  },m);
  // Junction-adjacent entrances can require a terminal farther from the
  // shared node than the ordinary station-span floor. Sample only two
  // endpoint insets and the projected station, no Cartesian road search.
  if(groupFallback&&approach>0&&height>2*(rad+.01)){
   const travel=height/(2*approach),first=point(c.entry.x+vx*travel,c.entry.y+vy*travel);
   const h=(first.x-a.x)*nx+(first.y-a.y)*ny-r;
   const projected=(first.x-a.x)*ux+(first.y-a.y)*uy;
   const inset=r+rad+.01;
   if(h>rad+.01&&len>2*inset)for(const local of new Set([inset,len-inset,Math.max(inset,Math.min(len-inset,projected))])){
    m.spend();const corner=point(a.x+ux*local+nx*(r+h),a.y+uy*local+ny*(r+h));
    if(Math.hypot(first.x-corner.x,first.y-corner.y)<.01)continue;
    add([first,corner],local,point(a.x+ux*local+nx*r,a.y+uy*local+ny*r));
   }
  }
 }
 candidates.sort((a,b)=>{m.spend();return a.length-b.length||a.points.length-b.points.length||a.index-b.index||(a.key<b.key?-1:a.key>b.key?1:0);});
 let last=null;
 for(const route of candidates){
  m.spend();
  const path={...c.path,geometry:{...c.path.geometry,points:route.points}},connection={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:route.station}};
  try{
   nwValidateCandidatePath(route.points,m);
   nwValidateExclusiveAccessRoute(path,c.binding,connection,c.es,m);
   return {roadId:route.roadId,station:route.station,points:route.points};
  }catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;last=error;}
 }
 if(last)throw last;
 nwRepairFail('no eligible bent-road frontage station','RELATIONSHIP_CONFLICT');
}
// RE-11D: fixed frontage departure. Reuse the existing bounded station
// geometry, but derive the departure from the selected local face rather
// than the old route. No discovery or authority is granted by this helper.
// Frontage alone uses shortest-first search. Other movement/rotation
// callers retain their established provider/recovery policy.
export function nwAccessFrontageProvider(path,binding,connection,road,es,direction,bounds,m,requiredSide=null,searchRadius=null,manualConsumerId=null){
 return nwLedgerDetail(m,'frontage-provider',()=>nwAccessFrontageProviderBody(path,binding,connection,road,es,direction,bounds,m,requiredSide,searchRadius,manualConsumerId));
}
function nwAccessFrontageProviderBody(path,binding,connection,road,es,direction,bounds,m,requiredSide,searchRadius,manualConsumerId){
 const c=nwLedgerDetail(m,'frontage-context',()=>nwGroupAccessContext(path,binding,connection,es,0,0,m,{bounds,stagedEntry:true,manualConsumerId}));
 c.direction=direction;c.searchRadius=searchRadius;
 if(road?.kind!=='road'||road.payload.rights!=='public')nwRepairFail('no eligible frontage station','RELATIONSHIP_CONFLICT');
 if(!nwAccessRoadMayReach(c.entry,road,es,searchRadius,m))nwLedgerDetail(m,'radius-provider-pruned',()=>nwRepairFail('provider outside automatic search radius','RELATIONSHIP_CONFLICT'));
 if(road.geometry.interior.length)return nwAccessBentFrontage(c,road,m,requiredSide);
 const a=es.get(road.payload.startId).geometry.position,b=es.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),rad=path.payload.width/2,r=road.payload.width/2;
 if(!len)nwRepairFail('no eligible frontage station','RELATIONSHIP_CONFLICT');
 const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,side=(c.entry.x-a.x)*(-uy)+(c.entry.y-a.y)*ux>0?'left':'right',sign=side==='left'?1:-1,nx=-uy*sign,ny=ux*sign;
 if(requiredSide!==null&&side!==requiredSide)nwRepairFail('no eligible same-side frontage station','RELATIONSHIP_CONFLICT');
 const vx=direction.x,vy=direction.y,approach=-(vx*nx+vy*ny),height=(c.entry.x-a.x)*nx+(c.entry.y-a.y)*ny-r;
 const minLeg=rad+.01;
 const candidates=[],seen=new Set();
 const point=(x,y)=>({x:x||0,y:y||0,z:0});
 function add(plan){
  m.spend();if(!plan||!nwAccessWithinRadius(c.entry,plan.end,searchRadius,m))return;
  const points=nwRepairPoints(c,plan);
  for(let i=1;i<points.length-1;){
   m.spend();const a=points[i-1],b=points[i],d=points[i+1],ux=b.x-a.x,uy=b.y-a.y,vx=d.x-b.x,vy=d.y-b.y;
   if(ux*vy-uy*vx===0&&ux*vx+uy*vy>0)points.splice(i,1);else i++;
  }
  const key=JSON.stringify([plan.station,points]);if(seen.has(key))return;seen.add(key);
  let length=0;for(let i=1;i<points.length;i++){m.spend();length+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);}
  if(Number.isFinite(length))candidates.push({roadId:road.id,station:plan.station,points,length,key});
 }
 // Retain the old candidate so this bounded search cannot lose a formerly
 // valid route merely because the new shorter families fail.
 nwLedgerDetail(m,'frontage-initial-station',()=>add(nwRepairStation(c,road,m)));
 function route(bends,distance){
  m.spend();if(!(distance>minLeg&&len-distance>minLeg))return;
  const end=point(a.x+ux*distance+nx*r,a.y+uy*distance+ny*r);
  add({roadId:road.id,station:{kind:'roadStation',distance,side},end,bends});
 }
 nwLedgerDetail(m,'frontage-candidate-generation',()=>nwAccessSampleFrontageTurns(c,a,ux,uy,nx,ny,r,rad,len,approach,height,route,m));
 nwLedgerDetail(m,'frontage-candidate-sort',()=>candidates.sort((a,b)=>{m.spend();return a.length-b.length||a.points.length-b.points.length||(a.key<b.key?-1:a.key>b.key?1:0);}));
 let last=null;
 for(const route of candidates){
  m.spend();
  const nextPath={...path,geometry:{...path.geometry,points:route.points}},nextEdge={...connection,targetId:road.id,payload:{...connection.payload,targetPort:route.station}};
  try{
   nwLedgerDetail(m,'frontage-candidate-proof',()=>{nwValidateCandidatePath(route.points,m);nwValidateExclusiveAccessRoute(nextPath,binding,nextEdge,es,m);});
   return {roadId:road.id,station:route.station,points:route.points};
  }catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;last=error;}
 }
 if(last)throw last;
 nwRepairFail('no eligible frontage station','RELATIONSHIP_CONFLICT');
}


// Royal Curvature C2a: detached dependent repair for an already staged
// replacement centreline, with unchanged provider ID, endpoints and width.
// No admission or host authority. First preserve the physical terminal and
// route when possible; otherwise reconstruct the exclusive route on the
// same provider and side using the qualified frontage sampler. Caller must
// independently verify its own root edit and validate the complete result.
export function nwRepairReshapedRoadDependents(base,oldRoad,newRoad,m=nwCreateStructureMeter(),split=false,widthEdit=false){
 if(oldRoad?.kind!=='road'||newRoad?.kind!=='road'||oldRoad.id!==newRoad.id||
    !(widthEdit?nwRepairEq({...oldRoad,payload:{...oldRoad.payload,width:newRoad.payload.width}},newRoad,m):nwRepairEq({...oldRoad,geometry:null},{...newRoad,geometry:null},m)))
  nwRepairFail('road repair requires unchanged road identity and non-edited fields','INTERNAL_VERIFICATION_DEFECT');
 if(widthEdit&&(split||oldRoad.payload.width===newRoad.payload.width))nwRepairFail('invalid width repair mode','INTERNAL_VERIFICATION_DEFECT');
 const w=base.world,es=new Map(),bindings=new Map(),connections=new Map(),affected=[];
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 if(!nwRepairEq(es.get(oldRoad.id),oldRoad,m))nwRepairFail('road repair base differs','INTERNAL_VERIFICATION_DEFECT');
 es.set(newRoad.id,newRoad);
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding'){const rows=bindings.get(r.targetId)||[];rows.push(r);bindings.set(r.targetId,rows);}
  if(r.kind==='connection'){const rows=connections.get(r.sourceId)||[];rows.push(r);connections.set(r.sourceId,rows);if(r.targetId===oldRoad.id)affected.push(r);}
 }
 // CW-3: widening can obstruct a route belonging to a different provider.
 // Only actual corridor contact enters the existing same-provider repair.
 if(widthEdit&&newRoad.payload.width>oldRoad.payload.width){
  const rp=nwRoadCentreline(newRoad,es);
  for(const [id,rows] of connections){
   m.spend();if(rows.some(r=>{m.spend();return r.targetId===oldRoad.id;}))continue;
   const path=es.get(id);if(path?.kind!=='accessPath')continue;
   const pp=path.geometry.points,radius=path.payload.width/2+newRoad.payload.width/2;
   let hit=false;
   for(let i=1;i<pp.length&&!hit;i++)for(let j=1;j<rp.length&&!hit;j++){
    m.spend();hit=nwGeometrySegmentsNear(pp[i-1],pp[i],rp[j-1],rp[j],radius,m);
   }
   if(hit){if(rows.length!==1)nwRepairFail('obstructed route requires exclusive terminal','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[id,newRoad.id]});affected.push(rows[0]);}
  }
 }
 return nwWithResearchRouteInventory(m,es,'grid',()=>{
 const authority=nwCreateAuthority(w,m),entityChanges=new Map(),relationChanges=new Map(),effects=[];
 const check=(id,action,options={})=>nwRequireAuthority(authority,{id,actor:'automated',action},{defaultAllowed:true,...options});
 for(const edge of affected){
  m.spend();
  const path=es.get(edge.sourceId),bs=bindings.get(edge.sourceId)||[],cs=connections.get(edge.sourceId)||[];
  if(path?.kind!=='accessPath')nwRepairFail('unsupported dependent road route','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[edge.id]});
  const binding=bs[0],exclusive=cs.length===1&&bs.length===1&&binding.payload.providerPort.end!==edge.payload.sourcePort.end,oldStation=edge.payload.targetPort;
  const provider=es.get(edge.targetId),otherProvider=edge.targetId!==oldRoad.id;
  if(provider?.kind!=='road'||otherProvider&&!widthEdit)nwRepairFail('unexpected repair provider','INTERNAL_VERIFICATION_DEFECT');
  let station,points=path.geometry.points;
  const eligible=exclusive&&nwIsAutomaticPublicAccess(path)&&points.length<=4;
  if(widthEdit&&!eligible)nwRepairFail('width repair requires an exclusive procedural public access path of at most four points','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[path.id,edge.id]});
  try{
   if(widthEdit&&otherProvider){
    // The station did not move; validate the original route against the
    // widened obstruction before using the existing bounded fallback.
    station=oldStation;nwValidateExclusiveAccessRoute(path,binding,edge,es,m);
   }else if(widthEdit){
    // Same centreline: the exact cumulative locator remains meaningful.
    // Move only its physical terminal, even for sub-tolerance width changes.
    const witness=nwRoadLocateStation(nwRoadCentreline(newRoad,es),oldStation.distance,oldStation.side,newRoad.payload.width,.001,m);
    if(typeof witness==='string')nwRepairFail('invalid unchanged width station','INTERNAL_VERIFICATION_DEFECT');
    const terminal=edge.payload.sourcePort.end==='start'?0:points.length-1;
    const candidate=points.map((p,k)=>{m.spend();return k===terminal?{x:witness.point.x||0,y:witness.point.y||0,z:0}:p;});
    nwValidateCandidatePath(candidate,m);
    nwValidateExclusiveAccessRoute({...path,geometry:{...path.geometry,points:candidate}},binding,edge,es,m);
    points=candidate;station=oldStation;
   }else{
    station=nwRetainRoadStation(oldRoad,newRoad,oldStation,es,m,split);
    if(exclusive)nwValidateExclusiveAccessRoute(path,binding,{...edge,payload:{...edge.payload,targetPort:station}},es,m);
   }
  }catch(error){
   if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;
   // Preserve prior refusal for unsupported reconstruction. Continuing
   // stations on shared or authored routes can still be retained.
   if(!eligible)throw error;
   const building=es.get(binding.sourceId),start=binding.payload.providerPort.end==='start',p=points[start?0:points.length-1],q=points[start?1:points.length-2];
   const len=Math.hypot(q.x-p.x,q.y-p.y);
   if(!len)nwRepairFail('invalid dependent departure','INTERNAL_VERIFICATION_DEFECT');
   const route=nwAccessFrontageProvider(path,binding,edge,provider,es,{x:(q.x-p.x)/len||0,y:(q.y-p.y)/len||0},nwAccessConsumerBounds(building,m),m,oldStation.side);
   station={...oldStation,distance:route.station.distance,side:route.station.side};points=route.points;
  }
  // Key order in an imported archive is not a change of station or point.
  let pathChanged=points.length!==path.geometry.points.length;
  if(!pathChanged)for(let k=0;k<points.length;k++){m.spend();const p=points[k],q=path.geometry.points[k];if(p.x!==q.x||p.y!==q.y||p.z!==q.z)pathChanged=true;}
  const stationChanged=station.distance!==oldStation.distance||station.side!==oldStation.side;
  if(!pathChanged&&!stationChanged)continue;
  check(provider.id,'rebind',{guard:true});check(edge.id,'rebind',{guard:true});
  if(binding&&exclusive)check(binding.id,'rebind',{guard:true});
  if(pathChanged){check(path.id,'reshape');const replacement={...path,geometry:{...path.geometry,points}};entityChanges.set(path.id,replacement);effects.push({id:path.id,kind:path.kind,action:'reshape',actor:'automated'});}
  if(stationChanged){
   const replacement={...edge,payload:{...edge.payload,targetPort:station}};
   check(path.id,'rebind',{guard:true});check(edge.id,'rebind');check(edge.id,'rebind',{recordOverride:replacement});
   relationChanges.set(edge.id,replacement);effects.push({id:edge.id,kind:edge.kind,action:'rebind',actor:'automated'});
  }
 }
 return {entityChanges,relationChanges,effects:nwRepairSort(effects)};
 });
}

// Shared B2b/B2c represented-route comparison; no candidate authority here.
export function nwGroupRouteScores(paths,project,m){
 const es=new Map(),edges=new Map(),scores=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 for(const r of project.world.relations){m.spend();edges.set(r.id,r);}
 for(const [id,info] of paths){
  m.spend();const path=es.get(id),edge=edges.get(info.connectionId),road=es.get(edge?.targetId);
  if(!path||!road)nwRepairFail('verified group route records missing','INTERNAL_VERIFICATION_DEFECT');
  const points=path.geometry.points,entry=info.entranceEnd==='start'?points[0]:points.at(-1);
  const score=nwAccessRouteScore(points,road.id,info.originalId,m,nwAccessRoadDistance(entry,road,es,m));
  scores.set(id,{score,entry});
 }
 return {es,scores};
}
export function nwGroupRouteImproves(before,after,m){
 let better=false;
 if(before.size!==after.size)nwRepairFail('group score inventory differs','INTERNAL_VERIFICATION_DEFECT');
 for(const [id,{score}] of before){
  m.spend();const next=after.get(id);
  if(!next)nwRepairFail('group score record missing','INTERNAL_VERIFICATION_DEFECT');
  const c=nwCompareAccessScores(next.score,score);
  if(c>0)return false;
  if(c<0)better=true;
 }
 return better;
}
export function nwGroupMayImprove(incumbent,strategy,m){
 for(const {score,entry} of incumbent.scores.values()){
  m.spend();
  // Corridor distance is a lower bound on route length. A straight
  // shortest route cannot improve on the same provider.
  const detour=score.length>score.proximity||score.bends>0;
  if(strategy==='same-provider'&&detour)return true;
  if(strategy!=='alternate-provider')continue;
  for(const road of incumbent.es.values()){
   m.spend();if(road.kind!=='road'||road.payload.rights!=='public'||road.id===score.roadId)continue;
   const distance=nwAccessRoadDistance(entry,road,incumbent.es,m);
   if(distance<score.proximity||distance===score.proximity&&(detour||score.continuity!==0))return true;
  }
 }
 return false;
}

 // Transform inventories use original bindings and an engine-specific
 // affected-root predicate. Shared/ineligible paths cannot be optimized.
export function nwTransformAccessPaths(base,affected,m){
 const es=new Map(),bindings=new Map(),connections=new Map(),paths=new Map();
 for(const e of base.world.entities){m.spend();es.set(e.id,e);}
 for(const r of base.world.relations){
  m.spend();const map=r.kind==='access-binding'?bindings:r.kind==='connection'?connections:null;
  if(map){const key=r.kind==='access-binding'?r.targetId:r.sourceId,list=map.get(key)||[];list.push(r);map.set(key,list);}
 }
 for(const [id,bs] of bindings){
  m.spend();const cs=connections.get(id)||[];
  if(!affected(bs,cs,es,m))continue;
  const path=es.get(id),b=bs[0],c=cs[0];
  if(bs.length!==1||cs.length!==1||!nwIsAutomaticPublicAccess(path)||es.get(c.targetId)?.payload.rights!=='public')return null;
  paths.set(id,{connectionId:c.id,originalId:c.targetId,entranceEnd:b.payload.providerPort.end});
 }
 return paths.size?paths:null;
}
// Optional optimization has the same 600k Review reserve as coordinated
// group search. No refill or new budget. Required candidate search remains
// unchanged. Explicit resource exhaustion and verifier faults propagate.
export function nwImproveTransformAccess(base,incumbent,root,initialWork,inventory,build,verify,refusal){
 if(incumbent.strategy==='alternate-provider'||root.snapshot().remaining<=NW_ACCESS_TREASURY.verificationReserve+2*initialWork)return incumbent;
 const m=nwAccessSearchLease(root);
 const paths=inventory(m);if(!paths)return incumbent;
 let scores=nwGroupRouteScores(paths,incumbent.proposal.project,m),verified=false;
 const strategies=incumbent.strategy==='direct'?['same-provider','alternate-provider']:['alternate-provider'];
 for(const strategy of strategies){
  // A previous build is a conservative admission heuristic, not a
  // guarantee of cost. Actual charges and the lease remain authoritative.
  if(m.snapshot().remaining<=2*initialWork||!nwGroupMayImprove(scores,strategy,m))continue;
  if(!verified){nwRequireIndependentVerification(()=>verify(incumbent,m));verified=true;}
  let candidate;
  try{candidate=build(strategy,m);}catch(error){if(!refusal(error)&&!nwIsEngineRefusal(error,'authority'))throw error;continue;}
  const next=nwGroupRouteScores(paths,candidate.proposal.project,m);
  if(!nwGroupRouteImproves(scores.scores,next.scores,m))continue;
  nwRequireIndependentVerification(()=>verify(candidate,m));
  incumbent=candidate;scores=next;
 }
 return incumbent;
}


// DC-4B: reuse the qualified frontage sampler on the continuing fragments
// of one original provider, not a new global route or provider search.
export function nwRepairCrossroadsAccess(path,binding,edge,roads,es,m){
 if(!nwIsAutomaticPublicAccess(path)||path.geometry.points.length>4)nwRepairFail('crossroads repair requires automatic public access of at most four points','CANDIDATE_UNSUPPORTED');
 const points=path.geometry.points,start=binding.payload.providerPort.end==='start',p=points[start?0:points.length-1],q=points[start?1:points.length-2],len=Math.hypot(q.x-p.x,q.y-p.y);
 if(!len)nwRepairFail('invalid access departure','INTERNAL_VERIFICATION_DEFECT');
 const bounds=nwAccessConsumerBounds(es.get(binding.sourceId),m),direction={x:(q.x-p.x)/len||0,y:(q.y-p.y)/len||0};
 let best=null,last=null;
 for(const road of roads){
  m.spend();
  try{
   const r=nwAccessFrontageProvider(path,binding,edge,road,es,direction,bounds,m,edge.payload.targetPort.side);
   const score=nwAccessRouteScore(r.points,road.id,edge.targetId,m);
   if(!best||nwCompareAccessScores(score,best.score)<0)best={...r,score};
  }catch(e){if(!nwIsEngineRefusal(e,'geometry','relationships','access'))throw e;last=e;}
 }
 if(best)return best;
 if(last)throw last;
 nwRepairFail('no continuing crossroads access fragment','RELATIONSHIP_CONFLICT');
}

import {nwChooseTransformAccessLifecycle,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection} from './world-access-recovery.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal,nwCreateCandidateFailure } from './world-diagnostic.js';
import { nwDeformImageBoundary,NW_LIMITS,nwParseAddress } from './world-structure.js';
import { nwPosePoint,nwPoseBasis } from './world-pose.js';
import { NW_GEOMETRY_LIMITS,nwRoadCentreline,nwGeometryWorldPolygons,nwEntranceFacePosition } from './world-geometry.js';
import { NW_DEFAULT_RECONNECT_WIDTH } from './world-access-service.js';
import { nwAccessFrontageProvider,nwAccessRouteScore,nwCompareAccessScores } from './world-access.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';

// RE-11D1: detached frontage intent and fixed provider replay. The selected
// exterior face is functional: its midpoint becomes the named entrance.
// No second saved frontage field, lifecycle change or host authority.
function nwFrontFail(message,code='INVALID_INPUT',id){
 throw new NwDiagnosticError(code,'Native frontage: '+message,id?{affectedRecordIds:[id]}:{},'frontage');
}
function nwFrontEq(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
export function nwNormalizeFrontage(request,m){
 m.spend();
 const keys=['operation','targetId','polygonIndex','edgeIndex',...(request&&Object.hasOwn(request,'allowAccessLoss')?['allowAccessLoss']:[])];
 if(!request||typeof request!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(request))||
   Reflect.ownKeys(request).length!==keys.length||keys.some(k=>{
    const d=Object.getOwnPropertyDescriptor(request,k);return !d?.enumerable||!Object.hasOwn(d,'value');
   }))nwFrontFail('invalid intent fields');
 if(Object.hasOwn(request,'allowAccessLoss')&&typeof request.allowAccessLoss!=='boolean')nwFrontFail('invalid access loss permission');
 const {operation,targetId,polygonIndex,edgeIndex}=request;
 if(operation!=='frontage')nwFrontFail('unsupported operation','UNSUPPORTED_CAPABILITY');
 nwParseAddress(targetId);
 for(const [v,max] of [[polygonIndex,NW_LIMITS.polygons],[edgeIndex,NW_LIMITS.vertices]])
  if(!Number.isSafeInteger(v)||Object.is(v,-0)||v<0||v>=max)nwFrontFail('invalid exterior edge index');
 return Object.freeze({operation,targetId,polygonIndex,edgeIndex,...(request.allowAccessLoss===true?{allowAccessLoss:true}:{})});
}
function nwFrontContext(base,request,m,stage=null,rootOnly=false){
 const intent=nwNormalizeFrontage(request,m),w=base.world,es=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const building=es.get(intent.targetId);
 if(!building)nwFrontFail('unknown building');
 if(building.kind!=='building'||building.payload.functionalClass!=='access-required'||building.payload.ports.length!==1)
  nwFrontFail('one access-required building with one entrance supported','UNSUPPORTED_CAPABILITY',building.id);
 const geometry=stage?.geometry||building.geometry;
 const ring=geometry.polygons[intent.polygonIndex]?.outer;
 if(!ring||intent.edgeIndex>=ring.length)nwFrontFail('selected exterior edge does not exist','INVALID_INPUT',building.id);
 const bindings=[];
 for(const r of w.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
 if(bindings.length!==1)nwFrontFail('one access binding required','UNSUPPORTED_CAPABILITY',building.id);
 const binding=bindings[0],path=es.get(binding.targetId),port=building.payload.ports[0],connections=[];
 if(path?.kind!=='accessPath'||binding.payload.entrance.key!==port.key)nwFrontFail('exclusive connected entrance required','UNSUPPORTED_CAPABILITY',building.id);
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding'&&r.targetId===path.id&&r.id!==binding.id)nwFrontFail('shared access unsupported','UNSUPPORTED_CAPABILITY',path.id);
  if(r.kind==='connection'&&r.sourceId===path.id)connections.push(r);
 }
 if(connections.length!==1)nwFrontFail('one road terminal required','UNSUPPORTED_CAPABILITY',path.id);
 const connection=connections[0],a=ring[intent.edgeIndex],b=ring[(intent.edgeIndex+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(stage&&path.origin==='authored')for(const r of w.relations){
  m.spend();if((r.sourceId===path.id||r.targetId===path.id)&&r.id!==binding.id&&r.id!==connection.id)
   nwFrontFail('authored connector has other dependencies','UNSUPPORTED_CAPABILITY',path.id);
 }
 if(!(len>path.payload.width))nwFrontFail('chosen edge cannot contain the corridor width','GEOMETRIC_CONFLICT',building.id);
 const point=stage?stage.point:{x:(a.x+b.x)/2||0,y:(a.y+b.y)/2||0};
 if(!stage&&nwFrontEq(point,port.point,m))nwFrontFail('entrance already at selected midpoint');
 const pictured=nwDeformImageBoundary(building,geometry,w.entities,m),nextBuilding={...pictured,payload:{...pictured.payload,ports:[{...port,point}]}};
 const {cos,sin}=nwPoseBasis(building.geometry.transform.rotation),nx=dy/len,ny=-dx/len;
 const direction={x:cos*nx-sin*ny||0,y:sin*nx+cos*ny||0},bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of nwGeometryWorldPolygons(nextBuilding,m))for(const v of p.outer){
  m.spend();bounds.minX=Math.min(bounds.minX,v.x);bounds.minY=Math.min(bounds.minY,v.y);bounds.maxX=Math.max(bounds.maxX,v.x);bounds.maxY=Math.max(bounds.maxY,v.y);
 }
 es.set(building.id,nextBuilding);
 const authority=nwCreateAuthority(w,m);
 const require=(id,action,actor='automated',options={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...options});
 if(stage)require(building.id,'reshape','manual');
 require(building.id,'rebind','manual');
 if(!rootOnly)require(path.id,'reshape');
 for(const id of [binding.id,connection.targetId])require(id,'rebind','automated',{guard:true});
 return {base,w,intent:stage?.intent||intent,es,building,nextBuilding,path,binding,connection,direction,bounds,authority,require,reshaped:!!stage};
}
function nwFrontRoute(c,road,m){
 if(road?.kind!=='road')nwFrontFail('unsupported road provider','CANDIDATE_UNSUPPORTED');
 c.require(road.id,'rebind','automated',{guard:true});
 const route=nwAccessFrontageProvider(c.path,c.binding,c.connection,road,c.es,c.direction,c.bounds,m,null,null,c.reshaped?c.building.id:null);
 const nextEdge={...c.connection,targetId:road.id,payload:{...c.connection.payload,targetPort:route.station}};
 if(!nwFrontEq(nextEdge,c.connection,m)){
  c.require(c.connection.id,'rebind');c.require(c.connection.id,'rebind','automated',{recordOverride:nextEdge});
 }
 return {route,nextEdge};
}
function nwFrontEffects(c,nextPath,nextEdge,m){
 const effects=[{id:c.building.id,kind:'building',action:c.reshaped?'reshape':'rebind',actor:'manual'}];
 if(!nwFrontEq(nextPath,c.path,m))effects.push({id:c.path.id,kind:'accessPath',action:'reshape',actor:'automated'});
 if(!nwFrontEq(nextEdge,c.connection,m))effects.push({id:c.connection.id,kind:'connection',action:'rebind',actor:'automated'});
 const ids=new Set(effects.map(e=>e.id));
 for(const r of c.w.relations){m.spend();if(!ids.has(r.id)&&(ids.has(r.sourceId)||ids.has(r.targetId)))c.require(r.id,'rebind','automated',{guard:true});}
 return effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
function nwFrontProposal(c,chosen,m){
 const nextPath={...c.path,geometry:{...c.path.geometry,points:chosen.route.points}},nextEdge=chosen.nextEdge;
 const effects=nwFrontEffects(c,nextPath,nextEdge,m);
 const project={...c.base,world:{...c.w,entities:c.w.entities.map(e=>{m.spend();return e.id===c.building.id?c.nextBuilding:e.id===c.path.id?nextPath:e;}),relations:c.w.relations.map(r=>{m.spend();return r.id===nextEdge.id?nextEdge:r;})}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:c.intent,effects,evidence};
}
function nwFrontPlan(route){return Object.freeze({roadId:route.roadId,side:route.station.side,distance:route.station.distance});}
// Length dominates complexity and continuity; stable ties only.
export function nwCompareFrontageRoutes(a,b){const score=x=>({proximity:0,length:x.length,bends:x.n,continuity:x.old,roadId:x.roadId});return nwCompareAccessScores(score(a),score(b));}
// The root is derived from the original connected frontage witness, not a
// caller-provided replacement record. The detached builder cannot search
// for a different face, change the footprint or change the named port key.
function nwFrontLifecycleArgs(original,face,stage){
 const root=(p,m)=>{
  const c=nwFrontContext(original,face,m,stage,true),old=p.world.entities.find(e=>{m.spend();return e.id===c.building.id;});
  if(!nwFrontEq(old,c.building,m))nwFrontFail('original frontage root differs','INTERNAL_VERIFICATION_DEFECT');
  const effects=[{id:c.building.id,kind:'building',action:c.reshaped?'reshape':'rebind',actor:'manual'}];
  const authority=nwCreateAuthority(p.world,m);
  if(c.reshaped)nwRequireAuthority(authority,{id:old.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
  nwRequireAuthority(authority,{id:old.id,actor:'manual',action:'rebind'},{defaultAllowed:true});
  for(const r of p.world.relations){m.spend();if(r.sourceId===old.id||r.targetId===old.id)nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
  return {intent:c.intent,effects,project:{...p,world:{...p.world,entities:p.world.entities.map(e=>{m.spend();return e.id===old.id?c.nextBuilding:e;})}}};
 };
 const stageRoots=(p,m)=>root(p,m).project;
 const build=(p,m)=>{const r=root(p,m);return {...r,evidence:nwValidateRelationships(r.project,m)};};
 const verify=(p,after,reported,m)=>{
  const expected=root(p,m);
  if(!nwFrontEq(expected.project,after,m)||!nwFrontEq(expected.effects,reported,m))nwFrontFail('exact detached frontage root differs','INTERNAL_VERIFICATION_DEFECT');
  nwValidateRelationships(after,m);return expected.effects;
 };
 return [stageRoots,build,verify];
}
function nwChooseFrontLifecycle(base,face,stage,m){
 const [roots,build,verify]=nwFrontLifecycleArgs(base,face,stage);
 return nwChooseTransformAccessLifecycle(base,roots,build,verify,(p,m)=>{
  try{return nwChooseFrontContext(nwFrontContext(p,face,m,stage),m);}
  catch(e){
   // Final preserved-route validation can fail after provider selection.
   // Authenticate only the geometry/relationship candidate failures.
   if(nwIsEngineRefusal(e,'geometry','relationships','access','frontage')&&nwGetDiagnostic(e).code!=='AUTHORITY_RESTRICTION')
    throw nwCreateCandidateFailure('Native frontage: no verified preservation candidate',[nwGetDiagnostic(e)]);
   throw e;
  }
 },(p,a,plan,e,m)=>nwVerifyFrontContext(nwFrontContext(p,face,m,stage),a,plan,e,m),m);
}
function nwBuildFrontLifecycle(base,face,stage,plan,m){
 const c=nwFrontContext(base,face,m,stage,true);
 if(c.intent.allowAccessLoss!==true)nwFrontFail('frontage lifecycle not authorized','CONSENT_REQUIRED');
 const [roots,build]=nwFrontLifecycleArgs(base,face,stage);
 return nwBuildAccessRecoveryCollection(base,roots,build,plan,m,true);
}
function nwVerifyFrontLifecycle(base,after,face,stage,plan,reported,m){
 const c=nwFrontContext(base,face,m,stage,true);
 if(c.intent.allowAccessLoss!==true)nwFrontFail('frontage lifecycle not authorized','CONSENT_REQUIRED');
 const [roots,build,verify]=nwFrontLifecycleArgs(base,face,stage);
 return nwVerifyAccessRecoveryCollection(base,after,roots,build,verify,plan,reported,m,true);
}
// A disconnected building has a real named port but no former route width
// or station to replay. Admission is independent of the loss-policy flag.
function nwFrontIsDisconnected(base,intent,m){
 const b=base.world.entities.find(e=>{m.spend();return e.id===intent.targetId;});
 return b?.kind==='building'&&b.payload.functionalClass==='access-required'&&!base.world.relations.some(r=>{m.spend();return r.kind==='access-binding'&&r.sourceId===b.id;});
}
function nwDisconnectedFrontRoot(base,request,m,stage=null){
 const intent=nwNormalizeFrontage(request,m),w=base.world;
 if(!nwFrontIsDisconnected(base,intent,m))nwFrontFail('disconnected frontage requires an unbound functional building','INTERNAL_VERIFICATION_DEFECT',intent.targetId);
 const b=w.entities.find(e=>{m.spend();return e.id===intent.targetId;});
 if(b.payload.ports.length!==1)nwFrontFail('one named entrance required','UNSUPPORTED_CAPABILITY',b.id);
 const geometry=stage?.geometry??b.geometry,ring=geometry.polygons[intent.polygonIndex]?.outer;
 if(!ring||intent.edgeIndex>=ring.length)nwFrontFail('selected exterior edge does not exist','INVALID_INPUT',b.id);
 const a=ring[intent.edgeIndex],d=ring[(intent.edgeIndex+1)%ring.length],port=b.payload.ports[0],point=stage?.point??{x:(a.x+d.x)/2||0,y:(a.y+d.y)/2||0};
 if(!stage&&nwFrontEq(port.point,point,m))nwFrontFail('entrance already at selected midpoint');
 const selected=nwEntranceFacePosition(a,d,point,m),radius=NW_DEFAULT_RECONNECT_WIDTH/2;
 if(!selected||selected.along<=radius+selected.roundoff||selected.len-selected.along<=radius+selected.roundoff)nwFrontFail('chosen edge cannot contain the default reconnect width','GEOMETRIC_CONFLICT',b.id);
 let matches=0;
 for(const poly of geometry.polygons)for(const r of [poly.outer,...poly.holes])for(let i=0;i<r.length;i++){m.spend();if(nwEntranceFacePosition(r[i],r[(i+1)%r.length],point,m))matches++;}
 if(matches!==1)nwFrontFail('chosen entrance is not on a unique exterior face','GEOMETRIC_CONFLICT',b.id);
 const auth=nwCreateAuthority(w,m);
 if(stage)nwRequireAuthority(auth,{id:b.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
 nwRequireAuthority(auth,{id:b.id,actor:'manual',action:'rebind'},{defaultAllowed:true});
 for(const r of w.relations){m.spend();if(r.sourceId===b.id||r.targetId===b.id)nwRequireAuthority(auth,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 return {intent:stage?.intent??intent,building:b,geometry,point,effects:[{id:b.id,kind:'building',action:stage?'reshape':'rebind',actor:'manual'}]};
}
function nwDisconnectedFrontStage(base,request,m,stage=null){
 const {intent,building,geometry,point,effects}=nwDisconnectedFrontRoot(base,request,m,stage);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===building.id?(()=>{const next=nwDeformImageBoundary(e,geometry,base.world.entities,m);return {...next,payload:{...next.payload,ports:[{...e.payload.ports[0],point}]}};})():e;})}};
 return {project,intent,effects};
}
function nwDisconnectedFrontBuild(base,request,m,stage=null){
 const result=nwDisconnectedFrontStage(base,request,m,stage);
 return {...result,evidence:nwValidateRelationships(result.project,m)};
}
function nwRequireDisconnectedFrontPlan(plan){
 if(!plan||Reflect.ownKeys(plan).length!==1||plan.strategy!=='disconnected-frontage')nwFrontFail('invalid disconnected frontage plan','INTERNAL_VERIFICATION_DEFECT');
}
function nwVerifyDisconnectedFront(base,after,request,plan,reported,m,stage=null){
 nwRequireDisconnectedFrontPlan(plan);
 const {building,geometry,point,effects}=nwDisconnectedFrontRoot(base,request,m,stage),a=base.world,b=after.world;
 const fail=()=>nwFrontFail('disconnected frontage delta differs','INTERNAL_VERIFICATION_DEFECT',building.id);
 if(!nwFrontEq({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}},m)||a.entities.length!==b.entities.length||!nwFrontEq(effects,reported,m))fail();
 for(let i=0;i<a.entities.length;i++){
  m.spend();const old=a.entities[i],expected=old.id===building.id?(()=>{const next=nwDeformImageBoundary(old,geometry,base.world.entities,m);return {...next,payload:{...next.payload,ports:[{...old.payload.ports[0],point}]}};})():old;
  if(!nwFrontEq(expected,b.entities[i],m))fail();
 }
 nwValidateRelationships(after,m);return effects;
}
export function nwChooseFrontage(base,request,m){
 const intent=nwNormalizeFrontage(request,m);
 if(nwFrontIsDisconnected(base,intent,m))return {proposal:nwDisconnectedFrontBuild(base,intent,m),plan:Object.freeze({strategy:'disconnected-frontage'})};
 return intent.allowAccessLoss?nwChooseFrontLifecycle(base,intent,null,m):nwChooseFrontContext(nwFrontContext(base,intent,m),m);
}
// A provider outside this deliberately loose envelope cannot improve an
// already verified length-first winner. This is an incumbent score bound,
// not a fixed search radius. Twice the winner plus the existing 1cm edge
// floor stays conservative under the bounded native coordinates/path size;
// exact/tied/nearby candidates retain the original search and comparator.
export function nwFrontageProviderMayImprove(entry,road,entities,length,m){
 if(!Number.isFinite(length)||length<0)return true;
 const points=nwRoadCentreline(road,entities),pad=2*length+road.payload.width/2+NW_GEOMETRY_LIMITS.edge;
 if(!Number.isFinite(pad)||!Number.isFinite(entry.x)||!Number.isFinite(entry.y))return true;
 m.spend(1+points.length);
 for(let i=1;i<points.length;i++){
  m.spend(4);const a=points[i-1],b=points[i];
  if(![a.x,a.y,b.x,b.y].every(Number.isFinite))return true;
  if(entry.x>=Math.min(a.x,b.x)-pad&&entry.x<=Math.max(a.x,b.x)+pad&&entry.y>=Math.min(a.y,b.y)-pad&&entry.y<=Math.max(a.y,b.y)+pad)return true;
 }
 return false;
}
function nwChooseFrontContext(c,m){
 const causes=[];
 const entry=nwPosePoint(c.nextBuilding.payload.ports[0].point,c.nextBuilding.geometry.transform);
 let best=null;
 // One deterministic, metered provider pass. Every competitive road gets
 // the original bounded route search; rank by actual route length first,
 // fewer bends and existing provider only on equal length.
 // Establish a verified length bound from the current provider first.
 // Every road that can improve it still receives the same route search
 // and scoring; distant roads can use the existing conservative pruning.
 const current=c.es.get(c.connection.targetId);
 function* providers(){if(current)yield current;for(const road of c.es.values())if(road!==current)yield road;}
 for(const road of providers()){
  m.spend();if(road.kind!=='road')continue;
  if(best&&!nwFrontageProviderMayImprove(entry,road,c.es,best.length,m))continue;
  let chosen;
  try{chosen=nwFrontRoute(c,road,m);}
  catch(error){if(!nwIsEngineRefusal(error,'access','geometry','relationships','authority','frontage'))throw error;if(causes.length<16)causes.push(nwGetDiagnostic(error));continue;}
  const score=nwAccessRouteScore(chosen.route.points,road.id,c.connection.targetId,m);
  const candidate={chosen,n:score.bends,old:score.continuity,length:score.length,roadId:road.id};
  if(!best||nwCompareFrontageRoutes(candidate,best)<0)best=candidate;
 }
 if(!best)throw nwCreateCandidateFailure('Native frontage: no verified route to the selected face',causes);
 return {proposal:nwFrontProposal(c,best.chosen,m),plan:nwFrontPlan(best.chosen.route)};
}
function nwFrontReplay(c,plan,m){
 m.spend();
 if(!plan||Reflect.ownKeys(plan).length!==3||typeof plan.roadId!=='string'||!['left','right'].includes(plan.side)||!Number.isFinite(plan.distance))
  nwFrontFail('invalid reviewed station','INTERNAL_VERIFICATION_DEFECT');
 const chosen=nwFrontRoute(c,c.es.get(plan.roadId),m);
 if(!nwFrontEq(plan,nwFrontPlan(chosen.route),m))nwFrontFail('reviewed station differs','INTERNAL_VERIFICATION_DEFECT');
 return chosen;
}
export function nwBuildReviewedFrontage(base,request,plan,m){
 if(plan?.strategy==='disconnected-frontage'){nwRequireDisconnectedFrontPlan(plan);return nwDisconnectedFrontBuild(base,request,m);}
 if(plan?.strategy==='access-lifecycle-collection')return nwBuildFrontLifecycle(base,request,null,plan,m);
 const c=nwFrontContext(base,request,m);return nwFrontProposal(c,nwFrontReplay(c,plan,m),m);
}
// Derive exact permitted records from accepted face and fixed provider,
// then inspect every actual record, identity, relation and metadata field.
export function nwVerifyFrontageDelta(base,after,request,plan,reported,m){
 if(plan?.strategy==='disconnected-frontage')return nwVerifyDisconnectedFront(base,after,request,plan,reported,m);
 if(plan?.strategy==='access-lifecycle-collection')return nwVerifyFrontLifecycle(base,after,request,null,plan,reported,m);
 return nwVerifyFrontContext(nwFrontContext(base,request,m),after,plan,reported,m);
}
function nwVerifyFrontContext(c,after,plan,reported,m){
 const base=c.base,chosen=nwFrontReplay(c,plan,m),w=after.world;
 const eq=(a,b)=>nwFrontEq(a,b,m),bad=msg=>nwFrontFail(msg,'INTERNAL_VERIFICATION_DEFECT');
 if(!eq({...base,world:null},{...after,world:null})||!eq({...c.w,entities:null,relations:null},{...w,entities:null,relations:null})||
    c.w.entities.length!==w.entities.length||c.w.relations.length!==w.relations.length)bad('world metadata or record lifecycle differs');
 const path={...c.path,geometry:{...c.path.geometry,points:chosen.route.points}},edge=chosen.nextEdge;
 for(let i=0;i<c.w.entities.length;i++){
  m.spend();const old=c.w.entities[i],expected=old.id===c.building.id?c.nextBuilding:old.id===c.path.id?path:old;
  if(!eq(expected,w.entities[i]))bad('unexpected entity delta');
 }
 for(let i=0;i<c.w.relations.length;i++){
  m.spend();const old=c.w.relations[i];if(!eq(old.id===edge.id?edge:old,w.relations[i]))bad('unexpected relationship delta');
 }
 const effects=nwFrontEffects(c,path,edge,m);
 if(!eq(effects,reported))bad('effect inventory differs');
 nwValidateRelationships(after,m);return effects;
}

// Internal detached bridge for the vertex engine. The vertex engine must
// derive the geometry, face, point and intent from the accepted request
// independently at preview/replay/verification; never accept a caller's
// staged root at the public API or host boundary.
// A disconnected root stays disconnected; only original connected consumers
// whose corridors are obstructed by its new footprint can enter recovery.
const nwDisconnectedFrontPlan=()=>Object.freeze({strategy:'disconnected-frontage'});
function nwDisconnectedReshapeArgs(face,stage){
 return [(p,m)=>nwDisconnectedFrontStage(p,face,m,stage).project,
 (p,m)=>nwDisconnectedFrontBuild(p,face,m,stage),
 (p,a,e,m)=>nwVerifyDisconnectedFront(p,a,face,nwDisconnectedFrontPlan(),e,m,stage)];
}
export function nwChooseReshapedFrontage(base,face,stage,m){
 if(nwFrontIsDisconnected(base,face,m)){
  if(!stage.intent.allowAccessLoss)return {proposal:nwDisconnectedFrontBuild(base,face,m,stage),plan:nwDisconnectedFrontPlan()};
  const [roots,build,verify]=nwDisconnectedReshapeArgs(face,stage);
  return nwChooseTransformAccessLifecycle(base,roots,build,verify,(p,m)=>{
   const proposal=nwDisconnectedFrontStage(p,face,m,stage);
   try{return {proposal:{...proposal,evidence:nwValidateRelationships(proposal.project,m)},plan:nwDisconnectedFrontPlan()};}
   catch(e){
    if(nwIsEngineRefusal(e,'geometry','relationships','access'))throw nwCreateCandidateFailure('Native disconnected frontage: no verified preservation candidate',[nwGetDiagnostic(e)]);
    throw e;
   }
  },(p,a,plan,e,m)=>nwVerifyDisconnectedFront(p,a,face,plan,e,m,stage),m);
 }
 return stage.intent.allowAccessLoss?nwChooseFrontLifecycle(base,face,stage,m):nwChooseFrontContext(nwFrontContext(base,face,m,stage),m);
}
export function nwBuildReviewedReshapedFrontage(base,face,stage,plan,m){
 if(plan?.strategy==='disconnected-frontage'){nwRequireDisconnectedFrontPlan(plan);return nwDisconnectedFrontBuild(base,face,m,stage);}
 if(plan?.strategy==='access-lifecycle-collection'&&nwFrontIsDisconnected(base,face,m)){
  if(stage.intent.allowAccessLoss!==true)nwFrontFail('frontage lifecycle not authorized','CONSENT_REQUIRED');
  const [roots,build]=nwDisconnectedReshapeArgs(face,stage);
  return nwBuildAccessRecoveryCollection(base,roots,build,plan,m,true);
 }
 if(plan?.strategy==='access-lifecycle-collection')return nwBuildFrontLifecycle(base,face,stage,plan,m);
 const c=nwFrontContext(base,face,m,stage);return nwFrontProposal(c,nwFrontReplay(c,plan,m),m);
}
export function nwVerifyReshapedFrontageDelta(base,after,face,stage,plan,reported,m){
 if(plan?.strategy==='disconnected-frontage')return nwVerifyDisconnectedFront(base,after,face,plan,reported,m,stage);
 if(plan?.strategy==='access-lifecycle-collection'&&nwFrontIsDisconnected(base,face,m)){
  if(stage.intent.allowAccessLoss!==true)nwFrontFail('frontage lifecycle not authorized','CONSENT_REQUIRED');
  const [roots,build,verify]=nwDisconnectedReshapeArgs(face,stage);
  return nwVerifyAccessRecoveryCollection(base,after,roots,build,verify,plan,reported,m,true);
 }
 if(plan?.strategy==='access-lifecycle-collection')return nwVerifyFrontLifecycle(base,after,face,stage,plan,reported,m);
 return nwVerifyFrontContext(nwFrontContext(base,face,m,stage),after,plan,reported,m);
}

import {nwRequireSupportedBridgeTransform} from './world-water.js';
import {nwChooseTransformAccessLifecycle,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection} from './world-access-recovery.js';
import { nwGeometryWorldPolygons } from './world-geometry.js';
import { nwPlanRotationClearance,nwClearStrip } from './world-clearance.js';
import { nwPosePoint } from './world-pose.js';
import { nwAccessGroupSameProvider,nwAccessGroupReassign,nwAccessGroupReviewed,nwTransformAccessPaths,nwImproveTransformAccess,nwTransformRouteAdmission } from './world-access.js';
import { NwDiagnosticError,nwIsEngineRefusal,nwGetDiagnostic,nwCreateCandidateFailure } from './world-diagnostic.js';
import { nwNormalizeRotationIntent,nwResolveRotationPivot,nwCreateRotation,nwRotatePoint,nwRotateOrientation } from './world-rotation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships,nwValidateExclusiveAccessRoute } from './world-relationships.js';

function nwRotationEditFail(message,code='INTERNAL_VERIFICATION_DEFECT',id){
 throw new NwDiagnosticError(code,'Native rotation edit: '+message,id?{affectedRecordIds:[id]}:{},'rotation');
}
function nwRotationEditContext(base,request,m){
 const intent=nwNormalizeRotationIntent(request,m),selected=new Set(intent.targetIds),entities=new Map();
 for(const e of base.world.entities){m.spend();entities.set(e.id,e);}
 const endpoints=new Set();
 for(const id of intent.targetIds){
  m.spend();const target=entities.get(id);
  if(!target)nwRotationEditFail('unknown root','INVALID_INPUT',id);
  if(!['parcel','building','road','junction','region','settlement'].includes(target.kind))nwRotationEditFail('unsupported selected root','UNSUPPORTED_CAPABILITY',id);
  if(target.kind==='junction')endpoints.add(id);
  if(target.kind==='road'){endpoints.add(target.payload.startId);endpoints.add(target.payload.endId);}
 }
 const pivot=nwResolveRotationPivot(base,intent,m),rotation=nwCreateRotation(intent,pivot,m),rigidRoads=new Set(),bindings=new Map(),connections=new Map();
 for(const e of base.world.entities){
  m.spend();if(e.kind==='road'&&endpoints.has(e.payload.startId)&&endpoints.has(e.payload.endId)&&(selected.has(e.id)||!e.geometry.interior.length))rigidRoads.add(e.id);
 }
 for(const r of base.world.relations){
  m.spend();
  if(r.kind==='access-binding'){
   const rows=bindings.get(r.targetId)||[];rows.push(r);bindings.set(r.targetId,rows);
  }
  if(r.kind==='connection'){
   const rows=connections.get(r.sourceId)||[];rows.push(r);connections.set(r.sourceId,rows);
  }
 }
 return {intent,selected,endpoints,rotation,rigidRoads,bindings,connections,entities};
}
function nwRotatedRootGeometry(target,rotation,m){
 const g=target.geometry;
 if(target.kind==='road')return {...g,interior:g.interior.map(p=>nwRotatePoint(p,rotation,m))};
 if(target.kind==='building')return {...g,transform:{...nwRotatePoint(g.transform,rotation,m),rotation:nwRotateOrientation(g.transform.rotation,rotation,m)}};
 const ring=points=>points.map(p=>nwRotatePoint(p,rotation,m));
 return {...g,polygons:g.polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};})};
}
function nwRotationEditEqual(a,b,m){
 const unsafe=Symbol('fallback');
 const equal=(x,y,depth)=>{
  m.spend();if(x===y)return true;if(depth>64)return unsafe;
  if(x===null||y===null||typeof x!==typeof y)return unsafe;
  if(typeof x!=='object')return ['string','boolean'].includes(typeof x)||typeof x==='number'&&Number.isFinite(x)&&Number.isFinite(y)?false:unsafe;
  const ax=Array.isArray(x),ay=Array.isArray(y);if(ax!==ay)return unsafe;
  if(ax?Object.getPrototypeOf(x)!==Array.prototype||Object.getPrototypeOf(y)!==Array.prototype:![Object.prototype,null].includes(Object.getPrototypeOf(x))||![Object.prototype,null].includes(Object.getPrototypeOf(y)))return unsafe;
  const kx=Reflect.ownKeys(x),ky=Reflect.ownKeys(y);m.spend(1+kx.length+ky.length);
  if(kx.some(k=>typeof k!=='string')||ky.some(k=>typeof k!=='string'))return unsafe;
  const dx=Object.getOwnPropertyDescriptors(x),dy=Object.getOwnPropertyDescriptors(y),json=(ks,ds)=>ks.every(k=>{const d=ds[k];return Object.hasOwn(d,'value')&&(ax&&k==='length'||d.enumerable)&&!['undefined','function','symbol','bigint'].includes(typeof d.value)&&k!=='toJSON';});
  if(!json(kx,dx)||!json(ky,dy))return unsafe;
  if(ax){if(kx.length!==x.length+1||ky.length!==y.length+1)return unsafe;if(x.length!==y.length)return false;for(let i=0;i<x.length;i++){m.spend();if(!Object.hasOwn(dx,String(i))||!Object.hasOwn(dy,String(i)))return unsafe;const r=equal(dx[i].value,dy[i].value,depth+1);if(r!==true)return r;}return true;}
  if(kx.length!==ky.length)return unsafe;for(let i=0;i<kx.length;i++){m.spend();if(kx[i]!==ky[i])return unsafe;const r=equal(dx[kx[i]].value,dy[ky[i]].value,depth+1);if(r!==true)return r;}return true;
 };
 const result=equal(a,b,0);if(result!==unsafe)return result;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}

function nwRotationAuthority(base,effects,selected,m){
 const authority=nwCreateAuthority(base.world,m),ids=new Set(effects.map(e=>e.id));
 for(const e of effects){m.spend();nwRequireAuthority(authority,{...e,actor:selected.has(e.id)?'manual':'automated'},{defaultAllowed:true});}
 for(const r of base.world.relations){
  m.spend();if(ids.has(r.sourceId)||ids.has(r.targetId))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
}
// Each original record is transformed once from the same accepted snapshot.
function nwRotationGeometry(entity,context,m){
 const {selected,endpoints,rotation,rigidRoads,bindings,connections}=context;
 if(endpoints.has(entity.id))return {...entity.geometry,position:nwRotatePoint(entity.geometry.position,rotation,m)};
 if(selected.has(entity.id))return nwRotatedRootGeometry(entity,rotation,m);
 if(entity.kind!=='accessPath')return entity.geometry;
 const bs=bindings.get(entity.id)||[],cs=connections.get(entity.id)||[];
 const movingBuilding=bs.some(r=>{m.spend();return selected.has(r.sourceId);});
 if(!movingBuilding)return entity.geometry;
 if(bs.length!==1||cs.length!==1)nwRotationEditFail('unsupported shared or incomplete entrance route','CANDIDATE_UNSUPPORTED',entity.id);
 const points=rigidRoads.has(cs[0].targetId)?entity.geometry.points.map(p=>nwRotatePoint(p,rotation,m)):[...entity.geometry.points];
 const end=bs[0].payload.providerPort.end==='start'?0:points.length-1;
 const original=context.entities.get(bs[0].sourceId),geometry=nwRotatedRootGeometry(original,rotation,m);
 const port=original.payload.ports.find(p=>{m.spend();return p.key===bs[0].payload.entrance.key;});
 if(!port)nwRotationEditFail('missing entrance port');
 points[end]={...points[end],...nwPosePoint(port.point,geometry.transform)};
 return {...entity.geometry,points};
}
function nwRotationEffect(old,next,context,m){
 const changed=!nwRotationEditEqual(old,next,m);
 const incident=old.kind==='road'&&(context.endpoints.has(old.payload.startId)||context.endpoints.has(old.payload.endId));
 if(!changed&&!incident)return null;
 return {id:old.id,kind:old.kind,action:context.selected.has(old.id)||context.endpoints.has(old.id)?'rotate':'reshape'};
}
// Same-provider repair reuses the established entrance/station kernel.
// Both candidate construction and independent admission derive these rows
// from original relationships and the complete simultaneous root geometry.
function nwRotationStage(base,context,m,strategy,reviewed=null,preferBetter=false){
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwRotationEditFail('unknown reviewed strategy');
 const entities=base.world.entities.map(old=>{
  m.spend();const geometry=nwRotationGeometry(old,context,m);return geometry===old.geometry?old:{...old,geometry};
 });
 const after=new Map(entities.map(e=>{m.spend();return [e.id,e];})),replacements=new Map();
 const reassignments=[],rows=new Map();
 if(reviewed!==null){
  if(strategy!=='alternate-provider'||!Array.isArray(reviewed))nwRotationEditFail('invalid reviewed reassignment list');
  for(const row of reviewed){m.spend();if(!row||rows.has(row.connectionId))nwRotationEditFail('duplicate reviewed connection');rows.set(row.connectionId,row);}
 }
 if(strategy!=='direct'){
  const authority=nwCreateAuthority(base.world,m);
  for(const old of base.world.entities){
   m.spend();if(old.kind!=='accessPath')continue;
   const bs=context.bindings.get(old.id)||[],cs=context.connections.get(old.id)||[];
   const movingBuilding=bs.some(r=>{m.spend();return context.selected.has(r.sourceId);});
   const movingRoad=cs.some(r=>{m.spend();const road=after.get(r.targetId);return context.endpoints.has(road.payload.startId)||context.endpoints.has(road.payload.endId);});
   if(!movingBuilding&&!movingRoad)continue;
   if(bs.length!==1||cs.length!==1)nwRotationEditFail('exclusive complete access route required','CANDIDATE_UNSUPPORTED',old.id);
   // Fully co-rotated anchors already retain their original route/station.
   if(movingBuilding&&context.rigidRoads.has(cs[0].targetId))continue;
   let source=old;
   const consumer=after.get(bs[0].sourceId),bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
   for(const polygon of nwGeometryWorldPolygons(consumer,m))for(const p of polygon.outer){m.spend();bounds.minX=Math.min(bounds.minX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.maxY=Math.max(bounds.maxY,p.y);}
   if(movingBuilding){
    const building=after.get(bs[0].sourceId),port=building.payload.ports.find(p=>{m.spend();return p.key===bs[0].payload.entrance.key;});
    if(!port)nwRotationEditFail('missing entrance port');
    const points=old.geometry.points.map(p=>nwRotatePoint(p,context.rotation,m)),end=bs[0].payload.providerPort.end==='start'?0:points.length-1;
    points[end]={...points[end],...nwPosePoint(port.point,building.geometry.transform)};
    source={...old,geometry:{...old.geometry,points}};
   }
   for(const id of [bs[0].id,cs[0].targetId]){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
   const connection=cs[0],road=after.get(connection.targetId),row=rows.get(connection.id);
   const allowBent=movingBuilding&&!movingRoad||strategy==='same-provider'&&road.geometry.interior.length>0;
   const {validateRoutes,stagedFace,farFace}=nwTransformRouteAdmission(context.intent,old,consumer,movingBuilding&&!movingRoad&&context.selected.size===1);
   // A manual rotation of one building may repair that building's own
   // exclusive authored connector, just like manual footprint recovery.
   // Group/network transforms retain their existing automatic origin policy.
   const manualConsumerId=old.origin==='authored'&&movingBuilding&&!movingRoad&&context.selected.size===1&&context.selected.has(consumer.id)?consumer.id:null;
   if(manualConsumerId)for(const r of base.world.relations){
    m.spend();if((r.sourceId===old.id||r.targetId===old.id)&&r.id!==bs[0].id&&r.id!==connection.id)
     nwRotationEditFail('authored connector has other dependencies','CANDIDATE_UNSUPPORTED',old.id);
   }
   const directional={bounds,stagedFace,farFace,manualConsumerId};
   const repair=strategy==='same-provider'?nwAccessGroupSameProvider(source,bs[0],connection,road,after,0,0,m,directional,allowBent,validateRoutes):reviewed===null?nwAccessGroupReassign(source,bs[0],connection,road,after,0,0,authority,m,directional,allowBent,preferBetter,validateRoutes):nwAccessGroupReviewed(source,bs[0],connection,road,after,0,0,row,m,directional,allowBent,true,validateRoutes);
   if(row)rows.delete(connection.id);
   const roadId=repair.roadId||connection.targetId;
   if(roadId!==connection.targetId||validateRoutes&&repair.station.side!==connection.payload.targetPort.side){
    const override={...connection,targetId:roadId,payload:{...connection.payload,targetPort:repair.station}};
    nwRequireAuthority(authority,{id:roadId,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
    nwRequireAuthority(authority,{id:connection.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:override});
    reassignments.push({connectionId:connection.id,roadId,side:repair.station.side,distance:repair.station.distance});
   }
   after.set(old.id,{...old,geometry:{...old.geometry,points:repair.points}});
   replacements.set(connection.id,{...connection,targetId:roadId,payload:{...connection.payload,targetPort:repair.station}});
  }
 }
 if(rows.size)nwRotationEditFail('unused reviewed reassignment');
 if(strategy==='alternate-provider'&&!reassignments.length)nwRotationEditFail('no alternate provider required','CANDIDATE_UNAVAILABLE');
 return {reassignments,entities:entities.map(e=>{m.spend();return after.get(e.id);}),relations:base.world.relations.map(r=>{m.spend();return replacements.get(r.id)||r;})};
}
function nwRotationRecoveryStage(base,request,m){
 const c=nwRotationEditContext(base,request,m);
 return {...base,world:{...base.world,entities:base.world.entities.map(e=>{
  m.spend();
  if(c.endpoints.has(e.id))return {...e,geometry:{...e.geometry,position:nwRotatePoint(e.geometry.position,c.rotation,m)}};
  if(c.selected.has(e.id))return {...e,geometry:nwRotatedRootGeometry(e,c.rotation,m)};
  return e;
 })}};
}
function nwRotationRecoveryArgs(request){
 return [(p,m)=>nwRotationRecoveryStage(p,request,m),(p,m)=>nwBuildRotation(p,request,m),(p,a,e,m)=>nwVerifyRotationDelta(p,a,request,e,m)];
}
export function nwChooseRotation(base,request,m,allowClearance=false,optimize=true){
 if(request?.allowAccessLoss!==true||!optimize)return nwChooseRotationPreservation(base,request,m,allowClearance,optimize);
 const intent=nwNormalizeRotationIntent(request,m);
 const [stage,build,verify]=nwRotationRecoveryArgs(intent);
 return nwChooseTransformAccessLifecycle(base,stage,build,verify,
  (p,m)=>nwChooseRotationPreservation(p,intent,m,false,true),
  (p,a,plan,e,m)=>nwVerifyReviewedRotationDelta(p,a,intent,plan,e,m,false),
  m,allowClearance?(p,m)=>nwChooseRotationPreservation(p,intent,m,true,true):null);
}
function nwChooseRotationPreservation(base,request,m,allowClearance=false,optimize=true){
 if(typeof allowClearance!=='boolean')nwRotationEditFail('invalid clearance permission','INVALID_INPUT');
 const causes=[],refusal=error=>nwIsEngineRefusal(error,'geometry','relationships','access','rotation');
 const build=(strategy,meter,better=false)=>{const proposal=nwBuildRotation(base,request,meter,strategy,null,better);return {strategy,proposal,reassignments:proposal.reassignments,plan:{strategy,reassignments:proposal.reassignments}};};
 for(const strategy of ['direct','same-provider','alternate-provider']){
  const before=m.snapshot().spent;let chosen;
  try{chosen=build(strategy,m);}catch(error){if(!refusal(error))throw error;causes.push(nwGetDiagnostic(error));continue;}
  if(!optimize)return chosen;
  return nwImproveTransformAccess(base,chosen,m,m.snapshot().spent-before,meter=>{
   const c=nwRotationEditContext(base,request,meter);
   return nwTransformAccessPaths(base,(bs,cs,es,mm)=>{
    const building=bs.some(r=>{mm.spend();return c.selected.has(r.sourceId);});
    const road=cs.some(r=>{mm.spend();const e=es.get(r.targetId);return c.endpoints.has(e.payload.startId)||c.endpoints.has(e.payload.endId);});
    return (building||road)&&!(building&&cs.length===1&&c.rigidRoads.has(cs[0].targetId));
   },meter);
  },(strategy,meter)=>build(strategy,meter,true),(candidate,meter)=>nwVerifyRotationDelta(base,candidate.proposal.project,request,candidate.proposal.effects,meter,candidate.strategy,candidate.strategy==='alternate-provider'?candidate.reassignments:null),refusal);
 }
 if(allowClearance){
  const clearance=nwRotationClearancePlan(base,request,m),stripped=nwClearStrip(base,clearance,m);
  const chosen=nwChooseRotationPreservation(stripped,request,m,false,false),plan={...chosen.plan,strategy:'clearance-'+chosen.strategy,clearance};
  const effects=[...clearance.effects,...chosen.proposal.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
  return {...chosen,strategy:plan.strategy,plan,proposal:{...chosen.proposal,effects}};
 }
 throw nwCreateCandidateFailure('Native rotation: no verified preservation candidate',causes);
}
export function nwBuildRotation(base,request,m,strategy='direct',reviewed=null,preferBetter=false){
 const context=nwRotationEditContext(base,request,m),staged=nwRotationStage(base,context,m,strategy,reviewed,preferBetter),effects=[],bridges=[];
 for(let i=0;i<base.world.entities.length;i++){
  m.spend();if(base.world.entities[i].kind==='bridgeSpan')bridges.push(base.world.entities[i]);const effect=nwRotationEffect(base.world.entities[i],staged.entities[i],context,m);if(effect)effects.push(effect);
 }
 for(let i=0;i<base.world.relations.length;i++){
  m.spend();const old=base.world.relations[i];if(!nwRotationEditEqual(old,staged.relations[i],m))effects.push({id:old.id,kind:old.kind,action:'rebind'});
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 nwRequireSupportedBridgeTransform(bridges,effects,m);nwRotationAuthority(base,effects,context.selected,m);
 const project={...base,world:{...base.world,entities:staged.entities,relations:staged.relations}};
 if(nwRotationEditEqual(project,base,m))nwRotationEditFail('no representable rotation','GEOMETRIC_CONFLICT');
 if(strategy==='direct'&&context.selected.size===1&&context.endpoints.size===0&&context.entities.get(context.intent.targetIds[0])?.kind==='building'){
     const es=new Map();for(const e of staged.entities){m.spend();es.set(e.id,e);}
     for(const path of staged.entities){m.spend();if(path.kind!=='accessPath')continue;const bs=context.bindings.get(path.id)||[],cs=context.connections.get(path.id)||[];
      if(bs.length===1&&cs.length===1&&context.selected.has(bs[0].sourceId))nwValidateExclusiveAccessRoute(path,bs[0],cs[0],es,m);
     }
    }
    const evidence=nwValidateRelationships(project,m);
 return {project,intent:context.intent,effects,evidence,reassignments:staged.reassignments};
}
// Reconstruct allowed records, then verify the actual complete world.
export function nwVerifyRotationDelta(before,after,request,reported,m,strategy='direct',reviewed=null){
 const context=nwRotationEditContext(before,request,m),eq=(a,b)=>nwRotationEditEqual(a,b,m);
 const expected=nwRotationStage(before,context,m,strategy,reviewed);
 if(!eq({...before,world:null},{...after,world:null})||!eq({...before.world,entities:null,relations:null},{...after.world,entities:null,relations:null}))nwRotationEditFail('world metadata changes');
 if(before.world.entities.length!==after.world.entities.length||!eq(expected.relations,after.world.relations))nwRotationEditFail('identity or relationship changes');
 const effects=[],bridges=[];
 for(let index=0;index<before.world.entities.length;index++){
  m.spend();const old=before.world.entities[index],next=after.world.entities[index];if(old.kind==='bridgeSpan')bridges.push(old);
  if(!eq(expected.entities[index],next))nwRotationEditFail('unexpected record delta',undefined,old.id);
  const effect=nwRotationEffect(old,next,context,m);if(effect)effects.push(effect);
 }
 for(let i=0;i<before.world.relations.length;i++){
  m.spend();const old=before.world.relations[i];if(!eq(old,after.world.relations[i]))effects.push({id:old.id,kind:old.kind,action:'rebind'});
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(!effects.some(e=>context.selected.has(e.id))||!eq(effects,reported))nwRotationEditFail('actual effects differ');
 nwRequireSupportedBridgeTransform(bridges,effects,m);nwRotationAuthority(before,effects,context.selected,m);
 nwValidateRelationships(after,m);
 return effects;
}

function nwRotationClearancePlan(base,request,m){
 const context=nwRotationEditContext(base,request,m),protectedIds=new Set([...context.selected,...context.endpoints]);
 for(const r of base.world.relations){
  m.spend();if(r.kind==='access-binding'&&context.selected.has(r.sourceId)){
   protectedIds.add(r.id);protectedIds.add(r.targetId);
   for(const c of context.connections.get(r.targetId)||[]){m.spend();protectedIds.add(c.id);}
  }
 }
 const destination=base.world.entities.map(e=>{m.spend();return {...e,geometry:nwRotationGeometry(e,context,m)};});
 return nwPlanRotationClearance(base,destination,protectedIds,m);
}
function nwRotationReviewedBase(base,request,plan,m,allowClearance){
 if(typeof plan?.strategy!=='string')nwRotationEditFail('invalid reviewed plan');
 const cleared=plan.strategy.startsWith('clearance-'),strategy=cleared?plan.strategy.slice(10):plan.strategy;
 if(cleared){
  if(allowClearance!==true)nwRotationEditFail('rotation clearance requires explicit permission','CONSENT_REQUIRED');
  const expected=nwRotationClearancePlan(base,request,m);
  if(!nwRotationEditEqual(expected,plan.clearance,m))nwRotationEditFail('reviewed retirement differs');
 }
 return {strategy,stripped:cleared?nwClearStrip(base,plan.clearance,m):base,retirements:cleared?plan.clearance.effects:[]};
}
export function nwBuildReviewedRotation(base,request,plan,m,allowClearance=false){
 if(plan?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRotationIntent(request,m);if(!intent.allowAccessLoss)nwRotationEditFail('rotation lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build]=nwRotationRecoveryArgs(intent);return nwBuildAccessRecoveryCollection(base,stage,build,plan,m,true);
 }
 const {strategy,stripped,retirements}=nwRotationReviewedBase(base,request,plan,m,allowClearance);
 const moved=nwBuildRotation(stripped,request,m,strategy,strategy==='alternate-provider'?plan.reassignments:null);
 return {...moved,effects:[...retirements,...moved.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})};
}
export function nwVerifyReviewedRotationDelta(base,after,request,plan,reported,m,allowClearance=false){
 if(plan?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRotationIntent(request,m);if(!intent.allowAccessLoss)nwRotationEditFail('rotation lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build,verify]=nwRotationRecoveryArgs(intent);return nwVerifyAccessRecoveryCollection(base,after,stage,build,verify,plan,reported,m,true);
 }
 const {strategy,stripped,retirements}=nwRotationReviewedBase(base,request,plan,m,allowClearance),removed=new Set(retirements.map(e=>e.id));
 const actual=nwVerifyRotationDelta(stripped,after,request,reported.filter(e=>!removed.has(e.id)),m,strategy,strategy==='alternate-provider'?plan.reassignments:null);
 const expected=[...retirements,...actual].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(!nwRotationEditEqual(expected,reported,m))nwRotationEditFail('retirement effects differ');
 return expected;
}

export function nwResearchTransformEqual(a,b,m){return nwRotationEditEqual(a,b,m); }

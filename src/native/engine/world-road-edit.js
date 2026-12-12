import {nwCompleteCarrierEdit} from './world-water.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal,nwCreateCandidateFailure } from './world-diagnostic.js';
import {nwChooseTransformAccessLifecycle,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection} from './world-access-recovery.js';
import { nwStageDrawingCrossroads,nwInspectCrossroads,nwSurveyStagedCrossroads,nwSurveyDrawCrossroads,nwBuildStagedCrossroads,nwComposeCrossroadsEffects,nwVerifyComposedCrossroads,nwPlanJunctionWeld,nwBuildJunctionWeld,nwVerifyJunctionWeld } from './world-crossroads.js';
// RD-1: explicit creation between existing junctions and unserved road retirement.
// No implied land deletion, new junctions, or provider retirement cascade.
import { nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwRepairReshapedRoadDependents,nwAccessGroupReassign,nwAccessGroupReviewed } from './world-access.js';
import { nwInventoryAffectedAccess,nwRecoveryIndex } from './world-access-inventory.js';
import { nwIsAutomaticPublicAccess } from './world-access-policy.js';
import { nwValidateRoadCorridorContact,nwRoadTerminalDegrees,nwGeometrySegmentsNear,nwGeometryPointLocation,nwGeometryWorldPolygons,nwOrientation,nwRoadCentreline,nwRoadSegmentLength,nwConstructRoadSplitPoint,nwBoundedStraightInterior } from './world-geometry.js';
function nwRoadEditCreating(i){return i.operation==='road-create'||i.operation==='junction-create';}
function nwRoadEditKind(i){return i.operation.startsWith('junction-')?'junction':'road';}
function nwRoadEditFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,'Native road edit: '+s,evidence);}
function nwRoadEditEq(a,b,m){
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

export function nwNormalizeRoadEdit(q){
 if(!q||!['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(q.operation))nwRoadEditFail('unsupported intent','UNSUPPORTED_CAPABILITY');
 if(q.operation==='road-draw'){
  const exact=(v,ks)=>v&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
  if(!exact(q,['operation','nodes','width'])||!Number.isFinite(q.width)||q.width<.01||q.width>NW_LIMITS.coordinate||!Array.isArray(q.nodes)||Object.getPrototypeOf(q.nodes)!==Array.prototype||q.nodes.length<1||q.nodes.length>12||Reflect.ownKeys(q.nodes).length!==q.nodes.length+1)nwRoadEditFail('road draw requires 1–12 exact nodes and positive width');
  const nodes=[];
  for(let k=0;k<q.nodes.length;k++){
   const d=Object.getOwnPropertyDescriptor(q.nodes,String(k)),p=d?.value;
   if(!d?.enumerable||!Object.hasOwn(d,'value'))nwRoadEditFail('invalid drawing node');
   if(exact(p,['junctionId'])&&typeof p.junctionId==='string'&&p.junctionId.length>0)nodes.push(Object.freeze({junctionId:p.junctionId}));
   else if(exact(p,['x','y'])&&[p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate&&!Object.is(v,-0)))nodes.push(Object.freeze({x:p.x,y:p.y}));
   else nwRoadEditFail('drawing node requires exact XY or existing junction identity');
  }
  if(nodes.length===1&&nodes[0].junctionId)nwRoadEditFail('single existing junction is not a new edit');
  return Object.freeze({operation:'road-draw',nodes:Object.freeze(nodes),width:q.width});
 }
 if(q.operation==='junction-weld'){
  const keys=['operation','sourceId','targetId'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.sourceId!=='string'||!q.sourceId||typeof q.targetId!=='string'||!q.targetId||q.sourceId===q.targetId)nwRoadEditFail('exact distinct junction weld intent fields required');
  return Object.freeze({operation:'junction-weld',sourceId:q.sourceId,targetId:q.targetId});
 }
 if(q.operation==='road-width'){
  const keys=['operation','targetId','width'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string'||!q.targetId||!Number.isFinite(q.width)||q.width<0.01||q.width>NW_LIMITS.coordinate)nwRoadEditFail('exact road width intent with positive bounded metres required');
  return Object.freeze({operation:q.operation,targetId:q.targetId,width:q.width});
 }
 if(q.operation==='road-reshape'){
  const keys=['operation','targetId','interior',...(Object.hasOwn(q,'allowAccessLoss')?['allowAccessLoss']:[])];
  const exact=(v,ks)=>v&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===ks.length&&ks.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
  if(!exact(q,keys)||typeof q.targetId!=='string'||!q.targetId)nwRoadEditFail('exact road reshape intent fields required');
  if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwRoadEditFail('invalid access loss permission');
  const rows=q.interior;
  if(!Array.isArray(rows)||Object.getPrototypeOf(rows)!==Array.prototype||rows.length>NW_LIMITS.path-2||Reflect.ownKeys(rows).length!==rows.length+1)nwRoadEditFail('bounded interior point array required');
  const interior=[];
  for(let k=0;k<rows.length;k++){
   const d=Object.getOwnPropertyDescriptor(rows,String(k));
   if(!d?.enumerable||!Object.hasOwn(d,'value')||!exact(d.value,['x','y']))nwRoadEditFail('exact XY point required');
   const {x,y}=d.value;
   if(![x,y].every(n=>Number.isFinite(n)&&Math.abs(n)<=NW_LIMITS.coordinate&&!Object.is(n,-0)))nwRoadEditFail('finite interior coordinates in metres required');
   interior.push(Object.freeze({x,y}));
  }
  return Object.freeze({operation:q.operation,targetId:q.targetId,interior:Object.freeze(interior),...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
 }
 if(q.operation==='road-merge'){
  const keys=['operation','targetId'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string'||!q.targetId)nwRoadEditFail('exact road merge intent fields required');
  return Object.freeze({operation:q.operation,targetId:q.targetId});
 }
 if(q.operation==='road-create-crossroads'){
  const keys=['operation','targetId','startId','endId','width'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||!keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof q.targetId!=='string')nwRoadEditFail('exact crossroads intent fields required');
  const {startId,endId,width}=nwNormalizeRoadEdit({operation:'road-create',startId:q.startId,endId:q.endId,width:q.width});
  return Object.freeze({operation:q.operation,targetId:q.targetId,startId,endId,width});
 }
 if(q.operation==='road-split'){
  if(typeof q.targetId!=='string'||!Number.isFinite(q.distance)||q.distance<=0)nwRoadEditFail('selected road and positive split distance required');
  return Object.freeze({operation:q.operation,targetId:q.targetId,distance:q.distance});
 }
 if(q.operation==='road-retire'||q.operation==='junction-retire'){
  if(typeof q.targetId!=='string')nwRoadEditFail('select a '+nwRoadEditKind(q));
  return Object.freeze({operation:q.operation,targetId:q.targetId});
 }
 if(q.operation==='junction-create'){
  if(![q.x,q.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate))nwRoadEditFail('finite junction coordinates required');
  return Object.freeze({operation:q.operation,x:q.x||0,y:q.y||0});
 }
 if(typeof q.startId!=='string'||typeof q.endId!=='string'||q.startId===q.endId||!Number.isFinite(q.width)||q.width<0.01||q.width>NW_LIMITS.coordinate)nwRoadEditFail('distinct junctions and positive width required');
 return Object.freeze({operation:q.operation,startId:q.startId,endId:q.endId,width:q.width});
}
function nwRoadScopeInventory(w,m){
 const es=new Map(),scopes=new Set();
 for(const e of w.entities){m.spend();es.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 return {world:w,es,scopes,authority:nwCreateAuthority(w,m),buildingShapes:new Map()};
}
function nwRoadEditScope(base,i,m,drawContact=false,inventory=null){
 const w=base.world,{es,scopes,authority,buildingShapes}=inventory?.world===w?inventory:nwRoadScopeInventory(w,m),create=nwRoadEditCreating(i),kind=nwRoadEditKind(i);
 const target=create?null:es.get(i.targetId);
 if(!create&&target?.kind!==kind)nwRoadEditFail('select a '+kind);
 const endpoints=kind==='junction'?[]:create?[i.startId,i.endId]:[target.payload.startId,target.payload.endId];
 for(const id of endpoints){
  m.spend();if(es.get(id)?.kind!=='junction')nwRoadEditFail('endpoint must be existing junction');
  nwRequireAuthority(authority,{id,actor:'manual',action:create?'connect':'detach'},{guard:true});
 }
 if(create){
  if(kind==='junction'){
   const p={x:i.x,y:i.y,z:0};
   for(const e of w.entities){
    m.spend();
    if(e.kind==='junction'&&e.geometry.position.x===p.x&&e.geometry.position.y===p.y)nwRoadEditFail('junction already occupies coordinates','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});
    if(e.kind==='building'){
     let shape=buildingShapes.get(e);
     if(!shape){
      const polygons=nwGeometryWorldPolygons(e,m);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const poly of polygons)for(const point of poly.outer){m.spend();minX=Math.min(minX,point.x);minY=Math.min(minY,point.y);maxX=Math.max(maxX,point.x);maxY=Math.max(maxY,point.y);}
      shape={polygons,minX,minY,maxX,maxY};buildingShapes.set(e,shape);
     }
     m.spend();
     // Inclusive broad bounds: every boundary and interior contact still
     // reaches the original exact predicate, including holes and rotation.
     if(p.x>=shape.minX&&p.x<=shape.maxX&&p.y>=shape.minY&&p.y<=shape.maxY&&nwGeometryPointLocation(p,shape.polygons,m)!=='outside')nwRoadEditFail('junction inside building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});
    }
    if(e.kind==='road'){
     const pts=nwRoadCentreline(e,es);
     for(let j=1;j<pts.length;j++){m.spend();if(!drawContact&&nwGeometrySegmentsNear(p,p,pts[j-1],pts[j],0,m))nwRoadEditFail('junction on existing road requires split','RELATIONSHIP_CONFLICT',{affectedRecordIds:[e.id]});}
    }
   }
  }
  for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.actor==='manual'&&['create','connect'].includes(r.action)&&r.decision==='deny')nwRoadEditFail('creation scope permission unresolved','AUTHORITY_RESTRICTION');}
  for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId))nwRoadEditFail('protected creation scope','AUTHORITY_RESTRICTION');}
 }else{
  nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'retire'});
  if(kind==='junction')for(const e of w.entities){m.spend();if(e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(target.id))nwRoadEditFail('junction has incident roads','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,e.id]});}
  for(const r of w.relations){m.spend();if(r.sourceId===target.id||r.targetId===target.id)nwRoadEditFail(kind+' has dependent relationships; provider recovery required','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,r.id]});}
  for(const r of w.policies.rules){m.spend();if(r.targetId===target.id)nwRoadEditFail('explicit policy requires separate owner action','AUTHORITY_RESTRICTION',{affectedRecordIds:[target.id]});}
 }
 return target;
}
// RD-3 / Royal Cut II: partition the ordered centreline, keeping every
// untouched interior vertex. Existing vertices are promoted exactly; new
// points use the existing bounded binary64 construction on one segment.
function nwRoadSplitPlan(base,i,m){
 const w=base.world,es=new Map(),scopes=new Set();let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 const road=es.get(i.targetId);
 if(road?.kind!=='road')nwRoadEditFail('select a road','INVALID_INPUT');
 const points=nwRoadCentreline(road,es),lengths=[];
 let total=0;for(let k=0;k<points.length-1;k++){m.spend();const length=nwRoadSegmentLength(points[k],points[k+1]);lengths.push(length);total+=length;}
 const d=i.distance;
 if(!Number.isFinite(d)||d<=0.001||total-d<=0.001)nwRoadEditFail('split must be strictly inside road');
 let prefix=0,p=null,cut=null,firstInterior=null,secondInterior=null;
 for(let k=0;k<lengths.length;k++){
  m.spend();const end=prefix+lengths[k];
  if(d===end&&k<lengths.length-1){
   p=points[k+1];cut=end;firstInterior=points.slice(1,k+1);secondInterior=points.slice(k+2,-1);break;
  }
  if(d<end){
   const local=d-prefix,represented=nwConstructRoadSplitPoint(points[k],points[k+1],local,m);
   if(!represented)nwRoadEditFail('split position exceeds bounded numerical representation','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id]});
   p=represented.p;cut=prefix+represented.cut;firstInterior=points.slice(1,k+1);secondInterior=points.slice(k+1,-1);break;
  }
  prefix=end;
 }
 if(!p)nwRoadEditFail('split must be strictly inside road');
 const authority=nwCreateAuthority(w,m);
 for(const action of ['reshape','detach','connect'])nwRequireAuthority(authority,{id:road.id,actor:'manual',action},{guard:true});
 for(const id of [road.payload.startId,road.payload.endId])for(const action of ['detach','connect'])nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 for(const e of w.entities){m.spend();if(e.kind==='junction'&&e.geometry.position.x===p.x&&e.geometry.position.y===p.y)nwRoadEditFail('split coincides with existing junction','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,e.id]});}
 for(const rule of w.policies.rules){
  m.spend();if(rule.targetId===road.id)nwRoadEditFail('policy-bearing road requires separate split policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[road.id]});
  if(scopes.has(rule.targetId)&&rule.actor==='manual'&&['create','connect'].includes(rule.action)&&rule.decision==='deny')nwRoadEditFail('creation scope permission unresolved','AUTHORITY_RESTRICTION');
 }
 for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId))nwRoadEditFail('protected creation scope','AUTHORITY_RESTRICTION');}
 const changed=new Map();
 for(const rel of w.relations){
  m.spend();if(rel.sourceId!==road.id&&rel.targetId!==road.id)continue;
  if(rel.kind!=='connection'||rel.targetId!==road.id||rel.payload.targetPort.kind!=='roadStation')nwRoadEditFail('unsupported split relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[road.id,rel.id]});
  const station=rel.payload.targetPort.distance,path=es.get(rel.sourceId);
  if(path?.kind!=='accessPath'||Math.abs(station-cut)<=path.payload.width/2+0.001)nwRoadEditFail('split too close to access station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[road.id,rel.id]});
  if(station>cut){
   nwRequireAuthority(authority,{id:rel.id,actor:'manual',action:'rebind'},{guard:true});
   nwRequireAuthority(authority,{id:path.id,actor:'manual',action:'rebind'},{guard:true});
   changed.set(rel.id,station-cut);
  }
 }
 return {road,p,cut,firstInterior,secondInterior,changed,waters};
}
function nwRoadSplitEffects(plan,junctionId,roadId){
 return [{id:plan.road.id,kind:'road',action:'reshape',actor:'manual'},{id:junctionId,kind:'junction',action:'create',actor:'manual'},{id:roadId,kind:'road',action:'create',actor:'manual'},...[...plan.changed.keys()].sort().map(id=>({id,kind:'connection',action:'rebind',actor:'manual'}))];
}

// RD-4B1: explicit single exact T/X intersection. Never infer permission
// from geometric contact; no near-miss joining, demolition or other splits.
function nwCrossroadsPlan(base,i,m){
 const w=base.world,es=new Map();for(const e of w.entities){m.spend();es.set(e.id,e);}
 const target=es.get(i.targetId);
 if(target?.kind!=='road'||target.geometry.interior.length)nwRoadEditFail('crossroads requires selected straight road','UNSUPPORTED_CAPABILITY');
 const create={operation:'road-create',startId:i.startId,endId:i.endId,width:i.width};
 nwRoadEditScope(base,create,m);
 const seed=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['road'],m),probe=nwRoadEditNew(create,seed);
 const detached={...base,world:{...w,allocation:seed.allocation,entities:[...w.entities,probe]}};
 const contacts=nwInspectCrossroads(detached,{roadIds:[target.id,probe.id],nearMetres:0},m).contacts;
 if(contacts.length!==1||!['x-crossing','t-junction'].includes(contacts[0].kind)||contacts[0].disposition!=='exact-witness')nwRoadEditFail('requires one exact T or X crossing','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 const p={...contacts[0].point,z:0},same=q=>q.x===p.x&&q.y===p.y;
 const a=es.get(target.payload.startId).geometry.position,b=es.get(target.payload.endId).geometry.position,c=es.get(i.startId).geometry.position,d=es.get(i.endId).geometry.position;
 const splitOld=!same(a)&&!same(b),splitNew=!same(c)&&!same(d),cut=Math.hypot(p.x-a.x,p.y-a.y),len=Math.hypot(b.x-a.x,b.y-a.y);
 if(splitOld&&(cut<=.01||len-cut<=.01)||splitNew&&(Math.hypot(p.x-c.x,p.y-c.y)<=.01||Math.hypot(p.x-d.x,p.y-d.y)<=.01))nwRoadEditFail('crossroads segment below split floor','GEOMETRIC_CONFLICT');
 const junctions=[];for(const e of w.entities){m.spend();if(e.kind==='junction'&&same(e.geometry.position))junctions.push(e.id);}
 if(junctions.length>1)nwRoadEditFail('ambiguous coincident junctions','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 const reuse=junctions[0]||null;
 if(!reuse&&(!splitOld||!splitNew))nwRoadEditFail('missing endpoint witness','INTERNAL_VERIFICATION_DEFECT');
 const authority=nwCreateAuthority(w,m);
 if(reuse)nwRequireAuthority(authority,{id:reuse,actor:'manual',action:'connect'},{guard:true});
 const changed=new Map();
 if(splitOld){
  for(const action of ['reshape','detach','connect'])nwRequireAuthority(authority,{id:target.id,actor:'manual',action},{guard:true});
  for(const id of [target.payload.startId,target.payload.endId])for(const action of ['detach','connect'])nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
  for(const rule of w.policies.rules){m.spend();if(rule.targetId===target.id)nwRoadEditFail('policy-bearing road requires separate split policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[target.id]});}
  for(const rel of w.relations){
   m.spend();if(rel.sourceId!==target.id&&rel.targetId!==target.id)continue;
   if(rel.kind!=='connection'||rel.targetId!==target.id||rel.payload.targetPort.kind!=='roadStation')nwRoadEditFail('unsupported crossroads relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id,rel.id]});
   const station=rel.payload.targetPort.distance,path=es.get(rel.sourceId);
   if(path?.kind!=='accessPath'||Math.abs(station-cut)<=path.payload.width/2+.001)nwRoadEditFail('crossroads too close to access station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,rel.id]});
   if(station>cut){
    nwRequireAuthority(authority,{id:rel.id,actor:'manual',action:'rebind'},{guard:true});
    nwRequireAuthority(authority,{id:path.id,actor:'manual',action:'rebind'},{guard:true});
    changed.set(rel.id,station-cut);
   }
  }
 }
 const keys=['new-road-a',...(splitNew?['new-road-b']:[]),...(splitOld?['old-road-tail']:[]),...(!reuse?['junction']:[])];
 return {target,p,reuse,splitOld,splitNew,changed,reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m)};
}
function nwCrossroadsDelta(i,plan,res,m){
 const ids=Object.fromEntries(res.addresses.map(a=>[a.key,a.id])),j=plan.reuse||ids.junction,old=plan.target,entities=new Map(),relations=new Map(),effects=[];
 const create=record=>{entities.set(record.id,record);effects.push({id:record.id,kind:record.kind,action:'create',actor:'manual'});};
 if(!plan.reuse)create({id:j,kind:'junction',origin:'authored',geometry:{kind:'point',position:plan.p},payload:{}});
 if(plan.splitOld){
  entities.set(old.id,{...old,payload:{...old.payload,endId:j}});effects.push({id:old.id,kind:'road',action:'reshape',actor:'manual'});
  create({...old,id:ids['old-road-tail'],origin:'authored',payload:{...old.payload,startId:j}});
 }
 const make=(id,startId,endId)=>({id,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId,endId,width:i.width,class:'ordinary',rights:'public'}});
 create(make(ids['new-road-a'],i.startId,plan.splitNew?j:i.endId));
 if(plan.splitNew)create(make(ids['new-road-b'],j,i.endId));
 for(const [id,distance] of [...plan.changed].sort(([a],[b])=>{m.spend();return a<b?-1:a>b?1:0;})){
  m.spend();relations.set(id,{targetId:ids['old-road-tail'],distance});effects.push({id,kind:'connection',action:'rebind',actor:'manual'});
 }
 return {entities,relations,effects};
}
function nwCrossroadsRelation(r,d){return d?{...r,targetId:d.targetId,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance:d.distance}}}:r;}
function nwStageCrossroads(base,i,res,plan,m){
 const w=base.world,delta=nwCrossroadsDelta(i,plan,res,m),entities=w.entities.map(e=>{m.spend();const next=delta.entities.get(e.id)||e;delta.entities.delete(e.id);return next;});
 for(const e of delta.entities.values()){m.spend();entities.push(e);}
 const relations=w.relations.map(r=>{m.spend();return nwCrossroadsRelation(r,delta.relations.get(r.id));});
 const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
 return {project,intent:i,effects:delta.effects,reservation:res};
}
function nwBuildCrossroads(base,i,res,plan,m){
 const root=nwStageCrossroads(base,i,res,plan,m);
 return {project:root.project,intent:i,effects:root.effects,evidence:nwValidateRelationships(root.project,m)};
}
function nwVerifyCrossroads(base,after,i,res,plan,reported,m){
 const a=base.world,b=after.world,eq=(x,y)=>nwRoadEditEq(x,y,m),delta=nwCrossroadsDelta(i,plan,res,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null}))nwRoadEditFail('crossroads unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
 const remaining=new Map();for(const e of b.entities){m.spend();if(remaining.has(e.id))nwRoadEditFail('duplicate crossroads entity','INTERNAL_VERIFICATION_DEFECT');remaining.set(e.id,e);}
 const take=record=>{m.spend();const actual=remaining.get(record.id);if(!actual||!eq(actual,record))nwRoadEditFail('crossroads entity delta differs','INTERNAL_VERIFICATION_DEFECT');remaining.delete(record.id);};
 for(const e of a.entities){take(delta.entities.get(e.id)||e);delta.entities.delete(e.id);}
 for(const e of delta.entities.values())take(e);
 if(remaining.size||a.relations.length!==b.relations.length)nwRoadEditFail('crossroads unexpected records','INTERNAL_VERIFICATION_DEFECT');
 for(let k=0;k<a.relations.length;k++){m.spend();const r=a.relations[k];if(!eq(nwCrossroadsRelation(r,delta.relations.get(r.id)),b.relations[k]))nwRoadEditFail('crossroads relationship delta differs','INTERNAL_VERIFICATION_DEFECT');}
 if(!eq(delta.effects,reported))nwRoadEditFail('crossroads effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return delta.effects;
}


// Royal Unification A: explicit collapse of a redundant degree-two junction.
// Preserve the straight centreline within the split construction budget,
// retained direction and physical stations. No real bend or branch merging.
function nwRoadMergePlan(base,i,m){
 const w=base.world,es=new Map(),incident=[];let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;if(e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(i.targetId))incident.push(e);}
 const junction=es.get(i.targetId);
 if(junction?.kind!=='junction')nwRoadEditFail('select a junction');
 if(incident.length!==2)nwRoadEditFail('merge requires exactly two incident roads','RELATIONSHIP_CONFLICT',{affectedRecordIds:[junction.id]});
 // Deterministically retain an authored road in preference to a generated
 // one; otherwise prefer the canonical ID. Retire the other only by consent.
 incident.sort((a,b)=>{m.spend();return (a.origin==='authored'?0:1)-(b.origin==='authored'?0:1)||(a.id<b.id?-1:a.id>b.id?1:0);});
 const [keep,drop]=incident,j=junction.id;
 if(incident.some(r=>r.geometry.interior.length)||['width','class','rights'].some(k=>keep.payload[k]!==drop.payload[k]))nwRoadEditFail('merge requires straight roads with identical width, class and rights','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[keep.id,drop.id]});
 const prepend=keep.payload.startId===j,outerKeep=prepend?keep.payload.endId:keep.payload.startId,outerDrop=drop.payload.startId===j?drop.payload.endId:drop.payload.startId;
 const a=es.get(outerKeep).geometry.position,b=es.get(outerDrop).geometry.position,p=junction.geometry.position;
 if(outerKeep===outerDrop||!nwBoundedStraightInterior(a,b,p,m))nwRoadEditFail('merge requires a collinear non-overlapping chain within the numerical construction bound','GEOMETRIC_CONFLICT',{affectedRecordIds:[keep.id,drop.id,j]});
 const keepLength=Math.hypot(a.x-p.x,a.y-p.y),dropLength=Math.hypot(b.x-p.x,b.y-p.y);
 if(!(keepLength>=.01&&dropLength>=.01))nwRoadEditFail('merge segment below numerical floor','GEOMETRIC_CONFLICT');
 const startId=prepend?outerDrop:outerKeep,endId=prepend?outerKeep:outerDrop,reverseDrop=prepend?drop.payload.endId!==j:drop.payload.startId!==j;
 const authority=nwCreateAuthority(w,m);
 for(const [id,actions] of [[keep.id,['reshape','detach','connect']],[drop.id,['retire','detach']],[j,['retire','detach']],[outerKeep,['detach','connect']],[outerDrop,['detach','connect']]])for(const action of actions)nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 for(const r of w.policies.rules){m.spend();if([keep.id,drop.id,j].includes(r.targetId))nwRoadEditFail('policy-bearing road or junction requires separate merge policy','AUTHORITY_RESTRICTION',{affectedRecordIds:[r.targetId]});}
 const changes=new Map();
 for(const r of w.relations){
  m.spend();
  if(r.sourceId===j||r.targetId===j)nwRoadEditFail('junction has dependent relationships','RELATIONSHIP_CONFLICT',{affectedRecordIds:[j,r.id]});
  if(![keep.id,drop.id].includes(r.sourceId)&&![keep.id,drop.id].includes(r.targetId))continue;
  if(r.kind!=='connection'||![keep.id,drop.id].includes(r.targetId)||r.payload.targetPort.kind!=='roadStation'||es.get(r.sourceId)?.kind!=='accessPath')nwRoadEditFail('unsupported merge relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[r.id]});
  const loc=r.payload.targetPort;
  if(r.targetId===keep.id&&!prepend)continue;
  const distance=r.targetId===keep.id?dropLength+loc.distance:(prepend?0:keepLength)+(reverseDrop?dropLength-loc.distance:loc.distance);
  const side=r.targetId===drop.id&&reverseDrop?(loc.side==='left'?'right':'left'):loc.side;
  nwRequireAuthority(authority,{id:r.id,actor:'manual',action:'rebind'},{guard:true});
  nwRequireAuthority(authority,{id:r.sourceId,actor:'manual',action:'rebind'},{guard:true});
  changes.set(r.id,{...r,targetId:keep.id,payload:{...r.payload,targetPort:{...loc,distance,side}}});
 }
 const retained={...keep,payload:{...keep.payload,startId,endId}};
 const effects=[{id:keep.id,kind:'road',action:'reshape',actor:'manual'},{id:drop.id,kind:'road',action:'retire',actor:'manual'},{id:j,kind:'junction',action:'retire',actor:'manual'},...[...changes.keys()].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;}).map(id=>({id,kind:'connection',action:'rebind',actor:'manual'}))];
 return {keep,drop,j,retained,changes,effects,waters,bridgeRemap:{kind:'merge',keepId:keep.id,dropId:drop.id,keepLength,dropLength,prepend,reverseDrop},reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,[],m)};
}
function nwBuildRoadMerge(base,i,res,plan,m){
 const w=base.world,entities=[];
 for(const e of w.entities){m.spend();if(e.id!==plan.drop.id&&e.id!==plan.j)entities.push(e.id===plan.keep.id?plan.retained:e);}
 const relations=w.relations.map(r=>{m.spend();return plan.changes.get(r.id)||r;});
 const root={...base,world:{...w,entities,relations,allocation:res.allocation}},completion=plan.waters?nwCompleteCarrierEdit(base,root,m,plan.bridgeRemap):{project:root,effects:[]},project=completion.project,evidence=nwValidateRelationships(project,m);
 return {project,intent:i,effects:[...plan.effects,...completion.effects],evidence};
}
function nwVerifyRoadMerge(base,after,plan,reported,m){
 if(plan.waters){const entities=base.world.entities.filter(e=>{m.spend();return e.id!==plan.drop.id&&e.id!==plan.j;}).map(e=>{m.spend();return e.id===plan.keep.id?plan.retained:e;}),relations=base.world.relations.map(r=>{m.spend();return plan.changes.get(r.id)||r;}),root={...base,world:{...base.world,entities,relations,allocation:plan.reservation.allocation}},c=nwCompleteCarrierEdit(base,root,m,plan.bridgeRemap);if(!nwRoadEditEq(c.project,after,m)||!nwRoadEditEq([...plan.effects,...c.effects],reported,m))nwRoadEditFail('merge bridge complete delta differs','INTERNAL_VERIFICATION_DEFECT');nwValidateRelationships(after,m);return reported;}

 const a=base.world,b=after.world,eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null}))nwRoadEditFail('merge unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
 const remaining=new Map();for(const e of b.entities){m.spend();if(remaining.has(e.id))nwRoadEditFail('duplicate merge entity','INTERNAL_VERIFICATION_DEFECT');remaining.set(e.id,e);}
 for(const e of a.entities){
  m.spend();if(e.id===plan.drop.id||e.id===plan.j){if(remaining.has(e.id))nwRoadEditFail('merge retirement missing','INTERNAL_VERIFICATION_DEFECT');continue;}
  if(!remaining.has(e.id)||!eq(remaining.get(e.id),e.id===plan.keep.id?plan.retained:e))nwRoadEditFail('merge entity delta differs','INTERNAL_VERIFICATION_DEFECT');
  remaining.delete(e.id);
 }
 if(remaining.size||a.relations.length!==b.relations.length)nwRoadEditFail('merge unexpected records','INTERNAL_VERIFICATION_DEFECT');
 for(let k=0;k<a.relations.length;k++){m.spend();const r=a.relations[k];if(!eq(plan.changes.get(r.id)||r,b.relations[k]))nwRoadEditFail('merge station delta differs','INTERNAL_VERIFICATION_DEFECT');}
 if(!eq(plan.effects,reported))nwRoadEditFail('merge effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return plan.effects;
}


// Royal Curvature C2b: exact interior replacement plus bounded dependent
// access repair. Endpoints, width, identity and allocation stay fixed.
// The detached helper preserves/rebuilds eligible stations and paths only.
function nwRoadReshapePlan(base,i,m){
 const w=base.world;let target=null,waters=false;
 for(const e of w.entities){m.spend();if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;if(e.id===i.targetId)target=e;}
 if(target?.kind!=='road')nwRoadEditFail('select a road');
 const authority=nwCreateAuthority(w,m);
 nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'},{guard:true});
 const interior=i.interior.map(p=>{m.spend();return {x:p.x,y:p.y,z:0};});
 if(nwRoadEditEq(target.geometry.interior,interior,m))nwRoadEditFail('no actual road geometry change');
 // Only known station connections and administrative associations are
 // admitted; repair is confined to dependent station/path records.
 for(const r of w.relations){
  m.spend();
  if(r.sourceId!==target.id&&r.targetId!==target.id)continue;
  if(r.kind==='connection'&&r.targetId===target.id&&r.payload.targetPort.kind==='roadStation')continue;
  if(['admin-owner','member-of'].includes(r.kind)&&r.sourceId===target.id)continue;
  nwRoadEditFail('unsupported road reshape relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id,r.id]});
 }
 return {target,waters,record:{...target,geometry:{...target.geometry,interior}},effects:[{id:target.id,kind:'road',action:'reshape',actor:'manual'}],reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,[],m)};
}
function nwRoadReshapeEffects(plan,repair,m){
 return [...plan.effects,...repair.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
function nwBuildRoadReshape(base,i,res,plan,m){
 const w=base.world,repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m);
 const entities=w.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;});
 const relations=w.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;});
 const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
 const c=plan.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]};return {project:c.project,intent:i,effects:[...nwRoadReshapeEffects(plan,repair,m),...c.effects],evidence:nwValidateRelationships(c.project,m)};
}
function nwVerifyRoadReshape(base,after,plan,reported,m){
 if(plan.waters){const repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m),entities=base.world.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;}),relations=base.world.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;}),root={...base,world:{...base.world,entities,relations,allocation:plan.reservation.allocation}},c=nwCompleteCarrierEdit(base,root,m);if(!nwRoadEditEq(c.project,after,m)||!nwRoadEditEq([...nwRoadReshapeEffects(plan,repair,m),...c.effects],reported,m))nwRoadEditFail('road reshape bridge complete delta differs','INTERNAL_VERIFICATION_DEFECT');nwValidateRelationships(after,m);return reported;}

 const a=base.world,b=after.world,eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null})||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)nwRoadEditFail('road reshape unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
 // Derive the bounded repair from original records and exact root intent,
 // not candidate-supplied records, stations or effect inventory.
 const repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m);
 for(let k=0;k<a.entities.length;k++){
  m.spend();const e=a.entities[k];
  if(!eq(e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e,b.entities[k]))nwRoadEditFail('road reshape entity delta differs','INTERNAL_VERIFICATION_DEFECT');
 }
 for(let k=0;k<a.relations.length;k++){
  m.spend();const r=a.relations[k];
  if(!eq(repair.relationChanges.get(r.id)||r,b.relations[k]))nwRoadEditFail('road reshape relation delta differs','INTERNAL_VERIFICATION_DEFECT');
 }
 const expected=nwRoadReshapeEffects(plan,repair,m);
 if(!eq(expected,reported))nwRoadEditFail('road reshape effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return expected;
}

// CW-2: independent width with bounded junction contact and strict access.
// Read-only advice after a successful proposal. Use the same candidate and
// exact width predicate, including local terminal exceptions. Stop at the
// first example. No later admission/consent step depends on this result.
export function nwRoadReviewContact(proposal,m){
 if(!proposal.effects.some(e=>e.kind==='road'||e.kind==='junction'))return;
 const budget=Math.min(100000,m.snapshot().remaining),stop=Symbol();
 let work=0;
 const meter={spend(n=1){
  if(work+n>budget)throw stop;
  m.spend(n);work+=n;
 }};
 try{
  const changed=new Set(),entities=new Map(),roads=[],targets=[];
  for(const e of proposal.effects){meter.spend();if(e.kind==='road'||e.kind==='junction')changed.add(e.id);}
  for(const e of proposal.project.world.entities){
   meter.spend();entities.set(e.id,e);
   if(e.kind!=='road')continue;
   roads.push(e);
   if(changed.has(e.id)||changed.has(e.payload.startId)||changed.has(e.payload.endId))targets.push(e);
  }
  if(!targets.length||roads.length<2)return;
  const degrees=nwRoadTerminalDegrees(entities,meter),done=new Set();
  for(const a of targets){
   done.add(a.id);
   for(const b of roads){
    meter.spend();
    if(done.has(b.id))continue;
    try{nwValidateRoadCorridorContact(a,b,entities,meter,degrees);}
    catch(error){
     if(nwGetDiagnostic(error)?.code!=='GEOMETRIC_CONFLICT')throw error;
     return {ids:[a.id,b.id],work};
    }
   }
  }
 }catch(error){
  if(error!==stop)throw error;
  return {incomplete:true,work};
 }
}
function nwRoadWidthPlan(base,i,m){
 const w=base.world,es=new Map();let waters=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waters=true;}
 const target=es.get(i.targetId);
 if(target?.kind!=='road')nwRoadEditFail('select a road');
 if(i.width===target.payload.width)nwRoadEditFail('no actual road width change');
 const authority=nwCreateAuthority(w,m);
 nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'},{guard:true});
 for(const id of [target.payload.startId,target.payload.endId])nwRequireAuthority(authority,{id,actor:'manual',action:'connect'},{guard:true});
 for(const r of w.relations){
  m.spend();if(r.sourceId!==target.id&&r.targetId!==target.id)continue;
  if(['admin-owner','member-of'].includes(r.kind)&&r.sourceId===target.id)continue;
  if(r.kind==='connection'&&r.targetId===target.id&&r.payload.targetPort.kind==='roadStation')continue;
  nwRoadEditFail('unsupported road width relationship','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id,r.id]});
 }
 const points=nwRoadCentreline(target,es),ends=[target.payload.startId,target.payload.endId],record={...target,payload:{...target.payload,width:i.width}},degrees=nwRoadTerminalDegrees(es,m);
 for(const other of w.entities){
  m.spend();if(other.kind!=='road'||other.id===target.id)continue;
  if(ends.includes(other.payload.startId)||ends.includes(other.payload.endId)){
   // Both widening and narrowing require a local contact witness.
   nwValidateRoadCorridorContact(record,other,es,m,degrees);continue;
  }
  // The general road validator checks centreline intersections. For widening,
  // additionally reject proximity of complete physical road corridors.
  if(i.width>target.payload.width){
   const op=nwRoadCentreline(other,es),radius=(i.width+other.payload.width)/2;
   for(let j=1;j<points.length;j++)for(let k=1;k<op.length;k++){
    m.spend();if(nwGeometrySegmentsNear(points[j-1],points[j],op[k-1],op[k],radius,m))nwRoadEditFail('widened road corridor conflicts with another road','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id,other.id]});
   }
  }
 }
 return {target,record,waters,effects:[{id:target.id,kind:'road',action:'reshape',actor:'manual'}],reservation:nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,[],m)};
}
function nwBuildRoadWidth(base,i,res,plan,m){
 const w=base.world,repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m,false,true);
 const entities=w.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;});
 const relations=w.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;});
 const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
 const c=plan.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]};return {project:c.project,intent:i,effects:[...nwRoadReshapeEffects(plan,repair,m),...c.effects],evidence:nwValidateRelationships(c.project,m)};
}
function nwVerifyRoadWidth(base,after,plan,reported,m){
 if(plan.waters){const repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m,false,true),entities=base.world.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e;}),relations=base.world.relations.map(r=>{m.spend();return repair.relationChanges.get(r.id)||r;}),root={...base,world:{...base.world,entities,relations,allocation:plan.reservation.allocation}},c=nwCompleteCarrierEdit(base,root,m);if(!nwRoadEditEq(c.project,after,m)||!nwRoadEditEq([...nwRoadReshapeEffects(plan,repair,m),...c.effects],reported,m))nwRoadEditFail('road width bridge complete delta differs','INTERNAL_VERIFICATION_DEFECT');nwValidateRelationships(after,m);return reported;}

 const a=base.world,b=after.world,eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null})||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)nwRoadEditFail('road width unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
 const repair=nwRepairReshapedRoadDependents(base,plan.target,plan.record,m,false,true);
 for(let k=0;k<a.entities.length;k++){
  m.spend();const e=a.entities[k];if(!eq(e.id===plan.target.id?plan.record:repair.entityChanges.get(e.id)||e,b.entities[k]))nwRoadEditFail('road width entity delta differs','INTERNAL_VERIFICATION_DEFECT');
 }
 for(let k=0;k<a.relations.length;k++){
  m.spend();const r=a.relations[k];if(!eq(repair.relationChanges.get(r.id)||r,b.relations[k]))nwRoadEditFail('road width relation delta differs','INTERNAL_VERIFICATION_DEFECT');
 }
 const effects=nwRoadReshapeEffects(plan,repair,m);
 if(!eq(effects,reported))nwRoadEditFail('road width effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return effects;
}

// U-08C: stage only the requested road interior. The shared inventory
// detects changed provider geometry and unrelated obstructed access.
// Endpoint identity, width, class, rights, authority and allocation are
// kept by the existing root planner and its independent delta verifier.
export function nwStageRoadReshapeAccessRecovery(base,i,m){
 const plan=nwRoadReshapePlan(base,i,m);
 return {...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===plan.target.id?plan.record:e;})}};
}
function nwRoadReshapeLifecycleArgs(i){
 return [(p,m)=>nwStageRoadReshapeAccessRecovery(p,i,m),
 (p,m)=>{const plan=nwRoadReshapePlan(p,i,m);return nwBuildRoadReshape(p,i,plan.reservation,plan,m);},
 (p,a,e,m)=>nwVerifyRoadReshape(p,a,nwRoadReshapePlan(p,i,m),e,m)];
}
export function nwChooseRoadReshapeLifecycle(base,request,m=nwCreateStructureMeter()){
 const i=nwNormalizeRoadEdit(request);
 if(i.operation!=='road-reshape'||i.allowAccessLoss!==true)nwRoadEditFail('road reshape lifecycle not authorized','CONSENT_REQUIRED');
 const [stage,build,verify]=nwRoadReshapeLifecycleArgs(i);
 return nwChooseTransformAccessLifecycle(base,stage,build,verify,(p,m)=>{
  // The original planner validates request shape and root authority
  // outside the candidate catch; these must not trigger recovery.
  const plan=nwRoadReshapePlan(p,i,m);
  try{return {plan:plan.reservation,proposal:nwBuildRoadReshape(p,i,plan.reservation,plan,m)};}
  catch(e){
   if(nwIsEngineRefusal(e,'geometry','relationships','access'))
    throw nwCreateCandidateFailure('Native road reshape: no verified preservation candidate',[nwGetDiagnostic(e)]);
   throw e;
  }
 },(p,a,res,e,m)=>nwVerifyRoadEditDelta(p,a,i,res,e,m),m);
}
// RB-1: one bounded chain, explicit new coordinates or existing IDs.
// No persistent draft, implicit intermediate crossing or partial publication.
function nwRoadDrawPlan(base,request,m){
 const i=nwNormalizeRoadEdit(request),w=base.world,keys=[],seen=new Set(),positions=new Set(),es=new Map();
 // These read-only inventories belong to one draw-plan invocation and its
 // original meter. Distinct staged worlds and independent proof/Apply calls
 // always build fresh inventories. Every per-node authority check still runs.
 const inventories=new Map(),scope=(project,intent,drawContact=false)=>{
  let inventory=inventories.get(project.world);
  if(!inventory){inventory=nwRoadScopeInventory(project.world,m);inventories.set(project.world,inventory);}
  return nwRoadEditScope(project,intent,m,drawContact,inventory);
 };
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 for(const [k,p] of i.nodes.entries()){
  m.spend();if(!p.junctionId)keys.push('node:'+k);
  else if(es.get(p.junctionId)?.kind!=='junction')nwRoadEditFail('drawing endpoint must be an existing junction');
  const xy=p.junctionId?es.get(p.junctionId).geometry.position:p,key=JSON.stringify([xy.x,xy.y]);
  if(positions.has(key))nwRoadEditFail('drawing requires distinct junction positions');
  positions.add(key);
  if(k)keys.push('segment:'+k);
 }
 const reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m),ids=new Map(reservation.addresses.map(a=>[a.key,a.id])),nodes=[],created=[];
 for(const [k,p] of i.nodes.entries()){
  m.spend();
  if(p.junctionId){nodes.push(p.junctionId);continue;}
  scope(base,{operation:'junction-create',x:p.x,y:p.y},i.nodes.length>1);
  const id=ids.get('node:'+k);nodes.push(id);
  created.push({id,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:p.x,y:p.y,z:0}},payload:{}});
 }
 const staged={...base,world:{...w,entities:[...w.entities,...created],allocation:reservation.allocation}};
 for(let k=1;k<nodes.length;k++){
  m.spend();const q={operation:'road-create',startId:nodes[k-1],endId:nodes[k],width:i.width};
  scope(staged,q);
  created.push({id:ids.get('segment:'+k),kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:q.startId,endId:q.endId,width:i.width,class:'ordinary',rights:'public'}});
 }
 const project={...base,world:{...w,entities:[...w.entities,...created],allocation:reservation.allocation}},effects=created.map(e=>({id:e.id,kind:e.kind,action:'create',actor:'manual'}));
 return {intent:i,reservation,project,effects,created};
}
function nwRoadDrawValidate(plan,m,base=null){
 const evidence=nwValidateRelationships(plan.project,m),es=new Map(),roads=[];
 for(const e of plan.project.world.entities){m.spend();es.set(e.id,e);if(e.kind==='road')roads.push(e);}
 const degrees=nwRoadTerminalDegrees(es,m),fresh=new Set(plan.created.filter(e=>e.kind==='road').map(e=>e.id));
 if(base){const old=new Map(base.world.entities.filter(e=>e.kind==='road').map(e=>[e.id,e]));for(const r of roads){m.spend();if(!old.has(r.id)||!nwRoadEditEq(old.get(r.id),r,m))fresh.add(r.id);}}
 for(const a of roads)if(fresh.has(a.id))for(const b of roads){
  m.spend();if(a.id===b.id||fresh.has(b.id)&&a.id>b.id)continue;
  nwValidateRoadCorridorContact(a,b,es,m,degrees);
 }
 return evidence;
}
function nwRoadDrawCrossing(plan,m){
 const ids=plan.created.filter(e=>e.kind==='road').map(e=>e.id);
 if(!ids.length)return null;
 const survey=nwSurveyDrawCrossroads(plan.project,ids,m);
 return survey.sites.length||survey.blockedContactIndices.length?ids:null;
}
// II-B: preserve existing exclusive access when a new ordinary road
// obstructs it. Root construction and the existing access kernel remain
// separate; the review retains exact provider/station witnesses.
function nwRoadCreationRoot(base,i,m){
 if(i.operation==='road-draw')return nwRoadDrawPlan(base,i,m);
 if(i.operation==='road-create-crossroads'){
  const plan=nwCrossroadsPlan(base,i,m);return nwStageCrossroads(base,i,plan.reservation,plan,m);
 }
 if(i.operation!=='road-create')nwRoadEditFail('invalid creation recovery root','INTERNAL_VERIFICATION_DEFECT');
 nwRoadEditScope(base,i,m);
 const w=base.world,reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['road'],m),record=nwRoadEditNew(i,reservation);
 return {intent:i,reservation,created:[record],project:{...base,world:{...w,entities:[...w.entities,record],allocation:reservation.allocation}},effects:[{id:record.id,kind:'road',action:'create',actor:'manual'}]};
}
function nwRoadCreationRecovery(base,root,m,rows=null){
 const explicit=root.intent.operation==='road-create-crossroads';
 // Retain the original exact-crossing behavior when it already validates.
 // Only obstructed, unchanged providers enter creation recovery; the
 // existing split/station remap and its scope remain authoritative.
 if(explicit){
  let valid=false;
  try{nwValidateRelationships(root.project,m);valid=true;}
  catch(error){if(!nwIsEngineRefusal(error,'geometry','relationships'))throw error;}
  if(valid){
   if(rows!==null)nwRoadEditFail('unexpected explicit crossroads recovery','INTERNAL_VERIFICATION_DEFECT');
   return null;
  }
 }
 const affected=nwInventoryAffectedAccess(base,root.project,m);
 const inventory=explicit?affected.filter(dep=>{m.spend();return dep.causes.length===1&&dep.causes[0]==='obstruction';}):affected;
 if(!inventory.length){
  if(rows!==null)nwRoadEditFail('unexpected creation recovery plan','INTERNAL_VERIFICATION_DEFECT');
  return null;
 }
 if(root.intent.operation==='road-draw'&&nwRoadDrawCrossing(root,m)){
  if(rows!==null)nwRoadEditFail('crossroads creation recovery not supported','INTERNAL_VERIFICATION_DEFECT');
  return null; // retain existing composed-crossroads behavior
 }
 if(rows!==null&&(!Array.isArray(rows)||rows.length!==inventory.length))nwRoadEditFail('creation recovery inventory differs','INTERNAL_VERIFICATION_DEFECT');
 const {es,bindings,connections}=nwRecoveryIndex(root.project,m),authority=nwCreateAuthority(root.project.world,m);
 const originalAuthority=nwCreateAuthority(base.world,m),reviewed=[],effects=[...root.effects],changed=new Map();
 const check=(auth,id,action,options={})=>nwRequireAuthority(auth,{id,actor:'automated',action},{defaultAllowed:true,...options});
 for(let k=0;k<inventory.length;k++){
  m.spend();const dep=inventory[k],binding=bindings.get(dep.targetId),path=es.get(dep.pathId),cs=connections.get(dep.pathId)||[],edge=cs[0],provider=es.get(edge?.targetId);
  if(dep.causes.length!==1||dep.causes[0]!=='obstruction'||!nwIsAutomaticPublicAccess(path)||path.geometry.points.length>4||cs.length!==1||binding?.targetId!==path.id||binding.payload.providerPort.end===edge.payload.sourcePort.end||provider?.kind!=='road'||provider.payload.rights!=='public')nwRoadEditFail('creation repair requires exclusive automatic public access','CANDIDATE_UNSUPPORTED',{affectedRecordIds:[dep.pathId]});
  // Shared paths are not eligible even if the inventory only names one consumer.
  let consumers=0;for(const b of root.project.world.relations){m.spend();if(b.kind==='access-binding'&&b.targetId===path.id)consumers++;}
  if(consumers!==1)nwRoadEditFail('creation repair requires an exclusive consumer','CANDIDATE_UNSUPPORTED');
  for(const id of [binding.id,provider.id,edge.id,path.id])check(originalAuthority,id,'rebind',{guard:true});
  check(originalAuthority,path.id,'reshape');check(originalAuthority,edge.id,'rebind');
  const row=rows?.[k];
  if(rows!==null&&(!row||Object.keys(row).length!==4||row.connectionId!==edge.id||typeof row.roadId!=='string'||!['left','right'].includes(row.side)||!Number.isFinite(row.distance)))nwRoadEditFail('invalid reviewed creation station','INTERNAL_VERIFICATION_DEFECT');
  const repair=rows===null?nwAccessGroupReassign(path,binding,edge,provider,es,0,0,authority,m,false,true,true,true):nwAccessGroupReviewed(path,binding,edge,provider,es,0,0,row.roadId===provider.id&&row.side===edge.payload.targetPort.side?null:row,m,false,true,true,true);
  const witness={connectionId:edge.id,roadId:repair.roadId,side:repair.station.side,distance:repair.station.distance};
  if(row&&!nwRoadEditEq(row,witness,m))nwRoadEditFail('reviewed creation station differs','INTERNAL_VERIFICATION_DEFECT');
  const replacement={...edge,targetId:repair.roadId,payload:{...edge.payload,targetPort:{...edge.payload.targetPort,distance:repair.station.distance,side:repair.station.side}}};
  check(authority,repair.roadId,'rebind',{guard:true});check(authority,edge.id,'rebind',{recordOverride:replacement});
  const nextPath={...path,geometry:{...path.geometry,points:repair.points}};
  if(!nwRoadEditEq(path,nextPath,m)){es.set(path.id,nextPath);effects.push({id:path.id,kind:'accessPath',action:'reshape',actor:'automated'});}
  if(!nwRoadEditEq(edge,replacement,m)){changed.set(edge.id,replacement);effects.push({id:edge.id,kind:'connection',action:'rebind',actor:'automated'});}
  reviewed.push(witness);
 }
 const w=root.project.world,project={...root.project,world:{...w,entities:w.entities.map(e=>{m.spend();return es.get(e.id);}),relations:w.relations.map(r=>{m.spend();return changed.get(r.id)||r;})}};
 return {project,effects,rows:reviewed};
}
function nwRoadCreationReviewed(base,i,res,m){
 const root=nwRoadCreationRoot(base,i,m);
 if(Object.keys(res).length!==3||!nwRoadEditEq(root.reservation,res.reservation,m))nwRoadEditFail('creation recovery reservation differs','INTERNAL_VERIFICATION_DEFECT');
 const repair=nwRoadCreationRecovery(base,root,m,res.rows);
 if(!repair)nwRoadEditFail('missing creation recovery','INTERNAL_VERIFICATION_DEFECT');
 return {root,repair};
}
export function nwReserveRoadEdit(base,i,m=nwCreateStructureMeter()){
 if(i.operation==='road-draw'||i.operation==='road-create'||i.operation==='road-create-crossroads'){
  const root=nwRoadCreationRoot(base,i,m),repair=nwRoadCreationRecovery(base,root,m);
  return repair?{strategy:'road-creation-access',reservation:root.reservation,rows:repair.rows}:root.reservation;
 }
 if(i.operation==='junction-weld'){
  nwPlanJunctionWeld(base,{sourceId:i.sourceId,targetId:i.targetId},m);
  const a=base.world.allocation;
  return nwPlanAddresses(a,a.namespaces[0].namespace,[],m);
 }
 if(i.operation==='road-width')return nwRoadWidthPlan(base,i,m).reservation;
 if(i.operation==='road-reshape'){
  const plan=nwRoadReshapePlan(base,i,m);
  if(i.allowAccessLoss!==true){
   const staged=nwStageRoadReshapeAccessRecovery(base,i,m);if(!nwRoadEditMayTouchCentreline(staged,[i.targetId],m))return plan.reservation;const survey=nwSurveyStagedCrossroads(base,staged,m,true);
   // Only actual exact contact enters topology construction. Ordinary
   // non-crossing edits retain their existing reservation and builder.
   if(survey.sites.length&&!survey.blockedContactIndices.length&&survey.sites.every(s=>['exact-site','bounded-site'].includes(s.disposition)))return {strategy:'road-reshape-crossroads'};
  }
  return plan.reservation;
 }
 if(i.operation==='road-merge')return nwRoadMergePlan(base,i,m).reservation;
 if(i.operation==='road-split'){
  nwRoadSplitPlan(base,i,m);
  const a=base.world.allocation;
  return nwPlanAddresses(a,a.namespaces[0].namespace,['junction','road'],m);
 }
 nwRoadEditScope(base,i,m);
 const a=base.world.allocation;
 return nwPlanAddresses(a,a.namespaces[0].namespace,nwRoadEditCreating(i)?[nwRoadEditKind(i)]:[],m);
}
function nwRoadEditNew(i,res){
 if(i.operation==='junction-create')return {id:res.addresses[0].id,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:i.x,y:i.y,z:0}},payload:{}};
 return {id:res.addresses[0].id,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:'ordinary',rights:'public'}};
}
function nwRoadForgeRoot(base,i,res,m){
 const intent=nwNormalizeRoadEdit(i);
 if(intent.operation!=='road-reshape'||intent.allowAccessLoss===true||!nwRoadEditEq(res,{strategy:'road-reshape-crossroads'},m))nwRoadEditFail('invalid reviewed crossroads strategy','INTERNAL_VERIFICATION_DEFECT');
 const plan=nwRoadReshapePlan(base,intent,m),staged=nwStageRoadReshapeAccessRecovery(base,intent,m);
 return {intent,plan,staged};
}
export function nwBuildRoadEdit(base,i,res,m=nwCreateStructureMeter()){
 if(res?.strategy==='road-creation-access'){
  const {root,repair}=nwRoadCreationReviewed(base,i,res,m);
  const evidence=i.operation==='road-draw'?nwRoadDrawValidate({...root,project:repair.project},m,base):nwValidateRelationships(repair.project,m);
  return {project:repair.project,intent:root.intent,effects:repair.effects,evidence};
 }
 if(i.operation==='road-draw'){
  const plan=nwRoadDrawPlan(base,i,m);
  if(!nwRoadEditEq(plan.reservation,res,m))nwRoadEditFail('drawing reservation differs','INTERNAL_VERIFICATION_DEFECT');
  const ids=nwRoadDrawCrossing(plan,m);
  if(ids){
   const out=nwBuildStagedCrossroads(plan.project,plan.project,m,ids);
   const evidence=nwRoadDrawValidate({...plan,project:out.project},m,base);
   return {...out,intent:plan.intent,effects:nwComposeCrossroadsEffects(plan.effects,out.effects,m),evidence};
  }
  return {project:plan.project,intent:plan.intent,effects:plan.effects,evidence:nwRoadDrawValidate(plan,m)};
 }
 if(res?.strategy==='road-reshape-crossroads'){
  const {intent,plan,staged}=nwRoadForgeRoot(base,i,res,m),out=nwBuildStagedCrossroads(base,staged,m);
  return {...out,intent,effects:nwComposeCrossroadsEffects(plan.effects,out.effects,m)};
 }
 if(res?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRoadEdit(i);
  if(intent.operation!=='road-reshape'||intent.allowAccessLoss!==true)nwRoadEditFail('road reshape lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build]=nwRoadReshapeLifecycleArgs(intent);
  return nwBuildAccessRecoveryCollection(base,stage,build,res,m,true);
 }
 const w=base.world,plan=i.operation==='road-create-crossroads'?nwCrossroadsPlan(base,i,m):i.operation==='road-merge'?nwRoadMergePlan(base,i,m):i.operation==='road-reshape'?nwRoadReshapePlan(base,i,m):i.operation==='road-width'?nwRoadWidthPlan(base,i,m):null,expected=plan?plan.reservation:nwReserveRoadEdit(base,i,m);
 if(!nwRoadEditEq(expected,res,m))nwRoadEditFail('reservation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='junction-weld')return {...nwBuildJunctionWeld(base,{sourceId:i.sourceId,targetId:i.targetId},m),intent:i};
 if(i.operation==='road-width')return nwBuildRoadWidth(base,i,res,plan,m);
 if(i.operation==='road-reshape')return nwBuildRoadReshape(base,i,res,plan,m);
 if(i.operation==='road-merge')return nwBuildRoadMerge(base,i,res,plan,m);
 if(plan)return nwBuildCrossroads(base,i,res,plan,m);
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),{road,p,firstInterior,secondInterior,changed}=plan,[j,r]=res.addresses;
  const entities=w.entities.map(e=>{m.spend();return e.id===road.id?{...e,geometry:{...e.geometry,interior:firstInterior},payload:{...e.payload,endId:j.id}}:e;});
  entities.push({id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:p},payload:{}},{...road,id:r.id,origin:'authored',geometry:{...road.geometry,interior:secondInterior},payload:{...road.payload,startId:j.id}});
  const relations=w.relations.map(x=>{m.spend();return changed.has(x.id)?{...x,targetId:r.id,payload:{...x.payload,targetPort:{...x.payload.targetPort,distance:changed.get(x.id)}}}:x;});
  const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
  const completion=plan.waters?nwCompleteCarrierEdit(base,project,m,{kind:'split',roadId:road.id,cut:plan.cut,tailId:r.id}):{project,effects:[]},evidence=nwValidateRelationships(completion.project,m);
  return {project:completion.project,intent:i,effects:[...nwRoadSplitEffects(plan,j.id,r.id),...completion.effects],evidence};
 }
 const create=nwRoadEditCreating(i),addition=create?nwRoadEditNew(i,res):null;
 const entities=w.entities.filter(e=>{m.spend();return create||e.id!==i.targetId;});
 if(addition)entities.push(addition);
 const project={...base,world:{...w,entities,allocation:res.allocation}};
 const evidence=nwValidateRelationships(project,m),effects=[{id:create?addition.id:i.targetId,kind:nwRoadEditKind(i),action:create?'create':'retire',actor:'manual'}];
 return {project,intent:i,effects,evidence};
}
export function nwVerifyRoadEditDelta(base,after,i,res,reported,m=nwCreateStructureMeter()){
 if(res?.strategy==='road-creation-access'){
  const {root,repair}=nwRoadCreationReviewed(base,i,res,m);
  if(!nwRoadEditEq(repair.project,after,m)||!nwRoadEditEq(repair.effects,reported,m))nwRoadEditFail('creation recovery exact delta differs','INTERNAL_VERIFICATION_DEFECT');
  if(i.operation==='road-draw')nwRoadDrawValidate({...root,project:after},m,base);else nwValidateRelationships(after,m);
  return repair.effects;
 }
 if(i.operation==='road-draw'){
  const plan=nwRoadDrawPlan(base,i,m);
  if(!nwRoadEditEq(plan.reservation,res,m))nwRoadEditFail('drawing reservation differs','INTERNAL_VERIFICATION_DEFECT');
  const ids=nwRoadDrawCrossing(plan,m);
  if(ids){
   const effects=nwVerifyComposedCrossroads(plan.project,plan.project,after,plan.effects,reported,m,ids);
   nwRoadDrawValidate({...plan,project:after},m,base);return effects;
  }
  if(!nwRoadEditEq(plan.project,after,m)||!nwRoadEditEq(plan.effects,reported,m))nwRoadEditFail('drawing exact delta differs','INTERNAL_VERIFICATION_DEFECT');
  nwRoadDrawValidate({...plan,project:after},m);return plan.effects;
 }
 if(res?.strategy==='road-reshape-crossroads'){
  const {plan,staged}=nwRoadForgeRoot(base,i,res,m);
  return nwVerifyComposedCrossroads(base,staged,after,plan.effects,reported,m);
 }
 if(res?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeRoadEdit(i);
  if(intent.operation!=='road-reshape'||intent.allowAccessLoss!==true)nwRoadEditFail('road reshape lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build,verify]=nwRoadReshapeLifecycleArgs(intent);
  return nwVerifyAccessRecoveryCollection(base,after,stage,build,verify,res,reported,m,true);
 }
 const a=base.world,b=after.world,plan=i.operation==='road-create-crossroads'?nwCrossroadsPlan(base,i,m):i.operation==='road-merge'?nwRoadMergePlan(base,i,m):i.operation==='road-reshape'?nwRoadReshapePlan(base,i,m):i.operation==='road-width'?nwRoadWidthPlan(base,i,m):null,expected=plan?plan.reservation:nwReserveRoadEdit(base,i,m),eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq(expected,res))nwRoadEditFail('allocation reservation differs','INTERNAL_VERIFICATION_DEFECT');
 // A weld consumes no addresses. Its dedicated verifier compares the
 // entire preserved world metadata (including allocation) to the actual
 // accepted base, not to a reconstructed allocation's property order.
 // The exact empty reservation is still independently rederived above.
 if(i.operation==='junction-weld')return nwVerifyJunctionWeld(base,after,{sourceId:i.sourceId,targetId:i.targetId},reported,m);
 if(!eq(b.allocation,expected.allocation))nwRoadEditFail('allocation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='road-width')return nwVerifyRoadWidth(base,after,plan,reported,m);
 if(i.operation==='road-reshape')return nwVerifyRoadReshape(base,after,plan,reported,m);
 if(i.operation==='road-merge')return nwVerifyRoadMerge(base,after,plan,reported,m);
 if(plan)return nwVerifyCrossroads(base,after,i,res,plan,reported,m);
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),[j,r]=expected.addresses,old=plan.road;
  const originals=new Map();if(plan.waters)for(const e of a.entities){m.spend();if(e.kind==='bridgeSpan')originals.set(e.id,e);}const restored=plan.waters?{...after,world:{...after.world,entities:after.world.entities.map(e=>{m.spend();return originals.get(e.id)??e;})}}:after,completion=plan.waters?nwCompleteCarrierEdit(base,restored,m,{kind:'split',roadId:old.id,cut:plan.cut,tailId:r.id}):{project:after,effects:[]},bridges=new Map();if(plan.waters)for(const e of completion.project.world.entities){m.spend();if(e.kind==='bridgeSpan')bridges.set(e.id,e);}
  if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null,relations:null},{...b,allocation:null,entities:null,relations:null}))nwRoadEditFail('unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
  const remaining=new Map();
  for(const e of b.entities){m.spend();if(remaining.has(e.id))nwRoadEditFail('duplicate entity','INTERNAL_VERIFICATION_DEFECT');remaining.set(e.id,e);}
  const take=(id,record)=>{m.spend();if(!eq(remaining.get(id),record))nwRoadEditFail('split entity delta differs: '+id,'INTERNAL_VERIFICATION_DEFECT');remaining.delete(id);};
  for(const e of a.entities)take(e.id,e.id===i.targetId?{...e,geometry:{...e.geometry,interior:plan.firstInterior},payload:{...e.payload,endId:j.id}}:bridges.get(e.id)??e);
  take(j.id,{id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:plan.p},payload:{}});
  // Independently require exactly the reviewed partition and preserved fields.
  take(r.id,{...old,id:r.id,origin:'authored',geometry:{...old.geometry,interior:plan.secondInterior},payload:{...old.payload,startId:j.id}});
  if(remaining.size)nwRoadEditFail('unexpected split entity','INTERNAL_VERIFICATION_DEFECT');
  if(a.relations.length!==b.relations.length)nwRoadEditFail('split relation inventory differs','INTERNAL_VERIFICATION_DEFECT');
  const actual=[{id:old.id,kind:'road',action:'reshape',actor:'manual'},{id:j.id,kind:'junction',action:'create',actor:'manual'},{id:r.id,kind:'road',action:'create',actor:'manual'}],relationEffects=[];
  for(let k=0;k<a.relations.length;k++){
   m.spend();const x=a.relations[k],y=b.relations[k];
   if(x.kind==='connection'&&x.targetId===old.id&&x.payload.targetPort.distance>plan.cut){
    if(!eq(y,{...x,targetId:r.id,payload:{...x.payload,targetPort:{...x.payload.targetPort,distance:x.payload.targetPort.distance-plan.cut}}}))nwRoadEditFail('split station remapping differs','INTERNAL_VERIFICATION_DEFECT');
    relationEffects.push({id:x.id,kind:'connection',action:'rebind',actor:'manual'});
   }else if(!eq(x,y))nwRoadEditFail('unrelated relation changed','INTERNAL_VERIFICATION_DEFECT');
  }
  actual.push(...relationEffects.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0),...completion.effects);
  if(!eq(actual,reported))nwRoadEditFail('split effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
  nwValidateRelationships(after,m);return actual;
 }
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null},{...b,allocation:null,entities:null}))nwRoadEditFail('unrelated metadata or relationships changed','INTERNAL_VERIFICATION_DEFECT');
 const create=nwRoadEditCreating(i),newId=create?expected.addresses[0].id:null,old=new Map(),seen=new Set();
 for(const e of a.entities){m.spend();old.set(e.id,e);}
 for(const e of b.entities){
  m.spend();if(seen.has(e.id))nwRoadEditFail('duplicate entity','INTERNAL_VERIFICATION_DEFECT');seen.add(e.id);
  if(old.has(e.id)){if(!create&&e.id===i.targetId||!eq(e,old.get(e.id)))nwRoadEditFail('unrelated or retired record changed','INTERNAL_VERIFICATION_DEFECT');}
  else{
   const record=nwRoadEditKind(i)==='junction'?{id:newId,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x:i.x,y:i.y,z:0}},payload:{}}:{id:newId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:'ordinary',rights:'public'}};
   if(e.id!==newId||!eq(e,record))nwRoadEditFail('unexpected new '+nwRoadEditKind(i),'INTERNAL_VERIFICATION_DEFECT');
  }
 }
 for(const e of a.entities){m.spend();if(!seen.has(e.id)&&(create||e.id!==i.targetId))nwRoadEditFail('unrelated record retired','INTERNAL_VERIFICATION_DEFECT');}
 if(create?!seen.has(newId):seen.has(i.targetId))nwRoadEditFail('required lifecycle effect missing','INTERNAL_VERIFICATION_DEFECT');
 const actual=[{id:create?newId:i.targetId,kind:nwRoadEditKind(i),action:create?'create':'retire',actor:'manual'}];
 if(!eq(actual,reported))nwRoadEditFail('effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);return actual;
}

// RW-03: trusted detached two-approach construction. Never an accepted city.
// No crossing solver or access repair runs before the complete bridge proposal.
export function nwStageBridgeRoad(base,request,m){
 const i=nwNormalizeRoadEdit(request);
 if(i.operation!=='road-draw'||i.nodes.length!==2)nwRoadEditFail('a bridged road requires two explicit dry approaches','UNSUPPORTED_CAPABILITY');
 return nwRoadDrawPlan(base,i,m);
}
export function nwValidateBridgeRoad(project,created,m){
 return nwRoadDrawValidate({project,created},m);
}

export function nwStageAutomaticRoad(base,request,m){return nwRoadDrawPlan(base,request,m);}

function nwRoadEditMayTouchCentreline(project,targetIds,m){
 // Conservative rejection only; all nearby contacts retain the original
 // exact survey, guards and final-world structure/contact/access laws.
 const es=new Map(),roads=[],fresh=new Set(targetIds);
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 for(const e of es.values()){m.spend();if(e.kind!=='road')continue;const ps=nwRoadCentreline(e,es);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of ps){m.spend();minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}roads.push({id:e.id,minX,minY,maxX,maxY});}
 let nearby=false;
 for(const a of roads)if(fresh.has(a.id))for(const b of roads){m.spend();if(a.id===b.id)continue;const pad=(Math.max(Math.abs(a.minX),Math.abs(a.minY),Math.abs(a.maxX),Math.abs(a.maxY),Math.abs(b.minX),Math.abs(b.minY),Math.abs(b.maxX),Math.abs(b.maxY))+1)*Number.EPSILON*8+1e-8;if(a.maxX+pad>=b.minX&&b.maxX+pad>=a.minX&&a.maxY+pad>=b.minY&&b.maxY+pad>=a.minY){nearby=true;break;}}
 return nearby;
}

export function nwStageAutomaticRoadCrossroads(root,m){
 if(!nwRoadEditMayTouchCentreline(root.project,root.created.filter(e=>e.kind==='road').map(e=>e.id),m))return root;
 const ids=nwRoadDrawCrossing(root,m);if(!ids)return root;
 const {plan,...r}=nwStageDrawingCrossroads(root.project,ids,m);
 return {...root,project:r.project,effects:nwComposeCrossroadsEffects(root.effects,r.effects,m),reservation:{drawing:root.reservation,crossroads:r.reservation}};
}

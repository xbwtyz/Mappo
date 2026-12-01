import { NwDiagnosticError } from './world-diagnostic.js';
// RD-1: explicit creation between existing junctions and unserved road retirement.
// No implied land deletion, new junctions, or provider retirement cascade.
import { nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwGeometrySegmentsNear,nwGeometryPointLocation,nwGeometryWorldPolygons,nwOrientation } from './world-geometry.js';
function nwRoadEditCreating(i){return i.operation==='road-create'||i.operation==='junction-create';}
function nwRoadEditKind(i){return i.operation.startsWith('junction-')?'junction':'road';}
function nwRoadEditFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,'Native road edit: '+s,evidence);}
function nwRoadEditEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
export function nwNormalizeRoadEdit(q){
 if(!q||!['road-create','road-retire','junction-create','junction-retire','road-split'].includes(q.operation))nwRoadEditFail('unsupported intent','UNSUPPORTED_CAPABILITY');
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
function nwRoadEditScope(base,i,m){
 const w=base.world,es=new Map(),scopes=new Set();
 for(const e of w.entities){m.spend();es.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 const authority=nwCreateAuthority(w,m),create=nwRoadEditCreating(i),kind=nwRoadEditKind(i);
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
    if(e.kind==='building'&&nwGeometryPointLocation(p,nwGeometryWorldPolygons(e,m),m)!=='outside')nwRoadEditFail('junction inside building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});
    if(e.kind==='road'){
     const pts=[es.get(e.payload.startId).geometry.position,...e.geometry.interior,es.get(e.payload.endId).geometry.position];
     for(let j=1;j<pts.length;j++){m.spend();if(nwGeometrySegmentsNear(p,p,pts[j-1],pts[j],0,m))nwRoadEditFail('junction on existing road requires split','RELATIONSHIP_CONFLICT',{affectedRecordIds:[e.id]});}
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
// RD-3: split a straight road without moving its physical corridor.
function nwRoadSplitPlan(base,i,m){
 const w=base.world,es=new Map(),scopes=new Set();
 for(const e of w.entities){m.spend();es.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 const road=es.get(i.targetId);
 if(road?.kind!=='road'||road.geometry.interior.length)nwRoadEditFail('select a straight road','INVALID_INPUT');
 const a=es.get(road.payload.startId).geometry.position,b=es.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),d=i.distance;
 if(!Number.isFinite(d)||d<=0.001||len-d<=0.001)nwRoadEditFail('split must be strictly inside road');
 const t=d/len,p={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:0};
 if(nwOrientation(a,b,p,m)!==0||(p.x===a.x&&p.y===a.y)||(p.x===b.x&&p.y===b.y))nwRoadEditFail('split position not exactly representable on road','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id]});
 const cut=Math.hypot(p.x-a.x,p.y-a.y),authority=nwCreateAuthority(w,m);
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
 return {road,p,cut,changed};
}
function nwRoadSplitEffects(plan,junctionId,roadId){
 return [{id:plan.road.id,kind:'road',action:'reshape',actor:'manual'},{id:junctionId,kind:'junction',action:'create',actor:'manual'},{id:roadId,kind:'road',action:'create',actor:'manual'},...[...plan.changed.keys()].sort().map(id=>({id,kind:'connection',action:'rebind',actor:'manual'}))];
}
export function nwReserveRoadEdit(base,i,m=nwCreateStructureMeter()){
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
export function nwBuildRoadEdit(base,i,res,m=nwCreateStructureMeter()){
 const w=base.world,expected=nwReserveRoadEdit(base,i,m);
 if(!nwRoadEditEq(expected,res,m))nwRoadEditFail('reservation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),{road,p,changed}=plan,[j,r]=res.addresses;
  const entities=w.entities.map(e=>{m.spend();return e.id===road.id?{...e,payload:{...e.payload,endId:j.id}}:e;});
  entities.push({id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:p},payload:{}},{...road,id:r.id,origin:'authored',payload:{...road.payload,startId:j.id}});
  const relations=w.relations.map(x=>{m.spend();return changed.has(x.id)?{...x,targetId:r.id,payload:{...x.payload,targetPort:{...x.payload.targetPort,distance:changed.get(x.id)}}}:x;});
  const project={...base,world:{...w,entities,relations,allocation:res.allocation}};
  const evidence=nwValidateRelationships(project,m);
  return {project,intent:i,effects:nwRoadSplitEffects(plan,j.id,r.id),evidence};
 }
 const create=nwRoadEditCreating(i),addition=create?nwRoadEditNew(i,res):null;
 const entities=w.entities.filter(e=>{m.spend();return create||e.id!==i.targetId;});
 if(addition)entities.push(addition);
 const project={...base,world:{...w,entities,allocation:res.allocation}};
 const evidence=nwValidateRelationships(project,m),effects=[{id:create?addition.id:i.targetId,kind:nwRoadEditKind(i),action:create?'create':'retire',actor:'manual'}];
 return {project,intent:i,effects,evidence};
}
export function nwVerifyRoadEditDelta(base,after,i,res,reported,m=nwCreateStructureMeter()){
 const a=base.world,b=after.world,expected=nwReserveRoadEdit(base,i,m),eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq(expected,res)||!eq(b.allocation,expected.allocation))nwRoadEditFail('allocation differs','INTERNAL_VERIFICATION_DEFECT');
 if(i.operation==='road-split'){
  const plan=nwRoadSplitPlan(base,i,m),[j,r]=expected.addresses,old=plan.road;
  if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null,relations:null},{...b,allocation:null,entities:null,relations:null}))nwRoadEditFail('unrelated metadata changed','INTERNAL_VERIFICATION_DEFECT');
  const remaining=new Map();
  for(const e of b.entities){m.spend();if(remaining.has(e.id))nwRoadEditFail('duplicate entity','INTERNAL_VERIFICATION_DEFECT');remaining.set(e.id,e);}
  const take=(id,record)=>{m.spend();if(!eq(remaining.get(id),record))nwRoadEditFail('split entity delta differs: '+id,'INTERNAL_VERIFICATION_DEFECT');remaining.delete(id);};
  for(const e of a.entities)take(e.id,e.id===i.targetId?{...e,payload:{...e.payload,endId:j.id}}:e);
  take(j.id,{id:j.id,kind:'junction',origin:'authored',geometry:{kind:'point',position:plan.p},payload:{}});
  // Preserve every original road field except new identity, provenance and start.
  take(r.id,{...old,id:r.id,origin:'authored',payload:{...old.payload,startId:j.id}});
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
  actual.push(...relationEffects.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0));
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

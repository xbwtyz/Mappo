// RD-1: explicit creation between existing junctions and unserved road retirement.
// No implied land deletion, new junctions, or provider retirement cascade.
import { nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwRoadEditFail(s){throw Error('Native road edit: '+s);}
function nwRoadEditEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
export function nwNormalizeRoadEdit(q){
 if(!q||!['road-create','road-retire'].includes(q.operation))nwRoadEditFail('unsupported intent');
 if(q.operation==='road-retire'){
  if(typeof q.targetId!=='string')nwRoadEditFail('select a road');
  return Object.freeze({operation:q.operation,targetId:q.targetId});
 }
 if(typeof q.startId!=='string'||typeof q.endId!=='string'||q.startId===q.endId||!Number.isFinite(q.width)||q.width<0.01||q.width>NW_LIMITS.coordinate)nwRoadEditFail('distinct junctions and positive width required');
 return Object.freeze({operation:q.operation,startId:q.startId,endId:q.endId,width:q.width});
}
function nwRoadEditScope(base,i,m){
 const w=base.world,es=new Map(),scopes=new Set();
 for(const e of w.entities){m.spend();es.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 const authority=nwCreateAuthority(w,m),create=i.operation==='road-create';
 const target=create?null:es.get(i.targetId);
 if(!create&&target?.kind!=='road')nwRoadEditFail('select a road');
 const endpoints=create?[i.startId,i.endId]:[target.payload.startId,target.payload.endId];
 for(const id of endpoints){
  m.spend();if(es.get(id)?.kind!=='junction')nwRoadEditFail('endpoint must be existing junction');
  nwRequireAuthority(authority,{id,actor:'manual',action:create?'connect':'detach'},{guard:true});
 }
 if(create){
  for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.actor==='manual'&&['create','connect'].includes(r.action)&&r.decision==='deny')nwRoadEditFail('creation scope permission unresolved');}
  for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId))nwRoadEditFail('protected creation scope');}
 }else{
  nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'retire'});
  for(const r of w.relations){m.spend();if(r.sourceId===target.id||r.targetId===target.id)nwRoadEditFail('road has dependent relationships; provider recovery required');}
  for(const r of w.policies.rules){m.spend();if(r.targetId===target.id)nwRoadEditFail('explicit policy requires separate owner action');}
 }
 return target;
}
export function nwReserveRoadEdit(base,i,m=nwCreateStructureMeter()){
 nwRoadEditScope(base,i,m);
 const a=base.world.allocation;
 return nwPlanAddresses(a,a.namespaces[0].namespace,i.operation==='road-create'?['road']:[],m);
}
function nwRoadEditNew(i,res){
 return {id:res.addresses[0].id,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:'ordinary',rights:'public'}};
}
export function nwBuildRoadEdit(base,i,res,m=nwCreateStructureMeter()){
 const w=base.world,expected=nwReserveRoadEdit(base,i,m);
 if(!nwRoadEditEq(expected,res,m))nwRoadEditFail('reservation differs');
 const create=i.operation==='road-create',addition=create?nwRoadEditNew(i,res):null;
 const entities=w.entities.filter(e=>{m.spend();return create||e.id!==i.targetId;});
 if(addition)entities.push(addition);
 const project={...base,world:{...w,entities,allocation:res.allocation}};
 const evidence=nwValidateRelationships(project,m),effects=[{id:create?addition.id:i.targetId,kind:'road',action:create?'create':'retire',actor:'manual'}];
 return {project,intent:i,effects,evidence};
}
export function nwVerifyRoadEditDelta(base,after,i,res,reported,m=nwCreateStructureMeter()){
 const a=base.world,b=after.world,expected=nwReserveRoadEdit(base,i,m),eq=(x,y)=>nwRoadEditEq(x,y,m);
 if(!eq(expected,res)||!eq(b.allocation,expected.allocation))nwRoadEditFail('allocation differs');
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,allocation:null,entities:null},{...b,allocation:null,entities:null}))nwRoadEditFail('unrelated metadata or relationships changed');
 const create=i.operation==='road-create',newId=create?expected.addresses[0].id:null,old=new Map(),seen=new Set();
 for(const e of a.entities){m.spend();old.set(e.id,e);}
 for(const e of b.entities){
  m.spend();if(seen.has(e.id))nwRoadEditFail('duplicate entity');seen.add(e.id);
  if(old.has(e.id)){if(!create&&e.id===i.targetId||!eq(e,old.get(e.id)))nwRoadEditFail('unrelated or retired record changed');}
  else{
   if(e.id!==newId||!eq(e,{id:newId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:i.startId,endId:i.endId,width:i.width,class:'ordinary',rights:'public'}}))nwRoadEditFail('unexpected new road');
  }
 }
 for(const e of a.entities){m.spend();if(!seen.has(e.id)&&(create||e.id!==i.targetId))nwRoadEditFail('unrelated record retired');}
 if(create?!seen.has(newId):seen.has(i.targetId))nwRoadEditFail('required lifecycle effect missing');
 const actual=[{id:create?newId:i.targetId,kind:'road',action:create?'create':'retire',actor:'manual'}];
 if(!eq(actual,reported))nwRoadEditFail('effect inventory differs');
 nwValidateRelationships(after,m);return actual;
}

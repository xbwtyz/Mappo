import {nwDecodeAssetPackText,NW_ARCHIVE_LIMITS} from './world-archive.js';
import {nwIsBridgeIntent,nwNormalizeBridgeIntent,nwReserveBridge,nwBuildBridge,nwVerifyBridgeDelta,nwCompleteRetiredWater} from './world-water.js';
import { NwDiagnosticError,nwIsEngineRefusal } from './world-diagnostic.js';
import { nwChooseAccessService,nwBuildAccessService,nwVerifyAccessServiceDelta } from './world-access-service.js';
import { nwAccessProviderRows } from './world-access.js';
import { nwPlacementAngle,nwBuildingPlacementPose,nwPosePoint } from './world-pose.js';
// NW-05 A: explicitly authored rectangular land; no automatic clearance.
import { NW_IMAGE_LIMITS,nwValidateImagery,nwValidateImagePlacement,nwImagePlacement,nwResolveImagery,nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority,nwAuthorityImpact } from './world-authority.js';
function nwLandFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,('Native land: '+s).slice(0,1000),evidence,'land');}
function nwLandNumber(v){if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>NW_LIMITS.coordinate)nwLandFail('invalid coordinate');return v||0;}
function nwLandBounds(q){
 const b={minX:nwLandNumber(q.minX),minY:nwLandNumber(q.minY),maxX:nwLandNumber(q.maxX),maxY:nwLandNumber(q.maxY)};
 if(b.maxX-b.minX<0.01||b.maxY-b.minY<0.01)nwLandFail('rectangle must have positive dimensions of at least 0.01 m');
 return b;
}
function nwLandRectangle(b){return {kind:'area',z:0,polygons:[{outer:[{x:b.minX,y:b.minY},{x:b.maxX,y:b.minY},{x:b.maxX,y:b.maxY},{x:b.minX,y:b.maxY}],holes:[]}]};}
// Detached bounded copy; existing native geometry validation checks topology.
function nwLandFields(v,keys){
 if(!v||typeof v!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(v))||Reflect.ownKeys(v).length!==keys.length)nwLandFail('invalid polygon fields');
 return keys.map(k=>{const d=Object.getOwnPropertyDescriptor(v,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))nwLandFail('invalid polygon field '+k);return d.value;});
}
function nwLandArray(v,min,max,copy){
 if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length<min||v.length>max||Reflect.ownKeys(v).length!==v.length+1)nwLandFail('invalid polygon array');
 const out=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))nwLandFail('invalid polygon item');out.push(copy(d.value));}return Object.freeze(out);
}
function nwLandPolygons(v){
 const ring=r=>nwLandArray(r,3,NW_LIMITS.vertices,p=>{const [x,y]=nwLandFields(p,['x','y']);return Object.freeze({x:nwLandNumber(x),y:nwLandNumber(y)});});
 return nwLandArray(v,1,NW_LIMITS.polygons,p=>{const [outer,holes]=nwLandFields(p,['outer','holes']);return Object.freeze({outer:ring(outer),holes:nwLandArray(holes,0,NW_LIMITS.rings-1,ring)});});
}
function nwLandShape(q){const d=Object.getOwnPropertyDescriptor(q,'polygons');if(!d)return nwLandBounds(q);if(!d.enumerable||!Object.hasOwn(d,'value'))nwLandFail('invalid polygons');return {polygons:nwLandPolygons(d.value)};}
function nwLandGeometry(q){return Object.hasOwn(q,'polygons')?{kind:'area',z:0,polygons:q.polygons}:nwLandRectangle(q);}
function nwLandExistingRectangle(e){
 const ps=e.geometry.polygons;if(ps.length!==1||ps[0].holes.length||ps[0].outer.length!==4)nwLandFail('subdivision requires an axis-aligned rectangle without holes','UNSUPPORTED_CAPABILITY');
 const p=ps[0].outer,b=nwLandBounds({minX:Math.min(...p.map(v=>v.x)),minY:Math.min(...p.map(v=>v.y)),maxX:Math.max(...p.map(v=>v.x)),maxY:Math.max(...p.map(v=>v.y))});
 const expected=nwLandRectangle(b).polygons[0].outer;
 if(!expected.every(v=>p.some(w=>v.x===w.x&&v.y===w.y)))nwLandFail('subdivision requires an axis-aligned rectangle','UNSUPPORTED_CAPABILITY');
 return b;
}
function nwLandTarget(w,id,m){let target;for(const e of w.entities){m.spend();if(e.id===id)target=e;}if(target?.kind!=='parcel')nwLandFail('select an independent parcel');return target;}
function nwLandScope(w,target,split,m,lineage=false){
 const incident=[],authority=nwCreateAuthority(w,m);
 for(const r of w.relations){m.spend();if(target&&(r.sourceId===target.id||r.targetId===target.id))incident.push(r);}
 if(target){
  nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'});
  for(const r of incident){m.spend();nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
  // Explicit direct rows on a split need lineage-aware transfer, not
  // implicit duplication or loss. Keep this narrower capability closed.
  if(split){
   const ids=new Set([target.id,...incident.map(r=>r.id)]);
   for(const r of w.policies.rules){m.spend();if(!lineage&&ids.has(r.targetId))nwLandFail('explicit subdivision policy transfer unsupported','AUTHORITY_RESTRICTION');}
   for(const l of w.policies.locks){m.spend();if(ids.has(l.targetId))nwLandFail('protected subdivision record','AUTHORITY_RESTRICTION');}
   for(const r of incident){m.spend();nwRequireAuthority(authority,{id:r.targetId,actor:'manual',action:'create'});}
  }
 }else{
  // No owner-selection or spatial policy mode yet; creation into a world
  // with an explicit create-scope restriction stays conservatively closed.
  const scopes=new Set(w.entities.filter(e=>['region','settlement'].includes(e.kind)).map(e=>e.id));
  for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.action==='create'&&r.decision==='deny')nwLandFail('creation scope permission unresolved','AUTHORITY_RESTRICTION');}
  for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId)&&l.aspect==='existence')nwLandFail('protected creation scope','AUTHORITY_RESTRICTION');}
 }
 if(split&&incident.some(r=>r.kind!=='admin-owner'||r.sourceId!==target.id))nwLandFail('unsupported subdivision relationship','UNSUPPORTED_CAPABILITY');
 return incident;
}
const NW_CONTAINER_OPERATIONS=['container-create','container-reshape','container-retire','building-create'];
function nwLandIsCreation(i){return i.operation==='container-create'||i.operation==='building-create';}
function nwLandCreationKey(i){return i.operation==='building-create'?'building':'container';}
function nwLandNewArea(i,id){
 if(i.operation!=='building-create')return {id,kind:i.containerKind,origin:'authored',geometry:nwLandGeometry(i),payload:i.containerKind==='waterBody'?{waterKind:i.waterKind,name:i.name}:i.containerKind==='region'?{role:'conceptual'}:{}};
 const b=nwLandBounds(i),w=b.maxX-b.minX,h=b.maxY-b.minY;
 return {id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}],holes:[]}],transform:nwBuildingPlacementPose(b,i.angleDegrees??0)},payload:{functionalClass:i.frontage?'access-required':'decorative',height:i.height,ports:i.frontage?[{key:'entry',point:nwConstructionPort(i.frontage,w,h),role:'entrance'}]:[]}};
}
const NW_CONSTRUCTION_FACES=Object.freeze(['south','east','north','west']);
function nwConstructionPort(side,w,h){
 const point={south:{x:w/2,y:0},east:{x:w,y:h/2},north:{x:w/2,y:h},west:{x:0,y:h/2}}[side];
 if(!NW_CONSTRUCTION_FACES.includes(side))nwLandFail('unresolved construction frontage','INTERNAL_VERIFICATION_DEFECT');
 return point;
}
export function nwIsFunctionalConstruction(i,base=null,m=null){return i.operation==='building-create'&&Object.hasOwn(i,'frontage')||i.operation==='asset-instantiate'&&!!base?.world.entities.some(e=>{m?.spend();return e.id===i.definitionId&&e.kind==='assetDefinition'&&e.payload.assetKind==='functional-building';});}
function nwLandContainerIntent(q){
 const op=q.operation,create=op==='container-create',retire=op==='container-retire';
 if(op==='building-create'){
  nwLandFields(q,['operation','minX','minY','maxX','maxY','height',...(Object.hasOwn(q,'frontage')?['frontage']:[]),...(Object.hasOwn(q,'angleDegrees')?['angleDegrees']:[])]);
  if(Object.hasOwn(q,'frontage')&&!['auto',...NW_CONSTRUCTION_FACES].includes(q.frontage))nwLandFail('invalid construction frontage');
  if(typeof q.height!=='number'||!Number.isFinite(q.height)||q.height<=0||q.height>NW_LIMITS.coordinate)nwLandFail('invalid building height');
  const angle=Object.hasOwn(q,'angleDegrees')?nwPlacementAngle(q.angleDegrees):0;
  if(angle===null)nwLandFail('initial orientation must be finite and within one revolution');
  return Object.freeze({operation:op,...nwLandBounds(q),height:q.height,...(Object.hasOwn(q,'frontage')?{frontage:q.frontage}:{}),...(angle!==0?{angleDegrees:angle}:{})});
 }
 const water=create&&Object.getOwnPropertyDescriptor(q,'containerKind')?.value==='waterBody';
 const keys=['operation',...(create?['containerKind']:['targetId']),...(water?['waterKind','name']:[]),...(!retire?(Object.hasOwn(q,'polygons')?['polygons']:['minX','minY','maxX','maxY']):[])];
 if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwLandFail('invalid container request fields');
 if(water&&(!['river','lake','ocean'].includes(q.waterKind)||typeof q.name!=='string'||!q.name.trim()||q.name.length>256))nwLandFail('water type and name required');
 if(create&&!['settlement','region','waterBody'].includes(q.containerKind)||!create&&(typeof q.targetId!=='string'||!q.targetId))nwLandFail('invalid container target or kind');
 return Object.freeze({operation:op,...(create?{containerKind:q.containerKind,...(water?{waterKind:q.waterKind,name:q.name}:{})}:{targetId:q.targetId}),...(!retire?nwLandShape(q):{})});
}
function nwLandContainerScope(w,i,m){
 if(nwLandIsCreation(i)){nwLandScope(w,null,false,m);return {target:null,incident:[]};}
 let target=null;const records=new Map(),scopes=new Set();
 for(const e of w.entities){m.spend();records.set(e.id,e);if(['settlement','region','waterBody'].includes(e.kind))scopes.add(e.id);if(e.id===i.targetId)target=e;}
 if(!target||!scopes.has(target.id))nwLandFail('select a settlement or region');
 const authority=nwCreateAuthority(w,m),retire=i.operation==='container-retire',incident=[];
 nwRequireAuthority(authority,{id:target.id,actor:'manual',action:retire?'retire':'reshape'});
 if(!retire)return {target,incident};
 for(const r of w.relations){m.spend();if(r.sourceId!==target.id&&r.targetId!==target.id)continue;
  if(!['admin-owner','member-of'].includes(r.kind))nwLandFail('unsupported container dependency','UNSUPPORTED_CAPABILITY');
  const other=r.sourceId===target.id?r.targetId:r.sourceId;
  if(!records.has(other))nwLandFail('missing administrative endpoint','INTERNAL_VERIFICATION_DEFECT');
  nwRequireAuthority(authority,{id:r.id,actor:'manual',action:'detach'},{guard:true});
  nwRequireAuthority(authority,{id:other,actor:'manual',action:'detach'},{guard:true});
  incident.push(r);
 }
 const removed=new Set([target.id,...incident.map(r=>r.id)]),incoming=incident.some(r=>r.targetId===target.id);
 // Scope-policy-bearing graphs need explicit reconciliation before detachment.
 for(const row of [...w.policies.rules,...w.policies.locks]){m.spend();if(removed.has(row.targetId)||!i.policyLineage&&incoming&&scopes.has(row.targetId))nwLandFail('container policy reconciliation required','AUTHORITY_RESTRICTION',{affectedRecordIds:[row.targetId]});}
 return {target,incident};
}
function nwLandContainerReserve(base,i,m){
 nwLandContainerScope(base.world,i,m);
 return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,nwLandIsCreation(i)?[nwLandCreationKey(i)]:[],m);
}
function nwLandContainerBuild(base,i,res,m,complete=true){
 const w=base.world,{target,incident}=nwLandContainerScope(w,i,m),create=nwLandIsCreation(i),retire=i.operation==='container-retire',effects=[],entities=[],relations=[],removed=new Set(incident.map(r=>r.id));
 const addition=create?nwLandNewArea(i,nwLandId(res,nwLandCreationKey(i))):null;
 const continuation=!create&&!retire?{...target,geometry:nwLandGeometry(i)}:null;
 if(continuation&&JSON.stringify(continuation.geometry)===JSON.stringify(target.geometry))nwLandFail('no actual reshape');
 for(const e of w.entities){m.spend();if(retire&&e.id===target.id)continue;entities.push(continuation&&e.id===target.id?continuation:e);}
 if(addition)entities.push(addition);
 for(const r of w.relations){m.spend();if(!removed.has(r.id))relations.push(r);else effects.push({id:r.id,kind:r.kind,action:'retire',actor:'manual'});}
 effects.push({id:(addition||target).id,kind:(addition||target).kind,action:create?'create':retire?'retire':'reshape',actor:'manual'});
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const project={...base,world:{...w,entities,relations,allocation:create?res.allocation:w.allocation}};
 if(complete&&retire&&target.kind==='waterBody'){
  const result=nwCompleteRetiredWater(base,{project,intent:i,effects,reservation:res},m);
  return {...result,evidence:nwValidateRelationships(result.project,m)};
 }
 return {project,intent:i,effects,...(complete?{evidence:nwValidateRelationships(project,m)}:{})};
}
export function nwStageBridgeWater(base,request,m){
 const i=nwNormalizeLandIntent(request,m);
 if(!['container-create','container-reshape'].includes(i.operation)||i.operation==='container-create'&&i.containerKind!=='waterBody'||i.operation==='container-reshape'&&!base.world.entities.some(e=>{m.spend();return e.id===i.targetId&&e.kind==='waterBody';}))nwLandFail('combined construction requires water create or reshape');
 const reservation=nwLandContainerReserve(base,i,m);return {...nwLandContainerBuild(base,i,reservation,m,false),reservation};
}
function nwLandContainerVerify(before,after,i,res,reported,m){
 const a=before.world,b=after.world,fail=s=>nwLandFail('container delta '+s,'INTERNAL_VERIFICATION_DEFECT');
 const eq=(x,y)=>{if(x===y)return true;const u=JSON.stringify(x),v=JSON.stringify(y);m.spend(1+Math.ceil((u.length+v.length)/32));return u===v;};
 const {target,incident}=nwLandContainerScope(a,i,m),create=nwLandIsCreation(i),retire=i.operation==='container-retire';
 const expected=nwLandContainerReserve(before,i,m),newId=nwLandId(expected,nwLandCreationKey(i));
 if(!eq(res,expected)||!eq(b.allocation,create?expected.allocation:a.allocation))fail('allocation differs');
 if(!eq({...before,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null}))fail('unrelated metadata changed');
 if(retire&&target.kind==='waterBody'){
  const root={...nwLandContainerBuild(before,i,expected,m,false),reservation:expected},actual=nwCompleteRetiredWater(before,root,m);
  if(!eq(actual.project,after)||!eq(actual.effects,reported))fail('water retirement or crossing companions differ');
  nwValidateRelationships(after,m);return actual.effects;
 }
 const old=new Map(),seen=new Set(),effects=[],removed=new Map(incident.map(r=>[r.id,r]));
 for(const e of a.entities){m.spend();old.set(e.id,e);}
 for(const e of b.entities){m.spend();if(seen.has(e.id))fail('duplicate entity');seen.add(e.id);const prior=old.get(e.id);
  if(prior){
   if(retire&&e.id===target.id)fail('retired container retained');
   if(!create&&!retire&&e.id===target.id){if(eq(e,prior)||!eq(e,{...prior,geometry:nwLandGeometry(i)}))fail('incorrect boundary');effects.push({id:e.id,kind:e.kind,action:'reshape',actor:'manual'});}
   else if(!eq(e,prior))fail('unrelated entity changed');
  }else{
   if(!create||e.id!==newId||!eq(e,nwLandNewArea(i,newId)))fail('unexpected new entity');
   effects.push({id:e.id,kind:e.kind,action:'create',actor:'manual'});
  }
 }
 for(const e of a.entities){m.spend();if(!seen.has(e.id)){if(!retire||e.id!==target.id)fail('missing preserved entity');effects.push({id:e.id,kind:e.kind,action:'retire',actor:'manual'});}}
 if(create&&!seen.has(newId))fail('missing new container');
 const priorRelations=new Map(a.relations.map(r=>[r.id,r])),seenRelations=new Set();
 for(const r of b.relations){m.spend();if(seenRelations.has(r.id)||removed.has(r.id)||!priorRelations.has(r.id)||!eq(r,priorRelations.get(r.id)))fail('unexpected relationship');seenRelations.add(r.id);}
 for(const r of a.relations){m.spend();if(!seenRelations.has(r.id)){if(!removed.has(r.id))fail('missing preserved relationship');effects.push({id:r.id,kind:r.kind,action:'retire',actor:'manual'});}}
 effects.sort((x,y)=>{m.spend();return x.id<y.id?-1:x.id>y.id?1:0;});
 if(!eq(effects,reported))fail('effect inventory differs');
 nwValidateRelationships(after,m);return effects;
}
const NW_ADMIN_OPERATIONS=['admin-attach','admin-detach','admin-reassign'];
function nwAdminIntent(q){
 const op=q.operation,keys=op==='admin-attach'?['operation','sourceId','targetId','relationKind']:op==='admin-detach'?['operation','relationId']:['operation','relationId','targetId'];
 if(Object.hasOwn(q,'preserveAuthority')){if(q.preserveAuthority!==true)nwLandFail('preserveAuthority must be true');keys.push('preserveAuthority');}
 const values=nwLandFields(q,keys);if(values.slice(1, q.preserveAuthority? -1:undefined).some(v=>typeof v!=='string'||!v||v.length>128))nwLandFail('invalid administrative request');
 if(op==='admin-attach'&&!['admin-owner','member-of'].includes(q.relationKind))nwLandFail('invalid administrative relation kind');
 return Object.freeze(Object.fromEntries(keys.map((k,i)=>[k,values[i]])));
}
// Scope edits deliberately refuse unresolved policy-bearing transfers. Existing
// direct policies on entities are retained; inherited scope changes must not
// remove or introduce any policy before the Royal Law reconciliation gate.
function nwAdminPlan(w,i,m,audit=false){
 const es=new Map(),parents=new Map();let old=null;
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 for(const r of w.relations){m.spend();if(r.id===i.relationId)old=r;}
 if(i.operation!=='admin-attach'&&(!old||!['admin-owner','member-of'].includes(old.kind)))nwLandFail('select an administrative relation');
 const kind=old?.kind||i.relationKind,source=old?.sourceId||i.sourceId,dest=i.operation==='admin-detach'?null:i.targetId;
 if(!es.has(source)||dest!==null&&(!['settlement','region'].includes(es.get(dest)?.kind)||source===dest)||old&&dest===old.targetId)nwLandFail('invalid administrative endpoints or unchanged link');
 const authority=nwCreateAuthority(w,m),guard=(id,action)=>audit?null:nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 guard(source,old?'detach':'connect');if(old){guard(old.id,dest?'rebind':'detach');guard(old.targetId,'detach');}if(dest){guard(source,'connect');guard(dest,'connect');}
 for(const r of w.relations){
  m.spend();if(!['admin-owner','member-of'].includes(r.kind))continue;
  if(r.id===old?.id)continue;
  if(dest&&r.sourceId===source&&r.kind===kind&&(kind==='admin-owner'||r.targetId===dest))nwLandFail('duplicate owner or membership','RELATIONSHIP_CONFLICT');
  const ps=parents.get(r.sourceId)||[];ps.push(r.targetId);parents.set(r.sourceId,ps);
 }
 const ancestors=starts=>{const seen=new Set(),todo=starts.filter(Boolean);while(todo.length){m.spend();const id=todo.pop();if(seen.has(id))continue;seen.add(id);for(const p of parents.get(id)||[]){m.spend();todo.push(p);}}return seen;};
 if(dest&&ancestors([dest]).has(source))nwLandFail('administrative relationship cycle','RELATIONSHIP_CONFLICT');
 const scopes=ancestors([source,old?.targetId,dest]);if(old)scopes.add(old.id);
 // A scope's other policies can affect descendants, even if the link itself
 // is allowed. Refuse this bounded initial capability instead of guessing.
 for(const row of [...w.policies.rules,...w.policies.locks]){m.spend();if(!audit&&!i.preserveAuthority&&scopes.has(row.targetId))nwLandFail('administrative policy reconciliation required','AUTHORITY_RESTRICTION',{affectedRecordIds:[row.targetId]});}
 return {old,kind,source,dest};
}
function nwAdminReserve(base,i,m){
 const p=nwAdminPlan(base.world,i,m);
 return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,p.old?[]:['admin-link'],m);
}
function nwAdminEffect(p,res){
 const id=p.old?.id||nwLandId(res,'admin-link');
 return {id,kind:p.kind,action:p.old?(p.dest?'rebind':'retire'):'create',actor:'manual'};
}
function nwAdminBuild(base,i,res,m,audit=false){
 const w=base.world,p=nwAdminPlan(w,i,m,audit),effect=nwAdminEffect(p,res),relations=[];
 for(const r of w.relations){m.spend();if(r.id!==p.old?.id)relations.push(r);else if(p.dest)relations.push({...r,targetId:p.dest});}
 if(!p.old)relations.push({id:effect.id,kind:p.kind,sourceId:p.source,targetId:p.dest,payload:p.kind==='member-of'?{role:'member'}:{}});
 const project={...base,world:{...w,relations,allocation:p.old?w.allocation:res.allocation}};
 const authorityImpact=i.preserveAuthority||audit?nwAuthorityImpact(base,project,m):null;
 if(!audit&&authorityImpact&&!authorityImpact.authorityPreserved)nwLandFail('administrative transfer changes effective permissions','AUTHORITY_RESTRICTION',{affectedRecordIds:authorityImpact.records.filter(r=>r.changes.length).map(r=>r.id)});
 return {project,intent:i,effects:[effect],...(authorityImpact?{authorityImpact}:{}),evidence:nwValidateRelationships(project,m)};
}
function nwAdminVerify(before,after,i,res,reported,m){
 const a=before.world,b=after.world,p=nwAdminPlan(a,i,m),expected=nwAdminReserve(before,i,m);
 const fail=s=>nwLandFail('administrative delta '+s,'INTERNAL_VERIFICATION_DEFECT');
 const eq=(x,y)=>{if(x===y)return true;const u=JSON.stringify(x),v=JSON.stringify(y);m.spend(1+Math.ceil((u.length+v.length)/32));return u===v;};
 if(!eq(res,expected)||!eq(b.allocation,p.old?a.allocation:expected.allocation)||!eq({...before,world:null},{...after,world:null})||!eq({...a,relations:null,allocation:null},{...b,relations:null,allocation:null}))fail('allocation or unrelated records changed');
 const effect=nwAdminEffect(p,expected),prior=new Map(a.relations.map(r=>[r.id,r])),seen=new Set();
 for(const r of b.relations){m.spend();if(seen.has(r.id))fail('duplicate relation');seen.add(r.id);const old=prior.get(r.id);
  if(r.id===effect.id){
   if(p.old){if(!p.dest||!eq(r,{...p.old,targetId:p.dest}))fail('incorrect reassignment');}
   else if(!eq(r,{id:effect.id,kind:p.kind,sourceId:p.source,targetId:p.dest,payload:p.kind==='member-of'?{role:'member'}:{}}))fail('incorrect new link');
  }else if(!old||!eq(r,old))fail('unrelated relation changed');
 }
 for(const r of a.relations){m.spend();if(!seen.has(r.id)&&!(p.old?.id===r.id&&!p.dest))fail('missing relation');}
 if(Boolean(p.dest)!==seen.has(effect.id)||!eq(reported,[effect]))fail('effect inventory differs');
 if(i.preserveAuthority&&!nwAuthorityImpact(before,after,m).authorityPreserved)fail('effective permissions changed');
 nwValidateRelationships(after,m);return [effect];
}
const NW_LAND_PAIR_OPERATIONS=['land-merge','land-shared-edge'];
function nwLandPairIntent(q){
 const merge=q.operation==='land-merge',keys=['operation','targetId','otherId',...(!merge?['cut']:[])];
 const [operation,targetId,otherId,cut]=nwLandFields(q,keys);
 if([targetId,otherId].some(v=>typeof v!=='string'||!v||v.length>128)||targetId===otherId)nwLandFail('two distinct parcel IDs required');
 return Object.freeze({operation,targetId,otherId,...(!merge?{cut:nwLandNumber(cut)}:{})});
}
function nwLandPairPlan(w,i,m){
 const a=nwLandTarget(w,i.targetId,m),b=nwLandTarget(w,i.otherId,m),x=nwLandExistingRectangle(a),y=nwLandExistingRectangle(b),merge=i.operation==='land-merge';
 const vertical=x.minY===y.minY&&x.maxY===y.maxY&&(x.maxX===y.minX||y.maxX===x.minX),horizontal=x.minX===y.minX&&x.maxX===y.maxX&&(x.maxY===y.minY||y.maxY===x.minY);
 if(!vertical&&!horizontal)nwLandFail('parcels must share one complete rectangular edge','GEOMETRIC_CONFLICT',{affectedRecordIds:[a.id,b.id]});
 const lo=vertical?'minX':'minY',hi=vertical?'maxX':'maxY',aFirst=x[lo]<y[lo],oldCut=aFirst?x[hi]:y[hi],bounds={minX:Math.min(x.minX,y.minX),minY:Math.min(x.minY,y.minY),maxX:Math.max(x.maxX,y.maxX),maxY:Math.max(x.maxY,y.maxY)};
 const authority=nwCreateAuthority(w,m),guard=(id,action)=>nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 nwRequireAuthority(authority,{id:a.id,actor:'manual',action:'reshape'});
 nwRequireAuthority(authority,{id:b.id,actor:'manual',action:merge?'retire':'reshape'});
 const first=[],second=[];
 for(const r of w.relations){m.spend();if(![a.id,b.id].includes(r.sourceId)&&![a.id,b.id].includes(r.targetId))continue;
  if(!['admin-owner','member-of'].includes(r.kind)||![a.id,b.id].includes(r.sourceId))nwLandFail('unsupported parcel dependency','UNSUPPORTED_CAPABILITY');
  (r.sourceId===a.id?first:second).push(r);
  if(merge&&r.sourceId===b.id){guard(r.id,'detach');guard(r.targetId,'detach');}
 }
 if(merge){
  const key=r=>r.kind+'|'+r.targetId;
  const aKeys=new Set(first.map(key)),bKeys=new Set(second.map(key));
  if(aKeys.size!==bKeys.size||[...aKeys].some(k=>!bKeys.has(k)))nwLandFail('merge requires identical administrative associations','RELATIONSHIP_CONFLICT');
  const retired=new Set([b.id,...second.map(r=>r.id)]);
  for(const row of [...w.policies.rules,...w.policies.locks]){m.spend();if(!i.policyLineage&&retired.has(row.targetId))nwLandFail('merge requires explicit policy reconciliation','AUTHORITY_RESTRICTION',{affectedRecordIds:[row.targetId]});}
  return {a,b,merge,retired,ga:nwLandRectangle(bounds),gb:null,removed:second};
 }
 if(i.cut===oldCut||i.cut-bounds[lo]<0.01||bounds[hi]-i.cut<0.01)nwLandFail('shared edge must move strictly inside combined bounds','GEOMETRIC_CONFLICT');
 const lower=nwLandRectangle(nwLandBounds({...bounds,[hi]:i.cut})),upper=nwLandRectangle(nwLandBounds({...bounds,[lo]:i.cut}));
 return {a,b,merge,retired:new Set(),ga:aFirst?lower:upper,gb:aFirst?upper:lower,removed:[]};
}
function nwLandPairEffects(p,m){
 const effects=[{id:p.a.id,kind:'parcel',action:'reshape',actor:'manual'},{id:p.b.id,kind:'parcel',action:p.merge?'retire':'reshape',actor:'manual'},...p.removed.map(r=>({id:r.id,kind:r.kind,action:'retire',actor:'manual'}))];
 return effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
function nwLandPairReserve(base,i,m){nwLandPairPlan(base.world,i,m);return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,[],m);}
function nwLandPairBuild(base,i,res,m){
 const w=base.world,p=nwLandPairPlan(w,i,m),entities=[],relations=[];
 for(const e of w.entities){m.spend();if(!p.retired.has(e.id))entities.push(e.id===p.a.id?{...e,geometry:p.ga}:e.id===p.b.id?{...e,geometry:p.gb}:e);}
 for(const r of w.relations){m.spend();if(!p.retired.has(r.id))relations.push(r);}
 const project={...base,world:{...w,entities,relations}};
 return {project,intent:i,effects:nwLandPairEffects(p,m),evidence:i.policyLineage?null:nwValidateRelationships(project,m)};
}
function nwLandPairVerify(before,after,i,res,reported,m){
 const a=before.world,b=after.world,p=nwLandPairPlan(a,i,m),expected=nwLandPairReserve(before,i,m);
 const fail=s=>nwLandFail('parcel pair delta '+s,'INTERNAL_VERIFICATION_DEFECT');
 const eq=(x,y)=>{if(x===y)return true;const u=JSON.stringify(x),v=JSON.stringify(y);m.spend(1+Math.ceil((u.length+v.length)/32));return u===v;};
 if(!eq(res,expected)||!eq({...before,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))fail('unrelated metadata or allocation changed');
 const old=new Map(a.entities.map(e=>[e.id,e])),seen=new Set();
 for(const e of b.entities){m.spend();const prior=old.get(e.id);if(!prior||seen.has(e.id)||p.retired.has(e.id))fail('unexpected entity');seen.add(e.id);
  const expectedEntity=e.id===p.a.id?{...prior,geometry:p.ga}:e.id===p.b.id?{...prior,geometry:p.gb}:prior;
  if(!eq(e,expectedEntity))fail('incorrect entity geometry or unrelated change');
 }
 for(const e of a.entities){m.spend();if(!seen.has(e.id)&&!p.retired.has(e.id))fail('missing preserved entity');}
 const prior=new Map(a.relations.map(r=>[r.id,r])),seenRelations=new Set();
 for(const r of b.relations){m.spend();if(seenRelations.has(r.id)||p.retired.has(r.id)||!prior.has(r.id)||!eq(r,prior.get(r.id)))fail('unexpected relation');seenRelations.add(r.id);}
 for(const r of a.relations){m.spend();if(!seenRelations.has(r.id)&&!p.retired.has(r.id))fail('missing preserved relation');}
 const effects=nwLandPairEffects(p,m);if(!eq(effects,reported))fail('effect inventory differs');
 if(!i.policyLineage)nwValidateRelationships(after,m);return effects;
}
export function nwNormalizeLandIntent(q,m=nwCreateStructureMeter()){
 if(nwIsAssetIntent(q))return nwAssetIntent(q);
 if(nwIsBridgeIntent(q))return nwNormalizeBridgeIntent(q,m);
 if(q&&Object.hasOwn(q,'policyLineage')){
  const d=Object.getOwnPropertyDescriptor(q,'policyLineage');if(!d.enumerable||!Object.hasOwn(d,'value')||d.value!=='preserve'||!['split','land-merge','container-retire'].includes(q.operation))nwLandFail('unsupported policy lineage request');
  const copy={};for(const key of Reflect.ownKeys(q)){const value=Object.getOwnPropertyDescriptor(q,key);if(typeof key!=='string'||!value.enumerable||!Object.hasOwn(value,'value'))nwLandFail('invalid lineage descriptor');if(key!=='policyLineage')copy[key]=value.value;}
  return Object.freeze({...nwNormalizeLandIntent(copy),policyLineage:'preserve'});
 }

 if(q&&NW_LAND_PAIR_OPERATIONS.includes(q.operation))return nwLandPairIntent(q);
 if(q&&NW_ADMIN_OPERATIONS.includes(q.operation))return nwAdminIntent(q);
 if(q&&NW_CONTAINER_OPERATIONS.includes(q.operation))return nwLandContainerIntent(q);
 if(!q||!['create','reshape','split'].includes(q.operation))nwLandFail('unsupported land operation','UNSUPPORTED_CAPABILITY');
 const operation=q.operation,targetId=operation==='create'?null:q.targetId;
 if(operation!=='create'&&typeof targetId!=='string')nwLandFail('select an independent parcel');
 if(operation==='split'){
  if(!['x','y'].includes(q.axis))nwLandFail('invalid cut axis');
  return Object.freeze({operation,targetId,axis:q.axis,cut:nwLandNumber(q.cut)});
 }
 return Object.freeze({operation,targetId,...nwLandShape(q)});
}
// Reservation is computed only by the trusted host against its exact base.
export function nwReserveLand(base,intent,m){
 if(nwIsAssetIntent(intent))return nwAssetReserve(base,intent,m);
 if(nwIsBridgeIntent(intent))return nwReserveBridge(base,intent,m);
 if(NW_LAND_PAIR_OPERATIONS.includes(intent.operation))return nwLandPairReserve(base,intent,m);
 if(NW_ADMIN_OPERATIONS.includes(intent.operation))return nwAdminReserve(base,intent,m);
 if(NW_CONTAINER_OPERATIONS.includes(intent.operation))return nwLandContainerReserve(base,intent,m);
 const w=base.world,target=intent.operation==='create'?null:nwLandTarget(w,intent.targetId,m);
 const incident=nwLandScope(w,target,intent.operation==='split',m,intent.policyLineage==='preserve');
 const keys=intent.operation==='reshape'?[]:['parcel',...(intent.operation==='split'&&incident.length?['owner']:[])];
 const namespace=w.allocation.namespaces[0].namespace;
 return nwPlanAddresses(w.allocation,namespace,keys,m);
}
function nwLandId(reservation,key){return reservation.addresses.find(a=>a.key===key)?.id;}
function nwLandHalves(target,intent){
 const b=nwLandExistingRectangle(target),lo=intent.axis==='x'?'minX':'minY',hi=intent.axis==='x'?'maxX':'maxY';
 if(intent.cut-b[lo]<0.01||b[hi]-intent.cut<0.01)nwLandFail('cut must be strictly inside the parcel','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 return [nwLandRectangle({...b,[hi]:intent.cut}),nwLandRectangle({...b,[lo]:intent.cut})];
}
function nwBuildLandCore(base,intent,reservation,m=nwCreateStructureMeter()){
 if(NW_LAND_PAIR_OPERATIONS.includes(intent.operation))return nwLandPairBuild(base,intent,reservation,m);
 if(NW_ADMIN_OPERATIONS.includes(intent.operation))return nwAdminBuild(base,intent,reservation,m);
 if(NW_CONTAINER_OPERATIONS.includes(intent.operation))return nwLandContainerBuild(base,intent,reservation,m);
 const w=base.world,target=intent.operation==='create'?null:nwLandTarget(w,intent.targetId,m);
 const incident=nwLandScope(w,target,intent.operation==='split',m,intent.policyLineage==='preserve'),effects=[],entities=[],relations=[...w.relations];
 let continuation=null,addition=null;
 if(intent.operation==='reshape')continuation={...target,geometry:nwLandGeometry(intent)};
 if(intent.operation==='create')addition={id:nwLandId(reservation,'parcel'),kind:'parcel',origin:'authored',geometry:nwLandGeometry(intent),payload:{role:'independent'}};
 if(intent.operation==='split'){
  const [first,second]=nwLandHalves(target,intent);
  continuation={...target,geometry:first};addition={...target,id:nwLandId(reservation,'parcel'),origin:'authored',geometry:second};
  if(incident.length){const owner={...incident[0],id:nwLandId(reservation,'owner'),sourceId:addition.id};relations.push(owner);effects.push({id:owner.id,kind:owner.kind,action:'create'});}
 }
 if(continuation&&JSON.stringify(continuation.geometry)===JSON.stringify(target.geometry))nwLandFail('no actual reshape');
 for(const e of w.entities){m.spend();entities.push(continuation&&e.id===target.id?continuation:e);}
 if(continuation)effects.push({id:target.id,kind:'parcel',action:'reshape'});
 if(addition){entities.push(addition);effects.push({id:addition.id,kind:'parcel',action:'create'});}
 const project={...base,world:{...w,allocation:intent.operation==='reshape'?w.allocation:reservation.allocation,entities,relations}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:effects.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),evidence};
}
// Independently inspect the actual delta and intent, not the proposal write list.
function nwVerifyLandDeltaCore(before,after,intent,reservation,reported,m=nwCreateStructureMeter()){
 if(NW_LAND_PAIR_OPERATIONS.includes(intent.operation))return nwLandPairVerify(before,after,intent,reservation,reported,m);
 if(NW_ADMIN_OPERATIONS.includes(intent.operation))return nwAdminVerify(before,after,intent,reservation,reported,m);
 if(NW_CONTAINER_OPERATIONS.includes(intent.operation))return nwLandContainerVerify(before,after,intent,reservation,reported,m);
 const a=before.world,b=after.world;
 const eq=(x,y)=>{if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil((s.length+t.length)/32));return s===t;};
 const fail=s=>nwLandFail('delta '+s,'INTERNAL_VERIFICATION_DEFECT');
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem||!eq(a.policies,b.policies))fail('world metadata or policy changed');
 const target=intent.operation==='create'?null:nwLandTarget(a,intent.targetId,m),incident=nwLandScope(a,target,intent.operation==='split',m,intent.policyLineage==='preserve');
 const expectedReservation=nwReserveLand(before,intent,m);
 if(!eq(expectedReservation,reservation)||!eq(b.allocation,intent.operation==='reshape'?a.allocation:expectedReservation.allocation))fail('allocation mismatch');
 const newId=nwLandId(reservation,'parcel'),ownerId=nwLandId(reservation,'owner');
 const old=new Map(a.entities.map(e=>[e.id,e])),seen=new Set(),effects=[];
 let first=null,second=null;
 if(intent.operation==='reshape'||intent.operation==='create')first=nwLandGeometry(intent);
 if(intent.operation==='split'){
  // Independently reconstruct the two expected rectangular extents.
  const bounds=nwLandExistingRectangle(target),k=intent.axis;
  if(k==='x'){first=nwLandRectangle({...bounds,maxX:intent.cut});second=nwLandRectangle({...bounds,minX:intent.cut});}
  else{first=nwLandRectangle({...bounds,maxY:intent.cut});second=nwLandRectangle({...bounds,minY:intent.cut});}
  nwLandBounds(k==='x'?{...bounds,maxX:intent.cut}:{...bounds,maxY:intent.cut});
  nwLandBounds(k==='x'?{...bounds,minX:intent.cut}:{...bounds,minY:intent.cut});
 }
 for(const e of b.entities){
  m.spend();if(seen.has(e.id))fail('duplicate entity');seen.add(e.id);const p=old.get(e.id);
  if(p){if(target&&e.id===target.id){if(eq(e,p)||!eq(e,{...p,geometry:first}))fail('incorrect continuation');effects.push({id:e.id,kind:'parcel',action:'reshape'});}else if(!eq(e,p))fail('unrelated entity changed');}
  else{if(!newId||e.id!==newId||!eq(e,{id:newId,kind:'parcel',origin:'authored',geometry:intent.operation==='split'?second:first,payload:{role:'independent'}}))fail('unexpected new parcel');effects.push({id:e.id,kind:'parcel',action:'create'});}
 }
 if(a.entities.some(e=>!seen.has(e.id))||newId&&!seen.has(newId))fail('missing entity');
 const prior=new Map(a.relations.map(r=>[r.id,r])),seenRelations=new Set();
 for(const r of b.relations){m.spend();if(seenRelations.has(r.id))fail('duplicate relation');seenRelations.add(r.id);const p=prior.get(r.id);if(p){if(!eq(r,p))fail('unrelated relation changed');}else{if(!ownerId||r.id!==ownerId||incident.length!==1||!eq(r,{...incident[0],id:ownerId,sourceId:newId}))fail('unexpected new relation');effects.push({id:r.id,kind:r.kind,action:'create'});}}
 if(a.relations.some(r=>!seenRelations.has(r.id))||ownerId&&!seenRelations.has(ownerId))fail('missing relation');
 effects.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);
 if(!eq(effects,reported))fail('effect inventory differs');
 return effects;
}

// RL-A3: compose existing detached creation and reconnect. The intermediate
// disconnected building is never an accepted revision. All four new IDs
// belong to the same reviewed transaction, under the original work meter.
function nwConstructionStage(base,i,face,res,m){
 if(i.operation==='asset-instantiate'){if(face!=='asset')nwLandFail('invalid stamp construction plan','INTERNAL_VERIFICATION_DEFECT');const stage=nwAssetBuild(base,i,res,m,false);return {resolved:i,stage,accessIntent:{operation:'access-reconnect',targetId:nwLandId(res,'asset')}};}
 if(!NW_CONSTRUCTION_FACES.includes(face)||i.frontage!=='auto'&&i.frontage!==face)nwLandFail('invalid reviewed construction frontage','INTERNAL_VERIFICATION_DEFECT');
 const resolved={...i,frontage:face},stage=nwLandContainerBuild(base,resolved,res,m);
 return {resolved,stage,accessIntent:{operation:'access-reconnect',targetId:nwLandId(res,'building')}};
}
function nwConstructionEffects(creation,connection,id,m){
 const effects=[...creation,...connection.filter(e=>{m.spend();return e.id!==id;})];
 return effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
export function nwChooseFunctionalConstruction(base,i,m){
 if(i.operation==='asset-instantiate'){const res=nwAssetReserve(base,i,m),{stage,accessIntent}=nwConstructionStage(base,i,'asset',res,m),chosen=nwChooseAccessService(stage.project,accessIntent,m);return {plan:{land:res,face:'asset',access:chosen.plan},proposal:{...chosen.proposal,intent:i,effects:nwConstructionEffects(stage.effects,chosen.proposal.effects,accessIntent.targetId,m)}};}
 const res=nwLandContainerReserve(base,i,m),es=new Map();
 for(const entity of base.world.entities){m.spend();es.set(entity.id,entity);}
 const b=nwLandBounds(i),w=b.maxX-b.minX,h=b.maxY-b.minY,pose=nwBuildingPlacementPose(b,i.angleDegrees??0);
 const faces=(i.frontage==='auto'?NW_CONSTRUCTION_FACES:[i.frontage]).map((face,index)=>{
  const p=nwConstructionPort(face,w,h),rows=nwAccessProviderRows(es,nwPosePoint(p,pose),m);
  return {face,index,proximity:rows[0]?.proximity??Infinity};
 }).sort((a,b)=>{m.spend();return a.proximity-b.proximity||a.index-b.index;});
 let last=null;
 for(const {face} of faces){
  m.spend();const {stage,accessIntent}=nwConstructionStage(base,i,face,res,m);
  try{
   const chosen=nwChooseAccessService(stage.project,accessIntent,m);
   return {plan:{land:res,face,access:chosen.plan},proposal:{...chosen.proposal,intent:i,effects:nwConstructionEffects(stage.effects,chosen.proposal.effects,accessIntent.targetId,m)}};
  }catch(error){
   if(!nwIsEngineRefusal(error,'access-service','access','geometry','relationships'))throw error;
   last=error;
  }
 }
 if(last)throw last;
 nwLandFail('no eligible road access for functional construction','CANDIDATE_UNAVAILABLE');
}
export function nwBuildFunctionalConstruction(base,i,plan,m){
 const {stage,accessIntent}=nwConstructionStage(base,i,plan.face,plan.land,m),connection=nwBuildAccessService(stage.project,accessIntent,plan.access,m);
 return {...connection,intent:i,effects:nwConstructionEffects(stage.effects,connection.effects,accessIntent.targetId,m)};
}
export function nwVerifyFunctionalConstruction(base,after,i,plan,reported,m){
 if(!plan||Object.keys(plan).sort().join(',')!=='access,face,land')nwLandFail('invalid construction plan','INTERNAL_VERIFICATION_DEFECT');
 const {resolved,stage,accessIntent}=nwConstructionStage(base,i,plan.face,plan.land,m);
 const creation=i.operation==='asset-instantiate'?nwAssetVerifyDelta(base,stage.project,resolved,plan.land,stage.effects,m):nwLandContainerVerify(base,stage.project,resolved,plan.land,stage.effects,m);
 const id=accessIntent.targetId;
 const serviceEffects=[{id,kind:'building',action:'connect',actor:'manual'},...reported.filter(e=>{m.spend();return e.id!==id;})].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const connection=nwVerifyAccessServiceDelta(stage.project,after,accessIntent,plan.access,serviceEffects,m);
 const expected=nwConstructionEffects(creation,connection,id,m);
 const a=JSON.stringify(expected),b=JSON.stringify(reported);m.spend(1+Math.ceil((a.length+b.length)/32));
 if(a!==b)nwLandFail('construction effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 return expected;
}

// RW-1B: read-only before/after scope report, including transfers that cannot
// commit. The report is not a permission grant and never creates a review.
export function nwAdministrativeImpact(base,request,m=nwCreateStructureMeter()){
 const i=nwNormalizeLandIntent(request);if(!NW_ADMIN_OPERATIONS.includes(i.operation))nwLandFail('administrative request required');
 const intent={...i,preserveAuthority:true},p=nwAdminPlan(base.world,intent,m,true),res=nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,p.old?[]:['admin-link'],m);
 return nwAdminBuild(base,intent,res,m,true).authorityImpact;
}
function nwPolicyLineage(base,i,res,m){
 const w=base.world,mappings=[];
 if(i.operation==='split'){
  mappings.push({from:i.targetId,to:nwLandId(res,'parcel')});
  for(const r of w.relations){m.spend();if(r.sourceId===i.targetId&&r.kind==='admin-owner')mappings.push({from:r.id,to:nwLandId(res,'owner')});}
 }else if(i.operation==='land-merge'){
  mappings.push({from:i.otherId,to:i.targetId});
  for(const r of w.relations){m.spend();if(r.sourceId===i.otherId){const match=w.relations.find(a=>{m.spend();return a.sourceId===i.targetId&&a.kind===r.kind&&a.targetId===r.targetId;});if(match)mappings.push({from:r.id,to:match.id});}}
 }
 const map=new Map(mappings.map(x=>[x.from,x.to])),rules=[],transfers=[],keys=new Map(),key=r=>r.targetId+'|'+r.actor+'|'+r.action;
 for(const r of w.policies.rules){m.spend();if(i.operation==='land-merge'&&map.has(r.targetId))continue;rules.push(r);keys.set(key(r),r);}
 for(const r of w.policies.rules){m.spend();if(!map.has(r.targetId))continue;const to=map.get(r.targetId),next={...r,targetId:to},old=keys.get(key(next));if(old&&old.decision!==next.decision)nwLandFail('conflicting direct rules require explicit owner resolution','AUTHORITY_RESTRICTION',{affectedRecordIds:[r.targetId,to]});if(!old){rules.push(next);keys.set(key(next),next);}transfers.push({from:r.targetId,to,actor:r.actor,action:r.action,decision:r.decision});}
 for(const l of w.policies.locks){m.spend();if(map.has(l.targetId))nwLandFail('remove a hard lock explicitly before lifecycle editing','AUTHORITY_RESTRICTION',{affectedRecordIds:[l.targetId]});}
 return {policies:{...w.policies,rules},transfers};
}
export function nwBuildLand(base,i,res,m=nwCreateStructureMeter()){
 if(nwIsAssetIntent(i))return nwAssetBuild(base,i,res,m);
 if(nwIsBridgeIntent(i))return nwBuildBridge(base,i,res,m);
 const result=nwBuildLandCore(base,i,res,m);if(!i.policyLineage)return result;
 const lineage=nwPolicyLineage(base,i,res,m),project={...result.project,world:{...result.project.world,policies:lineage.policies}};
 if(!nwAuthorityImpact(base,project,m).authorityPreserved)nwLandFail('lifecycle changes surviving effective permissions','AUTHORITY_RESTRICTION');
 nwValidateRelationships(project,m);return {...result,project,policyTransfers:lineage.transfers};
}
export function nwVerifyLandDelta(before,after,i,res,reported,m=nwCreateStructureMeter()){
 if(nwIsAssetIntent(i))return nwAssetVerify(before,after,i,res,reported,m);
 if(nwIsBridgeIntent(i))return nwVerifyBridgeDelta(before,after,i,res,reported,m);
 if(!i.policyLineage)return nwVerifyLandDeltaCore(before,after,i,res,reported,m);
 const neutral={...after,world:{...after.world,policies:before.world.policies}};
 // The core independently checks every geometry, record, relationship and ID.
 // For merge, removed-rule rows cannot remain in the validation-only view.
 const verified=nwVerifyLandDeltaCore(before,neutral,i,res,reported,m),lineage=nwPolicyLineage(before,i,res,m);
 const x=JSON.stringify(lineage.policies),y=JSON.stringify(after.world.policies);m.spend(1+Math.ceil((x.length+y.length)/32));if(x!==y)nwLandFail('lineage policy delta differs','INTERNAL_VERIFICATION_DEFECT');
 if(!nwAuthorityImpact(before,after,m).authorityPreserved)nwLandFail('lineage changes surviving permissions','INTERNAL_VERIFICATION_DEFECT');nwValidateRelationships(after,m);return verified;
}

// RA-01: immutable decorative definitions use the ordinary detached land
// transaction, allocator, original authority, replay and independent admission.
export function nwIsAssetIntent(q){return ['asset-import','asset-capture','asset-functionalize','asset-instantiate','asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','building-height','building-image-attach','building-image-remove','building-image-create','building-image-align','image-resource-retire'].includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value);}
function nwAssetIntent(q){
 const op=Object.getOwnPropertyDescriptor(q??{},'operation')?.value,capture=op==='asset-capture';
 if(op==='building-image-align'){nwLandFields(q,['operation','targetId','placement']);if(typeof q.targetId!=='string'||!q.targetId||q.targetId.length>128)nwLandFail('select an image building');return Object.freeze({operation:op,targetId:q.targetId,placement:nwImagePlacementIntent(q.placement)});}
 if(['building-image-attach','building-image-create','building-image-remove'].includes(op)){
  const create=op==='building-image-create',remove=op==='building-image-remove';nwLandFields(q,['operation',...(create?['polygons','height']:['targetId']),...(remove?[]:['imagery']),...(!remove&&Object.hasOwn(q,'placement')?['placement']:[])]);
  if(!create&&(typeof q.targetId!=='string'||!q.targetId||q.targetId.length>128))nwLandFail('select a building');
  let imagery;if(!remove){const [format,width,height,rgba]=nwLandFields(q.imagery,['format','width','height','rgba']);if(format!=='rgba8'||![width,height].every(n=>Number.isSafeInteger(n)&&n>0&&n<=NW_IMAGE_LIMITS.dimension)||width*height>NW_IMAGE_LIMITS.pixels)nwLandFail('image dimensions or pixel format unsupported','RESOURCE_EXHAUSTED');imagery=Object.freeze({format,width,height,rgba:nwLandArray(rgba,1,Math.ceil(NW_IMAGE_LIMITS.pixels*4/(NW_IMAGE_LIMITS.chunk/4*3)),s=>{if(typeof s!=='string'||!s.length||s.length>NW_IMAGE_LIMITS.chunk)nwLandFail('invalid pixel chunk');return s;})});}
  if(create&&(!Number.isFinite(q.height)||q.height<=0||q.height>NW_LIMITS.coordinate))nwLandFail('invalid building height');
  return Object.freeze({operation:op,...(create?{polygons:nwLandPolygons(q.polygons),height:q.height}:{targetId:q.targetId}),...(imagery?{imagery}:{}),...(!remove&&Object.hasOwn(q,'placement')?{placement:nwImagePlacementIntent(q.placement)}:{})});
 }

 if(op==='asset-functionalize'){nwLandFields(q,['operation','definitionId','name','polygonIndex','edgeIndex','fraction']);if(typeof q.definitionId!=='string'||!q.definitionId||q.definitionId.length>128||typeof q.name!=='string'||!q.name.trim()||q.name.length>256)nwLandFail('choose a decorative stamp and a nonblank name (up to 256 characters)');if(!Number.isSafeInteger(q.polygonIndex)||q.polygonIndex<0||q.polygonIndex>=NW_LIMITS.polygons||!Number.isSafeInteger(q.edgeIndex)||q.edgeIndex<0||q.edgeIndex>=NW_LIMITS.vertices||!Number.isFinite(q.fraction)||q.fraction<=0||q.fraction>=1)nwLandFail('choose a point inside one exterior entrance edge');return Object.freeze({operation:op,definitionId:q.definitionId,name:q.name,polygonIndex:q.polygonIndex,edgeIndex:q.edgeIndex,fraction:q.fraction});}
 if(op==='asset-import'){nwLandFields(q,['operation','text']);if(typeof q.text!=='string'||!q.text.length||q.text.length>NW_ARCHIVE_LIMITS.bytes)nwLandFail('asset pack text exceeds the existing archive bound','RESOURCE_EXHAUSTED');return Object.freeze({operation:op,text:q.text});}
 if(['asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','building-height','image-resource-retire'].includes(op)){nwLandFields(q,['operation','targetId',...(op==='building-height'?['height']:op==='asset-rename'?['name']:[])]);if(typeof q.targetId!=='string'||!q.targetId||q.targetId.length>128)nwLandFail('select a stamp or building');if(op==='building-height'&&(!Number.isFinite(q.height)||q.height<=0||q.height>NW_LIMITS.coordinate))nwLandFail('height must be positive and within existing bounds');if(op==='asset-rename'&&(typeof q.name!=='string'||!q.name.trim()||q.name.length>256))nwLandFail('stamp name required (up to 256 characters)');return Object.freeze({operation:op,targetId:q.targetId,...(op==='building-height'?{height:q.height}:op==='asset-rename'?{name:q.name}:{})});}
 nwLandFields(q,capture?['operation','targetId','name']:['operation','definitionId','x','y','angleDegrees',...(Object.hasOwn(q,'scale')?['scale']:[]),...(Object.hasOwn(q,'frontage')?['frontage']:[])]);if(!capture&&Object.hasOwn(q,'scale')&&(!Number.isFinite(q.scale)||q.scale<=0||q.scale>NW_LIMITS.coordinate))nwLandFail('stamp scale must be positive and within existing coordinate bounds');
 const id=capture?q.targetId:q.definitionId;if(typeof id!=='string'||!id||id.length>128)nwLandFail('select a supported stamp source');
 if(capture){if(typeof q.name!=='string'||!q.name.trim()||q.name.length>256)nwLandFail('stamp name required (up to 256 characters)');return Object.freeze({operation:op,targetId:id,name:q.name});}
 let frontage;if(Object.hasOwn(q,'frontage')){nwLandFields(q.frontage,['polygonIndex','edgeIndex']);const {polygonIndex,edgeIndex}=q.frontage;if(!Number.isSafeInteger(polygonIndex)||polygonIndex<0||polygonIndex>=NW_LIMITS.polygons||!Number.isSafeInteger(edgeIndex)||edgeIndex<0||edgeIndex>=NW_LIMITS.vertices)nwLandFail('choose a supported exterior frontage wall');frontage=Object.freeze({polygonIndex:polygonIndex||0,edgeIndex:edgeIndex||0});}
 const angle=nwPlacementAngle(q.angleDegrees);if(angle===null)nwLandFail('stamp angle must be finite and within one revolution');
 return Object.freeze({operation:op,definitionId:id,x:nwLandNumber(q.x),y:nwLandNumber(q.y),angleDegrees:angle,...(Object.hasOwn(q,'scale')?{scale:q.scale}:{}),...(frontage?{frontage}:{})});
}
function nwAssetSource(base,i,m){
 let source=null;const id=i.operation==='asset-capture'?i.targetId:i.definitionId;
 for(const e of base.world.entities){m.spend();if(e.id===id)source=e;}
 if(i.operation==='asset-capture'?(source?.kind!=='building'||(source.payload.functionalClass==='decorative'?source.payload.ports.length:source.payload.functionalClass!=='access-required'||source.payload.ports.length!==1)):source?.kind!=='assetDefinition')nwLandFail('choose a supported building to capture or a stored stamp to place','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[id]});
 if(i.operation==='asset-capture'&&source.payload.imagery)nwRequireAuthority(nwCreateAuthority(base.world,m),{id:source.id,actor:'manual',action:'reshape'},{guard:true});
 if(i.operation==='asset-functionalize'&&source.payload.assetKind!=='decorative-building')nwLandFail('choose a decorative definition; functional stamps already have an entrance','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[source.id]});
 nwLandScope(base.world,null,false,m);
 nwRequireAuthority(nwCreateAuthority(base.world,m),{id,actor:'manual',action:'create'},{guard:true});return source;
}
function nwAssetLifecycle(i){return ['asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','building-height','building-image-attach','building-image-remove','building-image-align','image-resource-retire'].includes(i.operation);}
function nwAssetReserve(base,i,m){
 if(i.operation==='building-image-create'){nwLandScope(base.world,null,false,m);if(base.world.entities.length>=NW_LIMITS.entities)nwLandFail('entity capacity exceeded','RESOURCE_EXHAUSTED');return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,['asset'],m);}
 if(i.operation==='asset-import'){const pack=nwDecodeAssetPackText(i.text,m);nwLandScope(base.world,null,false,m);const images=pack.resources??[];if(pack.definitions.length+images.length>NW_LIMITS.entities-base.world.entities.length)nwLandFail('asset import exceeds existing entity capacity','RESOURCE_EXHAUSTED');const keys=pack.definitions.map((r,k)=>{m.spend();return pack.formatVersion===2?'definition:'+k:r.key;});for(let k=0;k<images.length;k++){m.spend();keys.push('resource:'+k);}return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,keys,m);}
 let source;if(nwAssetLifecycle(i))nwAssetLifecycleSource(base,i,m);else source=nwAssetSource(base,i,m);
 const keys=nwAssetLifecycle(i)?[]:i.operation==='asset-capture'&&source.payload.imagery?['asset','image']:['asset'];
 if(keys.length>NW_LIMITS.entities-base.world.entities.length)nwLandFail('stamp and image resource exceed existing entity capacity','RESOURCE_EXHAUSTED');
 return nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,keys,m);
}
function nwAssetBuild(base,i,res,m,validate=true){
 if(i.operation==='building-image-create'){nwLandScope(base.world,null,false,m);nwValidateImagery(i.imagery,m);const id=nwLandId(res,'asset');if(!id)nwLandFail('missing image building reservation','INTERNAL_VERIFICATION_DEFECT');const e={id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:i.polygons,transform:{x:0,y:0,z:0,rotation:0}},payload:{functionalClass:'decorative',height:i.height,ports:[],imagery:i.imagery,...(i.placement?{imagePlacement:i.placement}:{})}},project={...base,world:{...base.world,allocation:res.allocation,entities:[...base.world.entities,e]}},effects=[{id,kind:'building',action:'create',actor:'manual'}];return {project,intent:i,effects,evidence:validate?nwValidateRelationships(project,m):null};}
 if(i.operation==='asset-import')return nwAssetImportBuild(base,i,res,m,validate);
 if(nwAssetLifecycle(i))return nwAssetLifecycleBuild(base,i,m,validate);
 const source=nwAssetSource(base,i,m),capture=i.operation==='asset-capture',convert=i.operation==='asset-functionalize',definition=capture||convert,id=nwLandId(res,'asset');if(!id)nwLandFail('missing asset reservation','INTERNAL_VERIFICATION_DEFECT');
 // Walk/copy every template coordinate under the operation meter.
 const scale=i.operation==='asset-instantiate'?(i.scale??1):1;
 const polygons=source.geometry.polygons.map(p=>{m.spend();const ring=r=>r.map(v=>{m.spend();return {x:(v.x*scale)||0,y:(v.y*scale)||0};});return {outer:ring(p.outer),holes:p.holes.map(ring)};});
 const transform=definition?{x:0,y:0,z:0,rotation:0}:{x:i.x,y:i.y,z:0,rotation:(i.angleDegrees*Math.PI/180)||0};
 const functional=convert||(capture?source.payload.functionalClass==='access-required':source.payload.assetKind==='functional-building');let ports=convert?[]:functional?source.payload.ports.map(p=>{m.spend();return {key:p.key,point:{x:(p.point.x*scale)||0,y:(p.point.y*scale)||0},role:p.role};}):[];
 if(convert){m.spend();const ring=source.geometry.polygons[i.polygonIndex]?.outer,a=ring?.[i.edgeIndex],b=ring?.[(i.edgeIndex+1)%ring.length];if(!a||!b)nwLandFail('selected exterior edge no longer exists','INVALID_INPUT',{affectedRecordIds:[source.id]});ports=[{key:'entry',point:{x:(a.x+(b.x-a.x)*i.fraction)||0,y:(a.y+(b.y-a.y)*i.fraction)||0},role:'entrance'}];}
 if(i.frontage){if(!functional||definition)nwLandFail('frontage choice requires a functional stamp','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[source.id]});m.spend();const ring=polygons[i.frontage.polygonIndex]?.outer,a=ring?.[i.frontage.edgeIndex],b=ring?.[(i.frontage.edgeIndex+1)%ring.length];if(!a||!b)nwLandFail('selected frontage wall no longer exists','INVALID_INPUT',{affectedRecordIds:[source.id]});ports=[{...ports[0],point:{x:((a.x+b.x)/2)||0,y:((a.y+b.y)/2)||0}}];}
 const entity={id,kind:definition?'assetDefinition':'building',origin:'authored',geometry:{kind:'localArea',polygons,transform},payload:definition?{name:i.name,assetKind:functional?'functional-building':'decorative-building',height:source.payload.height,...(functional?{ports}:{})}:{functionalClass:functional?'access-required':'decorative',height:source.payload.height,ports,assetDefinitionId:source.id,...(scale!==1?{assetScale:scale}:{}),...(i.frontage?{assetFrontage:{...i.frontage}}:{})}};
 const image=nwResolveImagery(source,base.world.entities,m),effects=[];let resourceId=source.payload.imageResourceId,resource=null,converted=null;
 if(image){
  if(capture&&source.payload.imagery){resourceId=nwLandId(res,'image');if(!resourceId)nwLandFail('missing image resource reservation','INTERNAL_VERIFICATION_DEFECT');resource={id:resourceId,kind:'imageResource',origin:'authored',geometry:{kind:'resource'},payload:{imagery:image}};const {imagery,...payload}=source.payload;converted={...source,payload:{...payload,imageResourceId:resourceId}};effects.push({id:source.id,kind:'building',action:'reshape',actor:'manual'},{id:resourceId,kind:'imageResource',action:'create',actor:'manual'});}
  if(!resourceId)nwLandFail('illustrated stamp has no valid image resource','INTERNAL_VERIFICATION_DEFECT');
  const p=nwImagePlacement(source,m,image),factor=definition?1:scale;entity.payload={...entity.payload,imageResourceId:resourceId,imagePlacement:{...p,x:(p.x*factor)||0,y:(p.y*factor)||0,ux:(p.ux*factor)||0,uy:(p.uy*factor)||0,vx:(p.vx*factor)||0,vy:(p.vy*factor)||0}};
 }
 const entities=[];for(const e of base.world.entities){m.spend();entities.push(converted&&e.id===source.id?converted:e);}if(resource)entities.push(resource);entities.push(entity);effects.push({id,kind:entity.kind,action:'create',actor:'manual'});
 const project={...base,world:{...base.world,entities,allocation:res.allocation}};
 return {project,intent:i,effects,evidence:validate?nwValidateRelationships(project,m):null};
}
// Standalone asset edits always admit their actual final city. Atomic functional
// construction composes the exact creation delta with access verification below;
// its unadopted disconnected stage is never a separate admission target.
function nwAssetVerify(before,after,i,res,reported,m){const effects=nwAssetVerifyDelta(before,after,i,res,reported,m);nwValidateRelationships(after,m);return effects;}
function nwAssetVerifyDelta(before,after,i,res,reported,m){
 const expected=nwAssetReserve(before,i,m),eq=(a,b)=>{if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;};
 const fail=()=>nwLandFail('asset actual delta differs','INTERNAL_VERIFICATION_DEFECT');
 if(!eq(expected,res))fail();
 const actual=nwAssetBuild(before,i,expected,m,false),a=before.world,b=after.world;
 if(!eq({...before,world:null},{...after,world:null})||!eq({...a,entities:null,allocation:null},{...b,entities:null,allocation:null})||!eq(nwAssetLifecycle(i)?a.allocation:expected.allocation,b.allocation)||b.entities.length!==actual.project.world.entities.length)fail();
 for(let k=0;k<b.entities.length;k++){m.spend();if(!eq(actual.project.world.entities[k],b.entities[k]))fail();}
 if(!eq(actual.effects,reported))fail();
 return actual.effects;
}

function nwAssetLifecycleSource(base,i,m){
 let target=null;for(const e of base.world.entities){m.spend();if(e.id===i.targetId)target=e;}
 const resource=i.operation==='image-resource-retire',retire=resource||['asset-retire-definition','asset-remove-preserve'].includes(i.operation),definition=retire||i.operation==='asset-rename',detach=i.operation==='asset-detach';
 if(resource?target?.kind!=='imageResource':definition?target?.kind!=='assetDefinition':target?.kind!=='building'||!['decorative','access-required'].includes(target.payload.functionalClass))nwLandFail('select a supported stamp or building','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[i.targetId]});
 if(['building-image-remove','building-image-align'].includes(i.operation)&&!nwResolveImagery(target,base.world.entities,m))nwLandFail('this building has no image');
 if(resource){const owners=[];for(const e of base.world.entities){m.spend();if(e.payload.imageResourceId===target.id)owners.push(e.id);}if(owners.length)nwLandFail('artwork is still used by buildings or stamps','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,...owners].slice(0,32)});}
 if(detach&&!Object.hasOwn(target.payload,'assetDefinitionId'))nwLandFail('building is already independent');
 if(i.operation==='building-height'&&Object.hasOwn(target.payload,'assetDefinitionId'))nwLandFail('detach this stamped building before changing its height','UNSUPPORTED_CAPABILITY',{affectedRecordIds:[target.id]});
 nwRequireAuthority(nwCreateAuthority(base.world,m),{id:target.id,actor:'manual',action:retire?'retire':detach?'detach':'reshape'},{guard:true});
 if(retire){const users=[];for(const e of base.world.entities){m.spend();if(e.payload.assetDefinitionId===target.id)users.push(e.id);}if(users.length&&i.operation!=='asset-remove-preserve')nwLandFail('stamp is still used; detach or delete its copies first','RELATIONSHIP_CONFLICT',{affectedRecordIds:[target.id,...users]});if(i.operation==='asset-remove-preserve'){const authority=nwCreateAuthority(base.world,m);for(const id of users){m.spend();nwRequireAuthority(authority,{id,actor:'manual',action:'detach'},{guard:true});}}for(const row of [...base.world.policies.rules,...base.world.policies.locks]){m.spend();if(row.targetId===target.id)nwLandFail('resolve stamp policies before removing it','AUTHORITY_RESTRICTION',{affectedRecordIds:[target.id]});}}
 if(i.operation==='asset-rename'&&target.payload.name===i.name)nwLandFail('name is unchanged');
 if(i.operation==='building-height'&&target.payload.height===i.height)nwLandFail('height is unchanged');return target;
}
function nwAssetLifecycleBuild(base,i,m,validate){
 const target=nwAssetLifecycleSource(base,i,m),retire=['asset-retire-definition','asset-remove-preserve','image-resource-retire'].includes(i.operation);let next=null;
 if(!retire){const payload={...target.payload};if(i.operation==='asset-detach'){delete payload.assetDefinitionId;delete payload.assetScale;delete payload.assetFrontage;}else if(i.operation==='asset-rename')payload.name=i.name;else if(i.operation==='building-image-attach'){nwValidateImagery(i.imagery,m);delete payload.imageResourceId;payload.imagery=i.imagery;if(i.placement)payload.imagePlacement=i.placement;}else if(i.operation==='building-image-align')payload.imagePlacement=i.placement;else if(i.operation==='building-image-remove'){delete payload.imagery;delete payload.imageResourceId;delete payload.imagePlacement;}else payload.height=i.height;next={...target,payload};}
 const effects=[],entities=[];for(const e of base.world.entities){m.spend();if(e.id===target.id){if(next)entities.push(next);}else if(i.operation==='asset-remove-preserve'&&e.payload.assetDefinitionId===target.id){const payload={...e.payload};delete payload.assetDefinitionId;delete payload.assetScale;delete payload.assetFrontage;entities.push({...e,payload});effects.push({id:e.id,kind:e.kind,action:'detach',actor:'manual'});}else entities.push(e);}
 effects.push({id:target.id,kind:target.kind,action:retire?'retire':i.operation==='asset-detach'?'detach':'reshape',actor:'manual'});
 const project={...base,world:{...base.world,entities}};return {project,intent:i,effects,evidence:validate?nwValidateRelationships(project,m):null};
}

function nwAssetImportBuild(base,i,res,m,validate){
 const pack=nwDecodeAssetPackText(i.text,m);nwLandScope(base.world,null,false,m);const addresses=new Map();for(const a of res.addresses){m.spend();addresses.set(a.key,a.id);}const entities=[],effects=[],imageIds=new Map();for(const e of base.world.entities){m.spend();entities.push(e);}
 for(const [k,row]of (pack.resources??[]).entries()){m.spend();const id=addresses.get('resource:'+k);if(!id)nwLandFail('missing imported image reservation','INTERNAL_VERIFICATION_DEFECT');imageIds.set(row.key,id);entities.push({id,kind:'imageResource',origin:'imported',geometry:{kind:'resource'},payload:{imagery:row.imagery}});effects.push({id,kind:'imageResource',action:'create',actor:'manual'});}
 for(const [k,r]of pack.definitions.entries()){m.spend();const id=addresses.get(pack.formatVersion===2?'definition:'+k:r.key);if(!id)nwLandFail('missing imported definition reservation','INTERNAL_VERIFICATION_DEFECT');const polygons=r.polygons.map(p=>{m.spend();const ring=a=>a.map(v=>{m.spend();return {x:v.x,y:v.y};});return {outer:ring(p.outer),holes:p.holes.map(ring)};});const imageResourceId=r.imageKey?imageIds.get(r.imageKey):null;if(r.imageKey&&!imageResourceId)nwLandFail('missing imported image identity','INTERNAL_VERIFICATION_DEFECT');entities.push({id,kind:'assetDefinition',origin:'imported',geometry:{kind:'localArea',polygons,transform:{x:0,y:0,z:0,rotation:0}},payload:{name:r.name,assetKind:r.assetKind,height:r.height,...(r.assetKind==='functional-building'?{ports:r.ports.map(p=>{m.spend();return {key:p.key,point:{x:p.point.x,y:p.point.y},role:p.role};})}:{}),...(imageResourceId?{imageResourceId,imagePlacement:{...r.imagePlacement}}:{})}});effects.push({id,kind:'assetDefinition',action:'create',actor:'manual'});}
 const project={...base,world:{...base.world,entities,allocation:res.allocation}};return {project,intent:i,effects,evidence:validate?nwValidateRelationships(project,m):null};
}

function nwImagePlacementIntent(q){
 const keys=['x','y','ux','uy','vx','vy','opacity','clip'],values=nwLandFields(q,keys),copy=Object.fromEntries(keys.map((k,i)=>[k,values[i]]));nwValidateImagePlacement(copy);return Object.freeze(copy);
}

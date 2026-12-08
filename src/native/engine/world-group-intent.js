import {nwBridgeJunctionFollowers} from './world-geometry.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// RE-7B: detached group intent and dependency inventory, not a candidate or receipt.
// Input base is an already validated native project. Never mutate or authorize it here.
import { NW_LIMITS,nwCreateStructureMeter } from './world-structure.js';
const NW_GROUP_KINDS=['parcel','building','road','junction','region','settlement'];
function nwGroupFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,'Native group: '+s,evidence);}
// Bottom-up merge passes have a fixed, bounded charge for a given count:
// one copied item per pass, at most one comparison per item. Precharge
// both before doing the pass, so input permutations cannot buy extra work.
export function nwGroupCanonicalSort(xs,key,m){
 let a=[];
 for(const x of xs){m.spend();a.push(x);}
 const n=a.length;
 if(n<2)return a;
 m.spend(n);let b=new Array(n);
 for(let width=1;width<n;width*=2){
  m.spend(2*n);
  for(let start=0;start<n;start+=2*width){
   const mid=Math.min(start+width,n),end=Math.min(start+2*width,n);
   let i=start,j=mid;
   for(let k=start;k<end;k++)b[k]=i<mid&&(j>=end||key(a[i])<=key(a[j]))?a[i++]:a[j++];
  }
  [a,b]=[b,a];
 }
 return a;
}
function nwGroupIds(xs,m){return Object.freeze(nwGroupCanonicalSort(xs,x=>x,m));}
function nwGroupRows(xs,m){return Object.freeze(nwGroupCanonicalSort(xs,x=>x.id,m).map(x=>{m.spend();return Object.freeze(x);}));}
export function nwNormalizeGroupIntent(q,m=nwCreateStructureMeter()){
 m.spend();
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwGroupFail('invalid intent');
 const keys=['operation','targetIds','dx','dy'],own=Reflect.ownKeys(q);
 if(own.some(k=>![...keys,'allowAccessLoss'].includes(k))||keys.some(k=>!own.includes(k))||own.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d||!Object.hasOwn(d,'value')||!d.enumerable;}))nwGroupFail('invalid intent fields');
 if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwGroupFail('invalid access loss permission');
 if(q.operation!=='group-translate'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwGroupFail('invalid or zero displacement (outside native translation envelope)');
 const ids=q.targetIds;
 if(!Array.isArray(ids)||Object.getPrototypeOf(ids)!==Array.prototype||ids.length<2||ids.length>NW_LIMITS.entities)nwGroupFail('require at least two distinct selected roots within entity limit');
 m.spend(ids.length);
 if(Reflect.ownKeys(ids).length!==ids.length+1)nwGroupFail('invalid target list');
 const seen=new Set();
 for(let i=0;i<ids.length;i++){
  m.spend();const d=Object.getOwnPropertyDescriptor(ids,String(i)),id=d?.value;
  if(!d||!d.enumerable||!Object.hasOwn(d,'value')||typeof id!=='string'||!id.length||id.length>51)nwGroupFail('invalid target ID');
  if(seen.has(id))nwGroupFail('duplicate selected root: '+id);
  seen.add(id);
 }
 return Object.freeze({operation:'group-translate',targetIds:nwGroupIds(seen,m),dx:q.dx||0,dy:q.dy||0,...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
}
// Mandatory effects retain the single-root authority vocabulary. Potential
// effects are dependency facts, not a claim of writes or permission. Resolve
// actual actions and unchanged relation guards on the original world later.
export function nwInventoryGroupTranslation(base,request,m=nwCreateStructureMeter()){
 const intent=nwNormalizeGroupIntent(request,m),w=base.world,es=new Map(),selected=new Set(intent.targetIds),junctions=new Set(),roads=new Map(),paths=new Set(),protectedIds=new Set(intent.targetIds),mandatory=new Map(),potential=new Map(),guards=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 function effect(map,id,kind,action){m.spend();map.set(id,{id,kind,action,actor:selected.has(id)?'manual':'automated'});}
 function junction(id){m.spend();if(es.get(id)?.kind!=='junction')nwGroupFail('invalid road endpoint: '+id,'INTERNAL_VERIFICATION_DEFECT');junctions.add(id);protectedIds.add(id);}
 for(const id of intent.targetIds){
  m.spend();const e=es.get(id);
  if(!e)nwGroupFail('unknown selected root: '+id);
  if(!NW_GROUP_KINDS.includes(e.kind))nwGroupFail('unsupported selected root: '+id,'UNSUPPORTED_CAPABILITY',{affectedRecordIds:[id]});
  effect(mandatory,id,e.kind,'translate');
  if(e.kind==='junction')junction(id);
  if(e.kind==='road'){junction(e.payload.startId);junction(e.payload.endId);}
 }
 const stubFollowers=nwBridgeJunctionFollowers(w,junctions,selected,m,es),followerRoads=new Set(stubFollowers.map(f=>f.roadId));for(const f of stubFollowers){m.spend();junction(f.junctionId);protectedIds.add(f.roadId);}
 for(const id of junctions)effect(mandatory,id,'junction','translate');
 for(const e of w.entities){
  m.spend();if(e.kind!=='road')continue;
  const startMoves=junctions.has(e.payload.startId),endMoves=junctions.has(e.payload.endId);
  if(!startMoves&&!endMoves)continue;
  const explicit=selected.has(e.id);
  // Even a co-moved unselected straight road retains conservative reshape
  // authority. Curved incident roads are inventoried, not approved.
  roads.set(e.id,{id:e.id,startId:e.payload.startId,endId:e.payload.endId,startMoves,endMoves,explicit,rigid:startMoves&&endMoves&&(explicit||!e.geometry.interior.length)});
  effect(mandatory,e.id,'road',explicit||followerRoads.has(e.id)?'translate':'reshape');
 }
 // Discover affected access paths by either endpoint, then collect both
 // terminal constraints from the same original snapshot. No spatial inference.
 const bindings=new Map(),connections=new Map();
 function append(map,id,r){m.spend();let xs=map.get(id);if(!xs){xs=[];map.set(id,xs);}xs.push(r);}
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding'){
   const provider=es.get(r.targetId);
   if(selected.has(r.sourceId)&&provider?.kind!=='accessPath')nwGroupFail('unsupported building provider: '+r.id,'UNSUPPORTED_CAPABILITY',{affectedRecordIds:[r.id]});
   if(provider?.kind==='accessPath'){
    append(bindings,r.targetId,r);
    if(selected.has(r.sourceId))paths.add(r.targetId);
   }
  }else if(r.kind==='connection'){
   append(connections,r.sourceId,r);
   if(roads.has(r.targetId))paths.add(r.sourceId);
  }
 }
 const access=[];
 for(const id of paths){
  m.spend();const path=es.get(id);
  if(path?.kind!=='accessPath')nwGroupFail('invalid affected access path: '+id,'INTERNAL_VERIFICATION_DEFECT');
  const bs=bindings.get(id)||[],cs=connections.get(id)||[];
  const entranceRows=[],terminalRows=[];
  let selectedConsumer=false;
  for(const r of bs){
   m.spend();const moves=selected.has(r.sourceId);selectedConsumer||=moves;
   entranceRows.push({id:r.id,buildingId:r.sourceId,end:r.payload.providerPort.end,entrance:Object.freeze({...r.payload.entrance}),moves});
   if(moves)protectedIds.add(r.id);
  }
  for(const r of cs){
   m.spend();const road=roads.get(r.targetId),port=r.payload.targetPort;
   terminalRows.push({id:r.id,roadId:r.targetId,end:r.payload.sourcePort.end,side:port.side,distance:port.distance,roadMotion:road?(road.rigid?'rigid':'reshape'):'stationary'});
   if(road)effect(potential,r.id,'connection','rebind');
   if(selectedConsumer)protectedIds.add(r.id);
  }
  if(selectedConsumer){protectedIds.add(id);effect(mandatory,id,'accessPath','reshape');}
  else effect(potential,id,'accessPath','reshape');
  access.push({id,entrances:nwGroupRows(entranceRows,m),terminals:nwGroupRows(terminalRows,m)});
 }
 // Include incident relationships even if their bytes do not change.
 // A potential rebind is still guarded if it is not an actual write later.
 for(const r of w.relations){
  m.spend();
  if(mandatory.has(r.sourceId)||mandatory.has(r.targetId)||potential.has(r.sourceId)||potential.has(r.targetId)){
   guards.set(r.id,{id:r.id,kind:r.kind,action:'rebind',actor:'automated',guard:true});
  }
 }
 return Object.freeze({intent,stubFollowers:Object.freeze(stubFollowers.map(Object.freeze)),movedJunctionIds:nwGroupIds(junctions,m),affectedRoads:nwGroupRows(roads.values(),m),affectedAccessPaths:nwGroupRows(access,m),protectedIds:nwGroupIds(protectedIds,m),mandatoryEffects:nwGroupRows(mandatory.values(),m),potentialEffects:nwGroupRows(potential.values(),m),relationGuards:nwGroupRows(guards.values(),m)});
}

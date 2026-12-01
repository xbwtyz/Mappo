import { NwDiagnosticError } from './world-diagnostic.js';
import { nwNormalizeRotationIntent,nwResolveRotationPivot,nwCreateRotation,nwRotatePoint,nwRotateOrientation } from './world-rotation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';

function nwRotationEditFail(message,code='INTERNAL_VERIFICATION_DEFECT',id){
 throw new NwDiagnosticError(code,'Native rotation edit: '+message,id?{affectedRecordIds:[id]}:{});
}
function nwRotationEditContext(base,request,m){
 const intent=nwNormalizeRotationIntent(request,m),selected=new Set(intent.targetIds),entities=new Map();
 for(const e of base.world.entities){m.spend();entities.set(e.id,e);}
 const endpoints=new Set();
 for(const id of intent.targetIds){
  m.spend();const target=entities.get(id);
  if(!target)nwRotationEditFail('unknown root','INVALID_INPUT',id);
  if(!['parcel','building','road','junction'].includes(target.kind))nwRotationEditFail('unsupported selected root','UNSUPPORTED_CAPABILITY',id);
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
 return {intent,selected,endpoints,rotation,rigidRoads,bindings,connections};
}
function nwRotatedRootGeometry(target,rotation,m){
 const g=target.geometry;
 if(target.kind==='road')return {...g,interior:g.interior.map(p=>nwRotatePoint(p,rotation,m))};
 if(target.kind==='building')return {...g,transform:{...nwRotatePoint(g.transform,rotation,m),rotation:nwRotateOrientation(g.transform.rotation,rotation,m)}};
 const ring=points=>points.map(p=>nwRotatePoint(p,rotation,m));
 return {...g,polygons:g.polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};})};
}
function nwRotationEditEqual(a,b,m){
 if(a===b)return true;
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
 if(!rigidRoads.has(cs[0].targetId)){
  const end=bs[0].payload.providerPort.end==='start'?0:points.length-1;
  points[end]=nwRotatePoint(points[end],rotation,m);
 }
 return {...entity.geometry,points};
}
function nwRotationEffect(old,next,context,m){
 const changed=!nwRotationEditEqual(old,next,m);
 const incident=old.kind==='road'&&(context.endpoints.has(old.payload.startId)||context.endpoints.has(old.payload.endId));
 if(!changed&&!incident)return null;
 return {id:old.id,kind:old.kind,action:context.selected.has(old.id)||context.endpoints.has(old.id)?'rotate':'reshape'};
}
export function nwBuildRotation(base,request,m){
 const context=nwRotationEditContext(base,request,m),effects=[];
 const entities=base.world.entities.map(old=>{
  m.spend();const geometry=nwRotationGeometry(old,context,m),next=geometry===old.geometry?old:{...old,geometry};
  const effect=nwRotationEffect(old,next,context,m);if(effect)effects.push(effect);return next;
 });
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 nwRotationAuthority(base,effects,context.selected,m);
 const project={...base,world:{...base.world,entities}};
 if(nwRotationEditEqual(project,base,m))nwRotationEditFail('no representable rotation','GEOMETRIC_CONFLICT');
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:context.intent,effects,evidence};
}
// Reconstruct the allowed geometry and actual effect inventory from the base.
// Candidate effect claims never grant writes to extra records or relationships.
export function nwVerifyRotationDelta(before,after,request,reported,m){
 const context=nwRotationEditContext(before,request,m),eq=(a,b)=>nwRotationEditEqual(a,b,m);
 if(!eq({...before,world:null},{...after,world:null})||!eq({...before.world,entities:null},{...after.world,entities:null}))nwRotationEditFail('world or relationship changes');
 if(before.world.entities.length!==after.world.entities.length)nwRotationEditFail('entity count changed');
 const effects=[];
 for(let index=0;index<before.world.entities.length;index++){
  m.spend();const old=before.world.entities[index],next=after.world.entities[index];
  const geometry=nwRotationGeometry(old,context,m);
  if(!eq({...old,geometry},next))nwRotationEditFail('unexpected record delta',undefined,old.id);
  const effect=nwRotationEffect(old,next,context,m);if(effect)effects.push(effect);
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(!effects.some(e=>context.selected.has(e.id))||!eq(effects,reported))nwRotationEditFail('actual effects differ');
 nwRotationAuthority(before,effects,context.selected,m);
 nwValidateRelationships(after,m);
 return effects;
}

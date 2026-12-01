import { NwDiagnosticError } from './world-diagnostic.js';
import { nwNormalizeRotationIntent,nwResolveRotationPivot,nwCreateRotation,nwRotatePoint,nwRotateOrientation } from './world-rotation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';

function nwRotationEditFail(message,code='INTERNAL_VERIFICATION_DEFECT',id){
 throw new NwDiagnosticError(code,'Native rotation edit: '+message,id?{affectedRecordIds:[id]}:{});
}
function nwRotationEditContext(base,request,m){
 const intent=nwNormalizeRotationIntent(request,m);
 if(intent.targetIds.length!==1)nwRotationEditFail('individual rotation requires one root','UNSUPPORTED_CAPABILITY');
 const target=base.world.entities.find(e=>{m.spend();return e.id===intent.targetIds[0];});
 if(!target)nwRotationEditFail('unknown root','INVALID_INPUT');
 if(!['parcel','building','road'].includes(target.kind))nwRotationEditFail('select a parcel, building or road','UNSUPPORTED_CAPABILITY',target.id);
 const pivot=nwResolveRotationPivot(base,intent,m),rotation=nwCreateRotation(intent,pivot,m);
 return {intent,target,rotation};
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
function nwRotationAuthority(base,effects,targetId,m){
 const authority=nwCreateAuthority(base.world,m),ids=new Set(effects.map(e=>e.id));
 for(const e of effects){m.spend();nwRequireAuthority(authority,{...e,actor:e.id===targetId?'manual':'automated'},{defaultAllowed:true});}
 for(const r of base.world.relations){
  m.spend();if(ids.has(r.sourceId)||ids.has(r.targetId))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
}
export function nwBuildRotation(base,request,m){
 const {intent,target,rotation}=nwRotationEditContext(base,request,m),changed=new Map();
 changed.set(target.id,{...target,geometry:nwRotatedRootGeometry(target,rotation,m)});
 const effects=[{id:target.id,kind:target.kind,action:'rotate'}];
 if(target.kind==='road'){
  const endpoints=new Set([target.payload.startId,target.payload.endId]);
  for(const e of base.world.entities){
   m.spend();
   if(endpoints.has(e.id)){
    changed.set(e.id,{...e,geometry:{...e.geometry,position:nwRotatePoint(e.geometry.position,rotation,m)}});
    effects.push({id:e.id,kind:e.kind,action:'rotate'});
   }else if(e.kind==='road'&&e.id!==target.id&&(endpoints.has(e.payload.startId)||endpoints.has(e.payload.endId))){
    effects.push({id:e.id,kind:e.kind,action:'reshape'});
   }
  }
 }
 if(target.kind==='building'){
  const entities=new Map(base.world.entities.map(e=>{m.spend();return [e.id,e];}));
  for(const r of base.world.relations){
   m.spend();if(r.kind!=='access-binding'||r.sourceId!==target.id)continue;
   const path=entities.get(r.targetId);
   if(path?.kind!=='accessPath'||changed.has(path.id))nwRotationEditFail('unsupported shared entrance route','CANDIDATE_UNSUPPORTED',r.id);
   const points=[...path.geometry.points],index=r.payload.providerPort.end==='start'?0:points.length-1;
   points[index]=nwRotatePoint(points[index],rotation,m);
   changed.set(path.id,{...path,geometry:{...path.geometry,points}});
   effects.push({id:path.id,kind:path.kind,action:'reshape'});
  }
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 nwRotationAuthority(base,effects,target.id,m);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return changed.get(e.id)||e;})}};
 if(nwRotationEditEqual(project,base,m))nwRotationEditFail('no representable rotation','GEOMETRIC_CONFLICT',target.id);
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects,evidence};
}
// Reconstruct the allowed geometry and actual effect inventory from the base.
// Candidate effect claims never grant writes to extra records or relationships.
export function nwVerifyRotationDelta(before,after,request,reported,m){
 const {target,rotation}=nwRotationEditContext(before,request,m),eq=(a,b)=>nwRotationEditEqual(a,b,m);
 if(!eq({...before,world:null},{...after,world:null})||!eq({...before.world,entities:null},{...after.world,entities:null}))nwRotationEditFail('world or relationship changes');
 if(before.world.entities.length!==after.world.entities.length)nwRotationEditFail('entity count changed');
 const bindings=new Map();
 for(const r of before.world.relations){
  m.spend();if(target.kind==='building'&&r.kind==='access-binding'&&r.sourceId===target.id){
   if(bindings.has(r.targetId))nwRotationEditFail('shared route');bindings.set(r.targetId,r);
  }
 }
 const endpoints=target.kind==='road'?new Set([target.payload.startId,target.payload.endId]):new Set();
 const effects=[];
 for(let index=0;index<before.world.entities.length;index++){
  m.spend();const old=before.world.entities[index],next=after.world.entities[index];let geometry=old.geometry;
  if(old.id===target.id)geometry=nwRotatedRootGeometry(old,rotation,m);
  else if(endpoints.has(old.id))geometry={...old.geometry,position:nwRotatePoint(old.geometry.position,rotation,m)};
  else if(bindings.has(old.id)){
   const binding=bindings.get(old.id),points=[...old.geometry.points],end=binding.payload.providerPort.end==='start'?0:points.length-1;
   points[end]=nwRotatePoint(points[end],rotation,m);geometry={...old.geometry,points};
  }
  if(!eq({...old,geometry},next))nwRotationEditFail('unexpected record delta',undefined,old.id);
  const incident=old.kind==='road'&&(endpoints.has(old.payload.startId)||endpoints.has(old.payload.endId));
  if(!eq(old,next)||incident)effects.push({id:old.id,kind:old.kind,action:old.id===target.id||endpoints.has(old.id)?'rotate':'reshape'});
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(!effects.some(e=>e.id===target.id)||!eq(effects,reported))nwRotationEditFail('actual effects differ');
 nwRotationAuthority(before,effects,target.id,m);
 nwValidateRelationships(after,m);
 return effects;
}

// NW-04 A: bounded explicit translations, no solver-selected writes.
// The host independently derives the exact reviewed result again at Apply.
import { nwCreateStructureMeter,NW_LIMITS } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
const NW_MOVE_MAX=100;
function nwMoveFail(message){throw Error('Native move: '+message);}
function nwMovePoint(p,dx,dy){return {...p,x:p.x+dx||0,y:p.y+dy||0};}
function nwMoveIntent(q){
 if(!q||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_MOVE_MAX||Math.abs(q.dy)>NW_MOVE_MAX||(!q.dx&&!q.dy))nwMoveFail('invalid or zero displacement (maximum 100 m per axis)');
 return Object.freeze({targetId:q.targetId,dx:q.dx||0,dy:q.dy||0});
}
function nwMoveSorted(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
function nwMovePolicy(w,effects,m){
 const targets=new Set(effects.map(e=>e.id));
 const scopes=new Set(w.entities.filter(e=>e.kind==='region'||e.kind==='settlement').map(e=>e.id));
 // Inherited authority is not mounted. Do not bypass an applicable unknown
 // scope by pretending that direct-target permission is the complete policy.
 for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId))nwMoveFail('scope policy requires later authority capability');}
 for(const l of w.policies.locks){m.spend();if(targets.has(l.targetId)||scopes.has(l.targetId))nwMoveFail('protected affected record: '+l.targetId);}
 for(const r of w.policies.rules){m.spend();if(targets.has(r.targetId)&&r.actor==='manual'&&r.decision==='deny')nwMoveFail('manual permission denied: '+r.targetId);}
 // Conservatively protect explicitly locked or denied incident relationship
 // semantics even if the persisted association itself need not change.
 for(const r of w.relations){
  m.spend();if(!targets.has(r.sourceId)&&!targets.has(r.targetId))continue;
  for(const l of w.policies.locks){m.spend();if(l.targetId===r.id)nwMoveFail('protected incident relationship: '+r.id);}
  for(const p of w.policies.rules){m.spend();if(p.targetId===r.id&&p.actor==='manual'&&p.decision==='deny')nwMoveFail('incident relationship denied: '+r.id);}
 }
}
function nwMoveRoadEnds(road,es){return [es.get(road.payload.startId).geometry.position,es.get(road.payload.endId).geometry.position];}
function nwMoveStation(a,b,p,width,side){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!len||dx!==0&&dy!==0)nwMoveFail('access station remapping needs straight axis-aligned road');
 const ux=dx/len,uy=dy/len,sign=side==='left'?1:-1,r=width/2;
 const distance=(p.x-a.x)*ux+(p.y-a.y)*uy;
 const x=a.x+ux*distance-uy*r*sign,y=a.y+uy*distance+ux*r*sign;
 if(Math.hypot(x-p.x,y-p.y)>0.001||distance<=0.001||distance>=len-0.001)nwMoveFail('road move would disconnect an existing access station');
 return distance;
}
export function nwBuildTranslation(base,request,m=nwCreateStructureMeter()){
 const intent=nwMoveIntent(request),{dx,dy}=intent,w=base.world,es=new Map(),changed=new Map(),relations=new Map(),effects=new Map();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const target=es.get(intent.targetId);
 if(!target||!['parcel','building','junction','road'].includes(target.kind))nwMoveFail('select a parcel, building, junction or road');
 function effect(id,kind,action){effects.set(id,{id,kind,action});}
 function replace(e,g,action){m.spend();changed.set(e.id,{...e,geometry:g});effect(e.id,e.kind,action);}
 function translatePoint(e){replace(e,{...e.geometry,position:nwMovePoint(e.geometry.position,dx,dy)},'translate');}
 const g=target.geometry;
 if(target.kind==='parcel'){
  const ring=ps=>ps.map(p=>{m.spend();return nwMovePoint(p,dx,dy);});
  replace(target,{...g,polygons:g.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))},'translate');
 }else if(target.kind==='building'){
  replace(target,{...g,transform:nwMovePoint(g.transform,dx,dy)},'translate');
  for(const r of w.relations){
   m.spend();if(r.kind!=='access-binding'||r.sourceId!==target.id)continue;
   const path=es.get(r.targetId);
   if(path.kind!=='accessPath')nwMoveFail('unsupported building provider');
   const points=[...path.geometry.points],i=r.payload.providerPort.end==='start'?0:points.length-1;
   points[i]=nwMovePoint(points[i],dx,dy);
   replace(path,{...path.geometry,points},'reshape');
  }
 }else{
  if(target.kind==='junction')translatePoint(target);
  else{
   if(g.interior.length)nwMoveFail('curved road translation not yet supported');
   effect(target.id,'road','translate');
   for(const id of [target.payload.startId,target.payload.endId])translatePoint(es.get(id));
  }
  const movedJunctions=new Set(changed.keys());
  const after=new Map(es);for(const [id,e] of changed)after.set(id,e);
  const affectedRoads=new Set();
  for(const road of w.entities){
   m.spend();if(road.kind!=='road'||(!movedJunctions.has(road.payload.startId)&&!movedJunctions.has(road.payload.endId)))continue;
   affectedRoads.add(road.id);if(road.id!==target.id)effect(road.id,'road','reshape');
  }
  for(const r of w.relations){
   m.spend();if(r.kind!=='connection'||!affectedRoads.has(r.targetId))continue;
   const road=es.get(r.targetId),path=es.get(r.sourceId);
   if(road.geometry.interior.length)nwMoveFail('curved provider remapping not yet supported');
   const p=path.geometry.points[r.payload.sourcePort.end==='start'?0:path.geometry.points.length-1];
   const [a,b]=nwMoveRoadEnds(road,after),old=r.payload.targetPort;
   const distance=nwMoveStation(a,b,p,road.payload.width,old.side);
   if(distance!==old.distance){relations.set(r.id,{...r,payload:{...r.payload,targetPort:{...old,distance}}});effect(r.id,r.kind,'rebind');}
  }
 }
 const list=nwMoveSorted(effects.values());
 nwMovePolicy(w,list,m);
 // Exact bounded copy-on-write replacement: identity, ownership, policies
 // and all untouched entities are preserved. No create/retire/reconstruction.
 const entities=w.entities.map(e=>{m.spend();return changed.get(e.id)||e;});
 const edges=w.relations.map(e=>{m.spend();return relations.get(e.id)||e;});
 const project={...base,world:{...w,entities,relations:edges}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:list,evidence};
}

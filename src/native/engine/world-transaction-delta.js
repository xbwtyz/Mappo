import {nwBridgeJunctionFollowers} from './world-geometry.js';
import {nwRepairMovedRoadBridges} from './world-water.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// Independent effect inventory for the first translation-only capability.
// No reliance on the generator's proposed write list; derive actual record
// and intrinsic road endpoint changes against the exact accepted base.
import { nwCreateStructureMeter,nwAssertMonotoneAllocation,nwIsProceduralOrigin } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwAccessGroupSameProvider } from './world-access.js';
function nwDeltaFail(message,code='INTERNAL_VERIFICATION_DEFECT',evidence={}){throw new NwDiagnosticError(code,('Native transaction delta: '+message).slice(0,1000),evidence,'verification');}
function nwDeltaEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);
 m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
export function nwVerifyTranslationDelta(before,after,intent,reported,m=nwCreateStructureMeter()){return nwVerifyTranslationCore(before,after,intent,reported,m,true);}
function nwVerifyTranslationCore(before,after,intent,reported,m,bridgeProof){
 const a=before.world,b=after.world;
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem)nwDeltaFail('world metadata changed');
 if(bridgeProof&&['road','junction','building'].includes(a.entities.find(e=>{m.spend();return e.id===intent.targetId;})?.kind)&&(a.entities.some(e=>{m.spend();return e.kind==='bridgeSpan';})||reported.some(e=>{m.spend();return e.kind==='bridgeSpan';}))){const bridges=new Map();for(const e of a.entities){m.spend();if(e.kind==='bridgeSpan')bridges.set(e.id,e);}return nwVerifyMovingBridges(before,after,intent,reported,m,bridges,false,(root,rows)=>nwVerifyTranslationCore(before,root,intent,rows,m,false));}
 nwAssertMonotoneAllocation(a.allocation,b.allocation,m);
 if(!nwDeltaEqual(a.allocation,b.allocation,m)||!nwDeltaEqual(a.policies,b.policies,m))nwDeltaFail('allocation or policy changed');
 if(a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)nwDeltaFail('unexpected lifecycle changes');
 const old=new Map(),next=new Map(),effects=new Map(),junctions=new Set(),bridges=new Map();
 for(const e of a.entities){m.spend();old.set(e.id,e);if(e.kind==='bridgeSpan')bridges.set(e.id,e);}
 for(const e of b.entities){m.spend();if(next.has(e.id)||!old.has(e.id))nwDeltaFail('entity identity changed');next.set(e.id,e);}
 const target=old.get(intent.targetId);
 if(!target||!['parcel','building','road','junction','region','settlement'].includes(target.kind))nwDeltaFail('invalid intent target');
 const roadRoots=target.kind==='road'?new Set([target.payload.startId,target.payload.endId]):target.kind==='junction'?new Set([target.id]):new Set();
 const followers=nwBridgeJunctionFollowers(a,roadRoots,new Set([target.id]),m,old),followerRoads=new Set(followers.map(f=>f.roadId)),followerAuthority=followers.length?nwCreateAuthority(a,m):null;for(const f of followers){m.spend();roadRoots.add(f.junctionId);for(const id of [f.roadId,f.junctionId])nwRequireAuthority(followerAuthority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 const displaced=p=>({...p,x:p.x+intent.dx||0,y:p.y+intent.dy||0});
 for(const e of a.entities){
  m.spend();const n=next.get(e.id);
  if(e.kind!==n.kind||e.origin!==n.origin||!nwDeltaEqual(e.payload,n.payload,m))nwDeltaFail('unexpected entity payload change');
  if(e.id===target.id&&['region','settlement'].includes(e.kind)){
   const ring=r=>r.map(p=>{m.spend();return displaced(p);});
   const expected={...e.geometry,polygons:e.geometry.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))};
   if(!nwDeltaEqual(expected,n.geometry,m))nwDeltaFail('exact container displacement differs');
   nwRequireAuthority(nwCreateAuthority(a,m),{id:e.id,actor:'manual',action:'translate'},{defaultAllowed:true});
  }
  if(roadRoots.has(e.id)&&!nwDeltaEqual({...e.geometry,position:displaced(e.geometry.position)},n.geometry,m))nwDeltaFail('exact junction displacement differs');
  if(target.kind==='road'&&e.id===target.id&&!nwDeltaEqual({...e.geometry,interior:e.geometry.interior.map(p=>{m.spend();return displaced(p);})},n.geometry,m))nwDeltaFail('exact road interior displacement differs');
  if(!nwDeltaEqual(e.geometry,n.geometry,m)){
   if(e.kind==='junction')junctions.add(e.id);
   if(e.id!==target.id&&!['junction','accessPath'].includes(e.kind))nwDeltaFail('unexpected companion geometry');
   if(e.id!==target.id&&e.kind==='junction'&&!roadRoots.has(e.id))nwDeltaFail('unrelated junction change');
   if(e.id!==target.id&&e.kind==='accessPath'&&(target.kind!=='building'||!a.relations.some(r=>r.kind==='access-binding'&&r.sourceId===target.id&&r.targetId===e.id)))nwDeltaFail('unrelated access path change');
   effects.set(e.id,{id:e.id,kind:e.kind,action:e.kind==='accessPath'?'reshape':'translate'});
  }
 }
 for(const e of a.entities){
  m.spend();if(e.kind==='road'&&(junctions.has(e.payload.startId)||junctions.has(e.payload.endId)))effects.set(e.id,{id:e.id,kind:e.kind,action:e.id===target.id||followerRoads.has(e.id)?'translate':'reshape'});
 }
 const oldRelations=new Map(a.relations.map(r=>[r.id,r])),seen=new Set();
 for(const e of b.relations){
  m.spend();const prior=oldRelations.get(e.id);
  if(!prior||seen.has(e.id)||prior.kind!==e.kind||prior.sourceId!==e.sourceId||prior.targetId!==e.targetId)nwDeltaFail('relation identity changed');
  seen.add(e.id);
  if(!nwDeltaEqual(prior.payload,e.payload,m)){
   if(e.kind!=='connection'||!effects.has(e.targetId)||old.get(e.targetId)?.kind!=='road')nwDeltaFail('unexpected relationship change');
   const x=prior.payload,y=e.payload;
   if(!nwDeltaEqual({...x,targetPort:{...x.targetPort,distance:0}},{...y,targetPort:{...y.targetPort,distance:0}},m))nwDeltaFail('unexpected station semantics');
   effects.set(e.id,{id:e.id,kind:e.kind,action:'rebind'});
  }
 }
 if(!effects.has(intent.targetId))nwDeltaFail('no actual target movement');
 if(target.kind==='road'&&target.geometry.interior.length)nwRequireAuthority(nwCreateAuthority(a,m),{id:target.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
 const actual=[...effects.values()].sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);
 if(!nwDeltaEqual(actual,reported,m))nwDeltaFail('reported effect inventory differs');
 return actual;
}

// Independent road-repair admission. Derive the only permitted junctions,
// dependent roads and route records from the original world, not the effects.
export function nwVerifyRoadRepairDelta(before,after,i,reported,m=nwCreateStructureMeter(),reassignments=null,allowNoRepair=false){return nwVerifyRoadRepairCore(before,after,i,reported,m,reassignments,allowNoRepair,true,after);}
function nwVerifyRoadRepairCore(before,after,i,reported,m,reassignments,allowNoRepair,bridgeProof,validationProject){
 if(bridgeProof&&reported.some(e=>{m.spend();return e.kind==='bridgeSpan';})){const bridges=new Map();for(const e of before.world.entities){m.spend();if(e.kind==='bridgeSpan')bridges.set(e.id,e);}return nwVerifyMovingBridges(before,after,i,reported,m,bridges,true,(root,rows)=>nwVerifyRoadRepairCore(before,root,i,rows,m,reassignments,allowNoRepair,false,after));}
 const a=before.world,b=after.world,eq=(x,y)=>nwDeltaEqual(x,y,m);
 if(!eq({...before,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))nwDeltaFail('road repair metadata changed');
 const old=new Map(),next=new Map(),prior=new Map(),edges=new Map(),effects=new Map(),bridges=new Map();
 for(const [records,map] of [[a.entities,old],[b.entities,next],[a.relations,prior],[b.relations,edges]])for(const r of records){m.spend();if(map.has(r.id))nwDeltaFail('duplicate record');map.set(r.id,r);if(records===a.entities&&r.kind==='bridgeSpan')bridges.set(r.id,r);}
 if(old.size!==next.size||prior.size!==edges.size)nwDeltaFail('road repair lifecycle changed');
 const target=old.get(i.targetId);
 if(!target||!['road','junction'].includes(target.kind))nwDeltaFail('invalid road repair target');
 const moved=new Set(target.kind==='road'?[target.payload.startId,target.payload.endId]:[target.id]),roads=new Set();
 const followers=nwBridgeJunctionFollowers(a,moved,new Set([target.id]),m,old),followerRoads=new Set(followers.map(f=>f.roadId)),followerAuthority=followers.length?nwCreateAuthority(a,m):null;for(const f of followers){m.spend();moved.add(f.junctionId);for(const id of [f.roadId,f.junctionId])nwRequireAuthority(followerAuthority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 const mark=(e,action)=>effects.set(e.id,{id:e.id,kind:e.kind,action,actor:e.id===i.targetId?'manual':'automated'});
 for(const e of old.values()){
  m.spend();
  if(e.kind==='road'&&(moved.has(e.payload.startId)||moved.has(e.payload.endId))){
   roads.add(e.id);mark(e,e.id===target.id||followerRoads.has(e.id)?'translate':'reshape');
  }
 }
 const routes=new Map(),bindings=new Map(),connectionCounts=new Map();
 for(const r of prior.values()){
  m.spend();
  if(r.kind==='access-binding'){const list=bindings.get(r.targetId)||[];list.push(r);bindings.set(r.targetId,list);}
  if(r.kind==='connection'){connectionCounts.set(r.sourceId,(connectionCounts.get(r.sourceId)||0)+1);if(roads.has(r.targetId))routes.set(r.sourceId,r);}
 }
 const authority=nwCreateAuthority(a,m),reviewed=new Map(),actualReassignments=[];
 if(reassignments!==null){
  if(!Array.isArray(reassignments)||!reassignments.length)nwDeltaFail('road repair missing alternate plan');
  for(const r of reassignments){m.spend();if(!r||reviewed.has(r.connectionId))nwDeltaFail('road repair duplicate alternate');reviewed.set(r.connectionId,r);}
 }
 for(const e of old.values()){
  m.spend();const n=next.get(e.id);
  if(!n)nwDeltaFail('road repair entity identity changed');
  if(moved.has(e.id)){
   const p=e.geometry.position,expected={...e,geometry:{...e.geometry,position:{...p,x:p.x+i.dx||0,y:p.y+i.dy||0}}};
   if(!eq(expected,n))nwDeltaFail('road repair exact junction displacement differs');
   mark(e,'translate');continue;
  }
  if(e.id===target.id&&e.kind==='road'){
   const interior=e.geometry.interior.map(p=>{m.spend();return {...p,x:p.x+i.dx||0,y:p.y+i.dy||0};});
   if(!eq({...e,geometry:{...e.geometry,interior}},n))nwDeltaFail('road repair exact interior displacement differs');
   if(interior.length)nwRequireAuthority(authority,{id:e.id,actor:'manual',action:'reshape'},{defaultAllowed:true});
   continue;
  }
  if(eq(e,n))continue;
  const r=routes.get(e.id),bs=bindings.get(e.id)||[],road=r&&old.get(r.targetId);
  if(e.kind!=='accessPath'||!nwIsProceduralOrigin(e.origin)||e.payload.rights!=='public'||!r||road?.payload.rights!=='public'||bs.length!==1||connectionCounts.get(e.id)!==1||bs[0].payload.providerPort.end===r.payload.sourcePort.end||!eq({...e,geometry:null},{...n,geometry:null}))nwDeltaFail('road repair unrelated or ineligible route changed');
  if(road.geometry.interior.length){
   const nr=edges.get(r.id),stagedRoad=next.get(road.id);
   if(nr?.targetId!==road.id)nwDeltaFail('bent road alternate unsupported');
   const repair=nwAccessGroupSameProvider(e,bs[0],r,stagedRoad,next,0,0,m,false,true);
   if(!eq(repair.points,n.geometry.points)||repair.station.distance!==nr.payload.targetPort.distance||repair.station.side!==nr.payload.targetPort.side)nwDeltaFail('bent road reviewed route differs');
  }
  const order=ps=>r.payload.sourcePort.end==='end'?ps:[...ps].reverse(),p=order(e.geometry.points),q=order(n.geometry.points);
  if(p.length<2||p.length>4||q.length<2||q.length>4||!eq({...e.geometry,points:null},{...n.geometry,points:null})||!eq(p[0],q[0]))nwDeltaFail('road repair entrance changed');
  const x=p[1].x-p[0].x,y=p[1].y-p[0].y,u=q[1].x-q[0].x,v=q[1].y-q[0].y;
  const length=Math.hypot(x,y),nextLength=Math.hypot(u,v),scale=Math.max(1,...[p[0],p[1],q[0],q[1]].flatMap(p=>[Math.abs(p.x),Math.abs(p.y)]));
  if(!length||!nextLength||Math.abs(x*v-y*u)>128*Number.EPSILON*scale*Math.max(length,nextLength)||x*u+y*v<=0)nwDeltaFail('road repair entrance direction changed');
  for(const id of [bs[0].id,r.targetId])nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
  mark(e,'reshape');
 }
 for(const r of prior.values()){
  m.spend();const n=edges.get(r.id);
  if(!n)nwDeltaFail('road repair relation identity changed');
  if(eq(r,n))continue;
  if(r.kind!=='connection'||!roads.has(r.targetId))nwDeltaFail('road repair unrelated relation changed');
  if(r.targetId!==n.targetId){
   const row=reviewed.get(r.id),p=old.get(r.sourceId),bs=bindings.get(r.sourceId)||[],provider=old.get(n.targetId),original=old.get(r.targetId);
   if(!row||!eq(row,{connectionId:r.id,roadId:n.targetId,side:n.payload.targetPort.side})||p?.kind!=='accessPath'||!nwIsProceduralOrigin(p.origin)||p.payload.rights!=='public'||original?.payload.rights!=='public'||provider?.kind!=='road'||provider.payload.rights!=='public'||original.geometry.interior.length||provider.geometry.interior.length||bs.length!==1||connectionCounts.get(p.id)!==1||bs[0].payload.providerPort.end===r.payload.sourcePort.end||p.geometry.points.length<2||p.geometry.points.length>4)nwDeltaFail('road repair ineligible alternate provider');
   if(!eq({...r,targetId:null,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance:0,side:null}}},{...n,targetId:null,payload:{...n.payload,targetPort:{...n.payload.targetPort,distance:0,side:null}}}))nwDeltaFail('road repair alternate semantics changed');
   for(const id of new Set([bs[0].id,r.targetId,n.targetId]))nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
   nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:n});
   actualReassignments.push(row);
  }else if(!eq({...r,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance:0}}},{...n,payload:{...n.payload,targetPort:{...n.payload.targetPort,distance:0}}}))nwDeltaFail('road repair station semantics changed');
  mark(r,'rebind');
 }
 if(reassignments!==null&&!eq(actualReassignments,reassignments))nwDeltaFail('road repair alternate inventory differs');
 if(!effects.has(i.targetId)||(!allowNoRepair&&!actualReassignments.length&&![...effects.values()].some(e=>e.kind==='accessPath')))nwDeltaFail('road repair has no repaired route');
 for(const e of effects.values()){m.spend();nwRequireAuthority(authority,{...e,actor:e.id===i.targetId?'manual':'automated'},{defaultAllowed:true});}
 for(const r of prior.values()){
  m.spend();if((effects.has(r.sourceId)||effects.has(r.targetId))&&!effects.has(r.id))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 const actual=[...effects.values()].sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);
 if(!eq(actual,reported))nwDeltaFail('road repair effect inventory differs');
 nwValidateRelationships(validationProject,m);
 return actual;
}

export function nwVerifyMovingBridges(before,after,i,reported,m,bridges,actors,verifyRoot){
 // Prove the original exact road/access delta with original bridge records
 // restored in a detached root. Then reconstruct the only allowed bridge
 // completion and compare the actual complete proposal and effect inventory.
 const oldIds=new Set();for(const e of before.world.entities){m.spend();oldIds.add(e.id);}const entities=after.world.entities.filter(e=>{m.spend();return oldIds.has(e.id);}).map(e=>{m.spend();return bridges.get(e.id)??e;});
 if(reported.some(e=>{m.spend();return e.kind==='bridgeSpan'&&e.action==='retire';})){const present=new Set();for(const e of entities){m.spend();present.add(e.id);}for(const e of bridges.values()){m.spend();if(!present.has(e.id))entities.push(e);}}
 const root={...after,world:{...after.world,allocation:before.world.allocation,entities}},rows=reported.filter(e=>{m.spend();return e.kind!=='bridgeSpan';}),actualRoot=verifyRoot(root,rows),completion=nwRepairMovedRoadBridges(before,root,m,i);
 if(!nwDeltaEqual(completion.project,after,m))nwDeltaFail('exact dependent bridge completion differs');
 const actual=[...actualRoot,...completion.effects.map(e=>actors?{...e,actor:'automated'}:e)].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 if(!nwDeltaEqual(actual,reported,m))nwDeltaFail('dependent bridge effect inventory differs');
 nwValidateRelationships(after,m);return actual;
}

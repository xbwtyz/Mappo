// Shared read-only affected access inventory: original relationships vs actual staged root geometry.
import {nwRoadCentreline,nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometrySegmentsNear} from './world-geometry.js';
export function nwRecoveryEqual(a,b,m){
 if(a===b)return true;if(a===undefined||b===undefined)return false;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
// Inventory the original dependency graph against actual staged root geometry.
// Staging may have invalid old route terminals: it is not accepted geometry.
export function nwRecoveryIndex(project,m){
 const es=new Map(),bindings=new Map(),connections=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 for(const r of project.world.relations){
  m.spend();if(r.kind==='access-binding')bindings.set(r.sourceId,r);
  if(r.kind==='connection'){const rows=connections.get(r.sourceId)||[];rows.push(r);connections.set(r.sourceId,rows);}
 }
 return {es,bindings,connections};
}
export function nwRecoverySort(rows,key,m){
 return [...rows].sort((a,b)=>{m.spend();const x=key(a),y=key(b);return x<y?-1:x>y?1:0;});
}
function nwRecoveryRoadChanged(old,next,before,after,m){
 return !old||!next||old.kind!=='road'||next.kind!=='road'||!nwRecoveryEqual(old.payload,next.payload,m)||!nwRecoveryEqual(nwRoadCentreline(old,before),nwRoadCentreline(next,after),m);
}
export function nwInventoryAffectedAccess(base,staged,m){
 const a=nwRecoveryIndex(base,m),b=nwRecoveryIndex(staged,m),buildings=new Map(),roads=new Map(),changedBuildings=new Set(),changedRoads=new Set();
 for(const [id,e] of b.es){
  m.spend();const old=a.es.get(id);
  if(e.kind==='building'&&(!old||!nwRecoveryEqual(old,e,m))){
   changedBuildings.add(id);buildings.set(id,nwGeometryWorldPolygons(e,m));
  }
  if(e.kind==='road'&&nwRecoveryRoadChanged(old,e,a.es,b.es,m)){
   changedRoads.add(id);roads.set(id,{points:nwRoadCentreline(e,b.es),width:e.payload.width});
  }
 }
 for(const [id,e] of a.es){m.spend();if(!b.es.has(id)){if(e.kind==='building')changedBuildings.add(id);if(e.kind==='road')changedRoads.add(id);}}
 const result=[];
 for(const [id,binding] of a.bindings){
  m.spend();if(!b.es.has(id))continue;
  const path=a.es.get(binding.targetId),terminals=a.connections.get(binding.targetId)||[],providerIds=new Set();
  for(const t of terminals){m.spend();providerIds.add(t.targetId);}
  const causes=new Set();
  if(changedBuildings.has(id))causes.add('consumer');
  for(const roadId of providerIds){m.spend();if(changedRoads.has(roadId))causes.add('provider');}
  if(path?.kind==='road'&&changedRoads.has(path.id))causes.add('provider');
  if(path?.kind==='accessPath'){
   const points=path.geometry.points,radius=path.payload.width/2;
   for(const [buildingId,polygons] of buildings){
    m.spend();if(buildingId!==id&&nwGeometryPathHitsPolygons(points,radius,polygons,m))causes.add('obstruction');
   }
   for(const [roadId,road] of roads){
    m.spend();if(providerIds.has(roadId))continue;
    for(let i=1;i<points.length;i++)for(let j=1;j<road.points.length;j++){
     m.spend();if(nwGeometrySegmentsNear(points[i-1],points[i],road.points[j-1],road.points[j],radius+road.width/2,m))causes.add('obstruction');
    }
   }
  }
  if(causes.size)result.push(Object.freeze({targetId:id,pathId:binding.targetId,causes:Object.freeze(nwRecoverySort(causes,x=>x,m))}));
 }
 return Object.freeze(nwRecoverySort(result,x=>x.targetId,m));
}

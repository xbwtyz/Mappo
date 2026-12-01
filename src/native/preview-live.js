// LC-1–4: ephemeral gesture descriptors; never pass these to a world host.
// All coordinates use native world units. Build topology inventory once per gesture.
export function nwLiveTranslation(plan,project,targetId){
 const target=project.world.entities.find(e=>e.id===targetId);
 if(!target||!['building','parcel','road','junction'].includes(target.kind))return null;
 const moved=new Set(target.kind==='junction'?[targetId]:target.kind==='road'?[target.payload.startId,target.payload.endId]:[]);
 const entities=new Map(project.world.entities.map(e=>[e.id,e]));
 const areas=plan.areas.filter(a=>a.id===targetId);
 const roads=plan.roads.filter(r=>{const e=entities.get(r.id);return moved.has(e.payload.startId)||moved.has(e.payload.endId);}).map(r=>{
  const e=entities.get(r.id);
  return {record:r,first:moved.has(e.payload.startId),last:moved.has(e.payload.endId),all:r.id===targetId};
 });
 const junctions=plan.junctions.filter(j=>moved.has(j.id));
 const endpoints=new Map();
 if(target.kind==='building')for(const r of project.world.relations)if(r.kind==='access-binding'&&r.sourceId===targetId&&r.payload.providerPort.kind==='endpoint')endpoints.set(r.targetId,r.payload.providerPort.end);
 const paths=plan.paths.filter(p=>endpoints.has(p.id)).map(p=>({record:p,first:endpoints.get(p.id)==='start',last:endpoints.get(p.id)==='end'}));
 return Object.freeze({targetId,areas,roads,junctions,paths});
}
export function nwLiveGeometry(descriptor,dx,dy){
 if(!descriptor||!Number.isFinite(dx)||!Number.isFinite(dy))return null;
 const shift=p=>({...p,x:p.x+dx,y:p.y+dy});
 const line=({record,first,last,all})=>({...record,points:record.points.map((p,i)=>all||i===0&&first||i===record.points.length-1&&last?shift(p):p)});
 return {areas:descriptor.areas.map(a=>({...a,polygons:a.polygons.map(p=>({outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))}))})),
 roads:descriptor.roads.map(line),paths:descriptor.paths.map(line),junctions:descriptor.junctions.map(j=>({...j,position:shift(j.position)})),targetId:descriptor.targetId};
}
export function nwLiveDisplacement(start,point,zoom){
 return {dx:Math.round((point.x-start.x)/zoom*1000)/1000,dy:Math.round((start.y-point.y)/zoom*1000)/1000};
}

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
 return Object.freeze({operation:'translate',targetId,areas,roads,junctions,paths});
}
// All tools produce the same render-only envelope. This is not an engine
// intent or public API; no new persistent identity is allocated.
function nwLiveMapGeometry(descriptor,shift){
 const line=({record,first,last,all})=>({...record,points:record.points.map((p,i)=>all||i===0&&first||i===record.points.length-1&&last?shift(p):p)});
 return {areas:descriptor.areas.map(a=>({...a,polygons:a.polygons.map(p=>({outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))}))})),
 roads:descriptor.roads.map(line),paths:descriptor.paths.map(line),junctions:descriptor.junctions.map(j=>({...j,position:shift(j.position)})),targetId:descriptor.targetId};
}
export function nwLiveGeometry(descriptor,dx,dy){
 return nwLiveVisual(descriptor,{dx,dy});
}
function nwLivePointValid(p){return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);}
function nwLiveCopyPoint(p){return Object.freeze({x:p.x,y:p.y});}
function nwLiveEmpty(targetId=null){return {targetId,areas:[],roads:[],paths:[],junctions:[],guides:[],handles:[]};}
// Draw tools supply their already fixed vertices plus the latest world point.
// Open polygons are visible before they have enough vertices to form an area.
export function nwLiveDrawDescriptor(shape,vertices,width=1){
 if(!['point','path','polygon','rectangle'].includes(shape)||!Array.isArray(vertices)||vertices.length>4096||!vertices.every(nwLivePointValid)||!Number.isFinite(width)||width<=0||shape==='rectangle'&&vertices.length!==1||shape==='point'&&vertices.length!==0)return null;
 return Object.freeze({operation:'draw',shape,vertices:Object.freeze(vertices.map(nwLiveCopyPoint)),width,targetId:null});
}
// Area rotation/resize uses the same affected geometry inventory as translation.
// A future tool supplies its pivot and sampled angle or scale. No solver claims.
export function nwLiveTransformDescriptor(plan,project,targetId,operation,pivot){
 if(!['rotate','resize'].includes(operation)||!nwLivePointValid(pivot))return null;
 const d=nwLiveTranslation(plan,project,targetId);
 if(!d||d.areas.length!==1)return null;
 return Object.freeze({...d,operation,pivot:nwLiveCopyPoint(pivot)});
}
// Control point previews are explicitly path-interior only; connected endpoint
// movement belongs to the junction translation descriptor.
export function nwLiveControlDescriptor(plan,targetId,index){
 const record=[...plan.roads,...plan.paths].find(r=>r.id===targetId);
 if(!record||!Number.isInteger(index)||index<=0||index>=record.points.length-1)return null;
 return Object.freeze({operation:'control-point',targetId,index,record,isRoad:plan.roads.includes(record)});
}
export function nwLiveVisual(d,s){
 if(!d||!s)return null;
 if(d.operation==='translate'){
  if(!Number.isFinite(s.dx)||!Number.isFinite(s.dy))return null;
  return nwLiveMapGeometry(d,p=>({...p,x:p.x+s.dx,y:p.y+s.dy}));
 }
 if(d.operation==='rotate'||d.operation==='resize'){
  const {pivot}=d;
  let map;
  if(d.operation==='rotate'){
   if(!Number.isFinite(s.angle))return null;
   const c=Math.cos(s.angle),n=Math.sin(s.angle);
   map=p=>({...p,x:pivot.x+(p.x-pivot.x)*c-(p.y-pivot.y)*n,y:pivot.y+(p.x-pivot.x)*n+(p.y-pivot.y)*c});
  }else{
   if(!Number.isFinite(s.scaleX)||!Number.isFinite(s.scaleY)||s.scaleX<=0||s.scaleY<=0)return null;
   map=p=>({...p,x:pivot.x+(p.x-pivot.x)*s.scaleX,y:pivot.y+(p.y-pivot.y)*s.scaleY});
  }
  const g=nwLiveMapGeometry(d,map);
  return {...g,handles:[pivot]};
 }
 if(!nwLivePointValid(s.point))return null;
 const p=nwLiveCopyPoint(s.point),g=nwLiveEmpty(d.targetId);
 if(d.operation==='control-point'){
  const line={...d.record,points:d.record.points.map((q,i)=>i===d.index?{...q,...p}:q)};
  (d.isRoad?g.roads:g.paths).push(line);g.handles.push(p);return g;
 }
 if(d.operation!=='draw')return null;
 if(d.shape==='point'){g.handles.push(p);return g;}
 let points=[...d.vertices,p];
 if(d.shape==='rectangle'){
  const a=points[0];points=[a,{x:p.x,y:a.y},p,{x:a.x,y:p.y}];
 }
 if((d.shape==='polygon'||d.shape==='rectangle')&&points.length>=3){
  g.areas.push({kind:'draft',polygons:[{outer:points,holes:[]}]});
 }else if(points.length>=2)g.guides.push({points,width:d.width});
 g.handles.push(p);return g;
}
export function nwLiveDisplacement(start,point,zoom){
 return {dx:Math.round((point.x-start.x)/zoom*1000)/1000,dy:Math.round((start.y-point.y)/zoom*1000)/1000};
}

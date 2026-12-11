import {nwArtworkLiveArea} from './preview-artwork.js';
import {nwImageBoundaryVisual} from './preview-vertices.js';
import {nwBridgeJunctionFollowers} from './engine/world-geometry.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwPoseBasis} from './world-pose.js';
// LC-1–4: ephemeral gesture descriptors; never pass these to a world host.
// All coordinates use native world units. Build topology inventory once per gesture.
export function nwLiveTranslation(plan,project,targetId,followStubs=true){
 const target=project.world.entities.find(e=>e.id===targetId);
 if(!target||!['building','parcel','road','junction','region','settlement','waterBody'].includes(target.kind))return null;
 const moved=new Set(target.kind==='junction'?[targetId]:target.kind==='road'?[target.payload.startId,target.payload.endId]:[]);
 const entities=new Map(project.world.entities.map(e=>[e.id,e]));
 const stubFollowers=followStubs?nwBridgeJunctionFollowers(project.world,moved,new Set([targetId]),nwCreateStructureMeter(),entities):[],followers=new Set(stubFollowers.map(f=>f.roadId));for(const f of stubFollowers)moved.add(f.junctionId);
 const areas=plan.areas.filter(a=>a.id===targetId);
 const roads=plan.roads.filter(r=>{const e=entities.get(r.id);return moved.has(e.payload.startId)||moved.has(e.payload.endId);}).map(r=>{
  const e=entities.get(r.id);
  return {record:r,first:moved.has(e.payload.startId),last:moved.has(e.payload.endId),all:r.id===targetId||followers.has(r.id),follower:followers.has(r.id)};
 });
 const junctions=plan.junctions.filter(j=>moved.has(j.id));
 const endpoints=new Map();
 if(target.kind==='building')for(const r of project.world.relations)if(r.kind==='access-binding'&&r.sourceId===targetId&&r.payload.providerPort.kind==='endpoint')endpoints.set(r.targetId,r.payload.providerPort.end);
 const paths=plan.paths.filter(p=>endpoints.has(p.id)).map(p=>({record:p,first:endpoints.get(p.id)==='start',last:endpoints.get(p.id)==='end'}));
 return Object.freeze({operation:'translate',targetId,areas,roads,junctions,paths,...(stubFollowers.length?{stubFollowers}: {})});
}
// RE-7F2: one display-only group inventory, independent of the solver.
// Use the visible scene and the exact reviewed provider overrides on a
// repeated grab. The accepted project is never mutated or revalidated here.
export function nwLiveGroupTranslation(plan,project,targetIds,reassignments=[],followStubs=true){
 if(!Array.isArray(targetIds)||targetIds.length<2)return null;
 const selected=new Set(targetIds),entities=new Map(project.world.entities.map(e=>[e.id,e])),moved=new Set();
 if(selected.size!==targetIds.length)return null;
 for(const id of selected){
  const e=entities.get(id);
  if(!e||!['building','parcel','road','junction','region','settlement'].includes(e.kind))return null;
  if(e.kind==='junction')moved.add(id);
  if(e.kind==='road'){moved.add(e.payload.startId);moved.add(e.payload.endId);}
 }
 const stubFollowers=followStubs?nwBridgeJunctionFollowers(project.world,moved,selected,nwCreateStructureMeter(),entities):[],followers=new Set(stubFollowers.map(f=>f.roadId));for(const f of stubFollowers)moved.add(f.junctionId);
 const areas=plan.areas.filter(a=>selected.has(a.id));
 const roads=[],rigid=new Set();
 for(const record of plan.roads){
  const e=entities.get(record.id),first=moved.has(e.payload.startId),last=moved.has(e.payload.endId);
  if(!first&&!last)continue;
  const all=first&&last&&(selected.has(e.id)||!e.geometry.interior.length);
  if(all)rigid.add(e.id);
  roads.push({record,first,last,all,follower:followers.has(record.id)});
 }
 const junctions=plan.junctions.filter(j=>moved.has(j.id)),entrances=new Map(),terminals=new Map(),overrides=new Map(reassignments.map(r=>[r.connectionId,r.roadId]));
 for(const r of project.world.relations){
  if(r.kind==='access-binding'&&selected.has(r.sourceId)&&r.payload.providerPort.kind==='endpoint'){
   const mask=entrances.get(r.targetId)||{first:false,last:false};
   if(r.payload.providerPort.end==='start')mask.first=true;else if(r.payload.providerPort.end==='end')mask.last=true;
   entrances.set(r.targetId,mask);
  }else if(r.kind==='connection')terminals.set(r.sourceId,overrides.get(r.id)||r.targetId);
 }
 // Direct visual approximation: move selected entrance anchors, preserving
 // the full path only when its road and consumer translate together.
 // A stationary consumer's route remains fixed until authoritative review.
 const paths=[];
 for(const record of plan.paths){
  const mask=entrances.get(record.id);if(!mask)continue;
  paths.push({record,...mask,all:rigid.has(terminals.get(record.id))});
 }
 return Object.freeze({operation:'translate',targetId:null,targetIds:Object.freeze([...selected].sort()),areas,roads,junctions,paths,...(stubFollowers.length?{stubFollowers}: {})});
}
// Prepare a display-only background once per gesture. Remove the moving
// records, including directly affected companions, so the live geometry is
// their sole depiction. Never mutate the input scene or its records.
export function nwLiveBackground(plan,descriptor){
 const ids=new Set([...descriptor.areas.map(a=>a.id),...descriptor.roads.map(r=>r.record.id),...descriptor.paths.map(r=>r.record.id),...descriptor.junctions.map(j=>j.id)]);
 const keep=records=>Object.freeze(records.filter(r=>!ids.has(r.id)));
 return Object.freeze({...plan,areas:keep(plan.areas),roads:keep(plan.roads),paths:keep(plan.paths),junctions:keep(plan.junctions)});
}
// All tools produce the same render-only envelope. This is not an engine
// intent or public API; no new persistent identity is allocated.
function nwLiveMapGeometry(descriptor,shift,angleDelta=0){
 const line=({record,first,last,all,follower})=>({...record,...(follower?{follower:true}: {}),points:record.points.map((p,i)=>all||i===0&&first||i===record.points.length-1&&last?shift(p):p)});
 return {areas:descriptor.areas.map(a=>{const polygons=a.polygons.map(p=>({outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))}));return nwArtworkLiveArea(a,polygons,shift,angleDelta)??nwImageBoundaryVisual(a,polygons);}),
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
 if(!d||d.areas.length!==1||d.areas[0].kind==='waterBody')return null;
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
   if(Number.isFinite(d.axisAngle)){
    const {cos:c,sin:n}=nwPoseBasis(d.axisAngle);
    map=p=>{const x=p.x-pivot.x,y=p.y-pivot.y,dx=(c*x+n*y)*s.scaleX,dy=(-n*x+c*y)*s.scaleY;return {...p,x:pivot.x+c*dx-n*dy,y:pivot.y+n*dx+c*dy};};
   }else map=p=>({...p,x:pivot.x+(p.x-pivot.x)*s.scaleX,y:pivot.y+(p.y-pivot.y)*s.scaleY});
  }
  const g=nwLiveMapGeometry(d,map,d.operation==='rotate'?s.angle:0);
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

 // LC-6: indicative 2D broad phase only. Parcel overlap is legal; do not
 // treat it as a collision. Road/road crossings and function/policy checks
 // remain the authoritative engine's job. Limits bound display-only work.
const NW_LIVE_FEEDBACK_LIMIT=512,NW_LIVE_PAIR_LIMIT=2048;
function nwLiveBounds(kind,record){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const add=p=>{minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);};
 if(kind==='building')for(const poly of record.polygons)for(const p of poly.outer)add(p);
 else if(kind==='road')for(const p of record.points)add(p);
 else if(kind==='junction')add(record.position);
 if(!Number.isFinite(minX))return null;
 const pad=kind==='road'?record.width/2:0;
 return {id:record.id,kind,minX:minX-pad,minY:minY-pad,maxX:maxX+pad,maxY:maxY+pad};
}
export function nwLiveFeedbackInventory(plan,descriptor){
 const moved=new Set([descriptor.targetId,...descriptor.areas.map(a=>a.id),...descriptor.roads.map(r=>r.record.id),...descriptor.junctions.map(j=>j.id)]);
 const boxes=[];let partial=false;
 for(const [kind,records] of [['building',plan.areas],['road',plan.roads],['junction',plan.junctions]])for(const record of records){
  if(moved.has(record.id)||kind==='building'&&record.kind!=='building')continue;
  if(boxes.length>=NW_LIVE_FEEDBACK_LIMIT){partial=true;break;}
  const b=nwLiveBounds(kind,record);if(b)boxes.push(Object.freeze(b));
 }
 return Object.freeze({boxes:Object.freeze(boxes),partial});
}
export function nwLiveGridStepValid(step){
 return Number.isFinite(step)&&step>=.001&&step<=100&&Math.abs(step*1000-Math.round(step*1000))<1e-7;
}
export function nwLiveSnapDisplacement(sample,enabled=false,step=1,axis='free'){
 if(!Number.isFinite(sample?.dx)||!Number.isFinite(sample?.dy)||!['free','x','y'].includes(axis)||enabled&&!nwLiveGridStepValid(step))return null;
 // Snap relative to this grab, not the absolute world or prior review.
 // Integer millimetres preserve symmetric ties and the native precision.
 const unit=Math.round(step*1000),snap=n=>enabled?(Math.sign(n)*Math.round(Math.round(Math.abs(n)*1000)/unit)*unit/1000||0):n;
 return {dx:axis==='y'?0:snap(sample.dx),dy:axis==='x'?0:snap(sample.dy)};
}
export function nwLiveFeedback(inventory,live,sample,snapped=false,step=1,axis='free'){
 if(!inventory||!live||!Number.isFinite(sample?.dx)||!Number.isFinite(sample?.dy))return null;
 const candidates=[];
 for(const [kind,records] of [['building',live.areas],['road',live.roads],['junction',live.junctions]])for(const record of records){
  if(kind==='building'&&record.kind!=='building')continue;
  const b=nwLiveBounds(kind,record);if(b)candidates.push(b);
 }
 const hits=new Set();let checks=0,partial=inventory.partial;
 scan:for(const a of candidates)for(const b of inventory.boxes){
  if(checks>=NW_LIVE_PAIR_LIMIT){partial=true;break scan;}
  checks++;
  if(a.kind==='junction'||b.kind==='junction'){
   if(a.kind==='junction'&&b.kind==='junction'&&Math.hypot(a.minX-b.minX,a.minY-b.minY)<=.001)hits.add(b.id);
   continue;
  }
  if(a.kind==='road'&&b.kind==='road')continue;
  if(a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY)hits.add(b.id);
 }
 // No validity conclusion follows from a bounding box, even when no pair is found.
 const {dx,dy}=sample,distance=Math.hypot(dx,dy),possible=hits.size;
 return {dx,dy,distance,snapped,possible,partial,checks,measurement:'ΔX '+dx.toFixed(3)+' m · ΔY '+dy.toFixed(3)+' m · '+distance.toFixed(3)+' m'+(snapped?' · '+step+' m snap':'')+(axis==='free'?'':' · '+axis.toUpperCase()+' locked'),
  hint:possible?'Possible overlap ('+possible+')'+(partial?' · partial scan':''):partial?'Limited overlap scan':'No broad-phase warning'};
}

export function nwStubFollowersForSelection(project,ids){const es=new Map(project.world.entities.map(e=>[e.id,e])),moved=new Set(),selected=new Set(ids);for(const id of ids){const e=es.get(id);if(e?.kind==='junction')moved.add(id);if(e?.kind==='road'){moved.add(e.payload.startId);moved.add(e.payload.endId);}}return nwBridgeJunctionFollowers(project.world,moved,selected,nwCreateStructureMeter(),es);}

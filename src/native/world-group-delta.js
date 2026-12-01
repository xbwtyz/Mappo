// RE-7E1: independently derive non-destructive group admission from
// original graph, intent and actual delta. Never call the candidate builder,
// its staged roots, inventory, strategy discovery or proposed effect list.
import { nwCreateStructureMeter,nwIsProceduralOrigin } from './world-structure.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwGroupDeltaFail(s){throw Error('Native group delta: '+s);}
function nwGroupDeltaEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);
 m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
function nwGroupDeltaIndex(records,m){
 const map=new Map();
 for(const r of records){m.spend();if(map.has(r.id))nwGroupDeltaFail('duplicate record: '+r.id);map.set(r.id,r);}
 return map;
}
function nwGroupDeltaPush(map,key,r,m){m.spend();const list=map.get(key)||[];list.push(r);map.set(key,list);}
function nwGroupDeltaSorted(rows,m,key=x=>x.id){
 return [...rows].sort((a,b)=>{m.spend();const x=key(a),y=key(b);return x<y?-1:x>y?1:0;});
}
// Derive a repaired route from the original cardinal doorway, final road
// and actual station. No search: prove the admissible one-bend contract
// independently using the road normal and the actual terminal projection.
function nwGroupDeltaRepair(path,binding,edge,originalRoad,road,positions,move,i,newPath,newEdge,m){
 const old=path.geometry.points,q=newPath.geometry.points;
 if(!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||originalRoad?.payload.rights!=='public'||road?.kind!=='road'||road.payload.rights!=='public'||road.geometry.interior.length||old.length<2||old.length>3||q.length<2||q.length>3||binding.payload.providerPort.end===edge.payload.sourcePort.end)nwGroupDeltaFail('ineligible repaired route');
 const forward=binding.payload.providerPort.end==='start',p=forward?old:[...old].reverse(),r=forward?q:[...q].reverse();
 const vx=p[1].x-p[0].x,vy=p[1].y-p[0].y;
 if((vx===0)===(vy===0))nwGroupDeltaFail('invalid original entrance departure');
 const ex=p[0].x+(move?i.dx:0)||0,ey=p[0].y+(move?i.dy:0)||0;
 if(r[0].x!==ex||r[0].y!==ey||r[0].z!==0)nwGroupDeltaFail('repaired entrance displacement differs');
 const a=positions.get(road.payload.startId).geometry.position,b=positions.get(road.payload.endId).geometry.position;
 const len=Math.hypot(b.x-a.x,b.y-a.y),ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,station=newEdge.payload.targetPort;
 if(!len||!['left','right'].includes(station.side))nwGroupDeltaFail('invalid repaired provider');
 const sign=station.side==='left'?1:-1,nx=-uy*sign,ny=ux*sign,sx=Math.sign(vx),sy=Math.sign(vy),width=road.payload.width/2,rad=path.payload.width/2;
 const approach=-(sx*nx+sy*ny),height=(ex-a.x)*nx+(ey-a.y)*ny-width;
 if(approach<=0||height<=rad+0.001)nwGroupDeltaFail('repaired entrance cannot reach provider');
 const straight=sx===-nx&&sy===-ny;
 if(r.length!==(straight?2:3))nwGroupDeltaFail('repaired bend count differs');
 const travel=straight?0:height/(2*approach),bend={x:ex+sx*travel||0,y:ey+sy*travel||0,z:0};
 const distance=(bend.x-a.x)*ux+(bend.y-a.y)*uy;
 if(distance<=rad+0.001||len-distance<=rad+0.001||station.distance!==distance)nwGroupDeltaFail('repaired station differs');
 const terminal={x:a.x+ux*distance+nx*width||0,y:a.y+uy*distance+ny*width||0,z:0};
 if(Math.hypot(terminal.x-bend.x,terminal.y-bend.y)<=rad+0.001||!straight&&travel<=rad+0.001)nwGroupDeltaFail('repaired route lacks clearance');
 if(!nwGroupDeltaEqual(r,straight?[{x:ex,y:ey,z:0},terminal]:[{x:ex,y:ey,z:0},bend,terminal],m))nwGroupDeltaFail('repaired route geometry differs');
}
export function nwVerifyGroupMovementDelta(base,after,request,plan,reported,m=nwCreateStructureMeter(),authorityBase=base){
 const i=nwNormalizeGroupIntent(request,m),a=base.world,b=after.world,eq=(x,y)=>nwGroupDeltaEqual(x,y,m),strategy=plan?.strategy;
 if(!['direct','same-provider','alternate-provider'].includes(strategy))nwGroupDeltaFail('unsupported movement strategy');
 const fields=strategy==='alternate-provider'?['reassignments','strategy']:['strategy'];
 if(!eq(Object.keys(plan).sort(),fields))nwGroupDeltaFail('unexpected movement plan fields');
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null}))nwGroupDeltaFail('metadata, allocation or policy changed');
 const old=nwGroupDeltaIndex(a.entities,m),next=nwGroupDeltaIndex(b.entities,m),edges=nwGroupDeltaIndex(a.relations,m),newEdges=nwGroupDeltaIndex(b.relations,m);
 if(old.size!==next.size||edges.size!==newEdges.size)nwGroupDeltaFail('unexpected lifecycle change');
 const selected=new Set(i.targetIds),junctions=new Set(),roads=new Set(),effects=new Map(),bindings=new Map(),connections=new Map(),affected=new Set(),repairGuards=new Set(),reassigned=[],handled=new Set();
 const mark=(r,action)=>{m.spend();effects.set(r.id,{id:r.id,kind:r.kind,action,actor:selected.has(r.id)?'manual':'automated'});};
 const shift=p=>{m.spend();const x=p.x+i.dx||0,y=p.y+i.dy||0;if(i.dx&&x===p.x||i.dy&&y===p.y)nwGroupDeltaFail('unrepresentable displacement');return {...p,x,y};};
 for(const id of selected){
  m.spend();const e=old.get(id);
  if(!e||!['parcel','building','junction','road'].includes(e.kind)||e.kind==='road'&&e.geometry.interior.length)nwGroupDeltaFail('invalid selected root: '+id);
  if(e.kind==='junction')junctions.add(id);
  if(e.kind==='road'){junctions.add(e.payload.startId);junctions.add(e.payload.endId);}
 }
 for(const e of old.values()){
  m.spend();const n=next.get(e.id);
  if(!n)nwGroupDeltaFail('missing entity: '+e.id);
  if(e.kind==='road'&&(junctions.has(e.payload.startId)||junctions.has(e.payload.endId))){roads.add(e.id);mark(e,selected.has(e.id)?'translate':'reshape');}
  if(junctions.has(e.id)){
   if(e.kind!=='junction'||!eq({...e,geometry:{...e.geometry,position:shift(e.geometry.position)}},n))nwGroupDeltaFail('exact junction displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='building'){
   if(!eq({...e,geometry:{...e.geometry,transform:shift(e.geometry.transform)}},n))nwGroupDeltaFail('exact building displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(selected.has(e.id)&&e.kind==='parcel'){
   const polygons=e.geometry.polygons.map(p=>{m.spend();return {outer:p.outer.map(shift),holes:p.holes.map(h=>h.map(shift))};});
   if(!eq({...e,geometry:{...e.geometry,polygons}},n))nwGroupDeltaFail('exact parcel displacement differs: '+e.id);
   mark(e,'translate');continue;
  }
  if(e.kind!=='accessPath'&&!eq(e,n))nwGroupDeltaFail('unrelated entity changed: '+e.id);
 }
 for(const r of edges.values()){
  m.spend();if(!newEdges.has(r.id))nwGroupDeltaFail('missing relation: '+r.id);
  if(r.kind==='access-binding'){
   nwGroupDeltaPush(bindings,r.targetId,r,m);if(selected.has(r.sourceId))affected.add(r.targetId);
  }else if(r.kind==='connection'){
   nwGroupDeltaPush(connections,r.sourceId,r,m);if(roads.has(r.targetId))affected.add(r.sourceId);
  }
 }
 let repairs=0;
 for(const path of old.values()){
  m.spend();if(path.kind!=='accessPath')continue;
  const n=next.get(path.id);
  if(!affected.has(path.id)){if(!eq(path,n))nwGroupDeltaFail('unrelated path changed');continue;}
  if(!eq({...path,geometry:{...path.geometry,points:null}},{...n,geometry:{...n.geometry,points:null}}))nwGroupDeltaFail('path payload or geometry metadata changed');
  const bs=bindings.get(path.id)||[],cs=connections.get(path.id)||[];
  if(bs.length>1||cs.length>1||bs.length&&(!cs.length||bs[0].payload.providerPort.end===cs[0].payload.sourcePort.end))nwGroupDeltaFail('unsupported route topology');
  const binding=bs[0],edge=cs[0],moves=!!binding&&selected.has(binding.sourceId),provider=edge&&old.get(edge.targetId),roadMoves=!!provider&&roads.has(provider.id);
  const rigid=roadMoves&&!provider.geometry.interior.length&&junctions.has(provider.payload.startId)&&junctions.has(provider.payload.endId);
  const co=moves&&rigid,repair=strategy!=='direct'&&!co&&(moves||roadMoves);
  const points=path.geometry.points;
  if(repair){
   if(!binding||!edge)nwGroupDeltaFail('repair requires exclusive complete route');
   const nr=newEdges.get(edge.id),road=old.get(nr.targetId);
   if(!eq({...edge,targetId:null,payload:{...edge.payload,targetPort:{...edge.payload.targetPort,distance:0,side:null}}},{...nr,targetId:null,payload:{...nr.payload,targetPort:{...nr.payload.targetPort,distance:0,side:null}}}))nwGroupDeltaFail('unexpected repaired relation semantics');
   const alternate=nr.targetId!==edge.targetId;
   if(alternate&&strategy!=='alternate-provider'||!alternate&&nr.payload.targetPort.side!==edge.payload.targetPort.side)nwGroupDeltaFail('unauthorized provider or side change');
   nwGroupDeltaRepair(path,binding,edge,provider,road,next,moves,i,n,nr,m);
   for(const id of [binding.id,provider.id,road.id]){m.spend();repairGuards.add(id);}
   if(!eq(path,n)){mark(path,'reshape');repairs++;}
   if(!eq(edge,nr)){mark(edge,'rebind');repairs++;}
   if(alternate)reassigned.push({connectionId:edge.id,roadId:road.id,side:nr.payload.targetPort.side,distance:nr.payload.targetPort.distance});
   handled.add(edge.id);continue;
  }
  let expected=points;
  if(moves){
   if(co)expected=points.map(shift);
   else {expected=[...points];const k=binding.payload.providerPort.end==='start'?0:points.length-1;expected[k]=shift(points[k]);}
   mark(path,'reshape');
  }
  if(!eq(expected,n.geometry.points))nwGroupDeltaFail('exact direct path displacement differs');
  if(edge&&roadMoves&&!co){
   if(provider.geometry.interior.length)nwGroupDeltaFail('curved provider remap');
   const a=next.get(provider.payload.startId).geometry.position,b=next.get(provider.payload.endId).geometry.position,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
   if(!len||dx!==0&&dy!==0)nwGroupDeltaFail('direct remap requires axis aligned provider');
   const p=points[edge.payload.sourcePort.end==='start'?0:points.length-1],ux=dx/len,uy=dy/len,distance=(p.x-a.x)*ux+(p.y-a.y)*uy,station=edge.payload.targetPort,sign=station.side==='left'?1:-1,radius=provider.payload.width/2;
   if(distance<=0.001||distance>=len-0.001||Math.hypot(a.x+ux*distance-uy*radius*sign-p.x,a.y+uy*distance+ux*radius*sign-p.y)>0.001)nwGroupDeltaFail('direct station disconnected');
   const nr=newEdges.get(edge.id);
   if(!eq({...edge,payload:{...edge.payload,targetPort:{...station,distance}}},nr))nwGroupDeltaFail('direct station delta differs');
   if(distance!==station.distance)mark(edge,'rebind');handled.add(edge.id);
  }
 }
 for(const r of edges.values()){m.spend();if(!handled.has(r.id)&&!eq(r,newEdges.get(r.id)))nwGroupDeltaFail('unrelated relation changed: '+r.id);}
 if(strategy==='same-provider'&&!repairs)nwGroupDeltaFail('no repair effect');
 if(strategy==='alternate-provider'){
  if(!reassigned.length||!Array.isArray(plan.reassignments))nwGroupDeltaFail('missing alternate plan');
  // Plan uses path-ID ordering; compare exact row contents without relying
  // on builder enumeration, while rejecting duplicates and extra rows.
  const expected=nwGroupDeltaSorted(reassigned,m,x=>x.connectionId),actual=nwGroupDeltaSorted(plan.reassignments,m,x=>x.connectionId);
  if(!eq(expected,actual))nwGroupDeltaFail('alternate plan differs');
 }
 const authority=nwCreateAuthority(authorityBase.world,m),actual=nwGroupDeltaSorted(effects.values(),m);
 for(const e of actual){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const r of edges.values()){
  m.spend();if(!effects.has(r.id)&&(effects.has(r.sourceId)||effects.has(r.targetId)))nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 for(const id of repairGuards){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 for(const row of reassigned){m.spend();nwRequireAuthority(authority,{id:row.connectionId,actor:'automated',action:'rebind'},{defaultAllowed:true,recordOverride:newEdges.get(row.connectionId)});}
 if(!eq(actual,reported))nwGroupDeltaFail('reported effect inventory differs');
 nwValidateRelationships(after,m);
 return actual;
}

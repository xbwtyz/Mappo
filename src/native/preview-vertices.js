import {nwBuildImageWarpMesh} from './engine/preview-renderer.js';
import {nwImageFramePoint} from './engine/world-structure.js';
// RE-12G2: read-only screen guides and unvalidated render substitution.
// No accepted-world mutation, validation, allocation or solver in this module.
import { nwWorldToScreen } from './preview-renderer.js';
export function nwVertexGuide(plan,id){
 if(!id)return null;
 const area=plan.areas.find(a=>a.id===id&&['parcel','building','region','settlement','waterBody'].includes(a.kind));
 const path=plan.roads.find(a=>a.id===id)||plan.paths.find(a=>a.id===id);
 if(!area&&!path)return null;
 const points=[],edges=[];
 function ring(r,p,h,closed){
  const address=i=>({targetId:id,polygonIndex:p,ringIndex:h,vertexIndex:i});
  const key=i=>'p:'+p+':'+h+':'+i;
  for(let i=0;i<r.length;i++){
   points.push({key:key(i),point:r[i],address:closed?address(i):i,editable:closed||i>0&&i<r.length-1,label:closed?'Polygon '+(p+1)+' / '+(h?'hole '+h:'exterior')+' / vertex '+(i+1):'Point '+(i+1)+(i===0||i===r.length-1?' (fixed)':'')});
   if(closed||i<r.length-1){
    const j=(i+1)%r.length;
    edges.push({key:'e:'+p+':'+h+':'+i,a:r[i],b:r[j],address:closed?address(i):i,pointKeys:[key(i),key(j)],label:closed?'Polygon '+(p+1)+' / '+(h?'hole '+h:'exterior')+' / edge '+(i+1):'Segment '+(i+1)});
   }
  }
 }
 if(area)area.polygons.forEach((p,i)=>{ring(p.outer,i,0,true);p.holes.forEach((h,j)=>ring(h,i,j+1,true));});
 else ring(path.points,0,0,false);
 return {id,area:!!area,kind:area?.kind||(plan.roads.includes(path)?'road':'accessPath'),points,edges};
}
export function nwVertexPick(guide,mode,point,camera,width,height,radius=9){
 if(!guide)return null;
 const xy=p=>nwWorldToScreen(p,camera,width,height),rows=mode==='points'?guide.points.filter(p=>p.editable):guide.edges;
 let best=null,min=radius,tied=false;
 for(const row of rows){
  let d;
  if(mode==='points'){const p=xy(row.point);d=Math.hypot(p.x-point.x,p.y-point.y);}
  else{const a=xy(row.a),b=xy(row.b),dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(!l)continue;
   const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l));d=Math.hypot(point.x-a.x-dx*t,point.y-a.y-dy*t);}
  if(d<min-1e-6){best=row;min=d;tied=false;}else if(best&&Math.abs(d-min)<=1e-6)tied=true;
 }
 return tied?null:best;
}
// Project a map click onto the uniquely picked edge. A point beyond either
// endpoint is not a new interior vertex. The engine remains authoritative
// for exact representability, minimum length and relationship validation.
export function nwVertexInsertFraction(edge,point,camera,width,height){
 if(!edge?.a||!edge?.b||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const a=nwWorldToScreen(edge.a,camera,width,height),b=nwWorldToScreen(edge.b,camera,width,height),dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
 if(!Number.isFinite(l)||l<=0)return null;
 const t=((point.x-a.x)*dx+(point.y-a.y)*dy)/l;
 return Number.isFinite(t)&&t>0&&t<1?t:null;
}
// CSS-pixel hit zone, independent of world scale. Do not guess at
// nearly equidistant edges, or create near-endpoint accidental slivers.
export function nwVertexInsertionHit(guide,point,camera,width,height){
 if(!guide||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 let best=null,second=Infinity;
 for(const edge of guide.edges){
  const a=nwWorldToScreen(edge.a,camera,width,height),b=nwWorldToScreen(edge.b,camera,width,height),length=Math.hypot(b.x-a.x,b.y-a.y);
  const fraction=nwVertexInsertFraction(edge,point,camera,width,height);
  if(fraction===null||Math.min(fraction,1-fraction)*length<Math.min(5,length*.2))continue;
  const d=Math.hypot(point.x-(a.x+(b.x-a.x)*fraction),point.y-(a.y+(b.y-a.y)*fraction));
  if(d>14)continue;
  if(!best||d<best.distance){if(best)second=best.distance;best={edge,fraction,distance:d};}else second=Math.min(second,d);
 }
 return best&&second-best.distance>1?best:null;
}
// Shared endpoint union for both detached drawing and submitted movement.
export function nwVertexMovementPoints(guide,keys){
 if(!guide)return [];
 const selected=new Set(keys),pointKeys=new Set(keys);
 for(const e of guide.edges)if(selected.has(e.key))for(const k of e.pointKeys)pointKeys.add(k);
 return guide.points.filter(p=>p.editable&&pointKeys.has(p.key));
}
// Display-only counterpart to the accepted boundary mapping. No pixel edits,
// candidate validation, ownership or history publication occurs while dragging.
export function nwImageBoundaryVisual(area,polygons){
 if(!area.imagery)return {...area,polygons};
 const p=area.imagePlacement,pose=area.imagePose,c=Math.cos(area.imageAngle),s=Math.sin(area.imageAngle);
 const local=ps=>ps.map(poly=>{const ring=r=>r.map(v=>{const x=v.x-pose.x,y=v.y-pose.y;return {x:x*c+y*s,y:-x*s+y*c};});return {outer:ring(poly.outer),holes:poly.holes.map(ring)};});
 const before=local(area.polygons),after=local(polygons),source=p.warp?.polygons??before.map(poly=>({outer:poly.outer.map(v=>nwImageFramePoint(p,v)),holes:poly.holes.map(r=>r.map(v=>nwImageFramePoint(p,v)))}));
 const imagePlacement={...p,warp:{polygons:source}};
 try{return {...area,polygons,imagePlacement,imageWarpMesh:nwBuildImageWarpMesh(imagePlacement,after)};}
 catch(error){if(!['RESOURCE_EXHAUSTED','GEOMETRIC_CONFLICT'].includes(error.diagnostic?.code))throw error;return {...area,polygons};}
}
export function nwVertexVisual(plan,guide,keys,dx,dy){
 if(!guide)return plan;
 const pointKeys=new Set(nwVertexMovementPoints(guide,keys).map(p=>p.key));
 const ring=(r,p,h)=>r.map((v,i)=>pointKeys.has('p:'+p+':'+h+':'+i)?{...v,x:v.x+dx,y:v.y+dy}:v);
 return guide.area?{...plan,areas:plan.areas.map(a=>a.id===guide.id?nwImageBoundaryVisual(a,a.polygons.map((p,i)=>({outer:ring(p.outer,i,0),holes:p.holes.map((h,j)=>ring(h,i,j+1))}))):a)}:
 {...plan,roads:plan.roads.map(a=>a.id===guide.id?{...a,points:ring(a.points,0,0)}:a),paths:plan.paths.map(a=>a.id===guide.id?{...a,points:ring(a.points,0,0)}:a)};
}
export function nwDrawVertexGuide(ctx,guide,mode,keys,camera,width,height,pending=false){
 if(!guide)return;
 const selected=new Set(keys),xy=p=>nwWorldToScreen(p,camera,width,height);
 ctx.save();ctx.globalAlpha=pending?.5:1;
 for(const e of guide.edges){const a=xy(e.a),b=xy(e.b);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineWidth=selected.has(e.key)?4:1.5;ctx.strokeStyle=selected.has(e.key)?'#d48612':'#087b83';ctx.stroke();
  if(mode!=='points'){ctx.beginPath();ctx.arc((a.x+b.x)/2,(a.y+b.y)/2,3.5,0,2*Math.PI);ctx.fillStyle='#faf9f3';ctx.fill();ctx.stroke();}
 }
 for(const v of guide.points){const p=xy(v.point);ctx.beginPath();ctx.arc(p.x,p.y,selected.has(v.key)?6:v.editable?4.5:4,0,2*Math.PI);ctx.fillStyle=!v.editable?'#59636b':selected.has(v.key)?'#f0b44b':'#faf9f3';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=v.editable?'#087b83':'#303b32';ctx.stroke();}
 ctx.restore();
}

// Boundary grips select one complete supporting exterior edge in the
// displayed world/local frame. A contiguous collinear chain is one side;
// never guess between disjoint supporting faces.
export function nwBoundarySide(guide,side,angle=0){
 if(!guide?.area||!['e','w','n','s'].includes(side)||!Number.isFinite(angle))return null;
 const c=Math.cos(angle),s=Math.sin(angle),axis=side==='e'?{x:c,y:s}:side==='w'?{x:-c,y:-s}:side==='n'?{x:-s,y:c}:{x:s,y:-c};
 const exterior=guide.points.filter(p=>p.address.ringIndex===0);
 if(!exterior.length)return null;
 const origin=exterior[0].point,project=p=>(p.x-origin.x)*axis.x+(p.y-origin.y)*axis.y;
 let hi=-Infinity,lo=Infinity;for(const p of exterior){const n=project(p.point);hi=Math.max(hi,n);lo=Math.min(lo,n);}
 const tolerance=Math.max(1e-9,(hi-lo)*1e-10);
 const rows=guide.edges.filter(e=>e.address.ringIndex===0&&Math.abs(project(e.a)-hi)<=tolerance&&Math.abs(project(e.b)-hi)<=tolerance);
 if(rows.length===1)return {edge:rows[0],axis};
 if(rows.length<2||rows.some(e=>e.address.polygonIndex!==rows[0].address.polygonIndex))return null;
 // One connected open chain with precisely two endpoints. All edges
 // already lie on the same supporting line. Preserve every vertex.
 const counts=new Map();
 for(const e of rows)for(const k of e.pointKeys)counts.set(k,(counts.get(k)||0)+1);
 if(counts.size!==rows.length+1||[...counts.values()].filter(n=>n===1).length!==2||[...counts.values()].some(n=>n>2))return null;
 const reached=new Set(rows[0].pointKeys),pending=rows.slice(1);
 while(pending.length){
  const i=pending.findIndex(e=>e.pointKeys.some(k=>reached.has(k)));if(i<0)return null;
  for(const k of pending.splice(i,1)[0].pointKeys)reached.add(k);
 }
 const vertices=guide.points.filter(p=>reached.has(p.key)).map(p=>p.address);
 return {edge:rows[0],edges:rows,vertices,axis};
}
// Exact identity of a physical exterior edge, independent of box axes.
export function nwPhysicalBoundarySide(guide,key){
 if(!guide?.area)return null;
 const edge=guide.edges.find(e=>e.key===key&&e.address.ringIndex===0);
 if(!edge)return null;
 const dx=edge.b.x-edge.a.x,dy=edge.b.y-edge.a.y,length=Math.hypot(dx,dy);
 return length>0&&Number.isFinite(length)?{edge,axis:{x:dy/length,y:-dx/length}}:null;
}
// Keep established box grips for actual supporting sides and add explicit
// midpoint grips for every other exterior edge when screen space permits.
// Courtyard building grips remain whole-footprint affine resize controls.
export function nwExteriorGripLayout(layout,guide,camera,width,height,wholeFootprint=false,denied={}){
 if(!layout)return null;
 const angle=layout.localFrame?.angle??0,covered=new Set(),handles=[];
 for(const h of layout.handles){
  if(denied[h.kind])continue;
  if(h.kind==='scale'&&!wholeFootprint){
   if(h.edge){
    const side=nwBoundarySide(guide,h.edge,angle);if(!side)continue;
    for(const e of side.edges??[side.edge])covered.add(e.key);
   }else if(h.corner&&!nwBoundaryCorner(guide,h.corner,angle))continue;
  }
  handles.push(h);
 }
 if(!wholeFootprint&&!denied.scale&&guide?.area){
  for(const edge of guide.edges){
   if(edge.address.ringIndex!==0||covered.has(edge.key))continue;
   const side=nwPhysicalBoundarySide(guide,edge.key);if(!side)continue;
   const a=nwWorldToScreen(edge.a,camera,width,height),b=nwWorldToScreen(edge.b,camera,width,height),length=Math.hypot(b.x-a.x,b.y-a.y);
   if(length<14)continue; // zoom in to separate tiny adjacent controls
   const anchorX=(a.x+b.x)/2,anchorY=(a.y+b.y)/2,normal={x:side.axis.x,y:-side.axis.y};
   const h={kind:'scale',boundaryKey:edge.key,x:anchorX,y:anchorY,anchorX,anchorY,tangent:Math.atan2(b.y-a.y,b.x-a.x)};
   // Shift the visual grip only when necessary. Its edge identity and
   // normal remain unchanged; a connector shows the actual boundary.
   for(let i=0;i<4&&handles.some(k=>Math.hypot(k.x-h.x,k.y-h.y)<27);i++){h.x+=normal.x*28;h.y+=normal.y*28;}
   if(!handles.some(k=>Math.hypot(k.x-h.x,k.y-h.y)<27))handles.push(Object.freeze(h));
  }
 }
 return {...layout,handles};
}
export function nwBoundaryDisplacement(side,dx,dy){
 const d=dx*side.axis.x+dy*side.axis.y;
 return {dx:d*side.axis.x||0,dy:d*side.axis.y||0};
}
export function nwBoundaryIntent(entity,side,dx,dy,frontage){
 const address=side.edge.address,ring=entity.geometry.polygons[address.polygonIndex].outer,indices=side.vertices?side.vertices.map(v=>v.vertexIndex):[address.vertexIndex,(address.vertexIndex+1)%ring.length],selected=new Set(indices);
 if(['region','settlement','waterBody'].includes(entity.kind)){
  const {polygonIndex}=address;
  return {operation:'container-reshape-polygon',targetId:entity.id,polygons:entity.geometry.polygons.map((p,i)=>i!==polygonIndex?p:{...p,outer:p.outer.map((v,j)=>selected.has(j)?{x:v.x+dx||0,y:v.y+dy||0}:v)})};
 }
 const q=side.vertices?{operation:'vertex-move',vertices:side.vertices,dx,dy}:{operation:'edge-move',edge:address,dx,dy};
 if(entity.kind==='building'&&frontage&&entity.geometry.polygons.length===1&&!entity.geometry.polygons[0].holes.length){
  const n=entity.geometry.polygons[0].outer.length;
  if(address.polygonIndex===frontage.polygonIndex&&indices.some(i=>i===frontage.edgeIndex||i===(frontage.edgeIndex+1)%n))return {operation:'vertex-frontage',edit:q,allowAccessLoss:false};
 }
 return {...q,allowAccessLoss:false};
}

// A corner is two unique supporting exterior edges sharing one vertex.
// Refuse a bounding-box corner with no actual adjacent edge pair.
export function nwBoundaryCorner(guide,corner,angle=0){
 if(!['ne','nw','se','sw'].includes(corner))return null;
 const a=nwBoundarySide(guide,corner[0],angle),b=nwBoundarySide(guide,corner[1],angle);
 if(!a||!b||a.edges||b.edges||a.edge.address.polygonIndex!==b.edge.address.polygonIndex||a.edge.key===b.edge.key||!a.edge.pointKeys.some(k=>b.edge.pointKeys.includes(k)))return null;
 return {sides:[a,b]};
}
function nwCornerDeltas(corner,dx,dy){
 const out=new Map();
 for(const side of corner.sides){
  const d=nwBoundaryDisplacement(side,dx,dy);
  for(const key of side.edge.pointKeys){const old=out.get(key)??{dx:0,dy:0};out.set(key,{dx:old.dx+d.dx,dy:old.dy+d.dy});}
 }
 return out;
}
function nwCornerPolygons(polygons,corner,dx,dy){
 const deltas=nwCornerDeltas(corner,dx,dy);
 return polygons.map((p,i)=>({...p,outer:p.outer.map((v,j)=>{const d=deltas.get('p:'+i+':0:'+j);return d?{...v,x:v.x+d.dx||0,y:v.y+d.dy||0}:v;})}));
}
export function nwCornerVisual(plan,guide,corner,dx,dy){
 return {...plan,areas:plan.areas.map(a=>a.id===guide.id?nwImageBoundaryVisual(a,nwCornerPolygons(a.polygons,corner,dx,dy)):a)};
}
export function nwCornerIntent(entity,corner,dx,dy,frontage){
 if(['region','settlement','waterBody'].includes(entity.kind))return {operation:'container-reshape-polygon',targetId:entity.id,polygons:nwCornerPolygons(entity.geometry.polygons,corner,dx,dy)};
 const q={operation:'corner-move',edges:corner.sides.map(s=>s.edge.address),dx,dy};
 if(entity.kind==='building'&&frontage&&entity.geometry.polygons.length===1&&!entity.geometry.polygons[0].holes.length){
  const n=entity.geometry.polygons[0].outer.length,keys=nwCornerDeltas(corner,dx,dy);
  if(keys.has('p:'+frontage.polygonIndex+':0:'+frontage.edgeIndex)||keys.has('p:'+frontage.polygonIndex+':0:'+((frontage.edgeIndex+1)%n)))return {operation:'vertex-frontage',edit:q,allowAccessLoss:false};
 }
 return q;
}

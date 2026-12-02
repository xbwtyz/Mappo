import { nwWorldToScreen } from './preview-renderer.js';

// Royal Instruments II / I1a: screen-space selection gizmo. The same
// accepted world pivot and existing reviewed rotation/scale gestures are
// used by every corner. Screen layout never grants transaction authority.
export function nwAreaHandleLayout(plan,ids,camera,width,height,customPivot=null){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||
   !Number.isFinite(camera?.zoom)||camera.zoom<=0||
   !Number.isFinite(camera.x)||!Number.isFinite(camera.y)||
   !Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const selected=new Set(ids),found=new Set();
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,areaOnly=true;
 const include=p=>{if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);return true;};
 for(const a of plan.areas){
  if(!selected.has(a.id))continue;
  if(!['parcel','building'].includes(a.kind)||found.has(a.id))return null;
  found.add(a.id);
  for(const poly of a.polygons)for(const p of poly.outer){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
   minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);
  }
 }
 // Use road centreline and junction positions, exactly as the rotation
 // engine resolves its pivot. Road width is not a scaleable dimension.
 for(const road of plan.roads||[]){
  if(!selected.has(road.id))continue;
  if(found.has(road.id)||!road.points?.length||!road.points.every(include))return null;
  found.add(road.id);areaOnly=false;
 }
 for(const junction of plan.junctions||[]){
  if(!selected.has(junction.id))continue;
  if(found.has(junction.id)||!include(junction.position))return null;
  found.add(junction.id);areaOnly=false;
 }
 if(found.size!==selected.size||!Number.isFinite(minX)||areaOnly&&(!(maxX>minX)||!(maxY>minY)))return null;
 const canRotate=areaOnly||ids.length>1||(plan.roads||[]).some(r=>selected.has(r.id));
 if(customPivot!==null&&(!Number.isFinite(customPivot?.x)||!Number.isFinite(customPivot?.y)))return null;
 const pivot=Object.freeze(customPivot===null?{x:(minX+maxX)/2||0,y:(minY+maxY)/2||0}:{x:customPivot.x||0,y:customPivot.y||0});
 const topLeft=nwWorldToScreen({x:minX,y:maxY},camera,width,height),bottomRight=nwWorldToScreen({x:maxX,y:minY},camera,width,height);
 const center=nwWorldToScreen(pivot,camera,width,height);
 if(![topLeft,bottomRight,center].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 // Preserve the true world bounds. A minimum screen-space corner frame
 // avoids colliding handles when the selection is tiny or extremely thin.
 // The center of this visual frame is independent of a custom pivot.
 const cx=(topLeft.x+bottomRight.x)/2,cy=(topLeft.y+bottomRight.y)/2;
 const hx=Math.max(24,(bottomRight.x-topLeft.x)/2),hy=Math.max(24,(bottomRight.y-topLeft.y)/2);
 const corners=[['se',1,1],['nw',-1,-1],['ne',1,-1],['sw',-1,1]];
 const handles=[{kind:'pivot',x:center.x,y:center.y}];
 // Retain the familiar upper rotation handle during the transition.
 if(canRotate)handles.push({kind:'rotate',x:center.x,y:Math.min(topLeft.y-24,center.y-32)});
 const cornerHandles=(kind,extra)=>corners.map(([corner,sx,sy])=>{
  let x=cx+sx*(hx+extra),y=cy+sy*(hy+extra);
  // Avoid a custom pivot occluding a corner. Shift only the screen
  // affordance, never the authoritative bounds or transformation origin.
  if(Math.hypot(x-center.x,y-center.y)<18){x+=sx*32;y+=sy*32;}
  return {kind,corner,x,y};
 });
 // Order is deterministic and legacy kind-based callers still find the
 // upper rotation and bottom-right proportional scale handles first.
 if(areaOnly)handles.push(...cornerHandles('scale',0));
 if(canRotate)handles.push(...cornerHandles('rotate',24));
 for(let i=2;i<handles.length;i++){
  const h=handles[i],sx=h.corner.endsWith('e')?1:-1,sy=h.corner.startsWith('s')?1:-1;
  // Bounded screen-only separation from earlier handles, including a
  // displaced custom pivot. No change to drag origin or world geometry.
  for(let j=0;j<handles.length&&handles.slice(0,i).some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
 }
 // Translation handles are outside the selection and independent of the
 // custom rotation/scale pivot. Avoid all prior hit circles.
 for(const [axis,sx,sy] of [['x',1,0],['y',0,1]]){
  const h={kind:'move',axis,x:cx+sx*(hx+30),y:cy+sy*(hy+30)};
  for(let j=0;j<handles.length&&handles.some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
  handles.push(h);
 }
 for(const handle of handles)Object.freeze(handle);
 return Object.freeze({pivot,targetIds:Object.freeze([...selected].sort()),bounds:Object.freeze({left:topLeft.x,top:topLeft.y,right:bottomRight.x,bottom:bottomRight.y}),handles:Object.freeze(handles)});
}
export function nwPickAreaHandle(layout,point,radius=9,mode='all'){
 if(!['all','rotate','scale'].includes(mode)||!layout||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isFinite(radius)||radius<=0)return null;
 let best=null,distance=radius;
 for(const h of layout.handles){
  if(mode!=='all'&&h.kind!=='pivot'&&h.kind!==mode)continue;
  const d=Math.hypot(point.x-h.x,point.y-h.y);
  if(d<distance||d===distance&&!best){best=h;distance=d;}
 }
 return best;
}
export function nwDrawAreaHandles(ctx,layout,pending=false,mode='all'){
 if(!layout||!['all','rotate','scale'].includes(mode))return;
 const {bounds:b,handles}=layout,pivot=handles[0];
 ctx.save();if(pending)ctx.globalAlpha=.75;ctx.strokeStyle='#087b83';ctx.fillStyle='#faf9f3';ctx.lineWidth=1.5;
 ctx.setLineDash([4,3]);ctx.strokeRect(b.left,b.top,b.right-b.left,b.bottom-b.top);ctx.setLineDash([]);
 for(const h of handles.slice(1)){
  if(mode!=='all'&&h.kind!==mode)continue;
  if(h.kind==='scale'){
   ctx.fillRect(h.x-5,h.y-5,10,10);ctx.strokeRect(h.x-5,h.y-5,10,10);
  }else if(h.kind==='move'){
   ctx.save();ctx.translate(h.x,h.y);if(h.axis==='y')ctx.rotate(-Math.PI/2);
   ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.lineTo(3,-5);ctx.moveTo(8,0);ctx.lineTo(3,5);ctx.moveTo(-8,0);ctx.lineTo(-3,-5);ctx.moveTo(-8,0);ctx.lineTo(-3,5);ctx.stroke();ctx.restore();
  }else if(h.kind==='rotate'&&h.corner){
   // Directional circular-arrow affordance outside each resize corner.
   const angle={nw:Math.PI,ne:-Math.PI/2,se:0,sw:Math.PI/2}[h.corner];
   ctx.save();ctx.translate(h.x,h.y);ctx.rotate(angle);
   ctx.beginPath();ctx.arc(0,0,7,-Math.PI*.85,Math.PI*.55);ctx.stroke();
   const ex=7*Math.cos(Math.PI*.55),ey=7*Math.sin(Math.PI*.55);
   ctx.beginPath();ctx.moveTo(ex+6,ey-1);ctx.lineTo(ex,ey);ctx.lineTo(ex+1,ey-6);ctx.stroke();ctx.restore();
  }else if(h.kind==='rotate'){
   ctx.beginPath();ctx.moveTo(pivot.x,pivot.y);ctx.lineTo(h.x,h.y);ctx.stroke();
   ctx.beginPath();ctx.arc(h.x,h.y,6,0,2*Math.PI);ctx.fill();ctx.stroke();
  }
 }
 ctx.beginPath();ctx.moveTo(pivot.x-5,pivot.y);ctx.lineTo(pivot.x+5,pivot.y);ctx.moveTo(pivot.x,pivot.y-5);ctx.lineTo(pivot.x,pivot.y+5);ctx.stroke();
 ctx.restore();
}

 // Read-only drag sampling in the frozen screen frame. Invert screen Y
 // for world CCW rotation; scale is the positive radial ratio.
export function nwSampleAreaHandle(kind,center,start,point){
 if(!['rotate','scale'].includes(kind)||![center,start,point].every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)))return null;
 const ax=start.x-center.x,ay=center.y-start.y,bx=point.x-center.x,by=center.y-point.y;
 const a=Math.hypot(ax,ay),b=Math.hypot(bx,by);
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<1)return null;
 if(kind==='rotate'){
  if(b<1)return null;
  const angle=Math.atan2(ax*by-ay*bx,ax*bx+ay*by)*180/Math.PI;
  return {angleDegrees:Math.round(angle*1000)/1000||0};
 }
 return {factor:Math.max(.01,Math.min(100,Math.round(b/a*10000)/10000))};
}

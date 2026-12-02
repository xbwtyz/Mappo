import { nwWorldToScreen } from './preview-renderer.js';

// RE-11A: display-only instruments on the accepted area selection.
// Screen-space hit radii are CSS pixels; neither this inventory nor a hit
// grants transaction authority. Future gestures must use the reviewed host.
export function nwAreaHandleLayout(plan,ids,camera,width,height,customPivot=null){
 if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||
   !Number.isFinite(camera?.zoom)||camera.zoom<=0||
   !Number.isFinite(camera.x)||!Number.isFinite(camera.y)||
   !Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
 const selected=new Set(ids),found=new Set();
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const a of plan.areas){
  if(!selected.has(a.id))continue;
  if(!['parcel','building'].includes(a.kind)||found.has(a.id))return null;
  found.add(a.id);
  for(const poly of a.polygons)for(const p of poly.outer){
   if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
   minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);
  }
 }
 if(found.size!==selected.size||!(maxX>minX)||!(maxY>minY))return null;
 if(customPivot!==null&&(!Number.isFinite(customPivot?.x)||!Number.isFinite(customPivot?.y)))return null;
 const pivot=Object.freeze(customPivot===null?{x:(minX+maxX)/2||0,y:(minY+maxY)/2||0}:{x:customPivot.x||0,y:customPivot.y||0});
 const topLeft=nwWorldToScreen({x:minX,y:maxY},camera,width,height),bottomRight=nwWorldToScreen({x:maxX,y:minY},camera,width,height);
 const center=nwWorldToScreen(pivot,camera,width,height);
 if(![topLeft,bottomRight,center].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 // Minimum visual separation, independent of world zoom; the true bounds
 // remain unchanged. Uniform resize follows the outward diagonal.
 let dx=bottomRight.x-center.x,dy=bottomRight.y-center.y;
 if(dx===0&&dy===0){dx=1;dy=1;}
 const length=Math.hypot(dx,dy);
 if(!(length>0)||!Number.isFinite(length))return null;
 const extension=Math.max(length+12,32)/length;
 const handles=[
  {kind:'pivot',x:center.x,y:center.y},
  {kind:'rotate',x:center.x,y:Math.min(topLeft.y-24,center.y-32)},
  {kind:'scale',x:center.x+dx*extension,y:center.y+dy*extension}
 ].map(Object.freeze);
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
 const {bounds:b,handles}=layout,[pivot,rotate,scale]=handles;
 ctx.save();if(pending)ctx.globalAlpha=.75;ctx.strokeStyle='#087b83';ctx.fillStyle='#faf9f3';ctx.lineWidth=1.5;
 ctx.setLineDash([4,3]);ctx.strokeRect(b.left,b.top,b.right-b.left,b.bottom-b.top);ctx.setLineDash([]);
 if(mode!=='scale'){
  ctx.beginPath();ctx.moveTo(pivot.x,pivot.y);ctx.lineTo(rotate.x,rotate.y);ctx.stroke();
  ctx.beginPath();ctx.arc(rotate.x,rotate.y,6,0,2*Math.PI);ctx.fill();ctx.stroke();
 }
 if(mode!=='rotate'){
  ctx.beginPath();ctx.moveTo(b.right,b.bottom);ctx.lineTo(scale.x,scale.y);ctx.stroke();
  ctx.fillRect(scale.x-5,scale.y-5,10,10);ctx.strokeRect(scale.x-5,scale.y-5,10,10);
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

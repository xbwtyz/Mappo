import { nwWorldToScreen,nwScreenToWorld } from './preview-renderer.js';
import {nwPoseBasis} from './world-pose.js';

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
  if(!['parcel','building','region','settlement'].includes(a.kind)||found.has(a.id))return null;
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
 const cornerHandles=(kind,extra)=>corners.map(([corner,sx,sy])=>{
  let x=cx+sx*(hx+extra),y=cy+sy*(hy+extra);
  // Avoid a custom pivot occluding a corner. Shift only the screen
  // affordance, never the authoritative bounds or transformation origin.
  if(Math.hypot(x-center.x,y-center.y)<18){x+=sx*32;y+=sy*32;}
  return {kind,corner,x,y};
 });
 // Four proportional resize corners, one top-right rotation affordance.
 // Removed rotation handles are absent from both drawing and hit testing.
 if(areaOnly)handles.push(...cornerHandles('scale',0));
 if(canRotate)handles.push(cornerHandles('rotate',24).find(h=>h.corner==='ne'));
 for(let i=1;i<handles.length;i++){
  const h=handles[i],sx=h.corner.endsWith('e')?1:-1,sy=h.corner.startsWith('s')?1:-1;
  // Bounded screen-only separation from earlier handles, including a
  // displaced custom pivot. No change to drag origin or world geometry.
  for(let j=0;j<handles.length&&handles.slice(0,i).some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
 }
 // Edge grips use the scale family, with explicit axis metadata.
 if(areaOnly)for(const [edge,sx,sy] of [['e',1,0],['w',-1,0],['n',0,-1],['s',0,1]]){
  const h={kind:'scale',edge,x:cx+sx*Math.max(32,hx),y:cy+sy*Math.max(32,hy)};
  for(let j=0;j<handles.length&&handles.some(p=>Math.hypot(h.x-p.x,h.y-p.y)<19);j++){h.x+=sx*24;h.y+=sy*24;}
  handles.push(h);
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
// Local scale frame is available only for a single building. The selected
// pose defines the axes; pivot remains the same authoritative world point.
function nwLocalFramePoint(p,angle,inverse=false){
 const {cos:c,sin:s}=nwPoseBasis(angle);
 return inverse?{x:c*p.x+s*p.y,y:-s*p.x+c*p.y}:{x:c*p.x-s*p.y,y:s*p.x+c*p.y};
}
function nwLocalScreenPoint(p,frame,inverse=false){
 const {cos:c,sin:s}=nwPoseBasis(frame.angle),x=p.x-frame.width/2,y=p.y-frame.height/2;
 return {x:frame.width/2+c*x+(inverse?-s:s)*y,y:frame.height/2+(inverse?s:-s)*x+c*y};
}
export function nwLocalScaleLayout(plan,ids,camera,width,height,angle,customPivot=null,unified=false){
 if(ids.length!==1||!Number.isFinite(angle))return null;
 const area=plan.areas.find(a=>a.id===ids[0]&&a.kind==='building');if(!area)return null;
 const world=nwAreaHandleLayout(plan,ids,camera,width,height,customPivot);if(!world)return null;
 const local=p=>nwLocalFramePoint(p,angle,true);
 const frame={angle,width,height,camera:{...camera,...local(camera)}};
 const transformed={areas:[{...area,polygons:area.polygons.map(p=>({outer:p.outer.map(local),holes:p.holes.map(r=>r.map(local))}))}],roads:[],junctions:[]};
 const base=nwAreaHandleLayout(transformed,ids,frame.camera,width,height,local(world.pivot));if(!base)return null;
 const handles=base.handles.filter(h=>h.kind==='pivot'||h.kind==='scale').map(h=>Object.freeze({...h,...nwLocalScreenPoint(h,frame)}));
 if(unified)for(const old of world.handles.filter(h=>h.kind==='move'||h.kind==='rotate')){
  const h={...old},sx=h.kind==='rotate'||h.axis==='x'?1:0,sy=h.kind==='rotate'?-1:h.axis==='y'?1:0;
  // Local grips and world move/rotation controls must not occupy the
  // same hit circle after frame projection. Shift affordances only.
  for(let i=0;i<=handles.length&&handles.some(p=>Math.hypot(p.x-h.x,p.y-h.y)<19);i++){h.x+=24*sx;h.y+=24*sy;}
  handles.push(Object.freeze(h));
 }
 return {...world,localFrame:{...frame,bounds:base.bounds},handles};
}
// Boundary grips follow a building's physical axes, independent of
// numeric scale space. A zero pose retains the ordinary world layout.
export function nwBoundaryHandleLayout(plan,ids,camera,width,height,pivot,poseAngle=0){
 return ids.length===1&&poseAngle!==0&&plan.areas.some(a=>a.id===ids[0]&&a.kind==='building')
  ?nwLocalScaleLayout(plan,ids,camera,width,height,poseAngle,pivot,true)
  :nwAreaHandleLayout(plan,ids,camera,width,height,pivot);
}
export function nwPickAreaHandle(layout,point,radius=9,mode='all'){
 if(!['all','rotate','scale'].includes(mode)||!layout||!Number.isFinite(point?.x)||!Number.isFinite(point?.y)||!Number.isFinite(radius)||radius<=0)return null;
 let best=null,distance=Infinity;
 for(const h of layout.handles){
  if(mode!=='all'&&h.kind!=='pivot'&&h.kind!==mode)continue;
  const d=Math.hypot(point.x-h.x,point.y-h.y);
  const limit=h.boundaryKey&&radius===9?14:h.kind==='pivot'&&radius===9&&layout.handles.some(v=>v.kind==='rotate'||v.kind==='scale')?13:radius;
  if(d<=limit&&(d<distance||d===distance&&!best)){best=h;distance=d;}
 }
 return best;
}
export function nwDrawAreaHandles(ctx,layout,pending=false,mode='all'){
 if(!layout||!['all','rotate','scale'].includes(mode))return;
 const f=layout.localFrame,b=f?.bounds??layout.bounds,handles=f?layout.handles.map(h=>({...h,...nwLocalScreenPoint(h,f,true)})):layout.handles,pivot=handles[0];
 ctx.save();if(f){ctx.translate(f.width/2,f.height/2);ctx.rotate(-f.angle);ctx.translate(-f.width/2,-f.height/2);}if(pending)ctx.globalAlpha=.75;ctx.strokeStyle='#087b83';ctx.fillStyle='#faf9f3';ctx.lineWidth=1.5;
 ctx.setLineDash([4,3]);ctx.strokeRect(b.left,b.top,b.right-b.left,b.bottom-b.top);ctx.setLineDash([]);
 for(const h of handles.slice(1)){
  if(mode!=='all'&&h.kind!==mode)continue;
  if(h.kind==='scale'){
   if(h.boundaryKey){
    const anchor=f?nwLocalScreenPoint({x:h.anchorX,y:h.anchorY},f,true):{x:h.anchorX,y:h.anchorY};
    if(Math.hypot(anchor.x-h.x,anchor.y-h.y)>1){ctx.beginPath();ctx.moveTo(anchor.x,anchor.y);ctx.lineTo(h.x,h.y);ctx.stroke();}
    ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.tangent+(f?.angle??0));ctx.fillRect(-8,-4,16,8);ctx.strokeRect(-8,-4,16,8);ctx.restore();continue;
   }
   const w=h.edge&&['n','s'].includes(h.edge)?14:h.edge?7:10;
   const height=h.edge&&['e','w'].includes(h.edge)?14:h.edge?7:10;
   ctx.fillRect(h.x-w/2,h.y-height/2,w,height);ctx.strokeRect(h.x-w/2,h.y-height/2,w,height);
  }else if(h.kind==='move'){
   ctx.save();ctx.translate(h.x,h.y);if(f)ctx.rotate(f.angle);if(h.axis==='y')ctx.rotate(-Math.PI/2);
   ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.lineTo(3,-5);ctx.moveTo(8,0);ctx.lineTo(3,5);ctx.moveTo(-8,0);ctx.lineTo(-3,-5);ctx.moveTo(-8,0);ctx.lineTo(-3,5);ctx.stroke();ctx.restore();
  }else if(h.kind==='rotate'){
   // The single circular arrow and guide identify the true pivot.
   ctx.beginPath();ctx.moveTo(pivot.x,pivot.y);ctx.lineTo(h.x,h.y);ctx.stroke();
   ctx.save();ctx.translate(h.x,h.y);ctx.rotate(-Math.PI/2);
   ctx.beginPath();ctx.arc(0,0,7,-Math.PI*.85,Math.PI*.55);ctx.stroke();
   const ex=7*Math.cos(Math.PI*.55),ey=7*Math.sin(Math.PI*.55);
   ctx.beginPath();ctx.moveTo(ex+6,ey-1);ctx.lineTo(ex,ey);ctx.lineTo(ex+1,ey-6);ctx.stroke();ctx.restore();
  }
 }
 // A high-contrast 18px target, with a 13px capture radius.
 if(handles.some(h=>h.kind==='rotate'||h.kind==='scale')){
  ctx.beginPath();ctx.arc(pivot.x,pivot.y,9,0,2*Math.PI);ctx.fillStyle='#faf9f3';ctx.fill();ctx.strokeStyle='#087b83';ctx.stroke();
  ctx.beginPath();ctx.moveTo(pivot.x-6,pivot.y);ctx.lineTo(pivot.x+6,pivot.y);ctx.moveTo(pivot.x,pivot.y-6);ctx.lineTo(pivot.x,pivot.y+6);ctx.stroke();
 }else{
  ctx.beginPath();ctx.moveTo(pivot.x-5,pivot.y);ctx.lineTo(pivot.x+5,pivot.y);ctx.moveTo(pivot.x,pivot.y-5);ctx.lineTo(pivot.x,pivot.y+5);ctx.stroke();
 }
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

export function nwAxisScaleGrip(layout,handle,camera,width,height,customPivot=false){
 if(!layout||handle?.kind!=='scale'||(!handle.edge&&!handle.corner))return null;
 if(layout.localFrame){
  const f=layout.localFrame,localPivot=nwLocalFramePoint(layout.pivot,f.angle,true),localHandle={...handle,...nwLocalScreenPoint(handle,f,true)};
  const grip=nwAxisScaleGrip({pivot:localPivot,bounds:f.bounds},localHandle,f.camera,width,height,customPivot);
  if(!grip)return null;
  return {...grip,pivot:nwLocalFramePoint(grip.pivot,f.angle),localFrame:f};
 }
 const side=handle.edge||handle.corner,b=layout.bounds;
 const axisX=side.includes('e')||side.includes('w'),axisY=side.includes('n')||side.includes('s');
 const anchor={x:side.includes('e')?b.left:side.includes('w')?b.right:(b.left+b.right)/2,y:side.includes('n')?b.bottom:side.includes('s')?b.top:(b.top+b.bottom)/2};
 const pivot=customPivot?layout.pivot:nwScreenToWorld(anchor,camera,width,height),center=nwWorldToScreen(pivot,camera,width,height);
 if(axisX&&Math.abs(handle.x-center.x)<1||axisY&&Math.abs(handle.y-center.y)<1)return null;
 return {pivot:{x:pivot.x||0,y:pivot.y||0},center,axisX,axisY};
}
export function nwSampleAxisScale(grip,start,point){
 if(!grip||![grip.center,start,point].every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)))return null;
 if(grip.localFrame){start=nwLocalScreenPoint(start,grip.localFrame,true);point=nwLocalScreenPoint(point,grip.localFrame,true);}
 const factor=(a,b,c)=>Math.max(.01,Math.min(100,Math.round((b-c)/(a-c)*10000)/10000));
 return {factorX:grip.axisX?factor(start.x,point.x,grip.center.x):1,factorY:grip.axisY?factor(start.y,point.y,grip.center.y):1};
}

// A pivot grip is presentation-only. Sample displacement in the frozen
// camera, retaining the initial pointer offset instead of snapping the
// pivot to the pointer on the first movement. No world record is changed.
export function nwSamplePivotDrag(pivot,start,point,zoom,limit){
 if(![pivot,start,point].every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y))||
    !Number.isFinite(zoom)||zoom<=0||!Number.isFinite(limit)||limit<=0)return null;
 const x=pivot.x+(point.x-start.x)/zoom,y=pivot.y-(point.y-start.y)/zoom;
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>limit||Math.abs(y)>limit)return null;
 return {x:x||0,y:y||0};
}

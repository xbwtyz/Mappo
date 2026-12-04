// RE-13A: bounded, presentation-only geometry attraction. No solver,
// accepted state mutation, connection creation or validity guarantee.
import { nwWorldToScreen } from './preview-renderer.js';
export const NW_SNAP_LIMIT=2048;
const kinds=['vertex','midpoint','edge'];
const point=p=>({x:p.x,y:p.y});
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const mm=x=>Math.round(x*1000)/1000||0;
export function nwSnapInventory(plan,excluded,camera,width,height,radiusMetres,pixelCap=0){
 if(!Number.isFinite(radiusMetres)||radiusMetres<.001||radiusMetres>100||!Number.isFinite(pixelCap)||pixelCap<0||pixelCap>256||pixelCap>0&&pixelCap<2||!camera||!Number.isFinite(camera.zoom)||!(camera.zoom>0))return null;
 const radius=pixelCap?Math.min(radiusMetres,pixelCap/camera.zoom):radiusMetres;
 const skip=new Set(excluded),rows=[];
 // Only features near the captured viewport can be reached during this
 // gesture. Long edges crossing it remain eligible, even with offscreen ends.
 const pad=radius,left=camera.x-width/(2*camera.zoom)-pad,right=camera.x+width/(2*camera.zoom)+pad,bottom=camera.y-height/(2*camera.zoom)-pad,top=camera.y+height/(2*camera.zoom)+pad;
 let overflow=false;
 function add(id,key,a,b=null){
  if(overflow)return;
  if(Math.max(a.x,b?.x??a.x)<left||Math.min(a.x,b?.x??a.x)>right||Math.max(a.y,b?.y??a.y)<bottom||Math.min(a.y,b?.y??a.y)>top)return;
  if(rows.length===NW_SNAP_LIMIT){overflow=true;return;}
  rows.push({id,key,a:point(a),...(b?{b:point(b)}:{})});
 }
 function ring(id,key,r,closed){
  for(let i=0;i<r.length&&!overflow;i++){
   add(id,key+':v'+i,r[i]);if(closed||i<r.length-1)add(id,key+':e'+i,r[i],r[(i+1)%r.length]);
  }
 }
 for(const a of plan.areas){if(overflow)break;if(skip.has(a.id)||!['parcel','building'].includes(a.kind))continue;
  for(const [i,p] of a.polygons.entries()){ring(a.id,'p'+i+':r0',p.outer,true);for(const [j,h] of p.holes.entries())ring(a.id,'p'+i+':r'+(j+1),h,true);}
 }
 for(const records of [plan.roads,plan.paths])for(const a of records){if(overflow)break;if(!skip.has(a.id))ring(a.id,'path',a.points,false);}
 for(const a of plan.junctions){if(overflow)break;if(!skip.has(a.id))add(a.id,'junction',a.position);}
 // Never choose from an arbitrary truncated inventory.
 return {rows:overflow?[]:rows,overflow,radius,radiusMetres,pixelCap,zoom:camera.zoom};
}
export function nwSnapAnchor(points,grab){
 let best=null,d=Infinity;
 for(const p of points){if(!finite(p))continue;const n=Math.hypot(p.x-grab.x,p.y-grab.y);if(n<d||(n===d&&best&&(p.x<best.x||p.x===best.x&&p.y<best.y))){best=p;d=n;}}
 return best?point(best):null;
}
export function nwSnapMovingAnchor(descriptor,grab){
 const points=[];
 for(const a of descriptor.areas)for(const p of a.polygons)points.push(...p.outer,...p.holes.flat());
 for(const r of descriptor.roads)for(const [i,p] of r.record.points.entries())if(r.all||i===0&&r.first||i===r.record.points.length-1&&r.last)points.push(p);
 for(const j of descriptor.junctions)points.push(j.position);
 return nwSnapAnchor(points,grab);
}
export function nwSnapDisplacement(inventory,anchor,delta,mode='all',axis='free'){
 if(!inventory||inventory.overflow||!finite(anchor)||!Number.isFinite(delta.dx)||!Number.isFinite(delta.dy)||!['all','points','edges'].includes(mode))return null;
 const raw={x:anchor.x+delta.dx,y:anchor.y+delta.dy},limit=inventory.radius;
 let best=null;
 function consider(row,kind,p){
  if(!finite(p))return;
  // Locked axes stay locked: target must be reachable to sub-mm precision.
  if(axis==='x'&&Math.abs(p.y-raw.y)>.0005||axis==='y'&&Math.abs(p.x-raw.x)>.0005)return;
  const dx=axis==='y'?0:mm(p.x-anchor.x),dy=axis==='x'?0:mm(p.y-anchor.y);
  const d=Math.hypot(p.x-raw.x,p.y-raw.y);
  if(d>limit||Math.abs(dx)>100||Math.abs(dy)>100)return;
  // Point targets otherwise almost always lose to the projection onto
  // their own supporting edge. Give them a small inner capture zone;
  // outside it, choose nearest as before. Rank by a total ordering,
  // independent of inventory traversal order.
  const tier=mode==='all'&&kind!=='edge'&&d<=inventory.radiusMetres/2?0:1;
  const rank=kinds.indexOf(kind),key=row.id+'|'+row.key;
  if(!best||tier<best.tier||tier===best.tier&&(d<best.distance||d===best.distance&&(rank<best.rank||rank===best.rank&&key<best.key)))best={dx,dy,distance:d,tier,rank,key,kind,targetId:row.id,target:point(p),source:{x:anchor.x+dx,y:anchor.y+dy}};
 }
 for(const row of inventory.rows){
  const a=row.a,b=row.b;
  if(!b){if(mode!=='edges')consider(row,'vertex',a);continue;}
  if(mode!=='edges')consider(row,'midpoint',{x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  if(mode==='points')continue;
  const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;if(!l)continue;
  let t=((raw.x-a.x)*dx+(raw.y-a.y)*dy)/l;
  if(axis==='x'){if(dy)t=(raw.y-a.y)/dy;else if(Math.abs(raw.y-a.y)>.0005)continue;}
  if(axis==='y'){if(dx)t=(raw.x-a.x)/dx;else if(Math.abs(raw.x-a.x)>.0005)continue;}
  if(t<=0||t>=1)continue;
  consider(row,'edge',{x:a.x+t*dx,y:a.y+t*dy});
 }
 return best;
}
export function nwDrawSnap(ctx,snap,camera,width,height){
 if(!snap)return;
 const p=nwWorldToScreen(snap.target,camera,width,height);
 ctx.save();ctx.strokeStyle='#087b83';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-10,p.y);ctx.lineTo(p.x+10,p.y);ctx.moveTo(p.x,p.y-10);ctx.lineTo(p.x,p.y+10);ctx.stroke();
 ctx.strokeRect(p.x-4,p.y-4,8,8);ctx.font='12px system-ui,sans-serif';ctx.fillStyle='#faf9f3';const label='Snap: '+snap.kind;ctx.fillRect(p.x+12,p.y-17,ctx.measureText(label).width+10,20);ctx.fillStyle='#075c87';ctx.fillText(label,p.x+17,p.y-3);ctx.restore();
}


// Rotation attraction uses degrees, independent of camera zoom. The
// selected reference is the longest world-space exterior edge, with a
// stable direction tie-break; nearby stationary directions come from the
// same bounded viewport inventory as positional snapping.
const wrapAngle=a=>((a+180)%360+360)%360-180;
export function nwAngularReference(areas){
 let best=null;
 for(const a of areas)for(const poly of a.polygons)for(let i=0;i<poly.outer.length;i++){
  const p=poly.outer[i],q=poly.outer[(i+1)%poly.outer.length],len=Math.hypot(q.x-p.x,q.y-p.y),angle=((Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI)%180+180)%180;
  if(len>0&&(!best||len>best.len||len===best.len&&angle<best.angle))best={len,angle};
 }
 return best?.angle??null;
}
export function nwAngularSnap(raw,mode,step,tolerance,reference,inventory){
 if(!Number.isFinite(raw)||!['increment','geometry','both'].includes(mode)||!Number.isFinite(tolerance)||tolerance<.1||tolerance>45)return null;
 let best=null;
 function add(angle,kind,key){
  angle=wrapAngle(angle);const distance=Math.abs(wrapAngle(angle-raw));if(distance>tolerance)return;
  if(!best||distance<best.distance||distance===best.distance&&key<best.key)best={angleDegrees:Math.round(angle*1000)/1000||0,kind,distance,key};
 }
 if(mode!=='geometry'&&Number.isFinite(step)&&step>=.1&&step<=180)add(Math.round(raw/step)*step,'increment','1');
 if(mode!=='increment'&&Number.isFinite(reference)&&inventory&&!inventory.overflow)for(const row of inventory.rows){
  if(!row.b)continue;const dx=row.b.x-row.a.x,dy=row.b.y-row.a.y;if(!dx&&!dy)continue;
  const angle=Math.atan2(dy,dx)*180/Math.PI-reference;
  // Nearest parallel/perpendicular direction, including reverse orientation.
  const turns=Math.round((raw-angle)/90),target=angle+90*turns;
  add(target,Math.abs(turns%2)===0?'parallel':'perpendicular','0|'+row.id+'|'+row.key);
 }
 return best;
}

// Junction-only topology attraction: identity, not approximate coordinate
// matching. No solver, mutation or topology authorization during sampling.
// Independent of ordinary grid/geometry snap modes; cap at 12 pixels / 2m.
export function nwWeldSnapInventory(plan,sourceId,allowed,camera,width,height){
 if(!camera||!Number.isFinite(camera.zoom)||camera.zoom<=0||!Number.isFinite(width)||!Number.isFinite(height))return null;
 const radius=Math.min(2,12/camera.zoom),rows=[];
 for(const j of plan.junctions){
  if(j.id===sourceId||!allowed.has(j.id)||!finite(j.position))continue;
  const p=nwWorldToScreen(j.position,camera,width,height);
  if(p.x<0||p.x>width||p.y<0||p.y>height)continue;
  if(rows.length===NW_SNAP_LIMIT)return null;
  rows.push({id:j.id,point:point(j.position)});
 }
 return {radius,rows};
}
export function nwWeldSnap(inventory,anchor,delta,axis='free'){
 if(!inventory||!finite(anchor)||!Number.isFinite(delta.dx)||!Number.isFinite(delta.dy))return null;
 const raw={x:anchor.x+delta.dx,y:anchor.y+delta.dy};let hit=null;
 for(const row of inventory.rows){
  const p=row.point,dx=p.x-anchor.x,dy=p.y-anchor.y;
  if(axis==='x'&&dy!==0||axis==='y'&&dx!==0||Math.hypot(p.x-raw.x,p.y-raw.y)>inventory.radius)continue;
  // Ambiguous targets deliberately do not auto-weld.
  if(hit)return null;
  hit={kind:'junction weld',targetId:row.id,target:point(p),source:point(p),dx,dy};
 }
 return hit;
}

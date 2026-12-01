// RE-8C: presentation only. Resolve evidence against accepted world/plan,
// never reconstruct failed candidate geometry or infer relation endpoints.
import { nwGetDiagnostic,nwGetDiagnosticCauses } from './world-diagnostic.js';
import { nwWorldToScreen } from './preview-renderer.js';
const nwDiagnosticColors=Object.freeze({geometry:'#c43531',relationship:'#a76612',authority:'#526d99',candidate:'#8b4b8f',retirement:'#bb5425'});
const nwDiagnosticPriority=['retirement','authority','geometry','relationship','candidate'];
export function nwBuildDiagnosticOverlay(view,error=null,review=null){
 if(!view)return null;
 const diagnostic=nwGetDiagnostic(error),causes=nwGetDiagnosticCauses(error);
 const categories=new Map(),unlocated=new Set();
 const add=(id,category)=>{
  const old=categories.get(id);
  if(!old||nwDiagnosticPriority.indexOf(category)<nwDiagnosticPriority.indexOf(old))categories.set(id,category);
 };
 if(diagnostic){
  const allowed=new Set(diagnostic.affectedRecordIds);
  for(const d of causes)if(Object.hasOwn(nwDiagnosticColors,d.category))for(const id of d.affectedRecordIds)if(allowed.has(id))add(id,d.category);
  for(const id of diagnostic.affectedRecordIds)if(!categories.has(id))add(id,Object.hasOwn(nwDiagnosticColors,diagnostic.category)?diagnostic.category:'candidate');
 }
 const retired=review?.effects.filter(e=>e.action==='retire')||[];
 for(const e of retired)add(e.id,'retirement');
 if(!diagnostic&&!retired.length)return null;
 const plan=view.plan,records=[];
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const include=(p,r=0)=>{minX=Math.min(minX,p.x-r);minY=Math.min(minY,p.y-r);maxX=Math.max(maxX,p.x+r);maxY=Math.max(maxY,p.y+r);};
 for(const [kind,rows] of [['area',plan.areas],['line',plan.roads],['line',plan.paths],['point',plan.junctions]])for(const row of rows){
  if(!categories.has(row.id))continue;
  records.push(Object.freeze({kind,row,category:categories.get(row.id)}));categories.delete(row.id);
  if(kind==='area')for(const p of row.polygons)for(const q of p.outer)include(q);
  else if(kind==='line')for(const p of row.points)include(p,row.width/2);
  else include(row.position,2);
 }
 for(const id of categories.keys())unlocated.add(id);
 const bounds=records.length?Object.freeze({minX,minY,maxX,maxY}):null;
 return Object.freeze({diagnostic,causes,records:Object.freeze(records),unlocatedCount:unlocated.size,retirementCount:retired.length,bounds});
}
export function nwDrawDiagnosticOverlay(ctx,overlay,camera,width,height){
 if(!overlay?.records.length)return;
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 function trace(points,close=false){
  const p=xy(points[0]);ctx.moveTo(p.x,p.y);
  for(const v of points.slice(1)){const q=xy(v);ctx.lineTo(q.x,q.y);}
  if(close)ctx.closePath();
 }
 ctx.save();
 for(const {kind,row,category} of overlay.records){
  ctx.beginPath();ctx.strokeStyle=nwDiagnosticColors[category];ctx.fillStyle=nwDiagnosticColors[category];
  ctx.setLineDash(category==='retirement'?[6,4]:[4,3]);ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
  if(kind==='area'){for(const p of row.polygons){trace(p.outer,true);for(const hole of p.holes)trace(hole,true);}ctx.globalAlpha=.14;ctx.fill('evenodd');ctx.globalAlpha=1;ctx.stroke();}
  else if(kind==='line'){trace(row.points);ctx.lineWidth=Math.max(4,row.width*camera.zoom+4);ctx.globalAlpha=.65;ctx.stroke();ctx.globalAlpha=1;}
  else{const p=xy(row.position);ctx.arc(p.x,p.y,10,0,2*Math.PI);ctx.stroke();}
 }
 ctx.restore();
}

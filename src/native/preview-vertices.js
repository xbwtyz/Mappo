// RE-12G2: read-only screen guides and unvalidated render substitution.
// No accepted-world mutation, validation, allocation or solver in this module.
import { nwWorldToScreen } from './preview-renderer.js';
export function nwVertexGuide(plan,id){
 if(!id)return null;
 const area=plan.areas.find(a=>a.id===id&&['parcel','building','region','settlement'].includes(a.kind));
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
export function nwVertexVisual(plan,guide,keys,dx,dy){
 if(!guide)return plan;
 const selected=new Set(keys),pointKeys=new Set();
 for(const p of guide.points)if(p.editable&&selected.has(p.key))pointKeys.add(p.key);
 for(const e of guide.edges)if(selected.has(e.key))for(const k of e.pointKeys)if(guide.points.some(p=>p.key===k&&p.editable))pointKeys.add(k);
 const ring=(r,p,h)=>r.map((v,i)=>pointKeys.has('p:'+p+':'+h+':'+i)?{...v,x:v.x+dx,y:v.y+dy}:v);
 return guide.area?{...plan,areas:plan.areas.map(a=>a.id===guide.id?{...a,polygons:a.polygons.map((p,i)=>({outer:ring(p.outer,i,0),holes:p.holes.map((h,j)=>ring(h,i,j+1))}))}:a)}:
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

// RE-11E: read-only functional frontage guides; never grant edit authority.
import { nwWorldToScreen } from './preview-renderer.js';
import { nwPosePoint } from './world-pose.js';
import { nwOrientation } from './world-geometry.js';
import { nwCreateStructureMeter } from './world-structure.js';

export function nwFrontageGuide(view,id){
 const w=view.document.project.world,b=w.entities.find(e=>e.id===id);
 if(b?.kind!=='building'||b.payload.functionalClass!=='access-required'||b.payload.ports.length!==1)return null;
 const bindings=w.relations.filter(r=>r.kind==='access-binding'&&r.sourceId===id);
 if(bindings.length!==1)return null;
 const binding=bindings[0],port=b.payload.ports[0],path=w.entities.find(e=>e.id===binding.targetId);
 if(path?.kind!=='accessPath'||binding.payload.entrance.key!==port.key||
    w.relations.filter(r=>r.kind==='access-binding'&&r.targetId===path.id).length!==1||
    w.relations.filter(r=>r.kind==='connection'&&r.sourceId===path.id).length!==1)return null;
 const area=view.plan.areas.find(a=>a.id===id);if(!area)return null;
 const m=nwCreateStructureMeter(),edges=[],matches=[];
 const on=(a,d,p)=>nwOrientation(a,d,p,m)===0&&p.x>=Math.min(a.x,d.x)&&p.x<=Math.max(a.x,d.x)&&p.y>=Math.min(a.y,d.y)&&p.y<=Math.max(a.y,d.y);
 for(const [polygonIndex,poly] of b.geometry.polygons.entries()){
  const outer=poly.outer,world=area.polygons[polygonIndex].outer;
  for(let edgeIndex=0;edgeIndex<outer.length;edgeIndex++){
   const i=(edgeIndex+1)%outer.length,a=world[edgeIndex],d=world[i],dx=d.x-a.x,dy=d.y-a.y,len=Math.hypot(dx,dy);
   const edge={polygonIndex,edgeIndex,a,b:d,mid:{x:(a.x+d.x)/2,y:(a.y+d.y)/2},normal:{x:dy/len,y:-dx/len}};
   edges.push(edge);if(on(outer[edgeIndex],outer[i],port.point))matches.push(edge);
  }
  for(const ring of poly.holes)for(let i=0;i<ring.length;i++)if(on(ring[i],ring[(i+1)%ring.length],port.point))matches.push(null);
 }
 return {targetId:id,edges,current:matches.length===1?matches[0]:null,entrance:nwPosePoint(port.point,b.geometry.transform)};
}
export function nwPickFrontageEdge(guide,point,camera,width,height,radius=8){
 if(!guide)return null;
 let best=null,min=radius,tied=false;
 for(const edge of guide.edges){
  const a=nwWorldToScreen(edge.a,camera,width,height),b=nwWorldToScreen(edge.b,camera,width,height),dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;
  if(l===0)continue;
  const t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/l)),d=Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy);
  if(d<min-1e-6){best=edge;min=d;tied=false;}else if(best&&Math.abs(d-min)<=1e-6)tied=true;
 }
 return tied?null:best;
}
export function nwDrawFrontageGuide(ctx,guide,selected,camera,width,height,picking=false){
 if(!guide)return;
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 function line(edge,color,weight,arrow,origin){
  if(!edge)return;
  const a=xy(edge.a),b=xy(edge.b),p=xy(origin||edge.mid),dx=edge.normal.x,dy=-edge.normal.y;
  ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  if(arrow){const x=p.x+dx*22,y=p.y+dy*22;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(x,y);ctx.moveTo(x-dx*6-dy*4,y-dy*6+dx*4);ctx.lineTo(x,y);ctx.lineTo(x-dx*6+dy*4,y-dy*6-dx*4);ctx.stroke();}
 }
 ctx.save();
 if(picking)for(const edge of guide.edges)line(edge,'#8c8271',1,false);
 if(guide.current)line(guide.current,'#087b83',3,true,guide.entrance);
 if(selected)line(selected,'#a45d12',3,true);
 ctx.restore();
}

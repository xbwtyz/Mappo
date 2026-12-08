// RW-01 detached route-to-bank construction. No retained second centreline.
import {NW_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter} from '../engine/world-structure.js';
import {nwValidateAreaShape} from '../engine/world-geometry.js';
import {NwDiagnosticError} from '../engine/world-diagnostic.js';
import {nwOwnPortableData} from './portable-data.js';
function fail(message){throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Royal river banks: '+message,{},'waters');}
export function nwConstructRiverBanks(route,width,m=nwCreateStructureMeter()){
 if(!nwIsNativeWorkMeter(m))fail('native meter required');const points=nwOwnPortableData(route,m);
 if(!Array.isArray(points)||points.length<2||points.length>NW_LIMITS.path||2*points.length>NW_LIMITS.vertices)fail('route exceeds existing path or bank vertex bounds');
 if(!Number.isFinite(width)||Object.is(width,-0)||width<.01||width>NW_LIMITS.coordinate)fail('width range');
 for(const p of points){m.spend();if(!p||Object.keys(p).sort().join('|')!=='x|y'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)fail('route coordinate');}
 const dirs=[];for(let i=1;i<points.length;i++){m.spend();const x=points[i].x-points[i-1].x,y=points[i].y-points[i-1].y,length=Math.hypot(x,y);if(length<.01)fail('short route segment');dirs.push({x:x/length,y:y/length,length});}
 function bank(side){return points.map((p,i)=>{
  m.spend();const a=dirs[Math.max(0,i-1)],b=dirs[Math.min(i,dirs.length-1)],r=side*width/2;
  if(i===0||i===points.length-1)return {x:p.x-a.y*r,y:p.y+a.x*r};
  const cross=a.x*b.y-a.y*b.x,dot=a.x*b.x+a.y*b.y;
  if(cross===0){if(dot<=0)fail('reversing route');return {x:p.x-a.y*r,y:p.y+a.x*r};}
  // Intersect the two offset support lines; finite miter joins and flat caps.
  const dx=(-b.y+a.y)*r,dy=(b.x-a.x)*r,t=(dx*b.y-dy*b.x)/cross;
  if(!Number.isFinite(t)||Math.abs(t)>Math.min(a.length,b.length))fail('bend consumes adjacent segment; widen bend or reduce width');
  return {x:p.x-a.y*r+t*a.x,y:p.y+a.x*r+t*a.y};
 });}
 const clean=p=>({x:p.x===0?0:p.x,y:p.y===0?0:p.y}),geometry={kind:'area',z:0,polygons:[{outer:[...bank(-1),...bank(1).reverse()].map(clean),holes:[]}]};
 nwValidateAreaShape({geometry},m);return geometry;
}

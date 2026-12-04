// RE-18: read-only planar measurements. No world mutation or solver.
import {NwDiagnosticError} from './world-diagnostic.js';
import {NW_LIMITS,nwCreateStructureMeter} from './world-structure.js';
import {nwSegmentRelation} from './world-geometry.js';
import {nwWorldToScreen} from './preview-renderer.js';
export const NW_SURVEY_LIMIT=64;
function nwSurveyFail(s){throw new NwDiagnosticError('INVALID_INPUT','Royal Surveyor: '+s,{},'inspection');}
function nwSurveyPoint(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=NW_LIMITS.coordinate&&Math.abs(p.y)<=NW_LIMITS.coordinate;}
function nwSurveyDistance(a,b){return Math.hypot(b.x-a.x,b.y-a.y);}
function nwSurveyLength(ps,closed=false){let n=0;for(let k=1;k<ps.length;k++)n+=nwSurveyDistance(ps[k-1],ps[k]);if(closed&&ps.length)n+=nwSurveyDistance(ps.at(-1),ps[0]);return n;}
function nwSurveySignedArea(ps){
 // Translate origin to first point to reduce cancellation far from origin.
 let sum=0;const a=ps[0];for(let k=1;k<ps.length-1;k++)sum+=(ps[k].x-a.x)*(ps[k+1].y-a.y)-(ps[k].y-a.y)*(ps[k+1].x-a.x);return sum/2;
}
export function nwSurveyMeasure(mode,ps){
 if(!Array.isArray(ps)||ps.length>NW_SURVEY_LIMIT||!ps.every(nwSurveyPoint))nwSurveyFail('invalid points');
 if(mode==='distance'||mode==='path'){
  if(ps.length<2||mode==='distance'&&ps.length!==2)nwSurveyFail('choose two or more points');
  return {length:nwSurveyLength(ps),...(mode==='distance'?{dx:ps[1].x-ps[0].x,dy:ps[1].y-ps[0].y}:{})};
 }
 if(mode==='angle'){
  if(ps.length!==3)nwSurveyFail('choose three points; middle point is angle vertex');
  const [a,b,c]=ps,u={x:a.x-b.x,y:a.y-b.y},v={x:c.x-b.x,y:c.y-b.y};
  if(!Math.hypot(u.x,u.y)||!Math.hypot(v.x,v.y))nwSurveyFail('angle legs must be nonzero');
  return {degrees:Math.atan2(Math.abs(u.x*v.y-u.y*v.x),u.x*v.x+u.y*v.y)*180/Math.PI};
 }
 if(mode==='area'){
  if(ps.length<3)nwSurveyFail('choose at least three boundary points');
  const m=nwCreateStructureMeter();
  for(let i=0;i<ps.length;i++){
   const a=ps[i],b=ps[(i+1)%ps.length];if(!nwSurveyDistance(a,b))nwSurveyFail('zero-length boundary');
   for(let j=i+1;j<ps.length;j++){
    const adjacent=j===i+1||i===0&&j===ps.length-1,relation=nwSegmentRelation(a,b,ps[j],ps[(j+1)%ps.length],m);
    if(adjacent?relation!=='touch':relation!=='disjoint')nwSurveyFail('boundary must be simple and non-overlapping');
   }
  }
  const area=Math.abs(nwSurveySignedArea(ps));if(!area)nwSurveyFail('boundary has zero area');
  return {area,perimeter:nwSurveyLength(ps,true)};
 }
 nwSurveyFail('unknown measurement mode');
}
export function nwSurveySelection(plan,ids){
 const chosen=new Set(ids),result={areas:0,paths:0,junctions:0,area:0,perimeter:0,length:0};
 for(const a of plan.areas)if(chosen.has(a.id)){result.areas++;for(const p of a.polygons){result.area+=Math.abs(nwSurveySignedArea(p.outer));result.perimeter+=nwSurveyLength(p.outer,true);for(const h of p.holes){result.area-=Math.abs(nwSurveySignedArea(h));result.perimeter+=nwSurveyLength(h,true);}}}
 for(const rows of [plan.roads,plan.paths])for(const a of rows)if(chosen.has(a.id)){result.paths++;result.length+=nwSurveyLength(a.points);}
 for(const j of plan.junctions)if(chosen.has(j.id))result.junctions++;
 return result;
}
function nwSurveyNumber(n){return n.toFixed(3);}
export function nwSurveyText(r){return [r.length!==undefined?'Length: '+nwSurveyNumber(r.length)+' m':null,r.dx!==undefined?'ΔX: '+nwSurveyNumber(r.dx)+' m · ΔY: '+nwSurveyNumber(r.dy)+' m':null,r.degrees!==undefined?'Angle: '+nwSurveyNumber(r.degrees)+'°':null,r.area!==undefined?'Area: '+nwSurveyNumber(r.area)+' m²':null,r.perimeter!==undefined?'Perimeter: '+nwSurveyNumber(r.perimeter)+' m':null].filter(Boolean).join(' · ');}
export function nwDrawSurvey(ctx,points,closed,camera,width,height){
 if(!points.length)return;
 const ps=points.map(p=>nwWorldToScreen(p,camera,width,height));ctx.save();ctx.strokeStyle='#087b83';ctx.lineWidth=2;ctx.fillStyle='#087b8324';
 ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);for(const p of ps.slice(1))ctx.lineTo(p.x,p.y);if(closed){ctx.closePath();ctx.fill();}ctx.stroke();
 ctx.fillStyle='#087b83';ctx.font='12px system-ui,sans-serif';for(const [i,p] of ps.entries()){ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();ctx.fillText(String(i+1),p.x+7,p.y-7);}ctx.restore();
}

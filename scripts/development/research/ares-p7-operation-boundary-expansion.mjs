// Ascension D-07.2E2: operation-bound expansion computation.
// No direct corpus or archive admission. The historical adapter owns source,
// prior-result verification, permission policy, shared root and result freeze.
// Preserve the original algorithm, independent checks and charge order.
import {createHash} from 'node:crypto';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-operation-fixed-boundary.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,insideOrOn,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
export const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const cross=(a,z,p)=>(z.x-a.x)*(p.y-a.y)-(z.y-a.y)*(p.x-a.x);
const area=p=>Math.abs(polygonSignedArea(p));
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
function validateOutline(ring,b){
 charge(b,ring.length*ring.length*8);
 try{validateBoundary(ring);return true;}catch{return false;}
}
export function envelope(points,b){
 charge(b,points.length*Math.ceil(Math.log2(points.length+1))*8);
 const sorted=[...points].sort((a,z)=>a.x-z.x||a.y-z.y).filter((p,i,a)=>!i||p.x!==a[i-1].x||p.y!==a[i-1].y);
 function half(list){const out=[];for(const p of list){b.spend();while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=0){b.spend();out.pop();}out.push({x:p.x,y:p.y});}return out;}
 const lower=half(sorted),upper=half([...sorted].reverse());
 return lower.slice(0,-1).concat(upper.slice(0,-1));
}
// Expand only via outward triangles; no inward edge replacement or shrinking.
// Pick the least added triangle area among simple candidate rings.
export function localOutwardExtension(ring,p,b){
 const sign=Math.sign(polygonSignedArea(ring)),options=[];
 for(let i=0;i<ring.length;i++){
  b.spend();const z=ring[(i+1)%ring.length],a=ring[i],c=cross(a,z,p);
  if(c*sign>=-1e-8)continue;
  options.push({i,added:Math.abs(c)/2});
 }
 charge(b,options.length*Math.ceil(Math.log2(options.length+1))*8);
 options.sort((a,z)=>a.added-z.added||a.i-z.i);
 for(const x of options){
  b.expand();const next=[...ring.slice(0,x.i+1),{x:p.x,y:p.y},...ring.slice(x.i+1)];
  if(next.length>1200||!validateOutline(next,b))continue;
  // A simple outward triangle may not remove any part of the old outline.
  let contained=true;
  for(let i=0;i<ring.length;i++){
   b.spend();if(!fixedOutlineSegment(ring[i],ring[(i+1)%ring.length],next,b)){contained=false;break;}
  }
  if(contained&&area(next)>=area(ring)-1e-6)return next;
 }
 return null;
}
function exteriorSample(a,z,ring,b){
 charge(b,ring.length*2);
 if(!insideOrOn(a,ring))return a;if(!insideOrOn(z,ring))return z;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1)));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){const q=lerpPoint(a,z,(cuts[i-1]+cuts[i])/2);charge(b,ring.length);if(!insideOrOn(q,ring))return q;}
 return null;
}
function onRing(p,ring,b){charge(b,ring.length);return ring.some((a,i)=>distanceToSegment(p,a,ring[(i+1)%ring.length])<1e-6);}
export function runOperationBoundaryExpansion({city,context,root,fresh,buildGraph,finish,proposals,recordExact}){
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  charge(root,city.nodes.length+city.roads.length+selected.size);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  const byId=new Map(nodes.map(n=>[n.id,n])),outline=city.survey.boundary,changed=city.roads.filter(r=>moved.has(r.a)||moved.has(r.b));
  const protectedChanges=perimeterViolations(city,{...city,nodes},root);
  const graph=buildGraph({nodes,roads:city.roads},root);
  const conflicts=graph.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code));
  const exact={offset:{...offset},selected:[...selected].sort(cmp),moved:moved.size,protectedChanges,conflicts:conflicts.length,graphValid:graph.valid,perimeterConflicts:conflicts.filter(i=>i.roadIds.some(id=>city.roads.some(r=>r.id===id&&r.boundary))).length};
  recordExact(exact);
  if(protectedChanges.length)return finish('protected-change-held');
  for(const strategy of ['local-outward','convex-envelope']){
   const remain=root.snapshot();if(fresh&&(!remain.remainingWork||!remain.remainingExpansions))return finish('budget-refused','root');
   const b=createLareBudget({work:Math.min(4000000,remain.remainingWork),stateExpansions:Math.min(16384,remain.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const result={strategy,status:'refused',reason:null,areaBefore:area(outline),areaAfter:null,addedAreaRatio:null,edits:0,outline:null,remainingEscape:null,oldOutlineContained:false,perimeterRoadsOffNewOutline:[],graphValid:graph.valid,conflicts:conflicts.length,stats:null};
   proposals.push(result);
   try{
    let ring=outline.map(p=>({x:p.x,y:p.y}));
    if(strategy==='convex-envelope'){
     b.expand();ring=envelope([...outline,...nodes],b);result.edits=1;
    }else{
     // Exact requested endpoints and the full incident segments must fit.
     // Resolve the first remaining exterior witness, never relocate a node.
     for(let k=0;k<24;k++){
      let witness=null;
      for(const r of changed){b.spend();witness=exteriorSample(byId.get(r.a),byId.get(r.b),ring,b);if(witness)break;}
      if(!witness)break;
      const next=localOutwardExtension(ring,witness,b);
      if(!next){result.reason='no-simple-outward-extension';break;}
      ring=next;result.edits++;
     }
    }
    if(!validateOutline(ring,b)){result.reason='invalid-outline';continue;}
    result.areaAfter=area(ring);result.addedAreaRatio=(result.areaAfter-result.areaBefore)/result.areaBefore;
    result.oldOutlineContained=outline.every((p,i)=>fixedOutlineSegment(p,outline[(i+1)%outline.length],ring,b));
    if(!result.oldOutlineContained||result.areaAfter<result.areaBefore-1e-6){result.reason='old-domain-loss';continue;}
    result.remainingEscape=city.roads.filter(r=>!fixedOutlineSegment(byId.get(r.a),byId.get(r.b),ring,b)).map(r=>r.id);
    for(const r of city.roads){
     b.spend();if(!r.boundary)continue;
     const a=byId.get(r.a),z=byId.get(r.b);
     if(!onRing(a,ring,b)||!onRing(z,ring,b)||!onRing(lerpPoint(a,z,.5),ring,b))result.perimeterRoadsOffNewOutline.push(r.id);
    }
    result.outline=ring;
    if(result.remainingEscape.length){result.reason='remaining-segment-escape';continue;}
    result.status='outline-feasible-only';result.reason=null;
   }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;result.reason='budget-exhausted:'+err.resource;}
   finally{result.stats=b.snapshot();}
  }
  return finish('measured');
}

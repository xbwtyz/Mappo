// P7 scheduling heuristic only. Does not establish a valid face, legal
// property shape, final access, authority, or geometric impossibility.
import {shapeContained} from '../../../src/core/building-validation.js';
import {propertyFits} from '../../../src/core/placement.js';
import {createP7CapacityScreen} from './ares-p7-capacity-screen.mjs';
const edge=(a,c)=>JSON.stringify(a<c?[a,c]:[c,a]);
const cmp=(a,c)=>a<c?-1:a>c?1:0;
export function rankP7RoadProposals(city,operation,candidates,b){
 const nodes=new Map(),roads=new Map(),selected=new Set(operation.editedRefs.map(r=>r.id)),requested=new Map();
 b.spend(Math.max(1,selected.size));
 for(const n of city.nodes){b.spend();nodes.set(n.id,n);}
 for(const r of city.roads){
  b.spend();roads.set(edge(r.a,r.b),r);
  if(selected.has(r.id))for(const id of [r.a,r.b]){
   b.spend();const n=nodes.get(id),o=operation.geometry.offset;
   requested.set(id,{x:o.x===0?n.x:n.x+o.x,y:o.y===0?n.y:n.y+o.y});
  }
 }
 const blocks=new Map();
 for(const block of city.blocks){b.spend();blocks.set(block.id,block);}
 const capacity=createP7CapacityScreen(city,b,{advisory:true}),ranked=[];
 for(const entry of candidates){
  b.spend(Math.max(1,requested.size));const positions=new Map(requested);
  for(const n of entry.witness?.neighbors??[]){b.spend();positions.set(n.id,n.point);}
  const changed=new Map();
  for(const block of blocks.values()){
   b.spend(1+block.vertices.length);
   if(!block.vertices.some(id=>positions.has(id)))continue;
   const points=block.vertices.map(id=>positions.get(id)??nodes.get(id));
   const edges=block.vertices.map((id,i)=>{b.spend();return {a:points[i],b:points[(i+1)%points.length],road:roads.get(edge(id,block.vertices[(i+1)%points.length]))};});
   if(edges.some(e=>!e.road))throw Error('Missing original boundary road.');
   changed.set(block.id,{points,edges});
  }
  let affected=0,nonfit=0;
  for(const p of city.properties){
   b.spend();const face=changed.get(p.blockId);if(!face)continue;
   affected++;
   const n=p.boundary.length,m=face.points.length;
   b.spend(Math.max(1,24*n*m+4*n+m));
   if(!shapeContained(p.boundary,face.points)||!propertyFits(p.boundary,face.points,face.edges))nonfit++;
  }
  const check=capacity(positions);
  b.spend(1+check.blockers.length+check.pressures.length);
  const deficit=[...check.blockers,...check.pressures].reduce((sum,r)=>sum+Math.max(0,r.required-(r.clearanceEstimate??r.area)),0);
  ranked.push({entry,score:{nonfit,affected,changedBlocks:changed.size,deficit,neighbors:entry.witness?.neighbors.length??0}});
 }
 b.spend(Math.max(1,ranked.length*ranked.length));
 // Baseline preference unchanged. Among adjusted candidates, the cheapest
 // proxy for preserving the existing land takes precedence over gross space.
 ranked.sort((a,c)=>Number(a.entry.witness!==null)-Number(c.entry.witness!==null)||
   a.score.nonfit-c.score.nonfit||a.score.affected-c.score.affected||
   a.score.deficit-c.score.deficit||a.score.neighbors-c.score.neighbors||cmp(a.entry.attempt,c.entry.attempt));
 return ranked;
}
// Reserve is a scheduling threshold, not a proof or a new work allowance.
// Based on completed first-trial road audit + pre-collective land work,
// plus the existing 1.5M verification reserve. No second underfunded trial.
export function estimateP7RetryWork(previous,b){
 const stages=previous.landProfile?.stages;
 if(!stages||!previous.auditStats)return Infinity;
 let work=previous.auditStats.work+1500000;
 for(const s of stages){b.spend();if(s.name==='collective-city-assembly')break;work+=s.work;}
 return work;
}

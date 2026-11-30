// Necessary capacity only for unchanged road topology and strict retention
// of buildings in their original blocks. Never a packing/identity proof.
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {observeP6ConvexClearance} from './ares-p6-block-capacity.mjs';
const edge=(a,c)=>JSON.stringify(a<c?[a,c]:[c,a]);
export function createP7CapacityScreen(city,b,{advisory=false}={}){
 const demand=new Map(),nodes=new Map();
 for(const n of city.nodes){b.spend();nodes.set(n.id,n);}
 for(const building of city.buildings){
  b.spend();
  let area=0;
  const regions=building.geometry?.regions;
  if(!Array.isArray(regions)||!regions.length)throw Error('Unknown building capacity geometry.');
  for(const region of regions){
   b.spend(Math.max(1,region.ring.length));
   if(!['solid','void'].includes(region.kind))throw Error('Unknown building region role.');
   area+=(region.kind==='solid'?1:-1)*Math.abs(polygonSignedArea(region.ring));
  }
  if(!Number.isFinite(area)||area<0)throw Error('Invalid building capacity geometry.');
  demand.set(building.blockId,(demand.get(building.blockId)??0)+area);
 }
 const blocks=[],roadByEdge=new Map(),roadsById=new Map();
 if(advisory)for(const r of city.roads){b.spend();roadByEdge.set(edge(r.a,r.b),r.id);roadsById.set(r.id,r);}
 for(const block of city.blocks){
  b.spend(1+block.vertices.length);
  if(!block.vertices.every(id=>nodes.has(id)))throw Error('Missing block vertex.');
  const roadIds=advisory?block.vertices.map((id,i)=>{b.spend();return roadByEdge.get(edge(id,block.vertices[(i+1)%block.vertices.length]));}):null;
  blocks.push({id:block.id,vertices:block.vertices,required:demand.get(block.id)??0,roadIds});
 }
 return positions=>{
  const blockers=[],pressures=[];
  for(const block of blocks){
   b.spend(1+block.vertices.length);
   if(!block.vertices.some(id=>positions.has(id)))continue;
   const polygon=block.vertices.map(id=>positions.get(id)??nodes.get(id));
   const area=Math.abs(polygonSignedArea(polygon));
   if(!Number.isFinite(area))throw Error('Invalid proposed block area.');
   if(area<=1||block.required>area+.02)blockers.push({id:block.id,vertices:[...block.vertices],area,required:block.required});
   else if(advisory&&block.required>0&&block.roadIds.every(Boolean)){
    // Supporting-line clearance is a search preference only: do not
    // use it as permission, a hard refusal or an exact packing bound.
    const estimate=observeP6ConvexClearance({polygon,roadIds:block.roadIds},{roadsById},b);
    if(estimate.status==='bounded-convex'&&estimate.areaUpperBound+.02<block.required)
     pressures.push({id:block.id,vertices:[...block.vertices],area,required:block.required,clearanceEstimate:estimate.areaUpperBound});
   }
  }
  return {passed:blockers.length===0,blockers,...(advisory?{pressures}:{})};
 };
}

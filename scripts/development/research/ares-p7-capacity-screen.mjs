// Necessary capacity only for unchanged road topology and strict retention
// of buildings in their original blocks. Never a packing/identity proof.
import {polygonSignedArea} from '../../../src/core/geometry.js';
export function createP7CapacityScreen(city,b){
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
 const blocks=[];
 for(const block of city.blocks){
  b.spend(1+block.vertices.length);
  if(!block.vertices.every(id=>nodes.has(id)))throw Error('Missing block vertex.');
  blocks.push({id:block.id,vertices:block.vertices,required:demand.get(block.id)??0});
 }
 return positions=>{
  const blockers=[];
  for(const block of blocks){
   b.spend(1+block.vertices.length);
   if(!block.vertices.some(id=>positions.has(id)))continue;
   const polygon=block.vertices.map(id=>positions.get(id)??nodes.get(id));
   const area=Math.abs(polygonSignedArea(polygon));
   if(!Number.isFinite(area))throw Error('Invalid proposed block area.');
   if(area<=1||block.required>area+.02)blockers.push({id:block.id,vertices:[...block.vertices],area,required:block.required});
  }
  return {passed:blockers.length===0,blockers};
 };
}

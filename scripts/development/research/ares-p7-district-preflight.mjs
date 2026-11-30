// Detached rejection only. The assembled city always uses the block plan's
// exact vertices and district assignments, independent of land strategies.
// Match production adjacency: exactly two owners of a shared edge, not
// point contact, geometric proximity, or a shared road name.
import {districtEdgeKey,districtIsConnected} from '../../../src/core/district-topology.js';
export function p7DistrictConnectivityBlocker(city,blockPlan,b){
 if(city.districtState?.status!=='assigned'||blockPlan?.status!=='blocks-reconstructed')return null;
 const members=new Map(),neighbors=new Map(),edges=new Map();
 for(const d of city.districts){b.spend();if(members.has(d.id))return null;members.set(d.id,[]);}
 for(const block of blockPlan.blocks){
  b.spend();if(neighbors.has(block.id)||!members.has(block.districtId)||block.vertices.length<3)return null;
  neighbors.set(block.id,new Set());members.get(block.districtId).push(block.id);
  for(let i=0;i<block.vertices.length;i++){
   b.spend();const key=districtEdgeKey(block.vertices[i],block.vertices[(i+1)%block.vertices.length]);
   if(!edges.has(key))edges.set(key,[]);edges.get(key).push(block.id);
  }
 }
 for(const ids of edges.values()){
  b.spend();if(ids.length===2){const [a,z]=ids;neighbors.get(a).add(z);neighbors.get(z).add(a);}
 }
 for(const d of city.districts){
  b.spend();const ids=members.get(d.id);
  if(!ids.length)return Object.freeze({reason:'empty-district-successor',districtId:d.id,blockCount:0});
  // Precharge all possible traversal visits and neighbor inspections for
  // this district. The production predicate visits each member at most once.
  for(const id of ids)b.spend(2+neighbors.get(id).size);
  if(!districtIsConnected(ids,{neighbors}))return Object.freeze({reason:'disconnected-district-successor',districtId:d.id,blockCount:ids.length});
 }
 return null;
}

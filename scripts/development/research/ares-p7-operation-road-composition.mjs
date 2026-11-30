// D-07.2A: operation-bound road composition. No recipe IDs, archives,
// corpus materialization, classification or Apply authority.
// Callers independently bind source and witness; these helpers do not
// authorize execution. Preserve existing shared budget and exact charges.
import {createHash} from 'node:crypto';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {rankP7RoadProposals} from './ares-p7-budget-scheduler.mjs';
export function hashP7OperationValue(value,b){
 const json=aresReplayJson(value,b);
 b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));
 return createHash('sha256').update(json,'utf8').digest('hex');
}
export function rankP7OperationRoadCandidates(project,operation,source,candidates,b){
 if(hashP7OperationValue(project,b)!==source)throw Error('Scheduling source mismatch.');
 return rankP7RoadProposals(project.city,operation,candidates,b);
}
export function buildP7OperationRoadCandidate(project,operation,witness,b){
 const positions=new Map();
 const selected=new Set(operation.editedRefs.map(r=>r.id)),nodes=new Map(project.city.nodes.map(n=>[n.id,n]));
 b.spend(Math.max(1,selected.size+nodes.size));
 const offset=operation.geometry.offset;
 for(const r of project.city.roads){b.spend();if(selected.has(r.id))for(const id of [r.a,r.b]){
  b.spend();const n=nodes.get(id);positions.set(id,{x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y});
 }}
 for(const n of witness?.neighbors??[]){b.spend();positions.set(n.id,n.point);}
 return {nodes:project.city.nodes.map(n=>{b.spend();return positions.has(n.id)?{...n,...positions.get(n.id)}:{...n};}),roads:project.city.roads};
}

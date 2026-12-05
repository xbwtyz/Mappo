// Detached research-only adjacency inventory. Not a validation receipt,
// spatial boundary, authority decision, or persistent host cache.
import {NwDiagnosticError} from '../../src/native/world-diagnostic.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
const fail=message=>{throw new NwDiagnosticError('INVALID_INPUT','Royal registry: '+message);};
const empty=Object.freeze([]);
export function buildRoyalRegistry(project,m=nwCreateStructureMeter()){
 const entities=new Map(),relations=new Map(),incoming=new Map(),outgoing=new Map(),roadsAt=new Map();
 const add=(map,key,id)=>{m.spend();const rows=map.get(key);if(rows)rows.push(id);else map.set(key,[id]);};
 for(const e of project.world.entities){
  m.spend();if(typeof e.id!=='string'||entities.has(e.id))fail('duplicate or invalid entity ID');
  entities.set(e.id,Object.freeze({id:e.id,kind:e.kind,...(e.kind==='road'?{startId:e.payload.startId,endId:e.payload.endId}:{})}));
 }
 for(const e of entities.values()){
  m.spend();if(e.kind!=='road')continue;
  if(e.startId===e.endId||entities.get(e.startId)?.kind!=='junction'||entities.get(e.endId)?.kind!=='junction')fail('invalid road endpoint inventory');
  add(roadsAt,e.startId,e.id);add(roadsAt,e.endId,e.id);
 }
 for(const r of project.world.relations){
  m.spend();if(typeof r.id!=='string'||entities.has(r.id)||relations.has(r.id))fail('duplicate or invalid relation ID');
  if(!entities.has(r.sourceId)||!entities.has(r.targetId))fail('missing relation endpoint');
  relations.set(r.id,Object.freeze({id:r.id,kind:r.kind,sourceId:r.sourceId,targetId:r.targetId}));
  add(outgoing,r.sourceId,r.id);add(incoming,r.targetId,r.id);
 }
 for(const map of [incoming,outgoing,roadsAt])for(const rows of map.values()){
  m.spend(1+rows.length);rows.sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;});Object.freeze(rows);
 }
 const get=(map,id,q)=>{q.spend();return map.get(id)??null;};
 return Object.freeze({
  counts:Object.freeze({entities:entities.size,relations:relations.size}),
  entity:(id,q)=>get(entities,id,q),
  relation:(id,q)=>get(relations,id,q),
  neighbors(id,q){
   q.spend();if(!entities.has(id))fail('unknown entity');
   const sources=outgoing.get(id)??empty,targets=incoming.get(id)??empty,roads=roadsAt.get(id)??empty;
   // Charge returned inventory size even though arrays are frozen.
   q.spend(1+sources.length+targets.length+roads.length);
   return Object.freeze({outgoing:sources,incoming:targets,incidentRoads:roads});
  }
 });
}
// Deliberately separate scan oracle. Does not share registry construction,
// bucket membership or returned arrays. Every source record is inspected.
export function scanRoyalNeighbors(project,id,m=nwCreateStructureMeter()){
 let found=false;const outgoing=[],incoming=[],incidentRoads=[];
 for(const e of project.world.entities){
  m.spend();if(e.id===id)found=true;
  if(e.kind==='road'&&(e.payload.startId===id||e.payload.endId===id))incidentRoads.push(e.id);
 }
 if(!found)fail('unknown entity');
 for(const r of project.world.relations){
  m.spend();if(r.sourceId===id)outgoing.push(r.id);if(r.targetId===id)incoming.push(r.id);
 }
 for(const rows of [outgoing,incoming,incidentRoads]){m.spend(1+rows.length);rows.sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;});}
 return {outgoing,incoming,incidentRoads};
}

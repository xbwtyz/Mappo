// Detached observation only: no candidate construction or Apply authority.
// The authorship predicate is deliberately separate from hard safety.
import {createHash} from 'node:crypto';
import {materializeP7TournamentCase,p7TournamentLock} from './ares-p7-tournament-lock.mjs';
import {inspectFreshRtreNeighborhood} from './ares-rtre-fresh-neighborhood.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {discoverSpatialDependencies} from '../../../src/core/spatial-recovery-dependencies.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
const SHA=s=>createHash('sha256').update(s).digest('hex');
const fields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
const supportedPolicies=Object.freeze(['generated-only']);
export function roadkillAuthorshipAllows(policy,provenance){
 return supportedPolicies.includes(policy)&&provenance==='independently-generated';
}
// Future policy extensions belong here, not in individual geometry algorithms.
// A positive result is only a preliminary research screen.
export function roadkillPreliminaryReason(f){
 if(f.roadDemolition!==true)return 'explicit-road-permission-required';
 if(f.hardProtected!==false||f.selected!==false||f.terminal!==false||f.protectedEndpoint!==false)return 'hard-protection';
 if(f.primary!==false)return 'major-road-held';
 if(f.inScope!==true||f.knownFields!==true)return 'incomplete-or-opaque-scope';
 if(!roadkillAuthorshipAllows(f.policy,f.provenance))return 'authorship-policy';
 return null;
}
export async function inspectRoadkillEligibility(id,{roadDemolition=false,policy='generated-only'}={}){
 if(!supportedPolicies.includes(policy))throw Error('Inactive roadkill authorship policy.');
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',roads:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),source=SHA(aresReplayJson(project));
 if(source!==lock.source)throw Error('Roadkill original source mismatch.');
 const root=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
 const finish=(status,roads=[],extra={})=>{
  if(SHA(aresReplayJson(project))!==source)throw Error('Roadkill source mutated.');
  return riFreeze({id,source,status,authority:'none',roads,delta:null,...extra,stats:root.snapshot()});
 };
 try{
  const report=await inspectFreshRtreNeighborhood(id,{mode:'adaptive',maxObjects:10000,maxHops:6},root);
  if(report.snapshotFingerprint!==source||aresReplayJson(report.context)!==aresReplayJson(context))throw Error('Roadkill preflight binding mismatch.');
  if(report.status!=='research-eligible'&&report.status!=='no-eligible-neighbors')return finish('preflight-held',[],{preflight:report.status,codes:report.geometryDiagnostics.map(d=>d.code)});
  const graph=buildP6BudgetedRoadGraph(project.city,root);
  if(!graph.valid)throw Error('Roadkill invalid original graph.');
  const deps=discoverSpatialDependencies(project,context.operation,root);
  const selected=new Set(lock.selectedRoadIds),terminal=new Set(graph.terminalRoadIds);
  const admitted=new Set(report.entries.map(e=>e.ref.collection+':'+e.ref.id));
  const fixed=new Set(project.city.plaza?.vertices??[]);
  root.spend(Math.max(1,admitted.size+selected.size+terminal.size+fixed.size));
  for(const [id,r] of graph.roadsById){root.spend();if(graph.roadClasses.get(id).protected||terminal.has(id)){fixed.add(r.a);fixed.add(r.b);}}
  for(const g of project.city.gates??[]){root.spend();if(g.connection?.cityNodeId!=null)fixed.add(g.connection.cityNodeId);}
  for(const c of ['waterFaces','terrainFaces'])for(const f of project.city[c]??[]){root.spend(1+(f.vertices??[]).length);for(const n of f.vertices??[])fixed.add(n);}
  const obstructionPairs=report.geometryDiagnostics.filter(d=>['unnormalized-crossing','overlapping-roads'].includes(d.code)).map(d=>({code:d.code,ids:d.refs.filter(r=>r.collection==='roads').map(r=>r.id)}));
  const obstructions=new Set();
  for(const pair of obstructionPairs){root.spend(1+pair.ids.length);for(const rid of pair.ids)obstructions.add(rid);}
  const incoming=new Map(),blocksByEdge=new Map(),edge=(a,b)=>JSON.stringify([a,b].sort());
  for(const dep of deps.edges){
   root.spend();if(dep.to.collection!=='roads'||!obstructions.has(dep.to.id))continue;
   if(!incoming.has(dep.to.id))incoming.set(dep.to.id,[]);
   incoming.get(dep.to.id).push({ref:dep.from,relation:dep.relation});
  }
  for(const block of project.city.blocks){
   const v=block.vertices??[];root.spend(1+v.length);
   for(let i=0;i<v.length;i++){const k=edge(v[i],v[(i+1)%v.length]);if(!blocksByEdge.has(k))blocksByEdge.set(k,[]);blocksByEdge.get(k).push(block.id);}
  }
  const result=[];
  for(const rid of [...obstructions].sort()){
   root.spend();const road=graph.roadsById.get(rid);if(!road)throw Error('Unknown roadkill obstruction.');
   const klass=graph.roadClasses.get(rid),knownFields=Object.keys(road).every(k=>fields.has(k))&&[road.a,road.b].every(id=>Object.keys(graph.nodesById.get(id)).every(k=>['id','x','y'].includes(k)));
   const facts={roadDemolition:true,policy,provenance:'independently-generated',hardProtected:klass.protected,selected:selected.has(rid),terminal:terminal.has(rid),protectedEndpoint:fixed.has(road.a)||fixed.has(road.b),primary:road.kind==='primary',inScope:['roads:'+rid,'nodes:'+road.a,'nodes:'+road.b].every(k=>admitted.has(k)),knownFields};
   const reason=roadkillPreliminaryReason(facts);
   const direct=incoming.get(rid)??[],adjacentBlocks=blocksByEdge.get(edge(road.a,road.b))??[];
   result.push({id:rid,kind:road.kind,endpoints:[road.a,road.b],facts,reason,status:reason?'held':'preliminary-review',dependencies:{direct,adjacentBlocks},protection:klass.reasons});
  }
  aresReplayJson(result,root);aresReplayJson(obstructionPairs,root);
  return finish('observed',result,{preflight:report.status,obstructionPairs,dependencyCoverage:'known-typed-and-block-edge-only'});
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',[],{resource:e.resource});}
}

// RK04A: connected two/three-road deletion and exact translation of original selected
// endpoints, graph-only detached measurement. No arbitrary project, Apply,
// land mutation, topology identity allocation, or additional neighbor motion.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {auditRoadkillSource} from './ares-p7-roadkill-independent.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,insideOrOn,lerpPoint} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limit={work:64000000,stateExpansions:262144};
const sha=(p,b)=>{const s=aresReplayJson(p,b);if(b)b.spend(Math.max(1,Math.ceil(Buffer.byteLength(s)/64)));return createHash('sha256').update(s).digest('hex');};
const shape=g=>({valid:g.valid,issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size,components:g.components.length});
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
function legacyGraph(city,b){
 b.spend(Math.max(1,city.nodes.length+city.roads.length));
 const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
  if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();
 }}finally{it.return();}
}
function contained(a,z,boundary,b){
 b.spend(2*boundary.length);if(!insideOrOn(a,boundary)||!insideOrOn(z,boundary))return false;
 const cuts=[0,1];for(let i=0;i<boundary.length;i++){b.spend();cuts.push(...segmentCuts(a,z,boundary[i],boundary[(i+1)%boundary.length]));}
 b.spend(Math.max(1,cuts.length*Math.ceil(Math.log2(cuts.length+1))));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){b.spend(boundary.length);if(!insideOrOn(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),boundary))return false;}
 return true;
}
const countConflicts=g=>g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)).length;
const issueCodes=g=>[...new Set(g.issues.map(i=>i.code))].sort();
function connectedGroups(roads,b){
 const incident=new Map(),groups=new Map(),adjacent=new Map();
 for(const r of roads){b.spend(5);adjacent.set(r.id,new Set());for(const n of [r.a,r.b]){if(!incident.has(n))incident.set(n,[]);incident.get(n).push(r.id);}}
 for(const ids of incident.values())for(const a of ids)for(const z of ids){b.spend();if(a!==z)adjacent.get(a).add(z);}
 const add=ids=>{b.spend(8);const ordered=[...ids].sort();groups.set(ordered.join('|'),ordered);};
 for(const [a,neighbors] of adjacent)for(const z of neighbors){b.spend();add([a,z]);for(const n of [...neighbors,...adjacent.get(z)]){b.spend();if(n!==a&&n!==z)add([a,z,n]);}}
 return [...groups.values()];
}
function retainedConnected(nodes,roads,b){
 const adj=new Map();for(const n of nodes){b.spend();adj.set(n.id,[]);}
 for(const r of roads){b.spend(3);if(!adj.has(r.a)||!adj.has(r.b))return false;adj.get(r.a).push(r.b);adj.get(r.b).push(r.a);}
 b.spend(nodes.length);if(!nodes.length||[...adj.values()].some(x=>!x.length))return false;
 const seen=new Set([nodes[0].id]),queue=[nodes[0].id];
 for(let i=0;i<queue.length;i++){b.spend();for(const n of adj.get(queue[i])){b.spend();if(!seen.has(n)){seen.add(n);queue.push(n);}}}
 return seen.size===nodes.length;
}
export async function measureRoadkillGroups(id,{roadDemolition=false}={}){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',trials:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),city=project.city,before=sha(project);
 if(before!==lock.source)throw Error('Group-road original source mismatch.');
 const root=createLareBudget(limit,{ceiling:limit}),trials=[];
 let audit=null,baseline=null,eligible=0,potentialGroups=null;
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Roadkill source mutated.');return riFreeze({id,source:before,status,reason,authority:'none',delta:null,eligible,potentialGroups,baseline,trials,audit:audit?{status:audit.status,stats:audit.stats}:null,stats:root.snapshot()});};
 try{
  const ab=createLareBudget(LARE_PRESERVATION_LIMITS,{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  audit=await auditRoadkillSource(id,{roadDemolition:true},ab);
  if(audit.source!==before)throw Error('Independent screen source mismatch.');
  if(audit.status!=='observed')return finish(audit.status,audit.resource??null);
  const review=audit.roads.filter(r=>r.status==='single-edge-review');eligible=review.length;
  if(!eligible){potentialGroups={pairs:0,triples:0};return finish('no-eligible-road');}
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  root.spend(Math.max(1,selected.size+city.roads.length+city.nodes.length));
  for(const r of city.roads)if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n});
  const translated={nodes,roads:city.roads},base=buildP6BudgetedRoadGraph(translated,root);
  baseline={conflicts:countConflicts(base),issues:issueCodes(base),valid:base.valid};
  const morphology=id.match(/p6-(radial|organic|planned|linear)-/)[1];
  const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-single-46208814173-'+morphology+'.json',import.meta.url),'utf8'));
  if(evidence.source!=='1a6ce2e69b3a12f32f071246bb3ed639d31739a8'||evidence.runId!==46208814173)throw Error('Single evidence revision mismatch.');
  const priorRow=evidence.rows.find(r=>r.id===id);
  if(!priorRow||priorRow.source!==before||priorRow.baseline.conflicts!==baseline.conflicts||priorRow.trials.length!==eligible)throw Error('Single evidence case mismatch.');
  const gains=new Map(priorRow.trials.map(t=>[t.road,baseline.conflicts-t.conflicts]));
  const eligibleIds=new Set(review.map(r=>r.id));
  if(review.some(r=>!gains.has(r.id)))throw Error('Single evidence eligibility mismatch.');
  const eligibleRoads=city.roads.filter(r=>eligibleIds.has(r.id));
  root.spend(city.roads.length+review.length+priorRow.trials.length);
  const groups=connectedGroups(eligibleRoads,root);
  potentialGroups={pairs:groups.filter(g=>g.length===2).length,triples:groups.filter(g=>g.length===3).length};
  const scored=groups.map(ids=>({ids,score:ids.reduce((n,id)=>n+gains.get(id),0),key:ids.join('|')}));
  root.spend(Math.max(1,scored.length*Math.ceil(Math.log2(scored.length+1))*8));
  scored.sort((a,z)=>a.ids.length-z.ids.length||z.score-a.score||(a.key<z.key?-1:a.key>z.key?1:0));
  for(const group of scored){
   const remaining=root.snapshot();if(remaining.remainingWork<1||remaining.remainingExpansions<1)return finish('budget-refused','root');
   const b=createLareBudget({work:Math.min(4000000,remaining.remainingWork),stateExpansions:Math.min(16384,remaining.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const ids=group.ids,removedIds=new Set(ids),row={roads:ids,score:group.score,status:'refused',reason:null,conflicts:null,issues:null,verifiedGraph:false,stats:null};
   trials.push(row);
   try{
    b.expand();
    const removed=city.roads.filter(r=>removedIds.has(r.id));
    b.spend(Math.max(1,city.roads.length+city.nodes.length));
    if(removed.length!==ids.length||removed.some(r=>selected.has(r.id)||classifyRoad(r).protected||r.kind==='primary'||!eligibleIds.has(r.id)))throw Error('Roadkill group retirement violates hard policy.');
    const retained=city.roads.filter(r=>!removedIds.has(r.id));
    if(!retainedConnected(city.nodes,retained,b)){row.reason='group-connectivity-refused';continue;}
    const reduced={nodes:city.nodes,roads:retained},reducedGraph=buildP6BudgetedRoadGraph(reduced,b);
    if(!reducedGraph.valid){row.reason='reduced-source-graph-invalid';row.issues=issueCodes(reducedGraph);continue;}
    const candidate={nodes,roads:retained},g=buildP6BudgetedRoadGraph(candidate,b);
    row.conflicts=countConflicts(g);row.issues=issueCodes(g);
    if(!g.valid){row.reason='translated-graph-invalid';continue;}
    // Independently reconstruct from original records and exact operation.
    // Only invoke this more expensive oracle on graph-positive candidates.
    const target=new Set();
    for(const road of city.roads){b.spend();if(selected.has(road.id)){target.add(road.a);target.add(road.b);}}
    const independentNodes=city.nodes.map(n=>{b.spend();return target.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n};});
    const independentRoads=city.roads.filter(road=>{b.spend();return !removedIds.has(road.id);});
    const independent={nodes:independentNodes,roads:independentRoads};
    if(sha(candidate,b)!==sha(independent,b)||independentRoads.length!==city.roads.length-ids.length||independentNodes.length!==city.nodes.length)throw Error('Roadkill independent record mismatch.');
    if(!retainedConnected(independentNodes,independentRoads,b))throw Error('Independent group connectivity mismatch.');
    const oracle=legacyGraph(independent,b);
    if(!equal(shape(g),shape(oracle)))throw Error('Independent graph parity mismatch.');
    if(!oracle.valid||oracle.components.length!==1){row.reason='independent-graph-refused';continue;}
    const prior=new Map(city.nodes.map(n=>[n.id,n])),next=new Map(independentNodes.map(n=>[n.id,n]));
    b.spend(Math.max(1,prior.size+next.size));
    let boundaryValid=true;
    for(const road of independentRoads){
     b.spend();
     if(!target.has(road.a)&&!target.has(road.b))continue;
     if(classifyRoad(road).protected)throw Error('Protected road movement.');
     if(!contained(next.get(road.a),next.get(road.b),city.survey.boundary,b)){boundaryValid=false;break;}
    }
    if(!boundaryValid){row.reason='road-boundary-escape';continue;}
    row.status='verified-graph-only';row.verifiedGraph=true;row.fingerprint=sha(independent,b);row.reason=null;
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;row.reason='budget-exhausted:'+e.resource;}
   finally{row.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

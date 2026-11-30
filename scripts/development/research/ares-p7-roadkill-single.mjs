// RK03A: one-road deletion and exact translation of original selected
// endpoints, graph-only detached measurement. No arbitrary project, Apply,
// land mutation, topology identity allocation, or additional neighbor motion.
import {createHash} from 'node:crypto';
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
export async function measureRoadkillSingles(id,{roadDemolition=false}={}){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',trials:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),city=project.city,before=sha(project);
 if(before!==lock.source)throw Error('Single-road original source mismatch.');
 const root=createLareBudget(limit,{ceiling:limit}),trials=[];
 let audit=null,baseline=null,eligible=0;
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Roadkill source mutated.');return riFreeze({id,source:before,status,reason,authority:'none',delta:null,eligible,baseline,trials,audit:audit?{status:audit.status,stats:audit.stats}:null,stats:root.snapshot()});};
 try{
  const ab=createLareBudget(LARE_PRESERVATION_LIMITS,{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  audit=await auditRoadkillSource(id,{roadDemolition:true},ab);
  if(audit.source!==before)throw Error('Independent screen source mismatch.');
  if(audit.status!=='observed')return finish(audit.status,audit.resource??null);
  const review=audit.roads.filter(r=>r.status==='single-edge-review');eligible=review.length;
  if(!eligible)return finish('no-eligible-road');
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  root.spend(Math.max(1,selected.size+city.roads.length+city.nodes.length));
  for(const r of city.roads)if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n});
  const translated={nodes,roads:city.roads},base=buildP6BudgetedRoadGraph(translated,root);
  baseline={conflicts:countConflicts(base),issues:issueCodes(base),valid:base.valid};
  for(const reviewRoad of review){
   const remaining=root.snapshot();if(remaining.remainingWork<1||remaining.remainingExpansions<1)return finish('budget-refused','root');
   const b=createLareBudget({work:Math.min(4000000,remaining.remainingWork),stateExpansions:Math.min(16384,remaining.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const rid=reviewRoad.id,row={road:rid,kind:reviewRoad.kind,status:'refused',reason:null,conflicts:null,issues:null,verifiedGraph:false,stats:null};
   trials.push(row);
   try{
    b.expand();
    const removed=city.roads.find(r=>r.id===rid);
    b.spend(Math.max(1,city.roads.length+city.nodes.length));
    if(!removed||selected.has(rid)||classifyRoad(removed).protected||removed.kind==='primary')throw Error('Roadkill retirement violates hard policy.');
    const retained=city.roads.filter(r=>r.id!==rid);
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
    const independentRoads=city.roads.filter(road=>{b.spend();return road.id!==rid;});
    const independent={nodes:independentNodes,roads:independentRoads};
    if(sha(candidate,b)!==sha(independent,b)||independentRoads.length!==city.roads.length-1||independentNodes.length!==city.nodes.length)throw Error('Roadkill independent record mismatch.');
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

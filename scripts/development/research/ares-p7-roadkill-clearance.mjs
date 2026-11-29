// RK04B/C/D: targeted multi-road clearance and exact translation of original selected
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
function retainedConnected(nodes,roads,b){
 const adj=new Map();for(const n of nodes){b.spend();adj.set(n.id,[]);}
 for(const r of roads){b.spend(3);if(!adj.has(r.a)||!adj.has(r.b))return false;adj.get(r.a).push(r.b);adj.get(r.b).push(r.a);}
 b.spend(nodes.length);if(!nodes.length||[...adj.values()].some(x=>!x.length))return false;
 const seen=new Set([nodes[0].id]),queue=[nodes[0].id];
 for(let i=0;i<queue.length;i++){b.spend();for(const n of adj.get(queue[i])){b.spend();if(!seen.has(n)){seen.add(n);queue.push(n);}}}
 return seen.size===nodes.length;
}
export async function measureRoadkillClearance(id,{roadDemolition=false}={}){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',trials:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),city=project.city,before=sha(project);
 if(before!==lock.source)throw Error('Group-road original source mismatch.');
 const root=createLareBudget(limit,{ceiling:limit}),trials=[];
 let audit=null,baseline=null,eligible=0,strategies=[];
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Roadkill source mutated.');return riFreeze({id,source:before,status,reason,authority:'none',delta:null,eligible,strategies,baseline,trials,audit:audit?{status:audit.status,stats:audit.stats}:null,stats:root.snapshot()});};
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
  const groupEvidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-groups-46209538230-'+morphology+'.json',import.meta.url),'utf8'));
  const archived=groupEvidence.rows.find(r=>r.id===id);
  if(groupEvidence.source!=='b3725cbebdb8c52d9373640788a264b40a0b3369'||groupEvidence.runId!==46209538230||!archived||archived.source!==before||archived.baseline.conflicts!==baseline.conflicts)throw Error('Group seed evidence mismatch.');
  const roadMap=new Map(eligibleRoads.map(r=>[r.id,r]));
  const adjacent=(a,z)=>{const x=roadMap.get(a),y=roadMap.get(z);return x.a===y.a||x.a===y.b||x.b===y.a||x.b===y.b;};
  const cmp=(a,z)=>a<z?-1:a>z?1:0;
  root.spend(Math.max(1,eligibleIds.size*Math.ceil(Math.log2(eligibleIds.size+1))*8+archived.trials.length*8));
  const sorted=[...eligibleIds].sort((a,z)=>gains.get(z)-gains.get(a)||cmp(a,z));
  const seedRows=archived.trials.filter(t=>Number.isFinite(t.conflicts)&&t.roads.every(id=>eligibleIds.has(id)));
  root.spend(Math.max(1,seedRows.length*Math.ceil(Math.log2(seedRows.length+1))*8));
  seedRows.sort((a,z)=>a.conflicts-z.conflicts||z.roads.length-a.roads.length||cmp(a.roads.join('|'),z.roads.join('|')));
  const isConnected=(ids,b)=>{
   const seen=new Set([ids[0]]),q=[ids[0]];
   for(let i=0;i<q.length;i++)for(const z of ids){b.spend();if(!seen.has(z)&&adjacent(q[i],z)){seen.add(z);q.push(z);}}
   return seen.size===ids.length;
  };
  const evaluate=(ids,strategy,arm)=>{
   ids=[...ids].sort();
   const remaining=arm.snapshot();
   if(remaining.remainingWork<1||remaining.remainingExpansions<1)throw new LareBudgetExceeded('work');
   const b=createLareBudget({work:Math.min(4000000,remaining.remainingWork),stateExpansions:Math.min(16384,remaining.remainingExpansions)},{parent:arm,ceiling:LARE_PRESERVATION_LIMITS});
   const removedIds=new Set(ids),row={strategy,roads:ids,score:ids.reduce((n,id)=>n+gains.get(id),0),status:'refused',reason:null,conflicts:null,issues:null,verifiedGraph:false,stats:null};
   trials.push(row);
   let observedGraph=null;
   try{
    b.expand();
    const removed=city.roads.filter(r=>removedIds.has(r.id));
    b.spend(Math.max(1,city.roads.length+city.nodes.length));
    if(removed.length!==ids.length||removed.some(r=>selected.has(r.id)||classifyRoad(r).protected||r.kind==='primary'||!eligibleIds.has(r.id)))throw Error('Roadkill group retirement violates hard policy.');
    const retained=city.roads.filter(r=>!removedIds.has(r.id));
    if(!retainedConnected(city.nodes,retained,b)){row.reason='group-connectivity-refused';return {row,graph:observedGraph};}
    const reduced={nodes:city.nodes,roads:retained},reducedGraph=buildP6BudgetedRoadGraph(reduced,b);
    if(!reducedGraph.valid){row.reason='reduced-source-graph-invalid';row.issues=issueCodes(reducedGraph);return {row,graph:observedGraph};}
    const candidate={nodes,roads:retained},g=buildP6BudgetedRoadGraph(candidate,b);
    observedGraph=g;row.conflicts=countConflicts(g);row.issues=issueCodes(g);
    if(!g.valid){row.reason='translated-graph-invalid';return {row,graph:observedGraph};}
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
    if(!oracle.valid||oracle.components.length!==1){row.reason='independent-graph-refused';return {row,graph:observedGraph};}
    const prior=new Map(city.nodes.map(n=>[n.id,n])),next=new Map(independentNodes.map(n=>[n.id,n]));
    b.spend(Math.max(1,prior.size+next.size));
    let boundaryValid=true;
    for(const road of independentRoads){
     b.spend();
     if(!target.has(road.a)&&!target.has(road.b))return {row,graph:observedGraph};
     if(classifyRoad(road).protected)throw Error('Protected road movement.');
     if(!contained(next.get(road.a),next.get(road.b),city.survey.boundary,b)){boundaryValid=false;break;}
    }
    if(!boundaryValid){row.reason='road-boundary-escape';return {row,graph:observedGraph};}
    row.status='verified-graph-only';row.verifiedGraph=true;row.fingerprint=sha(independent,b);row.reason=null;
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;row.reason='budget-exhausted:'+e.resource;}
   finally{row.stats=b.snapshot();}
   return {row,graph:observedGraph};
  };
  const remain=root.snapshot(),armCap={work:Math.floor(remain.remainingWork/3),stateExpansions:Math.floor(remain.remainingExpansions/3)};
  for(const strategy of ['connected-4-8','disconnected-4-8','adaptive-clearance']){
   const arm=createLareBudget(armCap,{parent:root,ceiling:limit}),seen=new Set(),record={strategy,status:'measured',reason:null,trials:0,stats:null};
   strategies.push(record);
   const run=ids=>{
    arm.spend(Math.max(1,ids.length*Math.ceil(Math.log2(ids.length+1))));
    const key=[...ids].sort().join('|');
    if(seen.has(key))return null;
    seen.add(key);
    const result=evaluate(ids,strategy,arm);record.trials++;return result;
   };
   try{
    if(strategy==='connected-4-8'){
     for(const seed of seedRows.slice(0,8)){
      const ids=[...seed.roads];
      while(ids.length<8){
       let next=null;
       for(const id of sorted){arm.spend(1+ids.length);if(!ids.includes(id)&&ids.some(x=>adjacent(x,id))){next=id;break;}}
       if(!next)break;ids.push(next);
       if(ids.length>=4)run(ids);
      }
     }
    }else if(strategy==='disconnected-4-8'){
     for(const seed of [[],...seedRows.slice(0,8).map(s=>s.roads)]){
      const ids=[...seed];
      for(const id of sorted){
       arm.spend(1+ids.length);if(ids.includes(id))continue;ids.push(id);
       if(ids.length>=4&&!isConnected(ids,arm))run(ids);
       if(ids.length===8)break;
      }
     }
    }else{
     let ids=[],current=base;
     while(ids.length<eligible){
      const weights=new Map();
      for(const issue of current.issues){
       arm.spend(1+issue.roadIds.length);
       if(!['unnormalized-crossing','overlapping-roads'].includes(issue.code))continue;
       for(const id of issue.roadIds)if(eligibleIds.has(id)&&!ids.includes(id)){arm.spend(1+ids.length);weights.set(id,(weights.get(id)??0)+1);}
      }
      if(!weights.size){record.reason='no-remaining-eligible-obstruction';break;}
      arm.spend(Math.max(1,weights.size*Math.ceil(Math.log2(weights.size+1))*8+current.issues.length));
      const previous=countConflicts(current);
      const choices=[...weights.keys()].sort((a,z)=>weights.get(z)-weights.get(a)||gains.get(z)-gains.get(a)||cmp(a,z));
      let next=null;
      for(const id of choices){
       const result=run([...ids,id]);
       if(result?.graph&&(result.row.reason==='translated-graph-invalid'||result.row.verifiedGraph)&&result.row.conflicts<previous){next={id,...result};break;}
      }
      if(!next){record.reason='no-connected-improving-removal';break;}
      ids.push(next.id);current=next.graph;
      if(next.row.verifiedGraph){record.reason='verified-graph-only';break;}
     }
    }
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;record.status='budget-refused';record.reason=e.resource;}
   finally{record.stats=arm.snapshot();}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

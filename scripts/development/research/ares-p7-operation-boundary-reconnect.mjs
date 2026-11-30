// Ascension D-07.2E2: operation-bound reconnect computation.
// No direct corpus or archive admission. The historical adapter owns source,
// prior-result verification, permission policy, shared root and result freeze.
// Preserve the original algorithm, independent checks and charge order.
import {prepareP7RetainedReplay} from './ares-p7-retained-replay.mjs';
import {createHash} from 'node:crypto';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-operation-fixed-boundary.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
export const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
const shape=g=>({valid:g.valid,issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size,components:g.components.length});
const edge=(a,z)=>a<z?a+'|'+z:z+'|'+a;
const conflict=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
function oracle(city,b){
 charge(b,city.nodes.length+city.roads.length);const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
 if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
function onRing(p,ring,b){charge(b,ring.length);return ring.some((a,i)=>distanceToSegment(p,a,ring[(i+1)%ring.length])<1e-6);}
export function segmentOnRing(a,z,ring,b){
 if(!onRing(a,ring,b)||!onRing(z,ring,b))return false;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1))*8);cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++)if(!onRing(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),ring,b))return false;
 return true;
}


const topology=i=>['orphan-junction','dangling-junction','disconnected-graph','protected-terminal-corridor'].includes(i.code);
const penalty=g=>Math.max(0,g.components.length-1)*4+g.issues.filter(topology).length;
const keys=g=>new Set(g.issues.filter(conflict).map(i=>i.code+':'+[...i.roadIds].sort(cmp).join('|')));
function intersects(p,q,index,b){
 b.spend(8);const a=index.get(p.a),z=index.get(p.b),c=index.get(q.a),d=index.get(q.b);
 const shared=[p.a,p.b].filter(id=>id===q.a||id===q.b);
 if(shared.length===2)return true;
 if(Math.max(a.x,z.x)+1e-6<Math.min(c.x,d.x)||Math.max(c.x,d.x)+1e-6<Math.min(a.x,z.x)||Math.max(a.y,z.y)+1e-6<Math.min(c.y,d.y)||Math.max(c.y,d.y)+1e-6<Math.min(a.y,z.y))return false;
 const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
 return !!(ab.length||ba.length)&&(!shared.length||[...ab,...ba].some(t=>t>1e-9&&t<1-1e-9));
}
export function runOperationBoundaryReconnect({city,context,root,fresh,buildGraph,finish,trials,outlineFits,outlineOnRing,input,old,outlineEvidence}){
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set(),originalRoads=new Map(city.roads.map(r=>[r.id,r])),originalNodes=new Map(city.nodes.map(n=>[n.id,n]));
  charge(root,city.nodes.length+city.roads.length+selected.size);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  if(perimeterViolations(city,{...city,nodes:translated},root).length)return finish('protected-movement-held');
  const protectedAnchors=new Set(city.plaza?.vertices??[]);
  for(const r of city.roads){root.spend();if(classifyRoad(r).reasons.some(x=>x!=='boundary')){protectedAnchors.add(r.a);protectedAnchors.add(r.b);}}
  for(const prior of old.trials.filter(t=>Number.isFinite(t.conflicts))){
   const rem=root.snapshot();if(fresh&&(!rem.remainingWork||!rem.remainingExpansions))return finish('budget-refused','root');const b=createLareBudget({work:Math.min(4000000,rem.remainingWork),stateExpansions:Math.min(16384,rem.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={strategy:prior.strategy,status:'refused',reason:null,priorVerified:prior.verifiedGraph,priorConflicts:prior.conflicts,priorComponents:prior.components,conflicts:null,components:null,perimeterConflicts:null,issues:null,links:[],screen:{pool:0,collisionHeld:0,containmentHeld:0,graphTrials:0,pairTrials:0},verifiedGraph:false,stats:null};
   trials.push(t);
   try{
    b.expand();const proposal=outlineEvidence.proposals.find(p=>p.strategy===prior.strategy&&p.status==='outline-feasible-only');if(!proposal)throw Error('Missing outline proposal.');
    let {ring,removed,reclass,retired,off,knownFields,nodes,index,roads,ringEdges,g}=prepareP7RetainedReplay({root,input,city,prior,proposal,b,selected,moved,protectedAnchors,originalRoads,originalNodes,translated,outlineFits,outlineOnRing,buildGraph});
    // Nearby endpoints only: one end must be a surviving endpoint of a
    // removed former perimeter edge. No new edits to any existing road.
    const endpoints=new Set();let max=0;
    for(const id of removed){
     b.spend();const r=originalRoads.get(id),a=originalNodes.get(r.a),z=originalNodes.get(r.b);
     max=Math.max(max,Math.hypot(a.x-z.x,a.y-z.y));for(const n of [r.a,r.b])if(index.has(n)&&!protectedAnchors.has(n))endpoints.add(n);
    }
    const maxLength=max*2;
    const legal=(next,current)=>!next.issues.some(i=>!topology(i)&&!conflict(i))&&[...keys(next)].every(k=>current.has(k));
    while(penalty(g)>0&&t.links.length<12&&t.screen.graphTrials<24){
     const comp=new Map();g.components.forEach((c,i)=>c.forEach(id=>comp.set(id,i)));
     const need=new Set(g.issues.filter(i=>i.code==='orphan-junction'||i.code==='dangling-junction').flatMap(i=>i.nodeIds));
     const existing=new Set(roads.map(r=>edge(r.a,r.b))),pairs=new Map();
     for(const a of [...endpoints].sort(cmp))for(const z of nodes){
      b.spend();if(a===z.id||protectedAnchors.has(z.id)||existing.has(edge(a,z.id)))continue;
      if(comp.get(a)===comp.get(z.id)&&!need.has(a)&&!need.has(z.id))continue;
      const u=index.get(a),length=Math.hypot(u.x-z.x,u.y-z.y);
      if(length<1e-6||length>maxLength)continue;
      const score=Number(comp.get(a)!==comp.get(z.id))*4+Number(need.has(a))+Number(need.has(z.id));
      pairs.set(edge(a,z.id),{a,b:z.id,length,score});
     }
     const ranked=[...pairs.values()];charge(b,ranked.length*Math.ceil(Math.log2(ranked.length+1))*8);ranked.sort((a,z)=>z.score-a.score||a.length-z.length||cmp(edge(a.a,a.b),edge(z.a,z.b)));
     const pool=[];
     for(const pair of ranked.slice(0,96)){
      if(!outlineFits(index.get(pair.a),index.get(pair.b),ring,b)){t.screen.containmentHeld++;continue;}
      if(roads.some(r=>intersects(pair,r,index,b))){t.screen.collisionHeld++;continue;}
      pool.push(pair);if(pool.length===24)break;
     }
     t.screen.pool+=pool.length;const current=keys(g),beforePenalty=penalty(g);
     const make=(p,i)=>{const id='BC-LINK-'+(t.links.length+i);if(originalRoads.has(id)||roads.some(r=>r.id===id))throw Error('Connector ID collision.');return {id,a:p.a,b:p.b,kind:'secondary'};};
     let improved=false;
     for(const pair of pool.slice(0,8)){
      if(t.screen.graphTrials>=24)break;
      const r=make(pair,1);b.expand();t.screen.graphTrials++;
      const next=buildGraph({nodes,roads:[...roads,r]},b);
      if(legal(next,current)&&penalty(next)<beforePenalty){roads.push(r);t.links.push(r);g=next;improved=true;break;}
     }
     if(!improved&&t.links.length<=10){
      outer:for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
       b.spend();if(t.screen.graphTrials>=24)break outer;
       if(intersects(pool[i],pool[j],index,b))continue;
       const a=make(pool[i],1),z=make(pool[j],2);b.expand();t.screen.graphTrials++;t.screen.pairTrials++;
       const next=buildGraph({nodes,roads:[...roads,a,z]},b);
       if(legal(next,current)&&penalty(next)<beforePenalty){roads.push(a,z);t.links.push(a,z);g=next;improved=true;break outer;}
      }
     }
     if(!improved)break;
    }
    t.conflicts=g.issues.filter(conflict).length;t.components=g.components.length;t.issues=[...new Set(g.issues.map(i=>i.code))].sort(cmp);
    const boundaryIds=new Set(roads.filter(r=>r.boundary).map(r=>r.id));
    t.perimeterConflicts=g.issues.filter(i=>conflict(i)&&i.roadIds.some(id=>boundaryIds.has(id))).length;
    if(t.conflicts>prior.conflicts||t.perimeterConflicts>prior.perimeterConflicts||t.components>prior.components)throw Error('Connector regression.');
    if(!g.valid){t.reason='graph-invalid';continue;}
    const independent={nodes:[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes],roads:[...city.roads.filter(r=>!removed.has(r.id)).map(r=>{if(!reclass.has(r.id))return r;const {boundary,...rest}=r;return rest;}),...prior.addedRoads,...t.links]};
    const order=new Map(roads.map((r,i)=>[r.id,i]));charge(b,roads.length*Math.ceil(Math.log2(roads.length+1))*8);independent.roads.sort((a,z)=>order.get(a.id)-order.get(z.id));
    if(!equal(independent,{nodes,roads}))throw Error('Connector reconstruction mismatch.');
    const verify=oracle(independent,b);
    if(!equal(shape(g),shape(verify)))throw Error('Connector independent graph mismatch.');
    if(!verify.valid||verify.components.length!==1||roads.some(r=>!outlineFits(index.get(r.a),index.get(r.b),ring,b))){t.reason='independent-refused';continue;}
    t.fingerprint=sha(independent);t.status='verified-graph-only';t.verifiedGraph=true;
   }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;t.reason='budget-exhausted:'+err.resource;}
   finally{t.stats=b.snapshot();}
  }
  return finish('measured');
}

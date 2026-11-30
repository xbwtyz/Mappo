import {visitP7SourceReferences} from './ares-p7-source-references.mjs';
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
// BC03I — detached boundary-anchor-only permission comparison.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshBoundaryGeometryMemo,freshSourceReferenceMemo,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {measurePerimeterReconnect} from './ares-p7-boundary-reconnect.mjs';
import {measurePerimeterInterior} from './ares-p7-boundary-interior.mjs';
import {measurePerimeterInteriorRepair} from './ares-p7-boundary-interior-repair.mjs';
import {measurePerimeterResidual} from './ares-p7-boundary-residual.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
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
function segmentOnRing(a,z,ring,b){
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
function read(m,kind,identity){
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-'+kind+'-'+identity.run+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==identity.source||e.runId!==identity.run||e.completenessJob!==identity.job)throw Error('Connector archive identity mismatch.');
 return e;
}
function intersects(p,q,index,b){
 b.spend(8);const a=index.get(p.a),z=index.get(p.b),c=index.get(q.a),d=index.get(q.b);
 const shared=[p.a,p.b].filter(id=>id===q.a||id===q.b);
 if(shared.length===2)return true;
 if(Math.max(a.x,z.x)+1e-6<Math.min(c.x,d.x)||Math.max(c.x,d.x)+1e-6<Math.min(a.x,z.x)||Math.max(a.y,z.y)+1e-6<Math.min(c.y,d.y)||Math.max(c.y,d.y)+1e-6<Math.min(a.y,z.y))return false;
 const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
 return !!(ab.length||ba.length)&&(!shared.length||[...ab,...ba].some(t=>t>1e-9&&t<1-1e-9));
}
// Bounded deterministic fallback: only individually eligible conflicting roads.
export function searchRoadPair(ranked,{remaining,charge,tryPair}){
 const ids=[...new Set(ranked)].slice(0,8);
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
  if(remaining()<=0)return null;
  charge();
  const pair=[ids[i],ids[j]],result=tryPair(pair);
  if(result)return {pair,result};
 }
 return null;
}
// The temporary cleared graph may be disconnected. Only a fully valid final
// graph is returned; failed or interrupted proposals never change the incumbent.
// Original junctions may disappear only when their entire remaining road
// incidence is gone. Known road endpoint/block vertex references are rebuilt
// by the structural path; all other references (including opaque keys) hold.
export function regionalRetirableJunctions(project,ids,held,b){
 const allowed=new Set();
 for(const n of project.city.nodes){b.spend();if(ids.has(n.id)&&!held.has(n.id)&&Object.keys(n).every(k=>['id','x','y'].includes(k)))allowed.add(n.id);}
 function walk(value,skip=false){
  b.spend();if(typeof value==='string'){if(!skip)allowed.delete(value);return;}
  if(!value||typeof value!=='object')return;
  for(const [k,v] of Object.entries(value)){b.spend();allowed.delete(k);walk(v,skip);}
 }
 for(const [key,value] of Object.entries(project)){
  b.spend();allowed.delete(key);
  if(key!=='city'){walk(value);continue;}
  for(const [collection,rows] of Object.entries(value)){
   b.spend();allowed.delete(collection);
   if(!['nodes','roads','blocks'].includes(collection)){walk(rows);continue;}
   for(const row of rows)for(const [k,v] of Object.entries(row)){
    b.spend();allowed.delete(k);
    walk(v,(collection==='nodes'&&k==='id')||(collection==='roads'&&['a','b'].includes(k))||(collection==='blocks'&&k==='vertices'));
   }
  }
 }
 return allowed;
}
export function reconstructConflictRegion({nodes,roads,graph,eligible,heldNodes,attachmentHeld=heldNodes,retirableNodes=new Set(),ring,originalIds},b){
 const conflictIds=new Set();
 for(const issue of graph.issues.filter(conflict)){
  b.spend();const allowed=issue.roadIds.filter(id=>eligible.has(id));
  if(!allowed.length)return {status:'refused',reason:'protected-residual-conflict',removed:[],links:[],graphTrials:0};
  for(const id of allowed)conflictIds.add(id);
 }
 if(!conflictIds.size)return {status:'refused',reason:'no-eligible-conflict-region',removed:[],links:[],graphTrials:0};
 const removed=roads.filter(r=>conflictIds.has(r.id));
 const index=new Map(nodes.map(n=>[n.id,n])),affected=new Set(removed.flatMap(r=>[r.a,r.b]));
 charge(b,nodes.length+roads.length+removed.length);
 let proposed=roads.filter(r=>!conflictIds.has(r.id)),graphTrials=0;
 const links=[],used=new Set([...originalIds,...roads.map(r=>r.id)]),removedPairs=new Set(removed.map(r=>edge(r.a,r.b)));
 const incidence=new Set(proposed.flatMap(r=>[r.a,r.b]));
 charge(b,proposed.length+nodes.length);
 const retiredNodes=nodes.filter(n=>affected.has(n.id)&&!incidence.has(n.id)&&retirableNodes.has(n.id)&&!heldNodes.has(n.id)).map(n=>n.id);
 const retiredSet=new Set(retiredNodes),workingNodes=nodes.filter(n=>!retiredSet.has(n.id));
 const finish=(reason,current=null)=>({status:'refused',reason,removed:removed.map(r=>r.id),retiredNodes:[],links:[],graphTrials,remaining:current?{components:current.components.length,issues:current.issues.map(i=>i.code)}:null});
 const build=rs=>{b.expand();graphTrials++;return buildP6BudgetedRoadGraph({nodes:workingNodes,roads:rs},b);};
 let current=build(proposed);
 if(current.issues.some(i=>!topology(i)))return finish('uncleared-geometry');
 let maxLength=0;
 for(const r of removed){b.spend();const a=index.get(r.a),z=index.get(r.b);maxLength=Math.max(maxLength,2*Math.hypot(a.x-z.x,a.y-z.y));}
 while(!current.valid||current.components.length!==1){
  const components=new Map();current.components.forEach((c,i)=>c.forEach(id=>{b.spend();components.set(id,i);}));
  const needs=new Set(current.issues.filter(i=>['orphan-junction','dangling-junction'].includes(i.code)).flatMap(i=>i.nodeIds));
  const existing=new Set(proposed.map(r=>edge(r.a,r.b))),pairs=new Map();
  charge(b,proposed.length);
  for(const a of affected)for(const z of workingNodes){
   b.spend();const k=edge(a,z.id);
   if(retiredSet.has(a)||a===z.id||attachmentHeld.has(a)||attachmentHeld.has(z.id)||existing.has(k)||removedPairs.has(k))continue;
   const bridge=components.get(a)!==components.get(z.id);
   if(!bridge&&!needs.has(a)&&!needs.has(z.id))continue;
   const p=index.get(a),len=Math.hypot(p.x-z.x,p.y-z.y);
   if(len<1e-6)continue;
   pairs.set(k,{a,b:z.id,len,local:len<=maxLength,score:Number(bridge)*4+Number(needs.has(a))+Number(needs.has(z.id))});
  }
  const ranked=[...pairs.values()];charge(b,ranked.length*Math.ceil(Math.log2(ranked.length+1))*8);
  ranked.sort((a,z)=>Number(z.local)-Number(a.local)||z.score-a.score||a.len-z.len||cmp(edge(a.a,a.b),edge(z.a,z.b)));
  let accepted=false;
  for(const q of ranked){
   b.spend();
   if(!fixedOutlineSegment(index.get(q.a),index.get(q.b),ring,b)||proposed.some(r=>intersects(q,r,index,b)))continue;
   const id='BC-REGION-LINK-'+(links.length+1);
   if(used.has(id))throw Error('Regional replacement identity collision');
   const road={id,a:q.a,b:q.b,kind:'secondary'},attempt=[...proposed,road],next=build(attempt);
   if(next.issues.some(i=>!topology(i))||penalty(next)>=penalty(current))continue;
   proposed=attempt;current=next;links.push(road);used.add(id);accepted=true;break;
  }
  if(!accepted)return finish('regional-reconnection-unavailable',current);
 }
 return {status:'reconstructed-graph-only',reason:null,nodes:workingNodes,roads:proposed,graph:current,removed:removed.map(r=>r.id),retiredNodes,links,graphTrials};
}
export const looseyGooseyModes=Object.freeze(['major','plaza','terminal','replacement','combined']);
export async function measureBoundaryAnchorRelaxation(id,{research=false,relaxBoundaryAnchors=false,looseyGooseyMode=null,relaxAdditionalProtections=false,roadLiberation=false,royalReconstruction=false,parent=null}={}){
 if(looseyGooseyMode!==null&&(!looseyGooseyModes.includes(looseyGooseyMode)||relaxAdditionalProtections!==true))return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const extra=looseyGooseyMode!==null;
 const enabled=k=>looseyGooseyMode===k||looseyGooseyMode==='combined';
 const fresh=isFreshBoundaryId(id);
 if(royalReconstruction&&!roadLiberation)throw Error('Regional reconstruction requires the qualified Road Liberation path.');
 if(roadLiberation&&(!fresh||!extra||looseyGooseyMode!=='combined'||!research))throw Error('Road Liberation requires fresh combined detached research.');
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true||relaxBoundaryAnchors!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,before=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source:before,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,trials:[]};
 if(before!==lock.source||historical&&historical.source!==before)throw Error('Connector source mismatch.');
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const sourceReferenceMemo=fresh?freshSourceReferenceMemo(root):null;
 const outlineMemo=fresh?freshBoundaryGeometryMemo(root):null;
 const outlineFits=(a,z,ring,b)=>outlineMemo?outlineMemo.check(fixedOutlineSegment,a,z,ring,b):fixedOutlineSegment(a,z,ring,b);
 const outlineOnRing=(a,z,ring,b)=>outlineMemo?outlineMemo.check(segmentOnRing,a,z,ring,b):segmentOnRing(a,z,ring,b);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Connector source mutated.');return riFreeze({id,source:before,control,status,reason,authority:'none',delta:null,trials,stats:root.snapshot()});};
 try{
  let old,outlineEvidence,reconnect,interior,repair,census,baseline;
  if(fresh){
   old=await freshPrior(root,id,measurePerimeterRetention);
   if(old.source!==before||old.authority!=='none'||old.delta!==null)throw Error('Fresh retention source mismatch.');
   if(old.status!=='measured')return finish(old.status,old.reason);
   outlineEvidence=await freshPrior(root,id,measureBoundaryReclaim);
   if(outlineEvidence.source!==before||outlineEvidence.authority!=='none'||outlineEvidence.delta!==null)throw Error('Fresh reclaim source mismatch.');
   if(outlineEvidence.status!=='measured')return finish(outlineEvidence.status,outlineEvidence.reason);
   reconnect=await freshPrior(root,id,measurePerimeterReconnect);
   if(reconnect.source!==before||reconnect.authority!=='none'||reconnect.delta!==null)throw Error('Fresh reconnect source mismatch.');
   if(reconnect.status!=='measured')return finish(reconnect.status,reconnect.reason);
   interior=await freshPrior(root,id,measurePerimeterInterior);
   if(interior.source!==before||interior.authority!=='none'||interior.delta!==null)throw Error('Fresh interior source mismatch.');
   if(interior.status!=='measured')return finish(interior.status,interior.reason);
   repair=await freshPrior(root,id,measurePerimeterInteriorRepair);
   if(repair.source!==before||repair.authority!=='none'||repair.delta!==null)throw Error('Fresh interior-repair source mismatch.');
   if(repair.status!=='measured')return finish(repair.status,repair.reason);
   census=await freshPrior(root,id,measurePerimeterResidual);
   if(census.source!==before||census.authority!=='none'||census.delta!==null)throw Error('Fresh residual source mismatch.');
   if(census.status!=='measured')return finish(census.status,census.reason);
   baseline=extra?await freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true}):null;
   if(extra&&(baseline.source!==before||baseline.authority!=='none'||baseline.delta!==null))throw Error('Fresh anchor source mismatch.');
   if(extra&&baseline.status!=='measured')return finish(baseline.status,baseline.reason);
  }else{
   baseline=extra?read(m,'anchor-relax',{source:'e1d2c6867ab59594177cff705da6c3aabc85b88d',run:46222381063,job:141220112185}).rows.find(r=>r.id===id):null;
  if(extra&&(!baseline||baseline.source!==before||baseline.authority!=='none'||baseline.delta!==null||baseline.status!=='measured'))throw Error('BC03I baseline mismatch.');
   old=read(m,'retention',{source:'c9eb95364a2bce35d2212e91b509ab6f1ed67530',run:46219162203,job:141210172717}).rows.find(r=>r.id===id);
   outlineEvidence=read(m,'reclaim',{source:'bc14912f739c35578f9a3cab20b4b57586e2f7c1',run:46218274902,job:141207582663}).rows.find(r=>r.id===id);
   reconnect=read(m,'reconnect',{source:'8e14a4bfdb7cb803c2af551a38a60a2f4a9ce90f',run:46220382852,job:141213835694}).rows.find(r=>r.id===id);
   interior=read(m,'interior',{source:'a7abbb7f14c430ba008c1b8026b123714d305eb1',run:46221309997,job:141216732854}).rows.find(r=>r.id===id);
   repair=read(m,'interior-repair',{source:'a7e6988305956e44a7e50327ac64674fb411f6ef',run:46221541518,job:141217414580}).rows.find(r=>r.id===id);
   census=read(m,'residual',{source:'e848e9c831c4c69c947d2fc0b12862506182bf8f',run:46221864275,job:141218492394}).rows.find(r=>r.id===id);
  if([old,outlineEvidence,reconnect,interior,repair,census].some(r=>!r||r.source!==before||r.authority!=='none'||r.delta!==null||r.status!=='measured'))throw Error('Connector evidence mismatch.');
  }
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set(),originalRoads=new Map(city.roads.map(r=>[r.id,r])),originalNodes=new Map(city.nodes.map(n=>[n.id,n]));
  charge(root,city.nodes.length+city.roads.length+selected.size);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  if(perimeterViolations(city,{...city,nodes:translated},root).length)return finish('protected-movement-held');
  const protectedAnchors=new Set(city.plaza?.vertices??[]);
  for(const r of city.roads){root.spend();if(classifyRoad(r).reasons.some(x=>x!=='boundary')){protectedAnchors.add(r.a);protectedAnchors.add(r.b);}}
  const originalGraph=buildGraph({nodes:city.nodes,roads:city.roads},root);
  const terminal=new Set(originalGraph.terminalRoadIds);
  const originalAnchors=new Set(protectedAnchors);
  for(const r of city.roads){root.spend();if(classifyRoad(r).protected||terminal.has(r.id)){originalAnchors.add(r.a);originalAnchors.add(r.b);}}
  const blockEdges=new Map();
  for(const block of city.blocks){const vs=block.vertices;for(let i=0;i<vs.length;i++){root.spend();const k=edge(vs[i],vs[(i+1)%vs.length]);blockEdges.set(k,(blockEdges.get(k)??0)+1);}}
  for(const prior of old.trials.filter(t=>Number.isFinite(t.conflicts))){
   const connected=reconnect.trials.find(t=>t.strategy===prior.strategy);
   if(!connected||connected.components!==1||!Number.isFinite(connected.conflicts)){if(fresh){trials.push({strategy:prior.strategy,status:'refused',reason:'prior-connected-unavailable',verifiedGraph:false});continue;}throw Error('Missing connected research candidate.');}
   const incumbent=interior.trials.find(t=>t.strategy===prior.strategy);
   if(!incumbent||incumbent.components!==1||!Number.isFinite(incumbent.conflicts)){if(fresh){trials.push({strategy:prior.strategy,status:'refused',reason:'prior-incumbent-unavailable',verifiedGraph:false});continue;}throw Error('Missing interior incumbent.');}
   const repaired=repair.trials.find(t=>t.strategy===prior.strategy);
   if(!repaired||repaired.components!==1||!Number.isFinite(repaired.conflicts)){if(fresh){trials.push({strategy:prior.strategy,status:'refused',reason:'prior-repaired-unavailable',verifiedGraph:false});continue;}throw Error('Missing repair incumbent.');}
   const rem=root.snapshot();if(fresh&&(!rem.remainingWork||!rem.remainingExpansions))return finish('budget-refused','root');const b=createLareBudget({work:Math.min(4000000,rem.remainingWork),stateExpansions:Math.min(16384,rem.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={strategy:prior.strategy,status:'refused',reason:null,priorVerified:repaired.verifiedGraph,priorConflicts:repaired.conflicts,priorComponents:repaired.components,conflicts:null,components:null,perimeterConflicts:null,issues:null,links:connected.links,removedInterior:[],seedRemoved:[],repairLinks:[],deferredRefs:[],held:[],residual:[],screen:{graphTrials:0,topologyHeld:0,repairTrials:0,geometryHeld:0},census:[],relaxedEligible:[],relaxedHeld:[],additionalRemoved:[],additionalLinks:[],verifiedGraph:false,stats:null};
   trials.push(t);
   try{
    b.expand();const proposal=outlineEvidence.proposals.find(p=>p.strategy===prior.strategy&&p.status==='outline-feasible-only');if(!proposal)throw Error('Missing outline proposal.');
    const ring=proposal.outline;charge(b,ring.length*ring.length*8);validateBoundary(ring);
    if(!city.survey.boundary.every((p,i)=>outlineFits(p,city.survey.boundary[(i+1)%city.survey.boundary.length],ring,b)))throw Error('Old domain lost.');
    const removed=new Set(prior.removed),reclass=new Set(prior.reclassified),retired=new Set(prior.retired),off=new Set(proposal.perimeterRoadsOffNewOutline);
    const knownFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
    for(const rid of [...removed,...reclass]){
     b.spend();const r=originalRoads.get(rid);
     if(!r||!off.has(rid)||selected.has(rid)||classifyRoad(r).reasons.join('|')!=='boundary'||Object.keys(r).some(k=>!knownFields.has(k))||removed.has(rid)&&reclass.has(rid))throw Error('Unsafe archived perimeter record.');
    }
    if(removed.size+reclass.size!==off.size)throw Error('Incomplete perimeter inventory.');
    for(const nid of retired){
     b.spend();if(!originalNodes.has(nid)||moved.has(nid)||protectedAnchors.has(nid)||Object.keys(originalNodes.get(nid)).some(k=>!['id','x','y'].includes(k)))throw Error('Unsafe retired node.');
     charge(b,city.roads.length);
     if(city.roads.some(r=>(r.a===nid||r.b===nid)&&!removed.has(r.id)))throw Error('Retired node still referenced.');
    }
    let nodes=[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes];const index=new Map(nodes.map(n=>[n.id,n]));
    if(index.size!==nodes.length||prior.addedNodes.some(n=>originalNodes.has(n.id)))throw Error('Temporary node collision.');
    // Reproduce the exact old construction ordering.
    let roads=[...city.roads.filter(r=>!off.has(r.id)),...prior.addedRoads,...proposal.perimeterRoadsOffNewOutline.slice().sort(cmp).filter(id=>reclass.has(id)).map(id=>{const {boundary,...r}=originalRoads.get(id);return r;})];
    if(new Set(roads.map(r=>r.id)).size!==roads.length||prior.addedRoads.some(r=>originalRoads.has(r.id)||!r.boundary))throw Error('Temporary road collision.');
    const ringEdges=new Set(prior.cycle.map((id,i)=>edge(id,prior.cycle[(i+1)%prior.cycle.length])));
    if(roads.filter(r=>r.boundary).length!==ringEdges.size||roads.some(r=>r.boundary&&(!ringEdges.has(edge(r.a,r.b))||!outlineOnRing(index.get(r.a),index.get(r.b),ring,b))))throw Error('Perimeter ring mismatch.');
    if(roads.some(r=>!outlineFits(index.get(r.a),index.get(r.b),ring,b)))throw Error('Archived road containment mismatch.');
    let g=buildGraph({nodes,roads},b);
    if(g.issues.filter(conflict).length!==prior.conflicts||g.components.length!==prior.components||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),prior.issues))throw Error('Archived retention graph mismatch.');
    if(prior.verifiedGraph&&!g.valid)throw Error('Prior verified graph lost.');
    // Exact archived connector replay; no new links or node movement.
    const linkedIds=new Set(roads.map(r=>r.id));
    for(const r of connected.links){
     b.spend();if(linkedIds.has(r.id)||originalRoads.has(r.id)||r.boundary||r.kind!=='secondary'||!index.has(r.a)||!index.has(r.b)||r.a===r.b||protectedAnchors.has(r.a)||protectedAnchors.has(r.b)||!outlineFits(index.get(r.a),index.get(r.b),ring,b))throw Error('Unsafe archived connector.');
     linkedIds.add(r.id);roads.push(r);
    }
    g=buildGraph({nodes,roads},b);
    if(g.components.length!==1||g.issues.filter(conflict).length!==connected.conflicts||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),connected.issues))throw Error('Connected candidate replay mismatch.');
    if(connected.verifiedGraph&&(!g.valid||sha({nodes,roads})!==connected.fingerprint))throw Error('Prior verified fingerprint lost.');
    const obstructionIds=new Set(g.issues.filter(conflict).flatMap(i=>i.roadIds));
    const refs=new Map();
    function scan(value,collection,owner,path){
     b.spend();
     if(typeof value==='string'&&obstructionIds.has(value)){
      if(collection==='roads'&&owner===value&&path==='id')return;
      if(!refs.has(value))refs.set(value,[]);
      refs.get(value).push({road:value,collection,owner,path,known:['properties','plots','buildings'].includes(collection)&&path==='frontageRoadId'});
     }else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
    }
    if(obstructionIds.size)visitP7SourceReferences(city,obstructionIds,b,sourceReferenceMemo,scan);
    const eligible=new Set(),why=new Map();
    for(const rid of [...obstructionIds].sort(cmp)){
     b.spend();const r=originalRoads.get(rid);let reason=null;
     if(!r||selected.has(rid)||classifyRoad(r).protected||terminal.has(rid)||originalAnchors.has(r.a)||originalAnchors.has(r.b))reason='protected-selected-or-nonoriginal';
     else if(r.kind==='primary')reason='major-road-held';
     else if(Object.keys(r).some(k=>!knownFields.has(k))||[r.a,r.b].some(id=>Object.keys(originalNodes.get(id)).some(k=>!['id','x','y'].includes(k))))reason='opaque-record';
     else if((refs.get(rid)??[]).some(x=>!x.known))reason='unclassified-reference';
     else if(blockEdges.get(edge(r.a,r.b))!==2)reason='block-edge-ambiguity';
     if(reason){why.set(rid,reason);t.held.push({id:rid,reason});}else eligible.add(rid);
    }
    // Recheck every archived minor removal against fresh eligibility. Retain
    // the exact incumbent rather than rerun a different greedy ordering.
    for(const rid of incumbent.removedInterior){
     b.spend();if(!eligible.has(rid))throw Error('Unsafe archived interior removal.');
     eligible.delete(rid);t.removedInterior.push(rid);t.seedRemoved.push(rid);t.deferredRefs.push(...(refs.get(rid)??[]));
    }
    roads=roads.filter(r=>!t.seedRemoved.includes(r.id));
    g=buildGraph({nodes,roads},b);
    if(g.components.length!==1||g.issues.filter(conflict).length!==incumbent.conflicts||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),incumbent.issues))throw Error('Interior incumbent replay mismatch.');
    if(incumbent.verifiedGraph&&(!g.valid||sha({nodes,roads})!==incumbent.fingerprint))throw Error('Verified interior incumbent lost.');
    // Replay, not search: preserve exact archived repair records and ordering.
    if(!equal(t.seedRemoved,repaired.seedRemoved))throw Error('Repair seed mismatch.');
    for(const rid of repaired.removedInterior.filter(id=>!t.seedRemoved.includes(id))){
     b.spend();if(!eligible.has(rid))throw Error('Unsafe archived replacement removal.');
     eligible.delete(rid);t.removedInterior.push(rid);t.deferredRefs.push(...(refs.get(rid)??[]));
    }
    roads=roads.filter(r=>!t.removedInterior.includes(r.id));
    const repairIds=new Set(roads.map(r=>r.id));
    for(const r of repaired.repairLinks){
     b.spend();if(repairIds.has(r.id)||originalRoads.has(r.id)||r.boundary||r.kind!=='secondary'||!index.has(r.a)||!index.has(r.b)||r.a===r.b||originalAnchors.has(r.a)||originalAnchors.has(r.b)||!outlineFits(index.get(r.a),index.get(r.b),ring,b))throw Error('Unsafe repair link replay.');
     repairIds.add(r.id);roads.push(r);t.repairLinks.push(r);
    }
    g=buildGraph({nodes,roads},b);
    if(g.components.length!==1||g.issues.filter(conflict).length!==repaired.conflicts||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),repaired.issues))throw Error('Repair incumbent graph mismatch.');
    if(repaired.verifiedGraph&&(!g.valid||sha({nodes,roads})!==repaired.fingerprint))throw Error('Verified repair incumbent lost.');
    const candidateRoads=new Map(roads.map(r=>[r.id,r]));
    const anchorDetails=new Map();
    for(const r of city.roads){
     b.spend();const reasons=classifyRoad(r).reasons;
     for(const id of [r.a,r.b]){
      if(!anchorDetails.has(id))anchorDetails.set(id,new Set());
      for(const reason of reasons)anchorDetails.get(id).add(reason);
      if(terminal.has(r.id))anchorDetails.get(id).add('terminal');
     }
    }
    for(const id of city.plaza?.vertices??[]){
     if(!anchorDetails.has(id))anchorDetails.set(id,new Set());
     anchorDetails.get(id).add('plaza');
    }
    function classify(rid){
     b.spend();const r=originalRoads.get(rid),candidate=candidateRoads.get(rid);
     if(!candidate)throw Error('Missing residual road.');
     const flags=r?classifyRoad(r).reasons:classifyRoad(candidate).reasons;
     const anchors=[candidate.a,candidate.b].map(id=>({id,reasons:[...(anchorDetails.get(id)??[])].sort(cmp)}));
     const anchorReasons=[...new Set(anchors.flatMap(a=>a.reasons))];
     let category;
     if(selected.has(rid))category='selected';
     else if(!r)category=candidate.boundary?'new-perimeter':'new-connector';
     else if(flags.length)category=flags.join('|')==='boundary'?'original-perimeter':'protected-infrastructure';
     else if(terminal.has(rid))category='terminal-road';
     else if(anchorReasons.length)category=anchorReasons.every(x=>x==='boundary')?'boundary-anchor-only':'other-protected-anchor';
     else if(r.kind==='primary')category='major-road';
     else if(eligible.has(rid))category='eligible-minor';
     else category=why.get(rid)??'unclassified';
     return {id:rid,category,kind:candidate.kind,flags,anchors,selected:selected.has(rid),movedEndpoints:[candidate.a,candidate.b].filter(id=>moved.has(id)),original:!!r};
    }
    t.residual=g.issues.filter(conflict).map(i=>({code:i.code,roads:i.roadIds.map(id=>({id,reason:why.get(id)??(eligible.has(id)?'eligible-survivor':'held')}))}));
    for(const i of g.issues.filter(conflict)){
     const records=i.roadIds.map(classify);
     const pair=records.length===2?records.map(r=>candidateRoads.get(r.id)):null;
     let geometry=null;
     if(pair){
      const [r,q]=pair,a=index.get(r.a),z=index.get(r.b),c=index.get(q.a),d=index.get(q.b);
      b.spend(16);const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
      const shared=[r.a,r.b].filter(id=>id===q.a||id===q.b);
      geometry={shared,firstCuts:ab,secondCuts:ba,interiorFirst:ab.some(t=>t>1e-9&&t<1-1e-9),interiorSecond:ba.some(t=>t>1e-9&&t<1-1e-9)};
     }
     t.census.push({code:i.code,roads:records,geometry,hasEligibleMinor:records.some(r=>r.category==='eligible-minor'),hasOrdinaryBoundaryAnchor:records.some(r=>r.category==='boundary-anchor-only'),hasMajor:records.some(r=>r.category==='major-road'),allSelected:records.every(r=>r.selected)});
    }
    if(!equal(t.residual,repaired.residual))throw Error('Residual issue identity mismatch.');
    const observed=census.trials.find(x=>x.strategy===prior.strategy);
    if(fresh&&(!observed||!Number.isFinite(observed.conflicts))){t.reason='prior-census-unavailable';continue;}
    if(!observed||!equal(t.census,observed.census)||observed.conflicts!==repaired.conflicts)throw Error('Residual census replay mismatch.');
    // The ONLY newly relaxed restriction: attachment to an old boundary
    // junction. Do not remove any actual protected road, original major
    // road, terminal corridor, selected road or road with opaque data.
    // All junction coordinates and the new perimeter cycle stay fixed.
    let fixedAnchors=new Set([...anchorDetails].filter(([id,reasons])=>[...reasons].some(x=>x!=='boundary')).map(([id])=>id));
    const newEligible=new Set();
    for(const rid of [...new Set(t.census.flatMap(i=>i.roads.filter(r=>r.category==='boundary-anchor-only').map(r=>r.id)))].sort(cmp)){
     b.spend();const r=originalRoads.get(rid);let reason=null;
     if(!r||selected.has(rid)||classifyRoad(r).protected||terminal.has(rid)||fixedAnchors.has(r.a)||fixedAnchors.has(r.b))reason='hard-protected';
     else if(r.kind==='primary')reason='major-road-held';
     else if(Object.keys(r).some(k=>!knownFields.has(k))||[r.a,r.b].some(id=>Object.keys(originalNodes.get(id)).some(k=>!['id','x','y'].includes(k))))reason='opaque-record';
     else if((refs.get(rid)??[]).some(x=>!x.known))reason='unclassified-reference';
     else if(blockEdges.get(edge(r.a,r.b))!==2)reason='block-edge-ambiguity';
     if(reason)t.relaxedHeld.push({id:rid,reason});
     else{eligible.add(rid);newEligible.add(rid);t.relaxedEligible.push(rid);why.delete(rid);}
    }
    const topologyKeys=g=>new Set(g.issues.filter(i=>!conflict(i)).map(i=>i.code+':'+i.nodeIds.join('|')+':'+i.roadIds.join('|')));
    const legal=(next,current,oldTopo)=>{const k=keys(next);return next.components.length===1&&![...topologyKeys(next)].some(x=>!oldTopo.has(x))&&k.size<current.size&&[...k].every(x=>current.has(x));};
    // BC03I first, unchanged. BC03J shares its existing limits and
    // extends only an exactly replayed, still-invalid incumbent.
    if(extra){t.mode=looseyGooseyMode;t.extraEligible=[];t.extraHeld=[];t.extraRemoved=[];t.removedConnectors=[];}
    for(let pass=0;pass<(extra?2:1);pass++){
     if(pass===1){
      const archived=baseline.trials.find(x=>x.strategy===t.strategy);
      if(fresh&&(!archived||!Number.isFinite(archived.conflicts))){t.reason='prior-anchor-unavailable';break;}
      if(!archived||g.issues.filter(conflict).length!==archived.conflicts||g.components.length!==archived.components||!equal(t.additionalRemoved,archived.additionalRemoved)||!equal(t.additionalLinks,archived.additionalLinks)||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),archived.issues))throw Error('BC03I exact incumbent replay mismatch.');
      t.baselineConflicts=archived.conflicts;t.baselineVerified=archived.verifiedGraph;
      if(archived.verifiedGraph){if(!g.valid||sha({nodes,roads})!==archived.fingerprint)throw Error('BC03I positive lost.');break;}
      const allowedAnchor=reason=>reason==='boundary'||reason==='plaza'&&enabled('plaza')||reason==='terminal'&&enabled('terminal');
      fixedAnchors=new Set([...anchorDetails].filter(([id,reasons])=>[...reasons].some(x=>!allowedAnchor(x))).map(([id])=>id));
      const generatedLinks=new Set([...t.links,...t.repairLinks,...t.additionalLinks].map(r=>r.id));
      for(const rid of [...new Set(g.issues.filter(conflict).flatMap(i=>i.roadIds))].sort(cmp)){
       b.spend();if(eligible.has(rid))continue;
       const candidate=roads.find(r=>r.id===rid),original=originalRoads.get(rid);let reason=null;
       if(!candidate||selected.has(rid)||classifyRoad(candidate).protected||original&&classifyRoad(original).protected)reason='hard-protected';
       else if(!original&&(!enabled('replacement')||!generatedLinks.has(rid)))reason='replacement-held';
       else if(candidate.kind==='primary'&&!enabled('major'))reason='major-held';
       else if(terminal.has(rid)&&!enabled('terminal'))reason='terminal-held';
       else if(fixedAnchors.has(candidate.a)||fixedAnchors.has(candidate.b))reason='anchor-held';
       else if(Object.keys(candidate).some(k=>!knownFields.has(k))||[candidate.a,candidate.b].some(id=>Object.keys(index.get(id)).some(k=>!['id','x','y'].includes(k))))reason='opaque-record';
       else if((refs.get(rid)??[]).some(x=>!x.known))reason='unclassified-reference';
       else if(original&&blockEdges.get(edge(original.a,original.b))!==2)reason='block-edge-ambiguity';
       if(reason)t.extraHeld.push({id:rid,reason});
       else{eligible.add(rid);newEligible.add(rid);why.delete(rid);t.extraEligible.push(rid);}
      }
     }
    while(g.issues.some(conflict)&&t.screen.graphTrials<24&&t.additionalRemoved.length<16){
     const counts=new Map();
     for(const i of g.issues.filter(conflict))for(const rid of i.roadIds){b.spend();if(eligible.has(rid))counts.set(rid,(counts.get(rid)??0)+1);}
     const ranked=[...counts].sort((a,z)=>z[1]-a[1]||Number(newEligible.has(z[0]))-Number(newEligible.has(a[0]))||cmp(a[0],z[0]));
     const current=keys(g),oldTopo=topologyKeys(g);let improved=false;
     for(const [rid] of ranked){
      if(t.screen.graphTrials>=24)break;
      b.expand();t.screen.graphTrials++;
      const original=originalRoads.get(rid)??roads.find(r=>r.id===rid),attempt=roads.filter(r=>r.id!==rid);
      let next=buildGraph({nodes,roads:attempt},b),acceptedRoads=attempt,link=null;
      if(!legal(next,current,oldTopo)){
       t.screen.topologyHeld++;
       const baseKeys=keys(next);
       if(t.additionalLinks.length>=8||baseKeys.size>=current.size||[...baseKeys].some(k=>!current.has(k)))continue;
       const comp=new Map();next.components.forEach((c,i)=>c.forEach(id=>comp.set(id,i)));
       const needs=new Set(next.issues.filter(i=>['orphan-junction','dangling-junction'].includes(i.code)).flatMap(i=>i.nodeIds));
       const u=index.get(original.a),v=index.get(original.b),maxLength=2*Math.hypot(u.x-v.x,u.y-v.y);
       const existing=new Set(attempt.map(r=>edge(r.a,r.b))),pairs=new Map();
       for(const a of [original.a,original.b])for(const z of nodes){
        b.spend();if(a===z.id||fixedAnchors.has(a)||fixedAnchors.has(z.id)||moved.has(a)||moved.has(z.id)||existing.has(edge(a,z.id))||edge(a,z.id)===edge(original.a,original.b))continue;
        if(comp.get(a)===comp.get(z.id)&&!needs.has(a)&&!needs.has(z.id))continue;
        const p=index.get(a),len=Math.hypot(p.x-z.x,p.y-z.y);
        if(len<1e-6||len>maxLength)continue;
        pairs.set(edge(a,z.id),{a,b:z.id,len,score:Number(comp.get(a)!==comp.get(z.id))*4+Number(needs.has(a))+Number(needs.has(z.id))});
       }
       const candidates=[...pairs.values()];charge(b,candidates.length*Math.ceil(Math.log2(candidates.length+1))*8);
       candidates.sort((a,z)=>z.score-a.score||a.len-z.len||cmp(edge(a.a,a.b),edge(z.a,z.b)));
       let tested=0;
       for(const q of candidates.slice(0,96)){
        if(t.screen.graphTrials>=24||tested>=8)break;
        if(!outlineFits(index.get(q.a),index.get(q.b),ring,b)||attempt.some(r=>intersects(q,r,index,b))){t.screen.geometryHeld++;continue;}
        const id='BC-RELAX-LINK-'+(t.additionalLinks.length+1);if(originalRoads.has(id)||roads.some(r=>r.id===id))throw Error('Relaxed repair identity collision.');
        const proposed={id,a:q.a,b:q.b,kind:'secondary'};
        b.expand();t.screen.graphTrials++;t.screen.repairTrials++;tested++;
        const candidate=buildGraph({nodes,roads:[...attempt,proposed]},b);
        if(!legal(candidate,current,oldTopo))continue;
        next=candidate;acceptedRoads=[...attempt,proposed];link=proposed;break;
       }
       if(!link)continue;
      }
      roads=acceptedRoads;g=next;eligible.delete(rid);
      if(originalRoads.has(rid)){t.removedInterior.push(rid);t.deferredRefs.push(...(refs.get(rid)??[]));}
      else {if(!extra||pass!==1||!enabled('replacement'))throw Error('Unexpected connector removal.');t.removedConnectors.push(rid);}
      t.additionalRemoved.push(rid);
      if(pass===1)t.extraRemoved.push(rid);
      if(link)t.additionalLinks.push(link);
      improved=true;break;
     }
     // Only the final opt-in pass may try a coordinated pair.
      if(!improved&&roadLiberation&&pass===1&&t.additionalRemoved.length<=14){
       const found=searchRoadPair(ranked.map(([rid])=>rid),{
        remaining:()=>24-t.screen.graphTrials,charge:()=>b.spend(),
        tryPair:pair=>{
         if(pair.some(rid=>!eligible.has(rid)))throw Error('Pair eligibility changed');
         b.expand();t.screen.graphTrials++;t.screen.pairTrials=(t.screen.pairTrials??0)+1;
         const attempt=roads.filter(r=>!pair.includes(r.id));
         const next=buildGraph({nodes,roads:attempt},b);
         return legal(next,current,oldTopo)?{attempt,next}:null;
        }
       });
       if(found){
        roads=found.result.attempt;g=found.result.next;
        for(const rid of found.pair){
         eligible.delete(rid);
         if(originalRoads.has(rid)){t.removedInterior.push(rid);t.deferredRefs.push(...(refs.get(rid)??[]));}
         else {if(!enabled('replacement'))throw Error('Unexpected pair connector removal');t.removedConnectors.push(rid);}
         t.additionalRemoved.push(rid);t.extraRemoved.push(rid);
        }
        (t.coordinatedPairs??=[]).push(found.pair);improved=true;
       }
      }
      if(!improved)break;
    }
    }
    if(t.reason==='prior-anchor-unavailable')continue;
    if(royalReconstruction&&!g.valid&&g.issues.some(conflict)){
     const heldNodes=new Set([...fixedAnchors,...moved,...protectedAnchors]);
     // Only endpoints of currently eligible conflicting roads can enter
     // the source retirement scan. Attachment does not move a selected node.
     const possible=new Set();
     for(const issue of g.issues.filter(conflict))for(const rid of issue.roadIds){b.spend();if(eligible.has(rid)){const r=roads.find(r=>r.id===rid);if(r){possible.add(r.a);possible.add(r.b);}}}
     const retirableNodes=regionalRetirableJunctions(project,possible,heldNodes,b);
     const rebuild=reconstructConflictRegion({nodes,roads,graph:g,eligible,heldNodes,attachmentHeld:new Set([...fixedAnchors,...protectedAnchors]),retirableNodes,ring,originalIds:originalRoads.keys()},b);
     t.regionalReconstruction={status:rebuild.status,reason:rebuild.reason,removed:rebuild.removed,retiredNodes:rebuild.retiredNodes??[],links:rebuild.links.map(r=>r.id),graphTrials:rebuild.graphTrials,remaining:rebuild.remaining??null};
     if(rebuild.status==='reconstructed-graph-only'){
      nodes=rebuild.nodes;roads=rebuild.roads;g=rebuild.graph;
      t.regionalRetiredNodes=rebuild.retiredNodes;
      for(const nid of rebuild.retiredNodes){if(!retirableNodes.has(nid))throw Error('Regional node retirement escaped eligibility');retired.add(nid);}
      for(const rid of rebuild.removed){
       if(!eligible.has(rid))throw Error('Regional retirement escaped eligible inventory');
       eligible.delete(rid);
       if(originalRoads.has(rid)){t.removedInterior.push(rid);t.deferredRefs.push(...(refs.get(rid)??[]));}
       else {if(!enabled('replacement'))throw Error('Unexpected regional connector retirement');t.removedConnectors.push(rid);}
       t.additionalRemoved.push(rid);t.extraRemoved.push(rid);
      }
      t.additionalLinks.push(...rebuild.links);
     }
    }
    t.residual=g.issues.filter(conflict).map(i=>({code:i.code,roads:i.roadIds.map(id=>({id,reason:why.get(id)??(eligible.has(id)?'eligible-survivor':'held')}))}));
    const priorRoads=new Map([...city.roads.filter(r=>!off.has(r.id)),...prior.addedRoads].map(r=>[r.id,r]));
    for(const r of roads.filter(r=>r.boundary)){b.spend();if(!equal(r,priorRoads.get(r.id)))throw Error('Actual perimeter record changed.');}
    if(roads.filter(r=>r.boundary).length!==ringEdges.size)throw Error('Actual perimeter cycle lost.');

    t.conflicts=g.issues.filter(conflict).length;t.components=g.components.length;t.issues=[...new Set(g.issues.map(i=>i.code))].sort(cmp);
    const boundaryIds=new Set(roads.filter(r=>r.boundary).map(r=>r.id));
    t.perimeterConflicts=g.issues.filter(i=>conflict(i)&&i.roadIds.some(id=>boundaryIds.has(id))).length;
    if(t.conflicts>repaired.conflicts||t.perimeterConflicts!==0||t.components!==1)throw Error('Connector regression.');
    if(!g.valid){t.reason='graph-invalid';continue;}
    const independent={nodes:[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes],roads:[...city.roads.filter(r=>!removed.has(r.id)&&!t.removedInterior.includes(r.id)).map(r=>{if(!reclass.has(r.id))return r;const {boundary,...rest}=r;return rest;}),...prior.addedRoads,...[...t.links,...t.repairLinks,...t.additionalLinks].filter(r=>!t.removedConnectors?.includes(r.id))]};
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
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


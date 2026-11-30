import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {visitP7SourceReferences} from './ares-p7-source-references.mjs';
// BC03C — detached perimeter reconstruction. Not a persisted city or Apply candidate.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshBoundaryGeometryMemo,freshGraphMemo,freshSourceReferenceMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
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

// Research-only ring builder. Preserve all existing node coordinates and
// matching old boundary edge records. Add new temporary corner/edge IDs.
export function buildPerimeterRing(nodes,roads,ring,b){
 const retained=[...nodes],known=new Set(nodes.map(n=>n.id)),roadIds=new Set(roads.map(r=>r.id));
 const corners=[],addedNodes=[],addedRoads=[],cycle=[],edgeRecords=new Map();
 for(const r of roads){b.spend();edgeRecords.set(edge(r.a,r.b),r);}
 for(const p of ring){
  charge(b,nodes.length);
  const hits=nodes.filter(n=>Math.hypot(n.x-p.x,n.y-p.y)<1e-7);
  if(hits.length>1)return {reason:'ambiguous-corner'};
  if(hits.length===1){corners.push(hits[0]);continue;}
  const id='BC-TEMP-N-'+(addedNodes.length+1);
  if(known.has(id))throw Error('Temporary node ID collision.');
  const n={id,x:p.x,y:p.y};known.add(id);addedNodes.push(n);retained.push(n);corners.push(n);
 }
 for(let i=0;i<ring.length;i++){
  const a=corners[i],z=corners[(i+1)%ring.length],dx=z.x-a.x,dy=z.y-a.y,den=dx*dx+dy*dy;
  if(den<1e-12)return {reason:'degenerate-ring-edge'};
  const along=[{n:a,t:0},{n:z,t:1}];
  for(const n of retained){
   b.spend();if(n.id===a.id||n.id===z.id)continue;
   const t=((n.x-a.x)*dx+(n.y-a.y)*dy)/den;
   if(t>1e-9&&t<1-1e-9&&distanceToSegment(n,a,z)<1e-7)along.push({n,t});
  }
  charge(b,along.length*Math.ceil(Math.log2(along.length+1))*8);along.sort((a,z)=>a.t-z.t||cmp(a.n.id,z.n.id));
  for(let j=0;j<along.length-1;j++){
   b.spend();const u=along[j].n,v=along[j+1].n;
   if(Math.hypot(u.x-v.x,u.y-v.y)<1e-7)return {reason:'coincident-perimeter-junctions'};
   cycle.push(u.id);
   const match=edgeRecords.get(edge(u.id,v.id));
   if(match){if(!match.boundary)return {reason:'existing-nonboundary-edge-on-ring'};continue;}
   const id='BC-TEMP-R-'+(addedRoads.length+1);
   if(roadIds.has(id))throw Error('Temporary road ID collision.');
   const r={id,a:u.id,b:v.id,kind:'secondary',boundary:true};roadIds.add(id);edgeRecords.set(edge(u.id,v.id),r);addedRoads.push(r);
  }
 }
 if(new Set(cycle).size!==cycle.length)return {reason:'repeated-ring-junction'};
 const full=[...roads,...addedRoads],boundary=full.filter(r=>r.boundary);
 const expected=new Set(cycle.map((id,i)=>edge(id,cycle[(i+1)%cycle.length])));
 if(boundary.length!==expected.size||boundary.some(r=>!expected.has(edge(r.a,r.b))))return {reason:'perimeter-cycle-mismatch'};
 return {nodes:retained,roads:full,addedNodes,addedRoads,cycle};
}
export async function measurePerimeterReconstruction(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,before=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source:before,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,trials:[]};
 if(before!==lock.source||historical&&historical.source!==before)throw Error('Perimeter source mismatch.');
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];let baseline=null;
 const sourceReferenceMemo=fresh?freshSourceReferenceMemo(root):null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const outlineMemo=fresh?freshBoundaryGeometryMemo(root):null;
 const outlineFits=(a,z,ring,b)=>outlineMemo?outlineMemo.check(fixedOutlineSegment,a,z,ring,b):fixedOutlineSegment(a,z,ring,b);
 const outlineOnRing=(a,z,ring,b)=>outlineMemo?outlineMemo.check(segmentOnRing,a,z,ring,b):segmentOnRing(a,z,ring,b);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Perimeter source mutated.');return riFreeze({id,source:before,control,status,reason,authority:'none',delta:null,baseline,trials,stats:root.snapshot()});};
 try{
  let prior;
  if(fresh){
   prior=await freshPrior(root,id,measureBoundaryReclaim);
   if(prior.source!==before||prior.authority!=='none'||prior.delta!==null)throw Error('Fresh reclaim source mismatch.');
   if(prior.status!=='measured')return finish(prior.status,prior.reason);
  }else{
  const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-reclaim-46218274902-'+m+'.json',import.meta.url),'utf8'));
  if(ev.version!==1||ev.source!=='bc14912f739c35578f9a3cab20b4b57586e2f7c1'||ev.runId!==46218274902||ev.completenessJob!==141207582663)throw Error('Reclaim archive identity mismatch.');
   prior=ev.rows.find(r=>r.id===id);
  if(!prior||prior.source!==before||prior.authority!=='none'||prior.delta!==null||prior.status!=='measured')throw Error('Reclaim source evidence mismatch.');
  }
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  charge(root,city.nodes.length+city.roads.length+selected.size);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n),byId=new Map(nodes.map(n=>[n.id,n]));
  if(perimeterViolations(city,{...city,nodes},root).length)return finish('protected-movement-held');
  const g=buildGraph({nodes,roads:city.roads},root),roadsById=new Map(city.roads.map(r=>[r.id,r]));
  baseline={conflicts:g.issues.filter(conflict).length,perimeter:g.issues.filter(i=>conflict(i)&&i.roadIds.some(id=>roadsById.get(id)?.boundary)).length};
  if(baseline.conflicts!==prior.exact.conflicts||baseline.perimeter!==prior.exact.perimeterConflicts)throw Error('Perimeter baseline mismatch.');
  for(const proposal of prior.proposals){
   if(proposal.status!=='outline-feasible-only')continue;
   const rem=root.snapshot();if(fresh&&(!rem.remainingWork||!rem.remainingExpansions))return finish('budget-refused','root');const b=createLareBudget({work:Math.min(4000000,rem.remainingWork),stateExpansions:Math.min(16384,rem.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={strategy:proposal.strategy,status:'refused',reason:null,removed:[],addedNodes:[],addedRoads:[],cycle:[],deferredRefs:[],unknownRefs:[],conflicts:null,issues:null,components:null,perimeterConflicts:null,verifiedGraph:false,stats:null};
   trials.push(t);
   try{
    b.expand();const ring=proposal.outline;charge(b,ring.length*ring.length*8);validateBoundary(ring);
    if(!city.survey.boundary.every((p,i)=>outlineFits(p,city.survey.boundary[(i+1)%city.survey.boundary.length],ring,b))){t.reason='old-domain-loss';continue;}
    const off=city.roads.filter(r=>r.boundary&&!outlineOnRing(byId.get(r.a),byId.get(r.b),ring,b)).map(r=>r.id).sort(cmp);
    if(!equal(off,[...proposal.perimeterRoadsOffNewOutline].sort(cmp)))throw Error('Perimeter archive geometry mismatch.');
    const removed=new Set(off);
    // Frozen generator source is the provenance authority; never authorize
    // caller records. Only pure boundary flags, never selected or other protected.
    const knownFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
    if(off.some(id=>{const r=roadsById.get(id);return selected.has(id)||classifyRoad(r).reasons.some(x=>x!=='boundary')||Object.keys(r).some(k=>!knownFields.has(k));})){t.reason='protected-or-opaque-perimeter-held';continue;}
    // Explicit reference census; land references are deferred, not repaired.
    function scan(value,collection,owner,path){
     b.spend();if(typeof value==='string'&&removed.has(value)){
      if(collection==='roads'&&owner===value&&path==='id')return;
      const r={road:value,collection,owner,path};
      if(['blocks','properties','plots','buildings','openSpaces'].includes(collection))t.deferredRefs.push(r);
      else t.unknownRefs.push(r);
     }else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
    }
    visitP7SourceReferences(city,removed,b,sourceReferenceMemo,scan);
    if(t.unknownRefs.length){t.reason='unclassified-road-reference';continue;}
    t.removed=off;
    const retained=city.roads.filter(r=>!removed.has(r.id)),built=buildPerimeterRing(nodes,retained,ring,b);
    if(built.reason){t.reason=built.reason;continue;}
    t.addedNodes=built.addedNodes;t.addedRoads=built.addedRoads;t.cycle=built.cycle;
    const index=new Map(built.nodes.map(n=>[n.id,n]));
    if(built.roads.some(r=>!outlineFits(index.get(r.a),index.get(r.b),ring,b))){t.reason='candidate-boundary-escape';continue;}
    const next=buildGraph(built,b);
    t.conflicts=next.issues.filter(conflict).length;t.issues=[...new Set(next.issues.map(i=>i.code))].sort(cmp);t.components=next.components.length;
    const boundaryIds=new Set(built.roads.filter(r=>r.boundary).map(r=>r.id));
    t.perimeterConflicts=next.issues.filter(i=>conflict(i)&&i.roadIds.some(id=>boundaryIds.has(id))).length;
    if(!next.valid){t.reason='reconstructed-graph-invalid';continue;}
    const independent={nodes:[...nodes,...t.addedNodes],roads:[...city.roads.filter(r=>!removed.has(r.id)),...t.addedRoads]};
    const verified=oracle(independent,b);
    if(!equal(shape(next),shape(verified)))throw Error('Perimeter graph parity mismatch.');
    if(!verified.valid||verified.components.length!==1){t.reason='independent-graph-refused';continue;}
    if(!nodes.every(n=>equal(n,index.get(n.id)))||!retained.every(r=>equal(r,built.roads.find(x=>x.id===r.id))))throw Error('Retained record mismatch.');
    t.fingerprint=sha(independent);t.status='verified-graph-only';t.verifiedGraph=true;
   }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;t.reason='budget-exhausted:'+err.resource;}
   finally{t.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


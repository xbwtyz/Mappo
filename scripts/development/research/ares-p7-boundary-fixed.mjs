import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
// BC01/02A — fixed-outline diagnostic and alternative movement research only.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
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

const cmp=(a,z)=>a<z?-1:a>z?1:0;
const morphs={radial:8,organic:15,planned:14,linear:19};
export function boundaryCorpus(m){
 if(!Object.hasOwn(morphs,m))throw Error('Unknown boundary morphology.');
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-census-46207452494-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!=='bb2038b4e1dd35cf7e9af538b8095b3d00c3d808'||e.runId!==46207452494||e.completenessJob!==141173751338)throw Error('Boundary census identity mismatch.');
 const rows=e.rows.filter(r=>r.diagnostic?.issues.some(i=>i.code==='boundary-escape'));
 if(rows.length!==morphs[m]||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>r.authority!=='none'||!r.id.startsWith('p7:strict:p6-'+m+'-')))throw Error('Boundary census inventory mismatch.');
 return rows;
}
// Entire segments, not just endpoints: a concave outline may be crossed twice.
export function fixedOutlineSegment(a,z,outline,b){return contained(a,z,outline,b);}
// Independent source/candidate record comparison, including boundary coordinates.
// This never treats a graph-valid candidate as permission to alter the outline.
export function perimeterViolations(original,candidate,b){
 const issues=[];
 const charge=n=>b.spend(Math.max(1,n));
 charge(original.nodes.length+candidate.nodes.length+original.roads.length+candidate.roads.length);
 if(!equal(original.survey.boundary,candidate.survey.boundary))issues.push({code:'outline-changed'});
 const nodes=new Map(candidate.nodes.map(n=>[n.id,n])),roads=new Map(candidate.roads.map(r=>[r.id,r]));
 const origNodes=new Map(original.nodes.map(n=>[n.id,n])),origRoadIds=new Set(original.roads.map(r=>r.id));
 const protectedNodes=new Set(original.plaza?.vertices??[]);
 const protectedRoads=original.roads.filter(r=>classifyRoad(r).protected);
 for(const r of protectedRoads){
  b.spend();protectedNodes.add(r.a);protectedNodes.add(r.b);
  if(!roads.has(r.id)||!equal(r,roads.get(r.id)))issues.push({code:'protected-road-changed',id:r.id});
 }
 // Protect every original junction lying on the actual geometric outline,
 // even where a road flag is missing. Include all perimeter anchors.
 for(const n of original.nodes){
  charge(original.survey.boundary.length);
  if(original.survey.boundary.some((p,i)=>{
   const q=original.survey.boundary[(i+1)%original.survey.boundary.length];
   const dx=q.x-p.x,dy=q.y-p.y,t=Math.max(0,Math.min(1,((n.x-p.x)*dx+(n.y-p.y)*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(n.x-p.x-t*dx,n.y-p.y-t*dy)<1e-6;
  }))protectedNodes.add(n.id);
 }
 for(const id of [...protectedNodes].sort(cmp)){
  b.spend();if(!nodes.has(id)||!equal(origNodes.get(id),nodes.get(id)))issues.push({code:'protected-anchor-changed',id});
 }
 for(const r of candidate.roads){
  b.spend();if(!origRoadIds.has(r.id)&&classifyRoad(r).protected)issues.push({code:'new-protected-road',id:r.id});
 }
 // No road identity or boundary topology edits are permitted in this pilot.
 return issues;
}
export async function measureFixedBoundary(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 const control=id==='p7:strict:p6-radial-16';
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,before=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source:before,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,trials:[]};
 if(before!==lock.source||historical&&before!==historical.source)throw Error('Boundary source mismatch.');
 const root=fresh?freshStageBudget(limit,parent):createLareBudget(limit,{ceiling:limit}),trials=[];
 let exact=null,geometry=null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Boundary source mutated.');return riFreeze({id,source:before,status,reason,authority:'none',delta:null,control,exact,geometry,trials,stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  root.spend(Math.max(1,city.nodes.length+city.roads.length+selected.size));
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const changed=city.roads.filter(r=>moved.has(r.a)||moved.has(r.b)),outline=city.survey.boundary;
  const originalNodes=new Map(city.nodes.map(n=>[n.id,n]));
  const anchorIds=new Set(city.plaza?.vertices??[]);
  for(const r of city.roads){root.spend();if(classifyRoad(r).protected){anchorIds.add(r.a);anchorIds.add(r.b);}}
  const pointsAt=f=>city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x*f===0?n.x:n.x+offset.x*f,y:offset.y*f===0?n.y:n.y+offset.y*f}:{...n});
  function measureGeometry(f,b){
   b.spend(Math.max(1,city.nodes.length));const nodes=pointsAt(f),byId=new Map(nodes.map(n=>[n.id,n]));
   const outsideNodes=[],outsideRoads=[],protectedMoved=[];
   for(const id of moved){
    b.spend(outline.length);if(!insideOrOn(byId.get(id),outline))outsideNodes.push(id);
    if(anchorIds.has(id)&&!equal(byId.get(id),originalNodes.get(id)))protectedMoved.push(id);
   }
   for(const r of changed){b.spend();if(!contained(byId.get(r.a),byId.get(r.b),outline,b))outsideRoads.push({id:r.id,selected:selected.has(r.id),protected:classifyRoad(r).protected});}
   const protectedChanges=perimeterViolations(city,{...city,nodes},b);
   return {fraction:f,outsideNodes:outsideNodes.sort(cmp),outsideRoads,protectedMoved:protectedMoved.sort(cmp),protectedChanges,allowed:!outsideNodes.length&&!outsideRoads.length&&!protectedChanges.length};
  }
  exact=measureGeometry(1,root);
  const samples=[];
  // Discrete search of the full requested translation ray. No global-optimum
  // claim for concave/nonmonotone geometry; only tested fractions are reported.
  for(let i=16;i>=1;i--){root.expand();samples.push(i===16?exact:measureGeometry(i/16,root));}
  const best=samples.find(x=>x.allowed);
  let refined=best?.fraction??0;
  if(refined<1){
   let lo=refined,hi=Math.min(1,refined+1/16);
   for(let i=0;i<12;i++){
    root.expand();const mid=(lo+hi)/2,q=measureGeometry(mid,root);
    if(q.allowed){lo=mid;refined=mid;}else hi=mid;
   }
  }
  geometry={sampled:samples.map(x=>({fraction:x.fraction,allowed:x.allowed,outsideNodes:x.outsideNodes.length,outsideRoads:x.outsideRoads.length,protectedChanges:x.protectedChanges.length})),maxTestedFraction:refined,exactSelectedEscape:exact.outsideNodes.length>0||exact.outsideRoads.some(r=>r.selected),exactConnectorEscape:exact.outsideRoads.some(r=>!r.selected),exactProtectedChange:exact.protectedChanges.length>0};
  // Geometry-feasible is not graph-valid. Evaluate bounded alternative fractions
  // in descending order and verify each positive independently against original.
  const fractions=[refined,...samples.filter(x=>x.allowed).map(x=>x.fraction),refined/2,refined/4,refined/8].filter(x=>x>1e-6);
  for(const f of [...new Set(fractions)].sort((a,z)=>z-a).slice(0,20)){
   const remain=root.snapshot();if(fresh&&(!remain.remainingWork||!remain.remainingExpansions))return finish('budget-refused','root');if(!remain.remainingWork||!remain.remainingExpansions)return finish('budget-refused','root');
   const b=createLareBudget({work:Math.min(4000000,remain.remainingWork),stateExpansions:Math.min(16384,remain.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const row={fraction:f,offset:{x:offset.x*f,y:offset.y*f},exactIntent:f===1,conflicts:null,issues:null,verifiedGraph:false,reason:null,perimeter:null,stats:null};
   trials.push(row);
   try{
    b.expand();const check=measureGeometry(f,b);row.perimeter=check.protectedChanges;
    if(!check.allowed){row.reason='geometry-held';continue;}
    const nodes=pointsAt(f),candidate={...city,nodes};
    const g=buildGraph({nodes,roads:city.roads},b);
    row.conflicts=countConflicts(g);row.issues=issueCodes(g);
    if(!g.valid){row.reason='graph-invalid';continue;}
    const target=new Set();
    for(const r of city.roads){b.spend();if(selected.has(r.id)){target.add(r.a);target.add(r.b);}}
    const independentNodes=city.nodes.map(n=>{b.spend();return target.has(n.id)?{...n,x:offset.x*f===0?n.x:n.x+offset.x*f,y:offset.y*f===0?n.y:n.y+offset.y*f}:n;});
    if(!equal(nodes,independentNodes))throw Error('Boundary alternative reconstruction mismatch.');
    const oracle=legacyGraph({nodes:independentNodes,roads:city.roads},b);
    if(!equal(shape(g),shape(oracle)))throw Error('Boundary graph parity mismatch.');
    if(!oracle.valid||oracle.components.length!==1||perimeterViolations(city,candidate,b).length){row.reason='independent-refused';continue;}
    const independentIndex=new Map(independentNodes.map(n=>[n.id,n]));
    for(const r of changed){b.spend();if(!contained(independentIndex.get(r.a),independentIndex.get(r.b),outline,b)){row.reason='independent-boundary-escape';break;}}
    if(row.reason)continue;
    row.fingerprint=sha({nodes:independentNodes,roads:city.roads},b);
    row.verifiedGraph=true;
   }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;row.reason='budget-exhausted:'+err.resource;}
   finally{row.stats=b.snapshot();}
   if(row.verifiedGraph)break;
  }
  return finish('measured');
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


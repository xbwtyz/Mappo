// BB03: detached adaptive envelope, no physical perimeter construction.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {envelope,localOutwardExtension} from './ares-p7-boundary-expansion.mjs';
import {reclaimOutlineArcs} from './ares-p7-boundary-reclaim.mjs';
import {projectPhysicalGraph} from './ares-p7-border-broadening.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {classifyRoad,iterateRoadGraph} from '../../../src/core/road-graph.js';
import {validateBoundary,insideOrOn,segmentCuts,lerpPoint} from '../../../src/core/boundary.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const same=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
const area=x=>Math.abs(polygonSignedArea(x));
const summary=g=>({valid:g.valid,components:g.components.length,componentSizes:g.components.map(c=>c.length).sort((a,b)=>b-a),issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size});
function witness(a,z,ring,b){
 b.spend(ring.length*2);if(!insideOrOn(a,ring))return a;if(!insideOrOn(z,ring))return z;
 const cuts=[0,1];for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 b.spend(Math.max(1,cuts.length*Math.ceil(Math.log2(cuts.length+1))));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){b.spend(ring.length);const q=lerpPoint(a,z,(cuts[i-1]+cuts[i])/2);if(!insideOrOn(q,ring))return q;}return null;
}
function oracle(city,b){
 b.spend(Math.max(1,city.nodes.length+city.roads.length));const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
export function measureAdaptiveOutline(original,segments,points,strategy,b){
 let ring=original.map(p=>({x:p.x,y:p.y})),edits=0,reclaim=null;
 if(strategy==='convex'||strategy==='reclaimed'){
  b.expand();ring=envelope([...original,...points],b);edits=1;
  if(strategy==='reclaimed'){reclaim={available:0,attempted:0,invalid:0,areaHeld:0,domainHeld:0,roadHeld:0,accepted:0};ring=reclaimOutlineArcs(original,ring,segments,b,reclaim);delete reclaim.last;edits+=reclaim.accepted;}
 }else if(strategy==='local'){
  for(let k=0;k<24;k++){let p=null;for(const [a,z] of segments){b.spend();p=witness(a,z,ring,b);if(p)break;}if(!p)break;const next=localOutwardExtension(ring,p,b);if(!next)break;ring=next;edits++;}
 }else throw Error('Unknown outline strategy.');
 b.spend(Math.max(1,ring.length*ring.length*8));
 try{validateBoundary(ring);}catch(e){return {strategy,status:'refused',reason:'invalid-outline',edits,reclaim};}
 const originalContained=original.every((p,i)=>fixedOutlineSegment(p,original[(i+1)%original.length],ring,b));
 const contained=segments.every(([a,z])=>fixedOutlineSegment(a,z,ring,b));
 const areaBefore=area(original),areaAfter=area(ring);
 const ok=originalContained&&contained&&areaAfter>=areaBefore-1e-6;
 return {strategy,status:ok?'outline-feasible-only':'refused',reason:ok?null:'domain-or-segment-escape',outline:ring,originalContained,contained,areaBefore,areaAfter,addedAreaRatio:(areaAfter-areaBefore)/areaBefore,edits,reclaim};
}
export async function measureAdaptiveEnvelope(id,{research=false}={}){
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',row=boundaryCorpus(m).find(r=>r.id===id);
 if(!row&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const lock=p7TournamentLock(id),{project,context}=materializeP7TournamentCase(id),city=project.city,source=sha(project);
 if(source!==lock.source||row&&row.source!==source)throw Error('Frozen source mismatch.');
 const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-virtual-topology-46224939372-'+m+'.json',import.meta.url),'utf8'));
 if(evidence.version!==1||evidence.source!=='bb9e744e1eb959ded75b58fd6f092bb00ee7d4e4'||evidence.runId!==46224939372||evidence.completenessJob!==141228187227)throw Error('BB02 archive identity mismatch.');
 const prior=evidence.rows.find(r=>r.id===id),inc=prior?.trials.find(t=>t.mode==='frontage-and-connectivity');
 if(!prior||prior.source!==source||prior.authority!=='none'||prior.delta!==null||inc?.status!=='measured'||inc.missingFrontageIds.length)throw Error('BB02 incumbent mismatch.');
 const root=createLareBudget(limits,{ceiling:limits}),trials=[];
 const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set(),virtual=new Set(inc.virtualOnlyIds),retained=new Set(inc.retainedRingIds);
 const finish=(status,reason=null)=>{if(sha(project)!==source)throw Error('Source mutated.');return riFreeze({id,source,control,authority:'none',delta:null,status,reason,trials,stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  root.spend(city.nodes.length+city.roads.length);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}if((virtual.has(r.id)||retained.has(r.id))&&(selected.has(r.id)||classifyRoad(r).reasons.join('|')!=='boundary'))throw Error('Unsafe ring classification');}
  const offset=context.operation.geometry.offset,nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  const roads=city.roads.filter(r=>!virtual.has(r.id)).map(r=>{if(!retained.has(r.id))return r;const {boundary,...rest}=r;return rest;});
  const physical=projectPhysicalGraph(nodes,roads,root),index=new Map(physical.nodes.map(n=>[n.id,n])),roadIds=new Set(roads.map(r=>r.id));
  if(![...selected].every(id=>roadIds.has(id)))throw Error('Selected road lost');
  for(const k of ['plots','properties','buildings'])for(const r of city[k]??[]){root.spend();if(r.frontageRoadId&&!roadIds.has(r.frontageRoadId))throw Error('Existing frontage reference lost');}
  const segments=roads.map(r=>[index.get(r.a),index.get(r.b)]);
  const g=buildP6BudgetedRoadGraph(physical,root);
  if(!same(summary(g),inc.physicalAfter)||!same(summary(g),summary(oracle(physical,root))))throw Error('Physical graph replay mismatch.');
  const outside=roads.filter(r=>!fixedOutlineSegment(index.get(r.a),index.get(r.b),city.survey.boundary,root)).map(r=>r.id);
  if(!same(outside,inc.outsidePhysicalIds))throw Error('Escape replay mismatch.');
  for(const strategy of ['local','convex','reclaimed']){
   const b=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   let t={strategy,status:'refused',reason:null};
   try{
    t=measureAdaptiveOutline(city.survey.boundary,segments,physical.nodes,strategy,b);
    if(t.status==='outline-feasible-only'){
     // Independent full-edge containment after rebuilding the graph projection.
     const independentIndex=new Map(physical.nodes.map(n=>[n.id,n]));
     if(!roads.every(r=>fixedOutlineSegment(independentIndex.get(r.a),independentIndex.get(r.b),t.outline,b)))throw Error('Independent containment mismatch.');
     t.virtualEdges=t.outline.map((p,i)=>({a:p,b:t.outline[(i+1)%t.outline.length]}));
     t.physicalFingerprint=sha(physical);t.physicalRoads=roads.length;t.connected=g.components.length===1;
     t.graphOnly=g.valid;t.conflicts=g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)).length;
     t.outsideBefore=outside.length;t.outsideAfter=0;t.exactIntent=true;t.frontageReferencesPreserved=true;
    }
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t={strategy,status:'refused',reason:'budget-exhausted:'+e.resource};}
   finally{t.stats=b.snapshot();trials.push(t);}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

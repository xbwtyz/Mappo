// BB01: detached dual-graph feasibility census. No project mutation or Apply.
import {createHash} from 'node:crypto';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {extractP6BudgetedDryFaces} from './ares-p6-budgeted-dry-faces.mjs';
import {classifyRoad,iterateRoadGraph} from '../../../src/core/road-graph.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const same=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
const summarize=g=>({valid:g.valid,components:g.components.length,componentSizes:g.components.map(c=>c.length).sort((a,b)=>b-a),issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size});
const collisions=g=>g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code));
function independent(city,b){
 const it=iterateRoadGraph(city);let charged=0;
 b.spend(Math.max(1,city.nodes.length+city.roads.length));
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
 if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
export function projectPhysicalGraph(nodes,roads,b){
 b.spend(Math.max(1,roads.length+nodes.length));
 const incident=new Set(roads.flatMap(r=>[r.a,r.b]));
 return {nodes:nodes.filter(n=>incident.has(n.id)),roads};
}
export async function measureBorderBroadening(id,{research=false}={}){
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',row=boundaryCorpus(m).find(x=>x.id===id);
 if(!row&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null};
 const lock=p7TournamentLock(id),{project,context}=materializeP7TournamentCase(id),city=project.city,source=sha(project);
 if(source!==lock.source||row&&row.source!==source)throw Error('Frozen source mismatch.');
 const root=createLareBudget(limits,{ceiling:limits}),b=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
 const out={id,source,control,authority:'none',delta:null,status:'measured'};
 const finish=()=>{if(sha(project)!==source)throw Error('Source mutated.');return riFreeze({...out,stats:root.snapshot(),candidateStats:b.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length)){out.status='unsupported-landscape';return finish();}
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set();
  const original={nodes:city.nodes,roads:city.roads};
  b.spend(city.nodes.length+city.roads.length);
  for(const r of city.roads){b.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  // Only pure generated perimeter edges can be examined as virtual.
  // Actual infrastructure, selected roads and opaque records are retained.
  const fields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
  const virtual=city.roads.filter(r=>{b.spend();return classifyRoad(r).reasons.join('|')==='boundary'&&!selected.has(r.id)&&Object.keys(r).every(k=>fields.has(k));});
  const virtualIds=new Set(virtual.map(r=>r.id)),physical=city.roads.filter(r=>!virtualIds.has(r.id));
  const offset=context.operation.geometry.offset,translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  const base=projectPhysicalGraph(city.nodes,physical,b),proposed=projectPhysicalGraph(translated,physical,b);
  // Existing face extraction still receives its complete arrangement, not
  // the road-only projection. No virtual edge is saved or rendered here.
  b.expand();const arrangement=buildP6BudgetedRoadGraph(original,b);
  const faces=extractP6BudgetedDryFaces(arrangement,city,b);
  b.expand();const baseGraph=buildP6BudgetedRoadGraph(base,b);
  b.expand();const movedGraph=buildP6BudgetedRoadGraph(proposed,b);
  const oracle=independent(proposed,b);
  if(!same(summarize(movedGraph),summarize(oracle)))throw Error('Independent physical graph mismatch.');
  const index=new Map(translated.map(n=>[n.id,n])),oldIndex=new Map(city.nodes.map(n=>[n.id,n])),physicalIds=new Set(physical.map(r=>r.id));
  const outside=physical.filter(r=>!fixedOutlineSegment(index.get(r.a),index.get(r.b),city.survey.boundary,b)).map(r=>r.id);
  const frontage={plots:[],properties:[],buildings:[]};
  for(const k of Object.keys(frontage))for(const record of city[k]??[]){b.spend();if(virtualIds.has(record.frontageRoadId))frontage[k].push(record.id);}
  out.virtualIds=[...virtualIds];out.selectedIds=[...selected];out.retainedPhysicalIds=[...physicalIds];
  out.arrangement={...summarize(arrangement),faceValid:faces.valid,faceCount:faces.faces.length,coverage:faces.coverage,faceIssues:faces.issues.map(i=>i.code)};
  out.physicalBefore=summarize(baseGraph);out.physicalAfter=summarize(movedGraph);
  out.virtualOnlyNodes=city.nodes.length-base.nodes.length;out.outsidePhysicalIds=outside;out.frontage=frontage;
  out.exactIntent=selected.size>0&&[...selected].every(id=>physicalIds.has(id))&&[...moved].every(id=>{const n=oldIndex.get(id),p=index.get(id);b.spend();return p.x===(offset.x===0?n.x:n.x+offset.x)&&p.y===(offset.y===0?n.y:n.y+offset.y);});
  out.collisions=collisions(movedGraph).length;
  out.graphOnly=oracle.valid&&oracle.components.length===1&&out.exactIntent;
  return finish();
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;out.status='budget-refused';out.reason=e.resource;return finish();}
}

// BB02: detached virtual closure and physical retention. No Apply.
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
import {readFileSync} from 'node:fs';
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function chooseRingConnections(nodes,mandatory,optional,b){
 b.spend(Math.max(1,nodes.length+mandatory.length+optional.length));
 const parent=new Map(nodes.map(n=>[n.id,n.id])),rank=new Map(nodes.map(n=>[n.id,0]));
 function find(id){if(!parent.has(id))throw Error('Missing endpoint');while(parent.get(id)!==id){b.spend();parent.set(id,parent.get(parent.get(id)));id=parent.get(id);}return id;}
 function join(a,z){a=find(a);z=find(z);if(a===z)return false;if(rank.get(a)<rank.get(z))[a,z]=[z,a];parent.set(z,a);if(rank.get(a)===rank.get(z))rank.set(a,rank.get(a)+1);return true;}
 const required=new Set(mandatory.flatMap(r=>[r.a,r.b])),edges=new Map(),incidence=new Map(nodes.map(n=>[n.id,new Set()]));
 for(const r of mandatory){b.spend();join(r.a,r.b);}
 b.spend(Math.max(1,optional.length*Math.ceil(Math.log2(optional.length+1))*4));
 for(const r of [...optional].sort((a,z)=>cmp(a.id,z.id))){b.spend();if(join(r.a,r.b)){edges.set(r.id,r);incidence.get(r.a).add(r.id);incidence.get(r.b).add(r.id);}}
 const queue=nodes.filter(n=>!required.has(n.id)&&incidence.get(n.id).size===1).map(n=>n.id);
 for(let i=0;i<queue.length;i++){b.spend();const id=queue[i],inc=incidence.get(id);if(required.has(id)||inc.size!==1)continue;const rid=[...inc][0],r=edges.get(rid),z=r.a===id?r.b:r.a;edges.delete(rid);inc.delete(rid);incidence.get(z).delete(rid);if(!required.has(z)&&incidence.get(z).size===1)queue.push(z);}
 return [...edges.keys()].sort(cmp);
}
export async function measureVirtualTopology(id,{research=false}={}){
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',row=boundaryCorpus(m).find(x=>x.id===id);
 if(!row&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const lock=p7TournamentLock(id),{project,context}=materializeP7TournamentCase(id),city=project.city,source=sha(project);
 if(source!==lock.source||row&&row.source!==source)throw Error('Frozen source mismatch.');
 const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-border-broadening-46224336088-'+m+'.json',import.meta.url),'utf8'));
 if(evidence.version!==1||evidence.source!=='96b3f0ab3989ae11ac3b74ddaef19485f358ebe9'||evidence.runId!==46224336088||evidence.completenessJob!==141226208578)throw Error('BB01 archive identity mismatch.');
 const prior=evidence.rows.find(r=>r.id===id);
 if(!prior||prior.source!==source||prior.authority!=='none'||prior.delta!==null||prior.status!=='measured')throw Error('BB01 row mismatch.');
 const root=createLareBudget(limits,{ceiling:limits}),trials=[];
 const finish=()=>{if(sha(project)!==source)throw Error('Source mutated.');return riFreeze({id,source,control,authority:'none',delta:null,status:'measured',trials,stats:root.snapshot()});};
 const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set(),virtualIds=new Set(prior.virtualIds),fields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
 root.spend(Math.max(1,city.roads.length+city.nodes.length));
 const ring=city.roads.filter(r=>{root.spend();return classifyRoad(r).reasons.join('|')==='boundary'&&!selected.has(r.id)&&Object.keys(r).every(k=>fields.has(k));});
 if(!same(ring.map(r=>r.id),prior.virtualIds))throw Error('Virtual eligibility replay mismatch.');
 const physical=city.roads.filter(r=>!virtualIds.has(r.id));
 for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
 const off=context.operation.geometry.offset,translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:off.x===0?n.x:n.x+off.x,y:off.y===0?n.y:n.y+off.y}:n);
 const frontage=new Set(),dependencyCounts={};
 for(const k of ['plots','properties','buildings']){const ids=[];for(const r of city[k]??[]){root.spend();if(virtualIds.has(r.frontageRoadId)){frontage.add(r.frontageRoadId);ids.push(r.id);}}if(!same(ids,prior.frontage[k]))throw Error('Frontage replay mismatch.');dependencyCounts[k]=ids.length;}
 for(const mode of ['virtual-only','frontage-and-connectivity','retain-all']){
  const b=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  const t={mode,status:'refused',reason:null};trials.push(t);
  try{
   b.expand();const required=ring.filter(r=>frontage.has(r.id)),optional=ring.filter(r=>!frontage.has(r.id));
   const retained=new Set(mode==='virtual-only'?[]:mode==='retain-all'?ring.map(r=>r.id):[...required.map(r=>r.id),...chooseRingConnections(city.nodes,[...physical,...required],optional,b)]);
   const ordinary=new Map(ring.filter(r=>retained.has(r.id)).map(r=>{const {boundary,...rest}=r;return [r.id,rest];}));
   b.spend(Math.max(1,city.roads.length+ordinary.size));
   const roads=city.roads.filter(r=>!virtualIds.has(r.id)||retained.has(r.id)).map(r=>virtualIds.has(r.id)?ordinary.get(r.id):r);
   const base=projectPhysicalGraph(city.nodes,roads,b),after=projectPhysicalGraph(translated,roads,b);
   const a=buildP6BudgetedRoadGraph(base,b),z=buildP6BudgetedRoadGraph(after,b),legacy=independent(after,b);
   if(!same(summarize(z),summarize(legacy)))throw Error('Physical oracle mismatch.');
   if(mode==='virtual-only'&&(!same(summarize(a),prior.physicalBefore)||!same(summarize(z),prior.physicalAfter)))throw Error('BB01 projection replay mismatch.');
   const arrangement=buildP6BudgetedRoadGraph({nodes:city.nodes,roads:city.roads},b);
   const faces=extractP6BudgetedDryFaces(arrangement,city,b);
   if(faces.valid!==prior.arrangement.faceValid||faces.faces.length!==prior.arrangement.faceCount||!same(faces.coverage,prior.arrangement.coverage))throw Error('Arrangement replay mismatch.');
   const index=new Map(translated.map(n=>[n.id,n])),afterIndex=new Map(after.nodes.map(n=>[n.id,n])),roadIds=new Set(roads.map(r=>r.id));
   const outside=roads.filter(r=>!fixedOutlineSegment(index.get(r.a),index.get(r.b),city.survey.boundary,b)).map(r=>r.id);
   t.retainedRingIds=ring.filter(r=>retained.has(r.id)).map(r=>r.id);
   t.virtualClosureIds=city.roads.filter(r=>r.boundary).map(r=>r.id);
   t.virtualOnlyIds=ring.filter(r=>!retained.has(r.id)).map(r=>r.id);
   t.missingFrontageIds=[...frontage].filter(r=>!retained.has(r)).sort(cmp);
   t.dependencyCounts=dependencyCounts;t.physicalBefore=summarize(a);t.physicalAfter=summarize(z);
   t.outsidePhysicalIds=outside;t.collisions=collisions(z).length;t.faceValid=faces.valid;t.faceCount=faces.faces.length;
   t.exactIntent=selected.size>0&&[...selected].every(r=>roadIds.has(r))&&[...moved].every(id=>afterIndex.has(id)&&same(afterIndex.get(id),index.get(id)));
   t.graphOnly=z.valid&&z.components.length===1&&t.exactIntent;
   t.status='measured';
  }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t.reason='budget-exhausted:'+e.resource;}
  finally{t.stats=b.snapshot();}
 }
 return finish();
}

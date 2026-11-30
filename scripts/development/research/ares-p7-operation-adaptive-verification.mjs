// Same-topology full-city gate. No generated recipe or archive dependency.
import {digestAresValue} from './ares-p7-operation-digest.mjs';
import {utf8Size} from '../../../src/data/project-format.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {iterateRoadGraph} from '../../../src/core/road-graph.js';
import {iterateRoadFaces} from '../../../src/core/road-faces.js';
import {proposeRoadGroupNodesB1} from '../../../src/core/road-group-b1.js';
import {createSpatialDelta,reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {iterateLareGroupPreservation} from '../../../src/core/reconciliation-preservation.js';
import {spatialConstraint} from '../../../src/core/spatial-recovery-registry.js';
import {riReporter,riBudget,riEqual} from '../../../src/core/road-impact-model.js';
const need=(ok,message)=>{if(!ok)throw Error(message);};
export function finishMetered(iterator,b,graph=false){
 let charged=0;
 try{for(;;){
  const step=iterator.next();
  if(step.done){if(graph&&step.value.work>charged)b.spend(step.value.work-charged);return step.value;}
  if(graph&&step.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();
 }}finally{iterator.return();}
}
function cycle(ids,b){b.spend(Math.max(1,2*ids.length));let i=0;for(let j=1;j<ids.length;j++)if(ids[j]<ids[i])i=j;return JSON.stringify([...ids.slice(i),...ids.slice(0,i)]);}
export async function verifyAdaptiveAssembly(project,op,assembly,audit,b,hash=digestAresValue){
 need(!op.permissions.alternativeFrontage&&!op.permissions.uniformScaling&&!op.permissions.destruction&&!op.permissions.regeneration,'Adaptive gate currently strict only.');
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&audit.p7RoadFingerprint,'Missing independent road audit.');
 need(assembly.status==='candidate-assembled'&&assembly.authority==='none'&&assembly.valid===false&&assembly.landVerified===false,'Detached assembly required.');
 const raw=assembly.candidate;
 need(await hash({nodes:raw.nodes,roads:raw.roads},b)===audit.p7RoadFingerprint,'Assembly road fingerprint differs from independent audit.');
 const json=aresReplayJson({...project,city:raw},b);b.spend(Math.max(1,Math.ceil(utf8Size(json)/64)));
 const candidate=JSON.parse(json),delta=await createSpatialDelta(project,candidate,op,1,b);
 need(!delta.added.length&&!delta.retired.length,'Adaptive identity change refused.');
 const reconstructed=await reconstructSpatialDelta(project,op,1,delta,b);
 const actual=aresReplayJson(reconstructed,b);b.spend(Math.max(1,Math.ceil(utf8Size(actual)/64)));
 need(JSON.stringify(JSON.parse(actual))===JSON.stringify(candidate),'Adaptive transport replay mismatch.');
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&await hash({nodes:reconstructed.city.nodes,roads:reconstructed.city.roads},b)===audit.p7RoadFingerprint,'Adaptive road evidence mismatch.');
 const {draft,moved,changedBlockIds}=deriveAdaptiveDraftChecked(project,op,reconstructed.city,b);
 const violation=finishMetered(iterateLareGroupPreservation(project,reconstructed,draft,new Map(),b),b);
 need(!violation,'Adaptive preservation refused: '+(violation?.message??''));
 const {emit,items}=riReporter(),impactSpend=riBudget(),spend=(n=1)=>{impactSpend(n);if(n>0)b.spend(n);};
 const dependencyContext={roadIds:draft.changedRoadIds,junctionIds:moved.map(n=>n.id),changedBlockIds,acceptedValid:true};
 finishMetered(spatialConstraint('landDependencies').iterate(reconstructed.city,reconstructed.city,dependencyContext,emit,spend,project.city),b);
 spatialConstraint('infrastructure').check(project.city,reconstructed.city,dependencyContext,emit,spend);
 const issue=items().find(i=>i.severity!=='info'&&i.code!=='frontage-geometry'&&!(i.kind==='plot'&&i.code==='property-containment'));
 need(!issue,'Adaptive dependency refused: '+(issue?.message??''));
 finishMetered(spatialConstraint('storedProject').iterate(reconstructed),b);
 return {status:'verified-detached-road-movement',authority:'none',landVerified:true,operation:op,delta,counts:{modified:delta.modified.length,added:0,retired:0}};
}

export function deriveAdaptiveDraftChecked(project,op,roadCity,b){
 const accepted=finishMetered(iterateRoadGraph(project.city),b,true),next=finishMetered(iterateRoadGraph(roadCity),b,true);
 need(accepted.valid&&next.valid,'Adaptive graph invalid.');
 const proposed=proposeRoadGroupNodesB1(accepted,op.editedRefs.map(r=>r.id),op.geometry.offset);
 need(proposed.draftable&&proposed.changed,'Adaptive exact selection invalid.');
 for(const n of proposed.proposedNodes){b.spend();const q=next.nodesById.get(n.id);need(q&&q.x===n.x&&q.y===n.y,'Adaptive exact requested position differs.');}
 const moved=[],roads=new Set();
 for(const n of project.city.nodes){
  b.spend();const q=next.nodesById.get(n.id);need(q,'Adaptive node missing.');
  if(n.x===q.x&&n.y===q.y)continue;
  moved.push({id:n.id,x:q.x,y:q.y});
  for(const id of accepted.incidentRoads.get(n.id)){b.spend();roads.add(id);}
 }
 const before=finishMetered(iterateRoadFaces(accepted,project.city),b),after=finishMetered(iterateRoadFaces(next,project.city),b);
 need(before.valid&&after.valid&&before.faces.length===after.faces.length,'Adaptive independent face census invalid.');
 b.spend(Math.max(1,before.faces.length+after.faces.length));
 const oldByKey=new Map(before.faces.map(f=>[f.key,f])),newByKey=new Map(after.faces.map(f=>[f.key,f]));
 need(oldByKey.size===before.faces.length&&newByKey.size===after.faces.length,'Adaptive duplicate face.');
 for(const f of before.faces){
  b.spend(1+f.roadIds.length);const q=newByKey.get(f.key);
  need(q&&q.kind===f.kind&&riEqual(q.roadIds,f.roadIds),'Adaptive face topology changed.');
 }
 const movedIds=new Set(moved.map(n=>n.id)),changedBlockIds=[];
 for(const block of project.city.blocks){
  b.spend(1+block.vertices.length);const key=cycle(block.vertices,b),a=oldByKey.get(key),q=newByKey.get(key);
  need(a?.kind==='block'&&q?.kind==='block','Adaptive block correspondence not proven.');
  if(block.vertices.some(id=>movedIds.has(id)))changedBlockIds.push(block.id);
 }
 const draft={group:proposed.group,draftable:true,topologyResolved:true,facesResolved:true,status:'neighborhood-needed',
  selectedRoadIds:proposed.group.selectedRoadIds,offset:op.geometry.offset,proposedNodes:moved,changedRoadIds:[...roads].sort(),issues:[],
  proposedCity:{...project.city,nodes:roadCity.nodes,roads:roadCity.roads}};
 return {draft,moved,changedBlockIds};

}

// Fresh P4 search, independent audit, P6 assembly and existing full gate.
// One root; no archived road solution, fallback substitution or Apply.
import {createHash} from 'node:crypto';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {materializeP7TournamentCase,p7TournamentLock,P7_SMALL_CONTROL} from './ares-p7-tournament-lock.mjs';
import {probeFreshRtreFirstValid,probeP7LandAwareRtre,probeFreshRtreOptimized,probeP7RoadPortfolio,probeP7TargetedRoadPortfolio} from './ares-rtre-single-junction.mjs';
import {verifyFreshRtreWitness} from './ares-rtre-verify.mjs';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {verifyP6AssembledRoadCity} from './ares-p6-road-qualification.mjs';
import {iterateRoadGraph} from '../../../src/core/road-graph.js';
import {iterateRoadFaces} from '../../../src/core/road-faces.js';
import {proposeRoadGroupNodesB1} from '../../../src/core/road-group-b1.js';
import {createSpatialDelta,reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {iterateLareGroupPreservation} from '../../../src/core/reconciliation-preservation.js';
import {spatialConstraint} from '../../../src/core/spatial-recovery-registry.js';
import {riBudget,riReporter,riEqual} from '../../../src/core/road-impact-model.js';
import {rankP7RoadProposals,estimateP7RetryWork} from './ares-p7-budget-scheduler.mjs';
import {summarizeP7LandRefusal} from './ares-p7-land-refusal-summary.mjs';
const options=Object.freeze({mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4});
const hash=(value,b)=>{const json=aresReplayJson(value,b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));return createHash('sha256').update(json,'utf8').digest('hex');};
export async function qualifyP7FreshP4Movement(id,limits){
 return qualify(id,limits,false);
}
export async function qualifyP7LandAwareP4Movement(id,limits){
 return qualify(id,limits,true);
}
// Separate experiment keeps prior controls and matched tournament arms intact.
export async function qualifyP7TopologyAwareMovement(id,limits){
 return qualify(id,limits,false,true);
}
// Intentionally exercise an independently admissible neighbor adjustment
// on the known feasible small movement. NOT a movement requiring adaptation,
// production policy, or tournament recovery credit.
export async function qualifyP7SmallAdjustedControl(limits){
 return qualify(P7_SMALL_CONTROL,limits,false,true,true);
}
// Combine the separately qualified topology and land-feedback arms.
export async function qualifyP7CombinedMovement(id,limits){
 return qualify(id,limits,true,true);
}
export async function qualifyP7EfficientMovement(id,limits){
 const lock=p7TournamentLock(id);
 if(lock.permissions.alternativeFrontage)throw Error('Strict optimization requires strict frontage.');
 return qualify(id,limits,true,true,false,true);
}
export async function qualifyP7EfficientAdjustedControl(limits){
 return qualify(P7_SMALL_CONTROL,limits,false,true,true,true);
}
// Detached negotiation: one road search, at most two independently audited
// candidate trials, no fresh budget or caller-supplied witness. The first
// trial may use at most half the remaining operation work when another
// proposal is available. The final trial gets the actual remainder.
export async function qualifyP7NegotiatedMovement(id,limits){
 return negotiate(id,limits,false);
}
export async function qualifyP7TargetedMovement(id,limits){
 return negotiate(id,limits,true);
}
// U8a: spend on the strongest land-preservation proxy first, rather than
// force two trials with too little work to complete either.
export async function qualifyP7ScheduledMovement(id,limits){
 return negotiate(id,limits,true,true);
}
async function negotiate(id,limits,targeted,scheduled=false){
 const lock=p7TournamentLock(id),root=createSpatialPreservationBudget(limits);
 if(lock.permissions.alternativeFrontage)throw Error('Strict negotiation requires strict frontage.');
 let search=null,searchStats=null,scheduling=null;
 const attempts=[];
 const finish=(reason,result=null)=>({id,source:lock.source,status:result?.status??'refused',
  stage:result?.stage??'road-search',reason:result?.reason??reason,authority:'none',
  landVerified:result?.landVerified??false,delta:result?.delta??null,counts:result?.counts??null,
  searchStats,roadSearch:search?{status:search.status,termination:search.termination,attempts:search.attempts,feedback:search.landFeedback,...(targeted?{targeting:search.targeting}: {})}:null,
  retained:search?.candidates?.map(x=>({attempt:x.attempt,neighbors:x.witness?.neighbors.length??0}))??[],
  attempts,...(scheduled?{scheduling}:{}),stats:root.snapshot()});
 try{
  const rem=root.snapshot();
  const b=createLareBudget({work:Math.min(rem.remainingWork,4000000),stateExpansions:Math.min(rem.remainingExpansions,16384)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  try{search=targeted?await probeP7TargetedRoadPortfolio(id,b):await probeP7RoadPortfolio(id,b);}finally{searchStats=b.snapshot();}
  let candidates=search.candidates??[];
  if(!candidates.length)return finish(search.termination??'no-road-candidate');
  if(scheduled){
   const start=root.snapshot();
   scheduling={policy:'preservation-first-full-remainder',ranked:[],work:0,expansions:0,retry:null};
   try{
    const {project,context}=materializeP7TournamentCase(id);
    if(hash(project,root)!==lock.source)throw Error('Scheduling source mismatch.');
    const ranked=rankP7RoadProposals(project.city,context.operation,candidates,root);
    scheduling.ranked=ranked.map(r=>({attempt:r.entry.attempt,score:r.score}));
    aresReplayJson(scheduling.ranked,root);
    candidates=ranked.map(r=>r.entry);
   }finally{
    scheduling.work=root.snapshot().work-start.work;
    scheduling.expansions=root.snapshot().expansions-start.expansions;
   }
  }
  let last=null;
  for(let i=0;i<candidates.length;i++){
   if(scheduled&&i>0){
    const start=root.snapshot();let estimated;
    try{estimated=estimateP7RetryWork(last,root);}
    finally{scheduling.work+=root.snapshot().work-start.work;scheduling.expansions+=root.snapshot().expansions-start.expansions;}
    const available=root.snapshot().remainingWork;
    scheduling.retry={estimatedWork:Number.isFinite(estimated)?estimated:null,available,attempted:available>=estimated&&root.snapshot().remainingExpansions>=512};
    if(!scheduling.retry.attempted)break;
   }
   const remaining=root.snapshot(),more=i+1<candidates.length;
   const work=more&&!scheduled?Math.floor(remaining.remainingWork/2):remaining.remainingWork;
   const states=more&&!scheduled?Math.floor(remaining.remainingExpansions/2):remaining.remainingExpansions;
   if(work<1||states<1)break;
   const trial=createLareBudget({work,stateExpansions:states},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const retained=candidates[i];
   const evidence={...search,adjustedWitness:retained.witness,status:retained.witness?'geometry-recovered':'baseline-valid'};
   last=await qualify(id,undefined,true,true,false,true,{root:trial,evidence});
   const {delta,...summary}=last;
   attempts.push({index:i,proposalAttempt:retained.attempt,...summary});
   if(last.status==='verified-detached-road-movement')return finish(null,last);
  }
  return finish(last?.reason??'candidate-trial-budget-unavailable',last);
 }catch(error){
  if(error instanceof LareBudgetExceeded)return finish('budget-exhausted:'+error.resource);
  throw error;
 }
}
async function qualify(id,limits,landAware,topologyAware=false,adjustedControl=false,efficientStrict=false,retained=null){
 const lock=p7TournamentLock(id),root=retained?.root??createSpatialPreservationBudget(limits);
 let stage='road-search',road=null,audit=null,assembly=null,searchStats=null,auditStats=null,landStats=null,landRefusal=null,topologyContinuity=null,landProfile=null;
 const finish=(reason,verified=null)=>({id,source:lock.source,status:verified?'verified-detached-road-movement':'refused',stage,reason,authority:'none',landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,
  road,audit,assembly,searchStats,auditStats,landStats,landRefusal,...(topologyAware?{topologyContinuity,landProfile}:{}),...(adjustedControl?{control:'deliberate-neighbor-adjustment'}:{}),stats:root.snapshot()});
 try{
  // Fixed initial search allocation within the existing operation ceiling.
  // Independent audit and all land stages use the remaining same root.
  let search;
  if(retained)search=retained.evidence;
  else{
   const child=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   try{search=adjustedControl?await probeFreshRtreOptimized(id,options,child):
     landAware?await probeP7LandAwareRtre(id,child):await probeFreshRtreFirstValid(id,options,child);}finally{searchStats=child.snapshot();}
  }
  road={status:search.status,attempts:search.attempts,termination:search.termination,eligibilityStatus:search.eligibilityStatus,neighbors:search.adjustedWitness?.neighbors.length??0,...(landAware?{landFeedback:search.landFeedback}: {})};
  if(!['baseline-valid','geometry-recovered'].includes(search.status))return finish(search.termination??search.status);
  if(adjustedControl&&road.neighbors<2)return finish('missing-deliberate-adjustment');
  stage='road-audit';
  const independent=createLareBudget(LARE_PRESERVATION_LIMITS,{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  let checked;
  try{checked=await verifyFreshRtreWitness(id,options,search,independent);}finally{auditStats=independent.snapshot();}
  audit={status:checked.status,reason:checked.reason,sweptUnresolved:checked.sweptUnresolved,fingerprint:checked.p7RoadFingerprint??null};
  if(checked.status!=='geometry-verified'||checked.sweptUnresolved!==0||!checked.p7RoadFingerprint)return finish(checked.reason??'road-unverified');
  stage='road-binding';
  const {project,context}=materializeP7TournamentCase(id),op=context.operation;
  const before=hash(project,root);
  if(before!==lock.source||before!==search.snapshotFingerprint)throw Error('P7 source mismatch.');
  const positions=new Map();
  const selected=new Set(op.editedRefs.map(r=>r.id)),nodes=new Map(project.city.nodes.map(n=>[n.id,n]));
  root.spend(Math.max(1,selected.size+nodes.size));
  const offset=op.geometry.offset;
  for(const r of project.city.roads){root.spend();if(selected.has(r.id))for(const id of [r.a,r.b]){
   root.spend();const n=nodes.get(id);positions.set(id,{x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y});
  }}
  for(const n of search.adjustedWitness?.neighbors??[]){root.spend();positions.set(n.id,n.point);}
  const candidate={nodes:project.city.nodes.map(n=>{root.spend();return positions.has(n.id)?{...n,...positions.get(n.id)}:{...n};}),roads:project.city.roads};
  if(hash(candidate,root)!==checked.p7RoadFingerprint)throw Error('P7 road fingerprint mismatch.');
  stage='land-reconstruction';
  // A child with a fresh nominal 8M cap hides already-spent road work
  // from P6's internal reserve scheduling. Use actual remaining capacity.
  const remaining=root.snapshot();
  if(remaining.remainingWork<1||remaining.remainingExpansions<1)return finish('land-budget-unavailable');
  const land=createLareBudget({work:remaining.remainingWork,stateExpansions:remaining.remainingExpansions},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  let result;
  try{result=observeP6DryPipeline(project.city,candidate,land,{collective:true,landscape:true,sameTopology:topologyAware,efficientStrict,...(op.permissions.alternativeFrontage?{frontageContext:{project,operation:op}}:{})});}finally{landStats=land.snapshot();}
  if(!result.diagnosticsComplete){
   landRefusal=summarizeP7LandRefusal(result,root);
   return finish(result.reason??'land-diagnostics-refused');
  }
  if(topologyAware){
   topologyContinuity=result.identity?.topologyContinuity??null;
   // Measured end-to-end profile, not a second solver or a new budget.
   // Retain the actual unresolved owners and collective exhausted stage.
   landProfile={
    stages:result.ledger,fit:result.propertyFit?.counts??null,
    placement:result.relocationExtension?.counts??null,
    unresolved:result.relocationExtension?.unresolved??[],
    collectiveStage:result.assembly?.details?.stage??null,
    collectiveLedger:result.assembly?.details?.ledger??result.assembly?.jointWork??[],
    collectiveUnresolved:result.assembly?.details?.unresolved??null
   };
   const profileJson=aresReplayJson(landProfile,root);
   root.spend(Math.max(1,Math.ceil(Buffer.byteLength(profileJson)/64)));
  }
  assembly={status:result.assembly?.status??'missing',reason:result.assembly?.reason??null,counts:result.assembly?.counts??null};
  if(result.assembly?.status!=='candidate-assembled')return finish(assembly.reason??'missing-assembly');
  stage='independent-verification';
  // Do not substitute a direct B1 candidate or weaken the existing gate.
  const verified=topologyAware&&road.neighbors>0?
    await verifyAdaptiveAssembly(project,op,result.assembly,checked,root):
    await verifyP6AssembledRoadCity(project,op,result.assembly,root);
  if(hash(project,root)!==before)throw Error('P7 source mutated.');
  stage='complete';return finish(null,verified);
 }catch(error){
  if(error instanceof LareBudgetExceeded)return finish('budget-exhausted:'+error.resource);
  if(stage==='independent-verification')return finish(error.message);
  throw error;
 }
}

// Private detached verifier: audit is the independent frozen-source RTRE
// result from this invocation, not a caller-supplied authorization or search
// ledger. Bind exact roads first, then independently derive topology and
// affected scope from the transported city, not from P6's matching result.
const need=(ok,message)=>{if(!ok)throw Error(message);};
function finishMetered(iterator,b,graph=false){
 let charged=0;
 try{for(;;){
  const step=iterator.next();
  if(step.done){if(graph&&step.value.work>charged)b.spend(step.value.work-charged);return step.value;}
  if(graph&&step.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();
 }}finally{iterator.return();}
}
function cycle(ids,b){b.spend(Math.max(1,2*ids.length));let i=0;for(let j=1;j<ids.length;j++)if(ids[j]<ids[i])i=j;return JSON.stringify([...ids.slice(i),...ids.slice(0,i)]);}
async function verifyAdaptiveAssembly(project,op,assembly,audit,b){
 need(!op.permissions.alternativeFrontage&&!op.permissions.uniformScaling&&!op.permissions.destruction&&!op.permissions.regeneration,'Adaptive gate currently strict only.');
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&audit.p7RoadFingerprint,'Missing independent road audit.');
 need(assembly.status==='candidate-assembled'&&assembly.authority==='none'&&assembly.valid===false&&assembly.landVerified===false,'Detached assembly required.');
 const raw=assembly.candidate;
 need(hash({nodes:raw.nodes,roads:raw.roads},b)===audit.p7RoadFingerprint,'Assembly road fingerprint differs from independent audit.');
 const json=aresReplayJson({...project,city:raw},b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));
 const candidate=JSON.parse(json),delta=await createSpatialDelta(project,candidate,op,1,b);
 need(!delta.added.length&&!delta.retired.length,'Adaptive identity change refused.');
 const reconstructed=await reconstructSpatialDelta(project,op,1,delta,b);
 const actual=aresReplayJson(reconstructed,b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(actual)/64)));
 need(JSON.stringify(JSON.parse(actual))===JSON.stringify(candidate),'Adaptive transport replay mismatch.');
 const accepted=finishMetered(iterateRoadGraph(project.city),b,true),next=finishMetered(iterateRoadGraph(reconstructed.city),b,true);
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
  selectedRoadIds:proposed.group.selectedRoadIds,offset:op.geometry.offset,proposedNodes:moved,changedRoadIds:[...roads].sort(),issues:[]};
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

// Fresh P4 search, independent audit, P6 assembly and existing full gate.
// One root; no archived road solution, fallback substitution or Apply.
import {createHash} from 'node:crypto';
import {createSpatialPreservationBudget,createSpatialDestructionBudget,createSpatialOperation,spatialRefKey} from '../../../src/core/spatial-recovery-contract.js';
import {iterateLareSpatialRetirementEligibility} from '../../../src/core/reconciliation-demolition.js';
import {sreReducedRetirementBase} from '../../../src/core/spatial-recovery-road-adapter.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LARE_DEMOLITION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {materializeP7TournamentCase,p7TournamentLock,P7_SMALL_CONTROL,P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
import {probeFreshRtreFirstValid,probeP7LandAwareRtre,probeFreshRtreOptimized,probeP7RoadPortfolio,probeP7TargetedRoadPortfolio} from './ares-rtre-single-junction.mjs';
import {searchP7GrandCoordinatedRecovery} from './ares-p5-holdout-plaza-recovery.mjs';
import {bindP6RoadRecords} from './ares-p6-locked-pipeline.mjs';
import {verifyFreshRtreWitness} from './ares-rtre-verify.mjs';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {verifyP6AssembledRoadCity} from './ares-p6-road-qualification.mjs';
import {iterateRoadGraph} from '../../../src/core/road-graph.js';
import {iterateRoadFaces,iterateRoadFaceIdentity} from '../../../src/core/road-faces.js';
import {iterateRoadImpact} from '../../../src/core/road-impact.js';
import {proposeRoadGroupNodesB1} from '../../../src/core/road-group-b1.js';
import {createSpatialDelta,reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {iterateLareGroupPreservation} from '../../../src/core/reconciliation-preservation.js';
import {spatialConstraint} from '../../../src/core/spatial-recovery-registry.js';
import {riBudget,riReporter,riEqual,riCompare} from '../../../src/core/road-impact-model.js';
import {rankP7RoadProposals,estimateP7RetryWork} from './ares-p7-budget-scheduler.mjs';
import {polygonSignedArea} from '../../../src/core/geometry.js';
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
// Grand rematch uses the existing scheduled, targeted P4/P6 composition.
// No new movement limits, supplied road witnesses, or destructive authority.
export async function qualifyP7GrandFixedMovement(id,shared){
 if(typeof id!=='string'||!id.startsWith('p7:fresh:')||!shared?.snapshot)throw Error('Fresh Grand recipe and shared budget required.');
 const s=shared.snapshot();
 if(s.work+s.remainingWork>LARE_PRESERVATION_LIMITS.work||s.expansions+s.remainingExpansions>LARE_PRESERVATION_LIMITS.stateExpansions)throw Error('Grand fixed arm exceeds preservation budget.');
 return negotiate(id,undefined,true,true,shared);
}
// Fresh P5 search + independent topology replay + P6 land, on a single
// capped arm. Only unchanged physical topology can use the existing adaptive
// stored-project gate. Split identity/ownership still needs its own gate.
export async function qualifyP7GrandCoordinatedMovement(id,b){
 const lock=p7TournamentLock(id);
 if(!id.startsWith('p7:fresh:'))throw Error('Grand recipe required.');
 const {project,context}=materializeP7TournamentCase(id),op=context.operation;
 let stage='road-search',road=null,land=null;
 const finish=(reason,verified=null)=>{
  if(createHash('sha256').update(aresReplayJson(project)).digest('hex')!==lock.source)throw Error('Grand P5 source mutated');
  return {id,source:lock.source,authority:'none',status:verified?'verified-detached-road-movement':'refused',stage,reason,road,land,landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,stats:b.snapshot()};
 };
 try{
  // Reserve the rest of the existing 8M arm for land and independent storage.
  const rem=b.snapshot();
  if(rem.remainingWork<1||rem.remainingExpansions<1)return finish('budget-unavailable');
  const roadBudget=createLareBudget({work:Math.min(4000000,rem.remainingWork),stateExpansions:Math.min(16384,rem.remainingExpansions)},{parent:b,ceiling:LARE_PRESERVATION_LIMITS});
  const r=await searchP7GrandCoordinatedRecovery(id,roadBudget);
  if(r.source!==lock.source||r.authority!=='none')throw Error('Grand P5 source mismatch');
  const a=r.audit;
  road={status:r.status,reason:r.reason,attempts:r.attempts,localProbes:r.localProbes,contacts:a?.contacts??null,stats:roadBudget.snapshot()};
  if(r.status!=='verified')return finish(r.reason??r.status);
  if(!a||a.source!==lock.source||a.status!=='topology-final-verified'||a.reason!==null||a.sweptUnresolved.length||a.rotationDiagnostic.finalChanged!==0||!a.p6RoadFingerprint||!r.construction?.witness)throw Error('Grand P5 audit mismatch');
  stage='road-binding';
  const bound=bindP6RoadRecords(project.city,r.construction.witness,a.p6RoadFingerprint,b);
  if(bound.status!=='matched')throw Error('Grand P5 road fingerprint mismatch');
  const sameTopology=a.contacts===0;
  stage='land-reconstruction';
  const result=observeP6DryPipeline(project.city,bound.candidate,b,{collective:true,landscape:true,sameTopology,efficientStrict:true});
  land={diagnosticsComplete:result.diagnosticsComplete,reason:result.reason??null,assembly:result.assembly?.status??null,assemblyReason:result.assembly?.reason??null};
  if(!result.diagnosticsComplete)return finish(result.reason??'land-diagnostics-refused');
  if(result.assembly?.status!=='candidate-assembled')return finish(result.assembly?.reason??'missing-assembly');
  stage='independent-verification';
  if(!sameTopology)return finish('structural-topology-storage-gate-required');
  const checked=await verifyAdaptiveAssembly(project,op,result.assembly,{status:'geometry-verified',sweptUnresolved:0,p7RoadFingerprint:a.p6RoadFingerprint},b);
  stage='complete';return finish(null,checked);
 }catch(e){
  if(e instanceof LareBudgetExceeded)return finish('budget-exhausted:'+e.resource);
  if(stage==='independent-verification')return finish(e.message);
  throw e;
 }
}
async function negotiate(id,limits,targeted,scheduled=false,shared=null){
 const lock=p7TournamentLock(id),root=shared??createSpatialPreservationBudget(limits);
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
 const {draft,moved,changedBlockIds}=deriveAdaptiveDraft(project,op,reconstructed.city,audit,b);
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

function deriveAdaptiveDraft(project,op,roadCity,audit,b){
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&hash({nodes:roadCity.nodes,roads:roadCity.roads},b)===audit.p7RoadFingerprint,'Adaptive road evidence mismatch.');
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
// D2a: original-city retirement eligibility, reduced-city strict assembly,
// original transport, then independently rederive eligibility and verify
// every surviving record. Never grant live authority or regenerate IDs.
async function verifyP7Retirement(project,op,assembly,audit,refs,b){
 need(op.permissions.destruction&&!op.permissions.regeneration&&!op.permissions.uniformScaling&&!op.permissions.alternativeFrontage,'Explicit strict destruction required.');
 const preserving=createSpatialOperation({...op,permissions:{...op.permissions,destruction:false}});
 const raw=assembly.candidate;
 const payload=aresReplayJson({...project,city:raw},b);
 b.spend(Math.max(1,Math.ceil(Buffer.byteLength(payload)/64)));
 const candidate=JSON.parse(payload),delta=await createSpatialDelta(project,candidate,op,1,b);
 const expected=refs.map(spatialRefKey).sort(),actual=delta.retired.map(spatialRefKey).sort();
 b.spend(Math.max(1,expected.length+actual.length));
 need(expected.length>0&&new Set(expected).size===expected.length&&riEqual(expected,actual)&&!delta.added.length,'Unexpected retirement membership.');
 const transported=await reconstructSpatialDelta(project,op,1,delta,b);
 const {draft}=deriveAdaptiveDraft(project,preserving,transported.city,audit,b);
 const eligibility=finishMetered(iterateLareSpatialRetirementEligibility(project,draft,b,{sameTopology:true}),b);
 const reduced=sreReducedRetirementBase(project,delta.retired,eligibility,b);
 await verifyAdaptiveAssembly(reduced,preserving,{status:'candidate-assembled',authority:'none',valid:false,landVerified:false,candidate:transported.city},audit,b);
 const originals=new Map(project.city.buildings.map(row=>[row.id,row]));
 b.spend(Math.max(1,originals.size));
 let demolishedFootprint=0;
 for(const ref of delta.retired){b.spend();if(ref.collection==='buildings')demolishedFootprint+=originals.get(ref.id).area;}
 return {status:'verified-detached-retirement',delta,ledger:{retired:delta.retired,demolishedFootprint},
  counts:{modified:delta.modified.length,added:0,retired:delta.retired.length}};
}
// Detached D2c: compression and unresolved owners rank eligible proposals,
// never grant authority or establish packing feasibility.
function retirementPressure(city,candidateRoads,b){
 const original=new Map(),moved=new Map(),pressure=new Map();
 for(const n of city.nodes){b.spend();original.set(n.id,n);}
 for(const n of candidateRoads.nodes){b.spend();moved.set(n.id,n);}
 for(const block of city.blocks){
  b.spend(1+block.vertices.length*2);
  const a=Math.abs(polygonSignedArea(block.vertices.map(id=>original.get(id))));
  const c=Math.abs(polygonSignedArea(block.vertices.map(id=>moved.get(id))));
  if(a>0&&Number.isFinite(c))pressure.set(block.id,Math.max(0,1-c/a));
 }
 return pressure;
}
function retirementTrials(project,eligibility,unresolved,b,control,pressure=new Map()){
 const properties=new Map(project.city.properties.map(p=>[p.id,p]));
 b.spend(Math.max(1,properties.size));
 const compression=id=>pressure.get(properties.get(id)?.blockId)??0;
 const owners=new Set(unresolved),buildings=new Map(project.city.buildings.map(x=>[x.id,x]));
 b.spend(Math.max(1,owners.size+buildings.size));
 const singles=[...eligibility.buildingRefs].sort((a,c)=>{
  b.spend();const p=buildings.get(a.id),q=buildings.get(c.id);
  return Number(owners.has(q.propertyId))-Number(owners.has(p.propertyId))||compression(q.propertyId)-compression(p.propertyId)||p.area-q.area||riCompare(a.id,c.id);
 });
 const groups=[...eligibility.propertyGroups].sort((a,c)=>{
  b.spend();return Number(owners.has(c.propertyId))-Number(owners.has(a.propertyId))||
    compression(c.propertyId)-compression(a.propertyId)||a.refs.length-c.refs.length||riCompare(a.propertyId,c.propertyId);
 });
 if(control==='building')return singles.length?[{tier:'building',refs:[singles[0]]}]:[];
 if(control==='property'){
  const group=groups.find(g=>g.refs.some(r=>r.collection==='buildings'))??groups[0];
  return group?[{tier:'property',refs:group.refs}]:[];
 }
 const trials=[];
 if(singles.length)trials.push({tier:'building',refs:[singles[0]]});
 if(groups.length)trials.push({tier:'property',refs:groups[0].refs});
 // Initial bounded broad trial: complete eligible groups implicated in
 // failed land placement. No retirement of arbitrary neighboring roads.
 const broad=groups.slice(0,8);
 if(broad.length>1)trials.push({tier:'neighborhood',refs:broad.flatMap(g=>g.refs)});
 b.spend(Math.max(1,trials.reduce((n,t)=>n+t.refs.length,0)));
 return trials;
}
// U9/U10 uniform detached proposal; counts are scheduling hints only.
export function proposedP7RematchDepth(eligible,observed){
 if(!Number.isSafeInteger(eligible)||!Number.isSafeInteger(observed)||eligible<0||observed<0||observed>eligible)throw Error('Invalid retirement counts.');
 return Math.min(eligible,54,Math.max(16,observed+2));
}
function extendedRetirementTrial(project,eligibility,unresolved,pressure,attempts,b,depth=16){
 const owners=new Set(unresolved),properties=new Map(project.city.properties.map(p=>[p.id,p]));
 // A fresh reduced-city trial starts from the original every time.
 // Retain historical observed blockers instead of forgetting them when absent.
 const history=new Map();
 for(const a of attempts)for(const id of new Set(a.feedback?.unresolved??[])){
  b.spend();history.set(id,(history.get(id)??0)+1);
 }
 if(!history.size)for(const id of owners){b.spend();history.set(id,1);}
 const blockedBlocks=new Set(),prior=new Set(attempts.flatMap(a=>a.refs.filter(r=>r.collection==='properties').map(r=>r.id)));
 b.spend(Math.max(1,owners.size+properties.size+prior.size));
 for(const id of history.keys()){b.spend();const block=properties.get(id)?.blockId;if(block)blockedBlocks.add(block);}
 const groups=[...eligibility.propertyGroups].sort((a,c)=>{
  b.spend();const p=properties.get(a.propertyId)?.blockId,q=properties.get(c.propertyId)?.blockId;
  return Number(history.has(c.propertyId))-Number(history.has(a.propertyId))||
   (history.get(c.propertyId)??0)-(history.get(a.propertyId)??0)||
   Number(owners.has(c.propertyId))-Number(owners.has(a.propertyId))||
   Number(blockedBlocks.has(q))-Number(blockedBlocks.has(p))||
   (pressure.get(q)??0)-(pressure.get(p)??0)||a.refs.length-c.refs.length||riCompare(a.propertyId,c.propertyId);
 });
 const dynamic=depth==='observed-plus-two';
 let chosenDepth=depth;
 if(dynamic){
  let observed=0;
  for(const g of groups){b.spend();if(history.has(g.propertyId))observed++;}
  chosenDepth=proposedP7RematchDepth(groups.length,observed);
 }
 const broad=groups.slice(0,chosenDepth);
 if(broad.length<=8||!broad.some(g=>!prior.has(g.propertyId)))return null;
 b.spend(1+broad.reduce((n,g)=>n+g.refs.length,0));
 const observedEligible=groups.filter(g=>{b.spend();return history.has(g.propertyId);}).map(g=>g.propertyId);
 const selectedObserved=broad.filter(g=>{b.spend();return history.has(g.propertyId);}).map(g=>g.propertyId);
 b.spend(1+observedEligible.length+selectedObserved.length);
 return {tier:'neighborhood-deep',refs:broad.flatMap(g=>g.refs),selection:{observedEligible,selectedObserved}};
}
// Public research entry only accepts fixed recipe IDs and explicit permission.
// The ordinary destructive arm runs preservation first within the SAME root.
// Separate deliberately forced positive controls cannot be tournament credit.
export async function qualifyP7DestructiveMovement(id,{destruction=false,limits}={}){
 return runRetirement(id,destruction,limits,null);
}
export async function qualifyP7RetirementControl(tier,{destruction=false,limits}={}){
 if(!['building','property'].includes(tier))throw Error('Fixed P7 retirement control tier required.');
 return runRetirement(P7_SMALL_CONTROL,destruction,limits,tier);
}
// Explicit research-only arm: fixed multipliers, no production budget
// factory or runtime defaults changed. Preserve the same four trial tiers.
export async function qualifyP7BudgetTournament(id,{destruction=false,multiplier=1}={}){
 if(![1,2,4,8].includes(multiplier))throw Error('Unsupported detached tournament multiplier.');
 return runRetirement(id,destruction,undefined,null,multiplier);
}
// Wrecking Ball: fixed detached pilot corpus and explicit research depths.
// No new retirement eligibility, runtime settings or production authority.
export async function qualifyP7ClearanceTournament(id,{destruction=false,depth=16}={}){
 const standard=P7_ADJUSTED_CONTROLS.includes(id)&&[16,24,32,48].includes(depth);
 const linearOnly=id===P7_ADJUSTED_CONTROLS[2]&&[50,52,54].includes(depth);
 if(!standard&&!linearOnly)throw Error('Unsupported detached clearance case or depth.');
 return runRetirement(id,destruction,undefined,null,2,depth);
}
// Rebirth is a separate, fixed pilot experiment. Seed from the least
// destructive already qualified clearance arm, then spend only its remainder.
export async function qualifyP7Restoration(id,{destruction=false,schedule='depth-first'}={}){
 const index=P7_ADJUSTED_CONTROLS.indexOf(id);
 if(index<0)throw Error('Fixed detached restoration case required.');
 if(!['depth-first','conflict-guided'].includes(schedule))throw Error('Unsupported detached restoration schedule.');
 return runRetirement(id,destruction,undefined,null,2,[16,48,52,48][index],schedule);
}
// Owner-approved frozen 100-city rematch only. No caller-supplied city,
// arbitrary depth or budget, pilot inclusion, or editor/apply authority.
// The initial 8M preservation stage is the matched nondestructive arm;
// reuse its actual result rather than duplicate the same deterministic work.
export async function qualifyP7RoyalRematch(id,{destruction=false}={}){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Royal rematch requires frozen strict corpus.');
 return runRetirement(id,destruction,undefined,null,2,'observed-plus-two','conflict-guided');
}
// Grand runner already completed the preservation arm. Reuse the existing
// retirement solver on the remaining shared demolition allowance; prior
// unresolved owners are ranking hints only, never retirement authority.
export async function qualifyP7GrandDestructiveMovement(id,shared,{destruction=false,unresolved=[]}={}){
 if(destruction!==true||typeof id!=='string'||!id.startsWith('p7:fresh:')||!shared?.snapshot)throw Error('Explicit fresh Grand demolition and shared budget required.');
 const s=shared.snapshot();
 if(s.work+s.remainingWork>LARE_DEMOLITION_LIMITS.work||s.expansions+s.remainingExpansions>LARE_DEMOLITION_LIMITS.stateExpansions)throw Error('Grand P4 demolition arm exceeds existing ceiling.');
 if(!Array.isArray(unresolved)||unresolved.some(x=>typeof x!=='string'))throw Error('Invalid Grand owner hints.');
 return runRetirement(id,true,undefined,null,1,16,false,shared,unresolved);
}
async function runRetirement(id,allowed,limits,control,multiplier=1,depth=16,restore=false,shared=null,priorUnresolved=[]){
 const lock=p7TournamentLock(id);
 if(lock.permissions.alternativeFrontage)throw Error('Strict retirement only.');
 if(allowed!==true)return {id,status:'refused',stage:'permission',reason:'explicit-destruction-required',authority:'none',landVerified:false,delta:null,ledger:null,attempts:[]};
 const experimental=multiplier!==1;
 const rootCeiling={work:32000000*multiplier,stateExpansions:131072*multiplier};
 const root=shared??(experimental?createLareBudget(rootCeiling,{ceiling:rootCeiling}):createSpatialDestructionBudget(limits)),attempts=[];
 let stage='preservation',preservation=null,road=null,eligible=null,restoration=null;
 const finish=(reason,verified=null)=>({id,...(shared?{source:lock.source}:{}),control,status:verified?.status??'refused',stage,reason,authority:'none',landVerified:!!verified,
  delta:verified?.delta??null,ledger:verified?.ledger??null,counts:verified?.counts??null,preservation,road,eligible,attempts,...(restore?{restoration}:{}),stats:root.snapshot()});
 const child=(work=8000000,states=32768,retirement=false)=>{
  const r=root.snapshot();
  if(r.remainingWork<1||r.remainingExpansions<1)throw new LareBudgetExceeded('work');
  const ceiling=retirement&&experimental?{work:8000000*multiplier,stateExpansions:32768*multiplier}:LARE_PRESERVATION_LIMITS;
  return createLareBudget({work:Math.min(work,r.remainingWork),stateExpansions:Math.min(states,r.remainingExpansions)},{parent:root,ceiling});
 };
 try{
  let unresolved=[];
  if(shared){
   unresolved=[...new Set(priorUnresolved)];root.spend(Math.max(1,unresolved.length));
  }else if(!control){
   const prior=await negotiate(id,undefined,true,true,child());
   const {delta,...summary}=prior;preservation=summary;
   if(prior.status==='verified-detached-road-movement'){
    stage='complete';return finish(null,{status:prior.status,delta,ledger:{retired:[],demolishedFootprint:0},counts:prior.counts});
   }
   unresolved=[...new Set(prior.attempts.flatMap(r=>r.landProfile?.unresolved??[]))];
   root.spend(Math.max(1,unresolved.length));
  }
  stage='road-search';
  // Capacity refusal is not terminal in a permission-gated retirement arm.
  // Fresh road search still has the original geometry/authority limits.
  const search=await (control?probeFreshRtreOptimized:probeFreshRtreFirstValid)(id,options,child(4000000,16384));
  road={status:search.status,neighbors:search.adjustedWitness?.neighbors.length??0,attempts:search.attempts,termination:search.termination};
  if(!['baseline-valid','geometry-recovered'].includes(search.status)||(control&&road.neighbors<2))return finish('no-retirement-road-witness');
  stage='road-audit';
  const audit=await verifyFreshRtreWitness(id,options,search,child());
  road.audit={status:audit.status,reason:audit.reason,sweptUnresolved:audit.sweptUnresolved,fingerprint:audit.p7RoadFingerprint??null};
  if(audit.status!=='geometry-verified'||audit.sweptUnresolved!==0||!audit.p7RoadFingerprint)return finish('road-unverified');
  const {project,context}=materializeP7TournamentCase(id),preserving=context.operation;
  const before=hash(project,root);
  need(before===lock.source&&before===search.snapshotFingerprint,'Retirement source mismatch.');
  const op=createSpatialOperation({...preserving,permissions:{...preserving.permissions,destruction:true}});
  const positions=new Map(),selected=new Set(preserving.editedRefs.map(r=>r.id)),nodes=new Map(project.city.nodes.map(n=>[n.id,n]));
  root.spend(Math.max(1,selected.size+nodes.size));
  for(const r of project.city.roads){
   root.spend();if(!selected.has(r.id))continue;
   for(const id of [r.a,r.b]){root.spend();const p=nodes.get(id),o=preserving.geometry.offset;
    positions.set(id,{x:o.x===0?p.x:p.x+o.x,y:o.y===0?p.y:p.y+o.y});}
  }
  for(const n of search.adjustedWitness?.neighbors??[]){root.spend();positions.set(n.id,n.point);}
  const candidateRoads={nodes:project.city.nodes.map(n=>{root.spend();return positions.has(n.id)?{...n,...positions.get(n.id)}:{...n};}),roads:project.city.roads};
  stage='retirement-eligibility';
  let draft;
  try{({draft}=deriveAdaptiveDraft(project,preserving,candidateRoads,audit,root));}
  catch(error){
   // The road-only audit does not guarantee a same-topology land face
   // census. Reject that exact admission failure before retirement.
   // Keep all other errors and downstream verification gates unchanged.
   if(shared&&error?.message==='Adaptive independent face census invalid.')return finish('adaptive-face-census-refused');
   throw error;
  }
  const eligibility=finishMetered(iterateLareSpatialRetirementEligibility(project,draft,root,{sameTopology:true}),root);
  eligible={buildings:eligibility.buildingRefs.length,properties:eligibility.propertyGroups.length};
  const pressure=control?new Map():retirementPressure(project.city,candidateRoads,root);
  const trials=retirementTrials(project,eligibility,unresolved,root,control,pressure);
  if(!trials.length){
   // Diagnose the original legacy scope gate, without authorizing any
   // new retirement or overriding its refusal. Same shared root.
   const graph=finishMetered(iterateRoadGraph(draft.proposedCity),root,true);
   const faces=finishMetered(iterateRoadFaces(graph,project.city),root);
   const identity=finishMetered(iterateRoadFaceIdentity(project.city,faces),root);
   const impact=finishMetered(iterateRoadImpact(project,{operation:'translate-road',graph}),root);
   const exact=finishMetered(iterateRoadFaceIdentity(project.city,faces,null,{sameTopology:true}),root);
   const exactImpact=finishMetered(iterateRoadImpact(project,{operation:'translate-road',graph},{sameTopology:true}),root);
   eligible.diagnostics={graphValid:graph.valid,facesValid:faces.valid,identityValid:identity.valid,
    identityRequiresReview:identity.requiresReview,added:identity.added.length,removed:identity.removed.length,
    identityIssues:identity.issues.map(x=>({code:x.code??null,message:x.message??null})),
    impactComplete:impact.complete,impactStatus:impact.status,
    exactContinuity:exact.topologyContinuity,exactIdentityValid:exact.valid,exactRequiresReview:exact.requiresReview,
    exactIdentityIssues:exact.issues.map(x=>({code:x.code??null,message:x.message??null})),
    exactImpactComplete:exactImpact.complete,exactImpactStatus:exactImpact.status};
   aresReplayJson(eligible.diagnostics,root);
   return finish('no-eligible-retirement');
  }
  let latestUnresolved=unresolved;
  for(let i=0;i<=trials.length;i++){
   const deeper=i===trials.length;
   if(deeper&&(control||root.snapshot().remainingWork<4000000||root.snapshot().remainingExpansions<512))break;
   const t=deeper?extendedRetirementTrial(project,eligibility,latestUnresolved,pressure,attempts,root,depth):trials[i];
   if(!t)break;
   stage='retirement-trial';
   const allocation=Math.min(root.snapshot().remainingWork,(control?8000000:t.tier==='building'?3000000:t.tier==='property'?5000000:8000000)*multiplier);
   const trial=child(allocation,32768*multiplier,true);
   const row={tier:t.tier,refs:t.refs,reason:null,stats:null,feedback:null,allocation,...(t.selection?{selection:t.selection}:{})};attempts.push(row);
   try{
    const reduced=sreReducedRetirementBase(project,t.refs,eligibility,trial);
    const result=observeP6DryPipeline(reduced.city,candidateRoads,trial,{collective:true,landscape:true,sameTopology:true,efficientStrict:true,collectiveBudgetScale:multiplier});
    row.reason=result.reason??result.assembly?.reason??null;
    const observed=result.relocationExtension?.unresolved;
    if(Array.isArray(observed)){
     trial.spend(Math.max(1,observed.length));
     latestUnresolved=[...new Set(observed)];
     row.feedback={unresolved:latestUnresolved,collectiveStage:result.assembly?.details?.stage??null,...(row.reason==='invalid-selected-option'?{selectionRefusal:result.assembly.details}: {})};
    }
    if(result.assembly?.status!=='candidate-assembled')continue;
    stage='independent-retirement-verification';
    const verified=await verifyP7Retirement(project,op,result.assembly,audit,t.refs,trial);
    need(hash(project,trial)===before,'Retirement source mutated.');
    // Do not expose an incomplete restoration or discard the verified seed
    // on a budget refusal. Every retry starts from the original source.
    let incumbent=verified;
    if(restore){
     restoration={baseline:{ledger:verified.ledger,counts:verified.counts,stats:root.snapshot()},attempts:[],stop:null,schedule:restore};
     const initial=t.refs.filter(r=>r.collection==='properties').map(r=>r.id);
     const groups=new Map(eligibility.propertyGroups.map(g=>[g.propertyId,g.refs]));
     const all=new Set(t.refs.map(spatialRefKey));
     const groupKeys=initial.flatMap(id=>(groups.get(id)??[]).map(spatialRefKey));
     if(!initial.length||groupKeys.length!==all.size||new Set(groupKeys).size!==all.size||groupKeys.some(k=>!all.has(k))){
      restoration.stop='not-complete-property-groups';
     }else{
      // Low-ranked tail first, with groups absent from historical blocker
      // observations ahead of previously unresolved groups. No new retirement.
      const historical=new Set(t.selection?.observedEligible??[]);
      const order=[...initial].reverse().sort((a,b)=>Number(historical.has(a))-Number(historical.has(b)));
      const queue=[];
      for(let j=0;j<order.length;j+=4)queue.push(order.slice(j,j+4));
      let remaining=initial;
      try{
       root.spend(Math.max(1,groups.size+all.size+order.length*order.length));
       while(queue.length&&restoration.attempts.length<8){
        if(root.snapshot().remainingWork<4000000||root.snapshot().remainingExpansions<512){restoration.stop='remaining-budget';break;}
        const batch=queue.shift(),remove=new Set(batch),next=remaining.filter(id=>!remove.has(id));
        root.spend(Math.max(1,remaining.length+batch.length));
        if(next.length===remaining.length)continue;
        // Zero demolition is reserved for the already attempted preservation
        // arm in this initial experiment.
        if(!next.length){restoration.stop='zero-retirement-not-retried';continue;}
        const refs=next.flatMap(id=>groups.get(id));
        root.spend(Math.max(1,refs.length));
        const retry=child(16000000,65536,true);
        const attempt={restore:batch,proposedProperties:next.length,reason:null,accepted:false,stats:null,retired:null,footprint:null};
        restoration.attempts.push(attempt);
        let verifying=false,observed=[];
        try{
         const reducedAgain=sreReducedRetirementBase(project,refs,eligibility,retry);
         const resultAgain=observeP6DryPipeline(reducedAgain.city,candidateRoads,retry,{collective:true,landscape:true,sameTopology:true,efficientStrict:true,collectiveBudgetScale:multiplier});
         attempt.reason=resultAgain.reason??resultAgain.assembly?.reason??null;
         if(restore==='conflict-guided'&&Array.isArray(resultAgain.relocationExtension?.unresolved)){
          observed=[...new Set(resultAgain.relocationExtension.unresolved)];retry.spend(Math.max(1,observed.length));
         }
         if(resultAgain.assembly?.status==='candidate-assembled'){
          verifying=true;
          const improved=await verifyP7Retirement(project,op,resultAgain.assembly,audit,refs,retry);
          need(hash(project,retry)===before,'Restoration source mutated.');
          const old=new Set(incumbent.ledger.retired.map(spatialRefKey)),fresh=improved.ledger.retired.map(spatialRefKey);
          retry.spend(Math.max(1,old.size+fresh.length));
          need(fresh.length<old.size&&fresh.every(k=>old.has(k))&&improved.ledger.demolishedFootprint<=incumbent.ledger.demolishedFootprint,'Restoration is not a strict retirement subset.');
          incumbent=improved;remaining=next;attempt.accepted=true;attempt.reason=null;
          attempt.retired=improved.ledger.retired;attempt.footprint=improved.ledger.demolishedFootprint;
         }
        }catch(error){
         if(error instanceof LareBudgetExceeded)attempt.reason='budget-exhausted:'+error.resource;
         else if(verifying)attempt.reason=error.message;
         else throw error;
        }finally{attempt.stats=retry.snapshot();}
        if(!attempt.accepted&&batch.length>1){
         const middle=Math.ceil(batch.length/2);
         if(restore==='conflict-guided'){
          // A reported blocker is a scheduling hint, never a proof of
          // infeasibility. Defer, rather than discard, that subgroup.
          const blocked=new Set(observed);
          root.spend(Math.max(1,observed.length+batch.length));
          const implicated=batch.filter(id=>blocked.has(id)),other=batch.filter(id=>!blocked.has(id));
          const front=implicated.length&&other.length?other:batch.slice(0,middle);
          const back=implicated.length&&other.length?implicated:batch.slice(middle);
          attempt.split={observed,front,back};
          queue.unshift(front);queue.push(back);
         }else queue.unshift(batch.slice(0,middle),batch.slice(middle));
        }
       }
       restoration.stop??=queue.length?'trial-limit':'queue-exhausted';
      }catch(error){
       if(!(error instanceof LareBudgetExceeded))throw error;
       restoration.stop='budget-exhausted:'+error.resource;
      }
     }
    }
    stage='complete';return finish(null,incumbent);
   }catch(error){
    if(error instanceof LareBudgetExceeded){row.reason='budget-exhausted:'+error.resource;continue;}
    if(stage==='independent-retirement-verification'){row.reason=error.message;continue;}
    throw error;
   }finally{row.stats=trial.snapshot();}
  }
  return finish(attempts.at(-1)?.reason??'retirement-refused');
 }catch(error){
  if(error instanceof LareBudgetExceeded)return finish('budget-exhausted:'+error.resource);
  throw error;
 }
}

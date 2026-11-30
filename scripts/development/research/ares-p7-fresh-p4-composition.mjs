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
import {estimateP7RetryWork} from './ares-p7-budget-scheduler.mjs';
import {hashP7OperationValue as hash,rankP7OperationRoadCandidates,buildP7OperationRoadCandidate} from './ares-p7-operation-road-composition.mjs';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {summarizeP7LandRefusal} from './ares-p7-land-refusal-summary.mjs';
const options=Object.freeze({mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4});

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
    const ranked=rankP7OperationRoadCandidates(project,context.operation,lock.source,candidates,root);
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
  const candidate=buildP7OperationRoadCandidate(project,op,search.adjustedWitness,root);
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
import {finishMetered,deriveAdaptiveDraftChecked,verifyAdaptiveAssembly as verifyOperationAdaptiveAssembly} from './ares-p7-operation-adaptive-verification.mjs';
async function verifyAdaptiveAssembly(project,op,assembly,audit,b){
 return verifyOperationAdaptiveAssembly(project,op,assembly,audit,b,hash);
}
function deriveAdaptiveDraft(project,op,roadCity,audit,b){
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&hash({nodes:roadCity.nodes,roads:roadCity.roads},b)===audit.p7RoadFingerprint,'Adaptive road evidence mismatch.');
 return deriveAdaptiveDraftChecked(project,op,roadCity,b);
}
// D2a: original-city retirement eligibility, reduced-city strict assembly,
// original transport, then independently rederive eligibility and verify
// every surviving record. Never grant live authority or regenerate IDs.
import {runP7RetirementSearch} from './ares-p7-operation-retirement-search.mjs';
export {proposedP7RematchDepth} from './ares-p7-operation-retirement-search.mjs';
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
 const root=shared??(experimental?createLareBudget(rootCeiling,{ceiling:rootCeiling}):createSpatialDestructionBudget(limits));
 return runP7RetirementSearch({id,sourceFingerprint:lock.source,root,control,multiplier,depth,restore,shared:!!shared,priorUnresolved,
  loadSource:()=>materializeP7TournamentCase(id),
  searchRoad:(budget,forced)=>(forced?probeFreshRtreOptimized:probeFreshRtreFirstValid)(id,options,budget),
  auditRoad:(search,budget)=>verifyFreshRtreWitness(id,options,search,budget),
  preserve:budget=>negotiate(id,undefined,true,true,budget),hash});
}

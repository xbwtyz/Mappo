// Fresh P4 search, independent audit, P6 assembly and existing full gate.
// One root; no archived road solution, fallback substitution or Apply.
import {createHash} from 'node:crypto';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {materializeP7TournamentCase,p7TournamentLock} from './ares-p7-tournament-lock.mjs';
import {probeFreshRtreFirstValid,probeP7LandAwareRtre} from './ares-rtre-single-junction.mjs';
import {verifyFreshRtreWitness} from './ares-rtre-verify.mjs';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {verifyP6AssembledRoadCity} from './ares-p6-road-qualification.mjs';
import {summarizeP7LandRefusal} from './ares-p7-land-refusal-summary.mjs';
const options=Object.freeze({mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4});
const hash=(value,b)=>{const json=aresReplayJson(value,b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));return createHash('sha256').update(json,'utf8').digest('hex');};
export async function qualifyP7FreshP4Movement(id,limits){
 return qualify(id,limits,false);
}
export async function qualifyP7LandAwareP4Movement(id,limits){
 return qualify(id,limits,true);
}
async function qualify(id,limits,landAware){
 const lock=p7TournamentLock(id),root=createSpatialPreservationBudget(limits);
 let stage='road-search',road=null,audit=null,assembly=null,searchStats=null,auditStats=null,landStats=null,landRefusal=null;
 const finish=(reason,verified=null)=>({id,source:lock.source,status:verified?'verified-detached-road-movement':'refused',stage,reason,authority:'none',landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,
  road,audit,assembly,searchStats,auditStats,landStats,landRefusal,stats:root.snapshot()});
 try{
  // Fixed initial search allocation within the existing operation ceiling.
  // Independent audit and all land stages use the remaining same root.
  const child=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  let search;
  try{search=landAware?await probeP7LandAwareRtre(id,child):await probeFreshRtreFirstValid(id,options,child);}finally{searchStats=child.snapshot();}
  road={status:search.status,attempts:search.attempts,termination:search.termination,eligibilityStatus:search.eligibilityStatus,neighbors:search.adjustedWitness?.neighbors.length??0,...(landAware?{landFeedback:search.landFeedback}: {})};
  if(!['baseline-valid','geometry-recovered'].includes(search.status))return finish(search.termination??search.status);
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
  try{result=observeP6DryPipeline(project.city,candidate,land,{collective:true,landscape:true,...(op.permissions.alternativeFrontage?{frontageContext:{project,operation:op}}:{})});}finally{landStats=land.snapshot();}
  if(!result.diagnosticsComplete){
   landRefusal=summarizeP7LandRefusal(result,root);
   return finish(result.reason??'land-diagnostics-refused');
  }
  assembly={status:result.assembly?.status??'missing',reason:result.assembly?.reason??null,counts:result.assembly?.counts??null};
  if(result.assembly?.status!=='candidate-assembled')return finish(assembly.reason??'missing-assembly');
  stage='independent-verification';
  // Do not substitute a direct B1 candidate or weaken the existing gate.
  const verified=await verifyP6AssembledRoadCity(project,op,result.assembly,root);
  if(hash(project,root)!==before)throw Error('P7 source mutated.');
  stage='complete';return finish(null,verified);
 }catch(error){
  if(error instanceof LareBudgetExceeded)return finish('budget-exhausted:'+error.resource);
  if(stage==='independent-verification')return finish(error.message);
  throw error;
 }
}

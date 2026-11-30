import {squareRecoveryLockedRow} from './square-trial-recovery-lock.mjs';
import {tournamentLockedRow} from './ares-p5-tournament-lock.mjs';
import {plazaExperimentCase,plazaExperimentSeed} from './ares-p5-holdout-plaza-experiment-lock.mjs';
import {holdoutLockedRow,HOLDOUT_SPLIT_PERMISSIONS} from './ares-p5-holdout-lock.mjs';
import {holdoutPrecisionSeed} from './ares-p5-holdout-precision-audit-lock.mjs';
import {holdoutEBSeed} from './ares-p5-holdout-eb-lock.mjs';
import {g2Seed} from './ares-p5-topology-g2-lock.mjs';
import {createHash} from 'node:crypto';
import {materializeLockedRtreCase,lockedRtreCase} from './ares-rtre-locked-recipes.mjs';
import {inspectFreshRtreNeighborhood} from './ares-rtre-fresh-neighborhood.mjs';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {P5_LIMITS,p5Permissions} from './ares-p5-topology-contract.mjs';
import {observeP5OperationContacts,constructP5OperationWitness} from './ares-p5-operation-construction.mjs';

// Fresh generated recipe only; caller cannot supply a city, writable IDs,
// provenance claims, arbitrary coordinates or a new budget. Adaptive P4
// observation is reused solely for geometry/scope discovery, not permission.
export async function observeP5Topology(caseId,input){
  const budget=createSpatialPreservationBudget({work:P5_LIMITS.work,stateExpansions:P5_LIMITS.stateExpansions});
  return (await observeP5WithBudget(caseId,input,budget)).evidence;
}
export async function observeP5PlazaExperiment(caseId,arm){
 plazaExperimentCase(caseId,arm);
 const b=createSpatialPreservationBudget({work:P5_LIMITS.work,stateExpansions:P5_LIMITS.stateExpansions});
 return (await observeP5WithBudget(caseId,HOLDOUT_SPLIT_PERMISSIONS,b,arm==='plaza-attached')).evidence;
}
async function observeP5WithBudget(caseId,input,budget,plazaException=false){
  const permissions=p5Permissions(input);
  if(typeof caseId!=='string')throw Error('Frozen RTRE recipe ID required.');
  const lock=lockedRtreCase(caseId);
  const report=await inspectFreshRtreNeighborhood(caseId,{mode:'adaptive',maxObjects:P5_LIMITS.maxObjects,maxHops:P5_LIMITS.maxHops},budget);
  const f=materializeLockedRtreCase(caseId),source=aresReplayJson(f.project,budget),bytes=Buffer.from(source,'utf8');
  budget.spend(Math.max(1,Math.ceil(bytes.length/64)));
  const fingerprint=createHash('sha256').update(bytes).digest('hex');
  if(fingerprint!==lock.source||fingerprint!==report.snapshotFingerprint||aresReplayJson(f.context,budget)!==aresReplayJson(report.context,budget))throw Error('P5 source identity changed.');
  const {conflicts,other,mandatoryComplete,complete}=observeP5OperationContacts(f,report,permissions,budget,plazaException);
  if(aresReplayJson(f.project,budget)!==source)throw Error('P5 observation mutated source.');
  const evidence={version:2,caseId,source:fingerprint,authorship:'fresh-frozen-generator-recipe',permissions,preflight:report.status,requested:report.requested,conflicts,other,scope:{mandatoryComplete,wholeNeighborhoodComplete:complete,admittedCount:report.entries.length,omittedRefs:report.omittedRefs},authority:'none',topologyChanged:false};
  aresReplayJson(evidence,budget);
  return {evidence:riFreeze({...evidence,stats:budget.snapshot()}),f,source,report};
}

// C1 is deliberately limited to the two predeclared frozen interior-crossing
// pilots. One shared root, no fallback, no arbitrary project or editable list.
// A graph-valid construction is NOT an independently verified recovery.
const c1Cases=new Set(['g:radial-small:eight-loop:100:x','g:linear-medium:eight-chain:100:diagonal']);
export async function constructP5SplitPilot(caseId,input){
  if(!c1Cases.has(caseId))throw Error('Frozen P5 C1 pilot ID required.');
  return constructSplit(caseId,input,null);
}
export async function constructP5CombinedPilot(caseId,input){
  return constructSplit(caseId,input,g2Seed(caseId));
}
// Holdout: same exact-translation constructor, with fixed permissions.
export async function constructP5HoldoutSplit(caseId){
  holdoutLockedRow(caseId);
  return constructSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,null);
}
export async function constructP5HoldoutCombinedSplit(caseId){
 return constructSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,holdoutEBSeed(caseId));
}
export async function constructP5HoldoutPrecisionSplit(caseId){
 return constructSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,holdoutPrecisionSeed(caseId));
}
export async function constructP5PlazaExperiment(caseId,arm,precision=false){
 plazaExperimentCase(caseId,arm);
 const seed=precision?plazaExperimentSeed(caseId):null;
 return constructSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,seed,arm==='plaza-attached');
}
// Detached coordinated search only. The caller's existing root charges construction;
// this is not an authority token or a live editing API.
export async function constructP5CoordinatedCandidate(caseId,neighbors,pairs,budget){
 const row=typeof caseId==='string'&&caseId.startsWith('p7:fresh:')?lockedRtreCase(caseId):typeof caseId==='string'&&caseId.startsWith('sq:')?squareRecoveryLockedRow(caseId):typeof caseId==='string'&&caseId.startsWith('t:')?tournamentLockedRow(caseId):(plazaExperimentCase(caseId,'plaza-attached'),holdoutLockedRow(caseId));
 return constructSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,{recipe:{source:row.source,cap:8},seed:{arm:'coordinated',best:{neighbors,pairs}}},true,budget,true);
}
async function constructSplit(caseId,input,combined,plazaException=false,sharedBudget=null,coordinated=false){
  const permissions=p5Permissions(input),budget=sharedBudget??createSpatialPreservationBudget({work:P5_LIMITS.work,stateExpansions:P5_LIMITS.stateExpansions});
  let sourceHash=null;
  const state={attempts:0,translationEvidence:null};
  const finish=(status,reason,extra={})=>riFreeze({version:1,caseId,source:sourceHash,status,reason,attempts:state.attempts,
    authority:'none',independentlyVerified:false,...(state.translationEvidence?{translationEvidence:state.translationEvidence}:{}),...extra,stats:budget.snapshot()});
  try{
    const {evidence,f,source,report}=await observeP5WithBudget(caseId,permissions,budget,plazaException);
    sourceHash=evidence.source;
    return constructP5OperationWitness({evidence,f,source,report,permissions,combined,plazaException,coordinated},budget,state,finish);
  }catch(e){
    if(e instanceof LareBudgetExceeded)return finish('work-limit',e.resource);
    throw e;
  }
}

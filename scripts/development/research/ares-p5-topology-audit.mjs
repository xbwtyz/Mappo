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
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {LareBudgetExceeded,createLareBudget,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';

// C2 independent reconstruction: no import of P5 construction or contact
// classifier. Shared graph/domain predicates and fresh P4 scope observer are
// intentional; independent pair enumeration, lineage and authority checks.
const cases=new Set(['g:radial-small:eight-loop:100:x','g:linear-medium:eight-chain:100:diagonal']);
import {Rejected,need,auditP5OperationWitness} from './ares-p5-operation-audit.mjs';
export {equalP5GraphRecord} from './ares-p5-operation-audit.mjs';
export async function auditP5SplitPilot(caseId,permissions,evidence){
  if(!cases.has(caseId))throw Error('Frozen P5 C2 pilot ID required.');
  return auditSplit(caseId,permissions,evidence,null);
}
export async function auditP5CombinedPilot(caseId,permissions,evidence){
  return auditSplit(caseId,permissions,evidence,g2Seed(caseId));
}
// Holdout keeps the C reconstruction but requires the G2 rotation gate.
export async function auditP5HoldoutSplit(caseId,evidence){
  holdoutLockedRow(caseId);
  return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,null,true);
}
export async function auditP5HoldoutCombinedSplit(caseId,evidence){
 return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,holdoutEBSeed(caseId),true);
}
export async function auditP5HoldoutPrecisionSplit(caseId,evidence){
 return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,holdoutPrecisionSeed(caseId),true);
}
export async function auditP5PlazaExperiment(caseId,arm,evidence,precision=false){
 plazaExperimentCase(caseId,arm);
 return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,precision?plazaExperimentSeed(caseId):null,true,arm==='plaza-attached');
}
// Independent replay: coordinates are untrusted claims. No search feedback,
// no caller budget or permission, no reliance on the search contact inventory.
export async function auditP5CoordinatedCandidate(caseId,evidence){
 if(typeof caseId==='string'&&caseId.startsWith('sq:'))squareRecoveryLockedRow(caseId);else if(typeof caseId==='string'&&caseId.startsWith('t:'))tournamentLockedRow(caseId);else plazaExperimentCase(caseId,'plaza-attached');
 return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,null,true,true,true);
}
// P6-only diagnostic binding; same independent audit and unchanged ceiling.
export async function auditP5CoordinatedCandidateForP6(caseId,evidence,parent=null){
 if(typeof caseId==='string'&&caseId.startsWith('p7:fresh:'))lockedRtreCase(caseId);else tournamentLockedRow(caseId);
 return auditSplit(caseId,HOLDOUT_SPLIT_PERMISSIONS,evidence,null,true,true,true,true,parent);
}
async function auditSplit(caseId,permissions,evidence,combined,holdout=false,plazaException=false,coordinated=false,bindP6=false,parent=null){
  // Independent algorithm and immutable source/scope remain unchanged.
  // Historic standalone evidence keeps its original root. In composition
  // the audit is charged through a capped child of the operation root.
  const b=parent===null?createSpatialPreservationBudget():
    createLareBudget(LARE_PRESERVATION_LIMITS,{parent,ceiling:LARE_PRESERVATION_LIMITS});
  const result={version:1,caseId,source:null,status:'unverified',reason:null,authority:'none',
    pairComparisons:0,contacts:0,splitParents:0,finalChecks:0,sweptChecks:0,finalBlockers:[],sweptUnresolved:[]};
  const finish=()=>riFreeze({...result,stats:b.snapshot()});
  const eq=(x,y)=>aresReplayJson(x,b)===aresReplayJson(y,b);
  try{
    const required=['mode','intersection','split','merge','overlap'];
    need(permissions&&[Object.prototype,null].includes(Object.getPrototypeOf(permissions))&&Reflect.ownKeys(permissions).length===required.length&&
      required.every(k=>Object.hasOwn(Object.getOwnPropertyDescriptor(permissions,k)??{},'value'))&&
      permissions.mode==='restructure'&&permissions.intersection===true&&permissions.split===true&&permissions.merge===false&&permissions.overlap===false,'permission');
    const lock=lockedRtreCase(caseId),f=materializeLockedRtreCase(caseId);
    const before=aresReplayJson(f.project,b),bytes=Buffer.from(before,'utf8');
    b.spend(Math.max(1,Math.ceil(bytes.length/64)));result.source=createHash('sha256').update(bytes).digest('hex');
    need(result.source===lock.source,'source-lock');
    const report=await inspectFreshRtreNeighborhood(caseId,{mode:'adaptive',maxObjects:10000,maxHops:6},b);
    need(report.snapshotFingerprint===result.source&&eq(report.context,f.context)&&
      ['research-eligible','no-eligible-neighbors'].includes(report.status),'scope-source');
    need(evidence&&evidence.caseId===caseId&&evidence.source===result.source&&evidence.status==='graph-candidate'&&
      evidence.authority==='none'&&evidence.independentlyVerified===false&&evidence.attempts===1&&evidence.witness,'witness-source');
    await auditP5OperationWitness({lock,f,before,report,evidence,combined,holdout,plazaException,coordinated,bindP6},b,result);
  }catch(e){
    if(e instanceof Rejected){result.status='rejected';result.reason=e.message;}
    else if(e instanceof LareBudgetExceeded){result.status='unverified';result.reason='work-limit';}
    else throw e;
  }
  return finish();
}

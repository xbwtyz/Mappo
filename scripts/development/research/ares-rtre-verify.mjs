import {reformAuditSeed} from './ares-p5-holdout-reform-audit-lock.mjs';
import {holdoutLockedRow,HOLDOUT_OPTIONS} from './ares-p5-holdout-lock.mjs';
import { createHash } from 'node:crypto';
import { materializeLockedRtreCase } from './ares-rtre-locked-recipes.mjs';
import { inspectFreshRtreNeighborhood } from './ares-rtre-fresh-neighborhood.mjs';
import { aresReplayJson } from '../../../src/core/ares-diagnostic-replay.js';
import { LareBudgetExceeded } from '../../../src/core/reconciliation-budget.js';
import { riFreeze } from '../../../src/core/road-impact-model.js';
import { Refusal,need,auditRtreOperationWitness } from './ares-rtre-operation-audit.mjs';
import { x7Recipe,x7Options } from './ares-p4x-x7-scope.mjs';
import { radialRecipe,radialOptions } from './ares-p4x-radial-scope.mjs';

// Independent OFFLINE audit of a frozen-recipe geometry witness. Never calls
// the search, trusts a candidate city, grants authority or returns Apply data.
// Explicit audit budget is separate from measured historical search; this
// is not an extension of search limits or a mounted verification gate.
// New detached X7 entry only; prior verifier callers retain their contract.
export async function verifyFreshRtreX7Witness(caseId,evidence,budget){
  const recipe=x7Recipe(caseId);
  return verifyWitness(caseId,x7Options(caseId),evidence,budget,recipe);
}
export async function verifyFreshRtreWitness(caseId,options,evidence,budget){
  return verifyWitness(caseId,options,evidence,budget,null);
}
export async function verifyFreshRtreRadialWitness(caseId,evidence,budget){
  const recipe=radialRecipe(caseId);
  return verifyWitness(caseId,radialOptions(caseId),evidence,budget,recipe.minimumRecipe,recipe);
}
// Detached, fixed archived reform candidates only. No caller coordinates or bounds.
export async function verifyFreshRtreReformWitness(caseId,arm,budget){
 const locked=reformAuditSeed(caseId,arm);
 return verifyWitness(caseId,locked.options,null,budget,null,null,locked);
}
async function verifyWitness(caseId,options,evidence,budget,minimumRecipe,radial=null,reform=null){
  const result={version:1,caseId,status:'unverified',reason:null,changedRoadIds:[],finalChecked:0,sweptUnresolved:0};
  const finish=()=>riFreeze({...result,stats:budget.snapshot()});
  const equal=(a,b)=>aresReplayJson(a,budget)===aresReplayJson(b,budget);
  try{
    need(typeof caseId==='string','recipe-required');
    need(options&&Number.isSafeInteger(options.maxCandidates)&&options.maxCandidates>=1&&Number.isSafeInteger(options.maxNeighbors)&&options.maxNeighbors>=2,'invalid-limits');
    const {mode,maxObjects,maxHops,maxNeighbors,maxCandidates}=options;
    const holdout=caseId.startsWith('h:');
    if(holdout){
      holdoutLockedRow(caseId);
      need(!minimumRecipe&&!radial&&Object.keys(HOLDOUT_OPTIONS).every(k=>options[k]===(reform&&k==='maxNeighbors'?8:HOLDOUT_OPTIONS[k])),'holdout-limits');
    }
    const report=await inspectFreshRtreNeighborhood(caseId,{mode,maxObjects,maxHops},budget);
    const {project,context}=materializeLockedRtreCase(caseId),before=aresReplayJson(project,budget);
    const bytes=Buffer.from(before,'utf8');budget.spend(Math.max(1,Math.ceil(bytes.length/64)));
    need(createHash('sha256').update(bytes).digest('hex')===report.snapshotFingerprint,'source-mismatch');
    if(reform)need(report.snapshotFingerprint===reform.source,'reform-source-lock');
    else need(evidence&&evidence.caseId===caseId&&evidence.snapshotFingerprint===report.snapshotFingerprint&&equal(evidence.context,context)&&equal(evidence.limits,report.limits)&&evidence.maxNeighbors===maxNeighbors&&evidence.maxCandidates===maxCandidates,'evidence-mismatch');
    await auditRtreOperationWitness({project,context,report,before,evidence,options,minimumRecipe,radial,reform,holdout,p7:caseId.startsWith('p7:')},budget,result);
  }catch(e){
    if(e instanceof Refusal){result.status='rejected';result.reason=e.message;}
    else if(e instanceof LareBudgetExceeded){result.status='unverified';result.reason='work-limit';}
    else throw e;
  }
  return finish();
}

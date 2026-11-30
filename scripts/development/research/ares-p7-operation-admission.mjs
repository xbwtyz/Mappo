// D-07.2F1 — explicit detached operation admission, first diagnostic only.
// No corpus identity, caller-provided prior, cache, budget or live authority.
// Remaining boundary stages and RTRE/P5 dispatch are separate increments.
import {prepareAresOperationInput} from './ares-p7-operation-input.mjs';
import {sha,measureOperationFixedBoundary} from './ares-p7-operation-fixed-boundary.mjs';
import {createLareBudget,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';

const fixedLimit=Object.freeze({work:64000000,stateExpansions:262144});

export function runAresOperationFixedBoundary(project,request){
 const input=prepareAresOperationInput(project,request);
 const {project:snapshot,context,budgetProfile}=input;
 const limits=budgetProfile.limits;
 const root=createLareBudget(limits,{ceiling:limits});
 const refusal=reason=>riFreeze({status:'budget-refused',reason,authority:'none',delta:null,diagnostic:null,stats:root.snapshot()});
 let before;
 try{before=sha(snapshot,root);}
 catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return refusal(err.resource);}
 const remaining=root.snapshot();
 if(!remaining.remainingWork)return refusal('work');
 if(!remaining.remainingExpansions)return refusal('stateExpansions');
 const stage=createLareBudget({
  work:Math.min(fixedLimit.work,remaining.remainingWork),
  stateExpansions:Math.min(fixedLimit.stateExpansions,remaining.remainingExpansions)
 },{parent:root,ceiling:fixedLimit});
 // An external stored snapshot is not a historical control or a trusted
 // generated recipe. No inherited classification or benchmark memo.
 const diagnostic=measureOperationFixedBoundary({
  id:context.sessionId,project:snapshot,context,before,control:false,fresh:false,
  root:stage,graphMemo:null
 });
 if(diagnostic.source!==before||diagnostic.authority!=='none'||diagnostic.delta!==null)
  throw Error('Unexpected detached boundary diagnostic authority or source');
 return riFreeze({status:diagnostic.status,reason:diagnostic.reason,authority:'none',delta:null,diagnostic,stats:root.snapshot()});
}

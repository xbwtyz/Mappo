// Operation-bound P4 retirement. Existing same-topology eligibility,
// demolition trials and independent verification, without fixture adapters.
import {runP7RetirementSearch,verifyP7Retirement} from './ares-p7-operation-retirement-search.mjs';
import {searchOperationRtre,auditOperationRtreSearch,operationChild} from './ares-p7-operation-road-dispatch.mjs';
import {createSpatialOperation} from '../../../src/core/spatial-recovery-contract.js';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {isFreshGeneratedClassification} from './ares-p7-generated-source.mjs';
import {digestAresValueSync} from './ares-p7-operation-digest-sync.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {LARE_DEMOLITION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
function preservation(input){
 const operation=createSpatialOperation({...input.context.operation,permissions:{...input.context.operation.permissions,destruction:false}});
 return {...input,context:createAresDiagnosticContext({...input.context,operation})};
}
export async function recoverOperationP4Retirement(input,root,unresolved=[]){
 const op=input.context.operation;
 const refusal=reason=>riFreeze({source:input.source,status:'refused',stage:'admission',reason,authority:'none',landVerified:false,delta:null,ledger:null,witness:null,stats:root.snapshot()});
 try{
  if(!op.permissions.destruction||op.permissions.regeneration||op.permissions.uniformScaling||op.permissions.alternativeFrontage)return refusal('explicit-strict-destruction-required');
  const cap=root.snapshot();
  if(cap.work+cap.remainingWork>LARE_DEMOLITION_LIMITS.work||cap.expansions+cap.remainingExpansions>LARE_DEMOLITION_LIMITS.stateExpansions)throw Error('P4 retirement shared ceiling exceeded');
  if(!isFreshGeneratedClassification(input.project,root)||digestAresValueSync(input.project,root)!==input.source)return refusal('generated-road-proof-required');
  const preserving=preservation(input);let proof=null;
  const result=await runP7RetirementSearch({id:input.context.sessionId,sourceFingerprint:input.source,root,shared:true,priorUnresolved:unresolved,
   loadSource:()=>preserving,searchRoad:b=>searchOperationRtre(preserving,b,true,{retirement:true}),
   auditRoad:(search,b)=>auditOperationRtreSearch(preserving,search,b,true),onVerified:p=>{proof=p;}});
  if(result.landVerified&&(!proof||result.status!=='verified-detached-retirement'||!result.delta?.retired.length||result.delta.added.length))throw Error('Unexpected P4 retirement witness');
  return riFreeze({...result,witness:proof?{version:1,source:input.source,operation:op,...proof}:null});
 }catch(e){if(e instanceof LareBudgetExceeded)return refusal('budget-exhausted:'+e.resource);throw e;}
}
export async function replayOperationP4Retirement(input,witness,root){
 if(!input.context.operation.permissions.destruction||!isFreshGeneratedClassification(input.project,root)||
  digestAresValueSync(input.project,root)!==input.source||witness?.version!==1||witness.source!==input.source||
  aresReplayJson(witness.operation,root)!==aresReplayJson(input.context.operation,root))throw Error('P4 retirement witness binding mismatch');
 const preserving=preservation(input),audit=await auditOperationRtreSearch(preserving,witness.search,operationChild(root),true);
 if(audit.status!=='geometry-verified'||audit.sweptUnresolved!==0)throw Error('P4 retirement road audit refused');
 const candidate=await reconstructSpatialDelta(input.project,input.context.operation,1,witness.delta,root);
 const verified=await verifyP7Retirement(input.project,input.context.operation,{candidate:candidate.city},audit,witness.delta.retired,root);
 if(aresReplayJson(verified.delta,root)!==aresReplayJson(witness.delta,root))throw Error('P4 retirement transport mismatch');
 return candidate;
}

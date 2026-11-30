// Browser-compatible detached whole-city recovery admission. No corpus,
// Node globals, caller-provided witness, or Apply authority. The existing
// P6 and SRE independent gates remain the sole source of verified deltas.
import {digestAresText} from './ares-p7-operation-digest.mjs';
import {qualifyOperationRoadLand} from './ares-p7-operation-road-land.mjs';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {prepareAresOperationInput} from './ares-p7-operation-input.mjs';
import {freshStageBudget} from './ares-p7-operation-session-state.mjs';
import {qualifyP6RoadMovement} from './ares-p6-road-qualification.mjs';
import {createSpatialOperation} from '../../../src/core/spatial-recovery-contract.js';
import {searchSpatialUnifiedRoadGroup,verifySpatialUnifiedRoadWitness} from '../../../src/core/spatial-recovery-coordinator.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const cap=LARE_PRESERVATION_LIMITS;
function child(root){
 const r=root.snapshot();
 if(!r.remainingWork||!r.remainingExpansions)return null;
 return createLareBudget({work:Math.min(cap.work,r.remainingWork),stateExpansions:Math.min(cap.stateExpansions,r.remainingExpansions)},{parent:root,ceiling:cap});
}
export async function recoverAresDetachedCity(project,request){
 const input=prepareAresOperationInput(project,request),snapshot=input.project,requestedOperation=input.context.operation;
 const root=freshStageBudget(input.budgetProfile.limits,null,{exactIntentPreparation:true});
 // Preserve all identities for unknown provenance. A caller's destruction
 // intent does not constitute proof of generated ownership.
 const operation=createSpatialOperation({...requestedOperation,permissions:{...requestedOperation.permissions,destruction:false}});
 const attempts=[];let source=null,before=null;
 const finish=(reason,verified=null)=>{
  if(before!==null&&aresReplayJson(snapshot)!==before)throw Error('Detached portfolio source mutated');
  return riFreeze({status:verified?'verified-detached-road-movement':'refused',reason,source,
   authority:'none',provenance:'unknown',context:input.context,operation,
   destructionDeferred:requestedOperation.permissions.destruction,landVerified:!!verified,
   delta:verified?.delta??null,counts:verified?.counts??null,verification:verified?.verification??null,
   attempts,stats:root.snapshot()});
 };
 const checkDelta=delta=>{
  if(!delta||delta.added.length||delta.retired.length)throw Error('Unexpected detached preservation delta');
  return {modified:delta.modified.length,added:0,retired:0};
 };
 try{
  before=aresReplayJson(snapshot,root);source=await digestAresText(before,root);
  const strict=child(root);
  if(!strict)return finish('cumulative-budget-exhausted');
  const result=await qualifyP6RoadMovement(snapshot,operation.revision,operation.editedRefs.map(r=>r.id),
   operation.geometry.offset,strict,{permissions:operation.permissions});
  attempts.push({arm:'p6-strict',status:result.status,stage:result.stage,reason:result.reason,stats:strict.snapshot()});
  if(result.status==='verified-detached-road-movement'){
   if(!result.landVerified||result.authority!=='none'||aresReplayJson(result.operation)!==aresReplayJson(operation))throw Error('Detached strict operation mismatch');
   return finish(null,{delta:result.delta,counts:checkDelta(result.delta),verification:'p6-independent-stored-city'});
  }
  if(result.status!=='refused'||result.landVerified||result.delta!==null)throw Error('Unverified P6 result escaped');
  const b=child(root);
  if(!b)return finish('cumulative-budget-exhausted');
  let found=null,status='refused',reason=null;
  try{
   found=await searchSpatialUnifiedRoadGroup(snapshot,operation,b,{quality:'standard',schedule:'baseline'});
   if(aresReplayJson(found.operation,b)!==aresReplayJson(operation,b))throw Error('Detached SRE operation mismatch');
   if(found.status==='verified-witness'){
    if(found.kind!=='nondestructive'||!found.basisDelta||found.provisionalAuthorization!==null)
     throw Error('Unexpected detached SRE witness');
    const counts=checkDelta(found.delta);
    checkDelta(found.basisDelta);
    const candidate=await verifySpatialUnifiedRoadWitness(snapshot,operation,{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta},b);
    if(candidate.schemaVersion!==11)throw Error('Detached SRE schema mismatch');
    status='verified';attempts.push({arm:'sre-preservation',status,reason:null,stats:b.snapshot()});
    return finish(null,{delta:found.delta,counts,verification:'sre-independent-stored-city'});
   }
   if(found.status!=='refused'||found.delta!==null)throw Error('Unverified SRE result escaped');
   reason=found.exhausted?'budget-exhausted:'+found.exhausted:'no-verified-sre-witness';
  }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;reason='budget-exhausted:'+e.resource;}
  attempts.push({arm:'sre-preservation',status,reason,stats:b.snapshot()});
  // Preserve unknown-source policy: P4 may verify exact translation only;
  // P5 supplies descriptive preflight and cannot authorize topology edits.
  const roadInput=riFreeze({...input,source,context:createAresDiagnosticContext({...input.context,operation})});
  for(const kind of ['p4','p5']){
   const remaining=root.snapshot();if(!remaining.remainingWork||!remaining.remainingExpansions)break;
   const road=await qualifyOperationRoadLand(roadInput,root,false,kind);
   attempts.push({arm:kind+'-land',status:road.status,stage:road.stage,reason:road.reason,stats:road.stats});
   if(road.status==='verified-detached-road-movement'){
    if(road.authority!=='none'||!road.landVerified||road.source!==source)throw Error('Detached road-land verification mismatch');
    return finish(null,{delta:road.delta,counts:checkDelta(road.delta),verification:kind+'-independent-stored-city'});
   }
   if(road.landVerified||road.delta!==null)throw Error('Unverified road-land result escaped');
  }
  return finish(reason);
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-exhausted:'+e.resource);}
}

// Browser-compatible detached whole-city recovery admission. No corpus,
// Node globals, caller-provided witness, or Apply authority. The existing
// P6 and SRE independent gates remain the sole source of verified deltas.
import {recoverOperationP4Retirement} from './ares-p7-operation-retirement.mjs';
import {treasuryDemolitionWork,treasurySearchBudget,treasuryStopOptional,treasuryAdaptiveP4Reserve,TREASURY_BOUNDARY_RESERVE} from './ares-p7-treasury-reform.mjs';
import {discoverSpatialRoadScope} from '../../../src/core/spatial-recovery-road-adapter.js';
import {recoverP7StructuralWitness,bindP7ReproducedInput} from './ares-p7-structural-witness.mjs';
import {digestAresText} from './ares-p7-operation-digest.mjs';
import {qualifyOperationRoadLand} from './ares-p7-operation-road-land.mjs';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {prepareAresOperationInput} from './ares-p7-operation-input.mjs';
import {freshStageBudget} from './ares-p7-operation-session-state.mjs';
import {qualifyP6RoadMovement} from './ares-p6-road-qualification.mjs';
import {createSpatialOperation} from '../../../src/core/spatial-recovery-contract.js';
import {searchSpatialUnifiedRoadGroup,verifySpatialUnifiedRoadWitness} from '../../../src/core/spatial-recovery-coordinator.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LARE_DEMOLITION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const cap=LARE_PRESERVATION_LIMITS;
function child(root,limits=cap){
 const r=root.snapshot();
 if(!r.remainingWork||!r.remainingExpansions)return null;
 return createLareBudget({work:Math.min(limits.work,r.remainingWork),stateExpansions:Math.min(limits.stateExpansions,r.remainingExpansions)},{parent:root,ceiling:limits});
}
export async function recoverAresDetachedCity(project,request,{onProgress=null}={}){
 if(onProgress!==null&&typeof onProgress!=='function')throw Error('Invalid ARES progress listener');
 const input=prepareAresOperationInput(project,request),snapshot=input.project,requestedOperation=input.context.operation;
 const root=freshStageBudget(input.budgetProfile.limits,null,{exactIntentPreparation:true});
 // Preserve all identities for unknown provenance. A caller's destruction
 // intent does not constitute proof of generated ownership.
 const operation=createSpatialOperation({...requestedOperation,permissions:{...requestedOperation.permissions,destruction:false}});
 const attempts=[];let source=null,before=null,provenance='unknown';
 const finish=(reason,verified=null)=>{
  if(before!==null&&aresReplayJson(snapshot)!==before)throw Error('Detached portfolio source mutated');
  return riFreeze({status:verified?.status??(verified?'verified-detached-road-movement':'refused'),reason,source,
   authority:'none',provenance,context:input.context,operation:verified?.operation??operation,
   destructionDeferred:requestedOperation.permissions.destruction&&!(verified?.operation?.permissions.destruction),landVerified:!!verified,
   delta:verified?.delta??null,sreWitness:verified?.sreWitness??null,structuralWitness:verified?.structuralWitness??null,p4Witness:verified?.p4Witness??null,roadWitness:verified?.roadWitness??null,counts:verified?.counts??null,verification:verified?.verification??null,
   attempts,stats:root.snapshot()});
 };
 const record=attempt=>{attempts.push(attempt);onProgress?.({phase:attempt.arm,status:attempt.status,stats:root.snapshot()});};
 const checkDelta=delta=>{
  if(!delta||delta.added.length||delta.retired.length)throw Error('Unexpected detached preservation delta');
  return {modified:delta.modified.length,added:0,retired:0};
 };
 try{
  before=aresReplayJson(snapshot,root);source=await digestAresText(before,root);
  onProgress?.({phase:'starting',status:'running',stats:root.snapshot()});
  const strict=child(root);
  if(!strict)return finish('cumulative-budget-exhausted');
  const result=await qualifyP6RoadMovement(snapshot,operation.revision,operation.editedRefs.map(r=>r.id),
   operation.geometry.offset,strict,{permissions:operation.permissions});
  record({arm:'p6-strict',status:result.status,stage:result.stage,reason:result.reason,stats:strict.snapshot()});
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
    status='verified';record({arm:'sre-preservation',status,reason:null,stats:b.snapshot()});
    return finish(null,{delta:found.delta,counts,verification:'sre-independent-stored-city',sreWitness:{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta}});
   }
   if(found.status!=='refused'||found.delta!==null)throw Error('Unverified SRE result escaped');
   reason=found.exhausted?'budget-exhausted:'+found.exhausted:'no-verified-sre-witness';
  }catch(e){if(e instanceof LareBudgetExceeded)reason='budget-exhausted:'+e.resource;else if(e?.message==='Unsupported or unresolved road topology.')reason='unsupported-or-unresolved-road-topology';else throw e;}
  record({arm:'sre-preservation',status,reason,stats:b.snapshot()});
  // Preserve unknown-source policy: P4 may verify exact translation only;
  // P5 supplies descriptive preflight and cannot authorize topology edits.
  const preservationInput=riFreeze({...input,source,context:createAresDiagnosticContext({...input.context,operation})});
  const reproduced=bindP7ReproducedInput(preservationInput,root);
  if(reproduced)provenance='reproduced-generator-source';
  const roadInput=reproduced??preservationInput;
  const adaptiveHints=[];
  for(const kind of ['p4','p5']){
   const remaining=root.snapshot();if(!remaining.remainingWork||!remaining.remainingExpansions)break;
   const road=await qualifyOperationRoadLand(roadInput,root,!!reproduced,kind);
   record({arm:kind+'-land',status:road.status,stage:road.stage,reason:road.reason,stats:road.stats});
   if(road.status==='verified-detached-road-movement'){
    if(road.authority!=='none'||!road.landVerified||road.source!==source)throw Error('Detached road-land verification mismatch');
    return finish(null,{delta:road.delta,counts:checkDelta(road.delta),verification:kind+'-independent-stored-city',roadWitness:road.witness});
   }
   if(road.landVerified||road.delta!==null)throw Error('Unverified road-land result escaped');
   if(kind==='p4')adaptiveHints.push(...(road.land?.unresolved??[]));
  }
  if(requestedOperation.permissions.destruction){
   // Existing SRE independently derives generated-only retirement eligibility
   // from stored per-record provenance, including edited-city snapshots.
   // Preserve the qualified physical reserve, and share the original
   // demolition ceiling between SRE and P4 rather than granting two caps.
   const reserve=reproduced?TREASURY_BOUNDARY_RESERVE:0;
   const rest=root.snapshot(),work=treasuryDemolitionWork(rest.remainingWork,LARE_DEMOLITION_LIMITS.work,true,reserve);
   const demolition=work&&rest.remainingExpansions?createLareBudget({work,stateExpansions:Math.min(rest.remainingExpansions,LARE_DEMOLITION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_DEMOLITION_LIMITS}):null;
   let demolitionReason=null;
   if(demolition){
    let status='refused',why=null;
    try{
     let eligible=true;
     try{discoverSpatialRoadScope(snapshot,operation,demolition);}catch(e){
      if(e instanceof LareBudgetExceeded||e?.message!=='Unsupported or unresolved road topology.')throw e;
      eligible=false;why='unsupported-or-unresolved-road-topology';
     }
     if(eligible){
     const found=await searchSpatialUnifiedRoadGroup(snapshot,requestedOperation,treasurySearchBudget(demolition),{quality:'standard',schedule:'baseline',checkpoint:treasuryStopOptional});
     if(aresReplayJson(found.operation,demolition)!==aresReplayJson(requestedOperation,demolition))throw Error('Detached retirement operation mismatch');
     if(found.status==='verified-witness'){
      if(!['nondestructive','retirement'].includes(found.kind)||!found.delta||!found.basisDelta||found.provisionalAuthorization!==null||
       found.delta.added.length||found.delta.retired.some(r=>!['properties','plots','buildings'].includes(r.collection))||
       (found.kind==='retirement')!==Boolean(found.delta.retired.length))throw Error('Unexpected detached retirement witness');
      const candidate=await verifySpatialUnifiedRoadWitness(snapshot,requestedOperation,{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta},demolition);
      if(candidate.schemaVersion!==11)throw Error('Detached retirement schema mismatch');
      record({arm:'sre-retirement',status:'verified',reason:null,stats:demolition.snapshot()});
      return finish(null,{operation:requestedOperation,delta:found.delta,counts:{modified:found.delta.modified.length,added:0,retired:found.delta.retired.length},verification:'sre-independent-retirement',sreWitness:{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta}});
     }
     if(found.status!=='refused'||found.delta!==null)throw Error('Unverified retirement escaped');
     why=found.exhausted?'budget-exhausted:'+found.exhausted:'no-verified-sre-retirement';
     }
    }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;why='budget-exhausted:'+e.resource;}
    demolitionReason=why;
    record({arm:'sre-retirement',status,reason:why,stats:demolition.snapshot()});
   }
   if(reproduced){
    const left=root.snapshot(),used=demolition?.snapshot();
    const armRemaining=LARE_DEMOLITION_LIMITS.work-(used?.work??0);
    const p4Reserve=input.budgetProfile.trialWork>=8000000?treasuryAdaptiveP4Reserve(input.budgetProfile.trialWork,left.remainingWork,armRemaining,result.reason,demolitionReason,true,true):reserve;
    const p4Work=treasuryDemolitionWork(left.remainingWork,armRemaining,true,p4Reserve);
    const p4States=Math.min(left.remainingExpansions,LARE_DEMOLITION_LIMITS.stateExpansions-(used?.expansions??0));
    if(p4Work>0&&p4States>0){
     const p4Budget=createLareBudget({work:p4Work,stateExpansions:p4States},{parent:root,ceiling:LARE_DEMOLITION_LIMITS});
     const retired=await recoverOperationP4Retirement(riFreeze({...reproduced,context:input.context}),p4Budget,adaptiveHints);
     record({arm:'p4-retirement',status:retired.status,stage:retired.stage,reason:retired.reason,stats:p4Budget.snapshot()});
     if(retired.landVerified){
      if(retired.authority!=='none'||retired.source!==source||!retired.witness)throw Error('P4 retirement authority mismatch');
      return finish(null,{operation:requestedOperation,delta:retired.delta,counts:retired.counts,p4Witness:retired.witness,verification:'p4-independent-retirement'});
     }
     if(retired.delta!==null||retired.witness!==null)throw Error('Unverified P4 retirement escaped');
    }
   }
   if(reproduced&&root.snapshot().remainingWork&&root.snapshot().remainingExpansions){
    const structuralInput=riFreeze({...reproduced,context:input.context});
    const structural=await recoverP7StructuralWitness(structuralInput,root);
    record({arm:'structural',status:structural.status,reason:structural.reason,stats:structural.stats});
    if(structural.status==='verified-detached-structural-city'){
     return finish(null,{status:structural.status,operation:requestedOperation,structuralWitness:structural.witness,
      counts:structural.counts,verification:'independent-structural-city'});
    }
   }
  }
  return finish(attempts.at(-1)?.reason??reason);
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-exhausted:'+e.resource);}
}

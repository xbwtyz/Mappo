// One detached replay entry for the host/worker boundary. Never use a
// worker status, audit label or candidate fingerprint as Apply authority.
// The current accepted snapshot and request supply independent binding.
import {prepareAresOperationInput} from './ares-p7-operation-input.mjs';
import {newRoot} from './ares-p7-operation-research-session.mjs';
import {bindP7ReproducedInput,verifyP7StructuralWitness} from './ares-p7-structural-witness.mjs';
import {replayOperationP4Retirement} from './ares-p7-operation-retirement.mjs';
import {auditOperationRtreSearch,auditOperationP5Construction,operationChild} from './ares-p7-operation-road-dispatch.mjs';
import {verifyAdaptiveAssembly} from './ares-p7-operation-adaptive-verification.mjs';
import {digestAresValueSync} from './ares-p7-operation-digest-sync.mjs';
import {createSpatialOperation} from '../../../src/core/spatial-recovery-contract.js';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {verifySpatialStrictRoadWitness} from '../../../src/core/spatial-recovery-road-adapter.js';
import {verifySpatialUnifiedRoadWitness} from '../../../src/core/spatial-recovery-coordinator.js';
import {reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
export async function replayAresDetachedCity(project,request,result){
 const input=prepareAresOperationInput(project,request),root=newRoot(input.budgetProfile);
 const refuse=reason=>riFreeze({status:'refused',reason,authority:'none',candidate:null,counts:null,stats:root.snapshot()});
 const same=(a,z)=>aresReplayJson(a,root)===aresReplayJson(z,root);
 try{
  const source=digestAresValueSync(input.project,root),requested=input.context.operation;
  if(!result||result.source!==source||result.authority!=='none'||result.landVerified!==true||!same(input.context,result.context))
   return refuse('detached-source-or-context-mismatch');
  const preserving=createSpatialOperation({...requested,permissions:{...requested.permissions,destruction:false}});
  const op=result.operation;
  if(!same(op,preserving)&&!same(op,requested))return refuse('detached-operation-mismatch');
  const kinds=[result.sreWitness,result.p4Witness,result.roadWitness,result.structuralWitness].filter(Boolean);
  if(kinds.length>1)return refuse('ambiguous-detached-witness');
  if(result.verification==='independent-structural-city'){
   if(!result.structuralWitness||result.delta!==null||result.status!=='verified-detached-structural-city'||!same(op,requested))
    return refuse('structural-witness-shape');
   const checked=verifyP7StructuralWitness(project,request,result.structuralWitness);
   if(!checked.storageCompatible||!checked.candidate)return refuse(checked.reason??'ordinary-storage-required');
   if(!same(checked.counts,result.counts))return refuse('detached-count-mismatch');
   return riFreeze({status:'verified-detached-candidate',reason:null,authority:'none',candidate:checked.candidate,counts:checked.counts,stats:checked.stats});
  }
  if(result.status!=='verified-detached-road-movement'||!result.delta)return refuse('detached-delta-shape');
  const delta=result.delta,counts={modified:delta.modified.length,added:delta.added.length,retired:delta.retired.length};
  if(counts.added||!same(counts,result.counts)||(!op.permissions.destruction&&counts.retired))return refuse('detached-count-mismatch');
  const bound={...input,source,context:createAresDiagnosticContext({...input.context,operation:op})};
  let candidate;
  if(result.verification==='p6-independent-stored-city'){
   if(kinds.length||!same(op,preserving))return refuse('strict-witness-shape');
   candidate=await verifySpatialStrictRoadWitness(input.project,op,delta,root);
  }else if(['sre-independent-stored-city','sre-independent-retirement'].includes(result.verification)){
   const w=result.sreWitness;
   if(!w||!same(w.delta,delta)||!['nondestructive','retirement'].includes(w.kind)||(w.kind==='retirement')!==Boolean(counts.retired))return refuse('sre-witness-shape');
   candidate=await verifySpatialUnifiedRoadWitness(input.project,op,w,root);
  }else if(result.verification==='p4-independent-retirement'){
   if(!result.p4Witness||!same(result.p4Witness.delta,delta)||!op.permissions.destruction||!counts.retired)return refuse('p4-retirement-witness-shape');
   const generated=bindP7ReproducedInput(bound,root);
   if(!generated)return refuse('generated-road-proof-required');
   candidate=await replayOperationP4Retirement(generated,result.p4Witness,root);
  }else if(['p4-independent-stored-city','p5-independent-stored-city'].includes(result.verification)){
   const w=result.roadWitness,kind=result.verification.slice(0,2);
   if(!w||w.version!==1||w.kind!==kind||w.source!==source||typeof w.generated!=='boolean'||!same(w.operation,op)||!same(w.delta,delta)||!same(op,preserving))return refuse('adaptive-witness-shape');
   const admitted=w.generated?bindP7ReproducedInput(bound,root):bound;
   if(!admitted||kind==='p5'&&!w.generated)return refuse('generated-road-proof-required');
   let audit;
   if(kind==='p4'){
    if(!w.generated&&w.road?.adjustedWitness!==null)return refuse('unknown-source-neighbor-adjustment');
    audit=await auditOperationRtreSearch(admitted,w.road,operationChild(root),w.generated);
   }else{
    const checked=await auditOperationP5Construction(admitted,w.road,operationChild(root));
    if(checked.status!=='topology-final-verified'||checked.contacts!==0||checked.sweptUnresolved.length||checked.rotationDiagnostic.finalChanged!==0)return refuse('p5-independent-road-audit');
    audit={status:'geometry-verified',sweptUnresolved:0,p7RoadFingerprint:checked.p6RoadFingerprint};
   }
   if(audit.status!=='geometry-verified'||audit.sweptUnresolved!==0||!audit.p7RoadFingerprint)return refuse('adaptive-independent-road-audit');
   candidate=await reconstructSpatialDelta(admitted.project,op,1,delta,root);
   const checked=await verifyAdaptiveAssembly(admitted.project,op,{status:'candidate-assembled',authority:'none',valid:false,landVerified:false,candidate:candidate.city},audit,root);
   if(!same(checked.delta,delta))return refuse('adaptive-independent-delta-mismatch');
  }else return refuse('unsupported-detached-verification');
  if(candidate?.schemaVersion!==11)return refuse('detached-schema-mismatch');
  return riFreeze({status:'verified-detached-candidate',reason:null,authority:'none',candidate,counts,stats:root.snapshot()});
 }catch(e){if(e instanceof LareBudgetExceeded)return refuse('budget-exhausted:'+e.resource);return refuse('invalid-detached-witness:'+e.message);}
}

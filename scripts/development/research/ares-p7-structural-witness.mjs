// Detached structural witness transport. This is deliberately distinct
// from SRE delta v2, whose contract cannot represent survey/road/block
// changes. No Apply authority, accepted identity reservation, or schema change.
import {allowsP7EarlyReconstruction} from './ares-p7-operation-new-lands.mjs';
import {prepareAresOperationInput,bindAresOperationContext} from './ares-p7-operation-input.mjs';
import {reproduceP7GeneratedSource,isFreshGeneratedClassification} from './ares-p7-generated-source.mjs';
import {executeOperationResearch,newRoot} from './ares-p7-operation-research-session.mjs';
import {verifyP7StructuralCity,verifyP7StoredStructuralProject} from './ares-p7-structural-verification.mjs';
import {digestAresValueSync} from './ares-p7-operation-digest-sync.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {hydrateProjectS10} from '../../../src/core/building-project-s10.js';
import {utf8Size} from '../../../src/data/project-format.js';
export function bindP7ReproducedInput(input,root){
 const fresh=reproduceP7GeneratedSource(input.project,root);
 if(!fresh)return null;
 const op=input.context.operation;
 const context=bindAresOperationContext(fresh.project,{sessionId:input.context.sessionId,revision:op.revision,
  selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:op.permissions});
 if(aresReplayJson(context,root)!==aresReplayJson(input.context,root))throw Error('Reproduced operation mismatch');
 return riFreeze({...input,project:fresh.project,source:fresh.source,context});
}
export async function recoverP7StructuralWitness(input,root){
 const finish=(reason,extra={})=>riFreeze({status:'refused',reason,authority:'none',landVerified:false,witness:null,...extra,stats:root.snapshot()});
 if(!input.context.operation.permissions.destruction)return finish('explicit-destruction-permission-required');
 if(input.budgetProfile.trialWork<8000000)return finish('structural-profile-requires-8m');
 try{
  const bound=isFreshGeneratedClassification(input.project,root)&&input.source===digestAresValueSync(input.project,root)?
   input:bindP7ReproducedInput(input,root);
  if(!bound)return finish('generated-structural-proof-required');
  let proof=null;
  const result=await executeOperationResearch(bound,['structural'],root,true,bound.budgetProfile,p=>{proof=p;});
  const measured=result.results[0]?.result;
  if(measured?.status!=='verified-detached-structural-city'||!proof)return finish(measured?.reason??'no-verified-structural-city',{research:result});
  // Ordinary storage compatibility is required for the runtime portfolio,
  // not merely for later host replay. The legacy research-only wrapper
  // still reports retained-terminal exception results separately.
  const stored=verifyP7StoredStructuralProject(proof.assembly.candidate,root);
  if(stored.status!=='stored-structural-project-verified')return finish('ordinary-storage:'+stored.reason);
  const envelope={version:1,kind:'detached-structural-project',source:bound.source,
   operation:bound.context.operation,proof};
  // Clone through the actual canonical transport encoding; cap size and
  // charge serialization once before returning a detached witness.
  const text=aresReplayJson(envelope,root);root.spend(Math.max(1,Math.ceil(utf8Size(text)/64)));
  const witness=JSON.parse(text);
  if(witness.proof.certificate.candidateFingerprint!==digestAresValueSync(witness.proof.assembly.candidate))
   throw Error('Structural transport fingerprint mismatch');
  return riFreeze({status:'verified-detached-structural-city',reason:null,authority:'none',
   landVerified:true,witness,counts:proof.counts,stats:root.snapshot()});
 }catch(e){
  if(e instanceof LareBudgetExceeded)return finish('budget-exhausted:'+e.resource);
  if(/ARES diagnostic exceeds/.test(e.message))return finish('structural-transport-size-limit');
  throw e;
 }
}
// Independent replay on a fresh root and reproduced snapshot. The worker
// certificate is never trusted as approval. Recompute the structural gate
// and compare its complete certificate, then separately require the normal
// storage validator before any future host-side Apply can be considered.
export function verifyP7StructuralWitness(project,request,witness){
 const input=prepareAresOperationInput(project,request),root=newRoot(input.budgetProfile);
 const refuse=reason=>riFreeze({status:'refused',reason,authority:'none',candidate:null,stats:root.snapshot()});
 try{
  if(!input.context.operation.permissions.destruction)return refuse('explicit-destruction-permission-required');
  const bound=bindP7ReproducedInput(input,root);
  if(!bound)return refuse('generated-structural-proof-required');
  const text=aresReplayJson(witness,root);root.spend(Math.max(1,Math.ceil(utf8Size(text)/64)));
  const copy=JSON.parse(text),p=copy.proof,op=bound.context.operation;
  if(copy.version!==1||copy.kind!=='detached-structural-project'||copy.source!==bound.source||
    aresReplayJson(copy.operation,root)!==aresReplayJson(op,root)||!p||
    p.blocks?.generatedRedistricting!==true||p.options?.retainedTerminalFrontage!==true||
    typeof p.options.regionalRegeneration!=='boolean'||typeof p.options.expandedRegionalClearance!=='boolean')
   return refuse('structural-witness-binding');
  // The qualified matched 16M early-reconstruction arm also permits expanded
  // clearance; only reconstruction-FIRST is experimental-only. Use the same
  // predicate as the original early arm, not the experimental flag alone.
  if(p.options.expandedRegionalClearance&&(!p.options.regionalRegeneration||
    !allowsP7EarlyReconstruction(input.budgetProfile.trialWork,input.budgetProfile.experimental)))
   return refuse('structural-witness-clearance-tier');
  const verified=verifyP7StructuralCity(bound.project,op,p.transport,p.blocks,p.land,p.assembly,p.plans,root,p.options);
  if(verified.status!=='verified-detached-structural-city'||aresReplayJson(verified.certificate,root)!==aresReplayJson(p.certificate,root)||
    aresReplayJson(verified.counts,root)!==aresReplayJson(p.counts,root))return refuse(verified.reason??'structural-certificate-mismatch');
  const stored=verifyP7StoredStructuralProject(p.assembly.candidate,root);
  // The historical retained-terminal exception is NOT an implicit change
  // to normal editor storage. Keep verified detached evidence separate.
  if(stored.status!=='stored-structural-project-verified')return riFreeze({status:'verified-detached-structural-city',
   reason:stored.reason,authority:'none',storageCompatible:false,candidate:null,certificate:verified.certificate,counts:verified.counts,stats:root.snapshot()});
  return riFreeze({status:'verified-detached-structural-city',reason:null,authority:'none',storageCompatible:true,
   candidate:hydrateProjectS10(p.assembly.candidate),certificate:verified.certificate,counts:verified.counts,stats:root.snapshot()});
 }catch(e){if(e instanceof LareBudgetExceeded)return refuse('budget-exhausted:'+e.resource);return refuse('invalid-structural-witness:'+e.message);}
}

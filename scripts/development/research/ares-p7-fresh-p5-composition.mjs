// Detached P5 restructure research only; distinct from strict P7 rematch.
// Fresh search, audit, exact binding and P6 diagnostic stages share one root.
// Do not allocate new accepted IDs or claim complete city recovery.
import {createHash} from 'node:crypto';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {searchP7TournamentPlazaRecovery} from './ares-p5-holdout-plaza-recovery.mjs';
import {tournamentLockedRow} from './ares-p5-tournament-lock.mjs';
import {materializeLockedRtreCase} from './ares-rtre-locked-recipes.mjs';
import {bindP6RoadRecords} from './ares-p6-locked-pipeline.mjs';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {summarizeP7LandRefusal} from './ares-p7-land-refusal-summary.mjs';
const hash=(v,b)=>{const json=aresReplayJson(v,b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(json)/64)));return createHash('sha256').update(json,'utf8').digest('hex');};
export async function observeP7FreshP5Composition(id,limits){
 const lock=tournamentLockedRow(id),root=createSpatialPreservationBudget(limits);
 let stage='road-search',road=null,audit=null,land=null,bindingMatched=false,landStats=null;
 const finish=(reason)=>({id,source:lock.source,stage,reason,road,audit,land,bindingMatched,landStats,stats:root.snapshot(),authority:'none',landVerified:false,delta:null});
 try{
  const r=await searchP7TournamentPlazaRecovery(id,root);
  road={status:r.status,reason:r.reason,attempts:r.attempts,neighbors:r.construction?.witness?.neighbors.length??0,contacts:r.construction?.witness?.contacts.length??0,constructionStats:r.construction?.stats??null};
  if(r.audit) {stage='road-audit';audit={status:r.audit.status,reason:r.audit.reason,sweptUnresolved:r.audit.sweptUnresolved.length,fingerprint:r.audit.p6RoadFingerprint??null,stats:r.audit.stats};}
  if(r.status!=='verified'||!r.audit?.p6RoadFingerprint||r.audit.sweptUnresolved.length||r.audit.rotationDiagnostic.finalChanged!==0)return finish(r.reason??'road-unverified');
  stage='road-binding';
  const {project}=materializeLockedRtreCase(id),before=hash(project,root);
  if(before!==lock.source||before!==r.audit.source)throw Error('P7 P5 source mismatch.');
  const bound=bindP6RoadRecords(project.city,r.construction.witness,r.audit.p6RoadFingerprint,root);
  if(bound.status!=='matched')throw Error('P7 P5 road fingerprint mismatch.');
  bindingMatched=true;
  stage='land-reconstruction';
  const rest=root.snapshot();
  if(rest.remainingWork<1||rest.remainingExpansions<1)return finish('land-budget-unavailable');
  const child=createLareBudget({work:rest.remainingWork,stateExpansions:rest.remainingExpansions},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  let result;
  try{result=observeP6DryPipeline(project.city,bound.candidate,child,{collective:true,landscape:true});}finally{landStats=child.snapshot();}
  land={diagnosticsComplete:result.diagnosticsComplete,reason:result.reason??result.assembly?.reason??null,assembly:result.assembly?.status??null,refusal:summarizeP7LandRefusal(result,root)};
  if(hash(project,root)!==before)throw Error('P7 P5 source mutated.');
  // Existing P6 whole-city verifier does not authorize topology additions.
  // Even a complete diagnostic assembly stays unverified.
  return finish(land.reason??'whole-city-verification-not-qualified');
 }catch(e){if(e instanceof LareBudgetExceeded)return finish('budget-exhausted:'+e.resource);throw e;}
}

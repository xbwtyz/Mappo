// Grand Tournament: preserve the independently qualified P6 strict path
// before escalating to the detached boundary/land portfolio. No new authority.
import {createHash} from 'node:crypto';
import {materializeFreshBoundaryCase,freshStageBudget} from './ares-p7-fresh-boundary-input.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {qualifyP6RoadMovement} from './ares-p6-road-qualification.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
export async function qualifyGrandRecovery(id,{research=false,dependentDemolition=false,adaptationDemolition=false,repairWholeRoutes=false,parent=null}={}){
 if(research!==true)return {id,status:'permission-refused',authority:'none',landVerified:false,delta:null};
 const {project,source,context,group}=materializeFreshBoundaryCase(id);
 const root=freshStageBudget(limits,parent);
 let strict=null,boundary=null,verified=null;
 const finish=(status,reason)=>{if(sha(project)!==source)throw Error('Grand recovery source mutated');return riFreeze({id,source,group,status,reason,authority:'none',landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,strict,boundary,stats:root.snapshot()});};
 if(!context)return finish('refused','selection-unavailable');
 try{
  const op=context.operation,rem=root.snapshot();
  const child=createLareBudget({work:Math.min(rem.remainingWork,LARE_PRESERVATION_LIMITS.work),stateExpansions:Math.min(rem.remainingExpansions,LARE_PRESERVATION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
  const result=await qualifyP6RoadMovement(project,op.revision,op.editedRefs.map(r=>r.id),op.geometry.offset,child);
  strict={status:result.status,stage:result.stage,reason:result.reason,counts:result.counts??null,stats:child.snapshot()};
  if(result.status==='verified-detached-road-movement'){
   if(!result.landVerified||!result.delta||result.authority!=='none'||result.delta.added.length||result.delta.retired.length||aresReplayJson(result.operation.geometry.offset)!==aresReplayJson(op.geometry.offset)||aresReplayJson(result.operation.editedRefs)!==aresReplayJson(op.editedRefs))throw Error('Grand strict witness mismatch');
   verified=result;return finish('verified-detached-road-movement',null);
  }
  if(result.landVerified||result.delta!==null)throw Error('Unverified strict result escaped');
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition,adaptationDemolition,repairWholeRoutes,parent:root});
  if(r.source!==source||r.authority!=='none'||r.delta!==null)throw Error('Grand boundary source mismatch');
  boundary={status:r.status,reason:r.reason,trials:r.trials.map(t=>{
   const complete=t.combinedFrontage?.completeCandidate;
   return {strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason??complete?.reason??null,virtualEdges:t.virtualEdges??null,landStatus:complete?.status??null,landBlockers:complete?.blockers??null,firstBlocker:complete?.firstBlocker??null,retirement:t.dependentRetirement?{status:t.dependentRetirement.status,groups:t.dependentRetirement.groups.length,blocked:t.dependentRetirement.blocked.length}:null,adaptationRetry:t.adaptationRetry?{status:t.adaptationRetry.status,groups:t.adaptationRetry.plan?.groups.length??0,reason:t.adaptationRetry.result?.complete?.reason??t.adaptationRetry.reason??null}:null,routeComposition:complete?.routeComposition??null,storageGate:complete?.status==='complete-detached-land-witness'?'independent-stored-city-verification-required':null};
  })};
  // A dual-graph land witness is not a persisted city. Existing Schema 11
  // requires physical face edges and rejects terminal frontage. Do not score
  // a boundary arm until operation-bound storage verification is qualified.
  return finish('refused',r.reason??(boundary.trials.some(t=>t.storageGate)?'stored-city-verification-required':'boundary-land-unverified'));
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('refused','budget-exhausted:'+e.resource);}
}

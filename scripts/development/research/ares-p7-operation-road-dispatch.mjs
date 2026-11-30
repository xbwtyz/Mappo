// Internal operation-bound RTRE and P5 dispatch. The session supplies an
// immutable admitted source; these helpers are never editing authorities.
import {digestAresText} from './ares-p7-operation-digest.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {createLareBudget,LareBudgetExceeded,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {observeRtreOperationNeighborhood,classifyRtreOperationNeighborhood} from './ares-rtre-operation-neighborhood.mjs';
import {probeCoordinatedOperation} from './ares-rtre-operation-search.mjs';
import {auditRtreOperationWitness,Refusal,need} from './ares-rtre-operation-audit.mjs';
import {prepareP5OperationScope} from './ares-p5-operation-scope.mjs';
import {searchP5OperationProposal} from './ares-p5-operation-proposal.mjs';
import {observeP5OperationContacts,constructP5OperationWitness} from './ares-p5-operation-construction.mjs';
import {auditP5OperationWitness,Rejected} from './ares-p5-operation-audit.mjs';
import {p5Permissions} from './ares-p5-topology-contract.mjs';
const caps=LARE_PRESERVATION_LIMITS;
const optionsFor=mode=>({mode,maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4});
const splitPolicy=p5Permissions({mode:'restructure',intersection:true,split:true,merge:false,overlap:false});
export function operationChild(parent,limits=caps){
 const rem=parent.snapshot();
 if(!rem.remainingWork)throw new LareBudgetExceeded('work');
 if(!rem.remainingExpansions)throw new LareBudgetExceeded('stateExpansions');
 return createLareBudget({work:Math.min(limits.work,rem.remainingWork),stateExpansions:Math.min(limits.stateExpansions,rem.remainingExpansions)},{parent,ceiling:limits});
}
async function observe(input,mode,b){
 const {project,context}=input,before=aresReplayJson(project,b);
 const source=await digestAresText(before,b);
 if(source!==input.source)throw Error('Operation observation source mismatch');
 const options=optionsFor(mode);
 const {geometry,neighborhood,limits}=await observeRtreOperationNeighborhood(project,context,options,b,source);
 const classified=classifyRtreOperationNeighborhood(project,geometry,neighborhood,options,b);
 const report=riFreeze({version:1,caseId:context.sessionId,context,mode,limits,snapshotFingerprint:source,
  requested:geometry.requested,geometryDiagnostics:geometry.diagnostics,observationStatus:neighborhood.status,
  entries:neighborhood.entries,omittedRefs:neighborhood.omittedRefs,...classified});
 if(aresReplayJson(project,b)!==before)throw Error('Operation observation mutated source');
 aresReplayJson(report,b);
 return {report,before,options};
}
export async function searchOperationRtre(input,b,generated,{retirement=false}={}){
 const {project,context}=input,id=context.sessionId,mode=generated?'adaptive':'strict';
  const {report,before,options}=await observe(input,mode,b);
  return probeCoordinatedOperation(id,{report,f:input,source:project,before},b,{
   maxCandidates:options.maxCandidates,maxNeighbors:options.maxNeighbors,constrained:true,reuseIncidentChecks:true,ranked:false,
   preferBaseline:true,breadth:false,directional:false,combined:generated&&!retirement?'adaptive-portfolio':null,minimumRecipe:null,
   radial:null,diagnostic:null,residual:false,landAware:generated&&!retirement,retainAlternatives:false,targetedLand:false
  });
}
export async function auditOperationRtreSearch(input,search,independent,generated){
 const {project,context,source}=input,id=context.sessionId,mode=generated?'adaptive':'strict',options=optionsFor(mode);
  const result={version:1,caseId:id,status:'unverified',reason:null,changedRoadIds:[],finalChecked:0,sweptUnresolved:0};
  try{
   const checked=await observe(input,mode,independent);
   const eq=(a,z)=>aresReplayJson(a,independent)===aresReplayJson(z,independent);
   need(search.caseId===id&&search.snapshotFingerprint===source&&eq(search.context,context)&&eq(search.limits,checked.report.limits)&&
    search.maxNeighbors===options.maxNeighbors&&search.maxCandidates===options.maxCandidates,'evidence-mismatch');
   await auditRtreOperationWitness({project,context,report:checked.report,before:checked.before,evidence:search,options,
    minimumRecipe:null,radial:null,reform:null,holdout:false,p7:true},independent,result);
  }catch(e){if(e instanceof Refusal){result.status='rejected';result.reason=e.message;}
   else if(e instanceof LareBudgetExceeded){result.status='unverified';result.reason='work-limit';}else throw e;}
 return riFreeze({...result,stats:independent.snapshot()});
}
export async function dispatchOperationRtre(input,root,generated){
 const {project,context,source}=input,id=context.sessionId;
 const arm=operationChild(root),mode=generated?'adaptive':'strict';
 let search=null,audit=null;
 const finish=(status,reason=null)=>riFreeze({id,source,status,reason,authority:'none',delta:null,search,audit,stats:arm.snapshot()});
 try{
  const b=operationChild(arm,{work:4000000,stateExpansions:16384});
  search=await searchOperationRtre(input,b,generated);
  if(!['baseline-valid','geometry-recovered'].includes(search.status))return finish('refused',search.termination??search.status);
  if(!generated&&search.adjustedWitness!==null)throw Error('Unknown-source neighbor adjustment refused');
  audit=await auditOperationRtreSearch(input,search,operationChild(arm),generated);
  return finish(audit.status==='geometry-verified'&&audit.sweptUnresolved===0?'geometry-verified':'unverified',audit.reason);
 }catch(e){if(e instanceof LareBudgetExceeded)return finish('budget-refused',e.resource);throw e;}
}
export async function dispatchOperationP5(input,root,generated){
 const {project,context,source}=input,id=context.sessionId,op=context.operation;
 const b=operationChild(root);
 const base={caseId:id,source,authority:'none',delta:null,attempts:0,localProbes:0,minimum:null,best:null,construction:null,audit:null};
 const finish=(status,reason=null)=>riFreeze({...base,status,reason,stats:b.snapshot()});
 try{
  const {report,before}=await observe(input,'adaptive',b);
  const scope=prepareP5OperationScope({project,before,report,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,tournament:true},b);
  if(scope.early){base.preflight=scope.preflight;return finish(scope.early,scope.reason);}
  // Record the conservative scope; unknown provenance never grants split,
  // neighbor modification, plaza exception or generated-only retirement.
  base.preflight={status:report.status,selectedClosure:scope.selectedClosure,eligible:scope.eligible.size};
  if(!generated)return finish('provenance-unavailable','generated-topology-proof-required');
  const proposal=searchP5OperationProposal({...scope,f:input,before},op.geometry.offset,b,base,true,false,finish);
  if(proposal.status)return proposal;
  const observed=await observe(input,'adaptive',b);
  const {conflicts,other,mandatoryComplete,complete}=observeP5OperationContacts(input,observed.report,splitPolicy,b,true);
  const evidence=riFreeze({version:2,caseId:id,source,permissions:splitPolicy,preflight:observed.report.status,
   requested:observed.report.requested,conflicts,other,scope:{mandatoryComplete,wholeNeighborhoodComplete:complete,
   admittedCount:observed.report.entries.length,omittedRefs:observed.report.omittedRefs},authority:'none',topologyChanged:false});
  aresReplayJson(evidence,b);
  const state={attempts:0,translationEvidence:null};
  const finishConstruction=(status,reason,extra={})=>riFreeze({version:1,caseId:id,source,status,reason,
   attempts:state.attempts,authority:'none',independentlyVerified:false,...(state.translationEvidence?{translationEvidence:state.translationEvidence}:{}),...extra,stats:b.snapshot()});
  base.construction=constructP5OperationWitness({evidence,f:input,source:observed.before,report:observed.report,permissions:splitPolicy,
   combined:{recipe:{source,cap:8},seed:{arm:'coordinated',best:{neighbors:proposal.neighbors,pairs:proposal.pairs}}},plazaException:true,coordinated:true},b,state,finishConstruction);
  if(base.construction.status!=='graph-candidate')return finish('refused',base.construction.reason);
  base.audit=await auditOperationP5Construction(input,base.construction,operationChild(b));
  return finish(base.audit.status==='topology-final-verified'&&!base.audit.sweptUnresolved.length?'verified':'unverified',base.audit.reason);
 }catch(e){if(e instanceof LareBudgetExceeded)return finish('budget-refused',e.resource);throw e;}
}

export async function auditOperationP5Construction(input,candidate,independent){
 const {source,context}=input,id=context.sessionId;
  const result={version:1,caseId:id,source,status:'unverified',reason:null,authority:'none',pairComparisons:0,contacts:0,
   splitParents:0,finalChecks:0,sweptChecks:0,finalBlockers:[],sweptUnresolved:[]};
  try{
   const checked=await observe(input,'adaptive',independent);
   if(candidate.caseId!==id||candidate.source!==source||candidate.authority!=='none'||candidate.independentlyVerified!==false||
    candidate.attempts!==1||!candidate.witness||!['research-eligible','no-eligible-neighbors'].includes(checked.report.status))throw new Rejected('witness-source');
   await auditP5OperationWitness({lock:{source},f:input,before:checked.before,report:checked.report,evidence:candidate,
    combined:null,holdout:true,plazaException:true,coordinated:true,bindP6:true},independent,result);
  }catch(e){if(e instanceof Rejected){result.status='rejected';result.reason=e.message;}
   else if(e instanceof LareBudgetExceeded){result.status='unverified';result.reason='work-limit';}else throw e;}
 return riFreeze({...result,stats:independent.snapshot()});
}

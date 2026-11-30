// Batch I: one operation, one root, immutable source, private in-memory prior
// dispatch. Historical recipes are a separate adapter; external stored
// snapshots cannot inherit their generated provenance or destructive scope.
import {prepareAresOperationInput,bindAresBudgetProfile} from './ares-p7-operation-input.mjs';
import {isFreshGeneratedClassification} from './ares-p7-generated-source.mjs';
import {runOperationNewLands} from './ares-p7-operation-new-lands.mjs';
import {freshStageBudget,freshPrior,freshGraphMemo,freshBoundaryGeometryMemo,freshSourceReferenceMemo} from './ares-p7-operation-session-state.mjs';
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {sha,measureOperationFixedBoundary,fixedOutlineSegment} from './ares-p7-operation-fixed-boundary.mjs';
import {runOperationBoundaryExpansion} from './ares-p7-operation-boundary-expansion.mjs';
import {runOperationBoundaryReclaim} from './ares-p7-operation-boundary-reclaim.mjs';
import {runOperationBoundaryPerimeter,segmentOnRing} from './ares-p7-operation-boundary-perimeter.mjs';
import {runOperationBoundaryRetention} from './ares-p7-operation-boundary-retention.mjs';
import {runOperationBoundaryReconnect} from './ares-p7-operation-boundary-reconnect.mjs';
import {runOperationBoundaryInterior} from './ares-p7-operation-boundary-interior.mjs';
import {runOperationBoundaryInteriorRepair} from './ares-p7-operation-boundary-interior-repair.mjs';
import {runOperationBoundaryResidual} from './ares-p7-operation-boundary-residual.mjs';
import {runOperationBoundaryAnchorRelax} from './ares-p7-operation-boundary-anchor-relax.mjs';
import {qualifyOperationRoadLand} from './ares-p7-operation-road-land.mjs';
import {dispatchOperationRtre,dispatchOperationP5,operationChild} from './ares-p7-operation-road-dispatch.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';

const stages=Object.freeze(['fixed','expansion','reclaim','perimeter','retention','reconnect','interior','repair','residual','anchor','reconstruction','p4','p5','p4-land','p5-land','structural']);
const safeStages=new Set(['fixed','expansion','reclaim','p4','p5','p4-land','p5-land']);
const fixedCap=Object.freeze({work:64000000,stateExpansions:262144});
export function stageSelection(names){
 if(!Array.isArray(names)||!names.length||names.length>stages.length||
  names.some(n=>typeof n!=='string'||!stages.includes(n))||new Set(names).size!==names.length)
  throw Error('Explicit unique ARES research stages required');
 return Object.freeze([...names]);
}
export function newRoot(profile){return freshStageBudget(profile.limits,null,{exactIntentPreparation:true,reuseBoundaryReplay:true});}
function denied(stage,status,reason){return riFreeze({stage,status,reason,authority:'none',delta:null});}
export async function runAresOperationResearch(project,request,names){
 const selected=stageSelection(names),prepared=prepareAresOperationInput(project,request);
 const root=newRoot(prepared.budgetProfile);
 try{
  const source=sha(prepared.project,root);
  return await executeOperationResearch(riFreeze({...prepared,source}),selected,root,false,prepared.budgetProfile);
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return riFreeze({status:'budget-refused',reason:e.resource,authority:'none',delta:null,results:[],execution:[],stats:root.snapshot()});}
}
export async function executeOperationResearch(input,selected,root,generated,profile,onVerifiedStructural=null){
 const {project,context,source}=input,city=project.city,id=context.sessionId,execution=[];
 const graphMemo=freshGraphMemo(root),outlineMemo=freshBoundaryGeometryMemo(root),sourceReferenceMemo=freshSourceReferenceMemo(root);
 const buildGraph=(value,b)=>buildP7MemoGraph(value,b,graphMemo);
 const outlineFits=(a,z,ring,b)=>outlineMemo.check(fixedOutlineSegment,a,z,ring,b);
 const outlineOnRing=(a,z,ring,b)=>outlineMemo.check(segmentOnRing,a,z,ring,b);
 const common={project,city,context,root,fresh:true,buildGraph,outlineFits,outlineOnRing,input,sourceReferenceMemo};
 const functions=Object.create(null);
 const prior=name=>freshPrior(root,id,functions[name]);
 const dependencies={
  expansion:[],reclaim:['expansion'],perimeter:['reclaim'],retention:['reclaim','perimeter'],
  reconnect:['retention','reclaim'],interior:['retention','reclaim','reconnect'],
  repair:['retention','reclaim','reconnect','interior'],
  residual:['retention','reclaim','reconnect','interior','repair'],
  anchor:['retention','reclaim','reconnect','interior','repair','residual'],
  reconstruction:['retention','reclaim','reconnect','interior','repair','residual','anchor']
 };
 const boundary=async name=>{
  if(name==='fixed')return measureOperationFixedBoundary({id,project,context,before:source,control:false,fresh:false,root:operationChild(root,fixedCap),graphMemo:null});
  const trials=[],proposals=[];let exact=null,baseline=null,previous=null,priorRecord=null;
  const finish=(status,reason=null)=>riFreeze({id,source,control:false,status,reason,authority:'none',delta:null,
   ...(['expansion','reclaim'].includes(name)?{exact,prior:priorRecord,...(name==='reclaim'?{previous}:{}),proposals}:
   {trials,...(['perimeter','retention'].includes(name)?{baseline}:{}),...(name==='retention'?{previous,prefixReused:trials.filter(t=>t.prefixReused).length}:{})}),stats:root.snapshot()});
  const rows={};
  for(const dep of dependencies[name]){
   const row=await prior(dep);
   if(row.source!==source||row.authority!=='none'||row.delta!==null)throw Error('Operation prior identity mismatch');
   if(row.status!=='measured')return finish(row.status,row.reason);
   rows[dep]=row;
  }
  const rest=root.snapshot();if(!rest.remainingWork||!rest.remainingExpansions)return finish('budget-refused','root');
  const args={...common,finish,trials,proposals,recordExact:value=>{exact=value;},recordBaseline:value=>{baseline=value;}};
  if(name==='expansion'){
   priorRecord={status:'not-requested',reason:'exact-intent-preparation',fraction:null,geometryFraction:null};
   return runOperationBoundaryExpansion(args);
  }
  if(name==='reclaim'){
   priorRecord=rows.expansion.prior;previous=rows.expansion.proposals.map(p=>({strategy:p.strategy,status:p.status,area:p.addedAreaRatio,off:p.perimeterRoadsOffNewOutline.length}));
   return runOperationBoundaryReclaim(args);
  }
  if(name==='perimeter')return runOperationBoundaryPerimeter({...args,prior:rows.reclaim});
  if(name==='retention'){
   previous=rows.perimeter.trials.map(t=>({strategy:t.strategy,conflicts:t.conflicts,perimeterConflicts:t.perimeterConflicts,components:t.components,reason:t.reason}));
   return runOperationBoundaryRetention({...args,prior:rows.reclaim,old:rows.perimeter,prefixReuse:true});
  }
  const bound={...args,old:rows.retention,outlineEvidence:rows.reclaim,reconnect:rows.reconnect,interior:rows.interior,repair:rows.repair,census:rows.residual};
  if(name==='reconnect')return runOperationBoundaryReconnect(bound);
  if(name==='interior')return runOperationBoundaryInterior(bound);
  if(name==='repair')return runOperationBoundaryInteriorRepair(bound);
  if(name==='residual')return runOperationBoundaryResidual(bound);
  const extra=name==='reconstruction';
  return runOperationBoundaryAnchorRelax({...bound,baseline:rows.anchor??null,extra,enabled:()=>extra,
   looseyGooseyMode:extra?'combined':null,roadLiberation:extra,royalReconstruction:extra});
 };
 for(const name of stages)functions[name]=async()=>{
  const start=root.snapshot();let result;
  try{
   if(!generated&&!safeStages.has(name))result=riFreeze({...denied(name,'provenance-unavailable','generated-boundary-proof-required'),id,source});
   else if(!start.remainingWork||!start.remainingExpansions)result=riFreeze({...denied(name,'budget-refused','root'),id,source});
   else if(name==='p4')result=await dispatchOperationRtre(input,root,generated);
   else if(name==='p5')result=await dispatchOperationP5(input,root,generated);
   else if(name==='p4-land'||name==='p5-land'){
    const qualified=await qualifyOperationRoadLand(input,root,generated,name.slice(0,2));
    // Research session exposes evidence only; no candidate or delta escapes.
    result=riFreeze({...qualified,delta:null,witness:null});
   }
   else if(name==='structural'){
    if(!generated||!isFreshGeneratedClassification(project,root))
     result=riFreeze({...denied(name,'provenance-unavailable','generated-structural-proof-required'),id,source});
    else if(profile.trialWork<8000000)
     result=riFreeze({...denied(name,'unsupported-capability','structural-profile-requires-8m'),id,source});
    else{
     // Physical-only path: no historical projections or archived priors.
     const archived=()=>{throw Error('Operation structural path cannot read archived projections');};
     const measured=await runOperationNewLands({id,fresh:true,control:false,input,source,root,
      loadPrior:prior,loadArchivedPriors:archived,loadEnvelope:archived,onVerifiedStructural},{
      research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,
      optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,
      schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,
      structuralAssembly:true,structuralVerification:true,generatedRedistricting:true,repeatedAdaptationDemolition:true,
      structuralTrialWork:profile.trialWork,retainedTerminalFrontage:true,treasuryReform:true,treasuryEfficiency:true,
      landLiberation:true,landAllocation:false,wholeLandReuse:true,coordinatedFailureCensus:true,roadLiberation:true,
      royalReconstruction:true,regionalLandClearance:true,regionalRegeneration:true,experimentalTreasury:profile.experimental,
      reconstructionFirst:profile.experimental,structuralCandidatesOnly:true
     });
     if(measured.source!==source||measured.authority!=='none'||measured.delta!==null)
      throw Error('Operation structural source mismatch');
     // Only diagnostic certificates and counts escape this research API.
     // No assembled city, authorization token, or editable candidate.
     const trials=measured.trials.map(t=>({strategy:t.strategy,projection:t.projection??null,
      status:t.status,reason:t.reason??null,stats:t.stats??null,verification:t.structuralVerification?.status??null,
      certificate:t.structuralVerification?.certificate??null,counts:t.structuralVerification?.counts??null}));
     result=riFreeze({id,source,status:measured.status,reason:measured.reason,authority:'none',delta:null,
      trials,virtualPortfolio:measured.virtualPortfolio??null,stats:root.snapshot()});
    }
   }
   else result=await boundary(name);
  }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;result=riFreeze({...denied(name,'budget-refused',e.resource),id,source});}
  if(result.source!==source||result.authority!=='none'||result.delta!==null)throw Error('Detached stage source or authority mismatch');
  const end=root.snapshot();
  execution.push({stage:name,status:result.status,workBefore:start.work,workAfter:end.work,expansionsBefore:start.expansions,expansionsAfter:end.expansions});
  return result;
 };
 const results=[];
 for(const name of selected)results.push({stage:name,result:await prior(name)});
 if(sha(project)!==source)throw Error('Detached operation source mutated');
 return riFreeze({status:'measured',authority:'none',delta:null,source,context,provenance:generated?'fresh-generator-object':'unknown',
  results,execution,stats:root.snapshot()});
}

import {retainedReplayStats} from './ares-p7-retained-replay.mjs';
// Grand Tournament: preserve the independently qualified P6 strict path
// before escalating to the detached boundary/land portfolio. No new authority.
import {createHash} from 'node:crypto';
import {materializeFreshBoundaryCase,freshStageBudget,freshGraphMemo,freshBoundaryGeometryMemo,freshInputStats,freshSourceReferenceMemo,freshExactIntentPreparation} from './ares-p7-fresh-boundary-input.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {discoverSpatialRoadScope} from '../../../src/core/spatial-recovery-road-adapter.js';
import {searchSpatialUnifiedRoadGroup,verifySpatialUnifiedRoadWitness} from '../../../src/core/spatial-recovery-coordinator.js';
import {qualifyP7GrandFixedMovement,qualifyP7GrandCoordinatedMovement,qualifyP7GrandDestructiveMovement} from './ares-p7-fresh-p4-composition.mjs';
import {qualifyP6RoadMovement} from './ares-p6-road-qualification.mjs';
import {createSpatialOperation} from '../../../src/core/spatial-recovery-contract.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LARE_DEMOLITION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {treasuryDemolitionWork,treasurySearchBudget,treasuryStopOptional,treasuryPhysicalReserve,treasuryAdaptiveP4Reserve} from './ares-p7-treasury-reform.mjs';
import {bindAresBudgetProfile} from './ares-p7-operation-input.mjs';
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
export async function qualifyGrandRecovery(id,{research=false,dependentDemolition=false,adaptationDemolition=false,repairWholeRoutes=false,schema11Tournament=false,adaptiveFixed=false,coordinatedP5=false,sreDemolition=false,p4Demolition=false,physicalDemolitionBridge=false,structuralTransport=false,structuralBlocks=false,structuralAssembly=false,structuralVerification=false,generatedRedistricting=false,repeatedAdaptationDemolition=false,structuralTrialWork=4000000,retainedTerminalFrontage=false,treasuryReform=false,treasuryEfficiency=false,landLiberation=false,landAllocation=false,wholeLandReuse=false,coordinatedFailureCensus=false,physicalScheduling=false,roadLiberation=false,royalReconstruction=false,regionalLandClearance=false,regionalRegeneration=false,experimentalTreasury=false,profileTreasury=false,reconstructionFirst=false,exactPreparation=false,structuralCandidatesOnly=false,parent=null}={}){
 if(exactPreparation&&(!research||!schema11Tournament))throw Error('Exact preparation requires detached Schema 11 research');
 if(physicalScheduling===true&&(!coordinatedFailureCensus||!treasuryReform||!structuralVerification))throw Error('CD-4 requires the complete CD-3 research path.');
 if(wholeLandReuse===true&&(!landLiberation||landAllocation))throw Error('LL-4 requires LL-1 and original allocation.');
 if(landAllocation===true&&!landLiberation)throw Error('Land allocation requires LL-1.');
 if(landLiberation===true&&!treasuryEfficiency)throw Error('Land Liberation requires Treasury Efficiency.');
 if(treasuryEfficiency===true&&!treasuryReform)throw Error('Treasury efficiency requires reform.');
 if(treasuryReform===true&&(!structuralVerification||!p4Demolition||!retainedTerminalFrontage||structuralTrialWork<8000000))throw Error('Treasury reform requires complete detached structural rematch.');
 if(structuralVerification===true&&(!structuralAssembly||!structuralBlocks||!structuralTransport||!physicalDemolitionBridge))throw Error('Structural tournament requires cumulative detached reconstruction.');
 if(physicalDemolitionBridge===true&&(!p4Demolition||!dependentDemolition||!adaptationDemolition))throw Error('Physical road demolition requires cumulative demolition arms');
 if(p4Demolition===true&&!sreDemolition)throw Error('P4 demolition requires cumulative SRE demolition arm.');
 if(sreDemolition===true&&(!schema11Tournament||!adaptiveFixed||!coordinatedP5))throw Error('SRE demolition requires cumulative Grand tournament.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',landVerified:false,delta:null};
 const profile=bindAresBudgetProfile({trialWork:structuralTrialWork,experimental:experimentalTreasury});
 const root=freshStageBudget(profile.limits,parent,{exactIntentPreparation:exactPreparation});
 const {project,source,context,group}=materializeFreshBoundaryCase(id,root);
 const reserve=treasuryPhysicalReserve(structuralTrialWork,false);
 const scheduling=physicalScheduling?{policy:'topology-adaptive-p4',reserve,sre:null,p4:null}:null;
 let strict=null,sre=null,adaptive=null,topology=null,destructive=null,p4Destructive=null,adaptiveHints=[],boundary=null,verified=null;
 const finish=(status,reason)=>{if(sha(project)!==source)throw Error('Grand recovery source mutated');return riFreeze({id,source,group,status,reason,authority:'none',landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,...(structuralVerification?{certificate:verified?.certificate??null}:{}),strict,...(schema11Tournament?{sre}:{}),...(adaptiveFixed?{adaptive}:{}),...(coordinatedP5?{topology}:{}),...(sreDemolition?{destructive}:{}),...(p4Demolition?{p4Destructive}:{}),boundary,boundaryMemo:freshBoundaryGeometryMemo(root).snapshot(),retainedReplay:retainedReplayStats(root),exactPreparation:freshExactIntentPreparation(root),sourceReuse:freshInputStats(root),sourceReferences:freshSourceReferenceMemo(root).snapshot(),graphMemo:freshGraphMemo(root).snapshot(),...(scheduling?{scheduling}:{}),stats:root.snapshot()});};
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
  if(schema11Tournament){
   // Reuse the already qualified SRE standard preservation path. Search
   // and independent replay share one existing 8M/32768 arm on the root.
   const remaining=root.snapshot();
   if(remaining.remainingWork>0&&remaining.remainingExpansions>0){
    const b=createLareBudget({work:Math.min(remaining.remainingWork,LARE_PRESERVATION_LIMITS.work),stateExpansions:Math.min(remaining.remainingExpansions,LARE_PRESERVATION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
    sre={status:'refused',reason:null,stats:null};
    try{
     const found=await searchSpatialUnifiedRoadGroup(project,op,b,{quality:'standard'});
     sre.attempts=found.attempts.map(a=>({phase:a.phase,status:a.status,exhausted:a.exhausted??null,work:a.work??null}));
     if(aresReplayJson(found.operation,b)!==aresReplayJson(op,b))throw Error('Grand SRE operation mismatch');
     if(found.status==='verified-witness'){
      if(found.kind!=='nondestructive'||!found.delta||!found.basisDelta||found.provisionalAuthorization!==null||found.delta.added.length||found.delta.retired.length)throw Error('Unexpected Grand SRE witness');
      const candidate=await verifySpatialUnifiedRoadWitness(project,op,{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta},b);
      // Independent unified verifier already runs the stored-project gate;
      // keep its exact operation-bound replay as the qualification authority.
      if(candidate.schemaVersion!==11)throw Error('Grand SRE schema mismatch');
      verified={delta:found.delta,counts:{modified:found.delta.modified.length,added:0,retired:0}};
      sre.status='verified';
     }else{
      if(found.status!=='refused'||found.delta!==null)throw Error('Unexpected Grand SRE refusal');
      sre.reason=found.exhausted?'budget-exhausted:'+found.exhausted:'no-verified-sre-witness';
     }
    }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;sre.reason='budget-exhausted:'+e.resource;}
    finally{sre.stats=b.snapshot();}
    if(verified)return finish('verified-detached-road-movement',null);
   }
  }
  if(adaptiveFixed){
   if(!schema11Tournament)throw Error('Adaptive fixed arm requires Schema 11 tournament.');
   const remaining=root.snapshot();
   if(remaining.remainingWork>0&&remaining.remainingExpansions>0){
    const b=createLareBudget({work:Math.min(remaining.remainingWork,LARE_PRESERVATION_LIMITS.work),stateExpansions:Math.min(remaining.remainingExpansions,LARE_PRESERVATION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
    const a=await qualifyP7GrandFixedMovement(id,b);
    if(a.source!==source||a.authority!=='none')throw Error('Grand adaptive source mismatch');
    adaptiveHints=a.attempts.flatMap(x=>x.landProfile?.unresolved??[]);
    adaptive={status:a.status,stage:a.stage,reason:a.reason,counts:a.counts??null,roadSearch:a.roadSearch?{status:a.roadSearch.status,termination:a.roadSearch.termination,attempts:a.roadSearch.attempts}:null,attempts:a.attempts.map(x=>({stage:x.stage,reason:x.reason,status:x.status,audit:x.audit??null,assembly:x.assembly??null})),stats:b.snapshot()};
    if(a.status==='verified-detached-road-movement'){
     if(!a.landVerified||!a.delta||a.delta.added.length||a.delta.retired.length)throw Error('Grand adaptive witness mismatch');
     verified=a;return finish('verified-detached-road-movement',null);
    }
    if(a.landVerified||a.delta!==null)throw Error('Grand unverified adaptive result escaped');
   }
  }
  if(coordinatedP5){
   if(!schema11Tournament||!adaptiveFixed)throw Error('P5 requires cumulative Grand rematch.');
   const remaining=root.snapshot();
   if(remaining.remainingWork>0&&remaining.remainingExpansions>0){
    const b=createLareBudget({work:Math.min(remaining.remainingWork,LARE_PRESERVATION_LIMITS.work),stateExpansions:Math.min(remaining.remainingExpansions,LARE_PRESERVATION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
    const p=await qualifyP7GrandCoordinatedMovement(id,b);
    if(p.source!==source||p.authority!=='none')throw Error('Grand P5 source mismatch');
    const {delta,...summary}=p;topology=summary;
    if(p.status==='verified-detached-road-movement'){
     if(!p.landVerified||!delta||delta.added.length||delta.retired.length)throw Error('Grand P5 witness mismatch');
     verified=p;return finish('verified-detached-road-movement',null);
    }
    if(p.landVerified||delta!==null)throw Error('Grand unverified P5 result escaped');
   }
  }
  if(sreDemolition){
   // Explicit, detached escalation only after all preservation arms refuse.
   // Reuse standard SRE with its original 32M/131072 ceiling, within the
   // existing cumulative root. No regeneration, scaling or frontage switch.
   const remaining=root.snapshot();
   const demolitionOp=createSpatialOperation({...op,permissions:{...op.permissions,destruction:true}});
   const demolitionWork=treasuryDemolitionWork(remaining.remainingWork,LARE_DEMOLITION_LIMITS.work,treasuryReform,reserve);
   if(scheduling)scheduling.sre={rootBefore:remaining.remainingWork,armRemaining:LARE_DEMOLITION_LIMITS.work,reserve,allowed:demolitionWork};
   if(demolitionWork>0&&remaining.remainingExpansions>0){
    const b=createLareBudget({work:demolitionWork,stateExpansions:Math.min(remaining.remainingExpansions,LARE_DEMOLITION_LIMITS.stateExpansions)},{parent:root,ceiling:LARE_DEMOLITION_LIMITS});
    destructive={status:'refused',reason:null,kind:null,retired:null,attempts:[],stats:null};
    try{
     // The existing SRE retirement solver requires strict road topology.
     // Only the specific, expected admission refusal is classified here.
     // Unexpected search or verification errors still fail the test.
     let eligible=true;
     try{discoverSpatialRoadScope(project,op,b);}
     catch(e){
      if(e instanceof LareBudgetExceeded||e?.message!=='Unsupported or unresolved road topology.')throw e;
      eligible=false;destructive.reason='unsupported-or-unresolved-road-topology';
     }
     if(eligible){
     // Keep independent replay outside optional improvement work.
      const searchBudget=treasuryReform?treasurySearchBudget(b):b;
      const found=await searchSpatialUnifiedRoadGroup(project,demolitionOp,searchBudget,{quality:'standard',schedule:'baseline',...(treasuryReform?{checkpoint:treasuryStopOptional}:{})});
     destructive.attempts=found.attempts.map(a=>({phase:a.phase,status:a.status,exhausted:a.exhausted??null,work:a.work??null}));
     if(aresReplayJson(found.operation,b)!==aresReplayJson(demolitionOp,b))throw Error('Grand demolition operation mismatch');
     if(found.status==='verified-witness'){
      if(!['nondestructive','retirement'].includes(found.kind)||!found.delta||!found.basisDelta||found.provisionalAuthorization!==null||found.delta.added.length)throw Error('Unexpected Grand demolition witness');
      const retired=found.delta.retired;
      if((found.kind==='retirement')!==Boolean(retired.length)||retired.some(r=>!['properties','plots','buildings'].includes(r.collection)))throw Error('Unexpected Grand demolition retirement scope');
      const candidate=await verifySpatialUnifiedRoadWitness(project,demolitionOp,{kind:found.kind,delta:found.delta,basisDelta:found.basisDelta},b);
      if(candidate.schemaVersion!==11)throw Error('Grand demolition schema mismatch');
      destructive.retired={properties:0,plots:0,buildings:0};
      for(const r of retired){b.spend();destructive.retired[r.collection]++;}
      destructive.status='verified';destructive.kind=found.kind;
      verified={delta:found.delta,counts:{modified:found.delta.modified.length,added:0,retired:retired.length}};
     }else{
      if(found.status!=='refused'||found.delta!==null)throw Error('Unverified demolition result escaped');
      destructive.reason=found.exhausted?'budget-exhausted:'+found.exhausted:'no-verified-sre-demolition-witness';
     }
     }
    }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;destructive.reason='budget-exhausted:'+e.resource;}
    finally{destructive.stats=b.snapshot();}
    if(verified)return finish('verified-detached-road-movement',null);
   }
  }
  if(p4Demolition){
   const remaining=root.snapshot(),used=destructive?.stats;
   // SRE and P4 demolition share the existing demolition ceiling as
   // well as the cumulative root. A failed SRE admission uses very little.
   const armRemaining=LARE_DEMOLITION_LIMITS.work-(used?.work??0);
   const p4Reserve=treasuryAdaptiveP4Reserve(structuralTrialWork,remaining.remainingWork,armRemaining,strict?.reason,destructive?.reason,physicalScheduling,true);
   const work=treasuryDemolitionWork(remaining.remainingWork,armRemaining,treasuryReform,p4Reserve);
   if(scheduling)scheduling.p4={rootBefore:remaining.remainingWork,armRemaining,reserve:p4Reserve,allowed:work};
   const stateExpansions=Math.min(remaining.remainingExpansions,LARE_DEMOLITION_LIMITS.stateExpansions-(used?.expansions??0));
   if(work>0&&stateExpansions>0){
    const b=createLareBudget({work,stateExpansions},{parent:root,ceiling:LARE_DEMOLITION_LIMITS});
    const a=await qualifyP7GrandDestructiveMovement(id,b,{destruction:true,unresolved:adaptiveHints});
    if(a.source!==source||a.authority!=='none')throw Error('Grand P4 demolition source mismatch');
    p4Destructive={status:a.status,stage:a.stage,reason:a.reason,road:a.road,eligible:a.eligible,attempts:a.attempts.map(x=>({tier:x.tier,reason:x.reason,stats:x.stats,allocation:x.allocation})),retired:null,stats:b.snapshot()};
    if(a.landVerified){
     if(a.status!=='verified-detached-retirement'||!a.delta||!a.ledger||a.delta.added.length||!a.delta.retired.length||a.delta.retired.some(r=>!['properties','plots','buildings'].includes(r.collection)))throw Error('Unexpected Grand P4 demolition witness');
     const retired={properties:0,plots:0,buildings:0};
     for(const r of a.delta.retired)retired[r.collection]++;
     p4Destructive.retired=retired;
     verified=a;return finish('verified-detached-road-movement',null);
    }
    if(a.status!=='refused'||a.delta!==null||a.ledger!==null)throw Error('Grand unverified P4 demolition result escaped');
   }
  }
  // Do not start a boundary stage with a depleted cumulative budget.
  if(sreDemolition&&(!root.snapshot().remainingWork||!root.snapshot().remainingExpansions))return finish('refused','cumulative-budget-exhausted');
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition,adaptationDemolition,repairWholeRoutes,schema11Screen:schema11Tournament,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification,generatedRedistricting,repeatedAdaptationDemolition,structuralTrialWork,retainedTerminalFrontage,treasuryReform,treasuryEfficiency,landLiberation,landAllocation,wholeLandReuse,coordinatedFailureCensus,roadLiberation,royalReconstruction,regionalLandClearance,regionalRegeneration,experimentalTreasury,profileTreasury,reconstructionFirst,structuralCandidatesOnly,parent:root});
  if(r.source!==source||r.authority!=='none'||r.delta!==null)throw Error('Grand boundary source mismatch');
  boundary={status:r.status,reason:r.reason,...(r.treasuryProfile?{treasuryProfile:r.treasuryProfile}:{}),...(r.virtualPortfolio?{virtualPortfolio:r.virtualPortfolio}:{}),...(roadLiberation?{roadCensus:r.roadCensus??null}:{}),trials:r.trials.map(t=>{
   const complete=t.combinedFrontage?.completeCandidate;
   return {strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason??complete?.reason??null,virtualEdges:t.virtualEdges??null,lineageComputed:!!t.lineage,schema11Preflight:t.schema11Preflight??null,districtPreflight:t.districtPreflight??null,landStatus:complete?.status??null,landBlockers:complete?.blockers??null,firstBlocker:complete?.firstBlocker??null,retirement:t.dependentRetirement?{status:t.dependentRetirement.status,groups:t.dependentRetirement.groups.length,blocked:t.dependentRetirement.blocked.length}:null,adaptationRetry:t.adaptationRetry?{status:t.adaptationRetry.status,groups:t.adaptationRetry.rounds?t.adaptationRetry.rounds.reduce((n,r)=>n+(r.plan?.status==='retirement-verified-on-source'?r.plan.groups.length:0),0):t.adaptationRetry.plan?.groups.length??0,reason:t.adaptationRetry.finalLandReason??t.adaptationRetry.result?.complete?.reason??t.adaptationRetry.reason??null,...(t.adaptationRetry.rounds?{stopReason:t.adaptationRetry.reason,rounds:t.adaptationRetry.rounds.map(r=>({index:r.index,initialReason:r.initialReason,failures:r.failures,planStatus:r.plan?.status??null,groups:r.plan?.groups.map(g=>({propertyId:g.propertyId,refs:g.refs,adaptationFailures:g.adaptationFailures??[]}))??[],retired:r.plan?.retired??[],blocked:r.plan?.blocked??[],result:r.result,stats:r.stats}))}:{})}:null,routeComposition:complete?.routeComposition??null,clearanceMemo:t.clearanceMemo??null,failedMemo:t.failedMemo??null,wholeMemo:t.wholeMemo??null,landProfile:t.landProfile??null,roadDemolition:t.roadDemolition??null,regionalClearance:t.regionalClearance??null,regionalRegeneration:t.regionalRegeneration??null,earlyReconstruction:t.earlyReconstruction??null,firstReconstruction:t.firstReconstruction??null,routeSpatial:t.routeSpatial??[],...(structuralVerification?{stats:t.stats??null,...(t.budgetAllocation?{budgetAllocation:t.budgetAllocation,verificationStart:t.verificationStart??null,verificationEnd:t.verificationEnd??null}:{}),structuralStages:Object.fromEntries(['structuralTransport','structuralBlocks','structuralLand','structuralAssembly','structuralVerification'].map(k=>[k,t[k]?{status:t[k].status,reason:t[k].reason??null}:null]))}:{}),...(schema11Tournament?{schema11Gate:t.schema11Gate??null}:{}),storageGate:complete?.status==='complete-detached-land-witness'?'independent-stored-city-verification-required':null};
  })};
  if(structuralVerification){
   const certified=r.trials.filter(t=>t.structuralVerification?.status==='verified-detached-structural-city');
   if(r.status==='verified-detached-structural-city'){
    if(certified.length!==1||certified[0]!==r.trials.at(-1))throw Error('Grand structural success census mismatch');
    const w=certified[0].structuralVerification,c=w.certificate;
    if(!w.landVerified||w.authority!=='none'||!c||c.kind!=='detached-structural-project'||c.version!==1||c.sourceFingerprint!==source||c.operationFingerprint!==sha(op)||!/^[a-f0-9]{64}$/.test(c.candidateFingerprint)||!Object.isFrozen(c)||c.modified.length!==w.counts.modified||c.added.length!==w.counts.added||c.retired.length!==w.counts.retired)throw Error('Grand structural certificate mismatch');
    verified={certificate:c,counts:w.counts};
    return finish('verified-detached-structural-city',null);
   }
   if(certified.length||r.trials.some(t=>t.structuralVerification?.certificate))throw Error('Unverified structural certificate escaped');
  }
  // A dual-graph land witness is not a persisted city. Existing Schema 11
  // requires physical face edges and rejects terminal frontage. Do not score
  // a boundary arm until operation-bound storage verification is qualified.
  return finish('refused',r.reason??(schema11Tournament&&boundary.trials.some(t=>t.schema11Gate==='virtual-face-edges')?'schema11-virtual-face-edges':boundary.trials.some(t=>t.storageGate)?'stored-city-verification-required':'boundary-land-unverified'));
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('refused','budget-exhausted:'+e.resource);}
}


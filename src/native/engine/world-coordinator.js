import {nwRepairMovedRoadBridges} from './world-water.js';
import {nwBridgeJunctionFollowers} from './world-geometry.js';
import {nwLedgerMeasure,nwLedgerAttempt} from './world-ledger.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import {nwChooseAccessRecovery,nwBuildAccessRecovery,nwVerifyAccessRecovery,nwInventoryAccessRecovery,nwChooseAccessRecoveryCollection,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection,nwComparePreservedAccessRecovery} from './world-access-recovery.js';
import { NwDiagnosticError, nwGetDiagnostic, nwCreateCandidateFailure, nwIsEngineRefusal, nwDiagnosticCodeIs } from './world-diagnostic.js';
// NW-08: finite serial strategy agenda, one shared Review treasury.
import { nwCreateStructureMeter,nwIsProceduralOrigin } from './world-structure.js';
import { nwBuildTranslation,nwMovePoint,nwMovePolicy } from './world-transformation.js';
import { nwBuildGroupTranslation,nwStageGroupAccessRecovery,nwStageGroupRoots } from './world-group-translation.js';
import { nwInventoryGroupTranslation } from './world-group-intent.js';
import { nwVerifyGroupDelta,nwVerifyGroupMovementDelta } from './world-group-delta.js';
import { nwVerifyTranslationDelta,nwVerifyRoadRepairDelta } from './world-transaction-delta.js';
import { nwNormalizeAccess,nwAccessPlans,nwAccessRoutePoints,nwBuildAccess,nwVerifyAccessDelta,nwAccessBetterThanDirect,nwResearchAccessPlanBatches,nwGroupRouteScores,nwGroupRouteImproves,nwGroupMayImprove } from './world-access.js';
import { nwPlanClearance,nwPlanRoadClearance,nwPlanGroupClearance,nwClearStrip,nwBuildClearance,nwVerifyClearanceDelta } from './world-clearance.js';
import { nwValidateRelationships,nwWithResearchRouteBounds,nwWithResearchRelationshipGrid,nwWithResearchLocalCandidate,nwWithResearchTransactionLaw } from './world-relationships.js';
import { nwWithGeometryCandidate,nwWithCoordinatorProof,nwInheritResearchGridSize } from './world-geometry.js';
import {nwBuildStagedCrossroads,nwComposeCrossroadsEffects,nwVerifyComposedCrossroads} from './world-crossroads.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import { nwInheritFacts } from './world-facts.js';
import { nwBuildReconstruction,nwVerifyReconstructionDelta } from './world-reconstruction.js';
import {nwAccessSearchLease} from './world-access-treasury.js';
function nwCoordFail(s,code='INTERNAL_VERIFICATION_DEFECT',evidence={}){throw new NwDiagnosticError(code,('Native coordination: '+s).slice(0,1000),evidence,'coordination');}
function nwCoordEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwCoordSort(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
function nwCoordAccessIntent(i){return nwNormalizeAccess(i);}
function nwCoordClearIntent(i){return {operation:'adaptive-move',targetId:i.targetId,dx:i.dx,dy:i.dy};}
export function nwNormalizeCoordinated(q){
 if(!q||typeof q.targetId!=='string'||typeof q.allowClearance!=='boolean'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwCoordFail('invalid intent','INVALID_INPUT');
 if(q.allowReconstruction!==undefined&&typeof q.allowReconstruction!=='boolean'||q.allowReconstruction&&!q.allowClearance)nwCoordFail('invalid reconstruction permission','INVALID_INPUT');
 if(q.allowAccessLoss!==undefined&&typeof q.allowAccessLoss!=='boolean')nwCoordFail('invalid access loss permission','INVALID_INPUT');
 return Object.freeze({operation:'coordinated-move',targetId:q.targetId,dx:q.dx||0,dy:q.dy||0,allowClearance:q.allowClearance,...(q.allowReconstruction?{allowReconstruction:true}:{}),...(q.allowAccessLoss?{allowAccessLoss:true}:{})});
}
function nwCoordSearchMeter(root){return nwAccessSearchLease(root);}
function nwCoordCombinedPlan(base,i,route,m){
 if(!i.allowClearance)nwCoordFail('clearance not authorized','CONSENT_REQUIRED');
 const points=nwAccessRoutePoints(base,nwCoordAccessIntent(i),route,m,true),clearance=nwPlanClearance(base,nwCoordClearIntent(i),m,points);
 if(!clearance.roots.length)nwCoordFail('combined plan has no obstruction','CANDIDATE_UNAVAILABLE');
 return {strategy:'combined',route,clearance};
}
function nwCoordBuildCombined(base,i,plan,m){
 const expected=nwCoordCombinedPlan(base,i,plan.route,m);
 if(!nwCoordEq(expected,plan,m))nwCoordFail('combined plan differs');
 const stripped=nwClearStrip(base,plan.clearance,m);
 const r=nwBuildAccess(stripped,nwCoordAccessIntent(i),plan.route,m,true);
 return {...r,intent:i,effects:nwCoordSort([...plan.clearance.effects,...r.effects])};
}
function nwCoordRoadClearBuild(base,i,plan,m){
 const expected=nwPlanRoadClearance(base,i,m);
 if(!nwCoordEq(expected,plan.clearance,m))nwCoordFail('road clearance plan differs');
 const stripped=nwClearStrip(base,expected,m);
 const alternate=plan.reassignments===null?null:{reassignments:plan.reassignments};
 const r=nwBuildTranslation(stripped,i,m,true,alternate,true);
 return {...r,intent:i,effects:nwCoordSort([...expected.effects,...r.effects])};
}
function nwCoordRoadClearVerify(base,after,i,plan,reported,m){
 const expected=nwPlanRoadClearance(base,i,m);
 if(!nwCoordEq(expected,plan.clearance,m))nwCoordFail('road clearance plan differs');
 const removed=new Set(expected.effects.map(e=>e.id)),actualRemoved=[],afterIds=new Set();
 for(const e of [...after.world.entities,...after.world.relations]){m.spend();if(afterIds.has(e.id))nwCoordFail('duplicate road clearance record');afterIds.add(e.id);}
 for(const e of [...base.world.entities,...base.world.relations]){m.spend();if(!afterIds.has(e.id))actualRemoved.push(e.id);}
 if(!nwCoordEq(actualRemoved.sort(),[...removed].sort(),m))nwCoordFail('road clearance retirement inventory differs');
 const stripped=nwClearStrip(base,expected,m),movement=reported.filter(e=>!removed.has(e.id));
 const actual=nwVerifyRoadRepairDelta(stripped,after,i,movement,m,plan.reassignments,true);
 if(!nwCoordEq(nwCoordSort([...expected.effects,...actual]),reported,m))nwCoordFail('road clearance effect inventory differs');
 return reported;
}
function nwCoordReconstructionBuild(base,i,plan,m){
 if(i.allowReconstruction!==true||!i.allowClearance||plan.movement?.strategy!=='road-clearance'||!plan.movement.clearance.roots.includes(plan.rootId))nwCoordFail('reconstruction not authorized','CONSENT_REQUIRED');
 const cleared=nwCoordRoadClearBuild(base,i,plan.movement,m),r=nwBuildReconstruction(base,cleared.project,plan.rootId,m);
 return {...r,intent:i,effects:nwCoordSort([...cleared.effects,...r.effects])};
}
function nwCoordRecoveryRoot(i){return (base,m)=>nwBuildTranslation(base,i,m);}
function nwCoordStageAccessRecovery(i){return (base,m)=>{
 const target=base.world.entities.find(e=>{m.spend();return e.id===i.targetId;});
 if(!target||!['building','road','junction'].includes(target.kind))nwCoordFail('unsupported lifecycle movement root','UNSUPPORTED_CAPABILITY');
 const junctions=new Set(target.kind==='road'?[target.payload.startId,target.payload.endId]:target.kind==='junction'?[target.id]:[]);
 const followers=nwBridgeJunctionFollowers(base.world,junctions,new Set([target.id]),m);for(const f of followers){m.spend();junctions.add(f.junctionId);}
 const move=p=>{m.spend();return nwMovePoint(p,i.dx,i.dy);};
 return {...base,world:{...base.world,entities:base.world.entities.map(e=>{
  m.spend();const g=e.geometry;
  if(junctions.has(e.id))return {...e,geometry:{...g,position:move(g.position)}};
  if(e.id!==target.id)return e;
  if(e.kind==='building')return {...e,geometry:{...g,transform:move(g.transform)}};
  if(e.kind==='road'&&g.interior.length)return {...e,geometry:{...g,interior:g.interior.map(move)}};
  return e;
 })}};
};}
function nwCoordVerifyRecoveryRoot(i){return (base,after,effects,m)=>{
 const old=base.world.entities.find(e=>{m.spend();return e.id===i.targetId;}),next=after.world.entities.find(e=>{m.spend();return e.id===i.targetId;});
 if(!old||!next||!['building','road','junction'].includes(old.kind))nwCoordFail('unsupported access recovery root');
 if(old.kind==='building'){
  const g=old.geometry,t=g.transform,expected={...old,geometry:{...g,transform:{...t,x:t.x+i.dx||0,y:t.y+i.dy||0}}};
  if(!nwCoordEq(expected,next,m))nwCoordFail('access recovery root displacement differs');
 }
 // The network verifier already derives exact endpoint, incident road
 // and interior geometry. Recheck actual effect authority on the detached
 // root snapshot; original retired-edge authority was checked separately.
 const actual=nwVerifyTranslationDelta(base,after,i,effects,m);
 nwMovePolicy(base.world,actual,i.targetId,m);nwValidateRelationships(after,m);
 return actual;
};}
// Strict network roots only. Reuse the qualified staged translation
// closure and original-world policy before composing any topology.
function nwCoordForgeRoot(base,i,m){
 const intent=nwNormalizeCoordinated(i);
 if(intent.allowAccessLoss===true)nwCoordFail('permissive crossroads not yet supported','CANDIDATE_UNSUPPORTED');
 const target=base.world.entities.find(e=>{m.spend();return e.id===intent.targetId;});
 if(!target||!['road','junction'].includes(target.kind))nwCoordFail('crossroads requires network root','CANDIDATE_UNSUPPORTED');
 const moved=new Set(target.kind==='road'?[target.payload.startId,target.payload.endId]:[target.id]),effects=[];let waters=false;
 const followers=nwBridgeJunctionFollowers(base.world,moved,new Set([target.id]),m),followerRoads=new Set(followers.map(f=>f.roadId));for(const f of followers){m.spend();moved.add(f.junctionId);}
 for(const e of base.world.entities){
  m.spend();if(e.kind==='bridgeSpan'||e.kind==='waterBody')waters=true;
  if(moved.has(e.id))effects.push({id:e.id,kind:'junction',action:'translate'});
  else if(e.kind==='road'&&(moved.has(e.payload.startId)||moved.has(e.payload.endId)))effects.push({id:e.id,kind:'road',action:e.id===target.id||followerRoads.has(e.id)?'translate':'reshape'});
 }
 effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const raw=nwCoordStageAccessRecovery(intent)(base,m),c=waters?nwRepairMovedRoadBridges(base,raw,m,intent):{project:raw,effects:[]},staged=c.project;effects.push(...c.effects);effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 nwVerifyTranslationDelta(base,staged,intent,effects,m);
 // Retirement guards were checked on the original world by bridge completion.
 nwMovePolicy(staged.world,effects.filter(e=>{m.spend();return e.action!=='retire';}),intent.targetId,m);
 return {intent,staged,effects:effects.map(e=>{m.spend();return {...e,actor:e.id===target.id?'manual':'automated'};})};
}
function nwCoordGroupForge(base,intent,m){
 if(intent.allowAccessLoss===true)nwCoordFail('permissive group crossroads not yet supported','CANDIDATE_UNSUPPORTED');
 const s=nwStageGroupRoots(base,intent,m);
 for(const id of s.intent.targetIds){m.spend();if(!['road','junction'].includes(s.old.get(id)?.kind))nwCoordFail('crossroads requires network-only group','CANDIDATE_UNSUPPORTED');}
 const authority=nwCreateAuthority(base.world,m),list=s.inventory.mandatoryEffects;
 for(const f of s.inventory.stubFollowers)for(const id of [f.roadId,f.junctionId]){m.spend();nwRequireAuthority(authority,{id,actor:'automated',action:'translate'},{defaultAllowed:true,guard:true});}
 for(const id of s.intent.targetIds){m.spend();const e=s.old.get(id);if(e.kind==='road'&&e.geometry.interior.length)nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'},{defaultAllowed:true});}
 for(const e of list){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 for(const e of s.inventory.relationGuards){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true,guard:true});}
 const raw={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return s.after.get(e.id);})}},c=s.hasBridges?nwRepairMovedRoadBridges(base,raw,m,intent):{project:raw,effects:[]},staged=c.project,rootEffects=[...list,...c.effects.map(e=>({...e,actor:'automated'}))];
 const out=nwBuildStagedCrossroads(base,staged,m);
 return {...out,intent:s.intent,effects:nwComposeCrossroadsEffects(rootEffects,out.effects,m)};
}
export function nwBuildCoordinated(base,i,plan,m=nwCreateStructureMeter()){
 if(plan.strategy==='dynamic-crossroads'){
  if(!nwCoordEq(plan,{strategy:'dynamic-crossroads'},m))nwCoordFail('invalid crossroads plan');
  const root=nwCoordForgeRoot(base,i,m),out=nwBuildStagedCrossroads(base,root.staged,m);
  return {...out,intent:root.intent,effects:nwComposeCrossroadsEffects(root.effects,out.effects,m)};
 }
 let r;
 if(plan.strategy==='access-lifecycle-collection'){
  if(i.allowAccessLoss!==true)nwCoordFail('access lifecycle not authorized','CONSENT_REQUIRED');
  r=nwBuildAccessRecoveryCollection(base,nwCoordStageAccessRecovery(i),nwCoordRecoveryRoot(i),plan,m,true);return {...r,intent:i};
 }
 if(plan.strategy==='access-lifecycle'){
  if(i.allowAccessLoss!==true)nwCoordFail('access lifecycle not authorized','CONSENT_REQUIRED');
  r=nwBuildAccessRecovery(base,i.targetId,plan,nwCoordRecoveryRoot(i),m);return {...r,intent:i};
 }
 if(plan.strategy==='direct')r=nwBuildTranslation(base,i,m);
 else if(plan.strategy==='road-access')r=nwBuildTranslation(base,i,m,true);
 else if(plan.strategy==='road-reassign')r=nwBuildTranslation(base,i,m,true,{reassignments:plan.reassignments});
 else if(plan.strategy==='road-clearance')return nwCoordRoadClearBuild(base,i,plan,m);
 else if(plan.strategy==='road-reconstruction')return nwCoordReconstructionBuild(base,i,plan,m);
 else if(plan.strategy==='access')r=nwBuildAccess(base,nwCoordAccessIntent(i),plan.route,m);
 else if(plan.strategy==='clearance'&&i.allowClearance)r=nwBuildClearance(base,nwCoordClearIntent(i),plan.clearance,m);
 else if(plan.strategy==='combined'&&i.allowClearance)return nwCoordBuildCombined(base,i,plan,m);
 else nwCoordFail('strategy not admitted');
 return {...r,intent:i};
}
export function nwVerifyCoordinatedDelta(base,after,i,plan,reported,m=nwCreateStructureMeter()){
 if(plan.strategy==='dynamic-crossroads'){
  if(!nwCoordEq(plan,{strategy:'dynamic-crossroads'},m))nwCoordFail('invalid crossroads plan');
  const root=nwCoordForgeRoot(base,i,m);
  return nwVerifyComposedCrossroads(base,root.staged,after,root.effects,reported,m);
 }
 if(plan.strategy==='access-lifecycle-collection'){
  if(i.allowAccessLoss!==true)nwCoordFail('access lifecycle not authorized','CONSENT_REQUIRED');
  return nwVerifyAccessRecoveryCollection(base,after,nwCoordStageAccessRecovery(i),nwCoordRecoveryRoot(i),nwCoordVerifyRecoveryRoot(i),plan,reported,m,true);
 }
 if(plan.strategy==='access-lifecycle'){
  if(i.allowAccessLoss!==true)nwCoordFail('access lifecycle not authorized','CONSENT_REQUIRED');
  return nwVerifyAccessRecovery(base,after,i.targetId,plan,reported,nwCoordRecoveryRoot(i),nwCoordVerifyRecoveryRoot(i),m);
 }
 if(plan.strategy==='direct')return nwVerifyTranslationDelta(base,after,i,reported,m);
 if(plan.strategy==='road-access')return nwVerifyRoadRepairDelta(base,after,i,reported,m);
 if(plan.strategy==='road-reassign')return nwVerifyRoadRepairDelta(base,after,i,reported,m,plan.reassignments);
 if(plan.strategy==='road-clearance')return nwCoordRoadClearVerify(base,after,i,plan,reported,m);
 if(plan.strategy==='road-reconstruction'){
  if(i.allowReconstruction!==true||!i.allowClearance||plan.movement?.strategy!=='road-clearance'||!plan.movement.clearance.roots.includes(plan.rootId))nwCoordFail('reconstruction not authorized','CONSENT_REQUIRED');
  const created=reported.filter(e=>e.action==='create'),movement=reported.filter(e=>e.action!=='create');
  const cleared=nwVerifyReconstructionDelta(base,after,plan.rootId,created,m);
  nwCoordRoadClearVerify(base,cleared,i,plan.movement,movement,m);
  if(!nwCoordEq(nwCoordSort([...movement,...created]),reported,m))nwCoordFail('reconstruction effect inventory differs');
  return reported;
 }
 if(plan.strategy==='access')return nwVerifyAccessDelta(base,after,nwCoordAccessIntent(i),plan.route,reported,m);
 if(!i.allowClearance)nwCoordFail('clearance not authorized','CONSENT_REQUIRED');
 if(plan.strategy==='clearance')return nwVerifyClearanceDelta(base,after,nwCoordClearIntent(i),plan.clearance,reported,m);
 if(plan.strategy!=='combined')nwCoordFail('strategy not admitted');
 // Re-derive exact obstructions from the actual reviewed route, not the
 // failed diagonal route. Recheck original-world authority before stripping.
 const expected=nwCoordCombinedPlan(base,i,plan.route,m);
 if(!nwCoordEq(expected,plan,m))nwCoordFail('combined plan differs');
 const removed=new Set(expected.clearance.effects.map(e=>e.id)),actualIds=new Set();
 for(const e of [...after.world.entities,...after.world.relations]){m.spend();if(actualIds.has(e.id)||removed.has(e.id))nwCoordFail('retirement inventory differs');actualIds.add(e.id);}
 for(const e of [...base.world.entities,...base.world.relations]){m.spend();if(!removed.has(e.id)&&!actualIds.has(e.id))nwCoordFail('unrelated record retired');}
 const stripped=nwClearStrip(base,expected.clearance,m),movement=reported.filter(e=>!removed.has(e.id));
 const actual=nwVerifyAccessDelta(stripped,after,nwCoordAccessIntent(i),plan.route,movement,m,true);
 if(!nwCoordEq(nwCoordSort([...expected.clearance.effects,...actual]),reported,m))nwCoordFail('combined effect inventory differs');
 nwValidateRelationships(after,m);
 return reported;
}
export function nwChooseCoordinated(base,i,root=nwCreateStructureMeter(2000000),researchMovementBounds=false,researchMovementGrid=false,researchMovementDiscovery=null,researchMovementPreflight=false,localCandidate=null,researchMovementAgenda=false){
 const m=nwInheritResearchGridSize(root,nwCoordSearchMeter(root)),attempts=[],target=base.world.entities.find(e=>{m.spend();return e.id===i.targetId;});
 if(!target)nwCoordFail('unknown target','INVALID_INPUT');
 // Narrow, independent scopes on the actual child lease. Neither candidate
 // construction nor its verifier may reuse a grid or validation receipt.
 const gridEligible=researchMovementGrid&&target.kind==='building'&&target.payload.functionalClass==='access-required'&&!i.allowAccessLoss&&!i.allowClearance&&!i.allowReconstruction;
 const areaGrid=researchMovementGrid&&['parcel','region','settlement','road','junction'].includes(target.kind);
 const candidateGrid=(label,run)=>(gridEligible&&['direct','access'].includes(label)||areaGrid&&label==='direct')?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,run)):run();
 if(i.allowAccessLoss&&!['building','road','junction'].includes(target.kind))nwCoordFail('permissive access requires a building or network root','UNSUPPORTED_CAPABILITY');
 function attempt(label,build){
  const before=m.snapshot().spent;
  try{
   m.spend();const construct=()=>candidateGrid(label,build);
   const {plan,proposal}=nwLedgerMeasure(m,'coordinator-candidate',()=>nwWithGeometryCandidate(root,m,()=>localCandidate&&gridEligible&&['direct','access'].includes(label)?nwWithResearchLocalCandidate(m,localCandidate.district,localCandidate.stats,construct):construct()));
   // Only complete verified candidates qualify. Failure of an independent
   // delta assertion is a defect, not a reason to try a different engine.
   try{
    const verify=()=>candidateGrid(label,()=>nwVerifyCoordinatedDelta(base,proposal.project,i,plan,proposal.effects,m));
    nwLedgerMeasure(m,'coordinator-proof',()=>nwWithCoordinatorProof(root,m,!i.allowAccessLoss&&!i.allowClearance&&!i.allowReconstruction&&['direct','access'].includes(plan.strategy),()=>localCandidate?.proof&&gridEligible&&['direct','access'].includes(plan.strategy)?nwWithResearchLocalCandidate(m,localCandidate.proof,localCandidate.proofStats,verify):verify()));
   }
   catch(e){if(nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;nwCoordFail('independent verification failed: '+String(e?.message??e));}
   attempts.push(nwLedgerAttempt({strategy:label,result:'verified',work:m.snapshot().spent-before}));
   return {plan,proposal,attempts};
  }catch(e){
   if(!nwIsEngineRefusal(e,'move','geometry','relationships','structure','authority','access','clearance','coordination','access-service','access-recovery','crossroads'))throw e;
   if(label==='access-lifecycle-collection'&&nwDiagnosticCodeIs(e,'AUTHORITY_RESTRICTION'))throw e;
   attempts.push(nwLedgerAttempt({strategy:label,result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));
   return null;
  }
 }
 // Keep the verified open-space result. Optional reconstruction has a
 // non-renewable sub-cap of the same search treasury, not a fresh allowance.
 function finishRoadClear(winner){
  if(!i.allowReconstruction)return winner;
  const before=m.snapshot().spent,cap=Math.min(200000,m.snapshot().remaining);
  let spent=0;
  const optional=nwInheritFacts(m,Object.freeze({spend(n=1){if(n>cap-spent)nwCoordFail('optional reconstruction cap exhausted','OPTIONAL_RECONSTRUCTION_CAP',{work:{spent,budget:cap}});m.spend(n);spent+=n;},snapshot(){return {spent,remaining:cap-spent};}}));
  const plan={strategy:'road-reconstruction',movement:winner.plan,rootId:winner.plan.clearance.roots[0]};
  let proposal;
  try{
   const r=nwBuildReconstruction(base,winner.proposal.project,plan.rootId,optional);
   proposal={...r,intent:i,effects:nwCoordSort([...winner.proposal.effects,...r.effects])};
  }catch(e){
   if(!nwDiagnosticCodeIs(e,'OPTIONAL_RECONSTRUCTION_CAP')&&!nwIsEngineRefusal(e,'reconstruction','geometry','relationships','structure','authority','coordination'))throw e;
   attempts.push(nwLedgerAttempt({strategy:plan.strategy,result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));
   return winner;
  }
  try{nwLedgerMeasure(optional,'coordinator-proof',()=>nwVerifyCoordinatedDelta(base,proposal.project,i,plan,proposal.effects,optional));}
  catch(e){
   if(nwDiagnosticCodeIs(e,'OPTIONAL_RECONSTRUCTION_CAP')){
    attempts.push(nwLedgerAttempt({strategy:plan.strategy,result:'refused',work:m.snapshot().spent-before,reason:e.message,diagnostic:nwGetDiagnostic(e)}));return winner;
   }
   if(nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;
   nwCoordFail('independent verification failed: '+String(e?.message??e));
  }
  attempts.push(nwLedgerAttempt({strategy:plan.strategy,result:'verified',work:m.snapshot().spent-before}));
  return {plan,proposal,attempts};
 }
 function finishPreserved(winner){
  if(!i.allowAccessLoss||target.kind==='building'&&target.payload.functionalClass!=='access-required')return winner;
  const start=m.snapshot().spent,comparison=nwComparePreservedAccessRecovery(base,winner,nwCoordStageAccessRecovery(i),nwCoordRecoveryRoot(i),nwCoordVerifyRecoveryRoot(i),m);
  if(comparison.winner===winner){
   attempts.at(-1).work+=m.snapshot().spent-start;return winner;
  }
  attempts.push(nwLedgerAttempt({strategy:'access-lifecycle-collection',result:'verified',work:m.snapshot().spent-start}));
  return {...comparison.winner,proposal:{...comparison.winner.proposal,intent:i},attempts};
 }
 const run=plan=>({plan,proposal:nwBuildCoordinated(base,i,plan,m)});
 let winner=attempt('direct',()=>gridEligible&&researchMovementPreflight?{plan:{strategy:'direct'},proposal:{...nwBuildTranslation(base,i,m,false,null,false,true),intent:i}}:run({strategy:'direct'}));
 const directWinner=winner;
 const accessConsumer=target.kind==='building'&&target.payload.functionalClass==='access-required';
 if(winner&&!accessConsumer)return i.allowAccessLoss&&['road','junction'].includes(target.kind)?finishPreserved(winner):winner;
 if(['road','junction'].includes(target.kind)){
  const directCode=attempts[0]?.diagnostic?.code;
  // A geometric refusal may expose a crossing immediately. Access-only
  // refusals must first try the existing preservation strategies: most
  // never require topology, so do not spend a survey or change the agenda.
  if(!i.allowAccessLoss&&directCode==='GEOMETRIC_CONFLICT'){
   winner=attempt('dynamic-crossroads',()=>run({strategy:'dynamic-crossroads'}));if(winner)return winner;
  }
  winner=attempt('road-access',()=>run({strategy:'road-access'}));if(winner)return finishPreserved(winner);
  winner=attempt('road-reassign',()=>{
   const proposal=nwBuildTranslation(base,i,m,true,{discover:true});
   return {plan:{strategy:'road-reassign',reassignments:proposal.reassignments},proposal:{...proposal,intent:i}};
  });if(winner)return finishPreserved(winner);
  if(!i.allowAccessLoss&&['RELATIONSHIP_CONFLICT','MOVE_STATION_CONFLICT'].includes(directCode)&&!attempts.some(a=>a.diagnostic?.code==='AUTHORITY_RESTRICTION')){
   winner=attempt('dynamic-crossroads',()=>run({strategy:'dynamic-crossroads'}));if(winner)return winner;
  }
  if(i.allowAccessLoss&&!attempts.some(a=>a.diagnostic?.code==='AUTHORITY_RESTRICTION')){
   winner=attempt('access-lifecycle-collection',()=>{
    const result=nwChooseAccessRecoveryCollection(base,nwCoordStageAccessRecovery(i),nwCoordRecoveryRoot(i),m,true);
    return {...result,proposal:{...result.proposal,intent:i}};
   });if(winner)return winner;
  }
  if(i.allowClearance){
   winner=attempt('road-clearance',()=>{
    const clearance=nwPlanRoadClearance(base,i,m);
    return run({strategy:'road-clearance',clearance,reassignments:null});
   });if(winner)return finishRoadClear(winner);
   winner=attempt('road-clearance-reassign',()=>{
    const clearance=nwPlanRoadClearance(base,i,m),stripped=nwClearStrip(base,clearance,m);
    const r=nwBuildTranslation(stripped,i,m,true,{discover:true},true);
    return {plan:{strategy:'road-clearance',clearance,reassignments:r.reassignments},proposal:{...r,intent:i,effects:nwCoordSort([...clearance.effects,...r.effects])}};
   });if(winner)return finishRoadClear(winner);
  }
  throw nwCreateCandidateFailure(('Native coordination: '+'no verified coordinated movement: '+attempts.map(a=>a.strategy+' '+a.reason).join('; ').slice(0,600)).slice(0,1000),attempts.map(a=>a.diagnostic));
 }
 if(target.kind!=='building')throw nwCreateCandidateFailure(('Native coordination: '+'no verified supported movement: '+attempts.at(-1).reason).slice(0,1000),attempts.map(a=>a.diagnostic));
 // Opt-in strict building agenda. Each batch is closed before candidate
 // construction/proof, so route inventories never cross those phases.
 if(researchMovementAgenda&&gridEligible){
  let agenda=null,started=false;
  while(true){
   let batch;const before=m.snapshot().spent;
   try{
    if(!started){agenda=nwResearchAccessPlanBatches(base,nwCoordAccessIntent(i),m,researchMovementDiscovery,directWinner?.proposal.project??null);started=true;}
    const discover=()=>agenda.next();
    batch=researchMovementBounds?nwWithResearchRouteBounds(m,discover):discover();
   }catch(e){
    if(!nwIsEngineRefusal(e,'access'))throw e;
    attempts.push(nwLedgerAttempt({strategy:'access',result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));break;
   }
   if(batch===null)break;
   if(directWinner){
    try{batch=nwAccessBetterThanDirect(base,nwCoordAccessIntent(i),directWinner.proposal.project,batch,m);}
    catch(e){if(!nwIsEngineRefusal(e,'access'))throw e;return finishPreserved(directWinner);}
   }
   for(const route of batch){winner=attempt('access',()=>run({strategy:'access',route}));if(winner)return finishPreserved(winner);}
  }
  if(directWinner)return finishPreserved(directWinner);
  throw nwCreateCandidateFailure(('Native coordination: '+'no verified coordinated movement: '+attempts.map(a=>a.strategy+' '+(a.reason||a.result)).join('; ').slice(0,600)).slice(0,1000),attempts.map(a=>a.diagnostic));
 }
 let routes=[];
 if(target.payload.functionalClass==='access-required'){
  const before=m.snapshot().spent;
  try{
   // Scope the existing conservative obstruction filter to discovery on
   // the actual non-renewable search lease. Do not alter provider order,
   // candidate cap, clearance discovery, reconstruction or proof.
   const discover=()=>nwAccessPlans(base,nwCoordAccessIntent(i),m,false,gridEligible?researchMovementDiscovery:null);
   routes=researchMovementBounds&&!i.allowAccessLoss&&!i.allowClearance&&!i.allowReconstruction?nwWithResearchRouteBounds(m,discover):discover();
   if(!routes.length&&!directWinner)throw new NwDiagnosticError('CANDIDATE_UNAVAILABLE','Native access repair: no eligible locally validated road station',{},'access');
  }catch(e){if(!nwIsEngineRefusal(e,'access'))throw e;attempts.push(nwLedgerAttempt({strategy:'access',result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));}
  if(directWinner){
   let better;
   try{better=nwAccessBetterThanDirect(base,nwCoordAccessIntent(i),directWinner.proposal.project,routes,m);}catch(e){if(!nwIsEngineRefusal(e,'access'))throw e;return finishPreserved(directWinner);}
   for(const route of better){winner=attempt('access',()=>run({strategy:'access',route}));if(winner)return finishPreserved(winner);}
   return finishPreserved(directWinner);
  }
  for(const route of routes){winner=attempt('access',()=>run({strategy:'access',route}));if(winner)return finishPreserved(winner);}
 }
 if(target.kind==='building'&&i.allowAccessLoss&&!attempts.some(a=>a.diagnostic?.code==='AUTHORITY_RESTRICTION')){
  winner=attempt('access-lifecycle',()=>{
   const stage=nwCoordStageAccessRecovery(i),inventory=nwInventoryAccessRecovery(base,stage(base,m),m);
   // Keep the qualified single-consumer plan vocabulary for existing mods;
   // actual multiple/indirect consumers use the same collection runner.
   const result=inventory.length===1&&inventory[0].targetId===i.targetId
    ?nwChooseAccessRecovery(base,i.targetId,nwCoordRecoveryRoot(i),m)
    :nwChooseAccessRecoveryCollection(base,stage,nwCoordRecoveryRoot(i),m,true);
   return {...result,proposal:{...result.proposal,intent:i}};
  });if(winner)return winner;
 }
 if(i.allowClearance){
  // Prefer preservation. Compare no further alternatives after a complete
  // feasible result; no claim of globally minimal demolition.
  winner=attempt('clearance',()=>{const clearance=nwPlanClearance(base,nwCoordClearIntent(i),m);if(!clearance.roots.length)nwCoordFail('no direct obstruction to retire','CANDIDATE_UNAVAILABLE');return run({strategy:'clearance',clearance});});
  if(winner)return winner;
  if(accessConsumer){
   // Only the explicitly authorized destructive fallback needs raw blocked
   // stations. Keep its discovery and cold replay on the same old contract.
   const before=m.snapshot().spent;
   try{routes=nwAccessPlans(base,nwCoordAccessIntent(i),m,true);}
   catch(e){if(!nwIsEngineRefusal(e,'access'))throw e;routes=[];attempts.push(nwLedgerAttempt({strategy:'clearance-route-discovery',result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));}
  }
  for(const route of routes){winner=attempt('combined',()=>run(nwCoordCombinedPlan(base,i,route,m)));if(winner)return winner;}
 }
 throw nwCreateCandidateFailure(('Native coordination: '+'no verified coordinated movement: '+attempts.map(a=>a.strategy+' '+(a.reason||a.result)).join('; ').slice(0,600)).slice(0,1000),attempts.map(a=>a.diagnostic));
}

// B2b: compare only affected, non-rigid access routes. Use represented
// geometry, not strategy labels or approximate plan lengths. Pareto admission
// prevents a group edit from improving one route by degrading another.
function nwGroupRouteComparison(base,intent,m){
 const inventory=nwInventoryGroupTranslation(base,intent,m),paths=new Map(),old=new Map();
 for(const e of base.world.entities){m.spend();old.set(e.id,e);}
 for(const dep of inventory.affectedAccessPaths){
  m.spend();const b=dep.entrances[0],t=dep.terminals[0];
  if(b?.moves&&t?.roadMotion==='rigid')continue;
  if(!b?.moves&&(!t||t.roadMotion==='stationary'))continue;
  const path=old.get(dep.id);
  // The repair agenda cannot admit a partial unsupported route set.
  if(dep.entrances.length!==1||dep.terminals.length!==1||!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||old.get(t.roadId)?.payload.rights!=='public')return null;
  paths.set(dep.id,{connectionId:t.id,originalId:t.roadId,entranceEnd:b.end});
 }
 if(!paths.size)return null;
 return paths;
}
// RE-7D: detached group candidate agenda, same search lease and reserve.
// RE-7E2 admits only independently verified candidates; host remains detached.
export function nwChooseGroupCandidate(base,intent,root=nwCreateStructureMeter(2000000),allowClearance=false,directOnly=false){
 if(typeof allowClearance!=='boolean')nwCoordFail('invalid group clearance permission','INVALID_INPUT');
 if(typeof directOnly!=='boolean'||directOnly&&(allowClearance||intent.allowAccessLoss===true))nwCoordFail('invalid direct-only group permission','INVALID_INPUT');
 if(intent.allowAccessLoss!==undefined&&typeof intent.allowAccessLoss!=='boolean')nwCoordFail('invalid access loss permission','INVALID_INPUT');
 const m=nwCoordSearchMeter(root),groupLaw=run=>nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,run)),attempts=[],strategies=directOnly?['direct']:['direct','same-provider','alternate-provider'];
 function attempt(label,build,optional=false){
  const before=m.snapshot().spent;
  try{
   return nwWithResearchTransactionLaw(m,()=>{m.spend();return nwLedgerMeasure(m,'coordinator-candidate',()=>nwWithGeometryCandidate(root,m,()=>groupLaw(build)));},({plan,proposal})=>{
   try{nwLedgerMeasure(m,'coordinator-proof',()=>nwWithCoordinatorProof(root,m,!intent.allowAccessLoss&&!allowClearance&&['direct','same-provider','alternate-provider'].includes(plan.strategy),()=>groupLaw(()=>nwVerifyGroupDelta(base,proposal.project,intent,plan,proposal.effects,m,allowClearance))));}
   catch(e){if(nwDiagnosticCodeIs(e,'RESOURCE_EXHAUSTED'))throw e;nwCoordFail('independent group verification failed: '+String(e?.message??e));}
   // Retain the detached candidate result vocabulary for existing callers;
   // admission now requires independent verification, not merely geometry.
   attempts.push(nwLedgerAttempt({strategy:label,result:'candidate',work:m.snapshot().spent-before}));
   return {plan,proposal,attempts};
   },{captured:0,reused:0,fallbacks:0,immutableWork:0});
  }catch(e){
   // Optional improvements cannot force a valid incumbent to fail on a
   // denied additional write. Required strategies preserve authority errors.
   // Never swallow structural, programming, verification or budget faults.
   if(!nwIsEngineRefusal(e,'move','group','geometry','relationships','access','clearance','access-service','access-recovery','crossroads','coordination')&&!(optional&&nwIsEngineRefusal(e,'authority')))throw e;
   if(label==='access-lifecycle-collection'&&nwDiagnosticCodeIs(e,'AUTHORITY_RESTRICTION'))throw e;
   attempts.push(nwLedgerAttempt({strategy:label,result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));
   return null;
  }
 }
 // Attribute bounded comparison work to the most recent attempted
 // strategy, preserving the public attempt schema and exact work totals.
 function comparison(fn){
  const before=m.snapshot().spent,result=fn();
  attempts.at(-1).work+=m.snapshot().spent-before;
  return result;
 }
 function finishPreserved(winner){
  if(!intent.allowAccessLoss||directOnly)return winner;
  const start=m.snapshot().spent;
  // All supported group root families now share the recovery inventory.
  const stage=(p,m)=>nwStageGroupAccessRecovery(p,intent,m),build=(p,m)=>nwBuildGroupTranslation(p,intent,m),verify=(p,a,e,m)=>nwVerifyGroupMovementDelta(p,a,intent,{strategy:'direct'},e,m);
  const compared=nwComparePreservedAccessRecovery(base,winner,stage,build,verify,m);
  if(compared.winner===winner){attempts.at(-1).work+=m.snapshot().spent-start;return winner;}
  attempts.push(nwLedgerAttempt({strategy:'access-lifecycle-collection',result:'candidate',work:m.snapshot().spent-start}));
  return {...compared.winner,attempts};
 }
 // Root-family eligibility is charged to the preceding attempt, not
 // recorded as a failed topology candidate. Never enter the Forge for
 // mixed groups, direct-only movement or permissive access.
 function tryCrossroads(){
  if(directOnly||intent.allowAccessLoss||attempts.some(a=>a.diagnostic?.code==='AUTHORITY_RESTRICTION'))return null;
  const networkOnly=comparison(()=>{
   const ids=new Set(intent.targetIds);let matched=0;
   for(const e of base.world.entities){
    m.spend();if(!ids.has(e.id))continue;
    if(!['road','junction'].includes(e.kind))return false;matched++;
   }
   return matched===ids.size;
  });
  if(!networkOnly)return null;
  return attempt('dynamic-crossroads',()=>({plan:{strategy:'dynamic-crossroads'},proposal:nwCoordGroupForge(base,intent,m)}));
 }
 let incumbent=null,paths=null,scores=null;
 for(const strategy of strategies){
  if(incumbent&&!comparison(()=>nwGroupMayImprove(scores,strategy,m)))continue;
  const winner=attempt(strategy,()=>{
   // A first successful alternate-provider group can contain both forced
   // repairs and still-valid but distant original providers. Optimize
   // every eligible route on stationary roads in that same bounded pass.
   // Keep moving-network recovery and explicit direct-only behavior intact.
   const preferBetter=!!incumbent||strategy==='alternate-provider'&&nwInventoryGroupTranslation(base,intent,m).movedJunctionIds.length===0;
   const proposal=nwBuildGroupTranslation(base,intent,m,strategy,base,null,preferBetter);
   return {plan:{strategy,...(strategy==='alternate-provider'?{reassignments:proposal.reassignments}:{})},proposal};
  },!!incumbent);
  if(!winner){
   if(strategy==='direct'&&attempts[0]?.diagnostic?.code==='GEOMETRIC_CONFLICT'){
    const crossing=tryCrossroads();if(crossing)return crossing;
   }
   continue;
  }
  if(!incumbent){
   incumbent=winner;
   if(directOnly)return winner;
   if(strategy==='alternate-provider')return finishPreserved(winner);
   paths=comparison(()=>nwGroupRouteComparison(base,intent,m));
   if(!paths)return finishPreserved(winner);
   scores=comparison(()=>nwGroupRouteScores(paths,winner.proposal.project,m));
  }else{
   const next=comparison(()=>nwGroupRouteScores(paths,winner.proposal.project,m));
   if(comparison(()=>nwGroupRouteImproves(scores.scores,next.scores,m))){incumbent=winner;scores=next;}
  }
 }
 if(incumbent)return finishPreserved(incumbent);
 // Station/relationship failures can mask an intersection. Only after
 // normal nondestructive access candidates fail, try the topology seam.
 if(['RELATIONSHIP_CONFLICT','MOVE_STATION_CONFLICT'].includes(attempts[0]?.diagnostic?.code)){
  const crossing=tryCrossroads();if(crossing)return crossing;
 }
 if(intent.allowAccessLoss===true&&!directOnly){
  const winner=attempt('access-lifecycle-collection',()=>nwChooseAccessRecoveryCollection(base,(p,m)=>nwStageGroupAccessRecovery(p,intent,m),(p,m)=>nwBuildGroupTranslation(p,intent,m),m,true));
  if(winner)return winner;
 }
 if(allowClearance){
  const before=m.snapshot().spent;
  let clearance;
  try{m.spend();clearance=nwPlanGroupClearance(base,intent,true,m);}
  catch(e){
   if(!nwIsEngineRefusal(e,'clearance'))throw e;
   attempts.push(nwLedgerAttempt({strategy:'clearance-discovery',result:'refused',work:m.snapshot().spent-before,reason:e.message.slice(0,180),diagnostic:nwGetDiagnostic(e)}));
  }
  if(clearance){
   const stripped=nwClearStrip(base,clearance,m);
   attempts.push(nwLedgerAttempt({strategy:'clearance-discovery',result:'planned',work:m.snapshot().spent-before}));
   for(const strategy of strategies){
    const winner=attempt('clearance-'+strategy,()=>{
     // Use original-world authority even after stripping; retirement itself
     // was checked against the same original policies and dependencies.
     const moved=nwBuildGroupTranslation(stripped,intent,m,strategy,base);
     const effects=nwCoordSort([...clearance.effects,...moved.effects]);
     const seen=new Set();
     for(const e of effects){m.spend();if(seen.has(e.id))nwCoordFail('group retirement/movement effect conflict');seen.add(e.id);}
     return {plan:{strategy:'clearance-'+strategy,clearance,...(strategy==='alternate-provider'?{reassignments:moved.reassignments}:{})},proposal:{...moved,effects}};
    });
    if(winner)return winner;
   }
  }
 }
 throw nwCreateCandidateFailure(('Native coordination: '+'no group candidate: '+attempts.map(a=>a.strategy+' '+(a.reason||a.result)).join('; ').slice(0,600)).slice(0,1000),attempts.map(a=>a.diagnostic));
}

// RE-7E3: cold replay from the accepted base with a fixed reviewed plan.
// No coordinator search at Apply; independently verify the result before
// publication, including actual retirement, original authority and bytes.
export function nwBuildReviewedGroup(base,intent,plan,m=nwCreateStructureMeter(),allowClearance=false){
 if(typeof allowClearance!=='boolean'||typeof plan?.strategy!=='string')nwCoordFail('invalid reviewed group plan');
 if(plan.strategy==='dynamic-crossroads'){
  if(!nwCoordEq(plan,{strategy:'dynamic-crossroads'},m))nwCoordFail('invalid group crossroads plan');
  return nwCoordGroupForge(base,intent,m);
 }
 if(plan.strategy==='access-lifecycle-collection'){
  if(intent.allowAccessLoss!==true)nwCoordFail('group lifecycle not authorized','CONSENT_REQUIRED');
  return nwBuildAccessRecoveryCollection(base,(p,m)=>nwStageGroupAccessRecovery(p,intent,m),(p,m)=>nwBuildGroupTranslation(p,intent,m),plan,m,true);
 }
 const cleared=plan.strategy.startsWith('clearance-'),strategy=cleared?plan.strategy.slice('clearance-'.length):plan.strategy;
 if(!['direct','same-provider','alternate-provider'].includes(strategy)||cleared&&!allowClearance)nwCoordFail('reviewed group strategy not authorized','CONSENT_REQUIRED');
 if(cleared){
  const expected=nwPlanGroupClearance(base,intent,true,m);
  if(!nwCoordEq(expected,plan.clearance,m))nwCoordFail('reviewed group clearance differs');
 }
 const stripped=cleared?nwClearStrip(base,plan.clearance,m):base;
 const reviewed=strategy==='alternate-provider'?plan.reassignments:null;
 if(strategy==='alternate-provider'&&(!Array.isArray(reviewed)||!reviewed.length))nwCoordFail('missing reviewed alternate plan');
 const moved=nwBuildGroupTranslation(stripped,intent,m,strategy,base,reviewed);
 if(strategy==='alternate-provider'&&!nwCoordEq(moved.reassignments,reviewed,m))nwCoordFail('reviewed group reassignment differs');
 const effects=cleared?nwCoordSort([...plan.clearance.effects,...moved.effects]):moved.effects;
 return {...moved,effects};
}

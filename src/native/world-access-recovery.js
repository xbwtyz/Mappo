// AE-4: detached transaction-scoped lifecycle recovery. The operation
// supplies its own root builder and independent verifier. Intermediate
// disconnected or regenerated geometry is never published.
import {nwInspectAccessPolicy,nwRequireAccessLifecycle} from './world-access-policy.js';
import {nwBuildAccessService,nwChooseAccessService,nwVerifyAccessServiceDelta,nwDisconnectedIds} from './world-access-service.js';
import {nwValidateRelationships} from './world-relationships.js';
import {nwCanonicalWorldBytes} from './world-archive.js';
import {nwRoadCentreline,nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometrySegmentsNear} from './world-geometry.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import {nwAccessRoadDistance,nwAccessRouteScore,nwCompareAccessScores,nwAccessProviderRows} from './world-access.js';
import {NW_ACCESS_TREASURY,nwAccessTuning,nwAccessSearchLease} from './world-access-treasury.js';
import {nwAssertExactConnectivityLoss} from './world-connectivity-policy.js';
import {NwDiagnosticError,nwIsEngineRefusal,nwDiagnosticCodeIs} from './world-diagnostic.js';
function nwRecoveryFail(message,code='INTERNAL_VERIFICATION_DEFECT'){
 throw new NwDiagnosticError(code,'Native access recovery: '+message,{},'access-recovery');
}
function nwRecoveryEqual(a,b,m){
 if(a===b)return true;if(a===undefined||b===undefined)return false;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
function nwRecoveryStart(base,targetId,m){
 const w=base.world;let building=null,path=null,binding=null;
 for(const e of w.entities){m.spend();if(e.id===targetId)building=e;}
 for(const r of w.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===targetId){if(binding)nwRecoveryFail('ambiguous consumer binding');binding=r;}}
 if(building?.kind!=='building'||building.payload.functionalClass!=='access-required'||!binding)nwRecoveryFail('requires a connected access-required building','CANDIDATE_UNSUPPORTED');
 for(const e of w.entities){m.spend();if(e.id===binding.targetId)path=e;}
 if(path?.kind!=='accessPath')nwRecoveryFail('unsupported provider','CANDIDATE_UNSUPPORTED');
 const policy=nwInspectAccessPolicy(base,path.id,m);
 // Permission—not historical origin—controls eligibility. The detached
 // collection still refuses any direct rule that cannot survive its
 // intermediate disconnect; explicit service regeneration can transfer.
 try{nwRequireAccessLifecycle(policy,'disconnect');nwRequireAccessLifecycle(policy,'reconstruct');}
 catch(e){if(nwIsEngineRefusal(e,'access-policy'))nwRecoveryFail(e.message,e.diagnostic.code);throw e;}
 const disconnect={operation:'access-disconnect',targetId},reconnect={operation:'access-reconnect',targetId};
 return {targetId,disconnect,reconnect,pathId:path.id,width:path.payload.width};
}

// Inventory the original dependency graph against actual staged root geometry.
// Staging may have invalid old route terminals: it is not accepted geometry.
function nwRecoveryIndex(project,m){
 const es=new Map(),bindings=new Map(),connections=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 for(const r of project.world.relations){
  m.spend();if(r.kind==='access-binding')bindings.set(r.sourceId,r);
  if(r.kind==='connection'){const rows=connections.get(r.sourceId)||[];rows.push(r);connections.set(r.sourceId,rows);}
 }
 return {es,bindings,connections};
}
function nwRecoverySort(rows,key,m){
 return [...rows].sort((a,b)=>{m.spend();const x=key(a),y=key(b);return x<y?-1:x>y?1:0;});
}
function nwRecoveryRoadChanged(old,next,before,after,m){
 return !old||!next||old.kind!=='road'||next.kind!=='road'||!nwRecoveryEqual(old.payload,next.payload,m)||!nwRecoveryEqual(nwRoadCentreline(old,before),nwRoadCentreline(next,after),m);
}
export function nwInventoryAccessRecovery(base,staged,m){
 const a=nwRecoveryIndex(base,m),b=nwRecoveryIndex(staged,m),buildings=new Map(),roads=new Map(),changedBuildings=new Set(),changedRoads=new Set();
 for(const [id,e] of b.es){
  m.spend();const old=a.es.get(id);
  if(e.kind==='building'&&(!old||!nwRecoveryEqual(old,e,m))){
   changedBuildings.add(id);buildings.set(id,nwGeometryWorldPolygons(e,m));
  }
  if(e.kind==='road'&&nwRecoveryRoadChanged(old,e,a.es,b.es,m)){
   changedRoads.add(id);roads.set(id,{points:nwRoadCentreline(e,b.es),width:e.payload.width});
  }
 }
 for(const [id,e] of a.es){m.spend();if(!b.es.has(id)){if(e.kind==='building')changedBuildings.add(id);if(e.kind==='road')changedRoads.add(id);}}
 const result=[];
 for(const [id,binding] of a.bindings){
  m.spend();if(!b.es.has(id))continue;
  const path=a.es.get(binding.targetId),terminals=a.connections.get(binding.targetId)||[],providerIds=new Set();
  for(const t of terminals){m.spend();providerIds.add(t.targetId);}
  const causes=new Set();
  if(changedBuildings.has(id))causes.add('consumer');
  for(const roadId of providerIds){m.spend();if(changedRoads.has(roadId))causes.add('provider');}
  if(path?.kind==='road'&&changedRoads.has(path.id))causes.add('provider');
  if(path?.kind==='accessPath'){
   const points=path.geometry.points,radius=path.payload.width/2;
   for(const [buildingId,polygons] of buildings){
    m.spend();if(buildingId!==id&&nwGeometryPathHitsPolygons(points,radius,polygons,m))causes.add('obstruction');
   }
   for(const [roadId,road] of roads){
    m.spend();if(providerIds.has(roadId))continue;
    for(let i=1;i<points.length;i++)for(let j=1;j<road.points.length;j++){
     m.spend();if(nwGeometrySegmentsNear(points[i-1],points[i],road.points[j-1],road.points[j],radius+road.width/2,m))causes.add('obstruction');
    }
   }
  }
  if(causes.size)result.push(Object.freeze({targetId:id,pathId:binding.targetId,causes:Object.freeze(nwRecoverySort(causes,x=>x,m))}));
 }
 return Object.freeze(nwRecoverySort(result,x=>x.targetId,m));
}
function nwRecoveryIds(ids,m){
 const set=new Set();
 for(const id of ids){m.spend();if(set.has(id))nwRecoveryFail('duplicate recovery consumer');set.add(id);}
 if(!set.size)nwRecoveryFail('no affected connected consumer','CANDIDATE_UNAVAILABLE');
 return nwRecoverySort(set,x=>x,m);
}
function nwRecoveryCollectionStart(base,ids,m,verify=false){
 const contexts=[],paths=new Set();
 // Inspect all original dependencies before any retirement changes scope.
 for(const id of nwRecoveryIds(ids,m)){
  const c=nwRecoveryStart(base,id,m);
  if(paths.has(c.pathId))nwRecoveryFail('overlapping access closure','CANDIDATE_UNSUPPORTED');
  paths.add(c.pathId);contexts.push(c);
 }
 let project=base;const detached=[];
 for(const c of contexts){
  const next=nwBuildAccessService(project,c.disconnect,null,m);
  if(verify)nwVerifyAccessServiceDelta(project,next.project,c.disconnect,null,next.effects,m);
  detached.push(next);project=next.project;
 }
 nwAssertExactConnectivityLoss(base,project,contexts.map(c=>c.targetId),m);
 return {contexts,detached,project};
}
function nwRecoveryMove(c,buildRoot,m){
 const moved=buildRoot(c.project,m);
 nwAssertExactConnectivityLoss(c.project,moved.project,[],m);
 const disconnected=nwDisconnectedIds(moved.project,m);
 for(const row of c.contexts){m.spend();if(!disconnected.has(row.targetId))nwRecoveryFail('root unexpectedly restored or retired consumer');}
 return moved;
}
function nwRecoveryEffects(c,moved,restored,m){
 const effects=new Map(),rootIds=new Set(),consumerIds=new Set(c.contexts.map(x=>x.targetId));
 for(const e of moved.effects){m.spend();if(effects.has(e.id))nwRecoveryFail('duplicate root effect');effects.set(e.id,e);rootIds.add(e.id);}
 function add(e,phase){
  m.spend();
  if(consumerIds.has(e.id)){
   // The root action covers selected consumers. Other affected consumers
   // get an automated detach/rebind effect, never disappear from consent.
   if(!rootIds.has(e.id))effects.set(e.id,{id:e.id,kind:'building',action:phase==='restore'?'rebind':'detach',actor:'automated'});
   return;
  }
  if(effects.has(e.id))nwRecoveryFail('duplicate effect identity');
  effects.set(e.id,e);
 }
 for(const step of c.detached)for(const e of step.effects)add(e,'detach');
 for(const step of restored)if(step)for(const e of step.effects)add(e,'restore');
 return nwRecoverySort(effects.values(),e=>e.id,m);
}
function nwRecoveryUnselectedAuthority(base,c,moved,m){
 const roots=new Set();for(const e of moved.effects){m.spend();roots.add(e.id);}
 if(c.contexts.every(row=>roots.has(row.targetId)))return;
 const authority=nwCreateAuthority(base.world,m);
 for(const row of c.contexts){
  m.spend();if(roots.has(row.targetId))continue;
  for(const action of ['detach','rebind','connect','create'])nwRequireAuthority(authority,{id:row.targetId,action,actor:'automated'},{defaultAllowed:true});
 }
}
function nwRecoveryFinish(base,c,moved,restored,rows,m){
 let final=moved;
 for(const step of restored){m.spend();if(step)final=step;}
 const loss=rows.filter(r=>r.route===null).map(r=>r.targetId);
 const accessLossIds=nwAssertExactConnectivityLoss(base,final.project,loss,m);
 const disconnected=nwDisconnectedIds(final.project,m);
 for(const row of rows){m.spend();if(disconnected.has(row.targetId)!==(row.route===null))nwRecoveryFail('connectivity outcome differs');}
 return {...final,intent:moved.intent,effects:nwRecoveryEffects(c,moved,restored,m),accessLossIds};
}
function nwRecoveryReviewedRows(c,rows,m){
 if(!Array.isArray(rows)||rows.length!==c.contexts.length)nwRecoveryFail('reviewed consumer inventory differs');
 for(let k=0;k<rows.length;k++){
  m.spend();const row=rows[k];
  if(!row||Object.keys(row).length!==2||row.targetId!==c.contexts[k].targetId||!Object.hasOwn(row,'route')||row.route===undefined)nwRecoveryFail('reviewed consumer inventory differs');
 }
}
function nwRecoveryRun(base,ids,buildRoot,m,{rows=null,allowAccessLoss=false,verifyRoot=null,after=null,reported=null,stage=null,tuning=NW_ACCESS_TREASURY}={}){
 if(typeof allowAccessLoss!=='boolean')nwRecoveryFail('invalid loss permission','INVALID_INPUT');
 const start=m.snapshot().spent,config=nwAccessTuning(tuning),verify=verifyRoot!==null,c=nwRecoveryCollectionStart(base,ids,m,verify),detachWork=m.snapshot().spent-start;
 if(rows!==null)nwRecoveryReviewedRows(c,rows,m);
 const moved=nwRecoveryMove(c,buildRoot,m);
 nwRecoveryUnselectedAuthority(base,c,moved,m);
 if(stage!==null){
  // The caller's detached stage must describe the same roots as the actual
  // built edit; recompute affected closure from the actual root result.
  const expected=nwInventoryAccessRecovery(base,stage,m),actual=nwInventoryAccessRecovery(base,moved.project,m);
  if(!nwRecoveryEqual(expected,actual,m))nwRecoveryFail('staged affected dependency inventory differs');
  const before=nwRecoveryIndex(stage,m).es,next=nwRecoveryIndex(moved.project,m).es;
  for(const [id,e] of before){m.spend();if(e.kind!=='accessPath'&&!nwRecoveryEqual(e,next.get(id),m))nwRecoveryFail('staged root geometry differs');}
  for(const [id,e] of next){m.spend();if(e.kind!=='accessPath'&&!before.has(id))nwRecoveryFail('unexpected staged root');}
 }
 if(verify)verifyRoot(c.project,rows.every(r=>r.route===null)?after:moved.project,moved.effects,m);
 const rootWork=m.snapshot().spent-start-detachWork;
 let project=moved.project;const restored=[],reviewed=[],consumerWork=[];
 for(let k=0;k<c.contexts.length;k++){
  const consumerStart=m.snapshot().spent;
  m.spend();const row=c.contexts[k];let route=null,step=null,search=null;
  if(rows!==null){
   route=rows[k].route;
   if(route!==null)step=nwBuildAccessService(project,row.reconnect,route,m,row.width);
  }else{
   try{const chosen=nwChooseAccessService(project,row.reconnect,m,row.width,config);route=chosen.plan;step=chosen.proposal;search=chosen.search;}
   catch(error){
    // Only the qualified service planner's bounded no-route result.
    if(!nwIsEngineRefusal(error,'access-service')||!nwDiagnosticCodeIs(error,'CANDIDATE_UNAVAILABLE'))throw error;
    if(!allowAccessLoss)throw error;
   }
  }
  if(route===null&&!allowAccessLoss)nwRecoveryFail('disconnect not authorized','CONSENT_REQUIRED');
  if(step){
   if(verify)nwVerifyAccessServiceDelta(project,step.project,row.reconnect,route,step.effects,m,row.width);
   project=step.project;
  }
  restored.push(step);reviewed.push({targetId:row.targetId,route});
  consumerWork.push({targetId:row.targetId,connected:route!==null,work:m.snapshot().spent-consumerStart,search});
 }
 const proposal=nwRecoveryFinish(base,c,moved,restored,reviewed,m);
 if(verify){
  if(!nwRecoveryEqual(proposal.effects,reported,m))nwRecoveryFail('reviewed effect inventory differs');
  const expected=nwCanonicalWorldBytes(proposal.project,m),actual=nwCanonicalWorldBytes(after,m);
  m.spend(1+Math.ceil((expected.length+actual.length)/64));
  if(expected.length!==actual.length||expected.some((v,i)=>v!==actual[i]))nwRecoveryFail('reviewed final candidate differs');
  nwAssertExactConnectivityLoss(base,after,proposal.accessLossIds,m);
  nwValidateRelationships(after,m);
 }
 return {rows:reviewed,proposal,research:{work:m.snapshot().spent-start,detachWork,rootWork,consumers:consumerWork}};
}
// Collection entry points are internal detached capability proof. A future
// host integration must authorize the independently derived affected set,
// never a list of IDs supplied by a public caller.
function nwRecoveryCollectionInputs(base,stageRoots,m){
 const stage=stageRoots(base,m),inventory=nwInventoryAccessRecovery(base,stage,m);
 return {stage,ids:inventory.map(r=>r.targetId)};
}
export function nwChooseAccessRecoveryCollection(base,stageRoots,buildRoot,m,allowAccessLoss=false,tuning=NW_ACCESS_TREASURY){
 const config=nwAccessTuning(tuning),{stage,ids}=nwRecoveryCollectionInputs(base,stageRoots,m);
 const result=nwRecoveryRun(base,ids,buildRoot,m,{stage,allowAccessLoss,tuning:config});
 return {plan:{strategy:'access-lifecycle-collection',rows:result.rows},proposal:result.proposal,research:result.research};
}
function nwRecoveryCollectionPlan(plan){
 if(!plan||plan.strategy!=='access-lifecycle-collection'||Object.keys(plan).length!==2||!Array.isArray(plan.rows))nwRecoveryFail('invalid reviewed collection plan');
 return plan.rows;
}
export function nwBuildAccessRecoveryCollection(base,stageRoots,buildRoot,plan,m,allowAccessLoss=false){
 const rows=nwRecoveryCollectionPlan(plan),{stage,ids}=nwRecoveryCollectionInputs(base,stageRoots,m);
 return nwRecoveryRun(base,ids,buildRoot,m,{rows,stage,allowAccessLoss}).proposal;
}
export function nwVerifyAccessRecoveryCollection(base,after,stageRoots,buildRoot,verifyRoot,plan,reported,m,allowAccessLoss=false){
 const rows=nwRecoveryCollectionPlan(plan),{stage,ids}=nwRecoveryCollectionInputs(base,stageRoots,m);
 return nwRecoveryRun(base,ids,buildRoot,m,{rows,stage,allowAccessLoss,verifyRoot,after,reported}).proposal.effects;
}
// Preserve the already qualified single-root request/plan vocabulary.
// This adapter and future multi-root integrations use the same lifecycle
// runner; no second route search or second allocation implementation.
export function nwChooseAccessRecovery(base,targetId,buildRoot,m){
 const result=nwRecoveryRun(base,[targetId],buildRoot,m,{allowAccessLoss:true});
 return {plan:{strategy:'access-lifecycle',route:result.rows[0].route},proposal:result.proposal,research:result.research};
}
function nwRecoveryPlan(plan){
 if(!plan||plan.strategy!=='access-lifecycle'||Object.keys(plan).length!==2||!Object.hasOwn(plan,'route')||plan.route===undefined)nwRecoveryFail('invalid reviewed lifecycle plan');
}
export function nwBuildAccessRecovery(base,targetId,plan,buildRoot,m){
 nwRecoveryPlan(plan);
 return nwRecoveryRun(base,[targetId],buildRoot,m,{rows:[{targetId,route:plan.route}],allowAccessLoss:true}).proposal;
}
export function nwVerifyAccessRecovery(base,after,targetId,plan,reported,buildRoot,verifyRoot,m){
 nwRecoveryPlan(plan);
 return nwRecoveryRun(base,[targetId],buildRoot,m,{rows:[{targetId,route:plan.route}],allowAccessLoss:true,verifyRoot,after,reported}).proposal.effects;
}


// U-04: compare already verified candidates by original consumer identity,
// not replaceable path IDs. No candidate authority is granted by scoring.
export function nwRecoveryCandidateScores(base,project,inventory,m){
 const original=nwRecoveryIndex(base,m),current=nwRecoveryIndex(project,m),scores=new Map();
 for(const row of inventory){
  m.spend();const id=row.targetId,b=current.bindings.get(id),old=original.bindings.get(id);
  if(!old||current.es.get(id)?.kind!=='building'||scores.has(id))nwRecoveryFail('invalid comparison consumer inventory');
  if(!b){scores.set(id,null);continue;}
  const path=current.es.get(b.targetId),connections=current.connections.get(b.targetId)||[],oldConnections=original.connections.get(old.targetId)||[];
  if(path?.kind!=='accessPath'||connections.length!==1||oldConnections.length!==1)nwRecoveryFail('unsupported comparison closure','CANDIDATE_UNSUPPORTED');
  const road=current.es.get(connections[0].targetId),entry=b.payload.providerPort.end==='start'?path.geometry.points[0]:path.geometry.points.at(-1);
  const score=nwAccessRouteScore(path.geometry.points,road.id,oldConnections[0].targetId,m,nwAccessRoadDistance(entry,road,current.es,m));
  scores.set(id,{score,entry,retained:b.targetId===old.targetId});
 }
 return {scores,entities:current.es};
}
export function nwRecoveryCandidateImproves(before,after,m){
 if(before.scores.size!==after.scores.size)nwRecoveryFail('comparison consumer inventory differs');
 let better=false;
 for(const [id,a] of before.scores){
  m.spend();if(!after.scores.has(id))nwRecoveryFail('comparison consumer missing');
  const b=after.scores.get(id);
  if(a&&!b)return false;
  if(!a&&b){better=true;continue;}
  if(!a)continue;
  const c=nwCompareAccessScores(b.score,a.score);
  if(c>0)return false;
  if(c<0)better=true;
 }
 // Equal route quality does not justify gratuitous retirement.
 return better;
}
export function nwRecoveryMayImprove(incumbent,m){
 for(const a of incumbent.scores.values()){
  m.spend();if(!a)return true;
  if(a.score.length>a.score.proximity||a.score.bends>0)return true;
  for(const {road,proximity} of nwAccessProviderRows(incumbent.entities,a.entry,m)){
   m.spend();if(road.id!==a.score.roadId&&(proximity<a.score.proximity||proximity===a.score.proximity&&a.score.continuity!==0))return true;
  }
 }
 return false;
}
// Detached selection seam for U-06. A preservation builder and independent
// verifier are operation supplied. Every considered candidate uses one
// shared outer search lease. Fixed lifecycle verification, never rediscovery.
export function nwChooseAccessRecoveryStrategy(base,stageRoots,buildRoot,verifyRoot,preserve,verifyPreserved,root,allowAccessLoss=false,tuning=NW_ACCESS_TREASURY){
 const config=nwAccessTuning(tuning),m=nwAccessSearchLease(root,config),{stage,ids}=nwRecoveryCollectionInputs(base,stageRoots,m);
 const inventory=nwInventoryAccessRecovery(base,stage,m),begin=m.snapshot().spent;
 let incumbent=null,scores=null;
 try{incumbent=preserve(base,m);}
 catch(e){if(!nwIsEngineRefusal(e,'move','group','geometry','relationships','access','authority','coordination','access-recovery'))throw e;if(nwDiagnosticCodeIs(e,'AUTHORITY_RESTRICTION'))throw e;}
 if(incumbent){
  verifyPreserved(base,incumbent.proposal.project,incumbent.plan,incumbent.proposal.effects,m);
  nwAssertExactConnectivityLoss(base,incumbent.proposal.project,[],m);
  scores=nwRecoveryCandidateScores(base,incumbent.proposal.project,inventory,m);
  if(!nwRecoveryMayImprove(scores,m)||m.snapshot().remaining<=2*(m.snapshot().spent-begin))return {...incumbent,selection:{regenerationAttempted:false,work:m.snapshot().spent}};
 }
 let result;
 try{result=nwRecoveryRun(base,ids,buildRoot,m,{stage,allowAccessLoss,tuning:config});}
 catch(e){if(incumbent&&nwIsEngineRefusal(e,'access-service','access-recovery','authority','relationships','geometry','group','move','access'))return {...incumbent,selection:{regenerationAttempted:true,work:m.snapshot().spent}};throw e;}
 const plan={strategy:'access-lifecycle-collection',rows:result.rows},proposal=result.proposal;
 nwVerifyAccessRecoveryCollection(base,proposal.project,stageRoots,buildRoot,verifyRoot,plan,proposal.effects,m,allowAccessLoss);
 if(incumbent&&!nwRecoveryCandidateImproves(scores,nwRecoveryCandidateScores(base,proposal.project,inventory,m),m))return {...incumbent,selection:{regenerationAttempted:true,work:m.snapshot().spent,research:result.research}};
 return {plan,proposal,research:result.research,selection:{regenerationAttempted:true,work:m.snapshot().spent}};
}

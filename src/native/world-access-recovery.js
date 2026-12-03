// AE-4: detached transaction-scoped lifecycle recovery. The operation
// supplies its own root builder and independent verifier. Intermediate
// disconnected or regenerated geometry is never published.
import {nwInspectAccessPolicy} from './world-access-policy.js';
import {nwBuildAccessService,nwChooseAccessService,nwVerifyAccessServiceDelta,nwDisconnectedIds} from './world-access-service.js';
import {nwValidateRelationships} from './world-relationships.js';
import {nwAssertExactConnectivityLoss} from './world-connectivity-policy.js';
import {NwDiagnosticError,nwIsEngineRefusal,nwDiagnosticCodeIs} from './world-diagnostic.js';
function nwRecoveryFail(message,code='INTERNAL_VERIFICATION_DEFECT'){
 throw new NwDiagnosticError(code,'Native access recovery: '+message,{},'access-recovery');
}
function nwRecoveryEqual(a,b,m){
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
 if(!policy.exclusive||policy.originClass!=='automatic')nwRecoveryFail('requires exclusive automatic access','CANDIDATE_UNSUPPORTED');
 if(!policy.decisions.disconnect.allowed||!policy.decisions.reconstruct.allowed)nwRecoveryFail('access lifecycle authority denied','AUTHORITY_RESTRICTION');
 const disconnect={operation:'access-disconnect',targetId},reconnect={operation:'access-reconnect',targetId};
 const detached=nwBuildAccessService(base,disconnect,null,m);
 return {targetId,disconnect,reconnect,detached,width:path.payload.width};
}
function nwRecoveryMove(c,buildRoot,m){
 const moved=buildRoot(c.detached.project,m);
 nwAssertExactConnectivityLoss(c.detached.project,moved.project,[],m);
 if(!nwDisconnectedIds(moved.project,m).has(c.targetId))nwRecoveryFail('root unexpectedly restored service');
 return moved;
}
function nwRecoveryEffects(c,moved,restored,m){
 // One consent ID per affected record. The selected building's root
 // action covers its ID; both lifecycle inventories independently
 // verify the building's detach/connect permissions.
 const effects=[...moved.effects,...c.detached.effects.filter(e=>e.id!==c.targetId),...(restored?.effects??[]).filter(e=>e.id!==c.targetId)];
 const seen=new Set();
 for(const e of effects){m.spend();if(seen.has(e.id))nwRecoveryFail('duplicate effect identity');seen.add(e.id);}
 if(!seen.has(c.targetId))nwRecoveryFail('root effect absent');
 return effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
function nwRecoveryFinish(base,c,moved,restored,m){
 const final=restored??moved;
 const accessLossIds=nwAssertExactConnectivityLoss(base,final.project,restored?[]:[c.targetId],m);
 if(nwDisconnectedIds(final.project,m).has(c.targetId)===!!restored)nwRecoveryFail('connectivity outcome differs');
 return {...final,intent:moved.intent,effects:nwRecoveryEffects(c,moved,restored,m),accessLossIds};
}
export function nwChooseAccessRecovery(base,targetId,buildRoot,m){
 const c=nwRecoveryStart(base,targetId,m),moved=nwRecoveryMove(c,buildRoot,m);
 let route=null,restored=null;
 try{
  const chosen=nwChooseAccessService(moved.project,c.reconnect,m,c.width);
  route=chosen.plan;restored=chosen.proposal;
 }catch(error){
  // Only the service planner's genuine bounded no-route result admits
  // disconnection. Authority, input, exhaustion and defects propagate.
  if(!nwIsEngineRefusal(error,'access-service')||!nwDiagnosticCodeIs(error,'CANDIDATE_UNAVAILABLE'))throw error;
 }
 return {plan:{strategy:'access-lifecycle',route},proposal:nwRecoveryFinish(base,c,moved,restored,m)};
}
function nwRecoveryPlan(plan){
 if(!plan||plan.strategy!=='access-lifecycle'||Object.keys(plan).length!==2||!Object.hasOwn(plan,'route')||plan.route===undefined)nwRecoveryFail('invalid reviewed lifecycle plan');
}
export function nwBuildAccessRecovery(base,targetId,plan,buildRoot,m){
 nwRecoveryPlan(plan);
 const c=nwRecoveryStart(base,targetId,m),moved=nwRecoveryMove(c,buildRoot,m);
 const restored=plan.route===null?null:nwBuildAccessService(moved.project,c.reconnect,plan.route,m,c.width);
 return nwRecoveryFinish(base,c,moved,restored,m);
}
export function nwVerifyAccessRecovery(base,after,targetId,plan,reported,buildRoot,verifyRoot,m){
 nwRecoveryPlan(plan);
 const c=nwRecoveryStart(base,targetId,m);
 nwVerifyAccessServiceDelta(base,c.detached.project,c.disconnect,null,c.detached.effects,m);
 const moved=nwRecoveryMove(c,buildRoot,m);
 let restored=null;
 if(plan.route===null){
  verifyRoot(c.detached.project,after,moved.effects,m);
 }else{
  verifyRoot(c.detached.project,moved.project,moved.effects,m);
  // Reconstruct reviewed inventory, verify the actual final candidate;
  // never rediscover a provider at Apply.
  restored=nwBuildAccessService(moved.project,c.reconnect,plan.route,m,c.width);
  nwVerifyAccessServiceDelta(moved.project,after,c.reconnect,plan.route,restored.effects,m,c.width);
 }
 const expected=nwRecoveryEffects(c,moved,restored,m);
 if(!nwRecoveryEqual(expected,reported,m))nwRecoveryFail('reviewed effect inventory differs');
 nwAssertExactConnectivityLoss(base,after,plan.route===null?[targetId]:[],m);
 if(nwDisconnectedIds(after,m).has(targetId)!==(plan.route===null))nwRecoveryFail('reviewed connectivity outcome differs');
 nwValidateRelationships(after,m);
 return expected;
}

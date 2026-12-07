import {nwCreateStructureMeter,nwParseAddress,nwPlanAddresses} from './world-structure.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import {nwInspectAccessPolicy,nwRequireAccessLifecycle} from './world-access-policy.js';
import {nwEntranceFacePosition,nwGeometryWorldPolygons} from './world-geometry.js';
import {nwPoseBasis,nwPosePoint} from './world-pose.js';
import {nwAccessProviderRows,nwAccessFrontageProvider,nwAccessRouteScore,nwCompareAccessScores} from './world-access.js';
import {nwValidateRelationships} from './world-relationships.js';
import {NwDiagnosticError,nwIsEngineRefusal,nwDiagnosticCodeIs} from './world-diagnostic.js';
import {NW_ACCESS_TREASURY,nwAccessTuning} from './world-access-treasury.js';

// Shared width for explicit reconnects with no surviving route.
export const NW_DEFAULT_RECONNECT_WIDTH=1;
export const NW_ACCESS_SERVICE_OPERATIONS=Object.freeze(['access-disconnect','access-reconnect','access-regenerate']);
function nwServiceFail(s,code='INVALID_INPUT',id){
 throw new NwDiagnosticError(code,'Native access service: '+s,id?{affectedRecordIds:[id]}:{},'access-service');
}
function nwServiceEqual(a,b,m){
 if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
export function nwNormalizeAccessService(q){
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwServiceFail('invalid request fields');
 const keys=Reflect.ownKeys(q);
 if(keys.length<2||keys.length>3||!keys.includes('operation')||!keys.includes('targetId')||keys.some(k=>!['operation','targetId','transferPolicy'].includes(k)))nwServiceFail('invalid request fields');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(q,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))nwServiceFail('invalid request field');}
 if(!NW_ACCESS_SERVICE_OPERATIONS.includes(q.operation))nwServiceFail('unsupported service operation');
 if(Object.hasOwn(q,'transferPolicy')&&(q.operation!=='access-regenerate'||typeof q.transferPolicy!=='boolean'))nwServiceFail('policy transfer is only available for explicit regeneration');
 nwParseAddress(q.targetId);return Object.freeze({operation:q.operation,targetId:q.targetId,...(q.transferPolicy===true?{transferPolicy:true}:{})});
}
export function nwDisconnectedIds(project,m){
 const bound=new Set();
 for(const r of project.world.relations){m.spend();if(r.kind==='access-binding')bound.add(r.sourceId);}
 const ids=new Set();
 for(const e of project.world.entities){m.spend();if(e.kind==='building'&&e.payload.functionalClass==='access-required'&&!bound.has(e.id))ids.add(e.id);}
 return ids;
}
function nwServiceContext(base,q,m,reconnectWidth=null){
 const intent=nwNormalizeAccessService(q),w=base.world,es=new Map(),bindings=[],connections=[];
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const building=es.get(intent.targetId);
 if(building?.kind!=='building'||building.payload.functionalClass!=='access-required'||building.payload.ports.length!==1)nwServiceFail('select one access-required building with one entrance','UNSUPPORTED_CAPABILITY',intent.targetId);
 for(const r of w.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
 const binding=bindings[0],path=es.get(binding?.targetId),reconnect=intent.operation==='access-reconnect',disconnect=intent.operation==='access-disconnect';
 if(reconnect?bindings.length!==0:bindings.length!==1)nwServiceFail(reconnect?'building is already connected':'building is not connected','INVALID_INPUT',building.id);
 const auth=nwCreateAuthority(w,m),check=(id,action,actor='automated',guard=false,recordOverride=null)=>nwRequireAuthority(auth,{id,action,actor},{defaultAllowed:true,guard,recordOverride});
 check(building.id,disconnect?'detach':reconnect?'connect':'rebind','manual');
 if(reconnectWidth!==null&&(!reconnect||!Number.isFinite(reconnectWidth)||reconnectWidth<=0))nwServiceFail('invalid internal reconnect width','INTERNAL_VERIFICATION_DEFECT');
 const removed=new Set(),transferRules=[];
 if(!reconnect){
  if(path?.kind!=='accessPath')nwServiceFail('unsupported service provider','UNSUPPORTED_CAPABILITY',building.id);
  const policy=nwInspectAccessPolicy(base,path.id,m);
  try{nwRequireAccessLifecycle(policy,disconnect?'disconnect':'reconstruct');}
  catch(e){if(nwIsEngineRefusal(e,'access-policy'))nwServiceFail(e.message,e.diagnostic.code,path.id);throw e;}
  for(const r of w.relations){m.spend();if(r.kind==='connection'&&r.sourceId===path.id)connections.push(r);}
  for(const id of [path.id,binding.id,connections[0].id])removed.add(id);
  // Policy administration is explicit and reviewed; no implicit erasure.
  // Disconnection has no successor and cannot transfer a rule. Any lock
  // remains binding, even when the caller requests transfer.
  for(const lock of w.policies.locks){m.spend();if(removed.has(lock.targetId))nwServiceFail('retired-record lock prevents lifecycle','AUTHORITY_RESTRICTION',lock.targetId);}
  for(const rule of w.policies.rules){
   m.spend();if(!removed.has(rule.targetId))continue;
   if(!intent.transferPolicy)nwServiceFail('explicit policy transfer required for regeneration; disconnect cannot erase rules','AUTHORITY_RESTRICTION',rule.targetId);
   transferRules.push(rule);
  }
 }
 const port=building.payload.ports[0],entry={...nwPosePoint(port.point,building.geometry.transform),z:0};
 let normal=null;
 for(const p of building.geometry.polygons)for(const ring of [p.outer,...p.holes])for(let j=0;j<ring.length;j++){
  m.spend();const a=ring[j],b=ring[(j+1)%ring.length],face=nwEntranceFacePosition(a,b,port.point,m);
  if(!face)continue;if(normal)nwServiceFail('ambiguous entrance face','RELATIONSHIP_CONFLICT',building.id);
  normal={x:(b.y-a.y)/face.len,y:-(b.x-a.x)/face.len};
 }
 if(!disconnect&&!normal)nwServiceFail('entrance has no unique straight face','RELATIONSHIP_CONFLICT',building.id);
 let direction=null,bounds=null,reservation=null;
 if(!disconnect){
  check(building.id,'connect');check(building.id,'create');check(building.id,'rebind','automated',true);
  const {cos,sin}=nwPoseBasis(building.geometry.transform.rotation);
  direction={x:cos*normal.x-sin*normal.y||0,y:sin*normal.x+cos*normal.y||0};
  bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
  for(const p of nwGeometryWorldPolygons(building,m))for(const v of p.outer){m.spend();bounds.minX=Math.min(bounds.minX,v.x);bounds.minY=Math.min(bounds.minY,v.y);bounds.maxX=Math.max(bounds.maxX,v.x);bounds.maxY=Math.max(bounds.maxY,v.y);}
  reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['path','binding','connection'],m);
 }
 return {base,intent,w,es,building,binding,path,connections,removed,transferRules,disconnect,reconnect,check,port,entry,direction,bounds,reservation,reconnectWidth};
}
function nwServiceRecords(c,road,points,station,m){
 if(!road||road.kind!=='road'||road.payload.rights!=='public')nwServiceFail('ineligible public provider','RELATIONSHIP_CONFLICT',c.building.id);
 c.check(road.id,'rebind','automated',true);c.check(road.id,'create');c.check(road.id,'connect');
 const id=key=>c.reservation.addresses.find(a=>a.key===key).id;
 const path={id:id('path'),kind:'accessPath',origin:'reconstructed',geometry:{kind:'freePath',points},payload:{width:c.path?.payload.width??c.reconnectWidth??NW_DEFAULT_RECONNECT_WIDTH,rights:'public'}};
 const binding={id:id('binding'),kind:'access-binding',sourceId:c.building.id,targetId:path.id,payload:{slot:'pedestrian',entrance:{kind:'port',key:c.port.key},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'}};
 const connection={id:id('connection'),kind:'connection',sourceId:path.id,targetId:road.id,payload:{sourcePort:{kind:'endpoint',end:'end'},targetPort:station,mode:'pedestrian'}};
 for(const record of [path,binding,connection]){m.spend();c.check(record.id,'create','automated',false,record);}
 return {path,binding,connection};
}
// Transfer exact direct rule rows one-to-one, not effective/inherited
// permissions. Preserve actor, action and decision, including denials.
// No lock transfer, no inferred policy grant and no change of provenance.
function nwServicePolicyDelta(c,created,m){
 if(!c.transferRules.length)return {policies:c.w.policies,policyTransfers:[]};
 if(!created||!c.intent.transferPolicy)nwServiceFail('policy transfer lacks reviewed successor','INTERNAL_VERIFICATION_DEFECT',c.building.id);
 const targets=new Map([[c.path.id,created.path.id],[c.binding.id,created.binding.id],[c.connections[0].id,created.connection.id]]);
 const policyTransfers=[],rules=[];
 for(const r of c.w.policies.rules){
  m.spend();const targetId=targets.get(r.targetId);
  if(!targetId){rules.push(r);continue;}
  const next={...r,targetId};rules.push(next);
  policyTransfers.push({from:r.targetId,to:targetId,actor:r.actor,action:r.action,decision:r.decision});
 }
 policyTransfers.sort((a,b)=>{m.spend();const x=[a.from,a.actor,a.action].join('|'),y=[b.from,b.actor,b.action].join('|');return x<y?-1:x>y?1:0;});
 return {policies:{...c.w.policies,rules},policyTransfers};
}
function nwServiceCheckTransferredCreation(project,created,policyTransfers,m){
 if(!policyTransfers.length)return;
 // The new records must also permit creation under their transferred
 // rules. Original-world creation checks have already run in Records.
 const authority=nwCreateAuthority(project.world,m);
 for(const e of Object.values(created)){m.spend();nwRequireAuthority(authority,{id:e.id,actor:'automated',action:'create'},{defaultAllowed:true});}
}
function nwServiceEffects(c,created,m){
 const effects=[{id:c.building.id,kind:'building',action:c.disconnect?'detach':c.reconnect?'connect':'rebind',actor:'manual'}];
 for(const r of [c.path,c.binding,...c.connections])if(r){m.spend();effects.push({id:r.id,kind:r.kind,action:'retire',actor:'automated'});}
 for(const r of created){m.spend();effects.push({id:r.id,kind:r.kind,action:'create',actor:'automated'});}
 return effects.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
function nwServicePlanRecords(c,plan,m){
 if(c.disconnect){if(plan!==null)nwServiceFail('unexpected disconnect route','INTERNAL_VERIFICATION_DEFECT');return null;}
 if(!plan||Object.keys(plan).length!==3||!Array.isArray(plan.points)||plan.points.length<2||plan.points.length>4||!plan.station||typeof plan.roadId!=='string')nwServiceFail('invalid reviewed route','INTERNAL_VERIFICATION_DEFECT');
 return nwServiceRecords(c,c.es.get(plan.roadId),plan.points,plan.station,m);
}
export function nwBuildAccessService(base,intent,plan,m=nwCreateStructureMeter(),reconnectWidth=null){
 return nwServiceBuildContext(nwServiceContext(base,intent,m,reconnectWidth),plan,m);
}
// Reuse a private immutable-in-this-search context, not verification evidence.
function nwServiceBuildContext(c,plan,m){
 const base=c.base,created=nwServicePlanRecords(c,plan,m);
 const entities=c.w.entities.filter(e=>{m.spend();return !c.removed.has(e.id);}),relations=c.w.relations.filter(e=>{m.spend();return !c.removed.has(e.id);});
 if(created){entities.push(created.path);relations.push(created.binding,created.connection);}
 const {policies,policyTransfers}=nwServicePolicyDelta(c,created,m);
 const project={...base,world:{...c.w,entities,relations,policies,allocation:c.reservation?.allocation??c.w.allocation}};
 nwServiceCheckTransferredCreation(project,created,policyTransfers,m);
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:c.intent,effects:nwServiceEffects(c,created?Object.values(created):[],m),evidence,accessLossIds:c.disconnect?[c.building.id]:[],...(policyTransfers.length?{policyTransfers}:{})};
}
// Discover on Preview only. Inspect at most eight nearest public providers;
// compare same-proximity ties, prefer actual length then bends/stable ID.
export function nwChooseAccessService(base,intent,m,reconnectWidth=null,tuning=NW_ACCESS_TREASURY){
 const start=m.snapshot().spent,config=nwAccessTuning(tuning),c=nwServiceContext(base,intent,m,reconnectWidth);
 if(c.disconnect)return {plan:null,proposal:nwServiceBuildContext(c,null,m),search:{attempts:0,validated:0,work:m.snapshot().spent-start}};
 let best=null,denial=null,unsupported=null,attempts=0,validated=0;
 for(const {road,proximity} of nwAccessProviderRows(c.es,c.entry,m)){
  m.spend();if(best&&proximity>best.score.proximity||attempts>=config.providerAttempts)break;attempts++;
  try{
   // A detached seed supplies the sampler's expected two terminals;
   // no seed geometry is ever inserted into an accepted world.
   const seed=nwServiceRecords(c,road,[c.entry,{x:c.entry.x+c.direction.x||0,y:c.entry.y+c.direction.y||0,z:0}],{kind:'roadStation',distance:1,side:'left'},m);
   const route=nwAccessFrontageProvider(seed.path,seed.binding,seed.connection,road,c.es,c.direction,c.bounds,m);
   const plan={roadId:road.id,station:route.station,points:route.points},proposal=nwServiceBuildContext(c,plan,m);validated++;
   const score=nwAccessRouteScore(plan.points,road.id,c.connections[0]?.targetId,m,proximity);
   if(!best||nwCompareAccessScores(score,best.score)<0)best={score,plan,proposal};
  }catch(e){
   if(nwDiagnosticCodeIs(e,'AUTHORITY_RESTRICTION')){denial=e;continue;}
   if(!nwIsEngineRefusal(e,'geometry','relationships','access','access-service'))throw e;
   if(nwDiagnosticCodeIs(e,'CANDIDATE_UNSUPPORTED'))unsupported=e;
  }
 }
 if(best)return {plan:best.plan,proposal:best.proposal,search:{attempts,validated,work:m.snapshot().spent-start,score:best.score}};
 if(denial)throw denial;
 if(unsupported)throw unsupported;
 nwServiceFail('no eligible route in bounded provider search','CANDIDATE_UNAVAILABLE',c.building.id);
}
// Independently inventory exact closure and addition, without invoking
// proposal builder or discovering a provider during Apply.
export function nwVerifyAccessServiceDelta(base,after,intent,plan,reported,m=nwCreateStructureMeter(),reconnectWidth=null){
 const c=nwServiceContext(base,intent,m,reconnectWidth),created=nwServicePlanRecords(c,plan,m),w=after.world,eq=(a,b)=>nwServiceEqual(a,b,m);
 const bad=s=>nwServiceFail(s,'INTERNAL_VERIFICATION_DEFECT',c.building.id);
 const {policies,policyTransfers}=nwServicePolicyDelta(c,created,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...c.w,entities:null,relations:null,allocation:null,policies:null},{...w,entities:null,relations:null,allocation:null,policies:null}))bad('metadata changed');
 if(!eq(policies,w.policies))bad('policy transfer differs');
 nwServiceCheckTransferredCreation(after,created,policyTransfers,m);
 if(!eq(w.allocation,c.reservation?.allocation??c.w.allocation))bad('allocation differs');
 for(const [prior,next,add] of [[c.w.entities,w.entities,created?[created.path]:[]],[c.w.relations,w.relations,created?[created.binding,created.connection]:[]]]){
  const expected=new Map();for(const r of prior){m.spend();if(!c.removed.has(r.id))expected.set(r.id,r);}
  for(const r of add){m.spend();if(expected.has(r.id))bad('reused identity');expected.set(r.id,r);}
  for(const r of next){m.spend();if(!expected.has(r.id)||!eq(expected.get(r.id),r))bad('unexpected record delta');expected.delete(r.id);}
  if(expected.size)bad('missing reviewed record');
 }
 const effects=nwServiceEffects(c,created?Object.values(created):[],m);
 if(!eq(effects,reported))bad('effect inventory differs');
 nwValidateRelationships(after,m);
 return effects;
}

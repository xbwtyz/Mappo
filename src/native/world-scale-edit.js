import {nwChooseTransformAccessLifecycle,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection} from './world-access-recovery.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal,nwCreateCandidateFailure } from './world-diagnostic.js';
import { nwStageScaleRoots,nwNormalizeScaleIntent } from './world-scale.js';
import { nwGeometryWorldPolygons } from './world-geometry.js';
import { nwPosePoint } from './world-pose.js';
import { nwAccessGroupSameProvider,nwAccessGroupReassign,nwAccessGroupReviewed,nwTransformAccessPaths,nwImproveTransformAccess } from './world-access.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';

// RE-10C: detached candidates only. Never grants host or Apply authority.
function fail(message,code='CANDIDATE_UNAVAILABLE',id){
 throw new NwDiagnosticError(code,'Native scaling: '+message,id?{affectedRecordIds:[id]}:{},'scale-edit');
}
function equal(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
function bounds(building,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of nwGeometryWorldPolygons(building,m))for(const v of p.outer){
  m.spend();b.minX=Math.min(b.minX,v.x);b.minY=Math.min(b.minY,v.y);b.maxX=Math.max(b.maxX,v.x);b.maxY=Math.max(b.maxY,v.y);
 }
 return b;
}
export function nwBuildScale(base,request,m,strategy='direct',reviewed=null,preferBetter=false){
 if(!['direct','same-provider','alternate-provider'].includes(strategy))fail('unknown strategy','INTERNAL_VERIFICATION_DEFECT');
 const stage=nwStageScaleRoots(base,request,m),w=base.world,changed=new Set(stage.changedIds),axisScale=Object.hasOwn(stage.intent,'factorX');
 const old=new Map(),after=new Map(),bindings=new Map(),connections=new Map(),effects=new Map(),edges=new Map(),rows=new Map(),reassignments=[];
 for(const e of w.entities){m.spend();old.set(e.id,e);}
 for(const e of stage.project.world.entities){m.spend();after.set(e.id,e);}
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding'){const list=bindings.get(r.targetId)||[];list.push(r);bindings.set(r.targetId,list);}
  if(r.kind==='connection'){const list=connections.get(r.sourceId)||[];list.push(r);connections.set(r.sourceId,list);}
 }
 if(reviewed!==null){
  if(strategy!=='alternate-provider'||!Array.isArray(reviewed)||!reviewed.length)fail('invalid reviewed alternate list','INTERNAL_VERIFICATION_DEFECT');
  for(const row of reviewed){m.spend();if(!row||typeof row.connectionId!=='string'||rows.has(row.connectionId))fail('invalid reviewed alternate row','INTERNAL_VERIFICATION_DEFECT');rows.set(row.connectionId,row);}
 }
 const authority=nwCreateAuthority(w,m);
 const check=(id,action,actor='automated',options={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...options});
 const guard=id=>check(id,'rebind','automated',{guard:true});
 for(const id of stage.changedIds){
  m.spend();const a=old.get(id),b=after.get(id),spacing=stage.intent.mode==='spacing';
  const action=spacing?'translate':'reshape';
  check(id,action,'manual');
  // Scaling can change both pose and footprint; named port changes also
  // require functional permission. No new policy action or lock bypass.
  if(!spacing){
   check(id,'translate','manual');
   if(a.kind==='building'&&!equal(a.payload.ports,b.payload.ports,m))check(id,'rebind','manual');
  }
  effects.set(id,{id,kind:a.kind,action,actor:'manual'});
 }
 for(const [pathId,bs] of bindings){
  m.spend();if(!bs.some(b=>{m.spend();return changed.has(b.sourceId);}))continue;
  const cs=connections.get(pathId)||[];
  if(bs.length!==1||cs.length!==1)fail('exclusive complete access route required','CANDIDATE_UNSUPPORTED',pathId);
  const binding=bs[0],edge=cs[0],path=old.get(pathId),consumer=after.get(binding.sourceId),road=old.get(edge.targetId);
  if(path?.kind!=='accessPath'||road?.kind!=='road'||binding.payload.providerPort.end===edge.payload.sourcePort.end)fail('unsupported access terminals','CANDIDATE_UNSUPPORTED',pathId);
  const port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
  if(!port)fail('missing named entrance','INTERNAL_VERIFICATION_DEFECT',consumer.id);
  const entry={...nwPosePoint(port.point,consumer.geometry.transform),z:0};
  let points=[...path.geometry.points],replacement=edge;
  const k=binding.payload.providerPort.end==='start'?0:points.length-1;
  if(strategy==='direct')points[k]=entry;
  else{
   guard(binding.id);guard(road.id);
   // A resized bent or rotated entrance requires locally admitted routes,
   // including three-point paths produced by intervening transformations.
   const rotated=consumer.geometry.transform.rotation!==0;
   const validateRoutes=axisScale||path.geometry.points.length>2||rotated;
   const stagedFace=axisScale?stage.intent.axisSpace!=='local'&&stage.intent.factorX!==stage.intent.factorY:rotated;
   const directional={bounds:bounds(consumer,m),stagedEntry:true,stagedFace},row=rows.get(edge.id);
   const repair=strategy==='same-provider'?nwAccessGroupSameProvider(path,binding,edge,road,after,0,0,m,directional,true,validateRoutes):
    reviewed===null?nwAccessGroupReassign(path,binding,edge,road,after,0,0,authority,m,directional,true,preferBetter,validateRoutes):
    nwAccessGroupReviewed(path,binding,edge,road,after,0,0,row,m,directional,true,true,validateRoutes);
   if(row)rows.delete(edge.id);
   const roadId=repair.roadId||road.id;
   guard(roadId);points=repair.points;
   replacement={...edge,targetId:roadId,payload:{...edge.payload,targetPort:repair.station}};
   if(roadId!==road.id||validateRoutes&&repair.station.side!==edge.payload.targetPort.side)reassignments.push({connectionId:edge.id,roadId,side:repair.station.side,distance:repair.station.distance});
  }
  if(!equal(points,path.geometry.points,m)){
   check(path.id,'reshape');after.set(pathId,{...path,geometry:{...path.geometry,points}});
   effects.set(path.id,{id:path.id,kind:path.kind,action:'reshape',actor:'automated'});
  }
  if(!equal(replacement,edge,m)){
   check(edge.id,'rebind');check(edge.id,'rebind','automated',{recordOverride:replacement});edges.set(edge.id,replacement);
   effects.set(edge.id,{id:edge.id,kind:edge.kind,action:'rebind',actor:'automated'});
  }
 }
 if(rows.size)fail('unused reviewed alternate','INTERNAL_VERIFICATION_DEFECT');
 if(strategy==='alternate-provider'&&!reassignments.length)fail('no alternate provider required');
 for(const r of w.relations){
  m.spend();if(!effects.has(r.id)&&(effects.has(r.sourceId)||effects.has(r.targetId)))guard(r.id);
 }
 const list=[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 const project={...base,world:{...w,entities:w.entities.map(e=>{m.spend();return after.get(e.id);}),relations:w.relations.map(r=>{m.spend();return edges.get(r.id)||r;})}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:stage.intent,effects:list,evidence,reassignments};
}
function nwScaleRecoveryArgs(request){
 return [(p,m)=>nwStageScaleRoots(p,request,m).project,(p,m)=>nwBuildScale(p,request,m),(p,a,e,m)=>nwVerifyReviewedScaleDelta(p,a,request,{strategy:'direct',reassignments:[]},e,m)];
}
export function nwChooseScale(base,request,m){
 if(request?.allowAccessLoss!==true)return nwChooseScalePreservation(base,request,m);
 const intent=nwNormalizeScaleIntent(request,m),[stage,build,verify]=nwScaleRecoveryArgs(intent);
 return nwChooseTransformAccessLifecycle(base,stage,build,verify,
  (p,m)=>nwChooseScalePreservation(p,intent,m),
  (p,a,plan,e,m)=>nwVerifyReviewedScaleDelta(p,a,intent,plan,e,m),m);
}
function nwChooseScalePreservation(base,request,m){
 const causes=[],refusal=error=>nwIsEngineRefusal(error,'geometry','relationships','access','scale-edit');
 const build=(strategy,meter,better=false)=>{const proposal=nwBuildScale(base,request,meter,strategy,null,better);return {strategy,proposal,plan:{strategy,reassignments:proposal.reassignments}};};
 for(const strategy of ['direct','same-provider','alternate-provider']){
  const before=m.snapshot().spent;let chosen;
  try{chosen=build(strategy,m);}catch(error){if(!refusal(error))throw error;causes.push(nwGetDiagnostic(error));continue;}
  return nwImproveTransformAccess(base,chosen,m,m.snapshot().spent-before,meter=>{
   const changed=new Set();for(const e of chosen.proposal.effects){meter.spend();if(e.actor==='manual'&&e.kind==='building')changed.add(e.id);}
   return nwTransformAccessPaths(base,(bs,cs,es,mm)=>bs.some(r=>{mm.spend();return changed.has(r.sourceId);}),meter);
  },(strategy,meter)=>build(strategy,meter,true),(candidate,meter)=>nwVerifyReviewedScaleDelta(base,candidate.proposal.project,request,candidate.plan,candidate.proposal.effects,meter),refusal);
 }
 throw nwCreateCandidateFailure('Native scaling: no verified preservation candidate',causes);
}

// RE-10D: exact reviewed replay, never discover a new alternate on Apply.
function scalePlan(plan,m){
 m.spend();
 if(!plan||!['direct','same-provider','alternate-provider'].includes(plan.strategy)||
    !Array.isArray(plan.reassignments)||Object.keys(plan).length!==2||
    (plan.strategy==='alternate-provider')!==Boolean(plan.reassignments.length))
  fail('invalid reviewed scale plan','INTERNAL_VERIFICATION_DEFECT');
 const rows=new Map();
 for(const row of plan.reassignments){
  m.spend();
  if(!row||typeof row.connectionId!=='string'||typeof row.roadId!=='string'||
     !Number.isFinite(row.distance)||rows.has(row.connectionId)||Object.keys(row).length!==4)
   fail('invalid reviewed station','INTERNAL_VERIFICATION_DEFECT');
  rows.set(row.connectionId,row);
 }
 return rows;
}
export function nwBuildReviewedScale(base,request,plan,m){
 if(plan?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeScaleIntent(request,m);if(!intent.allowAccessLoss)fail('scale lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build]=nwScaleRecoveryArgs(intent);return nwBuildAccessRecoveryCollection(base,stage,build,plan,m,true);
 }
 scalePlan(plan,m);
 return nwBuildScale(base,request,m,plan.strategy,plan.strategy==='alternate-provider'?plan.reassignments:null);
}
// Independent admission: derive root geometry from the accepted intent, then
// independently inventory exact permitted record differences. Share only
// detached geometry arithmetic and the fixed-station access primitives.
export function nwVerifyReviewedScaleDelta(base,after,request,plan,reported,m){
 if(plan?.strategy==='access-lifecycle-collection'){
  const intent=nwNormalizeScaleIntent(request,m);if(!intent.allowAccessLoss)fail('scale lifecycle not authorized','CONSENT_REQUIRED');
  const [stage,build,verify]=nwScaleRecoveryArgs(intent);return nwVerifyAccessRecoveryCollection(base,after,stage,build,verify,plan,reported,m,true);
 }
 const rows=scalePlan(plan,m),stage=nwStageScaleRoots(base,request,m),a=base.world,b=after.world,axisScale=Object.hasOwn(stage.intent,'factorX');
 const eq=(x,y)=>equal(x,y,m),bad=(msg,id)=>fail(msg,'INTERNAL_VERIFICATION_DEFECT',id);
 if(!eq({...base,world:null},{...after,world:null})||
    !eq({...a,entities:null,relations:null},{...b,entities:null,relations:null})||
    a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)bad('world metadata or lifecycle changed');
 const originals=new Map(),expected=new Map(),expectedEdges=new Map(),bindings=new Map(),connections=new Map();
 const changed=new Set(stage.changedIds),effects=new Map(),actualRows=[];
 for(let i=0;i<a.entities.length;i++){
  m.spend();const old=a.entities[i];originals.set(old.id,old);expected.set(old.id,stage.project.world.entities[i]);
 }
 for(const edge of a.relations){
  m.spend();expectedEdges.set(edge.id,edge);
  const map=edge.kind==='access-binding'?bindings:edge.kind==='connection'?connections:null;
  if(map){const key=edge.kind==='access-binding'?edge.targetId:edge.sourceId,list=map.get(key)||[];list.push(edge);map.set(key,list);}
 }
 const authority=nwCreateAuthority(a,m);
 const require=(id,action,actor='automated',options={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...options});
 const guard=id=>require(id,'rebind','automated',{guard:true});
 const mark=(record,action,actor)=>effects.set(record.id,{id:record.id,kind:record.kind,action,actor});
 for(const id of changed){
  m.spend();const old=originals.get(id),next=expected.get(id),spacing=stage.intent.mode==='spacing';
  require(id,'translate','manual');
  if(!spacing){
   require(id,'reshape','manual');
   if(old.kind==='building'&&!eq(old.payload.ports,next.payload.ports))require(id,'rebind','manual');
  }
  mark(old,spacing?'translate':'reshape','manual');
 }
 for(const [pathId,bs] of bindings){
  m.spend();if(!bs.some(r=>{m.spend();return changed.has(r.sourceId);}))continue;
  const cs=connections.get(pathId)||[];
  if(bs.length!==1||cs.length!==1)bad('unexpected shared access',pathId);
  const binding=bs[0],edge=cs[0],path=originals.get(pathId),consumer=expected.get(binding.sourceId),road=originals.get(edge.targetId);
  if(path?.kind!=='accessPath'||road?.kind!=='road'||binding.payload.providerPort.end===edge.payload.sourcePort.end)bad('unexpected access terminals',pathId);
  const port=consumer.payload.ports.find(p=>{m.spend();return p.key===binding.payload.entrance.key;});
  if(!port)bad('missing reviewed port',consumer.id);
  let points=path.geometry.points.slice(),nextEdge=edge;
  if(plan.strategy==='direct'){
   points[binding.payload.providerPort.end==='start'?0:points.length-1]={...nwPosePoint(port.point,consumer.geometry.transform),z:0};
  }else{
   guard(binding.id);guard(road.id);
   // A resized bent or rotated entrance requires locally admitted routes,
   // including three-point paths produced by intervening transformations.
   const rotated=consumer.geometry.transform.rotation!==0;
   const validateRoutes=axisScale||path.geometry.points.length>2||rotated;
   const stagedFace=axisScale?stage.intent.axisSpace!=='local'&&stage.intent.factorX!==stage.intent.factorY:rotated;
   const directional={bounds:bounds(consumer,m),stagedEntry:true,stagedFace},row=rows.get(edge.id);
   const repair=plan.strategy==='same-provider'?nwAccessGroupSameProvider(path,binding,edge,road,expected,0,0,m,directional,true,validateRoutes):
    nwAccessGroupReviewed(path,binding,edge,road,expected,0,0,row,m,directional,true,true,validateRoutes);
   const roadId=repair.roadId||road.id;
   guard(roadId);
   points=repair.points;nextEdge={...edge,targetId:roadId,payload:{...edge.payload,targetPort:repair.station}};
   if(roadId!==road.id||validateRoutes&&repair.station.side!==edge.payload.targetPort.side){
    actualRows.push({connectionId:edge.id,roadId,side:repair.station.side,distance:repair.station.distance});
    rows.delete(edge.id);
   }
  }
  if(!eq(points,path.geometry.points)){
   require(pathId,'reshape');expected.set(pathId,{...path,geometry:{...path.geometry,points}});mark(path,'reshape','automated');
  }
  if(!eq(edge,nextEdge)){
   require(edge.id,'rebind');require(edge.id,'rebind','automated',{recordOverride:nextEdge});
   expectedEdges.set(edge.id,nextEdge);mark(edge,'rebind','automated');
  }
 }
 if(rows.size||!eq(actualRows,plan.reassignments))bad('reviewed alternate inventory differs');
 for(let i=0;i<a.entities.length;i++){
  m.spend();const old=a.entities[i];if(!eq(expected.get(old.id),b.entities[i]))bad('unexpected entity delta',old.id);
 }
 for(let i=0;i<a.relations.length;i++){
  m.spend();const old=a.relations[i];
  if(!eq(expectedEdges.get(old.id),b.relations[i]))bad('unexpected relationship delta',old.id);
  if(!effects.has(old.id)&&(effects.has(old.sourceId)||effects.has(old.targetId)))guard(old.id);
 }
 const actual=[...effects.values()].sort((x,y)=>{m.spend();return x.id<y.id?-1:x.id>y.id?1:0;});
 if(!eq(actual,reported))bad('reported scale effects differ');
 nwValidateRelationships(after,m);
 return actual;
}

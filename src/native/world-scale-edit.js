import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal,nwCreateCandidateFailure } from './world-diagnostic.js';
import { nwStageScaleRoots } from './world-scale.js';
import { nwGeometryWorldPolygons } from './world-geometry.js';
import { nwPosePoint } from './world-pose.js';
import { nwAccessGroupSameProvider,nwAccessGroupReassign,nwAccessGroupReviewed } from './world-access.js';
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
export function nwBuildScale(base,request,m,strategy='direct',reviewed=null){
 if(!['direct','same-provider','alternate-provider'].includes(strategy))fail('unknown strategy','INTERNAL_VERIFICATION_DEFECT');
 const stage=nwStageScaleRoots(base,request,m),w=base.world,changed=new Set(stage.changedIds);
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
   const directional={bounds:bounds(consumer,m),stagedEntry:true},row=rows.get(edge.id);
   const repair=strategy==='same-provider'?nwAccessGroupSameProvider(path,binding,edge,road,after,0,0,m,directional):
    reviewed===null?nwAccessGroupReassign(path,binding,edge,road,after,0,0,authority,m,directional):
    nwAccessGroupReviewed(path,binding,edge,road,after,0,0,row,m,directional);
   if(row)rows.delete(edge.id);
   const roadId=repair.roadId||road.id;
   guard(roadId);points=repair.points;
   replacement={...edge,targetId:roadId,payload:{...edge.payload,targetPort:repair.station}};
   if(roadId!==road.id)reassignments.push({connectionId:edge.id,roadId,side:repair.station.side,distance:repair.station.distance});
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
export function nwChooseScale(base,request,m){
 const causes=[];
 for(const strategy of ['direct','same-provider','alternate-provider']){
  try{
   const proposal=nwBuildScale(base,request,m,strategy);
   return {strategy,proposal,plan:{strategy,reassignments:proposal.reassignments}};
  }catch(error){
   if(!nwIsEngineRefusal(error,'geometry','relationships','access','scale-edit'))throw error;
   causes.push(nwGetDiagnostic(error));
  }
 }
 throw nwCreateCandidateFailure('Native scaling: no verified preservation candidate',causes);
}

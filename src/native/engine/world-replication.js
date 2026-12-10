// RE-14: bounded area replication and reflection, no road topology copying.
// All reservations are private, deterministic and against the accepted base.
import {nwLedgerDetail} from './world-ledger.js';
import {NwDiagnosticError,nwIsEngineRefusal,nwGetDiagnostic,nwCreateCandidateFailure} from './world-diagnostic.js';
import {NW_LIMITS,nwCreateStructureMeter,nwPlanAddresses,nwParseAddress} from './world-structure.js';
import {nwGroupCanonicalSort} from './world-group-intent.js';
import {nwGeometryWorldPolygons,nwEntranceFacePosition} from './world-geometry.js';
import {nwPoseBasis,nwPosePoint} from './world-pose.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import {nwAccessFrontageProvider,nwAccessRouteScore,nwCompareAccessScores,nwAccessRoadDistance,nwAccessProviderRows} from './world-access.js';
import {nwValidateRelationships,nwWithResearchRouteInventory} from './world-relationships.js';
import {NW_TRANSLATION_MAX} from './world-primitives.js';
// Selection is bounded by world inventory; actual edits share the host work meter.
function nwRepFail(s,code='INVALID_INPUT',ids=[]){throw new NwDiagnosticError(code,'Native replication: '+s,{affectedRecordIds:ids},'replication');}
function nwRepEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
export function nwNormalizeReplication(q,m=nwCreateStructureMeter()){
 m.spend();const keys=['operation','targetIds','mode','dx','dy'];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwRepFail('invalid request fields');
 if(q.operation!=='replicate'||!['copy','copy-mirror-x','copy-mirror-y','mirror-x','mirror-y'].includes(q.mode)||![q.dx,q.dy].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_TRANSLATION_MAX))nwRepFail('invalid mode or displacement');
 if(q.mode.startsWith('mirror-')&&(q.dx||q.dy)||q.mode==='copy'&&!q.dx&&!q.dy)nwRepFail('invalid placement for mode');
 const a=q.targetIds;
 if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||!a.length)nwRepFail('select at least one eligible area');
 if(a.length>NW_LIMITS.entities)nwRepFail('selection exceeds native world entity capacity','RESOURCE_EXHAUSTED');
 m.spend(a.length);if(Reflect.ownKeys(a).length!==a.length+1)nwRepFail('invalid target list');
 const ids=new Set();for(let k=0;k<a.length;k++){m.spend();const d=Object.getOwnPropertyDescriptor(a,String(k)),v=d?.value;if(!d?.enumerable||!Object.hasOwn(d,'value')||typeof v!=='string'||v.length>51||ids.has(v))nwRepFail('invalid or duplicate ID');nwParseAddress(v);ids.add(v);}
 return Object.freeze({operation:'replicate',targetIds:Object.freeze(nwGroupCanonicalSort(ids,x=>x,m)),mode:q.mode,dx:q.dx||0,dy:q.dy||0});
}
function nwRepContext(base,request,m){return nwLedgerDetail(m,'replication-context',()=>nwRepContextBody(base,request,m));}
function nwRepContextBody(base,request,m){
 const i=nwNormalizeReplication(request,m),w=base.world,es=new Map(),inc=new Map(),authority=nwCreateAuthority(w,m),copy=i.mode.startsWith('copy'),axis=i.mode.endsWith('-x')?'x':i.mode.endsWith('-y')?'y':null,rows=[],ids=new Set();
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 for(const r of w.relations){m.spend();for(const id of [r.sourceId,r.targetId]){if(!inc.has(id))inc.set(id,[]);inc.get(id).push(r);}}
 const require=(id,action,actor='manual',opts={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...opts});
 let lo=Infinity,hi=-Infinity;
 for(const id of i.targetIds){
  m.spend();const e=es.get(id),territory=['region','settlement'].includes(e?.kind);if(!e||!['parcel','building','region','settlement'].includes(e.kind)||territory&&!copy)nwRepFail('area copies supported; in-place mirror requires parcels or buildings','UNSUPPORTED_CAPABILITY',[id]);
  require(id,copy?'create':'reshape');
  if(!copy&&e.kind==='building')require(id,'rotate');
  const incident=inc.get(id)||[],owners=incident.filter(r=>['admin-owner','member-of'].includes(r.kind)&&r.sourceId===id),bindings=incident.filter(r=>r.kind==='access-binding'&&r.sourceId===id);
  const incoming=territory?incident.filter(r=>['admin-owner','member-of'].includes(r.kind)&&r.targetId===id):[];
  if(owners.length+bindings.length+incoming.length!==incident.length)nwRepFail('unsupported incident relationship','UNSUPPORTED_CAPABILITY',[id]);
  // Only explicitly selected roots are duplicated. Incoming members
  // outside the selection remain attached to their original territory.
  // Internal outgoing links are remapped during deterministic reservation replay.
  for(const r of owners){m.spend();require(r.id,copy?'create':'rebind','automated',{guard:true});if(copy)require(r.targetId,'create');}
  let path=null,binding=null,connection=null;
  if(e.kind==='building'&&e.payload.functionalClass==='access-required'){
   if(e.payload.ports.length!==1||bindings.length>1)nwRepFail('one named entrance required','UNSUPPORTED_CAPABILITY',[id]);
   if(bindings.length===0){
    // An already disconnected root remains disconnected; no path or binding is allocated.
   }else{
   if(bindings.length!==1||e.payload.ports.length!==1)nwRepFail('one exclusive named entrance required','UNSUPPORTED_CAPABILITY',[id]);
   binding=bindings[0];path=es.get(binding.targetId);
   const rs=inc.get(path?.id)||[],cs=rs.filter(r=>r.kind==='connection'&&r.sourceId===path.id);
   if(path?.kind!=='accessPath'||rs.length!==2||cs.length!==1||ids.has(path.id))nwRepFail('shared or unsupported access route','UNSUPPORTED_CAPABILITY',[id]);
   connection=cs[0];
   require(id,copy?'create':'rebind');require(path.id,copy?'create':'reshape','automated');
   require(binding.id,copy?'create':'rebind','automated',{guard:true});require(connection.id,copy?'create':'rebind','automated');require(connection.targetId,'rebind','automated',{guard:true});
   }
  }else if(bindings.length)nwRepFail('unexpected access binding','UNSUPPORTED_CAPABILITY',[id]);
  for(const rid of [id,...owners.map(r=>r.id),...(path?[path.id,binding.id,connection.id]:[])]){m.spend();if(ids.has(rid))nwRepFail('shared replication records','UNSUPPORTED_CAPABILITY',[rid]);ids.add(rid);}
  if(axis)for(const p of nwGeometryWorldPolygons(e,m))for(const v of p.outer){m.spend();lo=Math.min(lo,v[axis]);hi=Math.max(hi,v[axis]);}
  rows.push({e,owners,path,binding,connection});
 }
 if(copy){
  // Never silently drop a direct restriction on a source or its companion.
  for(const r of [...w.policies.rules,...w.policies.locks]){m.spend();if(ids.has(r.targetId))nwRepFail('explicit policy transfer requires separate admission','AUTHORITY_RESTRICTION',[r.targetId]);}
  if(rows.some(r=>!r.owners.length)){
   const scopes=new Set(w.entities.filter(e=>['region','settlement'].includes(e.kind)).map(e=>e.id));
   for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.action==='create'&&r.decision==='deny')nwRepFail('unresolved creation scope','AUTHORITY_RESTRICTION',[r.targetId]);}
   for(const r of w.policies.locks){m.spend();if(scopes.has(r.targetId)&&r.aspect==='existence')nwRepFail('protected creation scope','AUTHORITY_RESTRICTION',[r.targetId]);}
  }
 }
 if(copy){
  let entityCount=w.entities.length,relationCount=w.relations.length;
  for(const row of rows){m.spend();entityCount+=1+(row.path?1:0);relationCount+=row.owners.length+(row.path?2:0);}
  if(entityCount>NW_LIMITS.entities||relationCount>NW_LIMITS.relations)nwRepFail('copy exceeds native world entity or relation capacity','RESOURCE_EXHAUSTED');
 }
 const reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,copy?[...ids]:[],m);
 return {i,w,es,rows,require,copy,axis,pivot:axis?(lo+hi)/2:0,reservation};
}
function nwRepTransform(c,e,m){
 const world=p=>{m.spend();return {x:(c.axis==='x'?2*c.pivot-p.x:p.x)+c.i.dx||0,y:(c.axis==='y'?2*c.pivot-p.y:p.y)+c.i.dy||0};};
 // Reflect local Y and reverse winding. Reflection of world X is
 // R(pi-theta)F_y; reflection of world Y is R(-theta)F_y.
 const local=p=>{m.spend();return {x:p.x,y:-p.y||0};};
 const ring=(r,fn)=>{const out=r.map(fn);return c.axis?out.reverse():out;};
 const polygons=(ps,fn)=>ps.map(p=>({outer:ring(p.outer,fn),holes:p.holes.map(h=>ring(h,fn))}));
 let geometry,payload=e.payload;
 if(e.kind!=='building')geometry={...e.geometry,polygons:polygons(e.geometry.polygons,world)};
 else{
  const t=e.geometry.transform,position=world(t);
  let rotation=t.rotation;
  if(c.axis){rotation=c.axis==='x'?Math.PI-rotation:-rotation;while(rotation>Math.PI)rotation-=2*Math.PI;while(rotation< -Math.PI)rotation+=2*Math.PI;rotation||=0;}
  geometry={...e.geometry,transform:{...t,...position,rotation},polygons:c.axis?polygons(e.geometry.polygons,local):e.geometry.polygons};
  if(c.axis)payload={...payload,ports:payload.ports.map(p=>({...p,point:local(p.point)}))};
  if(c.axis&&payload.imagePlacement){const p=payload.imagePlacement;payload={...payload,imagePlacement:{...p,y:-p.y||0,uy:-p.uy||0,vy:-p.vy||0,...(p.warp?{warp:{polygons:p.warp.polygons.map(poly=>({outer:[...poly.outer].reverse(),holes:poly.holes.map(ring=>[...ring].reverse())}))}}:{})}};m.spend(3);}
 }
 return {...e,geometry,payload};
}
function nwRepRoute(c,row,building,path,binding,connection,es,m,provider){return nwLedgerDetail(m,'replication-route',()=>nwRepRouteBody(c,row,building,path,binding,connection,es,m,provider));}
function nwRepRouteBody(c,row,building,path,binding,connection,es,m,provider){
 const port=building.payload.ports[0],t=building.geometry.transform,{cos,sin}=nwPoseBasis(t.rotation);let direction=null;
 for(const p of building.geometry.polygons)for(const ring of [p.outer,...p.holes])for(let j=0;j<ring.length;j++){
  m.spend();const a=ring[j],b=ring[(j+1)%ring.length],v=nwEntranceFacePosition(a,b,port.point,m);if(!v)continue;
  if(direction)nwRepFail('ambiguous entrance face','GEOMETRIC_CONFLICT',[building.id]);
  const x=(b.y-a.y)/v.len,y=-(b.x-a.x)/v.len;direction={x:cos*x-sin*y||0,y:sin*x+cos*y||0};
 }
 if(!direction)nwRepFail('entrance face missing','GEOMETRIC_CONFLICT',[building.id]);
 const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of nwGeometryWorldPolygons(building,m))for(const v of p.outer){m.spend();bounds.minX=Math.min(bounds.minX,v.x);bounds.maxX=Math.max(bounds.maxX,v.x);bounds.minY=Math.min(bounds.minY,v.y);bounds.maxY=Math.max(bounds.maxY,v.y);}
 let best=null;const causes=[];
 const roads=c.routeInventory&&!provider?nwAccessProviderRows(es,nwPosePoint(port.point,t),m).map(row=>{m.spend();return row.road;}):provider?[es.get(provider)]:es.values();
 for(const road of roads){
  m.spend();if(road?.kind!=='road')continue;
  if(c.routeInventory&&best){
   // A route cannot be shorter than doorway-to-corridor distance. Keep all
   // ties and a conservative floating-point margin; no search-radius policy.
   const entry=nwPosePoint(port.point,t);
   const lower=nwAccessRoadDistance(entry,road,es,m),length=best.score.length;
   const margin=1e-7*Math.max(1,Math.abs(entry.x),Math.abs(entry.y),length,Number.isFinite(lower)?lower:1);
   if(lower>length+margin){nwLedgerDetail(m,'replication-provider-pruned',()=>{});continue;}
  }
  try{
   c.require(road.id,'rebind','automated',{guard:true});
   c.require(row.connection.id,c.copy?'create':'rebind','automated',{recordOverride:{...row.connection,targetId:road.id}});
   const route=nwLedgerDetail(m,'replication-provider',()=>nwAccessFrontageProvider(path,binding,connection,road,es,direction,bounds,m,null,c.searchRadius??null));
   const score=nwAccessRouteScore(route.points,road.id,row.connection.targetId,m);
   if(!best||nwCompareAccessScores(score,best.score)<0)best={route,score};
  }catch(e){if(!nwIsEngineRefusal(e,'access','geometry','relationships','authority'))throw e;if(causes.length<16)causes.push(nwGetDiagnostic(e));}
 }
 if(!best)throw nwCreateCandidateFailure('Native replication: no verified access route',causes);
 return best.route;
}
function nwRepRecords(c,m,plan=null){return nwLedgerDetail(m,'replication-records',()=>nwRepRecordsBody(c,m,plan));}
function nwRepRecordsBody(c,m,plan){
 const idMap=new Map(c.reservation.addresses.map(r=>{m.spend();return [r.key,r.id];})),id=x=>c.copy?idMap.get(x):x,es=new Map(c.es),entities=new Map(),relations=new Map(),providers=[],reviewedProviders=new Map();
 if(plan)for(const p of plan.providers){m.spend();if(reviewedProviders.has(p.sourceId))nwRepFail('duplicate reviewed route','INTERNAL_VERIFICATION_DEFECT');reviewedProviders.set(p.sourceId,p.roadId);}
 for(const row of c.rows){
  const e=nwRepTransform(c,row.e,m),next=c.copy?{...e,id:id(e.id),origin:'authored'}:e;
  es.set(next.id,next);entities.set(next.id,next);
 }
 for(const row of c.rows){
  m.spend();const building=entities.get(id(row.e.id));
  if(c.copy)for(const r of row.owners){
   m.spend();const targetId=idMap.get(r.targetId)??r.targetId;
   relations.set(id(r.id),{...r,id:id(r.id),sourceId:building.id,targetId});
  }
  if(!row.path)continue;
  const path=c.copy?{...row.path,id:id(row.path.id),origin:'reconstructed'}:row.path;
  const binding={...row.binding,id:id(row.binding.id),sourceId:building.id,targetId:path.id};
  const edge={...row.connection,id:id(row.connection.id),sourceId:path.id};
  const provider=reviewedProviders.get(row.e.id);
  if(plan&&!provider)nwRepFail('reviewed route missing','INTERNAL_VERIFICATION_DEFECT');
  // All copied buildings are staged above; this private obstacle map stays
  // unchanged throughout each route search. Apply builds its own inventory.
  const findRoute=()=>nwRepRoute(c,row,building,path,binding,edge,es,m,provider);
  const route=c.routeInventory?nwWithResearchRouteInventory(m,es,c.routeInventory,findRoute):findRoute();
  const nextPath={...path,geometry:{...path.geometry,points:route.points}},nextEdge={...edge,targetId:route.roadId,payload:{...edge.payload,targetPort:route.station}};
  if(!c.copy)c.require(row.connection.id,'rebind','automated',{recordOverride:nextEdge});
  entities.set(path.id,nextPath);relations.set(edge.id,nextEdge);if(c.copy)relations.set(binding.id,binding);
  providers.push({sourceId:row.e.id,roadId:route.roadId,station:route.station});
 }
 const expected={strategy:'replication',reservation:c.reservation,providers};
 if(plan&&!nwRepEq(plan,expected,m))nwRepFail('reviewed reservation or station differs','INTERNAL_VERIFICATION_DEFECT');
 const effects=[];
 for(const e of entities.values()){m.spend();const old=c.es.get(e.id);if(c.copy||!nwRepEq(old,e,m))effects.push({id:e.id,kind:e.kind,action:c.copy?'create':'reshape',actor:e.kind==='accessPath'?'automated':'manual'});}
 const oldRelations=new Map(c.w.relations.map(r=>[r.id,r]));
 for(const r of relations.values()){m.spend();if(c.copy||!nwRepEq(oldRelations.get(r.id),r,m))effects.push({id:r.id,kind:r.kind,action:c.copy?'create':'rebind',actor:'automated'});}
 if(!effects.length)nwRepFail('no actual replication change');
 return {entities,relations,plan:expected,effects:nwGroupCanonicalSort(effects,e=>e.id,m)};
}
function nwRepBuild(base,c,records,m){
 const w=c.w,mergeRecords=(old,updates)=>c.copy?[...old,...updates.values()]:old.map(e=>{m.spend();return updates.get(e.id)||e;});
 const project={...base,world:{...w,allocation:c.copy?c.reservation.allocation:w.allocation,entities:mergeRecords(w.entities,records.entities),relations:mergeRecords(w.relations,records.relations)}};
 const evidence=nwValidateRelationships(project,m);return {project,intent:c.i,effects:records.effects,evidence};
}
function nwRepRadius(c,radius,routeInventory=null){if(routeInventory!==null&&!['bounds','grid'].includes(routeInventory))nwRepFail('invalid route inventory');c.routeInventory=c.i.mode==='copy'?routeInventory:null;if(radius!==null&&(!Number.isFinite(radius)||radius<=0))nwRepFail('invalid research search radius');c.searchRadius=c.i.mode==='copy'?radius:null;return c;}
export function nwChooseReplication(base,i,m,radius=null,routeInventory=null){const c=nwRepRadius(nwRepContext(base,i,m),radius,routeInventory),records=nwRepRecords(c,m);return {plan:records.plan,proposal:nwRepBuild(base,c,records,m)};}
export function nwBuildReviewedReplication(base,i,plan,m,radius=null,routeInventory=null){const c=nwRepRadius(nwRepContext(base,i,m),radius,routeInventory);return nwRepBuild(base,c,nwRepRecords(c,m,plan),m);}
export function nwVerifyReplicationDelta(base,after,i,plan,reported,m,radius=null,routeInventory=null){
 const c=nwRepRadius(nwRepContext(base,i,m),radius,routeInventory),records=nwRepRecords(c,m,plan),w=after.world;
 const bad=s=>nwRepFail(s,'INTERNAL_VERIFICATION_DEFECT');
 if(!nwRepEq({...base,world:null},{...after,world:null},m)||!nwRepEq({...c.w,allocation:null,entities:null,relations:null},{...w,allocation:null,entities:null,relations:null},m)||!nwRepEq(w.allocation,c.copy?c.reservation.allocation:c.w.allocation,m))bad('metadata or allocation differs');
 for(const [before,actual,updates] of [[c.w.entities,w.entities,records.entities],[c.w.relations,w.relations,records.relations]]){
  const expected=new Map(before.map(e=>[e.id,e]));for(const [id,r] of updates){m.spend();if(c.copy&&expected.has(id))bad('copy reused identity');expected.set(id,r);}
  if(actual.length!==expected.size)bad('record count differs');
  for(const e of actual){m.spend();if(!expected.has(e.id)||!nwRepEq(expected.get(e.id),e,m))bad('record differs');expected.delete(e.id);}
  if(expected.size)bad('missing record');
 }
 if(!nwRepEq(records.effects,reported,m))bad('effect inventory differs');nwValidateRelationships(after,m);return records.effects;
}

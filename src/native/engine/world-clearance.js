import { NW_TRANSLATION_MAX } from './world-primitives.js';
import { NwDiagnosticError } from './world-diagnostic.js';
// NW-05 B: bounded explicit retirement and exact obstruction-driven clearance.
import { nwCreateStructureMeter,nwIsProceduralOrigin,NW_LIMITS } from './world-structure.js';
import { nwGeometryWorldPolygons,nwGeometryPolygonsContact,nwGeometryPathHitsPolygons } from './world-geometry.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwBuildTranslation } from './world-transformation.js';
import { nwStageGroupRoots } from './world-group-translation.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwVerifyTranslationDelta } from './world-transaction-delta.js';
export const NW_CLEARANCE_LIMIT=8;
function nwClearFail(s,code='CANDIDATE_UNAVAILABLE',evidence={}){throw new NwDiagnosticError(code,('Native clearance: '+s).slice(0,1000),evidence,'clearance');}
function nwClearSorted(items){return [...items].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
function nwClearEqual(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwClearIndex(w,m){
 const es=new Map(),bindings=new Map(),consumers=new Map(),bridges=[];
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan')bridges.push(e);}
 for(const r of w.relations){m.spend();if(r.kind==='access-binding'){bindings.set(r.sourceId,r);const list=consumers.get(r.targetId)||[];list.push(r.sourceId);consumers.set(r.targetId,list);}}
 return {es,bindings,consumers,bridges};
}
export function nwNormalizeClearance(q){
 if(q?.operation==='group-retire'){
  const keys=['operation','targetIds'];
  if(![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwClearFail('invalid group retirement fields','INVALID_INPUT');
  const ids=q.targetIds;
  if(!Array.isArray(ids)||Object.getPrototypeOf(ids)!==Array.prototype||ids.length<2||ids.length>NW_LIMITS.entities||Reflect.ownKeys(ids).length!==ids.length+1)nwClearFail('require at least two distinct retirement roots','INVALID_INPUT');
  const seen=new Set();
  for(let j=0;j<ids.length;j++){const d=Object.getOwnPropertyDescriptor(ids,String(j)),id=d?.value;if(!d?.enumerable||!Object.hasOwn(d,'value')||typeof id!=='string'||!id.length||id.length>51||seen.has(id))nwClearFail('invalid or duplicate retirement root','INVALID_INPUT');seen.add(id);}
  return Object.freeze({operation:'group-retire',targetIds:Object.freeze([...seen].sort())});
 }
 if(!q||typeof q.targetId!=='string'||!['retire','adaptive-move'].includes(q.operation))nwClearFail('unsupported intent','INVALID_INPUT');
 if(q.operation==='retire')return Object.freeze({operation:q.operation,targetId:q.targetId});
 if(!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwClearFail('invalid or zero displacement','INVALID_INPUT');
 return Object.freeze({operation:q.operation,targetId:q.targetId,dx:q.dx||0,dy:q.dy||0});
}
function nwClearShift(p,i){return {...p,x:p.x+i.dx||0,y:p.y+i.dy||0};}
function nwClearMovedBuilding(target,i){return {...target,geometry:{...target.geometry,transform:nwClearShift(target.geometry.transform,i)}};}
function nwClearMovedPath(path,binding,i){
 const points=[...path.geometry.points],k=binding.payload.providerPort.end==='start'?0:points.length-1;
 points[k]=nwClearShift(points[k],i);
 return {...path,geometry:{...path.geometry,points}};
}
function nwClearBlockers(w,intent,index,m,routePoints=null){
 const {es,bindings,consumers}=index,target=es.get(intent.targetId);
 if(target?.kind!=='building')nwClearFail('adaptive move requires a selected building','CANDIDATE_UNSUPPORTED');
 const moved=nwClearMovedBuilding(target,intent),polys=nwGeometryWorldPolygons(moved,m);
 const binding=bindings.get(target.id),path=binding?es.get(binding.targetId):null;
 if(path&&path.kind!=='accessPath')nwClearFail('unsupported selected access provider','CANDIDATE_UNSUPPORTED');
 const movedPath=path?(routePoints?{...path,geometry:{...path.geometry,points:routePoints}}:nwClearMovedPath(path,binding,intent)):null,roots=new Set();
 if(routePoints&&!path)nwClearFail('reviewed route has no selected access path','INTERNAL_VERIFICATION_DEFECT');
 for(const e of w.entities){
  m.spend();if(e.id===target.id||e.id===path?.id)continue;
  if(e.kind==='building'){
   const other=nwGeometryWorldPolygons(e,m);
   if(nwGeometryPolygonsContact(polys,other,m)||movedPath&&nwGeometryPathHitsPolygons(movedPath.geometry.points,movedPath.payload.width/2,other,m))roots.add(e.id);
  }else if(e.kind==='accessPath'&&nwGeometryPathHitsPolygons(e.geometry.points,e.payload.width/2,polys,m)){
   const owners=consumers.get(e.id)||[];
   if(owners.length!==1||owners[0]===target.id)nwClearFail('obstructing independent or shared access path requires later route capability','CANDIDATE_UNSUPPORTED');
   roots.add(owners[0]);
  }
  if(roots.size>NW_CLEARANCE_LIMIT)nwClearFail('bounded obstruction count exceeded');
 }
 return [...roots].sort();
}
// The root list is determined by exact intent/contact, not by speculative
// deletion trials. An exclusive generated access companion may be retired;
// all other dependencies are preserved or the entire operation refuses.
export function nwPlanClearance(base,intent,m=nwCreateStructureMeter(),routePoints=null){
 const w=base.world,index=nwClearIndex(w,m),{es,bindings,consumers}=index,target=es.get(intent.targetId);
 if(intent.operation==='group-retire'){
  const roots=nwNormalizeClearance(intent).targetIds,selected=new Set(roots),authority=nwCreateAuthority(w,m);
  for(const id of roots){
   m.spend();const e=es.get(id);
   if(!e||!['parcel','building','road','junction'].includes(e.kind))nwClearFail('unsupported or missing retirement root: '+id,'INVALID_INPUT',{affectedRecordIds:[id]});
   if(e.kind==='road')for(const endpoint of [e.payload.startId,e.payload.endId]){m.spend();nwRequireAuthority(authority,{id:endpoint,actor:'manual',action:'detach'},{guard:true});}
  }
  for(const e of w.entities){m.spend();if(e.kind==='road'&&!selected.has(e.id)&&(selected.has(e.payload.startId)||selected.has(e.payload.endId)))nwClearFail('selected junction has a surviving incident road','RELATIONSHIP_CONFLICT',{affectedRecordIds:[e.id]});}
  // Existing retirement closure rejects surviving dependents, checks
  // original-world authority for all explicit and companion records, and
  // never selects additional demolition roots or searches for alternatives.
  return nwClearRetirement(w,index,roots,false,m,false,null,true);
 }
 if(!target||!['parcel','building'].includes(target.kind))nwClearFail('select a parcel or building','INVALID_INPUT');
 const adaptive=intent.operation==='adaptive-move';
 const roots=adaptive?nwClearBlockers(w,intent,index,m,routePoints):[target.id];
 return nwClearRetirement(w,index,roots,adaptive,m);
}
// Road clearance is limited to actual destination footprints of the
// selected road and any incident roads reshaped by its moved junctions.
export function nwPlanRoadClearance(base,i,m=nwCreateStructureMeter()){
 if(i.allowClearance!==true)nwClearFail('road clearance not authorized','CONSENT_REQUIRED');
 const w=base.world,index=nwClearIndex(w,m),target=index.es.get(i.targetId);
 if(!target||!['road','junction'].includes(target.kind))nwClearFail('road clearance requires road or junction','CANDIDATE_UNSUPPORTED');
 if(target.kind==='road'&&target.geometry.interior.length)nwClearFail('curved road translation not yet supported','CANDIDATE_UNSUPPORTED');
 const moved=new Set(target.kind==='road'?[target.payload.startId,target.payload.endId]:[target.id]),corridors=[];
 const position=id=>{const p=index.es.get(id).geometry.position;return moved.has(id)?nwClearShift(p,i):p;};
 for(const e of w.entities){
  m.spend();if(e.kind!=='road'||!moved.has(e.payload.startId)&&!moved.has(e.payload.endId))continue;
  if(e.geometry.interior.length)nwClearFail('curved incident road clearance not yet supported','CANDIDATE_UNSUPPORTED');
  corridors.push({points:[position(e.payload.startId),position(e.payload.endId)],radius:e.payload.width/2});
 }
 const roots=[];
 for(const e of w.entities){
  m.spend();if(e.kind!=='building')continue;
  const ps=nwGeometryWorldPolygons(e,m);
  if(corridors.some(c=>{m.spend();return nwGeometryPathHitsPolygons(c.points,c.radius,ps,m);})){
   roots.push(e.id);if(roots.length>NW_CLEARANCE_LIMIT)nwClearFail('bounded obstruction count exceeded');
  }
 }
 if(!roots.length)nwClearFail('no road footprint obstruction to retire');
 return nwClearRetirement(w,index,roots.sort(),true,m,true);
}
// RE-7D3: exact simultaneous destination footprints only. Do not infer
// demolition from stale pre-move routes, or try speculative removal subsets.
// Explicit opt-in; group-required records cannot be retirement candidates.
export function nwPlanGroupClearance(base,intent,allowClearance,m=nwCreateStructureMeter()){
 if(allowClearance!==true)nwClearFail('group clearance not authorized','CONSENT_REQUIRED');
 const w=base.world,index=nwClearIndex(w,m),{inventory,after}=nwStageGroupRoots(base,intent,m);
 const protectedIds=new Set(inventory.protectedIds),selected=new Set(inventory.intent.targetIds),movedBuildings=[],corridors=[],roots=[];
 for(const e of inventory.mandatoryEffects){
  m.spend();protectedIds.add(e.id);
  if(e.kind==='building')movedBuildings.push({id:e.id,polygons:nwGeometryWorldPolygons(after.get(e.id),m)});
 }
 for(const row of inventory.affectedRoads){
  m.spend();const road=after.get(row.id);
  if(road.geometry.interior.length)nwClearFail('curved incident road clearance not yet supported','CANDIDATE_UNSUPPORTED');
  corridors.push({points:[after.get(row.startId).geometry.position,after.get(row.endId).geometry.position],radius:road.payload.width/2});
 }
 for(const e of w.entities){
  m.spend();if(e.kind!=='building')continue;
  const polys=nwGeometryWorldPolygons(after.get(e.id),m);
  const roadContact=corridors.some(c=>{m.spend();return nwGeometryPathHitsPolygons(c.points,c.radius,polys,m);});
  if(selected.has(e.id)){
   if(roadContact)nwClearFail('protected group root intersects destination road: '+e.id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[e.id]});
   continue;
  }
  const buildingContact=movedBuildings.some(b=>{m.spend();return nwGeometryPolygonsContact(b.polygons,polys,m);});
  if(roadContact||buildingContact){
   if(protectedIds.has(e.id))nwClearFail('protected group obstruction: '+e.id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[e.id]});
   roots.push(e.id);if(roots.length>NW_CLEARANCE_LIMIT)nwClearFail('bounded obstruction count exceeded');
  }
 }
 if(!roots.length)nwClearFail('no group destination footprint obstruction to retire');
 return nwClearRetirement(w,index,roots.sort(),true,m,true,protectedIds);
}
// Rotation supplies detached exact destination records. Retirement policy and
// companion closure remain shared with the established clearance engine.
export function nwPlanRotationClearance(base,destination,protectedIds,m){
 const index=nwClearIndex(base.world,m),after=new Map(destination.map(e=>{m.spend();return [e.id,e];})),corridors=[],buildings=[],roots=[];
 for(const e of base.world.entities){
  m.spend();const next=after.get(e.id);
  if(e.kind==='building'&&protectedIds.has(e.id))buildings.push(nwGeometryWorldPolygons(next,m));
  if(e.kind==='road'){
   const endpoints=[e.payload.startId,e.payload.endId];
   const changed=endpoints.some(id=>{m.spend();return !nwClearEqual(index.es.get(id),after.get(id),m);})||!nwClearEqual(e,next,m);
   if(changed)corridors.push({points:[after.get(e.payload.startId).geometry.position,...next.geometry.interior,after.get(e.payload.endId).geometry.position],radius:e.payload.width/2});
  }
 }
 for(const e of base.world.entities){
  m.spend();if(e.kind!=='building')continue;
  const ps=nwGeometryWorldPolygons(after.get(e.id),m);
  const contact=corridors.some(c=>{m.spend();return nwGeometryPathHitsPolygons(c.points,c.radius,ps,m);})||!protectedIds.has(e.id)&&buildings.some(p=>{m.spend();return nwGeometryPolygonsContact(p,ps,m);});
  if(!contact)continue;
  if(protectedIds.has(e.id))nwClearFail('selected rotation root intersects destination geometry','AUTHORITY_RESTRICTION',{affectedRecordIds:[e.id]});
  roots.push(e.id);if(roots.length>NW_CLEARANCE_LIMIT)nwClearFail('bounded obstruction count exceeded');
 }
 if(!roots.length)nwClearFail('no rotation destination footprint obstruction to retire');
 return nwClearRetirement(base.world,index,roots.sort(),true,m,true,protectedIds);
}
function nwClearRetirement(w,index,roots,adaptive,m,roadClearance=false,protectedIds=null,groupRetire=false){
 const {es,bindings,consumers}=index,remove=new Map();
 for(const id of roots){
  m.spend();const e=es.get(id);
  if(protectedIds?.has(id))nwClearFail('protected group root: '+id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[id]});
  if(!e||adaptive&&(e.kind!=='building'||!nwIsProceduralOrigin(e.origin)))nwClearFail('authored or ineligible obstruction: '+id,'AUTHORITY_RESTRICTION');
  remove.set(id,{id,kind:e.kind,action:'retire',actor:adaptive?'automated':'manual'});
  const b=bindings.get(id);
  if(b){
   const path=es.get(b.targetId);
   if(path?.kind!=='accessPath'||!nwIsProceduralOrigin(path.origin)||consumers.get(path.id)?.length!==1)nwClearFail('protected or unsupported access companion','AUTHORITY_RESTRICTION');
   remove.set(path.id,{id:path.id,kind:path.kind,action:'retire',actor:'automated'});
  }
 }
 if(!adaptive)for(const b of index.bridges){m.spend();const ids=b.geometry.intervals.map(a=>a.carrierId);if(!ids.some(id=>remove.has(id)))continue;if(!ids.every(id=>remove.has(id)))nwClearFail('bridge has surviving carriers; retire one road with its supported span trim or select the complete route','RELATIONSHIP_CONFLICT',{affectedRecordIds:[b.id,...ids].slice(0,32)});nwRequireAuthority(nwCreateAuthority(w,m),{id:b.id,actor:'automated',action:'retire'},{defaultAllowed:true,guard:true});remove.set(b.id,{id:b.id,kind:'bridgeSpan',action:'retire',actor:'automated'});}
 for(const r of w.relations){
  m.spend();const source=remove.get(r.sourceId),dest=remove.get(r.targetId);
  if(!source&&!dest)continue;
  if(groupRetire&&(source&&['road','junction'].includes(source.kind)||dest&&['road','junction'].includes(dest.kind))&&!(r.kind==='connection'&&source?.kind==='accessPath'&&dest?.kind==='road'))nwClearFail('road or junction has surviving or unsupported dependent relationship','RELATIONSHIP_CONFLICT',{affectedRecordIds:[r.id]});
  if(r.kind==='access-binding'&&(!source||!dest))nwClearFail('surviving required access would be detached','RELATIONSHIP_CONFLICT');
  if(!['admin-owner','member-of','access-binding','connection'].includes(r.kind)||!source)nwClearFail('unsupported retirement dependency','CANDIDATE_UNSUPPORTED');
  remove.set(r.id,{id:r.id,kind:r.kind,action:'retire',actor:'automated'});
 }
 if(protectedIds)for(const id of remove.keys()){m.spend();if(protectedIds.has(id))nwClearFail('protected group companion: '+id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[id]});}
 const authority=nwCreateAuthority(w,m);
 for(const e of remove.values()){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 if(roadClearance)for(const r of w.relations){
  m.spend();if(r.kind==='connection'&&remove.has(r.id))nwRequireAuthority(authority,{id:r.targetId,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});
 }
 // Policy rows cannot dangle after retirement. Explicit row removal is
 // separate owner action, never silently done by the clearance engine.
 for(const r of w.policies.rules){m.spend();if(remove.has(r.targetId))nwClearFail('explicit policy on retiring record requires separate owner action','AUTHORITY_RESTRICTION');}
 return Object.freeze({roots:Object.freeze(roots),effects:Object.freeze(nwClearSorted(remove.values()).map(e=>Object.freeze(e)))});
}
export function nwClearStrip(base,plan,m){
 const ids=new Set(plan.effects.map(e=>e.id)),w=base.world;
 return {...base,world:{...w,entities:w.entities.filter(e=>{m.spend();return !ids.has(e.id);}),relations:w.relations.filter(r=>{m.spend();return !ids.has(r.id);})}};
}
export function nwBuildClearance(base,intent,plan,m=nwCreateStructureMeter()){
 const stripped=nwClearStrip(base,plan,m);
 if(['retire','group-retire'].includes(intent.operation)){
  const evidence=nwValidateRelationships(stripped,m);
  return {project:stripped,intent,effects:plan.effects,evidence};
 }
 const moved=nwBuildTranslation(stripped,intent,m);
 return {project:moved.project,intent,effects:nwClearSorted([...plan.effects,...moved.effects]),evidence:moved.evidence};
}
// Independently inventory actual absent records, bind exact eligible roots,
// verify remaining facts and exact requested translation. Never search on Apply.
export function nwVerifyClearanceDelta(base,after,intent,plan,reported,m=nwCreateStructureMeter()){
 const expected=nwPlanClearance(base,intent,m);
 if(!nwClearEqual(plan,expected,m))nwClearFail('retirement plan differs','INTERNAL_VERIFICATION_DEFECT');
 const actualIds=new Set(),beforeIds=new Set(),actualRemoved=[];
 for(const e of [...after.world.entities,...after.world.relations]){m.spend();if(actualIds.has(e.id))nwClearFail('duplicate record','INTERNAL_VERIFICATION_DEFECT');actualIds.add(e.id);}
 for(const e of [...base.world.entities,...base.world.relations]){m.spend();beforeIds.add(e.id);if(!actualIds.has(e.id))actualRemoved.push(e.id);}
 if([...actualIds].some(id=>!beforeIds.has(id))||!nwClearEqual(actualRemoved.sort(),expected.effects.map(e=>e.id).sort(),m))nwClearFail('actual retirement inventory differs','INTERNAL_VERIFICATION_DEFECT');
 const stripped=nwClearStrip(base,expected,m);
 if(['retire','group-retire'].includes(intent.operation)){
  if(!nwClearEqual(stripped,after,m)||!nwClearEqual(expected.effects,reported,m))nwClearFail('unrelated fact or effect changed','INTERNAL_VERIFICATION_DEFECT');
 }else{
  const retireIds=new Set(expected.effects.map(e=>e.id)),movement=reported.filter(e=>!retireIds.has(e.id));
  const actual=nwVerifyTranslationDelta(stripped,after,intent,movement,m);
  if(!nwClearEqual(nwClearSorted([...expected.effects,...actual]),reported,m))nwClearFail('effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
  const idx=nwClearIndex(stripped.world,m),old=idx.es.get(intent.targetId),next=new Map(after.world.entities.map(e=>[e.id,e]));
  if(!nwClearEqual(nwClearMovedBuilding(old,intent),next.get(old.id),m))nwClearFail('requested building displacement differs','INTERNAL_VERIFICATION_DEFECT');
  const binding=idx.bindings.get(old.id);
  if(binding){const path=idx.es.get(binding.targetId);if(!nwClearEqual(nwClearMovedPath(path,binding,intent),next.get(path.id),m))nwClearFail('selected path adjustment differs','INTERNAL_VERIFICATION_DEFECT');}
 }
 nwValidateRelationships(after,m);
 return reported;
}

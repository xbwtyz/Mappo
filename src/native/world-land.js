import { NwDiagnosticError } from './world-diagnostic.js';
// NW-05 A: explicitly authored rectangular land; no automatic clearance.
import { nwCreateStructureMeter,nwPlanAddresses,NW_LIMITS } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
function nwLandFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,('Native land: '+s).slice(0,1000),evidence,'land');}
function nwLandNumber(v){if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>NW_LIMITS.coordinate)nwLandFail('invalid coordinate');return v||0;}
function nwLandBounds(q){
 const b={minX:nwLandNumber(q.minX),minY:nwLandNumber(q.minY),maxX:nwLandNumber(q.maxX),maxY:nwLandNumber(q.maxY)};
 if(b.maxX-b.minX<0.01||b.maxY-b.minY<0.01)nwLandFail('rectangle must have positive dimensions of at least 0.01 m');
 return b;
}
function nwLandRectangle(b){return {kind:'area',z:0,polygons:[{outer:[{x:b.minX,y:b.minY},{x:b.maxX,y:b.minY},{x:b.maxX,y:b.maxY},{x:b.minX,y:b.maxY}],holes:[]}]};}
function nwLandExistingRectangle(e){
 const ps=e.geometry.polygons;if(ps.length!==1||ps[0].holes.length||ps[0].outer.length!==4)nwLandFail('subdivision requires an axis-aligned rectangle without holes','UNSUPPORTED_CAPABILITY');
 const p=ps[0].outer,b=nwLandBounds({minX:Math.min(...p.map(v=>v.x)),minY:Math.min(...p.map(v=>v.y)),maxX:Math.max(...p.map(v=>v.x)),maxY:Math.max(...p.map(v=>v.y))});
 const expected=nwLandRectangle(b).polygons[0].outer;
 if(!expected.every(v=>p.some(w=>v.x===w.x&&v.y===w.y)))nwLandFail('subdivision requires an axis-aligned rectangle','UNSUPPORTED_CAPABILITY');
 return b;
}
function nwLandTarget(w,id,m){let target;for(const e of w.entities){m.spend();if(e.id===id)target=e;}if(target?.kind!=='parcel')nwLandFail('select an independent parcel');return target;}
function nwLandScope(w,target,split,m){
 const incident=[],authority=nwCreateAuthority(w,m);
 for(const r of w.relations){m.spend();if(target&&(r.sourceId===target.id||r.targetId===target.id))incident.push(r);}
 if(target){
  nwRequireAuthority(authority,{id:target.id,actor:'manual',action:'reshape'});
  for(const r of incident){m.spend();nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
  // Explicit direct rows on a split need lineage-aware transfer, not
  // implicit duplication or loss. Keep this narrower capability closed.
  if(split){
   const ids=new Set([target.id,...incident.map(r=>r.id)]);
   for(const r of w.policies.rules){m.spend();if(ids.has(r.targetId))nwLandFail('explicit subdivision policy transfer unsupported','AUTHORITY_RESTRICTION');}
   for(const l of w.policies.locks){m.spend();if(ids.has(l.targetId))nwLandFail('protected subdivision record','AUTHORITY_RESTRICTION');}
   for(const r of incident){m.spend();nwRequireAuthority(authority,{id:r.targetId,actor:'manual',action:'create'});}
  }
 }else{
  // No owner-selection or spatial policy mode yet; creation into a world
  // with an explicit create-scope restriction stays conservatively closed.
  const scopes=new Set(w.entities.filter(e=>['region','settlement'].includes(e.kind)).map(e=>e.id));
  for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.action==='create'&&r.decision==='deny')nwLandFail('creation scope permission unresolved','AUTHORITY_RESTRICTION');}
  for(const l of w.policies.locks){m.spend();if(scopes.has(l.targetId)&&l.aspect==='existence')nwLandFail('protected creation scope','AUTHORITY_RESTRICTION');}
 }
 if(split&&incident.some(r=>r.kind!=='admin-owner'||r.sourceId!==target.id))nwLandFail('unsupported subdivision relationship','UNSUPPORTED_CAPABILITY');
 return incident;
}
export function nwNormalizeLandIntent(q){
 if(!q||!['create','reshape','split'].includes(q.operation))nwLandFail('unsupported land operation','UNSUPPORTED_CAPABILITY');
 const operation=q.operation,targetId=operation==='create'?null:q.targetId;
 if(operation!=='create'&&typeof targetId!=='string')nwLandFail('select an independent parcel');
 if(operation==='split'){
  if(!['x','y'].includes(q.axis))nwLandFail('invalid cut axis');
  return Object.freeze({operation,targetId,axis:q.axis,cut:nwLandNumber(q.cut)});
 }
 return Object.freeze({operation,targetId,...nwLandBounds(q)});
}
// Reservation is computed only by the trusted host against its exact base.
export function nwReserveLand(base,intent,m){
 const w=base.world,target=intent.operation==='create'?null:nwLandTarget(w,intent.targetId,m);
 const incident=nwLandScope(w,target,intent.operation==='split',m);
 const keys=intent.operation==='reshape'?[]:['parcel',...(intent.operation==='split'&&incident.length?['owner']:[])];
 const namespace=w.allocation.namespaces[0].namespace;
 return nwPlanAddresses(w.allocation,namespace,keys,m);
}
function nwLandId(reservation,key){return reservation.addresses.find(a=>a.key===key)?.id;}
function nwLandHalves(target,intent){
 const b=nwLandExistingRectangle(target),lo=intent.axis==='x'?'minX':'minY',hi=intent.axis==='x'?'maxX':'maxY';
 if(intent.cut-b[lo]<0.01||b[hi]-intent.cut<0.01)nwLandFail('cut must be strictly inside the parcel','GEOMETRIC_CONFLICT',{affectedRecordIds:[target.id]});
 return [nwLandRectangle({...b,[hi]:intent.cut}),nwLandRectangle({...b,[lo]:intent.cut})];
}
export function nwBuildLand(base,intent,reservation,m=nwCreateStructureMeter()){
 const w=base.world,target=intent.operation==='create'?null:nwLandTarget(w,intent.targetId,m);
 const incident=nwLandScope(w,target,intent.operation==='split',m),effects=[],entities=[],relations=[...w.relations];
 let continuation=null,addition=null;
 if(intent.operation==='reshape')continuation={...target,geometry:nwLandRectangle(intent)};
 if(intent.operation==='create')addition={id:nwLandId(reservation,'parcel'),kind:'parcel',origin:'authored',geometry:nwLandRectangle(intent),payload:{role:'independent'}};
 if(intent.operation==='split'){
  const [first,second]=nwLandHalves(target,intent);
  continuation={...target,geometry:first};addition={...target,id:nwLandId(reservation,'parcel'),origin:'authored',geometry:second};
  if(incident.length){const owner={...incident[0],id:nwLandId(reservation,'owner'),sourceId:addition.id};relations.push(owner);effects.push({id:owner.id,kind:owner.kind,action:'create'});}
 }
 if(continuation&&JSON.stringify(continuation.geometry)===JSON.stringify(target.geometry))nwLandFail('no actual reshape');
 for(const e of w.entities){m.spend();entities.push(continuation&&e.id===target.id?continuation:e);}
 if(continuation)effects.push({id:target.id,kind:'parcel',action:'reshape'});
 if(addition){entities.push(addition);effects.push({id:addition.id,kind:'parcel',action:'create'});}
 const project={...base,world:{...w,allocation:intent.operation==='reshape'?w.allocation:reservation.allocation,entities,relations}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:effects.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),evidence};
}
// Independently inspect the actual delta and intent, not the proposal write list.
export function nwVerifyLandDelta(before,after,intent,reservation,reported,m=nwCreateStructureMeter()){
 const a=before.world,b=after.world;
 const eq=(x,y)=>{if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil((s.length+t.length)/32));return s===t;};
 const fail=s=>nwLandFail('delta '+s,'INTERNAL_VERIFICATION_DEFECT');
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem||!eq(a.policies,b.policies))fail('world metadata or policy changed');
 const target=intent.operation==='create'?null:nwLandTarget(a,intent.targetId,m),incident=nwLandScope(a,target,intent.operation==='split',m);
 const expectedReservation=nwReserveLand(before,intent,m);
 if(!eq(expectedReservation,reservation)||!eq(b.allocation,intent.operation==='reshape'?a.allocation:expectedReservation.allocation))fail('allocation mismatch');
 const newId=nwLandId(reservation,'parcel'),ownerId=nwLandId(reservation,'owner');
 const old=new Map(a.entities.map(e=>[e.id,e])),seen=new Set(),effects=[];
 let first=null,second=null;
 if(intent.operation==='reshape'||intent.operation==='create')first=nwLandRectangle(intent);
 if(intent.operation==='split'){
  // Independently reconstruct the two expected rectangular extents.
  const bounds=nwLandExistingRectangle(target),k=intent.axis;
  if(k==='x'){first=nwLandRectangle({...bounds,maxX:intent.cut});second=nwLandRectangle({...bounds,minX:intent.cut});}
  else{first=nwLandRectangle({...bounds,maxY:intent.cut});second=nwLandRectangle({...bounds,minY:intent.cut});}
  nwLandBounds(k==='x'?{...bounds,maxX:intent.cut}:{...bounds,maxY:intent.cut});
  nwLandBounds(k==='x'?{...bounds,minX:intent.cut}:{...bounds,minY:intent.cut});
 }
 for(const e of b.entities){
  m.spend();if(seen.has(e.id))fail('duplicate entity');seen.add(e.id);const p=old.get(e.id);
  if(p){if(target&&e.id===target.id){if(eq(e,p)||!eq(e,{...p,geometry:first}))fail('incorrect continuation');effects.push({id:e.id,kind:'parcel',action:'reshape'});}else if(!eq(e,p))fail('unrelated entity changed');}
  else{if(!newId||e.id!==newId||!eq(e,{id:newId,kind:'parcel',origin:'authored',geometry:intent.operation==='split'?second:first,payload:{role:'independent'}}))fail('unexpected new parcel');effects.push({id:e.id,kind:'parcel',action:'create'});}
 }
 if(a.entities.some(e=>!seen.has(e.id))||newId&&!seen.has(newId))fail('missing entity');
 const prior=new Map(a.relations.map(r=>[r.id,r])),seenRelations=new Set();
 for(const r of b.relations){m.spend();if(seenRelations.has(r.id))fail('duplicate relation');seenRelations.add(r.id);const p=prior.get(r.id);if(p){if(!eq(r,p))fail('unrelated relation changed');}else{if(!ownerId||r.id!==ownerId||incident.length!==1||!eq(r,{...incident[0],id:ownerId,sourceId:newId}))fail('unexpected new relation');effects.push({id:r.id,kind:r.kind,action:'create'});}}
 if(a.relations.some(r=>!seenRelations.has(r.id))||ownerId&&!seenRelations.has(ownerId))fail('missing relation');
 effects.sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);
 if(!eq(effects,reported))fail('effect inventory differs');
 return effects;
}

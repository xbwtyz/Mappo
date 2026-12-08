import {nwPureFact} from './world-facts.js';
import {nwTwoKPolygonsOrigin} from './world-geometry.js';
import {nwOwnedStructureSeal,nwOwnedStructureKnown} from './world-structure.js';
import {accelerationClock} from './acceleration-clock.js';
import {nwAccelerationNumbers} from './world-geometry.js';
import {nwLedgerMeasure,nwLedgerDetail} from './world-ledger.js';
import { nwPosePoint,nwPoseBasis } from './world-pose.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal } from './world-diagnostic.js';
// NW-01c C: native relation and initial authority semantics, read-only.
// Not an Apply gate: trusted session, deltas and lifecycle remain NW-04/07.
import { nwCreateStructureMeter,nwValidateStructure,nwIsNativeWorkMeter } from './world-structure.js';
import { nwValidateGeometryForReview,nwReviewObstructionMode,nwRecordReviewObstructions,nwBeginReviewObstructions,nwOrientation,nwSegmentRelation,nwGeometryPointLocation,nwGeometryWorldPolygons,nwGeometryPathHitsPolygons,nwGeometrySegmentsNear,nwEntranceFacePosition,nwRoadCentreline,nwRoadSegmentLength,nwRoadSegmentMetrics,nwRoadLocateStation,nwBuildObstructionGrid,nwQueryObstructionGrid,nwCreateResearchLocalGeometry,nwCreateGeometryIndexContext,nwOpenGeometryReview,nwResetGeometryIndexContext } from './world-geometry.js';

const NW_ACCESS_TOL=0.001;
function nwLawFail(message,code='RELATIONSHIP_CONFLICT',evidence={}){throw new NwDiagnosticError(code,('Native world relationships: '+message).slice(0,1000),evidence,'relationships');}
// Enrich only genuine relationship refusals without existing record evidence.
function nwLawInvolved(error,ids){
 const d=nwGetDiagnostic(error);
 if(nwIsEngineRefusal(error,'relationships')&&d.code==='RELATIONSHIP_CONFLICT'&&!d.affectedRecordIds.length)throw new NwDiagnosticError(d.code,d.message,{affectedRecordIds:[...new Set(ids)].slice(0,32)},'relationships');
 throw error;
}
function nwLawDistance(a,b){return nwRoadSegmentLength(a,b);}
function nwLawClose(a,b){return nwLawDistance(a,b)<=NW_ACCESS_TOL;}
function nwLawSame(a,b){return a.x===b.x&&a.y===b.y;}
function nwLawOn(a,b,p,m){
 return nwOrientation(a,b,p,m)===0&&p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
}
function nwLawPathEnd(path,loc){
 if(loc.kind!=='endpoint')nwLawFail('path endpoint locator required');
 return path.geometry.points[loc.end==='start'?0:path.geometry.points.length-1];
}
function nwLawStation(road,loc,es,m){
 if(loc.kind!=='roadStation')nwLawFail('road station locator required');
 const result=nwRoadLocateStation(nwRoadCentreline(road,es),loc.distance,loc.side,road.payload.width,NW_ACCESS_TOL,m);
 // Initial service ports remain strictly inside a segment, not at bends or caps.
 if(result==='ambiguous')nwLawFail('ambiguous road station at endpoint or bend');
 if(result==='outside')nwLawFail('road station outside path');
 return result;
}
function nwLawEntrance(building,locator,m){
 if(locator.kind!=='port')nwLawFail('building entrance locator required');
 let port=null;
 for(const p of building.payload.ports){m.spend();if(p.key===locator.key)port=p;}
 if(!port)nwLawFail('unknown entrance port');
 if(nwGeometryPointLocation(port.point,building.geometry.polygons,m)!=='boundary'){
  let count=0;
  for(const poly of building.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(let i=0;i<ring.length;i++){
   m.spend();if(nwEntranceFacePosition(ring[i],ring[(i+1)%ring.length],port.point,m))count++;
  }
  if(count!==1)nwLawFail('entrance not on building boundary');
 }
 return nwPosePoint(port.point,building.geometry.transform);
}
function nwLawUnique(set,key,label){if(set.has(key))nwLawFail('duplicate '+label);set.add(key);}
function nwLawCycle(owners,m){
 const done=new Set();
 for(const start of owners.keys()){
  const active=new Set();let current=start;
  while(owners.has(current)&&!done.has(current)){
   m.spend();if(active.has(current))nwLawFail('administrative ownership cycle');
   active.add(current);current=owners.get(current);
  }
  for(const id of active){m.spend();done.add(id);}
 }
}
function nwLawPathFrom(path,end){return end==='start'?path.geometry.points:[...path.geometry.points].reverse();}
function nwLawStrip(a,b,r){
 const len=nwLawDistance(a,b),x=-(b.y-a.y)*r/len,y=(b.x-a.x)*r/len;
 return [{x:a.x+x,y:a.y+y},{x:a.x-x,y:a.y-y},{x:b.x-x,y:b.y-y},{x:b.x+x,y:b.y+y}];
}
// Narrow supported entrance: terminal strip cap lies wholly on one straight
// boundary edge and all other strip vertices are outside occupied material.
// No exemption for the rest of the route or unrelated buildings.
function nwLawEntranceClear(points,r,polygons,m){
 const a=points[0],b=points[1],strip=nwLawStrip(a,b,r);
 let face=null;
 for(const polygon of polygons)for(const ring of [polygon.outer,...polygon.holes])for(let i=0;i<ring.length;i++){
  m.spend();const c=ring[i],d=ring[(i+1)%ring.length];
  if(nwLawOn(c,d,strip[0],m)&&nwLawOn(c,d,strip[1],m)){if(face)nwLawFail('ambiguous entrance face');face=[c,d];}
 }
 if(!face)nwLawFail('entrance corridor must meet a straight face at full width');
 for(const p of [strip[2],strip[3],b])if(nwGeometryPointLocation(p,polygons,m)!=='outside')nwLawFail('entrance corridor inside building');
 for(const polygon of polygons)for(const ring of [polygon.outer,...polygon.holes])for(let i=0;i<ring.length;i++){
  m.spend();const c=ring[i],d=ring[(i+1)%ring.length];
  const permitted=c===face[0]&&d===face[1];
  for(let j=0;j<4;j++){
   m.spend();const rel=nwSegmentRelation(strip[j],strip[(j+1)%4],c,d,m);
   if(rel!=='disjoint'&&!(permitted&&(j===0?rel==='overlap':(j===1||j===3)&&rel==='touch')))nwLawFail('entrance corridor obstruction');
  }
  // Detect a boundary component wholly inside the strip.
  if(nwGeometryPointLocation(c,[{outer:strip,holes:[]}],m)==='inside')nwLawFail('entrance corridor obstruction');
 }
 // End cap at b and all later swept segments must be clear of this building.
 if(points.length>2&&nwGeometryPathHitsPolygons(points.slice(1),r,polygons,m))nwLawFail('route returns into consumer building');
 // A very short terminal strip cannot hide an oversized endpoint cap.
 if(nwLawDistance(a,b)<=r)nwLawFail('entrance segment too short for clearance');
}
// A named local face supplies the geometric witness for a rotated doorway.
// Projection roundoff is bounded in input-coordinate ulps. No stored path or
// footprint is modified, and all unrelated-world collision checks stay exact.
function nwTwoKEntranceClearOriginal(points,r,building,locator,worldPolygons,m){
 const t=building.geometry.transform;
 const port=building.payload.ports.find(p=>{m.spend();return p.key===locator.key;});
 const entry=nwPosePoint(port.point,t),a=points[0],b=points[1];
 if(!nwLawSame(entry,a))nwLawFail('entrance and path endpoint do not coincide');
 let normal=null,face=null;
 for(const [pi,polygon] of building.geometry.polygons.entries())for(const [hi,ring] of [polygon.outer,...polygon.holes].entries())for(let i=0;i<ring.length;i++){
  m.spend();const c=ring[i],d=ring[(i+1)%ring.length],position=nwEntranceFacePosition(c,d,port.point,m);
  if(!position)continue;
  if(normal)nwLawFail('ambiguous entrance face');
  const dx=d.x-c.x,dy=d.y-c.y,length=position.len;normal={x:dy/length,y:-dx/length};face={pi,hi,i,position,oblique:dx!==0&&dy!==0};
 }
 if(!normal)nwLawFail('entrance not on a straight local face');
 if(!face.oblique&&t.rotation===0)return nwLawEntranceClear(points,r,worldPolygons,m);
 const {cos,sin}=nwPoseBasis(t.rotation),nx=cos*normal.x-sin*normal.y,ny=sin*normal.x+cos*normal.y;
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),scale=Math.max(1,Math.abs(a.x),Math.abs(a.y),Math.abs(b.x),Math.abs(b.y),Math.abs(t.x),Math.abs(t.y));
 const roundoff=128*Number.EPSILON*scale;
 if(length<=r||Math.abs(dx*ny-dy*nx)>roundoff||dx*nx+dy*ny<=0)nwLawFail('route must leave the projected entrance face perpendicularly');
 if(face.oblique){
  // A rotated cap cannot be required to contain two exactly collinear
  // binary64 points. Instead prove the full-width span analytically and
  // conservatively check the first swept segment against EVERY other face.
  // The only exempt edge is the uniquely witnessed actual entrance face.
  const f=face.position;
  if(f.along<=r+f.roundoff||f.len-f.along<=r+f.roundoff)nwLawFail('entrance corridor must meet a straight face at full width');
  if(nwGeometryPointLocation(b,worldPolygons,m)!=='outside')nwLawFail('entrance corridor inside building');
  for(const [pi,polygon] of worldPolygons.entries())for(const [hi,ring] of [polygon.outer,...polygon.holes].entries())for(let i=0;i<ring.length;i++){
   m.spend();if(pi===face.pi&&hi===face.hi&&i===face.i)continue;
   if(nwGeometrySegmentsNear(a,b,ring[i],ring[(i+1)%ring.length],r,m))nwLawFail('entrance corridor obstruction');
  }
  if(points.length>2&&nwGeometryPathHitsPolygons(points.slice(1),r,worldPolygons,m))nwLawFail('route returns into consumer building');
  return;
 }
 const local=points.map(p=>{m.spend();const x=p.x-t.x,y=p.y-t.y;return {x:cos*x+sin*y,y:-sin*x+cos*y};});
 local[0]={...port.point};local[1]={x:port.point.x+normal.x*length,y:port.point.y+normal.y*length};
 nwLawEntranceClear(local,r,building.geometry.polygons,m);
}
// Verify endpoint is at the selected physical road edge and last segment
// approaches perpendicularly from the outside. Earlier segments and other
// road segments cannot occupy that road corridor. This is intentionally a
// conservative first-slice access contract, not a general route solver.
function nwLawRoadClear(points,r,station,road,es,m){
 const a=points[points.length-2],b=points[points.length-1];
 if(!nwLawClose(b,station.point))nwLawFail('path does not reach selected road station');
 const dx=a.x-b.x,dy=a.y-b.y,len=Math.hypot(dx,dy);
 const dot=(dx*station.normal.x+dy*station.normal.y)/len;
 if(dot<1-1e-12||len<=r+NW_ACCESS_TOL)nwLawFail('path must approach road station from outside');
 const rp=nwRoadCentreline(road,es),rr=road.payload.width/2+r;
 for(let i=0;i<points.length-1;i++)for(let j=0;j<rp.length-1;j++){
  m.spend();if(i===points.length-2&&j===station.segment)continue;
  if(nwGeometrySegmentsNear(points[i],points[i+1],rp[j],rp[j+1],rr,m))nwLawFail('access route intersects road outside terminal');
 }
 // The full width of the terminal cap must remain inside the straight
 // station segment span, not project into an ambiguous endpoint/bend.
 const c=rp[station.segment],d=rp[station.segment+1],length=nwLawDistance(c,d);
 const ux=(d.x-c.x)/length,uy=(d.y-c.y)/length;
 const along=(b.x-c.x)*ux+(b.y-c.y)*uy;
 if(along<=r+NW_ACCESS_TOL||length-along<=r+NW_ACCESS_TOL)nwLawFail('access cap exceeds road segment span');
}
// Reuse the original road-terminal proof for a deck contained in that same
// road corridor. A connection record alone never waives physical clearance.
export function nwValidateRoadAccessContact(path,road,relation,es,m){
 if(path.kind!=='accessPath'||road.kind!=='road'||relation.kind!=='connection'||relation.sourceId!==path.id||relation.targetId!==road.id||relation.payload?.sourcePort?.kind!=='endpoint'||!['start','end'].includes(relation.payload.sourcePort.end)||relation.payload?.targetPort?.kind!=='roadStation')nwLawFail('explicit road terminal required');
 const ordered=nwLawPathFrom(path,relation.payload.sourcePort.end==='start'?'end':'start'),station=nwLawStation(road,relation.payload.targetPort,es,m);
 nwLawRoadClear(ordered,path.payload.width/2,station,road,es,m);return true;
}
// Research-only rejection preflight for a staged single-building translation.
 // The original full law still runs for every surviving candidate and every
 // independent proof. No preflight result is an acceptance receipt.
export function nwPreflightMovementTerminal(world,target,changed,entities,m){
 const moved=changed.get(target.id);if(!moved||target.kind!=='building'||target.payload.functionalClass!=='access-required')return;
 let binding=null,connection=null;
 for(const r of world.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===target.id){if(binding)return;binding=r;}}
 if(!binding)return;
 const path=changed.get(binding.targetId);
 if(path?.kind!=='accessPath'||path.geometry.points.length<2)return;
 for(const r of world.relations){m.spend();if(r.kind==='connection'&&r.sourceId===path.id){if(connection)return;connection=r;}}
 if(!connection||binding.payload.providerPort.end===connection.payload.sourcePort.end)return;
 const road=entities.get(connection.targetId);if(road?.kind!=='road'||changed.has(road.id))return;
 const points=nwLawPathFrom(path,binding.payload.providerPort.end),radius=path.payload.width/2;
 // Preserve ordinary handling for degenerate staged geometry.
 if(points.some((p,i)=>{m.spend();return !Number.isFinite(p.x)||!Number.isFinite(p.y)||i>0&&nwLawSame(p,points[i-1]);}))return;
 nwLedgerDetail(m,'research-movement-terminal-preflight',()=>{
  const station=nwLawStation(road,connection.payload.targetPort,entities,m);
  try{nwLawRoadClear(points,radius,station,road,entities,m);}catch(error){nwLawInvolved(error,[path.id,road.id]);}
  try{nwLawBuildingEntranceClear(points,radius,moved,binding.payload.entrance,nwGeometryWorldPolygons(moved,m),m);}catch(error){nwLawInvolved(error,[path.id,moved.id]);}
 });
}
// Validate one proposed exclusive route against the current staged records.
// This reuses the same entrance, station and collision predicates as the full
// relationship walk. It grants no world validity or publication authority.
// VII-08C: detached research only. No cached geometry, accepted-base claims,
// host integration, or caller-provided receipts. A fresh scope is required.
const NW_RESEARCH_ROUTE_BOUNDS=new WeakSet();
export function nwWithResearchRouteBounds(m,run){
 if(NW_RESEARCH_ROUTE_BOUNDS.has(m))nwLawFail('nested route research scope','INVALID_INPUT');
 NW_RESEARCH_ROUTE_BOUNDS.add(m);
 try{return nwLedgerDetail(m,'research-route-bounds',run);}finally{NW_RESEARCH_ROUTE_BOUNDS.delete(m);}
}
function nwResearchRouteBox(rings,m){
 const box=nwLawObstructionBox(rings,m);
 return Object.values(box).every(Number.isFinite)&&box.minX<=box.maxX&&box.minY<=box.maxY?box:null;
}
function nwResearchRouteDisjoint(a,b,pad){return !!a&&!!b&&Number.isFinite(pad)&&pad>=0&&!nwLawObstructionMayMeet(a,b,pad);}
// Discovery-local prepared obstacle geometry only. The sole caller owns
// a freshly staged private entity map, never mutated during the search.
// No route validity, terminal, authority or independent proof is cached.
const NW_ROUTE_INVENTORIES=new WeakMap();
export function nwWithResearchRouteInventory(m,entities,mode,run){
 if(!['bounds','grid'].includes(mode)||NW_ROUTE_INVENTORIES.has(m))nwLawFail('invalid route inventory scope','INVALID_INPUT');
 const state={entities,mode,rows:undefined,grid:null,ordinals:null};
 NW_ROUTE_INVENTORIES.set(m,state);
 try{return nwLedgerDetail(m,'research-route-inventory-'+mode,run);}
 finally{NW_ROUTE_INVENTORIES.delete(m);}
}
function nwPrepareRouteInventory(state,m){
 if(state.rows!==undefined)return state.rows;
 return nwLedgerDetail(m,'research-route-inventory-build',()=>{
  const rows=[],ordinals=new Map();
  for(const entity of state.entities.values()){
   m.spend();let polygons=null,points=null,box=null,pad=0;
   if(entity.kind==='building'){
    polygons=nwGeometryWorldPolygons(entity,m);
    box=nwResearchRouteBox(polygons.flatMap(p=>[p.outer,...p.holes]),m);
   }else if(entity.kind==='road'){
    points=nwRoadCentreline(entity,state.entities);box=nwResearchRouteBox([points],m);pad=entity.payload.width/2;
   }else continue;
   if(!box||!Number.isFinite(pad)||pad<0){state.rows=null;return null;}
   ordinals.set(entity.id,rows.length);rows.push({id:entity.id,entity,polygons,points,box,pad});
  }
  if(state.mode==='grid'){
   const envelopes=rows.map(r=>{m.spend();const b=r.box,p=r.pad+1e-7;return {id:r.id,box:{minX:b.minX-p,minY:b.minY-p,maxX:b.maxX+p,maxY:b.maxY+p}};});
   state.grid=nwBuildObstructionGrid(envelopes,m);
  }
  state.ordinals=ordinals;state.rows=rows;return rows;
 });
}
function nwRouteInventoryCheck(state,pathBox,path,points,radius,building,binding,road,m){
 if(!pathBox||!Number.isFinite(radius)||radius<0)return false;
 const rows=nwPrepareRouteInventory(state,m);if(!rows)return false;
 let selected=rows;
 if(state.grid){
  const hits=nwQueryObstructionGrid(state.grid,pathBox,radius,m);
  if(hits!==null){
   const own=state.ordinals.get(building.id);
   if(own!==undefined&&!hits.some(i=>{m.spend();return i===own;})){hits.push(own);hits.sort((a,b)=>{m.spend();return a-b;});}
   selected=hits.map(i=>{m.spend();return rows[i];});
  }
 }
 for(const row of selected){
  m.spend();const entity=row.entity;
  if(entity.kind==='building'){
   if(entity.id===building.id)nwLawBuildingEntranceClear(points,radius,building,binding.payload.entrance,row.polygons,m);
   else if(!nwResearchRouteDisjoint(pathBox,row.box,radius)&&nwGeometryPathHitsPolygons(points,radius,row.polygons,m))nwLawFail('access route obstructed by building','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,entity.id]});
  }else if(entity.id!==road.id){
   const width=radius+row.pad,rp=row.points;
   if(nwResearchRouteDisjoint(pathBox,row.box,width))continue;
   for(let i=0;i<points.length-1;i++)for(let j=0;j<rp.length-1;j++){m.spend();if(nwGeometrySegmentsNear(points[i],points[i+1],rp[j],rp[j+1],width,m))nwLawFail('access route intersects unrelated road','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,entity.id]});}
  }
 }
 return true;
}
export function nwValidateExclusiveAccessRoute(path,binding,connection,entities,m){
 const building=entities.get(binding.sourceId),road=entities.get(connection.targetId),points=nwLawPathFrom(path,binding.payload.providerPort.end),radius=path.payload.width/2;
 nwLedgerDetail(m,'route-terminal',()=>{
 const entry=nwLawEntrance(building,binding.payload.entrance,m);
 if(!nwLawSame(entry,points[0]))nwLawFail('entrance and path endpoint do not coincide');
 const station=nwLawStation(road,connection.payload.targetPort,entities,m);
 nwLawRoadClear(points,radius,station,road,entities,m);
 });
 nwLedgerDetail(m,'route-obstruction',()=>{
 const inventory=NW_ROUTE_INVENTORIES.get(m),active=inventory?.entities===entities?inventory:null;
  const bounds=NW_RESEARCH_ROUTE_BOUNDS.has(m),pathBox=bounds||active?nwResearchRouteBox([points],m):null;
  if(active&&nwRouteInventoryCheck(active,pathBox,path,points,radius,building,binding,road,m))return;
 for(const entity of entities.values()){
  m.spend();
  if(entity.kind==='building'){
   const polygons=nwGeometryWorldPolygons(entity,m);
   if(entity.id===building.id)nwLawBuildingEntranceClear(points,radius,building,binding.payload.entrance,polygons,m);
   else if(!(pathBox&&nwResearchRouteDisjoint(pathBox,nwResearchRouteBox(polygons.flatMap(p=>[p.outer,...p.holes]),m),radius))&&nwGeometryPathHitsPolygons(points,radius,polygons,m))nwLawFail('access route obstructed by building','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,entity.id]});
  }else if(entity.kind==='road'&&entity.id!==road.id){
   const rp=nwRoadCentreline(entity,entities),width=radius+entity.payload.width/2;
   if(pathBox&&nwResearchRouteDisjoint(pathBox,nwResearchRouteBox([rp],m),width))continue;
   for(let i=0;i<points.length-1;i++)for(let j=0;j<rp.length-1;j++){m.spend();if(nwGeometrySegmentsNear(points[i],points[i+1],rp[j],rp[j+1],width,m))nwLawFail('access route intersects unrelated road','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,entity.id]});}
  }
 }});
 return true;
}
// RC-4B: opt-in conservative route obstruction filter. Envelopes can only
// rule out contact; entrances, terminals, exact predicates and authority
// remain untouched. Bounds use represented coordinates and outward margin.
function nwLawObstructionBox(rings,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const ring of rings){m.spend();for(const p of ring){m.spend();b.minX=Math.min(b.minX,p.x);b.minY=Math.min(b.minY,p.y);b.maxX=Math.max(b.maxX,p.x);b.maxY=Math.max(b.maxY,p.y);}}
 return b;
}
function nwLawObstructionMayMeet(a,b,pad){
 const r=pad+1e-7;
 return a.maxX+r>=b.minX&&b.maxX+r>=a.minX&&a.maxY+r>=b.minY&&b.maxY+r>=a.minY;
}
// Transaction-local seal. No caller-supplied receipts, no cross-meter or
// cross-transaction reuse. Only canonical's redundant gate may consume it.
const NW_CANONICAL_SEALS=new WeakMap();
// Same-invocation transaction proof only. Full independently reconstructed law must succeed
// before this private state freezes and authenticates a project reference.
const NW_RESEARCH_TRANSACTION_LAW=new WeakMap();
export function nwWithResearchTransactionLaw(m,construct,complete,stats){
 if(!nwIsNativeWorkMeter(m)||NW_RESEARCH_TRANSACTION_LAW.has(m))nwLawFail('invalid transaction law scope','INTERNAL_VERIFICATION_DEFECT');
 const state={phase:'capture',project:null,evidence:null,immutable:false,stats};
 NW_RESEARCH_TRANSACTION_LAW.set(m,state);
 try{const next=construct();state.phase='reuse';return complete(next);}
 finally{NW_RESEARCH_TRANSACTION_LAW.delete(m);}
}
// Retain the qualified experiment entry point for its existing witnesses.
export function nwWithResearchApplyLaw(m,construct,complete,stats){return nwWithResearchTransactionLaw(m,construct,complete,stats);}
function nwAccelerationOriginalnwSealImmutable(root,m,freeze=false){if(nwOwnedStructureSeal(root,m))return true;
 const primitive=v=>v===null||['string','number','boolean'].includes(typeof v);
 if(root===null||typeof root!=='object'){m.spend();return primitive(root);}
 const seen=new Set(),todo=[root];
 while(todo.length){
  const v=todo.pop();m.spend();if(seen.has(v))continue;if(freeze)Object.freeze(v);
  const array=Array.isArray(v);
  if(!Object.isFrozen(v)||!(array?Object.getPrototypeOf(v)===Array.prototype:[Object.prototype,null].includes(Object.getPrototypeOf(v))))return false;
  seen.add(v);const keys=Reflect.ownKeys(v);m.spend(1+keys.length);
  for(const k of keys){
   if(typeof k!=='string')return false;const d=Object.getOwnPropertyDescriptor(v,k);
   if(!d||!Object.hasOwn(d,'value')||(!d.enumerable&&!(array&&k==='length')))return false;
   if(array&&k==='length')continue;
   if(d.value!==null&&typeof d.value==='object')todo.push(d.value);else if(!primitive(d.value))return false;
  }
 }
 return true;
}
export function nwWithCanonicalSeal(project,m,verify,encode,{researchGrid=false}={}){
 if(NW_CANONICAL_SEALS.has(m))nwLawFail('nested canonical seal','INTERNAL_VERIFICATION_DEFECT');
 // A bounded, charged deep check is required; shallow freeze is insufficient.
 const applyLaw=NW_RESEARCH_TRANSACTION_LAW.get(m),sameApply=applyLaw?.phase==='reuse'&&applyLaw.immutable&&applyLaw.project===project;
 const immutable=sameApply?(m.spend(),true):nwSealImmutable(project,m);
 const state={project,immutable,phase:'verify',validated:false,used:false,researchGrid:researchGrid===true};
 NW_CANONICAL_SEALS.set(m,state);
 try{
  const proof=verify();state.phase='encode';
  const encoded=encode();
  return {proof,encoded,used:state.used};
 }finally{NW_CANONICAL_SEALS.delete(m);}
}
export function nwCanonicalRelationshipGate(project,m){const law=NW_RESEARCH_TRANSACTION_LAW.get(m);if(nwOwnedStructureKnown(project,m)&&law?.phase==='reuse'&&law.immutable&&law.project===project&&NW_RESEARCH_RELATIONSHIP_GRID.has(m)){m.spend();return;}
 const seal=NW_CANONICAL_SEALS.get(m);
 if(seal?.phase==='encode'&&seal.immutable&&seal.validated&&!seal.used&&seal.project===project&&nwReviewObstructionMode(m)==='bounds'&&(!seal.researchGrid||NW_RESEARCH_RELATIONSHIP_GRID.has(m))){
  return nwLedgerMeasure(m,'canonical-seal',()=>{m.spend();seal.used=true;});
 }
 nwValidateRelationships(project,m);
}
// Fresh research relationship grid; no retained proof, cache, or authority.
// Each validation constructs its own inventory. The host controls the phase scope.
const NW_RESEARCH_RELATIONSHIP_GRID=new WeakSet();
const NW_LOCAL_CANDIDATE_SCOPES=new WeakMap(),NW_LOCAL_DISTRICTS=new WeakSet();
// Explicit research-only candidate or independent verification scope.
// Only immutable baseline inventory survives; no candidate result or receipt
// is retained by the district. The caller must execute the full delta proof.
export function nwWithResearchLocalCandidate(m,district,stats,run){
 if(!NW_LOCAL_DISTRICTS.has(district)||NW_LOCAL_CANDIDATE_SCOPES.has(m))nwLawFail('invalid local candidate scope','INVALID_INPUT');
 NW_LOCAL_CANDIDATE_SCOPES.set(m,{district,stats});
 try{return run();}finally{NW_LOCAL_CANDIDATE_SCOPES.delete(m);}
}
export function nwWithResearchRelationshipGrid(m,run){
 if(NW_RESEARCH_RELATIONSHIP_GRID.has(m))nwLawFail('nested relationship grid research scope','INVALID_INPUT');
 NW_RESEARCH_RELATIONSHIP_GRID.add(m);
 try{return nwLedgerDetail(m,'research-relationship-grid',run);}finally{NW_RESEARCH_RELATIONSHIP_GRID.delete(m);}
}
function nwAccelerationOriginalnwValidateRelationships(project,m=nwCreateStructureMeter(),{strictConnectivity=false,obstructionMode=NW_RESEARCH_RELATIONSHIP_GRID.has(m)?'grid':nwReviewObstructionMode(m),obstructionTelemetry=false}={}){
 const result=nwLedgerMeasure(m,'relationships',()=>{
 const local=NW_LOCAL_CANDIDATE_SCOPES.get(m);
 const applyLaw=NW_RESEARCH_TRANSACTION_LAW.get(m);
 if(applyLaw?.phase==='reuse'&&!local&&!strictConnectivity&&!obstructionTelemetry&&obstructionMode==='grid'&&NW_RESEARCH_RELATIONSHIP_GRID.has(m)){
  if(applyLaw.immutable&&applyLaw.project===project){
   if(nwOwnedStructureKnown(project,m))m.spend();else nwValidateStructure(project,m);applyLaw.stats.reused++;
   return Object.freeze({...applyLaw.evidence,work:m.snapshot()});
  }
  applyLaw.stats.fallbacks++;
 }
 if(local&&!strictConnectivity&&!obstructionTelemetry&&obstructionMode==='grid'){
  local.stats.calls++;
  let proof;
  try{proof=nwLedgerDetail(m,'research-local-candidate',()=>local.district.validate(project,m));}
  catch(e){local.stats.refused++;throw e;}
  if(proof){local.stats.completed++;return Object.freeze({stage:'relationships',entityCount:proof.entityCount,relationCount:proof.relationCount,requiredBindings:proof.requiredBindings,work:m.snapshot()});}
  local.stats.fallbacks++;
 }
 if(!['scan','bounds','grid'].includes(obstructionMode))nwLawFail('unsupported internal obstruction mode','INVALID_INPUT');
 const scoped=nwReviewObstructionMode(m)==='bounds'&&obstructionMode==='bounds';
 if(scoped)nwBeginReviewObstructions(m);
 const counters=(obstructionTelemetry||scoped)?{buildingVisits:0,buildingExact:0,roadVisits:0,roadExact:0,filtered:0,setupWork:0}:null;
 let pathCount=0;
 const geometry=nwValidateGeometryForReview(project,m),es=new Map(),owners=new Map(),members=new Set(),bindings=new Map(),connections=new Map(),connectionKeys=new Set(),buildingPolys=new Map(),roads=[];
 nwLedgerDetail(m,'relationship-inventory',()=>{for(const e of project.world.entities){m.spend();es.set(e.id,e);
  if(e.kind==='building')buildingPolys.set(e.id,nwGeometryWorldPolygons(e,m));
  if(e.kind==='road')roads.push(e);
  if(e.kind==='accessPath')pathCount++;
 }});
 nwLedgerDetail(m,'relationship-endpoints',()=>{for(const r of project.world.relations){
  m.spend();const a=es.get(r.sourceId),b=es.get(r.targetId),p=r.payload;
  try{
  if(r.kind==='admin-owner'||r.kind==='member-of'){
   if(!['settlement','region'].includes(b.kind))nwLawFail('invalid administrative target');
   if(r.kind==='admin-owner'){
    if(owners.has(a.id))nwLawFail('multiple administrative owners');owners.set(a.id,b.id);
   }else nwLawUnique(members,a.id+'|'+b.id+'|'+p.role,'membership');
  }else if(r.kind==='access-binding'){
   if(a.kind!=='building'||a.payload.functionalClass!=='access-required'||!['road','accessPath'].includes(b.kind))nwLawFail('ineligible access binding');
   if(bindings.has(a.id))nwLawFail('duplicate required access slot');
   const entry=nwLawEntrance(a,p.entrance,m);
   if(b.payload.rights!=='public')nwLawFail('closed access provider');
   if(b.kind==='road'){
    // Direct doorway-to-road service is not a supported physical terminal
    // in this slice; the geometry stage disallows road/building contact.
    nwLawStation(b,p.providerPort,es,m);nwLawFail('direct road binding requires reviewed terminal capability');
   }
   const end=nwLawPathEnd(b,p.providerPort);
   if(!nwLawSame(entry,end))nwLawFail('entrance and path endpoint do not coincide');
   bindings.set(a.id,{path:b,end:p.providerPort.end,entrance:p.entrance});
  }else if(r.kind==='connection'){
   if(a.kind!=='accessPath'||b.kind!=='road')nwLawFail('unsupported connection endpoints');
   const end=nwLawPathEnd(a,p.sourcePort);
   if(a.payload.rights!=='public'||b.payload.rights!=='public')nwLawFail('closed connection');
   const station=nwLawStation(b,p.targetPort,es,m);
   if(!nwLawClose(end,station.point))nwLawFail('disconnected road station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[a.id,b.id]});
   const key=a.id+'|'+p.sourcePort.end;
   nwLawUnique(connectionKeys,key,'connection endpoint');
   connections.set(key,{road:b,station});
  }
  }catch(error){nwLawInvolved(error,[r.id,a.id,b.id]);}
 }});
 nwLedgerDetail(m,'relationship-connectivity',()=>{nwLawCycle(owners,m);
 for(const e of es.values()){
  m.spend();if(e.kind==='building'&&e.payload.functionalClass==='access-required'&&!bindings.has(e.id)){
   if(strictConnectivity)nwLawFail('missing required pedestrian binding','RELATIONSHIP_CONFLICT',{affectedRecordIds:[e.id]});
   // AE-D04/05: unmet requirement is valid editor state, not satisfied
   // service. Keep a genuine named entrance even without a provider.
   if(!e.payload.ports.length)nwLawFail('missing required entrance','RELATIONSHIP_CONFLICT',{affectedRecordIds:[e.id]});
   for(const port of e.payload.ports)try{nwLawEntrance(e,{kind:'port',key:port.key},m);}catch(error){nwLawInvolved(error,[e.id]);}
  }
 }
 });
 // Every explicit connection must describe a real terminal even without a
 // current consumer. Validate shared routes against all consumers/obstacles.
 const pathConsumers=new Map();
 nwLedgerDetail(m,'relationship-consumers',()=>{for(const [consumer,binding] of bindings){
  m.spend();const a=pathConsumers.get(binding.path.id)||[];
  a.push({consumer,end:binding.end,entrance:binding.entrance});pathConsumers.set(binding.path.id,a);
 }});
 // Small or empty inventories retain the reference path; threshold is
 // provisional and direct tests measure the complete charged setup cost.
 const grid=obstructionMode==='grid';
 const filter=(obstructionMode==='bounds'||grid)&&pathCount>=2&&buildingPolys.size+roads.length>=32;
 const buildingBoxes=new Map(),roadBoxes=new Map();
 let buildingRows=null,roadRows=null,buildingGrid=null,roadGrid=null,buildingOrdinals=null;
 if(filter)nwLedgerDetail(m,'relationship-bounds',()=>{
  const startWork=m.snapshot().spent;
  for(const [id,polygons] of buildingPolys){
   m.spend();buildingBoxes.set(id,nwLawObstructionBox(polygons.map(p=>{m.spend();return p.outer;}),m));
  }
  for(const road of roads){
   m.spend();const points=nwRoadCentreline(road,es);
   roadBoxes.set(road.id,{points,box:nwLawObstructionBox([points],m)});
  }
  if(grid){
   // Separate inventories preserve reference diagnostic order. Road envelopes
   // include the physical half-width before querying with the path radius.
   buildingRows=[];buildingOrdinals=new Map();
   for(const [id,box] of buildingBoxes){m.spend();buildingOrdinals.set(id,buildingRows.length);buildingRows.push({id,box,polygons:buildingPolys.get(id)});}
   roadRows=roads.map(road=>{m.spend();const b=roadBoxes.get(road.id).box,r=road.payload.width/2+1e-7;return {id:road.id,road,box:{minX:b.minX-r,minY:b.minY-r,maxX:b.maxX+r,maxY:b.maxY+r}};});
   buildingGrid=nwBuildObstructionGrid(buildingRows,m);roadGrid=nwBuildObstructionGrid(roadRows,m);
  }
  if(counters)counters.setupWork=m.snapshot().spent-startWork;
 });
 for(const path of es.values()){
  m.spend();if(path.kind!=='accessPath')continue;
  const consumers=pathConsumers.get(path.id)||[],radius=path.payload.width/2;
  const start=connections.get(path.id+'|start'),end=connections.get(path.id+'|end');
  if(consumers.length>1)nwLawFail('multiple consumer terminals on one path require later shared-route capability');
  if(start&&end)nwLawFail('two road terminals require later through-route capability');
  const consumer=consumers[0],terminal=start||end;
  nwLedgerDetail(m,'relationship-terminals',()=>{
  if(consumer&&(!terminal||(consumer.end==='start'?!!start:!!end)))nwLawFail('required route does not terminate at eligible road');
  if(terminal){const ordered=nwLawPathFrom(path,start?'end':'start');try{nwLawRoadClear(ordered,radius,terminal.station,terminal.road,es,m);}catch(error){nwLawInvolved(error,[path.id,terminal.road.id]);}}
  });
  const pathBox=nwLedgerDetail(m,'relationship-path-bounds',()=>filter?nwLawObstructionBox([path.geometry.points],m):null);
  const buildingCandidates=nwLedgerDetail(m,'relationship-grid-buildings',()=>{
   if(!buildingGrid)return buildingPolys;
   const hits=nwQueryObstructionGrid(buildingGrid,pathBox,radius,m);if(hits===null)return buildingPolys;
   // Consumer entrance must be checked even if its envelope misses the route.
   const own=consumer?buildingOrdinals.get(consumer.consumer):undefined;
   if(own!==undefined&&!hits.some(i=>{m.spend();return i===own;})){hits.push(own);hits.sort((a,b)=>{m.spend();return a-b;});}
   if(counters)counters.filtered+=buildingRows.length-hits.length;
   return hits.map(i=>{m.spend();const row=buildingRows[i];return [row.id,row.polygons];});
  });
  nwLedgerDetail(m,'relationship-building-obstruction',()=>{for(const [id,polygons] of buildingCandidates){
   m.spend();if(counters)counters.buildingVisits++;
   if(consumer?.consumer===id){if(counters)counters.buildingExact++;try{nwLawBuildingEntranceClear(nwLawPathFrom(path,consumer.end),radius,es.get(id),consumer.entrance,polygons,m);}catch(error){nwLawInvolved(error,[path.id,id]);}}
   else{
    if(filter&&!nwLawObstructionMayMeet(pathBox,buildingBoxes.get(id),radius)){if(counters)counters.filtered++;continue;}
    if(counters)counters.buildingExact++;
    if(nwGeometryPathHitsPolygons(path.geometry.points,radius,polygons,m))nwLawFail('access route obstructed by building','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,id]});
   }
  }});
  const roadCandidates=nwLedgerDetail(m,'relationship-grid-roads',()=>{
   if(!roadGrid)return roads;
   const hits=nwQueryObstructionGrid(roadGrid,pathBox,radius,m);if(hits===null)return roads;
   if(counters)counters.filtered+=roadRows.length-hits.length;
   return hits.map(i=>{m.spend();return roadRows[i].road;});
  });
  nwLedgerDetail(m,'relationship-road-obstruction',()=>{for(const road of roadCandidates){
   m.spend();if(counters)counters.roadVisits++;if(terminal?.road.id===road.id)continue;
   const pp=path.geometry.points,rr=radius+road.payload.width/2,prepared=filter?roadBoxes.get(road.id):null;
   if(prepared&&!nwLawObstructionMayMeet(pathBox,prepared.box,rr)){if(counters)counters.filtered++;continue;}
   if(counters)counters.roadExact++;
   const rp=prepared?prepared.points:nwRoadCentreline(road,es);
   for(let i=0;i<pp.length-1;i++)for(let j=0;j<rp.length-1;j++){
    m.spend();if(nwGeometrySegmentsNear(pp[i],pp[i+1],rp[j],rp[j+1],rr,m))nwLawFail('access route intersects unrelated road','RELATIONSHIP_CONFLICT',{affectedRecordIds:[path.id,road.id]});
   }
  }});
 }
 if(scoped)nwRecordReviewObstructions(m,counters);
 return Object.freeze({stage:'relationships',entityCount:geometry.entityCount,relationCount:geometry.relationCount,requiredBindings:bindings.size,work:m.snapshot(),...(obstructionTelemetry?{obstructionTelemetry:Object.freeze(counters)}:{})});
 },project);
 const seal=NW_CANONICAL_SEALS.get(m);
 if(seal?.phase==='verify'&&seal.immutable&&seal.project===project&&strictConnectivity===false&&(seal.researchGrid?obstructionMode==='grid'&&NW_RESEARCH_RELATIONSHIP_GRID.has(m):obstructionMode==='bounds')&&nwReviewObstructionMode(m)==='bounds'&&!obstructionTelemetry)seal.validated=true;
 const applyLaw=NW_RESEARCH_TRANSACTION_LAW.get(m);
 if(applyLaw?.phase==='capture'&&!NW_LOCAL_CANDIDATE_SCOPES.has(m)&&!strictConnectivity&&!obstructionTelemetry&&obstructionMode==='grid'&&NW_RESEARCH_RELATIONSHIP_GRID.has(m)){
  const before=m.snapshot().spent;
  // Structural/full geometry law has already admitted plain native JSON.
  // Freeze immediately at this successful gate, before returning to the
  // builder; no mutable interval may precede authentication.
  if(nwSealImmutable(project,m,true)){
   applyLaw.project=project;applyLaw.evidence=result;applyLaw.immutable=true;
   applyLaw.stats.captured++;applyLaw.stats.immutableWork+=m.snapshot().spent-before;
  }
 }
 return result;
}
// Detached Service Districts experiment. Never installed on a host,
// never eligible for a canonical seal or an externally supplied receipt.
// Full baseline relationship law and immutable geometry guardian first.
function nwAccelerationOriginalnwCreateResearchLocalRelationships(base,m=nwCreateStructureMeter()){
 const guardian=nwCreateResearchLocalGeometry(base,m),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
 let baseline;
 try{baseline=nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(base,m));}
 finally{scope.close();nwResetGeometryIndexContext(token);}
 const es=new Map(),bindings=new Map(),connections=new Map(),consumers=new Map(),buildings=[],roads=[],paths=[];
 function add(map,key,value){m.spend();const rows=map.get(key)||[];rows.push(value);map.set(key,rows);}
 for(const e of base.world.entities){m.spend();es.set(e.id,e);}
 const padBox=(b,p)=>({minX:b.minX-p-1e-7,minY:b.minY-p-1e-7,maxX:b.maxX+p+1e-7,maxY:b.maxY+p+1e-7});
 for(const e of es.values()){
  m.spend();
  if(e.kind==='building'){
   const polygons=nwGeometryWorldPolygons(e,m),box=nwLawObstructionBox(polygons.map(p=>{m.spend();return p.outer;}),m);
   buildings.push({id:e.id,box,polygons});
  }else if(e.kind==='road'){
   const points=nwRoadCentreline(e,es),box=nwLawObstructionBox([points],m);
   roads.push({id:e.id,road:e,points,box:padBox(box,e.payload.width/2)});
  }else if(e.kind==='accessPath'){
   const box=nwLawObstructionBox([e.geometry.points],m);
   paths.push({id:e.id,path:e,box:padBox(box,e.payload.width/2)});
  }
 }
 for(const r of base.world.relations){
  m.spend();if(r.kind==='access-binding'){add(bindings,r.sourceId,r);add(consumers,r.targetId,r);}
  else if(r.kind==='connection')add(connections,r.sourceId,r);
 }
 const bg=nwBuildObstructionGrid(buildings,m),rg=nwBuildObstructionGrid(roads,m),pg=nwBuildObstructionGrid(paths,m);
 const district=Object.freeze({
  validate(project,q=nwCreateStructureMeter()){
   let roots=null;const geometry=guardian.validate(project,q,value=>{roots=value;});if(!geometry)return null;
   const id=geometry.buildingId,pathId=geometry.pathId;
   let binding=null,moved=null,path=null,connection=null;
   if(geometry.copy){
    for(let i=base.world.entities.length;i<project.world.entities.length;i++){q.spend();const e=project.world.entities[i];if(e.id===id)moved=e;else if(e.id===pathId)path=e;}
    let owner=null;
    for(let i=base.world.relations.length;i<project.world.relations.length;i++){
     q.spend();const r=project.world.relations[i];
     if(r.kind==='access-binding'&&r.sourceId===id&&r.targetId===pathId&&!binding)binding=r;
     else if(r.kind==='connection'&&r.sourceId===pathId&&!connection)connection=r;
     else if(r.kind==='admin-owner'&&r.sourceId===id&&['settlement','region'].includes(es.get(r.targetId)?.kind)&&!owner)owner=r;else return null;
    }
    if(!owner||!binding||!connection)return null;nwLawPathEnd(path,binding.payload.providerPort);
   }else{
    const own=bindings.get(id)||[],served=consumers.get(pathId)||[],priorConnections=connections.get(pathId)||[];
    if(own.length!==1||served.length!==1||served[0]!==own[0]||priorConnections.length!==1)return null;binding=own[0];
    // Roots are carried only from this invocation's complete structural and
    // geometry traversal, never supplied by a caller or retained as a proof.
    q.spend(3);moved=roots.building;path=roots.path??es.get(pathId);connection=roots.connection??priorConnections[0];
    if(moved?.id!==id||path?.id!==pathId||connection?.kind!=='connection'||connection.sourceId!==pathId)return null;
    if(!moved||!path||!connection||connection.id!==priorConnections[0].id)return null;
   }
   const road=es.get(connection.targetId);
   if(road?.kind!=='road'||road.payload.rights!=='public'||path.payload.rights!=='public')nwLawFail('ineligible access terminal');
   if(binding.payload.providerPort.end===connection.payload.sourcePort.end)nwLawFail('required route does not terminate at eligible road');
   const points=nwLawPathFrom(path,binding.payload.providerPort.end),radius=path.payload.width/2;
   const entry=nwLawEntrance(moved,binding.payload.entrance,q);
   if(!nwLawSame(entry,points[0]))nwLawFail('entrance and path endpoint do not coincide');
   const terminalEnd=nwLawPathEnd(path,connection.payload.sourcePort);
   const station=nwLawStation(road,connection.payload.targetPort,es,q);
   if(!nwLawClose(terminalEnd,station.point))nwLawFail('disconnected road station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[pathId,road.id]});
   try{nwLawRoadClear(points,radius,station,road,es,q);}catch(error){nwLawInvolved(error,[pathId,road.id]);}
   const polygons=nwGeometryWorldPolygons(moved,q);
   try{nwLawBuildingEntranceClear(points,radius,moved,binding.payload.entrance,polygons,q);}catch(error){nwLawInvolved(error,[pathId,id]);}
   const pathBox=nwLawObstructionBox([points],q),movedBox=nwLawObstructionBox(polygons.map(p=>{q.spend();return p.outer;}),q);
   const bh=nwQueryObstructionGrid(bg,pathBox,radius,q),rh=nwQueryObstructionGrid(rg,pathBox,radius,q),ph=nwQueryObstructionGrid(pg,movedBox,0,q);
   let buildingVisits=0,roadVisits=0,reversePathVisits=0;
   // All unrelated buildings and roads against the changed route. The
   // moved consumer is checked directly above, never through its old box.
   for(const i of bh??buildings.keys()){
    q.spend();const b=buildings[i];if(b.id===id)continue;buildingVisits++;
    if(nwLawObstructionMayMeet(pathBox,b.box,radius)&&nwGeometryPathHitsPolygons(points,radius,b.polygons,q))nwLawFail('access route obstructed by building','RELATIONSHIP_CONFLICT',{affectedRecordIds:[pathId,b.id]});
   }
   for(const i of rh??roads.keys()){
    q.spend();const r=roads[i];if(r.id===road.id)continue;roadVisits++;
    if(!nwLawObstructionMayMeet(pathBox,r.box,radius))continue;
    for(let a=0;a<points.length-1;a++)for(let b=0;b<r.points.length-1;b++){
     q.spend();if(nwGeometrySegmentsNear(points[a],points[a+1],r.points[b],r.points[b+1],radius+r.road.payload.width/2,q))nwLawFail('access route intersects unrelated road','RELATIONSHIP_CONFLICT',{affectedRecordIds:[pathId,r.id]});
    }
   }
   // Reverse obstruction: every unchanged route whose full swept envelope
   // may meet the moved building, including unbound or remote-owned paths.
   // Baseline full law proves all other unchanged pair checks.
   for(const i of ph??paths.keys()){
    q.spend();const r=paths[i];if(r.id===pathId)continue;reversePathVisits++;
    if(nwLawObstructionMayMeet(movedBox,r.box,0)&&nwGeometryPathHitsPolygons(r.path.geometry.points,r.path.payload.width/2,polygons,q))nwLawFail('access route obstructed by building','RELATIONSHIP_CONFLICT',{affectedRecordIds:[r.id,id]});
   }
   return Object.freeze({stage:'research-local-relationships',entityCount:geometry.entityCount,relationCount:geometry.relationCount,requiredBindings:baseline.requiredBindings+Number(geometry.copy),geometry,buildingVisits,roadVisits,reversePathVisits,fallbacks:Number(bh===null)+Number(rh===null)+Number(ph===null),work:q.snapshot()});
  }
 });
 NW_LOCAL_DISTRICTS.add(district);return district;
}
const NW_LAW_ACTIONS=Object.freeze({
 translate:['pose'],reshape:['geometry'],connect:['function'],detach:['function'],rebind:['function'],
 retire:['existence','pose','geometry','function'],reconstruct:['existence','pose','geometry','function'],create:['existence']
});
// Pure initial direct-target eligibility, never a grant to Apply. Caller
// must supply trusted actor and actual effects in future host. No inference
// of authority from origin or a selected command label.
export function nwDirectEligibility(project,{targetId,actor,action},m=nwCreateStructureMeter()){
 nwValidateRelationships(project,m);
 if(!['manual','automated'].includes(actor)||!Object.hasOwn(NW_LAW_ACTIONS,action))nwLawFail('unsupported actor or action','INVALID_INPUT');
 const w=project.world;
 let target=null;
 for(const record of [...w.entities,...w.relations]){m.spend();if(record.id===targetId)target=record;}
 if(!target)nwLawFail('unknown permission target','INVALID_INPUT');
 const result=(allowed,reason)=>Object.freeze({allowed,reason,stage:'eligibility-only'});
 for(const l of w.policies.locks){m.spend();if(l.targetId===targetId&&NW_LAW_ACTIONS[action].includes(l.aspect))return result(false,'hard-lock');}
 // No accepted destructive automation until finite consequences, explicit
 // review and independent transition verifier are available.
 if(actor==='automated'&&['retire','reconstruct'].includes(action))return result(false,'destructive-capability-disabled');
 if(['create','reconstruct'].includes(action))return result(false,'creation-capability-not-mounted');
 for(const r of w.policies.rules){m.spend();if(r.targetId===targetId&&r.actor===actor&&r.action===action)return result(r.decision==='allow','direct-rule');}
 if(actor==='manual')return result(true,'direct-manual-eligibility');
 return result(false,'default-deny');
}


// RE-12F: preserve an accepted station on an unchanged collinear portion
// of a reshaped road. This is a locator remap, not a route search. The
// original side and physical terminal are retained; ambiguity refuses.
export function nwRetainRoadStation(oldRoad,newRoad,locator,entities,m,split=false){
 const old=nwLawStation(oldRoad,locator,entities,m),a=old.points[old.segment],b=old.points[old.segment+1];
 const points=nwRoadCentreline(newRoad,entities),radius=oldRoad.payload.width/2;
 const center={x:old.point.x-old.normal.x*radius,y:old.point.y-old.normal.y*radius};
 // If every point up through the original serving segment is identical,
 // the locator already has the exact correct cumulative representation.
 // Still scan all segments to reject ambiguous continuation.
 let samePrefix=points.length>old.segment+1;
 if(samePrefix)for(let k=0;k<=old.segment+1;k++){
  m.spend();const p=points[k],q=old.points[k];
  if(p.x!==q.x||p.y!==q.y||p.z!==q.z){samePrefix=false;break;}
 }
 let prefix=0;const matches=[];
 for(let i=0;i<points.length-1;i++){
  m.spend();const {a:c,b:d,length:len,end}=nwRoadSegmentMetrics(points,i,prefix);
  if(len>0&&(split?nwEntranceFacePosition(a,b,c,m)&&nwEntranceFacePosition(a,b,d,m):nwOrientation(a,b,c,m)===0&&nwOrientation(a,b,d,m)===0)&&(b.x-a.x)*(d.x-c.x)+(b.y-a.y)*(d.y-c.y)>0){
   const along=(center.x-c.x)*(d.x-c.x)/len+(center.y-c.y)*(d.y-c.y)/len;
   if(along>NW_ACCESS_TOL&&len-along>NW_ACCESS_TOL){
    const next=samePrefix&&i===old.segment?locator:{...locator,distance:prefix+along};
    const witness=nwLawStation(newRoad,next,entities,m);
    if(witness.segment===i&&nwLawClose(witness.point,old.point))matches.push(next);
   }
  }
  prefix=end;
 }
 if(matches.length!==1)nwLawFail('road reshape requires a unique continuing access station','RELATIONSHIP_CONFLICT',{affectedRecordIds:[oldRoad.id]});
 return matches[0];
}


function nwAccelerationOriginalnwLawBuildingEntranceClear(points,r,building,locator,worldPolygons,m){m.spend();const compute=()=>{nwTwoKEntranceClearOriginal(points,r,building,locator,worldPolygons,m);return true;};if(nwTwoKPolygonsOrigin(worldPolygons)!==building.geometry)return compute();return nwPureFact(m,'entrance-clear-v1',[points,building.geometry,building.payload],r+'|'+locator.kind+'|'+locator.key,compute); }

function nwLawBuildingEntranceClear(...args){return accelerationClock("entrance-clear",args[5],()=>nwAccelerationOriginalnwLawBuildingEntranceClear(...args));}

export function nwValidateRelationships(...args){return nwAccelerationNumbers("relationships",()=>accelerationClock("full-law",args[1],()=>nwAccelerationOriginalnwValidateRelationships(...args)));}

function nwSealImmutable(...args){return accelerationClock("seal-authentication",args[1],()=>nwAccelerationOriginalnwSealImmutable(...args));}

export function nwTwoKSeal(value,m,freeze=false){return nwSealImmutable(value,m,freeze); }

export function nwCreateResearchLocalRelationships(...args){return accelerationClock("preparation-relationship-district",args[1],()=>nwAccelerationOriginalnwCreateResearchLocalRelationships(...args));}

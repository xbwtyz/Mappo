import {nwCompleteCarrierEdit} from './world-water.js';
// RD-4A: detached, metered centreline reconnaissance. This module grants
// no creation, connection, allocation, demolition or accepted-world authority.
import { NwDiagnosticError,nwIsEngineRefusal } from './world-diagnostic.js';
import { nwCreateStructureMeter,nwValidateStructure,nwPlanAddresses } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships,nwRetainRoadStation,nwValidateExclusiveAccessRoute } from './world-relationships.js';
import {nwMoveBentStation} from './world-transformation.js';
import {nwRepairCrossroadsAccess,nwAccessGroupReassign} from './world-access.js';
import { nwSegmentRelation,nwOrientation,nwGeometrySegmentsNear,nwRoadCentreline,nwRoadSegmentLength,nwValidateRoadCorridorContact,nwRoadTerminalDegrees,nwBoundedStraightInterior,NW_ROAD_CONSTRUCTION_DEVIATION } from './world-geometry.js';
const NW_CROSSROADS_CONTACT_LIMIT=256;
const nwCrossroadsFail=(message,code='INVALID_INPUT',evidence={})=>{throw new NwDiagnosticError(code,'Native crossroads: '+message,evidence,'crossroads');};
const nwCrossroadsSame=(a,b)=>a.x===b.x&&a.y===b.y;
const nwCrossroadsXY=p=>({x:p.x||0,y:p.y||0});
const nwCrossroadsCompare=(a,b)=>a<b?-1:a>b?1:0;
const nwCrossroadsPointOrder=(a,b)=>a.x-b.x||a.y-b.y;
const nwCrossroadsBetween=(p,a,b)=>p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
const nwCrossroadsOn=(p,a,b,m)=>nwCrossroadsBetween(p,a,b)&&nwOrientation(a,b,p,m)===0;
function nwCrossroadsTerminal(r,p){
 return nwCrossroadsSame(r.points[0],p)?r.startId:nwCrossroadsSame(r.points.at(-1),p)?r.endId:null;
}
function nwCrossroadsBoxNear(a,b,c,d,pad){
 // Conservative broad phase only, never used as final contact proof.
 const r=pad+1e-8;
 return Math.max(a.x,b.x)+r>=Math.min(c.x,d.x)&&Math.max(c.x,d.x)+r>=Math.min(a.x,b.x)&&Math.max(a.y,b.y)+r>=Math.min(c.y,d.y)&&Math.max(c.y,d.y)+r>=Math.min(a.y,b.y);
}
function nwCrossroadsWitness(a,b,c,d,m){
 // The exact predicate establishes a crossing; floating interpolation only
 // proposes a coordinate. Reject a nonrepresentable point, never round
 // a split off either centreline or silently change road geometry.
 const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-c.x,vy=d.y-c.y,den=ux*vy-uy*vx;
 if(!Number.isFinite(den)||den===0)return null;
 const t=((c.x-a.x)*vy-(c.y-a.y)*vx)/den,p=nwCrossroadsXY({x:a.x+t*ux,y:a.y+t*uy});
 if(!Number.isFinite(t)||t<=0||t>=1||!Number.isFinite(p.x)||!Number.isFinite(p.y)||[a,b,c,d].some(q=>nwCrossroadsSame(q,p))||!nwCrossroadsOn(p,a,b,m)||!nwCrossroadsOn(p,c,d,m))return null;
 return p;
}
// Only a proven proper crossing is eligible. Construct one common
// represented junction using independent interpolation from both segments;
// the shared road split kernel verifies a strict interior and an exact
// dyadic perpendicular error bound on each. No near-miss snapping.
function nwCrossroadsConstruct(a,b,c,d,m){
 m.spend();
 const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-c.x,vy=d.y-c.y,den=ux*vy-uy*vx;
 if(!Number.isFinite(den)||den===0)return null;
 const t=((c.x-a.x)*vy-(c.y-a.y)*vx)/den,k=((c.x-a.x)*uy-(c.y-a.y)*ux)/den;
 if(!(t>0&&t<1&&k>0&&k<1))return null;
 const p=nwCrossroadsXY({x:a.x+t*ux,y:a.y+t*uy}),q=nwCrossroadsXY({x:c.x+k*vx,y:c.y+k*vy}),bound=NW_ROAD_CONSTRUCTION_DEVIATION;
 if(![p.x,p.y,q.x,q.y].every(Number.isFinite)||Math.hypot(p.x-q.x,p.y-q.y)>bound)return null;
 // Prefer exactly represented constant axes when available.
 const point=nwCrossroadsXY({x:ux===0?a.x:vx===0?c.x:p.x,y:uy===0?a.y:vy===0?c.y:p.y});
 if(Math.hypot(point.x-p.x,point.y-p.y)>bound||Math.hypot(point.x-q.x,point.y-q.y)>bound||
    [a,b,c,d].some(z=>nwCrossroadsSame(z,point))||
    !nwBoundedStraightInterior(a,b,point,m)||!nwBoundedStraightInterior(c,d,point,m))return null;
 return point;
}
function nwCrossroadsClassify(a,b,i,j,radius,m,construct=false){
 const p=a.points[i],q=a.points[i+1],u=b.points[j],v=b.points[j+1];
 if(!nwCrossroadsBoxNear(p,q,u,v,radius))return null;
 const relation=nwSegmentRelation(p,q,u,v,m);
 const row={roadIds:[a.id,b.id],segmentIndices:[i,j]};
 if(relation==='disjoint'){
  if(radius>0&&nwGeometrySegmentsNear(p,q,u,v,radius,m))return {...row,kind:'near-miss',disposition:'no-automatic-connection'};
  return null;
 }
 if(relation==='overlap')return {...row,kind:'overlap',disposition:'ambiguous-overlap'};
 if(relation==='cross'){
  const point=nwCrossroadsWitness(p,q,u,v,m);
  if(point)return {...row,kind:'x-crossing',point,disposition:'exact-witness'};
  const represented=construct?nwCrossroadsConstruct(p,q,u,v,m):null;
  return {...row,kind:'x-crossing',point:represented,disposition:represented?'bounded-witness':'unrepresentable-witness'};
 }
 const contacts=[p,q,u,v].filter(z=>nwCrossroadsOn(z,p,q,m)&&nwCrossroadsOn(z,u,v,m)).sort(nwCrossroadsPointOrder);
 if(!contacts.length||contacts.some(z=>!nwCrossroadsSame(z,contacts[0])))nwCrossroadsFail('touch witness inconsistent','INTERNAL_VERIFICATION_DEFECT');
 const point=nwCrossroadsXY(contacts[0]),aEnd=nwCrossroadsTerminal(a,point),bEnd=nwCrossroadsTerminal(b,point);
 if(aEnd&&bEnd)return {...row,kind:aEnd===bEnd?'shared-junction':'endpoint-touch',point,junctionIds:[aEnd,bEnd],disposition:aEnd===bEnd?'already-connected':'distinct-junction-identities'};
 if(aEnd||bEnd)return {...row,kind:'t-junction',point,junctionIds:[aEnd,bEnd],disposition:'exact-witness'};
 // An interior bend can touch another interior segment without a proper
 // X crossing. Retain the witness, but do not infer crossing topology.
 return {...row,kind:'interior-touch',point,junctionIds:[null,null],disposition:'ambiguous-interior-touch'};
}
function nwCrossroadsFreeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))nwCrossroadsFreeze(v);Object.freeze(x);}return x;}
// Inspect one selected road against all other native roads, or an exact pair.
// Input can be a structurally valid detached candidate that has not yet passed
// geometry admission. Structural z=0 is mandatory; no grade separation.
export function nwInspectCrossroads(project,request,m=nwCreateStructureMeter()){
 if(!request||![Object.prototype,null].includes(Object.getPrototypeOf(request))||Reflect.ownKeys(request).length!==2||!['roadIds','nearMetres'].every(k=>{const d=Object.getOwnPropertyDescriptor(request,k);return d?.enumerable&&Object.hasOwn(d,'value');}))nwCrossroadsFail('expected roadIds and nearMetres');
 const {roadIds,nearMetres}=request;
 if(!Array.isArray(roadIds)||roadIds.length<1||roadIds.length>2||new Set(roadIds).size!==roadIds.length||roadIds.some(id=>typeof id!=='string')||!Number.isFinite(nearMetres)||nearMetres<0||nearMetres>100)nwCrossroadsFail('one or two distinct roads and near radius 0–100 m required');
 nwValidateStructure(project,m);
 const selected=new Set(roadIds),roads=nwCrossroadsRoads(project,m,roadIds.length===2?selected:null);
 for(const id of selected){m.spend();if(!roads.has(id))nwCrossroadsFail('selected road missing');}
 return nwCrossroadsScan(project.world,roads,selected,nearMetres,m);
}
// A single prepared inventory and pair classifier for inspection and staged
// surveys. The caller validates structure; no world admission is implied.
function nwCrossroadsRoads(project,m,only=null){
 const entities=new Map(),roads=new Map();
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);}
 for(const e of project.world.entities){
  m.spend();if(e.kind!=='road'||only&&!only.has(e.id))continue;
  const {startId,endId}=e.payload,points=nwRoadCentreline(e,entities);
  for(let i=1;i<points.length;i++){m.spend();if(nwCrossroadsSame(points[i-1],points[i]))nwCrossroadsFail('degenerate road segment','GEOMETRIC_CONFLICT');}
  roads.set(e.id,{id:e.id,startId,endId,points});
 }
 return roads;
}
function nwCrossroadsScan(w,roads,selected,nearMetres,m,construct=false){
 const rows=[],involved=new Set();
 // Changed/selected roads versus all roads, once per unordered pair.
 // Avoid scanning every stationary/stationary pair in a local edit.
 for(const id of selected)for(const other of roads.values()){
  m.spend();if(id===other.id||selected.has(other.id)&&id>other.id)continue;
  const root=roads.get(id),[x,y]=id<other.id?[root,other]:[other,root];
  for(let i=0;i<x.points.length-1;i++)for(let j=0;j<y.points.length-1;j++){
   m.spend();const row=nwCrossroadsClassify(x,y,i,j,nearMetres,m,construct);if(!row)continue;
   if(rows.length===NW_CROSSROADS_CONTACT_LIMIT)nwCrossroadsFail('contact inventory exceeds bounded output','RESOURCE_EXHAUSTED');
   rows.push(row);involved.add(x.id);involved.add(y.id);
   for(const id of row.junctionIds||[])if(id)involved.add(id);
  }
 }
 rows.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.roadIds[0],b.roadIds[0])||nwCrossroadsCompare(a.roadIds[1],b.roadIds[1])||a.segmentIndices[0]-b.segmentIndices[0]||a.segmentIndices[1]-b.segmentIndices[1];});
 // Observe records that could matter for a later transaction; never infer
 // permission from an empty inventory. Scope/inherited authority and station
 // remapping must be checked by the later admission/verification operation.
 const dependencyIds=[],ruleTargets=new Set(),lockTargets=new Set();
 for(const r of w.relations){m.spend();if(involved.has(r.sourceId)||involved.has(r.targetId))dependencyIds.push(r.id);}
 for(const r of w.policies.rules){m.spend();if(involved.has(r.targetId))ruleTargets.add(r.targetId);}
 for(const l of w.policies.locks){m.spend();if(involved.has(l.targetId))lockTargets.add(l.targetId);}
 const sorted=values=>[...values].sort((a,b)=>{m.spend();return nwCrossroadsCompare(a,b);});
 return nwCrossroadsFreeze({roadIds:sorted(selected),nearMetres,contacts:rows,dependencyIds:sorted(dependencyIds),explicitRuleTargets:sorted(ruleTargets),explicitLockTargets:sorted(lockTargets)});
}


// DC-1: derive the changed network from accepted and staged roots rather
// than trusting a caller-supplied selected-road list. Road creation/deletion
// is outside this pre-topology survey; endpoint movement includes every
// incident road whose represented centreline actually changed.
export function nwSurveyStagedCrossroads(base,staged,m=nwCreateStructureMeter(),construct=false){
 nwValidateStructure(base,m);nwValidateStructure(staged,m);
 const before=nwCrossroadsRoads(base,m),after=nwCrossroadsRoads(staged,m),changed=new Set();
 if(before.size!==after.size)nwCrossroadsFail('survey requires unchanged road identity inventory','CANDIDATE_UNSUPPORTED');
 for(const [id,road] of after){
  m.spend();const old=before.get(id);
  if(!old)nwCrossroadsFail('survey requires unchanged road identity inventory','CANDIDATE_UNSUPPORTED');
  if(old.startId!==road.startId||old.endId!==road.endId||old.points.length!==road.points.length||road.points.some((p,i)=>{m.spend();return !nwCrossroadsSame(p,old.points[i]);}))changed.add(id);
 }
 return nwGroupCrossroadsSites(staged,after,changed,m,construct);
}
// Drawing roots have already been independently derived from explicit
// creation intent by world-road-edit. Select only those fresh road IDs
// in that detached world, not arbitrary caller-selected accepted roads.
export function nwSurveyDrawCrossroads(staged,createdRoadIds,m=nwCreateStructureMeter()){
 nwValidateStructure(staged,m);
 const roads=nwCrossroadsRoads(staged,m),changed=new Set(createdRoadIds);
 if(changed.size!==createdRoadIds.length||[...changed].some(id=>!roads.has(id)))nwCrossroadsFail('invalid detached drawing road inventory','INTERNAL_VERIFICATION_DEFECT');
 return nwGroupCrossroadsSites(staged,roads,changed,m,true);
}
function nwGroupCrossroadsSites(staged,after,changed,m,construct){
 const inventory=nwCrossroadsScan(staged.world,after,changed,0,m,construct),sites=new Map(),blockedContactIndices=[];
 // Exact X/T contacts at one represented point form one site, retaining
 // the raw pair/segment witnesses for construction. Existing shared
 // junctions alone need no edit. Distinct identities require a later
 // explicit weld contract; never infer retirement from coincidence.
 const key=p=>JSON.stringify([p.x,p.y]);
 for(const [i,row] of inventory.contacts.entries()){
  m.spend();if(row.disposition==='already-connected')continue;
  if(!['exact-witness','bounded-witness'].includes(row.disposition)){blockedContactIndices.push(i);continue;}
  const k=key(row.point);let site=sites.get(k);
  if(!site){site={point:row.point,roadIds:new Set(),junctionIds:new Set(),contactIndices:[]};sites.set(k,site);}
  for(const id of row.roadIds){m.spend();site.roadIds.add(id);}
  for(const id of row.junctionIds||[]){m.spend();if(id)site.junctionIds.add(id);}
  site.contactIndices.push(i);
 }
 // An existing isolated junction at the exact point also matters. Do not
 // choose a survivor or grant connection rights here.
 for(const e of staged.world.entities){
  m.spend();if(e.kind==='junction'){const site=sites.get(key(e.geometry.position));if(site)site.junctionIds.add(e.id);}
 }
 const sorted=values=>[...values].sort((a,b)=>{m.spend();return nwCrossroadsCompare(a,b);});
 const grouped=[...sites.values()].sort((a,b)=>{m.spend();return nwCrossroadsPointOrder(a.point,b.point);}).map(s=>{
  m.spend();const junctionIds=sorted(s.junctionIds);
  return {point:s.point,roadIds:sorted(s.roadIds),junctionIds,contactIndices:s.contactIndices,disposition:junctionIds.length>1?'ambiguous-junction-identities':s.contactIndices.some(i=>inventory.contacts[i].disposition==='bounded-witness')?(s.contactIndices.length===1&&!junctionIds.length?'bounded-site':'ambiguous-bounded-site'):'exact-site'};
 });
 return nwCrossroadsFreeze({...inventory,sites:grouped,blockedContactIndices});
}


// Crossroads Revisited A1: detached endpoint weld. A valid accepted
// world need not already contain an illegal coincident junction.
// Explicit source/target identity determines the survivor. No inference
// from proximity, no implicit destruction and no served-road repair.
export function nwPlanJunctionWeld(base,request,m=nwCreateStructureMeter()){
 const fields=['sourceId','targetId'];
 if(!request||![Object.prototype,null].includes(Object.getPrototypeOf(request))||Reflect.ownKeys(request).length!==2||!fields.every(k=>{const d=Object.getOwnPropertyDescriptor(request,k);return d?.enumerable&&Object.hasOwn(d,'value')&&typeof d.value==='string';})||request.sourceId===request.targetId)nwCrossroadsFail('distinct source and destination junction IDs required');
 const w=base.world,es=new Map(),incident=[];let waters=false;
 nwValidateStructure(base,m);
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan'||e.kind==='waterBody')waters=true;if(e.kind==='road'&&(e.payload.startId===request.sourceId||e.payload.endId===request.sourceId))incident.push(e);}
 const source=es.get(request.sourceId),target=es.get(request.targetId);
 if(source?.kind!=='junction'||target?.kind!=='junction')nwCrossroadsFail('source and target must be existing junctions');
 if(!incident.length)nwCrossroadsFail('weld requires at least one source incident road','CANDIDATE_UNSUPPORTED');
 const affected=new Set([source.id,...incident.map(e=>e.id)]);
 // Retiring an identity with scoped policies or dependencies is a
 // separate design problem; never silently discard a rule or relation.
 for(const r of w.policies.rules){m.spend();if(r.targetId===source.id)nwCrossroadsFail('source junction has explicit policy','AUTHORITY_RESTRICTION');}
 for(const r of w.policies.locks){m.spend();if(r.targetId===source.id)nwCrossroadsFail('source junction is protected','AUTHORITY_RESTRICTION');}
 for(const r of w.relations){m.spend();if(affected.has(r.sourceId)||affected.has(r.targetId))nwCrossroadsFail('dependent source or incident road requires separate weld admission','CANDIDATE_UNSUPPORTED');}
 const authority=nwCreateAuthority(w,m),guard=(id,action)=>nwRequireAuthority(authority,{id,actor:'manual',action},{guard:true});
 guard(source.id,'retire');guard(source.id,'detach');guard(target.id,'connect');
 const replacements=new Map(),effects=[];
 for(const road of incident){
  m.spend();
  const atStart=road.payload.startId===source.id,other=atStart?road.payload.endId:road.payload.startId;
  if(other===target.id)nwCrossroadsFail('weld would produce a self-loop','GEOMETRIC_CONFLICT');
  // Other endpoint and all interior points keep exact identity/geometry.
  // Full geometry validation later rejects duplicate edges, overlap,
  // degenerate segments, building conflicts and unresolved crossings.
  for(const action of ['reshape','detach','connect'])guard(road.id,action);
  guard(other,'connect');guard(other,'detach');
  const payload={...road.payload,[atStart?'startId':'endId']:target.id};
  replacements.set(road.id,{...road,payload});
  effects.push({id:road.id,kind:'road',action:'reshape',actor:'manual'});
 }
 effects.push({id:source.id,kind:'junction',action:'retire',actor:'manual'});
 effects.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 return {sourceId:source.id,targetId:target.id,replacements,effects,waters};
}
export function nwBuildJunctionWeld(base,request,m=nwCreateStructureMeter()){
 const plan=nwPlanJunctionWeld(base,request,m),entities=[];
 for(const e of base.world.entities){m.spend();if(e.id!==plan.sourceId)entities.push(plan.replacements.get(e.id)||e);}
 const root={...base,world:{...base.world,entities}},c=plan.waters?nwCompleteCarrierEdit(base,root,m,{kind:'weld',sourceId:request.sourceId,targetId:request.targetId}):{project:root,effects:[]},project=c.project,evidence=nwValidateRelationships(project,m);
 return {project,effects:[...plan.effects,...c.effects],evidence};
}
function nwCrossroadsEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
// Independent record admission reconstructs the exact permitted delta
// from the accepted input and named intent, not from candidate records.
export function nwVerifyJunctionWeld(base,after,request,reported,m=nwCreateStructureMeter()){
 const plan=nwPlanJunctionWeld(base,request,m);
 if(plan.waters){const root={...base,world:{...base.world,entities:base.world.entities.filter(e=>{m.spend();return e.id!==plan.sourceId;}).map(e=>{m.spend();return plan.replacements.get(e.id)||e;})}},c=nwCompleteCarrierEdit(base,root,m,{kind:'weld',sourceId:request.sourceId,targetId:request.targetId}),effects=[...plan.effects,...c.effects];if(!nwCrossroadsEqual(c.project,after,m)||!nwCrossroadsEqual(effects,reported,m))nwCrossroadsFail('weld bridge complete delta differs','INTERNAL_VERIFICATION_DEFECT');nwValidateRelationships(after,m);return effects;}

 const a=base.world,b=after.world,eq=(x,y)=>nwCrossroadsEqual(x,y,m);
 if(!eq({...base,world:null},{...after,world:null})||!eq({...a,entities:null},{...b,entities:null})||b.entities.length!==a.entities.length-1)nwCrossroadsFail('weld changed unrelated records or metadata','INTERNAL_VERIFICATION_DEFECT');
 let index=0;
 for(const e of a.entities){
  m.spend();if(e.id===plan.sourceId)continue;
  if(!eq(plan.replacements.get(e.id)||e,b.entities[index++]))nwCrossroadsFail('weld entity delta differs','INTERNAL_VERIFICATION_DEFECT');
 }
 if(!eq(plan.effects,reported))nwCrossroadsFail('weld effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);
 return plan.effects;
}


// DC-2/DC-3A: bounded detached topology delta. The staged root must come
// from a separately authorized/verified root engine in the future host.
// This seam deliberately neither approves root movement nor publishes it.
function nwForgePlan(base,staged,m,drawingIds=null){
 if(drawingIds!==null&&base!==staged)nwCrossroadsFail('drawing forge requires one detached root','INTERNAL_VERIFICATION_DEFECT');
 const survey=drawingIds===null?nwSurveyStagedCrossroads(base,staged,m,true):nwSurveyDrawCrossroads(staged,drawingIds,m);
 if(survey.blockedContactIndices.length||!survey.sites.length||survey.sites.some(s=>!['exact-site','bounded-site'].includes(s.disposition))){
  const blocked=survey.blockedContactIndices.map(i=>survey.contacts[i]),ambiguous=survey.sites.filter(s=>!['exact-site','bounded-site'].includes(s.disposition)),reasons=[...new Set([...blocked.map(c=>c.disposition),...ambiguous.map(s=>s.disposition)])];
  const affectedRecordIds=[...new Set([...blocked,...ambiguous].flatMap(c=>c.roadIds))].slice(0,32);
  nwCrossroadsFail('forge requires one unambiguous exact site or bounded crossing with no unresolved contacts'+(reasons.length?': '+reasons.join(', '):': no crossing site'),'CANDIDATE_UNSUPPORTED',{affectedRecordIds});
 }
 const w=staged.world,es=new Map(),old=new Map(),scopes=new Set();
 for(const e of base.world.entities){m.spend();old.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 // DC-2 accepts geometry-only staging: no new/removed records, policy,
 // allocation, relationship or non-geometric payload changes. Root intent
 // and root effect authorization remain the calling operation's duty.
 if(old.size!==es.size||!nwCrossroadsEqual({...base,world:null},{...staged,world:null},m)||!nwCrossroadsEqual({...base.world,entities:null},{...w,entities:null},m))nwCrossroadsFail('forge requires unchanged staged metadata and identity inventory','CANDIDATE_UNSUPPORTED');
 for(const [id,e] of es){
  m.spend();const prior=old.get(id);
  if(!prior||!nwCrossroadsEqual({...prior,geometry:null},{...e,geometry:null},m)||!['road','junction'].includes(e.kind)&&!nwCrossroadsEqual(prior,e,m))nwCrossroadsFail('forge requires road/junction-only geometric staging','CANDIDATE_UNSUPPORTED');
 }
 const authority=nwCreateAuthority(base.world,m),guard=(id,action)=>nwRequireAuthority(authority,{id,actor:'automated',action},{guard:true,defaultAllowed:true});
 const splits=new Map(),keys=[],sites=[];
 for(const [index,site] of survey.sites.entries()){
  m.spend();const point={...site.point,z:0},reuse=site.junctionIds[0]||null,key='junction:'+index;
  sites.push({point,reuse,key});
  if(reuse)guard(reuse,'connect');else keys.push(key);
  for(const id of site.roadIds){
   m.spend();const road=es.get(id),points=nwRoadCentreline(road,es);
   if(nwCrossroadsSame(points[0],point)||nwCrossroadsSame(points.at(-1),point)){
    const endpoint=nwCrossroadsSame(points[0],point)?road.payload.startId:road.payload.endId;
    if(endpoint!==reuse)nwCrossroadsFail('incompatible terminal identity','INTERNAL_VERIFICATION_DEFECT');
    guard(id,'connect');continue;
   }
   let cut=null;
   if(site.disposition==='bounded-site'){
    const contact=survey.contacts[site.contactIndices[0]],segment=contact.segmentIndices[contact.roadIds.indexOf(id)];
    if(!Number.isInteger(segment)||!points[segment+1]||!nwBoundedStraightInterior(points[segment],points[segment+1],point,m))nwCrossroadsFail('missing bounded split witness','INTERNAL_VERIFICATION_DEFECT');
    cut={segment,vertex:false,point,index};
   }
   for(let i=1;!cut&&i<points.length;i++){
    m.spend();
    if(nwCrossroadsSame(points[i],point)){cut={segment:i-1,vertex:true,point,index};break;}
    if(!nwCrossroadsSame(points[i-1],point)&&nwCrossroadsOn(point,points[i-1],points[i],m)){
     cut={segment:i-1,vertex:false,point,index};break;
    }
   }
   if(!cut)nwCrossroadsFail('missing exact split witness','INTERNAL_VERIFICATION_DEFECT');
   let split=splits.get(id);
   if(!split){
    for(const action of ['reshape','detach','connect','create'])guard(id,action);
    for(const endpoint of [road.payload.startId,road.payload.endId])for(const action of ['detach','connect'])guard(endpoint,action);
    split={road,points,cuts:[]};splits.set(id,split);
   }
   split.cuts.push(cut);keys.push('tail:'+id+':'+index);
  }
 }
 if(!splits.size)nwCrossroadsFail('site has no road interior to split','INTERNAL_VERIFICATION_DEFECT');
 // No unreviewed policy or relationship inheritance into a fresh fragment.
 // Match the conservative scope rule of the existing explicit split,
 // using the automated actor for topology companions.
 for(const r of base.world.policies.rules){
  m.spend();if(splits.has(r.targetId)||scopes.has(r.targetId)&&r.actor==='automated'&&['create','connect'].includes(r.action)&&r.decision==='deny')nwCrossroadsFail('policy-bearing split or unresolved creation scope','AUTHORITY_RESTRICTION');
 }
 for(const l of base.world.policies.locks){m.spend();if(scopes.has(l.targetId))nwCrossroadsFail('protected creation scope','AUTHORITY_RESTRICTION');}
 const moved=new Set(survey.roadIds),changed=new Set([...moved,...splits.keys()]),stationEdges=[],bindings=new Map(),connections=new Map(),otherPathRelations=new Set();
 const append=(map,id,r)=>{m.spend();const rows=map.get(id)||[];rows.push(r);map.set(id,rows);};
 for(const r of w.relations){
  m.spend();
  if(r.kind==='access-binding')append(bindings,r.targetId,r);
  else if(r.kind==='connection')append(connections,r.sourceId,r);
  else for(const id of [r.sourceId,r.targetId]){m.spend();if(es.get(id)?.kind==='accessPath')otherPathRelations.add(id);}
  if(!changed.has(r.sourceId)&&!changed.has(r.targetId))continue;
  if(r.kind==='connection'&&r.payload.targetPort.kind==='roadStation'&&changed.has(r.targetId)&&es.get(r.sourceId)?.kind==='accessPath'){stationEdges.push(r);continue;}
  nwCrossroadsFail('dependent road requires infrastructure reconciliation','CANDIDATE_UNSUPPORTED');
 }
 // Existing CW obstruction inventory: only actual changed-road corridor
 // contact can expand the access closure to a stationary other provider.
 const movingRoads=[...moved].map(id=>{m.spend();const r=es.get(id);return {r,points:nwRoadCentreline(r,es)};});
 for(const [id,rows] of connections){
  m.spend();if(rows.some(r=>{m.spend();return changed.has(r.targetId);}))continue;
  const path=es.get(id),pp=path.geometry.points;let hit=false;
  for(const {r,points:rp} of movingRoads){
   m.spend();const radius=path.payload.width/2+r.payload.width/2;
   for(let i=1;i<pp.length&&!hit;i++)for(let j=1;j<rp.length&&!hit;j++){m.spend();hit=nwGeometrySegmentsNear(pp[i-1],pp[i],rp[j-1],rp[j],radius,m);}
   if(hit)break;
  }
  if(hit){if(rows.length!==1)nwCrossroadsFail('obstructed route requires exclusive terminal','CANDIDATE_UNSUPPORTED');stationEdges.push(rows[0]);}
 }
 const reservation=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,keys,m),ids=new Map(reservation.addresses.map(a=>[a.key,a.id]));
 const junctionIds=sites.map(s=>{m.spend();return s.reuse||ids.get(s.key);}),replacements=new Map(),created=[],effects=[],spans=new Map(),relationChanges=new Map();
 const create=e=>{created.push(e);effects.push({id:e.id,kind:e.kind,action:'create',actor:'automated'});};
 for(const [i,s] of sites.entries()){m.spend();if(!s.reuse)create({id:junctionIds[i],kind:'junction',origin:'authored',geometry:{kind:'point',position:s.point},payload:{}});}
 for(const [id,{road,points,cuts}] of splits){
  m.spend();
  // Sort by directed position on the original polyline. Within a segment
  // compare its dominant coordinate, never round cumulative arclength.
  cuts.sort((a,b)=>{
   m.spend();if(a.segment!==b.segment)return a.segment-b.segment;
   const p=points[a.segment],q=points[a.segment+1],axis=Math.abs(q.x-p.x)>=Math.abs(q.y-p.y)?'x':'y';
   return (a.point[axis]-b.point[axis])*Math.sign(q[axis]-p[axis]);
  });
  let begin=1,startId=road.payload.startId,fragmentId=id,prefix=0,segment=0;
  const fragments=[];spans.set(id,fragments);
  for(const cut of cuts){
   m.spend();const end=cut.segment+1,interior=points.slice(begin,end);m.spend(1+interior.length);
   const fragment={...road,id:fragmentId,origin:fragmentId===id?road.origin:'authored',geometry:{...road.geometry,interior},payload:{...road.payload,startId,endId:junctionIds[cut.index]}};
   if(fragmentId===id){replacements.set(id,fragment);effects.push({id,kind:'road',action:'reshape',actor:'automated'});}else create(fragment);
   while(segment<cut.segment){m.spend();prefix+=Math.hypot(points[segment+1].x-points[segment].x,points[segment+1].y-points[segment].y);segment++;}
   const distance=prefix+Math.hypot(cut.point.x-points[segment].x,cut.point.y-points[segment].y);
   fragments.push({road:fragment,end:distance});
   begin=end+(cut.vertex?1:0);startId=junctionIds[cut.index];fragmentId=ids.get('tail:'+id+':'+cut.index);
  }
  const interior=points.slice(begin,-1);m.spend(1+interior.length);
  const tail={...road,id:fragmentId,origin:'authored',geometry:{...road.geometry,interior},payload:{...road.payload,startId}};
  create(tail);fragments.push({road:tail,end:Infinity});
 }
 // The same original directed station selects exactly one continuation.
 // The existing station-retention kernel proves its physical terminal;
 // full relationship validation proves path clearance and span.
 const finalEntities=new Map(es);
 for(const e of replacements.values()){m.spend();finalEntities.set(e.id,e);}
 for(const e of created){m.spend();finalEntities.set(e.id,e);}
 // Splitting a carrier at a dry island retains the crossing identity. Remap
 // the directed metre interval across the actual continuing road fragments;
 // final physical validation still proves every dry join and wet corridor.
 for(const bridge of es.values()){
  m.spend();if(bridge.kind!=='bridgeSpan'||!bridge.geometry.intervals.some(a=>{m.spend();return spans.has(a.carrierId);}))continue;
  guard(bridge.id,'reshape');const intervals=[];
  for(const a of bridge.geometry.intervals){
   m.spend();const fragments=spans.get(a.carrierId);if(!fragments){intervals.push(a);continue;}
   const lo=Math.min(a.fromDistance,a.toDistance),hi=Math.max(a.fromDistance,a.toDistance),parts=[];let begin=0;
   for(const f of fragments){
    m.spend();const points=nwRoadCentreline(f.road,finalEntities);let length=0;for(let k=1;k<points.length;k++){m.spend();length+=nwRoadSegmentLength(points[k-1],points[k]);}
    const left=Math.max(lo,begin),right=Math.min(hi,f.end);
    if(left<right)parts.push({carrierId:f.road.id,fromDistance:left===begin?0:left-begin,toDistance:right===f.end?length:right-begin});
    begin=f.end;
   }
   if(a.fromDistance>a.toDistance){parts.reverse();for(const p of parts){m.spend();[p.fromDistance,p.toDistance]=[p.toDistance,p.fromDistance];}}
   intervals.push(...parts);
  }
  const next={...bridge,geometry:{...bridge.geometry,intervals}};replacements.set(bridge.id,next);finalEntities.set(bridge.id,next);effects.push({id:bridge.id,kind:'bridgeSpan',action:'reshape',actor:'automated'});
 }
 let drawingAuthority=null;
 stationEdges.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 for(const edge of stationEdges){
  m.spend();const locator=edge.payload.targetPort,path=es.get(edge.sourceId),fragments=spans.get(edge.targetId)||[{road:finalEntities.get(edge.targetId),end:Infinity}];
  const bs=bindings.get(path.id)||[],cs=connections.get(path.id)||[],binding=bs[0],exclusive=bs.length===1&&cs.length===1&&binding.payload.providerPort.end!==edge.payload.sourcePort.end&&!otherPathRelations.has(path.id);
  let chosen=null,station=null,points=path.geometry.points;
  try{
   if(!moved.has(edge.targetId)){
    for(const span of fragments){
     m.spend();
     if(Math.abs(locator.distance-span.end)<=path.payload.width/2+.001)nwCrossroadsFail('crossroads too close to access station','RELATIONSHIP_CONFLICT');
     if(locator.distance<span.end){chosen=span.road;break;}
    }
    if(!chosen)nwCrossroadsFail('station fragment missing','INTERNAL_VERIFICATION_DEFECT');
    station=spans.has(edge.targetId)?nwRetainRoadStation(old.get(edge.targetId),chosen,locator,finalEntities,m,true):locator;
   }else{
    if(!exclusive)nwCrossroadsFail('moving served provider requires exclusive complete access','CANDIDATE_UNSUPPORTED');
    const terminal=points[edge.payload.sourcePort.end==='start'?0:points.length-1],matches=[];
    for(const span of fragments){
     m.spend();try{const distance=nwMoveBentStation(span.road,finalEntities,terminal,locator,m);matches.push({road:span.road,distance});}
     catch(e){if(!nwIsEngineRefusal(e,'move'))throw e;}
    }
    if(matches.length!==1)nwCrossroadsFail('no unique continuing moved station','RELATIONSHIP_CONFLICT');
    chosen=matches[0].road;station={...locator,distance:matches[0].distance};
   }
   if(exclusive)nwValidateExclusiveAccessRoute(path,binding,{...edge,targetId:chosen.id,payload:{...edge.payload,targetPort:station}},finalEntities,m);
  }catch(e){
   if(!exclusive||!nwIsEngineRefusal(e,'geometry','relationships','crossroads','move'))throw e;
   // Reconstruct only the original path, on a continuation of its own
   // provider and original side. No retirement or fresh access identity.
   let repair;
   try{repair=nwRepairCrossroadsAccess(path,binding,edge,fragments.map(s=>{m.spend();return s.road;}),finalEntities,m);}
   catch(error){
    // For a drawing obstructing a stationary unsplit provider, the existing
    // creation recovery policy may select a different locally valid provider.
    // Keep moving/split-provider continuation semantics unchanged.
    if(drawingIds===null||changed.has(edge.targetId)||!nwIsEngineRefusal(error,'geometry','relationships','access'))throw error;
    for(const id of [edge.targetId,path.id,edge.id,binding.id,binding.sourceId])guard(id,'rebind');
    guard(path.id,'reshape');
    if(!drawingAuthority)drawingAuthority=nwCreateAuthority({...w,entities:[...finalEntities.values()],allocation:reservation.allocation},m);
    repair=nwAccessGroupReassign(path,binding,edge,finalEntities.get(edge.targetId),finalEntities,0,0,drawingAuthority,m,false,true,true,true);
    nwRequireAuthority(drawingAuthority,{id:repair.roadId,actor:'automated',action:'rebind'},{guard:true,defaultAllowed:true});
   }
   chosen=finalEntities.get(repair.roadId);station=repair.station;points=repair.points;
  }
  const pathChanged=!nwCrossroadsEqual(points,path.geometry.points,m),stationChanged=chosen.id!==edge.targetId||station.distance!==locator.distance||station.side!==locator.side;
  if(!pathChanged&&!stationChanged)continue;
  guard(edge.targetId,'rebind');guard(path.id,'rebind');guard(edge.id,'rebind');
  if(exclusive){guard(binding.id,'rebind');guard(binding.sourceId,'rebind');}
  if(pathChanged){
   guard(path.id,'reshape');const next={...path,geometry:{...path.geometry,points}};
   replacements.set(path.id,next);finalEntities.set(path.id,next);effects.push({id:path.id,kind:'accessPath',action:'reshape',actor:'automated'});
  }
  if(stationChanged){
   const next={...edge,targetId:chosen.id,payload:{...edge.payload,targetPort:station}};
   nwRequireAuthority(authority,{id:edge.id,actor:'automated',action:'rebind'},{guard:true,defaultAllowed:true,recordOverride:next});
   relationChanges.set(edge.id,next);effects.push({id:edge.id,kind:'connection',action:'rebind',actor:'automated'});
  }
 }
 created.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 effects.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 return {junctionId:junctionIds[0],junctionIds,reservation,replacements,created,effects,relationChanges};
}
function nwForgeValidate(project,plan,m){
 const evidence=nwValidateRelationships(project,m),es=new Map(),incident=new Map(plan.junctionIds.map(id=>[id,[]]));
 for(const e of project.world.entities){m.spend();es.set(e.id,e);if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();if(incident.has(id))incident.get(id).push(e);}}
 // Exact shared-terminal validation, with a bounded straight dead-end
 // cap witness derived from actual final road incidence.
 const degrees=nwRoadTerminalDegrees(es,m);
 for(const rows of incident.values())for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){m.spend();nwValidateRoadCorridorContact(rows[i],rows[j],es,m,degrees);}
 return evidence;
}
// Detached composition for automatic water crossings. This constructs the same
// exact guarded topology but grants no adoption/validation receipt. Its caller
// must complete all decks and independently validate the actual complete city.
export function nwStageDrawingCrossroads(staged,drawingIds,m){
 return nwStageDrawingCrossroadsRoot(staged,staged,m,drawingIds);
}
function nwStageDrawingCrossroadsRoot(base,staged,m,drawingIds){
 const plan=nwForgePlan(base,staged,m,drawingIds),w=staged.world,entities=w.entities.map(e=>{m.spend();return plan.replacements.get(e.id)||e;});
 entities.push(...plan.created);
 const relations=w.relations.map(r=>{m.spend();return plan.relationChanges.get(r.id)||r;});
 const project={...staged,world:{...w,entities,relations,allocation:plan.reservation.allocation}};
 return {project,effects:plan.effects,junctionId:plan.junctionId,junctionIds:plan.junctionIds,reservation:plan.reservation,plan};
}
export function nwBuildStagedCrossroads(base,staged,m=nwCreateStructureMeter(),drawingIds=null){
 const {plan,reservation,...r}=nwStageDrawingCrossroadsRoot(base,staged,m,drawingIds);
 const evidence=nwForgeValidate(r.project,plan,m);return {...r,evidence};
}
// Re-derive survey, permissions, reservation and exact delta from trusted
// base/staged inputs, never from the candidate or caller-supplied contacts.
export function nwVerifyStagedCrossroads(base,staged,after,reported,m=nwCreateStructureMeter(),drawingIds=null){
 const plan=nwForgePlan(base,staged,m,drawingIds),a=staged.world,b=after.world,eq=(x,y)=>nwCrossroadsEqual(x,y,m);
 if(!eq({...staged,world:null},{...after,world:null})||!eq({...a,entities:null,relations:null,allocation:null},{...b,entities:null,relations:null,allocation:null})||!eq(plan.reservation.allocation,b.allocation)||b.entities.length!==a.entities.length+plan.created.length)nwCrossroadsFail('forge metadata or allocation delta differs','INTERNAL_VERIFICATION_DEFECT');
 let i=0;
 for(const e of a.entities){m.spend();if(!eq(plan.replacements.get(e.id)||e,b.entities[i++]))nwCrossroadsFail('forge entity delta differs','INTERNAL_VERIFICATION_DEFECT');}
 for(const e of plan.created){m.spend();if(!eq(e,b.entities[i++]))nwCrossroadsFail('forge created entity delta differs','INTERNAL_VERIFICATION_DEFECT');}
 if(a.relations.length!==b.relations.length)nwCrossroadsFail('forge relation inventory differs','INTERNAL_VERIFICATION_DEFECT');
 for(let k=0;k<a.relations.length;k++){m.spend();if(!eq(plan.relationChanges.get(a.relations[k].id)||a.relations[k],b.relations[k]))nwCrossroadsFail('forge station delta differs','INTERNAL_VERIFICATION_DEFECT');}
 if(!eq(plan.effects,reported))nwCrossroadsFail('forge effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwForgeValidate(after,plan,m);return plan.effects;
}


// Shared root/companion effect composition. The selected root keeps its
// original action and actor; every additional topology write is reviewed.
export function nwComposeCrossroadsEffects(root,companions,m){
 const rows=new Map();for(const e of companions){m.spend();rows.set(e.id,e);}
 for(const e of root){m.spend();rows.set(e.id,e);}
 return [...rows.values()].sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
}
export function nwVerifyComposedCrossroads(base,staged,after,root,reported,m,drawingIds=null){
 const old=new Map();for(const e of staged.world.entities){m.spend();old.set(e.id,e);}
 const companions=[];
 for(const e of after.world.entities){
  m.spend();
  if(!old.has(e.id))companions.push({id:e.id,kind:e.kind,action:'create',actor:'automated'});
  else if(['road','accessPath','bridgeSpan'].includes(e.kind)&&!nwCrossroadsEqual(old.get(e.id),e,m))companions.push({id:e.id,kind:e.kind,action:'reshape',actor:'automated'});
 }
 const edges=new Map();for(const r of staged.world.relations){m.spend();edges.set(r.id,r);}
 for(const r of after.world.relations){m.spend();if(!nwCrossroadsEqual(edges.get(r.id),r,m))companions.push({id:r.id,kind:r.kind,action:'rebind',actor:'automated'});}
 companions.sort((a,b)=>{m.spend();return nwCrossroadsCompare(a.id,b.id);});
 nwVerifyStagedCrossroads(base,staged,after,companions,m,drawingIds);
 const expected=nwComposeCrossroadsEffects(root,companions,m);
 if(!nwCrossroadsEqual(expected,reported,m))nwCrossroadsFail('crossroads root effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 return expected;
}

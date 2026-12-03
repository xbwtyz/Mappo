// RD-4A: detached, metered centreline reconnaissance. This module grants
// no creation, connection, allocation, demolition or accepted-world authority.
import { NwDiagnosticError } from './world-diagnostic.js';
import { nwCreateStructureMeter,nwValidateStructure } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwSegmentRelation,nwOrientation,nwGeometrySegmentsNear,nwRoadCentreline } from './world-geometry.js';
const NW_CROSSROADS_CONTACT_LIMIT=256;
const nwCrossroadsFail=(message,code='INVALID_INPUT')=>{throw new NwDiagnosticError(code,'Native crossroads: '+message,{},'crossroads');};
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
function nwCrossroadsClassify(a,b,i,j,radius,m){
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
  return {...row,kind:'x-crossing',point,disposition:point?'exact-witness':'unrepresentable-witness'};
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
function nwCrossroadsScan(w,roads,selected,nearMetres,m){
 const rows=[],involved=new Set();
 // Changed/selected roads versus all roads, once per unordered pair.
 // Avoid scanning every stationary/stationary pair in a local edit.
 for(const id of selected)for(const other of roads.values()){
  m.spend();if(id===other.id||selected.has(other.id)&&id>other.id)continue;
  const root=roads.get(id),[x,y]=id<other.id?[root,other]:[other,root];
  for(let i=0;i<x.points.length-1;i++)for(let j=0;j<y.points.length-1;j++){
   m.spend();const row=nwCrossroadsClassify(x,y,i,j,nearMetres,m);if(!row)continue;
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
export function nwSurveyStagedCrossroads(base,staged,m=nwCreateStructureMeter()){
 nwValidateStructure(base,m);nwValidateStructure(staged,m);
 const before=nwCrossroadsRoads(base,m),after=nwCrossroadsRoads(staged,m),changed=new Set();
 if(before.size!==after.size)nwCrossroadsFail('survey requires unchanged road identity inventory','CANDIDATE_UNSUPPORTED');
 for(const [id,road] of after){
  m.spend();const old=before.get(id);
  if(!old)nwCrossroadsFail('survey requires unchanged road identity inventory','CANDIDATE_UNSUPPORTED');
  if(old.startId!==road.startId||old.endId!==road.endId||old.points.length!==road.points.length||road.points.some((p,i)=>{m.spend();return !nwCrossroadsSame(p,old.points[i]);}))changed.add(id);
 }
 const inventory=nwCrossroadsScan(staged.world,after,changed,0,m),sites=new Map(),blockedContactIndices=[];
 // Exact X/T contacts at one represented point form one site, retaining
 // the raw pair/segment witnesses for construction. Existing shared
 // junctions alone need no edit. Distinct identities require a later
 // explicit weld contract; never infer retirement from coincidence.
 const key=p=>JSON.stringify([p.x,p.y]);
 for(const [i,row] of inventory.contacts.entries()){
  m.spend();if(row.disposition==='already-connected')continue;
  if(row.disposition!=='exact-witness'){blockedContactIndices.push(i);continue;}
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
  return {point:s.point,roadIds:sorted(s.roadIds),junctionIds,contactIndices:s.contactIndices,disposition:junctionIds.length>1?'ambiguous-junction-identities':'exact-site'};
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
 const w=base.world,es=new Map(),incident=[];
 nwValidateStructure(base,m);
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='road'&&(e.payload.startId===request.sourceId||e.payload.endId===request.sourceId))incident.push(e);}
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
 return {sourceId:source.id,targetId:target.id,replacements,effects};
}
export function nwBuildJunctionWeld(base,request,m=nwCreateStructureMeter()){
 const plan=nwPlanJunctionWeld(base,request,m),entities=[];
 for(const e of base.world.entities){m.spend();if(e.id!==plan.sourceId)entities.push(plan.replacements.get(e.id)||e);}
 const project={...base,world:{...base.world,entities}};
 const evidence=nwValidateRelationships(project,m);
 return {project,effects:plan.effects,evidence};
}
function nwCrossroadsEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
// Independent record admission reconstructs the exact permitted delta
// from the accepted input and named intent, not from candidate records.
export function nwVerifyJunctionWeld(base,after,request,reported,m=nwCreateStructureMeter()){
 const plan=nwPlanJunctionWeld(base,request,m),a=base.world,b=after.world,eq=(x,y)=>nwCrossroadsEqual(x,y,m);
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

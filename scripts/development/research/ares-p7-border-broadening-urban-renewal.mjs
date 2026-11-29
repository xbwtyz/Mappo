// BB07: detached P6 land/access composition on a BB06 dual graph.
// Virtual edges close geometry only. No virtual street access, ownership
// reassignment, new destruction, allocation of identities or Apply authority.
import {observeP6PropertyFit} from './ares-p6-property-fit.mjs';
import {observeP6ParcelReshapes} from './ares-p6-parcel-reshapes.mjs';
import {observeP6ParcelConflicts} from './ares-p6-parcel-conflicts.mjs';
import {observeP6CooperativeParcels} from './ares-p6-cooperative-parcels.mjs';
import {observeP6FixedBuildings} from './ares-p6-fixed-buildings.mjs';
import {observeP6RigidTranslations} from './ares-p6-rigid-translations.mjs';
import {observeP6RelocationCompatibility,observeP6RelocationExtension} from './ares-p6-relocation-compatibility.mjs';
import {observeP6RelocatedAccess} from './ares-p6-same-frontage-access.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK,segmentDistance} from '../../../src/core/placement.js';
import {pointInPolygon} from '../../../src/core/geometry.js';
import {distanceToSegment} from '../../../src/core/boundary.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';

const charge=(b,n)=>b.spend(Math.max(1,n));
const box=ring=>[Math.min(...ring.map(p=>p.x)),Math.min(...ring.map(p=>p.y)),Math.max(...ring.map(p=>p.x)),Math.max(...ring.map(p=>p.y))];
const meets=(a,z,m=0)=>a[0]<=z[2]+m&&a[2]>=z[0]-m&&a[1]<=z[3]+m&&a[3]>=z[1]-m;
const samePoint=(a,z)=>a&&z&&a.x===z.x&&a.y===z.y;
const width=r=>(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2;
function index(rows,b){const map=new Map();for(const row of rows){b.spend();if(map.has(row.id))throw Error('Duplicate Urban Renewal inventory');map.set(row.id,row);}return map;}
function sameRoad(a,z,oldNodes,nodes){return a&&z&&a.a===z.a&&a.b===z.b&&a.kind===z.kind&&samePoint(oldNodes.get(a.a),nodes.get(z.a))&&samePoint(oldNodes.get(a.b),nodes.get(z.b));}
export function urbanPhysicalEdges(physical,virtual,b){
 const nodes=index(physical.nodes,b),roads=index(physical.roads,b),edges=[];
 for(const r of roads.values()){
  b.spend();if(virtual.has(r.id))throw Error('Virtual edge in physical network');
  const a=nodes.get(r.a),z=nodes.get(r.b),margin=width(r);
  if(!a||!z||!Number.isFinite(margin))throw Error('Invalid physical street record');
  edges.push({id:r.id,a,z,margin,box:box([a,z])});
 }
 return {nodes,roads,edges};
}
// Check real street corridors, including terminal streets absent from faces.
export function urbanParcelClear(ring,edges,b){
 charge(b,ring.length);const bounds=box(ring);
 for(const e of edges){
  b.spend();const margin=e.margin+PROPERTY_SETBACK;
  if(!meets(bounds,e.box,margin))continue;
  charge(b,ring.length*2);
  if(pointInPolygon(e.a,ring)||pointInPolygon(e.z,ring))return false;
  for(let i=0;i<ring.length;i++){b.spend();if(segmentDistance(ring[i],ring[(i+1)%ring.length],e.a,e.z)<margin-1e-6)return false;}
 }
 return true;
}
export function urbanRouteClear(route,edges,b){
 const road=edges.find(e=>{b.spend();return e.id===route?.frontageRoadId;});
 if(!road||!Array.isArray(route.accessPath)||route.accessPath.length<2)return false;
 const path=route.accessPath;
 if(distanceToSegment(path.at(-1),road.a,road.z)>1e-6)return false;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],z=path[i],bounds=box([a,z]);
  for(const e of edges){
   b.spend();if(e.id===road.id||!meets(bounds,e.box,e.margin))continue;
   if(segmentDistance(a,z,e.a,e.z)<e.margin-1e-6)return false;
  }
 }
 return true;
}
// Bind BB06 ancestry to raw old ownership. This is a conservative scope
// inventory, not the P6 exact topology identity/assembly authorization.
export function observeUrbanRenewal(city,physical,extraction,ancestry,virtual,b,{complete=null}={}){
 const report={status:'refused',reason:null,authority:'none',landVerified:false,stages:[],counts:{properties:city.properties.length,buildings:city.buildings.length},scope:[],selected:[],qualifiedLocalOwners:[]};
 const finish=(status,reason=null)=>{report.status=status;report.reason=reason;return report;};
 const stage=(name,fn,expected)=>{
  const start=b.snapshot().work;report.activeStage=name;
  const v=fn();report.stages.push({name,status:v.status,reason:v.reason??null,work:b.snapshot().work-start,...(v.counts?{counts:v.counts}:{})});
  if(v.status!==expected)return null;return v;
 };
 try{
  if(!extraction?.valid||!ancestry?.valid)return finish('refused','unqualified-arrangement');
  const {nodes,roads,edges}=urbanPhysicalEdges(physical,virtual,b);
  const oldNodes=index(city.nodes,b),oldRoads=index(city.roads,b),blocks=index(city.blocks,b),properties=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b);
  const faces=new Map(),successors=new Map(),changed=new Set(blocks.keys());
  for(const f of extraction.faces){b.spend();if(f.kind==='block')faces.set(f.key,f);}
  for(const l of ancestry.faces){
   b.spend();const f=faces.get(l.key);if(!f)throw Error('Missing BB06 face');
   for(const pred of l.predecessors){b.spend();if(!blocks.has(pred.id))throw Error('Unknown BB06 predecessor');if(!successors.has(pred.id))successors.set(pred.id,[]);successors.get(pred.id).push(f.key);}
   const old=blocks.get(l.identityCandidate);
   if(old&&old.vertices.length===f.vertices.length){
    const ids=new Set(old.vertices);
    charge(b,f.vertices.length);
    if(f.vertices.every(id=>ids.has(id)&&samePoint(oldNodes.get(id),nodes.get(id))))changed.delete(old.id);
   }
  }
  const changedEdges=edges.filter(e=>{b.spend();return !sameRoad(oldRoads.get(e.id),roads.get(e.id),oldNodes,nodes);});
  const rows=[],missing=[],unmapped=[],alternate=[];
  for(const p of properties.values()){
   b.spend();if(!blocks.has(p.blockId))throw Error('Unknown old property block');
   const keys=successors.get(p.blockId)??[];
   const points=[...p.boundary];
   let missingReference=!roads.has(p.frontageRoadId);
   for(const id of p.plotIds){b.spend();const q=plots.get(id);if(!q||q.propertyId!==p.id)throw Error('Invalid plot owner');if(!roads.has(q.frontageRoadId))missingReference=true;}
   for(const id of p.buildingIds){b.spend();const q=buildings.get(id);if(!q||q.propertyId!==p.id)throw Error('Invalid building owner');if(!roads.has(q.frontageRoadId))missingReference=true;points.push(...(q.accessPath??[]));}
   charge(b,points.length);const bounds=box(points);
   const touched=changedEdges.some(e=>{b.spend();return meets(bounds,e.box,e.margin+PROPERTY_SETBACK);});
   if(!changed.has(p.blockId)&&!missingReference&&!touched&&sameRoad(oldRoads.get(p.frontageRoadId),roads.get(p.frontageRoadId),oldNodes,nodes))continue;
   report.scope.push(p.id);
   if(!keys.length){unmapped.push(p.id);continue;}
   if(missingReference){
    missing.push(p.id);
    const options=new Set();
    for(const key of keys)for(const id of faces.get(key).roadIds){b.spend();if(roads.has(id)&&!virtual.has(id))options.add(id);}
    alternate.push({id:p.id,physicalRoadIds:[...options],permission:'not-granted',geometry:'not-tested'});
    // Hold unresolved original geometry as an obstacle; no frontage switch.
    continue;
   }
   rows.push({id:p.id,oldBlockId:p.blockId,candidateKeys:keys});
  }
  Object.assign(report.counts,{affected:report.scope.length,context:properties.size-report.scope.length,missingFrontage:missing.length,unmapped:unmapped.length,sameFrontageScope:rows.length});
  report.missingFrontage=missing;report.unmapped=unmapped;report.alternateFrontageInventory=alternate;
  // P6 geometry requires aligned face edges; scratch seams are conservatively
  // treated as clearance edges here, never as frontage candidates.
  const fit=stage('property-fit',()=>observeP6PropertyFit(city,extraction,{status:'matched',authority:'none',rows},b),'property-fit-observed');
  if(!fit)return finish('refused','property-fit');
  const reshapes=stage('parcel-reshape',()=>observeP6ParcelReshapes(city,extraction,fit,b,{stageCharges:true}), 'parcel-reshape-observed');
  if(!reshapes)return finish('refused','parcel-reshape');
  // Filter ordinary AND conditional options with the independent physical
  // street-clearance check before any cooperative search.
  let rejected=0;
  for(const row of reshapes.rows){
   b.spend();
   const keep=o=>{b.spend();if(!roads.has(o.frontageRoadId)||virtual.has(o.frontageRoadId))throw Error('Virtual frontage proposal');const ok=urbanParcelClear(o.boundary,edges,b);if(!ok)rejected++;return ok;};
   row.options=row.options.filter(keep);row.conditionalOptions=row.conditionalOptions.filter(keep);
  }
  report.counts.physicalClearanceRejected=rejected;
  const conflicts=stage('parcel-conflicts',()=>observeP6ParcelConflicts(city,reshapes,b),'parcel-conflicts-observed');
  if(!conflicts)return finish('refused','parcel-conflicts');
  const cooperative=stage('cooperative-parcels',()=>observeP6CooperativeParcels(reshapes,conflicts,b),'cooperative-parcels-observed');
  if(!cooperative)return finish('refused','cooperative-parcels');
  const fixed=stage('fixed-buildings',()=>observeP6FixedBuildings(city,reshapes,cooperative,b),'fixed-buildings-observed');
  if(!fixed)return finish('refused','fixed-buildings');
  const rigid=stage('rigid-buildings',()=>observeP6RigidTranslations(city,reshapes,fixed,b),'rigid-translations-observed');
  if(!rigid)return finish('refused','rigid-buildings');
  const compatibility=stage('relocation-compatibility',()=>observeP6RelocationCompatibility(city,reshapes,rigid,b),'relocation-compatibility-observed');
  if(!compatibility)return finish('refused','relocation-compatibility');
  const extended=stage('relocation-extension',()=>observeP6RelocationExtension(city,reshapes,rigid,cooperative,compatibility,b),'relocation-extension-observed');
  if(!extended)return finish('refused','relocation-extension');
  report.selected=extended.selected.map(s=>({id:s.id,key:s.key,kind:s.kind}));
  const physicalExtraction={...extraction,graph:{nodesById:nodes,roadsById:roads},faces:extraction.faces.map(f=>({...f,roadIds:f.roadIds.filter(id=>roads.has(id))}))};
  const access=stage('physical-access',()=>observeP6RelocatedAccess(city,physicalExtraction,reshapes,rigid,extended,b),'relocated-access-observed');
  if(!access)return finish('refused','physical-access');
  const fixedById=index(fixed.rows,b),accessById=index(access.rows,b);
  const routes=[],rejectedRoutes=[];
  for(const r of access.rows){
   b.spend();if(!r.route)continue;
   if(!roads.has(r.route.frontageRoadId)||virtual.has(r.route.frontageRoadId))throw Error('Virtual route destination');
   (urbanRouteClear(r.route,edges,b)?routes:rejectedRoutes).push(r.id);
  }
  const routeIds=new Set(routes);
  for(const s of extended.selected){
   b.spend();const p=properties.get(s.id);
   if(p.buildingIds.every(id=>{b.spend();return routeIds.has(id)&&accessById.has(id)&&(s.kind==='relocated'||fixedById.get(id)?.classification==='fixedPreserved');}))report.qualifiedLocalOwners.push(s.id);
  }
  Object.assign(report.counts,{selected:extended.selected.length,rigidSelected:extended.counts.relocated,physicalRoutes:routes.length,physicalRouteRefusals:rejectedRoutes.length,localOwners:report.qualifiedLocalOwners.length});
  report.physicalRouteRefusals=rejectedRoutes;
  // Local witnesses only, not a complete-city candidate or certified
  // unaffected inventory. No ID assignment, missing-frontage changes or Apply.
  report.activeStage=null;
  if(complete)report.completeCandidate=complete({reshapes,fixed,rigid,extended,access});
  const serialized=aresReplayJson(report,b);charge(b,Math.ceil(Buffer.byteLength(serialized)/64));
  return finish('local-witnesses-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

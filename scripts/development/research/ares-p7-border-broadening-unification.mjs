import {utf8Size} from '../../../src/data/project-format.js';
// Operation Unification: full inventory, detached dual-graph land witnesses.
// A candidate is NOT a stored project. No virtual road may serve as frontage,
// no new land retirement, no new block IDs, no live authority.
import {urbanPhysicalEdges,urbanParcelClear,urbanRouteClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {observeP6SameFrontageAccess} from './ares-p6-same-frontage-access.mjs';
import {shapeWellFormed,shapeContained,shapesOverlapInterior} from '../../../src/core/building-validation.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {validatePlotTiling027} from '../../../src/core/plot-partition-027.js';
import {occupiedAreaS10,occupiedPlotAreaS10,occupiedRegionsOverlapS10} from '../../../src/core/building-occupancy-s10.js';
import {validateBuildingStructureS10} from '../../../src/core/building-components-s10.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {transformLareBuilding,verifyLareRigidGeometry} from '../../../src/core/reconciliation-buildings.js';
import {propertyLocalBounds3I} from '../../../src/core/property-geometry.js';
import {stampRoadGenerated} from '../../../src/core/road-provenance.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
const charge=(b,n)=>b.spend(Math.max(1,n));
const equal=(a,z,b)=>aresReplayJson(a,b)===aresReplayJson(z,b);
const point=(a,z)=>a&&z&&a.x===z.x&&a.y===z.y;
const sameIds=(a,z)=>a.length===z.length&&new Set(a).size===a.length&&new Set(z).size===z.length&&a.every(id=>z.includes(id));
const area=p=>polygonSignedArea(p);
const bounds=p=>[Math.min(...p.map(q=>q.x)),Math.min(...p.map(q=>q.y)),Math.max(...p.map(q=>q.x)),Math.max(...p.map(q=>q.y))];
const separated=(a,z)=>a[0]>z[2]+1e-6||z[0]>a[2]+1e-6||a[1]>z[3]+1e-6||z[1]>a[3]+1e-6;
function index(rows,b,key='id'){const m=new Map();for(const r of rows){b.spend();if(m.has(r[key]))throw Error('Duplicate unification inventory');m.set(r[key],r);}return m;}
function validRing(p,b){const n=p?.length??0;charge(b,8*n*n+n);return shapeWellFormed(p);}
function contained(p,q,b){charge(b,8*p.length*q.length+p.length);return shapeContained(p,q);}
function overlap(p,q,b){charge(b,32*p.length*q.length+8*(p.length+q.length));return shapesOverlapInterior(p,q);}
// LL-4: exact local geometry checks only, within one detached physical trial.
// Never memoize ownership, permissions, graph, collisions, routes, whole-city
// acceptance, failures or interrupted checks. Final stored-city verification
// does not use this memo. All key work and lookups share the existing budget.
export function createUnifiedLocalGeometryMemo(){
 const cache=new Set();let bytes=0,hits=0,misses=0,grossWorkAvoided=0,stored=0;
 const costs=new Map();
 return Object.freeze({
  check(kind,input,b,verify){
   const key=aresReplayJson([kind,input],b),size=utf8Size(key);
   b.spend(Math.max(1,Math.ceil(size/64)));b.spend();
   if(cache.has(key)){hits++;grossWorkAvoided+=costs.get(key);return null;}
   misses++;
   const before=b.snapshot(),reason=verify(),after=b.snapshot();
   // These local geometry checks never expand search states. Never reuse
   // a result that spent logical expansions or did not complete successfully.
   if(reason===null&&after.expansions===before.expansions&&cache.size<4096&&bytes+size<=4194304){
    b.spend(Math.max(1,Math.ceil(size/64)));cache.add(key);costs.set(key,after.work-before.work);bytes+=size;stored++;
   }
   return reason;
  },
  snapshot:()=>({hits,misses,stored,bytes,grossWorkAvoided})
 });
}
function unifiedPlotGeometry(p,own,b,memo){
 const verify=()=>{
  const corners=own.reduce((a,q)=>a+q.boundary.length,0);
  charge(b,8*(corners+p.boundary.length)**2);
  validatePlotTiling027(p.boundary,own);
  return null;
 };
 return memo?memo.check('plot-tiling',[p.boundary,own.map(q=>q.boundary)],b,verify):verify();
}
function unifiedBuildingGeometry(p,own,q,b,geometryBudget,memo){
 const regions=q.geometry?.regions;
 if(!Array.isArray(regions)||!regions.length)return 'building-geometry';
 const n=regions.reduce((a,r)=>a+r.ring.length,0);
 const verify=()=>{
  charge(b,8*n*n+(q.components?.length??0)**2);
  validateBuildingStructureS10(q.geometry,q.components,geometryBudget);
  if(Math.abs(occupiedAreaS10(q.geometry,geometryBudget)-q.area)>.02||regions.filter(r=>r.parentId===null).some(r=>!contained(r.ring,p.boundary,b)))return 'building-containment';
  const occupied=[];let total=0;
  for(const plot of own){charge(b,8*(n+plot.boundary.length)**2);const a=occupiedPlotAreaS10(q.geometry,plot.boundary,geometryBudget);total+=a;if(a>1e-5)occupied.push(plot.id);}
  charge(b,occupied.length*(q.plotIds?.length??0));
  if(Math.abs(total-q.area)>.02||!q.plotIds?.length||!sameIds(q.plotIds,occupied))return 'building-plot-occupancy';
  return null;
 };
 // Include all geometry and components, exact containing ring, ordered plot
 // IDs/rings and claimed area/occupancy. Deliberately exclude route fields:
 // they are independently checked against the current whole inventory.
 return memo?memo.check('building-geometry',[p.boundary,own.map(plot=>[plot.id,plot.boundary]),q.geometry,q.components??null,q.area,q.plotIds??null],b,verify):verify();
}
// Independent separation check: physical nodes/roads must be an exact
// subset, virtual roads exactly the complement, and every directed face
// edge must refer to a matching geometric record. No inferred connectivity.
export function auditUnifiedDualGraph(physical,arr,extraction,virtual,g,b){
 if(!g?.valid||g.components.length!==1||!extraction?.valid)return {valid:false,reason:'unqualified-graph'};
 const {nodes,roads}=urbanPhysicalEdges(physical,virtual,b),an=index(arr.nodes,b),ar=index(arr.roads,b);
 if(arr.virtualIds.length!==virtual.size||ar.size!==roads.size+virtual.size)return {valid:false,reason:'virtual-complement'};
 for(const r of roads.values()){b.spend();if(!ar.has(r.id)||!equal(r,ar.get(r.id),b))return {valid:false,reason:'physical-road-mismatch'};}
 for(const node of nodes.values()){b.spend();if(!an.has(node.id)||!equal(node,an.get(node.id),b))return {valid:false,reason:'physical-node-mismatch'};}
 for(const id of virtual){b.spend();if(roads.has(id)||!ar.has(id))return {valid:false,reason:'virtual-road-mismatch'};}
 const faceKeys=new Set(),directed=new Set();
 let total=0,plazas=0;
 for(const f of extraction.faces){
  b.spend();if(faceKeys.has(f.key)||f.vertices.length!==f.roadIds.length||f.polygon.length!==f.vertices.length||new Set(f.vertices).size!==f.vertices.length)return {valid:false,reason:'invalid-face-inventory'};
  faceKeys.add(f.key);
  if(f.kind==='plaza')plazas++;else if(f.kind!=='block')return {valid:false,reason:'unsupported-face-kind'};
  charge(b,f.polygon.length);
  const a=area(f.polygon);if(a<=1||Math.abs(a-f.area)>.02)return {valid:false,reason:'invalid-face-area'};total+=a;
  for(let i=0;i<f.vertices.length;i++){
   b.spend();const x=f.vertices[i],z=f.vertices[(i+1)%f.vertices.length],r=ar.get(f.roadIds[i]),key=JSON.stringify([x,z]);
   if(directed.has(key)||!point(an.get(x),f.polygon[i])||!r||!(r.a===x&&r.b===z||r.a===z&&r.b===x))return {valid:false,reason:'face-edge-mismatch'};
   directed.add(key);
  }
 }
 charge(b,arr.ring.length);
 if(plazas!==1||Math.abs(total-Math.abs(area(arr.ring)))>.02)return {valid:false,reason:'face-coverage'};
 return {valid:true,reason:null,physicalRoads:roads.size,virtualRoads:virtual.size,faces:faceKeys.size};
}
function unifiedPropertyFaces(p,faces,successors,terminal,terminalGeometry,roads,nodes,b){
 const possible=[];
 for(const key of successors.get(p.blockId)??[]){
  b.spend();const f=faces.get(key);if(!f)throw Error('Missing successor');
  charge(b,f.roadIds.length);
  if(terminal.has(p.frontageRoadId)&&terminalGeometry){
   const road=roads.get(p.frontageRoadId);
   if(terminalGeometry(p,road,nodes.get(road.a),nodes.get(road.b),f,b).valid)possible.push(f);
  }else if(f.roadIds.includes(p.frontageRoadId)&&contained(p.boundary,f.polygon,b))possible.push(f);
 }
 return possible;
}
// The same geometry tests as whole-land verification, only for owners whose
// actual candidate parcel is unchanged. No inference from missing options,
// protected context, overlaps, missing frontage, or unverified route changes.
// This census cannot admit a retirement; the existing complete-group planner
// and reduced-source verification still control every retirement.
export function collectUnselectedFrontageFailures(city,physical,arr,extraction,ancestry,virtual,g,b,{selectedIds,excludedIds,terminalGeometry=null}){
 if(!ancestry?.valid||!auditUnifiedDualGraph(physical,arr,extraction,virtual,g,b).valid)return [];
 const {nodes,roads,edges}=urbanPhysicalEdges(physical,virtual,b),terminal=new Set(g.terminalRoadIds??[]);
 const faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key'),successors=new Map();
 for(const l of ancestry.faces){b.spend();for(const p of l.predecessors){b.spend();if(!successors.has(p.id))successors.set(p.id,[]);successors.get(p.id).push(l.key);}}
 const failures=[];
 for(const p of city.properties){
  b.spend();
  if(selectedIds.has(p.id)||excludedIds.has(p.id)||!roads.has(p.frontageRoadId)||virtual.has(p.frontageRoadId)||terminal.has(p.frontageRoadId)&&!terminalGeometry)continue;
  if(!validRing(p.boundary,b)||Math.abs(area(p.boundary)-p.area)>.02)continue;
  const possible=unifiedPropertyFaces(p,faces,successors,terminal,terminalGeometry,roads,nodes,b);
  const reason=possible.length!==1?'property-face-or-frontage':!urbanParcelClear(p.boundary,edges,b)?'property-road-clearance':null;
  if(reason){b.spend();failures.push({id:p.id,reason});}
 }
 return failures;
}
// All original land owners must appear exactly once in the candidate.
// Original block IDs are retained in records; a separate face map expresses
// transient geometric ownership. This is not an allocation of persisted IDs.
export function verifyUnifiedLand(source,land,physical,arr,extraction,ancestry,virtual,g,b,{terminalGeometry=null,segmentInFace=null,collectAdaptationFailures=false,collectWholeRouteRepairs=false,localGeometryMemo=null}={}){
 const out={status:'land-refused',reason:null,authority:'none',landVerified:false,dualVerified:false,counts:{properties:0,plots:0,buildings:0,routes:0},blockers:{},faceOwnership:[]};
 const finish=(status,reason=null)=>{out.status=status;out.reason=reason;return out;};
 const reject=(reason,id,owner=id)=>{out.blockers[reason]=(out.blockers[reason]??0)+1;if(!out.firstBlocker)out.firstBlocker={reason,id};if(collectAdaptationFailures&&['property-face-or-frontage','property-road-clearance','whole-inventory-route','terminal-route-outside-face'].includes(reason)){b.spend();(out.adaptationFailures??=[]).push({id:owner,reason});}};
 try{
  out.dual=auditUnifiedDualGraph(physical,arr,extraction,virtual,g,b);out.dualVerified=out.dual.valid;
  if(!out.dualVerified||!ancestry?.valid)return finish('land-refused','dual-graph-or-lineage');
  const {nodes,roads,edges}=urbanPhysicalEdges(physical,virtual,b),terminal=new Set(g.terminalRoadIds??[]);
  const oldP=index(source.properties,b),oldQ=index(source.plots,b),oldB=index(source.buildings,b);
  const props=index(land.properties,b),plots=index(land.plots,b),buildings=index(land.buildings,b);
  for(const [before,after] of [[oldP,props],[oldQ,plots],[oldB,buildings]]){
   if(before.size!==after.size)return finish('land-refused','inventory-size');
   for(const [id,r] of before){b.spend();const a=after.get(id);if(!a||a.blockId!==r.blockId||a.propertyId!==r.propertyId||a.frontageRoadId!==r.frontageRoadId)return finish('land-refused','identity-or-frontage-change');}
  }
  for(const records of [props,plots,buildings])for(const r of records.values()){
   b.spend();if(!roads.has(r.frontageRoadId)||virtual.has(r.frontageRoadId)||terminal.has(r.frontageRoadId)&&!terminalGeometry)reject('missing-physical-frontage',r.id);
  }
  if(out.firstBlocker)return finish('land-refused','missing-physical-frontage');
  const faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key'),successors=new Map();
  for(const l of ancestry.faces){b.spend();for(const p of l.predecessors){b.spend();if(!successors.has(p.id))successors.set(p.id,[]);successors.get(p.id).push(l.key);}}
  const groups=new Map(),usedPlots=new Set(),usedBuildings=new Set(),routeRows=[],selected=[],terminalOwners=new Map();
  for(const p of props.values()){
   b.spend();const original=oldP.get(p.id),oldPlots=original.plotIds.map(id=>oldQ.get(id));
   charge(b,p.plotIds.length+oldPlots.length+p.buildingIds.length);
   if(!sameIds(original.plotIds,p.plotIds)||!sameIds(original.buildingIds,p.buildingIds))return finish('land-refused','owner-inventory-change');
   if(!validRing(p.boundary,b)||Math.abs(area(p.boundary)-p.area)>.02){reject('property-geometry',p.id);continue;}
   const possible=unifiedPropertyFaces(p,faces,successors,terminal,terminalGeometry,roads,nodes,b);
   if(possible.length!==1){reject('property-face-or-frontage',p.id);continue;}
   const f=possible[0];
   if(terminal.has(p.frontageRoadId))terminalOwners.set(p.id,{key:f.key,roadId:p.frontageRoadId});
   if(!urbanParcelClear(p.boundary,edges,b)){reject('property-road-clearance',p.id);continue;}
   const neighbors=groups.get(f.key)??[],bb=bounds(p.boundary);
   let collision=false;
   for(const q of neighbors){b.spend();if(!separated(bb,q.bounds)&&overlap(p.boundary,q.ring,b)){collision=true;break;}}
   if(collision){reject('property-overlap',p.id);continue;}
   neighbors.push({bounds:bb,ring:p.boundary});groups.set(f.key,neighbors);
   const own=[];
   for(const id of p.plotIds){b.spend();const q=plots.get(id);if(!q||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==p.frontageRoadId||usedPlots.has(id))return finish('land-refused','plot-ownership');usedPlots.add(id);own.push(q);}
   try{unifiedPlotGeometry(p,own,b,localGeometryMemo);}catch(e){if(e instanceof LareBudgetExceeded)throw e;reject('plot-tiling',p.id);continue;}
   if((!equal(original,p,b)||own.some((q,i)=>!equal(q,oldPlots[i],b)))&&classifyLareProperty(original,oldPlots).mode!=='adaptive')return finish('land-refused','protected-property-change');
   out.counts.properties++;out.counts.plots+=own.length;
   out.faceOwnership.push({id:p.id,key:f.key});
   routeRows.push({id:p.id,options:[{key:f.key,boundary:p.boundary,frontageRoadId:p.frontageRoadId,authority:'none'}]});selected.push({id:p.id,key:f.key,index:0});
   const members=[];
   for(const id of p.buildingIds){
    b.spend();const q=buildings.get(id),old=oldB.get(id);
    if(!q||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==p.frontageRoadId||usedBuildings.has(id))return finish('land-refused','building-ownership');
    usedBuildings.add(id);
    if(p.buildingCompounds?.length||q.geometry?.courtyardAccess){reject('complex-access-held',id);continue;}
    const changed=!equal(old,q,b);
    if(changed){const policy=classifyLareBuilding(old,classifyLareProperty(original,oldPlots),false);if(policy.mode!=='rigid'||!verifyLareRigidGeometry(old,q,b))return finish('land-refused','protected-or-nonrigid-building-change');}
    const geometryBudget={charge:(k=1)=>charge(b,k)};
    try{
     const geometryReason=unifiedBuildingGeometry(p,own,q,b,geometryBudget,localGeometryMemo);
     if(geometryReason){reject(geometryReason,id);continue;}
     let hit=false;
     for(const other of members){b.spend();if(occupiedRegionsOverlapS10(q.geometry,other.geometry,geometryBudget)){hit=true;break;}}
     if(hit){reject('building-overlap',id);continue;}
     members.push(q);out.counts.buildings++;
    }catch(e){if(e instanceof LareBudgetExceeded)throw e;reject('building-geometry-validation',id);}
   }
  }
  if(out.firstBlocker)return finish('land-refused','incomplete-land-inventory');
  if(usedPlots.size!==plots.size||usedBuildings.size!==buildings.size||out.counts.properties!==props.size||out.counts.buildings!==buildings.size)return finish('land-refused','incomplete-land-inventory');
  // Recheck the actual assembled routes against ALL candidate parcel/roof
  // obstacles, not the old selected subset. Only retained paths count here.
  const physicalExtraction={...extraction,graph:{nodesById:nodes,roadsById:roads},faces:extraction.faces.map(f=>({...f,roadIds:f.roadIds.filter(id=>roads.has(id))}))};
  const routes=observeP6SameFrontageAccess(land,physicalExtraction,{status:'parcel-reshape-observed',authority:'none',rows:routeRows},{status:'cooperative-parcels-observed',authority:'none',selected,unresolved:[]},b,{terminalOwners:terminalGeometry?terminalOwners:null});
  if(routes.status!=='same-frontage-access-observed'){if(collectWholeRouteRepairs)out.routeObservationRefusal=routes.reason??null;return finish('land-refused','whole-inventory-access');}
  if(collectWholeRouteRepairs)out.routeClassifications=routes.counts;
  for(const r of routes.rows){
   b.spend();
   if(!r.route||(!['retained','repaired'].includes(r.classification))||(!collectWholeRouteRepairs&&r.classification!=='retained')){
    // Unsupported or protected context is not evidence that a generated
    // owner failed an actual geometric adaptation.
    reject(collectWholeRouteRepairs&&r.classification!=='blocked'?'whole-inventory-route-context':'whole-inventory-route',r.id,r.propertyId);continue;
   }
   if(!urbanRouteClear(r.route,edges,b)){reject('whole-inventory-route',r.id,r.propertyId);continue;}
   const terminalChoice=terminalOwners.get(r.propertyId);
   if(terminalChoice&&(!segmentInFace||!r.route.accessPath.every((p,i,path)=>i===0||segmentInFace(path[i-1],p,faces.get(terminalChoice.key).polygon,b)))){reject('terminal-route-outside-face',r.id,r.propertyId);continue;}
   if(r.classification==='repaired'){
    reject('whole-inventory-route-repair-required',r.id,r.propertyId);
    (out.routeRepairProposals??=[]).push({id:r.id,propertyId:r.propertyId,route:r.route});continue;
   }
   out.counts.routes++;
  }
  if(out.firstBlocker||out.counts.routes!==buildings.size)return finish('land-refused','whole-inventory-access');
  // Successful transient land witness, not a stored project or proof of
  // district/open-space assignment, landscape, protection ledger or Apply.
  return finish('complete-detached-land-witness');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}
// Compose only fixed-door, same-frontage, generated route changes. This is
// not a verifier: the assembled result must independently pass all land checks.
export function composeUnifiedRouteRepairs(source,land,proposals,b){
 const before=index(source.buildings,b),owners=index(source.properties,b),plots=index(source.plots,b),current=index(land.buildings,b),changed=new Map(),dependent=new Set();
 for(const p of source.properties)for(const c of p.buildingCompounds??[]){b.spend();for(const id of c.memberBuildingIds??[]){b.spend();dependent.add(id);}}
 for(const q of source.buildings){b.spend();const c=q.geometry?.courtyardAccess;if(c){dependent.add(q.id);for(const o of c.occupants??[]){b.spend();dependent.add(o.buildingId);}}}
 for(const {id,propertyId,route} of proposals){
  b.spend();const old=before.get(id),building=current.get(id),p=owners.get(propertyId);
  if(!old||!building||!p||old.propertyId!==propertyId||building.propertyId!==propertyId||!p.buildingIds.includes(id)||changed.has(id)||!route||route.frontageRoadId!==p.frontageRoadId||building.frontageRoadId!==p.frontageRoadId||!equal(building.entrance,route.entrance,b)||!Array.isArray(route.accessPath)||route.accessPath.length<2)return null;
  const own=p.plotIds.map(id=>plots.get(id));charge(b,own.length);
  if(own.some(q=>!q||q.propertyId!==p.id))return null;
  const policy=classifyLareBuilding(old,classifyLareProperty(p,own),dependent.has(id)||!!p.buildingCompounds?.length);
  if(policy.mode!=='rigid'||policy.provenance!=='generated')return null;
  const next={...building,accessPath:route.accessPath};aresReplayJson(next,b);stampRoadGenerated(next);
  if(!verifyLareRigidGeometry(old,next,b))return null;
  changed.set(id,next);
 }
 if(!changed.size)return null;
 return {...land,buildings:land.buildings.map(q=>{b.spend();return changed.get(q.id)??q;})};
}
export function assembleUnifiedLand(city,physical,arr,extraction,ancestry,virtual,g,w,b,{terminalGeometry=null,segmentInFace=null,collectAdaptationFailures=false,repairWholeRoutes=false,retainLand=false,localGeometryMemo=null,coordinatedFailureCensus=false}={}){
 const refuse=(reason)=>({status:'assembly-refused',reason,authority:'none',landVerified:false});
 try{
  const rows=index(w.reshapes.rows,b),fixed=index(w.fixed.rows,b),rigid=index(w.rigid.rows,b),routes=index(w.access.rows,b),sel=index(w.extended.selected,b);
  const props=[],plots=index(city.plots,b),buildings=index(city.buildings,b),faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key');
  const terminal=new Set(g.terminalRoadIds??[]);
  const physicalRoads=terminalGeometry?index(physical.roads,b):null,physicalNodes=terminalGeometry?index(physical.nodes,b):null;
  if(collectAdaptationFailures){
   const failures=[],baselineIds=new Set((w.baselineRechecks??[]).map(s=>s.id));charge(b,baselineIds.size);
   for(const p of city.properties){
    b.spend();const selected=sel.has(p.id),baseline=baselineIds.has(p.id);
    if(!selected&&!baseline)continue;
    for(const id of p.buildingIds){
     b.spend();const r=routes.get(id)?.route;
     if(!r||r.frontageRoadId!==p.frontageRoadId){failures.push({id:p.id,reason:selected?'incomplete-selected-access':'incomplete-baseline-terminal-access'});break;}
    }
   }
   if(failures.length){
    // Only when access has already refused this candidate: census independent
    // frontage/clearance failures without constructing building witnesses.
    // No census is returned if the budget interrupts it.
    const extra=coordinatedFailureCensus?collectUnselectedFrontageFailures(city,physical,arr,extraction,ancestry,virtual,g,b,{selectedIds:sel,excludedIds:new Set(failures.map(f=>f.id)),terminalGeometry}):[];
    return {...refuse(failures[0].reason),adaptationFailures:[...failures,...extra],...(coordinatedFailureCensus?{coordinatedCensus:{access:failures.length,frontageClearance:extra.length}}:{})};
   }
  }
  for(const p of city.properties){
   b.spend();const s=sel.get(p.id);if(!s){props.push(p);continue;}
   const row=rows.get(p.id),o=s.kind==='ordinary'?row?.options[s.index]:row?.conditionalOptions[s.index];
   const f=faces.get(s.key);
   if(!o||!f||o.key!==s.key||o.frontageRoadId!==p.frontageRoadId||virtual.has(o.frontageRoadId))return refuse('invalid-selected-option');
   const own=p.plotIds.map(id=>plots.get(id));charge(b,own.length);
   const policy=classifyLareProperty(p,own);
   if(policy.mode!=='adaptive'||!sameIds(p.plotIds,o.plots.map(q=>q.id)))return refuse('protected-or-invalid-owner');
   const j=f.roadIds.indexOf(p.frontageRoadId);
   let a,z;
   if(j<0&&terminalGeometry&&terminal.has(p.frontageRoadId)){
    const road=physicalRoads.get(p.frontageRoadId);
    if(!road)return refuse('missing-selected-frontage');
    a=physicalNodes.get(road.a);z=physicalNodes.get(road.b);
    if(!terminalGeometry({...p,boundary:o.boundary},road,a,z,f,b).valid)return refuse('invalid-terminal-frontage');
    const [left,right]=o.boundary;
    if((right.x-left.x)*(z.x-a.x)+(right.y-left.y)*(z.y-a.y)<0)[a,z]=[z,a];
   }else{
    if(j<0)return refuse('missing-selected-frontage');
    a=f.polygon[j];z=f.polygon[(j+1)%f.polygon.length];
   }
   const len=Math.hypot(z.x-a.x,z.y-a.y);if(len<=1e-6)return refuse('invalid-frontage-edge');
   const tangent={x:(z.x-a.x)/len,y:(z.y-a.y)/len};
   const q={...p,boundary:o.boundary,frontage:o.boundary.slice(0,2),area:area(o.boundary),frame:{origin:{x:a.x,y:a.y},tangent,inward:{x:-tangent.y,y:tangent.x}}};
   q.local=propertyLocalBounds3I(q,q.boundary);
   const nextPlots=own.map(old=>({...old,boundary:o.plots.find(x=>x.id===old.id).boundary}));aresReplayJson([q,nextPlots],b);stampRoadGenerated(q,nextPlots);
   props.push(q);for(const plot of nextPlots){b.spend();plots.set(plot.id,plot);}
   const witness=rigid.get(p.id)?.witness;
   for(const id of p.buildingIds){
    b.spend();const old=buildings.get(id),route=routes.get(id)?.route,permission=classifyLareBuilding(old,policy,!!p.buildingCompounds?.length||!!old.geometry?.courtyardAccess);
    if(!route||route.frontageRoadId!==p.frontageRoadId)return refuse('incomplete-selected-access');
    let next=old,occupied;
    if(s.kind==='relocated'){
     const m=witness?.buildings.find(x=>x.id===id);
     if(!m||witness.optionIndex!==s.index||witness.key!==s.key||permission.mode!=='rigid')return refuse('invalid-rigid-witness');
     next=transformLareBuilding(old,permission,m.transform,b);
     if(!equal(next.geometry,m.geometry,b)||!verifyLareRigidGeometry(old,next,b))return refuse('rigid-witness-mismatch');
     occupied=m.occupiedPlotIds;
    }else{
     const entry=fixed.get(id);
     if(!entry||!['fixedPreserved','plotReferenceChange'].includes(entry.classification))return refuse('incomplete-fixed-occupancy');
     occupied=entry.occupiedPlotIds;
    }
    if(!occupied?.length||!equal(next.entrance,route.entrance,b))return refuse('invalid-door-or-occupancy');
    const candidate={...next,plotIds:occupied,accessPath:route.accessPath};
    if(!equal(old,candidate,b)){if(permission.mode!=='rigid')return refuse('protected-building-change');aresReplayJson(candidate,b);stampRoadGenerated(candidate);}
    buildings.set(id,candidate);
   }
  }
  // Unchanged U3 owners may need a repaired route. Keep their geometry and
  // ownership intact; never modify a protected or dependent building.
  if(terminalGeometry){
   const owners=index(city.properties,b),dependent=new Set();
   for(const p of city.properties)for(const c of p.buildingCompounds??[]){b.spend();for(const id of c.memberBuildingIds??[]){b.spend();dependent.add(id);}}
   for(const building of city.buildings){b.spend();const c=building.geometry?.courtyardAccess;if(c){dependent.add(building.id);for(const q of c.occupants??[]){b.spend();dependent.add(q.buildingId);}}}
   for(const s of w.baselineRechecks??[]){
    b.spend();const p=owners.get(s.id);
    if(!p||sel.has(p.id)||!terminal.has(p.frontageRoadId))return refuse('invalid-baseline-terminal-owner');
    const own=p.plotIds.map(id=>plots.get(id));charge(b,own.length);
    const policy=classifyLareProperty(p,own);
    for(const id of p.buildingIds){
     b.spend();const old=buildings.get(id),r=routes.get(id)?.route;
     if(!old||!r||r.frontageRoadId!==p.frontageRoadId||!equal(old.entrance,r.entrance,b))return refuse('incomplete-baseline-terminal-access');
     if(equal(old.accessPath,r.accessPath,b))continue;
     if(classifyLareBuilding(old,policy,dependent.has(id)).mode!=='rigid')return refuse('protected-baseline-route-change');
     const next={...old,accessPath:r.accessPath};aresReplayJson(next,b);stampRoadGenerated(next);buildings.set(id,next);
    }
   }
  }
  const land={...city,properties:props,plots:[...plots.values()],buildings:[...buildings.values()]};
  const initial=verifyUnifiedLand(city,land,physical,arr,extraction,ancestry,virtual,g,b,{terminalGeometry,segmentInFace,collectAdaptationFailures,collectWholeRouteRepairs:repairWholeRoutes,localGeometryMemo});
  if(retainLand&&initial.status==='complete-detached-land-witness')initial.detachedLand=JSON.parse(aresReplayJson({properties:land.properties,plots:land.plots,buildings:land.buildings},b));
  if(!repairWholeRoutes||initial.reason!=='whole-inventory-access'||!initial.routeRepairProposals?.length||Object.keys(initial.blockers).some(k=>k!=='whole-inventory-route-repair-required'))return initial;
  const composition={status:'composition-refused',proposals:initial.routeRepairProposals.length};
  try{
   const repaired=composeUnifiedRouteRepairs(city,land,initial.routeRepairProposals,b);
   if(!repaired)return {...initial,routeComposition:composition};
   const checked=verifyUnifiedLand(city,repaired,physical,arr,extraction,ancestry,virtual,g,b,{terminalGeometry,segmentInFace,collectAdaptationFailures,collectWholeRouteRepairs:true,localGeometryMemo});
   const success=checked.status==='complete-detached-land-witness';
   if(retainLand&&success)checked.detachedLand=JSON.parse(aresReplayJson({properties:repaired.properties,plots:repaired.plots,buildings:repaired.buildings},b));
   const evidence={...composition,status:success?'reverified':'recheck-refused',reason:checked.reason,blockers:checked.blockers,routeClassifications:checked.routeClassifications??null};
   return success?{...checked,routeComposition:evidence}:{...initial,routeComposition:evidence};
  }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return {...initial,routeComposition:{...composition,status:'budget-refused',reason:e.resource}};}
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return {status:'budget-refused',reason:e.resource,authority:'none',landVerified:false};}
}

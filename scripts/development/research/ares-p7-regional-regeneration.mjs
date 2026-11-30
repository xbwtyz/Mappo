import {createP7PhysicalRouteIndex} from './ares-p7-physical-route-index.mjs';
// RR-3: detached regional regeneration. No live authority or new schema.
import {generateBuildings} from '../../../src/generators/buildings.js';
import {adoptNewBuildingS10} from '../../../src/core/building-project-s10.js';
import {buildingPrimaryRouteViewS10} from '../../../src/core/building-geometry-adapter-s10.js';
import {issueIdentityReservation,verifyIdentityAdditions} from '../../../src/core/identity-verification.js';
import {stampRoadGenerated,classifyRoadProvenance} from '../../../src/core/road-provenance.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {shapeContained} from '../../../src/core/building-validation.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK,segmentDistance} from '../../../src/core/placement.js';
import {terminalCorridors,polygonIntrudesTerminalCorridor} from '../../../src/core/road-terminal-corridors.js';
import {boundsOf,pointInPolygon} from '../../../src/core/geometry.js';
import {segmentCuts,clearance} from '../../../src/core/boundary.js';
import {roadFaceOverlapArea} from '../../../src/core/road-face-geometry.js';
import {resolveSameFrontageAccessB1R} from '../../../src/editor/building-application.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {reassignP7LandByOwnership} from './ares-p7-structural-blocks.mjs';
import {prepareDependentRetirement} from './ares-p7-dependent-retirement.mjs';
const kinds=['properties','plots','buildings'];
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const refuse=reason=>({status:'regeneration-refused',reason,authority:'none'});
const copy=(v,b)=>JSON.parse(aresReplayJson(v,b));
function index(rows,b){const out=new Map();for(const r of rows){b.spend();if(out.has(r.id))throw Error('Duplicate regeneration identity');out.set(r.id,r);}return out;}
function retiredRegion(project,plans,b){
 const region=new Set(),retired=new Set(),stranded=new Set();
 for(const p of plans){b.spend();if(p.status==='nothing-to-retire')continue;if(p.status!=='retirement-verified-on-source'||p.blocked?.length)return null;
  if(p.regionalClearance===true)for(const id of p.regionalBlocks??[]){b.spend();region.add(id);}
  for(const r of p.retired??[]){b.spend();if(r.collection==='properties'){retired.add(r.id);if(p.regenerationStranded===true||p.regenerationAccess===true)stranded.add(r.id);}}
 }
 const vacant=new Set();
 for(const p of project.city.properties){b.spend();if(stranded.has(p.id))region.add(p.blockId);}
 for(const p of project.city.properties){b.spend();if(region.has(p.blockId)&&retired.has(p.id))vacant.add(p.blockId);}
 return {region,vacant};
}
function route(city,h,b,repair=false,routeIndex=null){
 if(h.geometry?.courtyardAccess)return null;
 const candidate=buildingPrimaryRouteViewS10(h);
 return resolveSameFrontageAccessB1R(routeIndex?routeIndex.view(candidate):city,candidate,{allowRepair:repair,allowEntranceMove:repair,spend:(n=1)=>{if(n>0)b.spend(n);}}).route;
}
function routeIndexFor(city,b,{spatialRoutes,onSpatial,phase}){
 if(!spatialRoutes)return null;
 const start=b.snapshot().work;
 try{return createP7PhysicalRouteIndex(city,b);}
 catch(e){
  if(onSpatial)onSpatial({phase,aborted:1,queries:0,fallbacks:0,visitedNodes:0,testedRecords:0,returnedRecords:0,buildWork:b.snapshot().work-start,queryWork:0,records:city.buildings.length+city.properties.length,indexedRecords:0,snapshotChars:0});
  throw e;
 }
}
// Repair only generated rigid owners on their existing frontage, without moving
// the building or changing its property. The actual complete city is checked again.
export function repairP7SurvivorAccess(city,b,{spatialRoutes=false,onSpatial=null,phase='survivor'}={}){
 const routeIndex=routeIndexFor(city,b,{spatialRoutes,onSpatial,phase});
 try{
 const props=index(city.properties,b),plots=index(city.plots,b),failed=new Set(),buildings=[];let repaired=0;
 for(const h of city.buildings){
  b.spend();const retained=route(city,h,b,false,routeIndex);
  if(retained){buildings.push(h);continue;}
  const p=props.get(h.propertyId),own=p?.plotIds.map(id=>plots.get(id));
  if(!p||own.some(q=>!q)){failed.add(h.propertyId);buildings.push(h);continue;}
  const policy=classifyLareProperty(p,own);
  if(p.buildingCompounds?.length||classifyLareBuilding(h,policy,!!h.geometry?.courtyardAccess).mode!=='rigid'){failed.add(p.id);buildings.push(h);continue;}
  const fixed=route(city,h,b,true,routeIndex);
  if(!fixed){failed.add(p.id);buildings.push(h);continue;}
  const next={...copy(h,b),entrance:fixed.entrance,accessPath:fixed.accessPath};
  stampRoadGenerated(next);buildings.push(next);repaired++;
 }
 return {buildings,failed:[...failed].sort(cmp),repaired};
 }finally{if(routeIndex&&onSpatial)onSpatial({phase,...routeIndex.snapshot()});}
}
// No containing physical successor: a candidate for source-audited retirement.
// Multiple containing successors are ambiguous, not permission to demolish.
export function findP7StrandedProperties(properties,faces,b){
 const ownership=[],stranded=[],ambiguous=[];
 for(const p of properties){
  const possible=faces.filter(f=>{b.spend();if(!f.predecessors.includes(p.blockId))return false;b.spend(Math.max(1,p.boundary.length*f.polygon.length));return shapeContained(p.boundary,f.polygon);});
  if(!possible.length)stranded.push(p.id);else if(possible.length>1)ambiguous.push(p.id);else ownership.push({id:p.id,key:possible[0].key});
 }
 return {ownership,stranded,ambiguous};
}
// Match the stored-city street setbacks, including dead-end corridors which
// are physical roads but not block edges. Bind only to the actual road graph.
export function createP7StreetClearance(city,b){
 const nodes=index(city.nodes,b),blocks=index(city.blocks,b),roads=new Map();
 const pair=(a,z)=>JSON.stringify([a,z].sort(cmp));
 for(const road of city.roads){b.spend();roads.set(pair(road.a,road.b),road);}
 b.spend(Math.max(1,8*(city.nodes.length+city.roads.length)));
 const terminals=terminalCorridors(city),terminalIds=new Set(terminals.map(t=>t.id)),edges=new Map();
 for(const block of blocks.values()){
  const rows=block.vertices.map((id,i)=>{b.spend();const next=block.vertices[(i+1)%block.vertices.length],road=roads.get(pair(id,next));return {a:nodes.get(id),z:nodes.get(next),margin:(STREET_WIDTHS[road?.kind]+STREET_EDGE_WIDTH)/2+PROPERTY_SETBACK};});
  edges.set(block.id,rows);
 }
 const check=(property,blockId=property.blockId)=>{
  const ring=property.boundary,rows=edges.get(blockId);
  if(!rows||!ring?.length)return false;
  b.spend(Math.max(1,terminals.length*ring.length));
  if(polygonIntrudesTerminalCorridor(ring,terminals))return false;
  for(const e of rows){
   if(!e.a||!e.z||!Number.isFinite(e.margin))return false;
   for(let j=0;j<ring.length;j++){b.spend();if(segmentDistance(ring[j],ring[(j+1)%ring.length],e.a,e.z)<e.margin-1e-5)return false;}
  }
  return true;
 };
 return {check,terminalIds};
}
// New parcels must not obstruct an already repaired survivor path. Compare
// actual path segments with candidate parcel interiors, not just their roofs.
export function createP7AccessReservation(buildings,b){
 const rows=[];
 for(const h of buildings)for(let i=1;i<h.accessPath.length;i++){
  b.spend();const a=h.accessPath[i-1],z=h.accessPath[i];rows.push({a,z,box:boundsOf([a,z])});
 }
 return ring=>{
  b.spend(Math.max(1,ring.length));const box=boundsOf(ring);
  for(const {a,z,box:q} of rows){
   b.spend();if(q.maxX<box.minX||q.minX>box.maxX||q.maxY<box.minY||q.minY>box.maxY)continue;
   const cuts=[0,1];for(let j=0;j<ring.length;j++){b.spend();cuts.push(...segmentCuts(a,z,ring[j],ring[(j+1)%ring.length]));}
   cuts.sort((x,y)=>x-y);
   for(let j=1;j<cuts.length;j++){
    if(cuts[j]<=cuts[j-1])continue;const t=(cuts[j]+cuts[j-1])/2,p={x:a.x+(z.x-a.x)*t,y:a.y+(z.y-a.y)*t};
    b.spend(Math.max(1,ring.length*2));if(pointInPolygon(p,ring)&&clearance(p,ring)>1e-6)return false;
   }
  }
  return true;
 };
}
export function fitsP7Replacement(property,occupied,b){
 return !occupied.some(p=>{b.spend();return p.blockId===property.blockId&&roadFaceOverlapArea(p.boundary,property.boundary,n=>b.spend(n??1))>1e-6;});
}
export function prepareP7RegionalRegeneration(project,transport,blocks,reduced,plans,b,{approved=false,spatialRoutes=false,onSpatial=null}={}){
 if(!approved||transport?.status!=='structural-transport-prepared'||blocks?.status!=='blocks-reconstructed'||!reduced)return refuse('regeneration-permission-or-input');
 let scope=retiredRegion(project,plans,b);if(!scope?.vacant.size)return refuse('no-cleared-region');
 const nodes=index(transport.nodes,b),byBlock=index(blocks.blocks,b);
 const faces=blocks.assignments.map(a=>{const block=byBlock.get(a.blockId);b.spend(block.vertices.length);return {...a,polygon:block.vertices.map(id=>nodes.get(id))};});
 let {ownership,stranded,ambiguous}=findP7StrandedProperties(reduced.properties,faces,b);
 if(ambiguous.length)return refuse('ambiguous-survivor-successors');
 const additionalRetirements=[];
 const street=createP7StreetClearance({...transport,blocks:blocks.blocks},b),byFace=new Map(faces.map(f=>[f.key,f])),sourceProperties=index(reduced.properties,b);
 const encroaching=ownership.filter(o=>!street.check(sourceProperties.get(o.id),byFace.get(o.key).blockId)).map(o=>o.id);
 const failures=[...stranded.map(id=>({id,reason:'property-face-or-frontage'})),...encroaching.map(id=>({id,reason:'property-road-clearance'}))];
 if(failures.length){
  const reduction=prepareDependentRetirement({...project,city:reduced},transport,transport.retired?.roads??[],b,{approved:true,adaptationDemolition:true,adaptationFailures:failures});
  if(reduction.plan.status!=='retirement-verified-on-source'||!reduction.city)return refuse('stranded-'+reduction.plan.status);
  const expected=new Set(failures.map(f=>f.id));
  if(reduction.plan.groups.length!==expected.size||reduction.plan.groups.some(g=>!expected.has(g.propertyId)))return refuse('stranded-retirement-census');
  const additionalRetirement={...reduction.plan,regenerationStranded:true};
  additionalRetirements.push(additionalRetirement);
  reduced=reduction.city;plans=[...plans,additionalRetirement];
  scope=retiredRegion(project,plans,b);
  if(!scope?.vacant.size)return refuse('no-cleared-region');
  const retry=findP7StrandedProperties(reduced.properties,faces,b);
  if(retry.stranded.length||retry.ambiguous.length)return refuse('stranded-survivor-remains');
  ownership=retry.ownership;
 }
 let survivors=reassignP7LandByOwnership(blocks,reduced,ownership,b,project);
 if(survivors.status!=='land-reassigned')return refuse(survivors.reason);
 const physicalCity=land=>({...project.city,nodes:transport.nodes,roads:transport.roads,blocks:blocks.blocks,...Object.fromEntries(kinds.map(k=>[k,land[k]]))});
 let access=repairP7SurvivorAccess(physicalCity(survivors),b,{spatialRoutes,onSpatial,phase:'survivor'});
 if(access.failed.length){
  // Only actual failed same-frontage repair before any new construction can
  // authorize access-based retirement. Preserve source records for the audit.
  const reduction=prepareDependentRetirement({...project,city:reduced},transport,transport.retired?.roads??[],b,{approved:true,adaptationDemolition:true,adaptationFailures:access.failed.map(id=>({id,reason:'whole-inventory-route'}))});
  if(reduction.plan.status!=='retirement-verified-on-source'||!reduction.city)return refuse('survivor-access-'+reduction.plan.status);
  const failed=new Set(access.failed);
  if(reduction.plan.groups.length!==failed.size||reduction.plan.groups.some(g=>!failed.has(g.propertyId)))return refuse('survivor-access-retirement-census');
  const plan={...reduction.plan,regenerationAccess:true};
  additionalRetirements.push(plan);plans=[...plans,plan];reduced=reduction.city;
  scope=retiredRegion(project,plans,b);
  if(!scope?.vacant.size)return refuse('no-cleared-region');
  survivors=reassignP7LandByOwnership(blocks,reduced,ownership.filter(r=>!failed.has(r.id)),b,project);
  if(survivors.status!=='land-reassigned')return refuse(survivors.reason);
  access=repairP7SurvivorAccess(physicalCity(survivors),b,{spatialRoutes,onSpatial,phase:'survivor'});
  if(access.failed.length)return refuse('survivor-access-after-retirement');
 }
 survivors={...survivors,buildings:access.buildings};
 const vacant=faces.filter(f=>f.predecessors.length&&f.predecessors.every(id=>scope.region.has(id))&&f.predecessors.some(id=>scope.vacant.has(id))).map(f=>byBlock.get(f.blockId)).sort((a,z)=>cmp(a.id,z.id));
 if(!vacant.length)return refuse('no-cleared-physical-successor');
 // Explicit detached bound on generator work; generator internals are not
 // fully metered. Each admitted block is generated once, no extra retry loop.
 if(vacant.length>32)return refuse('regeneration-block-limit');
 const requests=[],raw=[],occupied=new Map(),reserveAccess=createP7AccessReservation(survivors.buildings,b);let rejectedStreet=0,rejectedAccess=0;
 for(const p of survivors.properties){b.spend();if(!occupied.has(p.blockId))occupied.set(p.blockId,[]);occupied.get(p.blockId).push(p);}
 for(const block of vacant){
  b.expand();b.spend(Math.max(1,transport.nodes.length+transport.roads.length+block.vertices.length));
  const g=generateBuildings(String(project.seed??project.id)+':rr3:'+block.id,{nodes:transport.nodes,roads:transport.roads,blocks:[block]},null);
  b.spend(Math.max(1,g.properties.length+g.plots.length+g.buildings.length));
  if(!occupied.has(block.id))occupied.set(block.id,[]);
  for(const p of g.properties){
   const plots=g.plots.filter(q=>q.propertyId===p.id),buildings=g.buildings.filter(q=>q.propertyId===p.id);
   if(!plots.length||!buildings.length||!fitsP7Replacement(p,occupied.get(block.id),b))continue;
   if(street.terminalIds.has(p.frontageRoadId)||!street.check(p,block.id)){rejectedStreet++;continue;}
   if(!reserveAccess(p.boundary)){rejectedAccess++;continue;}
   occupied.get(block.id).push(p);
   const key='rr3/'+block.id+'/'+p.id;
   requests.push({type:'property',key:key+'/p'},...plots.map((_,i)=>({type:'plot',key:key+'/q/'+i})),...buildings.map((_,i)=>({type:'building',key:key+'/b/'+i})));
   raw.push({block,p,plots,buildings,key});
  }
 }
 if(!raw.length)return {...refuse('generator-produced-no-complete-group'),rejectedStreet,rejectedAccess};
 if(requests.length>4096)return refuse('regeneration-identity-limit');
 const staged={...project.city,nodes:transport.nodes,roads:transport.roads,blocks:blocks.blocks};
 b.spend(Math.max(1,8*(staged.properties.length+staged.plots.length+staged.buildings.length+requests.length)));
 const receipt=issueIdentityReservation(blocks.identityAllocation,staged,transport.binding,requests);
 const allocated=new Map(receipt.allocations.map(a=>[a.key,a.id]));
 const added={properties:[],plots:[],buildings:[]};
 for(const {block,p:source,plots:qs,buildings:hs,key} of raw){
  const p=copy(source,b);p.id=allocated.get(key+'/p');p.districtId=block.districtId??null;
  const ids=new Map(qs.map((q,i)=>[q.id,allocated.get(key+'/q/'+i)]));
  const plots=qs.map(q=>({...copy(q,b),id:ids.get(q.id),propertyId:p.id}));
  const houses=hs.map((h,i)=>adoptNewBuildingS10({...copy(h,b),id:allocated.get(key+'/b/'+i),propertyId:p.id,plotIds:h.plotIds.map(id=>ids.get(id)),districtId:p.districtId}));
  p.plotIds=plots.map(q=>q.id);p.buildingIds=houses.map(h=>h.id);stampRoadGenerated(p,plots);
  added.properties.push(p);added.plots.push(...plots);added.buildings.push(...houses);
 }
 const originalBuildings=index(project.city.buildings,b);
 const combined={...project.city,nodes:transport.nodes,roads:transport.roads,blocks:blocks.blocks,
  ...Object.fromEntries(kinds.map(k=>[k,[...survivors[k],...added[k]]]))};
 const generatedRouteIndex=routeIndexFor(combined,b,{spatialRoutes,onSpatial,phase:'generated'});
 try{
 for(const h of added.buildings){b.spend();const r=route(combined,h,b,true,generatedRouteIndex);if(!r)return refuse('generated-access-unavailable');Object.assign(h,{entrance:r.entrance,accessPath:r.accessPath});stampRoadGenerated(h);}
 }finally{if(generatedRouteIndex&&onSpatial)onSpatial({phase:'generated',...generatedRouteIndex.snapshot()});}
 // New parcels may obstruct an otherwise valid retained path. Reflow again
 // on the actual final geometry; do not retire survivors for new construction.
 const addedIds=new Set(added.buildings.map(h=>h.id));
 const finalAccess=repairP7SurvivorAccess(combined,b,{spatialRoutes,onSpatial,phase:'final'});
 if(finalAccess.failed.length)return refuse('final-access-unavailable');
 combined.buildings=finalAccess.buildings;
 const repairedSurvivors=combined.buildings.filter(h=>!addedIds.has(h.id)).reduce((n,h)=>{b.spend();const before=originalBuildings.get(h.id);return n+(before&&(aresReplayJson(h.entrance,b)!==aresReplayJson(before.entrance,b)||aresReplayJson(h.accessPath,b)!==aresReplayJson(before.accessPath,b))?1:0);},0);
 const identityAllocation=verifyIdentityAdditions(blocks.identityAllocation,staged,transport.binding,requests,receipt,combined);
 return riFreeze({status:'land-reassigned',authority:'none',landVerified:false,...(additionalRetirements.length?{additionalRetirements}:{}),...Object.fromEntries(kinds.map(k=>[k,combined[k]])),regeneration:{requests,receipt,identityAllocation,repairedSurvivors,rejectedStreet,rejectedAccess,blocks:[...new Set(added.properties.map(p=>p.blockId))].sort(cmp),added:Object.fromEntries(kinds.map(k=>[k,added[k].map(r=>r.id)]))}});
}
// Verify fresh membership, physical scope, ownership, access and generator
// provenance from actual assembled records, not the generator's proposal rows.
export function verifyP7RegionalRegeneration(project,transport,blocks,land,candidate,plans,priorAllocation,b,diagnostic={}){
 const reject=reason=>{diagnostic.reason=reason;return false;};
 const r=land.regeneration;if(!r)return reject('missing-receipt');
 const old=project.city,next=candidate.city,scope=retiredRegion(project,plans,b);if(!scope?.vacant.size)return reject('missing-clearance');
 const staged={...old,nodes:transport.nodes,roads:transport.roads,blocks:next.blocks};
 b.spend(Math.max(1,8*(old.properties.length+old.plots.length+old.buildings.length+next.properties.length+next.plots.length+next.buildings.length)));
 const allocation=verifyIdentityAdditions(priorAllocation,staged,transport.binding,r.requests,r.receipt,next);
 if(aresReplayJson(allocation,b)!==aresReplayJson(candidate.identityAllocation,b)||aresReplayJson(allocation,b)!==aresReplayJson(r.identityAllocation,b))return reject('allocation');
 const added={},ids={};
 for(const k of kinds){const prior=index(old[k],b);added[k]=next[k].filter(q=>{b.spend();return !prior.has(q.id);});ids[k]=new Set(added[k].map(q=>q.id));if(aresReplayJson([...ids[k]].sort(cmp),b)!==aresReplayJson([...r.added[k]].sort(cmp),b))return reject('addition-census:'+k);}
 if(!kinds.every(k=>ids[k].size))return reject('incomplete-groups');
 const oldNodes=index(old.nodes,b),newNodes=index(next.nodes,b),newBlocks=index(next.blocks,b),oldBlocks=index(old.blocks,b),oldProperties=index(old.properties,b),nextProperties=index(next.properties,b),targets=new Set(added.properties.map(p=>p.blockId)),occupied=new Map();
 for(const p of next.properties){b.spend();if(!occupied.has(p.blockId))occupied.set(p.blockId,[]);occupied.get(p.blockId).push(p);}
 const street=createP7StreetClearance(next,b);
 // Independent proof uses actual polygons and exact original ownership, not proposal labels.
 for(const plan of plans.filter(p=>p.regenerationStranded===true)){
  if(!plan.groups?.length||plan.groups.some(g=>!g.adaptationFailures?.some(reason=>['property-face-or-frontage','property-road-clearance'].includes(reason))))return reject('stranded-evidence');
  const expected=[];
  for(const group of plan.groups){
   const p=oldProperties.get(group.propertyId),source=p&&oldBlocks.get(p.blockId);if(!source||nextProperties.has(p.id))return reject('stranded-membership');
   expected.push('properties:'+p.id,...p.plotIds.map(id=>'plots:'+id),...p.buildingIds.map(id=>'buildings:'+id));
   const ring=source.vertices.map(id=>oldNodes.get(id)),containing=[];
   for(const block of next.blocks){b.spend();const polygon=block.vertices.map(id=>newNodes.get(id));b.spend(Math.max(1,p.boundary.length*polygon.length));if(shapeContained(p.boundary,polygon)&&roadFaceOverlapArea(ring,polygon,n=>b.spend(n??1))>1e-6)containing.push(block.id);}
   const reasons=group.adaptationFailures;
   if(reasons.includes('property-face-or-frontage')&&containing.length!==0)return reject('stranded-property-still-fits');
   if(reasons.includes('property-road-clearance')&&(containing.length!==1||street.check(p,containing[0])))return reject('stranded-property-street-clear');
  }
  if(aresReplayJson(expected.sort(cmp),b)!==aresReplayJson(plan.retired.map(r=>r.collection+':'+r.id).sort(cmp),b))return reject('stranded-retirement-census');
 }
 // Reconstruct the pre-generation inventory for the access retirement proof.
 // Never trust a proposed failure or treat a newly built obstruction as cause.
 const priorRetired=new Set();
 for(const plan of plans){
  b.spend();
  if(plan.regenerationAccess===true){
   const owners=new Set(plan.groups?.map(g=>g.propertyId)??[]);
   if(!owners.size||owners.size!==plan.groups.length||plan.groups.some(g=>!g.adaptationFailures?.includes('whole-inventory-route')))return reject('access-retirement-evidence');
   const proofCity={...old,nodes:next.nodes,roads:next.roads,blocks:next.blocks,...Object.fromEntries(kinds.map(k=>[k,old[k].filter(q=>{b.spend();return !priorRetired.has(q.id);})]))};
   const proofBuildings=index(proofCity.buildings,b),expected=[];
   for(const id of owners){
    const p=oldProperties.get(id);if(!p||priorRetired.has(id)||nextProperties.has(id))return reject('access-retirement-membership');
    expected.push('properties:'+p.id,...p.plotIds.map(id=>'plots:'+id),...p.buildingIds.map(id=>'buildings:'+id));
    let failed=false;
    for(const id of p.buildingIds){b.spend();const h=proofBuildings.get(id);if(!h)return reject('access-retirement-member');if(!route(proofCity,h,b,true)){failed=true;break;}}
    if(!failed)return reject('access-retirement-still-repairable');
   }
   if(aresReplayJson(expected.sort(cmp),b)!==aresReplayJson(plan.retired.map(r=>r.collection+':'+r.id).sort(cmp),b))return reject('access-retirement-census');
  }
  for(const entry of plan.retired??[]){b.spend();priorRetired.add(entry.id);}
 }
 if(targets.size>32||aresReplayJson([...targets].sort(cmp),b)!==aresReplayJson(r.blocks,b))return reject('target-census');
 for(const id of targets){
  const block=newBlocks.get(id);if(!block)return reject('missing-target-block');
  const polygon=block.vertices.map(n=>newNodes.get(n));let priorCount=0,cleared=false;
  for(const p of old.blocks){b.spend();const ring=p.vertices.map(n=>oldNodes.get(n));const overlap=roadFaceOverlapArea(ring,polygon,n=>b.spend(n??1));if(overlap<=1e-6)continue;priorCount++;if(!scope.region.has(p.id))return reject('target-outside-clearance');if(scope.vacant.has(p.id))cleared=true;}
  if(!priorCount||!cleared)return reject('target-without-cleared-ancestry');
 }
 const qs=index(added.plots,b),hs=index(added.buildings,b),seenQ=new Set(),seenH=new Set();
 for(const p of added.properties){
  b.spend();const own=p.plotIds.map(id=>qs.get(id)),houses=p.buildingIds.map(id=>hs.get(id)),block=newBlocks.get(p.blockId);
  if(!fitsP7Replacement(p,(occupied.get(p.blockId)??[]).filter(q=>q.id!==p.id),b))return reject('replacement-overlap');
  if(street.terminalIds.has(p.frontageRoadId)||!street.check(p))return reject('replacement-street-clearance');
  if(!own.length||!houses.length||!block||p.districtId!==(block.districtId??null)||p.buildingCompounds?.length||own.some(q=>!q)||houses.some(h=>!h)||classifyRoadProvenance(p,own)!=='generated')return reject('property-ownership-or-provenance');
  for(const q of own){b.spend();if(seenQ.has(q.id)||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==p.frontageRoadId)return reject('plot-ownership');seenQ.add(q.id);}
  for(const h of houses){b.spend();if(seenH.has(h.id)||h.propertyId!==p.id||h.blockId!==p.blockId||h.districtId!==p.districtId||h.frontageRoadId!==p.frontageRoadId||!h.plotIds.length||h.plotIds.some(id=>!p.plotIds.includes(id))||classifyRoadProvenance(h)!=='generated')return reject('building-ownership-or-provenance');seenH.add(h.id);}
 }
 if(seenQ.size!==qs.size||seenH.size!==hs.size)return reject('unowned-member');
 // Direct reconstruction has no independent survivor route witness. Validate
 // all ordinary routes on the actual candidate. Courtyard dependency is held
 // conservatively rather than assumed safe by this detached path.
 for(const h of next.buildings){b.spend();const actual=route(next,h,b,false);if(!actual||aresReplayJson(actual.accessPath,b)!==aresReplayJson(h.accessPath,b))return reject('access:'+(ids.buildings.has(h.id)?'new':'survivor'));}
 return true;
}


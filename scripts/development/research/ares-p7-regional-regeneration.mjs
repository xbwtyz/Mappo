// RR-3: detached regional regeneration. No live authority or new schema.
import {generateBuildings} from '../../../src/generators/buildings.js';
import {adoptNewBuildingS10} from '../../../src/core/building-project-s10.js';
import {buildingPrimaryRouteViewS10} from '../../../src/core/building-geometry-adapter-s10.js';
import {issueIdentityReservation,verifyIdentityAdditions} from '../../../src/core/identity-verification.js';
import {stampRoadGenerated,classifyRoadProvenance} from '../../../src/core/road-provenance.js';
import {shapeContained} from '../../../src/core/building-validation.js';
import {roadFaceOverlapArea} from '../../../src/core/road-face-geometry.js';
import {resolveSameFrontageAccessB1R} from '../../../src/editor/building-application.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {reassignP7LandByOwnership} from './ares-p7-structural-blocks.mjs';
const kinds=['properties','plots','buildings'];
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const refuse=reason=>({status:'regeneration-refused',reason,authority:'none'});
const copy=(v,b)=>JSON.parse(aresReplayJson(v,b));
function index(rows,b){const out=new Map();for(const r of rows){b.spend();if(out.has(r.id))throw Error('Duplicate regeneration identity');out.set(r.id,r);}return out;}
function retiredRegion(project,plans,b){
 const region=new Set(),retired=new Set();
 for(const p of plans){b.spend();if(p.status==='nothing-to-retire')continue;if(p.status!=='retirement-verified-on-source'||p.blocked?.length)return null;
  if(p.regionalClearance===true)for(const id of p.regionalBlocks??[]){b.spend();region.add(id);}
  for(const r of p.retired??[]){b.spend();if(r.collection==='properties')retired.add(r.id);}
 }
 const vacant=new Set();
 for(const p of project.city.properties){b.spend();if(region.has(p.blockId)&&retired.has(p.id))vacant.add(p.blockId);}
 return {region,vacant};
}
function route(city,h,b,repair=false){
 if(h.geometry?.courtyardAccess)return null;
 return resolveSameFrontageAccessB1R(city,buildingPrimaryRouteViewS10(h),{allowRepair:repair,allowEntranceMove:repair,spend:(n=1)=>{if(n>0)b.spend(n);}}).route;
}
export function prepareP7RegionalRegeneration(project,transport,blocks,reduced,plans,b,{approved=false}={}){
 if(!approved||transport?.status!=='structural-transport-prepared'||blocks?.status!=='blocks-reconstructed'||!reduced)return refuse('regeneration-permission-or-input');
 const scope=retiredRegion(project,plans,b);if(!scope?.vacant.size)return refuse('no-cleared-region');
 const nodes=index(transport.nodes,b),byBlock=index(blocks.blocks,b);
 const faces=blocks.assignments.map(a=>{const block=byBlock.get(a.blockId);b.spend(block.vertices.length);return {...a,polygon:block.vertices.map(id=>nodes.get(id))};});
 const ownership=[];
 // A direct rebuild does not require the failed preservation solver to produce
 // an inventory witness. Keep surviving geometry; only admit a unique physical
 // successor. Independent stored-city and access checks are still mandatory.
 for(const p of reduced.properties){
  const possible=faces.filter(f=>{b.spend();if(!f.predecessors.includes(p.blockId))return false;b.spend(Math.max(1,p.boundary.length*f.polygon.length));return shapeContained(p.boundary,f.polygon);});
  if(possible.length!==1)return refuse('survivor-has-no-unique-successor');
  ownership.push({id:p.id,key:possible[0].key});
 }
 const survivors=reassignP7LandByOwnership(blocks,reduced,ownership,b,project);
 if(survivors.status!=='land-reassigned')return refuse(survivors.reason);
 const occupied=new Set(survivors.properties.map(p=>p.blockId));
 const vacant=faces.filter(f=>!occupied.has(f.blockId)&&f.predecessors.length&&f.predecessors.every(id=>scope.region.has(id))&&f.predecessors.some(id=>scope.vacant.has(id))).map(f=>byBlock.get(f.blockId)).sort((a,z)=>cmp(a.id,z.id));
 if(!vacant.length)return refuse('no-vacant-physical-successor');
 // Explicit detached bound on generator work; generator internals are not
 // fully metered. Each admitted block is generated once, no extra retry loop.
 if(vacant.length>32)return refuse('regeneration-block-limit');
 const requests=[],raw=[];
 for(const block of vacant){
  b.expand();b.spend(Math.max(1,transport.nodes.length+transport.roads.length+block.vertices.length));
  const g=generateBuildings(String(project.seed??project.id)+':rr3:'+block.id,{nodes:transport.nodes,roads:transport.roads,blocks:[block]},null);
  b.spend(Math.max(1,g.properties.length+g.plots.length+g.buildings.length));
  for(const p of g.properties){
   const plots=g.plots.filter(q=>q.propertyId===p.id),buildings=g.buildings.filter(q=>q.propertyId===p.id);
   if(!plots.length||!buildings.length)continue;
   const key='rr3/'+block.id+'/'+p.id;
   requests.push({type:'property',key:key+'/p'},...plots.map((_,i)=>({type:'plot',key:key+'/q/'+i})),...buildings.map((_,i)=>({type:'building',key:key+'/b/'+i})));
   raw.push({block,p,plots,buildings,key});
  }
 }
 if(!raw.length)return refuse('generator-produced-no-complete-group');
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
 const combined={...project.city,nodes:transport.nodes,roads:transport.roads,blocks:blocks.blocks,
  ...Object.fromEntries(kinds.map(k=>[k,[...survivors[k],...added[k]]]))};
 for(const h of added.buildings){b.spend();const r=route(combined,h,b,true);if(!r)return refuse('generated-access-unavailable');Object.assign(h,{entrance:r.entrance,accessPath:r.accessPath});stampRoadGenerated(h);}
 const identityAllocation=verifyIdentityAdditions(blocks.identityAllocation,staged,transport.binding,requests,receipt,combined);
 return riFreeze({status:'land-reassigned',authority:'none',landVerified:false,...Object.fromEntries(kinds.map(k=>[k,combined[k]])),regeneration:{requests,receipt,identityAllocation,blocks:[...new Set(added.properties.map(p=>p.blockId))].sort(cmp),added:Object.fromEntries(kinds.map(k=>[k,added[k].map(r=>r.id)]))}});
}
// Verify fresh membership, physical scope, ownership, access and generator
// provenance from actual assembled records, not the generator's proposal rows.
export function verifyP7RegionalRegeneration(project,transport,blocks,land,candidate,plans,priorAllocation,b){
 const r=land.regeneration;if(!r)return false;
 const old=project.city,next=candidate.city,scope=retiredRegion(project,plans,b);if(!scope?.vacant.size)return false;
 const staged={...old,nodes:transport.nodes,roads:transport.roads,blocks:next.blocks};
 b.spend(Math.max(1,8*(old.properties.length+old.plots.length+old.buildings.length+next.properties.length+next.plots.length+next.buildings.length)));
 const allocation=verifyIdentityAdditions(priorAllocation,staged,transport.binding,r.requests,r.receipt,next);
 if(aresReplayJson(allocation,b)!==aresReplayJson(candidate.identityAllocation,b)||aresReplayJson(allocation,b)!==aresReplayJson(r.identityAllocation,b))return false;
 const added={},ids={};
 for(const k of kinds){const prior=index(old[k],b);added[k]=next[k].filter(q=>{b.spend();return !prior.has(q.id);});ids[k]=new Set(added[k].map(q=>q.id));if(aresReplayJson([...ids[k]].sort(cmp),b)!==aresReplayJson([...r.added[k]].sort(cmp),b))return false;}
 if(!kinds.every(k=>ids[k].size))return false;
 const oldNodes=index(old.nodes,b),newNodes=index(next.nodes,b),newBlocks=index(next.blocks,b),targets=new Set(added.properties.map(p=>p.blockId));
 if(targets.size>32||aresReplayJson([...targets].sort(cmp),b)!==aresReplayJson(r.blocks,b))return false;
 for(const id of targets){
  const block=newBlocks.get(id);if(!block||next.properties.some(p=>p.blockId===id&&!ids.properties.has(p.id)))return false;
  const polygon=block.vertices.map(n=>newNodes.get(n));let priorCount=0,cleared=false;
  for(const p of old.blocks){b.spend();const ring=p.vertices.map(n=>oldNodes.get(n));const overlap=roadFaceOverlapArea(ring,polygon,n=>b.spend(n??1));if(overlap<=1e-6)continue;priorCount++;if(!scope.region.has(p.id))return false;if(scope.vacant.has(p.id))cleared=true;}
  if(!priorCount||!cleared)return false;
 }
 const qs=index(added.plots,b),hs=index(added.buildings,b),seenQ=new Set(),seenH=new Set();
 for(const p of added.properties){
  b.spend();const own=p.plotIds.map(id=>qs.get(id)),houses=p.buildingIds.map(id=>hs.get(id)),block=newBlocks.get(p.blockId);
  if(!own.length||!houses.length||!block||p.districtId!==(block.districtId??null)||p.buildingCompounds?.length||own.some(q=>!q)||houses.some(h=>!h)||classifyRoadProvenance(p,own)!=='generated')return false;
  for(const q of own){b.spend();if(seenQ.has(q.id)||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==p.frontageRoadId)return false;seenQ.add(q.id);}
  for(const h of houses){b.spend();if(seenH.has(h.id)||h.propertyId!==p.id||h.blockId!==p.blockId||h.districtId!==p.districtId||h.frontageRoadId!==p.frontageRoadId||!h.plotIds.length||h.plotIds.some(id=>!p.plotIds.includes(id))||classifyRoadProvenance(h)!=='generated')return false;seenH.add(h.id);}
 }
 if(seenQ.size!==qs.size||seenH.size!==hs.size)return false;
 // Direct reconstruction has no independent survivor route witness. Validate
 // all ordinary routes on the actual candidate. Courtyard dependency is held
 // conservatively rather than assumed safe by this detached path.
 for(const h of next.buildings){b.spend();const actual=route(next,h,b,false);if(!actual||aresReplayJson(actual.accessPath,b)!==aresReplayJson(h.accessPath,b))return false;}
 return true;
}

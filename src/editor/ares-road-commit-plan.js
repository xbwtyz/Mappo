// Detached host-side allocation preflight for an independently replayed ARES
// candidate. This is not a solver, accepted-state write, or Apply token.
// Never persist the deterministic research namespace. Reserve structural
// and land identities in separate strict phases, without changing host state.
import {parseAllocatedIdentity} from '../core/identity-allocation.js';
import {normalizeIdentityRequests} from '../core/identity-reservations.js';
import {issueIdentityReservation,verifyIdentityAdditions} from '../core/identity-verification.js';
import {ROAD_IMPACT_COLLECTIONS,riEqual,riFreeze} from '../core/road-impact-model.js';
import {classifyRoadProvenance,stampRoadGenerated} from '../core/road-provenance.js';
import {copyJson} from '../data/project-format.js';
import {validateStoredProject} from '../data/project-validation.js';

const aresCommitTypes=[['nodes','node'],['roads','road'],['blocks','block'],
 ['properties','property'],['plots','plot'],['buildings','building']];
const aresCommitStructural=new Set(['nodes','roads','blocks']);
function aresCommitNeed(ok,message){if(!ok)throw Error(message);}
function aresCommitWithout(value,keys){return Object.fromEntries(Object.entries(value).filter(([key])=>!keys.includes(key)));}
function aresCommitNoProvisional(value,ids,path='city'){
 if(typeof value==='string'){aresCommitNeed(!ids.has(value),'Unsupported provisional ARES identity at '+path);return;}
 if(!value||typeof value!=='object')return;
 for(const [key,child] of Object.entries(value)){
  aresCommitNeed(!ids.has(key),'Unsupported provisional ARES identity key at '+path);
  // Generator provenance is a historical fingerprint, not a live reference.
  if(key!=='roadProvenance')aresCommitNoProvisional(child,ids,path+'.'+key);
 }
}
export function prepareAresRoadCommitPlan(view,replayed){
 const original=view?.project,context=view?.context;
 aresCommitNeed(original?.schemaVersion===11&&replayed?.schemaVersion===11&&context,
  'Accepted Schema 11 view and independently replayed ARES candidate required.');
 const detached=copyJson(replayed),city=detached.city,prior=original.city;
 // Only the physical outline is permitted to alter project root metadata.
 aresCommitNeed(riEqual(aresCommitWithout(original,['city','identityAllocation','options']),
  aresCommitWithout(detached,['city','identityAllocation','options']))&&
  riEqual(aresCommitWithout(original.options,['boundary']),aresCommitWithout(detached.options,['boundary']))&&
  riEqual(original.options.boundary,prior.survey.boundary)&&riEqual(detached.options.boundary,city.survey.boundary),
  'ARES recovery changed protected project metadata.');
 validateStoredProject(detached);
 const newIds=[],known=new Set(aresCommitTypes.map(([c])=>c));
 for(const [collection,type] of aresCommitTypes){
  const existing=new Set(prior[collection].map(r=>r.id));
  for(const row of city[collection])if(!existing.has(row.id)){
   const parsed=parseAllocatedIdentity(row.id);
   aresCommitNeed(parsed.type===type,'ARES provisional identity type mismatch.');
   newIds.push({collection,type,prior:row.id,key:'ares/'+row.id});
  }
 }
 for(const [collection] of ROAD_IMPACT_COLLECTIONS){
  if(known.has(collection)||collection==='openSpaces')continue;
  const existing=new Set((prior[collection]??[]).map(r=>r.id));
  aresCommitNeed((city[collection]??[]).every(r=>existing.has(r.id)),'Unsupported ARES identity addition: '+collection);
 }
 aresCommitNeed(riEqual(prior.plaza,city.plaza),'ARES changed the protected plaza.');
 aresCommitNeed(new Set(newIds.map(r=>r.prior)).size===newIds.length,'Duplicate provisional ARES identity.');
 const requestFor=structural=>normalizeIdentityRequests(newIds.filter(r=>aresCommitStructural.has(r.collection)===structural)
  .map(({type,key})=>({type,key})),{structural});
 const structuralRequests=requestFor(true),landRequests=requestFor(false);
 const structuralReceipt=issueIdentityReservation(original.identityAllocation,prior,context,structuralRequests,{structural:true});
 const maps=new Map(aresCommitTypes.map(([,type])=>[type,new Map()]));
 const byKey=new Map(newIds.map(r=>[r.key,r]));
 for(const row of structuralReceipt.allocations)maps.get(row.type).set(byKey.get(row.key).prior,row.id);
 const mapId=(type,id)=>maps.get(type).get(id)??id;
 const field=(row,key,type)=>{if(Object.hasOwn(row,key))row[key]=mapId(type,row[key]);};
 const list=(row,key,type)=>{if(Object.hasOwn(row,key))row[key]=row[key].map(id=>mapId(type,id));};
 // Record actual provenance before replacing any live IDs or linked plots.
 const oldPlots=new Map(city.plots.map(r=>[r.id,r]));
 const propertyClasses=new Map(city.properties.map(r=>[r,classifyRoadProvenance(r,r.plotIds.map(id=>oldPlots.get(id)))]));
 const buildingClasses=new Map(city.buildings.map(r=>[r,classifyRoadProvenance(r)]));
 for(const row of city.nodes)field(row,'id','node');
 for(const row of city.roads){field(row,'id','road');field(row,'a','node');field(row,'b','node');}
 for(const row of city.blocks){field(row,'id','block');list(row,'vertices','node');}
 // Verify the structural reservation independently with the original land
 // inventory still installed; this intermediate city is never published.
 const staged={...prior,nodes:city.nodes,roads:city.roads,blocks:city.blocks};
 const structuralState=verifyIdentityAdditions(original.identityAllocation,prior,context,structuralRequests,structuralReceipt,staged,{structural:true});
 const landReceipt=issueIdentityReservation(structuralState,staged,context,landRequests);
 for(const row of landReceipt.allocations)maps.get(row.type).set(byKey.get(row.key).prior,row.id);
 for(const row of city.properties){
  field(row,'id','property');field(row,'blockId','block');field(row,'frontageRoadId','road');
  list(row,'plotIds','plot');list(row,'buildingIds','building');
  // Generator frontage frames retain the entire originating graph node
  // (src/generators/buildings.js: origin: edge.a). Preserve coordinates
  // and metadata, replacing only its known typed identity reference.
  if(row.frame?.origin&&Object.hasOwn(row.frame.origin,'id'))field(row.frame.origin,'id','node');
 }
 for(const row of city.plots){
  field(row,'id','plot');field(row,'blockId','block');field(row,'propertyId','property');field(row,'frontageRoadId','road');
 }
 for(const row of city.buildings){
  field(row,'id','building');field(row,'blockId','block');field(row,'propertyId','property');
  field(row,'frontageRoadId','road');list(row,'plotIds','plot');
 }
 for(const row of city.districts)list(row,'blockIds','block');
 const provisional=new Set(newIds.map(r=>r.prior));
 for(const row of city.openSpaces){
  const old=row.blockId,mapped=mapId('block',old);
  if(mapped!==old){
   aresCommitNeed(row.id==='OPEN-'+old,'Unsupported ARES open-space identity.');
   provisional.add(row.id);row.id='OPEN-'+mapped;row.blockId=mapped;
  }
 }
 const newPlots=new Map(city.plots.map(r=>[r.id,r]));
 for(const [row,classification] of propertyClasses){
  const plots=row.plotIds.map(id=>newPlots.get(id));
  if(classification==='generated'&&classifyRoadProvenance(row,plots)!=='generated')stampRoadGenerated(row,plots);
  aresCommitNeed(classifyRoadProvenance(row,plots)===classification,'ARES property provenance changed on allocation.');
 }
 for(const [row,classification] of buildingClasses){
  if(classification==='generated'&&classifyRoadProvenance(row)!=='generated')stampRoadGenerated(row);
  aresCommitNeed(classifyRoadProvenance(row)===classification,'ARES building provenance changed on allocation.');
 }
 aresCommitNoProvisional(city,provisional);
 const nextState=verifyIdentityAdditions(structuralState,staged,context,landRequests,landReceipt,city);
 // No counters from the research result are imported. A second independent
 // replay before Apply must derive this exact same host-side plan.
 const candidate=copyJson({...original,options:{...original.options,boundary:city.survey.boundary},
  city,identityAllocation:nextState});
 validateStoredProject(candidate);
 const identityMap=newIds.map(r=>({...r,id:mapId(r.type,r.prior)}));
 aresCommitNeed(identityMap.every(r=>r.id!==r.prior),'ARES research namespace conflicts with host allocation.');
 return riFreeze({candidate,structuralRequests,structuralReceipt,landRequests,landReceipt,identityMap,
  boundaryChanged:!riEqual(original.options.boundary,candidate.options.boundary)});
}

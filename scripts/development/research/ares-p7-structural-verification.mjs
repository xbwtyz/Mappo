import {utf8Size} from '../../../src/data/project-format.js';
// Independent detached verification of the composed structural project.
// Not SRE delta v2, not a live transaction or an authorization receipt.
import {digestAresTraversalSync as hash} from './ares-p7-operation-digest-sync.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {verifyIdentityAdditions} from '../../../src/core/identity-verification.js';
import {classifyRoad,iterateRoadGraph} from '../../../src/core/road-graph.js';
import {terminalRoadIds} from '../../../src/core/road-terminal-corridors.js';
import {terminalFrontageGeometry,segmentInFace} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {urbanPhysicalEdges,urbanParcelClear,urbanRouteClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {observeP6SameFrontageAccess} from './ares-p6-same-frontage-access.mjs';
import {iterateRoadFaces} from '../../../src/core/road-faces.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {verifyLareRigidGeometry} from '../../../src/core/reconciliation-buildings.js';
import {classifyRoadProvenance} from '../../../src/core/road-provenance.js';
import {iterateJsonTreeValidation,iterateStoredProjectValidation} from '../../../src/data/project-validation.js';
import {iterateStoredProjectValidation as iterateRetainedTerminalStorage,retainedTerminalFrontageMatches} from './ares-p7-retained-terminal-storage.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {fixedOutlineSegment} from './ares-p7-operation-fixed-boundary.mjs';
import {equalP6BlockRecord as equal} from './ares-p6-block-record-plan.mjs';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {verifyP7RegionalRegeneration} from './ares-p7-regional-regeneration.mjs';
import {expandP7DemolitionRegion} from './ares-p7-dependent-retirement.mjs';
import {verifyGeneratedBlockMetadata} from './ares-p7-structural-blocks.mjs';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const collections=['nodes','roads','blocks','properties','plots','buildings','districts','openSpaces'];
const refuse=reason=>({status:'structural-verification-refused',reason,authority:'none',landVerified:false,certificate:null});
function index(rows,b){const out=new Map();for(const r of rows){b.spend();if(typeof r.id!=='string'||out.has(r.id))throw Error('Invalid verification inventory');out.set(r.id,r);}return out;}
function without(record,keys){return Object.fromEntries(Object.entries(record).filter(([k])=>!keys.includes(k)));}
function sameIds(a,z,b){b.spend(Math.max(1,a.length+z.length));const s=new Set(a);return s.size===a.length&&z.length===s.size&&new Set(z).size===z.length&&z.every(id=>s.has(id));}
function run(it,b){try{for(let s=it.next();;s=it.next()){b.spend();if(s.done)return s.value;}}finally{it.return();}}
function graph(city,b){
 const it=iterateRoadGraph(city);let charged=0;
 try{for(let s=it.next();;s=it.next()){
  if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
  const n=s.value.stage==='road-graph-intersections'?64:1;b.spend(n);charged+=n;
 }}finally{it.return();}
}
function cycle(ids,b){b.spend(Math.max(1,ids.length));if(ids.length<3||new Set(ids).size!==ids.length)return null;let i=0;for(let j=1;j<ids.length;j++)if(ids[j]<ids[i])i=j;return JSON.stringify([...ids.slice(i),...ids.slice(0,i)]);}
// The existing full storage validator and independent face census run on the
// actual detached project, never an unverified partial city or virtual graph.
// Recompute frontage and access from the actual final stored geometry, and
// compare each retained owner to its original identity. No proposed repairs
// are accepted here; the actual route must already be valid.
export function verifyP7RetainedTerminalFrontage(source,candidate,b){
 const city=candidate.city,old=source.city;
 b.spend(Math.max(1,8*(city.roads.length+city.nodes.length)));
 const terminals=terminalRoadIds(city.roads);
 if(!terminals.size)return true;
 const {nodes,roads,edges}=urbanPhysicalEdges(city,new Set(),b);
 const oldRoads=index(old.roads,b),oldProps=index(old.properties,b),oldPlots=index(old.plots,b),oldBuildings=index(old.buildings,b);
 const plots=index(city.plots,b),buildings=index(city.buildings,b);
 const faces=[],owners=new Map(),rows=[],selected=[];
 for(const block of city.blocks){
  b.spend(Math.max(1,block.vertices.length));
  faces.push({kind:'block',key:block.id,polygon:block.vertices.map(id=>nodes.get(id)),roadIds:[]});
 }
 const byFace=new Map(faces.map(f=>[f.key,f]));
 for(const p of city.properties){
  b.spend();if(!terminals.has(p.frontageRoadId))continue;
  const road=roads.get(p.frontageRoadId),prior=oldProps.get(p.id),face=byFace.get(p.blockId);
  if(!face||!retainedTerminalFrontageMatches(p,prior,road,oldRoads.get(road?.id))||
     !terminalFrontageGeometry(p,road,nodes.get(road.a),nodes.get(road.b),face,b).valid||
     !urbanParcelClear(p.boundary,edges,b))return false;
  for(const [ids,current,original] of [[p.plotIds,plots,oldPlots],[p.buildingIds,buildings,oldBuildings]])for(const id of ids){
   b.spend();const q=current.get(id),r=original.get(id);
   if(!q||!r||q.propertyId!==p.id||r.propertyId!==p.id||q.frontageRoadId!==p.frontageRoadId||
      !retainedTerminalFrontageMatches(q,r,road,oldRoads.get(road.id)))return false;
  }
  owners.set(p.id,{key:face.key,roadId:road.id});
  rows.push({id:p.id,options:[{key:face.key,boundary:p.boundary,frontageRoadId:road.id,authority:'none'}]});
  selected.push({id:p.id,key:face.key,index:0});
 }
 if(!selected.length)return true;
 const access=observeP6SameFrontageAccess(city,{valid:true,faces,graph:{nodesById:nodes,roadsById:roads}},
  {status:'parcel-reshape-observed',authority:'none',rows},{status:'cooperative-parcels-observed',authority:'none',selected,unresolved:[]},b,{terminalOwners:owners});
 if(access.status!=='same-frontage-access-observed')return false;
 const actualProps=index(city.properties,b);const expected=selected.reduce((n,s)=>{b.spend();return n+actualProps.get(s.id).buildingIds.length;},0);
 if(access.rows.length!==expected)return false;
 for(const r of access.rows){
  b.spend();const q=buildings.get(r.id),f=byFace.get(owners.get(r.propertyId)?.key);
  if(!q||!f||r.classification!=='retained'||!equal(r.route?.accessPath,q.accessPath,b)||!urbanRouteClear(r.route,edges,b)||
    !q.accessPath.every((p,i,path)=>i===0||segmentInFace(path[i-1],p,f.polygon,b)))return false;
 }
 return true;
}
export function verifyP7StoredStructuralProject(project,b,{retainedTerminalSource=null}={}){
 try{
  const text=aresReplayJson(project,b);b.spend(Math.max(1,Math.ceil(utf8Size(text)/64)));
  const detached=JSON.parse(text);
  for(const _ of iterateJsonTreeValidation(detached))b.spend(256);
  b.spend();
  if(retainedTerminalSource&&!verifyP7RetainedTerminalFrontage(retainedTerminalSource,detached,b))return refuse('retained-terminal-frontage-proof');
  run(retainedTerminalSource?iterateRetainedTerminalStorage(detached,{retainedTerminalSource}):iterateStoredProjectValidation(detached),b);
  const g=graph(detached.city,b);
  if(!g.valid||g.components.length!==1)return refuse('stored-road-graph');
  const f=run(iterateRoadFaces(g,detached.city),b);
  if(!f.valid)return refuse('stored-face-census');
  const stored=new Map();
  for(const row of detached.city.blocks){const key=cycle(row.vertices,b);if(!key||stored.has(key))return refuse('stored-block-cycle');stored.set(key,row);}
  const actual=f.faces.filter(r=>r.kind==='block');
  if(actual.length!==stored.size||actual.some(r=>{b.spend();const row=stored.get(cycle(r.vertices,b));return !row||Math.abs(row.area-r.area)>.02;}))return refuse('stored-block-census');
  return {status:'stored-structural-project-verified',authority:'none',landVerified:false,fingerprint:hash(detached,b)};
 }catch(e){
  if(e instanceof LareBudgetExceeded)throw e;
  return refuse('stored-project:'+e.message);
 }
}
// Block/district membership is verified separately against the resolved
// physical face. Remove only those approved metadata differences from
// the rigid geometry comparison; the original and actual candidate
// still undergo the original provenance and protection checks.
export function verifyP7ReassignedRigidGeometry(before,after,b,{redistrict=false}={}){
 return verifyLareRigidGeometry(before,{...after,blockId:before.blockId,...(redistrict?{districtId:before.districtId}:{})},b);
}
export function verifyP7StructuralCity(project,operation,transport,blocks,land,assembly,plans,b,{retainedTerminalFrontage=false,regionalRegeneration=false,expandedRegionalClearance=false}={}){
 if(assembly?.status!=='structural-city-assembled'||!assembly.candidate||transport?.status!=='structural-transport-prepared'||blocks?.status!=='blocks-reconstructed'||land?.status!=='land-reassigned')return refuse('incomplete-structural-assembly');
 if(land.regeneration&&!regionalRegeneration)return refuse('regional-regeneration-not-authorized');
 const candidate=assembly.candidate,old=project.city,next=candidate.city;
 const redistrict=blocks.generatedRedistricting===true;
 if(redistrict&&!verifyGeneratedBlockMetadata(project,next,b))return refuse('independent-generated-classification-mismatch');
 if(project.schemaVersion!==11||operation.projectId!==(project.id??old.id)||operation.family!=='road'||operation.operation!=='translate-road-group'||operation.permissions?.uniformScaling||operation.permissions?.regeneration||operation.permissions?.alternativeFrontage)return refuse('structural-intent');
 if(!equal(without(project,['city','identityAllocation','options']),without(candidate,['city','identityAllocation','options']),b)||!equal(without(project.options,['boundary']),without(candidate.options,['boundary']),b)||!equal(project.options.boundary,old.survey.boundary,b)||!equal(candidate.options.boundary,next.survey.boundary,b)||!equal(without(old,[...collections,'survey']),without(next,[...collections,'survey']),b)||!equal(without(old.survey,['boundary']),without(next.survey,['boundary']),b))return refuse('protected-context-change');
 for(const [k,v] of Object.entries({nodes:transport.nodes,roads:transport.roads,survey:transport.survey,blocks:blocks.blocks,properties:land.properties,plots:land.plots,buildings:land.buildings})){
  if(!equal(next[k],v,b))return refuse('structural-component-mismatch:'+k);
 }
 const staged={...old,nodes:transport.nodes,roads:transport.roads};
 for(const city of [old,staged,next])for(const rows of Object.values(city)){b.spend();if(Array.isArray(rows)&&rows.length)b.spend(8*rows.length);}
 const a=verifyIdentityAdditions(project.identityAllocation,old,transport.binding,transport.requests,transport.receipt,staged,{structural:true});
 const z=verifyIdentityAdditions(a,staged,transport.binding,blocks.requests,blocks.receipt,{...staged,blocks:next.blocks},{structural:true});
 if(transport.binding.projectId!==operation.projectId||transport.binding.revision!==operation.revision||(!land.regeneration&&!equal(z,candidate.identityAllocation,b))||!equal(a,transport.identityAllocation,b))return refuse('structural-allocation-mismatch');
 const before=new Map(),after=new Map(),retired=[],added=[],modified=[];
 for(const c of collections){
  const o=index(old[c],b),n=index(next[c],b);before.set(c,o);after.set(c,n);
  for(const [id,r] of o){b.spend();if(!n.has(id))retired.push({collection:c,id});else if(!equal(r,n.get(id),b))modified.push({collection:c,id});}
  for(const id of n.keys()){b.spend();if(!o.has(id))added.push({collection:c,id});}
 }
 const expectedRetirement=new Map(['nodes','roads','blocks','properties','plots','buildings'].map(c=>[c,new Set()]));
 for(const [c,ids] of Object.entries(assembly.retired)){
  const set=expectedRetirement.get(c);if(!set||!Array.isArray(ids))return refuse('retirement-ledger-scope');
  for(const id of ids){b.spend();if(set.has(id))return refuse('retirement-ledger-duplicate');set.add(id);}
 }
 for(const [c,ids] of expectedRetirement)if(!sameIds(retired.filter(r=>r.collection===c).map(r=>r.id),[...ids],b))return refuse('retirement-ledger-mismatch');
 if(!sameIds([...expectedRetirement.get('nodes')],transport.retired.nodes,b)||!sameIds([...expectedRetirement.get('roads')],transport.retired.roads,b)||!sameIds([...expectedRetirement.get('blocks')],blocks.retired,b))return refuse('structural-retirement-mismatch');
 const landRetired=new Map(['properties','plots','buildings'].map(c=>[c,[]]));
 for(const p of plans){
  b.spend();if(p.status==='nothing-to-retire')continue;
  if(p.status!=='retirement-verified-on-source'||p.blocked?.length)return refuse('unverified-retirement-plan');
  // Independently derive each optional regional owner's original boundary
  // adjacency from the final retired road ledger, rather than trusting its label.
  if(p.regionalClearance===true){
   const removedEdges=new Set(),edge=(a,z)=>JSON.stringify([a,z].sort(cmp));
   for(const id of transport.retired.roads){b.spend();const road=before.get('roads').get(id);if(!road||after.get('roads').has(id)||classifyRoad(road).reasons.some(x=>x!=='boundary'))return refuse('regional-road-retirement-mismatch');removedEdges.add(edge(road.a,road.b));}
   const region=new Set();
   for(const block of before.get('blocks').values()){b.spend(Math.max(1,block.vertices.length));if(block.vertices.some((id,i)=>removedEdges.has(edge(id,block.vertices[(i+1)%block.vertices.length]))))region.add(block.id);}
   // Derive expansion from the actual candidate junctions and independently
   // established seed, not a list supplied by the retirement planner.
   if(p.expandedRegionalClearance===true&&(!expandedRegionalClearance||!sameIds(p.seedRegionalBlocks??[],[...region],b)))return refuse('expanded-regional-clearance-not-authorized');
   const scope=p.expandedRegionalClearance===true?expandP7DemolitionRegion(old,next,region,b):region;
   if(!sameIds(p.regionalBlocks??[],[...scope],b))return refuse('regional-block-census-mismatch');
   for(const g of p.groups??[]){b.spend();const owner=before.get('properties').get(g.propertyId);if(!owner||!scope.has(owner.blockId)||g.regionalBlockId!==owner.blockId)return refuse('regional-owner-outside-cleared-block');}
   if(!sameIds((p.groups??[]).map(g=>g.propertyId),p.retired.filter(r=>r.collection==='properties').map(r=>r.id),b))return refuse('regional-owner-census-mismatch');
  }
  for(const r of p.retired){b.spend();if(!landRetired.has(r.collection))return refuse('retirement-plan-scope');landRetired.get(r.collection).push(r.id);}
 }
 for(const [c,ids] of landRetired)if(!sameIds(ids,[...expectedRetirement.get(c)],b))return refuse('retirement-plan-mismatch');
 if(land.regeneration){const diagnostic={};if(!verifyP7RegionalRegeneration(project,transport,blocks,land,candidate,plans,z,b,diagnostic))return {...refuse('independent-regeneration-proof'),detail:diagnostic.reason};}
 if(added.some(r=>!['nodes','roads','blocks','openSpaces',...(land.regeneration?['properties','plots','buildings']:[])].includes(r.collection))||retired.some(r=>r.collection==='districts'))return refuse('unapproved-membership-change');
 const selected=new Set(operation.editedRefs.map(r=>r.id)),moved=new Set(),protectedNodes=new Set(old.plaza.vertices);
 for(const [id,r] of before.get('roads')){
  b.spend();const n=after.get('roads').get(id),hard=classifyRoad(r).reasons.some(x=>x!=='boundary');
  if(selected.has(id)){moved.add(r.a);moved.add(r.b);if(!n||!equal(r,n,b))return refuse('selected-road-change');}
  if(hard){protectedNodes.add(r.a);protectedNodes.add(r.b);if(!n||!equal(r,n,b))return refuse('protected-road-change');}
  if(n&&!equal(r,n,b)&&(!r.boundary||!equal(without(r,['boundary']),n,b)))return refuse('surviving-road-change');
 }
 for(const id of selected)if(!before.get('roads').has(id))return refuse('unknown-selected-road');
 if(!selected.size)return refuse('empty-selected-road-group');
 const {x,y}=operation.geometry.offset;
 for(const [id,r] of before.get('nodes')){
  b.spend();const n=after.get('nodes').get(id);
  if(!n){if(moved.has(id)||protectedNodes.has(id))return refuse('protected-junction-retirement');continue;}
  const expected=moved.has(id)?{...r,x:x===0?r.x:r.x+x,y:y===0?r.y:r.y+y}:r;
  if(moved.has(id)&&protectedNodes.has(id)||!equal(n,expected,b))return refuse('exact-movement-mismatch');
 }
 const outline=old.survey.boundary;
 for(let i=0;i<outline.length;i++)if(!fixedOutlineSegment(outline[i],outline[(i+1)%outline.length],next.survey.boundary,b))return refuse('original-boundary-loss');
 // Independently compare the original generated groups with the final
 // project, including ownership, provenance and no-scale rigid geometry.
 for(const p of before.get('properties').values()){
  b.spend();const own=p.plotIds.map(id=>before.get('plots').get(id)),members=p.buildingIds.map(id=>before.get('buildings').get(id));
  if(own.some(q=>!q)||members.some(q=>!q))return refuse('invalid-original-ownership');
  const policy=classifyLareProperty(p,own),q=after.get('properties').get(p.id);
  const dependent=!!p.buildingCompounds?.length||members.some(h=>h.geometry?.courtyardAccess);
  if(!q){
   if(policy.mode!=='adaptive'||policy.provenance!=='generated'||dependent||own.some(r=>after.get('plots').has(r.id))||members.some(r=>after.get('buildings').has(r.id)||classifyLareBuilding(r,policy,false).mode!=='rigid'))return refuse('protected-land-retirement');
   continue;
  }
  const allowedProperty=['blockId','boundary','frontage','area','frame','local','roadProvenance',...(redistrict?['districtId']:[])];
  if(!equal(without(p,allowedProperty),without(q,allowedProperty),b))return refuse('property-metadata-change');
  const qs=q.plotIds.map(id=>after.get('plots').get(id));if(qs.some(r=>!r))return refuse('missing-surviving-plot');
  const changed=!equal(p,q,b)||own.some((r,i)=>!equal(r,qs[i],b));
  if(changed&&(policy.mode!=='adaptive'||policy.provenance!=='generated'||dependent||classifyRoadProvenance(q,qs)!=='generated'))return refuse('protected-property-change');
  for(let i=0;i<own.length;i++){
   b.spend();if(qs[i].blockId!==q.blockId||!equal(without(own[i],['blockId','boundary']),without(qs[i],['blockId','boundary']),b))return refuse('plot-metadata-change');
  }
  for(const h of members){
   b.spend();const n=after.get('buildings').get(h.id);
   if(!n||n.blockId!==q.blockId)return refuse('missing-surviving-building');
   if(redistrict&&(q.districtId!==after.get('blocks').get(q.blockId)?.districtId||n.districtId!==q.districtId))return refuse('generated-district-membership-mismatch');
   if(!equal(h,n,b)&&(classifyLareBuilding(h,policy,dependent).mode!=='rigid'||classifyRoadProvenance(n)!=='generated'||!verifyP7ReassignedRigidGeometry(h,n,b,{redistrict})))return refuse('protected-or-nonrigid-building-change');
  }
 }
 for(const [id,d] of before.get('districts'))if(!after.get('districts').has(id)||!equal(without(d,['blockIds']),without(after.get('districts').get(id),['blockIds']),b))return refuse('district-metadata-change');
 const checked=verifyP7StoredStructuralProject(candidate,b,{retainedTerminalSource:retainedTerminalFrontage?project:null});
 if(checked.status!=='stored-structural-project-verified')return checked;
 return riFreeze({status:'verified-detached-structural-city',authority:'none',landVerified:true,certificate:{version:1,kind:'detached-structural-project',sourceFingerprint:hash(project,b),operationFingerprint:hash(operation,b),candidateFingerprint:checked.fingerprint,modified,retired,added},counts:{modified:modified.length,retired:retired.length,added:added.length}});
}

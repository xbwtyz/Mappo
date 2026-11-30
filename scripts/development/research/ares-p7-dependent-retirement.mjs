// Detached dependent retirement after independently verified road demolition.
// No authority to retire a surviving road, change frontage, or publish a city.
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {sreReducedRetirementBase} from '../../../src/core/spatial-recovery-road-adapter.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const collections=['properties','plots','buildings'];
function index(rows,b){const m=new Map();for(const r of rows){b.spend();if(m.has(r.id))throw Error('Duplicate retirement inventory');m.set(r.id,r);}return m;}
// Regional clearance is tied to original block edges actually removed by the
// already verified physical graph. No arbitrary property or block IDs are inputs.
export function regionalDemolitionBlocks(city,physical,removedRoadIds,b){
 const surviving=new Set(physical.roads.map(r=>r.id)),removed=new Set(removedRoadIds),edges=new Set();
 b.spend(Math.max(1,surviving.size+removed.size));
 const edge=(a,z)=>JSON.stringify([a,z].sort(cmp));
 for(const r of city.roads){b.spend();if(removed.has(r.id)&&!surviving.has(r.id)&&!classifyRoad(r).reasons.some(x=>x!=='boundary'))edges.add(edge(r.a,r.b));}
 const region=new Set();
 for(const block of city.blocks){b.spend(Math.max(1,block.vertices.length));if(block.vertices.some((id,i)=>edges.has(edge(id,block.vertices[(i+1)%block.vertices.length]))))region.add(block.id);}
 return region;
}
// D-05: expand by at most one source block adjacency hop, and only to
// neighbours whose original junction actually moved or was removed in the
// physical candidate. No caller-provided target identities or recursive flood.
export function expandP7DemolitionRegion(city,physical,seed,b){
 const region=new Set(seed);
 if(!seed.size||seed.size>12)return region;
 const oldNodes=index(city.nodes,b),newNodes=index(physical.nodes,b);
 const edge=(a,z)=>JSON.stringify([a,z].sort(cmp));
 const boundaryEdges=new Set();
 for(const block of city.blocks){
  b.spend();
  if(!seed.has(block.id))continue;
  for(let i=0;i<block.vertices.length;i++){b.spend();boundaryEdges.add(edge(block.vertices[i],block.vertices[(i+1)%block.vertices.length]));}
 }
 const additions=[];
 for(const block of city.blocks){
  b.spend();if(seed.has(block.id))continue;
  let adjacent=false,changed=false;
  for(let i=0;i<block.vertices.length;i++){
   b.spend();const id=block.vertices[i],old=oldNodes.get(id),next=newNodes.get(id);
   if(!old)throw Error('Unknown source block junction');
   if(!next||old.x!==next.x||old.y!==next.y)changed=true;
   if(boundaryEdges.has(edge(id,block.vertices[(i+1)%block.vertices.length])))adjacent=true;
  }
  if(adjacent&&changed)additions.push(block.id);
 }
 // Decline the expansion altogether rather than select arbitrary IDs.
 if(additions.length<=4&&region.size+additions.length<=16)for(const id of additions){b.spend();region.add(id);}
 return region;
}
// The source project must be the unmodified internally generated project.
// The removal set comes from the already fingerprint-verified road arm.
export function planDependentRetirement(project,physical,removedRoadIds,b,{approved=false,adaptationDemolition=false,adaptationFailures=[],regionalClearance=false,expandedRegionalClearance=false}={}){
 const empty={authority:'none',groups:[],blocked:[],missingOwners:0};
 if(!approved)return {...empty,status:'permission-refused'};
 const city=project.city,oldRoads=index(city.roads,b),roads=index(physical.roads,b),removed=new Set(removedRoadIds);
 const props=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b);
 const groups=new Map(),members=new Map(),blocked=new Map(),held=new Map(),optional=new Set();let missingOwners=0;
 if(expandedRegionalClearance&&!regionalClearance)throw Error('Expanded clearance requires regional clearance');
 const seed=regionalClearance?regionalDemolitionBlocks(city,physical,removedRoadIds,b):new Set();
 const region=expandedRegionalClearance?expandP7DemolitionRegion(city,physical,seed,b):seed;
 const holdGroup=(id,reason,roadIds)=>{(optional.has(id)?held:blocked).set(id,{id,reason,roadIds});};
 const failureReasons=new Set(['property-face-or-frontage','property-road-clearance','incomplete-selected-access','incomplete-baseline-terminal-access','whole-inventory-route','terminal-route-outside-face']);
 const failed=new Map();
 if(adaptationDemolition===true)for(const row of adaptationFailures){b.spend();if(!props.has(row.id)||!failureReasons.has(row.reason))throw Error('Invalid adaptation retirement evidence');if(!failed.has(row.id))failed.set(row.id,[]);failed.get(row.id).push(row.reason);}
 for(const p of props.values()){
  b.spend();
  const own=p.plotIds.map(id=>plots.get(id)),houses=p.buildingIds.map(id=>buildings.get(id));
  b.spend(Math.max(1,own.length+houses.length));
  if(own.some(q=>!q||q.propertyId!==p.id)||houses.some(q=>!q||q.propertyId!==p.id))throw Error('Invalid retirement ownership');
  const missing=[...new Set([p,...own,...houses].map(q=>q.frontageRoadId).filter(id=>!roads.has(id)))].sort(cmp);
  const failures=failed.get(p.id)??[];
  const regionalOnly=!missing.length&&!failures.length&&region.has(p.blockId);
  if(!missing.length&&!failures.length&&!regionalOnly)continue;
  if(regionalOnly)optional.add(p.id);
  if(missing.length)missingOwners++;
  const hold=reason=>holdGroup(p.id,reason,missing);
  // Only road IDs already removed by the verified original road strategy;
  // never treat a virtual seam, projected road, or unknown ID as a demolition.
  if(missing.some(id=>!removed.has(id)||!oldRoads.has(id)||classifyRoad(oldRoads.get(id)).reasons.some(x=>x!=='boundary'))){hold('unverified-road-retirement');continue;}
  const policy=classifyLareProperty(p,own);
  if(policy.mode!=='adaptive'||policy.provenance!=='generated'||p.buildingCompounds?.length){hold('protected-property');continue;}
  if(houses.some(q=>{b.spend();return classifyLareBuilding(q,policy,!!q.geometry?.courtyardAccess).mode!=='rigid'||!Number.isFinite(q.area)||q.area<=0;})){hold('protected-building');continue;}
  if(!Number.isFinite(p.area)||p.area<=0){hold('invalid-property-area');continue;}
  if(new Set(p.plotIds).size!==own.length||new Set(p.buildingIds).size!==houses.length)throw Error('Duplicate retirement membership');
  const refs=[{collection:'properties',id:p.id},...own.map(q=>({collection:'plots',id:q.id})),...houses.map(q=>({collection:'buildings',id:q.id}))];
  const group={propertyId:p.id,refs,roadIds:missing,...(failures.length?{adaptationFailures:[...new Set(failures)]}:{}),...(regionalOnly?{regionalBlockId:p.blockId}:{}),area:p.area,buildingArea:houses.reduce((n,q)=>n+q.area,0)};
  groups.set(p.id,group);
  for(const r of refs){b.spend();if(members.has(r.id))throw Error('Overlapping retirement memberships');members.set(r.id,{...r,group:p.id});}
 }
 // Same exact internal ownership exemptions as LARE's retirement scan.
 // Every other exact ID reference, including opaque keys, blocks retirement.
 const inspect=(id,owner,field,isKey)=>{
  const member=members.get(id);if(!member)return;
  b.spend();const own=owner&&members.get(owner.id),same=own?.group===member.group&&own?.collection===owner.collection;
  const internal=!isKey&&same&&((field==='id'&&owner.id===id&&owner.collection===member.collection)||
   (owner.collection==='properties'&&((field==='plotIds'&&member.collection==='plots')||(field==='buildingIds'&&member.collection==='buildings')))||
   (['plots','buildings'].includes(owner.collection)&&field==='propertyId'&&member.collection==='properties')||
   (owner.collection==='buildings'&&field==='plotIds'&&member.collection==='plots'));
  if(!internal)holdGroup(member.group,'external-or-opaque-reference',groups.get(member.group).roadIds);
 };
 const walk=(root,owner=null)=>{
  const stack=[{value:root,field:null}];
  while(stack.length){const {value,field}=stack.pop();b.spend();
   if(typeof value==='string'){inspect(value,owner,field,false);continue;}
   if(!value||typeof value!=='object')continue;
   for(const [key,child] of Object.entries(value)){b.spend();inspect(key,owner,null,true);stack.push({value:child,field:Array.isArray(value)?field:value===root?key:null});}
  }
 };
 if(members.size)for(const [key,value] of Object.entries(project)){
  b.spend();inspect(key,null,null,true);
  if(key!=='city'){walk(value);continue;}
  for(const [collection,records] of Object.entries(value)){
   b.spend();inspect(collection,null,null,true);
   if(Array.isArray(records))for(const record of records)walk(record,{collection,id:record?.id});else walk(records);
  }
 }
 // Catch unlisted members even if their owner field is malformed.
 for(const c of ['plots','buildings'])for(const q of city[c]){
  b.spend();const group=groups.get(q.propertyId);
  if(group&&!members.has(q.id))holdGroup(group.propertyId,'incomplete-group',group.roadIds);
 }
 const eligible=[...groups.values()].filter(g=>!blocked.has(g.propertyId)&&!held.has(g.propertyId)).sort((a,z)=>cmp(a.propertyId,z.propertyId));
 return {status:blocked.size?'protected-dependents-held':eligible.length?'retirement-planned':'nothing-to-retire',authority:'none',groups:eligible,blocked:[...blocked.values()].sort((a,z)=>cmp(a.id,z.id)),missingOwners,...(adaptationDemolition?{failedOwners:failed.size}:{}),...(regionalClearance?{regionalClearance:true,...(expandedRegionalClearance?{expandedRegionalClearance:true,seedRegionalBlocks:[...seed].sort(cmp)}:{}),regionalBlocks:[...region].sort(cmp),held:[...held.values()].sort((a,z)=>cmp(a.id,z.id))}:{})};
}
export function prepareDependentRetirement(project,physical,removedRoadIds,b,options){
 const plan=planDependentRetirement(project,physical,removedRoadIds,b,options);
 if(plan.status!=='retirement-planned')return {plan,city:plan.status==='nothing-to-retire'?project.city:null};
 const refs=plan.groups.flatMap(g=>g.refs),expected=new Map(collections.map(c=>[c,new Set(refs.filter(r=>r.collection===c).map(r=>r.id))]));
 // Reuse the existing complete-group reduction and independent stored-source
 // validation. This validates the reduced original, NOT the changed road city.
 const reduced=sreReducedRetirementBase(project,refs,{buildingRefs:[],propertyGroups:plan.groups},b);
 for(const c of collections){
  const survivors=project.city[c].filter(r=>{b.spend();return !expected.get(c).has(r.id);});
  if(JSON.stringify(survivors)!==JSON.stringify(reduced.city[c]))throw Error('Retirement altered a surviving record');
  aresReplayJson(survivors,b);
 }
 for(const [key,value] of Object.entries(project.city)){
  if(collections.includes(key))continue;
  b.spend();if(JSON.stringify(value)!==JSON.stringify(reduced.city[key]))throw Error('Retirement altered non-land inventory');
  aresReplayJson(value,b);
 }
 return {city:reduced.city,plan:{...plan,status:'retirement-verified-on-source',retired:refs,releasedParcelArea:plan.groups.reduce((n,g)=>n+g.area,0),demolishedBuildingArea:plan.groups.reduce((n,g)=>n+g.buildingArea,0)}};
}

// Continue only from actual, newly observed adaptation failures on the
// immediately preceding reduced source. Plans stay tentative until a full
// detached land witness exists; the outer structural verifier must still pass.
// The caller supplies the existing adaptation portfolio, not a new solver.
export function retryDependentAdaptation(project,physical,removedRoadIds,b,initialReport,adapt){
 const rounds=[],plans=[],retired=new Set();
 let current=project.city,report=initialReport;
 const finish=(status,reason=null,target=null)=>({status,reason,rounds,plans:status==='complete-detached-land-witness'?plans:[],target:status==='complete-detached-land-witness'?target:null,finalStatus:report?.status??null,finalLandStatus:report?.completeCandidate?.status??null,finalLandReason:report?.completeCandidate?.reason??report?.reason??null});
 try{
  for(;;){
   const w=report?.completeCandidate;
   if(report?.status==='budget-refused'||w?.status==='budget-refused'||w?.routeComposition?.status==='budget-refused')return finish('budget-refused',w?.routeComposition?.reason??w?.reason??report.reason);
   if(!b.snapshot().remainingWork||!b.snapshot().remainingExpansions)return finish('budget-refused',!b.snapshot().remainingWork?'work':'stateExpansions');
   if(report?.status!=='local-witnesses-observed'||!['land-refused','assembly-refused'].includes(w?.status)||!w.adaptationFailures?.length)return finish('retry-refused','no-new-adaptation-failure');
   // Only the existing failure whitelist is accepted by prepareDependentRetirement.
   // A stale or duplicate owner may never trigger another retirement.
   const owners=new Set(current.properties.map(p=>p.id));b.spend(Math.max(1,owners.size));
   if(w.adaptationFailures.some(f=>!owners.has(f.id)||retired.has(f.id)))return finish('retry-refused','stale-adaptation-failure');
   const round={index:rounds.length+1,initialReason:w.reason,failures:w.adaptationFailures,plan:null,result:null,stats:null};
   rounds.push(round);
   try{
    const reduction=prepareDependentRetirement({...project,city:current},physical,removedRoadIds,b,{approved:true,adaptationDemolition:true,adaptationFailures:w.adaptationFailures});
    round.plan=reduction.plan;
    if(reduction.plan.status!=='retirement-verified-on-source')return finish(reduction.plan.status,reduction.plan.status);
    if(!reduction.city||!reduction.plan.groups.length||reduction.city.properties.length!==current.properties.length-reduction.plan.groups.length||reduction.plan.groups.some(g=>retired.has(g.propertyId)||!owners.has(g.propertyId)||!w.adaptationFailures.some(f=>f.id===g.propertyId)))throw Error('Non-progressing adaptation retirement');
    for(const g of reduction.plan.groups){b.spend();retired.add(g.propertyId);}
    plans.push(reduction.plan);current=reduction.city;
    const target={};adapt(current,target,true);report=target.combinedFrontage;
    const next=report?.completeCandidate;
    round.result={status:report?.status??null,landStatus:next?.status??null,reason:next?.reason??report?.reason??null,routeComposition:next?.routeComposition?.status??null};
    if(next?.status==='complete-detached-land-witness'&&report.status==='local-witnesses-observed')return finish('complete-detached-land-witness',null,target);
   }finally{round.stats=b.snapshot();}
  }
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

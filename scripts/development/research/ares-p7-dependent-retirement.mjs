// Detached dependent retirement after independently verified road demolition.
// No authority to retire a surviving road, change frontage, or publish a city.
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {sreReducedRetirementBase} from '../../../src/core/spatial-recovery-road-adapter.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {classifyRoad} from '../../../src/core/road-graph.js';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const collections=['properties','plots','buildings'];
function index(rows,b){const m=new Map();for(const r of rows){b.spend();if(m.has(r.id))throw Error('Duplicate retirement inventory');m.set(r.id,r);}return m;}
// The source project must be the unmodified internally generated project.
// The removal set comes from the already fingerprint-verified road arm.
export function planDependentRetirement(project,physical,removedRoadIds,b,{approved=false,adaptationDemolition=false,adaptationFailures=[]}={}){
 const empty={authority:'none',groups:[],blocked:[],missingOwners:0};
 if(!approved)return {...empty,status:'permission-refused'};
 const city=project.city,oldRoads=index(city.roads,b),roads=index(physical.roads,b),removed=new Set(removedRoadIds);
 const props=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b);
 const groups=new Map(),members=new Map(),blocked=new Map();let missingOwners=0;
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
  if(!missing.length&&!failures.length)continue;
  if(missing.length)missingOwners++;
  const hold=reason=>blocked.set(p.id,{id:p.id,reason,roadIds:missing});
  // Only road IDs already removed by the verified original road strategy;
  // never treat a virtual seam, projected road, or unknown ID as a demolition.
  if(missing.some(id=>!removed.has(id)||!oldRoads.has(id)||classifyRoad(oldRoads.get(id)).reasons.some(x=>x!=='boundary'))){hold('unverified-road-retirement');continue;}
  const policy=classifyLareProperty(p,own);
  if(policy.mode!=='adaptive'||policy.provenance!=='generated'||p.buildingCompounds?.length){hold('protected-property');continue;}
  if(houses.some(q=>{b.spend();return classifyLareBuilding(q,policy,!!q.geometry?.courtyardAccess).mode!=='rigid'||!Number.isFinite(q.area)||q.area<=0;})){hold('protected-building');continue;}
  if(!Number.isFinite(p.area)||p.area<=0){hold('invalid-property-area');continue;}
  if(new Set(p.plotIds).size!==own.length||new Set(p.buildingIds).size!==houses.length)throw Error('Duplicate retirement membership');
  const refs=[{collection:'properties',id:p.id},...own.map(q=>({collection:'plots',id:q.id})),...houses.map(q=>({collection:'buildings',id:q.id}))];
  const group={propertyId:p.id,refs,roadIds:missing,...(failures.length?{adaptationFailures:[...new Set(failures)]}:{}),area:p.area,buildingArea:houses.reduce((n,q)=>n+q.area,0)};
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
  if(!internal)blocked.set(member.group,{id:member.group,reason:'external-or-opaque-reference',roadIds:groups.get(member.group).roadIds});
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
  if(group&&!members.has(q.id))blocked.set(group.propertyId,{id:group.propertyId,reason:'incomplete-group',roadIds:group.roadIds});
 }
 const eligible=[...groups.values()].filter(g=>!blocked.has(g.propertyId)).sort((a,z)=>cmp(a.propertyId,z.propertyId));
 return {status:blocked.size?'protected-dependents-held':eligible.length?'retirement-planned':'nothing-to-retire',authority:'none',groups:eligible,blocked:[...blocked.values()].sort((a,z)=>cmp(a.id,z.id)),missingOwners,...(adaptationDemolition?{failedOwners:failed.size}:{})};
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

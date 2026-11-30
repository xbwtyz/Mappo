// Detached composition of already verified structural and land witnesses.
// No additional demolition selection, regeneration, publication or acceptance.
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {equalP6BlockRecord as equal} from './ares-p6-block-record-plan.mjs';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const landCollections=['properties','plots','buildings'];
const refuse=reason=>({status:'structural-assembly-refused',reason,authority:'none',landVerified:false,candidate:null});
function index(rows,b){const m=new Map();for(const r of rows){b.spend();if(typeof r.id!=='string'||m.has(r.id))throw Error('Duplicate assembly identity');m.set(r.id,r);}return m;}
function sameIds(a,z,b){b.spend(Math.max(1,a.length+z.length));const s=new Set(a);return s.size===a.length&&z.length===s.size&&new Set(z).size===z.length&&z.every(id=>s.has(id));}
function containsRetired(value,ids,b){
 const stack=[value];while(stack.length){const v=stack.pop();b.spend();if(typeof v==='string'){if(ids.has(v))return true;continue;}
 if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){b.spend();if(ids.has(k))return true;stack.push(x);}
 }return false;
}
export function assembleP7StructuralCity(project,transport,blocks,land,retirementPlans,b){
 if(project.schemaVersion!==11||transport?.status!=='structural-transport-prepared'||blocks?.status!=='blocks-reconstructed'||land?.status!=='land-reassigned')return refuse('incomplete-structural-witness');
 const city=project.city,retired=new Map(landCollections.map(c=>[c,new Set()]));
 for(const plan of retirementPlans){
  b.spend();if(plan?.status==='nothing-to-retire')continue;
  if(plan?.status!=='retirement-verified-on-source'||plan.blocked?.length)return refuse('unverified-land-retirement');
  for(const r of plan.retired??[]){b.spend();const set=retired.get(r.collection);if(!set||set.has(r.id))return refuse('duplicate-or-invalid-land-retirement');set.add(r.id);}
 }
 const allRetired=new Set([...transport.retired.nodes,...transport.retired.roads,...blocks.retired]);
 for(const c of landCollections){
  const old=index(city[c],b),next=index(land[c],b),missing=[...old.keys()].filter(id=>!next.has(id));
  b.spend(Math.max(1,old.size+next.size));
  const added=[...next.keys()].filter(id=>!old.has(id));
  if(!sameIds(missing,[...retired.get(c)],b)||!sameIds(added,land.regeneration?.added?.[c]??[],b))return refuse('land-retirement-census-mismatch');
  for(const id of missing)allRetired.add(id);
 }
 const oldBlocks=index(city.blocks,b),nextBlocks=index(blocks.blocks,b);
 if(!sameIds([...oldBlocks.keys()].filter(id=>!nextBlocks.has(id)),blocks.retired,b))return refuse('block-retirement-census-mismatch');
 const nextCity={...city,nodes:transport.nodes,roads:transport.roads,survey:transport.survey,blocks:blocks.blocks,properties:land.properties,plots:land.plots,buildings:land.buildings};
 // District membership follows only the unambiguous ancestry metadata
 // selected by the block planner. Preserve district identity and metadata.
 const districtIds=index(city.districts,b),districtMembers=new Map([...districtIds.keys()].map(id=>[id,[]]));
 for(const block of nextBlocks.values()){
  b.spend();if(block.districtId!=null){if(!districtMembers.has(block.districtId))return refuse('unknown-district-successor');districtMembers.get(block.districtId).push(block.id);}
  else if(city.districtState.status==='assigned')return refuse('unassigned-successor-district');
 }
 if(city.districtState.status==='assigned'){
  nextCity.districts=city.districts.map(d=>({...d,blockIds:districtMembers.get(d.id)}));
  if(nextCity.districts.some(d=>!d.blockIds.length))return refuse('empty-district-successor');
  for(const row of [...land.properties,...land.buildings]){
   b.spend();if(row.districtId!==nextBlocks.get(row.blockId)?.districtId)return refuse('district-land-membership-mismatch');
  }
 }else if(city.districts.some(d=>d.blockIds?.some(id=>!nextBlocks.has(id))))return refuse('legacy-district-retirement-reference');
 // Generated open-space accounting is derived from physical block identity,
 // not a new property/plot/building allocation or development generation.
 const spaces=new Map();
 for(const s of city.openSpaces){
  b.spend();
  if(spaces.has(s.blockId)||!oldBlocks.has(s.blockId)||s.id!=='OPEN-'+s.blockId||!['yards-and-gaps','undeveloped'].includes(s.kind)||Object.keys(s).some(k=>!['id','blockId','kind','area'].includes(k)))return refuse('custom-or-ambiguous-open-space');
  spaces.set(s.blockId,s);if(!nextBlocks.has(s.blockId))allRetired.add(s.id);
 }
 if(spaces.size!==oldBlocks.size)return refuse('incomplete-open-space-inventory');
 const sums=new Map(),counts=new Map();
 for(const p of land.properties){
  b.spend();if(!nextBlocks.has(p.blockId)||!Number.isFinite(p.area)||p.area<0)return refuse('invalid-reassigned-property-area');
  sums.set(p.blockId,(sums.get(p.blockId)??0)+p.area);counts.set(p.blockId,(counts.get(p.blockId)??0)+1);
 }
 nextCity.openSpaces=[];
 for(const block of nextBlocks.values()){
  b.spend();const area=block.area-(sums.get(block.id)??0);
  if(!Number.isFinite(area)||area<-.02)return refuse('overfilled-successor-block');
  nextCity.openSpaces.push({id:'OPEN-'+block.id,blockId:block.id,kind:counts.has(block.id)?'yards-and-gaps':'undeveloped',area:Math.max(0,area)});
 }
 // Schema 11 stores the same current boundary in options and survey.
 // Transport's independently checked outline supplies both, not regeneration.
 const raw={...project,...(project.options?{options:{...project.options,boundary:nextCity.survey.boundary}}:{}),identityAllocation:land.regeneration?.identityAllocation??blocks.identityAllocation,city:nextCity};
 // Any remaining exact reference or opaque key to a retired ID blocks
 // transport. No blind global replacement of user-authored fields.
 if(containsRetired(raw,allRetired,b))return refuse('unresolved-retirement-reference');
 const candidate=JSON.parse(aresReplayJson(raw,b));
 if(!equal(candidate.city.plaza,city.plaza,b))return refuse('protected-plaza-changed');
 return riFreeze({status:'structural-city-assembled',authority:'none',landVerified:false,candidate,retired:{nodes:[...transport.retired.nodes],roads:[...transport.retired.roads],blocks:[...blocks.retired],...Object.fromEntries([...retired].map(([k,v])=>[k,[...v].sort(cmp)]))},unresolved:['independent-whole-city-verification']});
}

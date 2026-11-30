// Detached structural block reconstruction and ownership transport.
// No regeneration, Apply, new land IDs or whole-project qualification.
import {issueIdentityReservation,verifyIdentityAdditions} from '../../../src/core/identity-verification.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {stampRoadGenerated} from '../../../src/core/road-provenance.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {isFreshGeneratedClassification} from './ares-p7-fresh-boundary-input.mjs';
import {roadFaceOverlapArea} from '../../../src/core/road-face-geometry.js';
import {boundsOf} from '../../../src/core/geometry.js';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const allowed=new Set(['id','vertices','area','ring','sector','usage','districtId']);
const copy=(v,b)=>JSON.parse(aresReplayJson(v,b));
const refuse=reason=>({status:'structural-refused',reason,authority:'none',landVerified:false});
function index(rows,b,key='id'){
 const m=new Map();for(const r of rows){b.spend();if(typeof r[key]!=='string'||m.has(r[key]))throw Error('Duplicate structural record');m.set(r[key],r);}return m;
}
// Shared deterministic policy; independent verification recomputes all
// predecessor overlap from the original and final physical polygons.
const metadata=r=>({ring:r.ring,sector:r.sector,usage:r.usage,...(Object.hasOwn(r,'districtId')?{districtId:r.districtId}:{})});
function winner(entries,b){
 const totals=(rows,key)=>{const m=new Map();for(const r of rows){b.spend();const k=r.record[key]??null;m.set(k,(m.get(k)??0)+r.weight);}return [...m].sort((a,z)=>z[1]-a[1]||cmp(String(a[0]),String(z[0])))[0]?.[0];};
 if(!entries.length)return null;
 const district=totals(entries,'districtId'),within=entries.filter(x=>(x.record.districtId??null)===district),usage=totals(within,'usage');
 const chosen=within.filter(x=>x.record.usage===usage).sort((a,z)=>z.weight-a.weight||a.record.ring-z.record.ring||a.record.sector-z.record.sector)[0];
 return chosen?metadata(chosen.record):null;
}
export function resolveGeneratedBlockMetadata(rows,city,b){
 const old=index(city.blocks,b),reverse=new Map([...old.keys()].map(id=>[id,0])),out=new Map(),edges=new Map(),pending=new Set();
 for(const r of rows){
  b.spend();for(const p of r.predecessors){b.spend();if(!old.has(p.id)||!Number.isFinite(p.overlap)||p.overlap<=0)return null;reverse.set(p.id,reverse.get(p.id)+1);}
  for(let i=0;i<r.vertices.length;i++){
   b.spend();const edge=JSON.stringify([r.vertices[i],r.vertices[(i+1)%r.vertices.length]].sort(cmp));
   if(!edges.has(edge))edges.set(edge,[]);edges.get(edge).push(r.key);
  }
 }
 const adjacent=new Map(rows.map(r=>[r.key,new Map()]));
 for(const owners of edges.values()){
  b.spend();if(owners.length>2)return null;
  if(owners.length===2){const [a,z]=owners;for(const [x,y] of [[a,z],[z,a]]){const m=adjacent.get(x);m.set(y,(m.get(y)??0)+1);}}
 }
 for(const r of rows){
  b.spend();const prior=r.predecessors.map(p=>({record:old.get(p.id),weight:p.overlap}));
  if(prior.length){
   const one=prior.length===1&&reverse.get(prior[0].record.id)===1;
   if(!one&&prior.some(p=>Object.keys(p.record).some(k=>!allowed.has(k))))return null;
   const choice=one?metadata(prior[0].record):winner(prior,b);if(!choice)return null;out.set(r.key,choice);
  }else pending.add(r.key);
 }
 // Extend from classified neighbors through physical shared street edges,
 // using simultaneous waves so the result cannot depend on row order.
 while(pending.size){
  const wave=[];
  for(const key of pending){b.spend();const choices=[];for(const [id,weight] of adjacent.get(key)){b.spend();if(out.has(id))choices.push({record:out.get(id),weight});}if(choices.length)wave.push([key,winner(choices,b)]);}
  if(!wave.length)return null;
  for(const [key,choice] of wave){if(!choice)return null;out.set(key,choice);pending.delete(key);}
 }
 return out;
}
export function verifyGeneratedBlockMetadata(project,city,b){
 if(!isFreshGeneratedClassification(project,b))return false;
 const oldNodes=index(project.city.nodes,b),newNodes=index(city.nodes,b);
 const prior=project.city.blocks.map(r=>{b.spend(r.vertices.length);const polygon=r.vertices.map(id=>oldNodes.get(id));return {id:r.id,polygon,bounds:boundsOf(polygon)};});
 const rows=[];
 for(const row of city.blocks){
  b.spend(row.vertices.length);const polygon=row.vertices.map(id=>newNodes.get(id)),bounds=boundsOf(polygon),predecessors=[];
  for(const p of prior){
   b.spend();if(bounds.minX>p.bounds.maxX||p.bounds.minX>bounds.maxX||bounds.minY>p.bounds.maxY||p.bounds.minY>bounds.maxY)continue;
   const overlap=roadFaceOverlapArea(p.polygon,polygon,n=>b.spend(n??1));if(overlap>1e-6)predecessors.push({id:p.id,overlap});
  }
  rows.push({key:row.id,vertices:row.vertices,predecessors});
 }
 const expected=resolveGeneratedBlockMetadata(rows,project.city,b);
 return !!expected&&city.blocks.every(row=>{b.spend();return aresReplayJson(metadata(row),b)===aresReplayJson(expected.get(row.id),b);});
}
export function reconstructP7Blocks(project,transport,extraction,ancestry,b,{generatedRedistricting=false}={}){
 if(transport?.status!=='structural-transport-prepared'||!extraction?.valid||!ancestry?.valid)return refuse('unqualified-structural-input');
 if(generatedRedistricting&&!isFreshGeneratedClassification(project,b))return refuse('unverified-generated-classification');
 const city=project.city,old=index(city.blocks,b),faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key'),lineage=index(ancestry.faces,b,'key');
 if(faces.size!==lineage.size)return refuse('incomplete-block-census');
 const reverse=new Map([...old.keys()].map(id=>[id,[]])),rows=[];
 const nodeMap=new Map(transport.rekey.filter(r=>r.type==='node').map(r=>[r.prior,r.id]));
 const nodes=index(transport.nodes,b),roads=new Set(transport.roads.map(r=>JSON.stringify([r.a,r.b].sort(cmp))));
 b.spend(Math.max(1,nodes.size+roads.size));
 for(const [key,face] of [...faces].sort((a,z)=>cmp(a[0],z[0]))){
  b.spend();const l=lineage.get(key);
  if(!l||l.area!==face.area||!Number.isFinite(face.area)||face.area<=1||face.vertices.length<3)return refuse('invalid-block-face');
  const vertices=face.vertices.map(id=>nodeMap.get(id)??id);
  if(new Set(vertices).size!==vertices.length||vertices.some((id,i)=>!nodes.has(id)||!roads.has(JSON.stringify([id,vertices[(i+1)%vertices.length]].sort(cmp)))))return refuse('nonphysical-block-edge');
  const predecessors=l.predecessors.map(r=>r.id).sort(cmp);
  if(new Set(predecessors).size!==predecessors.length||predecessors.some(id=>!old.has(id)))return refuse('invalid-block-ancestry');
  for(const id of predecessors){b.spend();reverse.get(id).push(key);}
  rows.push({key,vertices,area:Math.round(face.area*100)/100,predecessors,overlaps:l.predecessors,identityCandidate:l.identityCandidate??null});
 }
 if([...reverse.values()].some(keys=>!keys.length))return refuse('incomplete-old-block-census');
 const resolution=generatedRedistricting?resolveGeneratedBlockMetadata(rows.map(r=>({key:r.key,vertices:r.vertices,predecessors:r.overlaps})),city,b):null;
 if(generatedRedistricting&&!resolution)return refuse('unresolved-generated-block-metadata');
 const retained=new Set(),requests=[];
 for(let i=0;i<rows.length;i++){
  b.spend();const row=rows[i],prior=row.predecessors.map(id=>old.get(id));
  const one=prior.length===1&&reverse.get(prior[0].id).length===1;
  if(row.identityCandidate!==(one?prior[0].id:null))return refuse('inconsistent-block-identity');
  if(one){retained.add(prior[0].id);row.record={...copy(prior[0],b),vertices:row.vertices,area:row.area};continue;}
  if(prior.some(r=>Object.keys(r).some(k=>!allowed.has(k))))return refuse('opaque-structural-block');
  const districts=new Set(prior.map(r=>r.districtId??null)),usages=new Set(prior.map(r=>r.usage));
  if(!generatedRedistricting&&(districts.size>1||usages.size>1||(!prior.length&&city.districtState?.status==='assigned')))return refuse('ambiguous-block-metadata');
  const first=prior[0];row.requestKey='block/'+i;
  requests.push({type:'block',key:row.requestKey});
  row.record={vertices:row.vertices,area:row.area,ring:first?.ring??i%4,sector:first?.sector??i,usage:first?.usage??'unassigned'};
  if(first&&Object.hasOwn(first,'districtId'))row.record.districtId=first.districtId;
  if(generatedRedistricting){delete row.record.districtId;Object.assign(row.record,resolution.get(row.key));}
 }
 // Extend the same deterministic detached namespace only after its road/node
 // receipt has passed independent verification.
 const staged={...city,nodes:transport.nodes,roads:transport.roads};
 const inventory=Object.values(staged).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0);
 b.spend(Math.max(1,8*(inventory+requests.length+rows.length)));
 const receipt=issueIdentityReservation(transport.identityAllocation,staged,transport.binding,requests,{structural:true});
 const allocation=new Map(receipt.allocations.map(a=>[a.key,a.id]));
 const blocks=rows.map(r=>r.requestKey?{id:allocation.get(r.requestKey),...r.record}:r.record);
 const identityAllocation=verifyIdentityAdditions(transport.identityAllocation,staged,transport.binding,requests,receipt,{...staged,blocks},{structural:true});
 const assignments=rows.map((r,i)=>({key:r.key,blockId:blocks[i].id,predecessors:r.predecessors}));
 return riFreeze({status:'blocks-reconstructed',authority:'none',landVerified:false,...(generatedRedistricting?{generatedRedistricting:true}:{}),blocks,assignments,retired:[...old.keys()].filter(id=>!retained.has(id)).sort(cmp),requests,receipt,identityAllocation});
}
// Only a complete independent land witness may supply final ownership rows.
// All members move together; no property, plot or building identity is added.
export function reassignP7Land(blockPlan,land,witness,b,project=null){
 if(blockPlan?.status!=='blocks-reconstructed'||witness?.status!=='complete-detached-land-witness'||!land)return refuse('incomplete-land-witness');
 return reassignP7LandByOwnership(blockPlan,land,witness.faceOwnership,b,project);
}
// Detached ownership proposal only; its caller must independently verify the complete city.
export function reassignP7LandByOwnership(blockPlan,land,faceOwnership,b,project=null){
 if(blockPlan?.status!=='blocks-reconstructed'||!land||!Array.isArray(faceOwnership))return refuse('incomplete-land-ownership');
 const faces=index(blockPlan.assignments,b,'key'),ownership=index(faceOwnership,b),props=index(land.properties,b),plots=index(land.plots,b),buildings=index(land.buildings,b);
 if(ownership.size!==props.size)return refuse('incomplete-property-assignment');
 const redistrict=blockPlan.generatedRedistricting===true;
 if(redistrict&&!isFreshGeneratedClassification(project,b))return refuse('unverified-generated-classification');
 const blockRecords=redistrict?index(blockPlan.blocks,b):null;
 const nextP=[],nextQ=[],nextB=[],seenQ=new Set(),seenB=new Set();
 for(const p of props.values()){
  b.spend();const choice=faces.get(ownership.get(p.id)?.key);
  if(!choice||!choice.predecessors.includes(p.blockId))return refuse('invalid-property-successor');
  const own=p.plotIds.map(id=>plots.get(id)),members=p.buildingIds.map(id=>buildings.get(id));
  if(own.some(q=>!q||q.propertyId!==p.id||q.blockId!==p.blockId||seenQ.has(q.id))||members.some(q=>!q||q.propertyId!==p.id||q.blockId!==p.blockId||seenB.has(q.id))||new Set(p.plotIds).size!==own.length||new Set(p.buildingIds).size!==members.length)return refuse('invalid-member-ownership');
  b.spend(Math.max(1,own.length+members.length));
  const district=redistrict?blockRecords.get(choice.blockId)?.districtId:undefined;
  if(redistrict&&district==null)return refuse('unassigned-successor-district');
  const changed=choice.blockId!==p.blockId||redistrict&&(p.districtId!==district||members.some(h=>h.districtId!==district)),policy=classifyLareProperty(p,own);
  if(changed&&(policy.mode!=='adaptive'||policy.provenance!=='generated'||p.buildingCompounds?.length||members.some(q=>q.geometry?.courtyardAccess||classifyLareBuilding(q,policy,false).provenance!=='generated'||classifyLareBuilding(q,policy,false).mode!=='rigid')))return refuse('protected-property-reassignment');
  const property={...copy(p,b),blockId:choice.blockId},qs=own.map(q=>({...copy(q,b),blockId:choice.blockId})),bs=members.map(q=>({...copy(q,b),blockId:choice.blockId}));
  if(redistrict){property.districtId=district;for(const h of bs)h.districtId=district;}
  if(changed){aresReplayJson([property,qs,bs],b);stampRoadGenerated(property,qs);for(const q of bs)stampRoadGenerated(q);}
  nextP.push(property);for(const q of qs){seenQ.add(q.id);nextQ.push(q);}for(const q of bs){seenB.add(q.id);nextB.push(q);}
 }
 if(seenQ.size!==plots.size||seenB.size!==buildings.size)return refuse('incomplete-member-assignment');
 return riFreeze({status:'land-reassigned',authority:'none',landVerified:false,properties:nextP,plots:nextQ,buildings:nextB,unresolved:['districts','openSpaces','retirement-reference-audit','whole-city-verification']});
}

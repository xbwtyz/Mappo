// Internal detached transfer of the exact fresh physical-demolition witness.
// Called only after source-bound replay, eligibility, graph, and perimeter
// verification. This is not an admission API or a complete city candidate.
import {createHash} from 'node:crypto';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {issueIdentityReservation,verifyIdentityAdditions} from '../../../src/core/identity-verification.js';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {validateBoundary} from '../../../src/core/boundary.js';
import {fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const equal=(a,z,b)=>aresReplayJson(a,b)===aresReplayJson(z,b);
const hash=(value,b)=>createHash('sha256').update(aresReplayJson(value,b)).digest('hex');
function index(rows,b){
 const m=new Map();
 for(const row of rows){b.spend();if(typeof row.id!=='string'||m.has(row.id))throw Error('Invalid structural inventory');m.set(row.id,row);}
 return m;
}
function exactIds(actual,expected,b){
 const wanted=new Set(expected);
 b.spend(Math.max(1,actual.length+expected.length));
 return wanted.size===expected.length&&actual.length===wanted.size&&actual.every(id=>wanted.has(id));
}
// A transport only carries graph/survey records, a typed reservation and an
// explicit retirement ledger. Old block and land references remain unresolved.
export function prepareP7StructuralTransport(project,operation,physical,witness,b){
 if(project.schemaVersion!==11||(project.id??project.city.id)!==operation.projectId)throw Error('Structural source mismatch');
 if(hash(physical,b)!==witness.physicalFingerprint)throw Error('Structural physical witness mismatch');
 const city=project.city,oldNodes=index(city.nodes,b),oldRoads=index(city.roads,b),nodes=index(physical.nodes,b),roads=index(physical.roads,b);
 const retiredNodes=[...oldNodes.keys()].filter(id=>!nodes.has(id)).sort(cmp);
 const retiredRoads=[...oldRoads.keys()].filter(id=>!roads.has(id)).sort(cmp);
 if(!exactIds(retiredNodes,witness.retiredNodes,b)||!exactIds(retiredRoads,witness.retiredRoads,b))throw Error('Structural retirement membership mismatch');
 const selected=new Set(operation.editedRefs.map(r=>r.id)),moved=new Set(),protectedNodes=new Set(city.plaza?.vertices??[]);
 for(const r of oldRoads.values()){
  b.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}
  if(classifyRoad(r).reasons.some(x=>x!=='boundary')){protectedNodes.add(r.a);protectedNodes.add(r.b);}
 }
 const reclassified=new Set(witness.reclassified);
 for(const [id,r] of oldRoads){
  b.spend();const next=roads.get(id),hard=classifyRoad(r).reasons.some(x=>x!=='boundary');
  if(!next){if(selected.has(id)||hard)throw Error('Protected structural road retirement');continue;}
  if(reclassified.has(id)){
   const {boundary,...expected}=r;
   if(selected.has(id)||hard||boundary!==true||!equal(expected,next,b))throw Error('Invalid structural road reclassification');
  }else if(!equal(r,next,b))throw Error('Structural survivor road changed');
 }
 for(const id of selected)if(!oldRoads.has(id)||!roads.has(id))throw Error('Selected structural road missing');
 const {x,y}=operation.geometry.offset;
 for(const [id,n] of oldNodes){
  b.spend();const next=nodes.get(id);
  if(!next){if(moved.has(id)||protectedNodes.has(id)||[...roads.values()].some(r=>r.a===id||r.b===id))throw Error('Protected or referenced junction retirement');continue;}
  const expected=moved.has(id)?{...n,x:x===0?n.x:n.x+x,y:y===0?n.y:n.y+y}:n;
  if(moved.has(id)&&protectedNodes.has(id)||!equal(expected,next,b))throw Error('Structural survivor junction changed');
 }
 const outline=witness.outline;
 b.spend(Math.max(1,outline.length*outline.length));
 validateBoundary(outline);
 for(let i=0;i<city.survey.boundary.length;i++){
  const old=city.survey.boundary;
  if(!fixedOutlineSegment(old[i],old[(i+1)%old.length],outline,b))throw Error('Structural boundary loses existing land');
 }
 for(const r of roads.values()){
  b.spend();const a=nodes.get(r.a),z=nodes.get(r.b);
  if(!a||!z||!fixedOutlineSegment(a,z,outline,b))throw Error('Structural road outside transported boundary');
 }
 const addedNodes=[...nodes.keys()].filter(id=>!oldNodes.has(id)).sort(cmp),addedRoads=[...roads.keys()].filter(id=>!oldRoads.has(id)).sort(cmp);
 const mappingInputs=[...addedNodes.map((id,i)=>({id,type:'node',key:'node/'+i})),...addedRoads.map((id,i)=>({id,type:'road',key:'road/'+i}))];
 const requests=mappingInputs.map(({type,key})=>({type,key}));
 // Deterministic detached namespace, NOT a live editor namespace/session.
 const binding={projectId:operation.projectId,revision:operation.revision,namespace:hash(project,b).slice(0,32)};
 const state=project.identityAllocation;
 // Charge repeated inventory validation, reservation and verification work
 // against the existing trial budget, including unchanged land collections.
 const inventory=Object.values(city).reduce((n,v)=>n+(Array.isArray(v)?v.length:1),0);
 b.spend(Math.max(1,8*(inventory+physical.nodes.length+physical.roads.length+requests.length)));
 aresReplayJson(state,b);
 const receipt=issueIdentityReservation(state,city,binding,requests,{structural:true});
 const byKey=new Map(receipt.allocations.map(a=>[a.key,a.id]));
 const map=new Map(mappingInputs.map(r=>[r.id,byKey.get(r.key)]));
 if(map.size!==mappingInputs.length)throw Error('Ambiguous structural rekey');
 const mappedNodes=physical.nodes.map(n=>({...structuredClone(n),id:map.get(n.id)??n.id}));
 const mappedRoads=physical.roads.map(r=>({...structuredClone(r),id:map.get(r.id)??r.id,a:map.get(r.a)??r.a,b:map.get(r.b)??r.b}));
 const inverse=new Map([...map].map(([a,z])=>[z,a]));
 const restored={nodes:mappedNodes.map(n=>({...n,id:inverse.get(n.id)??n.id})),roads:mappedRoads.map(r=>({...r,id:inverse.get(r.id)??r.id,a:inverse.get(r.a)??r.a,b:inverse.get(r.b)??r.b}))};
 if(!equal(restored,physical,b))throw Error('Structural rekey changed physical arrangement');
 const nextState=verifyIdentityAdditions(state,city,binding,requests,receipt,{...city,nodes:mappedNodes,roads:mappedRoads},{structural:true});
 const survey={...structuredClone(city.survey),boundary:structuredClone(outline)};
 return riFreeze({status:'structural-transport-prepared',authority:'none',landVerified:false,sourceFingerprint:witness.physicalFingerprint,
  retired:{nodes:retiredNodes,roads:retiredRoads},rekey:mappingInputs.map(r=>({type:r.type,prior:r.id,id:byKey.get(r.key)})),
  binding,requests,receipt,identityAllocation:nextState,nodes:mappedNodes,roads:mappedRoads,survey,unresolved:['blocks','land','references','whole-city-verification']});
}

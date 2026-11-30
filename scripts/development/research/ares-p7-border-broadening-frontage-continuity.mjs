import {utf8Size} from '../../../src/data/project-format.js';
// U2: distinguish reference loss from topology/ownership failure, and
// screen physical replacement streets without granting frontage authority.
import {classifyRoad} from '../../../src/core/road-graph.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {shapeContained,shapeWellFormed} from '../../../src/core/building-validation.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK} from '../../../src/core/placement.js';
import {urbanPhysicalEdges,urbanParcelClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const charge=(b,n)=>b.spend(Math.max(1,n));
const cmp=(a,z)=>a<z?-1:a>z?1:0;
function index(rows,b,key='id'){const m=new Map();for(const r of rows){b.spend();if(m.has(r[key]))throw Error('Duplicate frontage inventory');m.set(r[key],r);}return m;}
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function sameFrontGeometry(boundary,a,z,kind){
 if(!finite(a)||!finite(z)||!finite(boundary?.[0])||!finite(boundary?.[1]))return false;
 const len=Math.hypot(z.x-a.x,z.y-a.y);if(len<=1e-6)return false;
 const t={x:(z.x-a.x)/len,y:(z.y-a.y)/len},norm={x:-t.y,y:t.x};
 const local=p=>({u:(p.x-a.x)*t.x+(p.y-a.y)*t.y,v:(p.x-a.x)*norm.x+(p.y-a.y)*norm.y});
 const l=local(boundary[0]),r=local(boundary[1]),margin=(STREET_WIDTHS[kind]+STREET_EDGE_WIDTH)/2+PROPERTY_SETBACK;
 return l.u>=-1e-6&&r.u<=len+1e-6&&r.u>l.u&&Math.abs(l.v-r.v)<=1e-5&&l.v>=margin-1e-6;
}
export function frontageReferenceState(id,roads,terminal,virtual){
 if(virtual.has(id))return 'virtual-reference';
 if(!roads.has(id))return 'absent-road';
 if(terminal.has(id))return 'terminal-road';
 return 'physical-road';
}
export function measureFrontageContinuity(city,physical,extraction,ancestry,virtual,g,operation,b){
 const out={status:'refused',reason:null,authority:'none',landVerified:false,permission:operation?.permissions?.alternativeFrontage===true,counts:{properties:city.properties.length,plots:city.plots.length,buildings:city.buildings.length,absentReferences:0,terminalReferences:0,virtualReferences:0,referenceBlockedOwners:0,absentOwners:0,terminalOwners:0,mixedOwners:0,ownerFaceMismatch:0,ownerClearanceMismatch:0,unchangedOwners:0,unknownOwners:0,policyEligibleOwners:0,policyHeldOwners:0,physicalReplacementOptions:0,replacementWidthOwners:0,replacementAlignedOwners:0,originalRoadInSuccessor:0},rows:[],roads:[]};
 const finish=(status,reason=null)=>{out.status=status;out.reason=reason;return out;};
 try{
  if(!g?.valid||g.components.length!==1||!extraction?.valid||!ancestry?.valid)return finish('refused','unqualified-input');
  const {roads,edges}=urbanPhysicalEdges(physical,virtual,b),terminal=new Set(g.terminalRoadIds??[]),oldRoads=index(city.roads,b),props=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b),faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key');
  const successors=new Map(),dependent=new Set(),roadCounts=new Map(),blocked=new Map();
  for(const row of ancestry.faces){b.spend();if(!faces.has(row.key))throw Error('Missing ancestry face');for(const p of row.predecessors){b.spend();if(!successors.has(p.id))successors.set(p.id,[]);successors.get(p.id).push(row.key);}}
  for(const p of props.values())for(const c of p.buildingCompounds??[]){b.spend();for(const id of c.memberBuildingIds??[]){b.spend();dependent.add(id);}}
  for(const q of buildings.values()){b.spend();if(q.geometry?.courtyardAccess){dependent.add(q.id);for(const o of q.geometry.courtyardAccess.occupants??[]){b.spend();dependent.add(o.buildingId);}}}
  for(const [collection,records] of [['properties',props],['plots',plots],['buildings',buildings]])for(const r of records.values()){
   b.spend();const state=frontageReferenceState(r.frontageRoadId,roads,terminal,virtual);
   if(state==='physical-road')continue;
   const key=state==='absent-road'?'absentReferences':state==='terminal-road'?'terminalReferences':'virtualReferences';out.counts[key]++;
   const owner=collection==='properties'?r.id:r.propertyId;if(!props.has(owner))throw Error('Missing frontage owner');
   if(!blocked.has(owner))blocked.set(owner,new Set());blocked.get(owner).add(state);
   const entry=roadCounts.get(r.frontageRoadId)??{id:r.frontageRoadId,state,properties:0,plots:0,buildings:0,owners:new Set()};
   entry[collection]++;entry.owners.add(owner);roadCounts.set(r.frontageRoadId,entry);
  }
  out.counts.referenceBlockedOwners=blocked.size;
  for(const r of roadCounts.values()){
   b.spend();const old=oldRoads.get(r.id),current=roads.get(r.id);
   if(!old)throw Error('Unknown original frontage');
   out.roads.push({id:r.id,state:r.state,kind:old.kind,protection:classifyRoad(old).reasons,properties:r.properties,plots:r.plots,buildings:r.buildings,owners:r.owners.size,endpointRetained:current?true:null});
  }
  for(const p of props.values()){
   b.spend();const states=blocked.get(p.id)??new Set(),keys=successors.get(p.blockId)??[];
   if(states.size>1)out.counts.mixedOwners++;
   else if(states.has('absent-road'))out.counts.absentOwners++;
   else if(states.has('terminal-road'))out.counts.terminalOwners++;
   const successorsHere=keys.map(k=>faces.get(k));
   charge(b,p.boundary.length*p.boundary.length*8);
   if(!shapeWellFormed(p.boundary)){if(!states.size)out.counts.unknownOwners++;continue;}
   let originalInFace=false,containedInFace=false;
   for(const f of successorsHere){
    b.spend();charge(b,f.roadIds.length);
    if(!f.roadIds.includes(p.frontageRoadId))continue;
    originalInFace=true;charge(b,8*p.boundary.length*f.polygon.length);
    if(shapeContained(p.boundary,f.polygon))containedInFace=true;
   }
   if(originalInFace&&states.size)out.counts.originalRoadInSuccessor++;
   if(!states.size){
    if(!containedInFace)out.counts.ownerFaceMismatch++;
    else if(!urbanParcelClear(p.boundary,edges,b))out.counts.ownerClearanceMismatch++;
    else{out.counts.unchangedOwners++;continue;}
   }
   const own=p.plotIds.map(id=>plots.get(id));charge(b,own.length);
   if(own.some(q=>!q||q.propertyId!==p.id))throw Error('Invalid plot ownership');
   const policy=classifyLareProperty(p,own);
   let movable=policy.mode==='adaptive'&&policy.provenance==='generated'&&!p.buildingCompounds?.length;
   for(const id of p.buildingIds){
    b.spend();const q=buildings.get(id);if(!q||q.propertyId!==p.id)throw Error('Invalid building ownership');
    const permission=classifyLareBuilding(q,policy,dependent.has(id));
    if(permission.mode!=='rigid'||permission.provenance!=='generated')movable=false;
   }
   if(movable)out.counts.policyEligibleOwners++;else out.counts.policyHeldOwners++;
   const candidates=new Map(),minimum=Math.min(7,Math.hypot(p.boundary[1].x-p.boundary[0].x,p.boundary[1].y-p.boundary[0].y));
   let clear=null;
   for(const f of successorsHere)for(let i=0;i<f.roadIds.length;i++){
    b.spend();const id=f.roadIds[i],r=roads.get(id);
    if(!r||virtual.has(id)||terminal.has(id)||id===p.frontageRoadId||classifyRoad(r).protected||!Object.hasOwn(STREET_WIDTHS,r.kind))continue;
    const a=f.polygon[i],z=f.polygon[(i+1)%f.polygon.length],length=Math.hypot(z.x-a.x,z.y-a.y);
    if(length<minimum-1e-6)continue;
    const aligned=sameFrontGeometry(p.boundary,a,z,r.kind);
    let fits=false;
    if(aligned){charge(b,8*p.boundary.length*f.polygon.length);if(shapeContained(p.boundary,f.polygon)){if(clear===null)clear=urbanParcelClear(p.boundary,edges,b);fits=clear;}}
    const prior=candidates.get(id);
    if(!prior||fits&&!prior.aligned)candidates.set(id,{id,length,aligned:fits});
   }
   const options=[...candidates.values()];charge(b,options.length*Math.ceil(Math.log2(options.length+1)));options.sort((a,z)=>Number(z.aligned)-Number(a.aligned)||cmp(a.id,z.id));
   out.counts.physicalReplacementOptions+=options.length;
   if(options.length)out.counts.replacementWidthOwners++;
   if(options.some(o=>o.aligned))out.counts.replacementAlignedOwners++;
   out.rows.push({id:p.id,states:[...states],originalFrontage:p.frontageRoadId,originalInFace,containedInFace,policyEligible:movable,permission:out.permission?'existing-operation-permission':'not-granted',optionCount:options.length,alignedCount:options.filter(o=>o.aligned).length,options:options.slice(0,8).map(o=>o.id)});
  }
  const serialized=aresReplayJson(out,b);charge(b,Math.ceil(utf8Size(serialized)/64));
  return finish('frontage-census-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

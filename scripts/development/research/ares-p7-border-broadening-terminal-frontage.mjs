import {utf8Size} from '../../../src/data/project-format.js';
// U3: owner-approved detached legalization of same-road terminal frontage.
// A terminal is a physical corridor inside a face, never a virtual face edge.
// No new frontage ID, demolition, persisted schema change, or Apply.
import {classifyRoad} from '../../../src/core/road-graph.js';
import {terminalRoadIds} from '../../../src/core/road-terminal-corridors.js';
import {insideOrOn,segmentCuts,lerpPoint} from '../../../src/core/boundary.js';
import {shapeWellFormed,shapeContained} from '../../../src/core/building-validation.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK} from '../../../src/core/placement.js';
import {urbanPhysicalEdges,urbanParcelClear,urbanRouteClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {observeP6SameFrontageAccess} from './ares-p6-same-frontage-access.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const charge=(b,n)=>b.spend(Math.max(1,n));
const eps=1e-6;
const finite=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function index(rows,b,key='id'){const m=new Map();for(const r of rows){b.spend();if(m.has(r[key]))throw Error('Duplicate terminal inventory');m.set(r[key],r);}return m;}
export function segmentInFace(a,z,ring,b){
 if(!finite(a)||!finite(z))return false;
 charge(b,ring.length*2);
 if(!insideOrOn(a,ring)||!insideOrOn(z,ring))return false;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1)));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){charge(b,ring.length);if(!insideOrOn(lerpPoint(a,z,(cuts[i]+cuts[i-1])/2),ring))return false;}
 return true;
}
// The actual parcel front must run along the road, on either side, with
// its entire projection on the segment and sufficient setback. The strip
// from front to centreline must belong to the same geometric face.
export function terminalFrontageGeometry(property,road,a,z,face,b){
 if(!road||classifyRoad(road).protected||!Object.hasOwn(STREET_WIDTHS,road.kind))return {valid:false,reason:'protected-or-unsupported-terminal'};
 const ring=property.boundary,n=ring?.length??0;
 charge(b,8*n*n+n);
 if(!shapeWellFormed(ring)||!finite(a)||!finite(z))return {valid:false,reason:'invalid-parcel-or-road'};
 const len=Math.hypot(z.x-a.x,z.y-a.y);if(len<=eps)return {valid:false,reason:'invalid-terminal-length'};
 const t={x:(z.x-a.x)/len,y:(z.y-a.y)/len},normal={x:-t.y,y:t.x};
 const uv=p=>({u:(p.x-a.x)*t.x+(p.y-a.y)*t.y,v:(p.x-a.x)*normal.x+(p.y-a.y)*normal.y});
 const l=uv(ring[0]),r=uv(ring[1]),margin=(STREET_WIDTHS[road.kind]+STREET_EDGE_WIDTH)/2+PROPERTY_SETBACK;
 if(Math.min(l.u,r.u)<-eps||Math.max(l.u,r.u)>len+eps||Math.abs(l.u-r.u)<=eps||Math.abs(l.v-r.v)>1e-5||Math.abs(l.v)<margin-eps)return {valid:false,reason:'frontage-alignment-or-span'};
 // CCW parcel interior lies to the left of its frontage edge. The street
 // must be outside that edge, not across the interior of the parcel.
 if((r.u-l.u)*l.v<=0)return {valid:false,reason:'street-on-interior-side'};
 charge(b,8*n*face.polygon.length);
 if(!shapeContained(ring,face.polygon))return {valid:false,reason:'parcel-outside-successor'};
 const p=lerpPoint(a,z,l.u/len),q=lerpPoint(a,z,r.u/len);
 if(!segmentInFace(a,z,face.polygon,b)||!segmentInFace(ring[0],p,face.polygon,b)||!segmentInFace(ring[1],q,face.polygon,b))return {valid:false,reason:'terminal-outside-successor'};
 const strip=[p,q,ring[1],ring[0]];
 charge(b,8*strip.length*face.polygon.length+128);
 if(!shapeWellFormed(strip)||!shapeContained(strip,face.polygon))return {valid:false,reason:'frontage-strip-outside-successor'};
 return {valid:true,reason:null,side:l.v>0?'left':'right'};
}
export function observeTerminalFrontage(city,physical,extraction,ancestry,virtual,g,b){
 const out={status:'refused',reason:null,authority:'none',landVerified:false,counts:{terminalRoads:0,terminalOwners:0,terminalReferences:0,absentReferences:0,geometryQualified:0,retainedOwners:0,repairedRouteOwners:0,retainedRoutes:0,repairedRoutes:0,remainingTerminalOwners:0},blockers:{},rows:[]};
 const finish=(status,reason=null)=>{out.status=status;out.reason=reason;return out;};
 const hold=(row,reason)=>{row.reason=reason;out.blockers[reason]=(out.blockers[reason]??0)+1;};
 try{
  if(!g?.valid||g.components.length!==1||!extraction?.valid||!ancestry?.valid)return finish('refused','unqualified-graph');
  const {roads,nodes,edges}=urbanPhysicalEdges(physical,virtual,b);
  charge(b,8*roads.size+nodes.size);const terminal=terminalRoadIds(roads.values()),prior=new Set(g.terminalRoadIds??[]);
  if(terminal.size!==prior.size||[...terminal].some(id=>!prior.has(id)))throw Error('Terminal graph oracle mismatch');
  out.counts.terminalRoads=terminal.size;
  const props=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b),faces=index(extraction.faces.filter(f=>f.kind==='block'),b,'key');
  const successors=new Map(),owners=new Set();
  for(const l of ancestry.faces){b.spend();if(!faces.has(l.key))throw Error('Missing terminal successor');for(const p of l.predecessors){b.spend();if(!successors.has(p.id))successors.set(p.id,[]);successors.get(p.id).push(l.key);}}
  for(const [kind,records] of [['property',props],['plot',plots],['building',buildings]])for(const r of records.values()){
   b.spend();if(virtual.has(r.frontageRoadId))throw Error('Virtual terminal frontage reference');
   if(!roads.has(r.frontageRoadId))out.counts.absentReferences++;
   if(!terminal.has(r.frontageRoadId))continue;
   out.counts.terminalReferences++;owners.add(kind==='property'?r.id:r.propertyId);
  }
  out.counts.terminalOwners=owners.size;
  const approved=new Map(),options=[],selected=[];
  for(const id of owners){
   b.spend();const p=props.get(id);if(!p)throw Error('Unknown terminal owner');
   const row={id,roadId:p.frontageRoadId,status:'refused',reason:null,key:null,side:null,retainedRoutes:0,repairedRoutes:0};out.rows.push(row);
   if(!terminal.has(p.frontageRoadId)){hold(row,'inconsistent-owner-frontage');continue;}
   const own=p.plotIds.map(id=>plots.get(id)),members=p.buildingIds.map(id=>buildings.get(id));charge(b,own.length+members.length);
   if([...own,...members].some(q=>!q||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==p.frontageRoadId)){hold(row,'inconsistent-owner-frontage');continue;}
   const r=roads.get(p.frontageRoadId),a=nodes.get(r.a),z=nodes.get(r.b);
   const qualified=[];let lastReason='no-successor';
   for(const key of successors.get(p.blockId)??[]){
    b.spend();const f=faces.get(key),v=terminalFrontageGeometry(p,r,a,z,f,b);
    if(v.valid)qualified.push({key,side:v.side});else lastReason=v.reason;
   }
   if(qualified.length!==1){hold(row,qualified.length?'ambiguous-successor':lastReason);continue;}
   if(!urbanParcelClear(p.boundary,edges,b)){hold(row,'physical-corridor-clearance');continue;}
   const q=qualified[0];row.key=q.key;row.side=q.side;row.status='geometry-qualified';out.counts.geometryQualified++;
   approved.set(id,{key:q.key,roadId:r.id});
   options.push({id,options:[{key:q.key,boundary:p.boundary,frontageRoadId:r.id,authority:'none'}]});selected.push({id,key:q.key,index:0});
  }
  if(selected.length){
   const physicalExtraction={...extraction,graph:{nodesById:nodes,roadsById:roads},faces:extraction.faces.map(f=>({...f,roadIds:f.roadIds.filter(id=>roads.has(id))}))};
   const access=observeP6SameFrontageAccess(city,physicalExtraction,{status:'parcel-reshape-observed',authority:'none',rows:options},{status:'cooperative-parcels-observed',authority:'none',selected,unresolved:[]},b,{terminalOwners:approved});
   if(access.status!=='same-frontage-access-observed')return finish('refused','access-observation:'+access.reason);
   const routes=index(access.rows,b);
   for(const row of out.rows.filter(r=>r.status==='geometry-qualified')){
    b.spend();const p=props.get(row.id),face=faces.get(row.key);let failed=false;
    for(const id of p.buildingIds){
     b.spend();const rr=routes.get(id);
     if(!rr?.route||!['retained','repaired'].includes(rr.classification)||!urbanRouteClear(rr.route,edges,b)||rr.route.accessPath.some((v,i,path)=>i>0&&!segmentInFace(path[i-1],v,face.polygon,b))){failed=true;continue;}
     if(rr.classification==='retained')row.retainedRoutes++;else row.repairedRoutes++;
    }
    if(failed){hold(row,'physical-access-refused');continue;}
    row.status=row.repairedRoutes?'same-street-route-repair-witness':'same-street-retained-witness';
    if(row.repairedRoutes)out.counts.repairedRouteOwners++;else out.counts.retainedOwners++;
    out.counts.retainedRoutes+=row.retainedRoutes;out.counts.repairedRoutes+=row.repairedRoutes;
   }
  }
  out.counts.remainingTerminalOwners=owners.size-out.counts.retainedOwners-out.counts.repairedRouteOwners;
  const serialized=aresReplayJson(out,b);charge(b,Math.ceil(utf8Size(serialized)/64));
  return finish('terminal-frontage-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

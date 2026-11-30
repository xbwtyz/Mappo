// D-07.2D1: operation-bound P5 preparation, not candidate admission.
// Frozen public wrapper independently supplies source/intent/observation.
// This helper cannot materialize a city, authorize a split or Apply.
import {pairsFor} from './ares-p4-operation-hybrid.mjs';
import {insideOrOn} from '../../../src/core/boundary.js';
import {classifyP5Contact} from './ares-p5-topology-contract.mjs';
import {classifyRoad,iterateRoadGraph} from '../../../src/core/road-graph.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riCompare} from '../../../src/core/road-impact-model.js';
const nodeFields=new Set(['id','x','y']);
const roadFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
const known=(r,fields,b)=>Object.keys(r).every(k=>{b.spend();return fields.has(k);});
const sort=xs=>[...xs].sort(riCompare);
function graph(city,b){
 b.spend(city.nodes.length+city.roads.length);const it=iterateRoadGraph(city);let paid=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>paid)b.spend(s.value.work-paid);return s.value;}if(s.value.stage==='road-graph-intersections'){b.spend(64);paid+=64;}else b.spend();}}finally{it.return();}
}
export function plazaRecoveryOrder(g,id,positions,b){
 const n=positions.get(id)??g.nodesById.get(id),ids=[...g.incidentRoads.get(id)];
 b.spend(Math.max(1,ids.length*Math.ceil(Math.log2(ids.length+1))));
 return ids.map(rid=>{b.spend();const r=g.roadsById.get(rid),p=positions.get(r.a===id?r.b:r.a)??g.nodesById.get(r.a===id?r.b:r.a);return {rid,angle:Math.atan2(p.y-n.y,p.x-n.x)};}).sort((a,c)=>a.angle-c.angle||riCompare(a.rid,c.rid)).map(x=>x.rid);
}
export function samePlazaRecoveryOrder(a,c){if(a.length!==c.length)return false;if(!a.length)return true;const i=c.indexOf(a[0]);return i>=0&&a.every((v,j)=>v===c[(i+j)%c.length]);}
export function prepareP5OperationScope({project,before,report,selectedRoadIds,offset,tournament},b){
 const city=project.city;
 if(tournament){
  // Independently reconstruct the exact selected vertices and check the
  // immutable outline, not a search outcome or claimed refusal.
  const selected=new Set(selectedRoadIds),nodes=new Map(city.nodes.map(n=>[n.id,n])),ends=new Set();
  b.spend(Math.max(1,city.nodes.length));
  for(const road of city.roads){b.spend();if(selected.has(road.id)){ends.add(road.a);ends.add(road.b);}}
  const outside=[],requested=new Map();
  for(const id of ends){b.spend(4+city.survey.boundary.length);const n=nodes.get(id),p={x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y};requested.set(id,p);if(!insideOrOn(p,city.survey.boundary))outside.push(id);}
  if(outside.length){
   const observed=new Map(report.requested.map(n=>[n.ref.id,n.point]));
   const agreement=observed.size===requested.size&&[...requested].every(([id,p])=>{b.spend();return Object.is(p.x,observed.get(id)?.x)&&Object.is(p.y,observed.get(id)?.y);})&&report.geometryDiagnostics.some(d=>d.code==='boundary-escape');
   if(aresReplayJson(project,b)!==before)throw Error('Tournament preflight mutated source.');
   return {early:agreement?'boundary-refused':'preflight-refused',reason:agreement?'fixed-boundary':'boundary-observer-disagreement',preflight:{status:report.status,outside:sort(outside),diagnostics:report.geometryDiagnostics.map(d=>({code:d.code,reason:d.reason}))}};
  }
  if(!['research-eligible','no-eligible-neighbors'].includes(report.status)){
   if(aresReplayJson(project,b)!==before)throw Error('Tournament preflight mutated source.');
   return {early:'preflight-refused',reason:report.status,preflight:{status:report.status,outside:[],diagnostics:report.geometryDiagnostics.map(d=>({code:d.code,reason:d.reason}))}};
  }
 }
 if(!['research-eligible','no-eligible-neighbors'].includes(report.status))throw Error('Admitted plaza recovery scope changed.');
 const g=graph(city,b);if(!g.valid)throw Error('Invalid source graph.');
 const positions=new Map(report.requested.map(x=>[x.ref.id,x.point])),eligible=new Set(report.eligibleJunctions.map(x=>x.ref.id)),admitted=new Set(report.entries.map(x=>x.ref.collection+':'+x.ref.id));
 const fixed=new Set(city.plaza?.vertices??[]),exceptions=new Set(fixed),terminal=new Set(g.terminalRoadIds);
 for(const r of city.roads){b.spend();const cls=classifyRoad(r);if(cls.protected||terminal.has(r.id)){fixed.add(r.a);fixed.add(r.b);}if(terminal.has(r.id)||cls.reasons.some(x=>x!=='plaza')){exceptions.delete(r.a);exceptions.delete(r.b);}}
 for(const gate of city.gates??[]){b.spend();const id=gate.connection?.cityNodeId;if(id!=null){fixed.add(id);exceptions.delete(id);}}
 for(const k of ['waterFaces','terrainFaces'])for(const row of city[k]??[])for(const id of row.vertices??[]){b.spend();fixed.add(id);exceptions.delete(id);}
 for(const e of report.entries){b.spend();if(e.role==='protected-anchor'&&e.ref.collection==='nodes')fixed.add(e.ref.id);}
 for(const id of positions.keys()){b.spend();exceptions.delete(id);}
 for(const id of [...exceptions]){b.spend();if(!admitted.has('nodes:'+id)||!known(g.nodesById.get(id),nodeFields,b))exceptions.delete(id);}
 const nodeOK=id=>admitted.has('nodes:'+id)&&!fixed.has(id)&&known(g.nodesById.get(id),nodeFields,b);
 const roadOK=r=>admitted.has('roads:'+r.id)&&!classifyRoad(r).protected&&!terminal.has(r.id)&&known(r,roadFields,b);
 const closureOK=id=>nodeOK(id)&&[...g.incidentRoads.get(id)].every(rid=>{b.spend();const r=g.roadsById.get(rid);return roadOK(r)&&[r.a,r.b].every(v=>admitted.has('nodes:'+v)&&known(g.nodesById.get(v),nodeFields,b));});
 const writable=new Set([...eligible].filter(id=>{b.spend();return !positions.has(id)&&closureOK(id);}));
 const splitOK=(road,arm)=>roadOK(road)&&[road.a,road.b].every(id=>nodeOK(id)&&(positions.has(id)||eligible.has(id))||arm==='plaza-attached'&&exceptions.has(id));
 const at=id=>positions.get(id)??g.nodesById.get(id);
 const pairs=pairsFor(g,report.geometryDiagnostics,writable,b).map(p=>{b.spend(16);const [a,c]=p.ids.map(id=>g.roadsById.get(id));return {...p,kind:classifyP5Contact(at(a.a),at(a.b),at(c.a),at(c.b)).kind};});
 const other=report.geometryDiagnostics.filter(d=>!['unnormalized-crossing','overlapping-roads'].includes(d.code)).map(d=>({code:d.code,reason:d.reason}));
 const orders=new Map(),changed=[];
 for(const id of g.nodesById.keys()){b.spend();const o=plazaRecoveryOrder(g,id,new Map(),b);orders.set(id,o);if(!samePlazaRecoveryOrder(o,plazaRecoveryOrder(g,id,positions,b)))changed.push(id);}
 const rotation=changed.map(id=>({id,eligible:sort(new Set([id,...g.adjacency.get(id)].filter(v=>writable.has(v))))}));
 const adj=new Map();
 for(const id of sort(writable)){const q=[id],seen=new Set(q),next=new Set();for(const n of q)for(const v of g.adjacency.get(n)){b.spend();if(positions.has(v)&&!seen.has(v)){seen.add(v);q.push(v);}else if(v!==id&&writable.has(v))next.add(v);}adj.set(id,sort(next));}
 const mandatoryFor=arm=>pairs.filter(p=>{b.spend(8);return !(p.kind==='interior-interior'&&p.ids.every(id=>splitOK(g.roadsById.get(id),arm)));});
 return {city,report,g,positions,eligible,admitted,fixed,exceptions,terminal,writable,nodeOK,roadOK,splitOK,pairs,other,orders,rotation,adj,mandatoryFor,selectedClosure:[...positions.keys()].every(closureOK)};
}

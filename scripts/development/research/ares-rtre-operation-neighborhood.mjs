// Ascension D-07.2B: explicit operation-bound diagnostic computations.
// No corpus imports, generated-authorship admission, search dispatch or Apply.
// Callers own snapshot validation, budget ceiling, provenance and final
// source replay. These observations and eligibility hints grant no authority.
import { observeAresRtreGeometry } from '../../../src/core/ares-rtre-geometry.js';
import { observeAresRtreNeighborhood } from '../../../src/core/ares-rtre-neighborhood.js';
import { aresReplayJson } from '../../../src/core/ares-diagnostic-replay.js';
import { spatialRefKey, createSpatialRef } from '../../../src/core/spatial-recovery-contract.js';
import { classifyRoad } from '../../../src/core/road-graph.js';
import { riCompare } from '../../../src/core/road-impact-model.js';
const ref=(collection,id)=>createSpatialRef({collection,id});
const key=spatialRefKey;
const roadFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
const nodeFields=new Set(['id','x','y']);
const exact=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
function knownFields(row,allowed,budget){
  let known=true;
  for(const k of Object.keys(row)){budget.spend();if(!allowed.has(k))known=false;}
  return known;
}
export async function observeRtreOperationNeighborhood(source,context,options,budget,fingerprint){
  const mode={mode:options.mode},limits={maxObjects:options.maxObjects,maxHops:options.maxHops};
  const geometry=await observeAresRtreGeometry(source,context,mode,budget);
  const neighborhood=await observeAresRtreNeighborhood(source,context,mode,limits,budget);
  if(geometry.snapshotFingerprint!==fingerprint||neighborhood.snapshotFingerprint!==fingerprint||
    !exact(geometry.context,context)||!exact(neighborhood.context,context)||
    geometry.mode!==options.mode||neighborhood.mode!==options.mode)
    throw Error('Inconsistent RTRE research evidence.');
  return {geometry,neighborhood,limits};
}
// Descriptive eligibility only. No source classification is inferred here.
export function classifyRtreOperationNeighborhood(source,geometry,neighborhood,options,budget){
  const result={status:'observed',eligibleJunctions:[],excluded:[]};
  const nodes=new Map(),roads=new Map(),incident=new Map();
  for(const n of source.city.nodes){budget.spend();nodes.set(n.id,n);incident.set(n.id,[]);}
  for(const r of source.city.roads){
    budget.spend();roads.set(r.id,r);incident.get(r.a).push(r.id);incident.get(r.b).push(r.id);
  }
  const admitted=new Set(neighborhood.entries.map(r=>key(r.ref)));
  const fixed=new Set(geometry.junctions.filter(r=>r.role==='protected-anchor').map(r=>r.ref.id));
  for(const id of source.city.plaza?.vertices??[]){budget.spend();fixed.add(id);}
  // No repair dispatch for unresolved verification, unknown capability,
  // boundary escape or missing mandatory requested/obstruction roots.
  const fatal=geometry.diagnostics.some(d=>['invalid-input','unknown-data','unclassified','verification-failure','unsupported-capability','work-limit','protected-content'].includes(d.reason)||d.code==='boundary-escape');
  function closure(id){
    const required=new Map(),protectedIds=[],opaqueIds=[];
    const n=nodes.get(id);
    const add=(c,id)=>{budget.spend();const r=ref(c,id);required.set(key(r),r);};
    add('nodes',id);
    if(!knownFields(n,nodeFields,budget))opaqueIds.push(ref('nodes',id));
    for(const rid of incident.get(id)){
      budget.spend();const road=roads.get(rid);
      add('roads',rid);add('nodes',road.a);add('nodes',road.b);
      if(classifyRoad(road).protected)protectedIds.push(ref('roads',rid));
      if(!knownFields(road,roadFields,budget))opaqueIds.push(ref('roads',rid));
      for(const endpoint of [road.a,road.b])
        if(!knownFields(nodes.get(endpoint),nodeFields,budget))opaqueIds.push(ref('nodes',endpoint));
    }
    const refs=[...required.entries()].sort(([a],[b])=>riCompare(a,b)).map(([,r])=>r);
    return {refs,complete:refs.every(r=>admitted.has(key(r))),protectedIds,opaqueIds};
  }
  const requested=geometry.requested.map(r=>r.ref.id);
  let requiredComplete=neighborhood.roots.every(r=>admitted.has(key(r.ref)));
  for(const id of requested){
    const c=closure(id);
    if(!c.complete||c.protectedIds.length||c.opaqueIds.length||fixed.has(id))requiredComplete=false;
  }
  if(geometry.status!=='observed'||fatal)result.status='preflight-refused';
  else if(!requiredComplete)result.status='required-scope-incomplete';
  else if(options.mode==='strict')result.status='strict-no-adjustment';
  else{
    for(const entry of neighborhood.entries){
      budget.spend();
      if(entry.ref.collection!=='nodes'||entry.role==='exact-requested')continue;
      const id=entry.ref.id,c=closure(id);
      let reason=null;
      if(entry.role==='protected-anchor'||fixed.has(id)||c.protectedIds.length)reason='protected-anchor';
      else if(c.opaqueIds.length)reason='opaque-dependency';
      else if(!c.complete)reason='incomplete-incident-scope';
      if(reason)result.excluded.push({ref:entry.ref,reason});
      else result.eligibleJunctions.push({ref:entry.ref,depth:entry.depth,
        incidentRefs:c.refs,old:{x:nodes.get(id).x,y:nodes.get(id).y},
        primaryIncidentCount:incident.get(id).filter(rid=>roads.get(rid).kind==='primary').length});
    }
    result.status=result.eligibleJunctions.length?'research-eligible':'no-eligible-neighbors';
  }
  return result;
}

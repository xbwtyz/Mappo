import {utf8Size} from '../../../src/data/project-format.js';
// BB07: detached P6 land/access composition on a BB06 dual graph.
// Virtual edges close geometry only. No virtual street access, ownership
// reassignment, new destruction, allocation of identities or Apply authority.
import {observeP6PropertyFit} from './ares-p6-property-fit.mjs';
import {observeP6ParcelReshapes} from './ares-p6-parcel-reshapes.mjs';
import {observeP6ParcelConflicts} from './ares-p6-parcel-conflicts.mjs';
import {observeP6CooperativeParcels} from './ares-p6-cooperative-parcels.mjs';
import {observeP6FixedBuildings} from './ares-p6-fixed-buildings.mjs';
import {observeP6RigidTranslations} from './ares-p6-rigid-translations.mjs';
import {observeP6RelocationCompatibility,observeP6RelocationExtension} from './ares-p6-relocation-compatibility.mjs';
import {observeP6RelocatedAccess} from './ares-p6-same-frontage-access.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK,segmentDistance} from '../../../src/core/placement.js';
import {pointInPolygon} from '../../../src/core/geometry.js';
import {distanceToSegment} from '../../../src/core/boundary.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';

const charge=(b,n)=>b.spend(Math.max(1,n));
const box=ring=>[Math.min(...ring.map(p=>p.x)),Math.min(...ring.map(p=>p.y)),Math.max(...ring.map(p=>p.x)),Math.max(...ring.map(p=>p.y))];
const meets=(a,z,m=0)=>a[0]<=z[2]+m&&a[2]>=z[0]-m&&a[1]<=z[3]+m&&a[3]>=z[1]-m;
const samePoint=(a,z)=>a&&z&&a.x===z.x&&a.y===z.y;
const width=r=>(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2;
function index(rows,b){const map=new Map();for(const row of rows){b.spend();if(map.has(row.id))throw Error('Duplicate Urban Renewal inventory');map.set(row.id,row);}return map;}
function sameRoad(a,z,oldNodes,nodes){return a&&z&&a.a===z.a&&a.b===z.b&&a.kind===z.kind&&samePoint(oldNodes.get(a.a),nodes.get(z.a))&&samePoint(oldNodes.get(a.b),nodes.get(z.b));}
export function urbanPhysicalEdges(physical,virtual,b){
 const nodes=index(physical.nodes,b),roads=index(physical.roads,b),edges=[];
 for(const r of roads.values()){
  b.spend();if(virtual.has(r.id))throw Error('Virtual edge in physical network');
  const a=nodes.get(r.a),z=nodes.get(r.b),margin=width(r);
  if(!a||!z||!Number.isFinite(margin))throw Error('Invalid physical street record');
  edges.push({id:r.id,a,z,margin,box:box([a,z])});
 }
 return {nodes,roads,edges};
}
// Check real street corridors, including terminal streets absent from faces.
export function urbanParcelClear(ring,edges,b){
 charge(b,ring.length);const bounds=box(ring);
 for(const e of edges){
  b.spend();const margin=e.margin+PROPERTY_SETBACK;
  if(!meets(bounds,e.box,margin))continue;
  charge(b,ring.length*2);
  if(pointInPolygon(e.a,ring)||pointInPolygon(e.z,ring))return false;
  for(let i=0;i<ring.length;i++){b.spend();if(segmentDistance(ring[i],ring[(i+1)%ring.length],e.a,e.z)<margin-1e-6)return false;}
 }
 return true;
}
// Exact proposal-only memo, scoped to one candidate trial. Every bind checks
// the full physical edge inventory; changed geometry invalidates all entries.
// Independent final verification never consumes this memo.
export function createUrbanParcelClearanceMemo(){
 let signature=null;const results=new Map();let hits=0,misses=0,resets=0;
 return Object.freeze({
  bind(edges,b){
   const key=aresReplayJson(edges,b);
   if(key!==signature){if(signature!==null)resets++;signature=key;results.clear();}
   return ring=>{
    const id=aresReplayJson(ring,b);b.spend();
    if(key!==signature)throw Error('Stale physical clearance memo binding');
    if(results.has(id)){hits++;return results.get(id);}
    misses++;const clear=urbanParcelClear(ring,edges,b);
    if(results.size<4096)results.set(id,clear);
    return clear;
   };
  },
  snapshot:()=>({hits,misses,resets,entries:results.size})
 });
}
export function urbanRouteClear(route,edges,b){
 const road=edges.find(e=>{b.spend();return e.id===route?.frontageRoadId;});
 if(!road||!Array.isArray(route.accessPath)||route.accessPath.length<2)return false;
 const path=route.accessPath;
 if(distanceToSegment(path.at(-1),road.a,road.z)>1e-6)return false;
 for(let i=1;i<path.length;i++){
  const a=path[i-1],z=path[i],bounds=box([a,z]);
  for(const e of edges){
   b.spend();if(e.id===road.id||!meets(bounds,e.box,e.margin))continue;
   if(segmentDistance(a,z,e.a,e.z)<e.margin-1e-6)return false;
  }
 }
 return true;
}
// Bind BB06 ancestry to raw old ownership. This is a conservative scope
// inventory, not the P6 exact topology identity/assembly authorization.
export function observeUrbanRenewal(city,physical,extraction,ancestry,virtual,b,{complete=null,terminal=null,optimize=false,clearanceMemo=null,failedMemo=null,onStage=null}={}){
 const report={status:'refused',reason:null,authority:'none',landVerified:false,stages:[],counts:{properties:city.properties.length,buildings:city.buildings.length},scope:[],selected:[],qualifiedLocalOwners:[]};
 const finish=(status,reason=null)=>{report.status=status;report.reason=reason;return report;};
 const stage=(name,fn,expected)=>{
  const start=b.snapshot().work;report.activeStage=name;
  let v;try{v=fn();}finally{onStage?.(name,b.snapshot().work-start);}
  report.stages.push({name,status:v.status,reason:v.reason??null,work:b.snapshot().work-start,...(v.counts?{counts:v.counts}:{})});
  if(v.status!==expected)return null;return v;
 };
 try{
  if(!extraction?.valid||!ancestry?.valid)return finish('refused','unqualified-arrangement');
  const {nodes,roads,edges}=urbanPhysicalEdges(physical,virtual,b);
  const terminalRows=new Map(),terminalIds=new Set();
  if(terminal){
   if(terminal.baseline?.status!=='terminal-frontage-observed'||terminal.adaptation?.status!=='terminal-parcel-adaptation-observed')return finish('refused','unqualified-terminal-portfolio');
   for(const id of terminal.roadIds){b.spend();if(!roads.has(id)||virtual.has(id))throw Error('Invalid physical terminal');terminalIds.add(id);}
   for(const row of terminal.baseline.rows){b.spend();if(terminalRows.has(row.id))throw Error('Duplicate terminal owner');terminalRows.set(row.id,row);}
   report.counts.terminalOwners=terminalRows.size;
  }
  const oldNodes=index(city.nodes,b),oldRoads=index(city.roads,b),blocks=index(city.blocks,b),properties=index(city.properties,b),plots=index(city.plots,b),buildings=index(city.buildings,b);
  const faces=new Map(),successors=new Map(),changed=new Set(blocks.keys());
  for(const f of extraction.faces){b.spend();if(f.kind==='block')faces.set(f.key,f);}
  for(const l of ancestry.faces){
   b.spend();const f=faces.get(l.key);if(!f)throw Error('Missing BB06 face');
   for(const pred of l.predecessors){b.spend();if(!blocks.has(pred.id))throw Error('Unknown BB06 predecessor');if(!successors.has(pred.id))successors.set(pred.id,[]);successors.get(pred.id).push(f.key);}
   const old=blocks.get(l.identityCandidate);
   if(old&&old.vertices.length===f.vertices.length){
    const ids=new Set(old.vertices);
    charge(b,f.vertices.length);
    if(f.vertices.every(id=>ids.has(id)&&samePoint(oldNodes.get(id),nodes.get(id))))changed.delete(old.id);
   }
  }
  const changedEdges=edges.filter(e=>{b.spend();return !sameRoad(oldRoads.get(e.id),roads.get(e.id),oldNodes,nodes);});
  const rows=[],missing=[],unmapped=[],alternate=[];
  for(const p of properties.values()){
   b.spend();if(!blocks.has(p.blockId))throw Error('Unknown old property block');
   const keys=successors.get(p.blockId)??[];
   const points=[...p.boundary];
   let missingReference=!roads.has(p.frontageRoadId);
   for(const id of p.plotIds){b.spend();const q=plots.get(id);if(!q||q.propertyId!==p.id)throw Error('Invalid plot owner');if(!roads.has(q.frontageRoadId))missingReference=true;}
   for(const id of p.buildingIds){b.spend();const q=buildings.get(id);if(!q||q.propertyId!==p.id)throw Error('Invalid building owner');if(!roads.has(q.frontageRoadId))missingReference=true;points.push(...(q.accessPath??[]));}
   charge(b,points.length);const bounds=box(points);
   const touched=changedEdges.some(e=>{b.spend();return meets(bounds,e.box,e.margin+PROPERTY_SETBACK);});
   if(!changed.has(p.blockId)&&!missingReference&&!touched&&sameRoad(oldRoads.get(p.frontageRoadId),roads.get(p.frontageRoadId),oldNodes,nodes))continue;
   report.scope.push(p.id);
   if(!keys.length){unmapped.push(p.id);continue;}
   if(missingReference){
    missing.push(p.id);
    const options=new Set();
    for(const key of keys)for(const id of faces.get(key).roadIds){b.spend();if(roads.has(id)&&!virtual.has(id))options.add(id);}
    alternate.push({id:p.id,physicalRoadIds:[...options],permission:'not-granted',geometry:'not-tested'});
    // Hold unresolved original geometry as an obstacle; no frontage switch.
    continue;
   }
   if(terminal&&(terminalRows.has(p.id)||terminalIds.has(p.frontageRoadId)))continue;
   rows.push({id:p.id,oldBlockId:p.blockId,candidateKeys:keys});
  }
  Object.assign(report.counts,{affected:report.scope.length,context:properties.size-report.scope.length,missingFrontage:missing.length,unmapped:unmapped.length,sameFrontageScope:rows.length});
  report.missingFrontage=missing;report.unmapped=unmapped;report.alternateFrontageInventory=alternate;
  // P6 geometry requires aligned face edges; scratch seams are conservatively
  // treated as clearance edges here, never as frontage candidates.
  const fit=stage('property-fit',()=>observeP6PropertyFit(city,extraction,{status:'matched',authority:'none',rows},b),'property-fit-observed');
  if(!fit)return finish('refused','property-fit');
  const reshapes=stage('parcel-reshape',()=>observeP6ParcelReshapes(city,extraction,fit,b,{stageCharges:true,failedMemo}), 'parcel-reshape-observed');
  if(!reshapes)return finish('refused','parcel-reshape');
  if(terminal){
   report.counts.ordinaryProposalOwners=reshapes.rows.filter(r=>{b.spend();return r.options.length||r.conditionalOptions.length;}).length;
   let added=0;
   for(const r of terminal.adaptation.rows){
    b.spend();const p=properties.get(r.id),prior=terminalRows.get(r.id);
    if(!p||!prior||prior.roadId!==r.roadId||p.frontageRoadId!==r.roadId||!terminalIds.has(r.roadId))throw Error('Invalid terminal proposal owner');
    if(!r.options.length)continue;
    const options=[],conditionalOptions=[];
    for(const o of r.options){
     b.spend();const f=faces.get(o.key),road=roads.get(r.roadId);
     if(o.authority!=='none'||o.frontageRoadId!==r.roadId||!f||!terminal.geometry({...p,boundary:o.boundary},road,nodes.get(road.a),nodes.get(road.b),f,b).valid)throw Error('Invalid terminal proposal geometry');
     (o.requiresRigidPlacement?conditionalOptions:options).push({...o,family:'terminal-affine'});
    }
    reshapes.rows.push({id:r.id,classification:'reshaped',options,conditionalOptions});added++;
   }
   report.counts.terminalProposalOwners=added;
  }
  // Filter ordinary AND conditional options with the independent physical
  // street-clearance check before any cooperative search.
  let rejected=0;
  const clearParcel=clearanceMemo?clearanceMemo.bind(edges,b):ring=>urbanParcelClear(ring,edges,b);
  for(const row of reshapes.rows){
   b.spend();
   const keep=o=>{b.spend();if(!roads.has(o.frontageRoadId)||virtual.has(o.frontageRoadId))throw Error('Virtual frontage proposal');const ok=clearParcel(o.boundary);if(!ok)rejected++;return ok;};
   row.options=row.options.filter(keep);row.conditionalOptions=row.conditionalOptions.filter(keep);
  }
  report.counts.physicalClearanceRejected=rejected;
  const conflicts=stage('parcel-conflicts',()=>observeP6ParcelConflicts(city,reshapes,b),'parcel-conflicts-observed');
  if(!conflicts)return finish('refused','parcel-conflicts');
  const cooperative=stage('cooperative-parcels',()=>observeP6CooperativeParcels(reshapes,conflicts,b),'cooperative-parcels-observed');
  if(!cooperative)return finish('refused','cooperative-parcels');
  const fixed=stage('fixed-buildings',()=>observeP6FixedBuildings(city,reshapes,cooperative,b),'fixed-buildings-observed');
  if(!fixed)return finish('refused','fixed-buildings');
  const rigid=stage('rigid-buildings',()=>observeP6RigidTranslations(city,reshapes,fixed,b,{reuseTransforms:optimize}),'rigid-translations-observed');
  if(!rigid)return finish('refused','rigid-buildings');
  if(optimize)report.transformMemo=rigid.memoStats;
  const compatibility=stage('relocation-compatibility',()=>observeP6RelocationCompatibility(city,reshapes,rigid,b),'relocation-compatibility-observed');
  if(!compatibility)return finish('refused','relocation-compatibility');
  const extended=stage('relocation-extension',()=>{
   // The existing combined P6 selector has already proved a compatible
   // choice for every candidate-bearing owner, with all other originals held.
   // Use that joint choice rather than requiring a monotonic one-at-a-time move.
   if(terminal&&compatibility.cooperative.selection==='compatible-candidate-bearing-subset'){
    const witnesses=index(rigid.rows,b),base=index(reshapes.rows,b),selected=[];
    for(const s of compatibility.cooperative.selected){
     b.spend();const w=witnesses.get(s.id)?.witness,r=base.get(s.id);
     if(!r)throw Error('Missing combined parcel owner');
     if(w){if(s.index!==0||w.key!==s.key)throw Error('Invalid combined rigid selection');selected.push({id:s.id,key:s.key,index:w.optionIndex,kind:'relocated'});}
     else selected.push({id:s.id,key:s.key,index:s.index,kind:'ordinary'});
    }
    const ids=new Set(selected.map(s=>s.id));charge(b,selected.length);
    const unresolved=reshapes.rows.filter(r=>{b.spend();return !ids.has(r.id);}).map(r=>r.id);
    const relocated=selected.filter(s=>{b.spend();return s.kind==='relocated';}).length;
    report.combinedSelection='joint-P6-choice';
    return {status:'relocation-extension-observed',authority:'none',selected,unresolved,counts:{ordinary:selected.length-relocated,relocated,unresolved:unresolved.length}};
   }
   if(terminal)report.combinedSelection='monotonic-P6-fallback';
   return observeP6RelocationExtension(city,reshapes,rigid,cooperative,compatibility,b);
  },'relocation-extension-observed');
  if(!extended)return finish('refused','relocation-extension');
  report.selected=extended.selected.map(s=>({id:s.id,key:s.key,kind:s.kind}));
  const physicalExtraction={...extraction,graph:{nodesById:nodes,roadsById:roads},faces:extraction.faces.map(f=>({...f,roadIds:f.roadIds.filter(id=>roads.has(id))}))};
  let accessReshapes=reshapes,accessExtended=extended,finalFixed=fixed;
  const terminalOwners=new Map(),baselineRechecks=[];
  if(terminal){
   const base=index(reshapes.rows,b),selected=index(extended.selected,b);
   for(const s of extended.selected){
    b.spend();const p=properties.get(s.id),row=base.get(s.id),o=(s.kind==='ordinary'?row.options:row.conditionalOptions)[s.index];
    if(!o||o.key!==s.key||o.frontageRoadId!==p.frontageRoadId||!roads.has(o.frontageRoadId)||virtual.has(o.frontageRoadId))throw Error('Invalid combined selected frontage');
    if(terminalIds.has(o.frontageRoadId))terminalOwners.set(s.id,{key:s.key,roadId:o.frontageRoadId});
   }
   // Combined selector may choose a different ordinary parcel option;
   // independently recheck building occupancy for the actual selection.
   finalFixed=stage('combined-fixed-occupancy',()=>{
    const ordinary=extended.selected.filter(s=>{b.spend();return s.kind==='ordinary';});
    if(!optimize)return observeP6FixedBuildings(city,reshapes,{status:'cooperative-parcels-observed',authority:'none',selected:ordinary},b);
    const prior=index(cooperative.selected,b),same=new Set(),changedChoices=[];
    for(const s of ordinary){
     b.spend();const old=prior.get(s.id);
     if(old&&old.key===s.key&&old.index===s.index)same.add(s.id);else changedChoices.push(s);
    }
    report.counts.fixedOccupancyReused=same.size;
    report.counts.fixedOccupancyRechecked=changedChoices.length;
    const reused=fixed.rows.filter(q=>{b.spend();return same.has(q.propertyId);});
    if(!changedChoices.length)return {status:'fixed-buildings-observed',authority:'none',rows:reused};
    const changedIds=new Set(changedChoices.map(s=>s.id));charge(b,changedChoices.length);
    const subset={...reshapes,rows:reshapes.rows.filter(q=>{b.spend();return changedIds.has(q.id);})};
    const checked=observeP6FixedBuildings(city,subset,{status:'cooperative-parcels-observed',authority:'none',selected:changedChoices},b);
    if(checked.status!=='fixed-buildings-observed')return checked;
    return {...checked,rows:[...reused,...checked.rows]};
   },'fixed-buildings-observed');
   if(!finalFixed)return finish('refused','combined-fixed-occupancy');
   const baselineRows=[];
   for(const prior of terminal.baseline.rows){
    b.spend();if(!prior.status.startsWith('same-street-')||selected.has(prior.id))continue;
    const p=properties.get(prior.id),f=faces.get(prior.key),r=roads.get(prior.roadId);
    if(!p||!f||!r||p.frontageRoadId!==r.id||!terminalIds.has(r.id))throw Error('Invalid baseline terminal witness');
    if(base.has(p.id))throw Error('Unexpected overlap of adapted and retained terminal owners');
    if(!terminal.geometry(p,r,nodes.get(r.a),nodes.get(r.b),f,b).valid||!urbanParcelClear(p.boundary,edges,b))throw Error('Baseline geometry mismatch');
    baselineRows.push({id:p.id,options:[{key:prior.key,boundary:p.boundary,frontageRoadId:r.id,authority:'none'}]});
    baselineRechecks.push({id:p.id,key:prior.key,index:0,kind:'ordinary'});
    terminalOwners.set(p.id,{key:prior.key,roadId:r.id});
   }
   accessReshapes={...reshapes,rows:[...reshapes.rows,...baselineRows]};
   accessExtended={...extended,selected:[...extended.selected,...baselineRechecks]};
   report.counts.baselineTerminalRechecks=baselineRechecks.length;
  }
  const access=stage('physical-access',()=>observeP6RelocatedAccess(city,physicalExtraction,accessReshapes,rigid,accessExtended,b,{terminalOwners:terminal?terminalOwners:null}),'relocated-access-observed');
  if(!access)return finish('refused','physical-access');
  const fixedById=index(finalFixed.rows,b),accessById=index(access.rows,b);
  const routes=[],rejectedRoutes=[];
  for(const r of access.rows){
   b.spend();if(!r.route)continue;
   if(!roads.has(r.route.frontageRoadId)||virtual.has(r.route.frontageRoadId))throw Error('Virtual route destination');
   let clear=urbanRouteClear(r.route,edges,b);
   if(clear&&terminal){
    const choice=terminalOwners.get(r.propertyId);
    if(choice){const face=faces.get(choice.key);clear=r.route.accessPath.every((v,i,path)=>i===0||terminal.segmentInFace(path[i-1],v,face.polygon,b));}
   }
   (clear?routes:rejectedRoutes).push(r.id);
  }
  const routeIds=new Set(routes);
  for(const s of extended.selected){
   b.spend();const p=properties.get(s.id);
   if(p.buildingIds.every(id=>{b.spend();return routeIds.has(id)&&accessById.has(id)&&(s.kind==='relocated'||fixedById.get(id)?.classification==='fixedPreserved');}))report.qualifiedLocalOwners.push(s.id);
  }
  if(terminal){
   const local=new Set(report.qualifiedLocalOwners);charge(b,local.size);
   report.counts.terminalSelected=extended.selected.filter(s=>{b.spend();return terminalOwners.has(s.id);}).length;
   report.counts.terminalLocal=extended.selected.filter(s=>{b.spend();return terminalOwners.has(s.id)&&local.has(s.id);}).length;
   report.counts.ordinaryLocal=local.size-report.counts.terminalLocal;
   report.counts.baselineTerminalRechecked=baselineRechecks.filter(s=>{b.spend();const p=properties.get(s.id);return p.buildingIds.every(id=>{b.spend();return routeIds.has(id);});}).length;
   report.counts.baselineTerminalRefused=baselineRechecks.length-report.counts.baselineTerminalRechecked;
   report.terminalLocalOwners=report.qualifiedLocalOwners.filter(id=>{b.spend();return terminalOwners.has(id);});
  }
  Object.assign(report.counts,{selected:extended.selected.length,rigidSelected:extended.counts.relocated,physicalRoutes:routes.length,physicalRouteRefusals:rejectedRoutes.length,localOwners:report.qualifiedLocalOwners.length});
  report.physicalRouteRefusals=rejectedRoutes;
  // Local witnesses only, not a complete-city candidate or certified
  // unaffected inventory. No ID assignment, missing-frontage changes or Apply.
  report.activeStage=null;
  if(complete)report.completeCandidate=complete({reshapes,fixed:finalFixed,rigid,extended,access,baselineRechecks});
  const serialized=aresReplayJson(report,b);charge(b,Math.ceil(utf8Size(serialized)/64));
  return finish('local-witnesses-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

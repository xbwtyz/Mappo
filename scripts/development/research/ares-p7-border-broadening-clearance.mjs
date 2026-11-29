// BB04A/B: detached outline refusals and complete road stroke containment. No Apply.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {envelope,localOutwardExtension} from './ares-p7-boundary-expansion.mjs';
import {reclaimOutlineArcs} from './ares-p7-boundary-reclaim.mjs';
import {projectPhysicalGraph} from './ares-p7-border-broadening.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {classifyRoad,iterateRoadGraph} from '../../../src/core/road-graph.js';
import {validateBoundary,insideOrOn,segmentCuts,lerpPoint} from '../../../src/core/boundary.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const same=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
const area=x=>Math.abs(polygonSignedArea(x));
const summary=g=>({valid:g.valid,components:g.components.length,componentSizes:g.components.map(c=>c.length).sort((a,b)=>b-a),issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size});
function witness(a,z,ring,b){
 b.spend(ring.length*2);if(!insideOrOn(a,ring))return a;if(!insideOrOn(z,ring))return z;
 const cuts=[0,1];for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 b.spend(Math.max(1,cuts.length*Math.ceil(Math.log2(cuts.length+1))));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){b.spend(ring.length);const q=lerpPoint(a,z,(cuts[i-1]+cuts[i])/2);if(!insideOrOn(q,ring))return q;}return null;
}
function oracle(city,b){
 b.spend(Math.max(1,city.nodes.length+city.roads.length));const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
import {STREET_WIDTHS,STREET_EDGE_WIDTH,segmentDistance} from '../../../src/core/placement.js';
import {buildingExteriorRingsS10} from '../../../src/core/building-geometry-adapter-s10.js';
const eps=1e-6;
export function strokeFits(a,z,radius,ring,b){
 if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid road stroke radius');
 if(!fixedOutlineSegment(a,z,ring,b))return false;
 for(let i=0;i<ring.length;i++){b.spend();if(segmentDistance(a,z,ring[i],ring[(i+1)%ring.length])<radius-eps)return false;}
 return true;
}
export function strokeSupport(a,z,radius){
 // Convex hull of endpoint squares conservatively contains a round-capped stroke.
 const d=radius+1e-4;return [a,z].flatMap(p=>[-d,d].flatMap(x=>[-d,d].map(y=>({x:p.x+x,y:p.y+y}))));
}
export function boundingRectangle(points,b){
 b.spend(Math.max(1,points.length));let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const p of points){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);}
 return [{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
}
function outlineError(ring,b){
 b.spend(Math.max(1,8*ring.length*ring.length));
 try{validateBoundary(ring);return null;}catch(e){return e.message;}
}
function polygonFits(ring,outer,b){
 if(!Array.isArray(ring)||ring.length<3)throw Error('Missing preserved polygon');
 return ring.every((p,i)=>fixedOutlineSegment(p,ring[(i+1)%ring.length],outer,b));
}
function compact(ring,points,b){
 // Remove nearly coincident hull vertices only by proposing a new outline;
 // subsequent full containment is mandatory. Never silently accept shrinkage.
 const out=[];for(const p of ring){b.spend();if(!out.length||Math.hypot(p.x-out.at(-1).x,p.y-out.at(-1).y)>=1e-5)out.push(p);}
 if(out.length>1&&Math.hypot(out[0].x-out.at(-1).x,out[0].y-out.at(-1).y)<1e-5)out.pop();
 return out;
}
export async function measureEnvelopeClearance(id,{research=false}={}){
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',row=boundaryCorpus(m).find(r=>r.id===id);
 if(!row&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const lock=p7TournamentLock(id),{project,context}=materializeP7TournamentCase(id),city=project.city,source=sha(project);
 if(source!==lock.source||row&&row.source!==source)throw Error('Frozen source mismatch.');
 const read=(name,run,head,job)=>{
  const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/'+name+'-'+run+'-'+m+'.json',import.meta.url),'utf8'));
  if(e.version!==1||e.source!==head||e.runId!==run||e.completenessJob!==job)throw Error('Archive identity mismatch');
  const r=e.rows.find(x=>x.id===id);if(!r||r.source!==source||r.authority!=='none'||r.delta!==null)throw Error('Archive source mismatch');return r;
 };
 const prior=read('p7-virtual-topology',46224939372,'bb9e744e1eb959ded75b58fd6f092bb00ee7d4e4',141228187227).trials.find(t=>t.mode==='frontage-and-connectivity');
 const previous=read('p7-adaptive-envelope',46225393640,'a3dc967007f2b892e22907a97c8c3f84c9ff9c92',141229600383);
 if(prior?.status!=='measured'||prior.missingFrontageIds.length||previous.status!=='measured')throw Error('Incumbent evidence mismatch');
 const root=createLareBudget(limits,{ceiling:limits}),trials=[];let diagnostic=null,inventory=null;
 const finish=(status,reason=null)=>{if(sha(project)!==source)throw Error('Source mutated.');return riFreeze({id,source,control,status,reason,authority:'none',delta:null,diagnostic,inventory,trials,stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set(),virtual=new Set(prior.virtualOnlyIds),retained=new Set(prior.retainedRingIds);
  root.spend(city.nodes.length+city.roads.length);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}if((virtual.has(r.id)||retained.has(r.id))&&(selected.has(r.id)||classifyRoad(r).reasons.join('|')!=='boundary'))throw Error('Unsafe ring classification');}
  const off=context.operation.geometry.offset,nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:off.x===0?n.x:n.x+off.x,y:off.y===0?n.y:n.y+off.y}:n);
  const roads=city.roads.filter(r=>!virtual.has(r.id)).map(r=>{if(!retained.has(r.id))return r;const {boundary,...rest}=r;return rest;});
  const physical=projectPhysicalGraph(nodes,roads,root),index=new Map(physical.nodes.map(n=>[n.id,n])),ids=new Set(roads.map(r=>r.id));
  if(![...selected].every(id=>ids.has(id)))throw Error('Selected road lost');
  const g=buildP6BudgetedRoadGraph(physical,root);
  if(!same(summary(g),prior.physicalAfter)||!same(summary(g),summary(oracle(physical,root))))throw Error('Physical replay mismatch');
  const fingerprint=sha(physical),original=city.survey.boundary;
  for(const t of previous.trials.filter(t=>t.status==='outline-feasible-only'))if(t.physicalFingerprint!==fingerprint)throw Error('BB03 physical fingerprint mismatch');
  const strokes=roads.map(r=>{root.spend();const radius=(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2;if(!Number.isFinite(radius)||radius<=0)throw Error('Unknown road width');return {id:r.id,a:index.get(r.a),z:index.get(r.b),radius};});
  const footprints=[];for(const building of city.buildings){root.spend();const rings=buildingExteriorRingsS10(building);if(!rings.length)throw Error('Building exterior missing');for(const ring of rings){root.spend(Math.max(1,ring.length));footprints.push({id:building.id,ring});}}
  const support=[...original];for(const s of strokes){root.spend(8);support.push(...strokeSupport(s.a,s.z,s.radius));}
  for(const f of footprints)for(const p of f.ring){root.spend();support.push(p);}
  inventory={physicalRoads:roads.length,buildings:city.buildings.length,exteriors:footprints.length,physicalFingerprint:fingerprint,connected:g.components.length===1,graphOnly:g.valid,conflicts:g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)).length};
  const best=previous.trials.filter(t=>t.status==='outline-feasible-only').sort((a,b)=>a.addedAreaRatio-b.addedAreaRatio)[0];
  const oldHull=envelope([...original,...physical.nodes],root);
  diagnostic={oldHullVertices:oldHull.length,oldHullError:outlineError(oldHull,root),minEdge:Math.min(...oldHull.map((p,i)=>Math.hypot(p.x-oldHull[(i+1)%oldHull.length].x,p.y-oldHull[(i+1)%oldHull.length].y))),priorFeasible:!!best};
  if(!best&&diagnostic.oldHullError===null)throw Error('BB03 refusal did not replay');
  for(const strategy of ['previous-centerline','stroke-hull','stroke-rectangle']){
   const b=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={strategy,status:'refused',reason:null};trials.push(t);
   try{
    b.expand();
    let ring=strategy==='previous-centerline'?best?.outline:strategy==='stroke-hull'?envelope(support,b):boundingRectangle(support,b);
    if(!ring){t.reason='no-prior-feasible-outline';continue;}
    let error=outlineError(ring,b);
    if(error&&strategy==='stroke-hull'){const next=compact(ring,support,b);if(next.length>=3){const e=outlineError(next,b);if(!e){ring=next;error=null;t.compacted=true;}}}
    if(error){t.reason='invalid-outline';t.validationError=error;continue;}
    t.outline=ring;t.areaBefore=area(original);t.areaAfter=area(ring);t.addedAreaRatio=(t.areaAfter-t.areaBefore)/t.areaBefore;
    t.originalContained=polygonFits(original,ring,b)&&t.areaAfter>=t.areaBefore-eps;
    t.centerlineEscapes=[];t.strokeEscapes=[];t.footprintEscapes=[];
    for(const s of strokes){b.spend();if(!fixedOutlineSegment(s.a,s.z,ring,b))t.centerlineEscapes.push(s.id);if(!strokeFits(s.a,s.z,s.radius,ring,b))t.strokeEscapes.push(s.id);}
    for(const f of footprints){b.spend();if(!polygonFits(f.ring,ring,b))t.footprintEscapes.push(f.id);}
    if(!t.originalContained||t.centerlineEscapes.length||t.strokeEscapes.length||t.footprintEscapes.length){t.reason='containment-refused';continue;}
    // Independently check all conservatively padded endpoint supports for new convex proposals.
    if(strategy!=='previous-centerline'){for(const p of support){b.spend(ring.length);if(!insideOrOn(p,ring)){t.reason='support-refused';break;}}if(t.reason)continue;}
    t.status='clearance-feasible-only';t.physicalFingerprint=fingerprint;
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t.reason='budget-exhausted:'+e.resource;}
   finally{t.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

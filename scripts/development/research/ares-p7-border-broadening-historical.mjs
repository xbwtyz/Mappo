import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
// BB05B: replay historical verified road candidates, then separate envelope.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {measureBoundaryAnchorRelaxation} from './ares-p7-boundary-anchor-relax.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
const shape=g=>({valid:g.valid,issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size,components:g.components.length});
const edge=(a,z)=>a<z?a+'|'+z:z+'|'+a;
const conflict=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
function oracle(city,b){
 charge(b,city.nodes.length+city.roads.length);const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
 if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
function onRing(p,ring,b){charge(b,ring.length);return ring.some((a,i)=>distanceToSegment(p,a,ring[(i+1)%ring.length])<1e-6);}
function segmentOnRing(a,z,ring,b){
 if(!onRing(a,ring,b)||!onRing(z,ring,b))return false;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1))*8);cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++)if(!onRing(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),ring,b))return false;
 return true;
}


const topology=i=>['orphan-junction','dangling-junction','disconnected-graph','protected-terminal-corridor'].includes(i.code);
const penalty=g=>Math.max(0,g.components.length-1)*4+g.issues.filter(topology).length;
const keys=g=>new Set(g.issues.filter(conflict).map(i=>i.code+':'+[...i.roadIds].sort(cmp).join('|')));
function read(m,kind,identity){
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-'+kind+'-'+identity.run+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==identity.source||e.runId!==identity.run||e.completenessJob!==identity.job)throw Error('Connector archive identity mismatch.');
 return e;
}
function intersects(p,q,index,b){
 b.spend(8);const a=index.get(p.a),z=index.get(p.b),c=index.get(q.a),d=index.get(q.b);
 const shared=[p.a,p.b].filter(id=>id===q.a||id===q.b);
 if(shared.length===2)return true;
 if(Math.max(a.x,z.x)+1e-6<Math.min(c.x,d.x)||Math.max(c.x,d.x)+1e-6<Math.min(a.x,z.x)||Math.max(a.y,z.y)+1e-6<Math.min(c.y,d.y)||Math.max(c.y,d.y)+1e-6<Math.min(a.y,z.y))return false;
 const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
 return !!(ab.length||ba.length)&&(!shared.length||[...ab,...ba].some(t=>t>1e-9&&t<1-1e-9));
}
import {envelope} from './ares-p7-boundary-expansion.mjs';
import {projectPhysicalGraph} from './ares-p7-border-broadening.mjs';
import {chooseRingConnections} from './ares-p7-border-broadening-topology.mjs';
import {strokeFits,strokeSupport} from './ares-p7-border-broadening-clearance.mjs';
import {buildingExteriorRingsS10} from '../../../src/core/building-geometry-adapter-s10.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH} from '../../../src/core/placement.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
const area=p=>Math.abs(polygonSignedArea(p));
// Preserve completed projections, but never emit a partially evaluated arm
// without its own explicit refusal. No work or permission ceiling changes.
export function recordHistoricalBudgetRefusal(trial,error){
 if(!(error instanceof LareBudgetExceeded))throw error;
 const reason='budget-exhausted:'+error.resource;
 trial.reason=reason;
 for(const q of trial.projections){
  if(q.status==='refused'&&q.reason===null){q.reason=reason;q.budgetInterrupted=true;}
 }
}
export async function measureHistoricalEnvelope(id,{research=false,roadLiberation=false,royalReconstruction=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,source=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,trials:[]};
 if(source!==lock.source||historical&&historical.source!==source)throw Error('Source mismatch');
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const finish=(status,reason=null)=>{if(sha(project)!==source)throw Error('Source mutated');return riFreeze({id,source,control,status,reason,authority:'none',delta:null,trials,stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  let retention,outline,base,combined;
  if(fresh){
   retention=await freshPrior(root,id,measurePerimeterRetention);
   outline=await freshPrior(root,id,measureBoundaryReclaim);
   base=await freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true});
   combined=await freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true,looseyGooseyMode:'combined',relaxAdditionalProtections:true,...(roadLiberation?{roadLiberation:true,...(royalReconstruction?{royalReconstruction:true}:{})}:{})});
   for(const r of [retention,outline,base,combined]){
    if(r.source!==source||r.authority!=='none'||r.delta!==null)throw Error('Fresh road source mismatch');
    if(r.status!=='measured')return finish(r.status,r.reason);
   }
  }else{
  const readRow=(kind,identity)=>{const r=read(m,kind,identity).rows.find(x=>x.id===id);if(!r||r.source!==source)throw Error('Archived row source mismatch');return r;};
  retention=readRow('retention',{source:'c9eb95364a2bce35d2212e91b509ab6f1ed67530',run:46219162203,job:141210172717});
  outline=readRow('reclaim',{source:'bc14912f739c35578f9a3cab20b4b57586e2f7c1',run:46218274902,job:141207582663});
  base=readRow('anchor-relax',{source:'e1d2c6867ab59594177cff705da6c3aabc85b88d',run:46222381063,job:141220112185});
  const final=readRow('loosey-goosey',{source:'2dc4523f800f36fd28a50da2b025444c594de7af',run:46223135323,job:141222505004});
  if([retention,outline,base].some(r=>r.authority!=='none'||r.delta!==null||r.status!=='measured'))throw Error('Historical authority mismatch');
  combined=final.results.find(r=>r.mode==='combined');if(combined?.status!=='measured')throw Error('Combined archive missing');
  }
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set(),original=new Map(city.roads.map(r=>[r.id,r]));
  root.spend(city.roads.length+city.nodes.length);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const off=context.operation.geometry.offset,translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:off.x===0?n.x:n.x+off.x,y:off.y===0?n.y:n.y+off.y}:n);
  const frontage=new Set();for(const k of ['plots','properties','buildings'])for(const r of city[k]??[]){root.spend();if(r.frontageRoadId)frontage.add(r.frontageRoadId);}
  const footprints=city.buildings.flatMap(buildingExteriorRingsS10);
  for(const saved of combined.trials.filter(t=>t.verifiedGraph)){
   const remaining=root.snapshot();if(fresh&&(!remaining.remainingWork||!remaining.remainingExpansions))return finish('budget-refused','root');
    const b=createLareBudget({work:fresh?Math.min(4000000,remaining.remainingWork):4000000,stateExpansions:fresh?Math.min(16384,remaining.remainingExpansions):16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={strategy:saved.strategy,status:'refused',reason:null,historicalFingerprint:saved.fingerprint,projections:[]};trials.push(t);
   try{
    b.expand();const prior=retention.trials.find(x=>x.strategy===saved.strategy),proposal=outline.proposals.find(x=>x.strategy===saved.strategy),anchor=base.trials.find(x=>x.strategy===saved.strategy);
    if(!prior||!proposal||!anchor)throw Error('Missing historical geometry');
    const removed=new Set([...prior.removed,...saved.removedInterior]),reclass=new Set(prior.reclassified),retired=new Set([...prior.retired,...(saved.regionalRetiredNodes??[])]),offRing=new Set(proposal.perimeterRoadsOffNewOutline);
    const nodes=[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes];
    const roads=[...city.roads.filter(r=>!offRing.has(r.id)&&!removed.has(r.id)),...prior.addedRoads,...[...reclass].sort(cmp).filter(id=>!removed.has(id)).map(id=>{const {boundary,...r}=original.get(id);return r;}),...[...anchor.links,...anchor.repairLinks,...saved.additionalLinks].filter(r=>!saved.removedConnectors.includes(r.id))];
    if(sha({nodes,roads})!==saved.fingerprint)throw Error('Historical exact fingerprint mismatch');
    const historicalGraph=oracle({nodes,roads},b);if(!historicalGraph.valid||historicalGraph.components.length!==1)throw Error('Historical graph invalid');
    const oldIndex=new Map(nodes.map(n=>[n.id,n])),roadIds=new Set(roads.map(r=>r.id));
    for(const r of city.roads){b.spend();if((selected.has(r.id)||classifyRoad(r).reasons.some(x=>x!=='boundary'))&&!roadIds.has(r.id))throw Error('Protected historical road missing');}
    for(const id of moved){b.spend();if(!equal(oldIndex.get(id),translated.find(n=>n.id===id)))throw Error('Exact selected movement lost');}
    t.historicalVerified=true;
    const eligible=roads.filter(r=>classifyRoad(r).reasons.join('|')==='boundary'&&!selected.has(r.id));
    const optionalIds=new Set(eligible.map(r=>r.id));
    const mandatory=roads.filter(r=>!optionalIds.has(r.id)||frontage.has(r.id));
    const optional=eligible.filter(r=>!frontage.has(r.id));
    for(const mode of ['retain-all','selective']){
     const q={mode,status:'refused',reason:null};t.projections.push(q);
     const kept=new Set(mode==='retain-all'?eligible.map(r=>r.id):[...eligible.filter(r=>frontage.has(r.id)).map(r=>r.id),...chooseRingConnections(nodes,mandatory,optional,b)]);
     const physicalRoads=roads.filter(r=>!optionalIds.has(r.id)||kept.has(r.id)).map(r=>{if(!kept.has(r.id))return r;const {boundary,...rest}=r;return rest;});
     const physical=projectPhysicalGraph(nodes,physicalRoads,b),index=new Map(physical.nodes.map(n=>[n.id,n])),ids=new Set(physicalRoads.map(r=>r.id));
     const g=buildGraph(physical,b),independent=oracle(physical,b);
     if(!equal(shape(g),shape(independent)))throw Error('Physical graph mismatch');
     q.graphValid=g.valid&&g.components.length===1;q.components=g.components.length;q.retainedRing=kept.size;q.virtualizedRing=eligible.length-kept.size;
     q.missingFrontageIds=[...frontage].filter(id=>!ids.has(id)).sort(cmp);
     q.conflicts=g.issues.filter(conflict).length;q.fingerprint=sha(physical);
     if(!q.graphValid){q.reason='physical-graph-invalid';continue;}
     const strokes=physicalRoads.map(r=>({a:index.get(r.a),z:index.get(r.b),radius:(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2}));
     const support=[...city.survey.boundary];for(const s of strokes){b.spend(8);support.push(...strokeSupport(s.a,s.z,s.radius));}
     for(const ring of footprints){b.spend(ring.length);support.push(...ring);}
     const ring=envelope(support,b);b.spend(Math.max(1,ring.length*ring.length*8));
     try{validateBoundary(ring);}catch(e){q.reason='invalid-outline';q.validationError=e.message;continue;}
     if(!city.survey.boundary.every((p,i)=>fixedOutlineSegment(p,city.survey.boundary[(i+1)%city.survey.boundary.length],ring,b))||!strokes.every(s=>strokeFits(s.a,s.z,s.radius,ring,b))||!footprints.every(f=>f.every((p,i)=>fixedOutlineSegment(p,f[(i+1)%f.length],ring,b)))){q.reason='containment-refused';continue;}
     q.outline=ring;q.addedAreaRatio=(area(ring)-area(city.survey.boundary))/area(city.survey.boundary);
     q.status='graph-and-envelope-only';q.reason=null;
     // Existing frontage loss is disclosed, never treated as valid land.
     q.frontageReferencesPreserved=q.missingFrontageIds.length===0;
    }
    t.status='measured';
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;recordHistoricalBudgetRefusal(t,e);}
   finally{t.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}


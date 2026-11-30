import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
// BC03B — preserve original perimeter arcs in detached expansion envelopes. No city, road, land or Apply changes.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {envelope} from './ares-p7-boundary-expansion.mjs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryExpansion} from './ares-p7-boundary-expansion.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,insideOrOn,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limits={work:64000000,stateExpansions:262144};
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const cross=(a,z,p)=>(z.x-a.x)*(p.y-a.y)-(z.y-a.y)*(p.x-a.x);
const area=p=>Math.abs(polygonSignedArea(p));
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
function validateOutline(ring,b){
 charge(b,ring.length*ring.length*8);
 try{validateBoundary(ring);return true;}catch{return false;}
}
const key=p=>p.x+'|'+p.y;
function onRing(p,ring,b){charge(b,ring.length);return ring.some((a,i)=>distanceToSegment(p,a,ring[(i+1)%ring.length])<1e-6);}
function segmentOnRing(a,z,ring,b){
 if(!onRing(a,ring,b)||!onRing(z,ring,b))return false;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1))*8);cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++)if(!onRing(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),ring,b))return false;
 return true;
}
// Restore original concave arcs between consecutive retained original hull
// vertices. Each accepted splice is simple, contains the entire old outline,
// and preserves every changed road centerline. Full city road containment is
// checked again after the search. No claim of globally minimum expansion.
export function reclaimOutlineArcs(original,hull,changedSegments,b,report){
 const old=polygonSignedArea(original)<0?[...original].reverse():[...original];
 let ring=polygonSignedArea(hull)<0?[...hull].reverse():[...hull];
 const indices=new Map(old.map((p,i)=>[key(p),i])),options=[];
 for(let i=0;i<ring.length;i++){
  b.spend();const a=ring[i],z=ring[(i+1)%ring.length],s=indices.get(key(a)),e=indices.get(key(z));
  if(s===undefined||e===undefined||s===e)continue;
  const arc=[old[s]];
  for(let j=(s+1)%old.length;j!==e;j=(j+1)%old.length){b.spend();arc.push(old[j]);}
  arc.push(old[e]);
  if(arc.length<3)continue;
  const gain=-polygonSignedArea(arc);
  // On a CCW boundary, a concavity is clockwise against its hull chord.
  if(gain<=1e-8)continue;
  options.push({a:key(a),z:key(z),arc,gain});
 }
 charge(b,options.length*Math.ceil(Math.log2(options.length+1))*8);
 options.sort((a,z)=>z.gain-a.gain||cmp(a.a,z.a)||cmp(a.z,z.z));
 report.available=options.length;
 for(const o of options.slice(0,24)){
  const i=ring.findIndex(p=>key(p)===o.a);
  if(i<0||key(ring[(i+1)%ring.length])!==o.z)continue;
  b.expand();report.attempted++;
  const next=[...ring.slice(0,i+1),...o.arc.slice(1,-1),...ring.slice(i+1)];
  if(next.length>1200||!validateOutline(next,b)){report.invalid++;continue;}
  if(area(next)>=area(ring)-1e-8||area(next)<area(old)-1e-6){report.areaHeld++;continue;}
  if(!old.every((p,i)=>fixedOutlineSegment(p,old[(i+1)%old.length],next,b))){report.domainHeld++;continue;}
  if(!changedSegments.every(([a,z])=>fixedOutlineSegment(a,z,next,b))){report.roadHeld++;continue;}
  ring=next;report.accepted++;
  // Keep the last completely screened intermediate if search hits its cap.
  report.last=ring;
 }
 return ring;
}
export async function measureBoundaryReclaim(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,proposals:[]};
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,before=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source:before,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,proposals:[]};
 if(before!==lock.source||historical&&historical.source!==before)throw Error('Expansion source mismatch.');
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),proposals=[];
 let exact=null,prior=null,previous=null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Expansion source mutated.');return riFreeze({id,source:before,status,reason,control,authority:'none',delta:null,exact,prior,previous,proposals,stats:root.snapshot()});};
 try{
  if(fresh){
   const earlier=await freshPrior(root,id,measureBoundaryExpansion);
   if(earlier.source!==before||earlier.authority!=='none'||earlier.delta!==null)throw Error('Fresh expansion source mismatch.');
   if(earlier.status!=='measured')return finish(earlier.status,earlier.reason);
   prior=earlier.prior;
   previous=earlier.proposals.map(p=>({strategy:p.strategy,status:p.status,area:p.addedAreaRatio,off:p.perimeterRoadsOffNewOutline.length}));
  }else{
  const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-fixed-46217372285-'+m+'.json',import.meta.url),'utf8'));
  if(evidence.version!==1||evidence.source!=='cec8ddc461286ef5f843c4578729edf4c20a7cac'||evidence.runId!==46217372285||evidence.completenessJob!==141204745169)throw Error('Fixed-boundary evidence mismatch.');
  const row=evidence.rows.find(r=>r.id===id);
  if(!row||row.source!==before||row.authority!=='none'||row.delta!==null||row.status!=='measured')throw Error('Fixed-boundary source evidence mismatch.');
  prior={fraction:row.trials.find(t=>t.verifiedGraph)?.fraction??0,geometryFraction:row.geometry.maxTestedFraction};
  const expansion=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-expansion-46217764510-'+m+'.json',import.meta.url),'utf8'));
  if(expansion.version!==1||expansion.source!=='1cb1055040fa369b37f0b809702b445f47270ec2'||expansion.runId!==46217764510||expansion.completenessJob!==141205936837)throw Error('Expansion archive identity mismatch.');
  const earlier=expansion.rows.find(r=>r.id===id);
  if(!earlier||earlier.source!==before||earlier.authority!=='none'||earlier.delta!==null)throw Error('Expansion archive source mismatch.');
  previous=earlier.proposals.map(p=>({strategy:p.strategy,status:p.status,area:p.addedAreaRatio,off:p.perimeterRoadsOffNewOutline.length}));
  }
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  charge(root,city.nodes.length+city.roads.length+selected.size);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:n);
  const byId=new Map(nodes.map(n=>[n.id,n])),outline=city.survey.boundary,changed=city.roads.filter(r=>moved.has(r.a)||moved.has(r.b));
  const protectedChanges=perimeterViolations(city,{...city,nodes},root);
  const graph=buildGraph({nodes,roads:city.roads},root);
  const conflicts=graph.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code));
  exact={offset:{...offset},selected:[...selected].sort(cmp),moved:moved.size,protectedChanges,conflicts:conflicts.length,graphValid:graph.valid,perimeterConflicts:conflicts.filter(i=>i.roadIds.some(id=>city.roads.some(r=>r.id===id&&r.boundary))).length};
  if(protectedChanges.length)return finish('protected-change-held');
  for(const strategy of ['reclaimed-envelope','padded-reclaimed-envelope']){
   const remain=root.snapshot();if(fresh&&(!remain.remainingWork||!remain.remainingExpansions))return finish('budget-refused','root');
   const b=createLareBudget({work:Math.min(4000000,remain.remainingWork),stateExpansions:Math.min(16384,remain.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const result={strategy,status:'refused',reason:null,areaBefore:area(outline),areaAfter:null,addedAreaRatio:null,edits:0,reclaim:{available:0,attempted:0,accepted:0,invalid:0,areaHeld:0,domainHeld:0,roadHeld:0,capped:false},baseArea:null,basePerimeterOff:null,outline:null,remainingEscape:null,oldOutlineContained:false,perimeterRoadsOffNewOutline:[],graphValid:graph.valid,conflicts:conflicts.length,stats:null};
   proposals.push(result);
   try{
    // Unchanged nodes are already contained by the validated source outline.
    // Use original vertices plus exact translated nodes, avoiding spurious
    // nearly-collinear points from the original road network. The padded arm
    // adds two-unit squares at translated points; this is only a geometric
    // comparison, not a qualification of road width or building setbacks.
    const translated=nodes.filter(n=>moved.has(n.id));
    const points=[...outline,...translated];
    if(strategy==='padded-reclaimed-envelope')for(const n of translated)for(const dx of [-2,2])for(const dy of [-2,2]){b.spend();points.push({x:n.x+dx,y:n.y+dy});}
    b.expand();let ring=envelope(points,b);
    if(!validateOutline(ring,b)){result.reason='invalid-base-envelope';continue;}
    const changedSegments=changed.map(r=>[byId.get(r.a),byId.get(r.b)]);
    if(!outline.every((p,i)=>fixedOutlineSegment(p,outline[(i+1)%outline.length],ring,b))||!changedSegments.every(([a,z])=>fixedOutlineSegment(a,z,ring,b))){result.reason='base-envelope-containment-held';continue;}
    result.baseArea=area(ring);
    result.basePerimeterOff=city.roads.filter(r=>r.boundary&&!segmentOnRing(byId.get(r.a),byId.get(r.b),ring,b)).length;
    const remaining=b.snapshot();
    // Reserve half the original candidate allowance for independent final
    // containment and perimeter measurement. A capped reclaim remains usable
    // only if the last screened ring passes the final checks.
    const sub=createLareBudget({work:Math.min(2000000,Math.max(1,Math.floor(remaining.remainingWork/2))),stateExpansions:Math.min(8192,Math.max(1,remaining.remainingExpansions))},{parent:b,ceiling:LARE_PRESERVATION_LIMITS});
    const report={...result.reclaim,last:ring};
    try{ring=reclaimOutlineArcs(outline,ring,changedSegments,sub,report);}
    catch(err){if(!(err instanceof LareBudgetExceeded))throw err;ring=report.last;report.capped=true;}
    const {last,...counts}=report;result.reclaim=counts;result.edits=report.accepted;
    if(!validateOutline(ring,b)){result.reason='invalid-outline';continue;}
    result.areaAfter=area(ring);result.addedAreaRatio=(result.areaAfter-result.areaBefore)/result.areaBefore;
    result.oldOutlineContained=outline.every((p,i)=>fixedOutlineSegment(p,outline[(i+1)%outline.length],ring,b));
    if(!result.oldOutlineContained||result.areaAfter<result.areaBefore-1e-6){result.reason='old-domain-loss';continue;}
    result.remainingEscape=city.roads.filter(r=>!fixedOutlineSegment(byId.get(r.a),byId.get(r.b),ring,b)).map(r=>r.id);
    for(const r of city.roads){
     b.spend();if(!r.boundary)continue;
     const a=byId.get(r.a),z=byId.get(r.b);
     if(!segmentOnRing(a,z,ring,b))result.perimeterRoadsOffNewOutline.push(r.id);
    }
    result.outline=ring;
    if(result.remainingEscape.length){result.reason='remaining-segment-escape';continue;}
    result.status='outline-feasible-only';result.reason=null;
   }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;result.reason='budget-exhausted:'+err.resource;}
   finally{result.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


// BB05A: detached bounded obstruction repair. Reuse BC03G removal/reconnection strategy.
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
export async function measureAdaptiveRoadRepair(id,{research=false}={}){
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
 const clearance=read('p7-envelope-clearance',46226379273,'e8424252850020dc650e72e2941819d2aab637b5',141232566372);
 const chosen=clearance.trials.find(t=>t.strategy==='stroke-hull'&&t.status==='clearance-feasible-only');
 if(!chosen||clearance.status!=='measured')throw Error('BB04 clearance evidence missing');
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
  if(chosen.physicalFingerprint!==fingerprint)throw Error('Clearance graph fingerprint mismatch');
  const ring=chosen.outline;
  // Preserve all recorded frontage and unknown references, selected and
  // protected geometry, and every original junction. Only generated ordinary
  // minor roads with two original block incidences can be removed in this pilot.
  const knownFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
  const originalRoads=new Map(city.roads.map(r=>[r.id,r])),originalNodes=new Map(city.nodes.map(n=>[n.id,n]));
  const edge=(a,z)=>[a,z].sort().join('|');
  const conflict=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
  const key=i=>i.code+':'+i.roadIds.join('|')+':'+i.nodeIds.join('|');
  const conflictKeys=g=>new Set(g.issues.filter(conflict).map(key));
  const topologyKeys=g=>new Set(g.issues.filter(i=>!conflict(i)).map(key));
  const subset=(a,z)=>[...a].every(k=>z.has(k));
  const obstructions=new Set(g.issues.filter(conflict).flatMap(i=>i.roadIds)),refs=new Set(),blockEdges=new Map(),anchors=new Set();
  for(const r of roads){root.spend();if(classifyRoad(r).protected){anchors.add(r.a);anchors.add(r.b);}}
  for(const block of city.blocks){const v=block.vertices;for(let i=0;i<v.length;i++){root.spend();const k=edge(v[i],v[(i+1)%v.length]);blockEdges.set(k,(blockEdges.get(k)??0)+1);}}
  function scan(value,collection,owner,path){
   root.spend();
   if(typeof value==='string'&&obstructions.has(value)){if(!(collection==='roads'&&owner===value&&path==='id'))refs.add(value);}
   else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
  }
  for(const [collection,value] of Object.entries(city)){
   if(Array.isArray(value))for(let i=0;i<value.length;i++)scan(value[i],collection,value[i]?.id??String(i),'');
   else scan(value,collection,value?.id??collection,'');
  }
  const eligible=new Set(),held=[];
  for(const id of [...obstructions].sort()){
   root.spend();const r=originalRoads.get(id);let reason=null;
   if(!r||selected.has(id)||classifyRoad(r).protected||anchors.has(r.a)||anchors.has(r.b))reason='protected-selected-or-perimeter';
   else if(r.kind==='primary')reason='major-held';
   else if(refs.has(id))reason='recorded-reference-held';
   else if(Object.keys(r).some(k=>!knownFields.has(k))||[r.a,r.b].some(n=>Object.keys(originalNodes.get(n)).some(k=>!['id','x','y'].includes(k))))reason='opaque-record';
   else if(blockEdges.get(edge(r.a,r.b))!==2)reason='block-incidence-held';
   if(reason)held.push({id,reason});else eligible.add(id);
  }
  diagnostic={eligible:[...eligible],held,initialConflicts:conflictKeys(g).size};
  for(const mode of ['remove-only','remove-and-reconnect']){
   const b=createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const t={mode,status:'measured',reason:null,removed:[],links:[],graphTrials:0,geometryHeld:0,initialConflicts:conflictKeys(g).size};trials.push(t);
   let currentRoads=[...roads],current=g;
   try{
    const legal=(next,old)=>next.components.length===1&&subset(topologyKeys(next),topologyKeys(old))&&subset(conflictKeys(next),conflictKeys(old))&&conflictKeys(next).size<conflictKeys(old).size;
    while(conflictKeys(current).size&&t.graphTrials<24&&t.removed.length<16){
     const counts=new Map();for(const i of current.issues.filter(conflict))for(const rid of i.roadIds){b.spend();if(eligible.has(rid)&&!t.removed.includes(rid))counts.set(rid,(counts.get(rid)??0)+1);}
     const ranked=[...counts].sort((a,z)=>z[1]-a[1]||(a[0]<z[0]?-1:a[0]>z[0]?1:0));let improved=false;
     for(const [rid] of ranked){
      if(t.graphTrials>=24)break;
      b.expand();t.graphTrials++;
      const r=originalRoads.get(rid),attempt=currentRoads.filter(x=>x.id!==rid);
      let next=buildP6BudgetedRoadGraph({nodes:physical.nodes,roads:attempt},b),accepted=attempt,link=null;
      if(!legal(next,current)){
       if(mode==='remove-only'||t.links.length>=8||!subset(conflictKeys(next),conflictKeys(current))||conflictKeys(next).size>=conflictKeys(current).size)continue;
       const components=new Map();next.components.forEach((c,i)=>c.forEach(n=>components.set(n,i)));
       const needs=new Set(next.issues.filter(i=>['orphan-junction','dangling-junction'].includes(i.code)).flatMap(i=>i.nodeIds));
       const existing=new Set(attempt.map(x=>edge(x.a,x.b))),candidates=new Map();
       const a0=index.get(r.a),z0=index.get(r.b),maxLength=2*Math.hypot(a0.x-z0.x,a0.y-z0.y);
       for(const a of [r.a,r.b])for(const z of physical.nodes){
        b.spend();if(a===z.id||anchors.has(a)||anchors.has(z.id)||moved.has(z.id)||existing.has(edge(a,z.id))||edge(a,z.id)===edge(r.a,r.b))continue;
        if(components.get(a)===components.get(z.id)&&!needs.has(a)&&!needs.has(z.id))continue;
        const p=index.get(a),len=Math.hypot(p.x-z.x,p.y-z.y);if(len<1e-6||len>maxLength)continue;
        candidates.set(edge(a,z.id),{a,b:z.id,len,score:Number(components.get(a)!==components.get(z.id))*4+Number(needs.has(a))+Number(needs.has(z.id))});
       }
       const ordered=[...candidates.values()];b.spend(Math.max(1,ordered.length*Math.ceil(Math.log2(ordered.length+1))*8));ordered.sort((a,z)=>z.score-a.score||a.len-z.len||(edge(a.a,a.b)<edge(z.a,z.b)?-1:1));
       let tested=0;
       for(const q of ordered.slice(0,96)){
        if(t.graphTrials>=24||tested>=8)break;
        const radius=(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2;
        if(!strokeFits(index.get(q.a),index.get(q.b),radius,ring,b)){t.geometryHeld++;continue;}
        const id='BB-REPAIR-'+(t.links.length+1);if(originalRoads.has(id)||currentRoads.some(x=>x.id===id))throw Error('Repair identity collision');
        const proposed={id,a:q.a,b:q.b,kind:r.kind};
        b.expand();t.graphTrials++;tested++;
        const candidate=buildP6BudgetedRoadGraph({nodes:physical.nodes,roads:[...attempt,proposed]},b);
        if(!legal(candidate,current))continue;
        next=candidate;accepted=[...attempt,proposed];link=proposed;break;
       }
       if(!link)continue;
      }
      current=next;currentRoads=accepted;t.removed.push(rid);if(link)t.links.push(link);improved=true;break;
     }
     if(!improved)break;
    }
    // Replay removals and replacements from the frozen original physical
    // projection, with an independent graph verifier and full stroke test.
    const replay={nodes:physical.nodes,roads:[...roads.filter(r=>!t.removed.includes(r.id)),...t.links]};
    const check=oracle(replay,b);
    if(!same(summary(check),summary(current))||!subset(conflictKeys(check),conflictKeys(g))||check.components.length!==1||!subset(topologyKeys(check),topologyKeys(g)))throw Error('Independent repair mismatch');
    for(const r of replay.roads){b.spend();if(!strokeFits(index.get(r.a),index.get(r.b),(STREET_WIDTHS[r.kind]+STREET_EDGE_WIDTH)/2,ring,b))throw Error('Stroke escaped accepted proposal');}
    const ids=new Set(replay.roads.map(r=>r.id));
    if(![...selected].every(id=>ids.has(id))||t.removed.some(id=>!eligible.has(id)||refs.has(id)))throw Error('Protected road lost');
    t.conflicts=conflictKeys(check).size;t.components=check.components.length;t.verifiedGraph=check.valid;t.fingerprint=sha(replay);
    t.residual=check.issues.filter(conflict).map(i=>({code:i.code,roadIds:i.roadIds}));
   }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t.status='budget-refused';t.reason=e.resource;}
   finally{t.stats=b.snapshot();}
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

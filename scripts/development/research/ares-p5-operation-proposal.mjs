// D-07.2D2: bounded operation-bound P5 proposal search. No frozen recipe
// lookup, candidate construction or independent audit dispatch here.
// A ready proposal has no authority. Existing wrapper owns all admission,
// construction, audit and shared budget and refusal handling.
import {pairsFor,reformCoverTrial} from './ares-p4-operation-hybrid.mjs';
import {projectCyclic,cyclicTargets,measureConnectedMinimum} from './ares-p5-holdout-cyclic.mjs';
import {reformRotationCoverGroups,rotationTriplets,projectRotation} from './ares-p5-holdout-rotation.mjs';
import {angularLineProposals,localAngularLines} from './ares-p5-holdout-local-angular.mjs';
import {insideOrOn} from '../../../src/core/boundary.js';
import {classifyP5Contact} from './ares-p5-topology-contract.mjs';
import {iterateRoadGraph} from '../../../src/core/road-graph.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riCompare} from '../../../src/core/road-impact-model.js';
import {plazaRecoveryOrder,samePlazaRecoveryOrder} from './ares-p5-operation-scope.mjs';
const sort=xs=>[...xs].sort(riCompare);
function graph(city,b){
 b.spend(city.nodes.length+city.roads.length);const it=iterateRoadGraph(city);let paid=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>paid)b.spend(s.value.work-paid);return s.value;}if(s.value.stage==='road-graph-intersections'){b.spend(64);paid+=64;}else b.spend();}}finally{it.return();}
}
export function searchP5OperationProposal(x,offset,b,base,diversified,residual,finish){
  const {g,positions,city,orders,writable}=x,limit=Math.hypot(offset.x,offset.y);
  if(!x.selectedClosure)return finish('refused','selected-closure');
  const mandatory=x.mandatoryFor('plaza-attached'),clauses=[...mandatory.map(p=>p.movable),...x.rotation.map(r=>r.eligible)];
  const minimum=measureConnectedMinimum(clauses,x.adj,b);base.minimum=minimum;
  if(minimum.status!=='exact'||minimum.minimum>8)return finish('refused','necessary-cover-not-established');
  let ids=minimum.witness;
  if(ids.some(id=>!writable.has(id))||!clauses.every(c=>c.some(id=>ids.includes(id))))throw Error('Invalid coordinated cover.');
  const affectedFor=group=>{const affected=new Set([...positions.keys(),...group]);
   for(const id of [...affected])for(const v of g.adjacency.get(id)){b.spend();affected.add(v);}return sort(affected);};
  let affectedIds=affectedFor(ids);
  const point=n=>({x:n.x,y:n.y}),seen=new Set(),seenLocal=new Set();
  const scope=points=>ids.every(id=>{b.spend(4+city.survey.boundary.length);const old=g.nodesById.get(id),p=points.get(id);return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=100000&&Math.abs(p.y)<=100000&&Math.hypot(p.x-old.x,p.y-old.y)<=limit&&(p.x!==old.x||p.y!==old.y)&&insideOrOn(p,city.survey.boundary);});
  const rotation=pos=>affectedIds.filter(id=>{b.spend();return !samePlazaRecoveryOrder(orders.get(id),plazaRecoveryOrder(g,id,pos,b));});
  // A continuous tie-break among equal discrete cyclic failure counts.
  // It only ranks research proposals; the full exact gate remains mandatory.
  const angularCost=(pos,changed)=>{
   let cost=0;
   for(const id of changed){
    const n=pos.get(id)??g.nodesById.get(id),prior=orders.get(id);
    const actual=prior.map(rid=>{b.spend(4);const r=g.roadsById.get(rid),v=r.a===id?r.b:r.a,p=pos.get(v)??g.nodesById.get(v);return {rid,angle:Math.atan2(p.y-n.y,p.x-n.x)};});
    for(const t of cyclicTargets(prior,actual,b)){b.spend();cost+=t.delta*t.delta;}
   }
   return cost;
  };
  const better=(a,c)=>!c||a.score<c.score||residual&&a.score===c.score&&a.angular<c.angular;
  const full=points=>{
   if(base.attempts>=47||base.attempts+base.localProbes>=255)return null;
   const key=JSON.stringify(ids.map(id=>[id,points.get(id)]));b.spend(1+ids.length);if(seen.has(key))return null;seen.add(key);b.expand();base.attempts++;
   if(!scope(points))return null;
   const pos=new Map([...positions,...points]),changed=rotation(pos);
   // Evaluate the exact graph even if angular constraints remain, so
   // the next coupled proposal can target both actual residual types.
   const candidate={...city,nodes:city.nodes.map(n=>{b.spend();return pos.has(n.id)?{...n,...pos.get(n.id)}:n;})},checked=graph(candidate,b);
   const bad=[],pairs=[],at=id=>pos.get(id)??g.nodesById.get(id);
   for(const issue of checked.issues){b.spend();
    if(!['unnormalized-crossing','overlapping-roads'].includes(issue.code)||issue.roadIds?.length!==2){bad.push(issue);continue;}
    const roadIds=sort(issue.roadIds),[a,c]=roadIds.map(id=>g.roadsById.get(id));b.spend(16);
    const kind=classifyP5Contact(at(a.a),at(a.b),at(c.a),at(c.b)).kind;
    if(kind!=='interior-interior'||!x.splitOK(a,'plaza-attached')||!x.splitOK(c,'plaza-attached')||![a.a,a.b,c.a,c.b].some(id=>pos.has(id)))bad.push(issue);
    pairs.push({code:issue.code,roadIds});
   }
   const feedback=pairsFor(g,bad.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)&&i.roadIds?.length===2),writable,b);
   const score=changed.length*100000+bad.length*1000+pairs.length;
   const item={points,changed,feedback,score,angular:residual?angularCost(pos,changed):0,ready:!changed.length&&!bad.length&&(checked.valid||pairs.length>0),pairs};
   if(better(item,base.best))base.best={score,rotation:changed.length,blocking:bad.length,contacts:pairs.length,...(residual?{angular:item.angular,group:[...ids],changed:[...changed],blockedPairs:feedback.map(p=>p.ids),neighbors:ids.map(id=>({id,old:point(g.nodesById.get(id)),point:point(points.get(id))}))}:{})};
   return item;
  };
  const local=(item,quota)=>{
   const vars=ids.filter(id=>item.feedback.some(p=>p.ends.includes(id))||item.changed.some(v=>v===id||[...g.adjacency.get(v)].includes(id)));
   const at=id=>item.points.get(id)??positions.get(id)??g.nodesById.get(id);
   const streams=vars.map(variable=>{
    const lines=localAngularLines(g,positions,item.points,residual?item.changed:affectedIds,variable,b);
    for(const p of item.feedback.filter(p=>p.ends.includes(variable))){const other=[...new Set(p.ends.filter(id=>id!==variable))];for(let i=0;i<other.length;i++)for(let j=i+1;j<other.length;j++){b.spend(4);lines.push([at(other[i]),at(other[j])]);}}
    if(residual){
     // Interleave distinct event lines instead of exhausting the first line.
     // A current-point projection on each obstruction gets a fair turn.
     const iterators=lines.map(line=>angularLineProposals(item.points.get(variable),g.nodesById.get(variable),limit,[line],b));
     iterators.push(angularLineProposals(item.points.get(variable),g.nodesById.get(variable),limit,[],b));
     const interleaved=function*(){let active=iterators;while(active.length){const next=[];for(const it of active){b.spend();const step=it.next();if(!step.done){yield step.value;next.push(it);}}active=next;}};
     return {variable,it:interleaved()};
    }
    return {variable,it:angularLineProposals(item.points.get(variable),g.nodesById.get(variable),limit,lines,b)};
   });
   const ranked=[];let count=0,active=true;
   while(active&&count<quota&&base.localProbes<192){active=false;for(const stream of streams){
    if(count>=quota||base.localProbes>=192||base.attempts+base.localProbes>=255)break;
    const step=stream.it.next();if(step.done)continue;active=true;count++;base.localProbes++;b.expand();
    const points=new Map(item.points);points.set(stream.variable,step.value);
    const key=JSON.stringify(ids.map(id=>[id,points.get(id)]));b.spend(1+ids.length);if(seenLocal.has(key)||!scope(points))continue;seenLocal.add(key);
    const pos=new Map([...positions,...points]),now=id=>pos.get(id)??g.nodesById.get(id);
    let remaining=0;for(const p of item.feedback){const [a,c]=p.ids.map(id=>g.roadsById.get(id));b.spend(16);if(classifyP5Contact(now(a.a),now(a.b),now(c.a),now(c.b)).kind!=='none')remaining++;}
    const changed=rotation(pos);
    ranked.push({points,score:changed.length*100000+remaining*1000,angular:residual?angularCost(pos,changed):0});
   }}
   ranked.sort((a,c)=>a.score-c.score||a.angular-c.angular);return ranked.slice(0,3);
  };
  let best=null,ready=null;
  if(residual)base.residual={rank:'discrete-plus-angular-severity',schedule:'breadth-then-focused',focusedRounds:0};
  const take=item=>{if(!item)return;if(item.ready&&(!ready||item.score<ready.score))ready=item;if(!best||item.score<best.score)best=item;};
  if(!ids.length)take(full(new Map()));
  // Reserve work for the one construction; this is a conservative
  // scheduling reserve, not an increased ceiling or guaranteed fit.
  for(let round=0;!diversified&&ids.length&&!ready&&round<12&&base.attempts<47&&b.snapshot().remainingWork>2500000;round++){
   const points=reformCoverTrial(g,positions,ids,best?.feedback.length?best.feedback:mandatory,offset,round,b,round%3&&best?best.points:null,8);
   projectCyclic(g,positions,points,affectedIds,orders,offset,round,b);take(full(points));
   if(!ready&&best&&round%2===1&&b.snapshot().remainingWork>2500000){
    for(const p of local(best,Math.min(48,192-base.localProbes))){if(ready||base.attempts>=47||b.snapshot().remainingWork<=2500000)break;take(full(p.points));}
   }
  }
  if(diversified&&ids.length&&!ready){
   // Enumerate bounded alternatives only in the existing admitted graph.
   // Select the smallest first, then diverse alternatives by differing IDs.
   const first=[...ids],cover=reformRotationCoverGroups(clauses,x.adj,b,8);
   const pool=cover.groups.filter(group=>JSON.stringify(group)!==JSON.stringify(first));
   const groups=[first];
   while(pool.length&&groups.length<6){
    const diversity=group=>Math.min(...groups.map(g=>group.filter(id=>!g.includes(id)).length+g.filter(id=>!group.includes(id)).length));
    pool.sort((a,c)=>{b.spend(1+a.length+c.length);return a.length-c.length||diversity(c)-diversity(a)||riCompare(JSON.stringify(a),JSON.stringify(c));});
    groups.push(pool.shift());
   }
   const states=groups.map(group=>{
    if(!group.length||group.length>8||new Set(group).size!==group.length||group.some(id=>!writable.has(id))||!clauses.every(c=>c.some(id=>group.includes(id))))throw Error('Invalid alternative cover.');
    const reached=new Set([group[0]]),q=[group[0]];
    for(const id of q)for(const v of x.adj.get(id)??[]){b.spend();if(group.includes(v)&&!reached.has(v)){reached.add(v);q.push(v);}}
    if(reached.size!==group.length)throw Error('Disconnected alternative cover.');
    const affected=affectedFor(group);
    return {group,affected,triplets:rotationTriplets(g,affected,new Set(group),b),best:null,attempts:0,probes:0};
   });
   base.diversified={available:cover.groups.length,enumerationLimited:cover.limited??false,groups:states.map(t=>({ids:t.group,attempts:0,probes:0,best:null})),selected:null};
   let selected=null;
   for(let round=0;round<12&&!ready&&base.attempts<47&&b.snapshot().remainingWork>2500000;round++){
    // Fair initial breadth, then allocate by best actual residual score.
    const rankedStates=[...states].sort((a,c)=>(a.best?.score??Infinity)-(c.best?.score??Infinity)||(residual?(a.best?.angular??Infinity)-(c.best?.angular??Infinity):0)||a.group.length-c.group.length||riCompare(JSON.stringify(a.group),JSON.stringify(c.group)));
    const order=round<2?states:residual?rankedStates.slice(0,round<4?3:2):rankedStates;
    if(residual&&round>=2)base.residual.focusedRounds++;
    for(const st of order){
     if(ready||base.attempts>=47||b.snapshot().remainingWork<=2500000)break;
     ids=st.group;affectedIds=st.affected;
     const prevAttempts=base.attempts,prevProbes=base.localProbes;
     const accept=item=>{if(!item)return;if(better(item,st.best))st.best=item;if(item.ready){ready=item;selected=st;}};
     const points=reformCoverTrial(g,positions,ids,st.best?.feedback.length?st.best.feedback:mandatory,offset,round,b,round%3&&st.best?st.best.points:null,8);
     // Alternate exact-cyclic projection with conservative pairwise
     // orientation assistance, never changing the actual cyclic gate.
     if(round%3===2)projectRotation(g,positions,points,st.triplets,offset,round,b);
     if(residual&&round>=3&&st.best&&round%3===0){
      // Additional bounded seed: interpolate each independent neighbor
      // toward its original position, with deterministic mixed weights.
      // Selected requested coordinates are never modified.
      for(let i=0;i<ids.length;i++){
       const id=ids[i],p=st.best.points.get(id),old=g.nodesById.get(id),k=[.35,.65,.9][(round+i)%3];b.spend(4);
       points.set(id,{x:old.x+(p.x-old.x)*k,y:old.y+(p.y-old.y)*k});
      }
     }
     projectCyclic(g,positions,points,affectedIds,orders,offset,round,b);accept(full(points));
     if(!ready&&st.best&&round>=1&&base.localProbes<192&&b.snapshot().remainingWork>2500000){
      const quota=Math.min(residual?(round<2?4:round<4?12:24):(round<3?8:16),192-base.localProbes);
      for(const p of local(st.best,quota).slice(0,residual?3:2)){if(ready||base.attempts>=47||b.snapshot().remainingWork<=2500000)break;accept(full(p.points));}
     }
     st.attempts+=base.attempts-prevAttempts;st.probes+=base.localProbes-prevProbes;
     const info=base.diversified.groups[states.indexOf(st)];info.attempts=st.attempts;info.probes=st.probes;info.best=st.best?.score??null;
    }
   }
   if(selected){ids=selected.group;affectedIds=selected.affected;base.diversified.selected=ids;}
  }
  if(aresReplayJson(x.f.project,b)!==x.before)throw Error('Coordinated source mutated.');
  if(!ready)return finish('refused','no-geometric-seed');
  const neighbors=ids.map(id=>({id,old:point(g.nodesById.get(id)),point:point(ready.points.get(id))}));
  return {neighbors,pairs:ready.pairs};
}

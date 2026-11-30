// Shared P4 retirement and restoration portfolio. Historical adapters own
// recipe lookup; operation callers supply internally admitted source/search/audit.
import {createSpatialOperation,spatialRefKey} from '../../../src/core/spatial-recovery-contract.js';
import {iterateLareSpatialRetirementEligibility} from '../../../src/core/reconciliation-demolition.js';
import {sreReducedRetirementBase} from '../../../src/core/spatial-recovery-road-adapter.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {iterateRoadGraph} from '../../../src/core/road-graph.js';
import {iterateRoadFaces,iterateRoadFaceIdentity} from '../../../src/core/road-faces.js';
import {iterateRoadImpact} from '../../../src/core/road-impact.js';
import {createSpatialDelta,reconstructSpatialDelta} from '../../../src/core/spatial-recovery-delta.js';
import {riEqual,riCompare} from '../../../src/core/road-impact-model.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
import {utf8Size} from '../../../src/data/project-format.js';
import {digestAresValueSync} from './ares-p7-operation-digest-sync.mjs';
import {finishMetered,deriveAdaptiveDraftChecked,verifyAdaptiveAssembly} from './ares-p7-operation-adaptive-verification.mjs';
import {buildP7OperationRoadCandidate} from './ares-p7-operation-road-records.mjs';
const need=(ok,message)=>{if(!ok)throw Error(message);};
function deriveAdaptiveDraft(project,op,roadCity,audit,b,hash){
 need(audit.status==='geometry-verified'&&audit.sweptUnresolved===0&&hash({nodes:roadCity.nodes,roads:roadCity.roads},b)===audit.p7RoadFingerprint,'Adaptive road evidence mismatch.');
 return deriveAdaptiveDraftChecked(project,op,roadCity,b);
}
export async function verifyP7Retirement(project,op,assembly,audit,refs,b,hash=digestAresValueSync){
 need(op.permissions.destruction&&!op.permissions.regeneration&&!op.permissions.uniformScaling&&!op.permissions.alternativeFrontage,'Explicit strict destruction required.');
 const preserving=createSpatialOperation({...op,permissions:{...op.permissions,destruction:false}});
 const raw=assembly.candidate;
 const payload=aresReplayJson({...project,city:raw},b);
 b.spend(Math.max(1,Math.ceil(utf8Size(payload)/64)));
 const candidate=JSON.parse(payload),delta=await createSpatialDelta(project,candidate,op,1,b);
 const expected=refs.map(spatialRefKey).sort(),actual=delta.retired.map(spatialRefKey).sort();
 b.spend(Math.max(1,expected.length+actual.length));
 need(expected.length>0&&new Set(expected).size===expected.length&&riEqual(expected,actual)&&!delta.added.length,'Unexpected retirement membership.');
 const transported=await reconstructSpatialDelta(project,op,1,delta,b);
 const {draft}=deriveAdaptiveDraft(project,preserving,transported.city,audit,b,hash);
 const eligibility=finishMetered(iterateLareSpatialRetirementEligibility(project,draft,b,{sameTopology:true}),b);
 const reduced=sreReducedRetirementBase(project,delta.retired,eligibility,b);
 await verifyAdaptiveAssembly(reduced,preserving,{status:'candidate-assembled',authority:'none',valid:false,landVerified:false,candidate:transported.city},audit,b,hash);
 const originals=new Map(project.city.buildings.map(row=>[row.id,row]));
 b.spend(Math.max(1,originals.size));
 let demolishedFootprint=0;
 for(const ref of delta.retired){b.spend();if(ref.collection==='buildings')demolishedFootprint+=originals.get(ref.id).area;}
 return {status:'verified-detached-retirement',delta,ledger:{retired:delta.retired,demolishedFootprint},
  counts:{modified:delta.modified.length,added:0,retired:delta.retired.length}};
}
// Detached D2c: compression and unresolved owners rank eligible proposals,
// never grant authority or establish packing feasibility.
function retirementPressure(city,candidateRoads,b){
 const original=new Map(),moved=new Map(),pressure=new Map();
 for(const n of city.nodes){b.spend();original.set(n.id,n);}
 for(const n of candidateRoads.nodes){b.spend();moved.set(n.id,n);}
 for(const block of city.blocks){
  b.spend(1+block.vertices.length*2);
  const a=Math.abs(polygonSignedArea(block.vertices.map(id=>original.get(id))));
  const c=Math.abs(polygonSignedArea(block.vertices.map(id=>moved.get(id))));
  if(a>0&&Number.isFinite(c))pressure.set(block.id,Math.max(0,1-c/a));
 }
 return pressure;
}
function retirementTrials(project,eligibility,unresolved,b,control,pressure=new Map()){
 const properties=new Map(project.city.properties.map(p=>[p.id,p]));
 b.spend(Math.max(1,properties.size));
 const compression=id=>pressure.get(properties.get(id)?.blockId)??0;
 const owners=new Set(unresolved),buildings=new Map(project.city.buildings.map(x=>[x.id,x]));
 b.spend(Math.max(1,owners.size+buildings.size));
 const singles=[...eligibility.buildingRefs].sort((a,c)=>{
  b.spend();const p=buildings.get(a.id),q=buildings.get(c.id);
  return Number(owners.has(q.propertyId))-Number(owners.has(p.propertyId))||compression(q.propertyId)-compression(p.propertyId)||p.area-q.area||riCompare(a.id,c.id);
 });
 const groups=[...eligibility.propertyGroups].sort((a,c)=>{
  b.spend();return Number(owners.has(c.propertyId))-Number(owners.has(a.propertyId))||
    compression(c.propertyId)-compression(a.propertyId)||a.refs.length-c.refs.length||riCompare(a.propertyId,c.propertyId);
 });
 if(control==='building')return singles.length?[{tier:'building',refs:[singles[0]]}]:[];
 if(control==='property'){
  const group=groups.find(g=>g.refs.some(r=>r.collection==='buildings'))??groups[0];
  return group?[{tier:'property',refs:group.refs}]:[];
 }
 const trials=[];
 if(singles.length)trials.push({tier:'building',refs:[singles[0]]});
 if(groups.length)trials.push({tier:'property',refs:groups[0].refs});
 // Initial bounded broad trial: complete eligible groups implicated in
 // failed land placement. No retirement of arbitrary neighboring roads.
 const broad=groups.slice(0,8);
 if(broad.length>1)trials.push({tier:'neighborhood',refs:broad.flatMap(g=>g.refs)});
 b.spend(Math.max(1,trials.reduce((n,t)=>n+t.refs.length,0)));
 return trials;
}
// U9/U10 uniform detached proposal; counts are scheduling hints only.
export function proposedP7RematchDepth(eligible,observed){
 if(!Number.isSafeInteger(eligible)||!Number.isSafeInteger(observed)||eligible<0||observed<0||observed>eligible)throw Error('Invalid retirement counts.');
 return Math.min(eligible,54,Math.max(16,observed+2));
}
function extendedRetirementTrial(project,eligibility,unresolved,pressure,attempts,b,depth=16){
 const owners=new Set(unresolved),properties=new Map(project.city.properties.map(p=>[p.id,p]));
 // A fresh reduced-city trial starts from the original every time.
 // Retain historical observed blockers instead of forgetting them when absent.
 const history=new Map();
 for(const a of attempts)for(const id of new Set(a.feedback?.unresolved??[])){
  b.spend();history.set(id,(history.get(id)??0)+1);
 }
 if(!history.size)for(const id of owners){b.spend();history.set(id,1);}
 const blockedBlocks=new Set(),prior=new Set(attempts.flatMap(a=>a.refs.filter(r=>r.collection==='properties').map(r=>r.id)));
 b.spend(Math.max(1,owners.size+properties.size+prior.size));
 for(const id of history.keys()){b.spend();const block=properties.get(id)?.blockId;if(block)blockedBlocks.add(block);}
 const groups=[...eligibility.propertyGroups].sort((a,c)=>{
  b.spend();const p=properties.get(a.propertyId)?.blockId,q=properties.get(c.propertyId)?.blockId;
  return Number(history.has(c.propertyId))-Number(history.has(a.propertyId))||
   (history.get(c.propertyId)??0)-(history.get(a.propertyId)??0)||
   Number(owners.has(c.propertyId))-Number(owners.has(a.propertyId))||
   Number(blockedBlocks.has(q))-Number(blockedBlocks.has(p))||
   (pressure.get(q)??0)-(pressure.get(p)??0)||a.refs.length-c.refs.length||riCompare(a.propertyId,c.propertyId);
 });
 const dynamic=depth==='observed-plus-two';
 let chosenDepth=depth;
 if(dynamic){
  let observed=0;
  for(const g of groups){b.spend();if(history.has(g.propertyId))observed++;}
  chosenDepth=proposedP7RematchDepth(groups.length,observed);
 }
 const broad=groups.slice(0,chosenDepth);
 if(broad.length<=8||!broad.some(g=>!prior.has(g.propertyId)))return null;
 b.spend(1+broad.reduce((n,g)=>n+g.refs.length,0));
 const observedEligible=groups.filter(g=>{b.spend();return history.has(g.propertyId);}).map(g=>g.propertyId);
 const selectedObserved=broad.filter(g=>{b.spend();return history.has(g.propertyId);}).map(g=>g.propertyId);
 b.spend(1+observedEligible.length+selectedObserved.length);
 return {tier:'neighborhood-deep',refs:broad.flatMap(g=>g.refs),selection:{observedEligible,selectedObserved}};
}

export async function runP7RetirementSearch({id,sourceFingerprint,root,control=null,multiplier=1,depth=16,restore=false,shared=true,priorUnresolved=[],loadSource,searchRoad,auditRoad,preserve,hash=digestAresValueSync,onVerified=null}){
 const experimental=multiplier!==1,attempts=[];
 let stage='preservation',preservation=null,road=null,eligible=null,restoration=null;
 const finish=(reason,verified=null)=>({id,...(shared?{source:sourceFingerprint}:{}),control,status:verified?.status??'refused',stage,reason,authority:'none',landVerified:!!verified,
  delta:verified?.delta??null,ledger:verified?.ledger??null,counts:verified?.counts??null,preservation,road,eligible,attempts,...(restore?{restoration}:{}),stats:root.snapshot()});
 const child=(work=8000000,states=32768,retirement=false)=>{
  const r=root.snapshot();
  if(r.remainingWork<1||r.remainingExpansions<1)throw new LareBudgetExceeded('work');
  const ceiling=retirement&&experimental?{work:8000000*multiplier,stateExpansions:32768*multiplier}:LARE_PRESERVATION_LIMITS;
  return createLareBudget({work:Math.min(work,r.remainingWork),stateExpansions:Math.min(states,r.remainingExpansions)},{parent:root,ceiling});
 };
 try{
  let unresolved=[];
  if(shared){
   unresolved=[...new Set(priorUnresolved)];root.spend(Math.max(1,unresolved.length));
  }else if(!control){
   const prior=await preserve(child());
   const {delta,...summary}=prior;preservation=summary;
   if(prior.status==='verified-detached-road-movement'){
    stage='complete';return finish(null,{status:prior.status,delta,ledger:{retired:[],demolishedFootprint:0},counts:prior.counts});
   }
   unresolved=[...new Set(prior.attempts.flatMap(r=>r.landProfile?.unresolved??[]))];
   root.spend(Math.max(1,unresolved.length));
  }
  stage='road-search';
  // Capacity refusal is not terminal in a permission-gated retirement arm.
  // Fresh road search still has the original geometry/authority limits.
  const search=await searchRoad(child(4000000,16384),control);
  road={status:search.status,neighbors:search.adjustedWitness?.neighbors.length??0,attempts:search.attempts,termination:search.termination};
  if(!['baseline-valid','geometry-recovered'].includes(search.status)||(control&&road.neighbors<2))return finish('no-retirement-road-witness');
  stage='road-audit';
  const audit=await auditRoad(search,child());
  road.audit={status:audit.status,reason:audit.reason,sweptUnresolved:audit.sweptUnresolved,fingerprint:audit.p7RoadFingerprint??null};
  if(audit.status!=='geometry-verified'||audit.sweptUnresolved!==0||!audit.p7RoadFingerprint)return finish('road-unverified');
  const {project,context}=loadSource(),preserving=context.operation;
  const before=hash(project,root);
  need(before===sourceFingerprint&&before===search.snapshotFingerprint,'Retirement source mismatch.');
  const op=createSpatialOperation({...preserving,permissions:{...preserving.permissions,destruction:true}});
  const candidateRoads=buildP7OperationRoadCandidate(project,preserving,search.adjustedWitness,root);
  stage='retirement-eligibility';
  let draft;
  try{({draft}=deriveAdaptiveDraft(project,preserving,candidateRoads,audit,root,hash));}
  catch(error){
   // The road-only audit does not guarantee a same-topology land face
   // census. Reject that exact admission failure before retirement.
   // Keep all other errors and downstream verification gates unchanged.
   if(shared&&error?.message==='Adaptive independent face census invalid.')return finish('adaptive-face-census-refused');
   throw error;
  }
  const eligibility=finishMetered(iterateLareSpatialRetirementEligibility(project,draft,root,{sameTopology:true}),root);
  eligible={buildings:eligibility.buildingRefs.length,properties:eligibility.propertyGroups.length};
  const pressure=control?new Map():retirementPressure(project.city,candidateRoads,root);
  const trials=retirementTrials(project,eligibility,unresolved,root,control,pressure);
  if(!trials.length){
   // Diagnose the original legacy scope gate, without authorizing any
   // new retirement or overriding its refusal. Same shared root.
   const graph=finishMetered(iterateRoadGraph(draft.proposedCity),root,true);
   const faces=finishMetered(iterateRoadFaces(graph,project.city),root);
   const identity=finishMetered(iterateRoadFaceIdentity(project.city,faces),root);
   const impact=finishMetered(iterateRoadImpact(project,{operation:'translate-road',graph}),root);
   const exact=finishMetered(iterateRoadFaceIdentity(project.city,faces,null,{sameTopology:true}),root);
   const exactImpact=finishMetered(iterateRoadImpact(project,{operation:'translate-road',graph},{sameTopology:true}),root);
   eligible.diagnostics={graphValid:graph.valid,facesValid:faces.valid,identityValid:identity.valid,
    identityRequiresReview:identity.requiresReview,added:identity.added.length,removed:identity.removed.length,
    identityIssues:identity.issues.map(x=>({code:x.code??null,message:x.message??null})),
    impactComplete:impact.complete,impactStatus:impact.status,
    exactContinuity:exact.topologyContinuity,exactIdentityValid:exact.valid,exactRequiresReview:exact.requiresReview,
    exactIdentityIssues:exact.issues.map(x=>({code:x.code??null,message:x.message??null})),
    exactImpactComplete:exactImpact.complete,exactImpactStatus:exactImpact.status};
   aresReplayJson(eligible.diagnostics,root);
   return finish('no-eligible-retirement');
  }
  let latestUnresolved=unresolved;
  for(let i=0;i<=trials.length;i++){
   const deeper=i===trials.length;
   if(deeper&&(control||root.snapshot().remainingWork<4000000||root.snapshot().remainingExpansions<512))break;
   const t=deeper?extendedRetirementTrial(project,eligibility,latestUnresolved,pressure,attempts,root,depth):trials[i];
   if(!t)break;
   stage='retirement-trial';
   const allocation=Math.min(root.snapshot().remainingWork,(control?8000000:t.tier==='building'?3000000:t.tier==='property'?5000000:8000000)*multiplier);
   const trial=child(allocation,32768*multiplier,true);
   const row={tier:t.tier,refs:t.refs,reason:null,stats:null,feedback:null,allocation,...(t.selection?{selection:t.selection}:{})};attempts.push(row);
   try{
    const reduced=sreReducedRetirementBase(project,t.refs,eligibility,trial);
    const result=observeP6DryPipeline(reduced.city,candidateRoads,trial,{collective:true,landscape:true,sameTopology:true,efficientStrict:true,collectiveBudgetScale:multiplier});
    row.reason=result.reason??result.assembly?.reason??null;
    const observed=result.relocationExtension?.unresolved;
    if(Array.isArray(observed)){
     trial.spend(Math.max(1,observed.length));
     latestUnresolved=[...new Set(observed)];
     row.feedback={unresolved:latestUnresolved,collectiveStage:result.assembly?.details?.stage??null,...(row.reason==='invalid-selected-option'?{selectionRefusal:result.assembly.details}: {})};
    }
    if(result.assembly?.status!=='candidate-assembled')continue;
    stage='independent-retirement-verification';
    const verified=await verifyP7Retirement(project,op,result.assembly,audit,t.refs,trial,hash);
    need(hash(project,trial)===before,'Retirement source mutated.');
    // Do not expose an incomplete restoration or discard the verified seed
    // on a budget refusal. Every retry starts from the original source.
    let incumbent=verified;
    if(restore){
     restoration={baseline:{ledger:verified.ledger,counts:verified.counts,stats:root.snapshot()},attempts:[],stop:null,schedule:restore};
     const initial=t.refs.filter(r=>r.collection==='properties').map(r=>r.id);
     const groups=new Map(eligibility.propertyGroups.map(g=>[g.propertyId,g.refs]));
     const all=new Set(t.refs.map(spatialRefKey));
     const groupKeys=initial.flatMap(id=>(groups.get(id)??[]).map(spatialRefKey));
     if(!initial.length||groupKeys.length!==all.size||new Set(groupKeys).size!==all.size||groupKeys.some(k=>!all.has(k))){
      restoration.stop='not-complete-property-groups';
     }else{
      // Low-ranked tail first, with groups absent from historical blocker
      // observations ahead of previously unresolved groups. No new retirement.
      const historical=new Set(t.selection?.observedEligible??[]);
      const order=[...initial].reverse().sort((a,b)=>Number(historical.has(a))-Number(historical.has(b)));
      const queue=[];
      for(let j=0;j<order.length;j+=4)queue.push(order.slice(j,j+4));
      let remaining=initial;
      try{
       root.spend(Math.max(1,groups.size+all.size+order.length*order.length));
       while(queue.length&&restoration.attempts.length<8){
        if(root.snapshot().remainingWork<4000000||root.snapshot().remainingExpansions<512){restoration.stop='remaining-budget';break;}
        const batch=queue.shift(),remove=new Set(batch),next=remaining.filter(id=>!remove.has(id));
        root.spend(Math.max(1,remaining.length+batch.length));
        if(next.length===remaining.length)continue;
        // Zero demolition is reserved for the already attempted preservation
        // arm in this initial experiment.
        if(!next.length){restoration.stop='zero-retirement-not-retried';continue;}
        const refs=next.flatMap(id=>groups.get(id));
        root.spend(Math.max(1,refs.length));
        const retry=child(16000000,65536,true);
        const attempt={restore:batch,proposedProperties:next.length,reason:null,accepted:false,stats:null,retired:null,footprint:null};
        restoration.attempts.push(attempt);
        let verifying=false,observed=[];
        try{
         const reducedAgain=sreReducedRetirementBase(project,refs,eligibility,retry);
         const resultAgain=observeP6DryPipeline(reducedAgain.city,candidateRoads,retry,{collective:true,landscape:true,sameTopology:true,efficientStrict:true,collectiveBudgetScale:multiplier});
         attempt.reason=resultAgain.reason??resultAgain.assembly?.reason??null;
         if(restore==='conflict-guided'&&Array.isArray(resultAgain.relocationExtension?.unresolved)){
          observed=[...new Set(resultAgain.relocationExtension.unresolved)];retry.spend(Math.max(1,observed.length));
         }
         if(resultAgain.assembly?.status==='candidate-assembled'){
          verifying=true;
          const improved=await verifyP7Retirement(project,op,resultAgain.assembly,audit,refs,retry,hash);
          need(hash(project,retry)===before,'Restoration source mutated.');
          const old=new Set(incumbent.ledger.retired.map(spatialRefKey)),fresh=improved.ledger.retired.map(spatialRefKey);
          retry.spend(Math.max(1,old.size+fresh.length));
          need(fresh.length<old.size&&fresh.every(k=>old.has(k))&&improved.ledger.demolishedFootprint<=incumbent.ledger.demolishedFootprint,'Restoration is not a strict retirement subset.');
          incumbent=improved;remaining=next;attempt.accepted=true;attempt.reason=null;
          attempt.retired=improved.ledger.retired;attempt.footprint=improved.ledger.demolishedFootprint;
         }
        }catch(error){
         if(error instanceof LareBudgetExceeded)attempt.reason='budget-exhausted:'+error.resource;
         else if(verifying)attempt.reason=error.message;
         else throw error;
        }finally{attempt.stats=retry.snapshot();}
        if(!attempt.accepted&&batch.length>1){
         const middle=Math.ceil(batch.length/2);
         if(restore==='conflict-guided'){
          // A reported blocker is a scheduling hint, never a proof of
          // infeasibility. Defer, rather than discard, that subgroup.
          const blocked=new Set(observed);
          root.spend(Math.max(1,observed.length+batch.length));
          const implicated=batch.filter(id=>blocked.has(id)),other=batch.filter(id=>!blocked.has(id));
          const front=implicated.length&&other.length?other:batch.slice(0,middle);
          const back=implicated.length&&other.length?implicated:batch.slice(middle);
          attempt.split={observed,front,back};
          queue.unshift(front);queue.push(back);
         }else queue.unshift(batch.slice(0,middle),batch.slice(middle));
        }
       }
       restoration.stop??=queue.length?'trial-limit':'queue-exhausted';
      }catch(error){
       if(!(error instanceof LareBudgetExceeded))throw error;
       restoration.stop='budget-exhausted:'+error.resource;
      }
     }
    }
    stage='complete';if(onVerified)onVerified({search,delta:incumbent.delta});return finish(null,incumbent);
   }catch(error){
    if(error instanceof LareBudgetExceeded){row.reason='budget-exhausted:'+error.resource;continue;}
    if(stage==='independent-retirement-verification'){row.reason=error.message;continue;}
    throw error;
   }finally{row.stats=trial.snapshot();}
  }
  return finish(attempts.at(-1)?.reason??'retirement-refused');
 }catch(error){
  if(error instanceof LareBudgetExceeded)return finish('budget-exhausted:'+error.resource);
  throw error;
 }
}

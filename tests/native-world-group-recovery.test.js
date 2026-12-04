import { nwGetDiagnostic,nwGetDiagnosticCauses,nwIsEngineRefusal,nwCreateCandidateFailure,nwRequireIndependentVerification,NwDiagnosticError } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildGroupTranslation } from '../src/native/world-group-translation.js';
import { nwChooseGroupCandidate,nwBuildReviewedGroup,nwNormalizeCoordinated,nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta } from '../src/native/world-coordinator.js';
import { nwGroupRouteImproves,nwGroupRouteScores,nwCompareAccessScores,nwAccessGroupReassign,nwAccessGroupSameProvider,nwAccessRouteScore,nwAccessRoadDistance } from '../src/native/world-access.js';
import { nwChooseRotation,nwBuildReviewedRotation,nwVerifyReviewedRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwChooseScale,nwBuildScale,nwBuildReviewedScale,nwVerifyReviewedScaleDelta } from '../src/native/world-scale-edit.js';
import { nwVerifyGroupDelta } from '../src/native/world-group-delta.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwCreateAuthority } from '../src/native/world-authority.js';
const gen=()=>nwGenerateTown({preset:'small',seed:42,name:'Group recovery',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
test('same-provider joint road repair succeeds where direct disconnects, with one shared lease',()=>{
 const p=gen(),before=structuredClone(p),roads=es(p,'road'),q=req(roads.map(e=>e.id),0,1),root=nwCreateStructureMeter(2000000);
 assert.throws(()=>nwBuildGroupTranslation(p,q),/station|disconnect/);
 const r=nwChooseGroupCandidate(p,q,root),after=r.proposal.project;
 assert.deepEqual(r.attempts.map(a=>[a.strategy,a.result]),[['direct','refused'],['same-provider','candidate']]);
 assert.equal(r.plan.strategy,'same-provider');assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 for(const j of es(p,'junction'))assert.deepEqual(get(after,j.id).geometry.position,{...j.geometry.position,y:j.geometry.position.y+1});
 for(const b of es(p,'building'))assert.equal(get(after,b.id),b);
 for(const path of es(p,'accessPath')){
  const points=path.geometry.points,next=get(after,path.id).geometry.points;
  assert.deepEqual(next[0],points[0]);assert.deepEqual(next.at(-1),{...points.at(-1),y:points.at(-1).y+1});
 }
 assert.deepEqual(after.world.relations,p.world.relations);assert.equal(after.world.allocation,p.world.allocation);assert.equal(after.world.policies,p.world.policies);
 assert.deepEqual(after.world.entities.map(e=>e.id),p.world.entities.map(e=>e.id));assert.deepEqual(p,before);
});
test('selected buildings move simultaneously with existing road station remapping',()=>{
 const p=gen(),bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),q=req(bs.map(e=>e.id),1,0);
 assert.throws(()=>nwBuildGroupTranslation(p,q),/entrance|route|corridor|approach/);
 const r=nwChooseGroupCandidate(p,q),after=r.proposal.project;assert.equal(r.plan.strategy,'same-provider');
 for(const b of bs){
  assert.equal(get(after,b.id).geometry.transform.x,b.geometry.transform.x+1);
  const binding=p.world.relations.find(x=>x.kind==='access-binding'&&x.sourceId===b.id),edge=p.world.relations.find(x=>x.kind==='connection'&&x.sourceId===binding.targetId),next=after.world.relations.find(x=>x.id===edge.id);
  assert.equal(next.targetId,edge.targetId);assert.equal(next.payload.targetPort.side,edge.payload.targetPort.side);assert.equal(next.payload.targetPort.distance,edge.payload.targetPort.distance+1);
  assert.equal(get(after,binding.targetId).geometry.points[0].x,get(p,binding.targetId).geometry.points[0].x+1);
 }
 assert.deepEqual(nwChooseGroupCandidate(p,req([...q.targetIds].reverse(),1,0)),r);
});
test('direct wins without recovery; co-moved routes keep existing station and geometry',()=>{
 const p=gen(),ids=p.world.entities.filter(e=>['road','building','junction','parcel'].includes(e.kind)).map(e=>e.id),r=nwChooseGroupCandidate(p,req(ids,1,1));
 assert.equal(r.plan.strategy,'direct');assert.equal(r.attempts.length,1);
 assert.deepEqual(r.proposal.project.world.relations,p.world.relations);
});
test('authority, authored routes, final overlap and reserve are not bypassed',()=>{
 const p=gen(),roads=es(p,'road'),q=req(roads.map(e=>e.id),0,1),path=es(p,'accessPath')[0];
 path.origin='authored';const before=structuredClone(p);
 assert.throws(()=>nwChooseGroupCandidate(p,q),/no group candidate.*exclusive/);assert.deepEqual(p,before);
 path.origin='generated';p.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),e=>/hard-protected/.test(e.message)&&nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 p.world.policies.locks=[];const root=nwCreateStructureMeter(600001);assert.throws(()=>nwChooseGroupCandidate(p,q,root),/search work exhausted/);assert(root.snapshot().remaining>=600000);
 const [a,b]=es(p,'building'),parcel=es(p,'parcel')[0],collision=req([a.id,parcel.id],b.geometry.transform.x-a.geometry.transform.x,b.geometry.transform.y-a.geometry.transform.y);
 assert.throws(()=>nwChooseGroupCandidate(p,collision),/no group candidate/);
});

test('joint junction and parcel move reassigns disconnected entrances to the extended road',()=>{
 const p=gen(),before=structuredClone(p),[road,adjacent]=es(p,'road'),parcel=es(p,'parcel')[0],j=get(p,road.payload.endId);
 assert.equal(adjacent.payload.startId,j.id);
 const q=req([j.id,parcel.id],16,0),root=nwCreateStructureMeter(2000000);
 assert.throws(()=>nwBuildGroupTranslation(p,q));
 assert.throws(()=>nwBuildGroupTranslation(p,q,nwCreateStructureMeter(),'same-provider'),/station/);
 const r=nwChooseGroupCandidate(p,q,root),after=r.proposal.project;
 assert.deepEqual(r.attempts.map(a=>[a.strategy,a.result]),[['direct','refused'],['same-provider','refused'],['alternate-provider','candidate']]);
 assert(r.plan.reassignments.length>=2);
 assert.deepEqual(r.plan.reassignments,r.proposal.reassignments);
 for(const row of r.plan.reassignments){
  const old=p.world.relations.find(e=>e.id===row.connectionId),next=after.world.relations.find(e=>e.id===row.connectionId);
  assert.equal(old.targetId,adjacent.id);assert.equal(next.targetId,road.id);
  assert.equal(next.sourceId,old.sourceId);assert.equal(next.payload.targetPort.distance,row.distance);assert.equal(next.payload.targetPort.side,row.side);
  assert.deepEqual(r.proposal.effects.find(e=>e.id===row.connectionId),{id:row.connectionId,kind:'connection',action:'rebind',actor:'automated'});
 }
 assert.equal(get(after,j.id).geometry.position.x,j.geometry.position.x+16);
 assert.equal(get(after,parcel.id).geometry.polygons[0].outer[0].x,parcel.geometry.polygons[0].outer[0].x+16);
 for(const e of es(p,'building').concat(es(p,'road')))assert.equal(get(after,e.id),e);
 assert.deepEqual(after.world.entities.map(e=>e.id),p.world.entities.map(e=>e.id));
 assert.deepEqual(after.world.relations.map(e=>e.id),p.world.relations.map(e=>e.id));
 assert.equal(after.world.policies,p.world.policies);assert.equal(after.world.allocation,p.world.allocation);
 assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 assert.deepEqual(nwChooseGroupCandidate(p,req([parcel.id,j.id],16,0)),r);assert.deepEqual(p,before);
});
test('alternate provider cannot bypass original connection or new road authority',()=>{
 const p=gen(),[road,adjacent]=es(p,'road'),parcel=es(p,'parcel')[0],q=req([road.payload.endId,parcel.id],16,0);
 const r=nwChooseGroupCandidate(p,q),row=r.plan.reassignments[0];
 p.world.policies.locks.push({targetId:row.connectionId,aspect:'function'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),e=>/hard-protected/.test(e.message)&&nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 p.world.policies.locks=[];p.world.policies.rules.push({targetId:road.id,actor:'automated',action:'rebind',decision:'deny'});
 assert.throws(()=>nwChooseGroupCandidate(p,q),/permission denied|no group candidate/);
 p.world.policies.rules=[];const root=nwCreateStructureMeter(600001);
 assert.throws(()=>nwChooseGroupCandidate(p,q,root),/search work exhausted/);assert(root.snapshot().remaining>=600000);
});

test('Royal Access B2b: group comparison is strict, Pareto-safe and metered',()=>{
 const score=(proximity,length,bends=0,continuity=0,roadId='r')=>({score:{proximity,length,bends,continuity,roadId}});
 const a=new Map([['a',score(3,5)],['b',score(4,6)]]),b=new Map([['a',score(2,5)],['b',score(4,6)]]),c=new Map([['a',score(2,5)],['b',score(4,7)]]);
 const m=nwCreateStructureMeter();
 assert(nwGroupRouteImproves(a,b,m));assert(!nwGroupRouteImproves(a,a,m));assert(!nwGroupRouteImproves(a,c,m));
 assert.throws(()=>nwGroupRouteImproves(a,b,nwCreateStructureMeter(1)),/work exhausted/);
});
test('Royal Access B2b: non-rigid group candidate work includes comparison and cold replay',()=>{
 const p=gen(),before=structuredClone(p),bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),q=req(bs.map(e=>e.id),1,0),root=nwCreateStructureMeter(2000000);
 const r=nwChooseGroupCandidate(p,q,root),replayed=nwBuildReviewedGroup(p,q,r.plan);
 assert.deepEqual(replayed.project,r.proposal.project);assert.deepEqual(replayed.effects,r.proposal.effects);
 nwVerifyGroupDelta(p,replayed.project,q,r.plan,replayed.effects);
 assert.equal(root.snapshot().spent,r.attempts.reduce((n,a)=>n+a.work,0));assert(root.snapshot().remaining>=600000);
 assert.deepEqual(p,before);
});

// B2d: frozen paired, detached research cohort. No browser tournament,
// production switches, historical binary claim, or new budget allowances.
// The baseline reconstructs the qualified preservation-first agenda with
// the same current geometry builders and verifiers, isolating selection.
function royalRoutingBaseline(base,q,m){
 if(q.operation==='rotate')return nwChooseRotation(base,q,m,false,false);
 const group=q.operation==='group-translate',causes=[];
 let spent=0;
 const lease=group?{
  spend(n=1){if(n>1400000-spent)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Royal baseline search exhausted',{work:{spent,budget:1400000}});m.spend(n);spent+=n;},
  snapshot(){return {spent,remaining:1400000-spent};}
 }:m;
 for(const strategy of ['direct','same-provider','alternate-provider']){
  let proposal;
  try{
   if(group)lease.spend();
   proposal=group?nwBuildGroupTranslation(base,q,lease,strategy):nwBuildScale(base,q,lease,strategy);
  }catch(error){
   if(!nwIsEngineRefusal(error,...(group?['move','group','geometry','relationships','access','clearance']:['geometry','relationships','access','scale-edit'])))throw error;
   causes.push(nwGetDiagnostic(error));continue;
  }
  const plan={strategy,...(!group||strategy==='alternate-provider'?{reassignments:proposal.reassignments}:{})};
  if(group)nwRequireIndependentVerification(()=>nwVerifyGroupDelta(base,proposal.project,q,plan,proposal.effects,lease,false));
  return {strategy,proposal,plan};
 }
 throw nwCreateCandidateFailure('Royal preservation baseline: no candidate',causes);
}
function royalRoutingArm(base,q,paths,optimized){
 const m=nwCreateStructureMeter(2000000),group=q.operation==='group-translate',rotation=q.operation==='rotate';
 const verify=(candidate,meter)=>group?nwVerifyGroupDelta(base,candidate.proposal.project,q,candidate.plan,candidate.proposal.effects,meter,false):rotation?nwVerifyReviewedRotationDelta(base,candidate.proposal.project,q,candidate.plan,candidate.proposal.effects,meter,false):nwVerifyReviewedScaleDelta(base,candidate.proposal.project,q,candidate.plan,candidate.proposal.effects,meter);
 let chosen;
 try{
  chosen=optimized?(group?nwChooseGroupCandidate(base,q,m):rotation?nwChooseRotation(base,q,m):nwChooseScale(base,q,m)):royalRoutingBaseline(base,q,m);
  nwRequireIndependentVerification(()=>verify(chosen,m));
 }catch(error){
  const diagnostic=nwGetDiagnostic(error);
  assert(['NO_VERIFIED_CANDIDATE','RESOURCE_EXHAUSTED'].includes(diagnostic?.code),'Unexpected research failure: '+error.stack);
  return {accepted:false,refusal:diagnostic.code,reviewWork:m.snapshot().spent,applyWork:null,score:null};
 }
 const a=nwCreateStructureMeter(4000000);
 const replay=group?nwBuildReviewedGroup(base,q,chosen.plan,a,false):rotation?nwBuildReviewedRotation(base,q,chosen.plan,a,false):nwBuildReviewedScale(base,q,chosen.plan,a);
 assert.deepEqual(replay.project,chosen.proposal.project);assert.deepEqual(replay.effects,chosen.proposal.effects);
 nwRequireIndependentVerification(()=>verify({...chosen,proposal:replay},a));
 for(const key of ['entities','relations'])assert.deepEqual(replay.project.world[key].map(e=>e.id),base.world[key].map(e=>e.id));
 for(const key of ['allocation','policies'])assert.deepEqual(replay.project.world[key],base.world[key]);
 assert(!replay.effects.some(e=>['create','retire'].includes(e.action)));
 // Measurement is deliberately outside solver accounting, in both arms.
 const score=nwGroupRouteScores(paths,replay.project,nwCreateStructureMeter()).scores;
 const values=[...score.values()].map(x=>x.score);
 return {accepted:true,strategy:chosen.plan.strategy,reviewWork:m.snapshot().spent,applyWork:a.snapshot().spent,score,metrics:{routes:values.length,proximity:values.reduce((n,s)=>n+s.proximity,0),length:values.reduce((n,s)=>n+s.length,0),bends:values.reduce((n,s)=>n+s.bends,0),reassigned:values.reduce((n,s)=>n+s.continuity,0)}};
}
test('Royal Routing Trials B2d: 18 matched preservation and quality cases',()=>{
 const rows=[];
 for(const preset of ['small','medium','large']){
  const base=nwGenerateTown({preset,seed:42,name:'Royal Routing Trials',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project,before=structuredClone(base);
  const b=es(base,'building')[0],bs=es(base,'building').filter(e=>e.geometry.transform.y>0).slice(0,2).map(e=>e.id);
  assert.equal(bs.length,2);
  const paths=new Map();
  for(const binding of base.world.relations.filter(r=>r.kind==='access-binding')){
   const edge=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
   assert(edge);paths.set(binding.targetId,{connectionId:edge.id,originalId:edge.targetId,entranceEnd:binding.payload.providerPort.end});
  }
  const cases=[
   ['quarter-turn',{operation:'rotate',targetIds:[b.id],angleDegrees:90}],
   ['half-turn',{operation:'rotate',targetIds:[b.id],angleDegrees:180}],
   ['resize',{operation:'scale',mode:'resize',targetIds:[b.id],factor:0.5}],
   ['spacing',{operation:'scale',mode:'spacing',targetIds:bs,factor:1.05}],
   ['group-local',req(bs,1,0)],
   ['group-250m',req(bs,250,0)]
  ];
  for(const [id,q] of cases){
   const old=royalRoutingArm(base,q,paths,false),next=royalRoutingArm(base,q,paths,true);
   let improved=0,worsened=0;
   if(old.accepted&&next.accepted){
    for(const [pathId,{score}] of old.score){
     const c=nwCompareAccessScores(next.score.get(pathId).score,score);
     if(c<0)improved++;if(c>0)worsened++;
    }
   }
   const {score:oldScores,...baseline}=old,{score:nextScores,...quality}=next;
   const row={id:preset+'/'+id,preset,operation:q.operation,baseline,quality,improved,worsened};
   rows.push(row);console.log('ROYAL_ROUTING_CASE '+JSON.stringify(row));
   assert.deepEqual(base,before,'Detached trial mutated original '+row.id);
  }
 }
 const sum=(rs,fn)=>rs.reduce((n,r)=>n+fn(r),0),p95=values=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*0.95)-1]??null;
 const summarize=rs=>{
  const matched=rs.filter(r=>r.baseline.accepted&&r.quality.accepted);
  return {cases:rs.length,baselineAccepted:rs.filter(r=>r.baseline.accepted).length,qualityAccepted:rs.filter(r=>r.quality.accepted).length,lost:rs.filter(r=>r.baseline.accepted&&!r.quality.accepted).length,gained:rs.filter(r=>!r.baseline.accepted&&r.quality.accepted).length,improvedCases:rs.filter(r=>r.improved>0).length,improvedRoutes:sum(rs,r=>r.improved),worsenedRoutes:sum(rs,r=>r.worsened),baselineReview:sum(rs,r=>r.baseline.reviewWork),qualityReview:sum(rs,r=>r.quality.reviewWork),baselineP95Review:p95(rs.map(r=>r.baseline.reviewWork)),qualityP95Review:p95(rs.map(r=>r.quality.reviewWork)),baselineApply:sum(matched,r=>r.baseline.applyWork),qualityApply:sum(matched,r=>r.quality.applyWork),baselineLength:sum(matched,r=>r.baseline.metrics.length),qualityLength:sum(matched,r=>r.quality.metrics.length),baselineBends:sum(matched,r=>r.baseline.metrics.bends),qualityBends:sum(matched,r=>r.quality.metrics.bends),baselineReassigned:sum(matched,r=>r.baseline.metrics.reassigned),qualityReassigned:sum(matched,r=>r.quality.metrics.reassigned),baselineExhausted:rs.filter(r=>r.baseline.refusal==='RESOURCE_EXHAUSTED').length,qualityExhausted:rs.filter(r=>r.quality.refusal==='RESOURCE_EXHAUSTED').length};
 };
 const summary={cohort:'royal-routing-b2d-v1',seed:42,arms:36,overall:summarize(rows),operations:Object.fromEntries(['rotate','scale','group-translate'].map(op=>[op,summarize(rows.filter(r=>r.operation===op))]))};
 console.log('ROYAL_ROUTING_SUMMARY '+JSON.stringify(summary));
 assert.equal(rows.length,18);assert.equal(new Set(rows.map(r=>r.id)).size,18);
 assert.equal(summary.overall.lost,0,'Quality selection lost a previously accepted case');
 assert.equal(summary.overall.worsenedRoutes,0,'Quality selection degraded a matched route');
 assert(summary.overall.improvedCases>0,'No measured improvement in frozen cohort');
});

test('building group recovers junction-adjacent entrances without accepting an obstructed station',()=>{
 for(const destination of [47.8,49.2]){
  const p=gen(),before=structuredClone(p),road=es(p,'road').find(e=>get(p,e.payload.startId).geometry.position.x===0);
  const stations=p.world.relations.filter(e=>e.kind==='connection'&&e.targetId===road.id&&e.payload.targetPort.side==='left').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance);
  assert.equal(stations.length,2);
  const ids=stations.map(e=>p.world.relations.find(b=>b.kind==='access-binding'&&b.targetId===e.sourceId).sourceId),dx=destination-stations[1].payload.targetPort.distance,q=req(ids,dx,0);
  assert.throws(()=>nwBuildGroupTranslation(p,q));
  const r=nwChooseGroupCandidate(p,q),after=r.proposal.project,replay=nwBuildReviewedGroup(p,q,r.plan);
  assert.deepEqual(replay.project,after);assert.deepEqual(replay.effects,r.proposal.effects);
  assert.deepEqual(nwVerifyGroupDelta(p,after,q,r.plan,r.proposal.effects),r.proposal.effects);
  assert.deepEqual(p,before);assert.deepEqual(after.world.allocation,p.world.allocation);assert.deepEqual(after.world.policies,p.world.policies);
  assert.deepEqual(after.world.entities.filter(e=>['road','junction'].includes(e.kind)),p.world.entities.filter(e=>['road','junction'].includes(e.kind)));
  assert(!r.proposal.effects.some(e=>['create','retire'].includes(e.action)));
  for(const id of ids)assert.equal(get(after,id).geometry.transform.x,get(p,id).geometry.transform.x+dx);
  const path=get(after,stations[1].sourceId);assert(path.geometry.points.length>=3,'junction-adjacent doorway needs a clear turn');
  const bad=structuredClone(after);get(bad,path.id).geometry.points[1].x+=.25;
  assert.throws(()=>nwVerifyGroupDelta(p,bad,q,r.plan,r.proposal.effects),/route or station differs/);
  const locked=structuredClone(p);locked.world.policies.locks.push({targetId:stations[1].sourceId,aspect:'geometry'});
  assert.throws(()=>nwChooseGroupCandidate(locked,q),/hard-protected/);
 }
});

test('first alternate-provider group also improves still-valid distant providers across parallel streets',()=>{
 const p=nwGenerateTown({preset:'medium',seed:42,name:'Three building provider quality',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project,w=p.world;
 const road=es(p,'road').find(e=>get(p,e.payload.startId).geometry.position.x===0&&get(p,e.payload.startId).geometry.position.y===0&&get(p,e.payload.endId).geometry.position.x===48);
 const adjacent=es(p,'road').find(e=>e.payload.startId===road.payload.endId);
 const connections=w.relations.filter(e=>e.kind==='connection'),first=connections.filter(e=>e.targetId===road.id&&e.payload.targetPort.side==='left').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance);
 const third=connections.filter(e=>e.targetId===adjacent.id&&e.payload.targetPort.side==='right').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance)[0];
 assert.equal(first.length,2);assert(third);
 const selected=[...first,third],paths=new Map(),ids=[];
 for(const edge of selected){
  const binding=w.relations.find(e=>e.kind==='access-binding'&&e.targetId===edge.sourceId);ids.push(binding.sourceId);
  paths.set(edge.sourceId,{connectionId:edge.id,originalId:edge.targetId,entranceEnd:binding.payload.providerPort.end});
 }
 // Isolate the three consumers, retaining the original streets, land,
 // IDs and allocation. Remove other consumers and their exclusive paths
 // so destination obstructions cannot confound the provider-quality test.
 const keep=new Set([...ids,...paths.keys()]);
 w.entities=w.entities.filter(e=>!['building','accessPath'].includes(e.kind)||keep.has(e.id));
 const surviving=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(e=>surviving.has(e.sourceId)&&surviving.has(e.targetId));
 nwValidateRelationships(p,nwCreateStructureMeter());
 // A 5 m eastward shift makes the parallel street closer than the spine
 // for both north-facing consumers (the original x=13 doorway was closer
 // to the perpendicular spine than to the other parallel street).
 const before=structuredClone(p),q=req(ids,5,22);
 assert.throws(()=>nwBuildGroupTranslation(p,q));
 assert.throws(()=>nwBuildGroupTranslation(p,q,nwCreateStructureMeter(),'same-provider'));
 // Reconstruct the old first-success selection with the same current
 // geometry and clearance kernels, but preservation-first comparison.
 const baseline=nwBuildGroupTranslation(p,q,nwCreateStructureMeter(),'alternate-provider',p,null,false);
 assert.equal(baseline.reassignments.length,1);
 const chosen=nwChooseGroupCandidate(p,q),after=chosen.proposal.project;
 assert.equal(chosen.plan.strategy,'alternate-provider');assert.equal(chosen.plan.reassignments.length,3);
 assert.equal(chosen.attempts.filter(a=>a.result==='candidate').length,1);
 const oldScores=nwGroupRouteScores(paths,baseline.project,nwCreateStructureMeter()).scores,newScores=nwGroupRouteScores(paths,after,nwCreateStructureMeter()).scores;
 const metrics=[];
 for(const edge of selected){
  const a=oldScores.get(edge.sourceId).score,b=newScores.get(edge.sourceId).score;
  console.log('GROUP_FIRST_ALTERNATE_ROUTE '+JSON.stringify({connectionId:edge.id,old:a,next:b,providerStart:get(after,get(after,b.roadId).payload.startId).geometry.position,providerEnd:get(after,get(after,b.roadId).payload.endId).geometry.position}));
  assert(nwCompareAccessScores(b,a)<=0);
  if(first.includes(edge)){
   const provider=after.world.entities.find(e=>e.id===b.roadId);
   assert.equal(get(after,provider.payload.startId).geometry.position.y,44);
   assert(b.proximity<a.proximity);assert(b.length<a.length);
  }
  metrics.push({beforeMetres:a.length,afterMetres:b.length,beforeProximity:a.proximity,afterProximity:b.proximity,beforeBends:a.bends,afterBends:b.bends});
 }
 console.log('GROUP_FIRST_ALTERNATE_QUALITY '+JSON.stringify({buildings:3,previousReassignments:baseline.reassignments.length,reassignments:chosen.plan.reassignments.length,routes:metrics}));
 const replay=nwBuildReviewedGroup(p,q,chosen.plan);
 assert.deepEqual(replay.project,after);assert.deepEqual(replay.effects,chosen.proposal.effects);
 assert.deepEqual(nwVerifyGroupDelta(p,after,q,chosen.plan,chosen.proposal.effects),chosen.proposal.effects);
 assert.deepEqual(p,before);assert.deepEqual(after.world.allocation,p.world.allocation);assert.deepEqual(after.world.policies,p.world.policies);
 assert.deepEqual(after.world.entities.filter(e=>['road','junction'].includes(e.kind)),p.world.entities.filter(e=>['road','junction'].includes(e.kind)));
 assert(chosen.proposal.effects.every(e=>!['create','retire'].includes(e.action)));
 for(const id of ids){assert.equal(get(after,id).geometry.transform.x,get(p,id).geometry.transform.x+5);assert.equal(get(after,id).geometry.transform.y,get(p,id).geometry.transform.y+22);}
 const locked=structuredClone(p),upper=es(locked,'road').find(e=>get(locked,e.payload.startId).geometry.position.x===0&&get(locked,e.payload.startId).geometry.position.y===44&&get(locked,e.payload.endId).geometry.position.x===48);
 locked.world.policies.rules.push({targetId:upper.id,actor:'automated',action:'rebind',decision:'deny'});
 const limited=nwChooseGroupCandidate(locked,q);
 assert(!limited.plan.reassignments.some(e=>e.roadId===upper.id));
 assert.deepEqual(nwBuildReviewedGroup(locked,q,limited.plan).project,limited.proposal.project);
});

test('owner full-city regression: stationary road opposite-side stations are reviewed, including the adjacent junction',()=>{
 const p=nwGenerateTown({preset:'medium',seed:42,name:'Owner full city access',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
 const w=p.world,ids=[66,69,70].map(n=>es(p,'building').find(e=>e.id.endsWith(':'+n)).id);
 const links=ids.map(id=>{
  const binding=w.relations.find(e=>e.kind==='access-binding'&&e.sourceId===id),connection=w.relations.find(e=>e.kind==='connection'&&e.sourceId===binding.targetId);
  return {binding,connection,path:get(p,binding.targetId)};
 });
 assert.equal(es(p,'building').length,24);assert.equal(es(p,'road').length,7);
 assert.deepEqual(links.map(e=>e.path.geometry.points[0]),[{x:84,y:54,z:0},{x:107,y:53,z:0},{x:131,y:53,z:0}]);
 assert.deepEqual(links.map(e=>e.connection.targetId.split(':').at(-1)),['187','188','188']);
 const base=structuredClone(p);
 for(const dy of [-24,-44]){
  const q=req(ids,-12,dy),r=nwChooseGroupCandidate(p,q),after=r.proposal.project,rows=r.plan.reassignments;
  assert.equal(r.plan.strategy,'alternate-provider');assert.equal(rows.length,3);
  const metrics=[];
  for(const [i,{connection,path}] of links.entries()){
   const next=after.world.relations.find(e=>e.id===connection.id),provider=get(after,next.targetId),entry=get(after,path.id).geometry.points[0],points=get(after,path.id).geometry.points;
   const length=points.slice(1).reduce((n,v,k)=>n+Math.hypot(v.x-points[k].x,v.y-points[k].y),0),providerY=get(after,provider.payload.startId).geometry.position.y;
   const row=rows.find(e=>e.connectionId===connection.id);
   console.log('OWNER_FULL_CITY_ROUTE '+JSON.stringify({dy,building:ids[i].split(':').at(-1),from:connection.targetId,to:next.targetId,side:next.payload.targetPort.side,providerY,entry,points,length}));
   assert(row);assert.equal(row.roadId,next.targetId);assert.equal(row.side,next.payload.targetPort.side);
   assert.equal(providerY,dy===-24?44:0);
   if(dy===-24){
    assert.equal(next.payload.targetPort.side,'right');
    if(i!==1)assert.equal(next.targetId,connection.targetId,'same road must be eligible on its opposite side');
    assert(length<entry.y-3,'nearer road must not be a longer route than unobstructed lower-street distance');
   }else{assert.equal(next.payload.targetPort.side,'left');assert(length<=entry.y-3+6,'allow only a bounded junction approach detour');}
   assert.deepEqual(entry,{...path.geometry.points[0],x:path.geometry.points[0].x-12,y:path.geometry.points[0].y+dy});
   assert.equal(get(after,ids[i]).geometry.transform.rotation,get(p,ids[i]).geometry.transform.rotation);
   metrics.push({building:ids[i].split(':').at(-1),length,providerY,side:next.payload.targetPort.side,sameRoad:next.targetId===connection.targetId});
  }
  assert.deepEqual(nwBuildReviewedGroup(p,q,r.plan).project,after);
  assert.deepEqual(nwVerifyGroupDelta(p,after,q,r.plan,r.proposal.effects),r.proposal.effects);
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(p,base);assert.deepEqual(after.world.entities.filter(e=>['road','junction'].includes(e.kind)),p.world.entities.filter(e=>['road','junction'].includes(e.kind)));
  assert(r.proposal.effects.every(e=>!['create','retire'].includes(e.action)));
  if(dy===-24){
   const row=rows.find(e=>e.connectionId===links[0].connection.id),bad={...r.plan,reassignments:rows.map(e=>e===row?{...e,side:'left'}:e)};
   assert.throws(()=>nwBuildReviewedGroup(p,q,bad),/reviewed alternate/);
   assert.throws(()=>nwVerifyGroupDelta(p,after,q,bad,r.proposal.effects),/alternate plan/);
   const locked=structuredClone(p);locked.world.policies.locks.push({targetId:links[0].connection.id,aspect:'function'});
   assert.throws(()=>nwChooseGroupCandidate(locked,q),/hard-protected/);
  }
  console.log('OWNER_FULL_CITY_ACCESS '+JSON.stringify({dx:-12,dy,buildings:3,metrics}));
 }
});

test('owner full-city single movement shares stationary group recovery and exact replay',()=>{
 const p=nwGenerateTown({preset:'medium',seed:42,name:'Owner single access',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project,w=p.world;
 const original=structuredClone(p),ids=[66,69,70].map(n=>es(p,'building').find(e=>e.id.endsWith(':'+n)).id);
 assert.equal(es(p,'building').length,24);assert.equal(es(p,'road').length,7);
 for(const dy of [-24,-44])for(const id of ids){
  const binding=w.relations.find(e=>e.kind==='access-binding'&&e.sourceId===id),path=get(p,binding.targetId),edge=w.relations.find(e=>e.kind==='connection'&&e.sourceId===path.id),road=get(p,edge.targetId);
  const q=nwNormalizeCoordinated({targetId:id,dx:-12,dy,allowClearance:false}),root=nwCreateStructureMeter(2000000),chosen=nwChooseCoordinated(p,q,root),after=chosen.proposal.project;
  const next=after.world.relations.find(e=>e.id===edge.id),provider=get(after,next.targetId),points=get(after,path.id).geometry.points,entry=points[0],providerY=get(after,provider.payload.startId).geometry.position.y;
  assert.equal(providerY,dy===-24?44:0);assert.equal(next.payload.targetPort.side,dy===-24?'right':'left');
  if(dy===-24&&!id.endsWith(':69'))assert.equal(next.targetId,edge.targetId);
  const staged=new Map(w.entities.map(e=>[e.id,e]));staged.set(id,get(after,id));
  // Same staged world, same shared kernel: no other selected buildings
  // or paths are moved. The public group contract still requires two roots.
  const m=nwCreateStructureMeter(),group=nwAccessGroupReassign(path,binding,edge,road,staged,-12,dy,nwCreateAuthority(w,m),m,false,true,true,true);
  const score=(ps,r)=>nwAccessRouteScore(ps,r,edge.targetId,m,nwAccessRoadDistance(entry,staged.get(r),staged,m));
  assert(nwCompareAccessScores(score(points,next.targetId),score(group.points,group.roadId))<=0,'single movement must not choose a worse provider/route than stationary group recovery on the same geometry');
  assert.deepEqual(nwBuildCoordinated(p,q,chosen.plan).project,after);
  const verified=nwVerifyCoordinatedDelta(p,after,q,chosen.plan,chosen.proposal.effects);
  assert.deepEqual([...verified].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),chosen.proposal.effects);
  if(chosen.plan.strategy==='access'){
   const forged=structuredClone(chosen.plan);forged.route.station.distance+=.125;
   assert.throws(()=>nwBuildCoordinated(p,q,forged),/invalid reviewed road station/);
   assert.throws(()=>nwVerifyCoordinatedDelta(p,after,q,forged,chosen.proposal.effects),/rebind differs|reviewed station differs/);
  }
  assert.deepEqual(get(after,id).geometry.transform,{...get(p,id).geometry.transform,x:get(p,id).geometry.transform.x-12,y:get(p,id).geometry.transform.y+dy});
  assert.deepEqual(after.world.entities.filter(e=>e.id!==id&&e.id!==path.id),w.entities.filter(e=>e.id!==id&&e.id!==path.id));
  assert.deepEqual(after.world.relations.filter(e=>e.id!==edge.id),w.relations.filter(e=>e.id!==edge.id));
  assert.deepEqual(after.world.allocation,w.allocation);assert.deepEqual(after.world.policies,w.policies);
  assert(chosen.proposal.effects.every(e=>!['create','retire'].includes(e.action)));assert(root.snapshot().remaining>=600000);
  nwValidateRelationships(after,nwCreateStructureMeter());assert.deepEqual(p,original);
  console.log('OWNER_SINGLE_ACCESS '+JSON.stringify({building:id.split(':').at(-1),dx:-12,dy,providerY,side:next.payload.targetPort.side,road:next.targetId,sameRoad:next.targetId===edge.targetId,length:score(points,next.targetId).length,groupLength:score(group.points,group.roadId).length,reviewWork:root.snapshot().spent}));
 }
});

test('II-C3 moving-network admission rejects an obstructed ordinary station before ranking',()=>{
 const p=gen(),roads=es(p,'road'),q=req(roads.map(e=>e.id),0,1);
 const moved=nwBuildGroupTranslation(p,q,nwCreateStructureMeter(),'same-provider').project;
 const path=es(p,'accessPath')[0],binding=p.world.relations.find(e=>e.kind==='access-binding'&&e.targetId===path.id),connection=p.world.relations.find(e=>e.kind==='connection'&&e.sourceId===path.id);
 const staged=new Map(moved.world.entities.map(e=>[e.id,e])),road=staged.get(connection.targetId);
 const repair=(mode)=>nwAccessGroupSameProvider(path,binding,connection,road,staged,0,0,nwCreateStructureMeter(),false,false,mode);
 const ordinary=repair(false);assert.deepEqual(repair('moving-network'),ordinary);
 // Isolated local admission witness: add a synthetic crossing corridor to the
 // staged geometry, not to the accepted project or its relationship graph.
 const a=ordinary.points[0],b=ordinary.points[1],x=(a.x+b.x)/2,y=(a.y+b.y)/2,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 assert(len>0);
 const j=staged.get(road.payload.startId),prefix=road.id.slice(0,road.id.lastIndexOf(':')+1);
 const [start,end,blocker]=[900001,900002,900003].map(n=>prefix+n);
 for(const id of [start,end,blocker])assert(!staged.has(id));
 staged.set(start,{...j,id:start,geometry:{...j.geometry,position:{x:x-dy/len*10,y:y+dx/len*10,z:0}}});
 staged.set(end,{...j,id:end,geometry:{...j.geometry,position:{x:x+dy/len*10,y:y-dx/len*10,z:0}}});
 staged.set(blocker,{...road,id:blocker,geometry:{...road.geometry,interior:[]},payload:{...road.payload,startId:start,endId:end}});
 assert.deepEqual(repair(false),ordinary);
 assert.throws(()=>repair('moving-network'),/no eligible same-provider same-side station/);
});

test('RR-B02 Stubborn Highways: complete owner archive representative U-network movement census',async()=>{
 const {readFileSync}=await import('node:fs');
 const p=JSON.parse(readFileSync(new URL('./fixtures/royal-renovations/rr-b02.json',import.meta.url),'utf8')).project;
 const base=structuredClone(p),w=p.world,id=n=>w.entities.find(e=>e.id.endsWith(':'+n)).id;
 assert.equal(w.entities.length,94);assert.equal(w.relations.length,102);
 nwValidateRelationships(p,nwCreateStructureMeter());
 const roots=[182,183,186].map(id),closure=[97,98,101,102].map(id);
 const cases=[[.25,0],[-.25,0],[0,.25],[0,-.25],[1,0],[-1,0],[0,1],[0,-1],[.5,.5]];
 const census=[];
 for(const [dx,dy] of cases){
  const q=req(roots,dx,dy),m=nwCreateStructureMeter(2000000);
  let r;
  try{r=nwChooseGroupCandidate(p,q,m);}
  catch(error){
   const d=nwGetDiagnostic(error),causes=nwGetDiagnosticCauses(error);
   // This is a census, not a blanket acceptance expectation: only genuine
   // bounded candidate refusals qualify as recorded outcomes. Do not hide
   // authority, resource exhaustion or independent verifier failures.
   assert.equal(d?.code,'NO_VERIFIED_CANDIDATE',error.stack);assert(causes.length>0);
   assert(causes.every(c=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','MOVE_STATION_CONFLICT','MOVE_ALTERNATE_CONFLICT'].includes(c.code)));
   census.push({dx,dy,result:'refused',work:m.snapshot().spent,causes:causes.map(c=>({code:c.code,message:c.message,records:c.affectedRecordIds}))});
   assert.deepEqual(p,base);continue;
  }
  const after=r.proposal.project;
  for(const j of closure){const old=get(p,j).geometry.position;assert.deepEqual(get(after,j).geometry.position,{...old,x:old.x+dx||0,y:old.y+dy||0});}
  for(const b of es(p,'building'))assert.deepEqual(get(after,b.id),b);
  for(const b of w.relations.filter(e=>e.kind==='access-binding'))assert.deepEqual(after.world.relations.find(e=>e.id===b.id),b);
  assert(!r.proposal.effects.some(e=>e.action==='retire'));
  nwValidateRelationships(after,nwCreateStructureMeter());
  const replay=nwBuildReviewedGroup(p,q,r.plan,nwCreateStructureMeter(4000000));
  assert.deepEqual(replay.project,after);
  assert.deepEqual(nwVerifyGroupDelta(p,after,q,r.plan,r.proposal.effects,nwCreateStructureMeter(4000000)),r.proposal.effects);
  assert.deepEqual(p,base);
  census.push({dx,dy,result:'accepted',strategy:r.plan.strategy,work:m.snapshot().spent,reshapedPaths:r.proposal.effects.filter(e=>e.kind==='accessPath'&&e.action==='reshape').length,reboundConnections:r.proposal.effects.filter(e=>e.kind==='connection'&&e.action==='rebind').length});
 }
 assert.equal(census.length,cases.length);
 // Trial B established these six movements as fully verified successes.
 // Subsequent recovery work must not lose them.
 const previouslyAccepted=new Set(['0.25,0','-0.25,0','0,0.25','-1,0','0,1','0.5,0.5']);
 for(const row of census)if(previouslyAccepted.has([row.dx,row.dy].join(',')))assert.equal(row.result,'accepted',JSON.stringify(row));
 console.log('RR_B02_HIGHWAYS_CENSUS '+JSON.stringify({roots,accepted:census.filter(x=>x.result==='accepted').length,total:census.length,cases:census}));
});

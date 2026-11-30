import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {materializeP7TournamentCase,p7TournamentLock} from './ares-p7-tournament-lock.mjs';
import {probeFreshRtreFirstValid} from './ares-rtre-single-junction.mjs';
import {inspectFreshRtreNeighborhood} from './ares-rtre-fresh-neighborhood.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const morphs=['radial','organic','planned','linear'];
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-royal-rematch-46206476668-'+m+'.json',import.meta.url),'utf8'));
const rows=morphs.flatMap(m=>{const e=read(m);assert.equal(e.source,'7932e96973319841a2ec5608f2da9c3645b7cf99');assert.equal(e.runId,46206476668);assert.equal(e.rows.length,25);return e.rows;});
const refused=rows.filter(r=>r.candidate.stage==='road-search'&&r.candidate.reason==='no-retirement-road-witness');
const opts=Object.freeze({mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4});
const sha=p=>createHash('sha256').update(aresReplayJson(p)).digest('hex');
const child=root=>createLareBudget({work:4000000,stateExpansions:16384},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
const sorted=xs=>[...new Set(xs)].sort();
export function registerRoadkillCensus(type){
 if(type==='radial')test('Roadkill census frozen inventory and no successful-case credit',()=>{
  assert.equal(rows.length,100);assert.equal(new Set(rows.map(r=>r.id)).size,100);assert.equal(refused.length,84);
  assert.deepEqual(morphs.map(m=>refused.filter(r=>r.recipe.morphology===m).length),[24,20,18,22]);
 });
 for(const row of refused.filter(r=>r.recipe.morphology===type))test('Roadkill read-only '+row.id,{timeout:240000},async()=>{
  const lock=p7TournamentLock(row.id),{project,context}=materializeP7TournamentCase(row.id),before=sha(project);
  assert.equal(before,row.source);assert.equal(before,lock.source);
  assert.deepEqual(context.operation.geometry.offset,row.offset);
  assert.deepEqual(context.operation.editedRefs.map(r=>r.id),row.selectedRoadIds);
  const root=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS}),searchBudget=child(root),diagnosticBudget=child(root);
  let search=null,report=null,searchError=null,diagnosticError=null,obstructions=null;
  try{search=await probeFreshRtreFirstValid(row.id,opts,searchBudget);}
  catch(e){if(!(e instanceof LareBudgetExceeded))throw e;searchError=e.resource;}
  if(search){assert.equal(search.snapshotFingerprint,before);assert.deepEqual(search.context.operation,context.operation);}
  try{
   report=await inspectFreshRtreNeighborhood(row.id,{mode:'adaptive',maxObjects:10000,maxHops:6},diagnosticBudget);
   assert.equal(report.snapshotFingerprint,before);assert.deepEqual(report.context.operation,context.operation);
   const selected=new Set(row.selectedRoadIds),moved=new Set(report.requested.map(x=>x.ref.id));
   const roads=new Map(project.city.roads.map(r=>[r.id,r]));
   diagnosticBudget.spend(Math.max(1,roads.size+selected.size+moved.size));
   const sourceIds=[...(search?.baseline?.blockingRoadIds??[])];
   for(const d of report.geometryDiagnostics){diagnosticBudget.spend(1+d.refs.length);for(const ref of d.refs)if(ref.collection==='roads')sourceIds.push(ref.id);}
   diagnosticBudget.spend(Math.max(1,sourceIds.length*Math.ceil(Math.log2(sourceIds.length+1))));
   obstructions=sorted(sourceIds).map(id=>{
    diagnosticBudget.spend();const r=roads.get(id);assert.ok(r,'Unknown obstruction road: '+id);
    const c=classifyRoad(r);
    return {id,kind:r.kind,selected:selected.has(id),incidentToRequested:moved.has(r.a)||moved.has(r.b),hardProtected:c.protected,protection:c.reasons};
   });
   aresReplayJson(obstructions,diagnosticBudget);
  }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;diagnosticError=e.resource;obstructions=null;}
  assert.equal(sha(project),before);const stats=root.snapshot(),ss=searchBudget.snapshot(),ds=diagnosticBudget.snapshot();
  assert.equal(stats.work,ss.work+ds.work);assert.equal(stats.expansions,ss.expansions+ds.expansions);
  assert.equal(stats.work+stats.remainingWork,8000000);assert.equal(stats.expansions+stats.remainingExpansions,32768);
  const summary={id:row.id,source:before,recipe:row.recipe,offset:row.offset,selectedRoadIds:row.selectedRoadIds,authority:'none',historical:{status:row.candidate.road.status,baselineReason:row.baseline.reason},search:search?{status:search.status,termination:search.termination,eligibility:search.eligibilityStatus,attempts:search.attempts,baseline:search.baseline?{issues:search.baseline.issues,roads:search.baseline.blockingRoadIds??[],nodes:search.baseline.blockingNodeIds??[],finalBlockers:search.baseline.constraints?.finalBlockers??[]}:null,constraintRejected:search.constraintRejected??0}:null,searchError,diagnostic:report?{status:report.status,observationStatus:report.observationStatus,issues:report.geometryDiagnostics.map(d=>({code:d.code,reason:d.reason,refs:d.refs})),eligibleJunctions:report.eligibleJunctions.length,excluded:report.excluded,omitted:report.omittedRefs.length}:null,diagnosticError,obstructions,stats,searchStats:ss,diagnosticStats:ds};
  console.log('P7_ROADKILL_CENSUS '+JSON.stringify(summary));
 });
}

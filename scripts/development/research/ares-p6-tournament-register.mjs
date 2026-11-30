import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createProject} from '../../../src/core/city-model.js';
import {buildRoadGraph} from '../../../src/core/road-graph.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {ARES_SOURCE_VERSION,PROJECT_SCHEMA_VERSION} from '../../../src/core/version.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {G_MANIFEST,selectGCorpusGroup} from './ares-p4-g-corpus.mjs';
import {qualifyP6RoadMovement} from './ares-p6-road-qualification.mjs';

export const P6_TOURNAMENT=riFreeze(JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p6-tournament-v1.json',import.meta.url),'utf8')));
const groups=new Map(G_MANIFEST.groups.map(r=>[r.id,r]));
const sha=s=>createHash('sha256').update(s).digest('hex');
export function registerP6Tournament(morphology,part){
 const rows=P6_TOURNAMENT.rows.filter(r=>r.options.morphology===morphology).slice(part*5,(part+1)*5);
 assert.equal(rows.length,5);
 for(const row of rows)test('P6 Royal Tournament '+row.id,async()=>{
  assert.equal(ARES_SOURCE_VERSION,P6_TOURNAMENT.appVersion);assert.equal(PROJECT_SCHEMA_VERSION,P6_TOURNAMENT.schemaVersion);
  let project,graph,source=null;
  const base={id:row.id,recipe:row.options,offset:row.offset,preferredGroup:row.preferredGroup,authority:'none'};
  const unavailable=(reason,detail)=>console.log('P6_TOURNAMENT_RESULT '+JSON.stringify({...base,source,group:null,selectedRoadIds:[],selection:reason,detail,strict:{status:'unavailable',reason},frontage:{status:'unavailable',reason}}));
  try{project=createProject(row.options);validateStoredProject(project);graph=buildRoadGraph(project.city);}
  catch(error){unavailable('generation-unavailable',error.message);return;}
  assert.equal(project.options.size,row.options.size);assert.equal(project.options.morphology,row.options.morphology);
  const before=aresReplayJson(project);source=sha(before);
  if(!graph.valid){unavailable('invalid-source-graph',graph.issues);return;}
  const attempts=[];
  let chosen=null;
  for(const name of new Set([row.preferredGroup,'eight-chain','five-chain','five-branch','quad','eight-loop','pentagon'])){
   const spec=groups.get(name);assert.ok(spec);
   const result=selectGCorpusGroup(graph,spec);attempts.push({id:name,status:result.status,visits:result.visits});
   if(result.status==='selected'){chosen=result;break;}
  }
  if(!chosen){unavailable(attempts.some(x=>x.status==='selection-limit')?'selection-limit':'selection-unavailable',attempts);assert.equal(aresReplayJson(project),before);return;}
  const run=async permissions=>{
   const b=createSpatialPreservationBudget();
   const result=await qualifyP6RoadMovement(project,1,chosen.selectedRoadIds,row.offset,b,{permissions});
   const stats=b.snapshot();
   assert.equal(result.authority,'none');assert.ok(stats.work<=8000000&&stats.expansions<=32768);
   if(result.status==='verified-detached-road-movement'){
    assert.equal(result.landVerified,true);assert.ok(result.counts.modified>0);assert.equal(result.counts.added,0);assert.equal(result.counts.retired,0);
    assert.ok(result.delta.modified.some(x=>x.ref.collection==='nodes'));
    assert.deepEqual(result.operation.geometry.offset,row.offset);
    assert.equal(result.operation.permissions.alternativeFrontage,!!permissions.alternativeFrontage);
   }else{assert.equal(result.status,'refused');assert.equal(result.delta,null);assert.equal(result.landVerified,false);assert.ok(result.reason);}
   assert.equal(aresReplayJson(project),before);
   return {status:result.status,stage:result.stage,reason:result.reason,details:result.details??null,counts:result.counts??null,
    assemblyCounts:result.assemblyCounts??null,frontageDetails:result.frontageDetails??null,jointCounts:result.jointCounts??null,
    work:stats.work,expansions:stats.expansions,deltaHash:result.delta?sha(JSON.stringify(result.delta)):null};
  };
  // Paired independent trials, not two budgets for one live operation.
  const strict=await run({}),frontage=await run({alternativeFrontage:true});
  console.log('P6_TOURNAMENT_RESULT '+JSON.stringify({...base,source,group:chosen.id,selectedRoadIds:chosen.selectedRoadIds,selection:'selected',selectionAttempts:attempts,
   nodeCount:project.city.nodes.length,propertyCount:project.city.properties.length,strict,frontage}));
 });
}

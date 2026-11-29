// Grand Tournament inputs only. Use the same sizes, group preferences and
// offsets as the prior 100-city protocol, but a new deterministic seed namespace.
// No externally supplied city, operation, archive witness or editing authority.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createProject} from '../../../src/core/city-model.js';
import {buildRoadGraph} from '../../../src/core/road-graph.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {APP_VERSION,PROJECT_SCHEMA_VERSION} from '../../../src/core/version.js';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {normalizeSpatialRoadGroup} from '../../../src/core/spatial-recovery-road-adapter.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {G_MANIFEST,selectGCorpusGroup} from './ares-p4-g-corpus.mjs';
const protocol=JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p6-tournament-v1.json',import.meta.url),'utf8'));
const equal=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
export const isFreshBoundaryId=id=>typeof id==='string'&&id.startsWith('p7:fresh:');
const recipes=riFreeze(protocol.rows.map(r=>({id:'p7:fresh:'+r.id,options:{...r.options,seed:'ares-grand-tournament-v1-'+r.id},preferredGroup:r.preferredGroup,offset:{...r.offset}})));
export function freshBoundaryRecipes(){return recipes;}
export function materializeFreshBoundaryCase(id){
 const recipe=recipes.find(r=>r.id===id);
 if(!recipe)throw Error('Unknown Grand Tournament recipe.');
 if(APP_VERSION!==protocol.appVersion||PROJECT_SCHEMA_VERSION!==protocol.schemaVersion)throw Error('Grand Tournament source version changed.');
 const project=createProject(recipe.options);validateStoredProject(project);
 const source=createHash('sha256').update(aresReplayJson(project)).digest('hex');
 const graph=buildRoadGraph(project.city);
 if(!graph.valid)throw Error('Grand Tournament source graph invalid.');
 let chosen=null;
 for(const name of new Set([recipe.preferredGroup,'eight-chain','five-chain','five-branch','quad','eight-loop','pentagon'])){
  const spec=G_MANIFEST.groups.find(g=>g.id===name);
  const result=selectGCorpusGroup(graph,spec);
  if(result.status==='selected'){chosen=result;break;}
 }
 if(!chosen)return {project,source,context:null,reason:'selection-unavailable'};
 const operation=normalizeSpatialRoadGroup(project,1,[...chosen.selectedRoadIds],recipe.offset,{alternativeFrontage:false});
 if(!equal(operation.editedRefs.map(r=>r.id),chosen.selectedRoadIds)||!equal(operation.geometry.offset,recipe.offset))throw Error('Grand Tournament intent changed.');
 if(createHash('sha256').update(aresReplayJson(project)).digest('hex')!==source)throw Error('Grand Tournament source mutated.');
 return {project,source,context:createAresDiagnosticContext({version:1,sessionId:id,sourceVersion:APP_VERSION,operation}),group:chosen.id};
}

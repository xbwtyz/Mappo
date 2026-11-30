import {createP7GraphMemo} from './ares-p7-graph-memo.mjs';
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
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
import {G_MANIFEST,selectGCorpusGroup} from './ares-p4-g-corpus.mjs';
const protocol=JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p6-tournament-v1.json',import.meta.url),'utf8'));
const equal=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
export const isFreshBoundaryId=id=>typeof id==='string'&&id.startsWith('p7:fresh:');
const recipes=riFreeze(protocol.rows.map(r=>({id:'p7:fresh:'+r.id,options:{...r.options,seed:'ares-grand-tournament-v1-'+r.id},preferredGroup:r.preferredGroup,offset:{...r.offset}})));
export function freshBoundaryRecipes(){return recipes;}
// Only the exact object produced by the fresh generator, with unchanged
// persisted fingerprint, can authorize this detached classification policy.
const freshClassificationSources=new WeakMap();
export function isFreshGeneratedClassification(project,b){
 const expected=freshClassificationSources.get(project);
 if(!expected)return false;
 const encoded=aresReplayJson(project,b);b.spend(Math.max(1,Math.ceil(Buffer.byteLength(encoded)/64)));
 return createHash('sha256').update(encoded).digest('hex')===expected;
}
export function materializeFreshBoundaryCase(id){
 const recipe=recipes.find(r=>r.id===id);
 if(!recipe)throw Error('Unknown Grand Tournament recipe.');
 if(APP_VERSION!==protocol.appVersion||PROJECT_SCHEMA_VERSION!==protocol.schemaVersion)throw Error('Grand Tournament source version changed.');
 const project=createProject(recipe.options);validateStoredProject(project);
 const source=createHash('sha256').update(aresReplayJson(project)).digest('hex');
 freshClassificationSources.set(project,source);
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

// One fresh execution owns its budget and in-memory upstream results. A new
// top-level invocation creates a new session even if it has an external parent.
// Stage results are never imported from disk or supplied as candidate authority.
const freshSessions=new WeakMap(),freshGraphMemos=new WeakMap();
export const freshGraphMemo=root=>freshGraphMemos.get(root)??null;
export function freshStageBudget(limits,parent){
 if(parent&&freshSessions.has(parent))return parent;
 const root=createLareBudget(limits,{ceiling:limits,parent});
 freshSessions.set(root,new Map());
 freshGraphMemos.set(root,createP7GraphMemo());
 return root;
}
export async function freshPrior(root,id,stage,options={}){
 const cache=freshSessions.get(root);
 if(!cache)throw Error('Fresh recovery session required.');
 if(!cache.has(stage))cache.set(stage,new Map());
 const rows=cache.get(stage),key=aresReplayJson({id,options});
 if(!rows.has(key))rows.set(key,await stage(id,{...options,research:true,parent:root}));
 return rows.get(key);
}


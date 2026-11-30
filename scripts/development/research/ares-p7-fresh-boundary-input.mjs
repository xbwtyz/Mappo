// Grand Tournament inputs only. Use the same sizes, group preferences and
// offsets as the prior 100-city protocol, but a new deterministic seed namespace.
// No externally supplied city, operation, archive witness or editing authority.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createProject} from '../../../src/core/city-model.js';
import {buildRoadGraph} from '../../../src/core/road-graph.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {APP_VERSION,PROJECT_SCHEMA_VERSION} from '../../../src/core/version.js';
import {bindAresOperationContext} from './ares-p7-operation-input.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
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
function materializeFreshBoundaryCaseUncached(id){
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
 const context=bindAresOperationContext(project,{sessionId:id,revision:1,selectedRoadIds:[...chosen.selectedRoadIds],offset:recipe.offset,permissions:{alternativeFrontage:false}}),operation=context.operation;
 if(!equal(operation.editedRefs.map(r=>r.id),chosen.selectedRoadIds)||!equal(operation.geometry.offset,recipe.offset))throw Error('Grand Tournament intent changed.');
 if(createHash('sha256').update(aresReplayJson(project)).digest('hex')!==source)throw Error('Grand Tournament source mutated.');
 return {project,source,context,group:chosen.id};
}

// Reuse only a freshly generated immutable source inside its owning root.
// Unscoped callers retain fresh materialization. No external snapshot, prior
// outcome, candidate or verification certificate can populate this cache.
function freezeFreshInput(value,budget){
 budget.spend();
 if(value&&typeof value==='object'){
  for(const child of Object.values(value))freezeFreshInput(child,budget);
  if(!Object.isFrozen(value))Object.freeze(value);
 }
 return value;
}
export function materializeFreshBoundaryCase(id,root=null){
 const memo=operationInputMemo(root);
 if(!memo)return materializeFreshBoundaryCaseUncached(id);
 root.spend();memo.lookupWork++;
 if(memo.input&&memo.id===id){memo.hits++;return memo.input;}
 const started=performance.now();memo.materializations++;
 try{
  const input=materializeFreshBoundaryCaseUncached(id),before=root.snapshot().work;
  try{freezeFreshInput(input,root);}finally{memo.freezeWork+=root.snapshot().work-before;}
  // One retained source per root; a different recipe never aliases it.
  if(!memo.input){memo.id=id;memo.input=input;}
  return input;
 }finally{memo.elapsedMs+=Math.round(performance.now()-started);}
}
export function freshInputStats(root){
 const m=operationInputMemo(root);
 return m?Object.freeze({hits:m.hits,materializations:m.materializations,elapsedMs:m.elapsedMs,freezeWork:m.freezeWork,lookupWork:m.lookupWork}):null;
}
import {operationInputMemo} from './ares-p7-operation-session-state.mjs';
export {freshSourceReferenceMemo,freshBoundaryGeometryMemo,freshGraphMemo,freshExactIntentPreparation,freshBoundaryReplayEnabled,freshStageBudget,freshPrior} from './ares-p7-operation-session-state.mjs';

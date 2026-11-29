// Fixed P6 tournament recipes, not an arbitrary city or serialized authority.
import {readFileSync} from 'node:fs';
import {isFreshBoundaryId,materializeFreshBoundaryCase} from './ares-p7-fresh-boundary-input.mjs';
import {createHash} from 'node:crypto';
import {createProject} from '../../../src/core/city-model.js';
import {buildRoadGraph} from '../../../src/core/road-graph.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {APP_VERSION,PROJECT_SCHEMA_VERSION} from '../../../src/core/version.js';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {normalizeSpatialRoadGroup} from '../../../src/core/spatial-recovery-road-adapter.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {G_MANIFEST,selectGCorpusGroup,enumerateGSlots} from './ares-p4-g-corpus.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../../../'+path,import.meta.url),'utf8'));
const manifest=riFreeze(read('tests/fixtures/ares-p6-tournament-v1.json'));
const jobs=[141112239719,141112239720,141112239724,141112239730,141112239734,141112239762,141112239805,141112239807,141112239830,141112239834,141112239852,141112239853,141112239861,141112239904,141112239967];
const rows=new Map();
const equal=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
for(const job of jobs){
 const e=read('docs/research/evidence/p6-tournament-46187999003-'+job+'.json');
 if(e.version!==1||e.source!=='99b158f055b5a4c57d85c0bed12461ce51266d0e'||e.run!==46187999003||e.attempt!==1||e.aggregate!==141114196934||e.job!==job)throw Error('P7 archive identity mismatch.');
 for(const row of e.rows){
  if(rows.has(row.id))throw Error('Duplicate P7 source.');
  rows.set(row.id,riFreeze(row));
 }
}
if(rows.size!==100||manifest.rows.length!==100)throw Error('P7 source inventory incomplete.');
// Positive controls from prior G geometry qualification; distinct from
// the 100-city rematch. Recompute geometry rather than replay witnesses.
export const P7_ADJUSTED_CONTROLS=Object.freeze([
 'p7:strict:g:radial-small:five-branch:50:diagonal',
 'p7:strict:g:planned-medium:five-branch:75:x',
 'p7:strict:g:linear-medium:eight-chain:50:y',
 'p7:strict:g:organic-large:quad:75:x'
]);
function controlLock(id){
 const key=id.slice('p7:strict:g:'.length),slot=enumerateGSlots().find(r=>r.id===key);
 const recipe=G_MANIFEST.cities.find(r=>r.id===slot.city);
 const evidence=['a','b'].flatMap(part=>read('tests/fixtures/ares-p4-evidence/large-corpus-45983786171-'+part+'.json').rows).filter(r=>r.id===key);
 const inv=read('tests/fixtures/ares-p4-g-frozen-inventory.json').rows.find(r=>r.id===slot.city);
 const group=inv.groups.find(r=>r.id===slot.group),prior=evidence[0];
 if(evidence.length!==1||prior.category!=='geometry-recovered'||prior.audit?.status!=='geometry-verified'||prior.audit.sweptUnresolved!==0||prior.source!==inv.source||!equal(prior.selectedRoadIds,group.selectedRoadIds)||!equal(prior.offset,slot.offset))throw Error('P7 positive control identity mismatch.');
 return riFreeze({id,source:inv.source,limits:G_MANIFEST.search.root,slot,selectedRoadIds:group.selectedRoadIds,recipe:recipe.options,preferredGroup:slot.group,group:slot.group,permissions:{alternativeFrontage:false},control:true});
}
// Previously qualified actual P6 movement, a deliberately easy full-pipeline
// control. Generated internally on each call; not part of tournament scores.
export const P7_SMALL_CONTROL='p7:strict:small-planned-control';
const smallRecipe=Object.freeze({seed:'c2-planned',size:'small',morphology:'planned'});
function smallLock(){
 const project=createProject(smallRecipe);validateStoredProject(project);
 return riFreeze({id:P7_SMALL_CONTROL,source:createHash('sha256').update(aresReplayJson(project),'utf8').digest('hex'),limits:G_MANIFEST.search.root,slot:{offset:{x:.05,y:0}},selectedRoadIds:['RD-0113','RD-0114'],recipe:smallRecipe,permissions:{alternativeFrontage:false},smallControl:true});
}
// Lock only source identity, never a previous candidate or solution.
const grandJobs=[141268501142,141268501144,141268501148,141268501150,141268501152,141268501160,141268501164,141268501172,141268501182,141268501184,141268501192,141268501197,141268501208,141268501209,141268501215,141268501221];
let grandRows=null;
function freshGrandLock(id,input){
 if(!grandRows){
  const index=new Map();
  for(const jobId of grandJobs){
   const a=read('docs/research/evidence/p7-grand-schema11-46238075885-'+jobId+'.json');
   if(a.source!=='e060a08c0b691a3ea147944c4b2fecb5607a9a22'||a.runId!==46238075885||a.jobId!==jobId||a.attempt!==1||a.completenessJob!==141268821582)throw Error('Grand archive identity mismatch.');
   for(const r of a.records){if(index.has(r.id))throw Error('Duplicate Grand recipe.');index.set(r.id,r);}
  }
  if(index.size!==100)throw Error('Incomplete Grand cohort.');
  grandRows=index;
 }
 const row=grandRows.get(id),op=input.context?.operation;
 if(!row||!op||row.source!==input.source||row.group!==input.group||!equal(row.offset,op.geometry.offset)||op.permissions.alternativeFrontage||op.permissions.destruction||op.permissions.regeneration||op.permissions.uniformScaling)throw Error('Grand input identity mismatch.');
 return riFreeze({id,source:input.source,limits:G_MANIFEST.search.root,slot:{offset:row.offset},offset:row.offset,selectedRoadIds:op.editedRefs.map(r=>r.id),group:row.group,permissions:{alternativeFrontage:false}});
}
export function p7TournamentLock(id){
 if(isFreshBoundaryId(id))return freshGrandLock(id,materializeFreshBoundaryCase(id));
 if(id===P7_SMALL_CONTROL)return smallLock();
 if(P7_ADJUSTED_CONTROLS.includes(id))return controlLock(id);
 if(typeof id!=='string'||!/^p7:(strict|frontage):p6-(radial|organic|linear|planned)-\d{2}$/.test(id))throw Error('Frozen P7 recipe ID required.');
 const [,arm,key]=id.split(':'),row=rows.get(key),recipe=manifest.rows.find(r=>r.id===key);
 if(!recipe||!row||row.selection!=='selected'||!equal(recipe.options,row.recipe)||!equal(recipe.offset,row.offset)||recipe.preferredGroup!==row.preferredGroup||!row.selectedRoadIds.length||!/^[a-f0-9]{64}$/.test(row.source))throw Error('P7 recipe mismatch.');
 return riFreeze({id,source:row.source,limits:G_MANIFEST.search.root,slot:{city:key,offset:recipe.offset},selectedRoadIds:row.selectedRoadIds,recipe:recipe.options,preferredGroup:recipe.preferredGroup,group:row.group,permissions:{alternativeFrontage:arm==='frontage'}});
}
export function materializeP7TournamentCase(id){
 if(isFreshBoundaryId(id)){
  const input=materializeFreshBoundaryCase(id),lock=freshGrandLock(id,input);
  return {project:input.project,context:input.context,limits:lock.limits};
 }
 const lock=p7TournamentLock(id);
 if(APP_VERSION!==manifest.appVersion||PROJECT_SCHEMA_VERSION!==manifest.schemaVersion)throw Error('P7 source version changed.');
 const project=createProject(lock.recipe);validateStoredProject(project);
 if(createHash('sha256').update(aresReplayJson(project),'utf8').digest('hex')!==lock.source)throw Error('P7 regenerated source mismatch.');
 const graph=buildRoadGraph(project.city);
 if(!graph.valid)throw Error('P7 source graph invalid.');
 let chosen=null;
 if(!lock.smallControl)for(const name of new Set(lock.control?[lock.group]:[lock.preferredGroup,'eight-chain','five-chain','five-branch','quad','eight-loop','pentagon'])){
  const spec=G_MANIFEST.groups.find(g=>g.id===name);
  const result=selectGCorpusGroup(graph,spec);
  if(result.status==='selected'){chosen=result;break;}
 }
 if(!lock.smallControl&&(!chosen||chosen.id!==lock.group||!equal(chosen.selectedRoadIds,lock.selectedRoadIds)))throw Error('P7 selection differs from frozen intent.');
 const operation=normalizeSpatialRoadGroup(project,1,[...lock.selectedRoadIds],lock.slot.offset,lock.permissions);
 if(!equal(operation.editedRefs.map(r=>r.id),lock.selectedRoadIds)||!equal(operation.geometry.offset,lock.slot.offset))throw Error('P7 operation differs from frozen intent.');
 return {project,context:createAresDiagnosticContext({version:1,sessionId:id,sourceVersion:APP_VERSION,operation}),limits:lock.limits};
}

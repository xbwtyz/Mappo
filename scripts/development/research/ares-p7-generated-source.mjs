// Fresh generator object admission. No caller-supplied stamp, source digest,
// arbitrary snapshot, or historical case identifier can populate this registry.
import {GENERATOR_VERSION} from '../../../src/core/version.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {createProject} from '../../../src/core/city-model.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {digestAresValueSync,digestAresTextSync} from './ares-p7-operation-digest-sync.mjs';
const sources=new WeakMap();
export function createP7GeneratedSource(options){
 const project=createProject(options);validateStoredProject(project);
 const source=digestAresValueSync(project);sources.set(project,source);
 return {project,source};
}
export function isFreshGeneratedClassification(project,b){
 const expected=sources.get(project);
 return expected!==undefined&&digestAresValueSync(project,b)===expected;
}

// Detached editor/worker admission: independently reproduce a default,
// current-version generated source and compare every persisted field.
// No caller flags, seed alone, individual stamps, or revision can grant
// road/block authorship. Non-default generator options not fully persisted
// in Schema 11 remain conservative. Only one bounded preset generation;
// the existing generator itself is not LARE-metered.
export function reproduceP7GeneratedSource(snapshot,b){
 if(snapshot?.generatorVersion!==GENERATOR_VERSION||typeof snapshot.seed!=='string'||!snapshot.seed.length||
  snapshot.seed.length>200||!['small','medium','large'].includes(snapshot.options?.size)||
  !['radial','organic','linear','planned'].includes(snapshot.options?.morphology))return null;
 if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers']
   .some(key=>(snapshot.city[key]??[]).length))return null;
 const before=aresReplayJson(snapshot,b),source=digestAresTextSync(before,b);
 // Do not initiate optional generator work on a nearly depleted root.
 if(b.snapshot().remainingWork<1000000||!b.snapshot().remainingExpansions)return null;
 let fresh;
 try{fresh=createP7GeneratedSource({seed:snapshot.seed,size:snapshot.options.size,morphology:snapshot.options.morphology});}
 catch(e){return null;}
 if(fresh.source!==source||aresReplayJson(fresh.project,b)!==before)return null;
 return fresh;
}

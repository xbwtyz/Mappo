// Fresh generator object admission. No caller-supplied stamp, source digest,
// arbitrary snapshot, or historical case identifier can populate this registry.
import {createProject} from '../../../src/core/city-model.js';
import {validateStoredProject} from '../../../src/data/project-validation.js';
import {digestAresValueSync} from './ares-p7-operation-digest-sync.mjs';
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

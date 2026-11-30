// D-07 stage 1: explicit detached operation input. No corpus, filesystem,
// Node crypto, worker, solver invocation, Apply authority or live freshness.
import {ARES_SOURCE_VERSION,PROJECT_SCHEMA_VERSION} from '../../../src/core/version.js';
import {createAresDiagnosticContext} from '../../../src/core/ares-diagnostic-contract.js';
import {normalizeSpatialRoadGroup} from '../../../src/core/spatial-recovery-road-adapter.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {hydrateProjectS10} from '../../../src/core/building-project-s10.js';
import {validateJsonTree,validateStoredProject} from '../../../src/data/project-validation.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {treasuryRootLimits} from './ares-p7-treasury-tiers.mjs';
export const ARES_OPERATION_INPUT_VERSION=1;
function exactRecord(value,keys,label){
 if(!value||typeof value!=='object'||Array.isArray(value)||
    ![Object.prototype,null].includes(Object.getPrototypeOf(value))||
    Object.keys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))
  throw Error('Invalid ARES '+label);
}
// The corpus caller already owns and validates its generated project. Do not
// clone or freeze that project here: keep original object identity, generated
// provenance admission, and the existing charged root-freeze accounting.
export function bindAresOperationContext(project,request){
 exactRecord(request,['sessionId','revision','selectedRoadIds','offset','permissions'],'operation request');
 if(project?.schemaVersion!==PROJECT_SCHEMA_VERSION||PROJECT_SCHEMA_VERSION!==11)
  throw Error('ARES input requires Schema 11');
 if(!request.permissions||typeof request.permissions!=='object'||Array.isArray(request.permissions))
  throw Error('Explicit ARES permissions required');
 const operation=normalizeSpatialRoadGroup(project,request.revision,request.selectedRoadIds,request.offset,request.permissions);
 const roads=new Set(project.city.roads.map(r=>r.id));
 if(operation.editedRefs.some(r=>!roads.has(r.id)))throw Error('ARES selected road missing from snapshot');
 return createAresDiagnosticContext({version:1,sessionId:request.sessionId,sourceVersion:ARES_SOURCE_VERSION,operation});
}
export function bindAresBudgetProfile(profile){
 exactRecord(profile,['trialWork','experimental'],'budget profile');
 if(typeof profile.experimental!=='boolean')throw Error('Explicit ARES experimental tier flag required');
 const limits=treasuryRootLimits(profile.trialWork,profile.experimental);
 return riFreeze({trialWork:profile.trialWork,experimental:profile.experimental,limits:{...limits}});
}
// Accept only persisted snapshot data, never a candidate, lock, archived
// witness or caller-provided authority. Hydrate derived building views on a
// private copy; the accepted editor object is never touched. This contract
// is not yet an input to the full corpus-bound solver.
export function prepareAresOperationInput(project,request){
 exactRecord(request,['version','research','operation','budgetProfile'],'input request');
 if(request.version!==ARES_OPERATION_INPUT_VERSION||request.research!==true)
  throw Error('Explicit detached ARES input consent and version required');
 const profile=bindAresBudgetProfile(request.budgetProfile);
 const raw=JSON.parse(aresReplayJson(project));
 validateJsonTree(raw);
 if(raw?.schemaVersion!==11)throw Error('ARES input requires Schema 11');
 const snapshot=hydrateProjectS10(raw);
 validateStoredProject(snapshot);
 const context=bindAresOperationContext(snapshot,request.operation);
 const permissions=context.operation.permissions;
 // No general frontage/scaling/regeneration policy is being integrated here.
 // Explicit destruction intent is recorded only; not permission to execute.
 if(permissions.alternativeFrontage||permissions.uniformScaling||permissions.regeneration)
  throw Error('Unsupported ARES detached input concession');
 return riFreeze({version:ARES_OPERATION_INPUT_VERSION,authority:'none',project:snapshot,context,budgetProfile:profile});
}

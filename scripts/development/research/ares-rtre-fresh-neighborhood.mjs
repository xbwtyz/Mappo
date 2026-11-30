import { createHash } from 'node:crypto';
import { lockedRtreCase,materializeLockedRtreCase } from './ares-rtre-locked-recipes.mjs';
import { aresReplayJson } from '../../../src/core/ares-diagnostic-replay.js';
import { riFreeze } from '../../../src/core/road-impact-model.js';
import { observeRtreOperationNeighborhood,classifyRtreOperationNeighborhood } from './ares-rtre-operation-neighborhood.mjs';

// Research-only recipe boundary. No project argument, no serialized permit,
// no supplied provenance, no caller-provided editable list. Fresh generation
// is fixture setup (outside timed search); all ensuing observation and
// eligibility accounting uses the one caller-owned root.
const exact=(a,b)=>aresReplayJson(a)===aresReplayJson(b);
function readOptions(options){
  if(!options||Array.isArray(options)||![Object.prototype,null].includes(Object.getPrototypeOf(options))||
    Reflect.ownKeys(options).length!==3||
    !['mode','maxObjects','maxHops'].every(k=>Object.hasOwn(options,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(options,k),'value'))||
    !['strict','adaptive'].includes(options.mode)||!Number.isSafeInteger(options.maxObjects)||options.maxObjects<1||
    !Number.isSafeInteger(options.maxHops)||options.maxHops<0)throw Error('Invalid explicit RTRE research options.');
  return {mode:options.mode,maxObjects:options.maxObjects,maxHops:options.maxHops};
}
function checkBudget(budget,limits){
  if(typeof budget?.snapshot!=='function'||typeof budget?.spend!=='function'||typeof budget?.expand!=='function')
    throw Error('Existing RTRE research budget required.');
  const s=budget.snapshot();
  if(!['work','expansions','remainingWork','remainingExpansions'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)||
    s.work+s.remainingWork>limits.work||s.expansions+s.remainingExpansions>limits.stateExpansions)
    throw Error('RTRE research budget exceeds frozen allowance.');
}
export async function inspectFreshRtreNeighborhood(caseId,optionsInput,budget){
  if(typeof caseId!=='string')throw Error('Frozen RTRE recipe ID required, not a city.');
  const lock=lockedRtreCase(caseId);
  const options=readOptions(optionsInput);
  checkBudget(budget,lock.limits);
  // The module itself creates and validates this city from the frozen P3
  // recipe, not a caller snapshot. No mutation/editor session intervenes.
  const f=materializeLockedRtreCase(caseId),source=f.project;
  const before=aresReplayJson(source,budget),bytes=Buffer.from(before,'utf8');
  budget.spend(Math.max(1,Math.ceil(bytes.length/64)));
  const fingerprint=createHash('sha256').update(bytes).digest('hex');
  if(fingerprint!==lock.source||(!lock.slot&&!exact(f.context.operation,lock.operation))||!exact(f.limits,lock.limits))
    throw Error('Frozen RTRE recipe identity changed.');
  const {geometry,neighborhood,limits}=await observeRtreOperationNeighborhood(source,f.context,options,budget,fingerprint);
  const result={version:1,caseId,context:f.context,mode:options.mode,limits,snapshotFingerprint:fingerprint,
    authorship:'fresh-frozen-generator-recipe',status:'observed',requested:geometry.requested,
    geometryDiagnostics:geometry.diagnostics,observationStatus:neighborhood.status,
    entries:neighborhood.entries,omittedRefs:neighborhood.omittedRefs,eligibleJunctions:[],excluded:[]};
  const classified=classifyRtreOperationNeighborhood(source,geometry,neighborhood,options,budget);
  result.status=classified.status;
  result.eligibleJunctions=classified.eligibleJunctions;
  result.excluded=classified.excluded;
  // The report is descriptive research eligibility, never an authority
  // token or a mutable candidate. Future research must regenerate/recheck
  // the recipe internally rather than trust a serialized report.
  if(aresReplayJson(source,budget)!==before)throw Error('Fresh RTRE source mutated.');
  aresReplayJson(result,budget);
  return riFreeze(result);
}

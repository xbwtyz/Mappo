// Shared operation-scoped research session ownership. Historical fresh adapters
// retain exactly the same budget, cache and prior-result semantics.
import {createP7BoundaryGeometryMemo} from './ares-p7-boundary-geometry-memo.mjs';
import {createP7SourceReferenceMemo} from './ares-p7-source-references.mjs';
import {createP7GraphMemo} from './ares-p7-graph-memo.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
// One fresh execution owns its budget and in-memory upstream results. A new
// top-level invocation creates a new session even if it has an external parent.
// Stage results are never imported from disk or supplied as candidate authority.
const freshSessions=new WeakMap(),freshGraphMemos=new WeakMap(),freshInputMemos=new WeakMap(),freshReferenceMemos=new WeakMap(),freshPurposes=new WeakMap(),freshBoundaryMemos=new WeakMap();
export const freshBoundaryGeometryMemo=root=>freshBoundaryMemos.get(root)??null;
export const freshGraphMemo=root=>freshGraphMemos.get(root)??null;
export const freshExactIntentPreparation=root=>freshPurposes.get(root)?.exactIntentPreparation===true;
export const freshBoundaryReplayEnabled=root=>freshExactIntentPreparation(root)&&freshPurposes.get(root)?.reuseBoundaryReplay===true;
export function freshStageBudget(limits,parent,{exactIntentPreparation=false,reuseBoundaryReplay=true}={}){
 if(typeof reuseBoundaryReplay!=='boolean')throw Error('Invalid boundary replay purpose');
 if(typeof exactIntentPreparation!=='boolean')throw Error('Invalid fresh preparation purpose');
 if(parent&&freshSessions.has(parent)){
  if(exactIntentPreparation&&!freshExactIntentPreparation(parent))throw Error('Cannot change an active fresh session purpose');
  return parent;
 }
 const root=createLareBudget(limits,{ceiling:limits,parent});
 freshSessions.set(root,new Map());
 freshPurposes.set(root,Object.freeze({exactIntentPreparation,reuseBoundaryReplay}));
 freshGraphMemos.set(root,createP7GraphMemo({recordReuse:true}));
 freshBoundaryMemos.set(root,createP7BoundaryGeometryMemo());
 freshInputMemos.set(root,{id:null,input:null,hits:0,materializations:0,elapsedMs:0,freezeWork:0,lookupWork:0});
 freshReferenceMemos.set(root,createP7SourceReferenceMemo());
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


export const freshSourceReferenceMemo=root=>freshReferenceMemos.get(root)??null;
export const operationInputMemo=root=>freshInputMemos.get(root)??null;

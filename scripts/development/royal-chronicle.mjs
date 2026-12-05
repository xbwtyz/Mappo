// Detached research-only history. No native editor publication, external
// receipts, archive format change, or reliance on a hash for replay identity.
import {NwDiagnosticError} from '../../src/native/world-diagnostic.js';
import {nwCreateStructureMeter,nwAssertMonotoneAllocation} from '../../src/native/world-structure.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';
const MAX_ENTRIES=32,MAX_BYTES=16*1024*1024;
function fail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Royal Chronicle: '+message);}
function immutable(root,m){
 const todo=[root],seen=new Set();
 while(todo.length){
  const v=todo.pop();m.spend();if(!v||typeof v!=='object'||seen.has(v))continue;
  if(!Object.isFrozen(v))fail('deep immutable snapshot required');
  seen.add(v);for(const x of Object.values(v)){m.spend();todo.push(x);}
 }
}
function law(project,m){return withUnitedAdmissionGrid(m,()=>nwValidateRelationships(project,m));}
function derive(before,after,m){
 const a=before.world,b=after.world;
 // First cohort deliberately excludes growth, allocation changes, reorder,
 // policy changes and topology. Full history remains the required fallback.
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem||a.allocation!==b.allocation||a.policies!==b.policies||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)return null;
 const patches=[];
 for(const kind of ['entities','relations']){
  for(let i=0;i<a[kind].length;i++){
   m.spend();const old=a[kind][i],next=b[kind][i];
   if(old.id!==next.id||old.kind!==next.kind)return null;
   if(old!==next)patches.push(Object.freeze({kind,i,before:old,after:next}));
  }
 }
 if(!patches.length)return null;
 // Serialized payload estimate, not a claim about retained JS heap.
 const bytes=new TextEncoder().encode(JSON.stringify(patches)).byteLength;
 m.spend(1+Math.ceil(bytes/64));if(bytes>MAX_BYTES)fail('delta byte capacity','RESOURCE_EXHAUSTED');
 return Object.freeze({patches:Object.freeze(patches),bytes});
}
export function createRoyalChronicle(base,m=nwCreateStructureMeter()){
 law(base,m);immutable(base,m);
 let live=base,undo=[],redo=[];
 const size=entries=>entries.reduce((n,e)=>n+e.bytes,0);
 function replay(expected,direction,q){
  if(expected!==live)fail('stale history base','STALE_REVIEW');
  const from=direction==='undo'?undo:redo,to=direction==='undo'?redo:undo;
  if(!from.length)fail('no '+direction+' history');
  const entry=from.at(-1),source=direction==='undo'?'after':'before',target=direction==='undo'?'before':'after';
  const entities=live.world.entities.slice(),relations=live.world.relations.slice(),arrays={entities,relations};
  q.spend(1+entities.length+relations.length);
  for(const p of entry.patches){
   q.spend();if(arrays[p.kind][p.i]!==p[source])fail('delta source identity mismatch','INTERNAL_VERIFICATION_DEFECT');
   arrays[p.kind][p.i]=p[target];
  }
  const next=Object.freeze({...live,world:Object.freeze({...live.world,entities:Object.freeze(entities),relations:Object.freeze(relations)})});
  nwAssertMonotoneAllocation(live.world.allocation,next.world.allocation,q);
  law(next,q);
  // Publish only after complete independent law and unchanged allocation.
  const remaining=from.slice(0,-1),destination=[...to,entry];
  if(direction==='undo'){undo=remaining;redo=destination;}else{redo=remaining;undo=destination;}
  live=next;return live;
 }
 return Object.freeze({
  current:()=>live,
  history:()=>Object.freeze({undo:undo.length,redo:redo.length,bytes:size(undo)+size(redo),lastRecords:undo.at(-1)?.patches.length??0}),
  commit(expected,candidate,q=nwCreateStructureMeter(4000000)){
   if(expected!==live)fail('stale history base','STALE_REVIEW');
   // Validate both complete structure/law and deep immutability before
   // storing a changed record. No user-supplied trusted delta.
   law(candidate,q);immutable(candidate,q);
   const entry=derive(live,candidate,q);if(!entry)return null;
   nwAssertMonotoneAllocation(live.world.allocation,candidate.world.allocation,q);
   const next=[...undo,entry];while(next.length>MAX_ENTRIES||size(next)>MAX_BYTES)next.shift();
   undo=next;redo=[];live=candidate;return live;
  },
  undo:(expected,q=nwCreateStructureMeter(4000000))=>replay(expected,'undo',q),
  redo:(expected,q=nwCreateStructureMeter(4000000))=>replay(expected,'redo',q)
 });
}

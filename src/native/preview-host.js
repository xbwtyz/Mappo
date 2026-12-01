// Private native accepted world. New world and import prepare before swap.
// Session identity is separate and never persisted; no edit/undo authority yet.
import { nwGenerateTown } from './town-generator.js';
import { nwEncodeNativeDocument,nwDecodeNativeDocument } from './world-archive.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwRenderPlan } from './preview-renderer.js';
import { nwBuildTranslation } from './world-transformation.js';
import { nwCreateStructureMeter } from './world-structure.js';
import { nwCanonicalWorldBytes } from './world-archive.js';
function nwHostFreeze(v){
 if(v&&typeof v==='object'){for(const x of Object.values(v))nwHostFreeze(x);Object.freeze(v);}return v;
}
export function nwSecureNamespace(){
 const crypto=globalThis.crypto;
 if(!crypto||typeof crypto.getRandomValues!=='function')throw Error('Secure entropy unavailable');
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function nwCreatePreviewHost({entropy=nwSecureNamespace,now=()=>new Date().toISOString()}={}){
 let accepted=null,used=new Set(),revision=0,pending=null,lastHistory=null;
 const EDIT_WORK=6000000,REVIEW_WORK=2000000,APPLY_WORK=EDIT_WORK-REVIEW_WORK,HISTORY_BYTES=16*1024*1024;
 function fresh(excluded){
  for(let i=0;i<16;i++){const n=entropy();if(typeof n!=='string'||!/^[a-f0-9]{32}$/.test(n))throw Error('Invalid secure namespace');if(!used.has(n)&&!excluded.has(n)){excluded.add(n);return n;}}
  throw Error('Unable to allocate a distinct secure namespace');
 }
 function stage(document,extra){
  // All fallible validation, identity creation and render preparation precede publication.
  nwValidateRelationships(document.project);
  const ex=new Set(extra),w=document.project.world;
  ex.add(w.id.slice(2));ex.add(document.documentId.slice(2));
  for(const n of w.allocation.namespaces)ex.add(n.namespace);
  const session=fresh(ex);
  const detached=nwHostFreeze(structuredClone(document));
  const plan=nwHostFreeze(nwRenderPlan(detached.project));
  const next=Object.freeze({document:detached,plan,session,revision:revision+1});
  used=new Set([...used,...ex]);revision++;accepted=next;pending=null;lastHistory=null;return accepted;
 }
 return Object.freeze({
  view(){return accepted;},
  generate({preset,seed,name}){
   const ex=new Set(),worldNamespace=fresh(ex),allocationNamespace=fresh(ex),docNamespace=fresh(ex);
   const r=nwGenerateTown({preset,seed,name,worldNamespace,allocationNamespace});
   const time=now(),document={format:'mappo-project',formatVersion:1,documentId:'d:'+docNamespace,appVersion:'0.4.0-dev',createdAt:time,savedAt:time,project:r.project};
   return stage(document,ex);
  },
  open(bytes){const r=nwDecodeNativeDocument(bytes);return stage(r.document,[]);},
  previewMove(request){
   pending=null;if(!accepted)throw Error('No accepted world');
   const base=accepted,m=nwCreateStructureMeter(REVIEW_WORK);
   const proposal=nwBuildTranslation(base.document.project,request,m);
   const plan=nwHostFreeze(nwRenderPlan(proposal.project,m));
   const bytes=nwCanonicalWorldBytes(proposal.project,m);
   const review=nwHostFreeze({intent:proposal.intent,effects:proposal.effects,plan,baseRevision:base.revision,work:m.snapshot().spent});
   pending={base,review,bytes};return review;
  },
  cancelMove(){pending=null;},
  applyMove(review,approvedIds){
   const p=pending;pending=null;
   if(!p||p.review!==review||p.base!==accepted)throw Error('Stale or absent move review');
   const expected=review.effects.map(e=>e.id);
   if(!Array.isArray(approvedIds)||approvedIds.length!==expected.length||approvedIds.some((id,i)=>id!==expected[i]))throw Error('Exact affected-record consent required');
   const m=nwCreateStructureMeter(APPLY_WORK);
   // Reconstruct from the immutable accepted base, not from caller geometry.
   const next=nwBuildTranslation(p.base.document.project,review.intent,m);
   const bytes=nwCanonicalWorldBytes(next.project,m);
   if(bytes.length!==p.bytes.length||bytes.some((x,i)=>x!==p.bytes[i]))throw Error('Reviewed geometry differs from independently verified result');
   if(JSON.stringify(next.effects)!==JSON.stringify(review.effects))throw Error('Reviewed effects differ');
   const beforeBytes=nwCanonicalWorldBytes(p.base.document.project,m);
   m.spend(Math.ceil((bytes.length+beforeBytes.length)/64));
   if(beforeBytes.length+bytes.length>HISTORY_BYTES)throw Error('History capacity exceeded');
   const document=nwHostFreeze({...p.base.document,project:next.project}),plan=nwHostFreeze(nwRenderPlan(document.project,m));
   const staged=Object.freeze({document,plan,session:p.base.session,revision:revision+1});
   // Keep exact reversible before/after state for the first native edit;
   // NW-04 B exposes replay and extends this bounded one-entry history.
   const entry=Object.freeze({before:p.base,after:staged,effects:review.effects,bytes:beforeBytes.length+bytes.length});
   if(accepted!==p.base)throw Error('Stale accepted world');
   lastHistory=entry;revision++;accepted=staged;return accepted;
  },
  save(workspace){
   if(!accepted)throw Error('No accepted world');
   const document={...accepted.document,savedAt:now()};
   if(workspace!==undefined)document.workspace=workspace;
   return nwEncodeNativeDocument(document);
  }
 });
}

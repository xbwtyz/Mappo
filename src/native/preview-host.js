// Private native accepted world. New world and import prepare before swap.
// Session identity is separate and never persisted; no edit/undo authority yet.
import { nwGenerateTown } from './town-generator.js';
import { nwEncodeNativeDocument,nwDecodeNativeDocument } from './world-archive.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwRenderPlan } from './preview-renderer.js';
function nwHostFreeze(v){
 if(v&&typeof v==='object'){for(const x of Object.values(v))nwHostFreeze(x);Object.freeze(v);}return v;
}
export function nwSecureNamespace(){
 const crypto=globalThis.crypto;
 if(!crypto||typeof crypto.getRandomValues!=='function')throw Error('Secure entropy unavailable');
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function nwCreatePreviewHost({entropy=nwSecureNamespace,now=()=>new Date().toISOString()}={}){
 let accepted=null,used=new Set(),revision=0;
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
  used=new Set([...used,...ex]);revision++;accepted=next;return accepted;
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
  save(workspace){
   if(!accepted)throw Error('No accepted world');
   const document={...accepted.document,savedAt:now()};
   if(workspace!==undefined)document.workspace=workspace;
   return nwEncodeNativeDocument(document);
  }
 });
}

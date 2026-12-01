// RS-B: bounded observational evidence and opt-in, single-slot recovery.
// No world authority, network, persistent journal, or untrusted error prose.
import { nwGetDiagnostic,nwGetDiagnosticCauses } from './world-diagnostic.js';
import { nwDecodeNativeDocument } from './world-archive.js';
export const NW_JOURNAL_LIMITS=Object.freeze({records:64,bytes:131072});
export const NW_CHECKPOINT_LIMIT=1024*1024;
export const NW_CHECKPOINT_KEY='mappo.native.recovery.v1';
const stages=new Set(['review','apply','api','command','render','runtime','unhandled-rejection','presentation','presentation-repair','notification','subscriber','cleanup','generate','open','undo','redo','checkpoint']);
const operations=new Set(['translate','coordinated-move','adaptive-move','access-move','group-translate','formation','replicate','rotate','scale','frontage','vertex-frontage','vertex-insert','vertex-delete','vertex-move','edge-move','path-point-insert','path-point-delete','path-point-move','road-create','road-retire','road-split','junction-create','junction-retire','retire','policy','generate','open','undo','redo','apply']);
const encoder=new TextEncoder();
function diagnostic(d){
 if(!d)return null;
 return {code:d.code,category:d.category,recoverability:d.recoverability,affectedRecordIds:[...d.affectedRecordIds],...(d.geometryRefs?{geometryRefs:d.geometryRefs.map(r=>({...r}))}:{}),...(d.work?{work:{...d.work}}:{})};
}
function work(w){
 if(!w||!Number.isSafeInteger(w.spent)||w.spent<0)return null;
 const limit=w.limit??w.budget;return {spent:w.spent,...(Number.isSafeInteger(limit)&&limit>=w.spent?{limit}:{}),...(typeof w.success==='boolean'?{success:w.success}:{})};
}
function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
export function nwCreateDiagnosticJournal(){
 let entries=[],bytes=0,sequence=0;
 return Object.freeze({
  record({stage,operation,revision,session,success,committed,error,work:meter}){
   const d=nwGetDiagnostic(error),causes=nwGetDiagnosticCauses(error);
   const entry=freeze({sequence:++sequence,stage:stages.has(stage)?stage:'runtime',operation:operations.has(operation)?operation:null,revision:Number.isSafeInteger(revision)?revision:null,session:typeof session==='string'&&/^[a-f0-9]{32}$/.test(session)?session:null,success:success===true,committed:committed===true,diagnostic:diagnostic(d),causes:causes.slice(0,16).map(diagnostic),work:work(meter)});
   const size=encoder.encode(JSON.stringify(entry)).length+1;
   if(size>NW_JOURNAL_LIMITS.bytes)return;
   while(entries.length&&(entries.length>=NW_JOURNAL_LIMITS.records||bytes+size>NW_JOURNAL_LIMITS.bytes))bytes-=entries.shift().size;
   entries.push({entry,size});bytes+=size;
  },
  snapshot(){return freeze({version:1,entries:entries.map(x=>x.entry),bytes,limits:NW_JOURNAL_LIMITS});},
  clear(){entries=[];bytes=0;},
  report({apiVersion,revision,session,archive}){
   return freeze({format:'mappo-bug-report',version:1,apiVersion,schemaVersion:12,revision,session,journal:this.snapshot(),...(archive?{archive}: {})});
  }
 });
}
export function nwCreateRecoverySlot(storage){
 // Single setItem replaces the previous slot atomically. Read is bounded
 // before parsing; native decoder is the only archive admission authority.
 function read(){
  const raw=storage().getItem(NW_CHECKPOINT_KEY);
  if(raw===null)return null;
  if(typeof raw!=='string'||raw.length>NW_CHECKPOINT_LIMIT)throw Error('Recovery checkpoint exceeds local limit');
  const bytes=encoder.encode(raw);if(bytes.length>NW_CHECKPOINT_LIMIT)throw Error('Recovery checkpoint exceeds local limit');
  nwDecodeNativeDocument(bytes);return bytes;
 }
 return Object.freeze({
  present(){return storage().getItem(NW_CHECKPOINT_KEY)!==null;},
  write(bytes){
   if(!(bytes instanceof Uint8Array)||bytes.length>NW_CHECKPOINT_LIMIT)throw Error('Recovery checkpoint exceeds local limit');
   nwDecodeNativeDocument(bytes);
   const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   storage().setItem(NW_CHECKPOINT_KEY,text);
  },
  read,
  clear(){storage().removeItem(NW_CHECKPOINT_KEY);}
 });
}

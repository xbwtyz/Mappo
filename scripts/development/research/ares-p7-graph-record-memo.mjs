import {utf8Size} from '../../../src/data/project-format.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
// Preparation copies only. Geometry, topology, protection and final acceptance
// are never cached here. Each record is keyed again, including unknown fields.
export const P7_GRAPH_RECORD_MEMO_LIMITS=Object.freeze({entries:8192,keyChars:4000000,entryChars:64000});
export function createP7GraphRecordMemo(){
 const rows=new Map();let keyChars=0,hits=0,misses=0,bypasses=0,lookupWork=0,storageWork=0,grossWorkAvoided=0;
 function dataOnly(value,budget,depth=0){
  budget.spend();if(depth>64)return false;
  if(value===null||['string','boolean','number'].includes(typeof value))return true;
  if(!value||typeof value!=='object'||!([Object.prototype,null].includes(Object.getPrototypeOf(value))||Array.isArray(value)))return false;
  for(const key of Object.keys(value)){
   budget.spend();const d=Object.getOwnPropertyDescriptor(value,key);
   if(!d||!Object.hasOwn(d,'value')||!dataOnly(d.value,budget,depth+1))return false;
  }
  return true;
 }
 return Object.freeze({
  copy(record,budget,compute){
   const before=budget.snapshot().work;let key;
   try{if(dataOnly(record,budget)){key=aresReplayJson(record,budget);budget.spend(1+Math.max(1,Math.ceil(utf8Size(key)/64)));}}
   finally{lookupWork+=budget.snapshot().work-before;}
   if(key===undefined){bypasses++;return compute();}
   const cached=rows.get(key);
   if(cached){hits++;grossWorkAvoided+=cached.work;return cached.value;}
   misses++;const start=budget.snapshot().work,value=compute(),work=budget.snapshot().work-start;
   // The graph builder supplies the original fully copied/frozen record. A
   // throwing copy or budget interruption never reaches insertion.
   if(key.length<=P7_GRAPH_RECORD_MEMO_LIMITS.entryChars&&rows.size<P7_GRAPH_RECORD_MEMO_LIMITS.entries&&keyChars+key.length<=P7_GRAPH_RECORD_MEMO_LIMITS.keyChars){
    const cost=Math.max(1,Math.ceil(utf8Size(key)/64));budget.spend(cost);storageWork+=cost;
    rows.set(key,{value,work});keyChars+=key.length;
   }
   return value;
  },
  snapshot:()=>Object.freeze({recordHits:hits,recordMisses:misses,recordBypasses:bypasses,recordEntries:rows.size,recordKeyChars:keyChars,recordLookupWork:lookupWork,recordStorageWork:storageWork,recordGrossWorkAvoided:grossWorkAvoided})
 });
}

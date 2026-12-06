// Private lossless canonical-byte storage. Never a validation receipt.
// Unique top-level names preserve module semantics in the flat offline bundle.
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwIsNativeWorkMeter} from './world-structure.js';
import {NW_ARCHIVE_LIMITS} from './world-archive.js';
const NW_HISTORY_BYTE_PAIRS=new WeakMap(),NW_HISTORY_BYTE_MAX=NW_ARCHIVE_LIMITS.bytes;
const NW_HISTORY_BYTE_GEAR=Array.from({length:256},(_,i)=>{let x=(i+1)*2654435761|0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;});
function nwHistoryBytesFail(){throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Invalid private history byte storage');}
function nwHistoryBytesCheck(m){if(!nwIsNativeWorkMeter(m))nwHistoryBytesFail();}
function nwHistoryBytesData(pair){const p=NW_HISTORY_BYTE_PAIRS.get(pair);if(!p)nwHistoryBytesFail();return p;}
function nwHistoryBytesEqual(a,b,m){if(a.length!==b.length)return false;m.spend(Math.max(1,Math.ceil(a.length/64)));for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
// Content-defined boundaries survive insertions; hash collisions always receive
// exact byte comparison. There is no global strong pool or cross-world cache.
export function nwPackHistoryBytes(before,after,retained,m){
 nwHistoryBytesCheck(m);const pool=new Map(),seen=new Set(),seenManifests=new Set();
 // A bounded newest-pair dictionary avoids rescanning the whole Undo stack.
 // Older sharing is preserved transitively;cache misses store owned bytes.
 for(const pair of retained.length?[retained.at(-1)]:[]){m.spend();for(const manifest of nwHistoryBytesData(pair).manifests){m.spend();if(seenManifests.has(manifest))continue;seenManifests.add(manifest);for(const chunk of manifest.chunks){m.spend();if(seen.has(chunk))continue;seen.add(chunk);const key=chunk.key,list=pool.get(key)||[];list.push(chunk);pool.set(key,list);}}}
 function pack(bytes,previous=null){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();
  if(previous&&previous.length===bytes.length){m.spend(Math.max(1,Math.ceil(bytes.length/64)));let offset=0,same=true;for(const chunk of previous.chunks){m.spend();for(let i=0;i<chunk.bytes.length;i++)if(bytes[offset+i]!==chunk.bytes[i]){same=false;break;}offset+=chunk.bytes.length;if(!same)break;}if(same&&offset===bytes.length)return previous;}
  m.spend(Math.max(1,Math.ceil(bytes.length/64)));
  const chunks=[];let start=0,rolling=0,hash=2166136261;
  function emit(end){
   m.spend();const view=bytes.subarray(start,end),key=(end-start)+':'+(hash>>>0),list=pool.get(key)||[];
   let chunk=list.find(c=>nwHistoryBytesEqual(c.bytes,view,m));
   if(!chunk){m.spend(Math.max(1,Math.ceil(view.length/64)));chunk=Object.freeze({key,bytes:view.slice()});list.push(chunk);pool.set(key,list);}
   chunks.push(chunk);start=end;rolling=0;hash=2166136261;
  }
  for(let i=0;i<bytes.length;i++){rolling=((rolling<<1)+NW_HISTORY_BYTE_GEAR[bytes[i]])>>>0;hash=Math.imul(hash^bytes[i],16777619);const n=i-start+1;if(n>=2048||n>=128&&(rolling&511)===0)emit(i+1);}
  if(start<bytes.length)emit(bytes.length);
  return Object.freeze({length:bytes.length,chunks:Object.freeze(chunks)});
 }
 const previous=retained.length?nwHistoryBytesData(retained.at(-1)).manifests[1]:null;
 const manifests=Object.freeze([pack(before,previous),pack(after)]),pair=Object.freeze({version:1,beforeLength:before.length,afterLength:after.length});NW_HISTORY_BYTE_PAIRS.set(pair,{manifests});return pair;
}
export function nwUnpackHistoryBytes(pair,side,m){
 nwHistoryBytesCheck(m);if(side!==0&&side!==1)nwHistoryBytesFail();const manifest=nwHistoryBytesData(pair).manifests[side],out=new Uint8Array(manifest.length);m.spend(Math.max(1,Math.ceil(out.length/64)));let at=0;
 for(const chunk of manifest.chunks){m.spend();if(at+chunk.bytes.length>out.length)nwHistoryBytesFail();out.set(chunk.bytes,at);at+=chunk.bytes.length;}
 if(at!==out.length)nwHistoryBytesFail();return out;
}
// Encoded-storage model includes chunk payloads/headers,manifest reference
// tables and pair headers. It is not a JS-heap measurement. Count only actual
// shared private chunk objects,never hashes or merely equal unshared buffers.
export function nwHistoryStorage(entries,m){
 nwHistoryBytesCheck(m);const chunks=new Set(),buffers=new Set(),scribes=new Set(),manifests=new Set();let total=0,manifestBytes=0,chunkBytes=0,rawBytes=0,scribeBytes=0;
 for(const entry of entries){
  m.spend();if(entry.packed){total+=32;manifestBytes+=32;for(const manifest of nwHistoryBytesData(entry.packed).manifests){m.spend();if(manifests.has(manifest))continue;manifests.add(manifest);const header=32+8*manifest.chunks.length;total+=header;manifestBytes+=header;for(const chunk of manifest.chunks){m.spend();if(!chunks.has(chunk)){chunks.add(chunk);const n=32+chunk.bytes.byteLength;chunkBytes+=n;total+=n;}}}}
  else for(const b of [entry.beforeBytes,entry.afterBytes]){m.spend();if(!(b instanceof Uint8Array))nwHistoryBytesFail();if(!buffers.has(b.buffer)){buffers.add(b.buffer);rawBytes+=b.buffer.byteLength;total+=b.buffer.byteLength;}}
  if(entry.scribe&&!scribes.has(entry.scribe)){scribes.add(entry.scribe);scribeBytes+=entry.scribe.retainedBytes;total+=entry.scribe.retainedBytes;}
 }
 return Object.freeze({bytes:total,manifestBytes,chunkBytes,rawBytes,scribeBytes,chunks:chunks.size,scribes:scribes.size});
}

// Private lossless canonical-byte storage. Never a validation receipt.
// Unique top-level names preserve module semantics in the flat offline bundle.
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwIsNativeWorkMeter} from './world-structure.js';
import {NW_ARCHIVE_LIMITS} from './world-archive.js';
const NW_HISTORY_MANIFEST_LINKS=new WeakMap();
const NW_HISTORY_BYTE_PAIRS=new WeakMap(),NW_HISTORY_BYTE_MAX=NW_ARCHIVE_LIMITS.bytes;
const NW_HISTORY_BYTE_GEAR=Array.from({length:256},(_,i)=>{let x=(i+1)*2654435761|0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;});
function nwHistoryBytesFail(){throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Invalid private history byte storage');}
function nwHistoryBytesCheck(m){if(!nwIsNativeWorkMeter(m))nwHistoryBytesFail();}
function nwHistoryBytesData(pair){const p=NW_HISTORY_BYTE_PAIRS.get(pair);if(!p)nwHistoryBytesFail();return p;}
function nwHistoryBytesEqualRange(a,b,start,end,m){if(a.length!==end-start)return false;m.spend(Math.max(1,Math.ceil(a.length/64)));for(let i=0;i<a.length;i++)if(a[i]!==b[start+i])return false;return true;}
// Content-defined boundaries survive insertions; hash collisions always receive
// exact byte comparison. There is no global strong pool or cross-world cache.
export function nwPackHistoryBytes(before,after,retained,m,fluent=false){
 nwHistoryBytesCheck(m);const pool=new Map(),seen=new Set(),seenManifests=new Set();
 // A bounded newest-pair dictionary avoids rescanning the whole Undo stack.
 // Older sharing is preserved transitively;cache misses store owned bytes.
 for(const pair of retained.length?[retained.at(-1)]:[]){m.spend();for(const manifest of nwHistoryBytesData(pair).manifests){m.spend();if(seenManifests.has(manifest))continue;seenManifests.add(manifest);for(const chunk of manifest.chunks){m.spend();if(seen.has(chunk))continue;seen.add(chunk);const key=chunk.key,list=pool.get(key)||[];list.push(chunk);pool.set(key,list);}}}
 function pack(bytes,previous=null,anchors=null){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();
  if(previous&&previous.length===bytes.length){m.spend(Math.max(1,Math.ceil(bytes.length/64)));let offset=0,same=true;for(const chunk of previous.chunks){m.spend();for(let i=0;i<chunk.bytes.length;i++)if(bytes[offset+i]!==chunk.bytes[i]){same=false;break;}offset+=chunk.bytes.length;if(!same)break;}if(same&&offset===bytes.length)return previous;}
  if(!fluent)m.spend(Math.max(1,Math.ceil(bytes.length/64)));
  const chunks=[];
  function emit(start,end,hash){
   m.spend();const key=(end-start)+':'+(hash>>>0),list=pool.get(key)||[];
   let chunk;for(const candidate of list)if(nwHistoryBytesEqualRange(candidate.bytes,bytes,start,end,m)){chunk=candidate;break;}
   if(!chunk){m.spend(Math.max(1,Math.ceil((end-start)/64)));chunk=Object.freeze({key,bytes:bytes.slice(start,end)});list.push(chunk);pool.set(key,list);}
   chunks.push(chunk);
  }
  let start=0;
  while(start<bytes.length){
   // Exact private bytes at a known reset boundary can replace rehashing.
   // This table belongs to this packing call;it grants no validation authority.
   if(anchors){
    m.spend();const known=anchors.get(start),end=start+(known?.bytes.length??0);
    if(known&&end<=bytes.length&&nwHistoryBytesEqualRange(known.bytes,bytes,start,end,m)){
     m.spend();chunks.push(known);start=end;continue;
    }
    // An insertion/deletion often shifts an otherwise identical suffix.
    // File-length delta only proposes an old reset-boundary chunk; exact
    // byte equality still proves every reused byte. Multiple edits, wrong
    // offsets or collisions fall back to the original rolling hash path.
    const shift=bytes.length-before.length;
    if(shift!==0){m.spend();const shifted=anchors.get(start-shift),shiftedEnd=start+(shifted?.bytes.length??0);if(shifted&&shifted!==known&&shiftedEnd<=bytes.length&&nwHistoryBytesEqualRange(shifted.bytes,bytes,start,shiftedEnd,m)){m.spend();chunks.push(shifted);start=shiftedEnd;continue;}}
   }
   let end=start,rolling=0,hash=2166136261;
   while(end<bytes.length){const value=bytes[end++];rolling=((rolling<<1)+NW_HISTORY_BYTE_GEAR[value])>>>0;hash=Math.imul(hash^value,16777619);const n=end-start;if(n>=2048||n>=128&&(rolling&511)===0)break;}
   if(fluent)m.spend(Math.max(1,Math.ceil((end-start)/64)));
   emit(start,end,hash);start=end;
  }
  const manifest=Object.freeze({length:bytes.length,chunks:Object.freeze(chunks)});
  if(fluent){
   // A symbol names a storage dependency without retaining an older manifest.
   // The delta is only an exact object-identity inventory of byte chunks.
   const base=previous??(anchors?beforeManifest:null),link=base?NW_HISTORY_MANIFEST_LINKS.get(base):null;
   let additions=null;
   if(link){const known=new Set();for(const chunk of base.chunks){m.spend();known.add(chunk);}additions=[];for(const chunk of chunks){m.spend();if(!known.has(chunk))additions.push(chunk);}Object.freeze(additions);}
   NW_HISTORY_MANIFEST_LINKS.set(manifest,{key:Symbol(),base:link?.key??null,additions});
  }
  return manifest;
 }
 const previous=retained.length?nwHistoryBytesData(retained.at(-1)).manifests[1]:null;
 const beforeManifest=pack(before,previous),anchors=new Map();
 if(!(after instanceof Uint8Array)||after.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();
 let offset=0;
 for(let i=0;i<beforeManifest.chunks.length;i++){m.spend();const chunk=beforeManifest.chunks[i];
  // A last short chunk is a document tail,not necessarily a reset boundary.
  if(i<beforeManifest.chunks.length-1||chunk.bytes.length===2048||before.length===after.length)anchors.set(offset,chunk);offset+=chunk.bytes.length;
 }
 const manifests=Object.freeze([beforeManifest,pack(after,null,anchors)]),pair=Object.freeze({version:1,beforeLength:before.length,afterLength:after.length});NW_HISTORY_BYTE_PAIRS.set(pair,{manifests});return pair;
}
export function nwPackFluentHistoryBytes(before,after,retained,m){return nwPackHistoryBytes(before,after,retained,m,true);}
export function nwUnpackHistoryBytes(pair,side,m){
 nwHistoryBytesCheck(m);if(side!==0&&side!==1)nwHistoryBytesFail();const manifest=nwHistoryBytesData(pair).manifests[side],out=new Uint8Array(manifest.length);m.spend(Math.max(1,Math.ceil(out.length/64)));let at=0;
 for(const chunk of manifest.chunks){m.spend();if(at+chunk.bytes.length>out.length)nwHistoryBytesFail();out.set(chunk.bytes,at);at+=chunk.bytes.length;}
 if(at!==out.length)nwHistoryBytesFail();return out;
}
// Encoded-storage model includes chunk payloads/headers,manifest reference
// tables and pair headers. It is not a JS-heap measurement. Count only actual
// shared private chunk objects,never hashes or merely equal unshared buffers.
export function nwHistoryStorage(entries,m,exhaustive=false){
 nwHistoryBytesCheck(m);const chunks=new Set(),buffers=new Set(),scribes=new Set(),manifests=new Set(),storageKeys=new Set();let total=0,manifestBytes=0,chunkBytes=0,rawBytes=0,scribeBytes=0;
 for(const entry of entries){
  m.spend();
  if(entry.themeEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.artworkUpdateEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.presetEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.matchingBytes){m.spend();if(!Number.isSafeInteger(entry.matchingBytes)||entry.matchingBytes<0)nwHistoryBytesFail();rawBytes+=entry.matchingBytes;total+=entry.matchingBytes;}
  if(entry.matchingEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.artworkBytes){m.spend();if(!Number.isSafeInteger(entry.artworkBytes)||entry.artworkBytes<0)nwHistoryBytesFail();rawBytes+=entry.artworkBytes;total+=entry.artworkBytes;}
  if(entry.artworkEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.canvasBytes){m.spend();if(!Number.isSafeInteger(entry.canvasBytes)||entry.canvasBytes<0)nwHistoryBytesFail();rawBytes+=entry.canvasBytes;total+=entry.canvasBytes;}
  if(entry.canvasEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.scatterEdit){if(!Number.isSafeInteger(entry.bytes)||entry.bytes<0)nwHistoryBytesFail();rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.paletteEdit){rawBytes+=entry.bytes;total+=entry.bytes;continue;}
  if(entry.packed){total+=32;manifestBytes+=32;for(const manifest of nwHistoryBytesData(entry.packed).manifests){m.spend();if(manifests.has(manifest))continue;manifests.add(manifest);const link=NW_HISTORY_MANIFEST_LINKS.get(manifest),header=32+8*manifest.chunks.length+(link?96+8*(link.additions?.length??0):0);total+=header;manifestBytes+=header;const visit=!exhaustive&&link?.base&&storageKeys.has(link.base)?link.additions:manifest.chunks;if(link)storageKeys.add(link.key);for(const chunk of visit){m.spend();if(!chunks.has(chunk)){chunks.add(chunk);const n=32+chunk.bytes.byteLength;chunkBytes+=n;total+=n;}}}}
  else for(const b of [entry.beforeBytes,entry.afterBytes]){m.spend();if(!(b instanceof Uint8Array))nwHistoryBytesFail();if(!buffers.has(b.buffer)){buffers.add(b.buffer);rawBytes+=b.buffer.byteLength;total+=b.buffer.byteLength;}}
  if(entry.scribe&&!scribes.has(entry.scribe)){scribes.add(entry.scribe);scribeBytes+=entry.scribe.retainedBytes;total+=entry.scribe.retainedBytes;}
 }
 return Object.freeze({bytes:total,manifestBytes,chunkBytes,rawBytes,scribeBytes,chunks:chunks.size,scribes:scribes.size});
}

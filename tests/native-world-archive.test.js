import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwEncodeNativeDocument,nwDecodeNativeDocument,nwCanonicalWorldBytes,NW_ARCHIVE_LIMITS } from '../src/native/world-archive.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210',dn='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const encoder=new TextEncoder(),decoder=new TextDecoder();
const bytes=s=>encoder.encode(s);
const input=preset=>({preset,seed:123,name:'Royal Archives — 王国 🏰',worldNamespace:wn,allocationNamespace:ns});
function fixture(preset='small'){
 const {project}=nwGenerateTown(input(preset));
 return {format:'mappo-project',formatVersion:1,documentId:'d:'+dn,appVersion:'0.4.0-dev',createdAt:'2026-11-30T00:00:00.000Z',savedAt:'2026-11-30T00:01:00.000Z',project,
  workspace:{schemaVersion:2,view:{camera:{x:12.25,y:1.2345678901234567,zoom:2},fitOnLoad:false}}};
}
test('native portable save/load/save preserves exact canonical world and workspace in all presets',t=>{
 const rows=[];
 for(const preset of ['small','medium','large']){
  const d=fixture(preset),before=structuredClone(d),start=performance.now();
  const em=nwCreateStructureMeter(),encoded=nwEncodeNativeDocument(d,em);
  const r=nwDecodeNativeDocument(encoded);
  assert.equal(r.evidence.stage,'archive');
  assert.deepEqual(nwCanonicalWorldBytes(r.document.project),nwCanonicalWorldBytes(d.project));
  assert.deepEqual(r.document.workspace,d.workspace);
  assert.deepEqual(nwEncodeNativeDocument(r.document),encoded);
  assert.deepEqual(d,before);
  assert.equal(r.document.project.world.name,d.project.world.name);
  rows.push({preset,bytes:encoded.byteLength,encodeWork:em.snapshot().spent,decodeWork:r.evidence.work.spent,elapsedMs:performance.now()-start});
 }
 t.diagnostic('NW02_ARCHIVE '+JSON.stringify(rows));
});
test('canonical logical bytes ignore order of unordered collections but preserve ordered geometry',()=>{
 const d=fixture(),w=d.project.world;
 const parcel=w.entities.find(e=>e.kind==='parcel'),road=w.entities.find(e=>e.kind==='road');
 w.policies.rules=[{targetId:parcel.id,actor:'manual',action:'reshape',decision:'deny'},{targetId:road.id,actor:'automated',action:'translate',decision:'deny'}];
 w.policies.locks=[{targetId:parcel.id,aspect:'existence'},{targetId:road.id,aspect:'geometry'}];
 // The generator returns a frozen allocation plan. Construct a detached
 // test-only allocation variant without changing the generator's contract.
 const originalAllocation=w.allocation;
 assert(Object.isFrozen(originalAllocation.namespaces));
 assert(Object.isFrozen(originalAllocation.namespaces[0]));
 w.allocation=structuredClone(originalAllocation);
 w.allocation.namespaces.push({namespace:'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',highWater:17});
 assert.equal(originalAllocation.namespaces.length,1);
 const canonical=nwCanonicalWorldBytes(d.project),archive=nwEncodeNativeDocument(d);
 w.entities.reverse();w.relations.reverse();w.allocation.namespaces.reverse();w.policies.rules.reverse();w.policies.locks.reverse();
 assert.deepEqual(nwCanonicalWorldBytes(d.project),canonical);assert.deepEqual(nwEncodeNativeDocument(d),archive);
 const ring=parcel.geometry.polygons[0].outer;ring.push(ring.shift());
 assert.notDeepEqual(nwCanonicalWorldBytes(d.project),canonical);
 const loaded=nwDecodeNativeDocument(archive).document;
 assert.equal(loaded.project.world.allocation.namespaces.find(x=>x.namespace.startsWith('bbbb')).highWater,17);
});
test('document identity and save metadata are separate from canonical logical world',()=>{
 const d=fixture(),logical=nwCanonicalWorldBytes(d.project),encoded=nwEncodeNativeDocument(d);
 const copy={...d,documentId:'d:cccccccccccccccccccccccccccccccc',savedAt:'2026-12-01T00:00:00.000Z'};
 delete copy.workspace;
 assert.notDeepEqual(nwEncodeNativeDocument(copy),encoded);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(nwEncodeNativeDocument(copy)).document.project),logical);
 for(const bad of ['d:'+ns,'d:'+wn])assert.throws(()=>nwEncodeNativeDocument({...d,documentId:bad}),/identity/);
});
test('strict parser rejects duplicate escaped keys, dangerous keys, malformed JSON and noncanonical numeric values',()=>{
 const d=fixture(),raw=JSON.stringify(d);
 for(const [s,re] of [
  ['{"format":1,"format":2}',/duplicate/],
  ['{"format":1,"\\u0066ormat":2}',/duplicate/],
  ['{"__proto__":{}}',/unsafe/],
  ['{"nested":{"constructor":1}}',/unsafe/],
  ['{"a":"\\ud800"}',/surrogate/],
  ['{"a":"\\udc00"}',/surrogate/],
  ['{"a":1e999}',/nonfinite/],
  ['{"a":-0}',/negative-zero/],
  ['{"a":01}',/delimiter/],
  ['{"a":1,}',/expected string/],
  ['[1,]',/invalid/],
  [raw+' true',/trailing/],
  ['\ufeff'+raw,/invalid/],
  ['['.repeat(66)+'0'+']'.repeat(66),/depth/],
  ['{"a":"'+('x'.repeat(NW_ARCHIVE_LIMITS.token+1))+'"}',/token limit/]
 ])assert.throws(()=>nwDecodeNativeDocument(bytes(s)),re);
 assert.throws(()=>nwDecodeNativeDocument(Uint8Array.from([0xc3,0x28])),/UTF-8/);
 assert.throws(()=>nwDecodeNativeDocument(new Uint8Array(NW_ARCHIVE_LIMITS.bytes+1)),/byte limit/);
 assert.throws(()=>nwDecodeNativeDocument(raw),/byte limit/);
});
test('unsupported archive, workspace and invalid physical world refuse without repair',()=>{
 const cases=[
  [d=>d.formatVersion=2,/format/],
  [d=>d.project.schemaVersion=11,/schema version/],
  [d=>d.workspace.schemaVersion=1,/workspace version/],
  [d=>d.workspace.view.camera.zoom=0,/camera range/],
  [d=>d.savedAt='2026-02-31T00:00:00.000Z',/timestamp/],
  [d=>d.extensions={future:{required:true,data:{}}},/envelope/],
  [d=>d.project.world.entities.find(e=>e.kind==='road').payload.rights='closed',/closed/],
  [d=>d.project.world.relations.pop(),/terminate/],
  [d=>d.project.world.entities.find(e=>e.kind==='building').geometry.transform.y=0,/road intersects|building overlap/]
 ];
 for(const [mutate,re] of cases){const d=fixture();mutate(d);assert.throws(()=>nwDecodeNativeDocument(bytes(JSON.stringify(d))),re);}
 assert.throws(()=>nwDecodeNativeDocument(bytes(JSON.stringify(fixture().project))),/envelope/);
});
test('exact metering and input immutability on refused encode and decode',()=>{
 const d=fixture(),before=structuredClone(d),em=nwCreateStructureMeter();
 const encoded=nwEncodeNativeDocument(d,em),copy=encoded.slice(),ew=em.snapshot().spent;
 const dw=nwDecodeNativeDocument(encoded).evidence.work.spent;
 assert.deepEqual(nwEncodeNativeDocument(d,nwCreateStructureMeter(ew)),encoded);
 assert.throws(()=>nwEncodeNativeDocument(d,nwCreateStructureMeter(ew-1)),/work exhausted/);
 assert.equal(nwDecodeNativeDocument(encoded,nwCreateStructureMeter(dw)).evidence.work.remaining,0);
 assert.throws(()=>nwDecodeNativeDocument(encoded,nwCreateStructureMeter(dw-1)),/work exhausted/);
 assert.deepEqual(d,before);assert.deepEqual(encoded,copy);
});
test('encoder rejects accessors without evaluation and invalid Unicode before publication',()=>{
 const d=fixture();let invoked=false;
 Object.defineProperty(d,'appVersion',{enumerable:true,get(){invoked=true;throw Error('getter');}});
 assert.throws(()=>nwEncodeNativeDocument(d),/accessor/);assert.equal(invoked,false);
 const q=fixture();q.project.world.name='broken \ud800';
 assert.throws(()=>nwEncodeNativeDocument(q),/surrogate/);
});

test('compact history bytes reconstruct edits exactly,share owned chunks,and reject forged descriptors',async()=>{
 const {nwPackHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage}=await import('../src/native/world-history-bytes.js');
 const a=new TextEncoder().encode(JSON.stringify(Array.from({length:600},(_,i)=>({id:i,text:'unchanged record '+i,value:i%7})))),b=new Uint8Array([...a.subarray(0,200),1,2,3,...a.subarray(200)]);
 const p=nwPackHistoryBytes(a,b,[],nwCreateStructureMeter()),next=nwPackHistoryBytes(b,a,[p],nwCreateStructureMeter());
 assert.deepEqual(nwUnpackHistoryBytes(p,0,nwCreateStructureMeter()),a);assert.deepEqual(nwUnpackHistoryBytes(p,1,nwCreateStructureMeter()),b);
 const scribe={retainedBytes:100},one=nwHistoryStorage([{packed:p,scribe}],nwCreateStructureMeter()),two=nwHistoryStorage([{packed:p,scribe},{packed:next,scribe}],nwCreateStructureMeter());
 assert.equal(two.scribeBytes,100);assert(two.bytes<one.bytes*2);assert.equal(two.bytes,two.manifestBytes+two.chunkBytes+two.rawBytes+two.scribeBytes);
 const view=nwUnpackHistoryBytes(p,0,nwCreateStructureMeter());view.fill(0);assert.deepEqual(nwUnpackHistoryBytes(p,0,nwCreateStructureMeter()),a);
 const saved=a.slice();a.fill(0);assert.deepEqual(nwUnpackHistoryBytes(p,0,nwCreateStructureMeter()),saved);
 for(const pair of [{},Object.freeze({...p})])assert.throws(()=>nwUnpackHistoryBytes(pair,0,nwCreateStructureMeter()));
 assert.throws(()=>nwUnpackHistoryBytes(p,2,nwCreateStructureMeter()));assert.throws(()=>nwPackHistoryBytes(saved,b,[],nwCreateStructureMeter(1)));
 assert.deepEqual(nwUnpackHistoryBytes(next,1,nwCreateStructureMeter()),saved);
});

test('compact history bytes preserve empty,replaced,removed and dispersed content without hash authority',async()=>{
 const {nwPackHistoryBytes,nwUnpackHistoryBytes}=await import('../src/native/world-history-bytes.js');
 let value=0x12345678;const random=n=>Uint8Array.from({length:n},()=>{value^=value<<13;value^=value>>>17;value^=value<<5;return value&255;});
 const original=random(9000),cases=[new Uint8Array(),original,random(11000),original.subarray(500,8000),new Uint8Array([...original.subarray(0,15),...random(7),...original.subarray(15,6000),...random(19),...original.subarray(6000)])];
 const retained=[];for(const after of cases){const p=nwPackHistoryBytes(original,after,retained,nwCreateStructureMeter());assert.deepEqual(nwUnpackHistoryBytes(p,0,nwCreateStructureMeter()),original);assert.deepEqual(nwUnpackHistoryBytes(p,1,nwCreateStructureMeter()),after);retained.push(p);}
});

test('compact history bytes never treat a real same-length FNV collision as equality',async()=>{
 const {nwPackHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage}=await import('../src/native/world-history-bytes.js');
 // Distinct20-byte values with the same32-bit FNV bucket1301434506.
 const a=Uint8Array.from(Buffer.from('5ba28d8cfddfd21c5b0b782ec6f70d3b4f5a7643','hex')),b=Uint8Array.from(Buffer.from('47dae95e25f79b4f8046733eb06696501c25ecdd','hex'));
 const p=nwPackHistoryBytes(a,b,[],nwCreateStructureMeter());assert.deepEqual(nwUnpackHistoryBytes(p,0,nwCreateStructureMeter()),a);assert.deepEqual(nwUnpackHistoryBytes(p,1,nwCreateStructureMeter()),b);assert.equal(nwHistoryStorage([{packed:p}],nwCreateStructureMeter()).chunks,2);
});

test('Momentum Scribe: immutable record identity reuse preserves exact encoding and charges fresh preparation',async()=>{
 const {nwCreateResearchCanonicalScribe,nwResearchCanonicalPayload}=await import('../src/native/world-archive.js');
 const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 const base=freeze(fixture().project),seed=nwCreateResearchCanonicalScribe(base);
 const record=base.world.entities[0],changed=freeze(structuredClone(record));
 // A fresh equal record is deliberately a different identity; it must be written.
 const next=freeze({...base,world:{...base.world,name:'Changed city',entities:[changed,...base.world.entities.slice(1)]}});
 const fullMeter=nwCreateStructureMeter(),reuseMeter=nwCreateStructureMeter(),full=nwCreateResearchCanonicalScribe(next,fullMeter),reused=nwCreateResearchCanonicalScribe(next,reuseMeter,seed);
 assert.equal(reused.retainedBytes,full.retainedBytes);assert.equal(reused.records,full.records);assert(reuseMeter.snapshot().spent<fullMeter.snapshot().spent);
 assert.deepEqual(reused.encode(next).bytes,nwResearchCanonicalPayload(next));assert.deepEqual(reused.encode(next).bytes,full.encode(next).bytes);
 const cloned=freeze(structuredClone(next)),cloneMeter=nwCreateStructureMeter();nwCreateResearchCanonicalScribe(cloned,cloneMeter,seed);assert(cloneMeter.snapshot().spent>reuseMeter.snapshot().spent);
 const shallow=Object.freeze(structuredClone(next));assert.throws(()=>nwCreateResearchCanonicalScribe(shallow,nwCreateStructureMeter(),seed),/deeply immutable/);
 assert.throws(()=>nwCreateResearchCanonicalScribe(next,nwCreateStructureMeter(1),seed),/budget|work/i);
 const forged=nwCreateResearchCanonicalScribe(next,nwCreateStructureMeter(),{retainedBytes:0,encode:()=>({bytes:new Uint8Array()})});assert.deepEqual(forged.encode(next).bytes,full.encode(next).bytes);
});

test('Quickening history packing matches pinned storage and exact bytes across shifted boundaries,tails and failed probes',async()=>{
 const candidate=await import('../src/native/world-history-bytes.js'),reference=await (await import('../scripts/development/royal-memory-baseline.mjs')).quickeningHistoryReference();
 let seed=0x174aad;const random=n=>Uint8Array.from({length:n},()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed&255;}),retained=[[],[]];
 for(const length of [0,1,20,127,128,129,2047,2048,2049,8192]){
  const before=random(length),mutated=before.slice();if(length)mutated[length>>1]^=17;
  for(const after of [before,mutated,new Uint8Array([...before,9,8,7]),new Uint8Array([6,...before]),before.subarray(Math.min(37,length)),random(length+1)]){
   const products=[];
   for(const [i,api]of [reference,candidate].entries()){
    const meter=nwCreateStructureMeter(),pair=api.nwPackHistoryBytes(before,after,retained[i],meter);
    for(const side of [0,1])assert.deepEqual(api.nwUnpackHistoryBytes(pair,side,nwCreateStructureMeter()),side?after:before);
    products.push(api.nwHistoryStorage([...retained[i],pair].map(packed=>({packed})),nwCreateStructureMeter()));retained[i].push(pair);if(retained[i].length>3)retained[i].shift();
    const saved=api.nwUnpackHistoryBytes(pair,0,nwCreateStructureMeter());assert.throws(()=>api.nwPackHistoryBytes(before,after,[pair],nwCreateStructureMeter(1)));assert.deepEqual(api.nwUnpackHistoryBytes(pair,0,nwCreateStructureMeter()),saved);
   }
   assert.deepEqual(products[1],products[0],'Packing must preserve actual storage sharing,not only decoded content');
  }
 }
 const before=random(9000),after=before.slice(),saved=after.slice(),pair=candidate.nwPackHistoryBytes(before,after,[],nwCreateStructureMeter());before.fill(0);after.fill(0);assert.deepEqual(candidate.nwUnpackHistoryBytes(pair,1,nwCreateStructureMeter()),saved);
 assert.throws(()=>candidate.nwPackHistoryBytes(saved,null,[],nwCreateStructureMeter()),e=>e.message==='Invalid private history byte storage');
});

test('Quickening packing failures across anchor and fallback work preserve retained bytes and exact retry storage',async()=>{
 const api=await import('../src/native/world-history-bytes.js');
 const {nwGetDiagnostic}=await import('../src/native/world-diagnostic.js');
 const before=Uint8Array.from({length:16000},(_,i)=>(i*71+(i>>3))&255),after=before.slice();after[8000]^=91;
 const retained=api.nwPackHistoryBytes(before,before,[],nwCreateStructureMeter()),meter=nwCreateStructureMeter(),expected=api.nwPackHistoryBytes(before,after,[retained],meter),spent=meter.snapshot().spent;
 const storage=()=>api.nwHistoryStorage([{packed:retained}],nwCreateStructureMeter());const originalStorage=storage();
 // Exercise failures throughout real charged packing,including probes and
 // owned-byte fallback,then retry against the same retained dictionary.
 const ceilings=new Set([1,spent-1,...Array.from({length:15},(_,i)=>Math.max(1,Math.floor(spent*(i+1)/16)))]);
 for(const limit of ceilings){
  assert.throws(()=>api.nwPackHistoryBytes(before,after,[retained],nwCreateStructureMeter(limit)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.deepEqual(api.nwUnpackHistoryBytes(retained,0,nwCreateStructureMeter()),before);assert.deepEqual(storage(),originalStorage);
  const retry=api.nwPackHistoryBytes(before,after,[retained],nwCreateStructureMeter());
  assert.deepEqual(api.nwUnpackHistoryBytes(retry,1,nwCreateStructureMeter()),after);
  assert.deepEqual(api.nwHistoryStorage([{packed:retained},{packed:retry}],nwCreateStructureMeter()),api.nwHistoryStorage([{packed:retained},{packed:expected}],nwCreateStructureMeter()));
 }
});

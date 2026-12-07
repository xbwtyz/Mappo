import test from 'node:test';
import assert from 'node:assert/strict';
import {nwPackFluentHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage} from '../src/native/engine/world-history-bytes.js';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {fluencyPair,fluencySession} from '../scripts/development/royal-fluency.mjs';

test('Fluent byte accounting equals an exhaustive chunk inventory after retention, eviction and branching',()=>{
 let state=417,random=()=>{state^=state<<13;state^=state>>>17;state^=state<<5;return state&255;};
 let before=Uint8Array.from({length:120000},random),retained=[];
 const check=entries=>{const fast=nwCreateStructureMeter(),full=nwCreateStructureMeter();assert.deepEqual(nwHistoryStorage(entries,fast),nwHistoryStorage(entries,full,true));assert(fast.snapshot().spent<=full.snapshot().spent);};
 for(let i=0;i<45;i++){
  const after=before.slice();for(let j=0;j<10;j++)after[(i*997+j*47)%after.length]^=random();
  const packed=nwPackFluentHistoryBytes(before,after,retained.map(e=>e.packed),nwCreateStructureMeter()),entry={packed};retained.push(entry);if(retained.length>12)retained.shift();
  check(retained);check([...retained].reverse());check(retained.filter((_,j)=>j%2));
  assert.deepEqual(nwUnpackHistoryBytes(packed,0,nwCreateStructureMeter()),before);assert.deepEqual(nwUnpackHistoryBytes(packed,1,nwCreateStructureMeter()),after);
  before.fill(0);before=after;if(i===23)retained=retained.slice(0,4);
 }
 assert.throws(()=>nwUnpackHistoryBytes({},0,nwCreateStructureMeter()));
 const base=before.slice(),pair=nwPackFluentHistoryBytes(before,base,[],nwCreateStructureMeter());before.fill(0);base.fill(0);assert.notDeepEqual(nwUnpackHistoryBytes(pair,0,nwCreateStructureMeter()),base);
});

test('Fluency small paired workflows preserve exact products and portable archives',async()=>{
 const {coronationFixture}=await import('../scripts/development/native-current-fixtures.mjs'),{twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),input=await coronationFixture('compact',{buildings:32}),ids=twoThousandOperationCases(input).map(x=>x.id);const r=await fluencyPair({buildings:32,ids});assert.equal(r.rows.length,60);for(const x of r.rows){assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);assert.equal(x.replay.limit,4000000);assert(x.history.bytes<=16777216);}
});

test('Fluency packing faults preserve accepted state and redo, and imported bytes remain detached',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{observeAcceleration}=await import('../src/native/engine/acceleration-clock.js'),{coronationFixture}=await import('../scripts/development/native-current-fixtures.mjs'),input=await coronationFixture('compact',{buildings:32});let n=550000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});const bytes=new TextEncoder().encode(JSON.stringify(input.document));h.open(bytes);const imported=h.view();bytes.fill(0);assert.equal(h.view(),imported);let r=h.previewCoordinated(input.requests.move);h.applyMove(r,r.effects.map(e=>e.id));h.undo();const base=h.view(),history=h.history();assert.equal(history.redo,1);
 for(const kind of ['budget','exception']){r=h.previewCoordinated(input.requests.move);let hits=0;const fault=Error('packing fault');assert.throws(()=>observeAcceleration(()=>h.applyMove(r,r.effects.map(e=>e.id)),{fault(stage,m){if(stage==='history-packing'){hits++;if(kind==='budget')m.spend(m.snapshot().remaining+1);else throw fault;}}}),e=>kind==='budget'?e.diagnostic?.code==='RESOURCE_EXHAUSTED':e===fault);assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);}
 r=h.previewCoordinated(input.requests.move);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);assert.throws(()=>h.save({future:true}));assert.equal(h.view().document.project,after);
});

test('Fluency cached saves retain exact Unicode archive bytes and reject invalid workspace and UTF-8',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{nwEncodeNativeDocument}=await import('../src/native/world-archive.js'),{coronationFixture}=await import('../scripts/development/native-current-fixtures.mjs'),input=await coronationFixture('compact',{buildings:32}),now=()=> '2026-12-07T00:00:00.000Z';input.document.project.world.name='大阪 😀 Café';let n=620000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const r=h.previewCoordinated(input.requests.move);h.applyMove(r,r.effects.map(e=>e.id));const before=h.view();assert.deepEqual(h.save(),nwEncodeNativeDocument({...before.document,savedAt:now()}));assert.throws(()=>h.save({schemaVersion:2,view:{camera:{x:0,y:0,zoom:-1},fitOnLoad:false}}));assert.equal(h.view(),before);assert.throws(()=>h.open(new Uint8Array([255])),e=>e.diagnostic?.code==='INVALID_INPUT');assert.equal(h.view(),before);
});

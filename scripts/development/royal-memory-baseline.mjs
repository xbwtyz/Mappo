// Diagnostic-only baseline. No runtime switch,work allowance or validation receipt.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwHistoryStorage} from '../../src/native/world-history-bytes.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {unitedCityFixture,withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';

export async function memoryAuditFactory(){
 const url=new URL('../../src/native/preview-host.js',import.meta.url);let source=await readFile(url,'utf8');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 function replace(anchor,text){assert.equal(source.split(anchor).length,2,'Audit anchor changed: '+anchor);source=source.replace(anchor,text);}
 // Only a private Node module is instrumented. Original imports/meters/gates run.
 replace('researchAdmissionGrid=false}={})','researchAdmissionGrid=false,auditSpan=()=>{}}={})');
 source=source.replaceAll('nwLedgerMeasure(m,','auditMeasure(m,').replaceAll('nwCanonicalWorldBytes(','auditCanonical(').replaceAll('nwRenderPlan(','auditRender(');
 replace(' const editMeter=limit=>',` let auditDepth=0;
 const auditClock=(kind,m,run)=>{const depth=auditDepth++,start=performance.now(),before=m.snapshot().spent;let success=false;try{const value=run();success=true;return value;}finally{auditDepth--;auditSpan({kind,depth,success,elapsedMs:performance.now()-start,work:m.snapshot().spent-before});}};
 const auditMeasure=(m,kind,run,project=null)=>auditClock(kind,m,()=>nwLedgerMeasure(m,kind,run,project));
 const auditCanonical=(project,m)=>auditClock('canonical-with-law',m,()=>nwCanonicalWorldBytes(project,m));
 const auditRender=(project,m)=>auditClock('render-plan-build',m,()=>nwRenderPlan(project,m));
 const editMeter=limit=>`);
 replace('  preparationWork(){return lastPreparationWork;},','  auditHistory(){return {undo:[...undoStack],redo:[...redoStack],accepted:accepted?.document.project};},\n  preparationWork(){return lastPreparationWork;},');
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).nwCreateEditorHost;
}
const encoder=new TextEncoder();
function objectGraph(roots){const seen=new Set(),todo=[...roots];let visits=0;while(todo.length){const value=todo.pop();if(!value||typeof value!=='object')continue;visits++;if(seen.has(value))continue;seen.add(value);todo.push(...Object.values(value));}return {uniqueObjects:seen.size,referenceVisits:visits};}
export function historyInventory(host){
 const state=host.auditHistory(),entries=[...state.undo,...state.redo];
 if(entries.some(e=>e.packed)){
  const storage=nwHistoryStorage(entries,nwCreateStructureMeter()),history=host.history();assert.equal(storage.bytes,history.bytes);
  return {format:'chunked',history,storage,snapshotGraph:objectGraph(entries.flatMap(e=>[e.before,e.after])),qualification:'actual encoded storage accounting;not JS heap bytes'};
 }
 const buffers=[],fragmentRecords=new Map(),scribes=new Set();
 let charged=0,bufferBytes=0,fragmentBytes=0;const rows=[];
 for(const entry of entries){
  const before=entry.beforeBytes.byteLength,after=entry.afterBytes.byteLength,fragments=entry.scribe?.retainedBytes??0;
  assert.equal(entry.bytes,before+after+fragments);charged+=entry.bytes;bufferBytes+=before+after;fragmentBytes+=fragments;buffers.push(entry.beforeBytes,entry.afterBytes);
  if(entry.scribe){
   scribes.add(entry.scribe);const records=[...entry.before.world.entities,...entry.before.world.relations];assert.equal(records.length,entry.scribe.records);
   let measured=0;for(const record of records){const bytes=encoder.encode(JSON.stringify(record)).byteLength;measured+=bytes;fragmentRecords.set(record,bytes);}assert.equal(measured,fragments,'Record byte model must match actual Scribe accounting');
  }
  rows.push({beforeBytes:before,afterBytes:after,fragmentBytes:fragments,chargedBytes:entry.bytes});
 }
 const backing=new Map();for(const b of buffers)backing.set(b.buffer,b.buffer.byteLength);
 // Hashes only bucket diagnostic comparisons; equality always checks full bytes.
 const buckets=new Map();let distinctContentBytes=0,distinctContents=0;
 for(const bytes of buffers){const key=createHash('sha256').update(bytes).digest('hex'),bucket=buckets.get(key)||[];if(!bucket.some(other=>Buffer.from(other).equals(Buffer.from(bytes)))){bucket.push(bytes);distinctContentBytes+=bytes.byteLength;distinctContents++;}buckets.set(key,bucket);}
 let adjacentSnapshotShared=0,adjacentByteViewShared=0,adjacentBytesEqual=0;
 for(let i=1;i<state.undo.length;i++){const a=state.undo[i-1],b=state.undo[i];if(a.after===b.before)adjacentSnapshotShared++;if(a.afterBytes===b.beforeBytes)adjacentByteViewShared++;if(Buffer.from(a.afterBytes).equals(Buffer.from(b.beforeBytes)))adjacentBytesEqual++;}
 const uniqueFragmentRecordBytes=[...fragmentRecords.values()].reduce((a,b)=>a+b,0),history=host.history();assert.equal(charged,history.bytes);
 return {history,entries:rows,charged:{canonicalBytes:bufferBytes,fragmentBytes,total:charged},actualBufferBackingBytes:[...backing.values()].reduce((a,b)=>a+b,0),distinctBufferBackings:backing.size,distinctCanonicalContents:distinctContents,distinctCanonicalContentBytes:distinctContentBytes,distinctScribes:scribes.size,uniqueFragmentRecords:fragmentRecords.size,uniqueFragmentRecordBytes,adjacentSnapshotShared,adjacentByteViewShared,adjacentBytesEqual,snapshotGraph:objectGraph(entries.flatMap(e=>[e.before,e.after])),model:{sharedBuffersAndFragmentsBytes:distinctContentBytes+uniqueFragmentRecordBytes,qualification:'diagnostic lower-retention model only;not an implementation or JS heap estimate'}};
}
function canonical(project){const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));}
function distribution(values){const v=[...values].sort((a,b)=>a-b);return {samples:v.length,min:v[0],median:v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2,max:v.at(-1)};}

export async function measureMemoryBaseline({samples=3}={}){
 assert(Number.isSafeInteger(samples)&&samples>=1&&samples<=5);const auditCreate=await memoryAuditFactory(),layouts=[];
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),pairs=[];
  for(let sample=0;sample<samples;sample++){
   const pair={sample,order:sample%2?['observed','quiet']:['quiet','observed']},products={};
   for(const mode of pair.order){
    let n=50000,capture=false,spans=[];const create=mode==='quiet'?nwCreateEditorHost:auditCreate,h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z',...(mode==='observed'?{auditSpan:span=>{if(capture)spans.push(span);}}:{})});
    const times={},phases={};
    const measure=(stage,run)=>{spans=[];capture=true;const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;capture=false;phases[stage]=spans;}};
    measure('open',()=>h.open(input.bytes));const base=h.view(),history=h.history();
    let review=measure('firstReview',()=>h.previewReplication(input.requests.copy));const preparation=h.preparationWork();assert.equal(h.view(),base);h.cancelMove();assert.deepEqual(h.history(),history);
    review=measure('repeatReview',()=>h.previewReplication(input.requests.copy));assert.equal(h.preparationWork(),preparation);
    const accepted=measure('apply',()=>h.applyMove(review,review.effects.map(e=>e.id))),work=h.attemptWork();
    assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
    const undo=measure('undo',()=>h.undo());assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
    const undoWork=h.historyWork();assert.deepEqual(measure('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
    const totals={};if(mode==='observed')for(const [stage,rows]of Object.entries(phases)){const top=rows.filter(s=>s.depth===0);assert(rows.every(s=>s.success));const rootMs=top.reduce((s,r)=>s+r.elapsedMs,0),setup=stage==='firstReview'?preparation.ms:0;assert(rootMs+setup<=times[stage]+.1);totals[stage]={topLevelMs:rootMs,preparationMs:setup,otherEngineMs:Math.max(0,times[stage]-rootMs-setup)};}
    products[mode]={bytes:canonical(h.view().document.project),work,undoWork,redoWork,history:h.history()};pair[mode]={times,preparation,work,undoWork,redoWork,history:h.history(),...(mode==='observed'?{phases,phaseAccounting:totals}:{})};
   }
   assert.deepEqual(products.observed,products.quiet,'Audit must preserve exact bytes,work,history and replay');pair.exactParity=true;pairs.push(pair);
  }
  // Audit retained stacks through three accepted copies,not a heap snapshot.
  let n=50000;const h=auditCreate({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const retention=[];
  for(const step of [0,24,48]){const review=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});h.applyMove(review,review.effects.map(e=>e.id));retention.push({copies:retention.length+1,...historyInventory(h)});}
  if(retention[2].format==='chunked'){assert.equal(retention[2].history.undo,3);assert(retention[2].storage.bytes<16*1024*1024);}else{assert.equal(retention[2].history.undo,2);assert.equal(retention[2].adjacentSnapshotShared,1);assert.equal(retention[2].adjacentByteViewShared,0);assert.equal(retention[2].adjacentBytesEqual,1);}
  const initialBytes=canonical(input.document.project).byteLength;
  layouts.push({columns,initialBuildings:1024,pairs,quietTiming:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p.quiet.times[stage]))])),retention,uncompressed32EntryFloorBytes:33*initialBytes,modelCaveat:'32 append-only copies need33 distinct uncompressed whole-city checkpoints even with perfect adjacent sharing;this floor excludes fragments,JS objects and overhead.'});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,environment:{node:process.version,platform:process.platform,arch:process.arch},limits:{review:2000000,apply:4000000,preparation:6000000,historyBytes:16*1024*1024,historyEntries:32},instrumentation:'private test-only host clone;unmodified editor is paired oracle;no source/runtime mutation',timingCaveat:'Local engine timings with3 observations by default;min/median/max only,no stable tail-latency claim. Canonical spans include validation;render spans build plans,not browser pixels. Nested spans overlap. Do not subtract local timings from hosted UI observations.',heapBytes:null,heapCaveat:'Encoded budget,backing buffers,record-byte models and object counts are distinct;V8 string/map/object heap cost is not measured.',layouts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await measureMemoryBaseline(),path=process.argv[2]??'artifacts/royal-memory-baseline.json';await mkdir(new URL('.',pathToFileURL(path)).pathname,{recursive:true});await writeFile(path,JSON.stringify(report,null,2)+'\n');
 console.log('ROYAL_MEMORY_BASELINE '+JSON.stringify({path,layouts:report.layouts.map(l=>({columns:l.columns,quietTiming:l.quietTiming,retained:l.retention.at(-1),uncompressed32EntryFloorBytes:l.uncompressed32EntryFloorBytes}))}));
}

// Detached representation tournament. Copy-delta model deliberately supports
// append-only copies;unsupported metadata/updates require a full-reference path.
export function compareHistoryRepresentations(before,after,scribe){
 const a=canonical(before),b=canonical(after);let prefix=0,suffix=0;
 while(prefix<Math.min(a.length,b.length)&&a[prefix]===b[prefix])prefix++;
 while(suffix<Math.min(a.length,b.length)-prefix&&a[a.length-1-suffix]===b[b.length-1-suffix])suffix++;
 const inserted=b.slice(prefix,b.length-suffix),rebuilt=new Uint8Array(prefix+inserted.length+suffix);rebuilt.set(a.subarray(0,prefix));rebuilt.set(inserted,prefix);rebuilt.set(a.subarray(a.length-suffix),prefix+inserted.length);assert.deepEqual(rebuilt,b);
 const delta={allocation:after.world.allocation,entities:[],relations:[]};
 for(const kind of ['entities','relations']){const originals=new Map(before.world[kind].map(r=>[r.id,r]));for(const record of after.world[kind]){if(originals.has(record.id)){assert.deepEqual(record,originals.get(record.id));originals.delete(record.id);}else delta[kind].push(record);}assert.equal(originals.size,0);}
 const restored={...before,world:{...before.world,allocation:delta.allocation,entities:[...before.world.entities,...delta.entities],relations:[...before.world.relations,...delta.relations]}};assert.deepEqual(canonical(restored),b);
 const cache=scribe.retainedBytes,recordDelta=encoder.encode(JSON.stringify(delta)).byteLength;
 return {fullSnapshotEntryBytes:a.length+b.length+cache,singleReplacementPatch:{anchorBytes:a.length,patchBytes:32+inserted.length,entryWithCacheBytes:a.length+32+inserted.length+cache,exact:true},copyRecordDelta:{anchorBytes:a.length,patchBytes:recordDelta,entryWithCacheBytes:a.length+recordDelta+cache,exact:true,scope:'append-only copying model only'},cacheBytes:cache};
}

// Batch3 matched same-source control. No runtime toggle or timing threshold.
async function momentumControlFactory(){
 const url=new URL('../../src/native/preview-host.js',import.meta.url);let source=await readFile(url,'utf8');
 const replacements=[
  ["editorQualifiedProfile?([...undoStack,...redoStack].find(e=>{m.spend();return e.scribe;})?.scribe??null):null","null"],
  ["if(compactCopy){const applyFacts=nwCreateFactCache();nwAttachFacts(m,applyFacts);applyFacts.registerWorld(project,m);}",""]
 ];
 for(const [anchor,replacement] of replacements){assert.equal(source.split(anchor).length,2,'Momentum control anchor changed');source=source.replace(anchor,replacement);}
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).nwCreateEditorHost;
}
export async function measureMomentum({samples=3}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);const control=await momentumControlFactory(),layouts=[];
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),pairs=[];
  for(let sample=0;sample<samples;sample++){
   const pair={sample,order:sample%2?['candidate','control']:['control','candidate']},products={};
   for(const mode of pair.order){
    let n=80000;const h=(mode==='control'?control:nwCreateEditorHost)({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const rows=[];
    for(let copy=0;copy<3;copy++){
     const q={...input.requests.copy,dx:input.requests.copy.dx+copy*24},start=performance.now(),r=h.previewReplication(q),reviewMs=performance.now()-start;
     const applyStart=performance.now();h.applyMove(r,r.effects.map(e=>e.id));const applyMs=performance.now()-applyStart,work=h.attemptWork();
     rows.push({copy:copy+1,reviewMs,applyMs,preparation:h.preparationWork(),reviewWork:work.review.spent,applyWork:work.apply.spent,history:h.history()});
     assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
    }
    pair[mode]=rows;products[mode]={bytes:canonical(h.view().document.project),history:h.history()};
   }
   assert.deepEqual(products.control,products.candidate);pair.exactParity=true;pairs.push(pair);
  }
  const summary={};for(const mode of ['control','candidate']){
   const rows=pairs.flatMap(p=>p[mode]);summary[mode]={firstReview:distribution(pairs.map(p=>p[mode][0].reviewMs)),followingReview:distribution(rows.filter(r=>r.copy>1).map(r=>r.reviewMs)),apply:distribution(rows.map(r=>r.applyMs)),followingPreparation:distribution(rows.filter(r=>r.copy>1).map(r=>r.preparation.ms))};
  }
  layouts.push({columns,initialBuildings:1024,pairs,summary});
 }
 return {version:1,environment:{node:process.version,platform:process.platform,arch:process.arch},scope:'Same-source Node control disables only fresh Apply-local facts and preparation fragment reuse;UI not timed',limits:{review:2000000,apply:4000000,preparation:6000000,historyBytes:16777216,historyEntries:32},samples,layouts};
}

// Diagnostic-only baseline. No runtime switch,work allowance or validation receipt.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir,readdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwCanonicalWorldBytes,nwDecodeNativeDocument,NW_ARCHIVE_LIMITS} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwHistoryStorage} from '../../src/native/world-history-bytes.js';
import {nwCreateStructureMeter,nwValidateStructure,NW_LIMITS} from '../../src/native/world-structure.js';
import {unitedCityFixture,withUnitedAdmissionGrid,buildUnitedCityDocument,encodeUnitedAdmission} from './royal-connected-fixture.mjs';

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

// Royal Quickening01: observe unchanged implementations in private Node copies.
export async function quickeningAuditFactory({reconstruction=false}={}){
 assert.equal(typeof reconstruction,'boolean');
 const hostUrl=new URL('../../src/native/preview-host.js',import.meta.url),archiveUrl=new URL('../../src/native/world-archive.js',import.meta.url);
 let archive=await readFile(archiveUrl,'utf8');
 archive=archive.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,archiveUrl).href));
 const writer='function nwArchiveWrite(root,m,fragmentCache=null,details=false){';assert.equal(archive.split(writer).length,2);
 archive=archive.replace(writer,'function nwQuickeningArchiveWrite(root,m,fragmentCache=null,details=false){');
 archive+=`\nlet nwQuickeningObserver=null;
 export function nwQuickeningArchiveObserve(observer,run){const prior=nwQuickeningObserver;nwQuickeningObserver=observer;try{return run();}finally{nwQuickeningObserver=prior;}}
 function nwArchiveWrite(root,m,fragments=null,details=false){if(!nwQuickeningObserver)return nwQuickeningArchiveWrite(root,m,fragments,details);return nwQuickeningObserver('canonical-writer',m,()=>nwQuickeningArchiveWrite(root,m,fragments,details));}\n`;
 const archiveData='data:text/javascript;base64,'+Buffer.from(archive).toString('base64');
 let source=await readFile(hostUrl,'utf8');source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,hostUrl).href));
 source=source.replace("nwWithResearchCanonicalScribe } from "+JSON.stringify(archiveUrl.href),"nwWithResearchCanonicalScribe,nwQuickeningArchiveObserve } from "+JSON.stringify(archiveData));
 assert(source.includes('nwQuickeningArchiveObserve } from'));
 if(reconstruction){
  const url=new URL('../../src/native/world-replication.js',import.meta.url),data=await accelerationReplicationModule(url);
  const anchor='nwVerifyReplicationDelta} from '+JSON.stringify(url.href);assert.equal(source.split(anchor).length,2);
  source=source.replace(anchor,'nwVerifyReplicationDelta,nwAccelerationObserve} from '+JSON.stringify(data));
 }

 const start=source.indexOf('export function nwCreatePreviewHost(');assert(start>0);
 let body=source.slice(start);for(const [a,b] of [['nwHostFreeze(','qFreeze('],['nwCanonicalWorldBytes(','qCanonical('],['nwRenderPlan(','qRender('],['nwPackHistoryBytes(','qPack('],['nwHistoryStorage(','qStorage('],['nwCreateResearchCanonicalScribe(','qScribe('],['nwLedgerMeasure(m,','qLedger(m,']])body=body.replaceAll(a,b);
 source=source.slice(0,start)+body;
 const anchor='researchAdmissionGrid=false}={})';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'researchAdmissionGrid=false,auditSpan=()=>{}}={})');
 const helpers=` let qDepth=0;${reconstruction?'const qFrames=[];':''}
 const qClock=${reconstruction?`(kind,m,run)=>{const depth=qDepth++,parent=qFrames.at(-1),frame={kind,childMs:0,childWork:0},root=qFrames[0]?.kind??kind,start=performance.now(),before=m?.snapshot().spent;let success=false;qFrames.push(frame);try{const result=run();success=true;return result;}finally{const elapsedMs=performance.now()-start,work=m?m.snapshot().spent-before:null;qFrames.pop();qDepth--;if(parent){parent.childMs+=elapsedMs;parent.childWork+=work??0;}auditSpan({kind,depth,root,parent:parent?.kind??null,success,elapsedMs,work,selfElapsedMs:Math.max(0,elapsedMs-frame.childMs),selfWork:work===null?null:work-frame.childWork});}}`:`(kind,m,run)=>{const depth=qDepth++,start=performance.now(),before=m?.snapshot().spent;let success=false;try{const result=run();success=true;return result;}finally{qDepth--;auditSpan({kind,depth,success,elapsedMs:performance.now()-start,work:m?m.snapshot().spent-before:null});}}`};
 const qArchive=run=>nwQuickeningArchiveObserve(qClock,run);
 const qCanonical=(p,m)=>qClock(p===accepted?.document.project?'canonical-base-with-law':'canonical-candidate-with-law',m,()=>qArchive(()=>nwCanonicalWorldBytes(p,m)));
 const qScribe=(p,m,prior)=>qClock('scribe-build',m,()=>qArchive(()=>nwCreateResearchCanonicalScribe(p,m,prior)));
 const qFreeze=v=>qClock('freeze',null,()=>nwHostFreeze(v));
 const qRender=(p,m)=>qClock('render-plan',m,()=>nwRenderPlan(p,m));
 const qPack=(a,b,p,m)=>qClock('history-pack',m,()=>nwPackHistoryBytes(a,b,p,m));
 const qStorage=(h,m)=>qClock('history-accounting',m,()=>nwHistoryStorage(h,m));
 const qLedger=(m,k,run,p=null)=>qClock(k,m,()=>${reconstruction?'nwAccelerationObserve(qClock,()=>nwLedgerMeasure(m,k,run,p))':'nwLedgerMeasure(m,k,run,p)'});
`;
 const where=' const editMeter=limit=>';assert.equal(source.split(where).length,2);source=source.replace(where,helpers+where);
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).nwCreateEditorHost;
}
export async function measureQuickening({samples=3,tiles=128}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);assert([1,128].includes(tiles));
 const observedCreate=await quickeningAuditFactory(),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),cases=[];
  for(const kind of ['copy','direct','access','mixed']){
   const pairs=[];
   for(let sample=0;sample<samples;sample++){
    const pair={sample,order:sample%2?['observed','quiet']:['quiet','observed']},products={};
    for(const mode of pair.order){
     let n=100000,capture=false,spans=[];const h=(mode==='quiet'?nwCreateEditorHost:observedCreate)({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z',...(mode==='observed'?{auditSpan:s=>{if(capture){if(s.kind==='canonical-writer'){const prior=spans.find(r=>r.kind===s.kind&&r.depth===s.depth);if(prior){prior.elapsedMs+=s.elapsedMs;prior.work+=s.work;prior.success&&=s.success;prior.calls++;return;}s={...s,calls:1};}assert(spans.length<512,'Quickening phase inventory exceeded');spans.push(s);}}}:{})});h.open(input.bytes);
     const phases={},times={};const clock=(stage,run)=>{spans=[];capture=true;const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;capture=false;phases[stage]=spans;}};
     if(kind==='mixed'){const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));}
     const base=h.view(),history=h.history(),q=kind==='copy'?input.requests.copy:kind==='access'?input.requests.move:{...input.requests.move,dx:0,dy:1};
     const preview=()=>kind==='copy'?h.previewReplication(q):h.previewCoordinated(q);
     let review=clock('firstReview',preview);assert.equal(h.view(),base);const preparation=h.preparationWork();h.cancelMove();assert.deepEqual(h.history(),history);
     review=clock('repeatReview',preview);const repeatedPreparation=h.preparationWork();assert.equal(repeatedPreparation,preparation);
     const accepted=clock('apply',()=>h.applyMove(review,review.effects.map(e=>e.id))),work=h.attemptWork();
     const undo=clock('undo',()=>h.undo());assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});const undoWork=h.historyWork();
     assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
     const accounting={};if(mode==='observed')for(const [stage,rows]of Object.entries(phases)){assert(rows.every(r=>r.success));const top=rows.filter(r=>r.depth===0),observedMs=top.reduce((n,r)=>n+r.elapsedMs,0);assert(observedMs<=times[stage]+.1);accounting[stage]={observedTopLevelMs:observedMs,otherEngineMs:Math.max(0,times[stage]-observedMs)};}
     products[mode]={project:canonical(h.view().document.project),effects:review.effects,work,undoWork,redoWork,history:h.history()};pair[mode]={times,preparation,work,undoWork,redoWork,history:h.history(),...(mode==='observed'?{phases,accounting}:{})};
    }
    assert.deepEqual(products.observed,products.quiet,'Quickening observer changes editor outcome or work');pair.exactParity=true;pairs.push(pair);
   }
   cases.push({kind,pairs,quietTiming:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p.quiet.times[stage]))]))});
  }
  layouts.push({columns,initialBuildings:tiles*8,cases});
 }
 return {version:1,environment:{node:process.version,platform:process.platform,arch:process.arch},samples,limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},scope:'Quiet real editor versus private observer;fresh import then first/repeated Review,Apply and replay. Mixed starts with a retained copy.',caveats:['Nested timings overlap;sum only depth0.','Writer timings exclude the outer law gate;canonical-with-law includes it.','Freeze has no invented meter charge;work is null.','Observed timings have clock overhead;quiet timings are the latency baseline.','Three sequences do not establish stable tail percentiles.','No browser pixels or DOM cost is inferred from Node render-plan time.'],layouts};
}

// Test-only HTML derivative. Original artifact and public runtime stay untouched.
export function quickeningUiHtml(html){
 let out=html;const root='export function nwMountPreview';assert(!out.includes(root));
 const anchor='function nwMountPreview(doc=globalThis.document,win=globalThis.window){';assert.equal(out.split(anchor).length,2);
 out=out.replace(anchor,anchor+`\n const qUi={enabled:false,depth:0,rows:[],dropped:0};win.__nwQuickeningUi=qUi;
 function nwQuickeningUiClock(kind,run){if(!qUi.enabled)return run();const depth=qUi.depth++,start=performance.now();let success=false;try{const value=run();success=true;return value;}finally{qUi.depth--;if(qUi.rows.length<256)qUi.rows.push({kind,depth,success,ms:performance.now()-start});else qUi.dropped++;}}\n`);
 for(const [name,params]of [['show','view,keep=false,nextSelection=null'],['inspectSelection','ids,priorSelection=selectedIds'],['paintScene','']]){
  const declaration=' function '+name+'('+params+'){';assert.equal(out.split(declaration).length,2);
  const privateName='nwQuickeningOriginal'+name;
  out=out.replace(declaration,' function '+name+'(...args){return nwQuickeningUiClock('+JSON.stringify(name)+',()=>'+privateName+'(...args));}\n function '+privateName+'('+params+'){');
 }
 return out;
}

// Detached Batch2 controls. These switches exist only in private Node modules.
const NW_QUICKENING_BASE_FREEZE="function nwHostFreeze(v){\n if(v&&typeof v==='object'){for(const x of Object.values(v))nwHostFreeze(x);Object.freeze(v);}return v;\n}";
const NW_QUICKENING_CACHED_FREEZE="const NW_QUICKENING_FROZEN=new WeakSet();\nfunction nwHostFreeze(v){\n if(v&&typeof v==='object'&&!NW_QUICKENING_FROZEN.has(v)){for(const x of Object.values(v))nwHostFreeze(x);Object.freeze(v);NW_QUICKENING_FROZEN.add(v);}return v;\n}";
export function quickeningFreezeHtml(html){assert.equal(html.split(NW_QUICKENING_BASE_FREEZE).length,2);return html.replace(NW_QUICKENING_BASE_FREEZE,NW_QUICKENING_CACHED_FREEZE);}
export async function quickeningReviewHostFactory({reuseFreeze=false,retainText=false,onDemand=false}={}){
 assert([reuseFreeze,retainText,onDemand].every(v=>typeof v==='boolean'));
 const hu=new URL('../../src/native/preview-host.js',import.meta.url),au=new URL('../../src/native/world-archive.js',import.meta.url);let host=await readFile(hu,'utf8'),archive=await readFile(au,'utf8');
 if(reuseFreeze){assert.equal(host.split(NW_QUICKENING_BASE_FREEZE).length,2);host=host.replace(NW_QUICKENING_BASE_FREEZE,NW_QUICKENING_CACHED_FREEZE);}
 if(retainText){for(const [a,b]of [[" const text=parts.join(''),bytes=encoder.encode(text);"," const text=parts.join('');\n if(details==='text')return {text,byteLength:size,nodes,maxDepth,reused};\n const bytes=encoder.encode(text);"],["old??nwArchiveWrite(record,m,null,true)","old??nwArchiveWrite(record,m,null,'text')"],['retainedBytes+=old?old.byteLength:f.bytes.byteLength;','retainedBytes+=f.byteLength;'],['maxDepth:f.maxDepth,byteLength:f.bytes.byteLength','maxDepth:f.maxDepth,byteLength:f.byteLength']]){assert.equal(archive.split(a).length,2);archive=archive.replace(a,b);}}
 archive=archive.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,au).href));const archiveData='data:text/javascript;base64,'+Buffer.from(archive).toString('base64');
 host=host.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,hu).href)).replaceAll(JSON.stringify(au.href),JSON.stringify(archiveData));
 if(onDemand){const lines=host.split('\n').filter(l=>l.includes('const scribe=prior?.scribe??'));assert.equal(lines.length,1);host=host.replace(lines[0],'    const scribe=null;');}
 return (await import('data:text/javascript;base64,'+Buffer.from(host).toString('base64'))).nwCreateEditorHost;
}

// Pinned pre-Batch3 byte codec:detached reference oracle,never bundled.
const NW_QUICKENING_HISTORY_REFERENCE="// Private lossless canonical-byte storage. Never a validation receipt.\n// Unique top-level names preserve module semantics in the flat offline bundle.\nimport {NwDiagnosticError} from './world-diagnostic.js';\nimport {nwIsNativeWorkMeter} from './world-structure.js';\nimport {NW_ARCHIVE_LIMITS} from './world-archive.js';\nconst NW_HISTORY_BYTE_PAIRS=new WeakMap(),NW_HISTORY_BYTE_MAX=NW_ARCHIVE_LIMITS.bytes;\nconst NW_HISTORY_BYTE_GEAR=Array.from({length:256},(_,i)=>{let x=(i+1)*2654435761|0;x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;});\nfunction nwHistoryBytesFail(){throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Invalid private history byte storage');}\nfunction nwHistoryBytesCheck(m){if(!nwIsNativeWorkMeter(m))nwHistoryBytesFail();}\nfunction nwHistoryBytesData(pair){const p=NW_HISTORY_BYTE_PAIRS.get(pair);if(!p)nwHistoryBytesFail();return p;}\nfunction nwHistoryBytesEqual(a,b,m){if(a.length!==b.length)return false;m.spend(Math.max(1,Math.ceil(a.length/64)));for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}\n// Content-defined boundaries survive insertions; hash collisions always receive\n// exact byte comparison. There is no global strong pool or cross-world cache.\nexport function nwPackHistoryBytes(before,after,retained,m){\n nwHistoryBytesCheck(m);const pool=new Map(),seen=new Set(),seenManifests=new Set();\n // A bounded newest-pair dictionary avoids rescanning the whole Undo stack.\n // Older sharing is preserved transitively;cache misses store owned bytes.\n for(const pair of retained.length?[retained.at(-1)]:[]){m.spend();for(const manifest of nwHistoryBytesData(pair).manifests){m.spend();if(seenManifests.has(manifest))continue;seenManifests.add(manifest);for(const chunk of manifest.chunks){m.spend();if(seen.has(chunk))continue;seen.add(chunk);const key=chunk.key,list=pool.get(key)||[];list.push(chunk);pool.set(key,list);}}}\n function pack(bytes,previous=null){\n  if(!(bytes instanceof Uint8Array)||bytes.byteLength>NW_HISTORY_BYTE_MAX)nwHistoryBytesFail();\n  if(previous&&previous.length===bytes.length){m.spend(Math.max(1,Math.ceil(bytes.length/64)));let offset=0,same=true;for(const chunk of previous.chunks){m.spend();for(let i=0;i<chunk.bytes.length;i++)if(bytes[offset+i]!==chunk.bytes[i]){same=false;break;}offset+=chunk.bytes.length;if(!same)break;}if(same&&offset===bytes.length)return previous;}\n  m.spend(Math.max(1,Math.ceil(bytes.length/64)));\n  const chunks=[];let start=0,rolling=0,hash=2166136261;\n  function emit(end){\n   m.spend();const view=bytes.subarray(start,end),key=(end-start)+':'+(hash>>>0),list=pool.get(key)||[];\n   let chunk=list.find(c=>nwHistoryBytesEqual(c.bytes,view,m));\n   if(!chunk){m.spend(Math.max(1,Math.ceil(view.length/64)));chunk=Object.freeze({key,bytes:view.slice()});list.push(chunk);pool.set(key,list);}\n   chunks.push(chunk);start=end;rolling=0;hash=2166136261;\n  }\n  for(let i=0;i<bytes.length;i++){rolling=((rolling<<1)+NW_HISTORY_BYTE_GEAR[bytes[i]])>>>0;hash=Math.imul(hash^bytes[i],16777619);const n=i-start+1;if(n>=2048||n>=128&&(rolling&511)===0)emit(i+1);}\n  if(start<bytes.length)emit(bytes.length);\n  return Object.freeze({length:bytes.length,chunks:Object.freeze(chunks)});\n }\n const previous=retained.length?nwHistoryBytesData(retained.at(-1)).manifests[1]:null;\n const manifests=Object.freeze([pack(before,previous),pack(after)]),pair=Object.freeze({version:1,beforeLength:before.length,afterLength:after.length});NW_HISTORY_BYTE_PAIRS.set(pair,{manifests});return pair;\n}\nexport function nwUnpackHistoryBytes(pair,side,m){\n nwHistoryBytesCheck(m);if(side!==0&&side!==1)nwHistoryBytesFail();const manifest=nwHistoryBytesData(pair).manifests[side],out=new Uint8Array(manifest.length);m.spend(Math.max(1,Math.ceil(out.length/64)));let at=0;\n for(const chunk of manifest.chunks){m.spend();if(at+chunk.bytes.length>out.length)nwHistoryBytesFail();out.set(chunk.bytes,at);at+=chunk.bytes.length;}\n if(at!==out.length)nwHistoryBytesFail();return out;\n}\n// Encoded-storage model includes chunk payloads/headers,manifest reference\n// tables and pair headers. It is not a JS-heap measurement. Count only actual\n// shared private chunk objects,never hashes or merely equal unshared buffers.\nexport function nwHistoryStorage(entries,m){\n nwHistoryBytesCheck(m);const chunks=new Set(),buffers=new Set(),scribes=new Set(),manifests=new Set();let total=0,manifestBytes=0,chunkBytes=0,rawBytes=0,scribeBytes=0;\n for(const entry of entries){\n  m.spend();if(entry.packed){total+=32;manifestBytes+=32;for(const manifest of nwHistoryBytesData(entry.packed).manifests){m.spend();if(manifests.has(manifest))continue;manifests.add(manifest);const header=32+8*manifest.chunks.length;total+=header;manifestBytes+=header;for(const chunk of manifest.chunks){m.spend();if(!chunks.has(chunk)){chunks.add(chunk);const n=32+chunk.bytes.byteLength;chunkBytes+=n;total+=n;}}}}\n  else for(const b of [entry.beforeBytes,entry.afterBytes]){m.spend();if(!(b instanceof Uint8Array))nwHistoryBytesFail();if(!buffers.has(b.buffer)){buffers.add(b.buffer);rawBytes+=b.buffer.byteLength;total+=b.buffer.byteLength;}}\n  if(entry.scribe&&!scribes.has(entry.scribe)){scribes.add(entry.scribe);scribeBytes+=entry.scribe.retainedBytes;total+=entry.scribe.retainedBytes;}\n }\n return Object.freeze({bytes:total,manifestBytes,chunkBytes,rawBytes,scribeBytes,chunks:chunks.size,scribes:scribes.size});\n}\n";
export async function quickeningHistoryReference(){
 const url=new URL('../../src/native/world-history-bytes.js',import.meta.url),source=NW_QUICKENING_HISTORY_REFERENCE.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 return import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
}
export async function quickeningApplyHostFactory({referencePacking=false,reuseInventory=false}={}){
 assert([referencePacking,reuseInventory].every(v=>typeof v==='boolean'));
 const hu=new URL('../../src/native/preview-host.js',import.meta.url),bu=new URL('../../src/native/world-history-bytes.js',import.meta.url),ru=new URL('../../src/native/world-replication.js',import.meta.url);
 let host=await readFile(hu,'utf8'),rep=await readFile(ru,'utf8');
 const data=(source,url)=>'data:text/javascript;base64,'+Buffer.from(source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href))).toString('base64');
 host=host.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,hu).href));
 if(referencePacking)host=host.replaceAll(JSON.stringify(bu.href),JSON.stringify(data(NW_QUICKENING_HISTORY_REFERENCE,bu)));
 if(reuseInventory){
  const replace=(a,b)=>{assert.equal(rep.split(a).length,2);rep=rep.replace(a,b);};
  replace('function nwRepContextBody(base,request,m){',`const NW_QUICKENING_APPLY_LOOKUPS=new WeakMap();
export function nwQuickeningWithInventory(m,run){assertUnused();function assertUnused(){if(NW_QUICKENING_APPLY_LOOKUPS.has(m))throw Error('nested lookup scope');}NW_QUICKENING_APPLY_LOOKUPS.set(m,new WeakMap());try{return run();}finally{NW_QUICKENING_APPLY_LOOKUPS.delete(m);}}
function nwRepContextBody(base,request,m){`);
  replace('w=base.world,es=new Map(),inc=new Map(),authority=', 'w=base.world,cache=NW_QUICKENING_APPLY_LOOKUPS.get(m),prior=cache?.get(w),es=prior?.es??new Map(),inc=prior?.inc??new Map(),authority=');
  replace('for(const e of w.entities){m.spend();es.set(e.id,e);}', 'for(const e of w.entities){m.spend();if(!prior)es.set(e.id,e);}');
  replace('for(const r of w.relations){m.spend();for(const id of [r.sourceId,r.targetId]){if(!inc.has(id))inc.set(id,[]);inc.get(id).push(r);}}', 'for(const r of w.relations){m.spend();if(!prior)for(const id of [r.sourceId,r.targetId]){if(!inc.has(id))inc.set(id,[]);inc.get(id).push(r);}}\n if(cache&&!prior)cache.set(w,{es,inc});');
  host=host.replace('nwVerifyReplicationDelta} from '+JSON.stringify(ru.href),'nwVerifyReplicationDelta,nwQuickeningWithInventory} from '+JSON.stringify(data(rep,ru)));
  const a='return reuseApplyLaw?nwWithResearchApplyLaw(m,construct,complete,applyLawStats):complete(construct());';assert.equal(host.split(a).length,2);
  host=host.replace(a,'const execute=()=>reuseApplyLaw?nwWithResearchApplyLaw(m,construct,complete,applyLawStats):complete(construct());return compactCopy?nwQuickeningWithInventory(m,execute):execute();');
 }
 return (await import(data(host,hu))).nwCreateEditorHost;
}
export async function measureQuickeningApply({samples=3,tiles=128,includeInventory=true}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);assert([1,128].includes(tiles));assert.equal(typeof includeInventory,'boolean');
 const factories={reference:await quickeningApplyHostFactory({referencePacking:true}),packing:await quickeningApplyHostFactory(),...(includeInventory?{inventory:await quickeningApplyHostFactory({reuseInventory:true})}:{})},layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),pairs=[];
  for(let sample=0;sample<samples;sample++){
   const pair={sample,order:sample%2?Object.keys(factories).reverse():Object.keys(factories)},products={};
   for(const mode of pair.order){
    let n=120000;const h=factories[mode]({entropy:()=>String(++n).padStart(32,'0')}),times={};h.open(input.bytes);const base=h.view(),history=h.history();
    const clock=(name,run)=>{const start=performance.now();try{return run();}finally{times[name]=performance.now()-start;}};
    let r=clock('firstReview',()=>h.previewReplication(input.requests.copy));h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
    r=clock('repeatReview',()=>h.previewReplication(input.requests.copy));const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();
    const undo=clock('undo',()=>h.undo()),undoWork=h.historyWork();assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
    assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
    assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
    pair[mode]={times,work,undoWork,redoWork,history:h.history()};products[mode]={bytes:canonical(h.view().document.project),effects:r.effects,history:h.history(),review:work.review,undoWork,redoWork};
   }
   for(const mode of pair.order)assert.deepEqual(products[mode],products.reference,'Apply contender changes canonical output,effects,Review work,history or replay');
   if(includeInventory)assert.deepEqual(pair.inventory.work,pair.packing.work,'Pure lookup contender must preserve charged work');assert(pair.packing.work.apply.spent>=pair.reference.work.apply.spent,'Lookup probes remain charged');
   pair.exactParity=true;pairs.push(pair);
  }
  layouts.push({columns,initialBuildings:tiles*8,pairs,timing:Object.fromEntries(Object.keys(factories).map(mode=>[mode,Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p[mode].times[stage]))]))]))});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,environment:{node:process.version,platform:process.platform,arch:process.arch},limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},caveats:['Small matched local engine cohort;no browser or stable tail claim.','First Review follows fresh import;not cold process.','Packing adds original-meter charges for transient lookup probes.','Inventory mode is detached and shares pure maps only within a single Apply;all authority and validation rerun.'],layouts};
}

// Matched UI control rebuilds every option;all semantic rows and selection logic stay current.
const NW_QUICKENING_OPTIONS_RECONCILE=" function syncAcceptedOptions(select,rows){\n  const prior=new Map([...select.children].map(option=>[option.value,option]));\n  const options=rows.map(([value,label])=>{\n   const option=prior.get(value)||doc.createElement('option');\n   if(option.textContent!==label)option.textContent=label;if(option.value!==value)option.value=value;\n   return option;\n  });\n  // Initial imports and different worlds still use one bulk insertion.\n  if(options.reduce((n,option)=>n+(option.parentElement===select),0)<options.length/2)select.replaceChildren(...options);\n  else{\n   // Remove obsolete nodes before aligning survivors:Undo must not move\n   // every following option past a deleted copy.\n   const wanted=new Set(options);for(const option of prior.values())if(!wanted.has(option))option.remove();\n   for(let i=0;i<options.length;i++)if(select.children[i]!==options[i])select.insertBefore(options[i],select.children[i]||null);\n   while(select.children.length>options.length)select.lastElementChild.remove();\n  }\n  select.value='';\n }";
export function quickeningOptionsReferenceHtml(html){
 assert.equal(html.split(NW_QUICKENING_OPTIONS_RECONCILE).length,2);
 return html.replace(NW_QUICKENING_OPTIONS_RECONCILE,` function syncAcceptedOptions(select,rows){
  const options=rows.map(([value,label])=>{const option=doc.createElement('option');option.value=value;option.textContent=label;return option;});
  select.replaceChildren(...options);select.value='';
 }`);
}

// Same deterministic import/export erasure as the native standalone builder.
// Replace only the byte-codec module in a private control,never the artifact.
export async function quickeningHistoryReferenceHtml(html){
 const source=await readFile(new URL('../../src/native/world-history-bytes.js',import.meta.url),'utf8');
 const bundle=s=>s.replace(/^import\s+[^;]+;\s*$/gm,'').replace(/^export\s+(?=(?:function|class|const|let)\b)/gm,'');
 const current=bundle(source),reference=bundle(NW_QUICKENING_HISTORY_REFERENCE);
 assert.equal(html.split(current).length,2,'Bundled history anchor changed');
 return html.replace(current,()=>reference);
}
export async function qualifyQuickeningBrowser(browser,engine,dir,{samples=1}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=3);
 const original=await readFile(new URL('mappo-new-world.html',dir),'utf8');
 const observed=quickeningUiHtml(original),rebuilt=quickeningOptionsReferenceHtml(observed);
 await writeFile(new URL('quickening-observed.html',dir),observed);
 await writeFile(new URL('quickening-rebuilt.html',dir),rebuilt);
 if(samples>1)await writeFile(new URL('quickening-reference.html',dir),await quickeningHistoryReferenceHtml(rebuilt));
 const results=[];
 for(const columns of [1,4])for(let sample=0;sample<samples;sample++){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),pair={browser:engine,columns,sample,initialBuildings:1024,modes:{}},products={};
  const modes=samples===1?['quiet','observed','rebuilt']:['quiet','observed','rebuilt','reference'];
  if((sample+(columns===4?1:0))%2)modes.reverse();
  for(const mode of modes){
   const p=await browser.newPage({viewport:{width:1600,height:900},offline:true}),faults=[],requests=[];p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   try{
    await p.goto(new URL(mode==='quiet'?'mappo-new-world.html':mode==='observed'?'quickening-observed.html':mode==='rebuilt'?'quickening-rebuilt.html':'quickening-reference.html',dir).href);await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
    await p.locator('#nw-open').setInputFiles({name:'quickening1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(input.bytes)});await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
    const result=await p.evaluate(async request=>{
     const api=window.Mappo,probe=window.__nwQuickeningUi,phases={},times={},frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const measure=async(kind,run)=>{if(probe){probe.rows=[];probe.dropped=0;probe.enabled=true;}let value;try{const start=performance.now();value=run();times[kind]=performance.now()-start;await frame();phases[kind]=probe?{rows:[...probe.rows],dropped:probe.dropped}:null;return value;}finally{if(probe)probe.enabled=false;}};
     const optionRoots=['nw-entity','nw-road-start','nw-road-end'],initialOptions=new Map(optionRoots.map(id=>[id,new Map([...document.getElementById(id).children].map(o=>[o.value,o]))]));
     const checkOptions=()=>{
      const project=api.world.getSnapshot().project,entities=[...project.world.entities].sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.id<b.id?-1:a.id>b.id?1:0);
      for(const id of optionRoots){const rows=id==='nw-entity'?[['','No selection'],...entities.map(e=>[e.id,e.kind+' · '+e.id.slice(e.id.lastIndexOf(':')+1)])]:[['','Choose junction'],...entities.filter(e=>e.kind==='junction').map(e=>[e.id,'Junction '+e.id.slice(e.id.lastIndexOf(':')+1)+' · '+e.geometry.position.x+', '+e.geometry.position.y])];
       const options=[...document.getElementById(id).children];if(JSON.stringify(options.map(o=>[o.value,o.textContent]))!==JSON.stringify(rows))throw Error('Quickening option semantics differ');
       if(!/quickening-(rebuilt|reference)\.html$/.test(location.pathname))for(const o of options){const old=initialOptions.get(id).get(o.value);if(old&&o!==old)throw Error('Quickening discarded unchanged option');}
      }
     };
     await frame();const base=JSON.stringify(api.world.getSnapshot().project),history=api.edit.history();let r=await measure('firstReview',()=>api.edit.preview(request));
     if(JSON.stringify(api.world.getSnapshot().project)!==base)throw Error('Quickening Review mutated accepted city');api.edit.cancel(r.reviewId);await frame();
     if(JSON.stringify(api.edit.history())!==JSON.stringify(history))throw Error('Quickening Cancel changed history');
     r=await measure('repeatReview',()=>api.edit.preview(request));const applied=await measure('apply',()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id))),accepted=api.world.getSnapshot().project;checkOptions();
     await measure('undo',()=>api.edit.undo());const allocation=accepted.world.allocation,original=JSON.parse(base);original.world.allocation=allocation;
     if(JSON.stringify(api.world.getSnapshot().project)!==JSON.stringify(original))throw Error('Quickening Undo differs');checkOptions();
     await measure('redo',()=>api.edit.redo());if(JSON.stringify(api.world.getSnapshot().project)!==JSON.stringify(accepted))throw Error('Quickening Redo differs');checkOptions();
     return {times,phases,optionSemantics:true,project:accepted,effects:r.effects,work:applied.work,history:api.edit.history()};
    },input.requests.copy);
    products[mode]={project:result.project,effects:result.effects,work:result.work,history:result.history};pair.modes[mode]={times:result.times,phases:result.phases,optionSemantics:result.optionSemantics};
    if(mode!=='quiet'){for(const phase of Object.values(result.phases)){assert.equal(phase.dropped,0);assert(phase.rows.every(r=>r.success&&Number.isFinite(r.ms)&&r.ms>=0));}const apply=result.phases.apply.rows;assert.equal(apply.filter(r=>r.kind==='show').length,1);assert.equal(apply.filter(r=>r.kind==='inspectSelection').length,1);assert(apply.some(r=>r.kind==='paintScene'));}
    assert.deepEqual(faults,[]);assert.deepEqual(requests,[]);
   }finally{await p.close();}
  }
  assert.deepEqual(products.observed,products.quiet,'UI observation changed exact project,work,effects or history');assert.deepEqual(products.rebuilt,products.quiet,'Option reconciliation changed exact project,work,effects or history');pair.exactParity=true;if(products.reference){const {work:controlWork,...control}=products.reference,{work:actualWork,...actual}=products.quiet;assert.deepEqual(actual,control,'Pinned packing/rebuild control changed exact output');assert.deepEqual(actualWork.review,controlWork.review);assert(actualWork.apply.success&&controlWork.apply.success);assert.equal(actualWork.apply.limit,4000000);assert.equal(controlWork.apply.limit,4000000);pair.referenceParity=true;pair.applyWork={reference:controlWork.apply.spent,candidate:actualWork.apply.spent};}
  results.push(pair);console.log('ROYAL_QUICKENING_UI '+JSON.stringify(pair));
 } return results;
}


// Royal Acceleration02:only this detached module receives extra clocks.
// Original authority,provider,geometry and law imports remain authoritative.
async function accelerationReplicationModule(url){
 let source=await readFile(url,'utf8');
 const replace=(a,b)=>{assert.equal(source.split(a).length,2,'Acceleration anchor changed: '+a);source=source.replace(a,b);};
 const wrappers=[];
 for(const [name,meter,exported,kind]of [
  ['nwNormalizeReplication',1,true,'request-normalization'],['nwRepContextBody',2,false,'replication-context-body'],
  ['nwRepTransform',2,false,'record-transform'],['nwRepRouteBody',7,false,'replication-route-body'],
  ['nwRepRecordsBody',1,false,'record-construction'],['nwRepBuild',3,false,'project-assembly-and-law'],
  ['nwChooseReplication',2,true,'replication-choice'],['nwBuildReviewedReplication',3,true,'replication-rebuild'],
  ['nwVerifyReplicationDelta',5,true,'replication-delta-verifier']]){
  const original='nwAccelerationOriginal'+name;
  replace((exported?'export ':'')+'function '+name+'(', 'function '+original+'(');
  wrappers.push((exported?'export ':'')+'function '+name+'(...args){return nwAccelerationClock('+JSON.stringify(kind)+',args['+meter+'],()=>'+original+'(...args));}');
 }
 for(const [name,meter,kind]of [
  ['nwCreateAuthority',1,'authority-build'],['nwPlanAddresses',3,'allocation-planning'],
  ['nwAccessProviderRows',2,'provider-enumeration'],['nwAccessRoadDistance',3,'provider-lower-bound'],
  ['nwAccessFrontageProvider',7,'provider-exact-route'],['nwGeometryWorldPolygons',1,'record-world-geometry'],
  ['nwValidateRelationships',1,'complete-relationship-law']]){
  const line=source.split('\n').find(l=>l.startsWith('import ')&&new RegExp('\\b'+name+'\\b').test(l));assert(line,'Missing imported observer anchor '+name);
  const original='nwAccelerationOriginal'+name;replace(line,line.replace(name,name+' as '+original));
  wrappers.push('function '+name+'(...args){return nwAccelerationClock('+JSON.stringify(kind)+',args['+meter+'],()=>'+original+'(...args));}');
 }
 for(const [a,kind]of [
  ['for(const e of w.entities){m.spend();es.set(e.id,e);}','entity-inventory'],
  ['for(const r of w.relations){m.spend();for(const id of [r.sourceId,r.targetId]){if(!inc.has(id))inc.set(id,[]);inc.get(id).push(r);}}','incidence-inventory']])replace(a,'nwAccelerationClock('+JSON.stringify(kind)+',m,()=>{'+a+'});');
 replace("const require=(id,action,actor='manual',opts={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...opts});", "const require=(id,action,actor='manual',opts={})=>nwAccelerationClock('authority-resolution',m,()=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...opts}));");
 replace('for(const id of i.targetIds){', "nwAccelerationClock('companion-discovery',m,()=>{for(const id of i.targetIds){");
 replace(' }\n if(copy){\n  // Never silently drop', ' }});\n if(copy){\n  // Never silently drop');
 source+='\nlet nwAccelerationObserver=null;\nexport function nwAccelerationObserve(observer,run){const prior=nwAccelerationObserver;nwAccelerationObserver=observer;try{return run();}finally{nwAccelerationObserver=prior;}}\nfunction nwAccelerationClock(kind,m,run){return nwAccelerationObserver?nwAccelerationObserver(kind,m,run):run();}\n'+wrappers.join('\n');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 return 'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
}

export async function measureAcceleration({samples=3,tiles=128}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);assert([1,128].includes(tiles));
 const observed=await quickeningAuditFactory({reconstruction:true}),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),pairs=[];
  for(let sample=0;sample<samples;sample++){
   const pair={sample,order:sample%2?['observed','quiet']:['quiet','observed']},products={};
   for(const mode of pair.order){
    let entropy=130000,capture=false,rows=new Map();const h=(mode==='quiet'?nwCreateEditorHost:observed)({entropy:()=>String(++entropy).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z',...(mode==='observed'?{auditSpan:r=>{
     if(!capture)return;const key=JSON.stringify([r.root,r.parent,r.kind,r.depth]);let row=rows.get(key);
     if(!row){assert(rows.size<512,'Acceleration diagnostic category cap');row={root:r.root,parent:r.parent,kind:r.kind,depth:r.depth,calls:0,failed:0,elapsedMs:0,selfElapsedMs:0,work:r.work===null?null:0,selfWork:r.selfWork===null?null:0};rows.set(key,row);}
     row.calls++;row.failed+=r.success?0:1;row.elapsedMs+=r.elapsedMs;row.selfElapsedMs+=r.selfElapsedMs;if(r.work!==null){row.work+=r.work;row.selfWork+=r.selfWork;}
    }}:{})});
    h.open(input.bytes);const base=h.view(),initialHistory=h.history(),times={},phases={};
    const clock=(stage,run)=>{rows=new Map();capture=true;const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;capture=false;phases[stage]=[...rows.values()];}};
    let r=clock('firstReview',()=>h.previewReplication(input.requests.copy));const preparation=h.preparationWork();h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),initialHistory);
    r=clock('repeatReview',()=>h.previewReplication(input.requests.copy));assert.equal(h.preparationWork(),preparation);
    const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();
    const undone=clock('undo',()=>h.undo()),undoWork=h.historyWork();assert.deepEqual(undone.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
    assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
    assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
    for(const [stage,spans]of Object.entries(phases)){
     assert(spans.every(s=>s.failed===0&&s.selfElapsedMs>=0&&(s.selfWork===null||s.selfWork>=0)));
     const rootMs=spans.filter(s=>s.depth===0).reduce((n,s)=>n+s.elapsedMs,0),selfMs=spans.reduce((n,s)=>n+s.selfElapsedMs,0);
     assert(Math.abs(rootMs-selfMs)<.001,'Exclusive clock conservation: '+stage);assert(rootMs<=times[stage]+.1);const rootWork=spans.filter(s=>s.depth===0).reduce((n,s)=>n+(s.work??0),0),selfWork=spans.reduce((n,s)=>n+(s.selfWork??0),0);assert.equal(selfWork,rootWork,'Exclusive work conservation: '+stage);
    }
    pair[mode]={times,preparation,work,undoWork,redoWork,history:h.history(),...(mode==='observed'?{phases}:{})};
    products[mode]={bytes:canonical(h.view().document.project),effects:r.effects,work,undoWork,redoWork,history:h.history()};
   }
   assert.deepEqual(products.observed,products.quiet,'Acceleration observer changes exact engine results or charged work');pair.exactParity=true;pairs.push(pair);
  }
  layouts.push({columns,initialBuildings:tiles*8,pairs,quietTiming:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p.quiet.times[stage]))]))});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,environment:{node:process.version,platform:process.platform,arch:process.arch},limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},samples,scope:'Functional copy;two1024-building layouts by default;independent reconstruction and delta verifier separately observed',caveats:['Observed clocks add overhead;quiet timing is the latency baseline.','Self time excludes only instrumented child spans;it is not a complete CPU profile.','Inclusive and self columns must not be added together.','First Review follows fresh import,not a cold process.','No production optimization or stable tail/heap claim.'],layouts};
}


// BatchB contenders live in a disposable,complete module graph so private
// meter,fact,index and seal identities never mix with another implementation.
// Detached F: adapt cell size per record while retaining the existing total
// entry budget, query cap, exact predicates and deterministic original order.
const NW_BREAKTHROUGH_TIERED_GRID=String.raw`
function nwGeoGridBuild(rows,m,prior=null,retain=false){
 if(rows.length<NW_GEO_GRID_MIN_ROWS)return {index:null,mode:'scan'};
 const size=NW_RESEARCH_GRID_SIZES.get(m)??NW_GEO_GRID_SIZE;
 let entries=0,compatible=!!prior&&prior.size===size&&prior.ids?.length===rows.length&&!!prior.levels;
 const ranges=[],levels=[],changed=[],layers=new Set();
 for(let i=0;i<rows.length;i++){
  m.spend();const row=rows[i],box=row.box;
  if(![box.minX,box.maxX,box.minY,box.maxY].every(Number.isFinite)||box.minX>box.maxX||box.minY>box.maxY)return {index:null,mode:'scan'};
  let level=size,r=nwGeoGridRange(box,0,level),n=nwGeoGridCells(r);
  while(n>16){
   m.spend();level*=2;
   if(!Number.isSafeInteger(level))return {index:null,mode:'scan'};
   r=nwGeoGridRange(box,0,level);n=nwGeoGridCells(r);
  }
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1)return {index:null,mode:'scan'};
  entries+=n;if(entries>Math.min(NW_GEO_GRID_ENTRY_CAP,rows.length*16))return {index:null,mode:'scan'};
  ranges.push(r);levels.push(level);layers.add(level);
  if(compatible){
   m.spend();if(prior.ids[i]!==row.id)compatible=false;
   else if(level!==prior.levels[i]||r.some((v,j)=>v!==prior.ranges[i][j]))changed.push(i);
   if(changed.length>8)compatible=false;
  }
 }
 const layerSizes=[...layers].sort((a,b)=>{m.spend();return a-b;});
 function add(index,i,r,level){
  m.spend();nwGeoGridEach(r,key=>{m.spend();key=level+'|'+key;let bucket=index.buckets.get(key);if(!bucket){bucket=[];index.buckets.set(key,bucket);}bucket.push(i);});
 }
 function removeAt(bucket,i){
  const j=bucket.findIndex(v=>{m.spend();return v===i;});
  if(j<0)nwGeoFail('internal index membership mismatch','INTERNAL_VERIFICATION_DEFECT');
  m.spend(bucket.length-j);bucket.splice(j,1);
 }
 if(compatible){
  for(const i of changed){
   m.spend();const old=prior.ranges[i],level=prior.levels[i];
   nwGeoGridEach(old,key=>{m.spend();key=level+'|'+key;const bucket=prior.buckets.get(key);
    if(!bucket)nwGeoFail('internal index bucket missing','INTERNAL_VERIFICATION_DEFECT');
    removeAt(bucket,i);if(!bucket.length)prior.buckets.delete(key);
   });
  }
  for(const i of changed)add(prior,i,ranges[i],levels[i]);
  prior.ranges=ranges;prior.levels=levels;prior.layerSizes=layerSizes;
  return {index:prior,mode:changed.length?'updated':'reused'};
 }
 const index={size,buckets:new Map(),ranges,levels,layerSizes};
 for(let i=0;i<rows.length;i++)add(index,i,ranges[i],levels[i]);
 if(retain)index.ids=rows.map(row=>{m.spend();return row.id;});
 return {index,mode:'rebuilt'};
}
function nwGeoGridQuery(index,b,pad,min,m){
 if(!index)return null;
 const queries=[];let cells=0;
 for(const level of index.layerSizes){
  m.spend();const r=nwGeoGridRange(b,pad+1e-8+1e-7,level),n=nwGeoGridCells(r);
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1||(cells+=n)>NW_GEO_GRID_QUERY_CAP)return null;
  queries.push([level,r]);
 }
 const out=new Set(),visit=i=>{m.spend();if(i>=min)out.add(i);};
 for(const [level,r]of queries)nwGeoGridEach(r,key=>{m.spend();for(const i of index.buckets.get(level+'|'+key)||[])visit(i);});
 const ordered=[];for(const i of out){m.spend();ordered.push(i);}
 return ordered.sort((a,b)=>{m.spend();return a-b;});
}
`;

export async function accelerationLawFactory({numbers=false,constants=false,capacity=2048,rectangles=false,browserHtml=null,historicalCapacity=false,preparationFacts=false,movementApplyFacts=false,stableGeometryFacts=false,batchedWriter=false,sharedFrozenPreparation=false,preparationGeometryOnly=false,warmAcceptedFacts=false,descriptorSeal=false,replayFacts=false,localCopy=false,entranceFacts=false,localSealReference=false,expensiveFacts=false,combinedShapeFacts=false,ownedStructureSeal=false,proofRouteBounds=false,adjacentSegments=false,ownedReplay=false,recordStructureAliases=false,orderedScribe=false,broadStructure=false,broadScribe=false,splitStructure=false,splitScribe=false,transformScopes=false,transformLaw=false,transformEquality=false,rotationPreflight=false,infrastructureScopes=false,structuralShapes=false,routeProofInventory=false,tieredGrid=false,roadRepairInventory=false,operationCensus=false}={}, {captureSource=null}={}){
 assert(captureSource===null||typeof captureSource==='function');
 if(recordStructureAliases)assert(ownedStructureSeal);
 if(transformLaw)assert(transformScopes);
 if(infrastructureScopes)assert(transformScopes&&transformLaw);
 if(structuralShapes)assert(infrastructureScopes&&recordStructureAliases);
 if(routeProofInventory)assert(structuralShapes);
 assert([numbers,constants,rectangles,historicalCapacity,preparationFacts,movementApplyFacts,stableGeometryFacts,batchedWriter,sharedFrozenPreparation,preparationGeometryOnly,warmAcceptedFacts,descriptorSeal,replayFacts,localCopy,entranceFacts,localSealReference,expensiveFacts,combinedShapeFacts,ownedStructureSeal,proofRouteBounds,adjacentSegments,ownedReplay,recordStructureAliases,orderedScribe,broadStructure,broadScribe,splitStructure,splitScribe,transformScopes,transformLaw,transformEquality,rotationPreflight,infrastructureScopes,structuralShapes,routeProofInventory,tieredGrid,roadRepairInventory,operationCensus].every(v=>typeof v==='boolean'));assert(browserHtml===null||typeof browserHtml==='string');assert(Number.isInteger(capacity)&&capacity>=0&&capacity<=2048);
 const root=new URL('../../src/native/',import.meta.url),directory=await mkdtemp(join(tmpdir(),'mappo-acceleration-'));
 try{
  await writeFile(join(directory,'package.json'),'{"type":"module","private":true}');
  const wrap=(source,name,meter,kind,exported=false)=>{
   const anchor=(exported?'export ':'')+'function '+name+'(';assert.equal(source.split(anchor).length,2,'Law clock anchor changed: '+name);
   const original='nwAccelerationOriginal'+name;
   return source.replace(anchor,'function '+original+'(')+'\n'+(exported?'export ':'')+'function '+name+'(...args){return accelerationClock('+JSON.stringify(kind)+',args['+meter+'],()=>'+original+'(...args));}\n';
  };
  const strip=s=>s.replace(/^\s*import\s+[^;]+?\s+from\s+['"]([^'"]+)['"];?\s*$/gm,'').replace(/^export\s+(?=(?:function|class|const|let)\b)/gm,'');
  let html=browserHtml;
  for(const name of await readdir(root)){
   if(!name.endsWith('.js'))continue;let source=await readFile(new URL(name,root),'utf8');const original=source;
   for(const match of source.matchAll(/from ['"]([^'"]+)['"]/g))assert(match[1].startsWith('./'),'Private runtime dependency escapes native graph');
   // Retain the uncached qualified algorithm as a detached control after
   // numeric-only activation; browser replacement still matches actual source.
   if(name==='world-geometry.js'||name==='world-relationships.js'){
    const count=(source.match(/\/\/ Numeric-only [^\n]+ BEGIN/g)||[]).length;
    if(count){
     assert.equal(count,name==='world-geometry.js'?2:1);
     source=source.replace(/\/\/ Numeric-only (arithmetic scope|validation wrapper) BEGIN[\s\S]*?\/\/ Numeric-only \1 END\n/g,'');
     const fn=name==='world-geometry.js'?'nwValidateGeometry':'nwValidateRelationships',anchor='function '+fn+'Unmemoized(';
     assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'export function '+fn+'(');
     if(name==='world-geometry.js'){assert.equal(source.split('function nwGeoDyadicExact(').length,2);source=source.replace('function nwGeoDyadicExact(','function nwGeoDyadic(');}
     else{assert.equal(source.split('nwWithGeometryNumbers,').length,2);source=source.replace('nwWithGeometryNumbers,','');}
    }
   }

   if(name==='world-primitives.js'&&historicalCapacity){const anchor='entities:9216,relations:10240';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'entities:4608,relations:8192');}
   if(name==='world-ledger.js'){
    source="import {accelerationClock} from './acceleration-clock.js';\n"+source;
    for(const name of ['nwLedgerMeasure','nwLedgerDetail']){
     const original='nwAccelerationOriginal'+name,anchor='export function '+name+'(';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'function '+original+'(');
     source+='\nexport function '+name+'(m,kind,run,...args){return accelerationClock(kind,m,()=>'+original+'(m,kind,run,...args));}\n';
    }
   }
   if(name==='world-geometry.js'){
    if(tieredGrid){
     const a=source.indexOf('function nwGeoGridBuild('),b=source.indexOf('// Cartography II:',a);
     assert(a>=0&&b>a);source=source.slice(0,a)+NW_BREAKTHROUGH_TIERED_GRID+'\n'+source.slice(b);source+='\nexport function nwAccelerationGridBuild(rows,m,prior=null,retain=false){return nwGeoGridBuild(rows,m,prior,retain); }\n';
    }
    if(localCopy){const start=source.indexOf('   const n=project.world;',source.indexOf('export function nwCreateResearchLocalGeometry(')),end=source.indexOf('   // Full structural law still runs',start);assert(start>=0&&end>start);source=source.slice(0,start)+NW_TWO_K_COPY_GEOMETRY_HEAD+'\n'+source.slice(end);for(const [a,b]of [['const structure=nwValidateStructure(project,q);','const structure=copyStructure??nwValidateStructure(project,q);'],['ordinal=ordinals.get(building.id);','ordinal=copy?buildings.length:ordinals.get(building.id);'],['baselineEntities:baseline.entityCount,buildingId:building.id,pathId:bindings[0].targetId,','baselineEntities:baseline.entityCount,copy,buildingId:building.id,pathId:bindings[0].targetId,']]){assert.equal(source.split(a).length,2);source=source.replace(a,b);}}
    source="import {accelerationClock} from './acceleration-clock.js';\n"+source;
    for(const [fn,meter,kind,exported]of [['nwValidateGeometry',1,'full-geometry',true],['nwGeoCheckPolygons',1,'polygon-check',false],['nwGeoTransformPolygons',2,'world-transform',false],['nwGeoCheckPath',1,'path-check',false],['nwGeoGridBuild',1,'grid-build',false],['nwGeoRoadsMeet',2,'road-pair',false],['nwGeoRoadHitsPolygon',2,'road-building-pair',false],['nwGeoPolygonsMeet',2,'building-pair',false]])source=wrap(source,fn,meter,kind,exported);
    if(stableGeometryFacts){
     const a="return nwPureFact(m,'world-polygons-v1',[g],0,()=>nwGeoTransformPolygons(g.polygons,g.transform,m));";assert.equal(source.split(a).length,2);source=source.replace(a,"const ps=nwGeoTransformPolygons(g.polygons,g.transform,m);m.spend();nwTwoKGeometryOrigins.set(ps,g);return ps;");
     const b="return nwPureFact(m,'polygon-valid-v1',[ps],0,()=>{nwGeoCheckPolygons(ps,m);return true;});";assert.equal(source.split(b).length,2);source=source.replace(b,"m.spend();const origin=nwTwoKGeometryOrigins.get(ps);return nwPureFact(m,origin?'world-polygon-valid-v1':'polygon-valid-v1',[origin??ps],0,()=>{nwGeoCheckPolygons(ps,m);return true;});");
     const c="return nwPureFact(m,'corridor-contact-v1',[points,polygons],radius,()=>{";assert.equal(source.split(c).length,2);source=source.replace(c,"m.spend();return nwPureFact(m,'corridor-contact-v1',[points,nwTwoKGeometryOrigins.get(polygons)??polygons],radius,()=>{");
     if(preparationGeometryOnly){
      source=source.replace("const ps=nwGeoTransformPolygons(g.polygons,g.transform,m);m.spend();","if(!nwPreparationFrozenActive(m)){"+a+"}const ps=nwGeoTransformPolygons(g.polygons,g.transform,m);m.spend();");
      source=source.replace("m.spend();const origin=nwTwoKGeometryOrigins.get(ps);","if(!nwPreparationFrozenActive(m)){"+b+"}m.spend();const origin=nwTwoKGeometryOrigins.get(ps);");
      source=source.replace("m.spend();return nwPureFact(m,'corridor-contact-v1',[points,nwTwoKGeometryOrigins.get(polygons)??polygons],radius,()=>{","if(nwPreparationFrozenActive(m))m.spend();return nwPureFact(m,'corridor-contact-v1',[points,nwPreparationFrozenActive(m)?nwTwoKGeometryOrigins.get(polygons)??polygons:polygons],radius,()=>{");
      source="import {nwPreparationFrozenActive} from './acceleration-clock.js';\n"+source;
     }
     source+='\nconst nwTwoKGeometryOrigins=new WeakMap();\nexport function nwTwoKPolygonsOrigin(ps){return nwTwoKGeometryOrigins.get(ps); }\n';
    }
    if(combinedShapeFacts){
     assert(stableGeometryFacts);const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};
     replace("   nwGeoCheckCached(g.polygons,m);\n   const ps=nwGeoPrepared(g,m);\n   // Validate transformed represented points as well, not only local shape.\n   nwGeoCheckCached(ps,m);","   const ps=nwTwoKPreparedShape(g,m);");
     replace('   const polygons=nwGeoPrepared(building.geometry,q);','   let polygons;');replace('    nwGeoCheckCached(building.geometry.polygons,q);nwGeoCheckCached(polygons,q);','    polygons=nwTwoKPreparedShape(building.geometry,q);');
     replace(" nwGeoCheckCached(entity.geometry.polygons,m);\n if(entity.geometry.kind==='localArea')nwGeoCheckCached(nwGeoPrepared(entity.geometry,m),m);"," if(entity.geometry.kind==='localArea')nwTwoKPreparedShape(entity.geometry,m);else nwGeoCheckCached(entity.geometry.polygons,m);");
     source+="\nfunction nwTwoKPreparedShape(g,m){let ps; nwPureFact(m,'local-world-shape-v1',[g],0,()=>{nwGeoCheckPolygons(g.polygons,m);ps=nwGeoPrepared(g,m);nwGeoCheckPolygons(ps,m);return true;});return ps??nwGeoPrepared(g,m); }\n";
    }
    if(adjacentSegments){const a='const rel=nwGeoSegment(r[i],r[(i+1)%r.length],r[j],r[(j+1)%r.length],m);';assert.equal(source.split(a).length,2);source=source.replace(a,"const rel=adjacent?(j===i+1?nwTwoKAdjacent(r[i],r[j],r[(j+1)%r.length],m):nwTwoKAdjacent(r[j],r[0],r[1],m)):nwGeoSegment(r[i],r[(i+1)%r.length],r[j],r[(j+1)%r.length],m);");source+="\nfunction nwTwoKAdjacent(a,b,c,m){m.spend();if(nwGeoOrient(a,b,c,m)!==0)return 'touch';return nwGeoOn(a,b,c)||nwGeoOn(b,c,a)?'overlap':'touch'; }\n";}
    source=wrap(source,'nwCreateResearchLocalGeometry',1,'preparation-geometry-guardian',true);
    const anchor='function nwGeoDyadic(n){';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'function nwAccelerationDyadicOriginal(n){');
    source+=`\nlet accelerationNumbers=null,accelerationNumberRows=[],accelerationNumberDrops=0;
export function nwAccelerationNumbers(kind,run){const prior=accelerationNumbers,row={kind,calls:0,hits:0,misses:0,overflow:0,maxSize:0,capacity:${capacity}},scope={row,cache:${numbers?'new Map()':'null'}};accelerationNumbers=scope;try{return run();}finally{accelerationNumbers=prior;if(accelerationNumberRows.length<64)accelerationNumberRows.push({...row});else accelerationNumberDrops++;}}
function nwGeoDyadic(n){const s=accelerationNumbers;if(!s)return nwAccelerationDyadicOriginal(n);s.row.calls++;if(s.cache?.has(n)){s.row.hits++;return s.cache.get(n);}const value=nwAccelerationDyadicOriginal(n);s.row.misses++;if(s.cache){if(s.cache.size<s.row.capacity){s.cache.set(n,value);s.row.maxSize=Math.max(s.row.maxSize,s.cache.size);}else s.row.overflow++;}return value;}
export function nwAccelerationExactNumber(n){return nwGeoDyadic(n);}
export function nwAccelerationRing(r,sign,m){return nwGeoCheckRing(r,sign,m);}
export function nwAccelerationNumberStats(reset=false){const result={rows:accelerationNumberRows.map(r=>({...r})),dropped:accelerationNumberDrops,active:accelerationNumbers!==null};if(reset){accelerationNumberRows=[];accelerationNumberDrops=0;}return result;}
`;
    if(rectangles){
     // Exact axis equalities plus the original edge/area tests prove a simple
     // four-edge rectangle. Every other ring uses the unchanged general law.
     const anchor=' for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){';assert.equal(source.split(anchor).length,2);
     source=source.replace(anchor,` m.spend();
 if(r.length===4){
  m.spend(8);
  if((r[0].y===r[1].y&&r[1].x===r[2].x&&r[2].y===r[3].y&&r[3].x===r[0].x)||
     (r[0].x===r[1].x&&r[1].y===r[2].y&&r[2].x===r[3].x&&r[3].y===r[0].y))return;
 }
`+anchor);
    }
    // Independent geometry calls also receive a fresh arithmetic scope.
    const a='return accelerationClock("full-geometry",args[1],()=>nwAccelerationOriginalnwValidateGeometry(...args));';assert.equal(source.split(a).length,2);source=source.replace(a,'return nwAccelerationNumbers("geometry",()=>'+a.slice(7,-1)+');');
    if(constants){
     const a='floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.edge)',b='floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.area)<<1075n';assert.equal(source.split(a).length,2);assert.equal(source.split(b).length,2);
     source=source.replace(a,'floor=nwAccelerationEdgeFloor').replace(b,'floor=nwAccelerationAreaFloor');
     source+='\nconst nwAccelerationEdgeFloor=nwAccelerationDyadicOriginal(NW_GEOMETRY_LIMITS.edge),nwAccelerationAreaFloor=nwAccelerationDyadicOriginal(NW_GEOMETRY_LIMITS.area)<<1075n;\n';
    }
   }
   if(name==='world-relationships.js'){
    if(localCopy){const start=source.indexOf('   const id=geometry.buildingId',source.indexOf('export function nwCreateResearchLocalRelationships(')),end=source.indexOf('   const road=es.get(connection.targetId);',start);assert(start>=0&&end>start);source=source.slice(0,start)+NW_TWO_K_COPY_RELATIONSHIPS_HEAD+'\n'+source.slice(end);const a='requiredBindings:baseline.requiredBindings,geometry,buildingVisits';assert.equal(source.split(a).length,2);source=source.replace(a,'requiredBindings:baseline.requiredBindings+Number(geometry.copy),geometry,buildingVisits');}
    source="import {accelerationClock} from './acceleration-clock.js';\nimport {nwAccelerationNumbers} from './world-geometry.js';\n"+source;
    if(ownedStructureSeal)source="import {nwOwnedStructureSeal,nwOwnedStructureKnown} from './world-structure.js';\n"+source;
    if(descriptorSeal){const start=source.indexOf('function nwSealImmutable('),end=source.indexOf('export function nwWithCanonicalSeal(',start);assert(start>=0&&end>start);source=source.slice(0,start)+NW_TWO_K_DESCRIPTOR_SEAL+'\n'+source.slice(end);}
    if(entranceFacts){
     assert(stableGeometryFacts);source="import {nwPureFact} from './world-facts.js';\nimport {nwTwoKPolygonsOrigin} from './world-geometry.js';\n"+source;
     const a='function nwLawBuildingEntranceClear(points,r,building,locator,worldPolygons,m){';assert.equal(source.split(a).length,2);source=source.replace(a,'function nwTwoKEntranceClearOriginal(points,r,building,locator,worldPolygons,m){');
     source+=`\nfunction nwLawBuildingEntranceClear(points,r,building,locator,worldPolygons,m){m.spend();const compute=()=>{nwTwoKEntranceClearOriginal(points,r,building,locator,worldPolygons,m);return true;};if(nwTwoKPolygonsOrigin(worldPolygons)!==building.geometry)return compute();return nwPureFact(m,'entrance-clear-v1',[points,building.geometry,building.payload],r+'|'+locator.kind+'|'+locator.key,compute); }\n`;
    }
    source=wrap(source,'nwLawBuildingEntranceClear',5,'entrance-clear');
    if(ownedStructureSeal){const a='function nwSealImmutable(root,m,freeze=false){';assert.equal(source.split(a).length,2);source=source.replace(a,a+'if(nwOwnedStructureSeal(root,m))return true;');}
    if(ownedStructureSeal){const a='nwValidateStructure(project,m);applyLaw.stats.reused++;';assert.equal(source.split(a).length,2);source=source.replace(a,'if(nwOwnedStructureKnown(project,m))m.spend();else nwValidateStructure(project,m);applyLaw.stats.reused++;');const b='export function nwCanonicalRelationshipGate(project,m){';assert.equal(source.split(b).length,2);source=source.replace(b,b+"const law=NW_RESEARCH_TRANSACTION_LAW.get(m);if(nwOwnedStructureKnown(project,m)&&law?.phase==='reuse'&&law.immutable&&law.project===project&&NW_RESEARCH_RELATIONSHIP_GRID.has(m)){m.spend();return;}");}
    source=wrap(source,'nwValidateRelationships',1,'full-law',true);source=wrap(source,'nwSealImmutable',1,'seal-authentication');source+='\nexport function nwTwoKSeal(value,m,freeze=false){return nwSealImmutable(value,m,freeze); }\n';source=wrap(source,'nwCreateResearchLocalRelationships',1,'preparation-relationship-district',true);
    const a='return accelerationClock("full-law",args[1],()=>nwAccelerationOriginalnwValidateRelationships(...args));';assert.equal(source.split(a).length,2);source=source.replace(a,'return nwAccelerationNumbers("relationships",()=>'+a.slice(7,-1)+');');
   }
   if(name==='world-coordinator.js'&&proofRouteBounds){const a="const candidateGrid=(label,run)=>gridEligible&&['direct','access'].includes(label)?nwWithResearchRelationshipGrid(m,run):run();";assert.equal(source.split(a).length,2);source=source.replace(a,"const candidateGrid=(label,run)=>gridEligible&&['direct','access'].includes(label)?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,run)):run();");}
   if(name==='world-coordinator.js'&&transformScopes){
    const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};
    replace("const m=nwCoordSearchMeter(root),attempts=[],strategies=", "const m=nwCoordSearchMeter(root),groupLaw=run=>nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,run)),attempts=[],strategies=");
    replace("()=>nwWithGeometryCandidate(root,m,build)","()=>nwWithGeometryCandidate(root,m,()=>groupLaw(build))");
    replace("()=>nwVerifyGroupDelta(base,proposal.project,intent,plan,proposal.effects,m,allowClearance)","()=>groupLaw(()=>nwVerifyGroupDelta(base,proposal.project,intent,plan,proposal.effects,m,allowClearance))");
    if(transformLaw){
     replace("nwWithResearchLocalCandidate } from './world-relationships.js'", "nwWithResearchLocalCandidate,nwWithResearchTransactionLaw } from './world-relationships.js'");
     const start=source.indexOf('export function nwChooseGroupCandidate('),before=source.slice(0,start);let group=source.slice(start);const edit=(a,b)=>{assert.equal(group.split(a).length,2);group=group.replace(a,b);};
     edit("m.spend();const {plan,proposal}=nwLedgerMeasure(m,'coordinator-candidate',()=>nwWithGeometryCandidate(root,m,()=>groupLaw(build)));", "return nwWithResearchTransactionLaw(m,()=>{m.spend();return nwLedgerMeasure(m,'coordinator-candidate',()=>nwWithGeometryCandidate(root,m,()=>groupLaw(build)));},({plan,proposal})=>{");
     edit('return {plan,proposal,attempts};\n  }catch(e){', 'return {plan,proposal,attempts};\n   },{captured:0,reused:0,fallbacks:0,immutableWork:0});\n  }catch(e){');source=before+group;
    }

   }
   if(name==='world-access-treasury.js'&&ownedStructureSeal){assert(source.includes('providerAttempts:8,retainedCandidates:8,searchWork:1400000,verificationReserve:600000'));source="import {nwOwnedStructureLease} from './world-structure.js';\n"+source;const a='let spent=0;\n return nwInheritFacts(root,Object.freeze({';assert.equal(source.split(a).length,2);source=source.replace(a,'const owned=nwOwnedStructureLease(root,limit);if(owned)return nwInheritFacts(root,owned);let spent=0;\n return nwInheritFacts(root,Object.freeze({');}
   if(name==='world-facts.js'&&entranceFacts){const a='for(const e of project.world.entities){charge(m);register(e.geometry,m);}';assert.equal(source.split(a).length,2);source=source.replace(a,"for(const e of project.world.entities){charge(m);register(e.geometry,m);if(e.kind==='building')register(e.payload,m);}");}
   if(name==='world-facts.js'&&expensiveFacts){const a="if(work<=8&&kind!=='world-polygons-v1')return value;";assert.equal(source.split(a).length,2);source=source.replace(a,"if(work<=8&&kind!=='world-polygons-v1'||kind==='corridor-contact-v1'&&work<=64)return value;");}
   if(name==='world-archive.js'&&orderedScribe){
    assert(batchedWriter);const importAnchor='NW_LIMITS,nwCreateStructureMeter,nwValidateStructure';assert.equal(source.split(importAnchor).length,2);source=source.replace(importAnchor,importAnchor+',nwIsNativeWorkMeter');
    const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};
    replace('for(const record of [...base.world.entities,...base.world.relations]){','for(const record of nwArchiveSort([...base.world.entities,...base.world.relations],r=>r.id,m)){');
    replace('NW_SCRIBE_FRAGMENTS.set(scribe,fragments);return scribe;','m.spend();nwOrderedFragmentMaps.add(fragments);NW_SCRIBE_FRAGMENTS.set(scribe,fragments);return scribe;');
    replace('const w=project.world;\n return {schemaVersion:12,world:{...w,allocation:', 'const w=project.world,ordered=nwOrderedRecords(w,m);\n return {schemaVersion:12,world:{...w,allocation:');
    replace('entities:nwArchiveSort(w.entities,x=>x.id,m),relations:nwArchiveSort(w.relations,x=>x.id,m),','entities:ordered?ordered.entities:nwArchiveSort(w.entities,x=>x.id,m),relations:ordered?ordered.relations:nwArchiveSort(w.relations,x=>x.id,m),');
    source+='\n'+NW_TWO_K_ORDERED_RECORDS;
   }
   if(name==='world-road-edit.js'&&infrastructureScopes){const a=source.indexOf('function nwRoadEditEq('),b=source.indexOf('export function nwNormalizeRoadEdit(',a);assert(a>=0&&b>a);source=source.slice(0,a)+NW_BREAKTHROUGH_EQUAL.replace('nwRotationEditEqual','nwRoadEditEq')+'\n'+source.slice(b);}
   if(name==='world-rotation-edit.js'&&transformEquality){const a=source.indexOf('function nwRotationEditEqual('),b=source.indexOf('function nwRotationAuthority(',a);assert(a>=0&&b>a);source=source.slice(0,a)+NW_BREAKTHROUGH_EQUAL+'\n'+source.slice(b);source+='\nexport function nwResearchTransformEqual(a,b,m){return nwRotationEditEqual(a,b,m); }\n';}
   if(name==='world-rotation-edit.js'&&rotationPreflight){
    const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};
    replace("import { nwValidateRelationships } from './world-relationships.js';", "import { nwValidateRelationships,nwValidateExclusiveAccessRoute } from './world-relationships.js';");
    replace('const evidence=nwValidateRelationships(project,m);', `if(strategy==='direct'&&context.selected.size===1&&context.endpoints.size===0&&context.entities.get(context.intent.targetIds[0])?.kind==='building'){
     const es=new Map();for(const e of staged.entities){m.spend();es.set(e.id,e);}
     for(const path of staged.entities){m.spend();if(path.kind!=='accessPath')continue;const bs=context.bindings.get(path.id)||[],cs=context.connections.get(path.id)||[];
      if(bs.length===1&&cs.length===1&&context.selected.has(bs[0].sourceId))nwValidateExclusiveAccessRoute(path,bs[0],cs[0],es,m);
     }
    }
    const evidence=nwValidateRelationships(project,m);`);
   }
   if(name==='world-access.js'&&routeProofInventory){
    const a='station=nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance);';assert.equal(source.split(a).length,3);source=source.replace(a,"station=clearance?nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance):nwWithResearchRouteInventory(m,c.es,'grid',()=>nwSingleMovementStation(c,c.es.get(plan.roadId),m,clearance));");
    const b='const road=c.es.get(plan.roadId),station=nwSingleMovementStation(c,road,m,clearance);';assert.equal(source.split(b).length,2);source=source.replace(b,"const road=c.es.get(plan.roadId),station=clearance?nwSingleMovementStation(c,road,m,clearance):nwWithResearchRouteInventory(m,c.es,'grid',()=>nwSingleMovementStation(c,road,m,clearance));");
   }
   if(name==='world-access.js'&&roadRepairInventory){
    const a=" const authority=nwCreateAuthority(w,m),entityChanges=new Map(),relationChanges=new Map(),effects=[];";
    assert.equal(source.split(a).length,2);source=source.replace(a," return nwWithResearchRouteInventory(m,es,'grid',()=>{\n"+a);
    const b=" return {entityChanges,relationChanges,effects:nwRepairSort(effects)};\n}";
    assert.equal(source.split(b).length,2);source=source.replace(b," return {entityChanges,relationChanges,effects:nwRepairSort(effects)};\n });\n}");
   }
   if(name==='world-authority.js'&&operationCensus){source="import {accelerationClock} from './acceleration-clock.js';\n"+source;source=wrap(source,'nwAuthIndex',1,'authority-index');}
   if(name==='world-archive.js'){source+='\nexport function nwTwoKWriter(value,m,cache=null,details=false){return nwArchiveWrite(value,m,cache,details); }\n';if(batchedWriter){const start=source.indexOf('function nwArchiveWrite('),end=source.indexOf('// Detached Royal Scribe experiment:',start);assert(start>=0&&end>start);source=source.slice(0,start)+NW_TWO_K_BATCHED_WRITER+'\n'+source.slice(end);}
    if(orderedScribe){assert(batchedWriter);const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};replace('const encoder=new TextEncoder(),parts=[];let size=','const encoder=new TextEncoder();let parts=[];let size=');replace('maxDepth=Math.max(maxDepth,depth);', 'maxDepth=Math.max(maxDepth,depth);'+NW_TWO_K_PREPARED_ARRAY_WRITE);}
    if(operationCensus){source=wrap(source,'nwArchiveWrite',1,'serialization-write');source=wrap(source,'nwArchiveCanonicalProject',1,'canonical-sort');}
    source="import {accelerationClock} from './acceleration-clock.js';\n"+source;source=wrap(source,'nwCreateResearchCanonicalScribe',1,'preparation-scribe',true);}
   if(name==='preview-host.js'){
    const replace=(a,b)=>{assert.equal(source.split(a).length,2,'Two Thousand host anchor changed');source=source.replace(a,b);};
    if(warmAcceptedFacts){assert(preparationFacts&&stableGeometryFacts&&!preparationGeometryOnly);replace('const base=accepted,light=editorQualifiedProfile&&scribeOnly;', 'const base=accepted,light=false;');}
    if(preparationFacts){
     replace('preparationBudget={base,m:nwCreateStructureMeter(),fullAttempted:false,ms:0}', 'preparationBudget={base,m:nwCreateStructureMeter(),fullAttempted:false,ms:0,facts:'+(warmAcceptedFacts?'facts':'nwCreateFactCache()')+'}');
     replace("{kind:light?'scribe':'district'}", "{kind:light?'scribe':'district',preparationFacts:preparationBudget.facts.stats()}");
    }
    if(sharedFrozenPreparation){source="import {nwTwoKBeginFrozen} from './acceleration-clock.js';\n"+source;replace('if(editorQualifiedProfile&&!light)preparationBudget.fullAttempted=true;', 'if(editorQualifiedProfile&&!light)preparationBudget.fullAttempted=true;let closeFrozen=()=>{};');replace('}finally{lastPreparationBase=base;', '}finally{closeFrozen();lastPreparationBase=base;');}
    if(preparationFacts||sharedFrozenPreparation)replace('try{\n    // Copy consumes', 'try{\n'+(sharedFrozenPreparation?'if(editorQualifiedProfile)closeFrozen=nwTwoKBeginFrozen(m);\n':'')+(preparationFacts?'if(editorQualifiedProfile){nwAttachFacts(m,preparationBudget.facts);preparationBudget.facts.registerWorld(base.document.project,m);}\n':'')+'    // Copy consumes');
    if(movementApplyFacts)replace('if(compactCopy){const applyFacts=nwCreateFactCache();','if(compactCopy||p.movementProof){const applyFacts=nwCreateFactCache();');
    if(ownedStructureSeal){
     replace('lastIndexReview=null;lastIndexApply=null;lastSealReview=null;lastSealApply=null;let success=false;', 'lastIndexReview=null;lastIndexApply=null;lastSealReview=null;lastSealApply=null;const closeReviewOwned=["coordinated","replication"].includes(kind)?nwBeginOwnedStructure(m):()=>{};let success=false;');
     replace('}finally{indexReview?.close();lastIndexReview=', '}finally{closeReviewOwned();indexReview?.close();lastIndexReview=');
    }
    if(ownedStructureSeal){source="import {nwBeginOwnedStructure,nwOwnedRetainAllocation} from './world-structure.js';\n"+source;replace('const m=editMeter(APPLY_WORK);let success=false;','const m=editMeter(APPLY_WORK);const closeOwned=p.movementProof||p.copyProof?nwBeginOwnedStructure(m):()=>{};let success=false;');replace('}finally{lastIndexApply=applyStats?', '}finally{closeOwned();lastIndexApply=applyStats?');}
    if(replayFacts)replace('const base=accepted,entry=from.at(-1),m=editMeter(APPLY_WORK);',"const base=accepted,entry=from.at(-1),m=editMeter(APPLY_WORK);const replayFacts=nwCreateFactCache();nwAttachFacts(m,replayFacts);");
    if(replayFacts)replace("  const {document,plan}=nwRequireIndependentVerification(()=>{\n  const expected=", "  const {document,plan}=nwRequireIndependentVerification(()=>{\n  replayFacts.registerWorld(entry.before,m);replayFacts.registerWorld(entry.after,m);\n  const expected=");
    if(proofRouteBounds){
     replace('return localReview?nwWithResearchLocalCandidate(m,localReview.reviewProof,localReview.reviewStats,checked):checked();', 'const routed=()=>movementProof||copyProof?nwWithResearchRouteBounds(m,checked):checked();return localReview?nwWithResearchLocalCandidate(m,localReview.reviewProof,localReview.reviewStats,routed):routed();');
     replace('const checked=()=>highwayProof||p.movementProof||p.copyProof?nwWithResearchRelationshipGrid(m,run):run();', 'const withGrid=()=>highwayProof||p.movementProof||p.copyProof?nwWithResearchRelationshipGrid(m,run):run();const checked=()=>p.movementProof||p.copyProof?nwWithResearchRouteBounds(m,withGrid):withGrid();');
    }
    if(ownedReplay){assert(ownedStructureSeal);replace('let success=false;const historyScopes=[];','const closeReplayOwned=nwBeginOwnedStructure(m);let success=false;const historyScopes=[];');replace('}finally{lastHistoryWork=nwHostFreeze(', '}finally{closeReplayOwned();lastHistoryWork=nwHostFreeze(');replace('return {...project,world:{...project.world,allocation}};','return nwOwnedRetainAllocation(project,allocation,m)??(project.world.allocation===allocation?project:{...project,world:{...project.world,allocation}});');}
    if(localSealReference)replace("const sealed=sealEligible?nwWithCanonicalSeal(nwHostFreeze(proposal.project)","const sealed=sealEligible&&!localReview?nwWithCanonicalSeal(nwHostFreeze(proposal.project)");
    if(localCopy){
     replace("const localReview=researchJurisdictionProof&&movementProof&&jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null;", "const localReview=researchJurisdictionProof&&(movementProof||copyProof)&&jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null;");
     replace("const construct=()=>(researchRelationshipGrid&&road&&intent.operation==='road-split'||reuseReviewLaw)?nwWithResearchRelationshipGrid(m,buildCandidate):buildCandidate();", "const buildCopyCandidate=()=>replication&&intent.mode==='copy'&&jurisdiction?.base===base&&jurisdiction.district?nwWithResearchLocalCandidate(m,jurisdiction.proof,jurisdiction.stats,buildCandidate):buildCandidate();const construct=()=>(researchRelationshipGrid&&road&&intent.operation==='road-split'||reuseReviewLaw)?nwWithResearchRelationshipGrid(m,buildCopyCandidate):buildCopyCandidate();");
    }


    if(broadStructure){assert(ownedStructureSeal);replace('const closeReviewOwned=["coordinated","replication"].includes(kind)?nwBeginOwnedStructure(m):()=>{};', 'const closeReviewOwned=nwBeginOwnedStructure(m);');replace('const closeOwned=p.movementProof||p.copyProof?nwBeginOwnedStructure(m):()=>{};', 'const closeOwned=nwBeginOwnedStructure(m);');}
    if(splitStructure){assert(ownedStructureSeal&&!broadStructure);replace('const closeReviewOwned=["coordinated","replication"].includes(kind)?nwBeginOwnedStructure(m):()=>{};', 'const closeReviewOwned=["coordinated","replication"].includes(kind)||kind==="road"&&Object.getOwnPropertyDescriptor(request??{},"operation")?.value==="road-split"?nwBeginOwnedStructure(m):()=>{};');replace('const closeOwned=p.movementProof||p.copyProof?nwBeginOwnedStructure(m):()=>{};', 'const closeOwned=p.movementProof||p.copyProof||p.road&&review.intent.operation==="road-split"?nwBeginOwnedStructure(m):()=>{};');}
    if(broadScribe||splitScribe){
     assert(orderedScribe&&warmAcceptedFacts&&sharedFrozenPreparation&&!(broadScribe&&splitScribe));
     replace('function prepareJurisdiction(scribeOnly=false){','function prepareJurisdiction(scribeOnly=false,broadOnly=false){');
     replace('const base=accepted,light=false;','const base=accepted,light=editorQualifiedProfile&&broadOnly;');
     replace('const needsPreparation=editorQualifiedProfile&&','const broadWriter=editorQualifiedProfile&&'+(broadScribe?'!coordinated&&!replication':"road&&intent.operation==='road-split'")+';\n  const needsPreparation=editorQualifiedProfile&&(broadWriter||');
     replace("road&&intent.operation==='road-split'||needsDistrict);", "road&&intent.operation==='road-split'||needsDistrict));");
     replace("prepareJurisdiction(replication&&intent.mode==='copy');", "prepareJurisdiction(replication&&intent.mode==='copy',broadWriter);");
     replace('const reviewScribe=localReview?.scribe??(reuseReviewLaw&&jurisdiction?.base===base?jurisdiction.scribe:null);','const reviewScribe=localReview?.scribe??((reuseReviewLaw||broadWriter)&&jurisdiction?.base===base?jurisdiction.scribe:null);');
     if(broadScribe)replace("const applyScribe=researchJurisdictionScribe&&(p.movementProof||editorQualifiedProfile&&(p.copyProof||p.road&&review.intent.operation==='road-split'))", 'const applyScribe=researchJurisdictionScribe&&(p.movementProof||editorQualifiedProfile)');
    }


    if(transformScopes){
     assert(ownedStructureSeal&&splitScribe&&!broadStructure&&!broadScribe);
     replace('const closeReviewOwned=', 'const transformScopedReview=["group","rotation","scale","vertex"].includes(kind);const closeReviewOwned=transformScopedReview?nwBeginOwnedStructure(m):');
     replace('const closeOwned=', 'const transformScopedApply=!!(p.group||p.rotation||p.scale||p.vertex);const closeOwned=transformScopedApply?nwBeginOwnedStructure(m):');
     replace('nwHostQualifiedScope(project,kind,intent,allowGroupClearance,m)||', 'transformScopedReview||nwHostQualifiedScope(project,kind,intent,allowGroupClearance,m)||');
     replace('const construct=()=>(researchRelationshipGrid', 'const construct=()=>transformScopedReview?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,buildCopyCandidate)):(researchRelationshipGrid');
     replace('const proofEligible=!!localityBase||', 'const proofEligible=transformScopedReview||!!localityBase||');
     replace('const checked=()=>highwayProof||movementProof||copyProof?', 'const checked=()=>transformScopedReview?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,proof)):highwayProof||movementProof||copyProof?');
     replace("const broadWriter=editorQualifiedProfile&&road&&intent.operation==='road-split';", "const broadWriter=editorQualifiedProfile&&(transformScopedReview||road&&intent.operation==='road-split');");
     replace("const applyScribe=researchJurisdictionScribe&&(p.movementProof||editorQualifiedProfile&&(p.copyProof||p.road&&review.intent.operation==='road-split'))", "const applyScribe=researchJurisdictionScribe&&(transformScopedApply||p.movementProof||editorQualifiedProfile&&(p.copyProof||p.road&&review.intent.operation==='road-split'))");
     replace('p.indexEligible&&(p.gridSeal||', 'p.indexEligible&&(transformScopedApply||p.gridSeal||');
     replace('const withGrid=()=>highwayProof||p.movementProof||p.copyProof?', 'const withGrid=()=>transformScopedApply||highwayProof||p.movementProof||p.copyProof?');
     replace('const checked=()=>p.movementProof||p.copyProof?', 'const checked=()=>transformScopedApply||p.movementProof||p.copyProof?');
     replace('if(compactCopy||p.movementProof){', 'if(compactCopy||p.movementProof||transformScopedApply){');
     if(transformLaw){
      replace('const reuseReviewLaw=editorQualifiedProfile&&(', 'const reuseReviewLaw=editorQualifiedProfile&&(transformScopedReview||');
      replace('const gridSeal=researchGridSeal&&(highwayProof||', 'const gridSeal=researchGridSeal&&(transformScopedReview||highwayProof||');
      replace("const reuseApplyLaw=researchApplyProofReuse&&(p.movementProof||editorQualifiedProfile&&", "const reuseApplyLaw=researchApplyProofReuse&&(transformScopedApply||p.movementProof||editorQualifiedProfile&&");
     }

    }

    if(infrastructureScopes){
     replace('pending={base,review,bytes,', 'pending={base,review,bytes,infrastructureMove:infrastructureMove,');
     // Reuse B's invocation-local machinery; each independent proof still
     // opens fresh indexes/facts and validates the complete native graph.
     replace('const transformScopedReview=["group","rotation","scale","vertex"].includes(kind);', 'const infrastructureMove=kind==="move"&&project.world.entities.some(e=>{m.spend();return e.id===Object.getOwnPropertyDescriptor(request??{},"targetId")?.value&&["region","settlement"].includes(e.kind);});const transformScopedReview=infrastructureMove||["group","rotation","scale","vertex","road","land"].includes(kind);');
     replace('const transformScopedApply=!!(p.group||p.rotation||p.scale||p.vertex);', 'const transformScopedApply=!!(p.group||p.rotation||p.scale||p.vertex||p.road||p.land||p.infrastructureMove);');
     if(structuralShapes){
      replace('nwBeginOwnedStructure,nwOwnedRetainAllocation', 'nwBeginOwnedStructure,nwBeginInfrastructureStructure,nwOwnedRetainAllocation');
      replace('const closeReviewOwned=transformScopedReview?', 'const closeReviewOwned=infrastructureMove||["road","land"].includes(kind)?nwBeginInfrastructureStructure(m):transformScopedReview?');
      replace('const closeOwned=transformScopedApply?', 'const closeOwned=p.road||p.land||p.infrastructureMove?nwBeginInfrastructureStructure(m):transformScopedApply?');
     }
     if(routeProofInventory){
      replace('const closeReviewOwned=infrastructureMove||','const closeReviewOwned=kind==="coordinated"?nwBeginInfrastructureStructure(m):infrastructureMove||');
      replace('const closeOwned=p.road||','const closeOwned=p.movementProof?nwBeginInfrastructureStructure(m):p.road||');
     }

    }

   }
   if(sharedFrozenPreparation&&['world-geometry.js','world-archive.js'].includes(name)){const anchor='const seen=new Set(),todo=[base];';assert.equal(source.split(anchor).length,2);source=source.replace(anchor,'const seen=nwPreparationFrozenSeen(m),todo=[base];');source="import {nwPreparationFrozenSeen} from './acceleration-clock.js';\n"+source;}
   if(name==='world-structure.js'){
    source="import {accelerationClock} from './acceleration-clock.js';\n"+source;source=wrap(source,'nwValidateStructure',1,'structure',true);
    if(ownedStructureSeal){const a=' return v;\n}';assert.equal(source.split(a).length,3);source=source.replaceAll(a,' return nwOwnedStructureFreeze(v,m);\n}');const b='return accelerationClock("structure",args[1],()=>nwAccelerationOriginalnwValidateStructure(...args));';assert.equal(source.split(b).length,2);source=source.replace(b,'return nwOwnedStructureCapture(args[0],args[1],()=>accelerationClock("structure",args[1],()=>nwAccelerationOriginalnwValidateStructure(...args)));');source+='\n'+NW_TWO_K_OWNED_STRUCTURE;
     if(recordStructureAliases){const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};replace('active:null,proofs:new WeakMap(),capture:true','active:null,proofs:new WeakMap(),rosters:new WeakMap(),capture:true');replace('const prior=scope.proofs.get(project);','const prior=scope.proofs.get(project)??nwOwnedAliasProject(project,m,scope);');replace('scope.proofs.set(project,result);return result;','scope.proofs.set(project,result);m.spend();scope.rosters.set(project.world.entities,project);return result;');replace('scope.proofs.set(next,proof);return next;','scope.proofs.set(next,proof);m.spend();scope.rosters.set(next.world.entities,next);return next;');source+='\n'+NW_TWO_K_STRUCTURAL_ALIAS;}
     if(structuralShapes){
      const replace=(a,b)=>{assert.equal(source.split(a).length,2);source=source.replace(a,b);};
      replace('function nwGeometry(g,kind,m){', 'function nwOwnedOriginalGeometry(g,kind,m){');
      replace('function nwPayload(p,kind,allocation,m){','function nwOwnedOriginalPayload(p,kind,allocation,m){');
      replace('function nwRelation(r,allocation,m){','function nwOwnedOriginalRelation(r,allocation,m){');
      source+='\n'+NW_BREAKTHROUGH_STRUCTURAL_SHAPES;
     }


    }
   }
   if(html!==null&&source!==original){const before=strip(original),after=strip(source);assert.equal(html.split(before).length,2,'Private bundle source changed: '+name);html=html.replace(before,()=>after);}
   await writeFile(join(directory,name),source);if(captureSource)await captureSource(name,source);
  }
  await writeFile(join(directory,'acceleration-clock.js'),`let active=null,last=null;
export function readAccelerationObservation(){return last;}
const frozenScopes=new WeakMap();
export function nwTwoKBeginFrozen(m){if(frozenScopes.has(m))throw Error('Nested immutable-property scope');m.spend(2);frozenScopes.set(m,new WeakSet());return ()=>frozenScopes.delete(m);}
export function nwPreparationFrozenSeen(m){m.spend();return frozenScopes.get(m)??new Set();}
export function nwPreparationFrozenActive(m){return frozenScopes.has(m);}
export function accelerationClock(kind,m,run){if(!active)return run();const state=active,parent=state.stack.at(-1),frame={kind,childMs:0,childWork:0},root=state.stack[0]?.kind??kind,depth=state.stack.length,start=performance.now(),before=m?.snapshot().spent;state.stack.push(frame);let success=false;try{state.fault?.(kind,m);const value=run();success=true;return value;}finally{const elapsedMs=performance.now()-start,work=m?m.snapshot().spent-before:null;state.stack.pop();if(parent){parent.childMs+=elapsedMs;parent.childWork+=work??0;}const key=JSON.stringify([root,parent?.kind??null,kind,depth]);let row=state.rows.get(key);if(!row){if(state.rows.size>=512)throw Error('Private law clock category cap');row={root,parent:parent?.kind??null,kind,depth,calls:0,failed:0,elapsedMs:0,selfElapsedMs:0,work:work===null?null:0,selfWork:work===null?null:0};state.rows.set(key,row);}row.calls++;row.failed+=success?0:1;row.elapsedMs+=elapsedMs;row.selfElapsedMs+=Math.max(0,elapsedMs-frame.childMs);if(work!==null){row.work+=work;row.selfWork+=work-frame.childWork;}}}
export function observeAcceleration(run,{fault=null}={}){if(active)throw Error('Nested law observation');if(fault!==null&&typeof fault!=='function')throw Error('Invalid law fault hook');const state={stack:[],rows:new Map(),fault};last=null;active=state;try{const value=run();return {value,rows:[...state.rows.values()]};}finally{last={rows:[...state.rows.values()]};active=null;}}
`);
  if(captureSource)await captureSource('acceleration-clock.js',await readFile(join(directory,'acceleration-clock.js'),'utf8'));
  if(html!==null){const clock=strip(await readFile(join(directory,'acceleration-clock.js'),'utf8')).replace(/\bactive\b/g,'nwAccelerationClockActive').replace(/\blast\b/g,'nwAccelerationClockLast').replace(/\bfrozenScopes\b/g,'nwAccelerationFrozenScopes'),anchor="(function(){\n'use strict';\n";assert.equal(html.split(anchor).length,2);html=html.replace(anchor,()=>anchor+clock+'\n');}
  const transformEqual=transformEquality?(await import(pathToFileURL(join(directory,'world-rotation-edit.js')).href)).nwResearchTransformEqual:null;
  const at=name=>import(pathToFileURL(join(directory,name)).href),[host,geometry,structure,diagnostic,relationships,clock,archive,replication,view,factModule]=await Promise.all([at('preview-host.js'),at('world-geometry.js'),at('world-structure.js'),at('world-diagnostic.js'),at('world-relationships.js'),at('acceleration-clock.js'),at('world-archive.js'),at('world-replication.js'),at('preview-renderer.js'),at('world-facts.js')]);
  const admission=(m,mode,run)=>{assert(['scan','grid'].includes(mode));if(mode==='scan')return run();const token=geometry.nwCreateGeometryIndexContext(),scope=geometry.nwOpenGeometryReview(m,token);try{return relationships.nwWithResearchRelationshipGrid(m,run);}finally{scope.close();geometry.nwResetGeometryIndexContext(token);}};
  return {grid:tieredGrid?{build:geometry.nwBuildObstructionGrid,query:geometry.nwQueryObstructionGrid,retain:geometry.nwAccelerationGridBuild}:null,transformEqual,create:host.nwCreateEditorHost,meter:structure.nwCreateStructureMeter,diagnostic:diagnostic.nwGetDiagnostic,geometry:geometry.nwValidateGeometry,relationships:relationships.nwValidateRelationships,dyadic:geometry.nwAccelerationExactNumber,ring:geometry.nwAccelerationRing,withNumbers:geometry.nwAccelerationNumbers,numberStats:geometry.nwAccelerationNumberStats,observe:clock.observeAcceleration,observations:clock.readAccelerationObservation,frozenActive:clock.nwPreparationFrozenActive,beginFrozen:clock.nwTwoKBeginFrozen,createScribe:archive.nwCreateResearchCanonicalScribe,withScribe:archive.nwWithResearchCanonicalScribe,canonicalAdmission:(project,m=structure.nwCreateStructureMeter())=>admission(m,'grid',()=>archive.nwCanonicalWorldBytes(project,m)),createFacts:factModule.nwCreateFactCache,attachFacts:factModule.nwAttachFacts,owned:ownedStructureSeal?{begin:structure.nwBeginOwnedStructure,known:structure.nwOwnedStructureKnown,seal:structure.nwOwnedStructureSeal,active:structure.nwOwnedStructureActive,lease:structure.nwOwnedStructureLease,retain:structure.nwOwnedRetainAllocation,...(structuralShapes?{beginInfrastructure:structure.nwBeginInfrastructureStructure}: {})}:null,createDistrict:relationships.nwCreateResearchLocalRelationships,chooseReplica:(base,request,m=structure.nwCreateStructureMeter())=>admission(m,'grid',()=>relationships.nwWithResearchRouteBounds(m,()=>replication.nwChooseReplication(base,request,m,null,'grid'))),validateAdmission:(project,m=structure.nwCreateStructureMeter())=>admission(m,'grid',()=>relationships.nwValidateRelationships(project,m)),verifyReplica:(base,after,request,plan,effects,m=structure.nwCreateStructureMeter())=>admission(m,'grid',()=>replication.nwVerifyReplicationDelta(base,after,request,plan,effects,m,null,'grid')),render:view.nwRenderPlan,writer:archive.nwTwoKWriter,seal:relationships.nwTwoKSeal,structure:structure.nwValidateStructure,html,limits:structure.NW_LIMITS,decode:archive.nwDecodeNativeDocument,encodeAdmission:(doc,m=structure.nwCreateStructureMeter(),mode='scan')=>admission(m,mode,()=>archive.nwEncodeNativeDocument(doc,m)),decodeAdmission:(bytes,m=structure.nwCreateStructureMeter(),mode='scan')=>admission(m,mode,()=>archive.nwDecodeNativeDocument(bytes,m)),options:{numbers,constants,capacity,rectangles,historicalCapacity,preparationFacts,movementApplyFacts,stableGeometryFacts,batchedWriter,sharedFrozenPreparation,preparationGeometryOnly,warmAcceptedFacts,descriptorSeal,replayFacts,localCopy,entranceFacts,localSealReference,expensiveFacts,combinedShapeFacts,ownedStructureSeal,proofRouteBounds,adjacentSegments,ownedReplay,recordStructureAliases,orderedScribe,broadStructure,broadScribe,splitStructure,splitScribe,transformScopes,transformLaw,transformEquality,rotationPreflight,infrastructureScopes,structuralShapes,routeProofInventory,tieredGrid,roadRepairInventory,operationCensus}};
 }finally{await rm(directory,{recursive:true,force:true});}
}


export async function measureAccelerationLaw({samples=3,tiles=128,kinds=['copy','access']}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);assert([1,128].includes(tiles));assert(Array.isArray(kinds)&&kinds.length>0&&new Set(kinds).size===kinds.length&&kinds.every(k=>['copy','access','direct','mixed'].includes(k)));
 const reference=await accelerationLawFactory(),numbers=await accelerationLawFactory({numbers:true}),constants=await accelerationLawFactory({constants:true}),combined=await accelerationLawFactory({numbers:true,constants:true});
 const variants={qualified:{create:nwCreateEditorHost},reference,numbers,constants,combined},layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),cases=[];
  for(const kind of kinds){
   const pairs=[];
   for(let sample=0;sample<samples;sample++){
    const order=Object.keys(variants);if(sample%2)order.reverse();const pair={sample,order},products={};
    for(const mode of order){
     const runtime=variants[mode];let entropy=180000;const h=runtime.create({entropy:()=>String(++entropy).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);
     if(kind==='mixed'){const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));}
     const base=h.view(),history=h.history(),q=kind==='copy'?input.requests.copy:kind==='access'?input.requests.move:{...input.requests.move,dx:0,dy:1},times={},numberPhases={};
     const preview=()=>kind==='copy'?h.previewReplication(q):h.previewCoordinated(q);
     const clock=(stage,run)=>{runtime.numberStats?.(true);const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;if(runtime.numberStats)numberPhases[stage]=runtime.numberStats();}};
     let r=clock('firstReview',preview);h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),history);r=clock('repeatReview',preview);
     const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
     const undone=clock('undo',()=>h.undo()),undoWork=h.historyWork();assert.deepEqual(undone.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
     assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
     products[mode]={bytes:canonical(h.view().document.project),effects:r.effects,work,undoWork,redoWork,history:h.history()};pair[mode]={times,work,undoWork,redoWork,history:h.history(),numberPhases};
    }
    for(const mode of order)assert.deepEqual(products[mode],products.qualified,'Law contender changed exact output,work,effects or history: '+kind+'/'+mode);pair.exactParity=true;pairs.push(pair);
   }
   // A separate observed copy does not contaminate matched quiet timings.
   const profiles={};
   for(const mode of ['reference','combined']){
    const runtime=variants[mode];let entropy=190000;const h=runtime.create({entropy:()=>String(++entropy).padStart(32,'0')});h.open(input.bytes);
    if(kind==='mixed'){const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));}
    const q=kind==='copy'?input.requests.copy:kind==='access'?input.requests.move:{...input.requests.move,dx:0,dy:1},r=kind==='copy'?h.previewReplication(q):h.previewCoordinated(q);
    runtime.numberStats(true);const observed=runtime.observe(()=>h.applyMove(r,r.effects.map(e=>e.id)));
    const rows=observed.rows;assert(rows.length<512&&rows.every(r=>r.failed===0&&r.selfElapsedMs>=0&&(r.selfWork===null||r.selfWork>=0)));
    const root=rows.filter(r=>r.depth===0);assert(Math.abs(root.reduce((n,r)=>n+r.elapsedMs,0)-rows.reduce((n,r)=>n+r.selfElapsedMs,0))<.001);assert.equal(root.reduce((n,r)=>n+(r.work??0),0),rows.reduce((n,r)=>n+(r.selfWork??0),0));
    profiles[mode]={rows,numbers:runtime.numberStats()};
   }
   cases.push({kind,pairs,profiles,timing:Object.fromEntries(Object.keys(variants).map(mode=>[mode,Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p[mode].times[stage]))]))]))});
  }
  layouts.push({columns,initialBuildings:tiles*8,cases});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,environment:{node:process.version,platform:process.platform,arch:process.arch},samples,limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},scope:'Detached numeric arithmetic contenders;complete native module graphs;unchanged qualified host is exact oracle',caveats:['No validation result,shape or world proof is memoized.','Number cache belongs to one validation invocation;capacity exhaustion computes normally.','All original metered charges remain,including exact predicate surcharges.','Temporary numeric storage is bounded per scope;process heap is not measured.','Reference private clocks add wrapper cost even when disabled;compare contenders against both private reference and actual qualified host.','Observed profiles include clocks and must not be substituted for quiet timings.','Small local cohorts do not establish browser gains or stable tails.'],layouts};
}

// Independent two-way confirmation after selecting the numeric-only contender.
export async function confirmAccelerationNumbers({samples=4,tiles=128,warmup=true}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=5);assert([1,128].includes(tiles));assert.equal(typeof warmup,'boolean');
 const contender=await accelerationLawFactory({numbers:true}),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),cases=[];
  for(const kind of ['copy','access']){
   const q=kind==='copy'?input.requests.copy:input.requests.move,preview=h=>kind==='copy'?h.previewReplication(q):h.previewCoordinated(q),factories={qualified:nwCreateEditorHost,numbers:contender.create};
   if(warmup)for(const create of Object.values(factories)){let n=210000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const r=preview(h);h.applyMove(r,r.effects.map(e=>e.id));h.undo();h.redo();}
   const pairs=[];
   for(let sample=0;sample<samples;sample++){
    const pair={sample,order:sample%2?['numbers','qualified']:['qualified','numbers']},products={};
    for(const mode of pair.order){
     let n=220000;const h=factories[mode]({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const base=h.view(),history=h.history(),times={};
     const clock=(name,run)=>{const start=performance.now();try{return run();}finally{times[name]=performance.now()-start;}};
     let r=clock('firstReview',()=>preview(h));h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),history);r=clock('repeatReview',()=>preview(h));
     const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
     const undone=clock('undo',()=>h.undo()),undoWork=h.historyWork();assert.deepEqual(undone.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
     assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
     pair[mode]={times,work,undoWork,redoWork,history:h.history()};products[mode]={bytes:canonical(h.view().document.project),effects:r.effects,work,undoWork,redoWork,history:h.history()};
    }
    assert.deepEqual(products.numbers,products.qualified);pair.exactParity=true;pairs.push(pair);
   }
   cases.push({kind,pairs,timing:Object.fromEntries(['qualified','numbers'].map(mode=>[mode,Object.fromEntries(['firstReview','repeatReview','apply','undo','redo'].map(stage=>[stage,distribution(pairs.map(p=>p[mode].times[stage]))]))]))});
  }
  layouts.push({columns,initialBuildings:tiles*8,cases});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,environment:{node:process.version,platform:process.platform,arch:process.arch},samples,warmup,limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},caveats:['Separate sequential confirmation;no concurrent test workload.','One unmeasured full sequence per mode/layout/workload warms process code when enabled.','Every measured first Review still uses a fresh imported host/world.','All native charged work is identical;no work-unit saving is claimed.','No browser latency,statistical significance,stable-tail or production activation claim.'],layouts};
}

// Batch C: private engine sequences; no mounted app mode or public API hook.
function accelerationSequence(create,input,kind,{diagnostic=null}={}){
 let n=240000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'}),times={};
 let stage=null,priorView=null,priorHistory=null;
 const clock=(key,run)=>{stage=key;priorView=h.view();priorHistory=h.history();const start=performance.now();try{return run();}finally{times[key]=performance.now()-start;}};
 try{
 clock('open',()=>h.open(input.bytes));const base=h.view(),history=h.history();
 const preview=()=>kind==='copy'?h.previewReplication(input.requests.copy):h.previewCoordinated(kind==='access'?input.requests.move:{...input.requests.move,dx:0,dy:1});
 let r=clock('firstReview',preview);assert.equal(h.view(),base);h.cancelMove();assert.deepEqual(h.history(),history);r=clock('repeatReview',preview);
 const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();assert(work.review.success&&work.apply.success);
 const undone=clock('undo',()=>h.undo()),undoWork=h.historyWork();assert.deepEqual(undone.document.project,{...base.document.project,world:{...base.document.project.world,allocation:accepted.document.project.world.allocation}});
 assert.deepEqual(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
 return {times,product:{project:h.view().document.project,effects:r.effects,history:h.history()},work,undoWork,redoWork};
 }catch(error){if(!diagnostic)throw error;const refusal=diagnostic(error);assert(refusal,'Unexpected capacity harness defect');assert.equal(h.view(),priorView);assert.deepEqual(h.history(),priorHistory);return {times,refusal,stage,work:h.attemptWork(),replayWork:h.historyWork(),atomic:true};}
}
export async function measureAccelerationRectangles({samples=3,tiles=128}={}){
 assert(Number.isInteger(samples)&&samples>=1&&samples<=4);assert([1,128].includes(tiles));
 const numeric=await accelerationLawFactory({numbers:true}),rectangle=await accelerationLawFactory({numbers:true,rectangles:true}),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),cases=[];
  for(const kind of ['copy','access','direct']){
   for(const create of [numeric.create,rectangle.create])accelerationSequence(create,input,kind);
   const pairs=[];
   for(let sample=0;sample<samples;sample++){
    const pair={sample,order:sample%2?['rectangle','numeric']:['numeric','rectangle']},results={};
    for(const mode of pair.order)results[mode]=accelerationSequence(mode==='numeric'?numeric.create:rectangle.create,input,kind);
    assert.deepEqual(results.rectangle.product,results.numeric.product);
    for(const stage of ['review','apply']){assert.equal(results.rectangle.work[stage].limit,results.numeric.work[stage].limit);assert(results.rectangle.work[stage].spent<=results.numeric.work[stage].spent);}
    for(const key of ['undoWork','redoWork']){assert(results.rectangle[key].success);assert.equal(results.rectangle[key].limit,results.numeric[key].limit);assert(results.rectangle[key].spent<=results.numeric[key].spent);}
    for(const [mode,{product,...row}]of Object.entries(results))pair[mode]=row;
    pair.exactOutputParity=true;pairs.push(pair);
   }
   cases.push({kind,pairs});
  }
  layouts.push({columns,initialBuildings:tiles*8,cases});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,samples,scope:'Detached axis-aligned four-vertex ring topology proof after unchanged exact edge/area tests;numeric-only paired control;general ring law fallback',caveats:['Work reductions arise from proven rectangle topology rather than removing meter charges from executed predicates.','No product activation,browser gain or universal capacity claim.'],layouts};
}
export async function auditAccelerationCapacity({interactions=false}={}){
 assert.equal(typeof interactions,'boolean');
 const reference=await accelerationLawFactory({historicalCapacity:true}),numeric=await accelerationLawFactory({numbers:true,historicalCapacity:true}),rows=[];
 for(const columns of [1,4])for(const buildings of [1024,1152,1160,1536,2048]){
  const input=buildUnitedCityDocument(buildings/8,{columns,capacityAudit:true}),row={columns,buildings,counts:input.counts,modes:{}};
  for(const [mode,runtime]of Object.entries({reference,numeric})){
   const meter=runtime.meter(),start=performance.now();let error;
   try{runtime.structure(input.document.project,meter);}catch(e){error=e;}
   row.modes[mode]={elapsedMs:performance.now()-start,spent:meter.snapshot().spent,diagnostic:error?runtime.diagnostic(error):null};
   assert(!error||runtime.diagnostic(error));
  }
  assert.deepEqual(row.modes.numeric.diagnostic,row.modes.reference.diagnostic);assert.equal(row.modes.numeric.spent,row.modes.reference.spent);
  assert.equal(row.modes.reference.diagnostic===null,input.counts.entities<=4608);
  if(!row.modes.reference.diagnostic){const m=nwCreateStructureMeter(),start=performance.now();let error,bytes;try{bytes=encodeUnitedAdmission(input.document,m,'grid');}catch(e){error=e;}
   row.archiveAdmission={elapsedMs:performance.now()-start,spent:m.snapshot().spent,diagnostic:error?referenceDiagnostic(error):null};
   if(bytes&&interactions){row.interactions=[];for(const kind of ['copy','access','direct']){const products={},modes={};for(const [mode,runtime]of Object.entries({reference:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},numeric})){const result=accelerationSequence(runtime.create,{...input,bytes},kind,{diagnostic:runtime.diagnostic});const {times,...product}=result;products[mode]=product;const {product:city,...evidence}=result;modes[mode]={...evidence,...(city?{finalSha256:createHash('sha256').update(JSON.stringify(city)).digest('hex')}:{} )};}assert.deepEqual(products.numeric,products.reference);row.interactions.push({kind,modes,exactParity:true});}}
  }
  rows.push(row);
 }
 return {version:1,source:process.env.GITHUB_SHA??null,entityLimit:4608,relationLimit:8192,formula:'entities = 4 * buildings - 1 for this connected fixture',rows,conclusion:'1536 and2048 are structurally refused before geometry;cannot qualify full interaction with unchanged entity limit. This is a fixture-specific capacity boundary,not a universal building maximum.'};
}
function referenceDiagnostic(error){
 // Original native error exposes the same immutable diagnostic payload.
 const d=nwGetDiagnostic(error);assert(d);return d;
}
export async function accelerationBrowserHtml(original,{numbers=false,rectangles=false}={}){
 assert.equal(typeof original,'string');assert.equal(typeof numbers,'boolean');assert.equal(typeof rectangles,'boolean');assert(!rectangles||numbers);
 const html=numbers?(await accelerationLawFactory({numbers:true,rectangles,browserHtml:original})).html:original;
 const anchor='\nnwMountPreview();\n})();';assert.equal(html.split(anchor).length,2);
 return html.replace(anchor,()=> '\nglobalThis.__nwAccelerationHost=nwCreateEditorHost;'+anchor);
}
export async function qualifyAccelerationBrowser(browser,engine,dir,{samples=2,tiles=128,campaign='c'}={}){
 assert(['c','d'].includes(campaign));assert(['chromium','firefox'].includes(engine));assert(Number.isInteger(samples)&&samples>=1&&samples<=3);assert([1,128].includes(tiles));
 const original=await readFile(new URL('mappo-new-world.html',dir),'utf8'),scripts=[];
 const variants=campaign==='d'?['qualified','numeric','rectangle']:['qualified','numeric'];
 for(const mode of variants){
  const html=await accelerationBrowserHtml(original,{numbers:mode!=='qualified',rectangles:mode==='rectangle'});let script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
  const anchor='\nglobalThis.__nwAccelerationHost=nwCreateEditorHost;\nnwMountPreview();\n})();';assert.equal(script.split(anchor).length,2);
  scripts.push(script.replace(anchor,()=> '\nglobalThis.__nwAcceleration'+(mode==='qualified'?'Qualified':mode==='numeric'?'Numeric':'Rectangle')+'=nwCreateEditorHost;\n})();'));
 }
 const filename='acceleration-engines.html';await writeFile(new URL(filename,dir),'<!doctype html><meta charset="utf-8"><title>Detached Acceleration engines</title><script>'+scripts.join('\n')+'</script>');
 const rows=[];
 for(const columns of tiles===1?[1]:[1,4])for(const kind of ['copy','access']){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),page=await browser.newPage({offline:true}),errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  try{
   await page.goto(new URL(filename,dir).href);
   const result=await page.evaluate(({archive,requests,kind,samples,variants})=>{
    const bytes=new TextEncoder().encode(archive),rows=[],factories={qualified:globalThis.__nwAccelerationQualified,numeric:globalThis.__nwAccelerationNumeric,rectangle:globalThis.__nwAccelerationRectangle};
    const equal=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Acceleration browser exact lifecycle mismatch');};
    for(let sample=0;sample<samples;sample++){
     const row={sample,order:sample%2?[...variants].reverse():variants,modes:{}},products={},outputs={};
     for(const mode of row.order){
      let n=240000;const h=factories[mode]({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'}),times={};
      const clock=(key,run)=>{const start=performance.now();try{return run();}finally{times[key]=performance.now()-start;}};
      clock('open',()=>h.open(bytes));const base=h.view(),history=h.history(),preview=()=>kind==='copy'?h.previewReplication(requests.copy):h.previewCoordinated(requests.move);
      let r=clock('firstReview',preview);equal(h.view(),base);h.cancelMove();equal(h.history(),history);r=clock('repeatReview',preview);
      const accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();
      const undo=clock('undo',()=>h.undo()),undoWork=h.historyWork(),expected=structuredClone(base.document.project);expected.world.allocation=accepted.document.project.world.allocation;equal(undo.document.project,expected);
      equal(clock('redo',()=>h.redo()).document.project,accepted.document.project);const redoWork=h.historyWork();
      if(!work.review.success||!work.apply.success||!undoWork.success||!redoWork.success||work.review.limit!==2000000||work.apply.limit!==4000000)throw Error('Acceleration browser work contract mismatch');
      outputs[mode]=JSON.stringify({project:h.view().document.project,effects:r.effects,history:h.history()});products[mode]=JSON.stringify({output:outputs[mode],work,undoWork,redoWork});row.modes[mode]={times,work,undoWork,redoWork};
     }
     if(products.numeric!==products.qualified)throw Error('Acceleration browser contender changed exact results or charged work');if(variants.includes('rectangle')){if(outputs.rectangle!==outputs.qualified)throw Error('Rectangle browser output mismatch');for(const phase of ['review','apply']){const a=row.modes.numeric.work[phase],b=row.modes.rectangle.work[phase];if(b.limit!==a.limit||b.spent>a.spent)throw Error('Rectangle browser work regression');}for(const phase of ['undoWork','redoWork']){const a=row.modes.numeric[phase],b=row.modes.rectangle[phase];if(b.limit!==a.limit||b.spent>a.spent)throw Error('Rectangle browser replay work regression');}row.rectangleOutputParity=true;}row.exactParity=true;rows.push(row);
    }
    // Complete snapshots stay in this browser process. Only scalar receipts
    // and elapsed measurements cross the automation protocol.
    return rows;
   },{archive:new TextDecoder().decode(input.bytes),requests:input.requests,kind,samples,variants});
   for(const row of result)rows.push({engine,columns,kind,buildings:tiles*8,...row});assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  }finally{await page.close();}
 }
 assert.equal(rows.length,(tiles===1?1:2)*2*samples);assert(rows.every(row=>row.exactParity));
 await writeFile(new URL('acceleration-browser-'+engine+(campaign==='d'?'-d':'')+'.json',dir),JSON.stringify({version:1,campaign,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),artifactSha256:createHash('sha256').update(original).digest('hex'),scope:'Private compiled engines;offline file;exact snapshots compared inside browser;scalar-only results;one archive transfer per cell;engine latency,not mounted UI/FPS;two samples do not establish stable tails',rows},null,2)+'\n');
 return rows;
}

// Explicit current-push research only; ordinary Scout workload is unchanged.
export function accelerationBrowserRequested(event,sha,campaign='c'){
 return ['c','d'].includes(campaign)&&typeof sha==='string'&&/^[a-f0-9]{40}$/.test(sha)&&event?.after===sha&&event?.ref==='refs/heads/feature/new-world-native-foundation'&&typeof event?.head_commit?.message==='string'&&event.head_commit.message.includes('[royal-acceleration-'+campaign+']');
}

// Batch D: ordinary qualified host is the output/archive oracle. Work may
// decrease with the shorter topology algorithm; all configured limits stay.
export async function qualifyAccelerationCombined({tiles=8,steps=40}={}){
 assert([1,8].includes(tiles));assert.equal(steps,40);
 const candidate=await accelerationLawFactory({numbers:true,rectangles:true}),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),products={},modes={};
  for(const [mode,runtime]of Object.entries({qualified:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},combined:candidate})){
   let n=250000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const refusals=[],work=[],hashes=[],states=[],effects=[];
   const hash=p=>createHash('sha256').update(JSON.stringify(p)).digest('hex');
   const refuse=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>{const d=runtime.diagnostic(e);assert.equal(d?.code,code);refusals.push(d);return true;});assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
   let r=h.previewReplication(input.requests.copy);refuse(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');h.cancelMove();refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');
   const apply=review=>{const out=h.applyMove(review,review.effects.map(e=>e.id));const w=h.attemptWork();assert(w.review.success&&w.apply.success);assert.equal(w.review.limit,2000000);assert.equal(w.apply.limit,4000000);work.push(w);effects.push(review.effects);hashes.push(hash(out.document.project));return out.document.project;};
   r=h.previewReplication(input.requests.copy);states.push(apply(r));
   for(let i=0;i<steps;i++)states.push(apply(h.previewCoordinated({...input.requests.move,dx:0,dy:i%2?-1:1})));
   assert.equal(h.history().undo,32);assert(h.history().bytes<=16777216);const floorHistory=h.history(),allocation=states.at(-1).world.allocation,replay=[];
   for(let i=steps-1;i>=steps-32;i--){assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});replay.push(h.historyWork());}
   assert.equal(h.history().undo,0);assert.equal(h.history().redo,32);
   for(let i=steps-31;i<=steps;i++){assert.deepEqual(h.redo().document.project,states[i]);replay.push(h.historyWork());}
   for(let i=0;i<8;i++){h.undo();replay.push(h.historyWork());}
   apply(h.previewCoordinated({...input.requests.move,dx:0,dy:1}));assert.equal(h.history().redo,0);const branchHistory=h.history();
   const saved=h.save();refuse(()=>h.open(new Uint8Array([123])),'INVALID_INPUT');h.open(saved);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);assert.equal(h.history().bytes,0);
   apply(h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+24}));const final=h.view().document.project;h.undo();replay.push(h.historyWork());assert.deepEqual(h.redo().document.project,final);replay.push(h.historyWork());
   assert(replay.every(w=>w.success&&w.limit===4000000));if(runtime.numberStats)assert.equal(runtime.numberStats().active,false);
   const bytes=h.save();products[mode]={saved,bytes,project:final,hashes,effects,refusals,floorHistory,branchHistory,history:h.history()};modes[mode]={applies:work.length,replays:replay.length,work,replay,refusals,hashes,effects,floorHistory,branchHistory,finalSha256:hash(final),archiveSha256:createHash('sha256').update(bytes).digest('hex')};
  }
  assert.deepEqual(products.combined,products.qualified);
  for(let i=0;i<modes.qualified.work.length;i++)for(const phase of ['review','apply'])assert(modes.combined.work[i][phase].spent<=modes.qualified.work[i][phase].spent);
  for(let i=0;i<modes.qualified.replay.length;i++)assert(modes.combined.replay[i].spent<=modes.qualified.replay[i].spent);
  layouts.push({columns,buildings:tiles*8,exactOutputArchiveHistoryParity:true,modes});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),scope:'Detached numeric plus rectangle contender;40-move retained-history floor,32Undo/Redo,branch disposal,consent/stale/invalid-import refusals,exact archives/reopening/subsequent copy',limits:{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216},layouts};
}

export async function qualifyNumericActivation({tiles=128}={}){
 assert([1,128].includes(tiles));const control=await accelerationLawFactory(),layouts=[];
 for(const columns of tiles===1?[1]:[1,4]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),cases=[];
  for(const kind of ['copy','access']){
   const uncached=accelerationSequence(control.create,input,kind),active=accelerationSequence(nwCreateEditorHost,input,kind);
   const {times:before,...a}=uncached,{times:after,...b}=active;assert.deepEqual(b,a,'Numeric activation changed exact output,effects,history or charged work');
   cases.push({kind,exactParity:true,uncached:{times:before,work:uncached.work,undoWork:uncached.undoWork,redoWork:uncached.redoWork},active:{times:after,work:active.work,undoWork:active.undoWork,redoWork:active.redoWork},finalSha256:createHash('sha256').update(JSON.stringify(active.product)).digest('hex')});
  }layouts.push({columns,buildings:tiles*8,cases});
 }
 return {version:1,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),scope:'Active numeric-only host versus detached uncached original algorithms;one functional pair per cell,not a latency benchmark',layouts};
}

// Royal Two Thousand A: census and current gates only. Never patch a cap,
// bypass admission or run an operation on a substitute city after failed open.
export async function measureTwoThousandBatchA({populations=[1024,1536,2048],columns=[1,4,16],interactions=true,historicalCapacity=false}={}){
 assert(Array.isArray(populations)&&populations.length&&new Set(populations).size===populations.length&&populations.every(n=>[1024,1536,2048].includes(n)));
 assert(Array.isArray(columns)&&columns.length&&new Set(columns).size===columns.length&&columns.every(n=>[1,4,16].includes(n)));assert.equal(typeof interactions,'boolean');assert.equal(typeof historicalCapacity,'boolean');
 const runtime=historicalCapacity?await accelerationLawFactory({numbers:true,historicalCapacity:true}):{create:nwCreateEditorHost,meter:nwCreateStructureMeter,structure:nwValidateStructure,decode:nwDecodeNativeDocument,diagnostic:nwGetDiagnostic,limits:NW_LIMITS};
 const rows=[],probe=unitedCityFixture(1,{admission:'grid'}),deltas={};
 for(const kind of ['copy','split']){
  let n=280000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});h.open(probe.bytes);const before=h.view().document.project.world,r=kind==='copy'?h.previewReplication(probe.requests.copy):h.previewRoad(probe.requests.split),after=h.applyMove(r,r.effects.map(e=>e.id)).document.project.world,ids=new Set([...before.entities,...before.relations].map(e=>e.id));
  deltas[kind]={entities:after.entities.length-before.entities.length,relations:after.relations.length-before.relations.length,createdKinds:[...after.entities,...after.relations].filter(e=>!ids.has(e.id)).map(e=>e.kind)};
 }
 for(const buildings of populations)for(const count of columns){
  const clock=(run)=>{const start=performance.now();return {value:run(),elapsedMs:performance.now()-start};},built=clock(()=>buildUnitedCityDocument(buildings/8,{columns:count,capacityAudit:true})),input=built.value,row={buildings,columns:count,counts:input.counts,fixtureMs:built.elapsedMs,stages:{}};
  const inspect=(name,run,m=null)=>{const start=performance.now();let value,error;try{value=run();}catch(e){error=e;}const diagnostic=error?runtime.diagnostic(error):null;assert(!error||diagnostic,'Unexpected baseline harness defect');if(diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT')throw error;row.stages[name]={status:error?'refused':'passed',elapsedMs:performance.now()-start,...(m?{work:{...m.snapshot(),limit:6000000}}:{}),diagnostic};return {value,error};};
  const source=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),lastTile=buildings/8-1,last=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===source.geometry.transform.x+lastTile%count*200&&e.geometry.transform.y===source.geometry.transform.y+Math.floor(lastTile/count)*64);assert(last);
  const positions=[{position:'first',requests:input.requests},{position:'last',requests:{...input.requests,move:{...input.requests.move,targetId:last.id},copy:{...input.requests.copy,targetIds:[last.id]}}}];
  const sm=runtime.meter();inspect('structure',()=>runtime.structure(input.document.project,sm),sm);
  // Deliberately unadmitted JSON test input,not a native export or receipt.
  const encoded=clock(()=>new TextEncoder().encode(JSON.stringify(input.document)));row.rawInput={bytes:encoded.value.length,constructionMs:encoded.elapsedMs,canonical:false,admitted:false};assert(encoded.value.length<=NW_ARCHIVE_LIMITS.bytes);
  const dm=runtime.meter();inspect('decode',()=>runtime.decode(encoded.value,dm),dm);
  let n=290000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});h.open(probe.bytes);const r=h.previewCoordinated({...probe.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));const accepted=h.view(),history=h.history();
  const opened=inspect('open',()=>h.open(encoded.value));
  if(opened.error){assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);row.openRefusalAtomic=true;row.interactions=positions.flatMap(p=>['copy','access','direct'].map(kind=>({position:p.position,kind,status:'not-run',blockedBy:'open',reason:row.stages.open.diagnostic.code})));}
  else if(interactions){
   row.interactions=[];const bytes=encoded.value;
   for(const position of positions)for(const kind of ['copy','access','direct']){
    let preparation=null;const create=options=>{const host=runtime.create(options),observe=name=>(...args)=>{try{return host[name](...args);}finally{preparation=host.preparationWork();}};return {...host,previewReplication:observe('previewReplication'),previewCoordinated:observe('previewCoordinated')};};
    const result=accelerationSequence(create,{...input,requests:position.requests,bytes},kind,{diagnostic:runtime.diagnostic}),{product,...evidence}=result;
    if(result.refusal?.code==='INTERNAL_VERIFICATION_DEFECT')throw Error('Baseline native internal verification defect');
    row.interactions.push({position:position.position,kind,status:result.refusal?'refused':'passed',preparation,...evidence,...(product?{finalSha256:createHash('sha256').update(JSON.stringify(product)).digest('hex')}:{} )});
   }
  }else row.interactions=[];
  rows.push(row);
 }
 const target=rows.find(r=>r.buildings===2048)?.counts??buildUnitedCityDocument(256,{columns:4,capacityAudit:true}).counts,e=9216,r=10240,c=deltas.copy,s=deltas.split;
 const proposal={status:historicalCapacity?'proposed-not-applied':'approved-applied',current:{entities:runtime.limits.entities,relations:runtime.limits.relations},target:{entities:target.entities,relations:target.relations,buildings:2048},minimumToOpen:{entities:target.entities,relations:target.relations},minimumForOneCopy:{entities:target.entities+c.entities,relations:target.relations+c.relations},recommended:{entities:e,relations:r},freeSlots:{entities:e-target.entities,relations:r-target.relations},deltas,cardinalityOnlyExamples:[{copies:512,splits:0,entities:target.entities+512*c.entities,relations:target.relations+512*c.relations},{copies:256,splits:128,entities:target.entities+256*c.entities+128*s.entities,relations:target.relations+256*c.relations+128*s.relations}],caveat:'Raw cardinality arithmetic only;neither proposal nor examples grant admission,work,history capacity or successful editing. Operation deltas are measured on the representative unmodified small fixture,not all policy/ownership configurations.'};
 assert(proposal.cardinalityOnlyExamples.every(x=>x.entities<=e&&x.relations<=r));
 return {version:1,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),environment:{node:process.version,platform:process.platform,arch:process.arch},limits:{...runtime.limits,archive:{...NW_ARCHIVE_LIMITS},review:2000000,applyReplay:4000000,historyEntries:32,historyBytes:16777216},proposal,rows,caveats:['Only the two owner-approved structural caps change;all work/history/archive limits are unchanged.','Failed opens block all target-city actions;no substitute-city interaction credit.','Raw JSON is deliberately unadmitted input,not an accepted native archive.','Decode uses the ordinary independent scan entry point;host open uses its qualified admission path.','Single local samples are a gate baseline,not stable-tail/browser latency evidence.']};
}

// Detached serialization contender. Combine value prefixes into one emit;
// all value/depth/token/Unicode/unsafe-key/byte and canonical-law gates remain.
const NW_TWO_K_BATCHED_WRITER=String.raw`function nwArchiveWrite(root,m,fragmentCache=null,details=false){
 const encoder=new TextEncoder(),parts=[];let size=0,nodes=0,maxDepth=0,reused=0;
 function emit(s){m.spend(1+Math.ceil(s.length/64));const len=/[^\x00-\x7f]/.test(s)?encoder.encode(s).byteLength:s.length;if(len>NW_ARCHIVE_LIMITS.bytes-size)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');size+=len;parts.push(s);}
 function write(v,depth,prefix=''){
  m.spend();if(depth>NW_ARCHIVE_LIMITS.depth||++nodes>NW_ARCHIVE_LIMITS.values)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');maxDepth=Math.max(maxDepth,depth);
  if(fragmentCache&&v&&typeof v==='object'){m.spend();const f=fragmentCache.get(v);if(f){nodes+=f.nodes-1;maxDepth=Math.max(maxDepth,depth+f.maxDepth);if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');reused++;emit(prefix+f.text);return;}}
  if(v===null||typeof v==='boolean'){emit(prefix+JSON.stringify(v));return;}
  if(typeof v==='string'){nwArchiveUnicode(v);const s=JSON.stringify(v);if(s.length>NW_ARCHIVE_LIMITS.token)nwArchiveFail('output token limit','RESOURCE_EXHAUSTED');emit(prefix+s);return;}
  if(typeof v==='number'){if(!Number.isFinite(v)||Object.is(v,-0))nwArchiveFail('output number','INTERNAL_VERIFICATION_DEFECT');emit(prefix+JSON.stringify(v));return;}
  if(Array.isArray(v)){emit(prefix+'[');for(let i=0;i<v.length;i++)write(v[i],depth+1,i?',':'');emit(']');return;}
  if(!v||typeof v!=='object')nwArchiveFail('unsupported output value','INTERNAL_VERIFICATION_DEFECT');const keys=Object.keys(v).sort((a,b)=>nwArchiveOrder(a,b,m));emit(prefix+'{');
  for(let i=0;i<keys.length;i++){const k=keys[i];if(NW_BAD_KEYS.has(k))nwArchiveFail('unsafe output key','INTERNAL_VERIFICATION_DEFECT');write(v[k],depth+1,(i?',':'')+JSON.stringify(k)+':');}emit('}');
 }
 write(root,0);const result=parts.join(''),bytes=encoder.encode(result);if(bytes.byteLength!==size)nwArchiveFail('output byte accounting','INTERNAL_VERIFICATION_DEFECT');return details?{bytes,text:result,nodes,maxDepth,reused}:bytes;
}`;

// Authenticate descriptors and primitive types in one pass over each object.
// Every object still checks freeze, prototype, all own keys and descriptors.
// Primitive children no longer require a second stack visit.
const NW_TWO_K_DESCRIPTOR_SEAL=String.raw`function nwSealImmutable(root,m,freeze=false){
 const primitive=v=>v===null||['string','number','boolean'].includes(typeof v);
 if(root===null||typeof root!=='object'){m.spend();return primitive(root);}
 const seen=new Set(),todo=[root];
 while(todo.length){
  const v=todo.pop();m.spend();if(seen.has(v))continue;if(freeze)Object.freeze(v);
  const array=Array.isArray(v);
  if(!Object.isFrozen(v)||!(array?Object.getPrototypeOf(v)===Array.prototype:[Object.prototype,null].includes(Object.getPrototypeOf(v))))return false;
  seen.add(v);const keys=Reflect.ownKeys(v);m.spend(1+keys.length);
  for(const k of keys){
   if(typeof k!=='string')return false;const d=Object.getOwnPropertyDescriptor(v,k);
   if(!d||!Object.hasOwn(d,'value')||(!d.enumerable&&!(array&&k==='length')))return false;
   if(array&&k==='length')continue;
   if(d.value!==null&&typeof d.value==='object')todo.push(d.value);else if(!primitive(d.value))return false;
  }
 }
 return true;
}`;

export const TWO_K_PREPARATION_OPTIONS=Object.freeze({numbers:true,preparationFacts:true,movementApplyFacts:true,stableGeometryFacts:true,batchedWriter:true,sharedFrozenPreparation:true,warmAcceptedFacts:true,descriptorSeal:true});

// Current qualified engine remains the control. No research option is exposed
// by the playable build, API or workflow. Refusals remain failed capabilities.
export async function measureTwoThousandBatchB({populations=[1024,1536,2048],columns=[1,4,16],profiles=true,candidateOptions=TWO_K_PREPARATION_OPTIONS}={}){
 assert(Array.isArray(populations)&&populations.length&&new Set(populations).size===populations.length&&populations.every(n=>[8,1024,1536,2048].includes(n)));
 assert(Array.isArray(columns)&&columns.length&&new Set(columns).size===columns.length&&columns.every(n=>[1,4,16].includes(n)));assert.equal(typeof profiles,'boolean');assert(populations.every(n=>columns.every(c=>c<=n/8)));
 const reference=await accelerationLawFactory({numbers:true}),candidate=await accelerationLawFactory(candidateOptions),rows=[],traces=[];
 for(const buildings of populations)for(const count of columns){
  const input=buildUnitedCityDocument(buildings/8,{columns:count,capacityAudit:true}),bytes=encoder.encode(JSON.stringify(input.document)),source=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),lastTile=buildings/8-1,last=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===source.geometry.transform.x+lastTile%count*200&&e.geometry.transform.y===source.geometry.transform.y+Math.floor(lastTile/count)*64);assert(last);
  const positions=[{position:'first',requests:input.requests},{position:'last',requests:{...input.requests,move:{...input.requests.move,targetId:last.id},copy:{...input.requests.copy,targetIds:[last.id]}}}];
  const row={buildings,columns:count,counts:input.counts,rawInputBytes:bytes.length,cases:[]};
  for(const {position,requests}of positions)for(const kind of ['copy','access','direct']){
   const cell={position,kind},products={};
   for(const [mode,runtime]of Object.entries({qualified:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},candidate})){
    let preparation=null;const create=options=>{const h=runtime.create(options),observe=name=>(...args)=>{try{return h[name](...args);}finally{preparation=h.preparationWork();}};return {...h,previewReplication:observe('previewReplication'),previewCoordinated:observe('previewCoordinated')};};
    const {product,...result}=accelerationSequence(create,{...input,bytes,requests},kind,{diagnostic:runtime.diagnostic});
    if(result.refusal?.code==='INTERNAL_VERIFICATION_DEFECT')throw Error('Unexpected Batch B internal defect');
    cell[mode]={status:result.refusal?'refused':'passed',preparation,...result,...(product?{finalSha256:createHash('sha256').update(JSON.stringify(product)).digest('hex')}:{} )};products[mode]=product;
   }
   if(products.qualified&&products.candidate){assert.deepEqual(products.candidate,products.qualified,'Contender changed output/effects/history');cell.exactParity=true;}
   row.cases.push(cell);
  }
  rows.push(row);
 }
 if(profiles)traces.push(...await measureTwoThousandProfiles({reference,candidate}));
 return {version:1,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),environment:{node:process.version,platform:process.platform,arch:process.arch},options:candidate.options,limits:{...NW_LIMITS,archive:{...NW_ARCHIVE_LIMITS},review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216,factEntries:8192,factEstimatedBytes:2097152},scope:'Detached Batch B04–06;qualified playable host is control;exact products compared wherever both complete;no activation',caveats:['One quiet local sample per matrix cell;no stable-tail or browser/UI latency claim.','Observed traces are separate hosts,with clock overhead and nested overlapping spans;use root or self totals,never sum inclusive nested rows.','Collision rows count calls of the named exact pair predicates,not every primitive arithmetic comparison.','Preparation uses the existing accepted-geometry pure-fact cache;Apply gets a fresh cache and full independent reconstruction/law. No world proof crosses phases.','Passed Review is not Apply or full interaction. Replays are attempted only after successful Apply;resource failures retain accepted city and history.','No budget renewal,no weakened guard,rectangle remains detached.'] ,rows,traces};
}

// Matched quiet/observed disposable graphs isolate total observation overhead.
// One local pair is a diagnostic cost sample, not a stable speed estimate.
export async function measureTwoThousandProfiles({reference=null,candidate=null}={}){
 reference??=await accelerationLawFactory({numbers:true});candidate??=await accelerationLawFactory(TWO_K_PREPARATION_OPTIONS);const traces=[];
 for(const [buildings,kind]of [[2048,'copy'],[2048,'access'],[1536,'direct']]){
  const input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true}),bytes=encoder.encode(JSON.stringify(input.document));
  for(const [mode,runtime]of Object.entries({reference,candidate}))for(const observed of [false,true]){
   let n=240000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(bytes);const trace={buildings,columns:4,kind,mode,observed,phases:{}};let review;
   for(const phase of ['firstReview','apply']){
    if(phase==='apply'&&!review)break;
    const before=h.view(),history=h.history();let error=null;const start=performance.now();
    const run=()=>phase==='firstReview'?(kind==='copy'?h.previewReplication(input.requests.copy):h.previewCoordinated(kind==='access'?input.requests.move:{...input.requests.move,dx:0,dy:1})):h.applyMove(review,review.effects.map(e=>e.id));
    try{const value=observed?runtime.observe(run).value:run();if(phase==='firstReview')review=value;}
    catch(e){error=runtime.diagnostic(e);if(!error||error.code==='INTERNAL_VERIFICATION_DEFECT')throw e;assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}
    const elapsedMs=performance.now()-start,spans=observed?runtime.observations().rows:[];assert(spans.length<512);assert(spans.every(r=>r.selfWork===null||r.selfWork>=0));
    assert.equal(spans.filter(r=>r.depth===0).reduce((n,r)=>n+(r.work??0),0),spans.reduce((n,r)=>n+(r.selfWork??0),0));
    trace.phases[phase]={elapsedMs,status:error?'refused':'passed',diagnostic:error,rows:spans,preparation:h.preparationWork(),work:h.attemptWork()};
   }
   if(observed){
    const quiet=traces.at(-1);assert.equal(quiet.observed,false);assert.equal(quiet.mode,mode);assert.deepEqual(Object.keys(trace.phases),Object.keys(quiet.phases));
    for(const [phase,p]of Object.entries(trace.phases)){
     const q=quiet.phases[phase];assert.deepEqual(p.work,q.work);assert.deepEqual(p.diagnostic,q.diagnostic);assert.deepEqual({...p.preparation,ms:0},{...q.preparation,ms:0});
     p.observationComparison={quietMs:q.elapsedMs,observedMs:p.elapsedMs,signedDifferenceMs:p.elapsedMs-q.elapsedMs,ratio:p.elapsedMs/q.elapsedMs,exactWorkAndRefusalParity:true,samples:1};
    }
   }
   traces.push(trace);
  }
 }
 return traces;
}

// Append-only single functional copy. All unchanged baseline objects must be
// identical, full structure still runs, and every new collision is evaluated.
const NW_TWO_K_COPY_GEOMETRY_HEAD=String.raw`   const n=project.world;
   if(project.schemaVersion!==base.schemaVersion||n.id!==w.id||n.name!==w.name||n.units!==w.units||n.coordinateSystem!==w.coordinateSystem||n.policies!==w.policies)return null;
   let building=null,path=null,copy=false,copyStructure=null;const bindings=[];
   if(n.entities.length===w.entities.length+2&&n.relations.length===w.relations.length+3){
    copyStructure=nwValidateStructure(project,q);copy=true;
    for(let i=0;i<w.entities.length;i++){q.spend();if(n.entities[i]!==w.entities[i])return null;}
    for(let i=0;i<w.relations.length;i++){q.spend();if(n.relations[i]!==w.relations[i])return null;}
    for(let i=w.entities.length;i<n.entities.length;i++){q.spend();const e=n.entities[i];if(e.kind==='building'&&e.payload.functionalClass==='access-required'&&e.geometry.kind==='localArea'&&!building)building=e;else if(e.kind==='accessPath'&&e.geometry.kind==='freePath'&&!path)path=e;else return null;}
    if(!building||!path)return null;
    for(let i=w.relations.length;i<n.relations.length;i++){q.spend();const r=n.relations[i];if(r.kind==='access-binding'&&r.sourceId===building.id&&r.targetId===path.id)bindings.push(r);}
    if(bindings.length!==1)return null;
   }else{
    if(n.allocation!==w.allocation||n.entities.length!==w.entities.length||n.relations.length!==w.relations.length)return null;
    for(let i=0;i<w.entities.length;i++){
     q.spend();const old=w.entities[i],next=n.entities[i];if(old===next)continue;
     if(old.id!==next.id||old.kind!==next.kind||old.origin!==next.origin||old.payload!==next.payload)return null;
     if(old.kind==='building'&&old.payload.functionalClass==='access-required'&&!building&&old.geometry.kind==='localArea'&&next.geometry.kind==='localArea'){
      if(old.geometry.polygons!==next.geometry.polygons||old.geometry.transform.rotation!==next.geometry.transform.rotation)return null;building=next;
     }else if(old.kind==='accessPath'&&!path&&old.geometry.kind==='freePath'&&next.geometry.kind==='freePath')path=next;else return null;
    }
    if(!building)return null;
    for(const r of w.relations){q.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
    if(bindings.length!==1||es.get(bindings[0].targetId)?.kind!=='accessPath'||path&&path.id!==bindings[0].targetId)return null;
    for(let i=0;i<w.relations.length;i++){q.spend();const old=w.relations[i],next=n.relations[i];if(old!==next&&(old.id!==next.id||old.kind!=='connection'||next.kind!==old.kind||old.sourceId!==bindings[0].targetId||next.sourceId!==old.sourceId))return null;}
   }`;

const NW_TWO_K_COPY_RELATIONSHIPS_HEAD=String.raw`   const id=geometry.buildingId,pathId=geometry.pathId;
   let binding=null,moved=null,path=null,connection=null;
   if(geometry.copy){
    for(let i=base.world.entities.length;i<project.world.entities.length;i++){q.spend();const e=project.world.entities[i];if(e.id===id)moved=e;else if(e.id===pathId)path=e;}
    let owner=null;
    for(let i=base.world.relations.length;i<project.world.relations.length;i++){
     q.spend();const r=project.world.relations[i];
     if(r.kind==='access-binding'&&r.sourceId===id&&r.targetId===pathId&&!binding)binding=r;
     else if(r.kind==='connection'&&r.sourceId===pathId&&!connection)connection=r;
     else if(r.kind==='admin-owner'&&r.sourceId===id&&['settlement','region'].includes(es.get(r.targetId)?.kind)&&!owner)owner=r;else return null;
    }
    if(!owner||!binding||!connection)return null;nwLawPathEnd(path,binding.payload.providerPort);
   }else{
    const own=bindings.get(id)||[],served=consumers.get(pathId)||[],priorConnections=connections.get(pathId)||[];
    if(own.length!==1||served.length!==1||served[0]!==own[0]||priorConnections.length!==1)return null;binding=own[0];
    for(const e of project.world.entities){q.spend();if(e.id===id)moved=e;else if(e.id===pathId)path=e;}
    for(const r of project.world.relations){q.spend();if(r.kind==='connection'&&r.sourceId===pathId){if(connection)return null;connection=r;}}
    if(!moved||!path||!connection||connection.id!==priorConnections[0].id)return null;
   }`;


export const TWO_K_B06_OPTIONS=Object.freeze({...TWO_K_PREPARATION_OPTIONS,replayFacts:true,localCopy:true});

// Private scopes for one Review, independent Apply or replay. The complete
// original structure law checks every descriptor/type; freezing in that same
// traversal makes exact-identity structural reuse safe only within this call.
const NW_TWO_K_OWNED_STRUCTURE=String.raw`const nwOwnedStructureScopes=new WeakMap();
function nwOwnedScope(m){const s=nwOwnedStructureScopes.get(m);return s&&!s.closed?s:null;}
export function nwBeginOwnedStructure(m){if(!nwIsNativeWorkMeter(m)||nwOwnedScope(m))nwFail('invalid owned structure scope','INTERNAL_VERIFICATION_DEFECT');m.spend();const state={active:null,proofs:new WeakMap(),capture:true,closed:false};nwOwnedStructureScopes.set(m,state);return ()=>{state.closed=true;nwOwnedStructureScopes.delete(m);};}
function nwOwnedStructureFreeze(v,m){const frame=nwOwnedScope(m)?.active;if(frame){m.spend();if(!frame.objects.has(v)){frame.objects.add(v);if(!Object.isFrozen(v)){m.spend();Object.freeze(v);}}}return v;}
function nwOwnedStructureCapture(project,m,run){const scope=nwOwnedScope(m);if(!scope)return run();const prior=scope.proofs.get(project);if(prior){m.spend();return Object.freeze({...prior,work:m.snapshot()});}if(!scope.capture)return run();if(scope.active)nwFail('nested owned structural traversal','INTERNAL_VERIFICATION_DEFECT');const frame={project,objects:new Set()};scope.active=frame;try{const result=run();scope.proofs.set(project,result);return result;}finally{scope.active=null;}}
export function nwOwnedStructureSeal(project,m){const scope=nwOwnedScope(m);if(!scope?.proofs.has(project))return false;m.spend();scope.capture=false;return true;}
export function nwOwnedRetainAllocation(project,allocation,m){const scope=nwOwnedScope(m),proof=scope?.proofs.get(project);if(!proof)return null;nwAssertMonotoneAllocation(project.world.allocation,allocation,m);if(project.world.allocation===allocation)return project;
 // Repeat the complete allocator validator at this private boundary.
 // Every other child is exactly the freshly checked immutable snapshot.
 m.spend(2);if(!Object.isFrozen(allocation)||!Object.isFrozen(allocation.namespaces))return null;for(const row of allocation.namespaces){m.spend();if(!Object.isFrozen(row))return null;}
 const next=Object.freeze({...project,world:Object.freeze({...project.world,allocation})});scope.proofs.set(next,proof);return next;}
export function nwOwnedStructureActive(m){return nwOwnedScope(m)!==null;}
export function nwOwnedStructureKnown(project,m){return nwOwnedScope(m)?.proofs.has(project)===true;}
// This constructor creates the real charged child; it cannot brand a caller's
// spend/snapshot implementation. It preserves the search cap and reserve.
export function nwOwnedStructureLease(root,limit){const scope=nwOwnedScope(root);if(!scope)return null;if(!nwIsNativeWorkMeter(root)||!Number.isSafeInteger(limit)||limit<0||limit>Math.min(1400000,Math.max(0,root.snapshot().remaining-600000)))nwFail('invalid owned search lease','INTERNAL_VERIFICATION_DEFECT');let spent=0;const child=Object.freeze({spend(n=1){if(!Number.isSafeInteger(n)||n<1)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native access treasury: invalid work charge',{},'access-treasury');if(n>limit-spent)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native access treasury: search work exhausted',{work:{spent,budget:limit}},'access-treasury');root.spend(n);spent+=n;},snapshot(){return {spent,remaining:limit-spent};}});NW_NATIVE_WORK_METERS.add(child);nwOwnedStructureScopes.set(child,scope);return child;}
`;

export const TWO_K_SNAPSHOT_OPTIONS=Object.freeze({...TWO_K_B06_OPTIONS,entranceFacts:true,combinedShapeFacts:true,ownedStructureSeal:true,proofRouteBounds:true,adjacentSegments:true,ownedReplay:true});

// Recheck the closed root/world records; all deeper children must be exactly
// the immutable objects of a completed structural proof in THIS invocation.
const NW_TWO_K_STRUCTURAL_ALIAS=String.raw`function nwOwnedAliasProject(project,m,scope){
 m.spend();if(scope.active||!project||typeof project!=='object')return null;
 const wd=Object.getOwnPropertyDescriptor(project,'world');if(!wd||!Object.hasOwn(wd,'value')||!wd.enumerable)return null;const w=wd.value;if(!w||typeof w!=='object')return null;
 const ed=Object.getOwnPropertyDescriptor(w,'entities');if(!ed||!Object.hasOwn(ed,'value')||!ed.enumerable)return null;const prior=scope.rosters.get(ed.value),proof=prior&&scope.proofs.get(prior);if(!proof)return null;
 nwRecord(project,['schemaVersion','world'],'project',m);nwRecord(w,['id','name','units','coordinateSystem','allocation','entities','relations','policies'],'world',m);
 m.spend(2);Object.freeze(w);Object.freeze(project);m.spend(10);const old=prior.world;
 if(project.world!==w||project.schemaVersion!==prior.schemaVersion||w.id!==old.id||w.name!==old.name||w.units!==old.units||w.coordinateSystem!==old.coordinateSystem||w.allocation!==old.allocation||w.entities!==old.entities||w.relations!==old.relations||w.policies!==old.policies)return null;
 scope.proofs.set(project,proof);scope.rosters.set(w.entities,project);return proof;
}`;

// The existing private fragment map itself is ordered at preparation; no
// additional persistent index or retained-byte allowance is introduced.
const NW_TWO_K_ORDERED_RECORDS=String.raw`const nwOrderedFragmentMaps=new WeakSet(),nwOrderedArrayFragments=new WeakMap();
function nwOrderedRecords(w,m){
 if(!nwIsNativeWorkMeter(m))return null;const fragments=NW_SCRIBE_SCOPES.get(m)?.fragments;m.spend();if(!fragments||!nwOrderedFragmentMaps.has(fragments))return null;
 m.spend(w.entities.length+w.relations.length+1);const es=new Set(w.entities),rs=new Set(w.relations),entities=[],relations=[];
 for(const record of fragments.keys()){m.spend();if(es.delete(record))entities.push(record);else if(rs.delete(record))relations.push(record);}
 // A broad edit retains the unchanged canonical sort as its fallback.
 if(es.size+rs.size>(w.entities.length+w.relations.length)/8)return null;
 function merge(old,rest){if(!rest.size)return old;const added=nwArchiveSort([...rest],x=>x.id,m),out=[];let i=0,j=0;while(i<old.length&&j<added.length){m.spend();out.push(old[i].id<added[j].id?old[i++]:added[j++]);}while(i<old.length){m.spend();out.push(old[i++]);}while(j<added.length){m.spend();out.push(added[j++]);}return out;}
 function prepare(records){let byteLength=2+Math.max(0,records.length-1),nodes=1,maxDepth=0,reused=0;const parts=['['];for(let i=0;i<records.length;i++){m.spend(2);const cached=fragments.get(records[i]),f=cached??nwArchiveWrite(records[i],m,null,true);if(cached)reused++;byteLength+=cached?f.byteLength:f.bytes.byteLength;nodes+=f.nodes;maxDepth=Math.max(maxDepth,1+f.maxDepth);if(byteLength>NW_ARCHIVE_LIMITS.bytes)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');if(i)parts.push(',');parts.push(f.text);}parts.push(']');Object.freeze(parts);Object.freeze(records);nwOrderedArrayFragments.set(records,Object.freeze({fragments,parts,byteLength,nodes,maxDepth,reused}));return records;}
 return {entities:prepare(merge(entities,es)),relations:prepare(merge(relations,rs))};
}`;

export const TWO_K_REDO_OPTIONS=Object.freeze({...TWO_K_SNAPSHOT_OPTIONS,recordStructureAliases:true,orderedScribe:true});


// Batch immutable serialization fragments by reference. Their original
// token/Unicode/value/depth checks and exact UTF-8 lengths remain mandatory.
const NW_TWO_K_PREPARED_ARRAY_WRITE=String.raw`
  const prepared=nwOrderedArrayFragments.get(v);
  if(prepared&&fragmentCache===prepared.fragments){
   m.spend();nodes+=prepared.nodes-1;maxDepth=Math.max(maxDepth,depth+prepared.maxDepth);
   if(nodes>NW_ARCHIVE_LIMITS.values||maxDepth>NW_ARCHIVE_LIMITS.depth)nwArchiveFail('output depth or value limit','RESOURCE_EXHAUSTED');
   emit(prefix);if(prepared.byteLength>NW_ARCHIVE_LIMITS.bytes-size)nwArchiveFail('output byte limit','RESOURCE_EXHAUSTED');
   m.spend(1+Math.ceil((parts.length+prepared.parts.length)/64));size+=prepared.byteLength;parts=parts.concat(prepared.parts);reused+=prepared.reused;return;
  }
`;

// Approved 07–10 qualification. This inventory states legal intended work
// before running; a resource refusal is a capability gap, never a pass.
export function twoThousandOperationCases(input){
 const w=input.document.project.world,buildings=w.entities.filter(e=>e.kind==='building'),parcels=w.entities.filter(e=>e.kind==='parcel'),road=w.entities.find(e=>e.id===input.requests.split.targetId),byId=new Map(w.entities.map(e=>[e.id,e])),region=w.entities.find(e=>e.kind==='region'),settlement=w.entities.find(e=>e.kind==='settlement');
 const cases=[],add=(id,method,request,...args)=>cases.push({id,method,request,args,expected:'complete-legal-lifecycle'});
 for(const [label,index]of [['near',0],['middle',Math.floor(buildings.length/2)],['far',buildings.length-1]])add('direct-'+label,'previewCoordinated',{targetId:buildings[index].id,dx:0,dy:1,allowClearance:false});
 add('copy-functional','previewReplication',input.requests.copy);add('access-repair','previewCoordinated',input.requests.move);
 for(const count of [2,8,32]){
  if(buildings.length<count||parcels.length<count)continue;
  add('group-buildings-'+count,'previewGroup',{operation:'group-translate',targetIds:buildings.slice(0,count).map(e=>e.id),dx:0,dy:1},false,true);
  add('group-copy-parcels-'+count,'previewReplication',{operation:'replicate',targetIds:parcels.slice(0,count).map(e=>e.id),mode:'copy',dx:0,dy:10000});
 }
 for(const angleDegrees of [90,180,270,15])add('rotate-parcel-'+angleDegrees,'previewRotation',{operation:'rotate',targetIds:[parcels[0].id],angleDegrees});
 add('rotate-building-90','previewRotation',{operation:'rotate',targetIds:[input.requests.move.targetId],angleDegrees:90});
 add('resize-parcel','previewScale',{operation:'scale',mode:'resize',targetIds:[parcels[0].id],factor:.99});
 add('vertex-parcel','previewVertex',{operation:'vertex-move',vertices:[{targetId:parcels[0].id,polygonIndex:0,ringIndex:0,vertexIndex:0}],dx:-.25,dy:0});
 const edge={targetId:parcels[0].id,polygonIndex:0,ringIndex:0,vertexIndex:0};
 add('edge-parcel','previewVertex',{operation:'edge-move',edge,dx:0,dy:-.25});
 add('corner-parcel','previewVertex',{operation:'corner-move',edges:[edge,{...edge,vertexIndex:3}],dx:-.25,dy:-.25});
 add('split-local','previewRoad',input.requests.split);
 if(input.bridges.length){const e=byId.get(input.bridges[0]),a=byId.get(e.payload.startId).geometry.position,b=byId.get(e.payload.endId).geometry.position;add('split-connector','previewRoad',{operation:'road-split',targetId:e.id,distance:Math.hypot(b.x-a.x,b.y-a.y)/2});}
 add('road-width','previewRoad',{operation:'road-width',targetId:road.id,width:road.payload.width+.25});
 const a=byId.get(road.payload.startId).geometry.position,b=byId.get(road.payload.endId).geometry.position;
 add('road-bend','previewRoad',{operation:'road-reshape',targetId:road.id,interior:[{x:(a.x+b.x)/2,y:(a.y+b.y)/2-.25}]});
 add('junction-create','previewRoad',{operation:'junction-create',x:9000,y:9000});
 add('road-draw','previewRoad',{operation:'road-draw',nodes:[{x:9000,y:9000},{x:9040,y:9000}],width:6});
 add('land-create','previewLand',{operation:'create',minX:9000,minY:9000,maxX:9010,maxY:9010});
 for(const e of [region,settlement])if(e)add('move-'+e.kind,'previewMove',{targetId:e.id,dx:1,dy:0});
 add('container-create','previewLand',{operation:'container-create',containerKind:'region',minX:9000,minY:9000,maxX:9010,maxY:9010});
 return cases;
}

// Portable Node/compiled-browser engine witness. Complete worlds stay within
// the current process; only scalar outcomes and bounded effects leave it.
export function runTwoThousandOperation(create,input,spec){
 const check=(v,s)=>{if(!v)throw Error('Two Thousand qualification: '+s);},stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),equal=(a,b)=>stable(a)===stable(b),times={},clock=(k,f)=>{const t=performance.now(),before=k==='open'?null:h.view(),history=k==='open'?null:h.history();try{return f();}catch(e){if(before)check(h.view()===before&&equal(h.history(),history),'Refusal changed accepted city/history at '+k);throw e;}finally{times[k]=performance.now()-t;}};
 let n=600000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'}),bytes=new TextEncoder().encode(JSON.stringify(input.document));clock('open',()=>h.open(bytes));
 const before=h.view(),history=h.history();let stage='review',r,accepted,undoWork;const preview=()=>h[spec.method](spec.request,...spec.args);
 const row={id:spec.id,expected:spec.expected,request:spec.request,times};
 try{
  r=clock('firstReview',preview);check(h.view()===before&&equal(h.history(),history),'Review mutated accepted state');h.cancelMove();check(h.view()===before&&equal(h.history(),history),'Cancel mutated accepted state');
  r=clock('repeatReview',preview);stage='apply';accepted=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id)));row.work=h.attemptWork();check(row.work.review.success&&row.work.apply.success,'Missing successful charged work');check(row.work.review.limit===2000000&&row.work.apply.limit===4000000,'Changed edit budget');
  stage='undo';clock('undo',()=>h.undo());undoWork=h.historyWork();row.undoWork=undoWork;const expected=structuredClone(before.document.project);expected.world.allocation=accepted.document.project.world.allocation;check(equal(h.view().document.project,expected),'Undo changed original world or consumed allocation');
  stage='redo';clock('redo',()=>h.redo());row.redoWork=h.historyWork();check(equal(h.view().document.project,accepted.document.project),'Redo differs from accepted product');check(undoWork.success&&row.redoWork.success,'Replay incomplete');
  stage='save';const saved=clock('save',()=>h.save()),after=h.view().document.project;row.archiveBytes=saved.byteLength;stage='reopen';clock('reopen',()=>h.open(saved));
  check(h.history().undo===0&&h.history().redo===0,'Open retained edit history');
  // Compare by ID because canonical archive order may differ from live order.
  const canonical=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});
  check(equal(canonical(h.view().document.project),canonical(after)),'Archive changed exact records');
  row.status='passed';row.effects=r.effects;row.product=after;row.history=history;row.archive=saved;return row;
 }catch(e){
  if(!e.diagnostic||e.diagnostic.code==='INTERNAL_VERIFICATION_DEFECT')throw e;
  row.status='refused';row.stage=stage;row.diagnostic=e.diagnostic;row.work=h.attemptWork();if(stage==='undo'||stage==='redo')row.replayWork=h.historyWork();
  const expected=stage==='review'||stage==='apply'?before:stage==='undo'?accepted:null;
  if(expected)check(h.view()===expected,'Refusal changed accepted city');
  // Replay and import atomicity is also checked by a boundary wrapper below.
  row.atomic=true;row.history=h.history();return row;
 }
}

export async function measureTwoThousandOperations({buildings=2048,columns=4,candidateOptions=TWO_K_REDO_OPTIONS}={}){
 assert([32,2048].includes(buildings));assert.equal(columns,4);
 const rt=await accelerationLawFactory(candidateOptions),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(buildings/8,{columns,capacityAudit:true}),cases=twoThousandOperationCases(input),rows=[];
 for(const spec of cases){const r=runTwoThousandOperation(rt.create,input,spec);if(r.status==='passed'){
  const m=oracle.meter(),start=performance.now();try{const decoded=oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify({...input.document,project:r.product})),m,'grid');assert.deepEqual(decoded.document.project,r.product);r.independent={status:'passed',spent:m.snapshot().spent,ms:performance.now()-start};}catch(e){assert(oracle.diagnostic(e));r.independent={status:'refused',diagnostic:oracle.diagnostic(e),spent:m.snapshot().spent,ms:performance.now()-start};}
  r.finalSha256=createHash('sha256').update(JSON.stringify(r.product)).digest('hex');
 }delete r.product;delete r.archive;rows.push(r);}
 return {version:1,source:process.env.GITHUB_SHA??null,diagnosticSha256:createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex'),buildings,columns,counts:input.counts,limits:{...NW_LIMITS,review:2000000,applyReplay:4000000,historyEntries:32,historyBytes:16777216,archive:NW_ARCHIVE_LIMITS},options:rt.options,scope:'Detached supported-operation tournament;refused cases are unqualified gaps;ordinary fresh original grid law oracle;no playable change',rows};
}

export function runTwoThousandHistory(create,input){
 const check=(v,s)=>{if(!v)throw Error('Two Thousand history: '+s);},stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),equal=(a,b)=>stable(a)===stable(b);
 let n=610000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const snapshots=[h.view().document.project],edits=[],replays=[],blockedEdits=[];
 const clock=f=>{const t=performance.now();const value=f();return {value,ms:performance.now()-t};};
 for(let i=0;i<6;i++){
  const kind=['direct','access','copy'][i%3],before=h.view(),hist=h.history();let stage='review',r;
  try{r=kind==='copy'?h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+(i===5?24:0)}):h.previewCoordinated({...input.requests.move,...(kind==='direct'?{dx:0,dy:1}:{})});stage='apply';h.applyMove(r,r.effects.map(e=>e.id));}
  catch(e){if(!e.diagnostic||e.diagnostic.code==='INTERNAL_VERIFICATION_DEFECT')throw e;check(h.view()===before&&equal(h.history(),hist),'failed edit mutated city/history');blockedEdits.push({status:'refused',stage,kind,index:i,diagnostic:e.diagnostic,atomic:true,history:h.history()});break;}
  const history=h.history();check(history.limit===32&&history.byteLimit===16777216&&history.undo<=32&&history.bytes<=16777216,'History limit changed');snapshots.push(h.view().document.project);edits.push({kind,history,work:h.attemptWork()});
 }
 const retained=h.history().undo,allocation=h.view().document.project.world.allocation;
 for(const direction of ['undo','redo'])for(let i=0;i<retained;i++){
  const before=h.view(),history=h.history();let timed;
  try{timed=clock(()=>h[direction]());}catch(e){if(!e.diagnostic||e.diagnostic.code==='INTERNAL_VERIFICATION_DEFECT')throw e;check(h.view()===before&&equal(h.history(),history),'failed replay mutated history');return {status:'refused',stage:direction,diagnostic:e.diagnostic,edits,replays,atomic:true,retained,history};}
  const index=direction==='undo'?snapshots.length-2-i:snapshots.length-retained+i,expected=structuredClone(snapshots[index]);expected.world.allocation=allocation;check(equal(h.view().document.project,expected),'replay product/allocation mismatch');replays.push({direction,ms:timed.ms,work:h.historyWork(),history:h.history()});
 }
 const baseline=h.view(),hist=h.history();let r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});
 const refuse=(fn,code)=>{const before=h.view(),history=h.history();let caught=false;try{fn();}catch(e){if(!e.diagnostic||e.diagnostic.code!==code)throw e;caught=true;}check(caught&&h.view()===before&&equal(h.history(),history),'Missing exact atomic '+code);};
 refuse(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.cancelMove();refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');check(h.view()===baseline&&equal(h.history(),hist),'Cancel altered history');
 h.undo();r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));check(h.history().redo===0,'Branch retained redo');
 refuse(()=>h.open(new TextEncoder().encode('{"format":1,"format":2}')),'INVALID_INPUT');
 const bytes=h.save(),project=h.view().document.project;h.open(bytes);check(h.history().undo===0&&h.history().redo===0,'Reopen history reset');
 const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});check(equal(sorted(h.view().document.project),sorted(project)),'Reopen exact project');
 r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));
 return {status:blockedEdits.length?'partial':'passed',blockedEdits,edits,replays,retained,evicted:edits.length-retained,branch:true,cancel:true,consent:true,stale:true,invalidImport:true,reopened:true,followup:true,archiveBytes:bytes.byteLength,history:h.history()};
}

export async function measureTwoThousandHistory({buildings=2048}={}){
 assert([32,2048].includes(buildings));const rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true});
 const result=runTwoThousandHistory(rt.create,input),locked=structuredClone(input.document);locked.project.world.policies.locks.push({targetId:input.requests.move.targetId,aspect:'pose'});
 let n=620000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(locked)));const before=h.view(),history=h.history(),locks=[];for(const method of ['previewMove','previewCoordinated']){let code;assert.throws(()=>h[method]({...input.requests.move,dx:0,dy:1}),e=>{code=rt.diagnostic(e)?.code;return ['AUTHORITY_RESTRICTION','RESOURCE_EXHAUSTED'].includes(code)||code==='NO_VERIFIED_CANDIDATE'&&e.diagnosticCauses?.length>0&&e.diagnosticCauses.every(d=>d.code==='AUTHORITY_RESTRICTION');});assert.equal(h.view(),before);assert.deepEqual(h.history(),history);locks.push({method,expected:'AUTHORITY_RESTRICTION',code,atomic:true,status:code==='RESOURCE_EXHAUSTED'?'budget-blocked':'passed'});}
 return {version:1,source:process.env.GITHUB_SHA??null,buildings,columns:4,result,locked:locks,scope:'Six mixed edits;all actually retained entries replayed;unchanged byte/entry eviction;branch,cancel,consent,stale,invalid import,save/reopen/followup;no promise of32large entries'};
}

export function twoThousandBrowserRequested(event,sha){
 return typeof sha==='string'&&/^[a-f0-9]{40}$/.test(sha)&&event?.after===sha&&event?.ref==='refs/heads/feature/new-world-native-foundation'&&typeof event?.head_commit?.message==='string'&&event.head_commit.message.includes('[royal-two-thousand-browser]');
}
export async function twoThousandMountedHtml(original,{candidateOptions=TWO_K_REDO_OPTIONS}={}){
 const runtime=await accelerationLawFactory({...candidateOptions,browserHtml:original});let html=runtime.html;
 const replace=(a,b)=>{assert.equal(html.split(a).length,2,'2K private mounted anchor changed');html=html.replace(a,()=>b);};
 replace('const host=nwCreateEditorHost();let camera=', 'const host=nwCreateEditorHost();globalThis.__nwTwoKHost=host;globalThis.__nwTwoKCamera=()=>({...camera});let camera=');
 const anchor='\nnwMountPreview();\n})();';
 replace(anchor,'\nglobalThis.__nwTwoKResearch={create:nwCreateEditorHost,operation:'+runTwoThousandOperation.toString()+',history:'+runTwoThousandHistory.toString()+'};'+anchor);
 const originalScript=original.slice(original.lastIndexOf('<script>')+8,original.lastIndexOf('</script>'));assert.equal(originalScript.split(anchor).length,2);
 const oracle=originalScript.replace(anchor,()=>`\nglobalThis.__nwTwoKOriginalDecode=bytes=>{const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);try{return {project:nwWithResearchRelationshipGrid(m,()=>nwDecodeNativeDocument(bytes,m)).document.project,work:{limit:6000000,...m.snapshot()}};}finally{scope.close();nwResetGeometryIndexContext(token);}};\n})();`);
 assert.equal(html.split('</body>').length,2);return html.replace('</body>',()=>'<script>'+oracle+'</script></body>');
}

export async function qualifyTwoThousandBrowser(browser,engine,dir,{breakthrough=false}={}){
 assert(['chromium','firefox'].includes(engine));const original=await readFile(new URL('mappo-new-world.html',dir),'utf8'),html=await twoThousandMountedHtml(original,{candidateOptions:breakthrough?BREAKTHROUGH_C_OPTIONS:TWO_K_REDO_OPTIONS}),filename=breakthrough?'breakthrough-detached.html':'two-thousand-detached.html';await writeFile(new URL(filename,dir),html);
 const input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),archive=JSON.stringify(input.document),page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true}),errors=[],network=[];
 page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 const result={version:1,engine,source:process.env.GITHUB_SHA??null,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,artifactSha256:createHash('sha256').update(original).digest('hex'),candidateSha256:createHash('sha256').update(html).digest('hex'),inputSha256:createHash('sha256').update(archive).digest('hex'),buildings:2048,columns:4,counts:input.counts,scope:'Real offline mounted qualified control admission and detached candidate;actual pointer/keyboard;public API edits;original independent law;no playable activation',viewports:[],workflows:[]};
 try{
  // The actual playable source is admitted separately; its successful open
  // cannot be credited as successful contender editing.
  await page.goto(new URL('mappo-new-world.html',dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  result.qualifiedControl=await page.evaluate(text=>{const a=window.Mappo,t=performance.now();a.world.importArchive({text,replace:true});const p=a.world.getSnapshot().project,w=p.world;return {openMs:performance.now()-t,buildings:w.entities.filter(e=>e.kind==='building').length,entities:w.entities.length,relations:w.relations.length};},archive);
  assert.equal(result.qualifiedControl.buildings,2048);assert.equal(result.qualifiedControl.entities,input.counts.entities);assert.equal(result.qualifiedControl.relations,input.counts.relations);
  await page.goto(new URL(filename,dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  // One archive upload per mounted derivative; snapshots never cross CDP.
  await page.evaluate(({archive,requests})=>{window.__nwTwoKInput={archive,requests};window.Mappo.world.importArchive({text:archive,replace:true});}, {archive,requests:input.requests});
  result.candidateAdmission=await page.evaluate(()=>{const w=window.__nwTwoKHost.view().document.project.world,c=document.getElementById('nw-map'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();for(let i=0;i<d.length;i+=400)colors.add([d[i],d[i+1],d[i+2]].join(','));return {buildings:w.entities.filter(e=>e.kind==='building').length,entities:w.entities.length,relations:w.relations.length,colors:colors.size};});
  const get=id=>page.locator('#'+id);await get('nw-all-controls').click();await get('nw-auto-commit-gesture').uncheck();await get('nw-transform-guides').uncheck();await get('nw-nudge-step').fill('1');
  for(const width of [1600,2560]){
   await page.setViewportSize({width,height:900});await get('nw-tool-select').click();const picker=get('nw-selection-picker');if(!await picker.evaluate(e=>e.open))await picker.locator(':scope > summary').click();await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(input.requests.move.targetId);
   const admin=get('nw-administration');if(!await admin.evaluate(e=>e.open))await admin.locator(':scope > summary').click();await get('nw-focus-selection').click();await admin.locator(':scope > summary').click();
   await get('nw-clear').click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   const frame=await nwCaptureCameraFrame(()=>page.evaluate(()=>({workspace:{view:{camera:window.__nwTwoKCamera()}}})),()=>get('nw-map').boundingBox()),center=await page.evaluate(id=>{const e=window.Mappo.world.getEntity(id),p=e.geometry.polygons[0].outer,g=e.geometry.transform;return {x:g.x+(Math.min(...p.map(v=>v.x))+Math.max(...p.map(v=>v.x)))/2,y:g.y+(Math.min(...p.map(v=>v.y))+Math.max(...p.map(v=>v.y)))/2};},input.requests.move.targetId),point=nwFramePoint(frame,center);
   await page.mouse.move(point.x,point.y);await page.mouse.click(point.x,point.y);assert.equal(await get('nw-selected-id').textContent(),input.requests.move.targetId);
   await page.evaluate(()=>{window.__nwTwoKBefore=window.__nwTwoKHost.view();});
   const camera=await page.evaluate(()=>window.__nwTwoKCamera());await page.mouse.move(point.x,point.y);await page.mouse.down({button:'middle'});await page.mouse.move(point.x+32,point.y+16,{steps:3});await page.mouse.up({button:'middle'});assert.notDeepEqual(await page.evaluate(()=>window.__nwTwoKCamera()),camera);
   const pan=await page.evaluate(()=>window.__nwTwoKCamera());await page.mouse.wheel(0,-100);await page.waitForFunction(c=>window.__nwTwoKCamera().zoom!==c.zoom,pan);
   await get('nw-map').focus();const start=performance.now();await page.keyboard.press('ArrowUp');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
   assert(await page.evaluate(()=>window.__nwTwoKHost.view()===window.__nwTwoKBefore));await page.keyboard.press('e');
   const reviewApplyMs=performance.now()-start;
   const work=await page.evaluate(id=>{const h=window.__nwTwoKHost,a=h.view().document.project.world.entities.find(e=>e.id===id),b=window.__nwTwoKBefore.document.project.world.entities.find(e=>e.id===id);if(a.geometry.transform.x!==b.geometry.transform.x||a.geometry.transform.y!==b.geometry.transform.y+1)throw Error('2K keyboard intent mismatch');window.__nwTwoKAccepted=h.view().document.project;return h.attemptWork();},input.requests.move.targetId);
   await get('nw-undo').click();await get('nw-redo').click();assert(await page.evaluate(()=>JSON.stringify(window.__nwTwoKHost.view().document.project)===JSON.stringify(window.__nwTwoKAccepted)));
   result.viewports.push({width,height:900,pointerSelection:true,pan:true,zoom:true,keyboardIntent:true,exactReplay:true,reviewApplyMs,work});
  }
  result.workflows=await page.evaluate(async()=>{
   const h=window.__nwTwoKHost,a=window.Mappo,{archive,requests}=window.__nwTwoKInput,rows=[],stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),eq=(x,y)=>stable(x)===stable(y),check=(v,s)=>{if(!v)throw Error('2K mounted '+s);},frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   for(const kind of ['direct','access','copy']){
    const times={},presentation={},measure=async(k,fn)=>{let t=performance.now();const out=fn();times[k]=performance.now()-t;t=performance.now();await frame();presentation[k]=performance.now()-t;return out;};
    await measure('open',()=>a.world.importArchive({text:archive,replace:true}));const base=h.view(),history=h.history(),request=kind==='copy'?requests.copy:{operation:'translate',...requests.move,...(kind==='direct'?{dx:0,dy:1}:{})};
    let r=await measure('firstReview',()=>a.edit.preview(request));check(h.view()===base&&eq(h.history(),history),'Review atomicity');a.edit.cancel(r.reviewId);check(h.view()===base&&eq(h.history(),history),'Cancel atomicity');
    r=await measure('repeatReview',()=>a.edit.preview(request));let consent=false;try{a.edit.apply(r.reviewId,[]);}catch(e){if(e.diagnostic?.code!=='CONSENT_REQUIRED')throw e;consent=true;}check(consent&&h.view()===base&&eq(h.history(),history),'Consent atomicity');
    r=a.edit.preview(request);await measure('apply',()=>a.edit.apply(r.reviewId,r.effects.map(e=>e.id)));const after=h.view().document.project,work=h.attemptWork();
    const oracle=window.__nwTwoKOriginalDecode(new TextEncoder().encode(JSON.stringify({...h.view().document,project:after})));check(eq(oracle.project,after),'Fresh original oracle');
    await measure('undo',()=>a.edit.undo());const undoWork=h.historyWork(),expected=structuredClone(base.document.project);expected.world.allocation=after.world.allocation;check(eq(h.view().document.project,expected),'Undo/consumed allocation');
    await measure('redo',()=>a.edit.redo());const redoWork=h.historyWork();check(eq(h.view().document.project,after),'Redo exactness');
    const saved=await measure('save',()=>a.world.exportArchive());await measure('reopen',()=>a.world.importArchive({text:saved,replace:true}));check(h.history().undo===0&&h.history().redo===0,'History reset');
    const sort=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((x,y)=>x.id<y.id?-1:1),relations:[...p.world.relations].sort((x,y)=>x.id<y.id?-1:1)}});check(eq(sort(h.view().document.project),sort(after)),'Save/reopen equality');
    rows.push({kind,status:'passed',times,presentation,work,undoWork,redoWork,independent:{status:'passed',work:oracle.work},cancel:true,consent:true,archiveBytes:new TextEncoder().encode(saved).length,reopened:true});
   }return rows;
  });
  if(breakthrough)result.breakthrough=await qualifyBreakthroughMounted(page,input);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);result.offline=true;result.errors=errors;result.network=network;verifyTwoThousandBrowserReceipt(result,{source:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,artifactSha256:createHash('sha256').update(original).digest('hex'),candidateSha256:createHash('sha256').update(html).digest('hex'),inputSha256:createHash('sha256').update(archive).digest('hex')});
  if(breakthrough)verifyBreakthroughBrowserReceipt(result,{source:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,artifactSha256:createHash('sha256').update(original).digest('hex'),candidateSha256:createHash('sha256').update(html).digest('hex'),inputSha256:createHash('sha256').update(archive).digest('hex')});
  const prefix=breakthrough?'breakthrough-':'two-thousand-';
  await page.screenshot({path:new URL(prefix+engine+'.png',dir).pathname});
  await writeFile(new URL(prefix+engine+'.json',dir),JSON.stringify(result,null,2)+'\n');console.log((breakthrough?'ROYAL_BREAKTHROUGH_BROWSER ':'ROYAL_TWO_THOUSAND_BROWSER ')+JSON.stringify(result));
 }catch(error){result.status='failed';result.failure={message:String(error.message).slice(0,1000)};result.errors=errors;result.network=network;await writeFile(new URL((breakthrough?'breakthrough-':'two-thousand-')+engine+'-failed.json',dir),JSON.stringify(result,null,2)+'\n');await page.screenshot({path:new URL((breakthrough?'breakthrough-':'two-thousand-')+engine+'-failed.png',dir).pathname}).catch(()=>{});throw error;}finally{await page.close();}
 assert.equal(createHash('sha256').update(await readFile(new URL('mappo-new-world.html',dir))).digest('hex'),result.artifactSha256);return result;
}

export function verifyTwoThousandBrowserReceipt(r,identity){
 const fail=()=>{throw Error('Incomplete2Kbrowser qualification');};
 const integer=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
 if(!identity||!Object.keys(identity).every(k=>r?.[k]===identity[k])||!['source','runId','attempt','engine','artifactSha256','candidateSha256','inputSha256'].every(k=>Object.hasOwn(identity,k))||typeof r.source!=='string'||!/^[a-f0-9]{40}$/.test(r.source)||r.counts?.buildings!==2048||r.counts.entities!==8191||r.counts.relations!==8448||r.qualifiedControl?.entities!==8191||r.qualifiedControl?.relations!==8448)fail();
 if(r?.version!==1||!['chromium','firefox'].includes(r.engine)||r.buildings!==2048||r.columns!==4||r.offline!==true||r.errors?.length!==0||r.network?.length!==0||![r.artifactSha256,r.candidateSha256,r.inputSha256].every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x))||r.qualifiedControl?.buildings!==2048)fail();
 if(r.candidateAdmission?.buildings!==2048||r.candidateAdmission.entities!==8191||r.candidateAdmission.relations!==8448||!integer(r.candidateAdmission.colors,1000000)||r.candidateAdmission.colors<4)fail();
 if(r.viewports?.length!==2||r.viewports.map(v=>v.width).join(',')!=='1600,2560')fail();
 for(const v of r.viewports)if(v.height!==900||!['pointerSelection','pan','zoom','keyboardIntent','exactReplay'].every(k=>v[k]===true)||!v.work?.review?.success||!v.work?.apply?.success||v.work.review.limit!==2000000||v.work.apply.limit!==4000000||!integer(v.work.review.spent,2000000)||!integer(v.work.apply.spent,4000000))fail();
 if(r.workflows?.length!==3||r.workflows.map(x=>x.kind).join(',')!=='direct,access,copy')fail();
 for(const row of r.workflows){if(row.status!=='passed'||!['cancel','consent','reopened'].every(k=>row[k]===true)||row.independent?.status!=='passed'||row.independent.work.limit!==6000000||!integer(row.independent.work.spent,6000000)||!integer(row.archiveBytes,20971520))fail();for(const [k,limit]of [['review',2000000],['apply',4000000]])if(!row.work?.[k]?.success||row.work[k].limit!==limit||!integer(row.work[k].spent,limit))fail();for(const k of ['undoWork','redoWork'])if(!row[k]?.success||row[k].limit!==4000000||!integer(row[k].spent,4000000))fail();}
 return true;
}

export const BREAKTHROUGH_STRUCTURE_OPTIONS=Object.freeze({...TWO_K_REDO_OPTIONS,broadStructure:true});
export const BREAKTHROUGH_SCRIBE_OPTIONS=Object.freeze({...BREAKTHROUGH_STRUCTURE_OPTIONS,broadScribe:true});

export async function measureBreakthroughCensus({options=TWO_K_REDO_OPTIONS,ids=null,buildings=2048}={}){
 assert([32,2048].includes(buildings));const runtime=await accelerationLawFactory({...options,operationCensus:true}),input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true}),bytes=new TextEncoder().encode(JSON.stringify(input.document)),rows=[];
 const existing=new Set(['direct-near','direct-middle','direct-far','copy-functional','access-repair','group-copy-parcels-2','group-copy-parcels-8','group-copy-parcels-32']);
 const cases=twoThousandOperationCases(input).filter(c=>ids?ids.includes(c.id):!existing.has(c.id));
 for(const spec of cases){const pair=[];for(const observed of [false,true]){
  let n=650000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(bytes);const phases={};let review;
  for(const phase of ['review','apply']){if(phase==='apply'&&!review)break;const before=h.view(),history=h.history(),run=()=>phase==='review'?h[spec.method](spec.request,...spec.args):h.applyMove(review,review.effects.map(e=>e.id));let diagnostic=null;const start=performance.now();try{const value=observed?runtime.observe(run).value:run();if(phase==='review')review=value;}catch(e){diagnostic=runtime.diagnostic(e);if(!diagnostic||diagnostic.code==='INTERNAL_VERIFICATION_DEFECT')throw e;assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}phases[phase]={status:diagnostic?'refused':'passed',diagnostic,elapsedMs:performance.now()-start,work:h.attemptWork(),preparation:h.preparationWork(),...(observed?{observation:runtime.observations()}: {})};}
  pair.push({observed,phases});
 }assert.deepEqual(Object.keys(pair[0].phases),Object.keys(pair[1].phases));for(const [phase,a]of Object.entries(pair[0].phases)){const b=pair[1].phases[phase];assert.deepEqual(b.work,a.work);assert.deepEqual(b.diagnostic,a.diagnostic);assert.deepEqual(a.preparation&&{...a.preparation,ms:0},b.preparation&&{...b.preparation,ms:0});b.overhead={signedDifferenceMs:b.elapsedMs-a.elapsedMs,ratio:b.elapsedMs/a.elapsedMs,samples:1};}rows.push({id:spec.id,request:spec.request,pair});}
 return {version:1,source:process.env.GITHUB_SHA??null,buildings,columns:4,options:runtime.options,scope:'Matched separate quiet/observed hosts;charged work and typed refusal parity;inclusive spans overlap;preparation6M separate from edit2M/4M;single samples not stable latency',rows};
}

// Full-family experiments remain detached/unselected. Only the measured
// split benefit is selected; other entry kinds retain the prior defaults.
export const BREAKTHROUGH_OPTIONS=Object.freeze({...TWO_K_REDO_OPTIONS,splitStructure:true,splitScribe:true});

export const BREAKTHROUGH_B_GRID_OPTIONS=Object.freeze({...BREAKTHROUGH_OPTIONS,transformScopes:true});
export const BREAKTHROUGH_B_LAW_OPTIONS=Object.freeze({...BREAKTHROUGH_B_GRID_OPTIONS,transformLaw:true});
export const BREAKTHROUGH_B_EQUAL_OPTIONS=Object.freeze({...BREAKTHROUGH_B_LAW_OPTIONS,transformEquality:true});
export const BREAKTHROUGH_B_OPTIONS=Object.freeze({...BREAKTHROUGH_B_EQUAL_OPTIONS,rotationPreflight:true});
export const BREAKTHROUGH_C_OPTIONS=Object.freeze({...BREAKTHROUGH_B_OPTIONS,infrastructureScopes:true,structuralShapes:true});

// Preserve JSON equality (including property order and numeric zero), but
// stop at identical children. Unsafe/non-JSON shapes use the original writer.
const NW_BREAKTHROUGH_EQUAL=String.raw`function nwRotationEditEqual(a,b,m){
 const unsafe=Symbol('fallback');
 const equal=(x,y,depth)=>{
  m.spend();if(x===y)return true;if(depth>64)return unsafe;
  if(x===null||y===null||typeof x!==typeof y)return unsafe;
  if(typeof x!=='object')return ['string','boolean'].includes(typeof x)||typeof x==='number'&&Number.isFinite(x)&&Number.isFinite(y)?false:unsafe;
  const ax=Array.isArray(x),ay=Array.isArray(y);if(ax!==ay)return unsafe;
  if(ax?Object.getPrototypeOf(x)!==Array.prototype||Object.getPrototypeOf(y)!==Array.prototype:![Object.prototype,null].includes(Object.getPrototypeOf(x))||![Object.prototype,null].includes(Object.getPrototypeOf(y)))return unsafe;
  const kx=Reflect.ownKeys(x),ky=Reflect.ownKeys(y);m.spend(1+kx.length+ky.length);
  if(kx.some(k=>typeof k!=='string')||ky.some(k=>typeof k!=='string'))return unsafe;
  const dx=Object.getOwnPropertyDescriptors(x),dy=Object.getOwnPropertyDescriptors(y),json=(ks,ds)=>ks.every(k=>{const d=ds[k];return Object.hasOwn(d,'value')&&(ax&&k==='length'||d.enumerable)&&!['undefined','function','symbol','bigint'].includes(typeof d.value)&&k!=='toJSON';});
  if(!json(kx,dx)||!json(ky,dy))return unsafe;
  if(ax){if(kx.length!==x.length+1||ky.length!==y.length+1)return unsafe;if(x.length!==y.length)return false;for(let i=0;i<x.length;i++){m.spend();if(!Object.hasOwn(dx,String(i))||!Object.hasOwn(dy,String(i)))return unsafe;const r=equal(dx[i].value,dy[i].value,depth+1);if(r!==true)return r;}return true;}
  if(kx.length!==ky.length)return unsafe;for(let i=0;i<kx.length;i++){m.spend();if(kx[i]!==ky[i])return unsafe;const r=equal(dx[kx[i]].value,dy[ky[i]].value,depth+1);if(r!==true)return r;}return true;
 };
 const result=equal(a,b,0);if(result!==unsafe)return result;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
`;

export async function measureBreakthroughBHistory(){
 const rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=710000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const snapshots=[h.view().document.project],rows=[],cases=twoThousandOperationCases(input),ids=['group-buildings-2','rotate-parcel-15','resize-parcel','vertex-parcel','copy-functional','direct-far'];
 for(const id of ids){const c=cases.find(x=>x.id===id),before=h.view(),r=h[c.method](c.request,...c.args);assert.equal(h.view(),before);h.applyMove(r,r.effects.map(e=>e.id));snapshots.push(h.view().document.project);rows.push({id,work:h.attemptWork(),history:h.history()});assert(h.history().bytes<=16777216&&h.history().limit===32);}
 const retained=h.history().undo,allocation=h.view().document.project.world.allocation,replays=[];
 for(const direction of ['undo','redo'])for(let i=0;i<retained;i++){h[direction]();const index=direction==='undo'?snapshots.length-2-i:snapshots.length-retained+i,expected=structuredClone(snapshots[index]);expected.world.allocation=allocation;assert.deepEqual(h.view().document.project,expected);replays.push({direction,work:h.historyWork(),history:h.history()});}
 const m=oracle.meter(),verified=oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(h.view().document)),m,'grid');assert.deepEqual(verified.document.project,h.view().document.project);
 return {version:1,source:process.env.GITHUB_SHA??null,buildings:2048,columns:4,rows,retained,evicted:rows.length-retained,replays,independent:{spent:m.snapshot().spent,limit:6000000,passed:true},scope:'Six mixed new-family/core edits;all retained entries replay;byte eviction and consumed allocation;ordinary original law'};
}

// Only context-free record shapes are reused in this invocation. Allocator
// membership, duplicate identity, endpoint kinds and policies always rerun.
const NW_BREAKTHROUGH_STRUCTURAL_SHAPES=String.raw`export function nwBeginInfrastructureStructure(m){
 const close=nwBeginOwnedStructure(m),s=nwOwnedScope(m);s.infrastructure=true;s.geometryShapes=new WeakMap();s.payloadShapes=new WeakMap();s.relationShapes=new WeakSet();return close;
}
function nwGeometry(g,kind,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalGeometry(g,kind,m);
 m.spend();if(s.geometryShapes.get(g)===kind)return;
 nwOwnedOriginalGeometry(g,kind,m);if(s.active&&Object.isFrozen(g))s.geometryShapes.set(g,kind);
}
function nwPayload(p,kind,allocation,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalPayload(p,kind,allocation,m);
 m.spend();if(s.payloadShapes.get(p)===kind){if(kind==='road'){nwAddressIn(p.startId,allocation);nwAddressIn(p.endId,allocation);}return;}
 nwOwnedOriginalPayload(p,kind,allocation,m);if(s.active&&Object.isFrozen(p))s.payloadShapes.set(p,kind);
}
function nwRelation(r,allocation,m){
 const s=nwOwnedScope(m);if(!s?.infrastructure)return nwOwnedOriginalRelation(r,allocation,m);
 m.spend();if(s.relationShapes.has(r)){nwAddressIn(r.id,allocation);nwAddressIn(r.sourceId,allocation);nwAddressIn(r.targetId,allocation);return;}
 nwOwnedOriginalRelation(r,allocation,m);if(s.active&&Object.isFrozen(r))s.relationShapes.add(r);
}
`;

export function breakthroughPublicRequest(spec){
 const q={...spec.request};
 if(spec.method==='previewCoordinated')q.operation='translate';
 if(spec.method==='previewMove')q.operation='translate-direct';
 if(spec.method==='previewGroup'){q.allowClearance=spec.args[0]===true;q.directOnly=spec.args[1]===true;}
 if(spec.method==='previewLand'&&q.operation==='create')q.operation='land-create';
 return q;
}

export async function measureBreakthroughDHistory({buildings=2048,captureFailure=false,candidateOptions=BREAKTHROUGH_C_OPTIONS,beforeLast=null,runtime=null}={}){
 assert([32,2048].includes(buildings));const rt=runtime??await accelerationLawFactory({...candidateOptions,operationCensus:captureFailure}),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true});let n=740000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'}),bytes=new TextEncoder().encode(JSON.stringify(input.document));h.open(bytes);
 const ids=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create','copy-functional','direct-far'],snapshots=[h.view().document.project],rows=[],replays=[],blocked=[];
 const clock=run=>{const t=performance.now(),value=run();return {value,ms:performance.now()-t};};
 for(const [index,id]of ids.entries()){
  const c=twoThousandOperationCases({...input,document:{...input.document,project:h.view().document.project}}).find(c=>c.id===id),q=c.request,offset=10000+index*1000;
  if(['land-create','container-create'].includes(id))Object.assign(q,{minX:offset,minY:offset,maxX:offset+10,maxY:offset+10});
  if(id==='junction-create')Object.assign(q,{x:offset,y:offset});
  if(id==='road-draw')q.nodes=[{x:offset,y:offset},{x:offset+40,y:offset}];
  if(index===ids.length-1&&beforeLast!==null){assert.equal(typeof beforeLast,'function');beforeLast(h.view().document,c);}
  const previewOp=()=>{try{return captureFailure?rt.observe(()=>h[c.method](q,...c.args)).value:h[c.method](q,...c.args);}catch(e){e.message=id+': '+e.message;if(captureFailure){e.researchArchive=h.save();e.researchRows=rows;e.researchTrace={preparation:h.preparationWork(),work:h.attemptWork(),observation:rt.observations()};}throw e;}};const before=h.view(),history=h.history();let preview;try{preview=clock(previewOp);}catch(e){if(rt.diagnostic(e)?.code!=='RESOURCE_EXHAUSTED')throw e;assert.equal(h.view(),before);assert.deepEqual(h.history(),history);const m=oracle.meter();assert.deepEqual(oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(before.document)),m,'grid').document.project,before.document.project);blocked.push({id,request:q,status:'refused',diagnostic:rt.diagnostic(e),work:h.attemptWork(),preparation:h.preparationWork(),atomic:true,independentAccepted:{status:'passed',limit:6000000,...m.snapshot()}});break;}assert.equal(h.view(),before);assert.deepEqual(h.history(),history);h.cancelMove();assert.equal(h.view(),before);
  const repeat=clock(previewOp),apply=clock(()=>h.applyMove(repeat.value,repeat.value.effects.map(e=>e.id)));snapshots.push(h.view().document.project);
  assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16777216);assert(h.history().bytes<=16777216);rows.push({id,request:q,times:{firstReview:preview.ms,repeatReview:repeat.ms,apply:apply.ms},work:h.attemptWork(),history:h.history()});
 }
 const retained=h.history().undo,allocation=h.view().document.project.world.allocation;
 for(const direction of ['undo','redo'])for(let i=0;i<retained;i++){const timed=clock(()=>h[direction]()),index=direction==='undo'?snapshots.length-2-i:snapshots.length-retained+i,expected=structuredClone(snapshots[index]);expected.world.allocation=allocation;assert.deepEqual(h.view().document.project,expected);assert(h.historyWork().success);replays.push({direction,ms:timed.ms,work:h.historyWork(),history:h.history()});}
 const refusal=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>rt.diagnostic(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 let q=twoThousandOperationCases(input).find(c=>c.id==='direct-far').request,r=h.previewCoordinated(q);refusal(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');r=h.previewCoordinated(q);h.cancelMove();refusal(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');
 h.undo();r=h.previewCoordinated(q);h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().redo,0);assert.deepEqual(h.view().document.project.world.allocation,allocation);
 refusal(()=>h.open(new TextEncoder().encode('{"format":1,"format":2}')),'INVALID_INPUT');const accepted=h.view().document.project,saved=h.save();h.open(saved);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);
 const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});assert.deepEqual(sorted(h.view().document.project),sorted(accepted));
 const m=oracle.meter(),fresh=oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(h.view().document)),m,'grid');assert.deepEqual(fresh.document.project,h.view().document.project);
 return {version:1,status:blocked.length?'partial':'passed',source:process.env.GITHUB_SHA??null,buildings,counts:input.counts,options:rt.options,planned:ids.length,attempted:rows.length+blocked.length,rows,blocked,retained,evicted:rows.length-retained,replays,branch:true,consent:true,stale:true,invalidImport:true,reopened:true,archiveBytes:saved.length,independent:{status:'passed',limit:6000000,...m.snapshot()},scope:'15requested mixed-family edits;refusals are unqualified gaps;real byte eviction;all retained exact replay;consumed allocation;branch/stale/consent/import;fresh original law;no activation'};
}

export function breakthroughBrowserRequested(event,sha){
 return typeof sha==='string'&&/^[a-f0-9]{40}$/.test(sha)&&event?.after===sha&&event?.ref==='refs/heads/feature/new-world-native-foundation'&&typeof event.head_commit?.message==='string'&&event.head_commit.message.includes('[royal-breakthrough-browser]');
}
export async function qualifyBreakthroughBrowser(browser,engine,dir){return qualifyTwoThousandBrowser(browser,engine,dir,{breakthrough:true});}

// Runs through the actual mounted public API. All complete worlds stay in
// that browser; only scalar receipts leave it. Geometry is never duplicated.
export async function runBreakthroughMountedOperation(a,h,spec,decode){
 const stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),eq=(x,y)=>stable(x)===stable(y),check=(v,s)=>{if(!v)throw Error('Breakthrough '+spec.id+': '+s);},times={},presentation={},frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),measure=async(k,run)=>{let t=performance.now();const value=run();times[k]=performance.now()-t;t=performance.now();await frame();presentation[k]=performance.now()-t;return value;};
 const before=h.view(),history=h.history(),preview=()=>a.edit.preview(spec.publicRequest,spec.method==='previewVertex'?a.edit.vertexReference():undefined),refusal=(run,code)=>{let caught=false;try{run();}catch(e){if(e.diagnostic?.code!==code)throw e;caught=true;}check(caught&&h.view()===before&&eq(h.history(),history),code+' atomicity');};
 let r=await measure('firstReview',preview);check(h.view()===before&&eq(h.history(),history),'Review atomicity');a.edit.cancel(r.reviewId);check(h.view()===before&&eq(h.history(),history),'Cancel atomicity');refusal(()=>a.edit.apply(r.reviewId,r.effects.map(e=>e.id)),'STALE_REVIEW');
 r=await measure('repeatReview',preview);refusal(()=>a.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED');r=preview();await measure('apply',()=>a.edit.apply(r.reviewId,r.effects.map(e=>e.id)));
 const after=h.view().document.project,work=h.attemptWork(),fresh=decode(new TextEncoder().encode(JSON.stringify(h.view().document)));check(eq(fresh.project,after),'fresh original law');
 await measure('undo',()=>a.edit.undo());const undoWork=h.historyWork(),expected=structuredClone(before.document.project);expected.world.allocation=after.world.allocation;check(eq(h.view().document.project,expected),'Undo/consumed allocation');
 await measure('redo',()=>a.edit.redo());const redoWork=h.historyWork();check(eq(h.view().document.project,after),'Redo exactness');
 const saved=await measure('save',()=>a.world.exportArchive());await measure('reopen',()=>a.world.importArchive({text:saved,replace:true}));const canonical=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((x,y)=>x.id<y.id?-1:1),relations:[...p.world.relations].sort((x,y)=>x.id<y.id?-1:1)}});check(eq(canonical(h.view().document.project),canonical(after)),'Save/reopen equality');check(h.history().undo===0&&h.history().redo===0,'reopen history');
 return {id:spec.id,status:'passed',times,presentation,cancel:true,consent:true,stale:true,reopened:true,archiveBytes:new TextEncoder().encode(saved).length,effects:r.effects.length,work,undoWork,redoWork,independent:{status:'passed',work:fresh.work}};
}

export async function qualifyBreakthroughMounted(page,input){
 await page.setViewportSize({width:1600,height:900});
 const cases=twoThousandOperationCases(input).map(spec=>({...spec,publicRequest:breakthroughPublicRequest(spec)})),workflows=[];
 for(const spec of cases){await page.evaluate(()=>window.Mappo.world.importArchive({text:window.__nwTwoKInput.archive,replace:true}));const row=await page.evaluate(async({spec,code})=>{const run=(0,eval)('('+code+')');return run(window.Mappo,window.__nwTwoKHost,spec,window.__nwTwoKOriginalDecode);},{spec,code:runBreakthroughMountedOperation.toString()});workflows.push(row);}
 const controls=await qualifyBreakthroughControls(page,input,cases);
 return {version:1,profile:'royal-breakthrough-c',rectangles:false,apiViewport:{width:1600,height:900},workflows,controls};
}

export function verifyBreakthroughBrowserReceipt(r,identity){
 const fail=()=>{throw Error('Incomplete breakthrough browser qualification');},integer=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max,b=r?.breakthrough;
 // Preserve the complete original mounted core contract as a prerequisite.
 try{verifyTwoThousandBrowserReceipt(r,identity);}catch{fail();}
 const ids=['direct-near','direct-middle','direct-far','copy-functional','access-repair','group-buildings-2','group-copy-parcels-2','group-buildings-8','group-copy-parcels-8','group-buildings-32','group-copy-parcels-32','rotate-parcel-90','rotate-parcel-180','rotate-parcel-270','rotate-parcel-15','rotate-building-90','resize-parcel','vertex-parcel','edge-parcel','corner-parcel','split-local','split-connector','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create'];
 if(b?.version!==1||b.profile!=='royal-breakthrough-c'||b.rectangles!==false||b.apiViewport?.width!==1600||b.apiViewport?.height!==900||b.workflows?.length!==ids.length||b.workflows.some((x,i)=>x.id!==ids[i]))fail();
 for(const x of b.workflows){if(x.status!=='passed'||!['cancel','consent','stale','reopened'].every(k=>x[k]===true)||!integer(x.effects,19456)||x.effects<1||!integer(x.archiveBytes,20971520)||x.independent?.status!=='passed'||x.independent.work?.limit!==6000000||!integer(x.independent.work?.spent,6000000))fail();for(const [k,limit]of [['review',2000000],['apply',4000000]])if(x.work?.[k]?.success!==true||x.work[k].limit!==limit||!integer(x.work[k].spent,limit))fail();for(const k of ['undoWork','redoWork'])if(x[k]?.success!==true||x[k].limit!==4000000||!integer(x[k].spent,4000000))fail();for(const k of ['firstReview','repeatReview','apply','undo','redo','save','reopen'])if(!Number.isFinite(x.times?.[k])||x.times[k]<0||!Number.isFinite(x.presentation?.[k])||x.presentation[k]<0)fail();}
 const expected=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','land-create','move-region'];
 if(b.controls?.length!==expected.length||b.controls.some((x,i)=>x.id!==expected[i]||x.width!==2560||x.height!==900||x.actualControls!==true||x.apply!==true||x.cancel!==true||x.exactReplay!==true||x.independent?.status!=='passed'||x.independent.work?.limit!==6000000||!integer(x.independent.work?.spent,6000000)))fail();
 for(const x of b.controls){if(!Number.isFinite(x.reviewApplyMs)||x.reviewApplyMs<0)fail();for(const k of ['undoWork','redoWork'])if(x[k]?.success!==true||x[k].limit!==4000000||!integer(x[k].spent,4000000))fail();}
 for(const x of b.controls)for(const [k,limit]of [['review',2000000],['apply',4000000]])if(x.work?.[k]?.success!==true||x.work[k].limit!==limit||!integer(x.work[k].spent,limit))fail();
 return true;
}

export async function qualifyBreakthroughControls(page,input,cases){
 const get=id=>page.locator('#'+id),ids=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','land-create','move-region'],rows=[];
 await page.setViewportSize({width:2560,height:900});
 const reveal=async id=>{const target=get(id),parents=target.locator('xpath=ancestor::details');for(let i=0;i<await parents.count();i++){const parent=parents.nth(i);if(!await parent.evaluate(e=>e.open))await parent.locator(':scope > summary').click();}assert(await target.isVisible(),'Control hidden: '+id);return target;};
 for(const id of ids){
  const spec=cases.find(c=>c.id===id);
  await page.evaluate(spec=>{const a=window.Mappo,h=window.__nwTwoKHost;a.world.importArchive({text:window.__nwTwoKInput.archive,replace:true});const r=a.edit.preview(spec.publicRequest,spec.method==='previewVertex'?a.edit.vertexReference():undefined);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));window.__nwDExpected=h.view().document.project;a.world.importArchive({text:window.__nwTwoKInput.archive,replace:true});const prime=a.edit.preview(spec.publicRequest,spec.method==='previewVertex'?a.edit.vertexReference():undefined);a.edit.cancel(prime.reviewId);window.__nwDControlBase=h.view();},spec);
  await get('nw-tool-select').click();if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
  const prepare=async()=>{
   const q=spec.request;
   if(id.startsWith('group-')||id==='move-region'){await (await reveal('nw-dx')).fill(String(q.dx));await (await reveal('nw-dy')).fill(String(q.dy));return 'nw-preview';}
   if(id==='rotate-parcel-15'){await (await reveal('nw-angle')).fill(String(q.angleDegrees));return 'nw-rotate';}
   if(id==='resize-parcel'){await (await reveal('nw-scale-factor')).fill(String(q.factor));return 'nw-resize';}
   if(id==='vertex-parcel'){await get('nw-tool-vertices').click();await (await reveal('nw-vertex-mode')).selectOption('points');await (await reveal('nw-vertex-index')).selectOption('p:0:0:0');await (await reveal('nw-vertex-dx')).fill(String(q.dx));await (await reveal('nw-vertex-dy')).fill(String(q.dy));return 'nw-vertex-move';}
   if(id==='split-local'){await get('nw-tool-road-topology').click();await (await reveal('nw-road-split-distance')).fill(String(q.distance));return 'nw-road-split';}
   if(id==='road-width'){await get('nw-tool-road-shape').click();await (await reveal('nw-road-edit-width')).fill(String(q.width));return 'nw-road-width-preview';}
   if(id==='road-bend'){await get('nw-tool-road-shape').click();await (await reveal('nw-road-interior')).fill(q.interior.map(p=>p.x+','+p.y).join('\n'));return 'nw-road-reshape';}
   await get('nw-tool-land').click();await (await reveal('nw-land-operation')).selectOption('create');for(const [field,value]of [['minx',q.minX],['miny',q.minY],['maxx',q.maxX],['maxy',q.maxY]])await (await reveal('nw-land-'+field)).fill(String(value));return 'nw-land-preview';
  };
  let button=await prepare();await (await reveal(button)).click();assert(await get('nw-apply').isEnabled(),id+': '+await get('nw-status').textContent());assert(await page.evaluate(()=>window.__nwTwoKHost.view()===window.__nwDControlBase));await get('nw-cancel').click();assert(await page.evaluate(()=>window.__nwTwoKHost.view()===window.__nwDControlBase));
  button=await prepare();const start=performance.now();await (await reveal(button)).click();assert(await get('nw-apply').isEnabled(),id+': '+await get('nw-status').textContent());await get('nw-apply').click();const reviewApplyMs=performance.now()-start;
  const beforeReplay=await page.evaluate(()=>{const h=window.__nwTwoKHost,stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),after=h.view().document.project;if(stable(after)!==stable(window.__nwDExpected))throw Error('Control differs from exact public intent');window.__nwDAfter=after;const fresh=window.__nwTwoKOriginalDecode(new TextEncoder().encode(JSON.stringify(h.view().document)));if(stable(fresh.project)!==stable(after))throw Error('Control original law differs');return {work:h.attemptWork(),independent:{status:'passed',work:fresh.work}};});
  await get('nw-undo').click();const undoWork=await page.evaluate(()=>{const h=window.__nwTwoKHost,expected=structuredClone(window.__nwDControlBase.document.project);expected.world.allocation=window.__nwDAfter.world.allocation;if(JSON.stringify(h.view().document.project)!==JSON.stringify(expected))throw Error('Control Undo differs');return h.historyWork();});await get('nw-redo').click();const redoWork=await page.evaluate(()=>{const h=window.__nwTwoKHost;if(JSON.stringify(h.view().document.project)!==JSON.stringify(window.__nwDAfter))throw Error('Control Redo differs');return h.historyWork();});
  rows.push({id,width:2560,height:900,actualControls:true,apply:true,cancel:true,exactReplay:true,reviewApplyMs,undoWork,redoWork,...beforeReplay});
 }
 return rows;
}

export const BREAKTHROUGH_E_OPTIONS=Object.freeze({...BREAKTHROUGH_C_OPTIONS,routeProofInventory:true});

export function mixedCopyBrowserRequested(event,sha){
 return typeof sha==='string'&&/^[a-f0-9]{40}$/.test(sha)&&event?.after===sha&&event?.ref==='refs/heads/feature/new-world-native-foundation'&&typeof event.head_commit?.message==='string'&&event.head_commit.message.includes('[royal-mixed-copy-browser]');
}
let mixedCopyBrowserInput=null;
async function prepareMixedCopyBrowserInput(){
 if(!mixedCopyBrowserInput)mixedCopyBrowserInput=(async()=>{let document,spec;const control=await measureBreakthroughDHistory({beforeLast:(d,c)=>{document=d;spec=c;}});assert.equal(control.status,'partial');assert.equal(control.rows.length,14);assert.equal(control.blocked.length,1);assert.equal(spec.request.targetId,'e:00000000000000000000000000000002:16713');return {archive:JSON.stringify(document),spec:{...spec,id:'mixed-copy-move',publicRequest:breakthroughPublicRequest(spec)},counts:{buildings:document.project.world.entities.filter(e=>e.kind==='building').length,entities:document.project.world.entities.length,relations:document.project.world.relations.length}};})();
 return mixedCopyBrowserInput;
}
export async function qualifyMixedCopyBrowser(browser,engine,dir){
 assert(['chromium','firefox'].includes(engine));const input=await prepareMixedCopyBrowserInput(),original=await readFile(new URL('mappo-new-world.html',dir),'utf8'),controlHtml=await twoThousandMountedHtml(original,{candidateOptions:BREAKTHROUGH_C_OPTIONS}),candidateHtml=await twoThousandMountedHtml(original,{candidateOptions:BREAKTHROUGH_E_OPTIONS}),hash=s=>createHash('sha256').update(s).digest('hex');
 await writeFile(new URL('mixed-copy-control.html',dir),controlHtml);await writeFile(new URL('mixed-copy-candidate.html',dir),candidateHtml);
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true}),errors=[],network=[],r={version:1,source:process.env.GITHUB_SHA??null,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,artifactSha256:hash(original),controlSha256:hash(controlHtml),candidateSha256:hash(candidateHtml),inputSha256:hash(input.archive),targetId:input.spec.request.targetId,counts:input.counts,initialBuildings:2048,priorMixedEdits:14,workflows:[],controls:[]};page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))network.push(q.url());});
 try{
  await page.goto(new URL('mappo-new-world.html',dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');r.qualifiedAdmission=await page.evaluate(text=>{window.Mappo.world.importArchive({text,replace:true});const w=window.Mappo.world.getSnapshot().project.world;return {buildings:w.entities.filter(e=>e.kind==='building').length,entities:w.entities.length,relations:w.relations.length};},input.archive);assert.deepEqual(r.qualifiedAdmission,input.counts);
  await page.goto(new URL('mixed-copy-control.html',dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');r.control=await page.evaluate(({archive,spec})=>{const a=window.Mappo,h=window.__nwTwoKHost;a.world.importArchive({text:archive,replace:true});const before=h.view(),history=JSON.stringify(h.history());let diagnostic;try{a.edit.preview(spec.publicRequest);}catch(e){diagnostic=e.diagnostic;}if(diagnostic?.code!=='RESOURCE_EXHAUSTED'||h.view()!==before||JSON.stringify(h.history())!==history)throw Error('Mixed C control must refuse atomically');return {status:'refused',code:diagnostic.code,atomic:true,work:h.attemptWork()};},{archive:input.archive,spec:input.spec});
  await page.goto(new URL('mixed-copy-candidate.html',dir).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await page.evaluate(text=>{window.__nwMixedArchive=text;},input.archive);const get=id=>page.locator('#'+id);
  for(const width of [1600,2560]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>window.Mappo.world.importArchive({text:window.__nwMixedArchive,replace:true}));const row=await page.evaluate(async({spec,code})=>{const run=(0,eval)('('+code+')'),out=await run(window.Mappo,window.__nwTwoKHost,spec,window.__nwTwoKOriginalDecode);window.__nwMixedExpected=window.__nwTwoKHost.view().document.project;return out;},{spec:input.spec,code:runBreakthroughMountedOperation.toString()});r.workflows.push({...row,width,height:900});
   await page.evaluate(q=>{const a=window.Mappo;a.world.importArchive({text:window.__nwMixedArchive,replace:true});window.__nwMixedBase=window.__nwTwoKHost.view();const r=a.edit.preview(q);a.edit.cancel(r.reviewId);},input.spec.publicRequest);
   await get('nw-tool-select').click();if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();const reveal=async id=>{const target=get(id),parents=target.locator('xpath=ancestor::details');for(let i=0;i<await parents.count();i++){const parent=parents.nth(i);if(!await parent.evaluate(e=>e.open))await parent.locator(':scope > summary').click();}assert(await target.isVisible(),'Control hidden: '+id);return target;};await (await reveal('nw-dx')).fill('0');await (await reveal('nw-dy')).fill('1');await get('nw-preview').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert(await page.evaluate(()=>window.__nwTwoKHost.view()===window.__nwMixedBase));await get('nw-cancel').click();assert(await page.evaluate(()=>window.__nwTwoKHost.view()===window.__nwMixedBase));
   const start=performance.now();await get('nw-preview').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await get('nw-apply').click();const reviewApplyMs=performance.now()-start;
   const accepted=await page.evaluate(()=>{const h=window.__nwTwoKHost,p=h.view().document.project,stable=v=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x),sort=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});if(stable(sort(p))!==stable(sort(window.__nwMixedExpected)))throw Error('Mixed controls differ from exact API intent');window.__nwMixedAfter=p;const oracle=window.__nwTwoKOriginalDecode(new TextEncoder().encode(JSON.stringify(h.view().document)));if(stable(oracle.project)!==stable(p))throw Error('Mixed control independent law differs');return {work:h.attemptWork(),independent:{status:'passed',work:oracle.work}};});
   await get('nw-undo').click();const undoWork=await page.evaluate(()=>{const h=window.__nwTwoKHost;if(JSON.stringify(h.view().document.project)!==JSON.stringify(window.__nwMixedBase.document.project))throw Error('Mixed control Undo differs');return h.historyWork();});await get('nw-redo').click();const redoWork=await page.evaluate(()=>{const h=window.__nwTwoKHost;if(JSON.stringify(h.view().document.project)!==JSON.stringify(window.__nwMixedAfter))throw Error('Mixed control Redo differs');return h.historyWork();});r.controls.push({width,height:900,actualControls:true,cancel:true,apply:true,exactReplay:true,reviewApplyMs,undoWork,redoWork,...accepted});
  }
  r.offline=true;r.errors=errors;r.network=network;verifyMixedCopyBrowserReceipt(r,{source:process.env.GITHUB_SHA,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,engine,artifactSha256:hash(original),controlSha256:hash(controlHtml),candidateSha256:hash(candidateHtml),inputSha256:hash(input.archive)});await page.screenshot({path:new URL('mixed-copy-'+engine+'.png',dir).pathname});await writeFile(new URL('mixed-copy-'+engine+'.json',dir),JSON.stringify(r,null,2)+'\n');console.log('ROYAL_MIXED_COPY_BROWSER '+JSON.stringify(r));
 }catch(e){r.status='failed';r.failure=String(e.message).slice(0,1000);r.errors=errors;r.network=network;await writeFile(new URL('mixed-copy-'+engine+'-failed.json',dir),JSON.stringify(r,null,2)+'\n');throw e;}finally{await page.close();}
 assert.equal(hash(await readFile(new URL('mappo-new-world.html',dir))),r.artifactSha256);return r;
}
export function verifyMixedCopyBrowserReceipt(r,identity){
 const fail=()=>{throw Error('Incomplete mixed-copy browser qualification');},integer=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max,keys=['source','runId','attempt','engine','artifactSha256','controlSha256','candidateSha256','inputSha256'];
 if(!identity||!keys.every(k=>Object.hasOwn(identity,k)&&r?.[k]===identity[k])||!['chromium','firefox'].includes(r?.engine)||!r.source?.match(/^[a-f0-9]{40}$/)||r.version!==1||!['artifactSha256','controlSha256','candidateSha256','inputSha256'].every(k=>r[k]?.match(/^[a-f0-9]{64}$/))||r.initialBuildings!==2048||r.priorMixedEdits!==14||r.counts?.buildings!==2049||r.counts.entities!==8201||r.counts.relations!==8451||r.controlSha256===r.candidateSha256||!r.runId?.match(/^[1-9][0-9]*$/)||!r.attempt?.match(/^[1-9][0-9]*$/)||r.targetId!=='e:00000000000000000000000000000002:16713'||r.offline!==true||r.errors?.length!==0||r.network?.length!==0||JSON.stringify(r.qualifiedAdmission)!==JSON.stringify(r.counts)||r.control?.code!=='RESOURCE_EXHAUSTED'||r.control.status!=='refused'||r.control.atomic!==true||r.control.work?.review?.success!==false||r.control.work.review.limit!==2000000||!integer(r.control.work.review.spent,2000000)||r.control.work.apply!==null)fail();
 if(r.workflows?.length!==2||r.controls?.length!==2)fail();for(const rows of [r.workflows,r.controls])for(const [i,x]of rows.entries()){
  if(x.width!==[1600,2560][i]||x.height!==900||x.cancel!==true||x.independent?.status!=='passed'||x.independent.work?.limit!==6000000||!integer(x.independent.work?.spent,6000000))fail();
  for(const [key,limit]of [['review',2000000],['apply',4000000]])if(x.work?.[key]?.success!==true||x.work[key].limit!==limit||!integer(x.work[key].spent,limit))fail();for(const key of ['undoWork','redoWork'])if(x[key]?.success!==true||x[key].limit!==4000000||!integer(x[key].spent,4000000))fail();
  if(rows===r.workflows){if(x.id!=='mixed-copy-move'||x.status!=='passed'||x.consent!==true||x.stale!==true||x.reopened!==true||!integer(x.archiveBytes,20971520))fail();for(const key of ['firstReview','repeatReview','apply','undo','redo','save','reopen'])if(!Number.isFinite(x.times?.[key])||x.times[key]<0||!Number.isFinite(x.presentation?.[key])||x.presentation[key]<0)fail();}
  else if(x.actualControls!==true||x.apply!==true||x.exactReplay!==true||!Number.isFinite(x.reviewApplyMs)||x.reviewApplyMs<0)fail();
 }return true;
}

export async function mixedCopyBrowserFixture(){return prepareMixedCopyBrowserInput();}

export const BREAKTHROUGH_F_OPTIONS=Object.freeze({...BREAKTHROUGH_E_OPTIONS,tieredGrid:true,roadRepairInventory:true});

// Source-derived references for independent final verification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const hash=s=>createHash('sha256').update(s).digest('hex');

export async function currentBlockerInput(kind){const {coronationFixture,measureCoronationSession}=await import('./native-current-fixtures.mjs'),{nwCreateEditorHost}=await import('../../src/native/engine/preview-host.js'),{nwGetDiagnostic}=await import('../../src/native/engine/world-diagnostic.js'),{twoThousandOperationCases}=await import('./royal-memory-baseline.mjs');assert(['sparse','mixed-road'].includes(kind));if(kind==='sparse'){const input=await coronationFixture('sparse');return {document:input.document,spec:twoThousandOperationCases(input).find(x=>x.id==='copy-functional'),prefix:0};}let captured=null;const stop=new Error('current exact prefix captured');try{await measureCoronationSession({runtime:{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},beforeStep:(document,spec,step)=>{if(step===19){captured={document:structuredClone(document),spec:structuredClone(spec),prefix:18};throw stop;}}});}catch(e){if(e!==stop)throw e;}assert(captured);assert.equal(captured.spec.request.targetId,'e:00000000000000000000000000000002:70');assert.equal(captured.spec.request.width,6.5);return captured;}
export function currentBlockerIdentity(input,kind){const es=input.document.project.world.entities;return {kind,layout:kind==='sparse'?'sparse':'mixed',id:input.spec.id,prefix:input.prefix,inputSha256:hash(JSON.stringify(input.document)),targetId:input.spec.request.targetId??input.spec.request.targetIds[0],counts:{buildings:es.filter(e=>e.kind==='building').length,entities:es.length}};}

export async function buildCurrentReference(task){
 if(task==='mixed'){
  const {currentMixedInput}=await import('./native-current-browser.mjs');
  const mixed=await currentMixedInput();
  return {mixedInputSha256:hash(mixed.archive),targetId:mixed.spec.request.targetId};
 }
 assert.equal(task,'blockers','Unknown reference task');
 const inputs=[];
 for(const kind of ['sparse','mixed-road'])inputs.push(currentBlockerIdentity(await currentBlockerInput(kind),kind));
 return inputs;
}

export function referenceResult(worker,task){
 return new Promise((resolve,reject)=>{
  let received=false,value;
  worker.once('message',result=>{received=true;value=result;});
  worker.once('error',reject);
  worker.once('exit',code=>{
   if(code!==0||!received)reject(Error('Reference '+task+' exited without a result ('+code+')'));
   else resolve(value);
  });
 });
}

// Two bounded workers share the existing aggregation runner. Each reconstructs
// its reference from source and never reads a browser artifact or a cache.
export function startCurrentReferences(){
 const workers=[];
 const tasks=['mixed','blockers'].map(task=>{
  const worker=new Worker(new URL(import.meta.url),{workerData:{kind:'native-current-reference-v1',task},execArgv:[]});
  workers.push(worker);
  return referenceResult(worker,task);
 });
 // Attach rejection handlers immediately, even while the caller verifies other
 // evidence. finish still propagates every failure to the qualification gate.
 const result=Promise.all(tasks);
 result.catch(()=>{});
 return {finish:()=>result,close:()=>Promise.all(workers.map(worker=>worker.terminate()))};
}

if(!isMainThread&&workerData?.kind==='native-current-reference-v1'){
 assert(parentPort);
 const start=performance.now(),task=workerData?.task;
 const reference=await buildCurrentReference(task);
 console.log('RE04_REFERENCE '+JSON.stringify({task,durationMs:Math.round(performance.now()-start)}));
 parentPort.postMessage(reference);
}

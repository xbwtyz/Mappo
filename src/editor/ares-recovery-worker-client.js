// Single detached worker per request. Cancellation terminates rather than
// attempting cooperative interruption of synchronous geometry. The host
// independently owns the current binding, and must still authorize Apply.
import {aresReplayJson} from '../core/ares-diagnostic-replay.js';
import {riFreeze} from '../core/road-impact-model.js';
export function createAresRecoveryWorkerController(createWorker,getBinding,{onProgress=null}={}){
 if(typeof createWorker!=='function'||typeof getBinding!=='function')throw Error('ARES worker factory and host binding required');
 let active=null,sequence=0,disposed=false;
 const abort=()=>Object.assign(Error('ARES request canceled or superseded'),{name:'AbortError'});
 const current=request=>{const binding=getBinding();return binding&&binding.projectJson===request.projectJson&&aresReplayJson(binding.input)===aresReplayJson(request.input);};
 const settle=(task,error,value)=>{
  if(active!==task)return;
  active=null;try{task.worker?.terminate();}catch{}
  if(error)task.reject(error);else task.resolve(value);
 };
 const cancel=()=>{if(!active)return false;settle(active,abort());return true;};
 const compute=(kind,resultJson)=>{
  cancel();
  return new Promise((resolve,reject)=>{
   let task;
   try{
    if(disposed)throw Error('ARES worker controller disposed');
    if(sequence===Number.MAX_SAFE_INTEGER)throw Error('ARES worker request sequence exhausted');
    const binding=getBinding();
    if(!binding||typeof binding.projectJson!=='string'||!binding.input)throw Error('Missing ARES host binding');
    const request={version:1,requestId:++sequence,kind,projectJson:binding.projectJson,
     input:JSON.parse(aresReplayJson(binding.input)),...(kind==='replay'?{resultJson}:{})};
    if(kind==='replay'&&typeof resultJson!=='string')throw Error('Missing detached ARES result');
    task={request,worker:null,resolve,reject,lastWork:0,lastExpansions:0};active=task;
    const worker=createWorker();task.worker=worker;
    worker.addEventListener('message',({data})=>{
     if(active!==task)return;
     try{
      if(!current(request))throw abort();
      if(data?.version!==1||data.requestId!==request.requestId||data.kind!==kind||data.sessionId!==request.input.operation.sessionId)throw Error('ARES worker response binding mismatch');
      if(Object.hasOwn(data,'error'))throw Error(String(data.error));
      if(Object.hasOwn(data,'progress')){
       const p=data.progress,z=p?.stats;
       if(kind!=='search'||Object.hasOwn(data,'resultJson')||typeof p?.phase!=='string'||typeof p?.status!=='string'||
        ![z?.work,z?.expansions,z?.remainingWork,z?.remainingExpansions].every(n=>Number.isSafeInteger(n)&&n>=0)||
        z.work<task.lastWork||z.expansions<task.lastExpansions)throw Error('Invalid ARES progress');
       task.lastWork=z.work;task.lastExpansions=z.expansions;onProgress?.(riFreeze(p));return;
      }
      if(typeof data.resultJson!=='string')throw Error('Missing ARES worker result');
      const result=JSON.parse(data.resultJson);
      if(result?.authority!=='none'||typeof result.status!=='string')throw Error('Invalid detached ARES response');
      if(!current(request))throw abort();
      settle(task,null,riFreeze({resultJson:data.resultJson,result}));
     }catch(e){settle(task,e);}
    });
    worker.addEventListener('error',e=>settle(task,Error('ARES worker failed: '+(e.message??'worker error'))));
    worker.addEventListener('messageerror',()=>settle(task,Error('ARES worker response could not be decoded')));
    worker.postMessage(request);
   }catch(e){if(task)settle(task,e);else reject(e);}
  });
 };
 return Object.freeze({search:()=>compute('search'),replay:resultJson=>compute('replay',resultJson),cancel,invalidate:cancel,dispose:()=>{disposed=true;cancel();}});
}
export function createAresRecoveryWorkerClient(getBinding,options){
 return createAresRecoveryWorkerController(()=>{
  if(typeof Worker==='undefined'||typeof Blob==='undefined'||typeof URL==='undefined'||typeof URL.createObjectURL!=='function'||typeof ARES_RECOVERY_WORKER_SOURCE_V1!=='string')
   throw Error('Offline ARES recovery worker unavailable');
  const url=URL.createObjectURL(new Blob([ARES_RECOVERY_WORKER_SOURCE_V1],{type:'text/javascript'}));
  try{return new Worker(url,{name:'mappo-ares-recovery'});}finally{URL.revokeObjectURL(url);}
 },getBinding,options);
}

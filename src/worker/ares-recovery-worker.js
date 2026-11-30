// Dedicated detached ARES worker. Search and fresh replay are separate
// requests; neither is permission to mutate the accepted project.
import {recoverAresDetachedCity} from '../../scripts/development/research/ares-p7-browser-recovery.mjs';
import {replayAresDetachedCity} from '../../scripts/development/research/ares-p7-detached-replay.mjs';
import {aresReplayJson} from '../core/ares-diagnostic-replay.js';
export const ARES_WORKER_VERSION=1;
function validId(n){return Number.isSafeInteger(n)&&n>0;}
function normalizeAresWorkerRequest(data){
 if(!data||typeof data!=='object'||Array.isArray(data)||data.version!==ARES_WORKER_VERSION||!validId(data.requestId)||
  !['search','replay'].includes(data.kind)||typeof data.projectJson!=='string'||typeof data.input?.operation?.sessionId!=='string')
  throw Error('Invalid ARES worker request');
 const allowed=['version','requestId','kind','projectJson','input',...(data.kind==='replay'?['resultJson']:[])];
 if(Object.keys(data).length!==allowed.length||!allowed.every(key=>Object.hasOwn(data,key))||
  (data.kind==='replay'&&typeof data.resultJson!=='string'))throw Error('Invalid ARES worker request fields');
 return data;
}
export async function calculateAresWorkerMessage(data,onProgress=null){
 const request=normalizeAresWorkerRequest(data),project=JSON.parse(request.projectJson);
 const identity={version:ARES_WORKER_VERSION,requestId:request.requestId,sessionId:request.input.operation.sessionId,kind:request.kind};
 if(request.kind==='search'){
  const result=await recoverAresDetachedCity(project,request.input,{onProgress:state=>onProgress?.({...identity,progress:state})});
  return {...identity,resultJson:aresReplayJson(result)};
 }
 const verified=await replayAresDetachedCity(project,request.input,JSON.parse(request.resultJson));
 return {...identity,resultJson:aresReplayJson(verified)};
}
export function installAresRecoveryWorker(scope){
 let active=false;
 scope.addEventListener('message',async({data})=>{
  const identity={version:ARES_WORKER_VERSION,requestId:validId(data?.requestId)?data.requestId:null,
   sessionId:typeof data?.input?.operation?.sessionId==='string'?data.input.operation.sessionId:null,kind:data?.kind??null};
  if(active){scope.postMessage({...identity,error:'ARES worker is busy'});return;}
  active=true;
  try{scope.postMessage(await calculateAresWorkerMessage(data,state=>scope.postMessage(state)));}
  catch(error){scope.postMessage({...identity,error:String(error?.message??error)});}
  finally{active=false;}
 });
}
if(typeof WorkerGlobalScope!=='undefined'&&typeof self!=='undefined'&&self instanceof WorkerGlobalScope)installAresRecoveryWorker(self);

// Separate process entry: native library finishes evaluation before browser work.
// Keeping the CLI outside its library prevents circular top-level-await imports.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runInactiveTwoKWorker} from './native-inactive-two-k.mjs';
export async function checkBrowserWorkerImports(){
 const {qualifyCoronationBrowser}=await import('./royal-coronation.mjs');
 if(typeof qualifyCoronationBrowser!=='function'||typeof runInactiveTwoKWorker!=='function')throw Error('Incomplete browser module graph');
 return true;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2);
 if(args.length===1&&args[0]==='--check-modules'){await checkBrowserWorkerImports();console.log('NATIVE_BROWSER_WORKER_IMPORT_READY');}
 else if(args.length===1)await runInactiveTwoKWorker(args[0]);
 else throw Error('Require one browser worker lane');
}

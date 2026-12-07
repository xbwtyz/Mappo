import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runCurrentWorker} from './native-current-evidence.mjs';
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){if(process.argv.length!==3)throw Error('Require exact current worker lane');if(process.argv[2]==='--check-modules')console.log('CURRENT_WORKER_IMPORT_READY');else await runCurrentWorker(process.argv[2]);}

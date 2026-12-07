// Frozen archival test support only. No maintained earlier engine or live selector.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
export const NATIVE_HISTORY_ANCHOR='a3a336266f4729358dd95a8a96e72f2ed9e9c131';
const root=resolve(import.meta.dirname,'../..'),cache=new Map(),hash=s=>createHash('sha256').update(s).digest('hex');
export function historySource(path){assert(/^(?:src\/native|tests|scripts\/development|docs\/development)\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.split('/').includes('..'));if(!cache.has(path))cache.set(path,execFileSync('git',['-c','safe.directory='+root,'show',NATIVE_HISTORY_ANCHOR+':'+path],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(path);}
export function archivedEInventory(){const m=JSON.parse(historySource('src/native/inactive-2k/manifest.json'));for(const r of m.modules)assert.equal(hash(historySource('src/native/inactive-2k/'+r.name)),r.sha256);return m;}
let archivedRuntime=null;
export function loadArchivedE(){if(!archivedRuntime)archivedRuntime=(async()=>{const m=archivedEInventory(),dir=await mkdtemp(join(tmpdir(),'mappo-archived-e-'));try{await writeFile(join(dir,'package.json'),'{"type":"module"}');for(const r of m.modules)await writeFile(join(dir,r.name),historySource('src/native/inactive-2k/'+r.name));return await import(pathToFileURL(join(dir,'preview-host.js')).href);}finally{await rm(dir,{recursive:true,force:true});}})();return archivedRuntime;}

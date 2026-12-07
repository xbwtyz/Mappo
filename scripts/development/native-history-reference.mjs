// Frozen archival test support only. No maintained earlier engine or live selector.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,mkdtemp,mkdir,writeFile,rm,rename,symlink,lstat,readlink,readdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
export const NATIVE_HISTORY_ANCHOR='a3a336266f4729358dd95a8a96e72f2ed9e9c131';
const root=resolve(import.meta.dirname,'../..'),cache=new Map(),hash=s=>createHash('sha256').update(s).digest('hex');
export function historySource(path){assert(/^(?:src\/native|tests|scripts\/development|docs\/development)\/[a-zA-Z0-9_./-]+$/.test(path)&&!path.split('/').includes('..'));if(!cache.has(path))cache.set(path,execFileSync('git',['-c','safe.directory='+root,'show',NATIVE_HISTORY_ANCHOR+':'+path],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(path);}
export function archivedEInventory(){const m=JSON.parse(historySource('src/native/inactive-2k/manifest.json'));for(const r of m.modules)assert.equal(hash(historySource('src/native/inactive-2k/'+r.name)),r.sha256);return m;}
async function archivedDirectory(){
 const m=archivedEInventory(),parent=join(root,'.cache/native-history',NATIVE_HISTORY_ANCHOR),dir=join(parent,'e'),link=join(root,'src/native/inactive-2k'),files=[...m.modules.map(r=>r.name),'manifest.json','package.json'];
 await mkdir(parent,{recursive:true});
 const stage=await mkdtemp(join(parent,'e-stage-'));
 try{
  await writeFile(join(stage,'package.json'),'{"type":"module"}');
  for(const name of files.filter(n=>n!=='package.json'))await writeFile(join(stage,name),historySource('src/native/inactive-2k/'+name));
  // Publish a complete graph atomically; parallel test processes share one URL.
  try{await rename(stage,dir);}catch(e){if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;}
 }finally{await rm(stage,{recursive:true,force:true});}
 assert.deepEqual((await readdir(dir)).sort(),files.sort());
 for(const row of m.modules)assert.equal(hash(await readFile(join(dir,row.name))),row.sha256);
 assert.equal(await readFile(join(dir,'manifest.json'),'utf8'),historySource('src/native/inactive-2k/manifest.json'));
 assert.equal(await readFile(join(dir,'package.json'),'utf8'),'{"type":"module"}');
 // Frozen tests retain their original import/read paths, backed only by cache.
 try{await symlink(dir,link,'dir');}catch(e){if(e.code!=='EEXIST')throw e;}
 assert((await lstat(link)).isSymbolicLink(),'Historical test path must be the generated cache link');
 assert.equal(resolve(await readlink(link)),dir);
 return dir;
}
let archivedRuntime=null;
export function loadArchivedE(){if(!archivedRuntime)archivedRuntime=(async()=>{
 const dir=await archivedDirectory(),url=name=>pathToFileURL(join(dir,name)).href;
 const [runtime,diagnostic,clock]=await Promise.all([import(url('preview-host.js')),import(url('world-diagnostic.js')),import(url('acceleration-clock.js'))]);
 return {...runtime,nwGetDiagnostic:diagnostic.nwGetDiagnostic,observeAcceleration:clock.observeAcceleration};
})();return archivedRuntime;}

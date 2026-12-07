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

// The activated F baseline is immutable test evidence while engine/ advances.
export const FLUENCY_BASELINE='d13381924f0b57954eb674eb939f27d24e2e17d4';
export function frozenFSource(name){assert(/^[a-z0-9-]+\.(?:js|json)$/.test(name));const key='f:'+name;if(!cache.has(key))cache.set(key,execFileSync('git',['-c','safe.directory='+root,'show',FLUENCY_BASELINE+':src/native/engine/'+name],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(key);}
export function frozenFInventory(){const m=JSON.parse(frozenFSource('manifest.json'));for(const row of m.modules)assert.equal(hash(frozenFSource(row.name)),row.sha256);return m;}
let frozenFRuntime=null;
export function loadFrozenF(){if(!frozenFRuntime)frozenFRuntime=(async()=>{
 const m=frozenFInventory(),parent=join(root,'.cache/native-history',FLUENCY_BASELINE),dir=join(parent,'f');await mkdir(parent,{recursive:true});const stage=await mkdtemp(join(parent,'f-stage-'));
 const clock=join(root,'src/native/engine/acceleration-clock.js');assert.equal(hash(await readFile(clock)),hash(frozenFSource('acceleration-clock.js')),'Frozen test observer must stay byte-identical');
 const text=name=>name==='acceleration-clock.js'?'export * from '+JSON.stringify(pathToFileURL(clock).href)+';\n':frozenFSource(name);
 try{await writeFile(join(stage,'package.json'),'{"type":"module"}');for(const row of m.modules)await writeFile(join(stage,row.name),text(row.name));try{await rename(stage,dir);}catch(e){if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;}}finally{await rm(stage,{recursive:true,force:true});}
 for(const row of m.modules)assert.equal(await readFile(join(dir,row.name),'utf8'),text(row.name));
 const url=name=>pathToFileURL(join(dir,name)).href,[runtime,diagnostic]=await Promise.all([import(url('preview-host.js')),import(url('world-diagnostic.js'))]);return {...runtime,nwCreateInactiveFHost:runtime.nwCreateEditorHost,NW_INACTIVE_F_PROFILE:m.profile,nwGetDiagnostic:diagnostic.nwGetDiagnostic};
})();return frozenFRuntime;}

export const RESPONSIVENESS_BASELINE='4cd83b862d74ea95bb7691782e2572e2b8708e90';
export function frozenFluencySource(name){assert(/^[a-z0-9-]+\.(?:js|json)$/.test(name));const key='fluency:'+name;if(!cache.has(key))cache.set(key,execFileSync('git',['-c','safe.directory='+root,'show',RESPONSIVENESS_BASELINE+':src/native/engine/'+name],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(key);}
export function frozenFluencyInventory(){const m=JSON.parse(frozenFluencySource('manifest.json'));for(const row of m.modules)assert.equal(hash(frozenFluencySource(row.name)),row.sha256);return m;}
let frozenFluencyRuntime=null;
export function loadFrozenFluency(){if(!frozenFluencyRuntime)frozenFluencyRuntime=(async()=>{
 const inventory=frozenFluencyInventory(),parent=join(root,'.cache/native-history',RESPONSIVENESS_BASELINE),dir=join(parent,'fluency');await mkdir(parent,{recursive:true});const stage=await mkdtemp(join(parent,'stage-')),clock=join(root,'src/native/engine/acceleration-clock.js');assert.equal(hash(await readFile(clock)),hash(frozenFluencySource('acceleration-clock.js')));const text=name=>name==='acceleration-clock.js'?'export * from '+JSON.stringify(pathToFileURL(clock).href)+';\n':frozenFluencySource(name);
 try{await writeFile(join(stage,'package.json'),'{"type":"module"}');for(const row of inventory.modules)await writeFile(join(stage,row.name),text(row.name));try{await rename(stage,dir);}catch(e){if(!['EEXIST','ENOTEMPTY'].includes(e.code))throw e;}}finally{await rm(stage,{recursive:true,force:true});}for(const row of inventory.modules)assert.equal(await readFile(join(dir,row.name),'utf8'),text(row.name));const [runtime,diagnostic]=await Promise.all([import(pathToFileURL(join(dir,'preview-host.js')).href),import(pathToFileURL(join(dir,'world-diagnostic.js')).href)]);return {...runtime,nwGetDiagnostic:diagnostic.nwGetDiagnostic};
})();return frozenFluencyRuntime;}

// Freeze presentation dependencies as well as engine modules for historical builds.
export function frozenPresentationSource(source,name){assert([FLUENCY_BASELINE,RESPONSIVENESS_BASELINE].includes(source));assert(/^[a-z0-9-]+\.js$/.test(name));const key=source+':presentation:'+name;if(!cache.has(key))cache.set(key,execFileSync('git',['-c','safe.directory='+root,'show',source+':src/native/'+name],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(key);}

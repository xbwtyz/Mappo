// Run in a clean child with --experimental-vm-modules. V8 links imports
// without executing the application. A module scope also rejects duplicate
// function declarations that the standalone's enclosing function permits.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {basename,dirname,relative,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildNativePreviewGraph} from './native-standalone.mjs';
import {currentEngineInventory,buildPlayable,ROLLBACK_SHA256} from './native-playable.mjs';

const root=resolve(import.meta.dirname,'../..'),native=resolve(root,'src/native');
const hash=b=>createHash('sha256').update(b).digest('hex');
const rel=file=>relative(native,file).replaceAll('\\','/');
const read=file=>readFileSync(file,'utf8');
export async function linkSources(entry,select,readSource){
 const modules=new Map(),edges=[],order=[];
 function visit(path){
  const file=select(path);
  if(modules.has(file))return;
  const source=readSource(file),mod=new vm.SourceTextModule(source,{identifier:file});
  modules.set(file,{source,mod});
  for(const specifier of mod.dependencySpecifiers){
   assert(specifier.startsWith('./'),'nonlocal dependency');
   const requested=resolve(dirname(file),specifier);
   edges.push([rel(file),specifier,rel(select(requested))]);
   visit(requested);
  }
  order.push(file);
 }
 visit(entry);
 await modules.get(select(entry)).mod.link((id,parent)=>modules.get(select(resolve(dirname(parent.identifier),id))).mod);
 const parts=order.map(file=>modules.get(file).source
  .replace(/^\s*import\s+[^;]+?\s+from\s+['"][^'"]+['"];?\s*$/gm,'')
  .replace(/^export\s+(?=(?:function|class|const|let)\b)/gm,''));
 const body=parts.join('\n');
 new vm.SourceTextModule(body,{identifier:'standalone-scope'});
 return {edges,body,files:[...modules].map(([path,{source}])=>[rel(path),hash(source)])};
}

export async function auditGraph(){
 const inventory=await currentEngineInventory(),names=new Set(inventory.modules.map(m=>m.name));
 const select=file=>dirname(file)===native&&names.has(basename(file))?resolve(native,'engine',basename(file)):file;
 const checked=file=>{assert(!rel(file).startsWith('..'));return read(file);};
 const {edges,files,body}=await linkSources(resolve(native,'preview-app.js'),select,checked);
 assert.deepEqual(files.filter(([p])=>p.startsWith('engine/')).sort(),inventory.modules.map(m=>['engine/'+m.name,m.sha256]).sort(),'active engine closure');
 const trace=[];
 const observed=await buildNativePreviewGraph(select,file=>{
  const s=checked(file);trace.push([rel(file),hash(s)]);return s;
 });
 assert.deepEqual(trace,files,'compiler resolution order');
 const html=await buildPlayable();
 assert.equal(hash(observed),hash(html),'active standalone');
 assert(html.includes(body.replaceAll('</script','<\\/script')),'source order differs from executable');
 const graph={entry:'preview-app.js',files,edges,inventorySha256:hash(JSON.stringify(inventory)),
  compilerSha256:hash(read(resolve(import.meta.dirname,'native-standalone.mjs'))),
  loaderSha256:hash(read(resolve(import.meta.dirname,'native-current-test-loader.mjs'))),
  rollbackSha256:ROLLBACK_SHA256};
 return {...graph,graphSha256:hash(JSON.stringify(graph)),htmlSha256:hash(html)};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 if(process.argv[2]==='controls'){
  const entry=resolve(native,'mock.js'),dep=resolve(native,'dep.js');
  const link=(main,other)=>linkSources(entry,x=>x,file=>file===entry?main:other);
  const main="import {witness} from './dep.js';\nfunction current(){return witness();}";
  await link(main,'export function witness(){return 1;}');
  await assert.rejects(link(main,'export function absent(){}'),/does not provide an export named 'witness'/);
  await assert.rejects(link(main,'export function witness(){}\nfunction current(){}'),/already been declared/);
  console.log('Binding and collision controls passed');
 }else console.log(JSON.stringify(await auditGraph()));
}

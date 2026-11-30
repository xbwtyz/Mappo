// Isolated module factories for the ARES worker only. The established app
// and SRE builds keep their original flat closure and byte semantics.
// Supported syntax is explicit named imports/re-exports and immutable
// named declarations. Link export getters before dependency evaluation so
// existing function-only cycles are supported; early lexical reads fail. No dynamic loading, external dependencies, or eval.
import {readFile} from 'node:fs/promises';
import {dirname,resolve,relative,sep} from 'node:path';
import {Script,createContext} from 'node:vm';
import {webcrypto} from 'node:crypto';
const idPattern=/^[A-Za-z_$][\w$]*$/;
function bindings(text,file){
 const clean=text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
 return clean.split(',').map(s=>s.trim()).filter(Boolean).map(s=>{
  const parts=s.split(/\s+as\s+/);
  if(parts.length>2||parts.some(p=>!idPattern.test(p)))throw Error('Unsupported ARES named binding: '+file+' '+s);
  return [parts[0],parts[1]??parts[0]];
 });
}
export async function bundleIsolatedWorker(root,entry){
 const modules=new Map(),visiting=new Set(),moduleLinks=new Map();
 const name=file=>relative(root,file).split(sep).join('/');
 const resolveModule=(file,spec)=>{
  if(!spec.startsWith('.'))throw Error('External ARES dependency: '+spec);
  const dep=resolve(dirname(file),spec),key=name(dep);
  if(key.startsWith('../')||!(key.startsWith('src/')||key.startsWith('scripts/development/research/'))||!/\.(?:mjs|js)$/.test(key))
   throw Error('ARES dependency outside runtime roots: '+key);
  return dep;
 };
 async function visit(file){
  if(visiting.has(file))return; // graph edge; linking occurs before evaluation
  if(modules.has(file))return;
  visiting.add(file);
  let source=await readFile(file,'utf8');
  const deps=[],exports=new Map(),hoisted=new Set(),eagerImports=[],prelude=[];
  const addExport=(key,value)=>{if(exports.has(key))throw Error('Duplicate ARES export: '+name(file)+' '+key);exports.set(key,value);};
  const dependency=spec=>{const dep=resolveModule(file,spec);deps.push(dep);return JSON.stringify(name(dep));};
  source=source.replace(/^[ \t]*import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm,(_,list,spec)=>{
   const key=dependency(spec),pairs=bindings(list,name(file));
   eagerImports.push({file:resolveModule(file,spec),names:pairs.map(p=>p[0])});
   prelude.push('const {'+pairs.map(([from,to])=>from===to?from:from+':'+to).join(',')+'}=__mappoAresRequire('+key+','+JSON.stringify(pairs.map(p=>p[0]))+');');
   return '';
  });
  source=source.replace(/^[ \t]*export\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm,(_,list,spec)=>{
   const key=dependency(spec);
   for(const [from,to] of bindings(list,name(file)))addExport(to,'__mappoAresRequire('+key+','+JSON.stringify([from])+')['+JSON.stringify(from)+']');
   return '';
  });
  source=source.replace(/^[ \t]*export\s*\{([^}]+)\}\s*;?/gm,(_,list)=>{
   for(const [from,to] of bindings(list,name(file)))addExport(to,from);
   return '';
  });
  source=source.replace(/^[ \t]*export\s+((?:(?:async\s+)?function\s*\*?\s+|class\s+|const\s+))([A-Za-z_$][\w$]*)/gm,(_,kind,identifier)=>{
   addExport(identifier,identifier);if(/\bfunction\b/.test(kind))hoisted.add(identifier);return kind+identifier;
  });
  if(/^[ \t]*(?:import|export)\s/m.test(source)||/\bimport\s*\(/.test(source)||/\bimport\.meta\b/.test(source))
   throw Error('Unsupported ARES module syntax: '+name(file));
  // Each module gets its own lexical scope. Never concatenate its internals
  // into another module's namespace. Dependencies are executed once.
  moduleLinks.set(file,{hoisted,eagerImports});
  for(const dep of deps)await visit(dep);
  // Do not rely on a suspended generator's lexical TDZ behavior to enforce
  // early-read refusal. Only directly declared functions are proven hoisted.
  // Other named exports (including aliases/re-exports) fail closed until
  // module evaluation finishes.
  const setters=[...exports].map(([key,value])=>{
   const guard=hoisted.has(key)?'':'if(!__mappoAresState.evaluated)throw new ReferenceError('+JSON.stringify("Cannot access '"+key+"' before initialization in "+name(file))+');';
   return 'Object.defineProperty(__mappoAresExports,'+JSON.stringify(key)+',{enumerable:true,get:()=>{'+guard+'return '+value+';}});';
  });
  modules.set(file,'__mappoAresFactories['+JSON.stringify(name(file))+']=function*(__mappoAresExports,__mappoAresState){\n'+setters.join('\n')+'\nyield;\n'+prelude.join('\n')+'\n'+source+'\n};');
  visiting.delete(file);
 }
 await visit(entry);
 // Preflight the eager named-import graph in the same order as the
 // generated require prelude. Destructured imports cannot represent live
 // lexical bindings; an eager back edge may read only proven hoisted
 // functions. Lazy re-export reads remain subject to the runtime guard.
 const active=new Set(),done=new Set();
 function verifyEagerLinks(file){
  if(done.has(file))return;
  const link=moduleLinks.get(file);
  if(!link)throw Error('Missing ARES module graph: '+name(file));
  active.add(file);
  for(const edge of link.eagerImports){
   const target=moduleLinks.get(edge.file);
   if(!target)throw Error('Missing ARES module graph: '+name(edge.file));
   if(active.has(edge.file)){
    for(const key of edge.names)if(!target.hoisted.has(key))
     throw new ReferenceError("Cannot access '"+key+"' before initialization in "+name(edge.file)+" (eager import cycle from "+name(file)+")");
   }else verifyEagerLinks(edge.file);
  }
  active.delete(file);done.add(file);
 }
 verifyEagerLinks(entry);
 const code="(function(){\n'use strict';\nconst __mappoAresFactories=Object.create(null),__mappoAresModules=Object.create(null);\n"+
  [...modules.values()].join('\n')+
  "\nfunction __mappoAresRequire(id,names=[]){\n"+
  "if(!Object.hasOwn(__mappoAresModules,id)){const factory=__mappoAresFactories[id];if(!factory)throw Error('Missing ARES module '+id);const e=Object.create(null),state={evaluated:false},iterator=factory(e,state);if(iterator.next().done)throw Error('Missing ARES link phase '+id);__mappoAresModules[id]=Object.freeze(e);if(!iterator.next().done)throw Error('Unexpected ARES module suspension '+id);state.evaluated=true;}\n"+
  "const e=__mappoAresModules[id];for(const key of names)if(!Object.hasOwn(e,key))throw Error('Missing ARES export '+id+' '+key);return e;}\n"+
  "__mappoAresRequire("+JSON.stringify(name(entry))+");\n})();";
 // Execute initialization, not merely parse, during the hosted compile.\n // Existing cycles may link hoisted functions; premature lexical reads\n // remain errors rather than becoming silently undefined exports.\n const sandbox=createContext({crypto:webcrypto,TextEncoder,TextDecoder,console,performance,setTimeout,clearTimeout});\n new Script(code,{filename:'mappo-ares-worker.js'}).runInContext(sandbox,{timeout:10000});
 return code;
}

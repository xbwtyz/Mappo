import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {lakeVariants} from './royal-stewardship-rs04-fixtures.mjs';
import {SUCCESSOR_NATIVE} from './native-successor-inventory.mjs';
import {rs06City} from './royal-stewardship-rs06-city.mjs';
const root=resolve(import.meta.dirname,'../..'),folder='scripts/development/';
export const digest=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
export const scaleError={code:'INVALID_INPUT',message:'Native scale: factor must be between 0.01 and 100, excluding 1'};
export function parityInputs(){
 const {A,B,C}=lakeVariants();
 return {legal:rs06City(),unknown:C,declared:A,omitted:B};
}
export function accepted(d,history){
 // Preserve identity, dependency order, ordered geometry and authored content.
 // Save time and editor camera are not part of the accepted project.
 const {savedAt,workspace,...doc}=structuredClone(d);
 for(const a of [doc.project.world.entities,doc.project.world.relations])a.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
 return {documentId:doc.documentId,contentSha256:digest(canonical(doc)),undo:history.undo,redo:history.redo};
}
export function expectedStates(inputs){
 const legal=structuredClone(inputs.legal);
 legal.project.world.entities[5].payload.width=5;
 const changed=accepted(legal,{undo:1,redo:0}),lake=accepted(inputs.declared,{undo:0,redo:0});
 return {legal:changed,unknown:changed,declared:lake,omitted:lake};
}
function child(args,input){
 const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.NODE_OPTIONS;
 return execFileSync(process.execPath,args,{cwd:root,env,input,encoding:'utf8',timeout:60000,maxBuffer:8*1024*1024});
}
// Literal native imports are routing information only. A conditional import
// or an uncalled function is never credited as an executed behavior.
function testMap(graph,profiles){
 const files=new Map(graph.files);
 const map=SUCCESSOR_NATIVE.map(test=>{
  const source=readFileSync(resolve(root,test),'utf8');
  const imports=[...new Set([...source.matchAll(/['"]\.\.\/src\/native\/([a-z0-9/-]+\.js)['"]/g)].map(m=>m[1]))].sort();
  const routes=imports.map(path=>{
   const direct=profiles.historical.sources[path];
   if(direct)return {path,direct:direct.outerExists?'historical':'absent',registered:direct.outerExists?profiles.current.sources[path].path:null};
   return {path,direct:files.has(path)?'active graph':'outside graph'};
  });
  return {test,sha256:digest(source),routes};
 });
 return {literalImports:map,registeredByCurrentLaws:['geometry','relationships','structure','access','archive'].map(k=>'tests/native-world-'+k+'.test.js')};
}
export function checkParity(){
 const graph=JSON.parse(child(['--no-warnings','--experimental-vm-modules',folder+'royal-stewardship-rs07-graph.mjs']));
 const inputs=parityInputs(),expected=expectedStates(inputs),profiles={};
 for(const mode of ['historical','current']){
  const active=mode==='current',args=active?['--import','./'+folder+'native-current-tests.mjs']:[];
  const {sources,states,scaleError:error}=JSON.parse(child([...args,folder+'royal-stewardship-rs07-probe.mjs'],JSON.stringify(inputs)));
  assert.equal(Object.keys(sources).length,graph.files.filter(([name])=>name.startsWith('engine/')).length);
  for(const [name,row] of Object.entries(sources)){
   assert.equal(row.path,(active||!row.outerExists?'engine/':'')+name);
   if(active)assert.equal(row.sha256,new Map(graph.files).get(row.path));
   assert.equal(!!row.adapter,active&&name==='world-geometry.js');
  }
  const results={};
  for(const [key,{result,document,history}] of Object.entries(states)){
   const want=key==='legal'?'opened':!active?'INVALID_INPUT':key==='unknown'?'UNSUPPORTED_CAPABILITY':'opened';
   assert.equal(result,want,mode+' '+key);
   const state=accepted(document,history);
   assert.deepEqual(state,active?expected[key]:expected.legal,key);
   if(key==='unknown')assert.deepEqual(history,states.legal.history);
   results[key]={result,...state};
  }
  if(active)assert.deepEqual(error,scaleError);
  profiles[mode]={sources,results,scaleError:error};
 }
 return {graph,profiles,tests:testMap(graph,profiles),inputSha256:digest(inputs)};
}

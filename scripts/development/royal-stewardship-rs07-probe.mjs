// The SAME root import runs in ordinary Node and in a separately registered
// process. Resolve it at runtime, including the intentional geometry adapter.
import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {relative} from 'node:path';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwNormalizeScaleIntent} from '../../src/native/world-scale.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwWithGeometryNumbers} from '../../src/native/world-geometry.js';
import assert from 'node:assert/strict';
const sha=s=>createHash('sha256').update(s).digest('hex');
const root=new URL('../../src/native/',import.meta.url);
const sources={};
const manifest=JSON.parse(readFileSync(new URL('engine/manifest.json',root)));
for(const {name} of manifest.modules){
 // A root alias only exists if the outer module exists. Engine-only
 // additions must be imported by their actual path in both profiles.
 const base=existsSync(new URL(name,root))?'':'engine/';
 const url=import.meta.resolve('../../src/native/'+base+name);
 const adapter=url.startsWith('data:');
 const file=adapter?new URL('engine/'+name,root):new URL(url);
 const path=relative(fileURLToPath(root),fileURLToPath(file)).replaceAll('\\','/');
 sources[name]={path,outerExists:!base,sha256:sha(readFileSync(file))};
 if(adapter){
  const text=decodeURIComponent(url.slice(url.indexOf(',')+1));
  assert.equal(text,'export * from '+JSON.stringify(file.href)+';import {nwAccelerationNumbers} from '+JSON.stringify(file.href)+';export function nwWithGeometryNumbers(run){return nwAccelerationNumbers("reference-compatible",run);}');
  sources[name].adapter={name:'nwWithGeometryNumbers',sha256:sha(text.replaceAll(file.href,path))};
 }
}
assert.equal(nwWithGeometryNumbers(()=>17),17);
const host=nwCreateEditorHost(),states={};
let scaleError;
for(const [key,doc] of Object.entries(JSON.parse(readFileSync(0,'utf8')))){
 let result='opened';
 try{host.open(Buffer.from(JSON.stringify(doc)));}
 catch(error){if(!error.diagnostic)throw error;result=error.diagnostic.code;}
 if(key==='legal'){
  const r=host.previewRoad({operation:'road-width',targetId:doc.project.world.entities[5].id,width:5});
  host.applyMove(r,r.effects.map(e=>e.id));
  try{
   nwNormalizeScaleIntent({operation:'scale',mode:'resize',factor:1,targetIds:[doc.project.world.entities[5].id]},nwCreateStructureMeter());
  }catch(error){scaleError={code:error.diagnostic?.code,message:error.message};}
 }
 states[key]={result,document:host.view().document,history:host.history()};
}
console.log(JSON.stringify({sources,states,scaleError}));

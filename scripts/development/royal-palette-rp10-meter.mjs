// Test-only observer of the existing host's private stage meters. The served
// HTML and maintained sources are never changed. No spend/snapshot replacement.
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
let probe;
async function prepare(){
 const root=new URL('../../src/native/engine/',import.meta.url),manifest=JSON.parse(await readFile(new URL('manifest.json',root),'utf8')),dir=await mkdtemp(join(tmpdir(),'mappo-rp10-meter-'));
 await writeFile(join(dir,'package.json'),'{"type":"module"}\n');
 const inventory=[];
 for(const row of manifest.modules){
  let text=await readFile(new URL(row.name,root),'utf8');assert.equal(sha(text),row.sha256);inventory.push({name:row.name,sha256:row.sha256});
  if(row.name==='preview-host.js'){
   const anchor='return researchGridSize===null?m:nwSetResearchGridSize(m,researchGridSize);';assert.equal(text.split(anchor).length,2);
   text='const rp10ObservedMeters=[]; export function rp10TakeObservedMeters(){return rp10ObservedMeters.splice(0);}\n'+text.replace(anchor,'rp10ObservedMeters.push({meter:m,limit});'+anchor);
  }
  await writeFile(join(dir,row.name),text);
 }
 assert.equal(inventory.length,47);
 const module=await import(pathToFileURL(join(dir,'preview-host.js')).href);
 return {module,inventorySha256:sha(JSON.stringify(inventory)),observer:'one private editMeter return-site observation; no changed work implementation, allowance or engine behavior'};
}
export async function createRp10MeasuredMirror(){
 probe??=prepare();const {module,inventorySha256,observer}=await probe,h=module.nwCreateEditorHost();
 return {h,inventorySha256,observer,measure(run,limit){module.rp10TakeObservedMeters();const start=performance.now(),value=run(),elapsedMs=performance.now()-start,rows=module.rp10TakeObservedMeters();assert.equal(rows.length,1,'Unexpected edit meter count');assert.equal(rows[0].limit,limit);return {value,elapsedMs,work:{success:true,limit,...rows[0].meter.snapshot()}};}};
}

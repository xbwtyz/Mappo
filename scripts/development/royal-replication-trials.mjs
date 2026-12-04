// Owner-gated deep Inquisition: all sizes in a single bounded research batch.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {nwCreatePreviewHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
const sizes=[8,16,32,64,128,256,512,1024],rows=[],dir='artifacts/royal-inquisition';
await mkdir(dir,{recursive:true});
async function report(){await writeFile(dir+'/replication-trials.json',JSON.stringify({source:process.env.GITHUB_SHA??null,sizes,rows},null,2)+'\n');}
for(const cohort of ['decorative','disconnected'])for(const count of sizes){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
 const row={cohort,count,offset:250,status:'started'},start=performance.now(),heap=process.memoryUsage().heapUsed;
 let base=null,history=null,phase='fixture';
 try{
  const doc=structuredClone(h.generate({preset:'small',seed:42,name:'Replication trials'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
  w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
  const ids=Array.from({length:count},()=> 'e:'+ns.namespace+':'+(++ns.highWater));
  w.entities=ids.map((id,i)=>({id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%32)*4,y:Math.floor(i/32)*4,z:0,rotation:0}},payload:{functionalClass:cohort==='decorative'?'decorative':'access-required',height:3,ports:cohort==='decorative'?[]:[{key:'entry',point:{x:1,y:0},role:'entrance'}]}}));
  h.open(nwEncodeNativeDocument(doc));base=h.view();history=h.history();
  phase='review';let t=performance.now();
  const r=h.previewReplication({operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250});row.reviewMs=performance.now()-t;assert.equal(h.view(),base);assert.equal(r.effects.length,count);
  phase='apply';t=performance.now();const after=h.applyMove(r,r.effects.map(e=>e.id));row.applyMs=performance.now()-t;
  row.work=h.attemptWork();assert.equal(h.history().undo,1);assert.equal(after.document.project.world.entities.length,count*2);
  const byId=new Map(after.document.project.world.entities.map(e=>[e.id,e]));for(const e of base.document.project.world.entities)assert.deepEqual(byId.get(e.id),e);
  const sourcePos=new Set(base.document.project.world.entities.map(e=>e.geometry.transform.x+','+(e.geometry.transform.y+250)));
  for(const effect of r.effects){assert.equal(effect.action,'create');const e=byId.get(effect.id);assert(e);assert(sourcePos.delete(e.geometry.transform.x+','+e.geometry.transform.y));assert.equal(e.payload.functionalClass,cohort==='decorative'?'decorative':'access-required');}
  assert.equal(sourcePos.size,0);assert.equal(after.document.project.world.relations.length,0);
  phase='history';t=performance.now();assert.deepEqual(h.undo().document.project.world.entities,base.document.project.world.entities);assert.deepEqual(h.redo().document.project,after.document.project);row.historyMs=performance.now()-t;
  row.status='accepted';row.created=count;
 }catch(e){
  const code=nwGetDiagnostic(e)?.code;row.phase=phase;row.code=code??null;row.message=String(e.message);row.work=h.attemptWork();
  if(code==='RESOURCE_EXHAUSTED'&&['fixture','review','apply'].includes(phase)){if(base){assert.equal(h.view(),base);assert.deepEqual(h.history(),history);}row.status='resource-refusal';}
  else{row.status='defect';rows.push(row);await report();throw e;}
 }finally{row.elapsedMs=performance.now()-start;row.heapDeltaBytes=process.memoryUsage().heapUsed-heap;}
 rows.push(row);await report();console.log('ROYAL_REPLICATION_TRIAL '+JSON.stringify(row));
}
assert.equal(rows.length,16);
for(const cohort of ['decorative','disconnected']){assert.equal(rows.find(r=>r.cohort===cohort&&r.count===8).status,'accepted');assert.equal(rows.find(r=>r.cohort===cohort&&r.count===16).status,'accepted');}

// Owner-authorized measurement only; no admission or meter changes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {nwCreateEditorHost,nwCreatePreviewHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateRoyalLedger} from '../../src/native/world-ledger.js';
const rows=[],dir='artifacts/royal-inquisition';
await mkdir(dir,{recursive:true});
const save=()=>writeFile(dir+'/living-cities.json',JSON.stringify({source:process.env.GITHUB_SHA,rows},null,2)+'\n');
const code=e=>nwGetDiagnostic(e)?.code;
function host(research,locality=false){
 let n=0;const options={entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'};
 return research?nwCreatePreviewHost({...options,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:locality}):nwCreateEditorHost(options);
}
function fixture(population){
 const doc=structuredClone(host(false).generate({preset:'small',seed:42,name:'Living Cities'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 for(let i=0;i<population;i++)w.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%64)*4,y:Math.floor(i/64)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}});
 return {bytes:nwEncodeNativeDocument(doc),id:w.entities[0].id};
}
function measured(row,phase,fn){
 const ledger=nwCreateRoyalLedger(),start=performance.now();
 try{return ledger.observe(fn);}
 finally{
  const report=ledger.stats();assert.equal(report.dropped,0);
  const exclusiveByKind={};for(const [i,e] of report.events.entries()){
   const exclusive=e.work-report.events.filter(v=>v.parent===i).reduce((n,v)=>n+v.work,0);
   assert(Number.isSafeInteger(exclusive)&&exclusive>=0);
   exclusiveByKind[e.kind]=(exclusiveByKind[e.kind]??0)+exclusive;
  }
  row.accounting??={};row.accounting[phase]={exclusiveByKind,observedWork:Object.values(exclusiveByKind).reduce((n,v)=>n+v,0),events:report.events.length};
  row[phase+'Ms']=performance.now()-start;
 }
}
function trial(row,input){
 const h=host(row.contender!=='reference',row.contender==='locality');row.phase='open';
 try{h.open(input.bytes);}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.status='resource-refusal';row.code=code(e);return null;}
 const base=h.view(),history=h.history(),q=row.operation==='move'?{targetId:input.id,dx:-10,dy:0}:{operation:'replicate',targetIds:[input.id],mode:'copy',dx:-10,dy:0};
 let r,after;row.phase='review';
 try{
  r=measured(row,'review',()=>row.operation==='move'?h.previewMove(q):h.previewReplication(q));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  row.phase='apply';after=measured(row,'apply',()=>h.applyMove(r,r.effects.map(e=>e.id)));
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);row.status='resource-refusal';row.code=code(e);row.work=h.attemptWork();return null;
 }
 row.status='accepted';row.work=h.attemptWork();
 if(row.contender==='locality'){assert(row.work.indexReview?.localCalls>0);assert(row.work.indexApply?.localCalls>0);}
 assert.equal(after.revision,base.revision+1);assert.equal(h.history().undo,1);
 const before=base.document.project.world,world=after.document.project.world,old=before.entities.find(e=>e.id===input.id);
 const map=new Map(world.entities.map(e=>[e.id,e]));assert.equal(map.size,world.entities.length);
 const changed={...old,geometry:{...old.geometry,transform:{...old.geometry.transform,x:old.geometry.transform.x-10}}};
 if(row.operation==='move'){
  assert.equal(world.entities.length,before.entities.length);assert.deepEqual(map.get(input.id),changed);
  for(const e of before.entities)if(e.id!==input.id)assert.deepEqual(map.get(e.id),e);
 }else{
  assert.equal(world.entities.length,before.entities.length+1);for(const e of before.entities)assert.deepEqual(map.get(e.id),e);
  const ids=new Set(before.entities.map(e=>e.id)),added=world.entities.filter(e=>!ids.has(e.id));assert.equal(added.length,1);assert.deepEqual({...added[0],id:old.id},changed);
 }
 assert.deepEqual(world.relations,before.relations);
 const m=nwCreateStructureMeter();
 try{nwValidateRelationships(after.document.project,m);row.oracle='passed';}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.oracle='resource-refusal';}
 row.oracleWork=m.snapshot().spent;
 return {project:after.document.project,effects:r.effects,connectivity:r.connectivity};
}
for(const population of [128,256,512,1024,2048,4096]){
 let input,fixtureRefusal=false;
 try{input=fixture(population);}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;fixtureRefusal=true;}
 for(const operation of ['move','copy']){
  let reference=null,research=null;
  for(const contender of ['reference','research','locality']){
   const row={population,operation,contender};
   if(fixtureRefusal)Object.assign(row,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
   else{
    const outcome=trial(row,input);
    if(contender==='reference')reference=outcome;
    else{
     const prior=reference??research;
     if(prior){assert(outcome,'Research admission regression');assert.deepEqual(outcome,prior);row.parity='exact';}
     if(contender==='research')research=outcome;
     if(contender==='locality'&&outcome)assert.equal(row.oracle,'passed','Locality independent oracle must pass');
    }
   }
   rows.push(row);await save();console.log('ROYAL_LIVING_CITY '+JSON.stringify(row));
  }
 }
}
assert.equal(rows.length,36);

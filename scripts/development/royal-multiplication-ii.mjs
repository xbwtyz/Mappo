// Research only: same immutable fixtures and original budgets in both hosts.
// The indexed contender never inherits the candidate index in independent proof or Apply.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {nwCreateEditorHost,nwCreatePreviewHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwCreateRoyalLedger} from '../../src/native/world-ledger.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {multiplicationII,multiplicationIIKey} from './royal-multiplication-ii-plan.mjs';
const dir='artifacts/royal-inquisition',rows=[];
await mkdir(dir,{recursive:true});
const save=()=>writeFile(dir+'/multiplication-ii.json',JSON.stringify({source:process.env.GITHUB_SHA??null,rows},null,2)+'\n');
function makeHost(indexed,historyIndexed=false,canonicalHistory=false,thousand=false,immortal=false,living=false){
 let n=0;const options={entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'};
 return indexed?nwCreatePreviewHost({...options,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:historyIndexed,researchCanonicalHistory:canonicalHistory,researchThousand:thousand,researchImmortal:immortal,researchLiving:living}):nwCreateEditorHost(options);
}
function fixture(c){
 const h=makeHost(false),doc=structuredClone(h.generate({preset:'small',seed:42,name:'Open Kingdom'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 const id=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
 let ids,dx=0,dy=250;
 const building=(i,extra=false)=>{
  const irregular=c.cohort==='irregular'&&!extra,outer=irregular?[{x:0,y:0},{x:2,y:0},{x:2,y:1},{x:1,y:1},{x:1,y:2},{x:0,y:2}]:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}];
  const functional=c.cohort==='disconnected'&&!extra;
  return {id:id(),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer,holes:[]}],transform:{x:(i%32)*(irregular?6:4)+(c.cohort==='connected'?600:0),y:Math.floor(i/32)*(irregular?6:4)+(extra?(c.cohort==='connected'?600:-250):0),z:0,rotation:irregular&&i%2?Math.PI/2:0}},payload:{functionalClass:functional?'access-required':'decorative',height:3,ports:functional?[{key:'entry',point:{x:1,y:0},role:'entrance'}]:[]}};
 };
 if(c.cohort==='connected'){
  const b=w.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);
  assert(binding);const removed=new Set(w.entities.filter(e=>e.kind==='building'&&e.id!==b.id||e.kind==='accessPath'&&e.id!==binding.targetId).map(e=>e.id));
  w.entities=w.entities.filter(e=>!removed.has(e.id));w.relations=w.relations.filter(r=>!removed.has(r.sourceId)&&!removed.has(r.targetId));
  ids=[b.id];dx=20;dy=0;
 }else{
  w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
  const roots=Array.from({length:c.count},(_,i)=>building(i));w.entities.push(...roots);ids=roots.map(e=>e.id);
  if(c.kind==='collision'){dx=.5;dy=0;}
 }
 w.entities.push(...Array.from({length:c.background},(_,i)=>building(i,true)));
 return {bytes:nwEncodeNativeDocument(doc),q:{operation:'replicate',targetIds:ids,mode:'copy',dx,dy}};
}
const diagnostic=e=>nwGetDiagnostic(e)?.code??null;
function assertOriginals(base,after){
 for(const key of ['entities','relations']){
  const map=new Map(after.world[key].map(e=>[e.id,e]));assert.equal(map.size,after.world[key].length);
  for(const e of base.world[key])assert.deepEqual(map.get(e.id),e);
 }
}
function validateCopy(c,base,after,q,effects){
 assertOriginals(base,after);assert(effects.every(e=>e.action==='create'));
 const prior=new Set([...base.world.entities,...base.world.relations].map(e=>e.id));
 const added=[...after.world.entities,...after.world.relations].filter(e=>!prior.has(e.id));
 assert.deepEqual(added.map(e=>e.id).sort(),effects.map(e=>e.id).sort());
 const roots=base.world.entities.filter(e=>q.targetIds.includes(e.id)),buildings=added.filter(e=>e.kind==='building');
 assert.equal(buildings.length,c.count);
 const key=e=>JSON.stringify([e.geometry,e.payload]),expected=new Set(roots.map(e=>key({...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:e.geometry.transform.x+q.dx,y:e.geometry.transform.y+q.dy}}})));
 for(const b of buildings){assert.equal(b.origin,'authored');assert(expected.delete(key(b)));}
 assert.equal(expected.size,0);
 if(c.cohort==='connected'){
  const owners=base.world.relations.filter(r=>['admin-owner','member-of'].includes(r.kind)&&r.sourceId===roots[0].id);
  assert.equal(added.length,4+owners.length);const b=buildings[0],path=added.find(e=>e.kind==='accessPath'),binding=added.find(e=>e.kind==='access-binding'),connection=added.find(e=>e.kind==='connection');
  for(const owner of owners){const copy=added.find(r=>r.kind===owner.kind&&r.sourceId===b.id&&r.targetId===owner.targetId);assert(copy);assert.deepEqual(copy.payload,owner.payload);}
  assert(path&&binding&&connection);assert.equal(binding.sourceId,b.id);assert.equal(binding.targetId,path.id);assert.equal(connection.sourceId,path.id);assert(after.world.entities.some(e=>e.kind==='road'&&e.id===connection.targetId));
 }else assert.equal(added.length,c.count);
}
// Exclusive spans, not overlapping inclusive totals. Observation remains
// outside admission decisions and timing includes observer overhead.
function observeCensus(out,phase,run){
 const ledger=nwCreateRoyalLedger();
 try{return ledger.observe(run);}
 finally{
  const report=ledger.stats();
  assert.equal(report.dropped,0,'Census ledger event cap');
  const events=report.events.map((e,i)=>({...e,exclusiveWork:e.work-report.events.filter(v=>v.parent===i).reduce((n,v)=>n+v.work,0)}));
  assert(events.every(e=>Number.isSafeInteger(e.exclusiveWork)&&e.exclusiveWork>=0));
  const exclusiveByKind={};for(const e of events)exclusiveByKind[e.kind]=(exclusiveByKind[e.kind]??0)+e.exclusiveWork;
  out.accounting??={};out.accounting[phase]={events:events.length,exclusiveByKind,observedWork:events.reduce((n,e)=>n+e.exclusiveWork,0),skippedSnapshots:report.skippedSnapshots};
 }
}
function run(c,fixture,indexed,historyIndexed=false,canonicalHistory=false,thousand=false,immortal=false,living=false){
 const h=makeHost(indexed,historyIndexed,canonicalHistory,thousand,immortal,living);h.open(fixture.bytes);
 if(c.kind==='protected'){
  const p=h.previewPolicy({kind:'lock',targetId:fixture.q.targetIds[0],aspect:'existence',enabled:true});h.applyMove(p,p.effects.map(e=>e.id));
 }
 const base=h.view(),hist=h.history(),out={status:'started'},q=fixture.q;
 const sample=()=>{const {heapUsed,rss,arrayBuffers}=process.memoryUsage();return {heapUsed,rss,arrayBuffers};};
 if(immortal)out.archive={initial:hist,memory:{before:sample()}};
 const census=canonicalHistory&&(c.kind==='census'||c.kind==='capacity'&&[768,1024].includes(c.count));
 const observe=(phase,fn)=>census?observeCensus(out,phase,fn):fn();
 let phase='review',review,after,t=performance.now();
 try{
  review=observe('review',()=>h.previewReplication(q));out.reviewMs=performance.now()-t;assert.equal(h.view(),base);assert.deepEqual(h.history(),hist);
  phase='apply';t=performance.now();after=observe('apply',()=>h.applyMove(review,review.effects.map(e=>e.id)));out.applyMs=performance.now()-t;
 }catch(e){
  out[phase+'Ms']=performance.now()-t;out.code=diagnostic(e);out.phase=phase;
  assert(['RESOURCE_EXHAUSTED','GEOMETRIC_CONFLICT','AUTHORITY_RESTRICTION'].includes(out.code),String(e.stack??e));
  assert.equal(h.view(),base);assert.deepEqual(h.history(),hist);
  out.status=out.code==='RESOURCE_EXHAUSTED'?'resource-refusal':'semantic-refusal';out.work=h.attemptWork();return {out};
 }
 out.work=h.attemptWork();out.status='accepted';assert.equal(after.revision,base.revision+1);assert.equal(h.history().undo,hist.undo+1);
 if(immortal){out.archive.committed=h.history();out.archive.memory.committed=sample();}
 validateCopy(c,base.document.project,after.document.project,q,review.effects);
 if(indexed){assert(out.work.indexReview?.calls>0&&out.work.indexReview?.proofCalls>0);assert(out.work.indexApply?.calls>0&&out.work.indexApply?.scopes>=2);}
 if(thousand&&after.document.project.world.entities.length>=64){assert.equal(out.work.sealReview,true);assert.equal(out.work.sealApply,true);}
 // Full independent reference-law scan of the committed result outside the
 // timed transaction. This has only the existing 6M world meter, not a
 // larger production admission budget. Record exhaustion as inconclusive.
 const oracle=nwCreateStructureMeter();try{nwValidateRelationships(after.document.project,oracle);out.oracle='passed';}
 catch(e){if(diagnostic(e)!=='RESOURCE_EXHAUSTED')throw e;out.oracle='resource-refusal';}out.oracleWork=oracle.snapshot().spent;
 // Measure each replay separately; retain prior reference history contender.
 out.history='passed';out.historyWork={};t=performance.now();
 for(const direction of ['undo','redo']){
  const before=h.view(),history=h.history();
  try{const result=h[direction]();if(direction==='undo')assert.deepEqual(result.document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});else assert.deepEqual(result.document.project,after.document.project);}
  catch(e){if(diagnostic(e)!=='RESOURCE_EXHAUSTED')throw e;assert.equal(h.view(),before);assert.deepEqual(h.history(),history);out.history=direction+'-resource-refusal';out.historyWork[direction]=h.historyWork();break;}
  out.historyWork[direction]=h.historyWork();assert.equal(out.historyWork[direction].success,true);
  if(historyIndexed){
   const scopes=out.historyWork[direction].scopes;
   if(thousand){
    const law=scopes.some(v=>v.kind==='live-base-law'),fallback=scopes.some(v=>v.kind==='expected-live');
    assert(!law||!fallback);
    const bound=scopes.some(v=>v.kind==='allocation-encoding-bound');
    assert(!bound||living);
    assert.deepEqual(scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',...(bound?['allocation-encoding-bound']:[]),law?'live-base-law':'live-base',...(fallback?['expected-live']:[]),'target-law']);
    assert(scopes.every(v=>v.success&&(['expected-live-exact','allocation-encoding-bound'].includes(v.kind)?v.index===null:v.index?.completed===1)));
   }else if(canonicalHistory){
    const exact=scopes.filter(v=>v.kind==='expected-live-exact');
    assert.equal(exact.length,1);assert.equal(exact[0].success,true);assert.equal(exact[0].index,null);
    const fallback=scopes.some(v=>v.kind==='expected-live');
    assert.deepEqual(scopes.map(v=>v.kind),['stored-expected','stored-target','live-base','expected-live-exact',...(fallback?['expected-live']:[]),'target-law']);
    assert(scopes.filter(v=>v.kind!=='expected-live-exact').every(v=>v.success&&v.index?.completed===1));
   }else{assert.equal(scopes.length,5);assert(scopes.every(v=>v.success&&v.index?.completed===1));}
  }
 }
 out.historyMs=performance.now()-t;
 if(immortal){
  out.archive.final=h.history();out.archive.memory.afterHistory=sample();
  assert.equal(out.archive.final.bytes,out.archive.committed.bytes);
  if(c.kind==='capacity'&&[256,1024].includes(c.count)){
   const life=out.endurance={status:'started',steps:[]};
   if(out.history!=='passed')life.status='blocked-by-history';
   else{
    const withAllocation=(p,a)=>({...p,world:{...p.world,allocation:a}});
    // At 256, repeat the original paste at another unoccupied offset,
    // then walk both entries using the non-rewinding allocation frontier.
    if(c.count===256){
     const q2={...q,dy:500},r2=h.previewReplication(q2),two=h.applyMove(r2,r2.effects.map(e=>e.id)),allocation=two.document.project.world.allocation;
     validateCopy(c,after.document.project,two.document.project,q2,r2.effects);
     assert.equal(h.history().undo,2);life.steps.push('second-paste');life.twoEntries=h.history();
     assert.deepEqual(h.undo().document.project,withAllocation(after.document.project,allocation));life.steps.push('undo-second');
     assert.deepEqual(h.undo().document.project,withAllocation(base.document.project,allocation));life.steps.push('undo-first');
     assert.deepEqual(h.redo().document.project,withAllocation(after.document.project,allocation));life.steps.push('redo-first');
     assert.deepEqual(h.redo().document.project,two.document.project);life.steps.push('redo-second');
    }else{
     assert.deepEqual(h.undo().document.project,withAllocation(base.document.project,after.document.project.world.allocation));life.steps.push('repeat-undo');
     assert.deepEqual(h.redo().document.project,after.document.project);life.steps.push('repeat-redo');
    }
    const saved=h.save(),prior=h.view().document.project,opened=makeHost(true,true,true,true,true,living);
    life.saveBytes=typeof saved==='string'?Buffer.byteLength(saved):saved.byteLength;
    opened.open(saved);assert.deepEqual(nwEncodeNativeDocument({...opened.view().document,savedAt:h.view().document.savedAt}),nwEncodeNativeDocument(h.view().document));
    assert.equal(opened.history().undo,0);assert.equal(opened.history().redo,0);life.steps.push('save-open');
    const edit={...q,targetIds:[q.targetIds[0]],dy:-250},before=opened.view(),priorHistory=opened.history();
    try{
     const r=opened.previewReplication(edit),result=opened.applyMove(r,r.effects.map(e=>e.id));
     validateCopy({...c,count:1},before.document.project,result.document.project,edit,r.effects);
     nwValidateRelationships(result.document.project,nwCreateStructureMeter());
     life.steps.push('subsequent-edit');life.status='passed';
    }catch(e){
     if(diagnostic(e)!=='RESOURCE_EXHAUSTED')throw e;
     assert.equal(opened.view(),before);assert.deepEqual(opened.history(),priorHistory);life.status='edit-resource-refusal';life.editWork=opened.attemptWork();
    }
   }
  }
 }
 return {out,project:after.document.project,effects:review.effects,connectivity:review.connectivity};
}
for(const c of multiplicationII){
 const row={...c,key:multiplicationIIKey(c)};
 try{
  const input=fixture(c),reference=run(c,input,false),indexed=run(c,input,true);row.reference=reference.out;row.indexed=indexed.out;
  const history=run(c,input,true,true);row.reclaimed=history.out;
  const crown=run(c,input,true,true,true);row.crown=crown.out;
  const thousand=run(c,input,true,true,true,true);row.thousand=thousand.out;
  const immortal=run(c,input,true,true,true,true,true);row.immortal=immortal.out;
  const living=run(c,input,true,true,true,true,true,true);row.living=living.out;
  assert.equal(living.out.status,immortal.out.status);assert.equal(living.out.code,immortal.out.code);
  assert.deepEqual(living.out.work.review,immortal.out.work.review);assert.deepEqual(living.out.work.apply,immortal.out.work.apply);
  if(immortal.out.status==='accepted'){
   assert.deepEqual(living.project,immortal.project);assert.deepEqual(living.effects,immortal.effects);assert.deepEqual(living.connectivity,immortal.connectivity);assert.equal(living.out.oracle,immortal.out.oracle);
   if(immortal.out.history==='passed')assert.equal(living.out.history,'passed','Living history regression');
   row.livingParity=living.out.history==='passed'?(immortal.out.history==='passed'?'preserved':'reclaimed'):'remaining-refusal';
  }else row.livingParity='not-applicable';
  assert.equal(immortal.out.status,thousand.out.status);assert.equal(immortal.out.code,thousand.out.code);
  assert.deepEqual(immortal.out.work.review,thousand.out.work.review);assert.deepEqual(immortal.out.work.apply,thousand.out.work.apply);
  if(thousand.out.status==='accepted'){
   assert.deepEqual(immortal.project,thousand.project);assert.deepEqual(immortal.effects,thousand.effects);assert.deepEqual(immortal.connectivity,thousand.connectivity);assert.equal(immortal.out.oracle,thousand.out.oracle);
   if(thousand.out.history==='passed')assert.equal(immortal.out.history,'passed','Immortal history regression');
   row.immortalParity=immortal.out.history==='passed'?(thousand.out.history==='passed'?'preserved':'reclaimed'):'remaining-refusal';
  }else row.immortalParity='not-applicable';
  if(crown.out.status==='accepted'){
   assert.equal(thousand.out.status,'accepted','Thousand admission regression');assert.deepEqual(thousand.project,crown.project);assert.deepEqual(thousand.effects,crown.effects);assert.deepEqual(thousand.connectivity,crown.connectivity);assert.equal(thousand.out.oracle,crown.out.oracle);
   if(crown.out.history==='passed')assert.equal(thousand.out.history,'passed','Thousand history regression');
  }else if(crown.out.status==='semantic-refusal'){assert.equal(thousand.out.status,'semantic-refusal');assert.equal(thousand.out.code,crown.out.code);}
  else assert.notEqual(thousand.out.status,'semantic-refusal');
  if(thousand.out.status==='accepted')assert.equal(thousand.out.oracle,'passed','Independent Thousand oracle must pass');
  row.thousandParity=thousand.out.status==='accepted'?(thousand.out.history==='passed'?(crown.out.history==='passed'?'preserved':crown.out.status==='accepted'?'history-reclaimed':'new-reversible'):'history-refusal'):'refused';
  assert.equal(crown.out.status,history.out.status);assert.equal(crown.out.code,history.out.code);
  assert.deepEqual(crown.out.work.review,history.out.work.review);assert.deepEqual(crown.out.work.apply,history.out.work.apply);
  if(history.out.status==='accepted'){
   assert.deepEqual(crown.project,history.project);assert.deepEqual(crown.effects,history.effects);assert.deepEqual(crown.connectivity,history.connectivity);assert.equal(crown.out.oracle,history.out.oracle);
   if(history.out.history==='passed')assert.equal(crown.out.history,'passed','Canonical history regression');
   row.crownParity=crown.out.history==='passed'?(history.out.history==='passed'?'preserved':'reclaimed'):'remaining-refusal';
  }else row.crownParity='not-applicable';
  assert.equal(history.out.status,indexed.out.status);assert.equal(history.out.code,indexed.out.code);
  assert.deepEqual(history.out.work.review,indexed.out.work.review);assert.deepEqual(history.out.work.apply,indexed.out.work.apply);
  if(indexed.out.status==='accepted'){
   assert.deepEqual(history.project,indexed.project);assert.deepEqual(history.effects,indexed.effects);assert.deepEqual(history.connectivity,indexed.connectivity);
   assert.equal(history.out.oracle,indexed.out.oracle);
   if(indexed.out.history==='passed')assert.equal(history.out.history,'passed','History regression');
   row.historyParity=history.out.history==='passed'?(indexed.out.history==='passed'?'preserved':'reclaimed'):'remaining-refusal';
  }else row.historyParity='not-applicable';
  if(reference.out.status==='accepted'){
   assert.equal(indexed.out.status,'accepted','Indexed regression against reference');
   assert.deepEqual(indexed.project,reference.project);assert.deepEqual(indexed.effects,reference.effects);assert.deepEqual(indexed.connectivity,reference.connectivity);row.parity='exact';
  }else if(reference.out.status==='semantic-refusal'){
   assert.equal(indexed.out.status,'semantic-refusal');assert.equal(indexed.out.code,reference.out.code);row.parity='same-refusal';
  }else row.parity=indexed.out.status==='accepted'?'indexed-only':'both-resource-refusal';
  if(['collision','protected'].includes(c.kind)){
   const code=c.kind==='collision'?'GEOMETRIC_CONFLICT':'AUTHORITY_RESTRICTION';assert.equal(reference.out.code,code);assert.equal(indexed.out.code,code);
  }else{
   assert.notEqual(indexed.out.status,'semantic-refusal');
   if(c.kind==='access'||c.count<=128&&c.background===0)assert.equal(indexed.out.status,'accepted');
  }
  row.status='observed';
 }catch(e){row.status='defect';row.error=String(e.stack??e);rows.push(row);await save();console.error('ROYAL_MULTIPLICATION_II_DEFECT '+JSON.stringify(row));throw e;}
 rows.push(row);await save();
 console.log('ROYAL_MULTIPLICATION_II '+JSON.stringify(row));
}
assert.equal(rows.length,multiplicationII.length);

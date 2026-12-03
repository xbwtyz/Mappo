import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {RC_COHORT,rcHost,rcFixture,rcCases,rcFullPairInventory} from '../scripts/development/native-cartography-cohort.mjs';
import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {nwGetDiagnostic} from '../src/native/world-diagnostic.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=p=>hash(nwCanonicalWorldBytes(p));
const round=n=>Math.round(n*1000)/1000;
const modes=['off','warm'],repeats=2;
const permittedRefusal=new Set(['NO_VERIFIED_CANDIDATE','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','RESOURCE_EXHAUSTED','INVALID_INPUT']);
test('Royal Census RC-1A: frozen baseline paired work, outcome and canonical world bytes',()=>{
 const totals=[];
 for(const spec of RC_COHORT){
  const bytes=rcFixture(spec),reference=rcHost('off').open(bytes).document.project,baseDigest=digest(reference),cases=rcCases(reference),rows=[];
  const start=performance.now(),full=nwValidateRelationships(reference,nwCreateStructureMeter()),fullMs=round(performance.now()-start);
  const pairInventory=rcFullPairInventory(reference);
  for(const c of cases){
   let expected=null;
   for(const mode of modes)for(let repeat=0;repeat<repeats;repeat++){
    const h=rcHost(mode),t0=performance.now(),before=h.open(bytes),adoptMs=round(performance.now()-t0),pre=h.factStats(),history=h.history();
    assert.equal(digest(before.document.project),baseDigest);
    const mem0=process.memoryUsage().heapUsed;let review=null,after=null,code=null,reviewMs=null,applyMs=null;
    const t1=performance.now();
    try{review=h[c.method](c.intent);}catch(e){
     code=nwGetDiagnostic(e)?.code;
     if(!permittedRefusal.has(code))throw e;
    }finally{reviewMs=round(performance.now()-t1);}
    assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
    if(review){
     const t2=performance.now();after=h.applyMove(review,review.effects.map(e=>e.id)).document.project;applyMs=round(performance.now()-t2);
     assert.equal(h.history().undo,1);
    }else{assert.equal(digest(h.view().document.project),baseDigest);assert.deepEqual(h.history(),history);}
    const heapDelta=process.memoryUsage().heapUsed-mem0,work=h.attemptWork(),post=h.factStats(),outcome=after?'committed':'refused';
    assert(work.review&&work.review.limit===2000000&&work.review.spent<=2000000);
    if(after){assert(work.apply&&work.apply.success&&work.apply.limit===4000000&&work.apply.spent<=4000000);nwValidateRelationships(after,nwCreateStructureMeter(),{strictConnectivity:true});}
    // Resource exhaustion is measured as a distinct safe result on scaling
    // cases, not a proof of infeasibility or a regression masked as success.
    if(c.expect==='refused'){assert.equal(outcome,'refused');assert.equal(code,'INVALID_INPUT');}
    else if(spec.id==='small-native')assert.equal(outcome,'committed',c.id+' '+code);
    const effectDigest=hash(JSON.stringify(review?.effects||[])),semantic={outcome,code,result:digest(after||reference),effectDigest,strategy:review?.strategy||null};
    // Allow cold budget exhaustion vs warm success, but never an alternate
    // committed result or unexpected refusal on identical cache mode/repeats.
    if(expected===null)expected=semantic;
    if(expected.outcome===semantic.outcome)assert.deepEqual(semantic,expected,c.id);
    else assert(expected.code==='RESOURCE_EXHAUSTED'||semantic.code==='RESOURCE_EXHAUSTED','non-resource cache outcome mismatch');
    const same=rows.find(r=>r.caseId===c.id&&r.mode===mode);if(same){assert.deepEqual(same.semantic,semantic);assert.deepEqual(same.work,work);}
    rows.push({caseId:c.id,mode,repeat,intent:c.intent,baseDigest,semantic,effectCount:review?.effects.length||0,work,adoptMs,reviewMs,applyMs,adoptionWork:pre.adoptionWork,maintenanceWork:post.maintenanceWork,hits:post.hits-pre.hits,misses:post.misses-pre.misses,avoidedWork:post.avoidedWork-pre.avoidedWork,cacheEstimatedBytes:post.estimatedBytes,heapDeltaBytes:heapDelta});
   }
  }
  assert.equal(rows.length,cases.length*modes.length*repeats);
  const header={version:1,fixture:spec,entities:reference.world.entities.length,relations:reference.world.relations.length,archiveBytes:bytes.length,baseDigest,pairInventory,fullValidationWork:full.work.spent,fullValidationMs:fullMs,exactPredicateCount:null,heapMetric:'process heap delta; noisy, not peak memory',scheduled:rows.length};
  console.log('ROYAL_CENSUS_FIXTURE '+JSON.stringify(header));
  for(const row of rows)console.log('ROYAL_CENSUS_CASE '+JSON.stringify({fixture:spec.id,...row}));
  const summary={fixture:spec.id,scheduled:rows.length,committed:rows.filter(r=>r.semantic.outcome==='committed').length,refused:rows.filter(r=>r.semantic.outcome==='refused').length};
  totals.push(summary);
 }
 assert.equal(totals.reduce((n,r)=>n+r.scheduled,0),80);
 console.log('ROYAL_CENSUS_TOTAL '+JSON.stringify({version:1,scheduled:80,fixtures:totals}));
});

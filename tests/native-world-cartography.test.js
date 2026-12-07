import {nwChooseCoordinated,nwVerifyCoordinatedDelta,nwChooseGroupCandidate} from '../src/native/world-coordinator.js';
import {nwVerifyGroupDelta} from '../src/native/world-group-delta.js';
import {nwNormalizeRoadEdit,nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta} from '../src/native/world-road-edit.js';
import {nwCreateAuthority,nwRequireAuthority} from '../src/native/world-authority.js';
import {nwCreateRoyalLedger,nwLedgerMeasure} from '../src/native/world-ledger.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {RC_COHORT,rcHost,rcFixture,rcCases,rcFullPairInventory} from '../scripts/development/native-cartography-cohort.mjs';
import {nwCanonicalWorldBytes,nwEncodeNativeDocument} from '../src/native/world-archive.js';
import {nwValidateGeometry,nwCreateGeometryIndexContext,nwResetGeometryIndexContext,nwOpenGeometryReview,nwWithGeometryCandidate,nwWithCoordinatorProof,nwValidateGeometryForReview} from '../src/native/world-geometry.js';
import {RC_INDEX_OPTIONS,rcIndexRows,rcContest,rcAccessDependencyProbe} from '../scripts/development/native-cartography-index-contest.mjs';
import {nwInventoryAffectedAccess} from '../src/native/world-access-inventory.js';
import {nwValidateRelationships,nwWithCanonicalSeal,nwWithResearchRelationshipGrid} from '../src/native/world-relationships.js';
import {nwGetDiagnostic} from '../src/native/world-diagnostic.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwCreatePreviewHost,nwCreateEditorHost,nwEditorHostWork} from '../src/native/preview-host.js';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=p=>hash(nwCanonicalWorldBytes(p));
const round=n=>Math.round(n*1000)/1000;
const modes=['off','warm'],repeats=2;
const permittedRefusal=new Set(['NO_VERIFIED_CANDIDATE','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','RESOURCE_EXHAUSTED','INVALID_INPUT']);
test('RC-7A final Cartographers Tournament: frozen RC-1A census and unobserved paired repeat',()=>{
 const totals=[],tournament=[];
 for(const spec of RC_COHORT){
  const bytes=rcFixture(spec),reference=rcHost('off').open(bytes).document.project,baseDigest=digest(reference),cases=rcCases(reference),rows=[];
  const start=performance.now(),full=nwValidateRelationships(reference,nwCreateStructureMeter()),fullMs=round(performance.now()-start);
  const pairInventory=rcFullPairInventory(reference);
  for(const c of cases){
   let expected=null;
   for(const mode of modes)for(let repeat=0;repeat<repeats;repeat++){
    const pair={};
    for(const geometryMode of repeat%2===0?['scan','adaptive-seal']:['adaptive-seal','scan']){
    const h=rc3Host(geometryMode,mode),t0=performance.now(),before=h.open(bytes),adoptMs=round(performance.now()-t0),pre=h.factStats(),history=h.history();
    assert.equal(digest(before.document.project),baseDigest);
    const mem0=process.memoryUsage().heapUsed;let review=null,after=null,code=null,diagnostic=null,reviewMs=null,applyMs=null;
    const t1=performance.now();
    try{review=h[c.method](c.intent);}catch(e){
     code=nwGetDiagnostic(e)?.code;diagnostic={code,message:e.message};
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
    if(geometryMode==='scan'){
    if(expected===null)expected=semantic;
    if(expected.outcome===semantic.outcome)assert.deepEqual(semantic,expected,c.id);
    else assert(expected.code==='RESOURCE_EXHAUSTED'||semantic.code==='RESOURCE_EXHAUSTED','non-resource cache outcome mismatch');
    const same=rows.find(r=>r.caseId===c.id&&r.mode===mode);if(same){assert.deepEqual(same.semantic,semantic);assert.deepEqual(same.work,work);}
    }
    const row={caseId:c.id,mode,repeat,intent:c.intent,baseDigest,semantic,effectCount:review?.effects.length||0,work,adoptMs,reviewMs,applyMs,adoptionWork:pre.adoptionWork,maintenanceWork:post.maintenanceWork,hits:post.hits-pre.hits,misses:post.misses-pre.misses,avoidedWork:post.avoidedWork-pre.avoidedWork,cacheEstimatedBytes:post.estimatedBytes,heapDeltaBytes:heapDelta};
    if(geometryMode==='scan')rows.push(row);
    pair[geometryMode]={...row,diagnostic,reviewSemantic:review?rc3Semantic(review):null,attempts:review?.attempts?.map(({work,...a})=>a)??null,history:h.history(),allocation:h.view().document.project.world.allocation};
    }
    const scan=pair.scan,seal=pair['adaptive-seal'];
    for(const key of ['semantic','diagnostic','reviewSemantic','attempts','history','allocation','baseDigest'])assert.deepEqual(seal[key],scan[key],c.id+' '+key);
    assert.equal(seal.adoptionWork,scan.adoptionWork);
    assert(seal.work.review.spent<=scan.work.review.spent*1.1);
    if(scan.work.apply)assert(seal.work.apply.spent<=scan.work.apply.spent*1.1);else assert.equal(seal.work.apply,null);
    if(spec.id==='small-native'){assert.equal(seal.work.review.spent,scan.work.review.spent);assert.equal(seal.work.apply?.spent,scan.work.apply?.spent);}
    const {reviewSemantic:sr,allocation:sa,...srow}=scan,{reviewSemantic:or,allocation:oa,...orow}=seal;
    tournament.push({fixture:spec.id,caseId:c.id,factMode:mode,repeat,first:repeat%2===0?'scan':'adaptive-seal',scan:srow,seal:orow});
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
 assert.equal(tournament.length,80);
 const stable=new Map(),summary=[];
 for(const r of tournament){
  const key=[r.fixture,r.caseId,r.factMode].join('|'),previous=stable.get(key);
  if(previous)for(const k of ['scan','seal']){assert.deepEqual(r[k].semantic,previous[k].semantic);assert.deepEqual(r[k].work,previous[k].work);}
  else stable.set(key,r);
  console.log('ROYAL_FINAL_TOURNAMENT '+JSON.stringify(r));
 }
 for(const spec of RC_COHORT)for(const factMode of modes){
  const rs=tournament.filter(r=>r.fixture===spec.id&&r.factMode===factMode),ok=rs.filter(r=>r.scan.semantic.outcome==='committed');
  assert.equal(rs.length,10);assert.equal(ok.length,8);
  const stats=k=>({adopt:rcTimeDistribution(rs.map(r=>r[k].adoptMs)),review:rcTimeDistribution(ok.map(r=>r[k].reviewMs)),apply:rcTimeDistribution(ok.map(r=>r[k].applyMs)),refusal:rcTimeDistribution(rs.filter(r=>r.scan.semantic.outcome==='refused').map(r=>r[k].reviewMs)),reviewWork:rcTimeDistribution(ok.map(r=>r[k].work.review.spent)),applyWork:rcTimeDistribution(ok.map(r=>r[k].work.apply.spent)),maintenanceWork:rcTimeDistribution(ok.map(r=>r[k].maintenanceWork)),factCacheEstimatedBytes:rcTimeDistribution(ok.map(r=>r[k].cacheEstimatedBytes))});
  const scan=stats('scan'),seal=stats('seal'),reviewReduction=1-seal.reviewWork.p50/scan.reviewWork.p50,applyReduction=1-seal.applyWork.p50/scan.applyWork.p50;
  if(factMode==='warm'&&spec.id!=='small-native'){assert(reviewReduction>=.25,spec.id+' Review target');assert(applyReduction>=.20,spec.id+' Apply target');}
  summary.push({fixture:spec.id,factMode,matched:rs.length,committed:ok.length,refused:rs.length-ok.length,scan,seal,reviewReduction,applyReduction});
 }
 console.log('ROYAL_FINAL_TOURNAMENT_SUMMARY '+JSON.stringify({version:1,node:process.version,platform:process.platform,arch:process.arch,matched:80,executions:160,committedPerMode:64,refusedPerMode:16,semanticDiscrepancies:0,summary,observer:'off',timing:'descriptive paired alternating order, two repeats per case; JIT/GC and single runner remain',memory:'logical fact cache estimate; raw process heap delta not peak'}));
});




test('RC-1B actual geometry scan telemetry preserves exact meter and validation evidence',()=>{
 for(const spec of RC_COHORT){
  const p=rcHost('off').open(rcFixture(spec)).document.project,plain=nwValidateGeometry(p,nwCreateStructureMeter()),observed=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true});
  const {pairTelemetry,...rest}=observed;assert.deepEqual(rest,plain);assert(!Object.hasOwn(plain,'pairTelemetry'));
  const expected=rcFullPairInventory(p);
  for(const k of ['roadRoad','buildingBuilding','roadBuilding'])assert.equal(pairTelemetry[k],expected[k]);
  assert(Object.values(pairTelemetry).every(n=>Number.isSafeInteger(n)&&n>=0));
  assert(pairTelemetry.roadRoadNarrow<=pairTelemetry.roadRoad);
  console.log('ROYAL_CENSUS_NARROW '+JSON.stringify({fixture:spec.id,...pairTelemetry,geometryWork:plain.work.spent,primitivePredicateCount:null}));
 }
});

test('RC-1B negative-coordinate crossing across proposed cell boundary and protected companion refusal',()=>{
 const spec=RC_COHORT.find(s=>s.id==='sparse-96'),bytes=rcFixture(spec),source=rcHost('off').open(bytes).document;
 const w=source.project.world,oldRoad=w.entities.find(e=>e.kind==='road'&&w.entities.some(j=>j.id===e.payload.startId&&j.geometry.position.x===-200&&j.geometry.position.y===400));
 assert(oldRoad);
 // Cross a remote road at (-150,400) and straddle y=400. This is not an
 // organizational boundary; candidate index cell boundaries are not schema.
 const q={operation:'road-draw',nodes:[{x:-150,y:380},{x:-150,y:420}],width:4};
 const locked=structuredClone(source);locked.project.world.policies.locks.push({targetId:oldRoad.id,aspect:'geometry'});
 const lockedBytes=nwEncodeNativeDocument(locked);let oracle=null;
 for(const mode of modes){
  const h=rcHost(mode),before=h.open(bytes),t0=performance.now(),r=h.previewRoad(q),reviewMs=round(performance.now()-t0);
  assert.equal(h.view(),before);assert.equal(r.effects.filter(e=>e.action==='create').length,6);
  assert(r.effects.some(e=>e.id===oldRoad.id&&e.action==='reshape'));
  const t1=performance.now(),out=h.applyMove(r,r.effects.map(e=>e.id)).document.project,applyMs=round(performance.now()-t1);
  nwValidateRelationships(out,nwCreateStructureMeter(),{strictConnectivity:true});
  const site=out.world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===-150&&e.geometry.position.y===400);
  assert(site);assert.equal(out.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(site.id)).length,4);
  const semantic={baseDigest:digest(before.document.project),result:digest(out),effects:r.effects};if(oracle)assert.deepEqual(semantic,oracle);else oracle=semantic;
  console.log('ROYAL_CENSUS_BOUNDARY '+JSON.stringify({mode,outcome:'committed',intent:q,...semantic,work:h.attemptWork(),reviewMs,applyMs}));
  const guard=rcHost(mode),prior=guard.open(lockedBytes),history=guard.history();
  assert.throws(()=>guard.previewRoad(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
  assert.equal(guard.view(),prior);assert.deepEqual(guard.history(),history);
  console.log('ROYAL_CENSUS_BOUNDARY '+JSON.stringify({mode,outcome:'refused',intent:q,code:'AUTHORITY_RESTRICTION',baseDigest:digest(prior.document.project),work:guard.attemptWork()}));
 }
});


test('RC-2A detached index contest: identical ordered conservative pair inventory and measured work',()=>{
 for(const spec of RC_COHORT){
  const h=rcHost('off'),p=h.open(rcFixture(spec)).document.project,m=nwCreateStructureMeter(),rows=rcIndexRows(p,m);
  const plain=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true}).pairTelemetry;
  const reference=rcContest(rows,'scan'),expected=rcFullPairInventory(p);
  assert.equal(reference.samples[0].pairVisits,expected.total);
  for(const key of ['roadRoad','buildingBuilding','roadBuilding'])assert.equal(reference.samples[0].narrow[key],plain[key+'Narrow']);
  for(const kind of RC_INDEX_OPTIONS){
   const r=kind==='scan'?reference:rcContest(rows,kind);
   assert.deepEqual(r.pairs,reference.pairs,spec.id+' '+kind);
   for(const s of r.samples){const {queryMs,...stable}=s,{queryMs:_,...first}=r.samples[0];assert.deepEqual(stable,first);}
   const {pairs,...report}=r;
   console.log('ROYAL_CARTOGRAPHER '+JSON.stringify({fixture:spec.id,preparationWork:m.snapshot().spent,candidateDigest:hash(JSON.stringify(pairs)),candidatePairs:pairs.length,...report}));
  }
  // A real detached accepted road addition is a new index snapshot. Rebuild
  // each option and compare to the full reference, never reuse stale rows.
  if(spec.id==='small-native'||spec.id==='sparse-96'){
   const q={operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6},r=h.previewRoad(q),after=h.applyMove(r,r.effects.map(e=>e.id)).document.project,next=rcIndexRows(after);
   const scan=rcContest(next,'scan',1);
   for(const kind of RC_INDEX_OPTIONS){
    const out=rcContest(next,kind,1);assert.deepEqual(out.pairs,scan.pairs);
    const {pairs,...report}=out;console.log('ROYAL_CARTOGRAPHER_REBUILD '+JSON.stringify({fixture:spec.id,baseDigest:digest(p),afterDigest:digest(after),candidateDigest:hash(JSON.stringify(pairs)),...report}));
   }
  }
 }
});
test('RC-2A broad-phase adversarial envelopes: negative boundary, margin, large spans and overflow fallback',()=>{
 const row=(id,minX,minY,maxX,maxY,radius=0,polygonCount=1)=>({id,box:{minX,minY,maxX,maxY},radius,polygonCount});
 // Detached adversarial envelopes, not admitted native geometry. Include
 // exact cell edges, near-epsilon contact, wide roads, long/bent envelopes,
 // and multipart outer-envelope false positives; holes do not shrink bounds.
 const rows={roads:[row('r0',-100000,-48,100000,-48,4),row('r1',-48,-49,-48,-40,6),row('r2',0,0,48,48,20),row('r3',48+5e-9,48,60,60,4),row('r4',-500,-500,500,500,2)],buildings:[row('b0',-49,-48,-48,-47),row('b1',48+5e-9,48,52,52),row('b2',60,50,64,54,0,2),row('b3',-100000,-100000,100000,100000,0,3),row('b4',-20,-20,-10,-10),row('b5',-48-5e-9,-46,-48,-45)]};
 const ref=rcContest(rows,'scan',1);assert(ref.pairs.length>0);
 for(const kind of RC_INDEX_OPTIONS){
  const out=rcContest(rows,kind,1);assert.deepEqual(out.pairs,ref.pairs,kind);
  if(kind.startsWith('grid-')){assert(out.storage.overflow>0);assert(out.samples[0].fallbackQueries>0);}
  const {pairs,...report}=out;console.log('ROYAL_CARTOGRAPHER_EDGE '+JSON.stringify({candidateDigest:hash(JSON.stringify(pairs)),candidatePairs:pairs.length,...report}));
 }
});


test('RC-2B native courtyard, multipart building, bent road and detached fixed-inventory updates',()=>{
 const spec=RC_COHORT.find(s=>s.id==='sparse-96'),source=structuredClone(rcHost('off').open(rcFixture(spec)).document),w=source.project.world,a=w.allocation.namespaces[0];
 const p=(x,y)=>({x,y}),xyz=(x,y)=>({x,y,z:0}),rect=(x,y,width,height)=>[p(x,y),p(x+width,y),p(x+width,y+height),p(x,y+height)];
 const add=(kind,geometry,payload)=>{const e={id:'e:'+a.namespace+':'+(++a.highWater),kind,origin:'authored',geometry,payload};w.entities.push(e);return e;};
 const building=(x,y,polygons)=>add('building',{kind:'localArea',polygons,transform:{x,y,z:0,rotation:0}},{functionalClass:'decorative',height:3,ports:[]});
 const courtyard=building(-1200,-1200,[{outer:rect(0,0,32,32),holes:[rect(4,4,24,24).reverse()]},{outer:rect(48,0,8,8),holes:[]}]);
 const inner=building(-1190,-1190,[{outer:rect(0,0,4,4),holes:[]}]);
 const left=add('junction',{kind:'point',position:xyz(-1280,-1248)},{}),right=add('junction',{kind:'point',position:xyz(-1100,-1248)},{});
 const bent=add('road',{kind:'path',interior:[xyz(-1200,-1264)]},{startId:left.id,endId:right.id,width:6,class:'ordinary',rights:'public'});
 const before=rcHost('off').open(nwEncodeNativeDocument(source)).document.project;
 const baseRows=rcIndexRows(before),baseJSON=JSON.stringify(baseRows),baseScan=rcContest(baseRows,'scan',1);
 assert(baseScan.pairs.some(([k,x,y])=>k==='buildingBuilding'&&[x,y].includes(courtyard.id)&&[x,y].includes(inner.id)));
 // Independently validated, detached edits; no public index authority.
 const staged=structuredClone(before),es=new Map(staged.world.entities.map(e=>[e.id,e]));
 es.get(inner.id).geometry.transform.x+=8;es.get(bent.id).geometry.interior[0].y-=16;
 const after=nwValidateRelationships(staged,nwCreateStructureMeter(),{strictConnectivity:true});assert.equal(after.stage,'relationships');
 rc5ProofPair('complex courtyard, multipart and bent road',m=>rc5Relationship(staged,m));
 const next=rcIndexRows(staged),full=rcContest(next,'scan',3);
 const complex=rc3GeometryParity(staged);
 console.log('ROYAL_CARTOGRAPHER_NATIVE '+JSON.stringify({fixture:'native-complex',...complex}));
 // Move the inner building into the courtyard wall. The two validators
 // must refuse with identical first diagnostic, not only identical counts.
 const conflict=structuredClone(staged),bad=conflict.world.entities.find(e=>e.id===inner.id);
 bad.geometry.transform.x=-1200;
 function refusal(broadPhase){
  try{nwValidateGeometry(conflict,nwCreateStructureMeter(),{broadPhase});}
  catch(e){const diagnostic=nwGetDiagnostic(e);assert.equal(diagnostic?.code,'GEOMETRIC_CONFLICT');return {message:e.message,diagnostic};}
  assert.fail('overlap must be refused');
 }
 assert.deepEqual(refusal('adaptive'),refusal('scan'));
 rc5ProofPair('courtyard collision ordering',m=>rc5Relationship(conflict,m),'GEOMETRIC_CONFLICT');
 const telemetry=nwValidateGeometry(staged,nwCreateStructureMeter(),{pairTelemetry:true}).pairTelemetry;
 for(const k of ['roadRoad','buildingBuilding','roadBuilding'])assert.equal(full.samples[0].narrow[k],telemetry[k+'Narrow']);
 for(const kind of ['grid-16','grid-48','grid-128']){
  const rebuild=rcContest(next,kind,3),update=rcContest(next,kind,3,baseRows);
  assert.deepEqual(rebuild.pairs,full.pairs);assert.deepEqual(update.pairs,full.pairs);assert.deepEqual(update.storage,rebuild.storage);
  assert.equal(update.update.changed,2);assert.equal(JSON.stringify(baseRows),baseJSON);
  console.log('ROYAL_CARTOGRAPHER_UPDATE '+JSON.stringify({kind,baseDigest:digest(before),afterDigest:digest(staged),candidateDigest:hash(JSON.stringify(full.pairs)),candidatePairs:full.pairs.length,fullWork:full.samples[0].queryWork,rebuildWork:rebuild.buildWork,originalBuildWork:update.buildWork,update:update.update,queryWork:update.samples[0].queryWork,storage:update.storage,heapMetric:'logical storage only'}));
 }
 const invalid={roads:next.roads,buildings:next.buildings.slice(1)};
 assert.throws(()=>rcContest(invalid,'grid-16',1,baseRows),/fixed-inventory/);
});


// RC-3A direct native validation opt-in: compare exact stage evidence and
// narrow dispatch counts; compare resource work separately, not as semantics.
function rc3GeometryParity(p){
 const before=digest(p);
 const scan=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true});
 const indexed=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true,broadPhase:'adaptive'});
 const {work:sw,pairTelemetry:st,...se}=scan,{work:iw,pairTelemetry:it,...ie}=indexed;
 assert.deepEqual(ie,se);
 for(const k of ['roadRoad','buildingBuilding','roadBuilding'])assert.equal(it[k+'Narrow'],st[k+'Narrow'],k);
 assert.equal(digest(p),before);
 return {scan:sw.spent,adaptive:iw.spent,scanPairs:st.roadRoad+st.buildingBuilding+st.roadBuilding,adaptivePairs:it.roadRoad+it.buildingBuilding+it.roadBuilding};
}
test('RC-3A opt-in native adaptive broad phase: frozen geometry parity and deterministic work',()=>{
 for(const spec of RC_COHORT){
  const p=rcHost('off').open(rcFixture(spec)).document.project;
  const first=rc3GeometryParity(p);assert.deepEqual(rc3GeometryParity(p),first);
  if(spec.id==='small-native'){assert.equal(first.scan,first.adaptive);assert.equal(first.scanPairs,first.adaptivePairs);}
  if(spec.id==='sparse-96'||spec.id==='dense-96')assert(first.adaptivePairs<first.scanPairs);
  console.log('ROYAL_CARTOGRAPHER_NATIVE '+JSON.stringify({fixture:spec.id,...first}));
 }
});


test('RC-3B runtime context reconciles current membership, reversal, inventory change and failure',()=>{
 const base=rcHost('off').open(rcFixture(RC_COHORT.find(s=>s.id==='sparse-96'))).document.project;
 const context=nwCreateGeometryIndexContext(),other=nwCreateGeometryIndexContext();
 const moved=structuredClone(base),decor=moved.world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative'&&e.geometry.transform.x<=-400);
 assert(decor.length>=2);
 const first=decor[0],second=decor[1],id=first.id;
 first.geometry.transform.x+=16;
 function check(p,expected,token=context){
  const before=digest(p);
  const scan=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true});
  const cold=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true,broadPhase:'adaptive'});
  const warm=nwValidateGeometry(p,nwCreateStructureMeter(),{pairTelemetry:true,broadPhase:'adaptive',indexContext:token});
  const {work, pairTelemetry,indexLifecycle,...semantic}=warm,{work:sw,pairTelemetry:st,...reference}=scan;
  assert.deepEqual(semantic,reference);assert.deepEqual(pairTelemetry,cold.pairTelemetry);
  for(const k of ['roadRoad','buildingBuilding','roadBuilding'])assert.equal(pairTelemetry[k+'Narrow'],st[k+'Narrow']);
  assert.equal(indexLifecycle.buildings,expected);assert.equal(digest(p),before);
  console.log('ROYAL_CARTOGRAPHER_LIFECYCLE '+JSON.stringify({expected,scan:sw.spent,cold:cold.work.spent,context:work.spent}));
 }
 check(base,'rebuilt');check(base,'reused');check(moved,'updated');check(base,'updated');check(moved,'updated');
 check(base,'rebuilt',other);check(base,'reused',other);
 // Changed geometry must not reuse an acceptance result. Move into a
 // neighboring building and verify refusal.
 const bad=structuredClone(moved),b=bad.world.entities.find(e=>e.id===id);
 b.geometry.transform.x=second.geometry.transform.x;b.geometry.transform.y=second.geometry.transform.y;
 function refusal(options){
  try{nwValidateGeometry(bad,nwCreateStructureMeter(),options);}
  catch(e){const diagnostic=nwGetDiagnostic(e);assert.equal(diagnostic?.code,'GEOMETRIC_CONFLICT');return {message:e.message,diagnostic};}
  assert.fail('overlap must be refused');
 }
 assert.deepEqual(refusal({broadPhase:'adaptive',indexContext:context}),refusal({}));
 check(base,'rebuilt');check(base,'reused');
 // A partially processed validation cannot leave a reusable index.
 assert.throws(()=>nwValidateGeometry(moved,nwCreateStructureMeter(1),{broadPhase:'adaptive',indexContext:context}),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 check(base,'rebuilt');
 // Retire a decorative record and restore it: ordered inventory mismatch
 // forces fresh construction, not positional reuse of stale buckets.
 const retired=structuredClone(base);retired.world.entities=retired.world.entities.filter(e=>e.id!==id);
 check(retired,'rebuilt');check(base,'rebuilt');
 nwResetGeometryIndexContext(context);check(base,'rebuilt');
 check(base,'reused',other);
 assert.throws(()=>nwValidateGeometry(base,nwCreateStructureMeter(),{broadPhase:'adaptive',indexContext:{}}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


// RC-3C: real host transactions with root Review-only opt-in. Reference
// independent Apply must still produce identical canonical bytes and effects.
function rc3Host(geometryMode,factMode='warm'){
 let n=0;
 return nwCreatePreviewHost({geometryMode,factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-03T00:00:00.000Z'});
}
function rc3Semantic(review){
 const {work,...rest}=review;
 // Strategy attempt work is telemetry, not a semantic receipt. Preserve
 // the selected strategy, effects, intent, plan and connectivity.
 const {attempts,...semantic}=rest;
 return semantic;
}
test('RC-3C matched host Review and independent Apply across frozen fixture intents',()=>{
 let indexedCalls=0,scheduled=0,filtered=0;const coordinatorCoverage=new Map(),timings=[];
 for(const spec of RC_COHORT){
  const bytes=rcFixture(spec),reference=rc3Host('scan').open(bytes).document.project;
  for(const c of rcCases(reference))for(const factMode of modes){
   const results=[];
   for(const geometryMode of ['scan','adaptive','adaptive-proof','adaptive-apply','adaptive-seal']){
    const host=rc3Host(geometryMode,factMode),adoptStart=performance.now(),base=host.open(bytes),adoptMs=performance.now()-adoptStart,history=host.history(),preFacts=host.factStats();
    const ledger=nwCreateRoyalLedger();let review=null,code=null,applyMs=null;
    const reviewStart=performance.now();
    try{review=ledger.observe(()=>host[c.method](c.intent));}catch(e){code=nwGetDiagnostic(e)?.code;if(!permittedRefusal.has(code))throw e;}
    const reviewMs=performance.now()-reviewStart;
    assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
    const attempt=host.attemptWork(),index=attempt.indexReview,reviewLedger=ledger.stats();
    rcLedgerCheck(reviewLedger,attempt.review.spent);
    if(index){indexedCalls+=index.calls;filtered+=index.obstructionFiltered;}
    if(c.expect==='refused'){assert.equal(code,'INVALID_INPUT');assert.equal(review,null);}
    else assert(review,c.id+' '+geometryMode+' '+code);
    const semantic=review?rc3Semantic(review):null;
    let final=digest(base.document.project),apply=null,applyLedger=null;
    if(review){
     const consent=review.effects.map(e=>e.id),applyStart=performance.now();
     const after=ledger.observe(()=>host.applyMove(review,consent));applyMs=performance.now()-applyStart;
     final=digest(after.document.project);apply=host.attemptWork().apply;applyLedger=ledger.stats();rcLedgerCheck(applyLedger,apply.spent);
     nwValidateRelationships(after.document.project,nwCreateStructureMeter(),{strictConnectivity:true});
    }
    if(['scan','adaptive'].includes(geometryMode))console.log('ROYAL_LEDGER '+JSON.stringify({fixture:spec.id,caseId:c.id,factMode,geometryMode,review:rcLedgerSummarize(reviewLedger,attempt.review.spent),apply:applyLedger?rcLedgerSummarize(applyLedger,apply.spent):null}));
    results.push({code,semantic,final,apply,reviewWork:attempt.review,index,attempts:review?.attempts?.map(({work,...rest})=>rest),ledger:rcLedgerSummarize(reviewLedger,attempt.review.spent),applyIndex:host.attemptWork().indexApply,applyLedger:applyLedger?rcLedgerSummarize(applyLedger,apply.spent):null,history:host.history()});
    if(['scan','adaptive-seal'].includes(geometryMode)){
     const timing=rcTimeRow({fixture:spec.id,caseId:c.id,factMode,geometryMode,observed:true,code,adoptMs,reviewMs,applyMs,preFacts,postFacts:host.factStats(),work:host.attemptWork(),review,reviewLedger,applyLedger});
     timings.push(timing);
     if(c.id==='building-access'&&factMode==='warm'){
      // Bounded extra witness, not a second full qualification. Measure
      // the same transaction without ledger snapshot collection.
      const plain=rc3Host(geometryMode,factMode),start=performance.now(),prior=plain.open(bytes),plainAdopt=performance.now()-start,pre=plain.factStats(),t=performance.now(),r=plain[c.method](c.intent),plainReview=performance.now()-t;
      const ids=r.effects.map(e=>e.id),u=performance.now(),after=plain.applyMove(r,ids),plainApply=performance.now()-u;
      assert.equal(digest(prior.document.project),digest(base.document.project));assert.deepEqual(r,review);
      assert.equal(digest(after.document.project),final);assert.deepEqual(plain.history(),host.history());assert.deepEqual(plain.attemptWork(),host.attemptWork());assert.deepEqual(plain.factStats(),host.factStats());
      timings.push(rcTimeRow({fixture:spec.id,caseId:c.id,factMode,geometryMode,observed:false,code:null,adoptMs:plainAdopt,reviewMs:plainReview,applyMs:plainApply,preFacts:pre,postFacts:plain.factStats(),work:plain.attemptWork(),review:r,reviewLedger:null,applyLedger:null}));
     }
    }
   }
   const [scan,adaptive,proof,commit,seal]=results;
   assert.deepEqual(seal.semantic,scan.semantic);assert.deepEqual(seal.attempts,scan.attempts);assert.equal(seal.code,scan.code);assert.equal(seal.final,scan.final);assert.deepEqual(seal.history,scan.history);
   const sealReview=seal.ledger.stages['canonical-seal']?.calls??0,sealApply=seal.applyLedger?.stages['canonical-seal']?.calls??0;
   assert(sealReview<=1&&sealApply<=1);assert.equal(seal.ledger.stages.relationships?.calls??0,(commit.ledger.stages.relationships?.calls??0)-sealReview);
   assert.equal(seal.ledger.stages.geometry?.calls??0,(commit.ledger.stages.geometry?.calls??0)-sealReview);
   assert(seal.reviewWork.spent<=scan.reviewWork.spent*1.1);
   if(seal.apply){assert.equal(seal.apply.limit,commit.apply.limit);assert.equal(seal.apply.success,true);assert(seal.apply.spent<=scan.apply.spent*1.1);assert.equal(seal.applyLedger.stages.relationships.calls,commit.applyLedger.stages.relationships.calls-sealApply);assert.equal(seal.applyLedger.stages.geometry.calls,commit.applyLedger.stages.geometry.calls-sealApply);assert.equal(seal.applyLedger.stages.canonical.calls,commit.applyLedger.stages.canonical.calls);}
   if(spec.id==='small-native'||c.id==='parcel-local'||c.expect==='refused'){assert.equal(sealReview,0);assert.equal(sealApply,0);assert.deepEqual(seal.reviewWork,commit.reviewWork);assert.deepEqual(seal.apply,commit.apply);}
   else {assert.equal(sealReview,1,c.id+' Review seal');assert.equal(sealApply,1,c.id+' Apply seal');assert(seal.reviewWork.spent<commit.reviewWork.spent);assert(seal.apply.spent<commit.apply.spent);}
   console.log('ROYAL_SEAL '+JSON.stringify({fixture:spec.id,caseId:c.id,factMode,code:scan.code,review:{scan:scan.reviewWork.spent,adaptive:commit.reviewWork.spent,seal:seal.reviewWork.spent,removed:sealReview},apply:seal.apply?{scan:scan.apply.spent,adaptive:commit.apply.spent,seal:seal.apply.spent,removed:sealApply}:null,ledger:seal.ledger,applyLedger:seal.applyLedger}));
   assert.deepEqual(commit.semantic,scan.semantic,c.id+' Apply semantics');assert.deepEqual(commit.attempts,scan.attempts);assert.equal(commit.code,scan.code);assert.equal(commit.final,scan.final);assert.deepEqual(commit.history,scan.history);
   assert.deepEqual(commit.reviewWork,proof.reviewWork,'Review must remain identical');
   assert.deepEqual(commit.index,proof.index);
   if(commit.apply){
    assert.equal(commit.apply.success,true);assert.equal(commit.apply.limit,scan.apply.limit);assert(commit.apply.spent<=scan.apply.spent*1.1,'Apply regression ceiling');
    assert.equal(commit.applyIndex.scopes,4);assert(commit.applyIndex.calls>0);assert.equal(commit.applyIndex.calls,commit.applyIndex.completed);
    assert.equal(commit.applyLedger.stages.relationships.calls,scan.applyLedger.stages.relationships.calls,'no relationship checks removed');assert.equal(commit.applyLedger.stages.geometry.calls,scan.applyLedger.stages.geometry.calls,'no geometry checks removed');
    if(spec.id!=='small-native')assert(commit.applyIndex.filtered>0);else assert.equal(commit.apply.spent,scan.apply.spent);
   }else{assert.equal(commit.applyIndex,null);assert.equal(commit.apply,null);}
   console.log('ROYAL_APPLY_TREASURY '+JSON.stringify({fixture:spec.id,caseId:c.id,factMode,code:scan.code,review:commit.reviewWork.spent,scan:scan.apply?.spent??null,adaptive:commit.apply?.spent??null,index:commit.applyIndex,ledger:commit.applyLedger}));
   assert.deepEqual(proof.semantic,scan.semantic,c.id+' proof semantics');
   assert.deepEqual(proof.attempts,scan.attempts,c.id+' exact attempt ordering');
   assert.equal(proof.code,scan.code);assert.equal(proof.final,scan.final);assert.deepEqual(proof.apply,scan.apply,c.id+' proof independent Apply');
   assert(proof.reviewWork.spent<=scan.reviewWork.spent*1.1,c.id+' regression ceiling');
   if(c.expect==='committed'&&spec.id!=='small-native')assert(proof.index.proofCalls>0,c.id+' proof must execute');
   if(c.expect==='refused')assert.equal(proof.index.proofCalls,0);
   assert.equal(proof.index.proofCalls,proof.index.proofCompleted);
   console.log('ROYAL_REVIEW_TREASURY '+JSON.stringify({fixture:spec.id,caseId:c.id,factMode,code:scan.code,scan:scan.reviewWork.spent,candidate:adaptive.reviewWork.spent,proof:proof.reviewWork.spent,apply:scan.apply?.spent??null,index:proof.index,ledger:proof.ledger}));
   assert.deepEqual(adaptive.semantic,scan.semantic,c.id);
   assert.equal(adaptive.code,scan.code);assert.equal(adaptive.final,scan.final);
   // Apply is intentionally unchanged, independent and uncached.
   assert.deepEqual(adaptive.apply,scan.apply,c.id+' independent Apply');
   scheduled++;
   if(['parcel-local','building-access','group-access'].includes(c.id)&&spec.id!=='small-native'){
    const key=c.id;
    coordinatorCoverage.set(key,(coordinatorCoverage.get(key)||0)+adaptive.index.coordinatorCompleted);
   }
   console.log('ROYAL_CARTOGRAPHER_TRANSACTION '+JSON.stringify({fixture:spec.id,caseId:c.id,factMode,code:scan.code,scan:scan.reviewWork.spent,adaptive:adaptive.reviewWork.spent,apply:scan.apply?.spent??null,index:adaptive.index}));
  }
 }
 assert.equal(scheduled,40);assert(indexedCalls>0,'adaptive path must actually execute');assert(filtered>0,'scoped relationship filtering must actually execute');
 for(const id of ['parcel-local','building-access','group-access'])assert(coordinatorCoverage.get(id)>0,id+' must execute indexed candidate validation');
 assert.equal(timings.filter(r=>r.observed).length,80);assert.equal(timings.filter(r=>!r.observed).length,8);
 for(const r of timings)console.log('ROYAL_TIMEKEEPER '+JSON.stringify(r));
 const groups=[];
 for(const fixture of RC_COHORT.map(s=>s.id))for(const factMode of modes)for(const geometryMode of ['scan','adaptive-seal']){
  const rs=timings.filter(r=>r.observed&&r.fixture===fixture&&r.factMode===factMode&&r.geometryMode===geometryMode),success=rs.filter(r=>!r.code);
  assert.equal(rs.length,5);assert.equal(success.length,4);
  groups.push({fixture,factMode,geometryMode,adopt:rcTimeDistribution(rs.map(r=>r.adoptMs)),review:rcTimeDistribution(success.map(r=>r.reviewMs)),apply:rcTimeDistribution(success.map(r=>r.applyMs)),refusal:rcTimeDistribution(rs.filter(r=>r.code).map(r=>r.reviewMs))});
 }
 console.log('ROYAL_TIMEKEEPER_SUMMARY '+JSON.stringify({version:1,node:process.version,platform:process.platform,arch:process.arch,observed:80,unobserved:8,groups,overhead:timings.filter(r=>!r.observed).map(r=>{const paired=timings.find(x=>x.observed&&x.fixture===r.fixture&&x.factMode===r.factMode&&x.geometryMode===r.geometryMode&&x.caseId===r.caseId);return {fixture:r.fixture,geometryMode:r.geometryMode,reviewObserved:paired.reviewMs,reviewPlain:r.reviewMs,applyObserved:paired.applyMs,applyPlain:r.applyMs};}),timing:'descriptive, single runner; observed-first order, JIT/GC/order confounding; not a latency gate',memory:'fact-cache logical estimate only; index and total heap peak unmeasured'}));
});
test('RC-3C host lifecycle: actual commit, undo, redo, load, refusal, cancel and independent context',()=>{
 const bytes=rcFixture(RC_COHORT.find(s=>s.id==='sparse-96')),scan=rc3Host('scan'),adaptive=rc3Host('adaptive'),other=rc3Host('adaptive');
 const proof=rc3Host('adaptive-proof'),commit=rc3Host('adaptive-apply'),seal=rc3Host('adaptive-seal'),hosts=[scan,adaptive,proof,commit,seal];for(const h of [...hosts,other])h.open(bytes);
 const q={operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6};
 function parity(){for(const h of [adaptive,proof,commit,seal]){assert.equal(digest(scan.view().document.project),digest(h.view().document.project));assert.deepEqual(scan.history(),h.history());}}
 function preview(){
  const reviews=hosts.map(h=>h.previewRoad(q));
  assert.deepEqual(rc3Semantic(reviews[0]),rc3Semantic(reviews[1]));assert.deepEqual(rc3Semantic(reviews[0]),rc3Semantic(reviews[2]));assert.deepEqual(rc3Semantic(reviews[0]),rc3Semantic(reviews[3]));assert.deepEqual(rc3Semantic(reviews[0]),rc3Semantic(reviews[4]));
  assert(proof.attemptWork().indexReview.proofCalls>0);assert(adaptive.attemptWork().indexReview.calls>0);
  return reviews;
 }
 const reviews=preview();
 assert.equal(other.attemptWork().indexReview,null);
 hosts.forEach((h,i)=>h.applyMove(reviews[i],reviews[i].effects.map(e=>e.id)));parity();assert(commit.attemptWork().indexApply.filtered>0);
 hosts.forEach(h=>h.undo());parity();assert.equal(adaptive.attemptWork().indexReview,null);assert.equal(commit.attemptWork().indexApply,null);
 hosts.forEach(h=>h.redo());parity();
 hosts.forEach(h=>h.open(bytes));parity();assert.equal(adaptive.attemptWork().indexReview,null);
 preview();hosts.forEach(h=>h.cancelMove());parity();
 preview();assert(adaptive.attemptWork().indexReview.rebuilt>0);
 hosts.forEach(h=>h.cancelMove());
 const bad={...q,nodes:[{x:500,y:500},{x:540,y:500},{x:500,y:500}]};
 for(const h of hosts)assert.throws(()=>h.previewRoad(bad),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 parity();preview();assert(adaptive.attemptWork().indexReview.rebuilt>0);
 const protectedDoc=structuredClone(scan.open(bytes).document),w=protectedDoc.project.world;
 const road=w.entities.find(e=>e.kind==='road'&&w.entities.some(j=>j.id===e.payload.startId&&j.geometry.position.x===-200&&j.geometry.position.y===400));
 assert(road);w.policies.locks.push({targetId:road.id,aspect:'geometry'});
 const locked=nwEncodeNativeDocument(protectedDoc);
 for(const h of hosts){const before=h.open(locked),history=h.history();assert.throws(()=>h.previewRoad({operation:'road-draw',nodes:[{x:-150,y:380},{x:-150,y:420}],width:4}),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}
 parity();
});


test('RC-3E coordinator scope ends before independent proof and after thrown candidate',()=>{
 const p=rcHost('off').open(rcFixture(RC_COHORT.find(s=>s.id==='sparse-96'))).document.project;
 const root=nwCreateStructureMeter(),child=nwCreateStructureMeter(),context=nwCreateGeometryIndexContext(),review=nwOpenGeometryReview(root,context);
 try{
  const indexed=nwWithGeometryCandidate(root,child,()=>nwValidateGeometryForReview(p,child));
  assert.equal(indexed.indexLifecycle.buildings,'rebuilt');
  assert.equal(review.stats().coordinatorCompleted,1);
  const reference=nwValidateGeometryForReview(p,child);
  assert.equal(reference.indexLifecycle,undefined);
  assert.equal(review.stats().calls,1);
  const fault=new Error('detached candidate failure');
  assert.throws(()=>nwWithGeometryCandidate(root,child,()=>{throw fault;}),e=>e===fault);
  assert.equal(nwValidateGeometryForReview(p,child).indexLifecycle,undefined);
  assert.equal(review.stats().calls,1);
 }finally{review.close();}
 assert.equal(nwValidateGeometryForReview(p,root).indexLifecycle,undefined);
 assert.equal(nwWithGeometryCandidate(root,child,()=>nwValidateGeometryForReview(p,child)).indexLifecycle,undefined);
});


test('RC-4A access dependency candidates conservatively cover full recovery inventory',()=>{
 const spec=RC_COHORT.find(s=>s.id==='sparse-96'),bytes=rcFixture(spec);
 const h=rcHost('off'),base=h.open(bytes).document.project;
 function verify(label,staged,expectedFallback=null,required=null){
  // Staged obstruction/retirement witnesses are deliberately invalid. Compare
  // raw snapshot bytes for immutability without invoking admission validation.
  const before=JSON.stringify(staged),referenceMeter=nwCreateStructureMeter(),reference=nwInventoryAffectedAccess(base,staged,referenceMeter);
  const probe=rcAccessDependencyProbe(base,staged);
  assert.equal(probe.fallback,expectedFallback);
  for(const row of reference)assert(probe.candidateIds.includes(row.targetId),label+' missed '+row.targetId);
  if(required)assert(probe.candidateIds.includes(required),label+' missing required dependent');
  assert.deepEqual(rcAccessDependencyProbe(base,staged),probe);
  assert.equal(JSON.stringify(staged),before);
  console.log('ROYAL_DEPENDENCY_CENSUS '+JSON.stringify({label,reference:reference.length,referenceWork:referenceMeter.snapshot().spent,...probe}));
 }
 for(const c of rcCases(base).filter(c=>c.expect==='committed')){
  const host=rcHost('off');host.open(bytes);
  const r=host[c.method](c.intent),staged=host.applyMove(r,r.effects.map(e=>e.id)).document.project;
  // Creation or connection station changes may alter relationships.
  const changedRelations=JSON.stringify(base.world.relations)!==JSON.stringify(staged.world.relations);
  verify(c.id,staged,changedRelations?'relationship-change':null);
 }
 const binding=base.world.relations.find(r=>r.kind==='access-binding'&&base.world.entities.some(e=>e.id===r.targetId&&e.kind==='accessPath'));
 assert(binding);
 const path=base.world.entities.find(e=>e.id===binding.targetId),terminal=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 assert(terminal);
 const road=base.world.entities.find(e=>e.id===terminal.targetId);
 const obstacle=base.world.entities.find(e=>e.kind==='building'&&e.payload.functionalClass==='decorative'&&e.geometry.transform.x<=-400);
 assert(obstacle);
 // Detached deliberately invalid staged geometry: test newly obstructing
 // a route owned by a different building, not an accepted edit.
 const collision=structuredClone(base),block=collision.world.entities.find(e=>e.id===obstacle.id),p=path.geometry.points[0];
 block.geometry.transform.x=p.x-2;block.geometry.transform.y=p.y-2;
 verify('unrelated-building-obstruction',collision,null,binding.sourceId);
 const movedJunction=structuredClone(base),junction=movedJunction.world.entities.find(e=>e.id===road.payload.startId);
 junction.geometry.position.x+=1;
 verify('provider-junction-movement',movedJunction,null,binding.sourceId);
 const retired=structuredClone(base);retired.world.entities=retired.world.entities.filter(e=>e.id!==road.id);
 verify('provider-retirement',retired,null,binding.sourceId);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:road.id,aspect:'geometry'});
 verify('policy-fallback',locked,'policy-change',binding.sourceId);
});


test('RC-4B opt-in route obstruction bounds retain exact relationship outcomes and measure setup',()=>{
 for(const spec of RC_COHORT){
  const p=rcHost('off').open(rcFixture(spec)).document.project,before=digest(p);
  const scan=nwValidateRelationships(p,nwCreateStructureMeter(),{strictConnectivity:true,obstructionTelemetry:true});
  const filtered=nwValidateRelationships(p,nwCreateStructureMeter(),{strictConnectivity:true,obstructionMode:'bounds',obstructionTelemetry:true});
  const {work:sw,obstructionTelemetry:st,...se}=scan,{work:fw,obstructionTelemetry:ft,...fe}=filtered;
  assert.deepEqual(fe,se);assert.equal(digest(p),before);
  assert.equal(ft.buildingVisits,st.buildingVisits);assert.equal(ft.roadVisits,st.roadVisits);
  assert.equal(ft.filtered,st.buildingExact+st.roadExact-ft.buildingExact-ft.roadExact);
  if(spec.id==='small-native'){assert.equal(sw.spent,fw.spent);assert.equal(ft.filtered,0);}
  else assert(ft.filtered>0);
  console.log('ROYAL_DEPENDENCY_OBSTRUCTIONS '+JSON.stringify({fixture:spec.id,scan:sw.spent,filtered:fw.spent,reference:st,bounds:ft}));
 }
});
test('RC-4B unrelated building and road obstruction retain first exact refusal',()=>{
 const base=rcHost('off').open(rcFixture(RC_COHORT.find(s=>s.id==='sparse-96'))).document.project;
 const decorate=base.world.entities.find(e=>e.kind==='building'&&e.payload.functionalClass==='decorative'&&e.geometry.transform.x<=-400);
 assert(decorate);
 function witness(label,points,width,message){
  const p=structuredClone(base),w=p.world,a=w.allocation.namespaces[0];
  const id='e:'+a.namespace+':'+(++a.highWater);
  w.entities.push({id,kind:'accessPath',origin:'authored',geometry:{kind:'freePath',points:points.map(([x,y])=>({x,y,z:0}))},payload:{width,rights:'public'}});
  const before=JSON.stringify(p);
  function refuse(obstructionMode){
   try{nwValidateRelationships(p,nwCreateStructureMeter(),{obstructionMode});}
   catch(e){const diagnostic=nwGetDiagnostic(e);assert.equal(diagnostic?.code,'RELATIONSHIP_CONFLICT');assert(e.message.includes(message),label+' '+e.message);return {message:e.message,diagnostic};}
   assert.fail(label+' must refuse');
  }
  assert.deepEqual(refuse('bounds'),refuse('scan'));assert.equal(JSON.stringify(p),before);
  rc5ProofPair(label,m=>rc5Relationship(p,m),'RELATIONSHIP_CONFLICT');
 }
 const {x,y}=decorate.geometry.transform;
 witness('through building',[[x-2,y+2],[x+6,y+2]],1,'access route obstructed by building');
 witness('building radius boundary',[[x-2,y-1],[x+6,y-1]],2,'access route obstructed by building');
 witness('road crossing',[[-150,390],[-150,410]],2,'access route intersects unrelated road');
 witness('road corridor boundary',[[-160,404],[-140,404]],2,'access route intersects unrelated road');
});


test('RC-4C scoped obstruction filtering is absent from independent proof and closed scope',()=>{
 const p=rcHost('off').open(rcFixture(RC_COHORT.find(s=>s.id==='sparse-96'))).document.project;
 const root=nwCreateStructureMeter(),child=nwCreateStructureMeter(),context=nwCreateGeometryIndexContext(),review=nwOpenGeometryReview(root,context);
 try{
  const scoped=nwWithGeometryCandidate(root,child,()=>nwValidateRelationships(p,child,{obstructionTelemetry:true}));
  assert(scoped.obstructionTelemetry.filtered>0);
  const counts=review.stats();assert.equal(counts.obstructionCalls,1);assert.equal(counts.obstructionCompleted,1);
  assert.equal(counts.obstructionFiltered,scoped.obstructionTelemetry.filtered);
  const independent=nwValidateRelationships(p,child,{obstructionTelemetry:true});
  assert.equal(independent.obstructionTelemetry.filtered,0);assert.deepEqual(review.stats(),counts);
  const fault=new Error('candidate failed');
  assert.throws(()=>nwWithGeometryCandidate(root,child,()=>{throw fault;}),e=>e===fault);
  assert.equal(nwValidateRelationships(p,child,{obstructionTelemetry:true}).obstructionTelemetry.filtered,0);
 }finally{review.close();}
 assert.equal(nwValidateRelationships(p,root,{obstructionTelemetry:true}).obstructionTelemetry.filtered,0);
});

function rcLedgerCheck(report,total){
 assert.equal(report.dropped,0,'ledger event cap');assert.equal(report.skippedSnapshots,0,'frozen cohort snapshot cap');
 let top=0;report.events.forEach((e,i)=>{
  assert(Number.isSafeInteger(e.work)&&e.work>=0);
  if(e.parent===null)top+=e.work;else{assert(e.parent<i);assert(e.work<=report.events[e.parent].work);}
 });
 assert(top<=total,'root stage spans must not double count charged work');
}
function rcLedgerSummarize(report,total){
 const stages={},snapshots={};let top=0;
 for(const e of report.events){
  const key=e.kind,stage=stages[key]??={calls:0,failed:0,work:0};
  stage.calls++;stage.failed+=Number(!e.success);stage.work+=e.work;
  if(e.parent===null)top+=e.work;
  if(e.snapshot!==null){const row=snapshots[e.snapshot]??={calls:0,work:0,parents:[]};row.calls++;row.work+=e.work;row.parents.push(e.parent===null?'root':report.events[e.parent].kind);}
 }
 const repeated=Object.values(snapshots).filter(x=>x.calls>1);
 const relationshipOnly=(stages.relationships?.work??0)-report.events.filter(e=>e.kind==='geometry'&&e.parent!==null&&report.events[e.parent].kind==='relationships').reduce((n,e)=>n+e.work,0);
 return {total,unattributed:total-top,stages,relationshipOnly,repeated,distinctSnapshots:report.distinctSnapshots,failedAttempts:report.attempts.filter(a=>a.result==='refused'),dropped:report.dropped,skippedSnapshots:report.skippedSnapshots};
}
test('RC-5A Royal Ledger observes without changing work, outcomes or history',()=>{
 for(const geometryMode of ['scan','adaptive']){
  const bytes=rcFixture(RC_COHORT[1]),plain=rc3Host(geometryMode),observed=rc3Host(geometryMode),ledger=nwCreateRoyalLedger();
  plain.open(bytes);observed.open(bytes);
  const c=rcCases(plain.view().document.project)[1],q=plain[c.method](c.intent),r=ledger.observe(()=>observed[c.method](c.intent));
  assert.deepEqual(r,q);assert.deepEqual(observed.attemptWork(),plain.attemptWork());
  const review=ledger.stats();rcLedgerCheck(review,q.work);
  for(const k of ['review-candidate','coordinator-candidate','coordinator-proof','review-proof','canonical','render-plan','relationships','geometry'])assert(review.events.some(e=>e.kind===k),k);
  const a=plain.applyMove(q,q.effects.map(e=>e.id)),b=ledger.observe(()=>observed.applyMove(r,r.effects.map(e=>e.id)));
  assert.deepEqual(b,a);assert.deepEqual(observed.attemptWork(),plain.attemptWork());assert.deepEqual(observed.history(),plain.history());
  const apply=ledger.stats();rcLedgerCheck(apply,observed.attemptWork().apply.spent);
  for(const k of ['apply-reconstruction','apply-proof','canonical','render-plan','relationships','geometry'])assert(apply.events.some(e=>e.kind===k),k);
  assert(rcLedgerSummarize(apply,observed.attemptWork().apply.spent).repeated.length>0,'observe exact repeated raw snapshots');
  const bad=rcCases(a.document.project).at(-1),before=observed.view();
  for(const h of [plain,observed])assert.throws(()=>h===observed?ledger.observe(()=>h[bad.method](bad.intent)):h[bad.method](bad.intent),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.equal(observed.view(),before);assert.deepEqual(observed.attemptWork(),plain.attemptWork());
  assert.deepEqual(observed.factStats(),plain.factStats());
 }
 const ledger=nwCreateRoyalLedger(),m=nwCreateStructureMeter(2);
 assert.throws(()=>ledger.observe(()=>nwLedgerMeasure(m,'failure-witness',()=>{m.spend();m.spend(2);})),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.deepEqual(ledger.stats().events,[{kind:'failure-witness',parent:null,work:1,success:false,snapshot:null}]);
 assert.equal(ledger.observe(()=>42),42);assert.equal(ledger.stats().events.length,0);
});

test('RC-5A Royal Ledger snapshot cap counts encoded text rather than field overhead',()=>{
 const ledger=nwCreateRoyalLedger(),m=nwCreateStructureMeter(10);
 // Dense small scalars are cheap in JSON but exceeded the old 32/node estimate.
 const dense={points:Array.from({length:10000},(_,i)=>i%10),text:'quote " newline\n slash \\'};
 const same=structuredClone(dense),different=structuredClone(dense);different.points[0]=9;
 const oversized={text:'"'.repeat(150000)}; // escaping makes encoded text > cap
 assert(JSON.stringify(dense).length<262144);
 assert(JSON.stringify(oversized).length>262144);
 ledger.observe(()=>{
  for(const p of [dense,same,different,oversized])nwLedgerMeasure(m,'snapshot-witness',()=>m.spend(),p);
 });
 const r=ledger.stats();assert.deepEqual(r.events.map(e=>e.snapshot),[1,1,2,null]);
 assert.equal(r.distinctSnapshots,2);assert.equal(r.skippedSnapshots,1);assert.equal(r.dropped,0);
 assert(r.events.every(e=>e.success&&e.work===1));assert.equal(m.snapshot().spent,4);
});

// RC-5B is a detached research experiment. Each proof gets a newly
// constructed meter and index context; no proposal scope or receipt is reused.
// Existing internal scope is exercised here, never installed into the host.
function rc5ProofPair(label,verify,expectedCode=null,limit=4000000){
 const run=adaptive=>{
  const m=nwCreateStructureMeter(limit),token=adaptive?nwCreateGeometryIndexContext():null,scope=token?nwOpenGeometryReview(m,token):null;
  let value=null,diagnostic=null,message=null;
  try{value=verify(m);}catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;message=e.message;}
  finally{scope?.close();if(token)nwResetGeometryIndexContext(token);}
  assert(m.snapshot().spent<=limit);
  return {value,diagnostic,message,work:m.snapshot().spent,counts:scope?.stats()??null};
 };
 const scan=run(false),adaptive=run(true);
 assert.equal(scan.diagnostic?.code??null,expectedCode,label+' reference');
 assert.equal(adaptive.diagnostic?.code??null,expectedCode,label+' optimized');
 if(expectedCode!=='RESOURCE_EXHAUSTED'){
  assert.deepEqual(adaptive.value,scan.value,label);
  assert.deepEqual(adaptive.diagnostic,scan.diagnostic,label);
  assert.equal(adaptive.message,scan.message,label);
 }
 console.log('ROYAL_INDEPENDENCE '+JSON.stringify({label,code:expectedCode,scan:scan.work,adaptive:adaptive.work,counts:adaptive.counts}));
 return {scan,adaptive};
}
function rc5Relationship(project,m){
 const {work,obstructionTelemetry,...semantic}=nwValidateRelationships(project,m,{strictConnectivity:true,obstructionTelemetry:true});
 return semantic;
}
test('RC-5B Seal of Independence: fresh verifier scopes and real exact delta proofs',()=>{
 let activation=0,filtered=0;
 for(const spec of RC_COHORT){
  const base=rcHost('off').open(rcFixture(spec)).document.project,baseRaw=JSON.stringify(base);
  const cases=rcCases(base);
  for(const c of cases.slice(0,4)){
   let after,verify,effects;
   if(c.method==='previewCoordinated'){
    const chosen=nwChooseCoordinated(base,c.intent,nwCreateStructureMeter(2000000));
    after=chosen.proposal.project;effects=chosen.proposal.effects;
    verify=(p,e,m)=>nwVerifyCoordinatedDelta(base,p,chosen.proposal.intent,chosen.plan,e,m);
   }else if(c.method==='previewGroup'){
    const chosen=nwChooseGroupCandidate(base,c.intent,nwCreateStructureMeter(2000000));
    after=chosen.proposal.project;effects=chosen.proposal.effects;
    verify=(p,e,m)=>nwVerifyGroupDelta(base,p,chosen.proposal.intent,chosen.plan,e,m);
   }else{
    const intent=nwNormalizeRoadEdit(c.intent),reservation=nwReserveRoadEdit(base,intent,nwCreateStructureMeter(2000000)),proposal=nwBuildRoadEdit(base,intent,reservation,nwCreateStructureMeter(2000000));
    after=proposal.project;effects=proposal.effects;verify=(p,e,m)=>nwVerifyRoadEditDelta(base,p,intent,reservation,e,m);
   }
   const raw=JSON.stringify(after),beforeBytes=digest(after);
   const proof=rc5ProofPair(spec.id+' '+c.id,m=>verify(after,effects,m));
   activation+=proof.adaptive.counts.calls;filtered+=proof.adaptive.counts.obstructionFiltered;
   assert.equal(JSON.stringify(after),raw);assert.equal(digest(after),beforeBytes);
   if(c.id==='group-access'){
    rc5ProofPair(spec.id+' forged effects',m=>verify(after,[],m),'INTERNAL_VERIFICATION_DEFECT');
    const bad=structuredClone(after),target=bad.world.entities.find(e=>e.id===c.intent.targetIds[0]);
    target.geometry.transform.x+=1;
    // Both independently derive the movement and refuse the extra displacement.
    rc5ProofPair(spec.id+' mutated group candidate',m=>verify(bad,effects,m),'INTERNAL_VERIFICATION_DEFECT');
   }
  }
  assert.equal(JSON.stringify(base),baseRaw);
 }
 assert(activation>0,'actual verifier geometry routing');assert(filtered>0,'actual verifier obstruction routing');
});
test('RC-5B fresh proof rejects inherited locks, exhaustion and changed geometry',()=>{
 const base=rcHost('off').open(rcFixture(RC_COHORT[2])).document.project;
 const staged=structuredClone(base),w=staged.world;
 const decor=w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative'&&e.geometry.transform.x<=-400);
 assert(decor.length>=2);
 const a=decor[0],b=decor[1];
 a.geometry.transform.x=-99990;a.geometry.transform.y=-99990;
 rc5ProofPair('large negative coordinates',m=>rc5Relationship(staged,m));
 const valid=JSON.stringify(staged);
 a.geometry.transform.x=b.geometry.transform.x;a.geometry.transform.y=b.geometry.transform.y;
 rc5ProofPair('mutated after successful fresh proof',m=>rc5Relationship(staged,m),'GEOMETRIC_CONFLICT');
 assert.notEqual(JSON.stringify(staged),valid);
 rc5ProofPair('same tiny budget',m=>rc5Relationship(base,m),'RESOURCE_EXHAUSTED',1);
 const owned=w.relations.find(r=>r.kind==='admin-owner'||r.kind==='member-of');
 assert(owned,'native administrative association');
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:owned.targetId,aspect:'pose'});
 rc5ProofPair('inherited authority hard lock',m=>{
  nwValidateRelationships(locked,m);
  return nwRequireAuthority(nwCreateAuthority(locked.world,m),{id:owned.sourceId,actor:'manual',action:'translate'},{defaultAllowed:true});
 },'AUTHORITY_RESTRICTION');
 // A new scope after a thrown proof must still build fresh state.
 const next=rc5ProofPair('fresh proof after failures',m=>rc5Relationship(base,m));
 assert(next.adaptive.counts.rebuilt>0);assert.equal(next.adaptive.counts.reused,0);
});

test('RC-5C independent Review scopes are fresh and close on refusal, exhaustion and success',()=>{
 const p=rcHost('off').open(rcFixture(RC_COHORT[2])).document.project;
 const root=nwCreateStructureMeter(),child=nwCreateStructureMeter(),context=nwCreateGeometryIndexContext(),review=nwOpenGeometryReview(root,context,{proofEnabled:true});
 try{
  const candidate=nwWithGeometryCandidate(root,child,()=>nwValidateGeometryForReview(p,child));
  assert.equal(candidate.indexLifecycle.buildings,'rebuilt');
  const first=nwWithCoordinatorProof(root,child,true,()=>nwValidateGeometryForReview(p,child));
  const second=nwWithCoordinatorProof(root,child,true,()=>nwValidateGeometryForReview(p,child));
  assert.equal(first.indexLifecycle.buildings,'rebuilt');assert.equal(second.indexLifecycle.buildings,'rebuilt');
  assert.equal(review.stats().proofReused,0);assert.equal(review.stats().proofCalls,2);
  assert.equal(nwValidateGeometryForReview(p,child).indexLifecycle,undefined);
  const fault=new Error('proof failure');
  assert.throws(()=>nwWithCoordinatorProof(root,child,true,()=>{throw fault;}),e=>e===fault);
  assert.equal(nwValidateGeometryForReview(p,child).indexLifecycle,undefined);
  assert.equal(nwWithCoordinatorProof(root,child,false,()=>nwValidateGeometryForReview(p,child)).indexLifecycle,undefined);
 }finally{review.close();}
 const tiny=nwCreateStructureMeter(1);
 assert.throws(()=>review.proof(tiny,true,()=>nwValidateGeometryForReview(p,tiny)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.equal(nwValidateGeometryForReview(p,root).indexLifecycle,undefined);
 const hostProof=review.proof(root,true,()=>nwValidateGeometryForReview(p,root));
 assert.equal(hostProof.indexLifecycle.buildings,'rebuilt');
 assert.equal(nwValidateGeometryForReview(p,root).indexLifecycle,undefined);
 assert.equal(review.stats().proofReused,0);
});

test('RC-5E Royal Seal: actual validation, exact immutable identity, mode, single use and teardown',()=>{
 const base=rcHost('off').open(rcFixture(RC_COHORT[2])).document.project,other=structuredClone(base);
 function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
 freeze(other);
 const m=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
 const ledger=nwCreateRoyalLedger(),bytes=nwCanonicalWorldBytes(base);
 try{
  function trial(project,verify,encode,expected){
   const r=ledger.observe(()=>nwWithCanonicalSeal(project,m,verify,encode));
   assert.equal(r.used,expected);assert.deepEqual(r.encoded,bytes);
   assert.equal(ledger.stats().events.filter(e=>e.kind==='canonical-seal').length,Number(expected));
  }
  trial(base,()=>nwValidateRelationships(base,m),()=>nwCanonicalWorldBytes(base,m),true);
  trial(base,()=>({stage:'relationships'}),()=>nwCanonicalWorldBytes(base,m),false);
  trial(base,()=>nwValidateRelationships(other,m),()=>nwCanonicalWorldBytes(base,m),false);
  trial(base,()=>nwValidateRelationships(base,m,{strictConnectivity:true}),()=>nwCanonicalWorldBytes(base,m),false);
  trial(base,()=>nwValidateRelationships(base,m,{obstructionMode:'scan'}),()=>nwCanonicalWorldBytes(base,m),false);
  trial(Object.freeze({...base,world:structuredClone(base.world)}),()=>nwValidateRelationships(base,m),()=>nwCanonicalWorldBytes(base,m),false);
  const mutable=structuredClone(base),bad=mutable.world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative');
  assert(bad.length>=2);
  assert.throws(()=>nwWithCanonicalSeal(mutable,m,()=>{nwValidateRelationships(mutable,m);bad[0].geometry.transform.x=bad[1].geometry.transform.x;bad[0].geometry.transform.y=bad[1].geometry.transform.y;},()=>nwCanonicalWorldBytes(mutable,m)),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
  assert.throws(()=>nwWithCanonicalSeal(base,m,()=>{nwValidateRelationships(base,m);throw Error('proof refused');},()=>assert.fail('encode after failed proof')),/proof refused/);
  trial(base,()=>null,()=>nwCanonicalWorldBytes(base,m),false);
  trial(base,()=>nwValidateRelationships(base,m),()=>{assert.deepEqual(nwCanonicalWorldBytes(base,m),bytes);return nwCanonicalWorldBytes(base,m);},true);
  assert.equal(ledger.stats().events.filter(e=>e.kind==='relationships').length,2);
  assert.equal(ledger.observe(()=>nwCanonicalWorldBytes(base,m)).length,bytes.length);
  assert.equal(ledger.stats().events.filter(e=>e.kind==='canonical-seal').length,0);
 }finally{scope.close();nwResetGeometryIndexContext(token);}
 const tiny=nwCreateStructureMeter(1);assert.throws(()=>nwWithCanonicalSeal(base,tiny,()=>assert.fail('proof after exhausted immutability check'),()=>null),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
});

// RC-6A common transaction measurement schema. Timing never influences
// engine decisions or qualification. Separate clock samples from work.
function rcTimeDistribution(values){
 const sorted=[...values].sort((a,b)=>a-b),n=sorted.length;
 assert(n>0&&sorted.every(v=>Number.isFinite(v)&&v>=0));
 return {n,p50:round((sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2),p95:round(sorted[Math.ceil(n*.95)-1])};
}
function rcTimeRow({fixture,caseId,factMode,geometryMode,observed,code,adoptMs,reviewMs,applyMs,preFacts,postFacts,work,review,reviewLedger,applyLedger}){
 for(const v of [adoptMs,reviewMs,...(applyMs===null?[]:[applyMs])])assert(Number.isFinite(v)&&v>=0);
 assert.equal(applyMs===null,!!code);
 assert.equal(work.review.limit,2000000);if(work.apply)assert.equal(work.apply.limit,4000000);
 const stages=(r,w)=>r?rcLedgerSummarize(r,w.spent):null;
 return {version:1,fixture,caseId,factMode,geometryMode,observed,code,adoptMs:round(adoptMs),reviewMs:round(reviewMs),applyMs:applyMs===null?null:round(applyMs),adoptionWork:preFacts.adoptionWork,maintenanceWork:postFacts.maintenanceWork-preFacts.maintenanceWork,reviewWork:work.review,applyWork:work.apply,indexReview:work.indexReview??null,indexApply:work.indexApply??null,attemptCount:review?.attempts?.length??(reviewLedger?.attempts.length??null),attemptCountKind:review?.attempts?'reported strategy rows':reviewLedger?'observed coordinator rows only':'unavailable',reviewStages:stages(reviewLedger,work.review),applyStages:stages(applyLedger,work.apply),facts:{hits:postFacts.hits-preFacts.hits,misses:postFacts.misses-preFacts.misses,avoidedWork:postFacts.avoidedWork-preFacts.avoidedWork,estimatedBytes:postFacts.estimatedBytes},memoryMetric:'logical fact-cache estimate; excludes index, ledger and process heap'};
}
test('RC-6A timekeeper distribution labels sample count and nearest-rank tail',()=>{
 assert.deepEqual(rcTimeDistribution([4,1,3,2]),{n:4,p50:2.5,p95:4});
 assert.deepEqual(rcTimeDistribution([0]),{n:1,p50:0,p95:0});
});

// RC-6B: sequential adversarial transactions on the same two live hosts.
// No independent full tournament, no new allowance and no extra edit authority.
test('RC-6B Royal Calamity: optimized network edits, authority, consent and lifecycle',()=>{
 const bytes=rcFixture(RC_COHORT[2]),hosts=['scan','adaptive-seal'].map(mode=>rc3Host(mode)),rows=[];
 hosts.forEach(h=>h.open(bytes));
 const canonical=h=>nwCanonicalWorldBytes(h.view().document.project);
 function parity(){
  assert.deepEqual(canonical(hosts[0]),canonical(hosts[1]));
  assert.deepEqual(hosts[0].history(),hosts[1].history());
  assert.deepEqual(hosts[0].view().document.project.world.allocation,hosts[1].view().document.project.world.allocation);
 }
 function review(method,intent){
  const before=hosts.map(h=>h.view()),history=hosts.map(h=>h.history());
  const r=hosts.map(h=>h[method](intent));
  assert.deepEqual(rc3Semantic(r[0]),rc3Semantic(r[1]));
  assert.deepEqual(r[0].attempts?.map(({work,...a})=>a),r[1].attempts?.map(({work,...a})=>a));
  hosts.forEach((h,i)=>{assert.equal(h.view(),before[i]);assert.deepEqual(h.history(),history[i]);assert(h.attemptWork().review.spent<=2000000);});
  return r;
 }
 function commit(label,method,intent,check){
  const r=review(method,intent),before=hosts.map(h=>h.view());
  hosts.forEach((h,i)=>{
   h.applyMove(r[i],r[i].effects.map(e=>e.id));assert.notEqual(h.view(),before[i]);
   assert(h.attemptWork().apply.spent<=4000000);
   nwValidateRelationships(h.view().document.project,nwCreateStructureMeter(),{strictConnectivity:true});
  });
  parity();check?.(r[1],hosts[1]);
  rows.push({label,outcome:'committed',scan:hosts[0].attemptWork(),optimized:hosts[1].attemptWork()});
  return r[0];
 }
 function refuse(label,fn,expected){
  const before=hosts.map(h=>h.view()),history=hosts.map(h=>h.history()),diagnostics=[];
  hosts.forEach((h,i)=>{
   assert.throws(()=>fn(h,i),e=>{const code=nwGetDiagnostic(e)?.code;assert(code,label);if(expected)assert.equal(code,expected);diagnostics.push({code,message:e.message});return true;});
   assert.equal(h.view(),before[i]);assert.deepEqual(h.history(),history[i]);
  });
  assert.deepEqual(diagnostics[0],diagnostics[1]);parity();rows.push({label,outcome:'refused',diagnostic:diagnostics[0]});
 }
 const crossing={operation:'road-draw',nodes:[{x:-150,y:380},{x:-150,y:420}],width:4};
 const original=hosts[0].view().document.project.world.entities.find(e=>e.kind==='road'&&hosts[0].view().document.project.world.entities.some(j=>j.id===e.payload.startId&&j.geometry.position.x===-200&&j.geometry.position.y===400));assert(original);
 commit('protect original road','previewPolicy',{operation:'policy',kind:'lock',targetId:original.id,aspect:'geometry',enabled:true});
 refuse('protected crossing',h=>h.previewRoad(crossing),'AUTHORITY_RESTRICTION');
 commit('release protection','previewPolicy',{operation:'policy',kind:'lock',targetId:original.id,aspect:'geometry',enabled:false});
 commit('actual four-way crossing','previewRoad',crossing,(r,h)=>{
  const w=h.view().document.project.world,j=w.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===-150&&e.geometry.position.y===400);
  assert(j);assert.equal(w.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(j.id)).length,4);assert(h.attemptWork().indexApply.filtered>0);
 });
 const q={operation:'road-draw',nodes:[{x:500,y:500},{x:560,y:500}],width:12};
 const first=review('previewRoad',q),second=review('previewRoad',q);
 refuse('superseded review',(h,i)=>h.applyMove(first[i],first[i].effects.map(e=>e.id)),'STALE_REVIEW');
 // Stale Apply consumes pending; get a new genuine Review.
 const fresh=review('previewRoad',q);
 refuse('incomplete creation consent',(h,i)=>h.applyMove(fresh[i],fresh[i].effects.slice(1).map(e=>e.id)),'CONSENT_REQUIRED');
 const wide=commit('wide independent road','previewRoad',q),id=wide.effects.find(e=>e.kind==='road'&&e.action==='create').id;
 commit('bent corridor reshape','previewRoad',{operation:'road-reshape',targetId:id,interior:[{x:530,y:510}]});
 commit('wide bent corridor','previewRoad',{operation:'road-width',targetId:id,width:16});
 commit('retire independent road','previewRoad',{operation:'road-retire',targetId:id},(r,h)=>assert(!h.view().document.project.world.entities.some(e=>e.id===id)));
 hosts.forEach(h=>h.undo());parity();assert(hosts[1].view().document.project.world.entities.some(e=>e.id===id));
 hosts.forEach(h=>h.redo());parity();assert(!hosts[1].view().document.project.world.entities.some(e=>e.id===id));
 const nextQ={operation:'road-draw',nodes:[{x:-99900,y:-99900},{x:-99840,y:-99900}],width:8};
 const stale=review('previewRoad',nextQ);
 const saved=hosts.map(h=>h.save());assert.deepEqual(saved[0],saved[1]);
 hosts.forEach((h,i)=>h.open(saved[i]));parity();
 refuse('stale after archive reload',(h,i)=>h.applyMove(stale[i],stale[i].effects.map(e=>e.id)),'STALE_REVIEW');
 commit('large negative-coordinate road after reload','previewRoad',nextQ,(r,h)=>assert(h.attemptWork().indexApply.filtered>0));
 console.log('ROYAL_CALAMITY_CARTOGRAPHY '+JSON.stringify({rows,atomic:true,canonicalParity:true,historyParity:true}));
});
test('RC-6B huge courtyard envelope, index overflow and collision ordering',()=>{
 const base=rc3Host('scan').open(rcFixture(RC_COHORT[3])).document.project,staged=structuredClone(base),decor=staged.world.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='decorative'&&e.geometry.transform.x<=-400);
 assert(decor.length>=2);const [outer,inner]=decor;
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 outer.geometry.transform={x:-5000,y:-5000,z:0,rotation:0};
 outer.geometry.polygons=[{outer:rect(0,0,1024,1024),holes:[rect(32,32,960,960).reverse()]}];
 inner.geometry.transform={x:-4500,y:-4500,z:0,rotation:0};
 const valid=JSON.stringify(staged);
 rc5ProofPair('huge courtyard overflow with contained detached building',m=>rc5Relationship(staged,m));
 assert.equal(JSON.stringify(staged),valid);
 // Force a real collision with the same oversized envelope; must not
 // lose overflow candidates or mistake a fresh proof for old acceptance.
 inner.geometry.transform.x=-4999;inner.geometry.transform.y=-4999;
 rc5ProofPair('huge courtyard wall conflict',m=>rc5Relationship(staged,m),'GEOMETRIC_CONFLICT');
 rc5ProofPair('huge courtyard early exhaustion',m=>rc5Relationship(staged,m),'RESOURCE_EXHAUSTED',1);
});
test('RC-6B Royal Seal does not transfer between meters or survive a failed encode',()=>{
 const base=rc3Host('scan').open(rcFixture(RC_COHORT[2])).document.project,m=nwCreateStructureMeter(),other=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),token2=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token),scope2=nwOpenGeometryReview(other,token2);
 const ledger=nwCreateRoyalLedger(),bytes=nwCanonicalWorldBytes(base);
 try{
  const wrong=ledger.observe(()=>nwWithCanonicalSeal(base,m,()=>nwValidateRelationships(base,other),()=>nwCanonicalWorldBytes(base,m)));
  assert.equal(wrong.used,false);assert.deepEqual(wrong.encoded,bytes);
  assert.throws(()=>nwWithCanonicalSeal(base,m,()=>nwValidateRelationships(base,m),()=>{nwCanonicalWorldBytes(base,m);throw Error('encode failed');}),/encode failed/);
  assert.deepEqual(ledger.observe(()=>nwCanonicalWorldBytes(base,m)),bytes);
  assert.equal(ledger.stats().events.filter(e=>e.kind==='canonical-seal').length,0);
  const fresh=nwWithCanonicalSeal(base,m,()=>nwValidateRelationships(base,m),()=>nwCanonicalWorldBytes(base,m));assert.equal(fresh.used,true);assert.deepEqual(fresh.encoded,bytes);
 }finally{scope.close();scope2.close();nwResetGeometryIndexContext(token);nwResetGeometryIndexContext(token2);}
});

test('RC-7B ratified editor default, qualified admission and explicit reference fallback',()=>{
 const bytes=rcFixture(RC_COHORT[2]);
 function editor(geometryMode){let n=0;return nwCreateEditorHost({...geometryMode?{geometryMode}:{},entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-03T00:00:00.000Z'});}
 const rows=[];
 for(const c of rcCases(rc3Host('scan').open(bytes).document.project).filter(c=>c.expect==='committed')){
  const scan=editor('scan'),live=editor();scan.open(bytes);live.open(bytes);
  const a=scan[c.method](c.intent),b=live[c.method](c.intent);
  assert.deepEqual(rc3Semantic(a),rc3Semantic(b));assert(b.work<a.work,c.id);
  assert(live.attemptWork().indexReview.calls>0||live.attemptWork().indexReview.proofScopes>0);
  const x=scan.applyMove(a,a.effects.map(e=>e.id)),y=live.applyMove(b,b.effects.map(e=>e.id));
  assert.deepEqual(nwCanonicalWorldBytes(x.document.project),nwCanonicalWorldBytes(y.document.project));assert.deepEqual({undo:scan.history().undo,redo:scan.history().redo},{undo:live.history().undo,redo:live.history().redo});assert(live.history().bytes<=live.history().byteLimit);
  assert(live.attemptWork().indexApply.scopes>0);assert(live.attemptWork().apply.spent<scan.attemptWork().apply.spent);
  assert.deepEqual(Object.keys(nwEditorHostWork(live)).sort(),['apply','review']);assert.deepEqual(nwEditorHostWork(live).apply,live.attemptWork().apply);
  rows.push({caseId:c.id,review:[a.work,b.work],apply:[scan.attemptWork().apply.spent,live.attemptWork().apply.spent]});
 }
 const scan=editor('scan'),live=editor();scan.open(bytes);live.open(bytes);
 const w=scan.view().document.project.world,road=w.entities.find(e=>e.kind==='road'&&w.entities.some(j=>j.id===e.payload.startId&&j.geometry.position.x===-200&&j.geometry.position.y===400));
 assert(road);
 const q={operation:'road-width',targetId:road.id,width:8},a=scan.previewRoad(q),b=live.previewRoad(q);
 assert.deepEqual(rc3Semantic(a),rc3Semantic(b));assert.equal(live.attemptWork().indexReview,null);
 scan.applyMove(a,a.effects.map(e=>e.id));live.applyMove(b,b.effects.map(e=>e.id));
 assert.equal(live.attemptWork().indexApply.scopes,0);assert(live.attemptWork().apply.spent<=4000000);
 assert.deepEqual(nwCanonicalWorldBytes(live.view().document.project),nwCanonicalWorldBytes(scan.view().document.project));
 const group=rcCases(scan.view().document.project).find(c=>c.id==='group-access'),r=live.previewGroup(group.intent,true);
 assert.equal(live.attemptWork().indexReview,null);live.cancelMove();assert(!live.isReviewCurrent(r));
 console.log('ROYAL_RATIFICATION '+JSON.stringify({rows,referenceFallback:true,unqualifiedWidth:true,clearanceFallback:true,publicReceiptStable:true}));
});


test('Royal Grid Seal: scoped grid proof, mode, strictness and one use',()=>{
 const base=rcHost('off').open(rcFixture(RC_COHORT[2])).document.project;
 const m=nwCreateStructureMeter(),other=nwCreateStructureMeter(),token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
 const bytes=nwCanonicalWorldBytes(base),grid=run=>nwWithResearchRelationshipGrid(m,run),opts={researchGrid:true};
 try{
  const verify=()=>grid(()=>nwValidateRelationships(base,m)),encode=()=>grid(()=>nwCanonicalWorldBytes(base,m));
  const trial=(v,e,expected,options=opts)=>{const r=nwWithCanonicalSeal(base,m,v,e,options);assert.equal(r.used,expected);assert.deepEqual(r.encoded,bytes);};
  trial(verify,encode,true);
  trial(verify,encode,false,{});
  trial(()=>nwValidateRelationships(base,m,{obstructionMode:'grid'}),encode,false);
  trial(()=>grid(()=>nwValidateRelationships(base,m,{strictConnectivity:true})),encode,false);
  trial(()=>grid(()=>nwValidateRelationships(base,m,{obstructionTelemetry:true})),encode,false);
  trial(()=>nwValidateRelationships(base,other,{obstructionMode:'grid'}),encode,false);
  trial(verify,()=>nwCanonicalWorldBytes(base,m),false);
  trial(verify,()=>{assert.deepEqual(encode(),bytes);return encode();},true);
  assert.throws(()=>nwWithCanonicalSeal(base,m,()=>{verify();throw Error('refused proof');},()=>assert.fail('encoded refused proof'),opts),/refused proof/);
  trial(()=>null,encode,false);
  trial(verify,encode,true);
 }finally{scope.close();nwResetGeometryIndexContext(token);}
});


// Royal Jurisdiction I: detached inventory, not an authorization to skip law.
test('Royal Registry: exact forward/reverse relation and junction incidence inventory',async()=>{
 const {buildRoyalRegistry,scanRoyalNeighbors}=await import('../scripts/development/royal-dependency-registry.mjs');
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs');
 for(const tiles of [1,16,32,64,128]){
  const {document,counts}=buildUnitedCityDocument(tiles),project=document.project;
  const build=nwCreateStructureMeter(),start=performance.now(),registry=buildRoyalRegistry(project,build),buildMs=performance.now()-start;
  assert.deepEqual(registry.counts,{entities:counts.entities,relations:counts.relations});
  // Full census on one tile; deterministic first/middle/last per kind at
  // every larger scale, including geographically remote endpoints.
  const selected=tiles===1?project.world.entities:[...new Set(['building','accessPath','road','junction'].flatMap(kind=>{
   const rows=project.world.entities.filter(e=>e.kind===kind);
   return [rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)];
  }))];
  const indexed=nwCreateStructureMeter(),scan=nwCreateStructureMeter();
  let indexedMs=0,scanMs=0;
  for(const e of selected){
   let now=performance.now();const found=registry.neighbors(e.id,indexed);indexedMs+=performance.now()-now;
   now=performance.now();const expected=scanRoyalNeighbors(project,e.id,scan);scanMs+=performance.now()-now;
   assert.deepEqual(found,expected);assert(Object.isFrozen(found));assert(Object.isFrozen(found.incoming));
   for(const id of found.incoming)assert.equal(registry.relation(id,indexed).targetId,e.id);
   for(const id of found.outgoing)assert.equal(registry.relation(id,indexed).sourceId,e.id);
   for(const id of found.incidentRoads){const road=registry.entity(id,indexed);assert([road.startId,road.endId].includes(e.id));}
  }
  assert.throws(()=>registry.neighbors('unknown',indexed),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  console.log('ROYAL_REGISTRY_WITNESS '+JSON.stringify({buildings:counts.buildings,queries:selected.length,build:build.snapshot().spent,query:indexed.snapshot().spent,scan:scan.snapshot().spent,buildMs,indexedMs,scanMs}));
 }
 const {document}=buildUnitedCityDocument(2),project=document.project;
 const relation=project.world.relations.find(r=>r.kind==='connection'),oldTarget=relation.targetId,alternate=project.world.entities.find(e=>e.kind==='road'&&e.id!==oldTarget).id;
 const prior=buildRoyalRegistry(project);
 relation.targetId=alternate;const next=buildRoyalRegistry(project);
 assert(prior.neighbors(oldTarget,nwCreateStructureMeter()).incoming.includes(relation.id));
 assert(!next.neighbors(oldTarget,nwCreateStructureMeter()).incoming.includes(relation.id));
 assert(next.neighbors(alternate,nwCreateStructureMeter()).incoming.includes(relation.id));
 assert.equal(prior.relation(relation.id,nwCreateStructureMeter()).targetId,oldTarget);
 relation.targetId='missing';assert.throws(()=>buildRoyalRegistry(project),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 relation.targetId=alternate;assert.throws(()=>buildRoyalRegistry(project,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
});


// Royal Jurisdiction II: scope actual single-building changes; compare
// conservative index output with a complete envelope and dependency scan.
test('Jurisdiction Decree: old/new spatial and explicit dependency inventory',async()=>{
 const {royalJurisdiction}=await import('../scripts/development/royal-jurisdiction.mjs');
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs');
 const {nwGeometryWorldPolygons,nwGeometryPathHitsPolygons}=await import('../src/native/world-geometry.js');
 for(const tiles of [1,16,64,128]){
  const {document,counts,requests}=buildUnitedCityDocument(tiles),base=document.project;
  const moved=base.world.entities.find(e=>e.id===requests.move.targetId);
  const binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===moved.id),path=base.world.entities.find(e=>e.id===binding.targetId);
  const otherPath=base.world.entities.find(e=>e.kind==='accessPath'&&e.id!==path.id);
  const near=otherPath.geometry.points[0],tr=moved.geometry.transform;
  // One ordinary local movement; one adversarial staging directly on an
  // unrelated access path. This is inventory, not a legal edit assertion.
  for(const [dx,dy] of [[1,0],[near.x-tr.x,near.y-tr.y]]){
   const changed={...moved,geometry:{...moved.geometry,transform:{...tr,x:tr.x+dx,y:tr.y+dy}}};
   const points=path.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1)?{...p,x:p.x+dx,y:p.y+dy}:p);
   const next={...base,world:{...base.world,entities:base.world.entities.map(e=>e.id===moved.id?changed:e.id===path.id?{...path,geometry:{...path.geometry,points}}:e)}};
   const gm=nwCreateStructureMeter(),sm=nwCreateStructureMeter();
   let start=performance.now();const grid=royalJurisdiction(base,next,gm);const gridMs=performance.now()-start;
   start=performance.now();const scan=royalJurisdiction(base,next,sm,{mode:'scan'});const scanMs=performance.now()-start;
   assert(grid);assert.deepEqual(grid.boundary,scan.boundary);assert(grid.boundary.affectedPaths.includes(path.id));
   // Independent exact obstruction witness, not the envelope implementation.
   const oracle=nwCreateStructureMeter(),polys=nwGeometryWorldPolygons(changed,oracle);
   for(const candidate of base.world.entities.filter(e=>e.kind==='accessPath'&&e.id!==path.id)){
    oracle.spend();if(nwGeometryPathHitsPolygons(candidate.geometry.points,candidate.payload.width/2,polys,oracle))assert(grid.boundary.affectedPaths.includes(candidate.id),'Missed unrelated path obstruction');
   }
   assert(grid.boundary.readRelations.includes(binding.id));
   console.log('ROYAL_JURISDICTION_WITNESS '+JSON.stringify({buildings:counts.buildings,dx,dy,affectedPaths:grid.boundary.affectedPaths.length,geometryPairs:grid.boundary.geometryPairs.length,routePairs:grid.boundary.routePairs.length,grid:grid.telemetry,scan:scan.telemetry,gridWork:gm.snapshot().spent,scanWork:sm.snapshot().spent,gridMs,scanMs}));
   if(tiles===1){
    const road=base.world.entities.find(e=>e.kind==='road');
    const unsupported={...next,world:{...next.world,entities:next.world.entities.map(e=>e.id===road.id?{...e,payload:{...e.payload,width:e.payload.width+1}}:e)}};
    assert.equal(royalJurisdiction(base,unsupported),null);
    assert.throws(()=>royalJurisdiction(base,next,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
   }
  }
 }
});


// Royal Guardians: independent baseline admission; narrow geometry-only
// proof compared with freshly executed full geometry, never relationships.
test('Local Guardians: immutable baseline and exact narrow changed geometry witnesses',async()=>{
 const {nwCreateResearchLocalGeometry}=await import('../src/native/world-geometry.js');
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs');
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 for(const tiles of [1,16,64,128]){
  const {document,requests,counts}=buildUnitedCityDocument(tiles),base=freeze(document.project);
  const bm=nwCreateStructureMeter();let now=performance.now();const guardian=nwCreateResearchLocalGeometry(base,bm),buildMs=performance.now()-now;
  const target=base.world.entities.find(e=>e.id===requests.move.targetId),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===target.id),path=base.world.entities.find(e=>e.id===binding.targetId);
  const neighbor=base.world.entities.find(e=>e.kind==='building'&&e.id!==target.id),tr=target.geometry.transform,other=neighbor.geometry.transform;
  const stage=(dx,dy,badPath=false)=>({...base,world:{...base.world,entities:base.world.entities.map(e=>{
   if(e===target)return {...e,geometry:{...e.geometry,transform:{...tr,x:tr.x+dx,y:tr.y+dy}}};
   if(e===path){const points=e.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:e.geometry.points.length-1)?{...p,x:p.x+dx,y:p.y+dy}:p);if(badPath)points[1]=points[0];return {...e,geometry:{...e.geometry,points}};}
   return e;
  })}});
  const trials=[['clear',stage(0,1),'passed'],['overlap',stage(other.x-tr.x,other.y-tr.y),'GEOMETRIC_CONFLICT'],['degenerate-path',stage(0,1,true),'GEOMETRIC_CONFLICT']];
  for(const [kind,project,expected] of trials){
   const lm=nwCreateStructureMeter(),fm=nwCreateStructureMeter();
   let local=null,full=null,lc='passed',fc='passed';
   now=performance.now();try{local=guardian.validate(project,lm);assert(local);}catch(e){lc=nwGetDiagnostic(e)?.code;if(!lc)throw e;}const localMs=performance.now()-now;
   now=performance.now();try{full=nwValidateGeometry(project,fm,{broadPhase:tiles===1?'scan':'adaptive'});}catch(e){fc=nwGetDiagnostic(e)?.code;if(!fc)throw e;}const fullMs=performance.now()-now;
   assert.equal(lc,fc,kind);assert.equal(lc,expected,kind);
   if(local){assert.equal(local.entityCount,full.entityCount);assert.equal(local.relationCount,full.relationCount);}
   console.log('ROYAL_GUARDIAN_WITNESS '+JSON.stringify({buildings:counts.buildings,kind,status:lc,build:bm.snapshot().spent,buildMs,local:lm.snapshot().spent,full:fm.snapshot().spent,localMs,fullMs,buildingVisits:local?.buildingVisits,roadVisits:local?.roadVisits}));
  }
  const road=base.world.entities.find(e=>e.kind==='road'),clear=stage(0,1);
  assert.equal(guardian.validate({...clear,world:{...clear.world,entities:clear.world.entities.map(e=>e.id===road.id?{...e,payload:{...e.payload,width:e.payload.width+1}}:e)}}),null);
  assert.throws(()=>guardian.validate(clear,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.equal(guardian.validate(clear).stage,'research-local-geometry');
  if(tiles===1){
   assert.throws(()=>nwCreateResearchLocalGeometry(structuredClone(base)),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
   assert.throws(()=>nwCreateResearchLocalGeometry(freeze(stage(other.x-tr.x,other.y-tr.y))),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
  }
 }
});


// Service Districts: full immutable baseline, local forward and reverse
// obstruction checks, independent fresh full-world law for each candidate.
test('Royal Service Districts: local relationship law preserves terminals and reverse obstructions',async()=>{
 const {nwCreateResearchLocalRelationships}=await import('../src/native/world-relationships.js');
 const {buildUnitedCityDocument,withUnitedAdmissionGrid}=await import('../scripts/development/royal-connected-fixture.mjs');
 const {nwGeometryWorldPolygons}=await import('../src/native/world-geometry.js');
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 const setup=(tiles,obstacle=false)=>{
  const {document,requests,counts}=buildUnitedCityDocument(tiles),base=document.project;
  const target=base.world.entities.find(e=>e.id===requests.move.targetId),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===target.id),path=base.world.entities.find(e=>e.id===binding.targetId);
  let obstacleId=null;
  if(obstacle){
   const poly=nwGeometryWorldPolygons(target,nwCreateStructureMeter()).flatMap(p=>p.outer),x=(Math.min(...poly.map(p=>p.x))+Math.max(...poly.map(p=>p.x)))/2,y=Math.max(...poly.map(p=>p.y))+.5;
   const ns=base.world.allocation.namespaces[0];obstacleId='e:'+ns.namespace+':'+(++ns.highWater);
   base.world.entities.push({...structuredClone(path),id:obstacleId,geometry:{kind:'freePath',points:[{x:x-.25,y,z:0},{x:x+.25,y,z:0}]},payload:{...path.payload,width:.1}});
  }
  freeze(base);
  const tr=target.geometry.transform;
  const stage=(dx,dy)=>({...base,world:{...base.world,entities:base.world.entities.map(e=>{
   if(e===target)return {...e,geometry:{...e.geometry,transform:{...tr,x:tr.x+dx,y:tr.y+dy}}};
   if(e===path)return {...e,geometry:{...e.geometry,points:e.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:e.geometry.points.length-1)?{...p,x:p.x+dx,y:p.y+dy}:p)}};
   return e;
  })}});
  return {base,stage,counts,obstacleId,targetId:target.id};
 };
 for(const [tiles,obstacle] of [[1,false],[16,false],[64,false],[128,false],[1,true]]){
  const {base,stage,counts,obstacleId,targetId}=setup(tiles,obstacle),bm=nwCreateStructureMeter();
  let now=performance.now();const district=nwCreateResearchLocalRelationships(base,bm),buildMs=performance.now()-now;
  for(const [kind,project,expected] of obstacle?[['reverse-obstruction',stage(0,1),'RELATIONSHIP_CONFLICT']]:[['clear',stage(0,1),'passed'],['terminal',stage(1,0),'RELATIONSHIP_CONFLICT']]){
   const lm=nwCreateStructureMeter(),fm=nwCreateStructureMeter();
   let local=null,full=null,ld=null,fd=null;
   now=performance.now();try{local=district.validate(project,lm);assert(local);}catch(e){ld=nwGetDiagnostic(e);if(!ld)throw e;}const localMs=performance.now()-now;
   now=performance.now();try{full=withUnitedAdmissionGrid(fm,()=>nwValidateRelationships(project,fm));}catch(e){fd=nwGetDiagnostic(e);if(!fd)throw e;}const fullMs=performance.now()-now;
   assert.equal(ld?.code??'passed',expected,kind);assert.equal(ld?.code,fd?.code,kind);
   if(local){assert.equal(local.entityCount,full.entityCount);assert.equal(local.relationCount,full.relationCount);}
   if(obstacle){assert(ld.affectedRecordIds.includes(obstacleId));assert(ld.affectedRecordIds.includes(targetId));assert(fd.affectedRecordIds.includes(obstacleId));}
   console.log('ROYAL_DISTRICT_WITNESS '+JSON.stringify({buildings:counts.buildings,kind,status:expected,build:bm.snapshot().spent,buildMs,local:lm.snapshot().spent,full:fm.snapshot().spent,localMs,fullMs,buildingVisits:local?.buildingVisits,roadVisits:local?.roadVisits,reversePathVisits:local?.reversePathVisits}));
  }
  if(!obstacle){
   const clear=stage(0,1),road=base.world.entities.find(e=>e.kind==='road');
   assert.equal(district.validate({...clear,world:{...clear.world,entities:clear.world.entities.map(e=>e.id===road.id?{...e,payload:{...e.payload,width:e.payload.width+1}}:e)}}),null);
   assert.throws(()=>district.validate(clear,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
   assert.equal(district.validate(clear).stage,'research-local-relationships');
  }
 }
});


// Royal Scribe: exact canonical bytes, immutable identity only, with
// separate full serialization control and actual law-gated byte oracle.
test('Royal Scribe: reuse immutable record fragments without changing canonical bytes or limits',async()=>{
 const {nwResearchCanonicalPayload,nwCreateResearchCanonicalScribe}=await import('../src/native/world-archive.js');
 const {buildUnitedCityDocument,withUnitedAdmissionGrid}=await import('../scripts/development/royal-connected-fixture.mjs');
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 for(const tiles of [1,16,64,128]){
  const {document,requests,counts}=buildUnitedCityDocument(tiles),base=freeze(document.project),bm=nwCreateStructureMeter();
  let now=performance.now();const scribe=nwCreateResearchCanonicalScribe(base,bm),buildMs=performance.now()-now;
  const target=base.world.entities.find(e=>e.id===requests.move.targetId),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===target.id),path=base.world.entities.find(e=>e.id===binding.targetId),tr=target.geometry.transform;
  const next={...base,world:{...base.world,entities:base.world.entities.map(e=>{
   if(e===target)return {...e,geometry:{...e.geometry,transform:{...tr,y:tr.y+1}}};
   if(e===path)return {...e,geometry:{...e.geometry,points:e.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:e.geometry.points.length-1)?{...p,y:p.y+1}:p)}};
   return e;
  })}};
  for(const [kind,project] of [['move',next],['reordered',{...next,world:{...next.world,entities:[...next.world.entities].reverse(),relations:[...next.world.relations].reverse()}}]]){
   const lm=nwCreateStructureMeter(),fm=nwCreateStructureMeter();
   now=performance.now();const local=scribe.encode(project,lm),localMs=performance.now()-now;
   now=performance.now();const full=nwResearchCanonicalPayload(project,fm),fullMs=performance.now()-now;
   assert.deepEqual(local.bytes,full);
   assert.equal(local.reused,scribe.records-2);
   if(kind==='move'){const oracle=nwCreateStructureMeter();assert.deepEqual(local.bytes,withUnitedAdmissionGrid(oracle,()=>nwCanonicalWorldBytes(project,oracle)));}
   console.log('ROYAL_SCRIBE_WITNESS '+JSON.stringify({buildings:counts.buildings,kind,build:bm.snapshot().spent,buildMs,records:scribe.records,reused:local.reused,bytes:local.bytes.byteLength,retainedBytes:scribe.retainedBytes,local:lm.snapshot().spent,full:fm.snapshot().spent,localMs,fullMs}));
  }
  const clone=structuredClone(next),fresh=scribe.encode(clone);
  assert.equal(fresh.reused,0);assert.deepEqual(fresh.bytes,nwResearchCanonicalPayload(next));
  assert.throws(()=>scribe.encode(next,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.deepEqual(scribe.encode(next).bytes,nwResearchCanonicalPayload(next));
  if(tiles===1){
   assert.throws(()=>nwCreateResearchCanonicalScribe(structuredClone(base)),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
   const invalid=structuredClone(next);invalid.world.entities[0].id='invalid';
   assert.throws(()=>scribe.encode(invalid),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  }
 }
});


// Royal Chronicle: detached changed-record history with immutable accepted
// identity, independent full law on commit and replay, exact state oracle.
test('Royal Chronicle: compact reversible history and atomic replay',async()=>{
 const {createRoyalChronicle}=await import('../scripts/development/royal-chronicle.mjs');
 const {nwResearchCanonicalPayload}=await import('../src/native/world-archive.js');
 const {buildUnitedCityDocument,withUnitedAdmissionGrid}=await import('../scripts/development/royal-connected-fixture.mjs');
 const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const tiles of [1,16,64,128]){
  const {document,requests,counts}=buildUnitedCityDocument(tiles),base=freeze(document.project),bm=nwCreateStructureMeter();
  let now=performance.now();const chronicle=createRoyalChronicle(base,bm),buildMs=performance.now()-now;
  const id=requests.move.targetId;
  function stage(project,dy){
   const target=project.world.entities.find(e=>e.id===id),binding=project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=project.world.entities.find(e=>e.id===binding.targetId),tr=target.geometry.transform;
   return freeze({...project,world:{...project.world,entities:project.world.entities.map(e=>{
    if(e===target)return {...e,geometry:{...e.geometry,transform:{...tr,y:tr.y+dy}}};
    if(e===path)return {...e,geometry:{...e.geometry,points:e.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:e.geometry.points.length-1)?{...p,y:p.y+dy}:p)}};
    return e;
   })}});
  }
  const next=stage(base,1),baseBytes=canonical(base),nextBytes=canonical(next),cm=nwCreateStructureMeter(4000000);
  now=performance.now();assert.equal(chronicle.commit(base,next,cm),next);const commitMs=performance.now()-now;
  const stored=chronicle.history();assert.equal(stored.undo,1);assert.equal(stored.lastRecords,2);assert(stored.bytes<baseBytes.length+nextBytes.length);
  assert.throws(()=>chronicle.undo(base),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  assert.throws(()=>chronicle.undo(next,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.equal(chronicle.current(),next);assert.deepEqual(chronicle.history(),stored);
  const um=nwCreateStructureMeter(4000000),rm=nwCreateStructureMeter(4000000);
  now=performance.now();const restored=chronicle.undo(next,um),undoMs=performance.now()-now;
  assert.deepEqual(restored,base);assert.deepEqual(canonical(restored),baseBytes);assert.equal(restored.world.allocation,base.world.allocation);
  now=performance.now();const redone=chronicle.redo(restored,rm),redoMs=performance.now()-now;
  assert.deepEqual(redone,next);assert.deepEqual(canonical(redone),nextBytes);assert.equal(redone.world.allocation,base.world.allocation);
  console.log('ROYAL_CHRONICLE_WITNESS '+JSON.stringify({buildings:counts.buildings,records:stored.lastRecords,deltaBytes:stored.bytes,snapshotBytes:baseBytes.length+nextBytes.length,build:bm.snapshot().spent,buildMs,commit:cm.snapshot().spent,commitMs,undo:um.snapshot().spent,undoMs,redo:rm.snapshot().spent,redoMs}));
  if(tiles===1){
   const restored=chronicle.undo(redone),branch=stage(restored,2);
   assert.equal(chronicle.commit(restored,branch),branch);assert.equal(chronicle.history().redo,0);
   assert.throws(()=>chronicle.redo(branch),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
   const altered=freeze({...branch,world:{...branch.world,allocation:structuredClone(branch.world.allocation)}});
   assert.equal(chronicle.commit(branch,altered),null);assert.equal(chronicle.current(),branch);
   assert.throws(()=>chronicle.commit(branch,structuredClone(branch)),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  }
 }
});


// Combined contender qualification precedes permission-gated larger study.
test('Tournament of Jurisdiction: composed local law, canonical fragments and exact delta replay',async()=>{
 const {jurisdictionCohorts,runJurisdictionCohort}=await import('../scripts/development/royal-jurisdiction-tournament.mjs');
 for(const cohort of jurisdictionCohorts.filter(c=>c.tiles===1||c.tiles===16&&c.columns===2)){
  for(const row of runJurisdictionCohort(cohort))console.log('ROYAL_JURISDICTION_COMBINED_WITNESS '+JSON.stringify(row));
 }
});


// March of Thousands: inspect real oversized connected inventories without
// changing native admission. Raw JSON is not a validated native archive.
test('March of Thousands: exact structural and archive capacity boundaries',async()=>{
 const {buildUnitedCityDocument,assertUnitedRoadNetwork}=await import('../scripts/development/royal-connected-fixture.mjs');
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),{limits:NW_LIMITS,structure:nwValidateStructure,meter:nwCreateStructureMeter,diagnostic:nwGetDiagnostic,encodeAdmission:encodeUnitedAdmission,decodeAdmission:decodeUnitedAdmission}=await accelerationLawFactory({numbers:true,historicalCapacity:true});
 const {NW_ARCHIVE_LIMITS}=await import('../src/native/world-archive.js');
 assert.throws(()=>buildUnitedCityDocument(256));
 assert.equal(NW_LIMITS.entities,4608);assert.equal(NW_LIMITS.relations,8192);
 for(const tiles of [127,128,256,512]){
  const start=performance.now(),{document,counts}=buildUnitedCityDocument(tiles,{columns:8,capacityAudit:true}),fixtureMs=performance.now()-start;
  assert.equal(counts.buildings,tiles*8);assert.equal(counts.entities,tiles*32-1);assert.equal(counts.relations,tiles*33);
  const raw=new TextEncoder().encode(JSON.stringify(document));
  let values=0,maxDepth=0;const todo=[[document,0]];
  while(todo.length){const [v,depth]=todo.pop();values++;maxDepth=Math.max(maxDepth,depth);if(v!==null&&typeof v==='object')for(const x of Object.values(v))todo.push([x,depth+1]);}
  const row={buildings:counts.buildings,entities:counts.entities,relations:counts.relations,components:counts.components,fixtureMs,rawJsonBytes:raw.length,rawValues:values,rawDepth:maxDepth,entityLimit:NW_LIMITS.entities,relationLimit:NW_LIMITS.relations,byteLimit:NW_ARCHIVE_LIMITS.bytes,valueLimit:NW_ARCHIVE_LIMITS.values,depthLimit:NW_ARCHIVE_LIMITS.depth,growthHeadroom:Math.max(0,NW_LIMITS.entities-counts.entities),canAddTwoEntities:counts.entities+2<=NW_LIMITS.entities};
  const sm=nwCreateStructureMeter(),em=nwCreateStructureMeter(),dm=nwCreateStructureMeter();
  let now=performance.now();
  if(tiles<=128){
   nwValidateStructure(document.project,sm);row.structure={status:'passed',work:sm.snapshot().spent,ms:performance.now()-now};
   now=performance.now();const bytes=encodeUnitedAdmission(document,em,'grid');row.encode={status:'passed',work:em.snapshot().spent,ms:performance.now()-now,bytes:bytes.length};
   now=performance.now();const decoded=decodeUnitedAdmission(bytes,dm,'grid');row.decode={status:'passed',work:dm.snapshot().spent,ms:performance.now()-now};
   assert.deepEqual(assertUnitedRoadNetwork(decoded.document.project),counts);
   assert.deepEqual(encodeUnitedAdmission(decoded.document,nwCreateStructureMeter(),'grid'),bytes);
   row.roundtrip=true;assert.equal(row.canAddTwoEntities,true);assert.equal(row.growthHeadroom,4608-counts.entities);
  }else{
   // Entity length must refuse at the actual native structure boundary,
   // not because the research fixture silently truncated the city.
   const isEntityRefusal=e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT'&&e.message.includes('entities length');
   assert.throws(()=>nwValidateStructure(document.project,sm),isEntityRefusal);row.structure={status:'entity-capacity-refusal',work:sm.snapshot().spent,ms:performance.now()-now};
   now=performance.now();assert.throws(()=>encodeUnitedAdmission(document,em,'grid'),isEntityRefusal);row.encode={status:'entity-capacity-refusal',work:em.snapshot().spent,ms:performance.now()-now};
   // Decode can encounter an earlier archive parser budget/limit. Record
   // the real diagnostic rather than inventing an entity-limit outcome.
   now=performance.now();let refused=null;
   try{decodeUnitedAdmission(raw,dm,'grid');}catch(e){const diag=nwGetDiagnostic(e);if(!diag)throw e;assert(isEntityRefusal(e)||diag.code==='RESOURCE_EXHAUSTED');refused={code:diag.code,message:diag.message};}
   assert(refused);row.decode={status:'refused',...refused,work:dm.snapshot().spent,ms:performance.now()-now};
   row.roundtrip=false;assert.equal(row.canAddTwoEntities,false);
  }
  console.log('ROYAL_THOUSANDS_WITNESS '+JSON.stringify(row));
 }
});

test('Inactive native F sparse actual2Klayout preserves all six lifecycles and original independent law',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('sparse',{runtime:inactiveFRuntime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert(x[k].success);assert.equal(x[k].limit,4000000);}}console.log('NATIVE_F_LAYOUT '+JSON.stringify(r));
});

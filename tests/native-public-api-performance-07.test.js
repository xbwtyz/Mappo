// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Acceleration private reconstruction clocks preserve geometric and authority refusal diagnostics and atomicity',async()=>{
 const {quickeningAuditFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),observed=await quickeningAuditFactory({reconstruction:true}),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const create of [nwCreateEditorHost,observed]){
  let n=150000;const h=create({entropy:()=>String(++n).padStart(32,'0')}),diagnostics=[];h.open(input.bytes);
  for(const q of [{...input.requests.copy,dx:1,dy:0},{...input.requests.copy,targetIds:[input.requests.split.targetId]}]){
   const base=h.view(),history=h.history();let error;try{h.previewReplication(q);}catch(e){error=e;}
   assert(nwGetDiagnostic(error));diagnostics.push(nwGetDiagnostic(error));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  }
  const lock=h.previewPolicy({kind:'lock',targetId:input.requests.copy.targetIds[0],aspect:'existence',enabled:true});h.applyMove(lock,lock.effects.map(e=>e.id));const base=h.view(),history=h.history();let error;
  try{h.previewReplication(input.requests.copy);}catch(e){error=e;}
  assert.equal(nwGetDiagnostic(error)?.code,'AUTHORITY_RESTRICTION');diagnostics.push(nwGetDiagnostic(error));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);products.push(diagnostics);
 }
 assert.deepEqual(products[1],products[0]);
});

test('Royal Acceleration exact-number memo matches binary64 reference and discards scope after overflow,nesting and exceptions',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),reference=await accelerationLawFactory(),memo=await accelerationLawFactory({numbers:true,constants:true,capacity:1}),uncached=await accelerationLawFactory({numbers:true,capacity:0});
 const values=[0,-0,Number.MIN_VALUE,-Number.MIN_VALUE,1,-1,0.01,0.0001,Math.PI,1e-300,-1e-280,100000,-100000,.1+.2,1+Number.EPSILON];let seed=0x47ab92;const bits=new DataView(new ArrayBuffer(8));
 for(let i=0;i<200;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;bits.setUint32(0,seed>>>0);bits.setUint32(4,(seed*1664525+1013904223)>>>0);const n=bits.getFloat64(0);if(Number.isFinite(n))values.push(n);}
 const expected=values.map(reference.dyadic);for(const runtime of [memo,uncached]){runtime.numberStats(true);assert.deepEqual(runtime.withNumbers('values',()=>values.map(runtime.dyadic)),expected);const stats=runtime.numberStats();assert.equal(stats.active,false);assert(stats.rows[0].overflow>0);assert(stats.rows[0].maxSize<=stats.rows[0].capacity);}
 memo.numberStats(true);const fail=new Error('number scope interrupted');assert.throws(()=>memo.withNumbers('failed',()=>{memo.dyadic(1);throw fail;}),e=>e===fail);assert.equal(memo.numberStats().active,false);
 memo.withNumbers('outer',()=>{memo.dyadic(1);memo.withNumbers('inner',()=>memo.dyadic(2));assert.equal(memo.dyadic(1),reference.dyadic(1));});memo.withNumbers('fresh',()=>memo.dyadic(1));
 const rows=memo.numberStats().rows;assert.equal(rows.find(r=>r.kind==='outer').hits,1);assert.equal(rows.find(r=>r.kind==='fresh').hits,0);assert.equal(memo.numberStats().active,false);
 await assert.rejects(()=>accelerationLawFactory({numbers:'yes'}));await assert.rejects(()=>accelerationLawFactory({capacity:2049}));
});

test('Royal Acceleration numeric scopes preserve city,IDs,redo and recovery under real Apply and replay budget or exception failures',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),input=unitedCityFixture(1,{admission:'grid'});
 for(const options of [{numbers:true},{numbers:true,constants:true},{numbers:true,rectangles:true}]){
  const runtime=await accelerationLawFactory(options);
  for(const stage of ['apply','undo','redo','seal'])for(const fault of ['budget','exception']){
   let n=200000,hits=0,armed=true;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
   for(const dx of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+dx});h.applyMove(r,r.effects.map(e=>e.id));}
   if(stage!=='undo')h.undo();const base=h.view(),history=h.history(),review=['apply','seal'].includes(stage)?h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48}):null;runtime.numberStats(true);
   const invoke=()=>review?h.applyMove(review,review.effects.map(e=>e.id)):h[stage]();
   assert.throws(()=>runtime.observe(invoke,{fault(kind,m){if(!armed||kind!==(stage==='seal'?'seal-authentication':'geometry'))return;armed=false;hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw Error('interrupted numeric contender');}}),e=>runtime.diagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
   assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.equal(runtime.numberStats().active,false);assert.equal(review?h.attemptWork().apply.success:h.historyWork().success,false);
   if(review){const retry=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48});assert.deepEqual(retry.effects.map(e=>e.id),review.effects.map(e=>e.id));h.applyMove(retry,retry.effects.map(e=>e.id));assert.equal(h.history().redo,0);}
   else{h[stage]();assert(h.historyWork().success);}
  }
 }
});

test('Royal Acceleration arithmetic contenders preserve exact archives,reopening and subsequent edits',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),runtime=await accelerationLawFactory({numbers:true}),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const create of [nwCreateEditorHost,runtime.create]){
  let n=230000;const h=create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);
  const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));const bytes=h.save(),before=h.view().document.project;
  assert.deepEqual(decodeUnitedAdmission(bytes,nwCreateStructureMeter(),'grid').document.project.world.allocation,before.world.allocation);
  h.open(bytes);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);assert.equal(h.history().bytes,0);
  const next=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+24});h.applyMove(next,next.effects.map(e=>e.id));const accepted=h.view().document.project;h.undo();h.redo();assert.deepEqual(h.view().document.project,accepted);
  products.push({bytes,final:h.save(),project:accepted,effects:next.effects,history:h.history(),work:h.attemptWork()});
 }
 assert.deepEqual(products[1],products[0]);assert.equal(runtime.numberStats().active,false);
});

test('Royal Two Thousand BatchA retains current gates,measures real edit cardinality and never credits blocked 2K interactions',async()=>{
 const {measureTwoThousandBatchA}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureTwoThousandBatchA({populations:[2048],columns:[4],interactions:false,historicalCapacity:true}),p=r.proposal,row=r.rows[0];
 assert.equal(p.status,'proposed-not-applied');assert.deepEqual(p.current,{entities:4608,relations:8192});assert.deepEqual(p.target,{entities:8191,relations:8448,buildings:2048});assert.deepEqual(p.minimumForOneCopy,{entities:8193,relations:8451});assert.deepEqual(p.recommended,{entities:9216,relations:10240});assert.deepEqual(p.freeSlots,{entities:1025,relations:1792});assert.deepEqual([p.deltas.copy.entities,p.deltas.copy.relations,p.deltas.split.entities,p.deltas.split.relations],[2,3,2,0]);
 assert.equal(row.stages.structure.diagnostic.message,'Native world structure: entities length');assert.equal(row.stages.structure.work.spent,22);assert.equal(row.stages.open.status,'refused');assert(row.openRefusalAtomic);assert(row.interactions.every(c=>c.status==='not-run'&&c.blockedBy==='open'));assert.equal(row.rawInput.admitted,false);assert.equal(r.limits.work,6000000);assert.equal(r.limits.review,2000000);assert.equal(r.limits.applyReplay,4000000);assert.equal(r.limits.historyBytes,16777216);assert.equal(r.limits.archive.bytes,20971520);
 await assert.rejects(()=>measureTwoThousandBatchA({populations:[4096]}));await assert.rejects(()=>measureTwoThousandBatchA({columns:[3]}));await assert.rejects(()=>measureTwoThousandBatchA({interactions:1}));
});

test('Royal Two Thousand B warmed geometry facts do not authorize stale or unconsented edits across revisions',async()=>{
 const {accelerationLawFactory,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_PREPARATION_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const runtime of [{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},rt]){
  let n=380000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);
  const refuse=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>runtime.diagnostic(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
  let r=h.previewReplication(input.requests.copy);refuse(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');h.cancelMove();refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');
  const apply=r=>h.applyMove(r,r.effects.map(e=>e.id));apply(h.previewReplication(input.requests.copy));
  apply(h.previewCoordinated({...input.requests.move,dx:0,dy:1}));apply(h.previewCoordinated({...input.requests.move,dx:0,dy:-1}));const last=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,last);h.undo();apply(h.previewCoordinated({...input.requests.move,dx:0,dy:2}));assert.equal(h.history().redo,0);
  refuse(()=>h.open(new Uint8Array([123])),'INVALID_INPUT');const bytes=h.save();h.open(bytes);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);apply(h.previewCoordinated({...input.requests.move,dx:0,dy:1}));products.push({bytes:h.save(),project:h.view().document.project,history:h.history()});
 }
 assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand copy Redo canonical failures discard prepared data and leave exact retry work',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const inject of [false,true]){let n=540000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const refuse=run=>{const before=h.view(),history=h.history();let calls=0,captured=null;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='canonical'&&++calls===2){captured=m;throw Error('injected second canonical failure');}}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(calls,2);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};let r=h.previewReplication(input.requests.copy);if(inject){refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=h.previewReplication(input.requests.copy);}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();if(inject)refuse(()=>h.undo());h.undo();const undo=h.historyWork();if(inject)refuse(()=>h.redo());h.redo();products.push({project:h.view().document.project,apply:work.apply,undo,redo:h.historyWork(),history:h.history()});}assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand copy Redo 2048-copy lifecycle has headroom and matches full canonical and admission oracles',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=550000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const base=h.view().document.project,r=h.previewReplication(input.requests.copy),accepted=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.apply.limit,4000000);assert(work.apply.remaining>150000);const scribe=rt.createScribe(base),q=rt.meter(),stats={calls:0,reused:0,bytes:0},bytes=rt.withScribe(q,scribe,stats,()=>rt.canonicalAdmission(accepted.document.project,q));assert.deepEqual(bytes,oracle.canonicalAdmission(accepted.document.project));
 const undone=h.undo().document.project;assert(h.historyWork().success);assert.equal(h.historyWork().limit,4000000);assert.deepEqual(undone,{...base,world:{...base.world,allocation:accepted.document.project.world.allocation}});const redone=h.redo().document.project;assert(h.historyWork().success);assert.equal(h.historyWork().limit,4000000);assert.deepEqual(redone,accepted.document.project);assert.deepEqual(oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(h.view().document)),oracle.meter(),'grid').document.project,redone);
});

test('Royal Breakthrough A shared structural and Scribe contenders preserve all30legal control products',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input),controls=new Map(cases.map(c=>[c.id,runTwoThousandOperation(nwCreateEditorHost,input,c)]));
 for(const options of [BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS]){const rt=await accelerationLawFactory(options);assert.equal(rt.options.rectangles,false);for(const spec of cases){const a=runTwoThousandOperation(rt.create,input,spec),b=controls.get(spec.id);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,'passed');assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.effects,b.effects,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}}
});

test('Royal Breakthrough B all30small operation products match qualified original law and bytes',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});for(const spec of twoThousandOperationCases(input)){const a=runTwoThousandOperation(rt.create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,'passed');assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.effects,b.effects,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}assert.equal(rt.options.rectangles,false);
});

test('Royal Breakthrough B native JSON equality preserves ordering zero unsafe fallback and changed records',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),equal=(a,b)=>rt.transformEqual(a,b,rt.meter()),pairs=[[0,-0],[null,NaN],[null,Infinity],[[],{toJSON(){return [];}}],[{a:1,b:2},{b:2,a:1}],[{a:undefined},{}],[[undefined],[null]],[new Date('2026-01-01'),new Date('2026-01-01')],[[,1],[null,1]],[{x:'👑漢字'},{x:'👑漢字'}],[{a:1},{a:2}]];
 for(let i=0;i<256;i++){const shared=Object.freeze({id:i,shape:Object.freeze([i,i+1])});pairs.push([{a:shared,b:[i,{x:i/8}]},{a:shared,b:[i,{x:i/8}]}],[{a:shared,b:i},{a:shared,b:i+1}]);}for(const [a,b]of pairs)assert.equal(equal(a,b),a===b||JSON.stringify(a)===JSON.stringify(b));let gets=0;const a={get x(){gets++;return 1;}},b={get x(){gets++;return 1;}};assert(equal(a,b));assert.equal(gets,2);const bad={x:1n};assert.throws(()=>equal(bad,{x:1}),TypeError);const cycle={};cycle.self=cycle;assert.throws(()=>equal(cycle,{self:{}}),TypeError);
});

test('Royal Breakthrough C road and land failures close scopes and preserve exact retry work',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input).slice(-10);
 for(const spec of cases){const products=[];for(const inject of [false,true]){let n=720000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=run=>{const before=h.view(),history=h.history();let meter;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='structure'&&!meter&&rt.owned.active(m)){meter=m;throw Error('C injected structure');}}}));assert(meter,spec.id);assert.equal(rt.owned.active(meter),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)fault(preview);let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();h.undo();h.redo();products.push({project:h.view().document.project,work,history:h.history(),replay:h.historyWork()});}assert.deepEqual(products[1],products[0],spec.id);}
});

test('Royal Breakthrough C nontrivial road paths and invalid geometry retain original full-law decisions',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),road=input.document.project.world.entities.find(e=>e.kind==='road'),cases=twoThousandOperationCases(input),width=cases.find(c=>c.id==='road-width'),bend=cases.find(c=>c.id==='road-bend'),split=cases.find(c=>c.id==='split-local'),draw=cases.find(c=>c.id==='road-draw'),land=cases.find(c=>c.id==='land-create'),variants=[
 {...width,request:{...width.request,width:1000}},
 {...bend,request:{...bend.request,interior:[{x:10,y:10},{x:15,y:40}]}},
 {...bend,request:{...bend.request,interior:[{x:9000,y:9000},{x:9000,y:9000}]}},
 {...split,request:{...split.request,distance:0}},
 {...draw,request:{...draw.request,nodes:[{x:-10,y:0},{x:200,y:0}]}},
 {...draw,request:{...draw.request,nodes:[{x:9000,y:9000},{x:9004,y:9007},{x:9020,y:9001}]}},
 {...land,request:{operation:'create',polygons:[{outer:[{x:9000,y:9000},{x:9010,y:9010},{x:9000,y:9010},{x:9010,y:9000}],holes:[]}]}}
 ];
 for(const spec of variants){const a=runTwoThousandOperation(rt.create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,b.status,spec.id);if(a.status==='passed'){assert.deepEqual(a.product,b.product);assert.deepEqual(a.effects,b.effects);assert.deepEqual(a.archive,b.archive);}else{assert.equal(a.diagnostic.code,b.diagnostic.code,spec.id);assert.notEqual(a.diagnostic.code,'RESOURCE_EXHAUSTED');assert(a.atomic&&b.atomic);}}
});

test('Inactive native2K exact static compiled graph executes all30 engine lifecycles against original law',async()=>{
 const {buildInactiveTwoKPreview}=await import('../scripts/development/native-inactive-two-k.mjs'),{twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),html=await buildInactiveTwoKPreview(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();',input=buildUnitedCityDocument(4,{columns:4});assert.equal(script.split(anchor).length,2);try{new Script(script.replace(anchor,'\nglobalThis.__inactiveCompiledCreate=nwCreateEditorHost;\n})();')).runInThisContext();for(const spec of twoThousandOperationCases(input)){const r=runTwoThousandOperation(globalThis.__inactiveCompiledCreate,input,spec);assert.equal(r.status,'passed',spec.id);assert.deepEqual(nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify({...input.document,project:r.product}))).document.project,r.product);}}finally{delete globalThis.__inactiveCompiledCreate;}
});

test('Inactive native2K native scopes discard injected Review Apply faults and preserve authority refusals',async()=>{
 const {nwCreateInactiveTwoKHost}=await import('../scripts/development/native-inactive-two-k.mjs'),{observeAcceleration}=await import('../src/native/inactive-2k/acceleration-clock.js'),input=unitedCityFixture(1,{admission:'grid'}),make=()=>{let n=870000;const h=nwCreateInactiveTwoKHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);return h;};for(const phase of ['review','apply']){const h=make(),before=h.view(),history=h.history(),fault=Error('native2Kgridfault');let r;if(phase==='apply')r=h.previewCoordinated(input.requests.move);assert.throws(()=>observeAcceleration(()=>phase==='review'?h.previewCoordinated(input.requests.move):h.applyMove(r,r.effects.map(e=>e.id)),{fault:kind=>{if(kind==='research-route-inventory-build')throw fault;}}),e=>phase==='review'?e===fault:e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(h.view(),before);assert.deepEqual(h.history(),history);const review=h.previewCoordinated(input.requests.move);h.applyMove(review,review.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);}
 const locked=structuredClone(input.document);locked.project.world.policies.locks.push({targetId:input.requests.move.targetId,aspect:'pose'});const h=make();h.open(new TextEncoder().encode(JSON.stringify(locked)));const before=h.view(),history=h.history();assert.throws(()=>h.previewCoordinated(input.requests.move),e=>['AUTHORITY_RESTRICTION','NO_VERIFIED_CANDIDATE'].includes(e.diagnostic?.code));assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
});

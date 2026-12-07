// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Memory and Momentum batch1: diagnostic clocks preserve exact editor work and expose retained storage duplication',async()=>{
 const {measureMemoryBaseline}=await import('../scripts/development/royal-memory-baseline.mjs');
 const report=await measureMemoryBaseline({samples:1});
 assert.deepEqual(report.limits,{review:2000000,apply:4000000,preparation:6000000,historyBytes:16777216,historyEntries:32});
 assert.equal(report.heapBytes,null);assert.equal(report.layouts.length,2);
 for(const layout of report.layouts){
  assert.equal(layout.initialBuildings,1024);assert.equal(layout.pairs.length,1);assert(layout.pairs[0].exactParity);
  const latest=layout.retention.at(-1);assert.equal(latest.format,'chunked');assert.equal(latest.history.undo,3);assert.equal(latest.history.bytes,latest.storage.bytes);assert.equal(latest.storage.rawBytes,0);assert.equal(latest.storage.scribes,1);assert(latest.storage.bytes<report.limits.historyBytes);
  assert(layout.uncompressed32EntryFloorBytes>report.limits.historyBytes);
  const phases=layout.pairs[0].observed.phases.apply;for(const kind of ['apply-reconstruction','apply-proof','canonical-with-law','render-plan-build'])assert(phases.some(p=>p.kind===kind&&p.success));
  assert.equal(layout.quietTiming.apply.samples,1);assert.equal(layout.quietTiming.apply.median,layout.pairs[0].quiet.times.apply);
 }
 let n=50000;assert.equal(nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}).auditHistory,undefined);
 await assert.rejects(()=>measureMemoryBaseline({samples:0}));await assert.rejects(()=>measureMemoryBaseline({samples:6}));
 console.log('ROYAL_MEMORY_BASELINE '+JSON.stringify({source:process.env.GITHUB_SHA??null,limits:report.limits,layouts:report.layouts.map(l=>({columns:l.columns,exactParity:l.pairs[0].exactParity,times:l.quietTiming,retained:l.retention.at(-1),uncompressed32EntryFloorBytes:l.uncompressed32EntryFloorBytes}))}));
});

test('Royal Memory and Momentum batch3: matched control preserves exact copies and history while reducing Apply and later preparation work',async()=>{
 const {measureMomentum}=await import('../scripts/development/royal-memory-baseline.mjs');const report=await measureMomentum({samples:1});
 for(const layout of report.layouts){
  const pair=layout.pairs[0];assert(pair.exactParity);
  for(let i=0;i<3;i++){assert(pair.candidate[i].applyWork<pair.control[i].applyWork);assert.deepEqual(pair.candidate[i].history,pair.control[i].history);if(i)assert(pair.candidate[i].preparation.spent<pair.control[i].preparation.spent);}
 }
 await assert.rejects(()=>measureMomentum({samples:0}));await assert.rejects(()=>measureMomentum({samples:6}));
});

test('Royal Quickening batch1: four matched cold/warm workloads preserve exact engine work and expose bounded phase costs',async()=>{
 const {measureQuickening}=await import('../scripts/development/royal-memory-baseline.mjs');const r=await measureQuickening({samples:1,tiles:1});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});assert.equal(r.layouts.length,1);
 assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','direct','access','mixed']);
 for(const c of r.layouts[0].cases){const p=c.pairs[0];assert(p.exactParity);assert.equal(c.quietTiming.apply.samples,1);for(const rows of Object.values(p.observed.phases)){assert(rows.length<512);assert(rows.every(x=>x.success));}
  assert(p.observed.phases.apply.some(x=>x.kind==='canonical-writer'&&x.calls>0));assert(p.observed.phases.apply.some(x=>x.kind==='freeze'&&x.work===null));
  assert(p.observed.accounting.apply.observedTopLevelMs<=p.observed.times.apply+.1);
  if(c.kind==='copy')assert(p.observed.phases.apply.some(x=>x.kind==='history-pack'));
 }
 await assert.rejects(()=>measureQuickening({samples:0}));await assert.rejects(()=>measureQuickening({tiles:2}));
});

test('Royal Quickening batch2: matched detached contenders preserve exact cold and repeated copy work,history and replay',async()=>{
 const {quickeningReviewHostFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const options of [{reuseFreeze:false,retainText:false},{reuseFreeze:true,retainText:false},{reuseFreeze:false,retainText:true},{reuseFreeze:true,retainText:true}]){
  const create=await quickeningReviewHostFactory(options);let n=110000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const rows=[],states=[h.view().document.project];
  for(const dx of [0,24,48]){let r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+dx});h.cancelMove();r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+dx});h.applyMove(r,r.effects.map(e=>e.id));states.push(h.view().document.project);rows.push({effects:r.effects,work:h.attemptWork(),history:h.history()});}
  const allocation=states.at(-1).world.allocation;for(let i=2;i>=0;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});for(let i=1;i<=3;i++)assert.deepEqual(h.redo().document.project,{...states[i],world:{...states[i].world,allocation}});
  products.push({rows,project:h.view().document.project,history:h.history()});
 }
 for(const p of products)assert.deepEqual(p,products[0]);await assert.rejects(()=>quickeningReviewHostFactory({reuseFreeze:'invalid'}));
});

test('Royal Quickening batch3: detached Apply contenders preserve exact effects,history and replay at fixed limits',async()=>{
 const {measureQuickeningApply}=await import('../scripts/development/royal-memory-baseline.mjs'),report=await measureQuickeningApply({samples:1,tiles:1});
 assert.deepEqual(report.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});
 assert.equal(report.layouts[0].initialBuildings,8);assert(report.layouts[0].pairs[0].exactParity);
 await assert.rejects(()=>measureQuickeningApply({samples:0}));await assert.rejects(()=>measureQuickeningApply({tiles:2}));
});

test('Royal Acceleration BatchA observes independent reconstruction with exact parity and exclusive cost conservation',async()=>{
 const {measureAcceleration,quickeningAuditFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureAcceleration({samples:1,tiles:1});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});
 const pair=r.layouts[0].pairs[0];assert(pair.exactParity);assert.equal(r.layouts[0].initialBuildings,8);
 const rows=pair.observed.phases.apply,rebuild=rows.filter(s=>s.root==='apply-reconstruction'),proof=rows.filter(s=>s.root==='apply-proof');
 for(const kind of ['request-normalization','entity-inventory','incidence-inventory','authority-build','authority-resolution','companion-discovery','allocation-planning','record-construction','record-transform','provider-exact-route','complete-relationship-law'])assert(rebuild.some(s=>s.kind===kind&&s.calls>0&&s.failed===0),kind);
 assert(proof.some(s=>s.kind==='replication-delta-verifier'&&s.work>0));assert(rebuild.some(s=>s.kind==='replication-rebuild'&&s.work>0));
 for(const spans of Object.values(pair.observed.phases)){
  assert(spans.length<512);assert(spans.every(s=>s.failed===0&&s.elapsedMs>=s.selfElapsedMs&&s.selfElapsedMs>=0));
  assert.equal(spans.reduce((n,s)=>n+(s.selfWork??0),0),spans.filter(s=>s.depth===0).reduce((n,s)=>n+(s.work??0),0));
 }
 await assert.rejects(()=>measureAcceleration({samples:0}));await assert.rejects(()=>measureAcceleration({tiles:2}));await assert.rejects(()=>quickeningAuditFactory({reconstruction:'yes'}));
});

test('Royal Acceleration private observation restores nested scope after an observer failure and preserves accepted state',async()=>{
 const {quickeningAuditFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),create=await quickeningAuditFactory({reconstruction:true}),input=unitedCityFixture(1,{admission:'grid'});let armed=false,hits=0,n=140000;
 const injected=new Error('private observer failure'),h=create({entropy:()=>String(++n).padStart(32,'0'),auditSpan:r=>{if(armed&&r.kind==='provider-exact-route'){armed=false;hits++;throw injected;}}});
 h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewReplication(input.requests.copy);armed=true;
 assert.throws(()=>h.applyMove(r,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT'&&nwGetDiagnostic(e).message.includes(injected.message));assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 const retry=h.previewReplication(input.requests.copy);h.applyMove(retry,retry.effects.map(e=>e.id));assert(h.attemptWork().apply.success);
 let spans=0;const isolated=create({entropy:()=>String(++n).padStart(32,'0'),auditSpan:()=>spans++});isolated.open(input.bytes);const q=isolated.previewReplication(input.requests.copy);isolated.applyMove(q,q.effects.map(e=>e.id));assert(spans>0);assert.equal(isolated.history().undo,1);
});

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

test('Royal Acceleration BatchB five-way tournament preserves all work and complete lifecycle across copy,access,direct and mixed edits',async()=>{
 const {measureAccelerationLaw}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureAccelerationLaw({samples:1,tiles:1,kinds:['copy','access','direct','mixed']});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','access','direct','mixed']);
 for(const c of r.layouts[0].cases){assert(c.pairs[0].exactParity);assert.deepEqual(Object.keys(c.timing),['qualified','reference','numbers','constants','combined']);
  for(const mode of ['numbers','combined'])for(const phase of Object.values(c.pairs[0][mode].numberPhases)){assert.equal(phase.active,false);assert.equal(phase.dropped,0);assert(phase.rows.every(row=>row.maxSize<=row.capacity));}
  for(const profile of Object.values(c.profiles))assert(profile.rows.every(row=>row.failed===0&&row.selfElapsedMs>=0));
 }
 await assert.rejects(()=>measureAccelerationLaw({samples:0}));await assert.rejects(()=>measureAccelerationLaw({tiles:2}));await assert.rejects(()=>measureAccelerationLaw({kinds:['copy','copy']}));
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

test('Royal Acceleration arithmetic contenders reject frozen invalid worlds with identical diagnostics and no proof reuse',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),runtimes=[await accelerationLawFactory(),await accelerationLawFactory({numbers:true}),await accelerationLawFactory({numbers:true,constants:true,capacity:1}),await accelerationLawFactory({numbers:true,rectangles:true})],input=unitedCityFixture(1,{admission:'grid'}),products=[];
 const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 const mutations=[p=>{const b=p.world.entities.filter(e=>e.kind==='building');b[1].geometry.transform={...b[0].geometry.transform};},p=>p.world.entities.find(e=>e.kind==='building').geometry.polygons[0].outer.reverse(),p=>p.world.entities.find(e=>e.kind==='accessPath').geometry.points[0].x+=.125,p=>p.world.relations.find(r=>r.kind==='connection').targetId=p.world.entities.find(e=>e.kind==='building').id,p=>p.world.relations.push(structuredClone(p.world.relations[0]))];
 for(const runtime of runtimes){
  runtime.relationships(freeze(structuredClone(input.document.project)),runtime.meter());const diagnostics=[];
  for(const mutate of mutations){const project=structuredClone(input.document.project);mutate(project);freeze(project);const before=JSON.stringify(project);let error;try{runtime.relationships(project,runtime.meter());}catch(e){error=e;}
   assert(runtime.diagnostic(error));diagnostics.push(runtime.diagnostic(error));assert.equal(JSON.stringify(project),before);assert.equal(runtime.numberStats().active,false);
  }products.push(diagnostics);
 }
 assert.deepEqual(products[1],products[0]);assert.deepEqual(products[2],products[0]);assert.deepEqual(products[3],products[0]);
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

test('Royal Acceleration independent numeric confirmation conserves qualified results and budgets',async()=>{
 const {confirmAccelerationNumbers}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await confirmAccelerationNumbers({samples:1,tiles:1,warmup:false});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});
 assert.equal(r.warmup,false);assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','access']);assert(r.layouts[0].cases.every(c=>c.pairs[0].exactParity));
 await assert.rejects(()=>confirmAccelerationNumbers({samples:0}));await assert.rejects(()=>confirmAccelerationNumbers({tiles:2}));await assert.rejects(()=>confirmAccelerationNumbers({warmup:1}));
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

test('Royal Acceleration BatchC rectangle proof matches original exact ring law and falls back on malformed or general rings',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),reference=await accelerationLawFactory(),candidate=await accelerationLawFactory({numbers:true,rectangles:true}),rings=[];
 for(let i=0;i<80;i++){
  const x=(i-40)*.125,y=(i%7-3)*.25,w=.01+(i%9)*.125,h=.01+(i%11)*.25,r=[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
  for(let k=0;k<4;k++){const q=r.slice(k).concat(r.slice(0,k));rings.push(q,[...q].reverse());}
 }
 rings.push([{x:0,y:0},{x:1,y:1},{x:0,y:1},{x:1,y:0}],[{x:0,y:0},{x:0,y:0},{x:1,y:1},{x:0,y:1}],[{x:0,y:0},{x:.001,y:0},{x:.001,y:1},{x:0,y:1}],[{x:0,y:0},{x:1,y:0},{x:1.01,y:1},{x:0,y:1}],[{x:0,y:0},{x:1,y:0},{x:0,y:1}]);
 let successes=0,rejections=0;
 for(const ring of rings)for(const sign of [1,-1]){
  const products=[];
  for(const runtime of [reference,candidate]){const input=structuredClone(ring),before=JSON.stringify(input);let error;try{runtime.withNumbers('ring',()=>runtime.ring(input,sign,runtime.meter()));}catch(e){error=e;}products.push(error?runtime.diagnostic(error):null);assert.equal(JSON.stringify(input),before);assert.equal(runtime.numberStats().active,false);}
  assert.deepEqual(products[1],products[0]);if(products[0])rejections++;else successes++;
 }
 assert(successes>600&&rejections>600);
 await assert.rejects(()=>accelerationLawFactory({rectangles:1}));
});

test('Royal Acceleration BatchC paired rectangle lifecycle reduces executed work with exact outputs and fixed limits',async()=>{
 const {measureAccelerationRectangles}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureAccelerationRectangles({samples:1,tiles:1});
 assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','access','direct']);
 for(const c of r.layouts[0].cases){const p=c.pairs[0];assert(p.exactOutputParity);assert(p.rectangle.work.apply.spent<p.numeric.work.apply.spent);assert.equal(p.rectangle.work.apply.limit,4000000);assert.equal(p.rectangle.work.review.limit,2000000);}
 await assert.rejects(()=>measureAccelerationRectangles({tiles:256}));await assert.rejects(()=>measureAccelerationRectangles({samples:0}));
});

test('Royal Acceleration BatchC capacity census exposes structural ceiling without admitting oversized cities',async()=>{
 const {auditAccelerationCapacity}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await auditAccelerationCapacity();assert.equal(r.rows.length,10);assert.equal(r.entityLimit,4608);assert.equal(r.relationLimit,8192);
 for(const row of r.rows){assert.equal(row.counts.entities,4*row.buildings-1);assert.deepEqual(row.modes.numeric.diagnostic,row.modes.reference.diagnostic);
  if(row.buildings<=1152)assert.equal(row.modes.reference.diagnostic,null);else{assert.equal(row.modes.reference.spent,22);assert.equal(row.modes.reference.diagnostic.code,'INVALID_INPUT');assert.equal(row.modes.reference.diagnostic.message,'Native world structure: entities length');assert.equal(row.archiveAdmission,undefined);}
 }
});

test('Royal Acceleration BatchC private browser derivative compiles both modes and preserves standalone identity',async()=>{
 const {accelerationBrowserHtml}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview();
 for(const numbers of [false,true]){const derived=await accelerationBrowserHtml(html,{numbers});new Script(derived.slice(derived.lastIndexOf('<script>')+8,derived.lastIndexOf('</script>')));assert(derived.includes('globalThis.__nwAccelerationHost=nwCreateEditorHost'));assert.equal(derived.includes('nwAccelerationClockActive'),numbers);}
 assert.equal(await buildNativePreview(),html);assert(!html.includes('__nwAccelerationHost'));await assert.rejects(()=>accelerationBrowserHtml('missing bundle',{numbers:true}));
});

test('Royal Acceleration BatchC browser probe is explicit current-head only and compiled private host retains exact native work',async()=>{
 const {accelerationBrowserRequested,accelerationBrowserHtml}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),sha='1'.repeat(40),event={after:sha,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{message:'Research [royal-acceleration-c]'}};
 assert(accelerationBrowserRequested(event,sha));assert(!accelerationBrowserRequested({...event,after:'2'.repeat(40)},sha));assert(!accelerationBrowserRequested({...event,ref:'refs/heads/main'},sha));assert(!accelerationBrowserRequested({...event,head_commit:{message:'ordinary Scout'}},sha));assert(!accelerationBrowserRequested(null,sha));
 const original=await buildNativePreview(),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const numbers of [false,true]){
  const html=await accelerationBrowserHtml(original,{numbers}),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>'));
  const anchor='\nglobalThis.__nwAccelerationHost=nwCreateEditorHost;\nnwMountPreview();\n})();';assert.equal(script.split(anchor).length,2);
  const create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext();let n=240000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();h.undo();h.redo();products.push({project:h.view().document.project,effects:r.effects,work,history:h.history()});
 }
 assert.deepEqual(products[1],products[0]);
});

test('Royal Acceleration BatchC browser harness compares both private engines locally and transfers no result snapshots (Node protocol witness)',async()=>{
 const {qualifyAccelerationBrowser}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm');
 const path=await mkdtemp(tmpdir()+'/mappo-acceleration-contract-'),dir=pathToFileURL(path+'/');let pages=0,closes=0,transfers=0;
 try{
  await writeFile(new URL('mappo-new-world.html',dir),await buildNativePreview());
  const adapter={async newPage(options){assert.equal(options.offline,true);pages++;return {on(){},async goto(url){const html=await readFile(new URL(url),'utf8');new Script(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))).runInThisContext();},async evaluate(run,args){assert.equal(typeof args.archive,'string');assert(!Object.hasOwn(args,'bytes'));transfers++;const result=run(args);assert(result.every(row=>Object.values(row.modes).every(mode=>!Object.hasOwn(mode,'product')&&!Object.hasOwn(mode,'project'))));return result;},async close(){closes++;}};}};
  const rows=await qualifyAccelerationBrowser(adapter,'chromium',dir,{samples:2,tiles:1});assert.equal(rows.length,4);assert(rows.every(r=>r.exactParity));assert.equal(pages,2);assert.equal(closes,pages);assert.equal(transfers,pages);
  const report=JSON.parse(await readFile(new URL('acceleration-browser-chromium.json',dir),'utf8'));assert.equal(report.rows.length,4);assert(report.scope.includes('scalar-only'));
 }finally{delete globalThis.__nwAccelerationQualified;delete globalThis.__nwAccelerationNumeric;await rm(path,{recursive:true,force:true});}
});

test('Royal Acceleration BatchD combined candidate preserves history floor,branch disposal,refusals,archives and subsequent editing',async()=>{
 const {qualifyAccelerationCombined}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await qualifyAccelerationCombined({tiles:1});assert(r.layouts[0].exactOutputArchiveHistoryParity);assert.equal(r.layouts[0].modes.combined.applies,43);assert.equal(r.layouts[0].modes.combined.replays,74);await assert.rejects(()=>qualifyAccelerationCombined({steps:41}));
});

test('Royal Acceleration BatchD combined scope restores after structure,polygon and full-law failures during Apply,Undo and Redo',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),runtime=await accelerationLawFactory({numbers:true,rectangles:true}),input=unitedCityFixture(1,{admission:'grid'});
 for(const stage of ['apply','undo','redo'])for(const kind of ['structure','polygon-check','full-law'])for(const fault of ['budget','exception']){
  let n=260000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);let r=h.previewReplication(input.requests.copy);
  if(stage!=='apply'){h.applyMove(r,r.effects.map(e=>e.id));if(stage==='redo')h.undo();}
  const base=h.view(),history=h.history();let hits=0;runtime.numberStats(true);
  const run=()=>stage==='apply'?h.applyMove(r,r.effects.map(e=>e.id)):h[stage]();
  assert.throws(()=>runtime.observe(run,{fault(k,m){if(k!==kind||hits)return;hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw Error('BatchD injected failure');}}),e=>runtime.diagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
  assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.equal(runtime.numberStats().active,false);
  if(stage==='apply'){const next=h.previewReplication(input.requests.copy);assert.deepEqual(next.effects.map(e=>e.id),r.effects.map(e=>e.id));r=next;}run();assert(stage==='apply'?h.attemptWork().apply.success:h.historyWork().success);
 }
});

test('Royal Acceleration BatchD browser protocol preserves three compiled outputs and reduced work without transferring snapshots (Node witness)',async()=>{
 const {qualifyAccelerationBrowser,accelerationBrowserRequested,accelerationBrowserHtml}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{mkdtemp,writeFile,readFile,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{pathToFileURL}=await import('node:url'),{Script}=await import('node:vm');
 const sha='1'.repeat(40),event={after:sha,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{message:'[royal-acceleration-d]'}};assert(accelerationBrowserRequested(event,sha,'d'));assert(!accelerationBrowserRequested(event,sha));assert(!accelerationBrowserRequested({...event,after:'2'.repeat(40)},sha,'d'));assert(!accelerationBrowserRequested(event,sha,'invalid'));
 const path=await mkdtemp(tmpdir()+'/mappo-acceleration-d-'),dir=pathToFileURL(path+'/');let transfers=0,closed=0;
 try{
  const html=await buildNativePreview();await writeFile(new URL('mappo-new-world.html',dir),html);await assert.rejects(()=>accelerationBrowserHtml(html,{rectangles:true}));
  const adapter={async newPage(options){assert(options.offline);return {on(){},async goto(url){const html=await readFile(new URL(url),'utf8');new Script(html.slice(html.indexOf('<script>')+8,html.lastIndexOf('</script>'))).runInThisContext();},async evaluate(run,args){transfers++;assert.equal(typeof args.archive,'string');assert.deepEqual(args.variants,['qualified','numeric','rectangle']);return run(args);},async close(){closed++;}};}};
  const rows=await qualifyAccelerationBrowser(adapter,'firefox',dir,{campaign:'d',samples:2,tiles:1});assert.equal(rows.length,4);assert.equal(transfers,2);assert.equal(closed,2);
  for(const row of rows){assert(row.rectangleOutputParity&&row.exactParity);assert.deepEqual(Object.keys(row.modes).sort(),['numeric','qualified','rectangle']);assert(row.modes.rectangle.work.apply.spent<row.modes.numeric.work.apply.spent);assert(Object.values(row.modes).every(m=>!Object.hasOwn(m,'project')&&!Object.hasOwn(m,'product')));}
  const report=JSON.parse(await readFile(new URL('acceleration-browser-firefox-d.json',dir),'utf8'));assert.equal(report.campaign,'d');assert.equal(report.rows.length,4);
 }finally{delete globalThis.__nwAccelerationQualified;delete globalThis.__nwAccelerationNumeric;delete globalThis.__nwAccelerationRectangle;await rm(path,{recursive:true,force:true});}
});

test('Royal Acceleration BatchD rectangle world law preserves holes,general shapes,rotation and invalid topology refusals',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),runtimes=[await accelerationLawFactory(),await accelerationLawFactory({numbers:true,rectangles:true})],input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const runtime of runtimes){const rows=[];
  for(const angle of [0,17,90,179,270,359])for(const variant of ['plain','hole','touching-hole','bowtie']){
   const p=structuredClone(input.document.project),b=p.world.entities.find(e=>e.kind==='building');p.world.entities=[b];p.world.relations=[];
   b.geometry.polygons=[{outer:[{x:0,y:0},{x:12,y:0},{x:12,y:12},{x:0,y:12}],holes:[]}];b.geometry.transform={...b.geometry.transform,rotation:(angle>180?angle-360:angle)*Math.PI/180};
   if(variant.includes('hole')){const x=variant==='touching-hole'?0:2;b.geometry.polygons[0].holes=[[{x,y:2},{x,y:4},{x:4,y:4},{x:4,y:2}]];}
   if(variant==='bowtie')b.geometry.polygons[0].outer=[{x:0,y:0},{x:12,y:12},{x:0,y:12},{x:12,y:0}];
   const before=JSON.stringify(p);let error;try{runtime.geometry(p,runtime.meter());}catch(e){error=e;}const d=error?runtime.diagnostic(error):null;assert.equal(JSON.stringify(p),before);assert.equal(runtime.numberStats().active,false);rows.push({angle,variant,diagnostic:d});
   if(variant==='plain'||variant==='hole')assert.equal(d,null);else assert.equal(d?.code,'GEOMETRIC_CONFLICT');
  }products.push(rows);
 }assert.deepEqual(products[1],products[0]);
});

test('Royal Acceleration numeric activation preserves uncached copy and access lifecycle outputs and every charged work unit',async()=>{
 const {qualifyNumericActivation}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await qualifyNumericActivation({tiles:1});assert.equal(r.layouts.length,1);assert(r.layouts[0].cases.every(c=>c.exactParity));await assert.rejects(()=>qualifyNumericActivation({tiles:256}));
});

test('Royal Two Thousand BatchA retains current gates,measures real edit cardinality and never credits blocked 2K interactions',async()=>{
 const {measureTwoThousandBatchA}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureTwoThousandBatchA({populations:[2048],columns:[4],interactions:false,historicalCapacity:true}),p=r.proposal,row=r.rows[0];
 assert.equal(p.status,'proposed-not-applied');assert.deepEqual(p.current,{entities:4608,relations:8192});assert.deepEqual(p.target,{entities:8191,relations:8448,buildings:2048});assert.deepEqual(p.minimumForOneCopy,{entities:8193,relations:8451});assert.deepEqual(p.recommended,{entities:9216,relations:10240});assert.deepEqual(p.freeSlots,{entities:1025,relations:1792});assert.deepEqual([p.deltas.copy.entities,p.deltas.copy.relations,p.deltas.split.entities,p.deltas.split.relations],[2,3,2,0]);
 assert.equal(row.stages.structure.diagnostic.message,'Native world structure: entities length');assert.equal(row.stages.structure.work.spent,22);assert.equal(row.stages.open.status,'refused');assert(row.openRefusalAtomic);assert(row.interactions.every(c=>c.status==='not-run'&&c.blockedBy==='open'));assert.equal(row.rawInput.admitted,false);assert.equal(r.limits.work,6000000);assert.equal(r.limits.review,2000000);assert.equal(r.limits.applyReplay,4000000);assert.equal(r.limits.historyBytes,16777216);assert.equal(r.limits.archive.bytes,20971520);
 await assert.rejects(()=>measureTwoThousandBatchA({populations:[4096]}));await assert.rejects(()=>measureTwoThousandBatchA({columns:[3]}));await assert.rejects(()=>measureTwoThousandBatchA({interactions:1}));
});

test('Royal Two Thousand approved headroom admits the complete2048-city and preserves budgets and accepted state during Review',async()=>{
 const {buildUnitedCityDocument,assertUnitedRoadNetwork}=await import('../scripts/development/royal-connected-fixture.mjs'),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=300000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));assert.deepEqual(assertUnitedRoadNetwork(h.view().document.project),input.counts);assert.equal(input.counts.buildings,2048);assert.equal(input.counts.entities,8191);assert.equal(input.counts.relations,8448);const accepted=h.view(),history=h.history();
 let review,error;try{review=h.previewReplication(input.requests.copy);}catch(e){error=e;assert.equal(nwGetDiagnostic(e)?.code,'RESOURCE_EXHAUSTED');}
 assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);assert.equal(h.attemptWork().review.limit,2000000);assert(h.attemptWork().review.spent<=2000000);if(review)h.cancelMove();else assert(error);assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);
});

test('Royal Two Thousand B writer batches syntax with exact bytes and unchanged token/depth/value/byte refusals',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),a=await accelerationLawFactory(),b=await accelerationLawFactory({batchedWriter:true});
 const valid=[null,true,false,42,'雪🌿\n"',[],{},[1,'two',{z:false,a:null}],Object.assign(Object.create(null),{z:3,a:2})];
 for(let i=0;i<120;i++)valid.push({z:Array.from({length:i%11},(_,j)=>({n:i+j,text:'東京🌿'.repeat(j)})),a:i/8});
 let savings=0;
 for(const value of valid){const am=a.meter(),bm=b.meter(),x=a.writer(value,am,null,true),y=b.writer(value,bm,null,true);assert.deepEqual(y,x);assert(bm.snapshot().spent<=am.snapshot().spent);savings+=am.snapshot().spent-bm.snapshot().spent;}
 assert(savings>0);
 let deep=null;for(let i=0;i<66;i++)deep=[deep];
 const sparse=Array(2),unsafe=JSON.parse('{"__proto__":0}'),invalid=[undefined,()=>{},1n,NaN,Infinity,-0,'\ud800','x'.repeat(4095),deep,sparse,unsafe,Array(1200001).fill(null),Array(4700).fill('字'.repeat(1500))];
 const codes=new Set();
 for(const value of invalid){const errors=[];for(const rt of [a,b])assert.throws(()=>rt.writer(value,rt.meter()),e=>{const d=rt.diagnostic(e);assert(d);errors.push({code:d.code,message:d.message});codes.add(d.code);return true;});assert.deepEqual(errors[1],errors[0]);}
 assert(codes.has('RESOURCE_EXHAUSTED'));assert(codes.has('INTERNAL_VERIFICATION_DEFECT'));
 for(const rt of [a,b]){const m=rt.meter();m.spend(5999999);assert.throws(()=>rt.writer({a:[1]},m),e=>rt.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');}
});

test('Royal Two Thousand B descriptor traversal preserves complete deep authentication including hostile children',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),a=await accelerationLawFactory(),b=await accelerationLawFactory({descriptorSeal:true});let getters=0;
 const shapes=[()=>Object.freeze({a:Object.freeze([1,'x',null,true])}),()=>Object.freeze({a:{b:1}}),()=>Object.freeze(Object.create({inherited:true})),()=>Object.freeze(Object.defineProperty({},'x',{get(){getters++;return 1;},enumerable:true})),()=>Object.freeze(Object.defineProperty({},'hidden',{value:1})),()=>Object.freeze({[Symbol('x')]:1}),()=>Object.freeze({a:undefined}),()=>Object.freeze({a:1n}),()=>Object.freeze({a:()=>{}}),()=>Object.freeze(Object.assign(Object.create(null),{x:1})),()=>{const v={};v.v=v;return Object.freeze(v);}];
 for(const shape of shapes)for(const freeze of [false,true]){const am=a.meter(),bm=b.meter();assert.equal(b.seal(shape(),bm,freeze),a.seal(shape(),am,freeze));assert(bm.snapshot().spent<=am.snapshot().spent);}
 assert.equal(getters,0);
 for(const rt of [a,b]){const m=rt.meter();m.spend(5999999);assert.throws(()=>rt.seal(Object.freeze({a:1}),m),e=>rt.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');}
});

test('Royal Two Thousand B detached lifecycle keeps exact projects effects archives and history',async()=>{
 const {measureTwoThousandBatchB,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs');const report=await measureTwoThousandBatchB({populations:[8],columns:[1],profiles:false});
 assert.equal(TWO_K_PREPARATION_OPTIONS.rectangles,undefined);assert.equal(report.options.rectangles,false);assert.equal(report.rows[0].cases.length,6);
 for(const c of report.rows[0].cases){assert(c.exactParity);assert.equal(c.candidate.status,'passed');assert(c.candidate.preparation.success);assert.equal(c.candidate.work.review.limit,2000000);assert.equal(c.candidate.work.apply.limit,4000000);assert(c.candidate.undoWork.success&&c.candidate.redoWork.success);assert(c.candidate.preparation.preparationFacts.estimatedBytes<=2097152);}
 await assert.rejects(()=>measureTwoThousandBatchB({populations:[4096]}));await assert.rejects(()=>measureTwoThousandBatchB({columns:[3]}));await assert.rejects(()=>measureTwoThousandBatchB({profiles:1}));
});

test('Royal Two Thousand B preparation scope closes after injected failure and retains exact control work when disabled',async()=>{
 const {accelerationLawFactory,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_PREPARATION_OPTIONS),input=unitedCityFixture(1,{admission:'grid'});let n=340000,preparationMeter=null;
 const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const before=h.view(),history=h.history();let hit=false;
 try{rt.observe(()=>h.previewCoordinated({...input.requests.move,dx:0,dy:1}),{fault(kind,m){if(kind==='preparation-scribe'&&!hit){hit=true;preparationMeter=m;throw Error('injected preparation fault');}}});}catch(e){assert.match(e.message,/injected preparation fault/);}
 assert(hit);assert.equal(rt.frozenActive(preparationMeter),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);h.cancelMove();
 const control=await accelerationLawFactory({numbers:true}),products=[];
 for(const runtime of [{create:nwCreateEditorHost},control]){let k=350000;const host=runtime.create({entropy:()=>String(++k).padStart(32,'0')});host.open(input.bytes);const review=host.previewCoordinated({...input.requests.move,dx:0,dy:1});host.applyMove(review,review.effects.map(e=>e.id));products.push({project:host.view().document.project,work:host.attemptWork(),preparation:{...host.preparationWork(),ms:0}});}
 assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand B private compiled graph preserves exact small-city behavior and qualified artifact',async()=>{
 const {accelerationLawFactory,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...TWO_K_PREPARATION_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();';
 assert.equal(script.split(anchor).length,2);const create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const factory of [rt.create,create]){let n=360000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));h.undo();h.redo();products.push({project:h.view().document.project,work:h.attemptWork(),history:h.history()});}
 assert.deepEqual(products[1],products[0]);assert.equal(await buildNativePreview(),html);
});

test('Royal Two Thousand B 1536 direct Apply fits unchanged budgets and fresh independent admission confirms result',async()=>{
 const {accelerationLawFactory,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_PREPARATION_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(192,{columns:4,capacityAudit:true});let n=370000;
 const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});assert.equal(h.view(),before);const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert(h.preparationWork().success);
 const independentlyRead=oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(after.document)),oracle.meter(),'grid');assert.deepEqual(independentlyRead.document.project,after.document.project);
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

test('Royal Two Thousand B06 local copy independently checks every added collision and service against full law',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_B06_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=unitedCityFixture(1,{admission:'grid'});let n=390000;
 const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const base=h.view().document.project,district=rt.createDistrict(base),chosen=oracle.chooseReplica(base,input.requests.copy),good=chosen.proposal.project,ne=base.world.entities.length,nr=base.world.relations.length;
 assert(district.validate(good));oracle.validateAdmission(good);
 const variant=mutate=>{const p={...good,world:{...good.world,entities:[...base.world.entities,...structuredClone(good.world.entities.slice(ne))],relations:[...base.world.relations,...structuredClone(good.world.relations.slice(nr))]}};mutate(p.world.entities.slice(ne),p.world.relations.slice(nr),p);return p;};
 const source=base.world.entities.find(e=>e.id===input.requests.move.targetId),sourceBinding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===source.id),sourcePath=base.world.entities.find(e=>e.id===sourceBinding.targetId),sourceConnection=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===sourcePath.id);
 const cases=[
  ['source-overlap',(es,rs)=>{es[0].geometry=structuredClone(source.geometry);es[1].geometry=structuredClone(sourcePath.geometry);rs.find(r=>r.kind==='connection').payload=structuredClone(sourceConnection.payload);}],
  ['road-overlap',es=>{es[0].geometry.transform.y=1;}],
  ['source-touch',es=>{es[0].geometry.transform.x=16;}],
  ['wide-new-path',es=>{es[1].payload.width=1000000;}],
  ['self-crossing',es=>{es[0].geometry.polygons[0].outer=[{x:0,y:0},{x:6,y:8},{x:0,y:8},{x:6,y:0}];}],
  ['hole-outside',es=>{es[0].geometry.polygons[0].holes=[[{x:20,y:20},{x:20,y:21},{x:21,y:21},{x:21,y:20}]];}],
  ['collapsed-edge',es=>{es[0].geometry.polygons[0].outer[1]={x:.001,y:0};}],
  ['unrelated-building-route',es=>{es[1].geometry.points=[{x:24,y:8,z:0},{x:24,y:6,z:0},{x:36,y:6,z:0},{x:36,y:12,z:0},{x:45,y:12,z:0},{x:45,y:4,z:0},{x:24,y:4,z:0},{x:24,y:3,z:0}];}],
  ['reverse-source-path',(es,rs)=>{es[0].geometry.transform={...es[0].geometry.transform,x:10,y:4};es[0].geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:2},{x:0,y:2}],holes:[]}];es[1].geometry.points=[{x:13,y:4,z:0},{x:13,y:3,z:0}];rs.find(r=>r.kind==='connection').payload=structuredClone(sourceConnection.payload);}],
  ['provider-locator-kind',(_es,rs)=>{rs.find(r=>r.kind==='access-binding').payload.providerPort={kind:'roadStation',distance:0,side:'left'};}],
  ['connection-locator-kind',(_es,rs)=>{rs.find(r=>r.kind==='connection').payload.sourcePort={kind:'port',key:'entry'};}],
  ['closed-new-path',es=>{es[1].payload.rights='closed';}],
  ['missing-entrance',es=>{es[0].payload.ports=[];}],
  ['invalid-owner',(_es,rs)=>{rs.find(r=>r.kind==='admin-owner').targetId=source.id;}],
  ['unallocated-id',es=>{es[0].id='e:'+'f'.repeat(32)+':1';}]
 ];let reverse=false;
 for(const [name,mutate]of cases){const p=variant(mutate);let full=null,local=null,result;try{oracle.validateAdmission(p);}catch(e){full=oracle.diagnostic(e);assert(full,name+' unexpected full-law defect');}assert(full,name+' must be an invalid world');try{result=district.validate(p);}catch(e){local=rt.diagnostic(e);assert(local,name+' unexpected local-law defect');}assert(result===null||local,name+' local proof accepted invalid world');if(local)assert.equal(local.code,full.code,name);if(name==='reverse-source-path'){assert.equal(full.code,'RELATIONSHIP_CONFLICT');assert(local&&/obstructed by building/.test(local.message));reverse=true;}}
 assert(reverse);assert(district.validate(good),'failed proofs poisoned immutable baseline');
 let getters=0;const getter=variant(es=>Object.defineProperty(es[0],'payload',{enumerable:true,get(){getters++;return {};}}));assert.throws(()=>district.validate(getter),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(getters,0);
 const different=oracle.chooseReplica(base,{...input.requests.copy,dy:1}).proposal;assert(district.validate(different.project));assert.throws(()=>oracle.verifyReplica(base,different.project,input.requests.copy,chosen.plan,different.effects),e=>oracle.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 const changed=variant((_es,_rs,p)=>{p.world.entities[0]={...p.world.entities[0]};});assert.equal(district.validate(changed),null);
});

test('Royal Two Thousand B06 general copies retain full fallback and exact outputs while replay gets fresh facts',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_B06_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),second=input.document.project.world.entities.find(e=>e.kind==='building'&&e.id!==input.requests.move.targetId),products=[];
 for(const runtime of [{create:nwCreateEditorHost},rt]){let n=400000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const r=h.previewReplication({...input.requests.copy,targetIds:[input.requests.move.targetId,second.id]});h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);assert(h.historyWork().success&&h.historyWork().limit===4000000);products.push({project:after,effects:r.effects,bytes:h.save(),history:h.history()});}
 assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand B06 2048 copy Review matches fresh full reference and 1536 direct replay completes unchanged limits',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_B06_OPTIONS),oracle=await accelerationLawFactory({numbers:true});
 for(const buildings of [1536,2048]){const input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true});let n=410000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),history=h.history();
  if(buildings===2048){const r=h.previewReplication(input.requests.copy);assert(h.attemptWork().review.success);assert.equal(h.attemptWork().review.limit,2000000);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);const fresh=oracle.chooseReplica(before.document.project,input.requests.copy);assert.deepEqual(r.effects,fresh.proposal.effects);assert.deepEqual(r.plan,oracle.render(fresh.proposal.project));h.cancelMove();}
  else{const r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});const after=h.applyMove(r,r.effects.map(e=>e.id));assert(h.attemptWork().apply.success);assert.deepEqual(h.undo().document.project,before.document.project);assert(h.historyWork().success);assert.equal(h.historyWork().limit,4000000);assert.deepEqual(h.redo().document.project,after.document.project);assert(h.historyWork().success);oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(h.view().document)),oracle.meter(),'grid');}
 }
});

test('Royal Two Thousand B06 private compiled copy preserves holes and oblique shapes without rectangle activation',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...TWO_K_B06_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();',create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=unitedCityFixture(1,{admission:'grid'}),doc=structuredClone(input.document),source=doc.project.world.entities.find(e=>e.id===input.requests.move.targetId),products=[];
 source.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:8},{x:0,y:9}],holes:[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]]}];assert.equal(rt.options.rectangles,false);
 for(const factory of [nwCreateEditorHost,rt.create,create]){let n=420000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(doc)));const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);products.push({project:after,effects:r.effects,bytes:h.save(),history:h.history()});}
 assert.deepEqual(products[1],products[0]);assert.deepEqual(products[2],products[0]);assert.equal(await buildNativePreview(),html);
});

test('Royal Two Thousand B06 fresh replay facts do not survive a failed replay or grant authority',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_B06_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const inject of [false,true]){let n=430000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));const before=h.view(),history=h.history();if(inject){let calls=0;assert.throws(()=>rt.observe(()=>h.undo(),{fault(kind){if(kind==='full-law'&&++calls===2)throw Error('injected fresh replay failure');}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(calls,2);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.equal(h.historyWork().success,false);}
  h.undo();const undo=h.historyWork();assert(undo.success);assert(undo.scopes.filter(p=>['stored-expected','stored-target'].includes(p.kind)).every(p=>p.success));assert.equal(undo.proofReuse.fresh,2);h.redo();products.push({project:h.view().document.project,undo,redo:h.historyWork(),history:h.history()});}
 assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand snapshots generic adjacent-edge law matches original rings without rectangle activation',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),a=await accelerationLawFactory({numbers:true}),b=await accelerationLawFactory({numbers:true,adjacentSegments:true});assert.equal(b.options.rectangles,false);const rings=[];
 for(let n=3;n<=12;n++)for(const phase of [0,.31])for(const size of [.125,1,10]){const ring=Array.from({length:n},(_,i)=>{const angle=phase+i*2*Math.PI/n,r=size*(i%2?.65:1);return {x:13+r*Math.cos(angle),y:-7+r*Math.sin(angle)};});for(const shift of [0,1,n-1]){const q=ring.slice(shift).concat(ring.slice(0,shift));rings.push(q,[...q].reverse());}}
 const special=[[{x:0,y:0},{x:1,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],[{x:0,y:0},{x:2,y:0},{x:1,y:0},{x:2,y:2},{x:0,y:2}],[{x:0,y:0},{x:2,y:2},{x:0,y:2},{x:2,y:0}],[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:0}],[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:2,y:2},{x:0,y:2}],[{x:0,y:0},{x:1,y:1e-14},{x:2,y:0},{x:2,y:2},{x:0,y:2}]];
 for(const ring of special)for(let k=0;k<ring.length;k++){const q=ring.slice(k).concat(ring.slice(0,k));rings.push(q,[...q].reverse());}let passed=0,refused=0,saved=0;
 for(const ring of rings)for(const sign of [1,-1]){const results=[];for(const rt of [a,b]){const m=rt.meter();let d=null;try{rt.withNumbers('adjacent',()=>rt.ring(ring,sign,m));}catch(e){d=rt.diagnostic(e);assert(d);}results.push({d:d?{code:d.code,message:d.message}:null,work:m.snapshot().spent});}assert.deepEqual(results[1].d,results[0].d);if(results[0].d)refused++;else{passed++;assert(results[1].work<=results[0].work);saved+=results[0].work-results[1].work;}}
 assert(passed>300&&refused>300&&saved>0);
});

test('Royal Two Thousand snapshots structural evidence is complete immutable exact-identity and invocation-scoped',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),p=structuredClone(input.document.project),m=rt.meter(2000000),close=rt.owned.begin(m);assert.throws(()=>rt.owned.begin(m),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.throws(()=>rt.owned.begin({spend(){},snapshot(){return {spent:0,remaining:2000000};}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 assert.equal(rt.owned.known(p,m),false);rt.structure(p,m);assert(rt.owned.known(p,m));const spent=m.snapshot().spent;rt.structure(p,m);assert.equal(m.snapshot().spent-spent,1);assert.throws(()=>{p.world.entities[0].id='bad';},TypeError);assert.throws(()=>Object.defineProperty(p.world,'name',{get(){return 'forged';}}),TypeError);
 const clone=structuredClone(p);assert.equal(rt.owned.known(clone,m),false);const child=rt.owned.lease(m,50000);const before=m.snapshot().spent;rt.structure(p,child);assert.equal(m.snapshot().spent-before,1);assert.equal(child.snapshot().spent,1);assert.throws(()=>child.spend(50000),e=>rt.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.throws(()=>rt.owned.lease(m,1400001),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 const allocation=Object.freeze({version:1,namespaces:Object.freeze(p.world.allocation.namespaces.map(row=>Object.freeze({...row,highWater:row.highWater+1})))}),derived=rt.owned.retain(p,allocation,m);assert(derived&&rt.owned.known(derived,m));assert.equal(derived.world.entities,p.world.entities);const extended=Object.freeze({version:1,namespaces:Object.freeze([...allocation.namespaces,Object.freeze({namespace:'e'.repeat(32),highWater:0})])}),extra=rt.owned.retain(p,extended,m);assert(extra&&rt.owned.known(extra,m));rt.structure(extra,rt.meter());const rollback=Object.freeze({version:1,namespaces:Object.freeze(allocation.namespaces.map(row=>Object.freeze({...row,highWater:0})))});assert.throws(()=>rt.owned.retain(p,rollback,m),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 close();assert.equal(rt.owned.active(m),false);assert.equal(rt.owned.active(child),false);assert.equal(rt.owned.known(p,m),false);assert.equal(rt.owned.retain(p,allocation,m),null);const fresh=rt.meter(),end=rt.owned.begin(fresh);assert.equal(rt.owned.known(p,fresh),false);rt.structure(p,fresh);assert(fresh.snapshot().spent>100);end();
 const bad=structuredClone(input.document.project);bad.world.entities.find(e=>e.kind==='building').geometry.polygons[0].outer=[{x:0,y:0},{x:6,y:8},{x:0,y:8},{x:6,y:0}];const bm=rt.meter(),bc=rt.owned.begin(bm);rt.structure(bad,bm);assert(rt.owned.known(bad,bm));assert.throws(()=>rt.validateAdmission(bad,bm),e=>rt.diagnostic(e)?.code==='GEOMETRIC_CONFLICT');bc();
 let reads=0;const malformed=structuredClone(input.document.project);Object.defineProperty(malformed.world.entities.find(e=>e.kind==='building').payload,'ports',{enumerable:true,get(){reads++;return [];}});const em=rt.meter(),ec=rt.owned.begin(em);assert.throws(()=>rt.structure(malformed,em),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(rt.owned.known(malformed,em),false);assert.equal(rt.owned.seal(malformed,em),false);assert.equal(reads,0);ec();
 for(const mutate of [p=>{Object.setPrototypeOf(p.world.entities[0].payload,{forged:true});},p=>{p.world[Symbol('extra')]=1;},p=>{Object.defineProperty(p.world,'hidden',{value:1});},p=>{delete p.world.entities[0];}]){const p=structuredClone(input.document.project);mutate(p);const m=rt.meter(),close=rt.owned.begin(m);assert.throws(()=>rt.structure(p,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(rt.owned.known(p,m),false);close();}
});

test('Royal Two Thousand snapshots geometry facts never reuse changed shape payload locator or radius',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=unitedCityFixture(1,{admission:'grid'});let n=440000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const base=h.view().document.project,cache=rt.createFacts(),m=rt.attachFacts(rt.meter(),cache);cache.registerWorld(base,m);rt.validateAdmission(base,m);rt.validateAdmission(base,m);const source=base.world.entities.find(e=>e.id===input.requests.move.targetId),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===source.id),path=base.world.entities.find(e=>e.id===binding.targetId);
 const freeze=v=>{if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
 for(const mutate of [p=>{p.world.entities=p.world.entities.map(e=>e.id===path.id?{...e,payload:{...e.payload,width:7}}:e);},p=>{p.world.entities=p.world.entities.map(e=>e.id===source.id?{...e,geometry:{...e.geometry,polygons:e.geometry.polygons.map(poly=>({...poly,outer:poly.outer.map((v,i)=>i===1?{x:.001,y:0}:v)}))}}:e);},p=>{p.world.entities=p.world.entities.map(e=>e.id===source.id?{...e,payload:{...e.payload,ports:e.payload.ports.map(port=>({...port,point:{...port.point,x:1}}))}}:e);},p=>{p.world.relations=p.world.relations.map(r=>r.id===binding.id?{...r,payload:{...r.payload,entrance:{...r.payload.entrance,key:'missing'}}}:r);},p=>{p.world.entities=p.world.entities.map(e=>e.id===source.id?{...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:100000}}}:e);}]){const p={...base,world:{...base.world,entities:base.world.entities,relations:base.world.relations}};mutate(p);freeze(p);const errors=[];for(const [runtime,facts]of [[oracle,null],[rt,cache]]){const q=facts?rt.attachFacts(rt.meter(),facts):oracle.meter();if(facts)facts.registerWorld(p,q);assert.throws(()=>runtime.validateAdmission(p,q),e=>{const d=runtime.diagnostic(e);assert(d);errors.push(d.code);return true;});}assert.equal(errors[1],errors[0]);}
 rt.validateAdmission(base,rt.attachFacts(rt.meter(),cache));const stats=cache.stats();assert(stats.entries<=8192&&stats.estimatedBytes<=2097152&&stats.hits>0);const shallow={...source,payload:Object.freeze({...source.payload,ports:[...source.payload.ports]})};assert.throws(()=>cache.registerWorld({world:{entities:[shallow]}},rt.meter()),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
});

test('Royal Two Thousand snapshots complete small lifecycle and compiled holes preserve qualified outputs',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...TWO_K_SNAPSHOT_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();',create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=unitedCityFixture(1,{admission:'grid'});assert.equal(rt.options.rectangles,false);
 for(const kind of ['copy','access','direct']){const products=[];for(const factory of [nwCreateEditorHost,rt.create,create]){let n=450000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const before=h.view(),r=kind==='copy'?h.previewReplication(input.requests.copy):h.previewCoordinated({...input.requests.move,...(kind==='direct'?{dx:0,dy:1}:{})});assert.equal(h.view(),before);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);products.push({project:after,effects:r.effects,bytes:h.save(),history:h.history()});}assert.deepEqual(products[1],products[0]);assert.deepEqual(products[2],products[0]);}
 const doc=structuredClone(input.document),building=doc.project.world.entities.find(e=>e.id===input.requests.move.targetId);building.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:8},{x:0,y:9}],holes:[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]]}];const products=[];for(const factory of [nwCreateEditorHost,create]){let n=460000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(doc)));const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));h.undo();h.redo();products.push(h.save());}assert.deepEqual(products[1],products[0]);assert.equal(await buildNativePreview(),html);
});

test('Royal Two Thousand snapshots failed Review Apply and replay discard structural scopes and preserve exact retry',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),input=unitedCityFixture(1,{admission:'grid'});const products=[];
 for(const inject of [false,true]){let n=470000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const preview=()=>h.previewCoordinated({...input.requests.move,dx:0,dy:1}),refuse=run=>{const before=h.view(),history=h.history();let hit=false,captured=null;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='structure'&&rt.owned.active(m)&&!hit){hit=true;captured=m;throw Error('injected owned traversal failure');}}}));assert(hit);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)refuse(preview);let r=preview();if(inject){refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const apply=h.attemptWork().apply;if(inject)refuse(()=>h.undo());h.undo();const undo=h.historyWork();h.redo();products.push({project:h.view().document.project,apply,undo,redo:h.historyWork(),history:h.history()});}assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand snapshots actual2KApply matches fresh full law for copy direct and repaired access',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});
 for(const kind of ['copy','direct','access']){let n=480000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),r=kind==='copy'?h.previewReplication(input.requests.copy):h.previewCoordinated({...input.requests.move,...(kind==='direct'?{dx:0,dy:1}:{})});assert.equal(h.view(),before);const after=h.applyMove(r,r.effects.map(e=>e.id));assert(h.attemptWork().review.success&&h.attemptWork().apply.success);assert.equal(h.attemptWork().review.limit,2000000);assert.equal(h.attemptWork().apply.limit,4000000);const independent=oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(after.document)),oracle.meter(),'grid');assert.deepEqual(independent.document.project,after.document.project);h.undo();assert(h.historyWork().success);if(kind!=='copy'){assert.deepEqual(h.redo().document.project,after.document.project);assert(h.historyWork().success);}else{const current=h.view(),history=h.history();try{h.redo();assert(h.historyWork().success);}catch(e){assert.equal(rt.diagnostic(e)?.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),current);assert.deepEqual(h.history(),history);}}}
});

test('Royal Two Thousand snapshots consent stale review authority and history branches remain exact',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const runtime of [{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},rt]){let n=490000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const refuse=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>runtime.diagnostic(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};let r=h.previewReplication(input.requests.copy);refuse(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');h.cancelMove();refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));h.undo();r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().redo,0);refuse(()=>h.open(new Uint8Array([123])),'INVALID_INPUT');const saved=h.save();h.open(saved);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);products.push({bytes:h.save(),project:h.view().document.project,history:h.history()});}
 assert.deepEqual(products[1],products[0]);
 for(const aspect of ['existence','pose']){const codes=[];for(const runtime of [{create:nwCreateEditorHost,diagnostic:nwGetDiagnostic},rt]){const doc=structuredClone(input.document);doc.project.world.policies.locks=[{targetId:input.requests.move.targetId,aspect}];let n=500000;const h=runtime.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(doc)));const before=h.view(),history=h.history();assert.throws(()=>aspect==='existence'?h.previewReplication(input.requests.copy):h.previewCoordinated({...input.requests.move,dx:0,dy:1}),e=>{const d=runtime.diagnostic(e);assert(d&&['AUTHORITY_RESTRICTION','NO_VERIFIED_CANDIDATE'].includes(d.code));codes.push(d.code);return true;});assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}assert.equal(codes[1],codes[0]);}
});

test('Royal Two Thousand copy Redo structural aliases require every closed boundary and exact immutable child',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=unitedCityFixture(1,{admission:'grid'}),p=structuredClone(input.document.project),m=rt.meter(),close=rt.owned.begin(m);rt.structure(p,m);const alias={...p,world:{...p.world}},start=m.snapshot().spent;assert.deepEqual(rt.structure(alias,m).entityCount,oracle.structure(alias).entityCount);assert(m.snapshot().spent-start<100);assert(rt.owned.known(alias,m));assert(Object.isFrozen(alias)&&Object.isFrozen(alias.world));
 const different={...p,world:{...p.world,name:'Different valid metadata'}},before=m.snapshot().spent;rt.structure(different,m);assert(m.snapshot().spent-before>100,'changed metadata must run full structure');
 for(const mutate of [q=>{q.extra=1;},q=>{q.world[Symbol('hidden')]=1;},q=>{Object.defineProperty(q.world,'hidden',{value:1});},q=>{Object.setPrototypeOf(q.world,{forged:true});},q=>{q.schemaVersion=11;}]){const q={...p,world:{...p.world}};mutate(q);assert.throws(()=>rt.structure(q,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(rt.owned.known(q,m),false);}
 let getters=0;const accessor={...p};Object.defineProperty(accessor,'world',{enumerable:true,get(){getters++;return p.world;}});assert.throws(()=>rt.structure(accessor,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(getters,0);
 const changed={...p,world:{...p.world,entities:p.world.entities.map((e,i)=>i===0?{...e,id:'invalid'}:e)}};assert.throws(()=>rt.structure(changed,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(rt.owned.known(changed,m),false);close();const fresh=rt.meter(),end=rt.owned.begin(fresh);assert.equal(rt.owned.known(alias,fresh),false);rt.structure(alias,fresh);assert(fresh.snapshot().spent>100);end();
});

test('Royal Two Thousand copy Redo prepared fragments preserve exact canonical bytes and retained storage',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),a=await accelerationLawFactory({numbers:true}),b=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=unitedCityFixture(1,{admission:'grid'});let n=520000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const base=h.view().document.project,sa=a.createScribe(base),sb=b.createScribe(base);assert.equal(sb.retainedBytes,sa.retainedBytes);assert.equal(sb.records,sa.records);
 const height={...base,world:{...base.world,entities:base.world.entities.map(e=>e.id===input.requests.move.targetId?{...e,payload:{...e.payload,height:e.payload.height+1}}:e)}},variants=[base,height,{...base,world:{...base.world,entities:[...base.world.entities].reverse(),relations:[...base.world.relations].reverse()}},structuredClone(base)];
 for(const project of variants){const expected=a.canonicalAdmission(project),q=b.meter(),stats={calls:0,reused:0,bytes:0},actual=b.withScribe(q,sb,stats,()=>b.canonicalAdmission(project,q));assert.deepEqual(actual,expected);assert.equal(stats.bytes,actual.length);assert.equal(stats.calls,1);if(project===variants.at(-1))assert.equal(stats.reused,0,'same IDs with different objects must retain full serialization fallback');}
 const invalid={...height,world:{...height.world,entities:height.world.entities.map(e=>e.id===input.requests.move.targetId?{...e,payload:{...e.payload,height:-0}}:e)}};const q=b.meter();assert.throws(()=>b.withScribe(q,sb,{calls:0,reused:0,bytes:0},()=>b.canonicalAdmission(invalid,q)),e=>b.diagnostic(e)?.code==='INVALID_INPUT');const retryMeter=b.meter(),retryStats={calls:0,reused:0,bytes:0};assert.deepEqual(b.withScribe(retryMeter,sb,retryStats,()=>b.canonicalAdmission(base,retryMeter)),a.canonicalAdmission(base));assert.equal(retryStats.calls,1);assert.ok(retryStats.reused>0);
});

test('Royal Two Thousand copy Redo compiled candidate retains qualified archives and immutable storage',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...TWO_K_REDO_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();',create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=unitedCityFixture(1,{admission:'grid'}),doc=structuredClone(input.document),building=doc.project.world.entities.find(e=>e.id===input.requests.move.targetId);doc.project.world.name='秋🌿 René';building.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:8},{x:0,y:9}],holes:[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]]}];const products=[];
 for(const factory of [nwCreateEditorHost,rt.create,create]){let n=530000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(doc)));let r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));const copy=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,copy);h.undo();r=h.previewCoordinated({...input.requests.move,dx:0,dy:1});h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().redo,0);const bytes=h.save();h.open(bytes);assert.equal(h.history().undo,0);products.push({bytes,project:h.view().document.project,history:h.history()});}assert.deepEqual(products[1],products[0]);assert.deepEqual(products[2],products[0]);assert.equal(await buildNativePreview(),html);assert.equal(rt.options.rectangles,false);
});

test('Royal Two Thousand copy Redo canonical failures discard prepared data and leave exact retry work',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=unitedCityFixture(1,{admission:'grid'}),products=[];
 for(const inject of [false,true]){let n=540000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const refuse=run=>{const before=h.view(),history=h.history();let calls=0,captured=null;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='canonical'&&++calls===2){captured=m;throw Error('injected second canonical failure');}}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(calls,2);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};let r=h.previewReplication(input.requests.copy);if(inject){refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=h.previewReplication(input.requests.copy);}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();if(inject)refuse(()=>h.undo());h.undo();const undo=h.historyWork();if(inject)refuse(()=>h.redo());h.redo();products.push({project:h.view().document.project,apply:work.apply,undo,redo:h.historyWork(),history:h.history()});}assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand copy Redo 2048-copy lifecycle has headroom and matches full canonical and admission oracles',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=550000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const base=h.view().document.project,r=h.previewReplication(input.requests.copy),accepted=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.apply.limit,4000000);assert(work.apply.remaining>150000);const scribe=rt.createScribe(base),q=rt.meter(),stats={calls:0,reused:0,bytes:0},bytes=rt.withScribe(q,scribe,stats,()=>rt.canonicalAdmission(accepted.document.project,q));assert.deepEqual(bytes,oracle.canonicalAdmission(accepted.document.project));
 const undone=h.undo().document.project;assert(h.historyWork().success);assert.equal(h.historyWork().limit,4000000);assert.deepEqual(undone,{...base,world:{...base.world,allocation:accepted.document.project.world.allocation}});const redone=h.redo().document.project;assert(h.historyWork().success);assert.equal(h.historyWork().limit,4000000);assert.deepEqual(redone,accepted.document.project);assert.deepEqual(oracle.decodeAdmission(new TextEncoder().encode(JSON.stringify(h.view().document)),oracle.meter(),'grid').document.project,redone);
});

test('Royal Two Thousand broader legal operation fixtures match qualified control at32buildings',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input);assert.equal(cases.length,30);
 for(const spec of cases){const before=runTwoThousandOperation(nwCreateEditorHost,input,spec),after=runTwoThousandOperation(rt.create,input,spec);assert.equal(before.status,'passed',spec.id);assert.equal(after.status,'passed',spec.id);assert.deepEqual(after.product,before.product,spec.id);assert.deepEqual(after.effects,before.effects,spec.id);assert.deepEqual(after.archive,before.archive,spec.id);}
});

test('Royal Two Thousand broader2048operations retain complete proof or exact atomic budget refusal',async()=>{
 const {measureTwoThousandOperations}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureTwoThousandOperations();assert.equal(r.counts.buildings,2048);assert.equal(r.rows.length,30);assert.equal(r.options.rectangles,false);assert.equal(r.limits.entities,9216);assert.equal(r.limits.relations,10240);
 for(const row of r.rows){if(row.status==='passed'){assert.equal(row.independent.status,'passed',row.id);assert(row.independent.spent<=6000000);assert.equal(row.work.review.limit,2000000);assert.equal(row.work.apply.limit,4000000);assert(row.undoWork.success&&row.redoWork.success);}else{assert.equal(row.status,'refused');assert.equal(row.diagnostic.code,'RESOURCE_EXHAUSTED',row.id);assert.equal(row.atomic,true);assert.equal(row.history.undo,0);assert.equal(row.history.redo,0);}}
 for(const id of ['direct-near','direct-middle','direct-far','copy-functional','access-repair','group-copy-parcels-2','group-copy-parcels-8','group-copy-parcels-32'])assert.equal(r.rows.find(x=>x.id===id).status,'passed',id);
});

test('Royal Two Thousand broader mixed history obeys eviction and exact retained replay at32and2048',async()=>{
 const {measureTwoThousandHistory}=await import('../scripts/development/royal-memory-baseline.mjs');for(const buildings of [32,2048]){const r=await measureTwoThousandHistory({buildings}),h=r.result;assert.equal(h.status,'passed');assert.equal(h.edits.length,6);assert(h.retained>=1&&h.retained<=6);assert.equal(h.evicted,6-h.retained);assert.equal(h.replays.length,2*h.retained);for(const x of h.edits){assert.equal(x.history.limit,32);assert.equal(x.history.byteLimit,16777216);assert(x.history.bytes<=16777216);}for(const k of ['branch','cancel','consent','stale','invalidImport','reopened','followup'])assert.equal(h[k],true);assert.equal(r.locked[0].code,'AUTHORITY_RESTRICTION');assert(r.locked.every(x=>x.atomic));}
});

test('Royal Two Thousand broader private mounted graph and independent original oracle compile unchanged',async()=>{
 const {twoThousandMountedHtml,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),original=await buildNativePreview(),html=await twoThousandMountedHtml(original),input=buildUnitedCityDocument(4,{columns:4}),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);assert.equal(scripts.length,2);
 try{for(const script of scripts)new Script(script.replace('\nnwMountPreview();\n})();','\n})();')).runInThisContext();const f=globalThis.__nwTwoKResearch;assert.equal(typeof f.create,'function');for(const id of ['copy-functional','rotate-parcel-15','split-connector']){const row=f.operation(f.create,input,twoThousandOperationCases(input).find(x=>x.id===id));assert.equal(row.status,'passed');const oracle=globalThis.__nwTwoKOriginalDecode(new TextEncoder().encode(JSON.stringify({...input.document,project:row.product})));assert.deepEqual(oracle.project,row.product);assert.equal(oracle.work.limit,6000000);}assert.equal(f.history(f.create,input).status,'passed');}finally{delete globalThis.__nwTwoKResearch;delete globalThis.__nwTwoKOriginalDecode;}
 assert.equal(await buildNativePreview(),original);assert(!original.includes('__nwTwoK'));
});

test('Royal Two Thousand broader browser marker and receipt reject stale partial or wrong-budget evidence',async()=>{
 const {twoThousandBrowserRequested,verifyTwoThousandBrowserReceipt}=await import('../scripts/development/royal-memory-baseline.mjs'),sha='a'.repeat(40),event={after:sha,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{message:'[native-foundation] [royal-two-thousand-browser]'}};assert(twoThousandBrowserRequested(event,sha));for(const [e,h]of [[null,sha],[event,'b'.repeat(40)],[{...event,ref:'refs/heads/main'},sha],[{...event,head_commit:{message:'ordinary Scout'}},sha],[event,undefined]])assert.equal(twoThousandBrowserRequested(e,h),false);
 const work={review:{success:true,limit:2000000,spent:1000},apply:{success:true,limit:4000000,spent:2000}},replay={success:true,limit:4000000,spent:1000},r={version:1,engine:'firefox',buildings:2048,columns:4,offline:true,errors:[],network:[],artifactSha256:'a'.repeat(64),candidateSha256:'b'.repeat(64),inputSha256:'c'.repeat(64),counts:{buildings:2048,entities:8191,relations:8448},qualifiedControl:{buildings:2048,entities:8191,relations:8448},candidateAdmission:{buildings:2048,entities:8191,relations:8448,colors:8},viewports:[1600,2560].map(width=>({width,height:900,pointerSelection:true,pan:true,zoom:true,keyboardIntent:true,exactReplay:true,work})),workflows:['direct','access','copy'].map(kind=>({kind,status:'passed',cancel:true,consent:true,reopened:true,independent:{status:'passed',work:{limit:6000000,spent:1000}},archiveBytes:10000,work,undoWork:replay,redoWork:replay}))};Object.assign(r,{source:sha,runId:'1',attempt:'1'});const identity=Object.fromEntries(['source','runId','attempt','engine','artifactSha256','candidateSha256','inputSha256'].map(k=>[k,r[k]]));assert(verifyTwoThousandBrowserReceipt(r,identity));assert.throws(()=>verifyTwoThousandBrowserReceipt(r,{...identity,source:'b'.repeat(40)}));
 for(const mutate of [x=>x.buildings=1024,x=>x.viewports.pop(),x=>x.workflows.pop(),x=>x.network.push('https://example.com'),x=>x.workflows[2].redoWork.success=false,x=>x.workflows[0].work.apply.limit=4000001,x=>x.workflows[1].independent.status='refused',x=>x.viewports[0].pointerSelection=false]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyTwoThousandBrowserReceipt(bad,identity),/Incomplete2Kbrowser/);}
});

test('Royal Two Thousand broader2048injected canonical failures remain atomic and exact on retry',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(TWO_K_REDO_OPTIONS),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),products=[];
 for(const inject of [false,true]){let n=630000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h.previewReplication(input.requests.copy),fault=run=>{const before=h.view(),history=h.history();let meter=null;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='canonical'&&!meter){meter=m;throw Error('injected2Kcanonicalfailure');}}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert(meter);assert.equal(rt.owned.active(meter),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const apply=h.attemptWork().apply;if(inject)fault(()=>h.undo());h.undo();const undo=h.historyWork();if(inject)fault(()=>h.redo());h.redo();products.push({project:h.view().document.project,history:h.history(),apply,undo,redo:h.historyWork()});}assert.deepEqual(products[1],products[0]);
});

test('Royal Breakthrough A shared structural and Scribe contenders preserve all30legal control products',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input),controls=new Map(cases.map(c=>[c.id,runTwoThousandOperation(nwCreateEditorHost,input,c)]));
 for(const options of [BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS]){const rt=await accelerationLawFactory(options);assert.equal(rt.options.rectangles,false);for(const spec of cases){const a=runTwoThousandOperation(rt.create,input,spec),b=controls.get(spec.id);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,'passed');assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.effects,b.effects,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}}
});

test('Royal Breakthrough A broadened owned scopes close after candidate and Apply faults in every added family',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_STRUCTURE_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_STRUCTURE_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input);
 for(const id of ['group-buildings-2','rotate-parcel-15','vertex-parcel','split-local','land-create','move-region']){const spec=cases.find(c=>c.id===id),products=[];for(const inject of [false,true]){let n=660000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=fn=>{const before=h.view(),history=h.history();let captured=null;assert.throws(()=>rt.observe(fn,{fault(kind,m){if(kind==='structure'&&rt.owned.active(m)&&!captured){captured=m;throw Error('injected-broad-owned');}}}));assert(captured,id);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)fault(preview);let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const apply=h.attemptWork().apply;h.undo();h.redo();products.push({project:h.view().document.project,history:h.history(),apply,redo:h.historyWork()});}assert.deepEqual(products[1],products[0],id);}
});

test('Royal Breakthrough A writer preparation remains charged bounded revision-scoped and disposable on failure',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_SCRIBE_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_SCRIBE_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});let n=670000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')}),bytes=new TextEncoder().encode(JSON.stringify(input.document)),q={operation:'create',minX:9000,minY:9000,maxX:9010,maxY:9010};h.open(bytes);const base=h.view();h.previewLand(q);const first=h.preparationWork();assert.equal(first.kind,'scribe');assert(first.success&&first.spent>0&&first.spent+first.remaining===6000000);h.cancelMove();h.previewLand(q);assert.equal(h.preparationWork().spent,first.spent);h.cancelMove();h.previewCoordinated({...input.requests.move,dx:0,dy:1});const upgrade=h.preparationWork();assert.equal(upgrade.kind,'district');assert(upgrade.spent>=first.spent&&upgrade.spent+upgrade.remaining===6000000);assert.equal(h.view(),base);h.cancelMove();h.open(bytes);
 let hit=false;assert.throws(()=>rt.observe(()=>h.previewLand(q),{fault(kind){if(kind==='preparation-scribe'){hit=true;throw Error('injected-partial-scribe');}}}));assert(hit);const r=h.previewLand(q);h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.attemptWork().apply.scribe,undefined);h.undo();h.redo();assert.equal(h.history().byteLimit,16777216);assert(h.history().bytes<=16777216);
});

test('Royal Breakthrough A private compiled structural and writer paths retain original canonical authority',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),original=await buildNativePreview(),input=buildUnitedCityDocument(4,{columns:4});
 for(const options of [BREAKTHROUGH_STRUCTURE_OPTIONS,BREAKTHROUGH_SCRIBE_OPTIONS,BREAKTHROUGH_OPTIONS]){const rt=await accelerationLawFactory({...options,browserHtml:original}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),create=new Script(script.replace('\nnwMountPreview();\n})();','\nreturn nwCreateEditorHost;\n})();')).runInThisContext();for(const spec of twoThousandOperationCases(input).filter(c=>['rotate-parcel-15','copy-functional','split-local','land-create'].includes(c.id))){const a=runTwoThousandOperation(create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed');assert.deepEqual(a.product,b.product);assert.deepEqual(a.archive,b.archive);}}
 assert.equal(await buildNativePreview(),original);assert(!original.includes('broadWriter'));
});

test('Royal Breakthrough A authority and serialization clocks preserve exact charged outcomes with explicit overhead',async()=>{
 const {measureBreakthroughCensus,BREAKTHROUGH_STRUCTURE_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureBreakthroughCensus({options:BREAKTHROUGH_STRUCTURE_OPTIONS,ids:['rotate-parcel-90','split-local'],buildings:32});assert.equal(r.rows.length,2);for(const c of r.rows){const [quiet,observed]=c.pair;for(const [phase,a]of Object.entries(quiet.phases)){const b=observed.phases[phase];assert.deepEqual(a.work,b.work);assert.deepEqual(a.diagnostic,b.diagnostic);assert(b.observation.rows.length>0&&b.observation.rows.length<512);assert(b.observation.rows.some(x=>x.kind==='authority-index'));assert(b.observation.rows.some(x=>x.kind==='serialization-write'));assert.equal(b.overhead.samples,1);assert(Number.isFinite(b.overhead.signedDifferenceMs));}}
});

test('Royal Breakthrough A selected2Ksplit clears Review with lighter preparation but preserves atomic Apply refusal',async()=>{
 const {accelerationLawFactory,TWO_K_REDO_OPTIONS,BREAKTHROUGH_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),before=await accelerationLawFactory(TWO_K_REDO_OPTIONS),after=await accelerationLawFactory(BREAKTHROUGH_OPTIONS),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=680000;const h=after.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const base=h.view(),history=h.history(),r=h.previewRoad(input.requests.split);assert(h.attemptWork().review.success);assert.equal(h.attemptWork().review.limit,2000000);assert(h.attemptWork().review.spent<1400000);assert.equal(h.preparationWork().kind,'scribe');assert(h.preparationWork().success&&h.preparationWork().spent<2400000);assert.equal(h.view(),base);let accepted=null;try{accepted=h.applyMove(r,r.effects.map(e=>e.id));}catch(e){assert.equal(after.diagnostic(e)?.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.equal(h.attemptWork().apply.limit,4000000);}if(accepted){assert(h.attemptWork().apply.success);assert.deepEqual(before.decodeAdmission(new TextEncoder().encode(JSON.stringify(accepted.document)),before.meter(),'grid').document.project,accepted.document.project);for(const direction of ['undo','redo']){const v=h.view(),q=h.history();try{h[direction]();}catch(e){assert.equal(after.diagnostic(e)?.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),v);assert.deepEqual(h.history(),q);break;}}}
 const rt=await accelerationLawFactory({...TWO_K_REDO_OPTIONS,operationCensus:true});assert.equal(rt.options.splitStructure,false);assert.equal(rt.options.splitScribe,false);assert.equal(after.options.rectangles,false);assert.equal(after.options.broadStructure,false);assert.equal(after.options.broadScribe,false);
});

test('Royal Breakthrough B all30small operation products match qualified original law and bytes',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});for(const spec of twoThousandOperationCases(input)){const a=runTwoThousandOperation(rt.create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,'passed');assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.effects,b.effects,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}assert.equal(rt.options.rectangles,false);
});

test('Royal Breakthrough B native JSON equality preserves ordering zero unsafe fallback and changed records',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),equal=(a,b)=>rt.transformEqual(a,b,rt.meter()),pairs=[[0,-0],[null,NaN],[null,Infinity],[[],{toJSON(){return [];}}],[{a:1,b:2},{b:2,a:1}],[{a:undefined},{}],[[undefined],[null]],[new Date('2026-01-01'),new Date('2026-01-01')],[[,1],[null,1]],[{x:'👑漢字'},{x:'👑漢字'}],[{a:1},{a:2}]];
 for(let i=0;i<256;i++){const shared=Object.freeze({id:i,shape:Object.freeze([i,i+1])});pairs.push([{a:shared,b:[i,{x:i/8}]},{a:shared,b:[i,{x:i/8}]}],[{a:shared,b:i},{a:shared,b:i+1}]);}for(const [a,b]of pairs)assert.equal(equal(a,b),a===b||JSON.stringify(a)===JSON.stringify(b));let gets=0;const a={get x(){gets++;return 1;}},b={get x(){gets++;return 1;}};assert(equal(a,b));assert.equal(gets,2);const bad={x:1n};assert.throws(()=>equal(bad,{x:1}),TypeError);const cycle={};cycle.self=cycle;assert.throws(()=>equal(cycle,{self:{}}),TypeError);
});

test('Royal Breakthrough B added family scopes discard failed Review and Apply without changing exact retries',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});for(const id of ['group-buildings-8','rotate-building-90','resize-parcel','corner-parcel']){const spec=twoThousandOperationCases(input).find(x=>x.id===id),products=[];for(const inject of [false,true]){let n=690000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=fn=>{const base=h.view(),history=h.history();let m=null;assert.throws(()=>rt.observe(fn,{fault(kind,meter){if(kind==='structure'&&!m&&rt.owned.active(meter)){m=meter;throw Error('B injected structure');}}}));assert(m);assert.equal(rt.owned.active(m),false);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);};if(inject)fault(preview);let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();h.undo();h.redo();products.push({project:h.view().document.project,history:h.history(),work,replay:h.historyWork()});}assert.deepEqual(products[1],products[0],id);}
});

test('Royal Breakthrough B public transaction boundaries retain consent stale locks and invalid topology',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});let n=700000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const spec=twoThousandOperationCases(input).find(x=>x.id==='group-buildings-2'),preview=()=>h[spec.method](spec.request,...spec.args),refuse=(fn,code)=>{const v=h.view(),history=h.history();assert.throws(fn,e=>rt.diagnostic(e)?.code===code);assert.equal(h.view(),v);assert.deepEqual(h.history(),history);};let r=preview();refuse(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');r=preview();h.cancelMove();refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');const locked=structuredClone(input.document);locked.project.world.policies.locks.push({targetId:input.requests.move.targetId,aspect:'pose'});h.open(new TextEncoder().encode(JSON.stringify(locked)));refuse(()=>h.previewRotation({operation:'rotate',targetIds:[input.requests.move.targetId],angleDegrees:90}),'AUTHORITY_RESTRICTION');h.open(new TextEncoder().encode(JSON.stringify(input.document)));const v=h.view();assert.throws(()=>h.previewVertex({operation:'vertex-move',vertices:[{targetId:input.document.project.world.entities.find(e=>e.kind==='parcel').id,polygonIndex:0,ringIndex:0,vertexIndex:0}],dx:100,dy:100}));assert.equal(h.view(),v);
});

test('Royal Breakthrough B private compiled family lifecycles match qualified products with no playable change',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...BREAKTHROUGH_B_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),create=new Script(script.replace('\nnwMountPreview();\n})();','\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=buildUnitedCityDocument(4,{columns:4});for(const spec of twoThousandOperationCases(input).filter(c=>['group-buildings-32','rotate-building-90','rotate-parcel-15','resize-parcel','edge-parcel'].includes(c.id))){const a=runTwoThousandOperation(create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed');assert.deepEqual(a.product,b.product);assert.deepEqual(a.archive,b.archive);}assert.equal(await buildNativePreview(),html);assert(!html.includes('transformScopedReview'));
});

test('Royal Breakthrough B complete2Kgroups parcel rotation and reshaping match fresh original law',async()=>{
 const {measureTwoThousandOperations,BREAKTHROUGH_B_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureTwoThousandOperations({candidateOptions:BREAKTHROUGH_B_OPTIONS});assert.equal(r.rows.length,30);for(const row of r.rows){if(row.status==='passed'){assert.equal(row.independent.status,'passed',row.id);assert(row.work.review.success&&row.work.apply.success&&row.undoWork.success&&row.redoWork.success);}else{assert.equal(row.diagnostic.code,'RESOURCE_EXHAUSTED',row.id);assert.equal(row.atomic,true);}}for(const id of ['rotate-building-90','group-buildings-2','group-buildings-8','group-buildings-32','rotate-parcel-90','rotate-parcel-180','rotate-parcel-270','rotate-parcel-15','resize-parcel','vertex-parcel','edge-parcel','corner-parcel'])assert.equal(r.rows.find(x=>x.id===id).status,'passed',id);assert.equal(r.options.rectangles,false);
});

test('Royal Breakthrough B six mixed2Kfamily edits obey byte eviction and exact consumed allocation replay',async()=>{
 const {measureBreakthroughBHistory}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureBreakthroughBHistory();assert.equal(r.rows.length,6);assert(r.retained>=1&&r.retained<=6);assert.equal(r.evicted,6-r.retained);assert.equal(r.replays.length,2*r.retained);assert(r.independent.passed);assert(r.independent.spent<=6000000);for(const row of r.rows){assert.equal(row.history.limit,32);assert.equal(row.history.byteLimit,16777216);assert(row.history.bytes<=16777216);}for(const row of r.replays){assert(row.work.success);assert.equal(row.work.limit,4000000);}
});

test('Royal Breakthrough B early route rejection preserves original accepted rotations for holes angles and groups',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_B_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_B_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),source=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId);source.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:8},{x:0,y:9}],holes:[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]]}];
 for(const angleDegrees of [15,45,90,135,180,225,270,315])for(const grouped of [false,true]){const ids=grouped?input.document.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id):[source.id],spec={id:'rotation-oracle',method:'previewRotation',request:{operation:'rotate',targetIds:ids,angleDegrees},args:[],expected:'original-law'},a=runTwoThousandOperation(rt.create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,b.status,String(angleDegrees));if(a.status==='passed'){assert.deepEqual(a.product,b.product);assert.deepEqual(a.effects,b.effects);assert.deepEqual(a.archive,b.archive);}else{assert.notEqual(a.diagnostic.code,'INTERNAL_VERIFICATION_DEFECT');assert.notEqual(a.diagnostic.code,'RESOURCE_EXHAUSTED');}}
});

test('Royal Breakthrough C all30small workflows retain original products effects and archive bytes',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});
 for(const spec of twoThousandOperationCases(input)){const a=runTwoThousandOperation(rt.create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,'passed',spec.id);assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.effects,b.effects,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}
 assert.equal(rt.options.rectangles,false);assert.equal((await accelerationLawFactory()).options.infrastructureScopes,false);assert.equal((await accelerationLawFactory()).options.structuralShapes,false);
});

test('Royal Breakthrough C structural shapes retain allocation kind descriptor and dangling checks',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),base=input.document.project;
 const mutations=[
  p=>{p.world.entities[0]={...p.world.entities[0],kind:'building'};},
  p=>{p.world.allocation.namespaces[0].next=1;},
  p=>{p.world.entities[0]={...p.world.entities[0],geometry:{...p.world.entities[0].geometry,polygons:[]}};},
  p=>{p.world.entities[0]={...p.world.entities[0],payload:{bad:true}};},
  p=>{p.world.relations[0]={...p.world.relations[0],targetId:p.world.relations[0].sourceId};},
  p=>{p.world.entities.push(p.world.entities[0]);},
  p=>{p.world.entities=p.world.entities.filter(e=>e.id!==p.world.relations[0].targetId);},
  p=>{p.world.policies.locks.push({targetId:'e:00000000000000000000000000000001:9999',aspect:'existence'});}
 ];
 for(const mutate of mutations){const m=rt.meter(),close=rt.owned.beginInfrastructure(m);try{rt.structure(base,m);const candidate={...base,world:{...base.world,allocation:structuredClone(base.world.allocation),entities:[...base.world.entities],relations:[...base.world.relations],policies:structuredClone(base.world.policies)}};mutate(candidate);let a,b;try{nwValidateRelationships(candidate);}catch(e){a=nwGetDiagnostic(e);}try{rt.structure(candidate,m);}catch(e){b=rt.diagnostic(e);}assert(a&&b);assert.equal(b.code,a.code);}finally{close();assert.equal(rt.owned.active(m),false);}}
 // A cached geometry is keyed by exact immutable identity AND native kind;
 // fresh allocation and global identity constraints still execute.
 const m=rt.meter(),close=rt.owned.beginInfrastructure(m);try{rt.structure(base,m);const alias={...base,world:{...base.world,entities:[...base.world.entities],relations:[...base.world.relations]}};rt.structure(alias,m);let reads=0;const bad={...base,world:{...base.world,entities:[...base.world.entities]}};const first=bad.world.entities[0];bad.world.entities[0]={...first,geometry:Object.defineProperty({...first.geometry},'kind',{enumerable:true,get(){reads++;return 'area';}})};assert.throws(()=>rt.structure(bad,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(reads,0);}finally{close();}
 assert.equal(rt.owned.known(base,rt.meter()),false);
});

test('Royal Breakthrough C road and land failures close scopes and preserve exact retry work',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input).slice(-10);
 for(const spec of cases){const products=[];for(const inject of [false,true]){let n=720000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=run=>{const before=h.view(),history=h.history();let meter;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='structure'&&!meter&&rt.owned.active(m)){meter=m;throw Error('C injected structure');}}}));assert(meter,spec.id);assert.equal(rt.owned.active(meter),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)fault(preview);let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();h.undo();h.redo();products.push({project:h.view().document.project,work,history:h.history(),replay:h.historyWork()});}assert.deepEqual(products[1],products[0],spec.id);}
});

test('Royal Breakthrough C private compiled road and land lifecycles preserve original bytes',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...BREAKTHROUGH_C_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),create=new Script(script.replace('\nnwMountPreview();\n})();','\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=buildUnitedCityDocument(4,{columns:4});
 for(const spec of twoThousandOperationCases(input).slice(-10)){const a=runTwoThousandOperation(create,input,spec),b=runTwoThousandOperation(nwCreateEditorHost,input,spec);assert.equal(a.status,'passed',spec.id);assert.deepEqual(a.product,b.product,spec.id);assert.deepEqual(a.archive,b.archive,spec.id);}assert.equal(await buildNativePreview(),html);assert(!html.includes('infrastructureMove'));
});

test('Royal Breakthrough C road and container authority consent stale and topology refusals remain atomic',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});let n=730000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});const bytes=new TextEncoder().encode(JSON.stringify(input.document));h.open(bytes);
 const refusal=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>!code||rt.diagnostic(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 for(const spec of twoThousandOperationCases(input).slice(-10)){let r=h[spec.method](spec.request,...spec.args);refusal(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');r=h[spec.method](spec.request,...spec.args);h.cancelMove();refusal(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');}
 const locked=structuredClone(input.document),road=locked.project.world.entities.find(e=>e.kind==='road');locked.project.world.policies.locks.push({targetId:road.id,aspect:'geometry'});h.open(new TextEncoder().encode(JSON.stringify(locked)));refusal(()=>h.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width+.25}),'AUTHORITY_RESTRICTION');for(const kind of ['region','settlement']){const doc=structuredClone(input.document),target=doc.project.world.entities.find(e=>e.kind===kind);doc.project.world.policies.locks.push({targetId:target.id,aspect:'pose'});h.open(new TextEncoder().encode(JSON.stringify(doc)));refusal(()=>h.previewMove({targetId:target.id,dx:1,dy:0}),'AUTHORITY_RESTRICTION');}h.open(bytes);refusal(()=>h.previewLand({operation:'create',minX:0,minY:0,maxX:0,maxY:0}),'INVALID_INPUT');refusal(()=>h.previewRoad({operation:'road-draw',nodes:[{x:9000,y:9000},{x:9000,y:9000}],width:6}),'INVALID_INPUT');
});

test('Royal Breakthrough C all30complete2Klifecycles pass fresh original law within unchanged budgets',async()=>{
 const {measureTwoThousandOperations,BREAKTHROUGH_C_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await measureTwoThousandOperations({candidateOptions:BREAKTHROUGH_C_OPTIONS});assert.equal(r.rows.length,30);assert.equal(r.counts.buildings,2048);assert.equal(r.options.rectangles,false);
 for(const row of r.rows){assert.equal(row.status,'passed',row.id);assert.equal(row.independent.status,'passed',row.id);assert(row.independent.spent<=6000000);for(const [name,limit]of [['review',2000000],['apply',4000000]]){assert(row.work[name].success,row.id);assert.equal(row.work[name].limit,limit);assert(row.work[name].spent<=limit);}for(const name of ['undoWork','redoWork']){assert(row[name].success,row.id);assert.equal(row[name].limit,4000000);assert(row[name].spent<=4000000);}assert(row.archiveBytes<=20971520);}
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

test('Royal Breakthrough D mounted public requests match the manifest and complete all30real API control lifecycles',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases,breakthroughPublicRequest,runBreakthroughMountedOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(4,{columns:4}),manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));let n=780000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});
 h.open(new TextEncoder().encode(JSON.stringify(input.document)));
 const integration=nwCreatePublicApi({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>{
  const op=q.operation;if(['vertex-move','edge-move','corner-move'].includes(op))return h.previewVertex(q);if(op==='replicate')return h.previewReplication(q);if(op==='scale')return h.previewScale(q);if(op==='rotate'){const{allowClearance,...i}=q;return h.previewRotation(i,allowClearance);}if(op==='group-translate'){const{allowClearance,directOnly,...i}=q;return h.previewGroup(i,allowClearance,directOnly);}if(['create','container-create'].includes(op))return h.previewLand(q);if(['road-split','road-width','road-reshape','junction-create','road-draw'].includes(op))return h.previewRoad(q);if(op==='translate-direct'){const{operation,...i}=q;return h.previewMove(i);}return h.previewCoordinated(q);
 },requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:bytes=>h.open(bytes),requestSave:workspace=>h.save(workspace),requestGenerate:q=>h.generate(q)}),a=integration.api,prior=globalThis.requestAnimationFrame;globalThis.requestAnimationFrame=fn=>queueMicrotask(fn);
 try{for(const spec of twoThousandOperationCases(input)){spec.publicRequest=breakthroughPublicRequest(spec);assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,spec.publicRequest),spec.id);a.world.importArchive({text:JSON.stringify(input.document),replace:true});const row=await runBreakthroughMountedOperation(a,h,spec,bytes=>{const m=oracle.meter();return{project:oracle.decodeAdmission(bytes,m,'grid').document.project,work:{limit:6000000,...m.snapshot()}};});assert.equal(row.status,'passed',spec.id);assert(row.cancel&&row.consent&&row.stale&&row.reopened);}}finally{if(prior===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=prior;}
});

test('Royal Breakthrough D every new family discards injected late Review Apply and replay failures',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input);
 for(const id of ['group-buildings-8','rotate-building-90','resize-parcel','vertex-parcel','split-local','road-width','road-bend','road-draw','land-create','move-region','move-settlement','container-create']){const spec=cases.find(c=>c.id===id),products=[];for(const injected of [false,true]){let n=790000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=run=>{const before=h.view(),history=h.history();let captured;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='canonical'&&!captured){captured=m;throw Error('D late canonical failure');}}}),e=>rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert(captured,id);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(injected)fault(preview);let r=preview();if(injected){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();if(injected)fault(()=>h.undo());h.undo();const undo=h.historyWork();if(injected)fault(()=>h.redo());h.redo();products.push({project:h.view().document.project,history:h.history(),work,undo,redo:h.historyWork()});}assert.deepEqual(products[1],products[0],id);}
});

test('Royal Breakthrough D combined history reports actual2Kbudget gaps without granting completion credit',async()=>{
 const {measureBreakthroughDHistory}=await import('../scripts/development/royal-memory-baseline.mjs');for(const buildings of [32,2048]){const r=await measureBreakthroughDHistory({buildings});assert.equal(r.attempted,15);assert.equal(r.rows.length+r.blocked.length,15);for(const row of r.rows){assert(row.work.review.success&&row.work.apply.success);assert.equal(row.history.limit,32);assert.equal(row.history.byteLimit,16777216);assert(row.history.bytes<=16777216);}assert.equal(r.replays.length,2*r.retained);for(const row of r.replays){assert(row.work.success);assert.equal(row.work.limit,4000000);}assert.equal(r.evicted,r.rows.length-r.retained);assert.equal(r.independent.status,'passed');assert(r.independent.spent<=6000000);assert(r.branch&&r.consent&&r.stale&&r.invalidImport&&r.reopened);
  if(r.blocked.length){assert.equal(r.status,'partial');for(const b of r.blocked){assert.equal(b.id,'direct-far');assert.equal(b.diagnostic.code,'RESOURCE_EXHAUSTED');assert(b.atomic);assert.equal(b.independentAccepted.status,'passed');}}else assert.equal(r.status,'passed');
 }
});

test('Royal Breakthrough D expanded browser marker and receipts reject foreign incomplete and forged evidence',async()=>{
 const {breakthroughBrowserRequested,verifyBreakthroughBrowserReceipt,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),sha='d'.repeat(40),event={after:sha,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{message:'[native-foundation] [royal-breakthrough-browser]'}};assert(breakthroughBrowserRequested(event,sha));for(const [e,s]of [[null,sha],[event,'e'.repeat(40)],[{...event,ref:'refs/heads/main'},sha],[{...event,head_commit:{message:'[native-foundation]'}},sha],[event,undefined]])assert.equal(breakthroughBrowserRequested(e,s),false);
 const work={review:{success:true,limit:2000000,spent:1000},apply:{success:true,limit:4000000,spent:2000}},replay={success:true,limit:4000000,spent:1000},independent={status:'passed',work:{limit:6000000,spent:1000}},row={status:'passed',cancel:true,consent:true,stale:true,reopened:true,effects:1,archiveBytes:10000,work,undoWork:replay,redoWork:replay,independent,times:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo','save','reopen'].map(k=>[k,1])),presentation:Object.fromEntries(['firstReview','repeatReview','apply','undo','redo','save','reopen'].map(k=>[k,1]))},r={version:1,source:sha,runId:'1',attempt:'1',engine:'firefox',buildings:2048,columns:4,offline:true,errors:[],network:[],artifactSha256:'a'.repeat(64),candidateSha256:'b'.repeat(64),inputSha256:'c'.repeat(64),counts:{buildings:2048,entities:8191,relations:8448},qualifiedControl:{buildings:2048,entities:8191,relations:8448},candidateAdmission:{buildings:2048,entities:8191,relations:8448,colors:8},viewports:[1600,2560].map(width=>({width,height:900,pointerSelection:true,pan:true,zoom:true,keyboardIntent:true,exactReplay:true,work})),workflows:['direct','access','copy'].map(kind=>({...row,kind})),breakthrough:{version:1,profile:'royal-breakthrough-c',rectangles:false,apiViewport:{width:1600,height:900},workflows:twoThousandOperationCases(buildUnitedCityDocument(4,{columns:4})).map(({id})=>({...row,id})),controls:['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','land-create','move-region'].map(id=>({id,width:2560,height:900,actualControls:true,apply:true,cancel:true,exactReplay:true,reviewApplyMs:10,work,undoWork:replay,redoWork:replay,independent}))}},identity=Object.fromEntries(['source','runId','attempt','engine','artifactSha256','candidateSha256','inputSha256'].map(k=>[k,r[k]]));assert(verifyBreakthroughBrowserReceipt(r,identity));assert.throws(()=>verifyBreakthroughBrowserReceipt(r,{...identity,source:'e'.repeat(40)}));assert.throws(()=>verifyBreakthroughBrowserReceipt(r));
 for(const mutate of [x=>x.breakthrough.workflows.pop(),x=>x.breakthrough.workflows[0].id='foreign',x=>x.breakthrough.workflows[3].times.apply=NaN,x=>x.breakthrough.workflows[4].independent.work.spent=6000001,x=>x.breakthrough.controls.pop(),x=>x.breakthrough.controls[0].actualControls=false,x=>x.breakthrough.controls[3].redoWork.success=false,x=>x.breakthrough.rectangles=true,x=>x.network.push('https://example.com')]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyBreakthroughBrowserReceipt(bad,identity),/Incomplete breakthrough/);}
});

test('Royal Breakthrough D expanded mounted C derivative keeps original standalone and independent oracle separate',async()=>{
 const {twoThousandMountedHtml,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),{Script}=await import('node:vm'),original=await buildNativePreview(),html=await twoThousandMountedHtml(original,{candidateOptions:BREAKTHROUGH_C_OPTIONS}),input=buildUnitedCityDocument(4,{columns:4}),scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);assert.equal(scripts.length,2);assert(html.includes('infrastructureMove'));assert(!original.includes('infrastructureMove'));assert(!(await twoThousandMountedHtml(original)).includes('infrastructureMove'));
 try{for(const script of scripts)new Script(script.replace('\nnwMountPreview();\n})();','\n})();')).runInThisContext();const f=globalThis.__nwTwoKResearch;for(const id of ['group-buildings-8','rotate-building-90','road-bend','road-draw','move-region']){const r=f.operation(f.create,input,twoThousandOperationCases(input).find(c=>c.id===id));assert.equal(r.status,'passed',id);const oracle=globalThis.__nwTwoKOriginalDecode(new TextEncoder().encode(JSON.stringify({...input.document,project:r.product})));assert.deepEqual(oracle.project,r.product,id);assert.equal(oracle.work.limit,6000000);}}finally{delete globalThis.__nwTwoKResearch;delete globalThis.__nwTwoKOriginalDecode;}assert.equal(await buildNativePreview(),original);
});

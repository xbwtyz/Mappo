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

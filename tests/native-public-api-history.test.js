// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Integration V: 1024-building Review and Apply succeed; replay exhaustion remains atomic',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  const phases={};
  const measure=(stage,run)=>{
   const ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();
   try{return ledger.observe(run);}
   finally{
    const report=ledger.stats();assert.equal(report.dropped,0);
    phases[stage]={ms:performance.now()-start,...report};
   }
  };
  measure('open',()=>host.open(input.bytes));
  const base=host.view(),history=host.history(),network=assertUnitedRoadNetwork(base.document.project);
  const setup=measure('setup',()=>host.prepareJurisdiction());
  const review=measure('review',()=>host.previewCoordinated(q)),stats=host.jurisdictionStats();
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
  assert.equal(review.strategy,q.dy===0?'access':'direct');
  assert(stats.completed>0);assert(stats.reviewProof.completed>0);
  if(review.strategy==='access')assert(stats.coordinatorProof.completed>0);
  const after=measure('apply',()=>host.applyMove(review,review.effects.map(e=>e.id))),work=host.attemptWork();
  assert.equal(work.review.success,true);assert.equal(work.review.limit,2000000);
  assert.equal(work.apply.success,true);assert.equal(work.apply.limit,4000000);
  assert(work.apply.scribe.reused>0);assert.equal(host.jurisdictionStats(),null);
  // Full fresh grid/canonical law is independent of the retained district,
  // Scribe fragments and the host's candidate/proof contexts.
  const bytes=canonical(after.document.project);
  const reopened=decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid');
  assert.deepEqual(canonical(reopened.document.project),bytes);
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),network);
  const beforeTarget=base.document.project.world.entities.find(e=>e.id===q.targetId),afterTarget=after.document.project.world.entities.find(e=>e.id===q.targetId);
  assert.deepEqual(afterTarget.geometry.transform,{...beforeTarget.geometry.transform,x:beforeTarget.geometry.transform.x+q.dx,y:beforeTarget.geometry.transform.y+q.dy});
  assert.deepEqual(after.document.project.world.allocation,base.document.project.world.allocation);
  const effects=new Set(review.effects.map(e=>e.id));
  for(const kind of ['entities','relations']){
   const rows=new Map(after.document.project.world[kind].map(e=>[e.id,e]));
   assert.equal(rows.size,base.document.project.world[kind].length);
   for(const e of base.document.project.world[kind])if(!effects.has(e.id))assert.deepEqual(rows.get(e.id),e);
  }
  const acceptedHistory=host.history();assert.equal(acceptedHistory.undo,1);assert.equal(acceptedHistory.redo,0);
  measure('undo',()=>assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'));
  const undo=host.historyWork();assert.equal(undo.success,false);assert.equal(undo.limit,4000000);assert(undo.spent<=undo.limit);
  assert(undo.scopes.some(s=>s.kind==='stored-expected'&&s.success));
  assert(undo.scopes.some(s=>s.kind==='stored-target'&&!s.success));
  assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);
  assert.deepEqual(canonical(host.view().document.project),bytes);
  assert.throws(()=>host.redo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);
  console.log('ROYAL_INTEGRATION_1024_MOVEMENT '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,setup,stats,work,undo,phases,atomicReplayRefusal:true,redo:'unavailable-after-refused-undo'}));
 }
});

test('Royal Integration VI: history fragments preserve exact replay and account for retained bytes',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchHistoryScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const stats=host.jurisdictionStats();
   const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork(),history=host.history();
   let start=performance.now();const undone=host.undo(),undoMs=performance.now()-start,undo=host.historyWork();
   assert.deepEqual(undone.document.project,base.document.project);nwValidateRelationships(undone.document.project,nwCreateStructureMeter());
   start=performance.now();const redone=host.redo(),redoMs=performance.now()-start,redo=host.historyWork();
   assert.deepEqual(redone.document.project,after.document.project);nwValidateRelationships(redone.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(base.document.project));
   for(const row of [undo,redo]){
    assert.equal(row.success,true);assert.equal(row.limit,4000000);
    for(const kind of ['stored-expected','stored-target','live-base-law','target-law'])assert(row.scopes.some(s=>s.kind===kind&&s.success));
    if(researchHistoryScribe){assert.equal(row.scribe.calls,2);assert(row.scribe.reused>0);}
   }
   const result={project:redone.document.project,bytes:host.save(),effects:review.effects,connectivity:review.connectivity,work};
   if(!control)control={result,history,undo,redo};else{
    assert.deepEqual(result,control.result);
    assert(undo.spent<control.undo.spent);assert(redo.spent<control.redo.spent);
    assert.equal(history.bytes,control.history.bytes+stats.scribe.retainedBytes);
    assert.equal(history.byteLimit,control.history.byteLimit);assert.equal(history.limit,control.history.limit);
   }
   console.log('ROYAL_HISTORY_SCRIBE_WITNESS '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,researchHistoryScribe,history,retainedBytes:stats.scribe.retainedBytes,undo,undoMs,redo,redoMs}));
  }
 }
 // No prepared writer is available for this edit: retain the full writer.
 let n=10000;const fallback=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true,entropy:()=>String(++n).padStart(32,'0')});
 fallback.open(input.bytes);const base=fallback.view(),review=fallback.previewCoordinated(input.requests.move),after=fallback.applyMove(review,review.effects.map(e=>e.id));
 assert.deepEqual(fallback.undo().document.project,base.document.project);assert.equal(fallback.historyWork().scribe,undefined);
 assert.deepEqual(fallback.redo().document.project,after.document.project);
 assert.throws(()=>nwCreatePreviewHost({researchHistoryScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration VI: cached history canonical failures remain atomic and recoverable',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 for(const researchHistoryProofReuse of [false,true])for(const direction of ['undo','redo'])for(const fault of ['budget','exception']){
  let n=10000,armed=false,hits=0;const injected=new Error('History Scribe fault');
  const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){
   if(!armed||stage!=='history-canonical')return;
   if(++hits!==2)return;
   if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  host.open(input.bytes);const original=host.view();host.prepareJurisdiction();
  const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  if(direction==='redo')host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  armed=true;
  assert.throws(()=>host[direction](),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
  armed=false;assert.equal(hits,2);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  assert.equal(host.historyWork().success,false);assert.equal(host.historyWork().scribe.calls,1);
  const result=host[direction]();assert.equal(host.historyWork().success,true);assert.equal(host.historyWork().scribe.calls,2);
  assert.deepEqual(result.document.project,(direction==='undo'?original:after).document.project);
 }
});

test('Royal Integration VI: 1024 history clears serialization and fails atomically at remaining full target law',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchHistoryScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe,entropy:()=>String(++n).padStart(32,'0')});
   host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),history=host.history(),work=host.attemptWork();
   const bytes=canonical(after.document.project),ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();
   ledger.observe(()=>assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'));
   const undoMs=performance.now()-start,undo=host.historyWork();
   assert.equal(ledger.stats().dropped,0);assert.equal(undo.success,false);assert.equal(undo.limit,4000000);
   assert.equal(host.view(),after);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),bytes);
   const expected=undo.scopes.find(s=>s.kind==='stored-expected');assert(expected.success);
   if(!control)control={expected,work,bytes};else{
    assert.deepEqual(work,control.work);assert.deepEqual(bytes,control.bytes);
    assert(expected.work<control.expected.work);
    for(const kind of ['stored-target','live-base-law'])assert(undo.scopes.some(s=>s.kind===kind&&s.success));
    assert(undo.scopes.some(s=>s.kind==='target-law'&&!s.success));
    assert.equal(undo.scribe.calls,2);assert(undo.scribe.reused>0);
   }
   console.log('ROYAL_HISTORY_SCRIBE_CAPACITY '+JSON.stringify({strategy:review.strategy,researchHistoryScribe,history,undo,undoMs,ledger:ledger.stats()}));
  }
 }
});

test('Royal Integration VI: mixed cached movement and uncached allocation history retain consumed IDs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,entropy:()=>String(++n).padStart(32,'0')});
 host.open(input.bytes);const original=host.view();host.prepareJurisdiction();
 const move=host.previewCoordinated(input.requests.move),moved=host.applyMove(move,move.effects.map(e=>e.id));
 const road=host.previewRoad({operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6}),drawn=host.applyMove(road,road.effects.map(e=>e.id));
 const allocation=drawn.document.project.world.allocation;
 const withAllocation=project=>({...project,world:{...project.world,allocation}});
 assert.deepEqual(host.undo().document.project,withAllocation(moved.document.project));assert.equal(host.historyWork().scribe,undefined);
 assert.deepEqual(host.undo().document.project,withAllocation(original.document.project));assert(host.historyWork().scribe.reused>0);
 assert.deepEqual(host.redo().document.project,withAllocation(moved.document.project));assert(host.historyWork().scribe.reused>0);
 assert.deepEqual(host.redo().document.project,drawn.document.project);assert.equal(host.historyWork().scribe,undefined);
 assert.equal(host.history().undo,2);assert.equal(host.history().redo,0);
 nwValidateRelationships(host.view().document.project,nwCreateStructureMeter());
});

test('Royal Integration VII: exact same-replay proof reuse enables 1024 movement Undo and Redo',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const tiles of [16,128]){
  const input=unitedCityFixture(tiles,{admission:'grid'});
  for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
   let control=null;
   for(const researchHistoryProofReuse of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork(),history=host.history();
    const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,work,history,bytes:host.save()};
    if(!control)control={result};else assert.deepEqual(result,control.result);
    if(tiles===128&&!researchHistoryProofReuse){
     assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
     assert.equal(host.view(),after);assert.deepEqual(host.history(),history);continue;
    }
    let start=performance.now();const undone=host.undo(),undoMs=performance.now()-start,undo=host.historyWork();
    assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),canonical(base.document.project));
    assert.equal(host.history().undo,0);assert.equal(host.history().redo,1);
    start=performance.now();const redone=host.redo(),redoMs=performance.now()-start,redo=host.historyWork();
    assert.deepEqual(redone.document.project,after.document.project);assert.deepEqual(canonical(redone.document.project),canonical(after.document.project));
    assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(base.document.project));
    assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
    for(const row of [undo,redo]){
     assert.equal(row.success,true);assert.equal(row.limit,4000000);assert(row.spent<row.limit);
     if(researchHistoryProofReuse){
      assert.deepEqual(row.proofReuse,{fresh:2,reused:2,fallbacks:0});
      for(const kind of ['stored-expected','stored-target'])assert(row.scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
     }
    }
    if(!researchHistoryProofReuse){control.undo=undo;control.redo=redo;}
    else{
     if(tiles===16){assert(undo.spent<control.undo.spent);assert(redo.spent<control.redo.spent);}
     // A second complete cycle must freshly validate both snapshots again.
     assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
     for(const kind of ['stored-expected','stored-target'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
     assert.deepEqual(host.redo().document.project,after.document.project);assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
     for(const kind of ['stored-expected','stored-target'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
    }
    console.log('ROYAL_REPLAY_PROOF_WITNESS '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,researchHistoryProofReuse,undo,undoMs,redo,redoMs}));
   }
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchHistoryProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true,researchHistoryProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration VII: changed allocation retains full replay law and consumed IDs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0')});
 host.open(input.bytes);const original=host.view();host.prepareJurisdiction();const move=host.previewCoordinated(input.requests.move),moved=host.applyMove(move,move.effects.map(e=>e.id));
 const road=host.previewRoad({operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6}),drawn=host.applyMove(road,road.effects.map(e=>e.id)),allocation=drawn.document.project.world.allocation;
 const withAllocation=project=>({...project,world:{...project.world,allocation}});
 assert.deepEqual(host.undo().document.project,withAllocation(moved.document.project));
 assert.deepEqual(host.undo().document.project,withAllocation(original.document.project));
 assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:0,fallbacks:2});
 for(const kind of ['live-base-law','target-law'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
 assert.deepEqual(host.redo().document.project,withAllocation(moved.document.project));assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:0,fallbacks:2});
 assert.deepEqual(host.redo().document.project,drawn.document.project);nwValidateRelationships(host.view().document.project,nwCreateStructureMeter());
});

test('Royal Integration VII: altered replay inputs fail exact reuse and preserve accepted state',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 for(const direction of ['undo','redo'])for(const stage of ['live-base-law','target-law'])for(const fault of ['geometry','budget','exception']){
  let n=10000,armed=false,hits=0;const injected=new Error('Replay proof fault');
  const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project,m){
   if(!armed||kind!==stage)return project;
   hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);if(fault==='exception')throw injected;
   // Structurally valid changed geometry: exact equality must fail and
   // full relationship law must catch the disconnected entrance.
   return {...project,world:{...project.world,entities:project.world.entities.map(e=>e.id===input.requests.move.targetId?{...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:e.geometry.transform.x+1000}}}:e)}};
  }});
  host.open(input.bytes);const original=host.view();host.prepareJurisdiction();const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  if(direction==='redo')host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);armed=true;
  assert.throws(()=>host[direction](),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
  armed=false;assert.equal(hits,1);assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const failed=host.historyWork();assert.equal(failed.success,false);assert.equal(failed.proofReuse.fresh,2);
  if(fault==='geometry')assert.equal(failed.proofReuse.fallbacks,1);
  const result=host[direction]();assert.deepEqual(result.document.project,(direction==='undo'?original:after).document.project);
  assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
 }
});

test('Royal Integration VIII: diversified 1024 matrix distinguishes roundtrips, search and structural limits',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 const rows=[],options={...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true};
 const fixtures=new Map();
 for(const columns of [1,4,16]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});fixtures.set(columns,input);
  const reference=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),offset={x:127%columns*200,y:Math.floor(127/columns)*64};
  const target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===reference.geometry.transform.x+offset.x&&e.geometry.transform.y===reference.geometry.transform.y+offset.y);
  assert(target);assert.deepEqual(target.geometry.polygons,reference.geometry.polygons);assert.deepEqual(target.payload,reference.payload);
  for(const operation of ['direct','access']){
   let n=10000;const host=nwCreatePreviewHost({...options,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   const times={},measure=(stage,run)=>{const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;}};
   measure('open',()=>host.open(input.bytes));const base=host.view(),history=host.history(),baseBytes=canonical(base.document.project);
   measure('setup',()=>host.prepareJurisdiction());let stage='review',diagnostic=null,review,after,undo,redo;
   const ledger=nwCreateRoyalLedger({detail:true});
   try{
    review=measure('review',()=>ledger.observe(()=>host.previewCoordinated({...input.requests.move,targetId:target.id,dx:operation==='direct'?0:1,dy:operation==='direct'?1:0})));
    assert.equal(review.strategy,operation);stage='apply';after=measure('apply',()=>host.applyMove(review,review.effects.map(e=>e.id)));
    const project=after.document.project,bytes=canonical(project),moved=project.world.entities.find(e=>e.id===target.id);
    assert.deepEqual(moved.geometry.transform,{...target.geometry.transform,x:target.geometry.transform.x+(operation==='access'?1:0),y:target.geometry.transform.y+(operation==='direct'?1:0)});
    const effects=new Set(review.effects.map(e=>e.id));assert(effects.has(target.id));
    for(const kind of ['entities','relations']){
     const records=new Map(project.world[kind].map(e=>[e.id,e]));assert.equal(records.size,base.document.project.world[kind].length);
     for(const e of base.document.project.world[kind])if(!effects.has(e.id))assert.deepEqual(records.get(e.id),e);
    }
    assert.deepEqual(project.world.allocation,base.document.project.world.allocation);
    assert.deepEqual(assertUnitedRoadNetwork(project),assertUnitedRoadNetwork(base.document.project));
    assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
    stage='undo';const undone=measure('undo',()=>host.undo());undo=host.historyWork();
    assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),baseBytes);
    stage='redo';const redone=measure('redo',()=>host.redo());redo=host.historyWork();
    assert.deepEqual(redone.document.project,project);assert.deepEqual(canonical(redone.document.project),bytes);
    for(const r of [undo,redo]){assert.equal(r.success,true);assert.equal(r.limit,4000000);assert.deepEqual(r.proofReuse,{fresh:2,reused:2,fallbacks:0});}
   }catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;}
   assert.equal(ledger.stats().dropped,0);
   if(columns===1){
    assert(diagnostic);assert.equal(stage,'review');assert.equal(diagnostic.code,'RESOURCE_EXHAUSTED');assert(diagnostic.message.includes('search work exhausted'));assert.equal(diagnostic.work.budget,1400000);
    assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
   }else assert.equal(diagnostic,null,JSON.stringify(diagnostic));
   const row={columns,operation,target:'last-tile',buildings:input.counts.buildings,outcome:diagnostic?'search-refusal':'complete-roundtrip',times,diagnostic,work:host.attemptWork(),undo,redo,reviewLedger:ledger.stats()};rows.push(row);
   console.log('ROYAL_DIVERSIFIED_1024_CASE '+JSON.stringify(row));
  }
 }
 const input=fixtures.get(4);assert.equal(input.counts.entities,4095);
 for(const operation of ['copy','road-split','connector-split']){
  let n=10000;const host=nwCreatePreviewHost({...options,researchConnectedLocality:true,researchAccessRadius:100,researchRelationshipGrid:true,researchHighwayProofGrid:true,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);const base=host.view(),history=host.history(),bytes=canonical(base.document.project),start=performance.now();let diagnostic=null;
  try{if(operation==='copy')host.previewReplication(input.requests.copy);else host.previewRoad(operation==='road-split'?input.requests.split:{operation:'road-split',targetId:input.bridges[0],distance:52});}catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;}
  const reviewMs=performance.now()-start;assert(diagnostic);
  // Ratification explicitly moves the entity gate to4608. This historical
  // raw-host configuration now reaches its unchanged computational limit.
  assert.equal(diagnostic.code,'RESOURCE_EXHAUSTED');assert(diagnostic.message.includes('work exhausted'));assert.equal(diagnostic.work.budget,2000000);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),bytes);
  const row={columns:4,operation,buildings:input.counts.buildings,entities:input.counts.entities,entityLimit:4608,additionalEntitiesRequired:2,outcome:'review-work-refusal',reviewMs,diagnostic,work:host.attemptWork()};rows.push(row);
  console.log('ROYAL_DIVERSIFIED_1024_CASE '+JSON.stringify(row));
 }
 const summary={planned:9,completed:rows.filter(r=>r.outcome==='complete-roundtrip').length,searchRefusals:rows.filter(r=>r.outcome==='search-refusal').length,reviewWorkRefusals:rows.filter(r=>r.outcome==='review-work-refusal').length};
 assert.deepEqual(summary,{planned:9,completed:4,searchRefusals:2,reviewWorkRefusals:3});
 console.log('ROYAL_DIVERSIFIED_1024_SUMMARY '+JSON.stringify(summary));
});

test('Royal Integration VIII: 1024 consent, stale-review and replay-budget guards preserve exact state',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(128,{admission:'grid'});let n=10000,armed=false,hits=0;
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){if(armed&&stage==='history-canonical'){hits++;m.spend(m.snapshot().remaining+1);}}});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 host.open(input.bytes);const base=host.view(),history=host.history(),baseBytes=canonical(base.document.project);host.prepareJurisdiction();
 const rows=[];let start=performance.now();
 const denied=host.previewCoordinated(input.requests.move);assert.throws(()=>host.applyMove(denied,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
 rows.push({guard:'exact-consent',passed:true,ms:performance.now()-start});
 start=performance.now();const stale=host.previewCoordinated(input.requests.move);host.cancelMove();
 assert.throws(()=>host.applyMove(stale,stale.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
 rows.push({guard:'stale-review',passed:true,ms:performance.now()-start});
 const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id)),acceptedHistory=host.history(),bytes=canonical(after.document.project);start=performance.now();armed=true;
 assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');armed=false;assert.equal(hits,1);
 assert.equal(host.historyWork().success,false);assert.equal(host.historyWork().proofReuse.fresh,0);
 assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);assert.deepEqual(canonical(host.view().document.project),bytes);
 assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
 assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
 rows.push({guard:'injected-replay-budget',passed:true,recovered:true,ms:performance.now()-start});
 assert.equal(rows.length,3);console.log('ROYAL_DIVERSIFIED_1024_GUARDS '+JSON.stringify({planned:3,passed:rows.length,rows}));
});

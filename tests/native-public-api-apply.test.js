// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Integration X: same-Apply law proof is deeply immutable, exact-object and invocation-local',async()=>{
 const law=await import('../src/native/world-relationships.js'),input=unitedCityFixture(2,{admission:'grid'}),project=structuredClone(input.document.project),m=nwCreateStructureMeter();
 const stats={captured:0,reused:0,fallbacks:0,immutableWork:0};let reuseWork=0;
 const forgedMeter={spend:n=>m.spend(n),snapshot:()=>m.snapshot()};let entered=false;
 assert.throws(()=>law.nwWithResearchApplyLaw(forgedMeter,()=>{entered=true;},()=>{},stats),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(entered,false);

 law.nwWithResearchApplyLaw(m,()=>withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m)),()=>{
  assert.equal(stats.captured,1);assert(stats.immutableWork>0);
  assert(Object.isFrozen(project));assert(Object.isFrozen(project.world));assert(Object.isFrozen(project.world.entities[0].payload));
  assert.throws(()=>{project.world.name='mutated';},TypeError);
  const start=m.snapshot().spent;withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m));reuseWork=m.snapshot().spent-start;
  assert.equal(stats.reused,1);
  const clone=structuredClone(project);withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(clone,m));assert.equal(stats.fallbacks,1);assert.equal(stats.reused,1);
  const telemetry=withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m,{obstructionTelemetry:true}));assert(telemetry.obstructionTelemetry);assert.equal(stats.reused,1);
 },stats);
 const before=m.snapshot().spent;withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m));assert(m.snapshot().spent-before>reuseWork);assert.equal(stats.reused,1);
 const other=nwCreateStructureMeter(),uncaptured={captured:0,reused:0,fallbacks:0,immutableWork:0};
 law.nwWithResearchApplyLaw(other,()=>project,()=>withUnitedAdmissionGrid(other,()=>law.nwValidateRelationships(project,other)),uncaptured);
 assert.deepEqual(uncaptured,{captured:0,reused:0,fallbacks:1,immutableWork:0});
 const bad=structuredClone(project),building=bad.world.entities.find(e=>e.kind==='building');building.geometry.transform.x+=1000;Object.freeze(bad);
 const bm=nwCreateStructureMeter(),forged={captured:0,reused:0,fallbacks:0,immutableWork:0};
 assert.throws(()=>law.nwWithResearchApplyLaw(bm,()=>bad,()=>withUnitedAdmissionGrid(bm,()=>law.nwValidateRelationships(bad,bm)),forged),e=>nwGetDiagnostic(e)?.code==='RELATIONSHIP_CONFLICT');assert.equal(forged.reused,0);
});

test('Royal Integration X: paired Apply retains exact output and grows 1024 movement headroom',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};const rows=[];
 for(const [tiles,columns] of [[16,4],[128,1],[128,4],[128,16]]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),tile=tiles-1,target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+tile%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(tile/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1]]){
   let control=null;
   for(const researchApplyProofReuse of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,researchApplyProofReuse,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const review=host.previewCoordinated({targetId:target.id,dx,dy,allowClearance:false}),start=performance.now();
    const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork(),history=host.history();
    const bytes=canonical(after.document.project);assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
    assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
    assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
    const result={project:after.document.project,bytes,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,history,reviewWork:work.review};
    if(!control)control={result,work};else{
     assert.deepEqual(result,control.result);assert(work.apply.spent<control.work.apply.spent);assert.equal(work.apply.limit,4000000);
     assert.equal(work.apply.proofReuse.captured,1);assert.equal(work.apply.proofReuse.reused,1);assert.equal(work.apply.proofReuse.fallbacks,1);assert(work.apply.proofReuse.immutableWork>0);
     assert.deepEqual(work.apply.scribe,control.work.apply.scribe);
    }
    const row={buildings:input.counts.buildings,columns,strategy:review.strategy,researchApplyProofReuse,applyMs,apply:work.apply,index:work.indexApply,seal:work.sealApply};rows.push(row);console.log('ROYAL_APPLY_PROOF_PAIR '+JSON.stringify(row));
   }
  }
 }
 assert.equal(rows.filter(r=>r.buildings===1024&&r.researchApplyProofReuse).length,6);
 assert.throws(()=>nwCreatePreviewHost({researchApplyProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration X: a cloned reconstructed project falls back to full Apply law',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),applyTamper:next=>({...next,project:{...next.project}})});
 host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork().apply;
 assert.equal(work.proofReuse.captured,1);assert.equal(work.proofReuse.reused,0);assert.equal(work.proofReuse.fallbacks,2);
 nwValidateRelationships(after.document.project,nwCreateStructureMeter());
 const fallback=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0')});
 fallback.open(input.bytes);const unprepared=fallback.previewCoordinated(input.requests.move);fallback.applyMove(unprepared,unprepared.effects.map(e=>e.id));assert.equal(fallback.attemptWork().apply.proofReuse,undefined);
});

test('Royal Integration X: late Apply faults clear proof scope and preserve city and redo history',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});let n=10000,armed=null,kind=null;
 const injected=new Error('Apply proof fault');
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){if(stage!==armed)return;if(kind==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}});
 host.open(input.bytes);host.prepareJurisdiction();const initial=host.previewCoordinated(input.requests.move);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();host.prepareJurisdiction();
 const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);assert.equal(history.redo,1);
 for(const stage of ['apply-verifier','apply-canonical','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
  armed=null;const review=host.previewCoordinated(input.requests.move);armed=stage;kind=fault;
  assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>fault==='budget'?nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED':stage==='apply-verifier'||stage==='apply-canonical'?nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT':e===injected);
  armed=null;assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  assert.equal(host.attemptWork().apply.success,false);assert.equal(host.attemptWork().apply.proofReuse.captured,1);assert.equal(host.isReviewCurrent(review),false);
 }
 const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));assert.equal(host.attemptWork().apply.proofReuse.captured,1);assert.equal(host.attemptWork().apply.proofReuse.reused,1);
 assert.equal(host.history().redo,0);assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
});

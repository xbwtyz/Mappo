// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Memory and Momentum batch2:32 functional copies and every Undo/Redo fit unchanged budgets in both1024 layouts',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
  const states=[h.view().document.project],source=states[0].world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),ids=new Set([...states[0].world.entities,...states[0].world.relations].map(e=>e.id)),rows=[];
  for(let i=0;i<32;i++){
   const tile=Math.floor(i/3),q={...input.requests.copy,dx:input.requests.copy.dx+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64},base=h.view(),r=h.previewReplication(q);
   assert.equal(h.view(),base);const start=performance.now(),after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   assert.equal(r.effects.length,5);assert(r.effects.every(e=>e.action==='create'&&!ids.has(e.id)));for(const e of r.effects)ids.add(e.id);
   assert.deepEqual(after.document.project.world.entities.find(e=>e.id===source.id),source);assert.equal(h.history().undo,i+1);assert(h.history().bytes<=16*1024*1024);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert(work.review.success&&work.apply.success);
   states.push(after.document.project);rows.push({copy:i+1,applyMs:performance.now()-start,reviewWork:work.review.spent,applyWork:work.apply.spent,bytes:h.history().bytes});
  }
  const final=states.at(-1),bytes=canonical(final),saved=h.save();assert.deepEqual(canonical(decodeUnitedAdmission(saved,nwCreateStructureMeter(),'grid').document.project),bytes);
  const allocation=final.world.allocation,adjusted=p=>({...p,world:{...p.world,allocation}}),replay=[];
  for(let i=31;i>=0;i--){assert.deepEqual(h.undo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.equal(h.history().undo,0);assert.equal(h.history().redo,32);assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  for(let i=1;i<=32;i++){assert.deepEqual(h.redo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.deepEqual(canonical(h.view().document.project),bytes);assert.equal(h.history().undo,32);assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16777216);
  console.log('ROYAL_MEMORY_32 '+JSON.stringify({columns,initialBuildings:1024,copies:32,history:h.history(),maxReplayWork:Math.max(...replay),rows}));
 }
});

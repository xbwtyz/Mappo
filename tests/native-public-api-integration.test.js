// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Movement Locality A: scoped candidate discovery preserves coordinated movement and independent replay',()=>{
 const input=unitedCityFixture(16),opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const outcomes=[];
 for(const researchMovementBounds of [false,true]){
  let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementBounds,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(input.bytes);
  const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  const after=h.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(after.document.project);
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
  outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,work:h.attemptWork()});
  assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
 }
 const {work:reference,...a}=outcomes[0],{work:research,...b}=outcomes[1];
 assert.deepEqual(b,a);assert.equal(research.review.limit,reference.review.limit);assert.equal(research.apply.limit,reference.apply.limit);
 assert.throws(()=>nwCreatePreviewHost({researchMovementBounds:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementBounds:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Movement Locality C: fresh candidate grids preserve independent coordinated movement',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true};
 for(const tiles of [16,32]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),outcomes=[];
  for(const researchMovementGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
   assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
   outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,work});
  }
  const {work:a,...reference}=outcomes[0],{work:b,...grid}=outcomes[1];
  assert.deepEqual(grid,reference);assert.equal(b.review.limit,a.review.limit);assert.deepEqual(b.apply,a.apply);
  if(tiles===32)assert(b.review.spent<a.review.spent,'Candidate grid must reduce 256-building Review work');
 }
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementBounds:false,researchMovementGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Proof Consolidation A: outer movement proofs use fresh grids with exact independent results',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true,researchMovementGrid:true};
 for(const tiles of [16,32]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),outcomes=[];
  for(const researchMovementProofGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
   assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
   outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,attempts:r.attempts,work});
  }
  const {work:a,...reference}=outcomes[0],{work:b,...grid}=outcomes[1];
  assert.deepEqual(grid,reference);assert.equal(b.review.limit,a.review.limit);assert.equal(b.apply.limit,a.apply.limit);
  // Performance is an experimental result, not a correctness assertion.
  console.log('ROYAL_PROOF_GRID_WITNESS '+JSON.stringify({tiles,control:{review:a.review.spent,apply:a.apply.spent},grid:{review:b.review.spent,apply:b.apply.spent}}));
 }
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:false,researchMovementProofGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementProofGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Batched Discovery: bounds inventory, grid inventory and combined proof contender',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true,researchMovementGrid:true};
 const input=unitedCityFixture(32,{admission:'grid'});let control=null,controlWork=null;
 for(const [researchMovementDiscovery,researchMovementProofGrid] of [[null,false],['bounds',false],['grid',false],['grid',true]]){
  let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementDiscovery,researchMovementProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
  assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
  const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy};
  if(!control){control=result;controlWork=work;}else{
   assert.deepEqual(result,control);assert.equal(work.review.limit,controlWork.review.limit);assert.equal(work.apply.limit,controlWork.apply.limit);
   if(!researchMovementProofGrid)assert.deepEqual(work.apply,controlWork.apply);
  }
  console.log('ROYAL_DISCOVERY_WITNESS '+JSON.stringify({researchMovementDiscovery,researchMovementProofGrid,review:work.review.spent,apply:work.apply.spent}));
 }
 for(const mode of ['bounds','grid']){
  assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:false,researchMovementDiscovery:mode}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementDiscovery:mode,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 }
});

test('Royal Grid Seal Battalion: move, copy and road split independently preserve full proof and replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const [op,options] of [['move',{researchMovementBounds:true,researchMovementGrid:true,researchMovementDiscovery:'grid',researchMovementProofGrid:true}],['copy',{researchConnectedLocality:true,researchAccessRadius:100}],['split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}]]){
  let control=null;
  for(const researchGridSeal of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...common,...options,researchGridSeal,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),q=input.requests[op];
   const r=op==='move'?h.previewCoordinated(q):op==='copy'?h.previewReplication(q):h.previewRoad(q);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   const network=assertUnitedRoadNetwork(after.document.project);
   assert.equal(network.servedBuildings,input.counts.buildings+(op==='copy'?1:0));
   // Undo restores all original records but must retain consumed IDs.
   const restored={...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}};
   assert.deepEqual(h.undo().document.project,restored);assert.deepEqual(h.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy};
   if(!control)control=result;else{assert.deepEqual(result,control);assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
   console.log('ROYAL_GRID_SEAL_WITNESS '+JSON.stringify({op,researchGridSeal,review:work.review.spent,apply:work.apply.spent,sealReview:work.sealReview,sealApply:work.sealApply}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSeal:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Reclamation: fresh history grids preserve exact allocation-monotone replay of sealed copy and splits',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const [op,options] of [['copy',{researchConnectedLocality:true,researchAccessRadius:100}],['split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}],['connector-split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}]]){
  let control=null;
  for(const researchHistoryGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...common,...options,researchHistoryGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),q=op==='connector-split'?{operation:'road-split',targetId:input.bridges[0],distance:52}:input.requests[op];
   const r=op==='copy'?h.previewReplication(q):h.previewRoad(q);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   const expectedUndo={...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}};
   const undone=h.undo(),undo=h.historyWork();
   assert.deepEqual(undone.document.project,expectedUndo);
   assert.equal(h.history().undo,0);assert.equal(h.history().redo,1);
   nwValidateRelationships(undone.document.project,nwCreateStructureMeter());
   const redone=h.redo(),redo=h.historyWork();
   assert.deepEqual(redone.document.project,after.document.project);
   assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
   nwValidateRelationships(redone.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(after.document.project));
   const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,work,undoProject:undone.document.project,redoProject:redone.document.project};
   if(!control)control=result;else assert.deepEqual(result,control);
   assert.equal(undo.limit,4000000);assert.equal(redo.limit,4000000);
   console.log('ROYAL_RECLAMATION_WITNESS '+JSON.stringify({op,researchHistoryGrid,undo:undo.spent,redo:redo.spent}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchHistoryGrid:true,researchAdmissionGrid:false}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...common,researchHistoryGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Vanguard: staged terminal preflight rejects only invalid direct candidates, preserves sealed movement',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const researchMovementDiscovery of ['bounds','grid']){
  for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
   let control=null;
   for(const researchMovementPreflight of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchMovementDiscovery,researchMovementPreflight,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view(),history=host.history();
    const review=host.previewCoordinated(q);
    assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
    const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
    nwValidateRelationships(after.document.project,nwCreateStructureMeter());
    assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
    assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
    const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
    if(!control)control=result;else assert.deepEqual(result,control);
    console.log('ROYAL_VANGUARD_WITNESS '+JSON.stringify({researchMovementDiscovery,researchMovementPreflight,dx:q.dx,dy:q.dy,strategy:review.strategy,review:work.review.spent,apply:work.apply.spent}));
   }
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchMovementDiscovery:'grid',researchMovementPreflight:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Cartography III: 8m and 32m grids preserve sealed movement, independent scan and replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid'};
 const input=unitedCityFixture(16,{admission:'grid'});
 let control=null;
 for(const researchGridSize of [null,8,32]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchGridSize,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  host.open(input.bytes);const base=host.view(),history=host.history();
  const review=host.previewCoordinated(input.requests.move);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
  const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
  assert.deepEqual(host.undo().document.project,base.document.project);const undo=host.historyWork();
  assert.deepEqual(host.redo().document.project,after.document.project);const redo=host.historyWork();
  const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy};
  if(!control)control=result;else assert.deepEqual(result,control);
  assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert.equal(undo.limit,4000000);assert.equal(redo.limit,4000000);
  console.log('ROYAL_CELL_WITNESS '+JSON.stringify({researchGridSize,review:work.review.spent,apply:work.apply.spent,undo:undo.spent,redo:redo.spent}));
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSize:8,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSize:64}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration I: prepared jurisdiction on the coordinator candidate lease, exact independent host proof',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid'};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdiction of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdiction,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();let setup=null,stats=null;
   if(researchJurisdiction){const start=performance.now();setup={...host.prepareJurisdiction(),ms:performance.now()-start};assert.equal(host.view(),base);assert.deepEqual(host.history(),history);}
   const start=performance.now(),review=host.previewCoordinated(q),reviewMs=performance.now()-start;
   if(researchJurisdiction){stats=host.jurisdictionStats();assert(stats.calls>0);assert(stats.completed>0);}
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   const at=performance.now(),after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-at,work=host.attemptWork();
   if(researchJurisdiction)assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   console.log('ROYAL_INTEGRATION_WITNESS '+JSON.stringify({researchJurisdiction,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchJurisdiction:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration II: independently scoped coordinator and Review jurisdiction proofs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdictionProof of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert(stats.completed>0);
   if(researchJurisdictionProof){
    // Direct translation's coordinator delta verifier checks exact changes,
    // not relationship law. The canonical gate still executes that law in
    // the separate outer Review scope. Access repair verifies both.
    if(review.strategy==='direct')assert.deepEqual(stats.coordinatorProof,{calls:0,completed:0,refused:0,fallbacks:0});
    else{assert.equal(review.strategy,'access');assert(stats.coordinatorProof.completed>0);}
    assert(stats.reviewProof.completed>0);
   }
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
   console.log('ROYAL_INTEGRATION_PROOF_WITNESS '+JSON.stringify({researchJurisdictionProof,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionProof:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration III: exact canonical fragments in Review and independent Apply',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdictionScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionScribe,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert(stats.reviewProof.completed>0);
   if(researchJurisdictionScribe){assert.equal(stats.scribe.calls,1);assert(stats.scribe.reused>0);}
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   if(researchJurisdictionScribe){assert.equal(work.apply.scribe.calls,2);assert(work.apply.scribe.reused>stats.scribe.reused);}
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes:host.save()};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
   console.log('ROYAL_INTEGRATION_SCRIBE_WITNESS '+JSON.stringify({researchJurisdictionScribe,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs,scribeApply:work.apply.scribe}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration III: canonical Apply faults preserve accepted state with and without fragment reuse',async()=>{
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 for(const researchJurisdictionLifecycle of [false,true])for(const researchJurisdictionScribe of [false,true]){
  let n=10000,armed=false,fault=null,hits=0;
  const injected=new Error('Scribe Apply fault');
  const host=create({...common,researchJurisdictionScribe,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){
   if(!armed||stage!=='apply-canonical')return;
   hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  host.open(input.bytes);host.prepareJurisdiction();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  for(fault of ['budget','exception']){
   const review=host.previewCoordinated(input.requests.move);armed=true;
   assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
   armed=false;
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
   assert.equal(host.attemptWork().apply.success,false);
   assert.equal(host.isReviewCurrent(review),false);
   assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  }
  assert.equal(hits,2);
  const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  assert.equal(host.attemptWork().apply.success,true);
  if(researchJurisdictionScribe)assert(host.attemptWork().apply.scribe.reused>0);
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(host.undo().document.project,base.document.project);
  assert.deepEqual(host.redo().document.project,after.document.project);
 }
});

test('Royal Integration IV: one baseline inventory retains independent phases and exact lifecycle',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchJurisdictionLifecycle of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionScribe:true,researchJurisdictionProof:true,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert.equal(host.jurisdictionStats().baselineInventories,researchJurisdictionLifecycle?1:3);
   // Cancel and repeated preparation must never inherit candidate outcomes.
   const cancelled=host.previewCoordinated(q);host.cancelMove();
   assert.equal(host.isReviewCurrent(cancelled),false);
   const again=host.prepareJurisdiction();assert.equal(again.spent,setup.spent);
   assert.equal(host.jurisdictionStats().completed,0);
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert(stats.completed>0);assert(stats.reviewProof.completed>0);
   if(review.strategy==='access')assert(stats.coordinatorProof.completed>0);
   else{assert.equal(review.strategy,'direct');assert.equal(stats.coordinatorProof.calls,0);}
   assert(stats.scribe.reused>0);
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   const bytes=host.save();assert.deepEqual(host.undo().document.project,base.document.project);assert.equal(host.jurisdictionStats(),null);
   assert.deepEqual(host.redo().document.project,after.document.project);assert.equal(host.jurisdictionStats(),null);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes,work,stats:{...stats,setup:null,baselineInventories:null}};
   if(!control)control={result,setup};else{assert.deepEqual(result,control.result);assert(setup.spent<control.setup.spent);}
   // Rebuild on a new accepted revision, then opening a city must invalidate it.
   host.prepareJurisdiction();assert(host.jurisdictionStats());host.open(input.bytes);assert.equal(host.jurisdictionStats(),null);
   console.log('ROYAL_INTEGRATION_LIFECYCLE_WITNESS '+JSON.stringify({researchJurisdictionLifecycle,buildings:input.counts.buildings,strategy:review.strategy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionLifecycle:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionLifecycle:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration IV: 1024-building baseline setup fits the original cap without editing',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 for(const researchJurisdictionLifecycle of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);const base=host.view(),history=host.history(),start=performance.now();
  if(researchJurisdictionLifecycle){
   const setup=host.prepareJurisdiction();assert(setup.spent<6000000);assert.equal(host.jurisdictionStats().baselineInventories,1);
   console.log('ROYAL_INTEGRATION_LIFECYCLE_CAPACITY '+JSON.stringify({buildings:input.counts.buildings,setup,ms:performance.now()-start}));
  }else{
   assert.throws(()=>host.prepareJurisdiction(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
   assert.equal(host.jurisdictionStats(),null);
  }
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 }
});

test('Royal Coronation longer2Ksession records actual acceptance refusal and exact retained recovery',async()=>{
 const {measureCoronationSession}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationSession();assert.equal(r.planned,40);assert.equal(r.status,'partial');assert.equal(r.rows.length,18);assert.equal(r.blocked.length,1);assert.equal(r.blocked[0].step,19);assert.equal(r.blocked[0].id,'road-width');assert.equal(r.blocked[0].diagnostic.code,'RESOURCE_EXHAUSTED');assert(r.blocked[0].atomic);assert.equal(r.notAttempted,21);assert.equal(r.rows[14].request.targetId,'e:00000000000000000000000000000002:16713');assert.equal(r.retained,1);assert.equal(r.evicted,17);assert.equal(r.replays.length,2);for(const x of r.replays){assert(x.work.success);assert.equal(x.work.limit,4000000);}assert(r.consent&&r.stale&&r.branch&&r.invalidImport&&r.reopened&&r.consumedAllocation);assert.equal(r.independent.status,'passed');console.log('ROYAL_CORONATION_SESSION '+JSON.stringify(r));
});

test('Detached F preserves all thirty small-world operation results against inactive E',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_E_OPTIONS,BREAKTHROUGH_F_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),e=await accelerationLawFactory(BREAKTHROUGH_E_OPTIONS),f=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS),input=await coronationFixture('compact',{buildings:32});assert.deepEqual(e.limits,f.limits);assert.equal(f.options.rectangles,false);
 for(const spec of twoThousandOperationCases(input)){const a=runTwoThousandOperation(e.create,input,spec),b=runTwoThousandOperation(f.create,input,spec);assert.equal(a.status,'passed',spec.id);assert.equal(b.status,a.status,spec.id);assert.deepEqual(b.product,a.product,spec.id);assert.deepEqual(b.effects,a.effects,spec.id);assert.deepEqual(b.archive,a.archive,spec.id);for(const k of ['review','apply'])assert.equal(b.work[k].limit,a.work[k].limit);}
});

test('Detached F completes the unchanged forty-edit 2K Coronation sequence including the exact nineteenth road-width edit',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{measureCoronationSession}=await import('../scripts/development/royal-coronation.mjs'),runtime=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS),r=await measureCoronationSession({runtime});assert.equal(r.status,'passed');assert.equal(r.rows.length,40);assert.deepEqual(r.blocked,[]);assert.equal(r.notAttempted,0);assert.equal(r.rows[18].id,'road-width');assert.deepEqual(r.rows[18].request,{operation:'road-width',targetId:'e:00000000000000000000000000000002:70',width:6.5});assert.equal(r.replays.length,2*r.retained);assert.equal(r.evicted+r.retained,40);assert.equal(r.rows[18].work.review.limit,2000000);assert.equal(r.rows[18].work.apply.limit,4000000);for(const k of ['consent','stale','branch','invalidImport','reopened','consumedAllocation'])assert.equal(r[k],true);assert.equal(r.independent.status,'passed');assert.equal(r.independent.limit,6000000);
});

test('Detached F road repair inventory faults unwind atomically and permit exact retry and replay',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS),input=await coronationFixture('compact',{buildings:32}),spec=twoThousandOperationCases(input).find(c=>c.id==='road-width'),products=[];
 for(const phase of ['review','apply'])for(const fault of ['budget','exception']){let n=980000,hits=0;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),history=h.history(),injected=Error('F road inventory fault');let r;if(phase==='apply')r=h.previewRoad(spec.request);
 assert.throws(()=>rt.observe(()=>phase==='review'?h.previewRoad(spec.request):h.applyMove(r,r.effects.map(e=>e.id)),{fault(kind,m){if(kind==='research-route-inventory-build'&&!hits++){if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}}}),e=>fault==='budget'?rt.diagnostic(e)?.code==='RESOURCE_EXHAUSTED':phase==='review'?e===injected:rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert(hits>0);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);r=h.previewRoad(spec.request);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);products.push(after);}
 for(const p of products)assert.deepEqual(p,products[0]);
});

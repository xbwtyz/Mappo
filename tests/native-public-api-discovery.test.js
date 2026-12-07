// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Integration IX: proximity batches retain exact eager order, direct-score bounds and scope recovery',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const access=await import('../src/native/world-access.js'),law=await import('../src/native/world-relationships.js'),coord=await import('../src/native/world-coordinator.js');
 for(const [tiles,columns] of [[2,1],[2,2],[128,1]]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'});let n=10000;
  const host=nwCreatePreviewHost({...common,entropy:()=>String(++n).padStart(32,'0')});host.open(input.bytes);const base=host.view().document.project;
  const ref=base.world.entities.find(e=>e.id===input.requests.move.targetId),tile=tiles-1,target=base.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+tile%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(tile/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0]]){
   const q={targetId:target.id,dx,dy,allowClearance:false},intent=access.nwNormalizeAccess(q),em=nwCreateStructureMeter();
   const eager=law.nwWithResearchRouteBounds(em,()=>access.nwAccessPlans(base,intent,em,false,'grid'));
   const lm=nwCreateStructureMeter(),agenda=access.nwResearchAccessPlanBatches(base,intent,lm,'grid'),plans=[];let batch;
   while((batch=law.nwWithResearchRouteBounds(lm,()=>agenda.next()))!==null){assert(batch.length>0);plans.push(...batch);assert(plans.length<=8);}
   assert.deepEqual(plans,eager);assert.equal(agenda.next(),null);
   if(dx===0){
    const cm=nwCreateStructureMeter(),direct=withUnitedAdmissionGrid(cm,()=>coord.nwBuildCoordinated(base,coord.nwNormalizeCoordinated(q),{strategy:'direct'},cm));
    const bm=nwCreateStructureMeter(),bounded=access.nwResearchAccessPlanBatches(base,intent,bm,'grid',direct.project),boundedPlans=[];
    while((batch=law.nwWithResearchRouteBounds(bm,()=>bounded.next()))!==null)boundedPlans.push(...batch);
    assert.deepEqual(access.nwAccessBetterThanDirect(base,intent,direct.project,boundedPlans,bm),access.nwAccessBetterThanDirect(base,intent,direct.project,eager,nwCreateStructureMeter()));
   }
   console.log('ROYAL_RANKED_AGENDA_ORDER '+JSON.stringify({buildings:input.counts.buildings,columns,dx,dy,plans:eager.length,eagerWork:em.snapshot().spent,batchedWork:lm.snapshot().spent,exactOrder:true}));
  }
 }
 const input=unitedCityFixture(2,{admission:'grid'}),root=nwCreateStructureMeter();let armed=false,n=10000;
 const host=nwCreatePreviewHost({...common,entropy:()=>String(++n).padStart(32,'0')});host.open(input.bytes);const base=host.view().document.project,injected=new Error('agenda scope failure');
 const meter=Object.freeze({spend(n=1){if(armed){armed=false;throw injected;}root.spend(n);},snapshot:()=>root.snapshot()});
 const agenda=access.nwResearchAccessPlanBatches(base,access.nwNormalizeAccess(input.requests.move),meter,'grid');armed=true;
 assert.throws(()=>law.nwWithResearchRouteBounds(meter,()=>agenda.next()),e=>e===injected);
 assert(law.nwWithResearchRouteBounds(meter,()=>agenda.next()).length>0);
});

test('Royal Integration IX: ranked agenda preserves paired 128 outcomes, effects and independent Apply',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),last=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+600&&e.geometry.transform.y===ref.geometry.transform.y+192);assert(last);
 for(const targetId of [ref.id,last.id])for(const [dx,dy] of [[1,0],[0,1]]){
  let control=null;
  for(const researchMovementAgenda of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const start=performance.now(),review=host.previewCoordinated({targetId,dx,dy,allowClearance:false}),reviewMs=performance.now()-start;
   const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes:host.save(),apply:work.apply};
   if(!control)control={result,work};else{assert.deepEqual(result,control.result);assert(work.review.spent<control.work.review.spent);}
   console.log('ROYAL_RANKED_AGENDA_PAIR '+JSON.stringify({target:targetId===ref.id?'first':'last',dx,dy,researchMovementAgenda,strategy:review.strategy,reviewWork:work.review.spent,reviewMs,applyWork:work.apply.spent}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchMovementAgenda:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration IX: all six distant 1024 moves complete with ranked discovery and exact replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};const rows=[];
 for(const columns of [1,4,16]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+127%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(127/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1]]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,entropy:()=>String(++n).padStart(32,'0')});
   host.open(input.bytes);const base=host.view(),bytes=canonical(base.document.project);host.prepareJurisdiction();const ledger=nwCreateRoyalLedger({detail:true});
   let start=performance.now();const review=ledger.observe(()=>host.previewCoordinated({targetId:target.id,dx,dy,allowClearance:false})),reviewMs=performance.now()-start;assert.equal(review.strategy,dx?'access':'direct');assert.equal(ledger.stats().dropped,0);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   const moved=after.document.project.world.entities.find(e=>e.id===target.id);assert.deepEqual(moved.geometry.transform,{...target.geometry.transform,x:target.geometry.transform.x+dx,y:target.geometry.transform.y+dy});
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   const afterBytes=canonical(after.document.project);assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),afterBytes);
   start=performance.now();const undone=host.undo(),undoMs=performance.now()-start;assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),bytes);
   start=performance.now();const redone=host.redo(),redoMs=performance.now()-start;assert.deepEqual(redone.document.project,after.document.project);assert.deepEqual(canonical(redone.document.project),afterBytes);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert.equal(host.historyWork().limit,4000000);
   const row={columns,strategy:review.strategy,reviewMs,applyMs,undoMs,redoMs,reviewWork:work.review.spent,applyWork:work.apply.spent,reviewLedger:ledger.stats()};rows.push(row);console.log('ROYAL_RANKED_AGENDA_1024 '+JSON.stringify(row));
  }
 }
 assert.equal(rows.length,6);console.log('ROYAL_RANKED_AGENDA_SUMMARY '+JSON.stringify({planned:6,completeRoundtrips:rows.length,limitsUnchanged:true}));
});

test('Royal Integration IX: ranked discovery never bypasses an access-path authority denial',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(2,{admission:'grid'}),binding=input.document.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===input.requests.move.targetId);
 input.document.project.world.policies.rules.push({targetId:binding.targetId,actor:'automated',action:'reshape',decision:'deny'});
 const bytes=encodeUnitedAdmission(input.document,nwCreateStructureMeter(),'grid');
 for(const researchMovementAgenda of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0')});
  host.open(bytes);const base=host.view(),history=host.history();host.prepareJurisdiction();
  assert.throws(()=>host.previewCoordinated(input.requests.move),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 }
});

test('Royal Integration IX: a better repair still replaces a verified direct move',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(2,{columns:1,admission:'grid'});let control=null;
 for(const researchMovementAgenda of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated({...input.requests.move,dx:0,dy:8});
  assert.equal(review.strategy,'access');assert(review.attempts.some(a=>a.strategy==='direct'&&a.result==='verified'));assert(review.attempts.some(a=>a.strategy==='access'&&a.result==='verified'));
  const after=host.applyMove(review,review.effects.map(e=>e.id)),result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,apply:host.attemptWork().apply};
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  if(!control)control=result;else assert.deepEqual(result,control);
 }
});

test('Separate inactive F graph matches qualified detached F across all thirty small workflows and compiles without private hooks',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS,twoThousandOperationCases,runTwoThousandOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),{nwCreateInactiveFHost,buildInactiveFPreview,inactiveFInventory}=await import('../scripts/development/native-inactive-f.mjs'),{Script}=await import('node:vm'),{createHash}=await import('node:crypto'),sources=new Map(),rt=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS,{captureSource:(n,s)=>sources.set(n,s)}),inventory=await inactiveFInventory();assert.equal(inventory.modules.length,43);assert.deepEqual(inventory.changed,['world-access.js','world-geometry.js']);for(const row of inventory.modules){let source=sources.get(row.name);if(row.name==='acceleration-clock.js')source=source.replace(/\b(active|last|frozenScopes)\b/g,n=>({active:'nwAccelerationClockActive',last:'nwAccelerationClockLast',frozenScopes:'nwAccelerationFrozenScopes'}[n]));assert.equal(createHash('sha256').update(source).digest('hex'),row.sha256,row.name);}
 const html=await buildInactiveFPreview(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),saved=globalThis.__fCompiledCreate;assert(!html.includes('__nwTwoKHost'));assert(!html.includes('__nwTwoKResearch'));try{new Script(script.replace('\nnwMountPreview();\n})();','\nglobalThis.__fCompiledCreate=nwCreateEditorHost;\n})();')).runInThisContext();const input=await coronationFixture('compact',{buildings:32});for(const spec of twoThousandOperationCases(input)){const outcomes=[rt.create,nwCreateInactiveFHost,globalThis.__fCompiledCreate].map(create=>runTwoThousandOperation(create,input,spec));for(const x of outcomes){assert.equal(x.status,'passed',spec.id);assert.deepEqual(x.product,outcomes[0].product,spec.id);assert.deepEqual(x.effects,outcomes[0].effects,spec.id);assert.deepEqual(x.archive,outcomes[0].archive,spec.id);assert.deepEqual(x.work,outcomes[0].work,spec.id);assert.deepEqual(x.undoWork,outcomes[0].undoWork,spec.id);assert.deepEqual(x.redoWork,outcomes[0].redoWork,spec.id);}}}finally{if(saved===undefined)delete globalThis.__fCompiledCreate;else globalThis.__fCompiledCreate=saved;}
});

test('Inactive F native inventory scopes unwind budget and exception faults and retain pose/service authority',async()=>{
 const {nwCreateInactiveFHost}=await import('../scripts/development/native-inactive-f.mjs'),{observeAcceleration}=await import('../src/native/inactive-f/acceleration-clock.js'),{coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),{twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),input=await coronationFixture('compact',{buildings:32}),spec=twoThousandOperationCases(input).find(c=>c.id==='road-width');for(const phase of ['review','apply'])for(const fault of ['budget','exception']){let n=880000,hits=0;const h=nwCreateInactiveFHost({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),history=h.history(),injected=Error('Native F inventory fault');let r;if(phase==='apply')r=h.previewRoad(spec.request);assert.throws(()=>observeAcceleration(()=>phase==='review'?h.previewRoad(spec.request):h.applyMove(r,r.effects.map(e=>e.id)),{fault(kind,m){if(kind==='research-route-inventory-build'&&!hits++){if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}}}),e=>fault==='budget'?e.diagnostic?.code==='RESOURCE_EXHAUSTED':phase==='review'?e===injected:e.diagnostic?.code==='INTERNAL_VERIFICATION_DEFECT');assert(hits>0);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);r=h.previewRoad(spec.request);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);}
 for(const lock of ['pose','service']){const doc=structuredClone(input.document),id=input.requests.move.targetId,binding=doc.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);doc.project.world.policies.locks.push({targetId:lock==='pose'?id:binding.id,aspect:lock==='pose'?'pose':'function'});let n=890000;const h=nwCreateInactiveFHost({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(doc)));const before=h.view(),history=h.history();assert.throws(()=>h.previewCoordinated(input.requests.move),e=>['AUTHORITY_RESTRICTION','NO_VERIFIED_CANDIDATE'].includes(e.diagnostic?.code));assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}
});

// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Copy Caravan batch2: cold and warm1024 copies finish within unchanged limits with exact history',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=30000;
  const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=canonical(base.document.project),observations=[];
  assert.equal(h.preparationWork(),null);let preparation=null,review;
  for(const temperature of ['cold','warm']){
   const ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();review=ledger.observe(()=>h.previewReplication(input.requests.copy));
   const elapsedMs=performance.now()-start,work=h.attemptWork(),stats=ledger.stats();
   assert(work.review.success);assert.equal(work.review.limit,2000000);assert(work.review.spent<2000000);assert.equal(work.apply,null);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(canonical(h.view().document.project),before);
   assert.equal(stats.dropped,0);assert(h.preparationWork().success);assert.equal(h.preparationWork().kind,'scribe');assert(h.preparationWork().spent<2000000);
   if(temperature==='cold')preparation=h.preparationWork();else assert.equal(h.preparationWork(),preparation);
   observations.push({temperature,elapsedMs,preparation:temperature==='cold'?preparation:{reused:true,revision:preparation.revision},review:work.review,ledger:stats});
   if(temperature==='cold')h.cancelMove();
  }
  const warm=observations[1],events=warm.ledger.events,details=warm.ledger.detailByKind;
  assert.equal(warm.review.spent,observations[0].review.spent);
  for(const kind of ['review-candidate','review-proof','canonical'])assert(events.find(e=>e.kind===kind)?.success);
  assert(details['replication-provider-pruned'].calls>0);assert.equal(details['replication-route'].failed,0);
  const measured=events.filter(e=>e.parent===null).reduce((sum,e)=>sum+e.work,0),unattributedWork=warm.review.spent-measured;assert(unattributedWork>=0);
  const start=performance.now(),after=h.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=h.attemptWork();
  assert(work.apply.success);assert.equal(work.apply.limit,4000000);assert(work.apply.spent<4000000);assert(work.apply.scribe.reused>0);
  const project=after.document.project,bytes=canonical(project),ids=new Set([...base.document.project.world.entities,...base.document.project.world.relations].map(e=>e.id));
  assert.equal(review.effects.length,5);assert(review.effects.every(e=>e.action==='create'&&!ids.has(e.id)));
  for(const kind of ['entities','relations'])for(const record of base.document.project.world[kind])assert.deepEqual(project.world[kind].find(e=>e.id===record.id),record);
  assertUnitedRoadNetwork(project);const source=base.document.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),id=review.effects.find(e=>e.kind==='building').id;
  // Independent full-law walk under a fresh full-world grid, not the route cache.
  const m=nwCreateStructureMeter();withUnitedAdmissionGrid(m,()=>nwValidateRelationships(project,m));
  const copy=project.world.entities.find(e=>e.id===id);assert.deepEqual(copy.payload,source.payload);assert.equal(copy.geometry.transform.x,source.geometry.transform.x+input.requests.copy.dx);
  assert.deepEqual(canonical(decodeUnitedAdmission(h.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
  const undoWork=h.historyWork();assert.deepEqual(canonical(h.redo().document.project),bytes);const redoWork=h.historyWork();
  assert(undoWork.success&&redoWork.success);
  console.log('ROYAL_COPY_CARAVAN_OPTIMIZED '+JSON.stringify({source:process.env.GITHUB_SHA??null,environment:'node-fixed-editor',columns,buildings:input.counts.buildings,outcome:'complete-roundtrip',unattributedWarmReviewWork:unattributedWork,detailAccounting:'inclusive-overlapping-do-not-sum',observations,applyMs,work,undoWork,redoWork}));
 }
});

test('Royal Copy Caravan batch1: small fixed-editor copy matches independent full reference and exact history/archive',()=>{
 const input=unitedCityFixture(1,{columns:1,admission:'grid'});let n=30000;
 const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'}),h=create();
 h.open(input.bytes);const base=h.view(),history=h.history(),source=base.document.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),q=input.requests.copy;
 const measure=(ledger,run)=>{const start=performance.now(),result=ledger.observe(run);return {result,elapsedMs:performance.now()-start,ledger:ledger.stats()};};
 const preview=measure(nwCreateRoyalLedger({detail:true}),()=>h.previewReplication(q)),review=preview.result;
 assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert(h.preparationWork().success);
 assert.throws(()=>h.applyMove(review,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);
 const again=h.previewReplication(q);assert.deepEqual(again.effects,review.effects);
 const chosen=nwChooseReplication(base.document.project,q,nwCreateStructureMeter(2000000)),independent=nwBuildReviewedReplication(base.document.project,q,chosen.plan,nwCreateStructureMeter(4000000));
 nwVerifyReplicationDelta(base.document.project,independent.project,q,chosen.plan,independent.effects,nwCreateStructureMeter(4000000));
 assert.deepEqual(again.effects,independent.effects);
 const applied=measure(nwCreateRoyalLedger({detail:true}),()=>h.applyMove(again,again.effects.map(e=>e.id))),after=applied.result,project=after.document.project;
 assert.deepEqual(project,independent.project);const beforeIds=new Set([...base.document.project.world.entities,...base.document.project.world.relations].map(e=>e.id));
 assert.equal(again.effects.length,5);assert(again.effects.every(e=>e.action==='create'&&!beforeIds.has(e.id)));
 for(const kind of ['entities','relations'])for(const e of base.document.project.world[kind])assert.deepEqual(project.world[kind].find(x=>x.id===e.id),e);
 const copy=project.world.entities.find(e=>e.id===again.effects.find(e=>e.kind==='building').id),service=replicationAssertService(project,copy.id,source);
 assert.deepEqual(copy.geometry,{...source.geometry,transform:{...source.geometry.transform,x:source.geometry.transform.x+q.dx,y:source.geometry.transform.y+q.dy}});
 assert.deepEqual(copy.payload,source.payload);assert.notEqual(service.path.id,base.document.project.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===source.id).targetId);
 assertUnitedRoadNetwork(project);const bytes=nwCanonicalWorldBytes(project),work=h.attemptWork();
 assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),bytes);
 const undo=h.undo(),undoWork=h.historyWork();assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),bytes);const redoWork=h.historyWork();
 const reopened=create();reopened.open(h.save());assert.deepEqual(nwCanonicalWorldBytes(reopened.view().document.project),bytes);
 assert.equal(preview.ledger.dropped,0);assert.equal(applied.ledger.dropped,0);
 console.log('ROYAL_COPY_CARAVAN_REFERENCE '+JSON.stringify({source:process.env.GITHUB_SHA??null,environment:'node-fixed-editor',buildings:input.counts.buildings,outcome:'complete-roundtrip',freshRecords:again.effects.length,independentReference:true,sourcePreserved:true,access:true,history:true,saveReopen:true,preparation:h.preparationWork(),reviewMs:preview.elapsedMs,applyMs:applied.elapsedMs,work,undoWork,redoWork,reviewLedger:preview.ledger,applyLedger:applied.ledger}));
});

test('Royal Copy Caravan batch2: indexed provider search matches full reference for admitted and obstructed placements',()=>{
 for(const reverse of [false,true])for(const dx of [-40,-20,-1,1,20,40])for(const dy of [-20,0,20]){
  const {base,b}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx,dy};
  const ordered=reverse?{...base,world:{...base.world,entities:[...base.world.entities].reverse()}}:base;
  const outcomes=[];
  for(const inventory of [null,'bounds','grid']){
   try{outcomes.push({chosen:nwChooseReplication(ordered,q,nwCreateStructureMeter(2000000),null,inventory)});}
   catch(e){const diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;assert.notEqual(diagnostic.code,'RESOURCE_EXHAUSTED');outcomes.push({diagnostic});}
  }
  for(const result of outcomes.slice(1)){
   assert.equal(!!result.chosen,!!outcomes[0].chosen,JSON.stringify({dx,dy,outcomes}));
   if(result.chosen){
    assert.deepEqual(result.chosen.plan,outcomes[0].chosen.plan);
    for(const field of ['project','intent','effects'])assert.deepEqual(result.chosen.proposal[field],outcomes[0].chosen.proposal[field]);
    const replay=nwBuildReviewedReplication(ordered,q,result.chosen.plan,nwCreateStructureMeter(4000000),null,'grid');assert.deepEqual(replay.project,result.chosen.proposal.project);
    nwVerifyReplicationDelta(ordered,replay.project,q,result.chosen.plan,replay.effects,nwCreateStructureMeter(4000000));
   }else assert.equal(result.diagnostic.code,outcomes[0].diagnostic.code);
  }
 }
});

test('Royal Copy Caravan batch2: copy-first movement preparation shares one revision cap and resets on import',()=>{
 const input=unitedCityFixture(1,{admission:'grid'});let n=30000;
 const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}),copyFirst=create(),moveFirst=create();
 for(const h of [copyFirst,moveFirst])h.open(input.bytes);
 const base=copyFirst.view(),history=copyFirst.history();copyFirst.previewReplication(input.requests.copy);const light=copyFirst.preparationWork();
 assert.equal(light.kind,'scribe');copyFirst.cancelMove();copyFirst.previewCoordinated({...input.requests.move,dx:0,dy:1});const upgraded=copyFirst.preparationWork();
 moveFirst.previewCoordinated({...input.requests.move,dx:0,dy:1});const full=moveFirst.preparationWork();
 assert.equal(upgraded.kind,'district');assert(upgraded.spent>light.spent);assert.equal(upgraded.spent,full.spent);assert.equal(upgraded.remaining,6000000-upgraded.spent);
 assert.equal(copyFirst.view(),base);assert.deepEqual(copyFirst.history(),history);
 copyFirst.cancelMove();copyFirst.previewReplication(input.requests.copy);assert.equal(copyFirst.preparationWork(),upgraded);
 copyFirst.cancelMove();copyFirst.open(input.bytes);assert.equal(copyFirst.preparationWork(),null);copyFirst.previewReplication(input.requests.copy);assert.equal(copyFirst.preparationWork().kind,'scribe');
});

test('Royal Copy Caravan batch3:1024 refusal,consent,cancel and source protection preserve exact city and history',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=40000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});
  h.open(input.bytes);let base=h.view(),history=h.history(),bytes=canonical(base.document.project);const rows=[];
  const unchanged=()=>{assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(canonical(h.view().document.project),bytes);};
  const refusal=(guard,run,codes)=>{let diagnostic;assert.throws(run,e=>{diagnostic=nwGetDiagnostic(e);return codes.includes(diagnostic?.code)&&(diagnostic.code!=='RESOURCE_EXHAUSTED'||diagnostic.work.budget===2000000);});unchanged();rows.push({guard,code:diagnostic.code,passed:true});};
  refusal('overlapping destination',()=>h.previewReplication({...input.requests.copy,dx:1}),['NO_VERIFIED_CANDIDATE','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','RESOURCE_EXHAUSTED']);
  refusal('duplicate source',()=>h.previewReplication({...input.requests.copy,targetIds:[...input.requests.copy.targetIds,...input.requests.copy.targetIds]}),['INVALID_INPUT']);
  refusal('unsupported road',()=>h.previewReplication({...input.requests.copy,targetIds:[input.requests.split.targetId]}),['UNSUPPORTED_CAPABILITY']);
  let review=h.previewReplication(input.requests.copy);h.cancelMove();refusal('canceled review',()=>h.applyMove(review,review.effects.map(e=>e.id)),['STALE_REVIEW']);
  review=h.previewReplication(input.requests.copy);refusal('incomplete consent',()=>h.applyMove(review,review.effects.slice(1).map(e=>e.id)),['CONSENT_REQUIRED']);
  review=h.previewReplication(input.requests.copy);const replacement=h.previewReplication(input.requests.copy);refusal('superseded review',()=>h.applyMove(review,review.effects.map(e=>e.id)),['STALE_REVIEW']);h.cancelMove();
  const sourceId=input.requests.copy.targetIds[0],pathId=base.document.project.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===sourceId).targetId;
  for(const targetId of [sourceId,pathId]){
   const document=structuredClone(input.document);document.project.world.policies.locks.push({targetId,aspect:'existence'});
   const m=nwCreateStructureMeter();h.open(withUnitedAdmissionGrid(m,()=>nwEncodeNativeDocument(document,m)));base=h.view();history=h.history();bytes=canonical(base.document.project);
   refusal(targetId===sourceId?'protected source':'protected source access',()=>h.previewReplication(input.requests.copy),['AUTHORITY_RESTRICTION']);
  }
  assert(replacement.effects.length>0);console.log('ROYAL_COPY_CARAVAN_GUARDS '+JSON.stringify({columns,buildings:1024,rows}));
 }
});

test('Royal Copy Caravan batch3: repeated1024 clipboard copies retain exact bounded history,branch and archive',async()=>{
 const {nwCaptureClipboard,nwClipboardState}=await import('../src/native/preview-app.js');
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=40000;
  const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'}),h=create();h.open(input.bytes);
  const original=h.view(),sourceId=input.requests.copy.targetIds[0],source=original.document.project.world.entities.find(e=>e.id===sourceId),clipboard=nwCaptureClipboard(original,[sourceId]);
  assert.equal(nwClipboardState(clipboard,original),'ready');const states=[original.document.project],allIds=new Set([...states[0].world.entities,...states[0].world.relations].map(e=>e.id)),rows=[];
  for(const step of [0,24,48]){
   const before=h.view(),history=h.history(),q={...input.requests.copy,targetIds:clipboard.ids,dx:input.requests.copy.dx+step};
   const canceled=h.previewReplication(q);assert.equal(h.view(),before);h.cancelMove();assert.deepEqual(h.history(),history);assert.equal(nwClipboardState(clipboard,h.view()),'ready');
   const review=h.previewReplication(q);assert.deepEqual(review.effects,canceled.effects);const start=performance.now(),after=h.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,project=after.document.project;
   assert.equal(review.effects.length,5);assert(review.effects.every(e=>e.action==='create'&&!allIds.has(e.id)));for(const e of review.effects)allIds.add(e.id);
   for(const kind of ['entities','relations'])for(const e of before.document.project.world[kind])assert.deepEqual(project.world[kind].find(v=>v.id===e.id),e);
   const id=review.effects.find(e=>e.kind==='building').id,b=project.world.entities.find(e=>e.id===id);assert.deepEqual(b.payload,source.payload);assert.deepEqual(b.geometry,{...source.geometry,transform:{...source.geometry.transform,x:source.geometry.transform.x+q.dx,y:source.geometry.transform.y+q.dy}});
   assert.equal(nwClipboardState(clipboard,after),'ready');assertUnitedRoadNetwork(project);canonical(project);assert(h.history().bytes<=h.history().byteLimit);
   const work=h.attemptWork();assert(work.review.success&&work.apply.success);assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
   states.push(project);rows.push({step,applyMs,work:{review:work.review,apply:work.apply},history:h.history(),created:review.effects.map(e=>e.id)});
  }
  const action=(label,run)=>{try{return run();}catch(e){throw new Error('Copy history stage '+label,{cause:e});}};
  // Compact storage retains all three entries under the unchanged16MiB cap.
  assert.equal(h.history().undo,3);assert.equal(h.history().redo,0);assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16*1024*1024);
  const allocation=states[3].world.allocation,allocated=p=>({...p,world:{...p.world,allocation}});
  assert.deepEqual(action('undo third',()=>h.undo()).document.project,allocated(states[2]));assert.deepEqual(action('undo second',()=>h.undo()).document.project,allocated(states[1]));
  assert.deepEqual(action('undo first',()=>h.undo()).document.project,allocated(states[0]));
  const floor=h.view(),floorHistory=h.history();assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.view(),floor);assert.deepEqual(h.history(),floorHistory);
  assert.deepEqual(action('redo first',()=>h.redo()).document.project,allocated(states[1]));
  assert.deepEqual(action('redo second',()=>h.redo()).document.project,allocated(states[2]));assert.deepEqual(action('redo third',()=>h.redo()).document.project,states[3]);assert.equal(nwClipboardState(clipboard,h.view()),'ready');
  action('branch undo third',()=>h.undo());const branchBase=h.view(),q={...input.requests.copy,targetIds:clipboard.ids,dx:input.requests.copy.dx+48},review=h.previewReplication(q);
  assert(review.effects.every(e=>!allIds.has(e.id)));const branched=action('branch apply',()=>h.applyMove(review,review.effects.map(e=>e.id)));assert.equal(h.history().redo,0);
  assert.deepEqual(branched.document.project.world.entities.find(e=>e.id===sourceId),source);assert.equal(nwClipboardState(clipboard,branched),'ready');
  const archived=h.save(),archiveBytes=canonical(branched.document.project),reopened=create();action('archive reopen',()=>reopened.open(archived));assert.deepEqual(canonical(reopened.view().document.project),archiveBytes);assert.equal(nwClipboardState(clipboard,reopened.view()),'empty');
  assert.deepEqual(canonical(decodeUnitedAdmission(archived,nwCreateStructureMeter(),'grid').document.project),archiveBytes);
  const moved=h.previewCoordinated({...input.requests.move,dx:0,dy:1});const edited=action('source edit',()=>h.applyMove(moved,moved.effects.map(e=>e.id)));assert.equal(nwClipboardState(clipboard,edited),'changed');
  action('source undo',()=>h.undo());assert.equal(nwClipboardState(clipboard,h.view()),'ready');assert.deepEqual(canonical(h.view().document.project),archiveBytes);
  assert.notEqual(branchBase,branched);console.log('ROYAL_COPY_CARAVAN_REPEAT '+JSON.stringify({columns,initialBuildings:1024,copies:3,historyRetained:3,oldestEvicted:false,consumedIds:true,branchFresh:true,sourceEditInvalidates:true,undoRestoresClipboard:true,archive:true,replacementSessionClears:true,rows}));
 }
});

test('Royal Copy Caravan batch3: fixed-editor copy work exhaustion at Review,Apply and history is atomic and recoverable',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'}),rows=[];
 for(const stage of ['review-after-choice','review-verifier','apply-before-replay','apply-verifier','apply-canonical','apply-after-cache','history-canonical']){
  let n=40000,armed=null,hits=0;const h=create({entropy:()=>String(++n).padStart(32,'0'),calamity(at,m){if(at===armed){hits++;m.spend(m.snapshot().remaining+1);}}});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=nwCanonicalWorldBytes(base.document.project);let review;
  if(stage.startsWith('review')){
   armed=stage;assert.throws(()=>h.previewReplication(input.requests.copy),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  }else{
   review=h.previewReplication(input.requests.copy);
   if(stage==='history-canonical'){
    h.applyMove(review,review.effects.map(e=>e.id));const accepted=h.view(),acceptedHistory=h.history(),bytes=nwCanonicalWorldBytes(accepted.document.project);armed=stage;
    assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(h.view(),accepted);assert.deepEqual(h.history(),acceptedHistory);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
    armed=null;h.undo();const undone=h.view(),undoHistory=h.history();armed=stage;assert.throws(()=>h.redo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(h.view(),undone);assert.deepEqual(h.history(),undoHistory);
    armed=null;assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),bytes);assert.equal(hits,2);rows.push({stage,failures:hits,recovered:true});continue;
   }
   armed=stage;assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  }
  assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),before);
  armed=null;const next=h.previewReplication(input.requests.copy),after=h.applyMove(next,next.effects.map(e=>e.id));assert.equal(after.document.project.world.entities.length,base.document.project.world.entities.length+2);assert(h.attemptWork().apply.success);
  rows.push({stage,failures:hits,recovered:true});
 }
 console.log('ROYAL_COPY_CARAVAN_FAULTS '+JSON.stringify({fixedEditor:true,fixtureBuildings:8,rows}));
});

test('Royal Copy Caravan batch3: independent Apply rejects source and copied-record corruption without spending IDs',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});
 for(const target of ['source','copy']){
  let n=40000,armed=false;const h=create({entropy:()=>String(++n).padStart(32,'0'),applyTamper(next){
   if(!armed)return next;const project=structuredClone(next.project),id=target==='source'?input.requests.copy.targetIds[0]:next.effects.find(e=>e.kind==='building').id;
   project.world.entities.find(e=>e.id===id).payload.height++;return {...next,project};
  }});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=nwCanonicalWorldBytes(base.document.project),review=h.previewReplication(input.requests.copy);armed=true;
  assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),before);
  armed=false;const recovered=h.previewReplication(input.requests.copy);assert.deepEqual(recovered.effects,review.effects);h.applyMove(recovered,recovered.effects.map(e=>e.id));assert(h.attemptWork().apply.success);
 }
});

test('Royal Copy Caravan batch3: allocation-aware history rejects invalid counters,geometry and record schemas',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});
 for(const fault of ['counter','geometry','metadata']){
  let n=40000,armed=false,hits=0;const h=create({entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project){
   if(!armed||kind!=='target-law')return project;hits++;const altered=structuredClone(project);
   if(fault==='counter')altered.world.allocation.namespaces[0].highWater=0;
   else if(fault==='geometry')altered.world.entities.find(e=>e.kind==='building').geometry.polygons[0].outer[1].x=NaN;
   else altered.world.entities.find(e=>e.kind==='building').payload.functionalClass='invalid';
   return altered;
  }});
  h.open(input.bytes);for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});h.applyMove(r,r.effects.map(e=>e.id));}
  h.undo();const base=h.view(),history=h.history(),bytes=nwCanonicalWorldBytes(base.document.project);armed=true;
  assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
  armed=false;h.undo();assert(h.historyWork().success);assert(h.historyWork().proofReuse.allocationReused>0);h.redo();assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
 }
});

test('Royal Copy Caravan batch3: valid non-allocation differences retain full history law instead of matching counter-only proof',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});let n=40000,armed=false;
 const h=create({entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project){
  if(!armed||kind!=='target-law')return project;const altered=structuredClone(project);altered.world.entities.find(e=>e.kind==='building').payload.height++;return altered;
 }});
 h.open(input.bytes);const original=h.view().document.project;
 for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});h.applyMove(r,r.effects.map(e=>e.id));}
 h.undo();armed=true;const restored=h.undo(),work=h.historyWork();assert(work.success);assert(work.proofReuse.fallbacks>0);
 assert(work.scopes.find(s=>s.kind==='target-law').index.calls>0);
 // The hook changes only the verifier's input; publication retains the exact
 // target reconstructed from the independently authenticated private snapshot.
 assert.deepEqual(restored.document.project,{...original,world:{...original.world,allocation:restored.document.project.world.allocation}});
});

test('Royal Coronation sparse2K lifecycle evidence retains original budgets and original-law oracle',async()=>{
 const {measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('sparse');assert.equal(r.rows.length,6);assert.equal(r.admission.status,'passed');assert.equal(r.counts.buildings,2048);assert.equal(r.counts.entities,8191);assert.equal(r.counts.relations,8448);
 assert.equal(r.status,'partial');assert(r.rows.some(x=>x.status==='refused'));for(const x of r.rows){if(x.status==='refused'){assert.equal(x.diagnostic.code,'RESOURCE_EXHAUSTED');assert(x.atomic);assert(['review','apply'].includes(x.stage));}else{assert.equal(x.independent.status,'passed');assert(x.undoWork.success&&x.redoWork.success);}}
 console.log('ROYAL_CORONATION_NODE '+JSON.stringify(r));
});

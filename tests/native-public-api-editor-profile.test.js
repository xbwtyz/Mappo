// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Ratification: fixed editor profile owns revision preparation and1024 edit/history admission',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});
  for(const operation of ['direct','access','road-split','connector-split','copy']){
   let n=20000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});
   assert.equal(h.prepareJurisdiction,undefined);assert.equal(h.jurisdictionStats,undefined);
   const times={},measure=(key,run)=>{const start=performance.now();try{return run();}finally{times[key]=performance.now()-start;}};
   measure('open',()=>h.open(input.bytes));const base=h.view(),history=h.history(),before=canonical(base.document.project);
   assert.equal(h.preparationWork(),null);
   let review,transactionWork=null;
   {
    const q=operation==='copy'?input.requests.copy:['direct','access'].includes(operation)?{...input.requests.move,dx:operation==='access'?1:0,dy:operation==='direct'?1:0}:operation==='road-split'?input.requests.split:{operation:'road-split',targetId:input.bridges[0],distance:52};
    const preview=()=>operation==='copy'?h.previewReplication(q):['direct','access'].includes(operation)?h.previewCoordinated(q):h.previewRoad(q);
    review=measure('review',preview);const preparation=h.preparationWork();assert.equal(preparation.success,true);assert.equal(preparation.revision,base.revision);assert(preparation.spent<=6000000);
    assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
    // Cancel/review retains immutable baseline preparation on this revision.
    h.cancelMove();assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
    review=preview();assert.equal(h.preparationWork(),preparation);
    assert.throws(()=>h.applyMove(review,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);review=preview();
    const after=measure('apply',()=>h.applyMove(review,review.effects.map(e=>e.id))),project=after.document.project;
    assertUnitedRoadNetwork(project);const bytes=canonical(project);transactionWork=h.attemptWork();
    assert.deepEqual(canonical(decodeUnitedAdmission(measure('save',()=>h.save()),nwCreateStructureMeter(),'grid').document.project),bytes);
    const undo=measure('undo',()=>h.undo()),undoWork=h.historyWork();
    assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
    assert.deepEqual(canonical(measure('redo',()=>h.redo()).document.project),bytes);const redoWork=h.historyWork();
    for(const work of [h.attemptWork().review,h.attemptWork().apply,undoWork,redoWork]){assert(work.success);assert(work.spent<=work.limit);}
    // New accepted revision must prepare again, never reuse a candidate proof.
    const prior=h.preparationWork();h.previewCoordinated({...input.requests.move,dx:0,dy:1});assert.notEqual(h.preparationWork(),prior);assert.equal(h.preparationWork().revision,h.view().revision);h.cancelMove();
   }
   console.log('ROYAL_RATIFICATION_1024 '+JSON.stringify({columns,operation,outcome:review?'complete-roundtrip':'review-work-refusal',times,preparation:h.preparationWork(),work:transactionWork??h.attemptWork(),history:h.historyWork()}));
   h.open(input.bytes);assert.equal(h.preparationWork(),null);assert.equal(h.history().undo,0);
  }
 }
});

test('Royal Ratification: caller cannot select private editor research policy or proof authority',()=>{
 for(const options of [{editorProfile:Symbol('qualified-editor-profile')},{researchDoubleWork:true},{researchAccessRadius:100},{researchConnectedLocality:true},{researchGridSize:8},{researchMovementAgenda:true},{researchJurisdiction:true}])assert.throws(()=>nwCreateEditorHost(options),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,researchReplicationIndex:true,geometryMode:'adaptive-seal'}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Ratification: current manifest entity and selection ceilings match the approved structural policy',async()=>{
 const {readFile}=await import('node:fs/promises'),manifest=JSON.parse(await readFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.limits.entities,9216);assert.equal(manifest.limits.relations,10240);assert.equal(manifest.limits.reviewWork,2000000);assert.equal(manifest.limits.applyWork,4000000);
 let selections=0;const todo=[manifest];while(todo.length){const v=todo.pop();if(!v||typeof v!=='object')continue;if(v.properties?.targetIds?.maxItems>12){assert.equal(v.properties.targetIds.maxItems,9216);selections++;}todo.push(...Object.values(v));}assert.equal(selections,12);
});

test('I4 medium courtyard local grip fixture preserves all rings and exact anchored replay at both viewport sizes',async()=>{
 const {nwAreaHandleLayout,nwLocalScaleLayout,nwAxisScaleGrip,nwSampleAxisScale}=await import('../src/native/preview-handles.js');
 const {nwRenderPlan,nwWorldToScreen}=await import('../src/native/preview-renderer.js');
 const {api,host}=fixture();host.generate({preset:'medium',seed:42,name:'Grand Transformer Inspection'});
 const apply=q=>{const r=api.edit.preview(q,q.operation==='building-ring-add'?api.edit.vertexReference():undefined);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const b=api.world.getEntities('building')[0],outer=b.geometry.polygons[0].outer,x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 apply({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points});apply({operation:'rotate',targetIds:[b.id],angleDegrees:90});
 for(const {width,height} of [{width:1920,height:1080},{width:2560,height:720}]){
  const base=api.world.getSnapshot(),old=api.world.getEntity(b.id),render=nwRenderPlan(base.project),angle=old.geometry.transform.rotation;
  const pivot=nwAreaHandleLayout(render,[b.id],{x:0,y:0,zoom:1},1000,600).pivot,camera={...pivot,zoom:20};
  const layout=nwLocalScaleLayout(render,[b.id],camera,width,height,angle,pivot,true),handle=layout.handles.find(h=>h.edge==='e'),grip=nwAxisScaleGrip(layout,handle,camera,width,height,false);
  assert(grip.localFrame);assert.notDeepEqual(grip.pivot,pivot);
  const center=nwWorldToScreen(grip.pivot,camera,width,height),to={x:center.x+(handle.x-center.x)*.75,y:center.y+(handle.y-center.y)*.75},sample=nwSampleAxisScale(grip,handle,to);
  assert.deepEqual(sample,{factorX:.75,factorY:1});
  const q={operation:'scale',mode:'resize',targetIds:[b.id],...sample,axisSpace:'local',pivot:grip.pivot},review=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),base);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
  const after=api.world.getSnapshot(),next=api.world.getEntity(b.id),scale=v=>({x:v.x*.75||0,y:v.y});
  assert.deepEqual(next.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map(scale));assert.deepEqual(next.geometry.polygons[0].holes,[old.geometry.polygons[0].holes[0].map(scale)]);
  assert.equal(next.geometry.transform.rotation,angle);nwValidateRelationships(after.project);
  api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);apply(q);assert.deepEqual(api.world.getSnapshot().project,after.project);
 }
});

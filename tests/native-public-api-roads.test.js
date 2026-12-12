// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Open Kingdom: crossroads uses exact public review, consent and atomic road lifecycle',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);return {r,receipt:api.edit.apply(r.reviewId,r.effects.map(e=>e.id))};};
 const add=(x,y)=>commit({operation:'junction-create',x,y}).r.effects[0].id;
 const a=add(200,200),b=add(240,200),c=add(220,180),d=add(220,220),targetId=commit({operation:'road-create',startId:a,endId:b,width:6}).r.effects[0].id;
 const before=api.world.getSnapshot(),request={operation:'road-create-crossroads',targetId,startId:c,endId:d,width:4};
 assert(api.capabilities.includes('edit.roadCrossroads'));assert.throws(()=>api.edit.preview({...request,extra:true}),/exact crossroads intent/);
 const r=api.edit.preview(request);assert.deepEqual(api.world.getSnapshot(),before);assert.equal(r.effects.length,5);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getSnapshot().revision,before.revision+1);api.edit.undo();
 assert.deepEqual(api.world.getSnapshot().project.world.entities,before.project.world.entities);
});

test('Open Kingdom: explicit road merge through public API',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);return {r,receipt:api.edit.apply(r.reviewId,r.effects.map(e=>e.id))};};
 const target=api.world.getEntities('road')[0],split=commit({operation:'road-split',targetId:target.id,distance:24}).r;
 const targetId=split.effects.find(e=>e.kind==='junction').id,before=api.world.getSnapshot(),q={operation:'road-merge',targetId};
 assert(api.capabilities.includes('edit.roadMerge'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road merge/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);assert.equal(r.effects.filter(e=>e.action==='retire').length,2);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getEntity(targetId),null);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
});

test('Open Kingdom: road reshape through the public API, exact preview and consent',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
 const startId=commit({operation:'junction-create',x:200,y:200}),endId=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'road-create',startId,endId,width:6});
 const before=api.world.getSnapshot(),q={operation:'road-reshape',targetId,interior:[{x:220,y:215}]};
 assert(api.capabilities.includes('edit.roadReshape'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road reshape/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(r.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.deepEqual(api.world.getEntity(targetId).geometry.interior,[{x:220,y:215,z:0}]);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
});

test('Royal Curvature B3: native bent-road frontage uses public preview, consent, protection, history and archive replay',async()=>{
 const {api,host,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const q={operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1};
 const initial=api.world.getSnapshot(),bytes=p=>nwCanonicalWorldBytes(p),original=initial.project.world;
 const relation=p=>p.world.relations.find(r=>r.id===connectionId);
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const lock=api.edit.preview({operation:'policy',targetId:buildingId,kind:'lock',aspect:'function',enabled:true});commit(lock);
 const locked=api.world.getSnapshot();assert.throws(()=>indexed(api,q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(initial.project));
 const before=api.world.getSnapshot(),history=api.edit.history(),notices=[],off=api.events.on('worldChanged',e=>notices.push(e));
 let r=indexed(api,q);assert(Object.isFrozen(r)&&Object.isFrozen(r.effects));assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.cancel(r.reviewId);assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 r=indexed(api,q);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 r=indexed(api,q);assert.deepEqual(r.effects.map(e=>e.id).sort(),[buildingId,pathId,connectionId].sort());
 const receipt=commit(r),after=api.world.getSnapshot(),world=after.project.world,building=api.world.getEntity(buildingId),path=api.world.getEntity(pathId),edge=relation(after.project);
 assert.equal(receipt.revision,before.revision+1);assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,'left');
 const entryY=building.geometry.transform.y+building.payload.ports[0].point.y;
 assert.equal(edge.payload.targetPort.distance,24+entryY);
 assert.deepEqual(path.geometry.points,[{x:building.geometry.transform.x+building.payload.ports[0].point.x,y:entryY,z:0},{x:21,y:entryY,z:0}]);
 assert.deepEqual(world.allocation,original.allocation);
 assert.deepEqual(world.entities.filter(e=>e.id!==buildingId&&e.id!==pathId),original.entities.filter(e=>e.id!==buildingId&&e.id!==pathId));
 assert.deepEqual(world.relations.filter(e=>e.id!==connectionId),original.relations.filter(e=>e.id!==connectionId));
 nwValidateRelationships(after.project,nwCreateStructureMeter());
 assert.throws(()=>commit(r),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 await Promise.resolve();assert.equal(notices.length,1);assert.equal(notices[0].reason,'apply');
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(before.project));
 api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after.project));
 // Choose the north face next. Its departure is parallel to the second
 // segment; a valid route must turn before it can reach that segment.
 const next=indexed(api,{...q,edgeIndex:2});commit(next);
 const turned=api.world.getSnapshot(),turnedPath=api.world.getEntity(pathId),turnedEdge=relation(turned.project);
 assert(turnedPath.geometry.points.length>=3&&turnedPath.geometry.points.length<=4);
 assert.equal(turnedEdge.targetId,roadId);assert(turnedEdge.payload.targetPort.distance>24);
 nwValidateRelationships(turned.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after.project));
 api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(turned.project));
 const saved=api.world.exportArchive(),open=api.world.importArchive({text:saved,replace:true});
 assert.equal(open.reason,'open');assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(turned.project));
 assert.equal(api.edit.history().undo,0);assert.equal(api.edit.history().redo,0);
 off();assert.equal(host.view().revision,open.revision);
});

test('Royal Curvature C1a: explicit single-building access movement repairs a bent provider repeatedly through the public API',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const edge=p=>p.world.relations.find(r=>r.id===connectionId);
 // First move sideways from the original south-facing entrance. The
 // original road is bent but its first segment remains a valid provider.
 const first=api.world.getSnapshot(),r=api.edit.preview({operation:'translate-access',targetId:buildingId,dx:1,dy:0});
 assert.deepEqual(api.world.getSnapshot(),first);commit(r);
 let after=api.world.getSnapshot();
 assert.equal(edge(after.project).targetId,roadId);
 assert.equal(edge(after.project).payload.targetPort.distance,edge(first.project).payload.targetPort.distance+1);
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(first.project));
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 // Select the east face, then shift parallel to the later segment and
 // ensure the cumulative station is repaired rather than left stale.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1}));
 for(const dy of [1,-1,1]){
  const before=api.world.getSnapshot(),old=api.world.getEntity(buildingId);
  const q={operation:'translate-access',targetId:buildingId,dx:0,dy};
  const review=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
  assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
  commit(review);after=api.world.getSnapshot();
  assert.equal(api.world.getEntity(buildingId).geometry.transform.y,old.geometry.transform.y+dy);
  assert.equal(edge(after.project).targetId,roadId);
  assert.equal(edge(after.project).payload.targetPort.distance,edge(before.project).payload.targetPort.distance+dy);
  assert.deepEqual(after.project.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)),before.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)));
  assert.deepEqual(after.project.world.relations.filter(e=>e.id!==connectionId),before.project.world.relations.filter(e=>e.id!==connectionId));
  nwValidateRelationships(after.project,nwCreateStructureMeter());
 }
 // A parallel departure needs a turn; prove the shared route sampler is
 // also available to the explicit movement transaction after frontage.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:2}));
 const before=api.world.getSnapshot();
 commit(api.edit.preview({operation:'translate-access',targetId:buildingId,dx:0,dy:1}));
 after=api.world.getSnapshot();assert.equal(edge(after.project).targetId,roadId);
 assert(api.world.getEntity(pathId).geometry.points.length>=3);
 nwValidateRelationships(after.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(before.project));
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 const lock=api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true});commit(lock);
 const locked=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview({operation:'translate-access',targetId:buildingId,dx:0,dy:1}));
 assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Curvature C1b: building rotation and resize retain bent-road access through public transactions',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const original=api.world.getSnapshot().project,edge=p=>p.world.relations.find(r=>r.id===connectionId),states=[original];
 const transact=q=>{
  const before=api.world.getSnapshot(),review=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),before);
  assert(review.effects.some(e=>e.id===pathId));
  assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
  api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
  const after=api.world.getSnapshot().project;states.push(after);
  assert.equal(edge(after).targetId,roadId);
  assert.equal(edge(after).payload.targetPort.side,'left');
  assert.deepEqual(after.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.world.entities.filter(e=>![buildingId,pathId].includes(e.id)),before.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)));
  nwValidateRelationships(after,nwCreateStructureMeter());
  return after;
 };
 const rotated=transact({operation:'rotate',targetIds:[buildingId],angleDegrees:90,allowClearance:false});
 // Public rotation intent is degrees; the authoritative native pose is radians.
 assert.equal(api.world.getEntity(buildingId).geometry.transform.rotation,Math.PI/2);
 assert(edge(rotated).payload.targetPort.distance>24);
 const resized=transact({operation:'scale',mode:'resize',targetIds:[buildingId],factor:.75,pivot:{x:0,y:0}});
 assert.notEqual(edge(resized).payload.targetPort.distance,edge(rotated).payload.targetPort.distance);
 assert.notDeepEqual(api.world.getEntity(buildingId).geometry.polygons,original.world.entities.find(e=>e.id===buildingId).geometry.polygons);
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(resized));
});

test('Royal Curvature C1c: simultaneous building movement repairs two exclusive routes on a stationary bent provider',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture(true);
 const targetIds=api.world.getEntities('building').map(e=>e.id).sort(),base=api.world.getSnapshot(),states=[base.project];
 const paths=api.world.getEntities('accessPath').map(e=>e.id),connections=base.project.world.relations.filter(r=>r.kind==='connection').map(r=>r.id);
 assert.equal(targetIds.length,2);assert.equal(paths.length,2);assert.equal(connections.length,2);
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const edge=(p,id)=>p.world.relations.find(r=>r.id===id);
 const q={operation:'group-translate',targetIds,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,directOnly:true}));assert.deepEqual(api.world.getSnapshot(),base);
 let canceled=api.edit.preview(q);api.edit.cancel(canceled.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 for(const dx of [1,-1,1]){
  const request={...q,dx},before=api.world.getSnapshot(),r=api.edit.preview(request);
  assert.equal(r.strategy,'same-provider');assert.deepEqual(api.world.getSnapshot(),before);
  assert.deepEqual(r.effects.map(e=>e.id).sort(),[...targetIds,...paths,...connections].sort());
  commit(r);const after=api.world.getSnapshot().project;states.push(after);
  for(const id of connections){
   assert.equal(edge(after,id).targetId,roadId);
   assert.equal(edge(after,id).payload.targetPort.distance,edge(before.project,id).payload.targetPort.distance+dx);
   assert.equal(edge(after,id).payload.targetPort.side,edge(before.project,id).payload.targetPort.side);
  }
  const plan={strategy:'same-provider'};
  assert.deepEqual(nwVerifyGroupMovementDelta(before.project,after,request,plan,r.effects,nwCreateStructureMeter()),r.effects);
  const forged=structuredClone(after);forged.world.relations.find(e=>e.id===connectionId).payload.targetPort.distance+=1;
  assert.throws(()=>nwVerifyGroupMovementDelta(before.project,forged,request,plan,r.effects,nwCreateStructureMeter()));
  // Station insertion order is not a semantic change. Retain refusal for
  // altered locator kind or extra fields instead of discarding them.
  const reordered=structuredClone(after),reorderedEdge=reordered.world.relations.find(e=>e.id===connectionId);
  const {kind,distance,side}=reorderedEdge.payload.targetPort;
  reorderedEdge.payload.targetPort={distance,kind,side};
  assert.deepEqual(nwVerifyGroupMovementDelta(before.project,reordered,request,plan,r.effects,nwCreateStructureMeter()),r.effects);
  for(const station of [{distance,kind:'endpoint',side},{distance,kind,side,extra:true}]){
   const bad=structuredClone(after);bad.world.relations.find(e=>e.id===connectionId).payload.targetPort=station;
   assert.throws(()=>nwVerifyGroupMovementDelta(before.project,bad,request,plan,r.effects,nwCreateStructureMeter()),/unexpected repaired relation semantics/);
  }
  assert.throws(()=>nwVerifyGroupMovementDelta(before.project,after,request,plan,r.effects.slice(1),nwCreateStructureMeter()));
  assert.deepEqual(after.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.world.entities.filter(e=>![...targetIds,...paths].includes(e.id)),before.project.world.entities.filter(e=>![...targetIds,...paths].includes(e.id)));
  nwValidateRelationships(after,nwCreateStructureMeter());
 }
 // Relocate one entrance to the later segment, then move both consumers.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1}));states.push(api.world.getSnapshot().project);
 const before=api.world.getSnapshot(),review=api.edit.preview({...q,dx:0,dy:1});commit(review);
 const after=api.world.getSnapshot().project;states.push(after);
 assert.equal(edge(after,connectionId).payload.targetPort.distance,edge(before.project,connectionId).payload.targetPort.distance+1);
 assert(edge(after,connectionId).payload.targetPort.distance>24);
 nwValidateRelationships(after,nwCreateStructureMeter());
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after));
 commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q));assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Freedom of Movement: 250 m public translation and access recovery',()=>{
 const {api}=fixture(),commit=q=>{const before=api.world.getSnapshot(),r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const parcels=api.world.getEntities('parcel').slice(0,2),p=parcels[0],p2=parcels[1];
 const bytes=()=>nwCanonicalWorldBytes(api.world.getSnapshot().project),start=bytes();
 for(const operation of ['translate','translate-direct']){
  commit({operation,targetId:p.id,dx:250,dy:0});
  assert.equal(api.world.getEntity(p.id).geometry.polygons[0].outer[0].x,p.geometry.polygons[0].outer[0].x+250);
  api.edit.undo();assert.deepEqual(bytes(),start);
 }
 commit({operation:'group-translate',targetIds:[p.id,p2.id],dx:250,dy:0});
 for(const old of parcels)assert.equal(api.world.getEntity(old.id).geometry.polygons[0].outer[0].x,old.geometry.polygons[0].outer[0].x+250);
 api.edit.undo();assert.deepEqual(bytes(),start);
 const building=api.world.getEntities('building')[0],world=api.world.getSnapshot().project.world;
 const binding=world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
 const originalRoad=api.world.getEntity(connection.targetId),a=api.world.getEntity(originalRoad.payload.startId).geometry.position,z=api.world.getEntity(originalRoad.payload.endId).geometry.position;
 const j1=commit({operation:'junction-create',x:a.x+250,y:a.y}).effects[0].id,j2=commit({operation:'junction-create',x:z.x+250,y:z.y}).effects[0].id;
 const remote=commit({operation:'road-create',startId:j1,endId:j2,width:originalRoad.payload.width}).effects[0].id;
 const before=bytes(),request={operation:'translate-access',targetId:building.id,dx:250,dy:0};
 const reviewed=api.edit.preview(request);assert.deepEqual(bytes(),before);api.edit.cancel(reviewed.reviewId);
 for(const operation of ['translate-access','translate']){
  const r=commit({...request,operation});assert(r.effects.every(e=>!['create','retire'].includes(e.action)));
  assert.equal(api.world.getEntity(building.id).geometry.transform.x,building.geometry.transform.x+250);
  assert.equal(api.world.getSnapshot().project.world.relations.find(e=>e.id===connection.id).targetId,remote);
  nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());const after=bytes();
  api.edit.undo();assert.deepEqual(bytes(),before);api.edit.redo();assert.deepEqual(bytes(),after);api.edit.undo();
 }
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 for(const operation of ['translate','translate-direct','translate-access','translate-adaptive'])assert(nwManifestAccepts(manifest.operations.find(o=>o.operation===operation).requestSchema,{...request,operation}));
 commit({operation:'policy',targetId:building.id,kind:'lock',aspect:'pose',enabled:true});const locked=bytes();
 assert.throws(()=>api.edit.preview(request));assert.deepEqual(bytes(),locked);
});

test('Royal Curvature C2a: detached road-dependent repair preserves a continuing terminal and rebuilds an invalid route',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const fixtureBase=api.world.getSnapshot().project;
 const run=(base,interior)=>{
  const before=structuredClone(base),old=base.world.entities.find(e=>e.id===roadId),next={...old,geometry:{...old.geometry,interior}};
  const changes=nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter());
  const project={...base,world:{...base.world,entities:base.world.entities.map(e=>e.id===roadId?next:changes.entityChanges.get(e.id)||e),relations:base.world.relations.map(r=>changes.relationChanges.get(r.id)||r)}};
  nwValidateRelationships(project,nwCreateStructureMeter());
  assert.deepEqual(base,before);
  assert.deepEqual(nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter()),changes);
  assert.throws(()=>nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.deepEqual(project.world.allocation,base.world.allocation);
  assert.deepEqual(project.world.entities.filter(e=>![roadId,pathId].includes(e.id)),base.world.entities.filter(e=>![roadId,pathId].includes(e.id)));
  assert.deepEqual(project.world.relations.filter(e=>e.id!==connectionId),base.world.relations.filter(e=>e.id!==connectionId));
  return {changes,project,old,next};
 };
 // Change the segment hosting the original south-facing access.
 const repaired=run(fixtureBase,[{x:24,y:-2,z:0}]);
 assert(repaired.changes.entityChanges.has(pathId));assert(repaired.changes.relationChanges.has(connectionId));
 assert.deepEqual(repaired.changes.effects.map(e=>e.id).sort(),[pathId,connectionId].sort());
 const edge=repaired.project.world.relations.find(r=>r.id===connectionId);
 assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,'left');
 const locked=structuredClone(fixtureBase);locked.world.policies.locks.push({targetId:pathId,aspect:'geometry'});
 assert.throws(()=>nwRepairReshapedRoadDependents(locked,repaired.old,repaired.next,nwCreateStructureMeter()),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 // Keep the later vertical segment physically identical; only its prefix
 // length changes. Preserve the path record and remap its station.
 const review=indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1});
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const base=api.world.getSnapshot().project,oldEdge=base.world.relations.find(r=>r.id===connectionId);
 const retained=run(base,[{x:12,y:-4,z:0},{x:24,y:0,z:0}]);
 assert.equal(retained.changes.entityChanges.size,0);
 assert.deepEqual(retained.changes.effects,[{id:connectionId,kind:'connection',action:'rebind',actor:'automated'}]);
 const newEdge=retained.project.world.relations.find(r=>r.id===connectionId);
 assert(Math.abs(newEdge.payload.targetPort.distance-oldEdge.payload.targetPort.distance-(2*Math.hypot(12,4)-24))<1e-9);
 assert.equal(newEdge.targetId,roadId);assert.equal(newEdge.payload.targetPort.side,oldEdge.payload.targetPort.side);
 assert.deepEqual(retained.project.world.entities.find(e=>e.id===pathId),base.world.entities.find(e=>e.id===pathId));
});

test('Royal Curvature C2b: whole road reshape and interior control point edit repair identical dependent access',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const initial=api.world.getSnapshot(),base=initial.project,bytes=p=>nwCanonicalWorldBytes(p);
 const whole={operation:'road-reshape',targetId:roadId,interior:[{x:24,y:-2}]};
 const point={operation:'path-point-move',targetId:roadId,pointIndices:[1],dx:0,dy:-2};
 const reservation=nwReserveRoadEdit(base,whole),a=nwBuildRoadEdit(base,whole,reservation),b=nwBuildPathPointEdit(base,point);
 assert.deepEqual(bytes(a.project),bytes(b.project));assert.deepEqual(a.effects,b.effects);
 assert.deepEqual(a.effects.map(e=>e.id).sort(),[roadId,pathId,connectionId].sort());
 assert.deepEqual(nwVerifyRoadEditDelta(base,a.project,whole,reservation,a.effects),a.effects);
 assert.deepEqual(nwVerifyPathPointDelta(base,b.project,point,b.effects),b.effects);
 for(const [verify,proposal] of [[(p,e)=>nwVerifyRoadEditDelta(base,p,whole,reservation,e),a],[(p,e)=>nwVerifyPathPointDelta(base,p,point,e),b]]){
  const forged=structuredClone(proposal.project);forged.world.relations.find(e=>e.id===connectionId).payload.targetPort.distance+=1;
  assert.throws(()=>verify(forged,proposal.effects),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
  assert.throws(()=>verify(proposal.project,proposal.effects.filter(e=>e.id!==pathId)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 }
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 let review=api.edit.preview(whole);assert.deepEqual(api.world.getSnapshot(),initial);
 api.edit.cancel(review.reviewId);assert.deepEqual(api.world.getSnapshot(),initial);
 review=api.edit.preview(whole);assert.throws(()=>api.edit.apply(review.reviewId,[roadId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),initial);
 commit(api.edit.preview(whole));const reshaped=api.world.getSnapshot().project;
 assert.deepEqual(bytes(reshaped),bytes(a.project));
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(base));
 review=indexed(api,point);assert.deepEqual(review.effects,a.effects);commit(review);
 assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(reshaped));
 assert.deepEqual(api.world.getEntity(buildingId),base.world.entities.find(e=>e.id===buildingId));
 const insert={operation:'path-point-insert',targetId:roadId,segmentIndex:1,fraction:.5};
 // The added collinear point is on the unserved later segment.
 const originalEdge=reshaped.world.relations.find(r=>r.id===connectionId);
 const inserted=indexed(api,insert);
 assert.deepEqual(inserted.effects,[{id:roadId,kind:'road',action:'reshape',actor:'manual'}]);
 commit(inserted);assert.equal(api.world.getEntity(roadId).geometry.interior.length,2);
 assert.deepEqual(api.world.getEntity(pathId),reshaped.world.entities.find(e=>e.id===pathId));
 assert.deepEqual(api.world.getSnapshot().project.world.relations.find(r=>r.id===connectionId),originalEdge);
 const deleted=indexed(api,{operation:'path-point-delete',targetId:roadId,pointIndices:[2]});
 assert.deepEqual(deleted.effects,inserted.effects);commit(deleted);
 const restored=api.world.getSnapshot().project;assert.deepEqual(bytes(restored),bytes(reshaped));
 api.edit.undo();api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(restored));
 const save=api.world.exportArchive();api.world.importArchive({text:save,replace:true});
 assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(restored));
 commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
 const locked=api.world.getSnapshot(),reverse={...whole,interior:[{x:24,y:0}]};
 assert.throws(()=>api.edit.preview(reverse),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.throws(()=>indexed(api,{...point,dy:2}),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Highways A1: public reviewed width edit and exact preservation',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
 const startId=commit({operation:'junction-create',x:200,y:200}),endId=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'road-create',startId,endId,width:6});
 const before=api.world.getSnapshot(),q={operation:'road-width',targetId,width:9};
 assert(api.capabilities.includes('edit.roadWidth'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road width/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert.deepEqual(r.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const expected=structuredClone(before.project);expected.world.entities.find(e=>e.id===targetId).payload.width=9;
 assert.deepEqual(api.world.getSnapshot().project,expected);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,expected);
});

test('Royal Highways A2: exact station and dependent terminal preservation for straight and bent served roads',()=>{
 for(const bent of [false,true])for(const connected of [false,true]){
  const {api,roadId,pathId}=nwApiBentFrontageFixture(true);
  if(!bent){
   const archive=JSON.parse(api.world.exportArchive()),w=archive.project.world,road=w.entities.find(e=>e.id===roadId);
   road.geometry.interior=[];w.entities.find(e=>e.id===road.payload.endId).geometry.position={x:48,y:0,z:0};
   nwValidateRelationships(archive.project,nwCreateStructureMeter());
   api.world.importArchive({text:JSON.stringify(archive),replace:true});
  }
  if(connected){
   const road=api.world.getEntity(roadId),endId=road.payload.endId,end=api.world.getEntity(endId).geometry.position;
   const j=api.edit.preview({operation:'junction-create',x:end.x+(bent?0:40),y:end.y+(bent?40:0)});api.edit.apply(j.reviewId,j.effects.map(e=>e.id));
   const r=api.edit.preview({operation:'road-create',startId:endId,endId:j.effects[0].id,width:4});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  }
  const before=api.world.getSnapshot(),base=before.project,road=api.world.getEntity(roadId),connections=base.world.relations.filter(r=>r.kind==='connection'&&r.targetId===roadId);
  assert.equal(connections.length,2);
  const paths=connections.map(r=>r.sourceId),commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),bytes=p=>nwCanonicalWorldBytes(p);
  const q={operation:'road-width',targetId:roadId,width:road.payload.width+.2};
  const res=nwReserveRoadEdit(base,q),proposal=nwBuildRoadEdit(base,q,res);
  assert.deepEqual(nwVerifyRoadEditDelta(base,proposal.project,q,res,proposal.effects),proposal.effects);
  assert.deepEqual(proposal.effects.map(e=>e.id).sort(),[roadId,...paths].sort());
  assert.deepEqual(proposal.project.world.relations,base.world.relations);
  assert.deepEqual(proposal.project.world.allocation,base.world.allocation);
  assert.deepEqual(proposal.project.world.entities.filter(e=>e.id!==roadId&&!paths.includes(e.id)),base.world.entities.filter(e=>e.id!==roadId&&!paths.includes(e.id)));
  for(const edge of connections){
   const old=base.world.entities.find(e=>e.id===edge.sourceId),next=proposal.project.world.entities.find(e=>e.id===edge.sourceId),terminal=edge.payload.sourcePort.end==='start'?0:old.geometry.points.length-1;
   assert.notDeepEqual(next.geometry.points[terminal],old.geometry.points[terminal]);
   assert.deepEqual(next.geometry.points.filter((_,i)=>i!==terminal),old.geometry.points.filter((_,i)=>i!==terminal));
  }
  const forged=structuredClone(proposal.project);forged.world.relations.find(r=>r.id===connections[0].id).payload.targetPort.distance+=1;
  assert.throws(()=>nwVerifyRoadEditDelta(base,forged,q,res,proposal.effects),/relation delta/);
  let review=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(review.reviewId);
  review=api.edit.preview(q);assert.throws(()=>api.edit.apply(review.reviewId,[roadId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
  assert.deepEqual(api.world.getSnapshot(),before);
  commit(api.edit.preview(q));assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(proposal.project));
  api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(base));api.edit.redo();
  const narrow={...q,width:road.payload.width-.2};commit(api.edit.preview(narrow));
  const after=api.world.getSnapshot().project;assert.deepEqual(after.world.relations,base.world.relations);
  api.world.importArchive({text:api.world.exportArchive(),replace:true});assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after));
  commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
  const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
  api.edit.undo();
  const authored=JSON.parse(api.world.exportArchive());authored.project.world.entities.find(e=>e.id===pathId).origin='authored';
  api.world.importArchive({text:JSON.stringify(authored),replace:true});
  const unsupported=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/exclusive procedural/);assert.deepEqual(api.world.getSnapshot(),unsupported);
 }
});

test('Royal Highways B1: rigid bent road translation, isolated junction reshape and served access repair',()=>{
 const {api,roadId,pathId,buildingId,connectionId}=nwApiBentFrontageFixture();
 const commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const before=api.world.getSnapshot(),road=api.world.getEntity(roadId);
 const q={operation:'translate',targetId:roadId,dx:0,dy:-.2};
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert(r.effects.some(e=>e.id===pathId));assert(r.effects.some(e=>e.id===roadId));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const moved=api.world.getSnapshot();
 assert.deepEqual(api.world.getEntity(roadId).geometry.interior,road.geometry.interior.map(p=>({...p,y:p.y-.2||0})));
 assert.deepEqual(api.world.getEntity(buildingId),before.project.world.entities.find(e=>e.id===buildingId));
 assert.equal(moved.project.world.relations.find(e=>e.id===connectionId).targetId,roadId);
 nwValidateRelationships(moved.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 const end=api.world.getEntity(road.payload.endId),junction={operation:'translate-direct',targetId:end.id,dx:0,dy:1};
 commit(junction);assert.deepEqual(api.world.getEntity(roadId),road);
 assert.equal(api.world.getEntity(end.id).geometry.position.y,end.geometry.position.y+1);
 assert.deepEqual(api.world.getEntity(pathId),before.project.world.entities.find(e=>e.id===pathId));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 commit({operation:'policy',targetId:roadId,kind:'lock',aspect:'geometry',enabled:true});const locked=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview(q));assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Highways B1: 250m rigid bent road translation and rotation, exact root delta and history',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const startId=commit({operation:'junction-create',x:200,y:200}).effects[0].id,endId=commit({operation:'junction-create',x:240,y:200}).effects[0].id;
 const targetId=commit({operation:'road-create',startId,endId,width:6}).effects[0].id;
 commit({operation:'road-reshape',targetId,interior:[{x:220,y:215}]});
 const base=api.world.getSnapshot().project,road=api.world.getEntity(targetId);
 commit({operation:'translate-direct',targetId,dx:250,dy:0});
 assert.deepEqual(api.world.getEntity(targetId).geometry.interior,[{x:470,y:215,z:0}]);
 assert.equal(api.world.getEntity(startId).geometry.position.x,450);
 assert.equal(api.world.getEntity(endId).geometry.position.x,490);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
 commit({operation:'rotate',targetIds:[targetId],angleDegrees:90});
 const turned=api.world.getEntity(targetId);
 assert.notDeepEqual(turned.geometry.interior,road.geometry.interior);
 assert.deepEqual(api.world.getEntity(targetId).payload,road.payload);
 nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

test('Royal Highways B2: connected bent roads translate once, rotate atomically and preserve unselected incident interiors',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const junction=(x,y)=>commit({operation:'junction-create',x,y}).effects[0].id;
 const a=junction(200,200),b=junction(240,200),c=junction(280,200),d=junction(320,200);
 const road=(startId,endId,x,y)=>{const targetId=commit({operation:'road-create',startId,endId,width:6}).effects[0].id;commit({operation:'road-reshape',targetId,interior:[{x,y}]});return targetId;};
 const r1=road(a,b,220,215),r2=road(b,c,260,215),r3=road(c,d,300,215),ids=[r1,r2,b];
 const base=api.world.getSnapshot(),q={operation:'group-translate',targetIds:ids,dx:0,dy:250,directOnly:true};
 const all={...q,targetIds:[r1,r2,r3,b]};
 const p=api.edit.preview(all);assert.deepEqual(api.world.getSnapshot(),base);assert.equal(p.effects.filter(e=>e.id===b).length,1);
 api.edit.apply(p.reviewId,p.effects.map(e=>e.id));const moved=api.world.getSnapshot().project;
 for(const id of [r1,r2,r3])assert.deepEqual(api.world.getEntity(id).geometry.interior,base.project.world.entities.find(e=>e.id===id).geometry.interior.map(v=>({...v,y:v.y+250})));
 assert.equal(api.world.getEntity(b).geometry.position.y,450);
 assert.deepEqual(moved.world.allocation,base.project.world.allocation);api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,moved);api.edit.undo();
 commit({...q,dy:-2});assert.equal(api.world.getEntity(b).geometry.position.y,198);
 assert.deepEqual(api.world.getEntity(r3),base.project.world.entities.find(e=>e.id===r3));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 commit({operation:'rotate',targetIds:[r1,r2,r3,b],angleDegrees:90});
 const turned=api.world.getSnapshot().project;assert.notDeepEqual(turned,base.project);nwValidateRelationships(turned,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 commit({operation:'policy',targetId:r2,kind:'lock',aspect:'geometry',enabled:true});const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(all));assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Highways B2: co-translated bent provider and consumer retain exact route and cumulative station',()=>{
 const {api,roadId,buildingId,pathId,connectionId}=nwApiBentFrontageFixture();
 const base=api.world.getSnapshot().project,path=api.world.getEntity(pathId),road=api.world.getEntity(roadId),q={operation:'group-translate',targetIds:[roadId,buildingId],dx:250,dy:0,directOnly:true};
 const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.deepEqual(api.world.getEntity(pathId).geometry.points,path.geometry.points.map(p=>({...p,x:p.x+250})));
 assert.deepEqual(api.world.getEntity(roadId).geometry.interior,road.geometry.interior.map(p=>({...p,x:p.x+250})));
 assert.deepEqual(api.world.getSnapshot().project.world.relations.find(e=>e.id===connectionId),base.world.relations.find(e=>e.id===connectionId));
 nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

test('Royal Playground public generation and reset preserve explicit mode, native archive and history',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={preset:'medium',seed:42,name:'Road Playground',mode:'roads-only',replace:true};
 for(const bad of [{...q,mode:'unknown'},{...q,replace:false},{...q,extra:true}])assert.throws(()=>api.world.generate(bad));
 assert.deepEqual(api.world.getSnapshot(),before);
 api.world.generate(q);const base=api.world.getSnapshot(),roads=api.world.getEntities('road');
 assert.equal(roads.length,7);assert(roads.some(r=>r.geometry.interior.length));assert(roads.some(r=>!r.geometry.interior.length));
 for(const kind of ['parcel','building','accessPath'])assert.equal(api.world.getEntities(kind).length,0);
 const ids=base.project.world.entities.filter(e=>['road','junction'].includes(e.kind)).map(e=>e.id),r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:250,dy:0});
 api.edit.apply(r.reviewId,apiApprove(r));const moved=api.world.getSnapshot();assert.equal(api.edit.history().undo,1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,moved.project);
 api.world.reset({replace:true});assert.equal(api.edit.history().undo,0);assert.notEqual(api.world.getSnapshot().project.world.id,base.project.world.id);
 assert.deepEqual(api.world.getEntities('road').map(e=>e.geometry),roads.map(e=>e.geometry));
 const archived=api.world.getSnapshot().project,text=api.world.exportArchive();
 api.world.importArchive({text,replace:true});assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(archived));
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
 api.world.generate({preset:'small',seed:42,name:'Ordinary City',replace:true});assert.equal(api.world.getEntities('building').length,8);
});

test('Royal junction weld API: exact consent, fixed replay, retained identities and atomic history',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,apiApprove(r));return r.effects.find(e=>e.action==='create')?.id;};
 const junction=(x,y)=>commit({operation:'junction-create',x,y});
 const a=junction(200,200),targetId=junction(220,200),sourceId=junction(230,210),b=junction(250,210),c=junction(230,230);
 const original=commit({operation:'road-create',startId:a,endId:targetId,width:6}),r1=commit({operation:'road-create',startId:sourceId,endId:b,width:6}),r2=commit({operation:'road-create',startId:c,endId:sourceId,width:6});
 commit({operation:'road-reshape',targetId:r1,interior:[{x:240,y:214}]});
 const before=api.world.getSnapshot(),history=api.edit.history(),q={operation:'junction-weld',sourceId,targetId},road=api.world.getEntity(r1);
 assert(api.capabilities.includes('edit.junctionWeld'));
 for(const bad of [{...q,extra:true},{...q,sourceId:targetId},{...q,targetId:b}])assert.throws(()=>api.edit.preview(bad));
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 const canceled=api.edit.preview(q);api.edit.cancel(canceled.reviewId);
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert.deepEqual(r.effects.map(e=>[e.id,e.action]).sort(),[[sourceId,'retire'],[r1,'reshape'],[r2,'reshape']].sort());
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.filter(e=>e.id!==sourceId).map(e=>e.id)),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.apply(r.reviewId,apiApprove(r));const after=api.world.getSnapshot();
 assert.equal(api.world.getEntity(sourceId),null);assert.deepEqual(api.world.getEntity(r1),{...road,payload:{...road.payload,startId:targetId}});
 assert.equal(api.world.getEntity(r2).payload.endId,targetId);assert.deepEqual(api.world.getEntity(original),before.project.world.entities.find(e=>e.id===original));
 assert.deepEqual(after.project.world.allocation,before.project.world.allocation);assert.deepEqual(after.project.world.relations,before.project.world.relations);
 assert.equal(api.edit.history().undo,history.undo+1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 const text=api.world.exportArchive();api.world.importArchive({text,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
});

test('Royal junction weld API refuses served source roads and protected destination',()=>{
 const {api}=fixture(),j=api.world.getEntities('junction'),served=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview({operation:'junction-weld',sourceId:j[0].id,targetId:j.at(-1).id}),e=>e.diagnostic?.code==='CANDIDATE_UNSUPPORTED');
 assert.deepEqual(api.world.getSnapshot(),served);
 const commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,apiApprove(r));return r.effects.find(e=>e.action==='create')?.id;};
 const a=commit({operation:'junction-create',x:200,y:200}),b=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'junction-create',x:190,y:220});
 commit({operation:'road-create',startId:a,endId:b,width:6});commit({operation:'policy',kind:'lock',targetId,aspect:'function',enabled:true});
 const before=api.world.getSnapshot(),history=api.edit.history();
 assert.throws(()=>api.edit.preview({operation:'junction-weld',sourceId:a,targetId}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
});

test('atomic group retirement preserves survivors, requires exact consent and supports one-step history',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),bs=api.world.getEntities('building').slice(0,2),p=api.world.getEntities('parcel')[0],ids=[...bs.map(b=>b.id),p.id];
 const q={operation:'group-retire',targetIds:ids},r=api.edit.preview(q);
 assert.deepEqual(api.world.getSnapshot(),base);assert.equal(host.history().undo,0);
 assert.deepEqual(r.effects.filter(e=>e.actor==='manual').map(e=>e.id).sort(),[...ids].sort());
 assert(r.effects.every(e=>e.action==='retire'));assert.equal(r.effects.filter(e=>e.kind==='accessPath').length,2);
 api.edit.cancel(r.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 const next=api.edit.preview({...q,targetIds:[...ids].reverse()});assert.deepEqual(next.effects,r.effects);
 assert.throws(()=>api.edit.apply(next.reviewId,next.effects.slice(1).map(e=>e.id)),/consent/);assert.deepEqual(api.world.getSnapshot(),base);
 const fresh=api.edit.preview(q);api.edit.apply(fresh.reviewId,fresh.effects.map(e=>e.id));
 const after=api.world.getSnapshot(),removed=new Set(fresh.effects.map(e=>e.id));
 assert.deepEqual(after.project.world.entities,base.project.world.entities.filter(e=>!removed.has(e.id)));
 assert.deepEqual(after.project.world.relations,base.project.world.relations.filter(e=>!removed.has(e.id)));
 assert.deepEqual(after.project.world.allocation,base.project.world.allocation);assert.equal(host.history().undo,1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
});

test('group retirement refuses protected or surviving dependencies and admits explicitly selected topology closure',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),w=base.project.world,roads=api.world.getEntities('road'),road=roads[0],j=road.payload.startId;
 const served=w.relations.filter(e=>e.kind==='connection'&&e.targetId===road.id);
 assert(served.length>0);
 const consumers=served.map(e=>w.relations.find(b=>b.kind==='access-binding'&&b.targetId===e.sourceId).sourceId);
 const p=api.world.getEntities('parcel')[0].id;
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[road.id,p]}),/dependen/);
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[j,p]}),/incident road/);
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[p,p]}),/duplicate/);
 assert.deepEqual(api.world.getSnapshot(),base);
 const q={operation:'group-retire',targetIds:[road.id,...consumers]},r=api.edit.preview(q);
 assert(r.effects.some(e=>e.id===road.id));assert(!r.effects.some(e=>e.kind==='junction'));
 api.edit.cancel(r.reviewId);
 const lock=api.edit.preview({operation:'policy',kind:'lock',targetId:consumers[0],aspect:'existence',enabled:true});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/protected/);assert.deepEqual(api.world.getSnapshot(),locked);
 api.world.generate({preset:'small',seed:42,name:'Retire roads',mode:'roads-only',replace:true});
 const roadBase=api.world.getSnapshot(),network=roadBase.project.world.entities.filter(e=>['road','junction'].includes(e.kind)),all={operation:'group-retire',targetIds:network.map(e=>e.id)},review=api.edit.preview(all);
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));assert.equal(api.world.getEntities('road').length,0);assert.equal(api.world.getEntities('junction').length,0);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,roadBase.project);
});

test('public independent scaling commits through canonical API',()=>{
 const {api,host}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],q={operation:'scale',mode:'resize',targetIds:[p.id],factorX:.5,factorY:.75,pivot:{x:0,y:0}};
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot();
 assert.deepEqual(api.world.getEntity(p.id).geometry.polygons[0].outer,p.geometry.polygons[0].outer.map(v=>({x:v.x*.5,y:v.y*.75})));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);assert.equal(host.history().undo,1);
});

test('local-axis capability and optional manifest field agree with public review admission',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),building=api.world.getEntities('building')[0];
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX:.5,factorY:.75,axisSpace:'local'};
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 assert(api.capabilities.includes('edit.localAxisScale'));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,q));
 const r=api.edit.preview(q);assert.equal(r.intent.axisSpace,'local');assert.deepEqual(api.world.getSnapshot(),base);api.edit.cancel(r.reviewId);
});

test('Royal Liberation public review supports explicit disconnect and reconnect with exact consent',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),b=api.world.getEntities('building')[0],request=operation=>({operation,targetId:b.id});
 assert(api.capabilities.includes('edit.accessService'));
 let review=api.edit.preview(request('access-disconnect'));assert.equal(review.effects.length,4);assert.deepEqual(review.connectivity,{mode:'permissive',authorizedLossIds:[review.intent.targetId]});assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.cancel(review.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 review=api.edit.preview(request('access-disconnect'));api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const off=api.world.getSnapshot().project;assert(!off.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===b.id));
 assert.deepEqual(api.world.getEntity(b.id),b);
 const on=api.edit.preview(request('access-reconnect'));api.edit.apply(on.reviewId,on.effects.map(e=>e.id));
 assert(api.world.getSnapshot().project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===b.id));
});

test('Unification opt-in movement remains backward compatible and is forwarded to the reviewed host',()=>{
 const {api,host}=fixture(),b=api.world.getEntities('building')[0],base=host.view();
 const q={operation:'translate',targetId:b.id,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/invalid allowAccessLoss/);
 const strict=api.edit.preview(q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const permissive=api.edit.preview({...q,allowAccessLoss:true});assert.equal(permissive.intent.allowAccessLoss,true);assert.equal(host.view(),base);
 assert(!Object.hasOwn(strict,'connectivity'));assert.deepEqual(permissive.connectivity,{mode:'permissive',authorizedLossIds:[]});assert(Object.isFrozen(permissive.connectivity.authorizedLossIds));
 assert.equal(permissive.strategy,strict.strategy);assert.deepEqual(permissive.effects,strict.effects);
 api.edit.apply(permissive.reviewId,permissive.effects.map(e=>e.id));
});

test('U-06 public group connectivity opt-in is normalized, strict defaults unchanged',()=>{
 const {host,api}=fixture(),base=host.view(),ids=api.world.getEntities('building').filter(e=>e.geometry.transform.y>0).slice(0,2).map(e=>e.id),q={operation:'group-translate',targetIds:ids,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/invalid allowAccessLoss/);
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:true,directOnly:true}),/direct-only/);
 const strict=api.edit.preview(q);api.edit.cancel(strict.reviewId);
 const r=api.edit.preview({...q,allowAccessLoss:true});
 assert.equal(r.intent.allowAccessLoss,true);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});
 assert.deepEqual(r.effects,strict.effects);assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(host.history().undo,1);
});

test('U-07 transformation API normalizes opt-in and leaves default strict',()=>{
 const {api,host}=fixture(),base=host.view(),b=api.world.getEntities('building')[0];
 for(const q of [{operation:'rotate',targetIds:[b.id],angleDegrees:10},{operation:'scale',mode:'resize',targetIds:[b.id],factor:.8}]){
  assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/access loss permission/);
  const strict=api.edit.preview(q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
  const r=api.edit.preview({...q,allowAccessLoss:true});
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');assert.equal(host.view(),base);api.edit.cancel(r.reviewId);
 }
});

test('U-08A public road and junction movement accepts connectivity opt-in',()=>{
 const {api,host}=fixture(),base=host.view(),road=api.world.getEntities('road')[0];
 for(const targetId of [road.id,road.payload.endId]){
  const r=api.edit.preview({operation:'translate',targetId,dx:0,dy:1,allowAccessLoss:true});
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');assert.equal(host.view(),base);api.edit.cancel(r.reviewId);
 }
});

test('U-08D1: public polygon lifecycle opt-in matches manifest and keeps strict default',()=>{
 const {api,host}=fixture(),base=host.view(),parcel=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,{...q,allowAccessLoss:true}));
 const strict=indexed(api,q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const review=indexed(api,{...q,allowAccessLoss:true});assert.equal(review.intent.allowAccessLoss,true);assert.deepEqual(review.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.equal(host.view(),base);
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));assert.notEqual(host.view(),base);
});

test('U-08D2: public indexed frontage on a disconnected building creates no access or new loss',()=>{
 const {api}=fixture(),b=api.world.getEntities('building')[0],cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});
 api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));const base=api.world.getSnapshot().project,q={operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1,allowAccessLoss:true};
 const r=indexed(api,q);assert.deepEqual(r.effects,[{id:b.id,kind:'building',action:'rebind',actor:'manual'}]);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot().project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);assert.deepEqual(api.world.getEntity(b.id).geometry,b.geometry);
});

test('U-08D3: indexed combined frontage edits on disconnected roots remain public and atomic',()=>{
 const {api}=fixture(),b=api.world.getEntities('building')[0],cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});
 api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));const base=api.world.getSnapshot().project;
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:b.id,polygonIndex:0,ringIndex:0,vertexIndex:0},dx:0,dy:.25},replacementEdge:2,allowAccessLoss:true};
 const r=indexed(api,q);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.deepEqual(r.effects,[{id:b.id,kind:'building',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot().project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

test('U-09A connectivity policy discovery matches every manifest operation and stays immutable',()=>{
 const {api,host}=fixture(),base=host.view(),policy=api.edit.connectivityPolicy();
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url),'utf8'));
 const supported=[...new Set(manifest.operations.filter(o=>Object.hasOwn(o.requestSchema.properties,'allowAccessLoss')).map(o=>o.operation))].sort();
 assert.deepEqual([...policy.permissiveOperations].sort(),supported);
 assert.deepEqual(policy,{defaultMode:'strict',optInField:'allowAccessLoss',permissiveOperations:policy.permissiveOperations,explicitDisconnectOperation:'access-disconnect'});
 assert(api.capabilities.includes('edit.connectivityPolicy'));assert(Object.isFrozen(policy)&&Object.isFrozen(policy.permissiveOperations));
 assert.notEqual(api.edit.connectivityPolicy(),policy);assert.equal(host.view(),base);
});

test('U-09A public connectivity admission rejects unsupported and malformed flags before dispatch',()=>{
 const {api,host}=fixture(),base=host.view(),road=api.world.getEntities('road')[0],b=api.world.getEntities('building')[0],q={operation:'translate',targetId:b.id,dx:1,dy:0};
 for(const flag of [true,false])for(const operation of ['road-width','junction-create','translate-direct','access-disconnect','path-point-move']){
  assert.throws(()=>api.edit.preview({operation,targetId:road.id,width:road.payload.width,x:200,y:200,allowAccessLoss:flag}),e=>e.diagnostic.code==='UNSUPPORTED_CAPABILITY');
 }
 for(const value of [undefined,null,0,'true'])assert.throws(()=>api.edit.preview({...q,allowAccessLoss:value}),e=>e.diagnostic.code==='INVALID_INPUT');
 const getter={...q};Object.defineProperty(getter,'allowAccessLoss',{enumerable:true,get(){throw Error('getter executed');}});
 assert.throws(()=>api.edit.preview(getter),e=>e.diagnostic.code==='INVALID_INPUT');
 const parcel=api.world.getEntities('parcel')[0];assert.throws(()=>api.edit.preview({...q,targetId:parcel.id,allowAccessLoss:true}),e=>e.diagnostic.code==='UNSUPPORTED_CAPABILITY');
 const strict=api.edit.preview({...q,allowAccessLoss:false});assert(!Object.hasOwn(strict,'connectivity'));assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const permissive=api.edit.preview({...q,allowAccessLoss:true});assert.deepEqual(permissive.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.deepEqual(strict.effects,permissive.effects);api.edit.cancel(permissive.reviewId);
 assert.equal(host.view(),base);
});

test('CW-3 widening repairs actually obstructed unrelated access without retiring or reassigning records',()=>{
 const {api,roadId,pathId,buildingId,connectionId,targetId}=cw3ObstructionFixture();
 const before=api.world.getSnapshot(),base=before.project,q={operation:'road-width',targetId,width:5};
 const res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
 assert.deepEqual(out.effects.map(e=>e.id).sort(),[targetId,pathId,connectionId].sort());
 assert.deepEqual(out.project.world.allocation,base.world.allocation);
 assert.deepEqual(out.project.world.entities.filter(e=>![pathId,targetId].includes(e.id)),base.world.entities.filter(e=>![pathId,targetId].includes(e.id)));
 const edge=out.project.world.relations.find(r=>r.id===connectionId),old=base.world.relations.find(r=>r.id===connectionId);
 assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,old.payload.targetPort.side);
 assert.notEqual(edge.payload.targetPort.distance,old.payload.targetPort.distance);
 assert.deepEqual(out.project.world.relations.filter(r=>r.id!==connectionId),base.world.relations.filter(r=>r.id!==connectionId));
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 let r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(r.reviewId);
 r=api.edit.preview(q);assert.throws(()=>api.edit.apply(r.reviewId,[targetId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 commit(api.edit.preview(q));assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(out.project));
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(base));api.edit.redo();
 api.world.importArchive({text:api.world.exportArchive(),replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(out.project));
});

test('CW-3 protected or authored obstructed access refuses the entire width edit',()=>{
 const {api,pathId,targetId}=cw3ObstructionFixture(),q={operation:'road-width',targetId,width:5};
 const r=api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
 api.edit.undo();
 const archive=JSON.parse(api.world.exportArchive());archive.project.world.entities.find(e=>e.id===pathId).origin='authored';
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 const authored=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/exclusive procedural/);assert.deepEqual(api.world.getSnapshot(),authored);
});

test('DC-5 public crossroads consent, fixed replay, group parity, history and archive',()=>{
 const {api,host}=fixture(),archive=JSON.parse(api.world.exportArchive()),ids=nwDc5Fixture(archive);
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 const before=api.world.getSnapshot(),q={operation:'translate',targetId:ids.targetId,dx:0,dy:20};
 assert(api.capabilities.includes('edit.dynamicCrossroads'));
 const r=api.edit.preview(q);assert.equal(r.strategy,'dynamic-crossroads');assert.equal(r.effects.filter(e=>e.action==='create').length,3);assert(r.work<=2000000);
 assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.cancel(r.reviewId);
 const group=api.edit.preview({operation:'group-translate',targetIds:[ids.targetId,ids.start],dx:0,dy:20});
 assert.equal(group.strategy,'dynamic-crossroads');api.edit.cancel(group.reviewId);
 assert.throws(()=>api.edit.preview({operation:'group-translate',targetIds:[ids.targetId,ids.start],dx:0,dy:20,directOnly:true}));assert.deepEqual(api.world.getSnapshot(),before);
 const bad=api.edit.preview(q);assert.throws(()=>api.edit.apply(bad.reviewId,[ids.targetId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.deepEqual(api.world.getSnapshot(),before);
 const good=api.edit.preview(q);assert.deepEqual(good.effects,r.effects);
 api.edit.apply(good.reviewId,good.effects.map(e=>e.id));const after=api.world.getSnapshot();
 assert.equal(after.project.world.entities.length,before.project.world.entities.length+3);
 assert.deepEqual(api.world.getEntity(ids.pathId).geometry.points,[{x:72,y:35,z:0},{x:72,y:23,z:0}]);
 assert(host.attemptWork().apply.spent<=4000000);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project.world.entities,before.project.world.entities);assert.deepEqual(api.world.getSnapshot().project.world.relations,before.project.world.relations);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 api.world.importArchive({text:api.world.exportArchive(),replace:true});assert.deepEqual(api.world.getSnapshot().project,after.project);
});

test('Royal Roadbuilder public request creates standalone and existing-node-connected roads',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={operation:'road-draw',nodes:[{x:300,y:300},{x:340,y:300}],width:6};
 assert(api.capabilities.includes('edit.roadDraw'));
 const r=api.edit.preview(q);assert.equal(r.effects.length,3);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(r.reviewId);
 const next=api.edit.preview(q);api.edit.apply(next.reviewId,next.effects.map(e=>e.id));
 const j=api.world.getEntities('junction').find(e=>e.geometry.position.x===340&&e.geometry.position.y===300);
 const tail=api.edit.preview({operation:'road-draw',nodes:[{junctionId:j.id},{x:380,y:300}],width:6});
 assert.equal(tail.effects.length,2);api.edit.apply(tail.reviewId,tail.effects.map(e=>e.id));
 assert(api.world.getEntities('road').some(e=>e.payload.startId===j.id));
});

test('RC-5D optimized Apply: genuine late failures preserve accepted world and history',async()=>{
 const create=await calamityHostFactory();for(const geometryMode of ['adaptive-apply','adaptive-seal']){let n=0,armed=null,kind=null;
 const injected=new Error('optimized Apply fault');
 const host=create({geometryMode,factMode:'warm',entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-01T00:00:00.000Z',calamity(stage,m){if(stage!==armed)return;if(kind==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}});
 host.generate({preset:'large',seed:42,name:'Apply Treasury Calamity'});
 const q={operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6};
 const initial=host.previewRoad(q);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();
 const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project),rows=[];
 for(const stage of ['apply-verifier','apply-canonical','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
  armed=null;const r=host.previewRoad(q);armed=stage;kind=fault;
  const expected=fault==='budget'?'RESOURCE_EXHAUSTED':stage==='apply-verifier'||stage==='apply-canonical'?'INTERNAL_VERIFICATION_DEFECT':null;
  assert.throws(()=>host.applyMove(r,r.effects.map(e=>e.id)),e=>expected?nwGetDiagnostic(e)?.code===expected:e===injected);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const work=host.attemptWork();assert.equal(work.apply.success,false);assert(work.apply.spent<=work.apply.limit);assert(work.indexApply.scopes>0);
  assert.equal(host.isReviewCurrent(r),false);assert.throws(()=>host.applyMove(r,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  rows.push({stage,fault,work:work.apply.spent,index:work.indexApply});
 }
 armed=null;
 const denied=host.previewRoad(q);assert.throws(()=>host.applyMove(denied,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 host.redo();host.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
 const r=host.previewRoad(q);host.applyMove(r,r.effects.map(e=>e.id));assert(host.attemptWork().indexApply.filtered>0);nwValidateRelationships(host.view().document.project);assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
 console.log('ROYAL_APPLY_CALAMITY '+JSON.stringify({geometryMode,cases:rows.length,rows,atomic:true,recovered:true}));
 }
});

test('RP-2 Royal Vault: alternating atomic publication, old checkpoint compatibility and independent valid fallback',()=>{
 const {api,host}=fixture(),store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},vault=nwCreateRecoverySlot(()=>storage);
 const key=NW_CHECKPOINT_KEY,alt=NW_CHECKPOINT_ALTERNATE_KEY,first=host.save(),project=host.view().document.project;
 store.set(key,new TextDecoder().decode(first));assert.deepEqual(vault.read(),first);assert.equal(vault.readInfo().generation,0);
 const parcel=api.world.getEntities('parcel')[0];
 const move=()=>{const r=api.edit.preview({operation:'translate',targetId:parcel.id,dx:1,dy:0});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return host.save();};
 const second=move();assert.deepEqual(vault.write(second),{generation:1,valid:2});assert.deepEqual(vault.read(),second);assert.deepEqual(vault.readInfo(true).bytes,first);
 const third=move(),before=[...store],originalSet=storage.setItem;
 for(const reason of ['quota','interrupted before atomic publication']){
  storage.setItem=()=>{throw Error(reason);};assert.throws(()=>vault.write(third),e=>e.message===reason);assert.deepEqual([...store],before);assert.deepEqual(vault.read(),second);assert.deepEqual(vault.readInfo(true).bytes,first);
 }
 storage.setItem=originalSet;
 assert.throws(()=>vault.write(new TextEncoder().encode('corrupt input')));assert.deepEqual([...store],before);
 assert.deepEqual(vault.write(third),{generation:2,valid:2});assert.deepEqual(vault.read(),third);assert.deepEqual(vault.readInfo(true).bytes,second);
 const latest=store.get(key);store.set(key,'corrupt newest');assert.deepEqual(vault.readInfo(),{bytes:second,generation:1,source:'fallback',damaged:1});assert.throws(()=>vault.readInfo(true),/previous valid/);
 const fourth=move();assert.deepEqual(vault.write(fourth),{generation:2,valid:2});assert.deepEqual(vault.read(),fourth);assert.deepEqual(vault.readInfo(true).bytes,second);
 const stable=host.view(),backup=api.world.exportArchive(),raw=store.get(key);
 storage.getItem=k=>{if(k===alt)throw Error('storage unavailable');return store.get(k)??null;};assert.throws(()=>vault.write(first),/unavailable/);assert.equal(store.get(key),raw);assert.throws(()=>vault.read(),/unavailable/);
 storage.getItem=k=>store.get(k)??null;store.set(key,'corrupt');store.set(alt,'corrupt');assert.throws(()=>vault.read(),/No valid/);assert.equal(host.view(),stable);
 vault.clear();assert.equal(vault.read(),null);assert.equal(store.size,0);api.world.importArchive({text:backup,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(stable.document.project));
 assert.notDeepEqual(nwCanonicalWorldBytes(project),nwCanonicalWorldBytes(stable.document.project));assert.equal(typeof latest,'string');
});

test('RP-2 Royal Vault: disconnected draft, accepted-only save and stale review after restore',()=>{
 const {api,host}=fixture(),store=new Map(),vault=nwCreateRecoverySlot(()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}));
 const b=api.world.getEntities('building').find(e=>e.payload.functionalClass==='access-required'),r=api.edit.preview({operation:'access-disconnect',targetId:b.id});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const accepted=host.view(),parcel=api.world.getEntities('parcel')[0],pending=api.edit.preview({operation:'translate',targetId:parcel.id,dx:1,dy:0});
 vault.write(host.save());assert.equal(host.view(),accepted);
 api.world.importArchive({text:new TextDecoder().decode(vault.read()),replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(accepted.document.project));assert.equal(host.history().undo,0);
 assert.throws(()=>api.edit.apply(pending.reviewId,pending.effects.map(e=>e.id)),/stale/i);
 assert.throws(()=>nwValidateRelationships(host.view().document.project,nwCreateStructureMeter(),{strictConnectivity:true}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
});

test('Royal Coronation complex2K lifecycle evidence retains original budgets and original-law oracle',async()=>{
 const {measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('complex');assert.equal(r.rows.length,6);assert.equal(r.admission.status,'passed');assert.equal(r.counts.buildings,2048);assert.equal(r.counts.entities,8191);assert.equal(r.counts.relations,8448);
 assert.equal(r.status,'passed');for(const x of r.rows){assert.equal(x.status,'passed');assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);assert(x.undoWork.success&&x.redoWork.success);assert.equal(x.undoWork.limit,4000000);assert.equal(x.redoWork.limit,4000000);}
 console.log('ROYAL_CORONATION_NODE '+JSON.stringify(r));
});

test('RS-06 road contact is advisory across movement, tangent, junction, split, reopening and width refusal',async()=>{
 const {rs06City}=await import('../scripts/development/royal-stewardship-rs06-city.mjs');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const {nwDiagnosticExplanation}=await import('../src/native/preview-diagnostics.js');
 const city=rs06City(),host=nwCreateEditorHost(),ids=city.project.world.entities.map(e=>e.id),targetId=ids[5];
 const open=d=>host.open(new TextEncoder().encode(JSON.stringify(d)));
 const move=dy=>host.previewCoordinated({targetId,dx:0,dy,allowClearance:false,allowReconstruction:false});
 const apply=r=>host.applyMove(r,r.effects.map(e=>e.id));
 open(city);
 const base=host.view(),before=host.history();
 const {nwRoadReviewContact}=await import('../src/native/engine/world-road-edit.js');
 const {nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js');
 const meter=nwCreateStructureMeter(4);meter.spend(3);
 const partial=nwRoadReviewContact({project:city.project,effects:[{kind:'road',id:targetId}]},meter);
 assert.deepEqual(partial,{incomplete:true,work:1});assert.equal(meter.snapshot().remaining,0);
 for(const [dy,contact] of [[-5,false],[-6+1e-12,false],[-6,true],[-6-1e-12,true],[-9,true]]){
  const r=move(dy);
  assert.deepEqual(r.roadContact?.ids,contact?[targetId,ids[2]]:undefined);
  assert.deepEqual(r.effects.map(e=>e.id),ids.slice(3));
  assert.equal(host.view(),base);host.cancelMove();assert.deepEqual(host.history(),before);
 }
 const cross=rs06City();
 cross.project.world.entities[5].geometry.interior=[{x:50,y:6,z:0}];
 open(cross);assert.deepEqual(move(-3).roadContact.ids,[targetId,ids[2]]);host.cancelMove();
 const safe=host.view();assert.throws(()=>move(-7),e=>e.diagnostic.code==='NO_VERIFIED_CANDIDATE'&&e.diagnosticCauses.some(d=>d.code==='GEOMETRIC_CONFLICT'&&d.message.includes('road intersection')));assert.equal(host.view(),safe);
 open(city);apply(move(-9));const shifted=host.view().document.project;
 host.undo();assert.deepEqual(host.view().document.project,base.document.project);host.redo();assert.deepEqual(host.view().document.project,shifted);
 host.open(host.save());const reopened=host.view(),history=host.history();assert.deepEqual(reopened.document.project,shifted);
 assert.throws(()=>host.previewRoad({operation:'road-width',targetId,width:4.01}),e=>{
  assert.equal(e.diagnostic.code,'GEOMETRIC_CONFLICT');assert.deepEqual(e.diagnostic.affectedRecordIds,[targetId,ids[2]]);
  const issue=nwDiagnosticExplanation(e.diagnostic);assert.match(issue.title,/Road #6.*Road #3/);assert.match(issue.fix,/apart/);return true;
 });
 assert.equal(host.view(),reopened);assert.deepEqual(host.history(),history);
 open(city);const split=host.previewRoad({operation:'road-split',targetId,distance:50});
 assert.equal(split.roadContact,undefined);apply(split);
 const widen=host.previewRoad({operation:'road-width',targetId,width:4.01});
 assert.equal(widen.roadContact,undefined);apply(widen);
});

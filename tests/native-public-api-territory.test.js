import {NW_LIMITS} from '../src/native/world-structure.js';
// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('RL-1 public settlement and region authoring preserves world, contents, exact consent and archive',()=>{
 const {api,host}=fixture(),base=host.view().document.project,bounds={minX:5000,minY:5000,maxX:5100,maxY:5100};
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const r=api.edit.preview({operation:'container-create',containerKind:'settlement',...bounds});
 assert.equal(host.view().document.project,base);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const created=apply({operation:'container-create',containerKind:'settlement',...bounds}),id=created.effects[0].id;
 assert.equal(api.world.getEntities('settlement').length,2);assert.equal(host.view().document.project.world.id,base.world.id);
 apply({operation:'container-reshape',targetId:id,...bounds,maxX:5120});
 const region=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 assert.equal(api.world.getEntity(region).payload.role,'conceptual');assert.deepEqual(host.view().document.project.world.relations,base.world.relations);
 const original=api.world.getEntities('region').find(e=>e.id!==region),old=host.view().document.project;
 const retired=apply({operation:'container-retire',targetId:original.id}),now=host.view().document.project,incident=old.world.relations.filter(r=>r.sourceId===original.id||r.targetId===original.id);
 assert(incident.length);assert.deepEqual(retired.effects.map(e=>e.id).sort(),[original.id,...incident.map(r=>r.id)].sort());
 assert.deepEqual(now.world.entities,old.world.entities.filter(e=>e.id!==original.id));assert.deepEqual(now.world.relations,old.world.relations.filter(r=>!incident.some(x=>x.id===r.id)));
 api.edit.undo();assert.deepEqual(host.view().document.project,old);api.edit.redo();assert.deepEqual(host.view().document.project,now);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(now));
 assert.throws(()=>api.edit.preview({operation:'container-create',containerKind:'parcel',...bounds}),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({operation:'container-retire',targetId:id,allowAccessLoss:true}),e=>e.diagnostic?.code==='UNSUPPORTED_CAPABILITY');
});

test('RL-2: polygon land commands preserve unrelated records, reject invalid shapes and replay exact boundaries',()=>{
 const {api,host}=fixture(),base=host.view().document.project,polygons=[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}];
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 for(const q of [{operation:'land-create-polygon'},{operation:'container-create-polygon',containerKind:'settlement'},{operation:'container-create-polygon',containerKind:'region'}]){
  const before=host.view().document.project,r=api.edit.preview({...q,polygons});
  assert.equal(host.view().document.project,before);assert.equal(r.effects.length,1);
  const id=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)).effects[0].id;
  assert.deepEqual(api.world.getEntity(id).geometry.polygons,polygons);
  assert.deepEqual(host.view().document.project.world.entities.filter(e=>e.id!==id),before.world.entities);
  const changed=structuredClone(polygons);changed[1].outer[1].x+=5;changed[1].outer[2].x+=5;
  const op=q.operation.startsWith('land')?'land-reshape-polygon':'container-reshape-polygon';
  const prior=host.view().document.project;apply({operation:op,targetId:id,polygons:changed});const after=host.view().document.project;
  assert.deepEqual(api.world.getEntity(id).geometry.polygons,changed);
  api.edit.undo();assert.deepEqual(host.view().document.project,prior);api.edit.redo();assert.deepEqual(host.view().document.project,after);
  // Redo may reconstruct the accepted view; capture its actual identity before refusal.
  const replayedView=host.view();
  const bad=structuredClone(changed);bad[0].outer.reverse();assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:bad}));assert.equal(host.view(),replayedView);
  const overlap=structuredClone(changed);overlap[1]=structuredClone(overlap[0]);assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:overlap}));
  const outside=structuredClone(changed);outside[0].holes[0]=outside[0].holes[0].map(p=>({x:p.x+1000,y:p.y}));assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:outside}));
  assert.equal(host.view(),replayedView);assert.deepEqual(host.view().document.project,after);
 }
 const accepted=host.view().document.project;assert.deepEqual(accepted.world.relations,base.world.relations);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(accepted));
});

test('RL-2B: exact area classification, coincident and hole boundaries, concavity, multipart and distant coordinates',()=>{
 const rect=(x,y,w,h)=>[{outer:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],holes:[]}];
 const land=rect(0,0,20,20);land[0].holes=[rect(5,5,10,10)[0].outer.reverse()];
 const check=(a,b,c)=>assert.equal(nwCensusClassify(a,b),c);
 check(rect(1,1,2,2),land,'contained');check(rect(5,5,10,10),land,'boundary-contact');check(rect(6,6,2,2),land,'disjoint');check(rect(4,4,4,4),land,'partial-overlap');
 check(rect(0,0,20,20),land,'partial-overlap');check(land,land,'contained');check(rect(20,0,3,3),land,'boundary-contact');check(rect(20,20,3,3),land,'boundary-contact');check(rect(21,21,3,3),land,'disjoint');
 const concave=[{outer:[{x:0,y:0},{x:10,y:0},{x:10,y:4},{x:4,y:4},{x:4,y:10},{x:0,y:10}],holes:[]}];
 check(rect(2,2,4,4),concave,'partial-overlap');check(rect(5,5,1,1),concave,'disjoint');
 const multi=[...rect(0,0,4,4),...rect(10,0,4,4)];check([...rect(1,1,2,2),...rect(11,1,2,2)],multi,'contained');check(rect(1,1,12,2),multi,'partial-overlap');
 check(rect(90000,90000,1,1),rect(90000,90000,2,2),'contained');
 // Cross at endpoints rather than proper edge crossings.
 check(rect(0,0,4,4),[{outer:[{x:2,y:0},{x:6,y:2},{x:2,y:4},{x:-2,y:2}],holes:[]}],'partial-overlap');
});

test('RL-2B: accepted revision census distinguishes spatial occupancy from administration and stays read-only',()=>{
 const {api,host}=fixture(),building=api.world.getEntities('building')[0],p=nwCensusWorldPolygons(building,nwCensusMeter()),pts=p.flatMap(x=>x.outer),bounds={minX:Math.min(...pts.map(v=>v.x))-1,minY:Math.min(...pts.map(v=>v.y))-1,maxX:Math.max(...pts.map(v=>v.x))+1,maxY:Math.max(...pts.map(v=>v.y))+1};
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const id=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 const base=host.view(),result=api.world.getLandCensus(id);
 assert.equal(host.view(),base);assert.equal(result.revision,base.revision);assert.equal(result.buildings.find(x=>x.id===building.id).classification,'contained');
 assert(Object.isFrozen(result)&&Object.isFrozen(result.buildings[0]));assert.equal(result.counts.occupied,result.counts.contained+result.counts.partialOverlap);
 assert.equal(result.buildings.length,api.world.getEntities('building').length);assert.equal(result.roads.length,api.world.getEntities('road').length);
 assert(result.roads.every(x=>!x.centerlineContact||x.corridorContact));assert(!base.document.project.world.relations.some(x=>x.sourceId===id||x.targetId===id));
 const request={operation:'container-reshape',targetId:id,minX:80000,minY:80000,maxX:80020,maxY:80020};
 const r=api.edit.preview(request);assert.deepEqual(api.world.getLandCensus(id),result);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.equal(api.world.getLandCensus(id).counts.occupied,0);api.edit.undo();assert.deepEqual(api.world.getLandCensus(id).buildings,result.buildings);api.edit.redo();assert.equal(api.world.getLandCensus(id).counts.occupied,0);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.equal(api.world.getLandCensus(id).counts.occupied,0);
 assert.throws(()=>api.world.getLandCensus(building.id),e=>e.diagnostic?.code==='INVALID_INPUT');
});

test('RL-3A: explicit administrative attach, reassign, detach, authority and cycles',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));},parcel=api.world.getEntities('parcel')[0],settlement=api.world.getEntities('settlement')[0];
 const region=apply({operation:'container-create',containerKind:'region',minX:5000,minY:5000,maxX:5010,maxY:5010}).effects[0].id;
 const base=host.view(),q={operation:'admin-attach',sourceId:parcel.id,targetId:region,relationKind:'member-of'};
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const id=apply(q).effects[0].id,attached=host.view().document.project;
 assert.deepEqual(attached.world.entities,base.document.project.world.entities);assert.deepEqual(attached.world.relations.find(x=>x.id===id),{id,kind:'member-of',sourceId:parcel.id,targetId:region,payload:{role:'member'}});
 assert.throws(()=>api.edit.preview(q),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 apply({operation:'admin-reassign',relationId:id,targetId:settlement.id});const reassigned=host.view().document.project;assert.equal(reassigned.world.relations.find(x=>x.id===id).targetId,settlement.id);
 api.edit.undo();assert.deepEqual(host.view().document.project,attached);api.edit.redo();assert.deepEqual(host.view().document.project,reassigned);
 apply({operation:'admin-detach',relationId:id});assert(!host.view().document.project.world.relations.some(x=>x.id===id));assert.deepEqual(host.view().document.project.world.entities,base.document.project.world.entities);
 const owner=apply({operation:'admin-attach',sourceId:region,targetId:settlement.id,relationKind:'admin-owner'}).effects[0].id;
 assert.throws(()=>api.edit.preview({operation:'admin-attach',sourceId:settlement.id,targetId:region,relationKind:'member-of'}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 assert.throws(()=>api.edit.preview({operation:'admin-attach',sourceId:region,targetId:api.world.getEntities('region')[0].id,relationKind:'admin-owner'}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 apply({operation:'policy',targetId:settlement.id,kind:'rule',actor:'manual',action:'reshape',decision:'deny'});
 const protectedView=host.view();assert.throws(()=>api.edit.preview({operation:'admin-detach',relationId:owner}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),protectedView);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(protectedView.document.project));
});

test('RL-3B: split and consolidate same-owner populated parcels and coordinate their shared edge',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const parcel=api.world.getEntities('parcel')[0],pts=parcel.geometry.polygons[0].outer,lo=Math.min(...pts.map(p=>p.x)),hi=Math.max(...pts.map(p=>p.x)),cut=(lo+hi)/2;
 const before=host.view().document.project,original=before.world.entities.find(e=>e.id===parcel.id);
 const split=apply({operation:'land-split',targetId:parcel.id,axis:'x',cut}),other=split.effects.find(e=>e.kind==='parcel'&&e.action==='create').id;
 const splitWorld=host.view().document.project,changedCut=lo+(hi-lo)*0.6;
 const review=api.edit.preview({operation:'land-shared-edge',targetId:parcel.id,otherId:other,cut:changedCut});
 assert.deepEqual(host.view().document.project,splitWorld);assert.equal(review.effects.length,2);assert(review.effects.every(e=>e.action==='reshape'));
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));const adjusted=host.view().document.project;
 assert.equal(Math.max(...api.world.getEntity(parcel.id).geometry.polygons[0].outer.map(p=>p.x)),changedCut);
 assert.equal(Math.min(...api.world.getEntity(other).geometry.polygons[0].outer.map(p=>p.x)),changedCut);
 assert.deepEqual(adjusted.world.relations,splitWorld.world.relations);
 assert.deepEqual(adjusted.world.entities.filter(e=>![parcel.id,other].includes(e.id)),before.world.entities.filter(e=>e.id!==parcel.id));
 api.edit.undo();assert.deepEqual(host.view().document.project,splitWorld);api.edit.redo();assert.deepEqual(host.view().document.project,adjusted);
 const lock=apply({operation:'policy',kind:'lock',targetId:other,aspect:'existence',enabled:true}),locked=host.view();
 assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:parcel.id,otherId:other}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
 api.edit.undo();assert.deepEqual(host.view().document.project,adjusted);
 const merge=api.edit.preview({operation:'land-merge',targetId:parcel.id,otherId:other});assert(merge.effects.some(e=>e.id===other&&e.action==='retire'));assert.throws(()=>api.edit.apply(merge.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 apply({operation:'land-merge',targetId:parcel.id,otherId:other});const merged=host.view().document.project;
 assert.equal(api.world.getEntity(other),null);assert.deepEqual(api.world.getEntity(parcel.id),original);assert.deepEqual(merged.world.entities,before.world.entities);assert.deepEqual(merged.world.relations,before.world.relations);
 assert.deepEqual(merged.world.allocation,adjusted.world.allocation);
 api.edit.undo();assert.deepEqual(host.view().document.project,adjusted);api.edit.redo();assert.deepEqual(host.view().document.project,merged);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(merged));
});

test('RL-3B: reject gaps, partial edges and incompatible administrative associations',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const make=(x,y,w,h)=>apply({operation:'land-create',minX:x,minY:y,maxX:x+w,maxY:y+h}).effects[0].id;
 const a=make(5000,5000,10,10),b=make(5010,5000,10,10),c=make(5030,5000,10,10),d=make(5000,5010,5,10);
 for(const otherId of [c,d])assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:a,otherId}),e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT');
 apply({operation:'admin-attach',sourceId:b,targetId:api.world.getEntities('region')[0].id,relationKind:'member-of'});
 const base=host.view();assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:a,otherId:b}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 assert.throws(()=>api.edit.preview({operation:'land-shared-edge',targetId:a,otherId:b,cut:5020}),e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT');assert.equal(host.view(),base);
});

test('RW-1A: accepted authority audit explains explicit scope inheritance, direct overrides, hard locks and profile defaults',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const create=(kind,x)=>apply({operation:'container-create',containerKind:kind,minX:x,minY:5000,maxX:x+10,maxY:5010}).effects[0].id;
 const region=create('region',5000),settlement=create('settlement',5020),p=apply({operation:'land-create',minX:8000,minY:8000,maxX:8010,maxY:8010}).effects[0].id;
 const link=apply({operation:'admin-attach',sourceId:p,targetId:region,relationKind:'admin-owner'}).effects[0].id;
 apply({operation:'admin-attach',sourceId:region,targetId:settlement,relationKind:'member-of'});
 const rule=(targetId,actor,action,decision)=>apply({operation:'policy',kind:'rule',targetId,actor,action,decision});
 const row=(r,actor,action)=>r.decisions.find(d=>d.actor===actor&&d.action===action);
 rule(settlement,'manual','reshape','deny');rule(region,'automated','translate','allow');
 const base=host.view(),a=api.world.getAuthorityAudit(p);
 assert.equal(host.view(),base);assert.equal(a.revision,base.revision);assert.deepEqual(a.scopes,[region,settlement].sort());assert.equal(a.decisions.length,18);
 assert.deepEqual(row(a,'manual','reshape'),{actor:'manual',action:'reshape',allowedWithoutOptIn:false,allowedWithDefaultAllowance:false,reason:'inherited-rule',sources:[settlement]});
 assert.equal(row(a,'automated','translate').allowedWithoutOptIn,true);
 assert.equal(row(a,'automated','create').allowedWithoutOptIn,false);assert.equal(row(a,'automated','create').allowedWithDefaultAllowance,true);
 assert(Object.isFrozen(a)&&Object.isFrozen(a.decisions[0])&&Object.isFrozen(a.rules[0]));assert.deepEqual(api.world.getAuthorityAudit(link).scopes,[region,settlement].sort());
 rule(p,'manual','reshape','allow');assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'direct-rule');
 apply({operation:'policy',kind:'lock',targetId:region,aspect:'geometry',enabled:true});const locked=host.view(),b=api.world.getAuthorityAudit(p);
 assert.equal(row(b,'manual','reshape').reason,'hard-lock');assert.equal(row(b,'manual','reshape').allowedWithDefaultAllowance,false);assert.equal(host.view(),locked);
 api.edit.undo();assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'direct-rule');api.edit.redo();assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'hard-lock');
 assert.throws(()=>api.world.getAuthorityAudit('missing'),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({operation:'admin-detach',relationId:link}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
});

test('Royal Lands acceptance: insert decorative building and transform independent containers through public API',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));},bounds={minX:7000,minY:7000,maxX:7010,maxY:7010};
 const initial=host.view(),review=api.edit.preview({operation:'building-create',...bounds,height:3});assert.equal(host.view(),initial);
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const b=apply({operation:'building-create',...bounds,height:3}).effects[0].id;
 assert.equal(api.world.getEntity(b).payload.functionalClass,'decorative');assert.deepEqual(api.world.getEntity(b).payload.ports,[]);assert.deepEqual(host.view().document.project.world.relations,initial.document.project.world.relations);
 const occupied=host.view();assert.throws(()=>api.edit.preview({operation:'building-create',...bounds,height:3}));assert.equal(host.view(),occupied);
 for(const kind of ['region','settlement']){
  const id=apply({operation:'container-create',containerKind:kind,...bounds}).effects[0].id;
  const accepted=host.view().document.project,original=api.world.getEntity(id);
  const q={operation:'translate-direct',targetId:id,dx:10,dy:20};const moved=apply(q);assert.equal(moved.effects.length,1);assert.deepEqual(api.world.getEntity(id).geometry.polygons[0].outer,original.geometry.polygons[0].outer.map(p=>({x:p.x+10,y:p.y+20})));
  apply({operation:'rotate',targetIds:[id],angleDegrees:35});apply({operation:'scale',mode:'resize',targetIds:[id],factorX:1.2,factorY:1.4});
  const after=host.view().document.project;assert.deepEqual(after.world.entities.filter(e=>e.id!==id),accepted.world.entities.filter(e=>e.id!==id));assert.deepEqual(after.world.relations,accepted.world.relations);assert.deepEqual(after.world.allocation,accepted.world.allocation);
  api.edit.undo();api.edit.redo();assert.deepEqual(host.view().document.project,after);
  apply({operation:'policy',kind:'lock',targetId:id,aspect:'pose',enabled:true});const locked=host.view();assert.throws(()=>api.edit.preview(q),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
 }
});

test('RL-A2 mixed territory transforms share exact consent, explicit selection and history',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const bounds={minX:7000,minY:7000,maxX:7010,maxY:7010};
 const region=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 const settlement=apply({operation:'container-create',containerKind:'settlement',minX:6990,minY:6990,maxX:7030,maxY:7030}).effects[0].id;
 const parcel=apply({operation:'land-create',minX:7100,minY:7100,maxX:7110,maxY:7110}).effects[0].id;
 const building=apply({operation:'building-create',...bounds,height:3}).effects[0].id;
 const ids=[region,settlement,parcel,building],selected=new Set(ids),pivot={x:7000,y:7000};
 const base=host.view().document.project;
 const requests=[{operation:'group-translate',targetIds:ids,dx:10,dy:20,directOnly:true},{operation:'rotate',targetIds:ids,angleDegrees:90,pivot},{operation:'scale',mode:'group',targetIds:ids,factor:2,pivot},{operation:'scale',mode:'group',targetIds:ids,factorX:.5,factorY:2,pivot}];
 for(const q of requests){
  const before=host.view(),r=api.edit.preview(q);
  assert.equal(host.view(),before);assert.deepEqual(r.effects.map(e=>e.id).sort(),[...ids].sort());
  assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
  apply(q);const after=host.view().document.project;
  assert.deepEqual(after.world.entities.filter(e=>!selected.has(e.id)),base.world.entities.filter(e=>!selected.has(e.id)));
  assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
  const map=p=>q.operation==='group-translate'?{...p,x:p.x+q.dx,y:p.y+q.dy}:q.operation==='rotate'?{...p,x:pivot.x-(p.y-pivot.y),y:pivot.y+(p.x-pivot.x)}:{...p,x:pivot.x+(p.x-pivot.x)*(q.factorX??q.factor),y:pivot.y+(p.y-pivot.y)*(q.factorY??q.factor)};
  for(const id of [region,settlement,parcel]){
   const prior=before.document.project.world.entities.find(e=>e.id===id);
   const now=after.world.entities.find(e=>e.id===id);
   assert.deepEqual(now.geometry.polygons,prior.geometry.polygons.map(p=>({outer:p.outer.map(map),holes:p.holes.map(h=>h.map(map))})));
  }
  api.edit.undo();assert.deepEqual(host.view().document.project,before.document.project);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 }
 apply({operation:'policy',kind:'lock',targetId:region,aspect:'pose',enabled:true});
 const locked=host.view();assert.throws(()=>api.edit.preview(requests[0]),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
});

test('RL-A3 functional insertion atomically creates one building and its reviewed public access',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 apply({operation:'road-draw',nodes:[{x:7000,y:7000},{x:7040,y:7000}],width:6});
 const base=host.view(),q={operation:'building-create',minX:7015,minY:7010,maxX:7025,maxY:7020,height:3,frontage:'auto'};
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.deepEqual(r.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());assert(r.effects.every(e=>e.action==='create'));
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);
 const committed=apply(q),after=host.view().document.project,id=committed.effects.find(e=>e.kind==='building').id,building=api.world.getEntity(id);
 assert.equal(building.payload.functionalClass,'access-required');assert.deepEqual(building.payload.ports,[{key:'entry',point:{x:5,y:0},role:'entrance'}]);
 const binding=after.world.relations.find(x=>x.kind==='access-binding'&&x.sourceId===id),path=api.world.getEntity(binding.targetId),connection=after.world.relations.find(x=>x.kind==='connection'&&x.sourceId===path.id);
 assert.equal(api.world.getEntity(connection.targetId).kind,'road');assert.equal(path.payload.width,1);
 for(const old of base.document.project.world.entities)assert.deepEqual(api.world.getEntity(old.id),old);
 assert.deepEqual(after.world.relations.filter(x=>x.id!==binding.id&&x.id!==connection.id),base.document.project.world.relations);
 const beforeUndo=host.view();api.edit.undo();assert.equal(api.world.getEntity(id),null);assert.deepEqual(host.view().document.project.world.entities,base.document.project.world.entities);api.edit.redo();assert.deepEqual(host.view().document.project,beforeUndo.document.project);
 const accepted=host.view();assert.throws(()=>api.edit.preview(q));assert.equal(host.view(),accepted);
 assert.throws(()=>api.edit.preview({...q,frontage:'invalid'}));assert.equal(host.view(),accepted);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(after));
});

test('Royal Architect P4B: public rotated functional construction commits one building and exact access together',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 apply({operation:'road-draw',nodes:[{x:7000,y:7000},{x:7040,y:7000}],width:6});
 const base=host.view(),q={operation:'building-create',minX:7014,minY:7011,maxX:7026,maxY:7019,height:6,frontage:'east',angleDegrees:-90};
 const review=api.edit.preview(q);assert.equal(host.view(),base);assert.deepEqual(review.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const committed=apply(q),after=host.view().document.project,id=committed.effects.find(e=>e.kind==='building').id,b=api.world.getEntity(id);
 assert.equal(b.geometry.transform.rotation,-Math.PI/2);assert.deepEqual(b.geometry.polygons[0].outer,[{x:0,y:0},{x:12,y:0},{x:12,y:8},{x:0,y:8}]);
 assert.deepEqual(nwConstructionPosePoint({x:6,y:4},b.geometry.transform),{x:7020,y:7015});
 assert.deepEqual(b.payload.ports[0].point,{x:12,y:4});
 const binding=after.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=api.world.getEntity(binding.targetId),end=binding.payload.providerPort.end;
 assert.deepEqual(path.geometry.points[end==='start'?0:path.geometry.points.length-1],{...nwConstructionPosePoint(b.payload.ports[0].point,b.geometry.transform),z:0});
 assert.deepEqual(after.world.entities.filter(e=>base.document.project.world.entities.some(x=>x.id===e.id)),base.document.project.world.entities);
 api.edit.undo();assert.equal(api.world.getEntity(id),null);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 const accepted=host.view();assert.throws(()=>api.edit.preview({...q,angleDegrees:361}));assert.equal(host.view(),accepted);
 const decorative=apply({operation:'building-create',minX:7100,minY:7100,maxX:7112,maxY:7108,height:3,angleDegrees:37}),d=api.world.getEntity(decorative.effects.find(e=>e.kind==='building').id);
 assert.equal(d.geometry.transform.rotation,37*(Math.PI/180));const center=nwConstructionPosePoint({x:6,y:4},d.geometry.transform);assert(Math.abs(center.x-7106)<1e-9&&Math.abs(center.y-7104)<1e-9);
 const final=host.view().document.project,archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(final));
});

test('Royal Replication copies disconnected functional building without inventing access or losing existing connectivity',()=>{
 const {api,host,b}=replicationFunctionalFixture();
 const cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));
 const before=host.view(),source=api.world.getEntity(b.id),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='building').id;
 const owners=before.document.project.world.relations.filter(r=>r.sourceId===b.id&&['admin-owner','member-of'].includes(r.kind));
 assert.notEqual(id,b.id);assert.equal(r.effects.length,1+owners.length);assert(r.effects.every(e=>e.action==='create'));
 assert.deepEqual(r.effects.map(e=>e.kind).sort(),['building',...owners.map(r=>r.kind)].sort());
 assert(owners.length>0,'fixture must exercise administrative relationship copying');
 assert.deepEqual(r.connectivity,{mode:'strict',authorizedLossIds:[],createdDisconnectedIds:[id]});assert.equal(host.view(),before);
 api.edit.cancel(r.reviewId);assert.equal(host.view(),before);
 const again=api.edit.preview(q);assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));
 const after=host.view().document.project,copy=api.world.getEntity(id);
 assert.deepEqual(copy.payload,source.payload);assert.deepEqual(copy.geometry.transform,{...source.geometry.transform,x:source.geometry.transform.x+20});
 assert.deepEqual(api.world.getEntity(b.id),source);
 for(const e of before.document.project.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 const oldRelations=before.document.project.world.relations,oldIds=new Set(oldRelations.map(r=>r.id));
 for(const rel of oldRelations)assert.deepEqual(after.world.relations.find(x=>x.id===rel.id),rel);
 const added=after.world.relations.filter(r=>!oldIds.has(r.id));
 assert.equal(added.length,owners.length);
 assert.deepEqual(added.map(r=>r.id).sort(),r.effects.filter(e=>e.kind!=='building').map(e=>e.id).sort());
 for(const owner of owners){
  const matches=added.filter(rel=>rel.kind===owner.kind&&rel.targetId===owner.targetId);
  assert.equal(matches.length,1);assert.deepEqual(matches[0],{...owner,id:matches[0].id,sourceId:id});
 }
 assert.equal(after.world.entities.filter(e=>e.kind==='accessPath').length,0);nwValidateRelationships(after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
 api.edit.undo();assert(!api.world.getEntities('building').some(e=>e.id===id));api.edit.redo();assert.deepEqual(api.world.getEntity(id),copy);
 const mirror=api.edit.preview({operation:'replicate',targetIds:[id],mode:'mirror-x',dx:0,dy:0});
 assert(!mirror.connectivity?.createdDisconnectedIds?.length);api.edit.cancel(mirror.reviewId);
});

test('Royal Territories copies boundaries without moving members, with exact parent relation and fresh identity',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const bounds={minX:5000,minY:5000,maxX:5010,maxY:5010};
 const parent=apply({operation:'container-create',containerKind:'settlement',...bounds}).effects[0].id;
 const region=apply({operation:'container-create-polygon',containerKind:'region',polygons:[{outer:[{x:5000,y:5000},{x:5010,y:5000},{x:5010,y:5010},{x:5000,y:5010}],holes:[[{x:5002,y:5002},{x:5002,y:5004},{x:5004,y:5004},{x:5004,y:5002}]]}]}).effects[0].id;
 const parcel=apply({operation:'land-create',minX:5001,minY:5001,maxX:5002,maxY:5002}).effects[0].id;
 const link=apply({operation:'admin-attach',sourceId:region,targetId:parent,relationKind:'member-of'}).effects[0].id;
 const incoming=apply({operation:'admin-attach',sourceId:parcel,targetId:region,relationKind:'admin-owner'}).effects[0].id;
 const base=host.view().document.project,source=api.world.getEntity(region),originalLink=base.world.relations.find(r=>r.id===link);
 const q={operation:'replicate',targetIds:[region],mode:'copy-mirror-x',dx:30,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='region').id,relId=r.effects.find(e=>e.kind==='member-of').id;
 assert.equal(r.effects.length,2);assert(r.effects.every(e=>e.action==='create'));assert.notEqual(id,region);
 assert.equal(host.view().document.project,base);api.edit.cancel(r.reviewId);
 const pair=api.edit.preview({...q,targetIds:[region,parent]});assert.equal(pair.effects.length,3);api.edit.cancel(pair.reviewId);assert.equal(host.view().document.project,base);
 assert.throws(()=>api.edit.preview({...q,mode:'mirror-x',dx:0}),e=>nwGetDiagnostic(e)?.code==='UNSUPPORTED_CAPABILITY');
 const again=apply(q);assert.deepEqual(again.effects,r.effects);
 const after=host.view().document.project,copy=api.world.getEntity(id);
 assert.deepEqual(copy.payload,source.payload);assert.equal(copy.geometry.kind,'area');
 const reflect=ring=>ring.map(p=>({x:10010-p.x+30,y:p.y})).reverse();
 assert.deepEqual(copy.geometry.polygons,source.geometry.polygons.map(p=>({outer:reflect(p.outer),holes:p.holes.map(reflect)})));
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 assert.deepEqual(after.world.relations.find(x=>x.id===relId),{...originalLink,id:relId,sourceId:id});
 assert.equal(after.world.relations.find(x=>x.id===incoming).targetId,region);
 assert(!after.world.relations.some(x=>x.targetId===id));
 api.edit.undo();assert(!api.world.getEntities('region').some(e=>e.id===id));api.edit.redo();assert.deepEqual(api.world.getEntity(id),copy);
 const s=apply({operation:'replicate',targetIds:[parent],mode:'copy',dx:40,dy:0});
 const sid=s.effects.find(e=>e.kind==='settlement').id;assert.equal(s.effects.length,1);assert(!host.view().document.project.world.relations.some(r=>r.targetId===sid));
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(host.view().document.project));
});

test('Royal Lineage copies exactly selected hierarchy, remaps internal links, retains external parents and excludes unselected descendants',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const rect=(x,y)=>({minX:x,minY:y,maxX:x+8,maxY:y+8});
 const outer=apply({operation:'container-create',containerKind:'settlement',...rect(5000,5000)}).effects[0].id;
 const parent=apply({operation:'container-create',containerKind:'settlement',...rect(5010,5000)}).effects[0].id;
 const region=apply({operation:'container-create',containerKind:'region',...rect(5020,5000)}).effects[0].id;
 const parcel=apply({operation:'land-create',...rect(5030,5000)}).effects[0].id;
 const building=apply({operation:'building-create',...rect(5040,5000),height:3,angleDegrees:37}).effects[0].id;
 const outsider=apply({operation:'land-create',...rect(5050,5000)}).effects[0].id;
 const attach=(sourceId,targetId,relationKind)=>apply({operation:'admin-attach',sourceId,targetId,relationKind}).effects[0].id;
 attach(parent,outer,'member-of');attach(region,parent,'admin-owner');attach(parcel,region,'admin-owner');attach(building,region,'member-of');attach(outsider,region,'admin-owner');
 const base=host.view().document.project,ids=[parent,region,parcel,building],q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:30};
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const result=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000));
 const map=new Map(chosen.plan.reservation.addresses.map(r=>[r.key,r.id]));
 assert.equal(chosen.proposal.effects.length,8);assert.equal(map.size,8);assert(!map.has(outsider));assert(!map.has(outer));
 assert.deepEqual(result.project,chosen.proposal.project);
 nwVerifyReplicationDelta(base,result.project,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000));
 const r=api.edit.preview(q);assert.deepEqual(r.effects,result.effects);assert.equal(host.view().document.project,base);
 api.edit.cancel(r.reviewId);const reverse=api.edit.preview({...q,targetIds:[...ids].reverse()});assert.deepEqual(reverse.effects,r.effects);api.edit.cancel(reverse.reviewId);
 const approved=apply(q);assert.deepEqual(approved.effects,r.effects);
 const after=host.view().document.project;
 assert.equal(after.world.entities.length,base.world.entities.length+4);assert.equal(after.world.relations.length,base.world.relations.length+4);
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 for(const id of ids){
  const a=base.world.entities.find(e=>e.id===id),b=after.world.entities.find(e=>e.id===map.get(id));
  assert.equal(b.kind,a.kind);assert.deepEqual(b.payload,a.payload);
  if(a.kind==='building')assert.deepEqual(b.geometry.transform,{...a.geometry.transform,y:a.geometry.transform.y+30});
  else assert.deepEqual(b.geometry.polygons,a.geometry.polygons.map(p=>({outer:p.outer.map(v=>({...v,y:v.y+30})),holes:p.holes.map(h=>h.map(v=>({...v,y:v.y+30})))})));
 }
 for(const old of base.world.relations.filter(r=>ids.includes(r.sourceId))){
  const copy=after.world.relations.find(r=>r.id===map.get(old.id));
  assert.deepEqual(copy,{...old,id:map.get(old.id),sourceId:map.get(old.sourceId),targetId:map.get(old.targetId)??old.targetId});
 }
 assert(!after.world.relations.some(r=>r.sourceId===outsider&&r.targetId===map.get(region)));
 const altered=structuredClone(after),internal=altered.world.relations.find(r=>r.sourceId===map.get(parcel));
 internal.targetId=region;
 assert.throws(()=>nwVerifyReplicationDelta(base,altered,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after);
 api.edit.undo();assert.deepEqual(host.view().document.project.world.relations,base.world.relations);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
});

test('building ring addition preserves existing local footprint, pose, payload and exact relationship inventory',()=>{
 const {api,host}=fixture(),reference=()=>({session:host.view().session,revision:host.view().revision}),apply=q=>{const r=api.edit.preview(q,q.operation==='building-ring-add'?reference():undefined);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const id=apply({operation:'building-create',minX:5000,minY:5000,maxX:5020,maxY:5020,height:4,angleDegrees:37}).effects[0].id;
 const base=host.view().document.project,b=api.world.getEntity(id),hole=[{x:4,y:4},{x:4,y:8},{x:8,y:8},{x:8,y:4}],part=[{x:30,y:0},{x:38,y:0},{x:38,y:8},{x:30,y:8}];
 const q={operation:'building-ring-add',targetId:id,polygonIndex:0,points:hole};
 assert.throws(()=>api.edit.preview(q),/indexed edit requires session and revision reference/);
 const stale=reference();assert.throws(()=>api.edit.preview(q,{...stale,revision:stale.revision-1}),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 const r=api.edit.preview(q,reference());assert.equal(host.view().document.project,base);assert.deepEqual(r.effects,[{id,kind:'building',action:'reshape',actor:'manual'}]);api.edit.cancel(r.reviewId);
 apply(q);const withHole=api.world.getEntity(id);assert.deepEqual(withHole.geometry,{...b.geometry,polygons:[{outer:b.geometry.polygons[0].outer,holes:[hole]}]});assert.deepEqual(withHole.payload,b.payload);
 apply({...q,polygonIndex:null,points:part});const after=host.view().document.project,withPart=api.world.getEntity(id);
 assert.deepEqual(withPart.geometry,{...withHole.geometry,polygons:[...withHole.geometry.polygons,{outer:part,holes:[]}]});
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
 assert.deepEqual(after.world.entities.filter(e=>e.id!==id),base.world.entities.filter(e=>e.id!==id));
 assert.throws(()=>api.edit.preview({...q,polygonIndex:8},reference()));assert.throws(()=>api.edit.preview({...q,points:part.slice().reverse()},reference()));
 assert.equal(host.view().document.project,after);api.edit.undo();assert.deepEqual(api.world.getEntity(id),withHole);api.edit.redo();assert.deepEqual(api.world.getEntity(id),withPart);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
});

test('connected building interior ring preserves the existing entrance and access without reconstruction',()=>{
 const {api,host,b}=replicationFunctionalFixture(),base=host.view().document.project,outer=b.geometry.polygons[0].outer;
 const x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 const r=api.edit.preview({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points},{session:host.view().session,revision:host.view().revision});
 assert.equal(r.effects.length,1);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.entities.filter(e=>e.id!==b.id),base.world.entities.filter(e=>e.id!==b.id));
 assert.deepEqual(api.world.getEntity(b.id).payload,b.payload);nwValidateRelationships(after);
});

test('courtyard expansion transforms the complete functional footprint and preserves service',()=>{
 const {api,host,b}=replicationFunctionalFixture(),outer=b.geometry.polygons[0].outer;
 const x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 const hole=api.edit.preview({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points},api.edit.vertexReference());api.edit.apply(hole.reviewId,hole.effects.map(e=>e.id));
 const base=host.view().document.project,old=api.world.getEntity(b.id),fx=1.0625,fy=1.0625,pivot=nwPosePoint({x,y:y+h},old.geometry.transform);
 const q={operation:'scale',mode:'resize',targetIds:[b.id],factorX:fx,factorY:fy,axisSpace:'local',pivot};
 const r=api.edit.preview(q);assert.equal(host.view().document.project,base);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const after=host.view().document.project,next=api.world.getEntity(b.id),scale=p=>({x:p.x*fx||0,y:p.y*fy||0});
 assert.deepEqual(next.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map(scale));assert.deepEqual(next.geometry.polygons[0].holes,old.geometry.polygons[0].holes.map(r=>r.map(scale)));
 assert.deepEqual(next.payload.ports[0].point,scale(old.payload.ports[0].point));replicationAssertService(after,b.id,old);
 api.edit.undo();assert.deepEqual(host.view().document.project,base);api.edit.redo();assert.deepEqual(host.view().document.project,after);
});

test('Royal Codex: ring destinations, initial orientation and nested corner reference are documented',()=>{
 const m=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.48.0/manifest.json',import.meta.url),'utf8')),schema=m.methods['edit.preview'].parameters[0].schema,{api}=fixture(),id=api.world.getEntities('building')[0].id;
 const q={operation:'building-ring-add',targetId:id,polygonIndex:0,points:[{x:1,y:1},{x:1,y:2},{x:2,y:2},{x:2,y:1}]};
 for(const index of [0,7,null])assert(nwManifestAccepts(schema,{...q,polygonIndex:index}));for(const index of [-1,8,'0',false])assert(!nwManifestAccepts(schema,{...q,polygonIndex:index}));
 const edge={targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},edit={operation:'corner-move',edges:[edge,{...edge,vertexIndex:1}],dx:1,dy:1};assert(nwManifestAccepts(schema,{operation:'vertex-frontage',edit}));assert(!nwManifestAccepts(schema,{...edit,allowAccessLoss:true}));
 assert(m.operations.find(o=>o.operation==='building-ring-add').referenceRequired);assert(m.operations.find(o=>o.operation==='corner-move').referenceRequired);
});

test('Abolition of Eight: public 16-root distant paste, repeat, undo/redo and bounded refusal',()=>{
 const {api,host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 const ids=Array.from({length:16},(_,i)=>'e:'+ns.namespace+':'+(++ns.highWater));
 w.entities.push(...ids.map((id,i)=>({id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:600+(i%8)*4,y:600+Math.floor(i/8)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}})));
 host.open(nwEncodeNativeDocument(doc));const base=host.view(),originals=ids.map(id=>api.world.getEntity(id));
 const q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250};
 const r=api.edit.preview(q);assert.equal(r.effects.length,16);assert.equal(host.view(),base);
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.slice(1).map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);
 const apply=intent=>{const review=api.edit.preview(intent);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));return review;};
 const first=apply(q),one=host.view();assert.equal(host.history().undo,1);
 assert.equal(new Set(first.effects.map(e=>e.id)).size,16);
 assert.deepEqual(ids.map(id=>api.world.getEntity(id)),originals);
 const second=apply({...q,dy:500}),two=host.view();assert.equal(host.history().undo,2);
 assert(second.effects.every(e=>!first.effects.some(f=>f.id===e.id)));
 api.edit.undo();assert.deepEqual(host.view().document.project.world.entities,one.document.project.world.entities);assert.equal(host.history().redo,1);
 api.edit.redo();assert.deepEqual(host.view().document.project,two.document.project);
 const before=host.view(),history=host.history();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
 assert.throws(()=>nwChooseReplication(base.document.project,q,nwCreateStructureMeter(8)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.throws(()=>api.edit.preview({...q,targetIds:Array.from({length:NW_LIMITS.entities+1},(_,i)=>'e:'+ns.namespace+':'+(i+1))}),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'&&/selection exceeds native world entity capacity/.test(e.message));
 assert.throws(()=>api.edit.preview({...q,dy:200001}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({...q,dy:100000}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT'&&/transform y/.test(e.message));assert.equal(host.view(),before);
});

test('replication selection boundaries preserve current9216 normalization and historical4609 refusal',async()=>{
 const {nwNormalizeReplication}=await import('../src/native/world-replication.js'),{accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),ns='1'.repeat(32),request=n=>({operation:'replicate',targetIds:Array.from({length:n},(_,i)=>'e:'+ns+':'+(i+1)),mode:'copy',dx:1,dy:0});
 assert.equal(NW_LIMITS.entities,9216);assert.equal(nwNormalizeReplication(request(9216)).targetIds.length,9216);
 assert.throws(()=>nwNormalizeReplication(request(9217)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'&&/selection exceeds native world entity capacity/.test(e.message));
 const old=await accelerationLawFactory({numbers:true,historicalCapacity:true});assert.equal(old.limits.entities,4608);let n=310000;const h=old.create({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Historical selection boundary'});const base=h.view(),history=h.history();
 assert.throws(()=>h.previewReplication(request(4609)),e=>old.diagnostic(e)?.code==='RESOURCE_EXHAUSTED'&&/selection exceeds native world entity capacity/.test(e.message));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.equal(NW_LIMITS.entities,9216);assert.equal(NW_LIMITS.relations,10240);
});

test('Royal Coronation compact2K lifecycle evidence retains original budgets and original-law oracle',async()=>{
 const {measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('compact');assert.equal(r.rows.length,6);assert.equal(r.admission.status,'passed');assert.equal(r.counts.buildings,2048);assert.equal(r.counts.entities,8191);assert.equal(r.counts.relations,8448);
 assert.equal(r.status,'passed');for(const x of r.rows){assert.equal(x.status,'passed');assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);assert(x.undoWork.success&&x.redoWork.success);assert.equal(x.undoWork.limit,4000000);assert.equal(x.redoWork.limit,4000000);}
 console.log('ROYAL_CORONATION_NODE '+JSON.stringify(r));
});

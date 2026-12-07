// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Multiplication II: research-only index preserves exact replication result',async()=>{
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchReplicationIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const {host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 const ids=Array.from({length:64},()=> 'e:'+ns.namespace+':'+(++ns.highWater));
 w.entities=ids.map((id,i)=>({id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%16)*4,y:Math.floor(i/16)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}}));
 const bytes=nwEncodeNativeDocument(doc),q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250};
 const outcomes=[];
 for(const [indexed,historyIndexed,canonicalHistory,thousand,immortal,living] of [[false,false,false,false,false,false],[true,false,false,false,false,false],[true,true,false,false,false,false],[true,true,true,false,false,false],[true,true,true,true,false,false],[true,true,true,true,true,false],[true,true,true,true,true,true]]){
  let n=100;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),...(indexed?{geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:historyIndexed,researchCanonicalHistory:canonicalHistory,researchThousand:thousand,researchImmortal:immortal,researchLiving:living}:{})});
  h.open(bytes);const base=h.view(),r=h.previewReplication(q);assert.equal(h.view(),base);
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  if(indexed){assert(work.indexReview.calls>0&&work.indexReview.proofCalls>0);assert(work.indexApply.calls>0&&work.indexApply.scopes>=2);}
  if(thousand){assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
  outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project.world.entities,base.document.project.world.entities);
  const undo=h.historyWork();assert.deepEqual(h.redo().document.project,after.document.project);const redo=h.historyWork();
  for(const m of [undo,redo]){assert.equal(m.limit,4000000);assert.equal(m.success,true);assert.equal(m.scopes.length,living&&m.direction==='redo'?6:5);if(thousand){assert.deepEqual(m.scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',...(living&&m.direction==='redo'?['allocation-encoding-bound']:[]),m.direction==='undo'||living?'live-base-law':'live-base','target-law']);assert(m.scopes.every(v=>v.success&&(['expected-live-exact','allocation-encoding-bound'].includes(v.kind)?v.index===null:v.index?.completed===1)));}else if(canonicalHistory){assert.deepEqual(m.scopes.map(v=>v.kind),['stored-expected','stored-target','live-base','expected-live-exact','target-law']);assert(m.scopes.every(v=>v.success&&(v.kind==='expected-live-exact'?v.index===null:v.index?.completed===1)));}else if(historyIndexed)assert(m.scopes.every(v=>v.success&&v.index?.completed===1));else assert(m.scopes.every(v=>v.index===null));}
 }
 assert.deepEqual(outcomes[0],outcomes[1]);assert.deepEqual(outcomes[1],outcomes[2]);assert.deepEqual(outcomes[2],outcomes[3]);assert.deepEqual(outcomes[3],outcomes[4]);assert.deepEqual(outcomes[4],outcomes[5]);assert.deepEqual(outcomes[5],outcomes[6]);
 // Private test-only host variants: exercise a canonical-equivalent
 // reordered expected record and a genuinely different valid expected record.
 // No production injection option, no skipped stored-state or law checks.
 const url=new URL('../src/native/preview-host.js',import.meta.url);
 let source=await readFile(url,'utf8');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 const anchor='const expectedLive=retainAllocation(expected,allocation,m),targetLive=retainAllocation(target,allocation,m);';
 assert.equal(source.split(anchor).length,2);
 for(const [thousand,immortal,living] of [[false,false,false],[true,false,false],[true,true,false],[true,true,true]])for(const variant of ['reorder','mismatch']){
  const edit=variant==='reorder'?'expectedLive.world.entities=[...expectedLive.world.entities].reverse();':'expectedLive.world.name="Different valid history world";';
  const module=await import('data:text/javascript;base64,'+Buffer.from(source.replace(anchor,anchor+edit)).toString('base64'));
  let n=100;const h=module.nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:thousand,researchImmortal:immortal,researchLiving:living});
  h.open(bytes);const base=h.view(),r=h.previewReplication(q),after=h.applyMove(r,r.effects.map(e=>e.id)),history=h.history();
  if(variant==='reorder'){
   assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});
   assert.deepEqual(h.historyWork().scopes.map(v=>v.kind),['stored-expected','stored-target',...(thousand?['expected-live-exact','live-base']:['live-base','expected-live-exact']),'expected-live','target-law']);
   assert.deepEqual(h.redo().document.project,after.document.project);
   assert(h.historyWork().scopes.some(v=>v.kind==='expected-live'&&v.success&&v.index?.completed===1));
  }else{
   assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
   assert.equal(h.view(),after);assert.deepEqual(h.history(),history);
   assert.equal(h.historyWork().success,false);assert(h.historyWork().scopes.some(v=>v.kind==='expected-live'&&v.success));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchHistoryIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchCanonicalHistory:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchThousand:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchImmortal:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchLiving:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Locality: immutable accepted base, exact move/copy parity and collision refusal',()=>{
 const opts={geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true};
 const host=(locality,historyLocality=false)=>{let n=100;return nwCreatePreviewHost({...opts,researchLocality:locality,researchHistoryLocality:historyLocality,entropy:()=>String(++n).padStart(32,'0')});};
 const {host:original}=fixture(),doc=structuredClone(original.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 for(let i=0;i<64;i++)w.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%16)*4,y:Math.floor(i/16)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}});
 const id=w.entities[0].id,bytes=nwEncodeNativeDocument(doc);
 for(const operation of ['move','copy']){
  const preview=(h,dx)=>operation==='move'?h.previewMove({targetId:id,dx,dy:0}):h.previewReplication({operation:'replicate',targetIds:[id],mode:'copy',dx,dy:0});
  const results=[];
  for(const [locality,historyLocality] of [[false,false],[true,false],[true,true]]){
   const h=host(locality,historyLocality);h.open(bytes);
   for(const dx of [2,4]){
    const base=h.view(),history=h.history();
    assert.throws(()=>preview(h,dx),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
    assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   }
   const r=preview(h,-10),after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   if(locality){assert(work.indexReview.localCalls>=2);assert(work.indexApply.localCalls>=2);assert(work.indexReview.localPairs>0);assert(work.indexApply.localPairs>0);}
   results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
   const beforeUndo=h.view().document.project;const restored=h.undo();
   assert.equal(restored.document.project.world.entities.length,64);
   if(historyLocality)assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls>0));
   assert.deepEqual(h.redo().document.project,beforeUndo);
   if(historyLocality)assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls>0));
  }
  assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
 }
 // Any nondecorative record causes conservative full-world fallback.
 w.entities[1].payload={functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:1,y:0},role:'entrance'}]};
 const h=host(true,true);h.open(nwEncodeNativeDocument(doc));const r=h.previewMove({targetId:id,dx:-10,dy:0});h.applyMove(r,r.effects.map(e=>e.id));
 const work=h.attemptWork();assert.equal(work.indexReview.localCalls,0);assert(work.indexReview.localFallbacks>0);assert.equal(work.indexApply.localCalls,0);assert(work.indexApply.localFallbacks>0);
 h.undo();assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls===0&&s.index.localFallbacks>0));
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHistoryLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true,researchLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('United Neighborhoods research retains qualified coordinated-move canonical seals',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const create=research=>{let n=0;const options={entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'};return research?nwCreatePreviewHost({...options,...opts}):nwCreatePreviewHost({...options,geometryMode:'adaptive-seal',qualifiedOnly:true});};
 const original=create(false),doc=original.generate({preset:'medium',seed:42,name:'United Neighborhoods'}).document,bytes=nwEncodeNativeDocument(doc),w=doc.project.world;
 assert(w.entities.length>=64);
 const road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id&&r.payload.targetPort.side==='left'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);
 const q={targetId:binding.sourceId,dx:1,dy:0,allowClearance:false},results=[];
 for(const research of [false,true]){
  const h=create(research);h.open(bytes);const r=h.previewCoordinated(q);
  assert.equal(r.strategy,'access');
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  if(research){assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
  results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  nwValidateRelationships(after.document.project);
 }
 assert.deepEqual(results[0],results[1]);
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Dependency Charter: detached route bounds preserve reference route decisions and changed obstacles',()=>{
 const {base,b,binding,path,connection}=replicationFunctionalFixture();
 const entities=new Map(base.world.entities.map(e=>[e.id,e]));
 // Detached witness IDs must still satisfy the native diagnostic address contract.
 const ns=base.world.allocation.namespaces[0],obstacleId='e:'+ns.namespace+':'+(ns.highWater+1),roadId='e:'+ns.namespace+':'+(ns.highWater+2);
 assert(!entities.has(obstacleId)&&!entities.has(roadId));
 const obstacle={...b,id:obstacleId,geometry:{...b.geometry,transform:{...b.geometry.transform,x:b.geometry.transform.x+10000}}};
 const check=(es,filtered,m)=>{try{const run=()=>nwValidateExclusiveAccessRoute(path,binding,connection,es,m);return {result:filtered?nwWithResearchRouteBounds(m,run):run()};}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return {code:d.code,message:d.message,ids:d.affectedRecordIds};}};
 const variants=[new Map(entities),new Map([...entities,[obstacle.id,obstacle]]),new Map([...entities,[obstacle.id,{...obstacle,geometry:b.geometry}]]),new Map([...entities,[roadId,{...entities.get(connection.targetId),id:roadId}]])];
 for(const [i,es] of variants.entries()){
  const m=nwCreateStructureMeter(),n=nwCreateStructureMeter();const a=check(es,false,m),r=check(es,true,n);assert.deepEqual(r,a);
  if(i<2)assert.equal(r.result,true);else{assert.equal(r.code,'RELATIONSHIP_CONFLICT');assert.deepEqual(r.ids,[path.id,i===2?obstacleId:roadId]);}
  if(i===1)assert(n.snapshot().spent<m.snapshot().spent,'distant building must reduce exact work');
  const next=check(es,false,nwCreateStructureMeter());assert.deepEqual(next,a);
 }
 const q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0},m=nwCreateStructureMeter(2000000),n=nwCreateStructureMeter(2000000);
 const reference=nwChooseReplication(base,q,m),research=nwWithResearchRouteBounds(n,()=>nwChooseReplication(base,q,n));
 assert.deepEqual(research.plan,reference.plan);assert.deepEqual(research.proposal.project,reference.proposal.project);assert.deepEqual(research.proposal.effects,reference.proposal.effects);
 nwVerifyReplicationDelta(base,research.proposal.project,q,research.plan,research.proposal.effects,nwCreateStructureMeter(4000000));
 const low=nwCreateStructureMeter(1);assert.throws(()=>nwWithResearchRouteBounds(low,()=>nwValidateExclusiveAccessRoute(path,binding,connection,entities,low)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.equal(nwWithResearchRouteBounds(low,()=>true),true);
});

test('Connected Locality candidate-only research preserves exact functional copy and replay',()=>{
 const {host:original,b}=replicationFunctionalFixture(),bytes=original.save(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const researchConnectedLocality of [false,true]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchConnectedLocality,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),review=h.previewReplication(q);assert.equal(h.view(),base);const after=h.applyMove(review,review.effects.map(e=>e.id));
  nwValidateRelationships(after.document.project);results.push({project:after.document.project,effects:review.effects,connectivity:review.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.deepEqual(h.redo().document.project,after.document.project);
 }
 assert.deepEqual(results[1],results[0]);
 assert.throws(()=>nwCreatePreviewHost({...opts,researchConnectedLocality:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchConnectedLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Local Access doctrine: radius limits automatic copy discovery, preserves independent reconstruction and qualified-host exclusion',()=>{
 const {base,b}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const control=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000),200);
 assert.deepEqual(chosen.plan,control.plan);assert.deepEqual(chosen.proposal.project,control.proposal.project);
 const after=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000),200);
 nwVerifyReplicationDelta(base,after.project,q,chosen.plan,after.effects,nwCreateStructureMeter(4000000),200);nwValidateRelationships(after.project);
 assert.throws(()=>nwChooseReplication(base,q,nwCreateStructureMeter(2000000),0.000001),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
 assert.throws(()=>nwCreatePreviewHost({researchAccessRadius:50}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchAccessRadius:25,researchConnectedLocality:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Local Access: exact straight and bent service boundary, distant-only and wide-road witnesses',()=>{
 const straight=replicationFunctionalFixture();
 const bent=nwApiBentFrontageFixture();
 const r=indexed(bent.api,{operation:'frontage',targetId:bent.buildingId,polygonIndex:0,edgeIndex:1});bent.api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const worlds=[{project:straight.base,buildingId:straight.b.id},{project:bent.host.view().document.project,buildingId:bent.buildingId}];
 function prepared(project,buildingId){
  const w=project.world,es=new Map(w.entities.map(e=>[e.id,e])),building=es.get(buildingId),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===buildingId),path=es.get(binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=es.get(connection.targetId);
  const points=binding.payload.providerPort.end==='start'?path.geometry.points:[...path.geometry.points].reverse();
  assert.equal(points.length,2);const [a,b]=points,len=Math.hypot(b.x-a.x,b.y-a.y),direction={x:(b.x-a.x)/len,y:(b.y-a.y)/len};
  const subset=new Map([building,road,es.get(road.payload.startId),es.get(road.payload.endId),path].map(e=>[e.id,e]));
  return {building,binding,path,connection,road,direction,es:subset};
 }
 const run=(c,radius)=>{const m=nwCreateStructureMeter(),points=nwGeometryWorldPolygons(c.es.get(c.building.id),m).flatMap(p=>p.outer),bounds={minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};return nwAccessFrontageProvider(c.path,c.binding,c.connection,c.es.get(c.road.id),c.es,c.direction,bounds,m,null,radius);};
 const distance=route=>Math.hypot(route.points.at(-1).x-route.points[0].x,route.points.at(-1).y-route.points[0].y);
 for(const world of worlds){
  const c=prepared(world.project,world.buildingId),control=run(c,null),d=distance(control);assert(d>0);assert.deepEqual(run(c,d),control);assert.deepEqual(run(c,d+0.001),control);
  // A tighter radius may select another station, but it may never admit a terminal outside it.
  try{const tighter=run(c,d-0.001);assert(distance(tighter)<=d-0.001);}catch(error){assert(['RELATIONSHIP_CONFLICT','GEOMETRIC_CONFLICT','CANDIDATE_UNAVAILABLE'].includes(nwGetDiagnostic(error)?.code));}
 }
 const c=prepared(straight.base,straight.b.id);assert.equal(c.road.geometry.interior.length,0);
 const t=c.building.geometry.transform,far={...c.building,geometry:{...c.building.geometry,transform:{...t,x:t.x-c.direction.x*60,y:t.y-c.direction.y*60}}};
 c.es.set(far.id,far);const control=run(c,null),d=distance(control);assert(d>50&&d<100);
 for(const radius of [25,50])assert.throws(()=>run(c,radius),e=>['RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE'].includes(nwGetDiagnostic(e)?.code));
 for(const radius of [100,200])assert.deepEqual(run(c,radius),control);
 const wide={...c.road,payload:{...c.road.payload,width:c.road.payload.width+2}};c.es.set(wide.id,wide);
 const wider=run(c,null),wd=distance(wider);assert(wd<d);assert.deepEqual(run(c,wd),wider);
});

test('Royal Cartography II: fresh obstruction grid includes every reference envelope hit and preserves order or falls back',()=>{
 const box=(x,y,w=2,h=2)=>({minX:x,minY:y,maxX:x+w,maxY:y+h});
 const rows=Array.from({length:64},(_,i)=>({id:String(i),box:box((i%8)*32-128,Math.floor(i/8)*32-128)}));
 rows.push({id:'overflow',box:box(-10000,-1,20000,2)});rows.push({id:'boundary',box:box(16,16)});
 const m=nwCreateStructureMeter(),grid=nwBuildObstructionGrid(rows,m);assert(grid);
 for(const [query,pad] of [[box(-130,-130),0],[box(13,13),1],[box(15.99999999,16,0,0),0],[box(0,0),20],[box(-500,0),0],[box(-10000,-10000,20000,20000),0]]){
  const hits=nwQueryObstructionGrid(grid,query,pad,m);if(hits===null)continue;
  assert.deepEqual(hits,[...new Set(hits)].sort((a,b)=>a-b));
  for(const [i,{box:b}] of rows.entries())if(query.maxX+pad+1e-7>=b.minX&&b.maxX+pad+1e-7>=query.minX&&query.maxY+pad+1e-7>=b.minY&&b.maxY+pad+1e-7>=query.minY)assert(hits.includes(i),'missing obstruction '+i);
 }
 assert.equal(nwQueryObstructionGrid(grid,box(-10000,-10000,20000,20000),0,m),null);
 assert.equal(nwBuildObstructionGrid(rows.slice(0,2),m),null);
 const shifted=rows.map((r,i)=>i===0?{...r,box:box(15,15)}:r),fresh=nwBuildObstructionGrid(shifted,m);assert(nwQueryObstructionGrid(fresh,box(15,15),0,m).includes(0));
});

test('Royal Cartography II: detached full relationship grid retains scan and bounds admission',()=>{
 const {base,b}=replicationFunctionalFixture(),project=structuredClone(base),w=project.world,ns=w.allocation.namespaces[0];
 for(let i=0;i<64;i++)w.entities.push({...structuredClone(b),id:'e:'+ns.namespace+':'+(++ns.highWater),geometry:{...structuredClone(b.geometry),transform:{...b.geometry.transform,x:2000+(i%8)*32,y:2000+Math.floor(i/8)*32}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 // A medium generated world supplies many real consumers and connections.
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});const medium=h.generate({preset:'medium',seed:42,name:'Cartography II'}).document.project;
 for(const p of [project,medium]){
  const results=['scan','bounds','grid'].map(obstructionMode=>nwValidateRelationships(p,nwCreateStructureMeter(),{obstructionMode,obstructionTelemetry:true}));
  for(const r of results)assert.deepEqual([r.entityCount,r.relationCount,r.requiredBindings],[results[0].entityCount,results[0].relationCount,results[0].requiredBindings]);
  assert(results[2].obstructionTelemetry.buildingVisits<=results[1].obstructionTelemetry.buildingVisits);
 }
});

test('Liberation of Highways: fresh candidate and proof grid road split retains exact result and replay',()=>{
 const original=fixture().host,doc=structuredClone(original.view().document),w=doc.project.world,ns=w.allocation.namespaces[0],b=w.entities.find(e=>e.kind==='building');
 for(let i=0;i<40;i++)w.entities.push({...structuredClone(b),id:'e:'+ns.namespace+':'+(++ns.highWater),geometry:{...structuredClone(b.geometry),transform:{...b.geometry.transform,x:2000+(i%8)*32,y:2000+Math.floor(i/8)*32}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 const bytes=nwEncodeNativeDocument(doc),road=w.entities.find(e=>e.kind==='road'),q={operation:'road-split',targetId:road.id,distance:24};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const [researchRelationshipGrid,researchHighwayProofGrid] of [[false,false],[true,false],[true,true]]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchRelationshipGrid,researchHighwayProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),before=h.history(),r=h.previewRoad(q);assert.equal(h.view(),base);assert.deepEqual(h.history(),before);
  const after=h.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(after.document.project);results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.deepEqual(h.redo().document.project,after.document.project);
 }
 assert.deepEqual(results[1],results[0]);assert.deepEqual(results[2],results[0]);
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHighwayProofGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHighwayProofGrid:true,researchRelationshipGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchRelationshipGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchRelationshipGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const m=nwCreateStructureMeter(1);assert.throws(()=>nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(doc.project,m)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(nwWithResearchRelationshipGrid(m,()=>true),true);
});

test('Royal Treasury: doubled edit allowances remain research-only, exact and bounded',()=>{
 assert.throws(()=>nwCreateStructureMeter(8000000),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const meter=nwCreateResearchEditMeter();meter.spend(8000000);assert.deepEqual(meter.snapshot(),{spent:8000000,remaining:0});assert.throws(()=>meter.spend(),e=>{const d=nwGetDiagnostic(e);return d?.code==='RESOURCE_EXHAUSTED'&&d.work.spent===8000000&&d.work.budget===8000000;});
 const {host:original,b}=replicationFunctionalFixture(),bytes=original.save(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const researchDoubleWork of [false,true]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchDoubleWork,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),r=h.previewReplication(q);assert.equal(h.view(),base);const after=h.applyMove(r,r.effects.map(e=>e.id)),factor=researchDoubleWork?2:1,work=h.attemptWork();
  assert.equal(work.review.limit,2000000*factor);assert.equal(work.apply.limit,4000000*factor);nwValidateRelationships(after.document.project);
  results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.equal(h.historyWork().limit,4000000*factor);
  assert.deepEqual(h.redo().document.project,after.document.project);assert.equal(h.historyWork().limit,4000000*factor);
 }
 assert.deepEqual(results[1],results[0]);assert.throws(()=>nwCreatePreviewHost({researchDoubleWork:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.throws(()=>nwCreatePreviewHost({...opts,researchDoubleWork:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Guardians I: independent grid rejects changed path obstacles, width contacts and preserves first diagnostic',()=>{
 const {base,b,path,connection}=replicationFunctionalFixture(),project=structuredClone(base),w=project.world,ns=w.allocation.namespaces[0];
 const add=e=>{e.id='e:'+ns.namespace+':'+(++ns.highWater);w.entities.push(e);return e;};
 // Detached unbound routes are legitimate explicit editor records. Place them
 // away from the generated neighborhood, with at least 32 rows per index.
 const p=add({...structuredClone(path),geometry:{kind:'freePath',points:[{x:-50,y:-16,z:0},{x:-10,y:-16,z:0}]}});
 const makeBuilding=(x,y)=>add({...structuredClone(b),geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x,y,z:0,rotation:0}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 for(let i=0;i<40;i++)makeBuilding(2000+(i%8)*32,2000+Math.floor(i/8)*32);
 // Resting footprints must stay clear even of the widened road corridor.
 const first=makeBuilding(-40,-50),second=makeBuilding(-20,-50);
 const template=w.entities.find(e=>e.id===connection.targetId),junction=w.entities.find(e=>e.id===template.payload.startId);
 function road(x,y,width){const a=add({...structuredClone(junction),geometry:{kind:'point',position:{x,y,z:0}}}),z=add({...structuredClone(junction),geometry:{kind:'point',position:{x:x+12,y,z:0}}});
  return add({...structuredClone(template),geometry:{kind:'path',interior:[]},payload:{...template.payload,startId:a.id,endId:z.id,width}});
 }
 for(let i=0;i<34;i++)road(3000+i*40,3000,2);
 const other=road(-37,-24,2);
 const inspect=(mode)=>{try{const r=nwValidateRelationships(project,nwCreateStructureMeter(),{obstructionMode:mode,obstructionTelemetry:true});return {accepted:true,stats:r.obstructionTelemetry};}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return {accepted:false,code:d.code,message:d.message,ids:d.affectedRecordIds};}};
 const check=(id=null)=>{const a=inspect('scan'),r=inspect('grid'),bounds=inspect('bounds');
  if(id===null){assert(a.accepted&&r.accepted&&bounds.accepted);assert(r.stats.buildingVisits<bounds.stats.buildingVisits);assert(r.stats.roadVisits<bounds.stats.roadVisits);}
  else{assert.equal(a.accepted,false);assert.equal(a.code,'RELATIONSHIP_CONFLICT');assert.deepEqual(a.ids,[p.id,id]);assert.deepEqual(r,a);assert.deepEqual(bounds,a);}
 };
 check();first.geometry.transform.y=-17;check(first.id);
 second.geometry.transform.y=-17;check(first.id);
 first.geometry.transform.y=-50;check(second.id);
 second.geometry.transform.y=-50;check();
 // Confirm the widened road is geometrically admissible before testing
 // its relationship-only interference with the unbound access route.
 other.payload.width=16;nwGuardianGeometry(project,nwCreateStructureMeter());check(other.id);
 other.payload.width=2;check();
});

test('Royal Guardians II: research road proof grid preserves consent, authority and stale-review atomicity',()=>{
 const {api,host:original}=fixture(),road=api.world.getEntities('road')[0],q={operation:'road-split',targetId:road.id,distance:24};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchRelationshipGrid:true,researchHighwayProofGrid:true};
 const open=bytes=>{let n=100;const h=nwCreatePreviewHost({...opts,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);return h;};
 const h=open(original.save()),base=h.view(),history=h.history();
 const r=h.previewRoad(q);assert.throws(()=>h.applyMove(r,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 const stale=h.previewRoad(q);h.cancelMove();assert.throws(()=>h.applyMove(stale,stale.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 const lock=api.edit.preview({operation:'policy',targetId:road.id,kind:'rule',actor:'manual',action:'reshape',decision:'deny'});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const protectedHost=open(original.save()),protectedBase=protectedHost.view(),protectedHistory=protectedHost.history();
 assert.throws(()=>protectedHost.previewRoad(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.equal(protectedHost.view(),protectedBase);assert.deepEqual(protectedHost.history(),protectedHistory);
});

test('United Kingdom A: deterministic connected city fixtures and independent network witness',()=>{
 for(const tiles of [1,4,8,16]){
  const a=unitedCityFixture(tiles),b=unitedCityFixture(tiles);
  assert.deepEqual(a.bytes,b.bytes);assert.deepEqual(a.counts,b.counts);
  assert.equal(a.counts.buildings,tiles*8);assert.equal(a.counts.components,1);assert.equal(a.counts.servedBuildings,tiles*8);
  assert.equal(a.counts.reachableJunctions,tiles*3);assert.equal(a.counts.roads,tiles*3-1);
  nwValidateRelationships(a.document.project);
  if(tiles>1){
   const disconnected=structuredClone(a.document.project);
   disconnected.world.entities=disconnected.world.entities.filter(e=>e.id!==a.bridges[0]);
   // A disconnected city is valid native geometry, but not this benchmark.
   nwValidateRelationships(disconnected);
   assert.throws(()=>assertUnitedRoadNetwork(disconnected),/not a single connected component/);
  }
 }
});

test('United Kingdom A: connector split preserves network service through apply and replay',()=>{
 const input=unitedCityFixture(4),h=fixture().host;h.open(input.bytes);
 const base=h.view(),r=h.previewRoad({operation:'road-split',targetId:input.bridges[0],distance:52});
 assert.equal(h.view(),base);const after=h.applyMove(r,r.effects.map(e=>e.id)),counts=assertUnitedRoadNetwork(after.document.project);
 assert.equal(counts.roads,input.counts.roads+1);assert.equal(counts.junctions,input.counts.junctions+1);assert.equal(counts.servedBuildings,input.counts.servedBuildings);
 nwValidateRelationships(after.document.project);
 assert.deepEqual(assertUnitedRoadNetwork(h.undo().document.project),input.counts);
 assert.deepEqual(assertUnitedRoadNetwork(h.redo().document.project),counts);
});

test('United Kingdom B: fresh full admission grids preserve canonical archive bytes and independent decode',()=>{
 for(const tiles of [4,16]){
  const a=unitedCityFixture(tiles),b=unitedCityFixture(tiles,{admission:'grid'});
  assert.deepEqual(b.bytes,a.bytes);assert.deepEqual(b.counts,a.counts);
  const m=nwCreateStructureMeter(),n=nwCreateStructureMeter();
  const scan=decodeUnitedAdmission(a.bytes,m),grid=decodeUnitedAdmission(a.bytes,n,'grid');
  assert.deepEqual(grid.document,scan.document);
  assert.deepEqual(assertUnitedRoadNetwork(grid.document.project),a.counts);
  assert.deepEqual([grid.evidence.entityCount,grid.evidence.relationCount,grid.evidence.requiredBindings],[scan.evidence.entityCount,scan.evidence.relationCount,scan.evidence.requiredBindings]);
  if(tiles===16)assert(n.snapshot().spent<m.snapshot().spent,'fresh grid must reduce full admission work');
  // A fresh grid must reject changed invalid geometry, not reuse the proof
  // from a previous successful archive. Both paths see identical diagnostics.
  const invalid=structuredClone(a.document),buildings=invalid.project.world.entities.filter(e=>e.kind==='building');
  buildings[1].geometry=structuredClone(buildings[0].geometry);
  const reject=mode=>{try{encodeUnitedAdmission(invalid,nwCreateStructureMeter(),mode);assert.fail('invalid geometry admitted');}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return d;}};
  const expected=reject('scan');assert.equal(expected.code,'GEOMETRIC_CONFLICT');assert.deepEqual(reject('grid'),expected);
  const badArchive=JSON.stringify(invalid);
  const rejectDecode=mode=>{try{decodeUnitedAdmission(new TextEncoder().encode(badArchive),nwCreateStructureMeter(),mode);assert.fail('invalid archive admitted');}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return d;}};
  assert.deepEqual(rejectDecode('grid'),rejectDecode('scan'));
 }
 const low=nwCreateStructureMeter(1);
 assert.throws(()=>encodeUnitedAdmission(unitedCityFixture(1).document,low,'grid'),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 // Both geometry and relationship scopes must close even on refusal.
 assert.equal(withUnitedAdmissionGrid(low,()=>true),true);
});

test('Royal Gatehouse E: research host independently adopts and saves full connected cities',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const create=()=>{let n=10000;return nwCreatePreviewHost({...opts,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});};
 const h=create();
 for(const tiles of [16,64,128]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),before=h.view(),next=h.open(input.bytes);
  assert.equal(h.view(),next);assert.equal(next.revision,(before?.revision??0)+1);assert(Object.isFrozen(next.document.project.world.entities));
  assert.deepEqual(assertUnitedRoadNetwork(next.document.project),input.counts);
  assert.deepEqual(next.document,decodeUnitedAdmission(input.bytes,nwCreateStructureMeter(),'grid').document);
  assert(next.plan);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);
  assert(h.factStats().adoptionWork<=6000000);
  assert.deepEqual(h.save(),input.bytes);
 }
 // Malformed or invalid imports must preserve the accepted session and history.
 const before=h.view(),history=h.history(),facts=h.factStats();
 const bad=structuredClone(before.document),buildings=bad.project.world.entities.filter(e=>e.kind==='building');
 buildings[1].geometry=structuredClone(buildings[0].geometry);
 assert.throws(()=>h.open(new TextEncoder().encode(JSON.stringify(bad))),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.deepEqual(h.factStats(),facts);
 assert.throws(()=>h.open(new TextEncoder().encode('{')),e=>!!nwGetDiagnostic(e));
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 assert.throws(()=>nwCreatePreviewHost({researchAdmissionGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Coronation stretched2K lifecycle evidence retains original budgets and original-law oracle',async()=>{
 const {measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('stretched');assert.equal(r.rows.length,6);assert.equal(r.admission.status,'passed');assert.equal(r.counts.buildings,2048);assert.equal(r.counts.entities,8191);assert.equal(r.counts.relations,8448);
 assert.equal(r.status,'passed');for(const x of r.rows){assert.equal(x.status,'passed');assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);assert(x.undoWork.success&&x.redoWork.success);assert.equal(x.undoWork.limit,4000000);assert.equal(x.redoWork.limit,4000000);}
 console.log('ROYAL_CORONATION_NODE '+JSON.stringify(r));
});

test('Detached F tiered grid conservatively covers long roads, boundaries, retained layer changes and capped fallback',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS),m=r.meter(),box=(x,y,w=2,h=2)=>({minX:x,minY:y,maxX:x+w,maxY:y+h}),rows=Array.from({length:128},(_,i)=>({id:String(i),box:box((i%16)*600-4800,Math.floor(i/16)*128-512)}));
 rows.push({id:'long-negative',box:box(-99999,-1,199998,2)},{id:'vertical',box:box(15.99999999,-99999,2,199998)},{id:'boundary',box:box(16,16,0,0)});
 const check=(index,current)=>{for(const [q,pad]of [[box(-4800,-512),0],[box(15.99999999,16,0,0),0],[box(0,0),2],[box(-100000,-1),1],[box(99998,-1),1],[box(-640,0),0]]){const hits=r.grid.query(index,q,pad,m);assert(hits);assert.deepEqual(hits,[...new Set(hits)].sort((a,b)=>a-b));for(const [i,{box:b}]of current.entries())if(q.maxX+pad+1e-7>=b.minX&&b.maxX+pad+1e-7>=q.minX&&q.maxY+pad+1e-7>=b.minY&&b.maxY+pad+1e-7>=q.minY)assert(hits.includes(i),'missing F obstruction '+i);}};
 const built=r.grid.retain(rows,m,null,true);assert.equal(built.mode,'rebuilt');check(built.index,rows);assert(built.index.layerSizes.length>1);assert.equal(r.grid.retain(rows,m,built.index,true).mode,'reused');
 const changed=rows.map((v,i)=>i===128?{...v,box:box(16,16)}:i===0?{...v,box:box(-99999,-1,199998,2)}:v),updated=r.grid.retain(changed,m,built.index,true);assert.equal(updated.mode,'updated');assert.equal(updated.index,built.index);check(updated.index,changed);
 const reordered=[...changed].reverse(),rebuilt=r.grid.retain(reordered,m,updated.index,true);assert.equal(rebuilt.mode,'rebuilt');check(rebuilt.index,reordered);
 assert.equal(r.grid.query(rebuilt.index,box(-99999,-99999,199998,199998),0,m),null);assert.equal(r.grid.build(rows.slice(0,2),m),null);assert.equal(r.grid.build(rows.map((v,i)=>i===0?{...v,box:box(NaN,0)}:v),m),null);
 assert.equal(r.grid.build(Array.from({length:4096},(_,i)=>({id:String(i),box:box(i*32,0,63,63)})),m),null);
 const exhausted=r.meter(1);assert.throws(()=>r.grid.build(rows,exhausted),e=>r.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');check(r.grid.build(rows,m),rows);
});

test('Detached F completes all six sparse 2K lifecycles within unchanged budgets and original independent law',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_F_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),runtime=await accelerationLawFactory(BREAKTHROUGH_F_OPTIONS),r=await measureCoronationLayout('sparse',{runtime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);assert(x.work.review.spent<=2000000&&x.work.apply.spent<=4000000);assert.equal(x.independent.status,'passed');assert.equal(x.independent.limit,6000000);for(const k of ['undoWork','redoWork']){assert.equal(x[k].success,true);assert.equal(x[k].limit,4000000);assert(x[k].spent<=4000000);}assert.equal(x.history.limit,32);assert.equal(x.history.byteLimit,16777216);}
});

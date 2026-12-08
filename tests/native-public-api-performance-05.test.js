// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Acceleration independent numeric confirmation conserves qualified results and budgets',async()=>{
 const {confirmAccelerationNumbers}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await confirmAccelerationNumbers({samples:1,tiles:1,warmup:false});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});
 assert.equal(r.warmup,false);assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','access']);assert(r.layouts[0].cases.every(c=>c.pairs[0].exactParity));
 await assert.rejects(()=>confirmAccelerationNumbers({samples:0}));await assert.rejects(()=>confirmAccelerationNumbers({tiles:2}));await assert.rejects(()=>confirmAccelerationNumbers({warmup:1}));
});

test('Royal Acceleration BatchC capacity census exposes structural ceiling without admitting oversized cities',async()=>{
 const {auditAccelerationCapacity}=await import('../scripts/development/royal-memory-baseline.mjs'),r=await auditAccelerationCapacity();assert.equal(r.rows.length,10);assert.equal(r.entityLimit,4608);assert.equal(r.relationLimit,8192);
 for(const row of r.rows){assert.equal(row.counts.entities,4*row.buildings-1);assert.deepEqual(row.modes.numeric.diagnostic,row.modes.reference.diagnostic);
  if(row.buildings<=1152)assert.equal(row.modes.reference.diagnostic,null);else{assert.equal(row.modes.reference.spent,22);assert.equal(row.modes.reference.diagnostic.code,'INVALID_INPUT');assert.equal(row.modes.reference.diagnostic.message,'Native world structure: entities length');assert.equal(row.archiveAdmission,undefined);}
 }
});

test('Royal Two Thousand B writer batches syntax with exact bytes and unchanged token/depth/value/byte refusals',async()=>{
 const {accelerationLawFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),a=await accelerationLawFactory(),b=await accelerationLawFactory({batchedWriter:true});
 const valid=[null,true,false,42,'雪🌿\n"',[],{},[1,'two',{z:false,a:null}],Object.assign(Object.create(null),{z:3,a:2})];
 for(let i=0;i<120;i++)valid.push({z:Array.from({length:i%11},(_,j)=>({n:i+j,text:'東京🌿'.repeat(j)})),a:i/8});
 let savings=0;
 for(const value of valid){const am=a.meter(),bm=b.meter(),x=a.writer(value,am,null,true),y=b.writer(value,bm,null,true);assert.deepEqual(y,x);assert(bm.snapshot().spent<=am.snapshot().spent);savings+=am.snapshot().spent-bm.snapshot().spent;}
 assert(savings>0);
 let deep=null;for(let i=0;i<66;i++)deep=[deep];
 const sparse=Array(2),unsafe=JSON.parse('{"__proto__":0}'),invalid=[undefined,()=>{},1n,NaN,Infinity,-0,'\ud800','x'.repeat(4095),deep,sparse,unsafe,Array(1200001).fill(null),Array(4700).fill('字'.repeat(1500))];
 const codes=new Set();
 for(const value of invalid){const errors=[];for(const rt of [a,b])assert.throws(()=>rt.writer(value,rt.meter()),e=>{const d=rt.diagnostic(e);assert(d);errors.push({code:d.code,message:d.message});codes.add(d.code);return true;});assert.deepEqual(errors[1],errors[0]);}
 assert(codes.has('RESOURCE_EXHAUSTED'));assert(codes.has('INTERNAL_VERIFICATION_DEFECT'));
 for(const rt of [a,b]){const m=rt.meter();m.spend(5999999);assert.throws(()=>rt.writer({a:[1]},m),e=>rt.diagnostic(e)?.code==='RESOURCE_EXHAUSTED');}
});

test('Royal Two Thousand B preparation scope closes after injected failure and retains exact control work when disabled',async()=>{
 const {accelerationLawFactory,TWO_K_PREPARATION_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_PREPARATION_OPTIONS),input=unitedCityFixture(1,{admission:'grid'});let n=340000,preparationMeter=null;
 const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const before=h.view(),history=h.history();let hit=false;
 try{rt.observe(()=>h.previewCoordinated({...input.requests.move,dx:0,dy:1}),{fault(kind,m){if(kind==='preparation-scribe'&&!hit){hit=true;preparationMeter=m;throw Error('injected preparation fault');}}});}catch(e){assert.match(e.message,/injected preparation fault/);}
 assert(hit);assert.equal(rt.frozenActive(preparationMeter),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);h.cancelMove();
 const control=await accelerationLawFactory({numbers:true}),products=[];
 for(const runtime of [{create:nwCreateEditorHost},control]){let k=350000;const host=runtime.create({entropy:()=>String(++k).padStart(32,'0')});host.open(input.bytes);const review=host.previewCoordinated({...input.requests.move,dx:0,dy:1});host.applyMove(review,review.effects.map(e=>e.id));products.push({project:host.view().document.project,work:host.attemptWork(),preparation:{...host.preparationWork(),ms:0}});}
 assert.deepEqual(products[1],products[0]);
});

test('Royal Two Thousand B06 local copy independently checks every added collision and service against full law',async()=>{
 const {accelerationLawFactory,TWO_K_B06_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_B06_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=unitedCityFixture(1,{admission:'grid'});let n=390000;
 const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const base=h.view().document.project,district=rt.createDistrict(base),chosen=oracle.chooseReplica(base,input.requests.copy),good=chosen.proposal.project,ne=base.world.entities.length,nr=base.world.relations.length;
 assert(district.validate(good));oracle.validateAdmission(good);
 const variant=mutate=>{const p={...good,world:{...good.world,entities:[...base.world.entities,...structuredClone(good.world.entities.slice(ne))],relations:[...base.world.relations,...structuredClone(good.world.relations.slice(nr))]}};mutate(p.world.entities.slice(ne),p.world.relations.slice(nr),p);return p;};
 const source=base.world.entities.find(e=>e.id===input.requests.move.targetId),sourceBinding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===source.id),sourcePath=base.world.entities.find(e=>e.id===sourceBinding.targetId),sourceConnection=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===sourcePath.id);
 const cases=[
  ['source-overlap',(es,rs)=>{es[0].geometry=structuredClone(source.geometry);es[1].geometry=structuredClone(sourcePath.geometry);rs.find(r=>r.kind==='connection').payload=structuredClone(sourceConnection.payload);}],
  ['road-overlap',es=>{es[0].geometry.transform.y=1;}],
  ['source-touch',es=>{es[0].geometry.transform.x=16;}],
  ['wide-new-path',es=>{es[1].payload.width=1000000;}],
  ['self-crossing',es=>{es[0].geometry.polygons[0].outer=[{x:0,y:0},{x:6,y:8},{x:0,y:8},{x:6,y:0}];}],
  ['hole-outside',es=>{es[0].geometry.polygons[0].holes=[[{x:20,y:20},{x:20,y:21},{x:21,y:21},{x:21,y:20}]];}],
  ['collapsed-edge',es=>{es[0].geometry.polygons[0].outer[1]={x:.001,y:0};}],
  ['unrelated-building-route',es=>{es[1].geometry.points=[{x:24,y:8,z:0},{x:24,y:6,z:0},{x:36,y:6,z:0},{x:36,y:12,z:0},{x:45,y:12,z:0},{x:45,y:4,z:0},{x:24,y:4,z:0},{x:24,y:3,z:0}];}],
  ['reverse-source-path',(es,rs)=>{es[0].geometry.transform={...es[0].geometry.transform,x:10,y:4};es[0].geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:2},{x:0,y:2}],holes:[]}];es[1].geometry.points=[{x:13,y:4,z:0},{x:13,y:3,z:0}];rs.find(r=>r.kind==='connection').payload=structuredClone(sourceConnection.payload);}],
  ['provider-locator-kind',(_es,rs)=>{rs.find(r=>r.kind==='access-binding').payload.providerPort={kind:'roadStation',distance:0,side:'left'};}],
  ['connection-locator-kind',(_es,rs)=>{rs.find(r=>r.kind==='connection').payload.sourcePort={kind:'port',key:'entry'};}],
  ['closed-new-path',es=>{es[1].payload.rights='closed';}],
  ['missing-entrance',es=>{es[0].payload.ports=[];}],
  ['invalid-owner',(_es,rs)=>{rs.find(r=>r.kind==='admin-owner').targetId=source.id;}],
  ['unallocated-id',es=>{es[0].id='e:'+'f'.repeat(32)+':1';}]
 ];let reverse=false;
 for(const [name,mutate]of cases){const p=variant(mutate);let full=null,local=null,result;try{oracle.validateAdmission(p);}catch(e){full=oracle.diagnostic(e);assert(full,name+' unexpected full-law defect');}assert(full,name+' must be an invalid world');try{result=district.validate(p);}catch(e){local=rt.diagnostic(e);assert(local,name+' unexpected local-law defect');}assert(result===null||local,name+' local proof accepted invalid world');if(local)assert.equal(local.code,full.code,name);if(name==='reverse-source-path'){assert.equal(full.code,'RELATIONSHIP_CONFLICT');assert(local&&/obstructed by building/.test(local.message));reverse=true;}}
 assert(reverse);assert(district.validate(good),'failed proofs poisoned immutable baseline');
 let getters=0;const getter=variant(es=>Object.defineProperty(es[0],'payload',{enumerable:true,get(){getters++;return {};}}));assert.throws(()=>district.validate(getter),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(getters,0);
 const different=oracle.chooseReplica(base,{...input.requests.copy,dy:1}).proposal;assert(district.validate(different.project));assert.throws(()=>oracle.verifyReplica(base,different.project,input.requests.copy,chosen.plan,different.effects),e=>oracle.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 const changed=variant((_es,_rs,p)=>{p.world.entities[0]={...p.world.entities[0]};});assert.equal(district.validate(changed),null);
});

test('Royal Two Thousand snapshots complete small lifecycle and compiled holes preserve qualified outputs',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildNativePreview}=await import('../scripts/development/native-standalone.mjs'),{Script}=await import('node:vm'),html=await buildNativePreview(),rt=await accelerationLawFactory({...TWO_K_SNAPSHOT_OPTIONS,browserHtml:html}),script=rt.html.slice(rt.html.lastIndexOf('<script>')+8,rt.html.lastIndexOf('</script>')),anchor='\nnwMountPreview();\n})();',create=new Script(script.replace(anchor,'\nreturn nwCreateEditorHost;\n})();')).runInThisContext(),input=unitedCityFixture(1,{admission:'grid'});assert.equal(rt.options.rectangles,false);
 for(const kind of ['copy','access','direct']){const products=[];for(const factory of [nwCreateEditorHost,rt.create,create]){let n=450000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(input.bytes);const before=h.view(),r=kind==='copy'?h.previewReplication(input.requests.copy):h.previewCoordinated({...input.requests.move,...(kind==='direct'?{dx:0,dy:1}:{})});assert.equal(h.view(),before);h.applyMove(r,r.effects.map(e=>e.id));const after=h.view().document.project;h.undo();assert.deepEqual(h.redo().document.project,after);products.push({project:after,effects:r.effects,bytes:h.save(),history:h.history()});}assert.deepEqual(products[1],products[0]);assert.deepEqual(products[2],products[0]);}
 const doc=structuredClone(input.document),building=doc.project.world.entities.find(e=>e.id===input.requests.move.targetId);building.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:8},{x:0,y:9}],holes:[[{x:2,y:2},{x:2,y:4},{x:4,y:4},{x:4,y:2}]]}];const products=[];for(const factory of [nwCreateEditorHost,create]){let n=460000;const h=factory({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(doc)));const r=h.previewReplication(input.requests.copy);h.applyMove(r,r.effects.map(e=>e.id));h.undo();h.redo();products.push(h.save());}assert.deepEqual(products[1],products[0]);assert.equal(await buildNativePreview(),html);
});

test('Royal Two Thousand snapshots failed Review Apply and replay discard structural scopes and preserve exact retry',async()=>{
 const {accelerationLawFactory,TWO_K_SNAPSHOT_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),rt=await accelerationLawFactory(TWO_K_SNAPSHOT_OPTIONS),input=unitedCityFixture(1,{admission:'grid'});const products=[];
 for(const inject of [false,true]){let n=470000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);const preview=()=>h.previewCoordinated({...input.requests.move,dx:0,dy:1}),refuse=run=>{const before=h.view(),history=h.history();let hit=false,captured=null;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='structure'&&rt.owned.active(m)&&!hit){hit=true;captured=m;throw Error('injected owned traversal failure');}}}));assert(hit);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)refuse(preview);let r=preview();if(inject){refuse(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const apply=h.attemptWork().apply;if(inject)refuse(()=>h.undo());h.undo();const undo=h.historyWork();h.redo();products.push({project:h.view().document.project,apply,undo,redo:h.historyWork(),history:h.history()});}assert.deepEqual(products[1],products[0]);
});

test('Royal Breakthrough A broadened owned scopes close after candidate and Apply faults in every added family',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_STRUCTURE_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_STRUCTURE_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),cases=twoThousandOperationCases(input);
 for(const id of ['group-buildings-2','rotate-parcel-15','vertex-parcel','split-local','land-create','move-region']){const spec=cases.find(c=>c.id===id),products=[];for(const inject of [false,true]){let n=660000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const preview=()=>h[spec.method](spec.request,...spec.args),fault=fn=>{const before=h.view(),history=h.history();let captured=null;assert.throws(()=>rt.observe(fn,{fault(kind,m){if(kind==='structure'&&rt.owned.active(m)&&!captured){captured=m;throw Error('injected-broad-owned');}}}));assert(captured,id);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(inject)fault(preview);let r=preview();if(inject){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)));r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const apply=h.attemptWork().apply;h.undo();h.redo();products.push({project:h.view().document.project,history:h.history(),apply,redo:h.historyWork()});}assert.deepEqual(products[1],products[0],id);}
});

test('Royal Breakthrough C structural shapes retain allocation kind descriptor and dangling checks',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),base=input.document.project;
 const mutations=[
  p=>{p.world.entities[0]={...p.world.entities[0],kind:'building'};},
  p=>{p.world.allocation.namespaces[0].next=1;},
  p=>{p.world.entities[0]={...p.world.entities[0],geometry:{...p.world.entities[0].geometry,polygons:[]}};},
  p=>{p.world.entities[0]={...p.world.entities[0],payload:{bad:true}};},
  p=>{p.world.relations[0]={...p.world.relations[0],targetId:p.world.relations[0].sourceId};},
  p=>{p.world.entities.push(p.world.entities[0]);},
  p=>{p.world.entities=p.world.entities.filter(e=>e.id!==p.world.relations[0].targetId);},
  p=>{p.world.policies.locks.push({targetId:'e:00000000000000000000000000000001:9999',aspect:'existence'});}
 ];
 for(const mutate of mutations){const m=rt.meter(),close=rt.owned.beginInfrastructure(m);try{rt.structure(base,m);const candidate={...base,world:{...base.world,allocation:structuredClone(base.world.allocation),entities:[...base.world.entities],relations:[...base.world.relations],policies:structuredClone(base.world.policies)}};mutate(candidate);let a,b;try{nwValidateRelationships(candidate);}catch(e){a=nwGetDiagnostic(e);}try{rt.structure(candidate,m);}catch(e){b=rt.diagnostic(e);}assert(a&&b);assert.equal(b.code,a.code);}finally{close();assert.equal(rt.owned.active(m),false);}}
 // A cached geometry is keyed by exact immutable identity AND native kind;
 // fresh allocation and global identity constraints still execute.
 const m=rt.meter(),close=rt.owned.beginInfrastructure(m);try{rt.structure(base,m);const alias={...base,world:{...base.world,entities:[...base.world.entities],relations:[...base.world.relations]}};rt.structure(alias,m);let reads=0;const bad={...base,world:{...base.world,entities:[...base.world.entities]}};const first=bad.world.entities[0];bad.world.entities[0]={...first,geometry:Object.defineProperty({...first.geometry},'kind',{enumerable:true,get(){reads++;return 'area';}})};assert.throws(()=>rt.structure(bad,m),e=>rt.diagnostic(e)?.code==='INVALID_INPUT');assert.equal(reads,0);}finally{close();}
 assert.equal(rt.owned.known(base,rt.meter()),false);
});

test('Royal Breakthrough C road and container authority consent stale and topology refusals remain atomic',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),input=buildUnitedCityDocument(4,{columns:4});let n=730000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});const bytes=new TextEncoder().encode(JSON.stringify(input.document));h.open(bytes);
 const refusal=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>!code||rt.diagnostic(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 for(const spec of twoThousandOperationCases(input).slice(-10)){let r=h[spec.method](spec.request,...spec.args);refusal(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');r=h[spec.method](spec.request,...spec.args);h.cancelMove();refusal(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');}
 const locked=structuredClone(input.document),road=locked.project.world.entities.find(e=>e.kind==='road');locked.project.world.policies.locks.push({targetId:road.id,aspect:'geometry'});h.open(new TextEncoder().encode(JSON.stringify(locked)));refusal(()=>h.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width+.25}),'AUTHORITY_RESTRICTION');for(const kind of ['region','settlement']){const doc=structuredClone(input.document),target=doc.project.world.entities.find(e=>e.kind===kind);doc.project.world.policies.locks.push({targetId:target.id,aspect:'pose'});h.open(new TextEncoder().encode(JSON.stringify(doc)));refusal(()=>h.previewMove({targetId:target.id,dx:1,dy:0}),'AUTHORITY_RESTRICTION');}h.open(bytes);refusal(()=>h.previewLand({operation:'create',minX:0,minY:0,maxX:0,maxY:0}),'INVALID_INPUT');refusal(()=>h.previewRoad({operation:'road-draw',nodes:[{x:9000,y:9000},{x:9000,y:9000}],width:6}),'INVALID_INPUT');
});

test('Royal Breakthrough D mounted public requests match the manifest and complete all30real API control lifecycles',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_C_OPTIONS,twoThousandOperationCases,breakthroughPublicRequest,runBreakthroughMountedOperation}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_C_OPTIONS),oracle=await accelerationLawFactory({numbers:true}),input=buildUnitedCityDocument(4,{columns:4}),manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.44.0/manifest.json',import.meta.url),'utf8'));let n=780000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});
 h.open(new TextEncoder().encode(JSON.stringify(input.document)));
 const integration=nwCreatePublicApi({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>{
  const op=q.operation;if(['vertex-move','edge-move','corner-move'].includes(op))return h.previewVertex(q);if(op==='replicate')return h.previewReplication(q);if(op==='scale')return h.previewScale(q);if(op==='rotate'){const{allowClearance,...i}=q;return h.previewRotation(i,allowClearance);}if(op==='group-translate'){const{allowClearance,directOnly,...i}=q;return h.previewGroup(i,allowClearance,directOnly);}if(['create','container-create'].includes(op))return h.previewLand(q);if(['road-split','road-width','road-reshape','junction-create','road-draw'].includes(op))return h.previewRoad(q);if(op==='translate-direct'){const{operation,...i}=q;return h.previewMove(i);}return h.previewCoordinated(q);
 },requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:direction=>h[direction](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:bytes=>h.open(bytes),requestSave:workspace=>h.save(workspace),requestGenerate:q=>h.generate(q)}),a=integration.api,prior=globalThis.requestAnimationFrame;globalThis.requestAnimationFrame=fn=>queueMicrotask(fn);
 try{for(const spec of twoThousandOperationCases(input)){spec.publicRequest=breakthroughPublicRequest(spec);assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,spec.publicRequest),spec.id);a.world.importArchive({text:JSON.stringify(input.document),replace:true});const row=await runBreakthroughMountedOperation(a,h,spec,bytes=>{const m=oracle.meter();return{project:oracle.decodeAdmission(bytes,m,'grid').document.project,work:{limit:6000000,...m.snapshot()}};});assert.equal(row.status,'passed',spec.id);assert(row.cancel&&row.consent&&row.stale&&row.reopened);}}finally{if(prior===undefined)delete globalThis.requestAnimationFrame;else globalThis.requestAnimationFrame=prior;}
});

test('Royal Breakthrough D combined history reports actual2Kbudget gaps without granting completion credit',async()=>{
 const {measureBreakthroughDHistory}=await import('../scripts/development/royal-memory-baseline.mjs');for(const buildings of [32,2048]){const r=await measureBreakthroughDHistory({buildings});assert.equal(r.attempted,15);assert.equal(r.rows.length+r.blocked.length,15);for(const row of r.rows){assert(row.work.review.success&&row.work.apply.success);assert.equal(row.history.limit,32);assert.equal(row.history.byteLimit,16777216);assert(row.history.bytes<=16777216);}assert.equal(r.replays.length,2*r.retained);for(const row of r.replays){assert(row.work.success);assert.equal(row.work.limit,4000000);}assert.equal(r.evicted,r.rows.length-r.retained);assert.equal(r.independent.status,'passed');assert(r.independent.spent<=6000000);assert(r.branch&&r.consent&&r.stale&&r.invalidImport&&r.reopened);
  if(r.blocked.length){assert.equal(r.status,'partial');for(const b of r.blocked){assert.equal(b.id,'direct-far');assert.equal(b.diagnostic.code,'RESOURCE_EXHAUSTED');assert(b.atomic);assert.equal(b.independentAccepted.status,'passed');}}else assert.equal(r.status,'passed');
 }
});

test('Royal Breakthrough E fresh route proof grids discard Review and Apply faults with exact retry work',async()=>{
 const {accelerationLawFactory,BREAKTHROUGH_E_OPTIONS}=await import('../scripts/development/royal-memory-baseline.mjs'),{buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),rt=await accelerationLawFactory(BREAKTHROUGH_E_OPTIONS),input=buildUnitedCityDocument(4,{columns:4}),products=[];
 for(const injected of [false,true]){let n=820000;const h=rt.create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));h.previewCoordinated(input.requests.move);h.cancelMove();const preview=()=>h.previewCoordinated(input.requests.move),fault=(run,phase)=>{const injectedError=new Error('E injected fresh proof grid');const before=h.view(),history=h.history();let captured;assert.throws(()=>rt.observe(run,{fault(kind,m){if(kind==='research-route-inventory-build'&&!captured){captured=m;throw injectedError;}}}),e=>phase==='review'?e===injectedError:rt.diagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT'&&e.message.includes(injectedError.message));assert(captured);assert.equal(rt.owned.active(captured),false);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};if(injected)fault(preview,'review');let r=preview();if(injected){fault(()=>h.applyMove(r,r.effects.map(e=>e.id)),'apply');r=preview();}h.applyMove(r,r.effects.map(e=>e.id));const work=h.attemptWork();h.undo();h.redo();products.push({project:h.view().document.project,work,history:h.history(),replay:h.historyWork()});}assert.deepEqual(products[1],products[0]);
});

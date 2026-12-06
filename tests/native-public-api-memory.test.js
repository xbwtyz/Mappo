// Whole test registrations moved unchanged;shared fixtures remain test-only.
import { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture } from './native-public-api-support.mjs';

test('Royal Memory and Momentum batch2: entry ceiling,branch disposal and replacement retain exact ownership',()=>{
 let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Compact history ceiling'});const original=h.view().document.project,p=original.world.entities.find(e=>e.kind==='parcel'),states=[original];
 for(let i=1;i<=33;i++){const r=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:i,dy:0});states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);}
 assert.equal(h.history().undo,32);const allocation=states[33].world.allocation;
 for(let i=32;i>=1;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.history().redo,32);
 const r=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:40,dy:0}),before=h.view(),history=h.history();h.cancelMove();assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const next=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:40,dy:0});h.applyMove(next,next.effects.map(e=>e.id));assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);assert(h.history().bytes<history.bytes);
 const saved=h.save();h.open(saved);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);assert.equal(h.history().bytes,0);
});

test('Royal Memory and Momentum batch2: mixed compact copies and full-reference edits replay exact states',()=>{
 let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}),input=unitedCityFixture(1,{admission:'grid'});h.open(input.bytes);const states=[h.view().document.project];
 for(const [kind,q] of [['copy',input.requests.copy],['move',{...input.requests.move,dx:0,dy:1}],['policy',{kind:'lock',targetId:input.requests.move.targetId,aspect:'existence',enabled:true}]]){
  const r=kind==='copy'?h.previewReplication(q):kind==='move'?h.previewCoordinated(q):h.previewPolicy(q);states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);assert(h.history().bytes<=16777216);
 }
 const allocation=states.at(-1).world.allocation;
 for(let i=states.length-2;i>=0;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});
 for(let i=1;i<states.length;i++)assert.deepEqual(h.redo().document.project,{...states[i],world:{...states[i].world,allocation}});
});

test('Royal Memory and Momentum batch4: forty mixed edits preserve the bounded history floor,branch,archive and cache disposal',async()=>{
 const {memoryAuditFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),create=await memoryAuditFactory();let n=90000;
 const input=unitedCityFixture(8,{columns:1,admission:'grid'}),h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
 const states=[h.view().document.project],policyTarget=states[0].world.entities.filter(e=>e.kind==='parcel').at(-1).id,rows=[];let copies=0;
 const copyRequest=i=>{const tile=Math.floor(i/3);return {...input.requests.copy,dx:input.requests.copy.dx+(i%3)*24,dy:tile*64};};
 for(let i=0;i<40;i++){
  const kind=i%4;const r=kind===0?h.previewReplication(copyRequest(copies++)):kind===2?h.previewPolicy({kind:'lock',targetId:policyTarget,aspect:'existence',enabled:Math.floor(i/4)%2===0}):h.previewCoordinated({...input.requests.move,dx:0,dy:kind===1?1:-1});
  states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);assert.equal(h.history().undo,Math.min(i+1,32));assert(h.history().bytes<=16777216);rows.push({kind,review:h.attemptWork().review.spent,apply:h.attemptWork().apply.spent});
 }
 const final=states.at(-1),allocation=final.world.allocation,adjusted=p=>({...p,world:{...p.world,allocation}}),history=h.history(),replay=[];
 for(let i=39;i>=8;i--){assert.deepEqual(h.undo().document.project,adjusted(states[i]));replay.push(h.historyWork().spent);assert(h.historyWork().success);}
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.history().redo,32);assert.equal(h.history().bytes,history.bytes);
 const base=h.view(),before=h.history(),r=h.previewReplication(copyRequest(copies));h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),before);assert(r.effects.length>0);
 for(let i=9;i<=40;i++){assert.deepEqual(h.redo().document.project,adjusted(states[i]));replay.push(h.historyWork().spent);}
 assert.deepEqual(h.view().document.project,final);for(let i=0;i<3;i++)h.undo();
 const branch=h.previewReplication(copyRequest(copies)),branched=h.applyMove(branch,branch.effects.map(e=>e.id));assert.equal(h.history().redo,0);assert.equal(h.history().undo,30);assert.throws(()=>h.redo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const saved=h.save(),canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 assert.deepEqual(canonical(decodeUnitedAdmission(saved,nwCreateStructureMeter(),'grid').document.project),canonical(branched.document.project));
 const imported=h.open(saved);assert.deepEqual(canonical(imported.document.project),canonical(branched.document.project));assert.equal(h.history().bytes,0);assert.deepEqual(h.auditHistory().undo,[]);assert.deepEqual(h.auditHistory().redo,[]);assert.equal(h.preparationWork(),null);assert.notEqual(imported.document.project,branched.document.project);
 const isolated=create({entropy:()=>String(++n).padStart(32,'0')});isolated.open(saved);assert.deepEqual(h.factStats(),isolated.factStats());
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');h.previewReplication(copyRequest(copies+1));assert(h.preparationWork().success);assert.equal(h.preparationWork().kind,'scribe');h.cancelMove();
 console.log('ROYAL_MOMENTUM_MIXED '+JSON.stringify({edits:40,initialBuildings:64,floor:8,history,maxReview:Math.max(...rows.map(r=>r.review)),maxApply:Math.max(...rows.map(r=>r.apply)),maxReplay:Math.max(...replay),branch:true,importDisposal:true,exact:true}));
});

test('Royal Memory and Momentum batch4: packed staging and replay budget or exception failures preserve city,IDs,redo and exact recovery',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'}),rows=[];
 for(const stage of ['apply-before-pack','apply-after-pack','apply-before-cache','apply-after-cache','undo','redo'])for(const fault of ['budget','exception']){
  let n=90000,armed=false,hits=0;const injected=new Error('Momentum injected failure'),h=create({entropy:()=>String(++n).padStart(32,'0'),calamity(at,m){
   if(!armed||at!==(['undo','redo'].includes(stage)?'history-before-unpack':stage))return;hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  h.open(input.bytes);const states=[h.view().document.project];for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);}
  if(stage!=='undo')h.undo();const base=h.view(),history=h.history();
  let review;if(stage.startsWith('apply'))review=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48});
  const run=()=>review?h.applyMove(review,review.effects.map(e=>e.id)):h[stage]();armed=true;
  assert.throws(run,e=>fault==='budget'?nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED':review?e===injected:nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  assert.equal(review?h.attemptWork().apply.success:h.historyWork().success,false);armed=false;
  if(review){const retry=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48});assert.deepEqual(retry.effects.map(e=>e.id),review.effects.map(e=>e.id));h.applyMove(retry,retry.effects.map(e=>e.id));assert.equal(h.history().redo,0);}
  else {const expected=stage==='undo'?states[1]:states[2],after=h[stage]();assert.deepEqual(after.document.project,{...expected,world:{...expected.world,allocation:states[2].world.allocation}});assert(h.historyWork().success);}
  rows.push({stage,fault,exactPreservation:true,recovered:true});
 }
 console.log('ROYAL_MOMENTUM_FAILURES '+JSON.stringify(rows));
});

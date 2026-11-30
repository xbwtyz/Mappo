import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {createAresDiagnosticContext} from '../src/core/ares-diagnostic-contract.js';
import {normalizeSpatialRoadGroup} from '../src/core/spatial-recovery-road-adapter.js';
import {ARES_SOURCE_VERSION} from '../src/core/version.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
import {buildP7OperationRoadCandidate,hashP7OperationValue,rankP7OperationRoadCandidates} from '../scripts/development/research/ares-p7-operation-road-composition.mjs';
import {observeRtreOperationNeighborhood,classifyRtreOperationNeighborhood} from '../scripts/development/research/ares-rtre-operation-neighborhood.mjs';
import {inspectFreshRtreNeighborhood} from '../scripts/development/research/ares-rtre-fresh-neighborhood.mjs';
import {P7_SMALL_CONTROL,materializeP7TournamentCase} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
import {probeFreshRtreFirstValid} from '../scripts/development/research/ares-rtre-single-junction.mjs';
import {verifyFreshRtreWitness} from '../scripts/development/research/ares-rtre-verify.mjs';
import {prepareP5OperationScope} from '../scripts/development/research/ares-p5-operation-scope.mjs';
import {constructP5OperationWitness} from '../scripts/development/research/ares-p5-operation-construction.mjs';
import {searchP5OperationProposal} from '../scripts/development/research/ares-p5-operation-proposal.mjs';
import {admitBoundaryResearchSource} from '../scripts/development/research/ares-p7-boundary-admission.mjs';
import {measureOperationFixedBoundary,sha as fixedBoundaryHash} from '../scripts/development/research/ares-p7-operation-fixed-boundary.mjs';
import {runOperationBoundaryExpansion} from '../scripts/development/research/ares-p7-operation-boundary-expansion.mjs';
import {regionalRetirableJunctions,runOperationBoundaryAnchorRelax} from '../scripts/development/research/ares-p7-operation-boundary-anchor-relax.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {runAresOperationFixedBoundary} from '../scripts/development/research/ares-p7-operation-admission.mjs';
import {bindAresOperationContext,bindAresBudgetProfile,prepareAresOperationInput} from '../scripts/development/research/ares-p7-operation-input.mjs';
import {freshBoundaryRecipes,materializeFreshBoundaryCase,isFreshGeneratedClassification} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {treasuryRootLimits} from '../scripts/development/research/ares-p7-treasury-tiers.mjs';
const profile={trialWork:16000000,experimental:false};
const make=()=>createProject({seed:'ascension-input-contract',size:'small',morphology:'planned'});
const operation=p=>({sessionId:'editor-operation-1',revision:17,selectedRoadIds:[p.city.roads[0].id],offset:{x:.05,y:-0},permissions:{destruction:false}});
const request=p=>({version:1,research:true,operation:operation(p),budgetProfile:profile});
test('Explicit input owns a separate immutable stored snapshot and exact signed-zero operation',()=>{
 const p=make(),before=aresReplayJson(p),req=request(p),input=prepareAresOperationInput(p,req);
 assert.equal(input.authority,'none');assert.notEqual(input.project,p);
 assert.equal(aresReplayJson(input.project),before);
 assert.equal(aresReplayJson(p),before);assert.equal(Object.isFrozen(p),false);
 assert.equal(input.context.operation.revision,17);assert.ok(Object.is(input.context.operation.geometry.offset.y,-0));
 assert.equal(input.context.operation.permissions.destruction,false);
 assert.ok(Object.isFrozen(input.project.city.roads[0])&&Object.isFrozen(input.context.operation.geometry.offset)&&Object.isFrozen(input.budgetProfile.limits));
 req.operation.offset.x=100;req.operation.selectedRoadIds[0]='changed';
 assert.equal(input.context.operation.geometry.offset.x,.05);assert.notEqual(input.context.operation.editedRefs[0].id,'changed');
 assert.throws(()=>{input.project.city.roads[0].id='changed'},TypeError);
 assert.equal(prepareAresOperationInput(p,{...request(p),operation:{...operation(p),permissions:{destruction:true}}}).context.operation.permissions.destruction,true);
});
test('Input rejects absent consent, unsupported schema, missing/duplicate targets, wrong tier and unsupported concessions',()=>{
 const p=make(),req=request(p),op=req.operation;
 assert.throws(()=>prepareAresOperationInput(p,{...req,research:false}),/consent/);
 assert.throws(()=>prepareAresOperationInput({...p,schemaVersion:12},req),/Schema 11/);
 for(const selectedRoadIds of [['missing'],[op.selectedRoadIds[0],op.selectedRoadIds[0]]])
  assert.throws(()=>bindAresOperationContext(p,{...op,selectedRoadIds}),/missing|Duplicate/);
 assert.throws(()=>bindAresOperationContext(p,{...op,permissions:null}),/permissions/);
 assert.throws(()=>bindAresOperationContext(p,{...op,revision:-1}),/revision/);
 assert.throws(()=>prepareAresOperationInput(p,{...req,operation:{...op,permissions:{regeneration:true}}}),/concession/);
 assert.throws(()=>bindAresBudgetProfile({trialWork:128000000,experimental:false}),/allowance/);
 assert.throws(()=>bindAresBudgetProfile({trialWork:16000000,experimental:'yes'}),/flag/);
 assert.throws(()=>prepareAresOperationInput(p,{...req,candidate:p}),/input request/);
 for(const trialWork of [4000000,8000000,16000000,32000000,64000000,128000000]){
  const experimental=trialWork>=32000000;
  assert.deepEqual(bindAresBudgetProfile({trialWork,experimental}).limits,treasuryRootLimits(trialWork,experimental));
 }
});
test('Existing fresh recipe uses the same exact context; external snapshot never inherits generated-classification authority',()=>{
 const {id}=freshBoundaryRecipes()[0],input=materializeFreshBoundaryCase(id);
 assert.ok(input.context);
 const old=input.context.operation,req={sessionId:id,revision:old.revision,selectedRoadIds:old.editedRefs.map(r=>r.id),offset:old.geometry.offset,permissions:{alternativeFrontage:false}};
 const previous=createAresDiagnosticContext({version:1,sessionId:id,sourceVersion:ARES_SOURCE_VERSION,operation:normalizeSpatialRoadGroup(input.project,1,req.selectedRoadIds,req.offset,req.permissions)});
 assert.deepEqual(input.context,previous);
 const separate=prepareAresOperationInput(input.project,{version:1,research:true,operation:req,budgetProfile:profile});
 assert.deepEqual(separate.context,input.context);
 assert.equal(aresReplayJson(separate.project),aresReplayJson(input.project));
 const b=createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 assert.equal(isFreshGeneratedClassification(input.project,b),true);
 assert.equal(isFreshGeneratedClassification(separate.project,b),false);
});

test('Operation-bound road composition uses explicit snapshots, exact selected endpoints, witness overrides and shared charges',()=>{
 const p=make(),input=prepareAresOperationInput(p,request(p)),{project,context}=input,op=context.operation;
 const before=aresReplayJson(project),road=project.city.roads.find(r=>r.id===op.editedRefs[0].id);
 const b=createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 const start=b.snapshot().work,neighbor=project.city.nodes.find(n=>n.id!==road.a&&n.id!==road.b);
 const point={x:neighbor.x+1,y:neighbor.y-1};
 const candidate=buildP7OperationRoadCandidate(project,op,{neighbors:[{id:neighbor.id,point}]},b);
 assert.equal(candidate.roads,project.city.roads);
 assert.equal(b.snapshot().work-start,Math.max(1,1+project.city.nodes.length)+project.city.roads.length+2+1+project.city.nodes.length);
 for(const n of project.city.nodes){
  const actual=candidate.nodes.find(v=>v.id===n.id);
  const expected=n.id===neighbor.id?{...n,...point}:n.id===road.a||n.id===road.b?{...n,x:n.x+.05,y:n.y}:{...n};
  assert.deepEqual(actual,expected);assert.notEqual(actual,n);
 }
 assert.equal(aresReplayJson(project),before);
 assert.equal(input.authority,'none');
});
test('Operation-bound scheduler independently binds source fingerprint before ranking',()=>{
 const p=make(),input=prepareAresOperationInput(p,request(p)),{project,context}=input;
 const budget=()=>createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 const expected=hashP7OperationValue(project,budget()),b=budget();
 assert.match(expected,/^[a-f0-9]{64}$/);
 assert.throws(()=>rankP7OperationRoadCandidates(project,context.operation,'0'.repeat(64),[],b),/Scheduling source mismatch/);
 assert.ok(b.snapshot().work>0);
 assert.equal(hashP7OperationValue(project,budget()),expected);
});

test('Operation-bound RTRE observation and eligibility reproduce frozen wrapper on a separate snapshot without transferring authorship',async()=>{
 const id=P7_SMALL_CONTROL,f=materializeP7TournamentCase(id),op=f.context.operation;
 const req={version:1,research:true,operation:{sessionId:f.context.sessionId,revision:op.revision,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{alternativeFrontage:false}},budgetProfile:profile};
 const input=prepareAresOperationInput(f.project,req),options={mode:'adaptive',maxObjects:10000,maxHops:6};
 const budget=()=>createLareBudget(f.limits,{ceiling:f.limits});
 const old=await inspectFreshRtreNeighborhood(id,options,budget());
 const b=budget(),before=aresReplayJson(input.project),fingerprint=hashP7OperationValue(input.project,b);
 const {geometry,neighborhood,limits}=await observeRtreOperationNeighborhood(input.project,input.context,options,b,fingerprint);
 const result=classifyRtreOperationNeighborhood(input.project,geometry,neighborhood,options,b);
 assert.deepEqual(input.context,old.context);
 assert.deepEqual(limits,old.limits);assert.equal(fingerprint,old.snapshotFingerprint);
 assert.deepEqual(geometry.requested,old.requested);assert.deepEqual(neighborhood.entries,old.entries);
 assert.deepEqual(result,{status:old.status,eligibleJunctions:old.eligibleJunctions,excluded:old.excluded});
 assert.equal(Object.hasOwn(result,'authorship'),false);assert.equal(input.authority,'none');
 assert.equal(aresReplayJson(input.project),before);
 await assert.rejects(observeRtreOperationNeighborhood(input.project,input.context,options,budget(),'0'.repeat(64)),/Inconsistent RTRE research evidence/);
});

test('RTRE search and independent audit still bind the same frozen operation and reject tampered witness identity',async()=>{
 const id=P7_SMALL_CONTROL,f=materializeP7TournamentCase(id),options={mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4};
 const budget=()=>createLareBudget(f.limits,{ceiling:f.limits});
 const witness=await probeFreshRtreFirstValid(id,options,budget());
 assert.equal(witness.status,'baseline-valid');
 const checked=await verifyFreshRtreWitness(id,options,witness,budget());
 assert.equal(checked.status,'geometry-verified',checked.reason);
 assert.equal(checked.sweptUnresolved,0);
 assert.match(checked.p7RoadFingerprint,/^[a-f0-9]{64}$/);
 const wrong=await verifyFreshRtreWitness(id,options,{...witness,snapshotFingerprint:'0'.repeat(64)},budget());
 assert.equal(wrong.status,'rejected');assert.equal(wrong.reason,'evidence-mismatch');
});

test('P5 operation-bound preflight independently checks exact boundary escape and observer agreement',()=>{
 const project=make(),road=project.city.roads[0],selectedRoadIds=[road.id],offset={x:1000000,y:0},before=aresReplayJson(project);
 const requested=[...new Set([road.a,road.b])].map(id=>{const n=project.city.nodes.find(v=>v.id===id);return {ref:{collection:'nodes',id},point:{x:n.x+offset.x,y:n.y}}});
 const report={status:'preflight-refused',requested,geometryDiagnostics:[{code:'boundary-escape',reason:'protected-content'}]};
 const budget=()=>createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 const input={project,before,report,selectedRoadIds,offset,tournament:true};
 const b=budget(),result=prepareP5OperationScope(input,b);
 assert.equal(result.early,'boundary-refused');assert.equal(result.reason,'fixed-boundary');
 assert.deepEqual(result.preflight.outside,[...new Set([road.a,road.b])].sort());
 assert.ok(b.snapshot().work>0);assert.equal(aresReplayJson(project),before);
 const wrong=prepareP5OperationScope({...input,report:{...report,requested:[]}},budget());
 assert.equal(wrong.early,'preflight-refused');assert.equal(wrong.reason,'boundary-observer-disagreement');
});

test('P5 operation-bound construction and search retain early scope refusal without charging or authorizing proposals',()=>{
 const budget=createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 const state={attempts:0,translationEvidence:null},base={authority:'none',attempts:0};
 const finish=(status,reason)=>({status,reason,authority:'none'});
 const before=budget.snapshot();
 assert.deepEqual(constructP5OperationWitness({evidence:{source:'fixture',scope:{mandatoryComplete:false}},combined:null},budget,state,finish),{status:'preflight-refused',reason:'contact-closure',authority:'none'});
 assert.deepEqual(searchP5OperationProposal({selectedClosure:false},{x:1,y:0},budget,base,true,false,finish),{status:'refused',reason:'selected-closure',authority:'none'});
 assert.deepEqual(budget.snapshot(),before);assert.equal(state.attempts,0);assert.equal(state.translationEvidence,null);
});

test('Boundary admission refuses missing consent before generation; operation-bound fixed diagnosis preserves source and budget refusal',()=>{
 const deny=admitBoundaryResearchSource('p7:fresh:unmaterialized',{fresh:true,consent:false,parent:null,sha:()=>{throw Error('unexpected materialization')},collection:'proposals',sourceMismatch:'test'});
 assert.deepEqual(deny.refusal,{id:'p7:fresh:unmaterialized',status:'permission-refused',authority:'none',delta:null,proposals:[]});
 assert.throws(()=>admitBoundaryResearchSource('not-a-recipe',{fresh:false,consent:false}),/Frozen boundary recipe/);
 const p=make(),input=prepareAresOperationInput(p,request(p)),{project,context}=input;
 const before=fixedBoundaryHash(project),limits={work:1,stateExpansions:1},root=createLareBudget(limits,{ceiling:limits});
 const result=measureOperationFixedBoundary({id:'explicit-operation',project,context,before,control:false,fresh:false,root,graphMemo:null});
 assert.equal(result.status,'budget-refused');assert.equal(result.authority,'none');assert.equal(result.delta,null);
 assert.equal(fixedBoundaryHash(project),before);
});

test('Operation-bound boundary computation retains unsupported-landscape refusal without consulting prior archives or spending work',()=>{
 const limits={work:8000000,stateExpansions:32768},root=createLareBudget(limits,{ceiling:limits}),before=root.snapshot();
 const city={...make().city,waterFeatures:[{id:'unsupported-water'}]},snapshot=aresReplayJson(city),proposals=[];
 const unexpected=()=>{throw Error('unexpected computation after refusal');};
 const result=runOperationBoundaryExpansion({city,context:null,root,fresh:true,buildGraph:unexpected,proposals,recordExact:unexpected,finish:(status,reason=null)=>({status,reason,authority:'none',delta:null})});
 assert.deepEqual(result,{status:'unsupported-landscape',reason:null,authority:'none',delta:null});
 assert.deepEqual(root.snapshot(),before);assert.equal(aresReplayJson(city),snapshot);assert.deepEqual(proposals,[]);
});

test('Regional retirement retains full-project reference protection and anchor relaxation refuses unsupported landscapes before prior dispatch',()=>{
 const project={city:{nodes:[{id:'free',x:0,y:0},{id:'referenced',x:1,y:0},{id:'held',x:2,y:0},{id:'authored',x:3,y:0,label:'custom'}],roads:[{id:'r',a:'free',b:'referenced'}],blocks:[{id:'b',vertices:['free','held']}]},opaque:{reference:'referenced'}};
 const before=aresReplayJson(project),limits={work:8000000,stateExpansions:32768},root=createLareBudget(limits,{ceiling:limits});
 assert.deepEqual([...regionalRetirableJunctions(project,new Set(project.city.nodes.map(n=>n.id)),new Set(['held']),root)],['free']);
 assert.equal(aresReplayJson(project),before);
 const landscape={...project,city:{...project.city,waterFeatures:[{id:'unsupported-water'}]}},snapshot=aresReplayJson(landscape),budgetBefore=root.snapshot();
 const unexpected=()=>{throw Error('unexpected computation after refusal');};
 const result=runOperationBoundaryAnchorRelax({project:landscape,city:landscape.city,context:null,root,fresh:true,buildGraph:unexpected,trials:[],finish:(status,reason=null)=>({status,reason,authority:'none',delta:null})});
 assert.deepEqual(result,{status:'unsupported-landscape',reason:null,authority:'none',delta:null});
 assert.deepEqual(root.snapshot(),budgetBefore);
 assert.equal(aresReplayJson(landscape),snapshot);
});

test('Detached fixed-boundary admission owns the snapshot, source and bounded diagnostic; no prior or generated authority',()=>{
 const p=make(),before=aresReplayJson(p),req=request(p),input=prepareAresOperationInput(p,req);
 assert.throws(()=>runAresOperationFixedBoundary(p,{...req,research:false}),/consent/);
 for(const key of ['prior','root','graphMemo','fresh','control'])
  assert.throws(()=>runAresOperationFixedBoundary(p,{...req,[key]:true}),/input request/);
 const result=runAresOperationFixedBoundary(p,req);
 assert.ok(['measured','budget-refused'].includes(result.status),result.status);
 assert.equal(result.authority,'none');assert.equal(result.delta,null);
 assert.ok(result.diagnostic);
 assert.equal(result.diagnostic.id,req.operation.sessionId);
 assert.equal(result.diagnostic.source,fixedBoundaryHash(input.project));
 assert.equal(result.diagnostic.control,false);
 assert.equal(result.diagnostic.authority,'none');assert.equal(result.diagnostic.delta,null);
 assert.ok(result.stats.work>result.diagnostic.stats.work);
 assert.equal(result.stats.work+result.stats.remainingWork,input.budgetProfile.limits.work);
 assert.equal(result.stats.expansions+result.stats.remainingExpansions,input.budgetProfile.limits.stateExpansions);
 assert.equal(result.stats.expansions,result.diagnostic.stats.expansions);
 assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.diagnostic));
 assert.equal(aresReplayJson(p),before);assert.equal(Object.isFrozen(p),false);
});

import {runAresOperationResearch,runFreshAresOperationResearch} from '../scripts/development/research/ares-p7-operation-research.mjs';
import {freshStageBudget as sharedSessionBudget} from '../scripts/development/research/ares-p7-operation-session-state.mjs';
import {freshStageBudget as legacySessionBudget} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';

test('Unified detached session binds a real explicit operation, independent strict road audit and conservative unknown provenance',async()=>{
 const f=materializeP7TournamentCase(P7_SMALL_CONTROL),p=f.project,op=f.context.operation,before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:f.context.sessionId,revision:op.revision,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{destruction:true}},budgetProfile:profile};
 await assert.rejects(runAresOperationResearch(p,{...req,prior:{}},['p4']),/input request/);
 await assert.rejects(runAresOperationResearch(p,req,['p4','p4']),/unique/);
 const result=await runAresOperationResearch(p,req,['p4','p5','reconstruction','perimeter']);
 assert.equal(result.status,'measured');assert.equal(result.authority,'none');assert.equal(result.delta,null);
 assert.equal(result.provenance,'unknown');assert.equal(result.source,fixedBoundaryHash(p));
 const [p4,p5,reconstruction,perimeter]=result.results.map(x=>x.result);
 assert.equal(p4.status,'geometry-verified',p4.reason);
 assert.equal(p4.search.adjustedWitness,null);assert.equal(p4.audit.status,'geometry-verified');assert.equal(p4.audit.sweptUnresolved,0);
 assert.ok(['provenance-unavailable','preflight-refused','boundary-refused'].includes(p5.status),p5.status);
 assert.equal(p5.construction,null);assert.equal(p5.audit,null);
 for(const row of [reconstruction,perimeter])assert.equal(row.status,'provenance-unavailable');
 assert.equal(result.stats.work+result.stats.remainingWork,64000000);
 assert.equal(result.stats.expansions+result.stats.remainingExpansions,262144);
 assert.equal(aresReplayJson(p),before);assert.ok(Object.isFrozen(result)&&Object.isFrozen(result.execution));
 assert.equal(legacySessionBudget,sharedSessionBudget);
});

test('Generated boundary chain computes all prior stages in one owned session and does not rerun cached retention',async()=>{
 const id='p7:fresh:p6-linear-01',req={research:true,budgetProfile:profile};
 await assert.rejects(runFreshAresOperationResearch(id,{...req,project:make()},['reconstruction']),/consent/);
 const result=await runFreshAresOperationResearch(id,req,['reconstruction','retention']);
 assert.equal(result.status,'measured');assert.equal(result.provenance,'fresh-generator-object');assert.equal(result.delta,null);
 assert.equal(result.results[0].result.status,'measured',result.results[0].result.reason);
 assert.equal(result.results[1].result.status,'measured');
 const names=result.execution.map(x=>x.stage);
 assert.deepEqual(names,['expansion','reclaim','perimeter','retention','reconnect','interior','repair','residual','anchor','reconstruction']);
 assert.equal(new Set(names).size,names.length);
 assert.ok(result.stats.work>0);assert.equal(result.stats.work+result.stats.remainingWork,64000000);
 assert.equal(result.source,materializeFreshBoundaryCase(id).source);
 for(const {result:row} of result.results){assert.equal(row.source,result.source);assert.equal(row.authority,'none');assert.equal(row.delta,null);}
});

import {recoverAresDetachedCity} from '../scripts/development/research/ares-p7-browser-recovery.mjs';
import {verifySpatialStrictRoadWitness} from '../src/core/spatial-recovery-road-adapter.js';
import {execFileSync} from 'node:child_process';
import {utf8Size} from '../src/data/project-format.js';
import {createHash} from 'node:crypto';
test('Browser-compatible operation returns independently verified whole-city P6 movement from a real snapshot',async()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:'browser-operation',revision:17,selectedRoadIds:['RD-0113','RD-0114'],
  offset:{x:.05,y:0},permissions:{destruction:true}},budgetProfile:profile};
 await assert.rejects(recoverAresDetachedCity(p,{...req,witness:{}}),/input request/);
 const result=await recoverAresDetachedCity(p,req);
 assert.equal(result.status,'verified-detached-road-movement',result.reason);
 assert.equal(result.authority,'none');assert.equal(result.landVerified,true);assert.equal(result.destructionDeferred,true);
 assert.equal(result.operation.permissions.destruction,false);
 assert.equal(result.source,createHash('sha256').update(before).digest('hex'));
 assert.equal(result.verification,'p6-independent-stored-city');
 assert.equal(result.counts.added,0);assert.equal(result.counts.retired,0);assert.ok(result.counts.modified>0);
 assert.equal(result.attempts.length,1);assert.equal(result.attempts[0].arm,'p6-strict');
 const limits={work:8000000,stateExpansions:32768};
 const verified=await verifySpatialStrictRoadWitness(p,result.operation,result.delta,createLareBudget(limits,{ceiling:limits}));
 assert.equal(verified.schemaVersion,11);
 assert.equal(aresReplayJson(p),before);assert.ok(Object.isFrozen(result));
 assert.equal(result.stats.work+result.stats.remainingWork,64000000);
 assert.equal(result.stats.expansions+result.stats.remainingExpansions,262144);
});
test('Browser recovery import closure excludes Node and fixtures and preserves exact UTF8 accounting',()=>{
 // Parse real ECMAScript module requests, not occurrences of "from" in
 // comments, string literals, or ordinary identifiers. SourceTextModule
 // is available in the existing Node CI runtime with its VM module flag.
 const script=String.raw`
  import assert from 'node:assert/strict';
  import {readFileSync} from 'node:fs';
  import {fileURLToPath} from 'node:url';
  import {SourceTextModule} from 'node:vm';
  function requests(source){
   const module=new SourceTextModule(source);
   return module.moduleRequests
    ?module.moduleRequests.map(row=>row.specifier)
    :module.dependencySpecifiers;
  }
  assert.deepEqual(requests("const message='No clear access from ' + building.id;"),[]);
  assert.deepEqual(requests("import 'node:fs'; export {x} from './a.js';"),['node:fs','./a.js']);
  const seen=new Set(),pending=process.argv.slice(1).map(value=>new URL(value));
  while(pending.length){
   const url=pending.pop(),path=fileURLToPath(url);
   if(seen.has(path))continue;seen.add(path);
   const source=readFileSync(url,'utf8');
   assert.doesNotMatch(source,/\bBuffer\s*\.|\breadFileSync\s*\(|\bprocess\s*\./,path);
   // The experimental static module closure may not hide dynamic loaders.
   assert.doesNotMatch(source,/\bimport\s*\(/,path+' dynamic import');
   for(const specifier of requests(source)){
    assert.ok(specifier.startsWith('.'),path+': '+specifier);
    const dependency=new URL(specifier,url);
    assert.ok(dependency.protocol==='file:'&&!dependency.pathname.includes('/tests/')&&!dependency.pathname.includes('/docs/'),dependency.pathname);
    pending.push(dependency);
   }
  }
  assert.ok(seen.size>30);
 `;
 execFileSync(process.execPath,['--experimental-vm-modules','--input-type=module','-e',script,
  new URL('../scripts/development/research/ares-p7-browser-recovery.mjs',import.meta.url).href,
  new URL('../scripts/development/research/ares-p7-operation-research-session.mjs',import.meta.url).href,
  new URL('../scripts/development/research/ares-p7-detached-replay.mjs',import.meta.url).href],{stdio:'pipe'});
 for(const s of ['ascii','雪と街','😃','\ud800','x\u0000y'])assert.equal(utf8Size(s),Buffer.byteLength(s,'utf8'));
});

import {observeP6DryPipeline} from '../scripts/development/research/ares-p6-budgeted-pipeline.mjs';
test('P6 browser refusal serializes and charges actual invalid road evidence without Node Buffer',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=aresReplayJson(p);
 const candidate={nodes:p.city.nodes,roads:p.city.roads.map((r,i)=>i===0?{...r,b:'missing-endpoint'}:r)};
 const limits={work:8000000,stateExpansions:32768},b=createLareBudget(limits,{ceiling:limits});
 const result=observeP6DryPipeline(p.city,candidate,b,{landscape:true});
 assert.equal(result.reason,'invalid-candidate-graph');
 assert.equal(result.authority,'none');assert.equal(result.diagnosticsComplete,false);
 assert.ok(result.evidence.issues.length);
 const charge=createLareBudget(limits,{ceiling:limits});
 charge.spend();
 const serialized=aresReplayJson(result.evidence,charge);
 charge.spend(Math.max(1,Math.ceil(Buffer.byteLength(serialized,'utf8')/64)));
 assert.equal(result.ledger.find(row=>row.name==='refusal-evidence').work,charge.snapshot().work);
 assert.equal(aresReplayJson(p),before);
});

import {qualifyOperationRoadLand} from '../scripts/development/research/ares-p7-operation-road-land.mjs';
import {digestAresValue} from '../scripts/development/research/ares-p7-operation-digest.mjs';
test('Liberated P4 and P5 road-land arms bind one snapshot and independently gate storage',async()=>{
 const f=materializeP7TournamentCase(P7_SMALL_CONTROL),p=f.project,op=f.context.operation,before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:f.context.sessionId,revision:op.revision,
  selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{}},budgetProfile:profile};
 const input=prepareAresOperationInput(p,req);
 const limits={work:64000000,stateExpansions:262144},root=createLareBudget(limits,{ceiling:limits});
 const source=await digestAresValue(input.project,root);
 assert.equal(source,createHash('sha256').update(before).digest('hex'));
 const p4=await qualifyOperationRoadLand({...input,source},root,false,'p4');
 assert.equal(p4.source,source);assert.equal(p4.authority,'none');
 assert.equal(p4.road.status,'geometry-verified',p4.road.reason);
 assert.equal(p4.road.audit.p7RoadFingerprint.length,64);
 assert.equal(p4.road.search.adjustedWitness,null);
 assert.ok(p4.land,'P4 must reach whole-city land pipeline');
 if(p4.landVerified){
  assert.equal(p4.status,'verified-detached-road-movement');assert.ok(p4.delta);
  assert.equal(p4.counts.added,0);assert.equal(p4.counts.retired,0);
  const replay=await verifySpatialStrictRoadWitness(p,input.context.operation,p4.delta,createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}}));
  assert.equal(replay.schemaVersion,11);
 }else{assert.equal(p4.status,'refused');assert.equal(p4.delta,null);assert.ok(p4.reason);}
 const p5=await qualifyOperationRoadLand({...input,source},root,false,'p5');
 assert.equal(p5.status,'refused');assert.equal(p5.delta,null);
 assert.equal(p5.road.construction,null);assert.equal(p5.road.audit,null);
 assert.ok(['generated-topology-proof-required','fixed-boundary','boundary-observer-disagreement','required-scope-incomplete','preflight-refused'].includes(p5.reason),p5.reason);
 assert.equal(aresReplayJson(p),before);assert.equal(root.snapshot().work+root.snapshot().remainingWork,64000000);
});

import {digestAresTextSync,digestAresValueSync,digestAresTraversalSync} from '../scripts/development/research/ares-p7-operation-digest-sync.mjs';
import {createP7GeneratedSource,isFreshGeneratedClassification as generatedSourceClassification} from '../scripts/development/research/ares-p7-generated-source.mjs';
test('Synchronous boundary and structural digests match native SHA256 and historical budget charges',()=>{
 const limits={work:8000000,stateExpansions:32768};
 const budget=()=>createLareBudget(limits,{ceiling:limits});
 const vectors=['','abc','雪😃','\ud800','x\u0000y',...([55,56,57,63,64,65,119,120,127,128,129,4096].map(n=>'a'.repeat(n)))];
 for(const text of vectors){
  const b=budget(),actual=digestAresTextSync(text,b);
  assert.equal(actual,createHash('sha256').update(text,'utf8').digest('hex'));
  assert.equal(b.snapshot().work,Math.max(1,Math.ceil(Buffer.byteLength(text,'utf8')/64)));
 }
 assert.equal(digestAresTextSync('abc'),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 const value={zero:-0,words:['雪','city'],count:7},a=budget(),b=budget(),c=budget(),encoded=aresReplayJson(value,b);
 const expected=createHash('sha256').update(encoded).digest('hex');
 assert.equal(digestAresTraversalSync(value,a),expected);assert.equal(a.snapshot().work,b.snapshot().work);
 b.spend(Math.max(1,Math.ceil(Buffer.byteLength(encoded)/64)));
 assert.equal(digestAresValueSync(value,c),expected);assert.equal(c.snapshot().work,b.snapshot().work);
});
test('Generated-source registry only admits its own unchanged generated object',()=>{
 const options={seed:'c2-planned',size:'small',morphology:'planned'};
 const {project,source}=createP7GeneratedSource(options),b=createLareBudget({work:8000000,stateExpansions:32768},{ceiling:{work:8000000,stateExpansions:32768}});
 assert.equal(source,createHash('sha256').update(aresReplayJson(project)).digest('hex'));
 assert.equal(generatedSourceClassification(project,b),true);
 assert.equal(generatedSourceClassification(createProject(options),b),false);
 assert.equal(generatedSourceClassification(structuredClone(project),b),false);
 project.city.name+=' changed';
 assert.equal(generatedSourceClassification(project,b),false);
});
test('Liberated structural-only operation runs the complete physical road-land pipeline without archive priors', {timeout:240000},async()=>{
 const id='p7:fresh:p6-linear-01',f=materializeFreshBoundaryCase(id),p=f.project,op=f.context.operation;
 const req={version:1,research:true,operation:{sessionId:f.context.sessionId,revision:op.revision,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{destruction:true}},budgetProfile:profile};
 const denied=await runAresOperationResearch(p,req,['structural']);
 assert.equal(denied.provenance,'unknown');assert.equal(denied.results[0].result.status,'provenance-unavailable');assert.equal(denied.results[0].result.delta,null);
 const result=await runFreshAresOperationResearch(id,{research:true,budgetProfile:profile},['structural','retention']);
 assert.equal(result.provenance,'fresh-generator-object');assert.equal(result.source,f.source);assert.equal(result.delta,null);
 const measured=result.results[0].result;
 assert.equal(measured.status,'verified-detached-structural-city',JSON.stringify(measured));
 assert.equal(measured.authority,'none');assert.equal(measured.delta,null);
 const accepted=measured.trials.find(x=>x.verification==='verified-detached-structural-city');
 assert.ok(accepted,'Missing independent structural certificate');
 assert.equal(accepted.projection,'physical-perimeter');assert.equal(accepted.certificate.sourceFingerprint,f.source);
 assert.equal(accepted.certificate.kind,'detached-structural-project');
 assert.ok(accepted.counts.retired>0);assert.ok(accepted.counts.modified>0);
 assert.equal(Object.hasOwn(accepted,'candidate'),false);
 const names=result.execution.map(x=>x.stage);
 assert.equal(new Set(names).size,names.length);assert.ok(names.includes('reconstruction'));assert.ok(names.includes('structural'));
 assert.equal(result.stats.work+result.stats.remainingWork,64000000);
 assert.equal(result.stats.expansions+result.stats.remainingExpansions,262144);
});

import {reproduceP7GeneratedSource} from '../scripts/development/research/ares-p7-generated-source.mjs';
import {recoverP7StructuralWitness,verifyP7StructuralWitness} from '../scripts/development/research/ares-p7-structural-witness.mjs';
import {newRoot as newOperationRoot} from '../scripts/development/research/ares-p7-operation-research-session.mjs';
test('Stored snapshot provenance is independently reproduced and refuses authored edits',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=aresReplayJson(p);
 const b=newOperationRoot(bindAresBudgetProfile(profile)),f=reproduceP7GeneratedSource(p,b);
 assert.ok(f);assert.notEqual(f.project,p);assert.equal(aresReplayJson(f.project),before);
 assert.equal(generatedSourceClassification(f.project,b),true);
 const edited=structuredClone(p);edited.city.name+=' custom';
 assert.equal(reproduceP7GeneratedSource(edited,b),null);
 assert.equal(aresReplayJson(p),before);
});
test('Detached structural witness transport replays the complete certificate on a stored snapshot', {timeout:240000},async()=>{
 const f=materializeFreshBoundaryCase('p7:fresh:p6-linear-01'),p=f.project,op=f.context.operation,before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:'stored-editor-structural',revision:17,
  selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{destruction:true}},budgetProfile:profile};
 const input=prepareAresOperationInput(p,req),root=newOperationRoot(input.budgetProfile);
 const result=await recoverP7StructuralWitness(input,root);
 assert.equal(result.status,'verified-detached-structural-city',result.reason);
 assert.equal(result.authority,'none');assert.equal(result.landVerified,true);assert.ok(result.counts.retired>0);
 const w=JSON.parse(aresReplayJson(result.witness));
 assert.equal(w.proof.options.expandedRegionalClearance,true,'Matched 16M early reconstruction exercises expanded clearance');
 assert.equal(w.proof.options.regionalRegeneration,true);
 const smaller={...req,budgetProfile:{trialWork:8000000,experimental:false}};
 assert.equal(verifyP7StructuralWitness(p,smaller,w).reason,'structural-witness-clearance-tier');
 const noRegional=structuredClone(w);noRegional.proof.options.regionalRegeneration=false;
 assert.equal(verifyP7StructuralWitness(p,req,noRegional).reason,'structural-witness-clearance-tier');
 const checked=verifyP7StructuralWitness(p,req,w);
 assert.equal(checked.status,'verified-detached-structural-city',checked.reason);assert.equal(checked.authority,'none');
 assert.equal(typeof checked.storageCompatible,'boolean');console.log('ARES_STRUCTURAL_STORAGE '+JSON.stringify({compatible:checked.storageCompatible,reason:checked.reason,counts:checked.counts}));assert.deepEqual(checked.certificate,w.proof.certificate);
 assert.deepEqual(checked.counts,result.counts);
 if(checked.storageCompatible){assert.equal(checked.candidate.schemaVersion,11);assert.equal(digestAresValueSync(checked.candidate),w.proof.certificate.candidateFingerprint);}
 else{assert.equal(checked.candidate,null);assert.ok(checked.reason);}
 const stale={...req,operation:{...req.operation,revision:18}};
 assert.equal(verifyP7StructuralWitness(p,stale,w).status,'refused');
 const denied={...req,operation:{...req.operation,permissions:{destruction:false}}};
 assert.equal(verifyP7StructuralWitness(p,denied,w).status,'refused');
 assert.equal((await recoverP7StructuralWitness(prepareAresOperationInput(p,denied),newOperationRoot(input.budgetProfile))).reason,'explicit-destruction-permission-required');
 const changed=structuredClone(w);changed.proof.certificate.candidateFingerprint='0'.repeat(64);
 assert.equal(verifyP7StructuralWitness(p,req,changed).status,'refused');
 const edited=structuredClone(p);edited.city.name+=' authored';
 assert.equal(verifyP7StructuralWitness(edited,req,w).reason,'generated-structural-proof-required');
 assert.equal(aresReplayJson(p),before);
 assert.equal(root.snapshot().work+root.snapshot().remainingWork,64000000);
});

import {allowsP7EarlyReconstruction} from '../scripts/development/research/ares-p7-operation-new-lands.mjs';
test('Structural transport uses the same expanded-clearance tier policy as the recovery engine',()=>{
 for(const [work,experimental,allowed] of [[4000000,false,false],[8000000,false,false],[16000000,false,true],[32000000,false,false],[32000000,true,true],[64000000,true,true],[128000000,true,true]])assert.equal(allowsP7EarlyReconstruction(work,experimental),allowed);
});

import {recoverOperationP4Retirement,replayOperationP4Retirement} from '../scripts/development/research/ares-p7-operation-retirement.mjs';
import {bindP7ReproducedInput} from '../scripts/development/research/ares-p7-structural-witness.mjs';
test('Operation-bound P4 retirement exercises the shared portfolio and preserves explicit permission', {timeout:240000},async()=>{
 const f=materializeP7TournamentCase(P7_SMALL_CONTROL),p=f.project,op=f.context.operation,before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:'editor-p4-retirement',revision:17,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{destruction:true}},budgetProfile:profile};
 const input=prepareAresOperationInput(p,req);
 const caps={work:32000000,stateExpansions:131072},budget=()=>createLareBudget(caps,{ceiling:caps});
 const bound=bindP7ReproducedInput(input,budget());assert.ok(bound);
 const denied=await recoverOperationP4Retirement({...input,source:bound.source},budget());
 assert.equal(denied.reason,'generated-road-proof-required');assert.equal(denied.delta,null);
 const noConsent=prepareAresOperationInput(p,{...req,operation:{...req.operation,permissions:{destruction:false}}});
 assert.equal((await recoverOperationP4Retirement(noConsent,budget())).reason,'explicit-strict-destruction-required');
 const root=budget(),result=await recoverOperationP4Retirement(bound,root);
 assert.equal(result.authority,'none');assert.equal(result.source,bound.source);
 assert.equal(result.road.audit.status,'geometry-verified',result.reason);
 assert.ok(result.eligible.buildings+result.eligible.properties>0);
 assert.ok(result.attempts.length>0);
 assert.equal(result.status,'verified-detached-retirement',JSON.stringify({reason:result.reason,attempts:result.attempts.map(a=>({tier:a.tier,reason:a.reason}))}));
 assert.ok(result.witness&&result.delta.retired.length&&!result.delta.added.length);
 const witness=JSON.parse(aresReplayJson(result.witness));
 const checked=await replayOperationP4Retirement(bound,witness,budget());
 assert.equal(checked.schemaVersion,11);
 const stale=structuredClone(witness);stale.operation.revision++;
 await assert.rejects(()=>replayOperationP4Retirement(bound,stale,budget()),/binding mismatch/);
 assert.equal(aresReplayJson(p),before);assert.equal(root.snapshot().work+root.snapshot().remainingWork,caps.work);
});

import {replayAresDetachedCity} from '../scripts/development/research/ares-p7-detached-replay.mjs';
test('Unified detached entrypoint preserves first, independently replays strict results, and rejects stale or ambiguous evidence',async()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:'unified-editor-preservation',revision:17,selectedRoadIds:['RD-0113','RD-0114'],offset:{x:.05,y:0},permissions:{destruction:true}},budgetProfile:profile};
 const result=await recoverAresDetachedCity(p,req);
 assert.equal(result.verification,'p6-independent-stored-city');assert.equal(result.attempts.length,1);
 const checked=await replayAresDetachedCity(p,req,JSON.parse(aresReplayJson(result)));
 assert.equal(checked.status,'verified-detached-candidate',checked.reason);assert.equal(checked.authority,'none');assert.equal(checked.candidate.schemaVersion,11);
 assert.equal(checked.counts.retired,0);assert.equal(checked.counts.added,0);
 const stale={...req,operation:{...req.operation,revision:18}};
 assert.equal((await replayAresDetachedCity(p,stale,result)).status,'refused');
 const changed=structuredClone(result);changed.delta.candidateFingerprint='0'.repeat(64);
 assert.equal((await replayAresDetachedCity(p,req,changed)).status,'refused');
 const ambiguous={...result,sreWitness:{},p4Witness:{}};
 assert.equal((await replayAresDetachedCity(p,req,ambiguous)).reason,'ambiguous-detached-witness');
 assert.equal(aresReplayJson(p),before);
});
test('Unified detached portfolio reaches verified structural recovery through a real stored snapshot', {timeout:240000},async()=>{
 const f=materializeFreshBoundaryCase('p7:fresh:p6-linear-01'),p=f.project,op=f.context.operation,before=aresReplayJson(p);
 const req={version:1,research:true,operation:{sessionId:'unified-editor-structural',revision:17,selectedRoadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,permissions:{destruction:true}},budgetProfile:profile};
 const result=await recoverAresDetachedCity(p,req);
 console.log('ARES_UNIFIED_PORTFOLIO '+JSON.stringify({status:result.status,reason:result.reason,verification:result.verification,attempts:result.attempts,counts:result.counts,stats:result.stats}));
 assert.equal(result.status,'verified-detached-structural-city',JSON.stringify(result.attempts));assert.equal(result.authority,'none');
 assert.equal(result.provenance,'reproduced-generator-source');assert.equal(result.verification,'independent-structural-city');
 assert.ok(result.structuralWitness);assert.equal(result.delta,null);assert.ok(result.counts.retired>0&&result.counts.added>0);
 assert.deepEqual(result.attempts.map(a=>a.arm),['p6-strict','sre-preservation','p4-land','p5-land','sre-retirement','p4-retirement','structural']);
 assert.ok(result.attempts.slice(0,-1).every(a=>a.status!=='verified-detached-road-movement'));
 const demolition=result.attempts.filter(a=>['sre-retirement','p4-retirement'].includes(a.arm));
 assert.ok(demolition.reduce((n,a)=>n+a.stats.work,0)<=32000000);assert.ok(demolition.reduce((n,a)=>n+a.stats.expansions,0)<=131072);
 const checked=await replayAresDetachedCity(p,req,JSON.parse(aresReplayJson(result)));
 assert.equal(checked.status,'verified-detached-candidate',checked.reason);assert.equal(checked.candidate.schemaVersion,11);
 assert.deepEqual(checked.counts,result.counts);assert.equal(checked.authority,'none');
 const denied={...req,operation:{...req.operation,permissions:{destruction:false}}};
 const preserved=await recoverAresDetachedCity(p,denied);
 assert.ok(preserved.attempts.every(a=>!['sre-retirement','p4-retirement','structural'].includes(a.arm)));assert.equal(preserved.structuralWitness,null);assert.equal(preserved.p4Witness,null);
 assert.equal((await replayAresDetachedCity(p,denied,result)).status,'refused');
 assert.equal(aresReplayJson(p),before);
 assert.equal(result.stats.work+result.stats.remainingWork,64000000);assert.equal(result.stats.expansions+result.stats.remainingExpansions,262144);
});

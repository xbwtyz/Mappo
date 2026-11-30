// Exact fresh-city Schema 11 tournament, five deterministic cases per file.
// No pass threshold: all refusals count, and only independent stored-city
// witnesses can score. No alternative frontage or new destructive authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {freshBoundaryRecipes} from './ares-p7-fresh-boundary-input.mjs';
import {qualifyGrandRecovery} from './ares-p7-grand-recovery.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
// Versioned matched-tournament configuration. Test harness only; not a solver input.
export const GRAND_SCHEMA11_CONFIG_VERSION=1;
export const GRAND_SCHEMA11_CONFIG=Object.freeze({adaptiveFixed:true,coordinatedP5:true,sreDemolition:true,demolitionAdmission:true,p4Demolition:true,p4FaceAdmission:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true,structuralVerification:true,generatedRedistricting:true,repeatedAdaptationDemolition:true,treasuryRematch:true,retainedTerminalFrontage:true,treasuryReform:true,treasuryEfficiency:true,landLiberation:true,landAllocation:false,wholeLandReuse:true,coordinatedFailureCensus:true,physicalScheduling:true,roadLiberation:true,royalReconstruction:true,regionalLandClearance:true,regionalRegeneration:true});
import {MATCHED_TRIAL_WORK,EXPERIMENTAL_TRIAL_WORK,treasuryRootLimits} from './ares-p7-treasury-tiers.mjs';
// Locked winners from RR-3D exact-head run 46330442752: test-only, never solver inputs.
const winners8=new Set(["linear-01","linear-04","linear-08","linear-10","linear-18","linear-19","organic-01","organic-07","organic-10","organic-12","organic-13","organic-16","organic-22","planned-09","planned-14","planned-16","planned-19","radial-01","radial-04","radial-13","radial-16","radial-18","radial-19","radial-22","radial-25"]);
const winners16=new Set([...winners8,"linear-07","linear-16","linear-22","organic-04","organic-19","planned-10","planned-22","linear-13","planned-04"]);
export function registerGrandSchema11(morphology,part,{adaptiveFixed,coordinatedP5,sreDemolition,demolitionAdmission,p4Demolition,p4FaceAdmission,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification,generatedRedistricting,repeatedAdaptationDemolition,treasuryRematch,retainedTerminalFrontage,treasuryReform,treasuryEfficiency,landLiberation,landAllocation,wholeLandReuse,coordinatedFailureCensus,physicalScheduling,roadLiberation,royalReconstruction,regionalLandClearance,regionalRegeneration}={},pilot=null){
 assert.equal(adaptiveFixed,true,'Explicit Reunification rematch selection required.');
 assert.equal(coordinatedP5,true,'Explicit P5 arm selection required.');
 assert.equal(sreDemolition,true,'Explicit detached SRE demolition arm required.');
 assert.equal(demolitionAdmission,true,'Explicit corrected demolition admission rematch required.');
 assert.equal(p4Demolition,true,'Explicit P4 demolition rematch selection required.');
 assert.equal(p4FaceAdmission,true,'Explicit corrected P4 face admission rematch required.');
 assert.equal(physicalDemolitionBridge,true,'Explicit physical road demolition connection required.');
 for(const flag of [structuralTransport,structuralBlocks,structuralAssembly,structuralVerification])assert.equal(flag,true,'Explicit complete structural reconstruction required.');
 assert.equal(generatedRedistricting,true,'Explicit generated redistricting rematch required.');
 assert.equal(repeatedAdaptationDemolition,true,'Explicit repeated adaptation demolition rematch required.');
 assert.equal(treasuryRematch,true,'Explicit matched Treasury allowance rematch required.');
 assert.equal(retainedTerminalFrontage,true,'Explicit retained terminal frontage rematch required.');
 assert.equal(treasuryReform,true,'Explicit Treasury Reform rematch required.');
 assert.equal(treasuryEfficiency,true,'Explicit Treasury Efficiency rematch required.');
 assert.equal(landLiberation,true,'Explicit Land Liberation LL-1 rematch required.');
 assert.equal(landAllocation,false,'LL-5 must use the LL-1 reserve.');
 assert.equal(wholeLandReuse,true,'Explicit LL-4 local geometry reuse required.');
 assert.equal(coordinatedFailureCensus,true,'Explicit coordinated failure census rematch required.');
 assert.equal(physicalScheduling,true,'Explicit CD-4 scheduling rematch required.');
 assert.equal(roadLiberation,true,'Explicit RL-1 coordinated road rematch required.');
 assert.equal(royalReconstruction,true,'Explicit regional reconstruction rematch required.');
 assert.equal(regionalLandClearance,true,'Explicit regional land clearance rematch required.');
 assert.equal(regionalRegeneration,true,'Explicit regional regeneration rematch required.');
 const recipes=freshBoundaryRecipes();
 assert.equal(recipes.length,100);assert.equal(new Set(recipes.map(r=>r.id)).size,100);
 const rows=recipes.filter(r=>r.options.morphology===morphology).slice(part*5,(part+1)*5);
 assert.equal(rows.length,5);
 const emit=(type,record)=>pilot?pilot.emit(type,record):console.log(type+' '+JSON.stringify(record));
 for(const row of rows)for(const structuralTrialWork of (pilot?.trialWorks??MATCHED_TRIAL_WORK))if(!pilot||pilot.selected.has(row.id+':'+structuralTrialWork))test('Schema 11 CD-4/CD-5 physical scheduling '+structuralTrialWork+' '+row.id,{timeout:structuralTrialWork>16000000?900000:240000},async()=>{
  const experimentalTreasury=EXPERIMENTAL_TRIAL_WORK.includes(structuralTrialWork);
  const limits=treasuryRootLimits(structuralTrialWork,experimentalTreasury);
  const parent=createLareBudget(limits,{ceiling:limits});const started=performance.now();
  const r=await qualifyGrandRecovery(row.id,{research:true,schema11Tournament:true,adaptiveFixed,coordinatedP5,sreDemolition,p4Demolition,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification,generatedRedistricting,repeatedAdaptationDemolition,structuralTrialWork,retainedTerminalFrontage,treasuryReform,treasuryEfficiency,landLiberation,landAllocation,wholeLandReuse,coordinatedFailureCensus,physicalScheduling,roadLiberation,royalReconstruction,regionalLandClearance,regionalRegeneration,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,experimentalTreasury,reconstructionFirst:experimentalTreasury,exactPreparation:true,profileTreasury:!!pilot,structuralCandidatesOnly:!!pilot,parent});
  assert.equal(r.id,row.id);assert.equal(r.authority,'none');assert.deepEqual(r.stats,parent.snapshot());
  assert.ok(r.stats.work<=limits.work&&r.stats.expansions<=limits.stateExpansions);
  assert.equal(r.stats.work+r.stats.remainingWork,limits.work);assert.equal(r.stats.expansions+r.stats.remainingExpansions,limits.stateExpansions);
  for(const a of [r.strict,r.sre,r.adaptive,r.topology])if(a){assert.ok(a.stats.work<=8000000&&a.stats.expansions<=32768);}
  assert.equal(r.scheduling.policy,'topology-adaptive-p4');
  assert.equal(r.scheduling.reserve,8000000);
  for(const [key,arm] of [['sre',r.destructive],['p4',r.p4Destructive]]){
   const a=r.scheduling[key];
   if(a){
    const baseline=Math.max(0,Math.min(a.armRemaining,a.rootBefore-8000000));
    const adaptive=key==='p4'&&r.strict.reason==='unresolved-road-intent'&&r.destructive?.reason==='unsupported-or-unresolved-road-topology';
    // Independent TS-3 oracle: 24M preflight only for the 16M physical arm;
    // the 8M arm and all non-adaptive paths retain their original policy.
    const preflight=structuralTrialWork>=16000000?24000000:8000000;
    const expectedReserve=adaptive?Math.max(8000000,Math.min(2*structuralTrialWork+preflight,a.rootBefore-Math.min(8000000,baseline))):8000000;
    assert.equal(a.reserve,expectedReserve);
    assert.equal(a.allowed,Math.max(0,Math.min(a.armRemaining,a.rootBefore-a.reserve)));
    assert.ok(a.allowed<=baseline&&a.allowed>=Math.min(8000000,baseline));
    if(!adaptive)assert.equal(a.allowed,baseline);
    if(arm)assert.ok(arm.stats.work<=a.allowed);
   }else assert.equal(arm,null);
  }
  if(r.destructive){
   assert.ok(r.destructive.stats.work<=32000000&&r.destructive.stats.expansions<=131072);
   if(r.destructive.reason==='unsupported-or-unresolved-road-topology'){
    assert.equal(r.destructive.status,'refused');assert.equal(r.destructive.attempts.length,0);assert.equal(r.destructive.retired,null);
   }
   if(r.destructive.status==='verified')assert.ok(Object.isFrozen(r.destructive)&&Object.isFrozen(r.destructive.stats));
  }
  if(r.p4Destructive){
   assert.ok(r.p4Destructive.stats.work+(r.destructive?.stats.work??0)<=32000000);
   assert.ok(r.p4Destructive.stats.expansions+(r.destructive?.stats.expansions??0)<=131072);
   assert.ok(Object.isFrozen(r.p4Destructive)&&Object.isFrozen(r.p4Destructive.stats));
   if(r.p4Destructive.status==='refused')assert.equal(r.p4Destructive.retired,null);
   if(r.p4Destructive.reason==='adaptive-face-census-refused'){assert.equal(r.p4Destructive.status,'refused');assert.equal(r.p4Destructive.attempts.length,0);assert.equal(r.p4Destructive.eligible,null);assert.equal(r.p4Destructive.stage,'retirement-eligibility');}
  }
  if(r.status==='verified-detached-road-movement'){
   assert.equal(r.landVerified,true);assert.ok(r.delta);assert.equal(r.counts.added,0);
   assert.equal(r.counts.retired,r.delta.retired.length);
   if(r.counts.retired){const arm=r.destructive?.status==='verified'?r.destructive:r.p4Destructive;assert.ok(arm?.status==='verified'||arm?.status==='verified-detached-retirement');if(arm===r.destructive)assert.equal(arm.kind,'retirement');assert.ok(r.delta.retired.every(x=>['properties','plots','buildings'].includes(x.collection)));assert.equal(Object.values(arm.retired).reduce((a,b)=>a+b,0),r.counts.retired);}
   assert.ok(r.counts.modified>0);assert.ok(r.strict.status==='verified-detached-road-movement'||r.sre?.status==='verified'||r.adaptive?.status==='verified-detached-road-movement'||r.topology?.status==='verified-detached-road-movement'||r.destructive?.status==='verified'||r.p4Destructive?.status==='verified-detached-retirement');
   assert.equal(r.boundary,null);assert.equal(r.certificate,null);
  }else if(r.status==='verified-detached-structural-city'){
   assert.equal(r.landVerified,true);assert.equal(r.delta,null);assert.equal(r.reason,null);
   const c=r.certificate;assert.ok(c&&Object.isFrozen(c));assert.equal(c.kind,'detached-structural-project');assert.equal(c.sourceFingerprint,r.source);
   assert.match(c.operationFingerprint,/^[a-f0-9]{64}$/);assert.match(c.candidateFingerprint,/^[a-f0-9]{64}$/);
   for(const k of ['modified','added','retired']){
    assert.equal(r.counts[k],c[k].length);assert.equal(new Set(c[k].map(x=>x.collection+':'+x.id)).size,c[k].length);
   }
   const regenerated=r.boundary.trials.at(-1)?.regionalRegeneration;
   const rebuilt=regenerated?.verification?.status==='verified-detached-structural-city';
   assert.ok(c.added.every(x=>['nodes','roads','blocks','openSpaces',...(rebuilt?['properties','plots','buildings']:[])].includes(x.collection)));
   if(rebuilt)for(const k of ['properties','plots','buildings']){assert.ok(regenerated.added[k]>0);assert.equal(c.added.filter(x=>x.collection===k).length,regenerated.added[k]);}
   assert.ok(c.retired.every(x=>['nodes','roads','blocks','properties','plots','buildings','openSpaces'].includes(x.collection)));
   assert.ok(r.counts.modified>0);assert.equal(r.boundary.status,r.status);
   assert.equal(r.boundary.trials.filter(t=>t.structuralStages?.structuralVerification?.status===r.status).length,1);
   assert.equal(r.boundary.trials.at(-1).structuralStages.structuralVerification.status,r.status);
  }else{assert.equal(r.certificate,null);assert.equal(r.status,'refused');assert.equal(r.landVerified,false);assert.equal(r.delta,null);assert.ok(r.reason);}
  const trials=r.boundary?.trials??[];
  for(const t of trials)if(t.roadDemolition){assert.equal(t.projection,'physical-perimeter');assert.equal(t.roadDemolition.status,'independently-verified-graph-only');assert.ok(t.roadDemolition.retired.length>0);assert.equal(new Set(t.roadDemolition.retired).size,t.roadDemolition.retired.length);assert.equal(t.virtualEdges??0,0);assert.notEqual(t.schema11Gate,'virtual-face-edges');}
  for(const t of trials)if(t.schema11Gate==='virtual-face-edges'){assert.ok(t.virtualEdges>0);assert.equal(t.landStatus,null);}
  for(const t of trials)if(t.stats){
   const a=t.budgetAllocation;assert.ok(a);
   assert.equal(a.requestedWork,t.projection==='physical-perimeter'?structuralTrialWork:4000000);
   assert.ok(a.work<=a.requestedWork&&a.stateExpansions<=16384*(experimentalTreasury&&t.projection==='physical-perimeter'?structuralTrialWork/16000000:1));
   if(experimentalTreasury){assert.equal(a.verificationExpansionReserve,t.projection==='physical-perimeter'?Math.floor(a.stateExpansions/4):0);assert.equal(a.preparationExpansions+a.verificationExpansionReserve,a.stateExpansions);}
   assert.equal(a.preparationWork+a.verificationReserve,a.work);
   assert.equal(a.verificationReserve,t.projection==='physical-perimeter'?Math.floor(a.work/4):0);
   assert.ok(t.stats.work<=a.work&&t.stats.expansions<=a.stateExpansions);
   if(t.verificationStart){
    assert.ok(t.verificationStart.work<=a.preparationWork&&t.verificationStart.remainingWork>=a.verificationReserve);
    if(experimentalTreasury)assert.ok(t.verificationStart.remainingExpansions>=a.verificationExpansionReserve);
    assert.ok(t.verificationEnd&&t.verificationEnd.work>=t.verificationStart.work);
    assert.equal(t.verificationEnd.work,t.stats.work);
   }
  }
  for(const t of trials){
   const rounds=t.adaptationRetry?.rounds??[],retired=new Set();let prior=null;
   for(const round of rounds){
    assert.equal(round.index,(prior?.index??0)+1);assert.ok(round.failures.length);assert.ok(round.stats);
    assert.ok(round.stats.work<=t.budgetAllocation.preparationWork&&round.stats.expansions<=t.budgetAllocation.stateExpansions);
    if(prior)assert.ok(round.stats.work>=prior.stats.work&&round.stats.expansions>=prior.stats.expansions);
    if(round.planStatus==='retirement-verified-on-source'){
     assert.equal(round.blocked.length,0);assert.ok(round.groups.length);
     for(const group of round.groups){assert.ok(!retired.has(group.propertyId));retired.add(group.propertyId);assert.ok(round.failures.some(f=>f.id===group.propertyId));assert.ok(group.adaptationFailures.length);}
    }
    prior=round;
   }
   if(t.adaptationRetry?.status==='complete-detached-land-witness')assert.equal(rounds.at(-1).result.landStatus,'complete-detached-land-witness');
  }
  for(const t of trials)if(t.earlyReconstruction){assert.ok(structuralTrialWork===16000000||experimentalTreasury,'Early reconstruction must not consume the 8M fallback allowance');const e=t.earlyReconstruction;assert.ok(e.stats.work<=e.allowance&&e.stats.expansions<=e.expansionAllowance);assert.ok(e.allowance>=1000000);if(e.status==='verified-detached-structural-city'){assert.equal(t.structuralStages.structuralVerification.status,e.status);assert.equal(t.adaptationRetry,null);assert.ok(t.regionalClearance.groups>0);}}
  const ledger=r.certificate??r.delta;
  const byCollection=ledger?Object.fromEntries(['added','retired','modified'].map(k=>[k,Object.fromEntries(['nodes','roads','blocks','properties','plots','buildings','districts','openSpaces'].map(c=>[c,ledger[k].filter(x=>x.collection===c).length]))])):null;
  const recoveryArm=r.status==='verified-detached-structural-city'?'structural-reconstruction':!r.landVerified?null:r.strict.status==='verified-detached-road-movement'?'strict':r.sre?.status==='verified'?'sre-preservation':r.adaptive?.status==='verified-detached-road-movement'?'adaptive-fixed':r.topology?.status==='verified-detached-road-movement'?'coordinated-p5':r.destructive?.status==='verified'?'sre-demolition':'p4-demolition';
  const clearanceMemo=trials.reduce((out,t)=>{if(t.clearanceMemo)for(const k of ['hits','misses','resets'])out[k]+=t.clearanceMemo[k];return out;},{hits:0,misses:0,resets:0});
  const failedMemo=trials.reduce((out,t)=>{if(t.failedMemo)for(const k of ['hits','misses','replayedAttempts','grossWorkAvoided'])out[k]+=t.failedMemo[k];return out;},{hits:0,misses:0,replayedAttempts:0,grossWorkAvoided:0});
  const wholeMemo=trials.reduce((out,t)=>{if(t.wholeMemo){assert.ok(t.wholeMemo.stored<=4096&&t.wholeMemo.bytes<=4194304);for(const k of ['hits','misses','stored','grossWorkAvoided'])out[k]+=t.wholeMemo[k];}return out;},{hits:0,misses:0,stored:0,grossWorkAvoided:0});
  const retirementCensus=trials.reduce((out,t)=>{for(const round of t.adaptationRetry?.rounds??[]){out.rounds++;const kinds=new Set(round.failures.map(f=>f.reason));if([...kinds].some(k=>k.includes('access'))&&[...kinds].some(k=>k==='property-face-or-frontage'||k==='property-road-clearance'))out.mixedRounds++;out.failureRecords+=round.failures.length;if(round.planStatus==='retirement-verified-on-source')out.verifiedGroups+=round.groups.length;}return out;},{rounds:0,mixedRounds:0,failureRecords:0,verifiedGroups:0});
  const landProfile=trials.reduce((out,t)=>{if(t.landProfile){out.passes+=t.landProfile.passes;out.work+=t.landProfile.work;for(const [k,v] of Object.entries(t.landProfile.stages))out.stages[k]=(out.stages[k]??0)+v;}return out;},{passes:0,work:0,stages:{}});
  assert.ok(Object.values(landProfile.stages).reduce((a,z)=>a+z,0)<=landProfile.work);
  for(const t of trials)if(t.firstReconstruction){
   const f=t.firstReconstruction;assert.ok(experimentalTreasury&&t.projection==='physical-perimeter');
   assert.equal(f.initialReason,null);assert.ok(f.stats.work<=f.allowance&&f.stats.expansions<=f.expansionAllowance);
   if(f.status==='verified-detached-structural-city'){
    assert.equal(t.structuralStages.structuralVerification.status,f.status);assert.equal(t.adaptationRetry,null);
    assert.equal(t.landProfile?.passes??0,0);assert.equal(t.earlyReconstruction,null);
   }
  }
  const routeSpatial=trials.flatMap(t=>t.routeSpatial??[]);
  for(const q of routeSpatial){
   assert.ok(q.indexedRecords<=20000&&q.snapshotChars<=8000000);
   for(const [k,v] of Object.entries(q))if(k!=='phase')assert.ok(Number.isSafeInteger(v)&&v>=0);
   assert.ok(q.buildWork+q.queryWork<=r.stats.work);
  }
  const retainedReplay=r.retainedReplay;
  assert.ok(retainedReplay.entries<=8&&retainedReplay.records<=40000);
  for(const v of Object.values(retainedReplay))assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.ok(retainedReplay.lookupWork+retainedReplay.storageWork<=r.stats.work);
  const boundaryMemo=r.boundaryMemo;
  assert.ok(boundaryMemo.entries<=8192&&boundaryMemo.keyChars<=2000000&&boundaryMemo.rings<=256&&boundaryMemo.functions<=16);
  for(const v of Object.values(boundaryMemo))assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.ok(boundaryMemo.lookupWork+boundaryMemo.storageWork<=r.stats.work);
  assert.equal(r.exactPreparation,true);
  const sourceReuse=r.sourceReuse,sourceReferences=r.sourceReferences;
  assert.equal(sourceReuse.materializations,1,'One fresh source per complete recovery session');
  assert.ok(sourceReuse.freezeWork+sourceReuse.lookupWork<=r.stats.work);
  for(const v of Object.values(sourceReuse))assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.ok(sourceReferences.records<=100000&&sourceReferences.chars<=4000000&&sourceReferences.completedBuilds<=1);
  for(const v of Object.values(sourceReferences))assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.ok(sourceReferences.work<=r.stats.work);
  const graphMemo=r.graphMemo;
  assert.ok(graphMemo&&graphMemo.entries<=64&&graphMemo.keyChars<=4000000);
  for(const v of Object.values(graphMemo))assert.ok(Number.isSafeInteger(v)&&v>=0);
  assert.ok(graphMemo.lookupWork<=r.stats.work);
  assert.ok(graphMemo.recordEntries<=8192&&graphMemo.recordKeyChars<=4000000);
  assert.ok(graphMemo.recordLookupWork+graphMemo.recordStorageWork<=r.stats.work);
  for(const t of trials)if(t.schema11Preflight){
   assert.equal(t.schema11Gate,'virtual-face-edges');assert.equal(t.status,'arrangement-only');
   assert.equal(t.lineageComputed,false);assert.ok(t.schema11Preflight.roadId&&t.schema11Preflight.faceKey);
  }
  for(const t of trials)if(t.districtPreflight){
   const {work,proof}=t.districtPreflight;
   assert.ok(t.projection==='physical-perimeter'&&t.lineageComputed);
   assert.ok(Number.isSafeInteger(work)&&work>=0&&work<=t.stats.work);
   if(proof){
    assert.ok(['disconnected-district-successor','empty-district-successor'].includes(proof.reason)&&proof.districtId);
    assert.equal(t.reason,proof.reason);assert.equal(t.firstReconstruction,null);assert.equal(t.earlyReconstruction,null);
    assert.equal(t.adaptationRetry,null);assert.equal(t.structuralStages.structuralLand,null);
    assert.equal(t.structuralStages.structuralVerification,null);
   }
  }
  const virtualPortfolio=r.boundary?.virtualPortfolio??null;
  if(pilot){
   assert.ok(trials.every(t=>t.projection==='physical-perimeter'),'Scored structural-only pilot must not execute virtual trials');
   assert.equal(r.boundary?.treasuryProfile?.prior['historical-envelope'],undefined);
  }
  if(virtualPortfolio){
   assert.ok(pilot&&!r.landVerified);
   assert.equal(virtualPortfolio.status,'not-evaluated');
   assert.equal(virtualPortfolio.reason,'no-structural-verification-path');
   assert.ok(Number.isSafeInteger(virtualPortfolio.physicalStrategies)&&virtualPortfolio.physicalStrategies>0);
  }
  const treasuryProfile=r.boundary?.treasuryProfile??null;
  if(pilot&&r.boundary?.trials?.length)assert.ok(treasuryProfile,'Missing boundary profile');
  if(treasuryProfile&&r.status==='verified-detached-structural-city')assert.equal(treasuryProfile.prior['historical-envelope'],undefined,'Physical success must not precompute virtual envelope');
  if(treasuryProfile){const q=treasuryProfile;for(const k of ['Work','Expansions']){const f=k.toLowerCase();assert.ok(Number.isSafeInteger(q['other'+k])&&q['other'+k]>=0);assert.equal(q['total'+k],q['trial'+k]+q['other'+k]+Object.values(q.prior).reduce((n,v)=>n+v[f],0));assert.ok(q['total'+k]<=r.stats[f]);}assert.equal(q.trialWork,trials.reduce((n,t)=>n+(t.stats?.work??0),0));assert.equal(q.trialExpansions,trials.reduce((n,t)=>n+(t.stats?.expansions??0),0));}
  const roadCensus=r.boundary?.roadCensus??null;
  for(const x of roadCensus?.strategies??[]){assert.ok(x.graphTrials<=24&&x.pairTrials<=x.graphTrials);assert.ok(x.pairs.every(p=>p.length===2&&new Set(p).size===2));if(x.regional?.status==='reconstructed-graph-only'){assert.ok(x.regional.removed.length>0);assert.equal(new Set(x.regional.removed).size,x.regional.removed.length);assert.equal(new Set(x.regional.links).size,x.regional.links.length);assert.equal(new Set(x.regional.retiredNodes).size,x.regional.retiredNodes.length);}}
  emit('P7_RL_CENSUS',{id:r.id,trialWork:structuralTrialWork,roadCensus});
  // Compact per-case retirement evidence survives detailed log line truncation.
  emit('P7_CD_CENSUS',{id:r.id,trialWork:structuralTrialWork,trials:trials.filter(t=>t.adaptationRetry?.rounds?.length).map(t=>({strategy:t.strategy,projection:t.projection,rounds:t.adaptationRetry.rounds.map(round=>({index:round.index,initialReason:round.initialReason,failures:round.failures.reduce((a,f)=>(a[f.reason]=(a[f.reason]??0)+1,a),{}),owners:new Set(round.failures.map(f=>f.id)).size,planStatus:round.planStatus,groups:round.groups.length,blocked:round.blocked.length,result:round.result,work:round.stats?.work??null}))}))});
  emit('P7_GRAND_SCORE',{virtualPortfolio,retainedReplay,boundaryMemo,exactPreparation:r.exactPreparation,routeSpatial,reconstructionFirst:experimentalTreasury,firstReconstruction:trials.filter(t=>t.firstReconstruction).map(t=>({strategy:t.strategy,...t.firstReconstruction})),sourceReuse,sourceReferences,graphMemo,boundaryTrials:trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,work:t.stats?.work??0,expansions:t.stats?.expansions??0,lineageComputed:t.lineageComputed,schema11Preflight:t.schema11Preflight,districtPreflight:t.districtPreflight})),...(pilot?{treasuryProfile}:{}),elapsedMs:Math.round(performance.now()-started),configVersion:GRAND_SCHEMA11_CONFIG_VERSION,earlyReconstruction:trials.filter(t=>t.earlyReconstruction).map(t=>({strategy:t.strategy,...t.earlyReconstruction})),regionalRegeneration:trials.filter(t=>t.regionalRegeneration).map(t=>({strategy:t.strategy,...t.regionalRegeneration})),regionalClearance:trials.filter(t=>t.regionalClearance).map(t=>({strategy:t.strategy,...t.regionalClearance})),id:r.id,trialWork:structuralTrialWork,source:r.source,status:r.status,reason:r.reason,landVerified:r.landVerified,recoveryArm,counts:r.counts,stats:r.stats,clearanceMemo,failedMemo,wholeMemo,landProfile,retirementCensus,scheduling:r.scheduling,verificationCosts:trials.filter(t=>t.verificationStart&&t.verificationEnd).map(t=>({strategy:t.strategy,work:t.verificationEnd.work-t.verificationStart.work,allocation:t.budgetAllocation,status:t.structuralStages?.structuralVerification?.status??null})),structuralTrials:trials.filter(t=>t.structuralStages?.structuralAssembly?.status==='structural-city-assembled').map(t=>({strategy:t.strategy,projection:t.projection,reason:t.reason,verification:t.structuralStages.structuralVerification,stats:t.stats}))});
  emit('P7_GRAND_SCHEMA11',{id:r.id,trialWork:structuralTrialWork,source:r.source,morphology,group:r.group??null,offset:row.offset,status:r.status,reason:r.reason,landVerified:r.landVerified,counts:r.counts,recoveryArm,byCollection,structuralCertificate:r.certificate,strict:r.strict,sre:r.sre,adaptive:r.adaptive??null,topology:r.topology??null,destructive:r.destructive??null,p4Destructive:r.p4Destructive??null,boundary:r.boundary?{status:r.boundary.status,reason:r.boundary.reason,virtualPortfolio,trials:trials.length,schemaBlocked:trials.filter(t=>t.schema11Gate==='virtual-face-edges').length,otherReasons:trials.filter(t=>!t.schema11Gate).map(t=>t.reason),structuralTrials:trials.filter(t=>t.structuralStages&&Object.values(t.structuralStages).some(Boolean)).map(t=>({strategy:t.strategy,projection:t.projection,reason:t.reason,landStatus:t.landStatus,stages:t.structuralStages,stats:t.stats,budgetAllocation:t.budgetAllocation,verificationStart:t.verificationStart,verificationEnd:t.verificationEnd})),physicalDemolition:trials.filter(t=>t.roadDemolition).map(t=>({roadDemolition:t.roadDemolition,reason:t.reason,landStatus:t.landStatus,landBlockers:t.landBlockers,retirement:t.retirement,adaptationRetry:t.adaptationRetry,storageGate:t.storageGate,budgetAllocation:t.budgetAllocation,verificationStart:t.verificationStart,verificationEnd:t.verificationEnd}))}:null,stats:r.stats,deltaHash:r.delta?createHash('sha256').update(JSON.stringify(r.delta)).digest('hex'):null});
  if(!experimentalTreasury&&(structuralTrialWork===8000000?winners8:winners16).has(row.id.replace('p7:fresh:p6-','')))assert.equal(r.landVerified,true,'Royal Reconstruction regressed a locked RR-3D winner: '+row.id);
 });
}


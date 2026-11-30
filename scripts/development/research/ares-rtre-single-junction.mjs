import {holdoutLockedRow,HOLDOUT_OPTIONS,HOLDOUT_ARMS} from './ares-p5-holdout-lock.mjs';
import { createHash } from 'node:crypto';
import { materializeLockedRtreCase } from './ares-rtre-locked-recipes.mjs';
import { inspectFreshRtreNeighborhood } from './ares-rtre-fresh-neighborhood.mjs';
import { aresReplayJson } from '../../../src/core/ares-diagnostic-replay.js';
import { iterateRoadGraph, classifyRoad } from '../../../src/core/road-graph.js';
import { createAresLandscapeSegmentObserver } from '../../../src/core/ares-landscape-observation.js';
import { createAresDefenseSegmentObserver } from '../../../src/core/ares-defense-observation.js';
import { createSpatialRef } from '../../../src/core/spatial-recovery-contract.js';
import { appendSegmentCuts, insideOrOn, lerpPoint } from '../../../src/core/boundary.js';
import { LareBudgetExceeded } from '../../../src/core/reconciliation-budget.js';
import { riFreeze, riCompare } from '../../../src/core/road-impact-model.js';
import { analyticalTrials,X34_IDS } from './ares-p4x-analytical.mjs';
import { hybridTrials,X56_IDS } from './ares-p4x-hybrid.mjs';
import { x7Recipe,x7Options } from './ares-p4x-x7-scope.mjs';
import { radialRecipe,radialOptions } from './ares-p4x-radial-scope.mjs';
import { radialTrials } from './ares-p4x-radial.mjs';
import {residualTrials} from './ares-p4x-residual.mjs';
import {createDiagnosticCapture} from './ares-p4x-diagnostic-capture.mjs';
import {createP7CapacityScreen} from './ares-p7-capacity-screen.mjs';

async function openFreshRtre(caseId,options,budget){
  const report=await inspectFreshRtreNeighborhood(caseId,options,budget);
  const f=materializeLockedRtreCase(caseId),source=f.project,before=aresReplayJson(source,budget);
  const bytes=Buffer.from(before,'utf8');budget.spend(Math.max(1,Math.ceil(bytes.length/64)));
  if(createHash('sha256').update(bytes).digest('hex')!==report.snapshotFingerprint||
    aresReplayJson(f.context,budget)!==aresReplayJson(report.context,budget))
    throw Error('RTRE single-junction source identity mismatch.');
  return {report,f,source,before};
}
export async function probeFreshRtreSingleJunction(caseId,optionsInput,budget){
  if(typeof caseId==='string'&&caseId.startsWith('h:'))throw Error('Use fixed holdout arms.');
  const {maxCandidates,...options}=readOptions(optionsInput);
  const {report,f,source,before}=await openFreshRtre(caseId,options,budget);
  const result={version:1,caseId,context:f.context,snapshotFingerprint:report.snapshotFingerprint,
    limits:report.limits,maxCandidates,eligibilityStatus:report.status,status:'preflight-refused',
    baseline:null,attempts:0,adjustedWitness:null,termination:'preflight'};
  const finish=()=>{
    if(aresReplayJson(source)!==before)throw Error('RTRE search source mutated.');
    return riFreeze({...result,stats:budget.snapshot()});
  };
  // Landscape/defense constraints will be supplied in E; do not claim a
  // graph-only bypass of any existing protected feature.
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers']
    .some(k=>(source.city[k]??[]).length>0)){
    result.status='unsupported-landscape';return finish();
  }
  if(!['research-eligible','no-eligible-neighbors','strict-no-adjustment'].includes(report.status))return finish();
  try{
    const accepted=graphFor(source.city,budget);
    if(!accepted.valid)throw Error('Invalid fresh RTRE base graph.');
    const positions=new Map(report.requested.map(r=>[r.ref.id,r.point]));
    result.baseline=checkGeometry(source,accepted,positions,budget);
    if(report.status==='strict-no-adjustment'){
      result.status=result.baseline.valid?'baseline-valid':'search-refused';
      result.termination='strict';return finish();
    }
    const blockers=new Set(result.baseline.blockingNodeIds??[]);
    for(const id of result.baseline.blockingRoadIds??[]){
      budget.spend();const r=accepted.roadsById.get(id);blockers.add(r.a);blockers.add(r.b);
    }
    const rows=[...report.eligibleJunctions].sort((a,b)=>
      Number(blockers.has(b.ref.id))-Number(blockers.has(a.ref.id))||
      a.primaryIncidentCount-b.primaryIncidentCount||a.depth-b.depth||riCompare(a.ref.id,b.ref.id));
    const offset=f.context.operation.geometry.offset;
    // Fixed deterministic stencil, not a new production quality setting.
    // Include small same-direction shifts for a geometry demonstration even
    // if exact translation already works; baseline remains preferred.
    const stencil=[.125,.25,.5,1,-.125,-.25,-.5,-1];
    outer:for(const factor of stencil)for(const entry of rows){
      if(result.attempts>=maxCandidates){result.termination='candidate-limit';break outer;}
      budget.spend();
      const id=entry.ref.id,p=move(entry.old,offset.x*factor,offset.y*factor);
      if(p.x===entry.old.x&&p.y===entry.old.y)continue;
      budget.expand();result.attempts++;
      const proposed=new Map(positions);proposed.set(id,p);
      const checked=checkGeometry(source,accepted,proposed,budget);
      if(checked.valid){
        const updates=[...proposed.entries()].sort(([a],[b])=>riCompare(a,b)).map(([id,point])=>({id,point:{...point}}));
        // Fully charge candidate evidence before retaining it. No source
        // or candidate project exposed and no road record is modified.
        const witness={kind:'geometry-only',neighbor:{id,old:{...entry.old},point:{...p}},
          updates,changedRoadIds:[...new Set(updates.flatMap(u=>accepted.incidentRoads.get(u.id)))].sort(riCompare)};
        aresReplayJson(witness,budget);
        result.adjustedWitness=witness;result.termination='first-valid-adjustment';break outer;
      }
    }
    if(result.termination==='preflight')result.termination='stencil-exhausted';
    result.status=result.baseline.valid?'baseline-valid':result.adjustedWitness?'geometry-recovered':'search-refused';
  }catch(e){
    if(!(e instanceof LareBudgetExceeded))throw e;
    result.termination='work-limit';
    result.status=result.baseline?.valid?'baseline-valid':result.adjustedWitness?'geometry-recovered':'work-limit';
  }
  return finish();
}

// D: deterministic connected clusters; research only, same geometry oracle.
export async function probeFreshRtreCoordinated(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,false);
}
export async function probeFreshRtreConstrained(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true);
}
// F1A: keep E2 as matched reference; no candidate order or permission change.
export async function probeFreshRtreOptimized(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true);
}
// F1B: experimental bounded preference, not a production profile/default.
// Only already geometry/domain-checked adjusted candidates enter ranking.
// Distinct major roads touched by extra neighbor motion take precedence;
// then fewer moved neighbors, then less total displacement. Stable first
// occurrence breaks ties in the deterministic candidate stream.
export async function probeFreshRtreRanked(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,true);
}
// G2: first valid candidate, with zero neighbor adjustment when baseline works.
// Existing F1A/F1B demonstration and ranking entrypoints remain unchanged.
export async function probeFreshRtreFirstValid(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true);
}
export async function probeFreshRtreBreadth(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true,true);
}
// R3B is a separate detached first-valid arm, not a production setting.
export async function probeFreshRtreDirectional(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true,false,true);
}
export async function probeFreshRtreBreadthDirectional(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'breadth-directional');
}
export async function probeFreshRtreDirectionalFallback(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'original-directional-fallback');
}
export async function probeFreshRtreAdaptivePortfolio(caseId,o,budget){
  return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'adaptive-portfolio');
}
// P4X fixed recipe-only arm. No externally supplied coordinates or cap.
export async function probeFreshRtreAnalytical(caseId,o,budget){
  if(typeof caseId!=='string'||!X34_IDS.includes(caseId.slice(2))||!caseId.startsWith('g:')||
    o?.mode!=='adaptive'||o.maxObjects!==10000||o.maxHops!==6||o.maxNeighbors!==4||o.maxCandidates!==256)
    throw Error('Unapproved P4X analytical arm.');
  return probeCoordinated(caseId,o,budget,true,true,true,true,false,false,'analytical-independent');
}
// X56 uses the exact X34 research limits and only the ten frozen refusals.
export async function probeFreshRtreHybrid(caseId,o,budget){
  if(typeof caseId!=='string'||!caseId.startsWith('g:')||!X56_IDS.includes(caseId.slice(2))||
    o?.mode!=='adaptive'||o.maxObjects!==10000||o.maxHops!==6||o.maxNeighbors!==4||o.maxCandidates!==256)
    throw Error('Unapproved P4X hybrid arm.');
  return probeCoordinated(caseId,o,budget,true,true,true,true,false,false,'hybrid-refinement');
}
// X7 authority is recipe-bound, never a caller-selected larger cap.
export async function probeFreshRtreX7(caseId,budget){
  const recipe=x7Recipe(caseId);
  return probeCoordinated(caseId,x7Options(caseId),budget,true,true,true,true,false,false,'x7-minimum-cluster',recipe);
}
export async function probeFreshRtreRadial(caseId,budget){
  const recipe=radialRecipe(caseId);
  return probeCoordinated(caseId,radialOptions(caseId),budget,true,true,true,true,false,false,'radial-refinement',recipe.minimumRecipe,recipe);
}
// Diagnostic replay of exactly the existing arms. No caller-selected cap,
 // strategy implementation or geometry. Capture work is charged to root.
export async function probeFreshRtreRadialDiagnostic(caseId,arm,budget){
  const recipe=radialRecipe(caseId),options=radialOptions(caseId);
  if(!['prior','radial'].includes(arm))throw Error('Unapproved diagnostic arm.');
  return probeCoordinated(caseId,options,budget,true,true,true,true,false,false,arm==='radial'?'radial-refinement':recipe.minimum?'x7-minimum-cluster':'hybrid-refinement',recipe.minimumRecipe,arm==='radial'?recipe:null,createDiagnosticCapture());
}
export async function probeFreshRtreResidual(caseId,budget){
  const recipe=radialRecipe(caseId);
  return probeCoordinated(caseId,radialOptions(caseId),budget,true,true,true,true,false,false,'residual-repair',recipe.minimumRecipe,recipe,null,true);
}
// Fixed holdout adapters dispatch unchanged algorithm bodies. No caller
// options, enlarged neighbor cap, old case selection, or sequential fallback.
export async function probeFreshRtreHoldout(caseId,arm,budget){
  holdoutLockedRow(caseId);
  if(!HOLDOUT_ARMS.includes(arm))throw Error('Unknown fixed holdout arm.');
  const combined=arm==='analytical'?'analytical-independent':arm==='hybrid'?'hybrid-refinement':null;
  return probeCoordinated(caseId,HOLDOUT_OPTIONS,budget,true,true,arm!=='R5',true,false,false,combined,null,null,null,false,true);
}
// Fixed P7-only arm; existing P4 research and authority remain unchanged.
export async function probeP7LandAwareRtre(caseId,budget){
 if(typeof caseId!=='string'||!caseId.startsWith('p7:'))throw Error('Frozen P7 recipe required.');
 const o={mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4};
 return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'adaptive-portfolio',null,null,null,false,false,true);
}
// P7-only two-witness portfolio. Keep the same candidate and neighbor caps;
// witnesses are proposals, independently audited only when attempted.
export async function probeP7RoadPortfolio(caseId,budget){
 if(typeof caseId!=='string'||!caseId.startsWith('p7:'))throw Error('Frozen P7 recipe required.');
 const o={mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4};
 return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'adaptive-portfolio',null,null,null,false,false,true,true);
}
// Separate fixed P7 target arm: same candidate, scope and displacement caps.
export async function probeP7TargetedRoadPortfolio(caseId,budget){
 if(typeof caseId!=='string'||!caseId.startsWith('p7:'))throw Error('Frozen P7 recipe required.');
 const o={mode:'adaptive',maxObjects:10000,maxHops:6,maxCandidates:256,maxNeighbors:4};
 return probeCoordinated(caseId,o,budget,true,true,false,true,false,false,'adaptive-portfolio',null,null,null,false,false,true,true,true);
}
// A bounded advisory stencil derived from actual deficient directed block
// boundaries. Selected endpoints stay fixed at the requested translation;
// all other movements use already admitted connected clusters and <= intent
// displacement magnitude. The ordinary graph/domain/independent gates follow.
async function probeCoordinated(caseId,o,budget,constrained,reuseIncidentChecks=false,ranked=false,preferBaseline=false,breadth=false,directional=false,combined=null,minimumRecipe=null,radial=null,diagnostic=null,residual=false,holdout=false,landAware=false,retainAlternatives=false,targetedLand=false){
  if((typeof caseId==='string'&&caseId.startsWith('h:'))!==holdout)throw Error('Use fixed holdout arms.');
  if(!o||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||
    Reflect.ownKeys(o).length!==5||
    !['mode','maxObjects','maxHops','maxCandidates','maxNeighbors'].every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'))||
    !Number.isSafeInteger(o.maxNeighbors)||o.maxNeighbors<2)throw Error('Explicit bounded coordinated RTRE options required.');
  const {maxNeighbors,...single}=o,{maxCandidates,...options}=readOptions(single);
  const opened=await openFreshRtre(caseId,options,budget);
  return probeCoordinatedOperation(caseId,opened,budget,{maxCandidates,maxNeighbors,constrained,reuseIncidentChecks,ranked,preferBaseline,breadth,directional,combined,minimumRecipe,radial,diagnostic,residual,landAware,retainAlternatives,targetedLand},residualTrials);
}
// Private operation-bound search body. The frozen wrapper owns options,
// provenance and source admission. No externally supplied neighborhood or
// witness is admitted. Historical residual diagnostics keep their case key.

import {graphFor,readOptions,checkGeometry,move,probeCoordinatedOperation} from './ares-rtre-operation-search.mjs';
export {probeCoordinatedOperation} from './ares-rtre-operation-search.mjs';

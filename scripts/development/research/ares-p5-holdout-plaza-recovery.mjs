import {squareRecoveryLockedRow} from './square-trial-recovery-lock.mjs';
import {tournamentLockedRow} from './ares-p5-tournament-lock.mjs';
import {createHash} from 'node:crypto';
import {plazaExperimentCase,PLAZA_EXPERIMENT_CASES} from './ares-p5-holdout-plaza-experiment-lock.mjs';
import {holdoutLockedRow} from './ares-p5-holdout-lock.mjs';
import {p7TournamentLock} from './ares-p7-tournament-lock.mjs';
import {materializeLockedRtreCase} from './ares-rtre-locked-recipes.mjs';
import {inspectFreshRtreNeighborhood} from './ares-rtre-fresh-neighborhood.mjs';
import {constructP5CoordinatedCandidate} from './ares-p5-topology-observe.mjs';
import {auditP5CoordinatedCandidate,auditP5CoordinatedCandidateForP6} from './ares-p5-topology-audit.mjs';
import {measureConnectedMinimum} from './ares-p5-holdout-cyclic.mjs';
import {P5_LIMITS} from './ares-p5-topology-contract.mjs';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {createSpatialPreservationBudget} from '../../../src/core/spatial-recovery-contract.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riCompare,riFreeze} from '../../../src/core/road-impact-model.js';
export const PLAZA_RECOVERY_CASES=PLAZA_EXPERIMENT_CASES;
import {prepareP5OperationScope} from './ares-p5-operation-scope.mjs';
export {plazaRecoveryOrder,samePlazaRecoveryOrder} from './ares-p5-operation-scope.mjs';
import {searchP5OperationProposal} from './ares-p5-operation-proposal.mjs';
const sort=xs=>[...xs].sort(riCompare);
// Source-bound detached preparation for the subsequent coordinated solver.
// No caller project, coordinates, writable list, or permission token.
// The single shared root belongs to the fixed experimental entry point.
async function prepare(caseId,b,tournament=false){
 const prior=tournament?(caseId.startsWith('p7:fresh:')?p7TournamentLock(caseId):caseId.startsWith('sq:')?squareRecoveryLockedRow(caseId):tournamentLockedRow(caseId)):plazaExperimentCase(caseId,'strict'),lock=tournament?prior:holdoutLockedRow(caseId),f=materializeLockedRtreCase(caseId);
 const before=aresReplayJson(f.project,b),bytes=Buffer.from(before,'utf8');b.spend(Math.max(1,Math.ceil(bytes.length/64)));
 if(createHash('sha256').update(bytes).digest('hex')!==lock.source)throw Error('Plaza recovery source mismatch.');
 const report=await inspectFreshRtreNeighborhood(caseId,{mode:'adaptive',maxObjects:10000,maxHops:6},b);
 if(report.snapshotFingerprint!==lock.source)throw Error('Admitted plaza recovery source changed.');
 const scope=prepareP5OperationScope({project:f.project,before,report,selectedRoadIds:lock.selectedRoadIds,offset:lock.offset,tournament},b);
 return scope.early?scope:{prior,lock,f,before,...scope};
}
// Necessary contact/rotation coverage only. A connected witness is not a
// coordinate solution. Historical strict search APIs remain unchanged.
export async function diagnosePlazaRecovery(caseId){
 const prior=plazaExperimentCase(caseId,'strict'),b=createSpatialPreservationBudget({work:P5_LIMITS.work,stateExpansions:P5_LIMITS.stateExpansions}),base={caseId,source:prior.source,authority:'none',priorOutcome:prior.expandedOutcome==='unresolved'&&caseId==='h:radial-12'?'verified':prior.expandedOutcome,arms:[]};
 const finish=status=>riFreeze({...base,status,stats:b.snapshot()});
 try{
  const x=await prepare(caseId,b);
  base.selected=x.positions.size;base.eligible=x.eligible.size;base.writable=x.writable.size;base.exceptions=sort(x.exceptions);base.contacts=x.pairs.length;base.rotation=x.rotation;base.other=x.other;base.selectedClosure=x.selectedClosure;
  for(const arm of ['strict','plaza-attached']){
   const mandatory=x.mandatoryFor(arm),clauses=[...mandatory.map(p=>p.movable),...x.rotation.map(r=>r.eligible)];
   const minimum=measureConnectedMinimum(clauses,x.adj,b);
   if(minimum.witness!==null){const witness=new Set(minimum.witness);if(witness.size!==minimum.witness.length||[...witness].some(id=>!x.writable.has(id)||x.fixed.has(id))||!clauses.every(c=>c.some(id=>witness.has(id))))throw Error('Plaza cover witness invalid.');}
   const withinEight=minimum.status==='exact'?minimum.minimum<=8:minimum.status==='bounded-unknown'&&minimum.lower<=8?null:false;
   base.arms.push({arm,mandatory:mandatory.length,mandatoryPairs:mandatory.map(p=>({ids:p.ids,kind:p.kind,movable:p.movable})),clauses:clauses.length,minimum,withinEight});
  }
  if(base.arms[1].mandatory>base.arms[0].mandatory)throw Error('Nonmonotonic plaza contact restriction.');
  if(aresReplayJson(x.f.project,b)!==x.before)throw Error('Plaza recovery preparation mutated source.');
  aresReplayJson(base,b);return finish('diagnosed');
 }catch(e){if(e instanceof LareBudgetExceeded)return finish('work-limit');throw e;}
}

// Batch II pilot. All proposal generation, full evaluations and the one
// construction share one root. The independent audit is a separate,
// non-search replay under its previously qualified fixed bound.
export async function searchCoordinatedPlazaRecovery(caseId){return coordinatedPlazaSearch(caseId,false);}
export async function searchDiversifiedPlazaRecovery(caseId){return coordinatedPlazaSearch(caseId,true);}
export async function searchResidualPlazaRecovery(caseId){return coordinatedPlazaSearch(caseId,true,true);}
export async function searchTournamentPlazaRecovery(caseId){tournamentLockedRow(caseId);return coordinatedPlazaSearch(caseId,true,false,true);}
export async function searchSquareTrialRecovery(caseId){squareRecoveryLockedRow(caseId);return coordinatedPlazaSearch(caseId,true,false,true);}
// P7 uses only the previously permitted detached P5 tournament recipes.
// Search, construction and independent audit debit one operation root.
export async function searchP7TournamentPlazaRecovery(caseId,root){
 tournamentLockedRow(caseId);
 const stats=root?.snapshot?.();
 if(!stats||stats.work+stats.remainingWork>P5_LIMITS.work||stats.expansions+stats.remainingExpansions>P5_LIMITS.stateExpansions)throw Error('Existing bounded P7 root required.');
 return coordinatedPlazaSearch(caseId,true,false,true,root);
}
export async function searchP7GrandCoordinatedRecovery(caseId,root){
 if(typeof caseId!=='string'||!caseId.startsWith('p7:fresh:'))throw Error('Fresh Grand recipe required.');
 p7TournamentLock(caseId);
 const stats=root?.snapshot?.();
 if(!stats||stats.work+stats.remainingWork>P5_LIMITS.work||stats.expansions+stats.remainingExpansions>P5_LIMITS.stateExpansions)throw Error('Existing bounded P5 root required.');
 return coordinatedPlazaSearch(caseId,true,false,true,root);
}
async function coordinatedPlazaSearch(caseId,diversified,residual=false,tournament=false,shared=null){
 const prior=tournament?(caseId.startsWith('p7:fresh:')?p7TournamentLock(caseId):caseId.startsWith('sq:')?squareRecoveryLockedRow(caseId):tournamentLockedRow(caseId)):plazaExperimentCase(caseId,'plaza-attached'),b=shared??createSpatialPreservationBudget({work:P5_LIMITS.work,stateExpansions:P5_LIMITS.stateExpansions});
 const base={caseId,source:prior.source,authority:'none',attempts:0,localProbes:0,minimum:null,best:null,construction:null,audit:null};
 const finish=(status,reason=null)=>riFreeze({...base,status,reason,stats:b.snapshot()});
 try{
  const x=await prepare(caseId,b,tournament);
  if(x.early){base.preflight=x.preflight;return finish(x.early,x.reason);}
  const proposal=searchP5OperationProposal(x,x.lock.offset,b,base,diversified,residual,finish);
  if(proposal.status)return proposal;
  const {neighbors,pairs}=proposal;
  const c=await constructP5CoordinatedCandidate(caseId,neighbors,pairs,b);base.construction=c;
  if(c.status!=='graph-candidate')return finish('refused',c.reason);
  const audit=shared?await auditP5CoordinatedCandidateForP6(caseId,c,b):await auditP5CoordinatedCandidate(caseId,c);base.audit=audit;
  return finish(audit.status==='topology-final-verified'&&!audit.sweptUnresolved.length?'verified':'unverified',audit.reason);
 }catch(e){if(e instanceof LareBudgetExceeded)return finish('work-limit',e.resource);throw e;}
}

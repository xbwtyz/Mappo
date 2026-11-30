// Detached scheduling only: no new ceilings or authority.
import {createLareBudget,LareBudgetExceeded,LARE_DEMOLITION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
export const TREASURY_BOUNDARY_RESERVE=8000000;
export const TREASURY_REPLAY_RESERVE=2000000;
export function treasuryPhysicalReserve(trialWork,enabled=false){
 if(!enabled)return TREASURY_BOUNDARY_RESERVE;
 if(![8000000,16000000,...EXPERIMENTAL_TRIAL_WORK].includes(trialWork))throw Error('Unsupported physical scheduling allowance');
 return 2*trialWork;
}
// TS-1/2: keep SRE's proven allowance; only an explicit topology admission
// refusal permits reducing P4's allocation. Preserve at least the ordinary
// 8M P4 opportunity when its original residual arm/root permits it.
export function treasuryAdaptiveP4Reserve(trialWork,remaining,armRemaining,strictReason,sreReason,enabled=false,expandedPreflight=false){
 if(!enabled)return TREASURY_BOUNDARY_RESERVE;
 // TS-3: expanded 16M physical trials can spend roughly 25M on road/envelope
 // preparation before a physical trial begins. Preserve an additional 16M
 // preflight target only on the existing topology-admission branch. The
 // original P4 minimum and shared arm/root ceilings remain unchanged.
 const preflight=expandedPreflight&&trialWork>=16000000?24000000:TREASURY_BOUNDARY_RESERVE;
 const desired=treasuryPhysicalReserve(trialWork,true)+preflight;
 if(strictReason!=='unresolved-road-intent'||sreReason!=='unsupported-or-unresolved-road-topology')return TREASURY_BOUNDARY_RESERVE;
 const baseline=treasuryDemolitionWork(remaining,armRemaining,true);
 const minimum=Math.min(TREASURY_BOUNDARY_RESERVE,baseline);
 return Math.max(TREASURY_BOUNDARY_RESERVE,Math.min(desired,remaining-minimum));
}
export function treasuryDemolitionWork(remaining,armRemaining,enabled=false,boundaryReserve=TREASURY_BOUNDARY_RESERVE){
 return Math.max(0,Math.min(armRemaining,remaining-(enabled?boundaryReserve:0)));
}
export function treasurySearchBudget(parent){
 const s=parent.snapshot(),work=s.remainingWork-TREASURY_REPLAY_RESERVE;
 if(work<1||s.remainingExpansions<1)throw new LareBudgetExceeded(work<1?'work':'stateExpansions');
 return createLareBudget({work,stateExpansions:s.remainingExpansions},{parent,ceiling:LARE_DEMOLITION_LIMITS});
}
export function treasuryStopOptional(state){
 return state.hasIncumbent&&['restoration','optimization'].includes(state.phase)&&state.stats.remainingWork<=8000000?'stop':'continue';
}
export function treasuryPhases(enabled){return enabled?['physical','virtual']:['baseline'];}
export function treasuryAllowsProjection(phase,mode){
 return phase==='baseline'||(phase==='physical')===(mode==='physical-perimeter');
}
const priority=s=>s==='reclaimed-envelope'?0:s==='padded-reclaimed-envelope'?1:2;
export function treasuryOrder(rows,enabled){
 return enabled?[...rows].sort((a,b)=>priority(a.strategy)-priority(b.strategy)):rows;
}

// Only the complete opt-in physical structural scoring path may omit the
// virtual diagnostic portfolio. Virtual arrangements have no structural
// transport/assembly/verification arm in measureNewLands. This does not
// assert any specific virtual face obstruction or authorize acceptance.
export function treasuryStructuralPortfolio({requested=false,research=false,fresh=false,exact=false,schema11Screen=false,treasuryReform=false,physicalDemolitionBridge=false,structuralTransport=false,structuralBlocks=false,structuralAssembly=false,structuralVerification=false}={}){
 if(typeof requested!=='boolean')throw Error('Invalid structural portfolio option');
 if(!requested)return false;
 if(![research,fresh,exact,schema11Screen,treasuryReform,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification].every(v=>v===true))throw Error('Structural-only portfolio requires complete exact physical qualification');
 return true;
}

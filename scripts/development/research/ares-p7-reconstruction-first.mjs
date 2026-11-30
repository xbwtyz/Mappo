import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
import {EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
// Explicit detached scheduling experiment. No synthetic adaptation refusal,
// new demolition authority, larger ceiling, or verifier acceptance shortcut.
export function createP7FirstReconstructionBudget(preparation,requestedWork,{enabled=false,experimentalTreasury=false}={}){
 if(!enabled)return null;
 if(!experimentalTreasury||!EXPERIMENTAL_TRIAL_WORK.includes(requestedWork))throw Error('Reconstruction-first requires an explicit experimental Treasury tier');
 const left=preparation.snapshot();
 const limits={work:Math.floor(left.remainingWork/2),stateExpansions:Math.floor(left.remainingExpansions/2)};
 return limits.work>=1000000&&limits.stateExpansions>=1?createLareBudget(limits,{parent:preparation,ceiling:limits}):null;
}

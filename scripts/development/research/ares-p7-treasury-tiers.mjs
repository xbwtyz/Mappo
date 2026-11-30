// D-06 detached research tiers only. Production and matched ceilings are unchanged.
export const MATCHED_TRIAL_WORK=Object.freeze([8000000,16000000]);
export const EXPERIMENTAL_TRIAL_WORK=Object.freeze([32000000,64000000,128000000]);
export const BASE_ROOT_LIMITS=Object.freeze({work:64000000,stateExpansions:262144});
export function treasuryRootLimits(work,experimental=false){
 if([4000000,...MATCHED_TRIAL_WORK].includes(work)){
  if(experimental)throw Error('Expanded Treasury requires an experimental tier');
  return BASE_ROOT_LIMITS;
 }
 if(experimental!==true||!EXPERIMENTAL_TRIAL_WORK.includes(work))throw Error('Unsupported Treasury trial allowance');
 return Object.freeze({work:work*4,stateExpansions:262144*(work/16000000)});
}
export function treasuryTrialExpansions(work,physical,experimental=false){
 treasuryRootLimits(work,experimental);
 return physical&&experimental?16384*(work/16000000):16384;
}

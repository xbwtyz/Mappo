// U-04. Central recovery tuning within previously approved ceilings.
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwInheritFacts} from './world-facts.js';
export const NW_ACCESS_TREASURY=Object.freeze({providerAttempts:8,retainedCandidates:8,searchWork:1400000,verificationReserve:600000});
function nwTreasuryFail(message,code='INVALID_INPUT',evidence={}){
 throw new NwDiagnosticError(code,'Native access treasury: '+message,evidence,'access-treasury');
}
export function nwAccessTuning(options={}){
 if(!options||typeof options!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(options)))nwTreasuryFail('invalid tuning');
 const result={...NW_ACCESS_TREASURY};
 for(const k of Reflect.ownKeys(options)){
  const d=Object.getOwnPropertyDescriptor(options,k);
  if(!Object.hasOwn(result,k)||!d?.enumerable||!Object.hasOwn(d,'value'))nwTreasuryFail('invalid tuning field');
  const v=d.value;
  if(!Number.isSafeInteger(v)||v<1||k==='verificationReserve'&&v!==NW_ACCESS_TREASURY.verificationReserve||k!=='verificationReserve'&&v>NW_ACCESS_TREASURY[k])nwTreasuryFail('tuning exceeds qualified bounds');
  result[k]=v;
 }
 return Object.freeze(result);
}
// One non-renewable lease, not a fresh meter. Only use at the outer search
// boundary, not once for each consumer. The parent pays every charge.
export function nwAccessSearchLease(root,tuning=NW_ACCESS_TREASURY){
 const config=nwAccessTuning(tuning),limit=Math.min(config.searchWork,Math.max(0,root.snapshot().remaining-config.verificationReserve));
 let spent=0;
 return nwInheritFacts(root,Object.freeze({
  spend(n=1){
   if(!Number.isSafeInteger(n)||n<1)nwTreasuryFail('invalid work charge','INTERNAL_VERIFICATION_DEFECT');
   if(n>limit-spent)nwTreasuryFail('search work exhausted','RESOURCE_EXHAUSTED',{work:{spent,budget:limit}});
   root.spend(n);spent+=n;
  },
  snapshot(){return {spent,remaining:limit-spent};}
 }));
}

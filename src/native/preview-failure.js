// RS-A: containment at application boundaries, never recovery authority.
// Preserve original error identity for the observer; reporting must not throw.
import { nwGetDiagnostic } from './world-diagnostic.js';
export function nwFailureKind(error){
 const d=nwGetDiagnostic(error);
 return !d||d.code==='INTERNAL_VERIFICATION_DEFECT'?'internal':d.code==='RESOURCE_EXHAUSTED'?'resource':'refusal';
}
export function nwObserveFailure(observer,error,context={}){
 try{observer(error,context);}catch(reportError){
  try{globalThis.console?.error('Mappo failure observer failed',reportError,error);}catch{/* Last-resort reporting cannot change operation outcome. */}
 }
}
export function nwFinishAccepted(result,{present,repair,notify,report}){
 // Only call AFTER the trusted transaction returns an accepted result.
 // One repair attempt, one notification attempt, never a second commit.
 const faults=[];
 const failed=(error,stage)=>faults.push({error,stage});
 try{present(result);}catch(error){
  failed(error,'presentation');
  try{repair(result);}catch(error){failed(error,'presentation-repair');}
 }
 try{notify(result);}catch(error){failed(error,'notification');}
 for(const {error,stage} of faults)nwObserveFailure(report,error,{stage,committed:true,revision:result.revision});
 return result;
}

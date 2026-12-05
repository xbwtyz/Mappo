// RE-8A: diagnostic vocabulary, independent of accepted state and recovery policy.
// Producers supply evidence from their actual checks, never from message parsing.
import { NW_NATIVE_LIMITS, NW_NATIVE_ADDRESS_PATTERN, NW_RESEARCH_EDIT_WORK } from './world-primitives.js';
export const NW_DIAGNOSTIC_VERSION=1;
export const NW_DIAGNOSTIC_LIMITS=Object.freeze({message:1000,records:32});
const nwDiagnosticDefinitions=Object.freeze({
 'INVALID_INPUT':Object.freeze(['invalid-input','user-action',false]),
 'UNSUPPORTED_CAPABILITY':Object.freeze(['unsupported-capability','none',false]),
 'GEOMETRIC_CONFLICT':Object.freeze(['geometry','candidate-recovery',true]),
 'RELATIONSHIP_CONFLICT':Object.freeze(['relationship','candidate-recovery',true]),
 'AUTHORITY_RESTRICTION':Object.freeze(['authority','user-action',true]),
 'RESOURCE_EXHAUSTED':Object.freeze(['resource','none',false]),
 'STALE_REVIEW':Object.freeze(['transaction','user-action',false]),
 'CONSENT_REQUIRED':Object.freeze(['transaction','user-action',false]),
 'INTERNAL_VERIFICATION_DEFECT':Object.freeze(['internal','none',false]),
 'CANDIDATE_UNSUPPORTED':Object.freeze(['unsupported-capability','candidate-recovery',true]),
 'CANDIDATE_UNAVAILABLE':Object.freeze(['candidate','candidate-recovery',true]),
 'MOVE_STATION_CONFLICT':Object.freeze(['relationship','candidate-recovery',true]),
 'MOVE_ALTERNATE_CONFLICT':Object.freeze(['relationship','candidate-recovery',true]),
 'OPTIONAL_RECONSTRUCTION_CAP':Object.freeze(['resource','none',false]),
 'NO_VERIFIED_CANDIDATE':Object.freeze(['candidate','user-action',false])
});
export const NW_DIAGNOSTIC_CODES=Object.freeze(Object.keys(nwDiagnosticDefinitions));
const nwDiagnosticErrors=new WeakSet();
const nwDiagnosticPayloads=new WeakSet();
const nwDiagnosticCauseLists=new WeakMap();
const nwDiagnosticOrigins=new WeakMap();
function nwDiagnosticInvalid(field){throw new TypeError('Invalid native diagnostic '+field);}
function nwDiagnosticRecord(value,required,optional=[]){
 if(!value||typeof value!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(value)))nwDiagnosticInvalid('record');
 const out=Object.create(null);
 for(const key of Reflect.ownKeys(value)){
  const d=Object.getOwnPropertyDescriptor(value,key);
  if(![...required,...optional].includes(key)||!d.enumerable||!Object.hasOwn(d,'value'))nwDiagnosticInvalid('field');
  out[key]=d.value;
 }
 for(const key of required)if(!Object.hasOwn(out,key))nwDiagnosticInvalid('missing field');
 return out;
}
function nwDiagnosticArray(value){
 if(!Array.isArray(value)||Object.getPrototypeOf(value)!==Array.prototype||value.length>NW_DIAGNOSTIC_LIMITS.records||Reflect.ownKeys(value).length!==value.length+1)nwDiagnosticInvalid('array');
 const out=[];
 for(let i=0;i<value.length;i++){
  const d=Object.getOwnPropertyDescriptor(value,String(i));
  if(!d||!d.enumerable||!Object.hasOwn(d,'value'))nwDiagnosticInvalid('array entry');
  out.push(d.value);
 }
 return out;
}
function nwDiagnosticAddress(id){
 const match=typeof id==='string'&&id.length<=51?NW_NATIVE_ADDRESS_PATTERN.exec(id):null;
 if(!match||!Number.isSafeInteger(Number(match[2])))nwDiagnosticInvalid('record ID');
 return id;
}
function nwDiagnosticUnique(values){
 if(new Set(values).size!==values.length)nwDiagnosticInvalid('duplicate record ID');
 return Object.freeze(values);
}
export function nwCreateDiagnostic(code,message,evidence={}){
 if(typeof code!=='string'||!Object.hasOwn(nwDiagnosticDefinitions,code))nwDiagnosticInvalid('code');
 if(typeof message!=='string'||!message.trim()||message.length>NW_DIAGNOSTIC_LIMITS.message)nwDiagnosticInvalid('message');
 const input=nwDiagnosticRecord(evidence,[],['affectedRecordIds','geometryRefs','work']);
 const [category,recoverability]=nwDiagnosticDefinitions[code];
 const affectedRecordIds=nwDiagnosticUnique(Object.hasOwn(input,'affectedRecordIds')?nwDiagnosticArray(input.affectedRecordIds).map(nwDiagnosticAddress):[]);
 const diagnostic={version:NW_DIAGNOSTIC_VERSION,code,category,message,affectedRecordIds,recoverability};
 if(Object.hasOwn(input,'geometryRefs')){
  // Whole-record geometry references only. Actual geometry validation belongs
  // to the producer's independent check; syntax here is not proof of existence.
  const refs=nwDiagnosticArray(input.geometryRefs).map(value=>{
   const ref=nwDiagnosticRecord(value,['recordId','part'],['polygonIndex','ringIndex','index']);
   if(!affectedRecordIds.includes(nwDiagnosticAddress(ref.recordId)))nwDiagnosticInvalid('geometry reference');
   const n=(v,max)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=0&&v<max;
   if(ref.part==='whole'||ref.part==='relationship'){if(Object.keys(ref).length!==2)nwDiagnosticInvalid('geometry reference');}
   else if(['ring','edge','vertex'].includes(ref.part)){
    if(!n(ref.polygonIndex,8)||!n(ref.ringIndex,16)||Object.keys(ref).length!==(ref.part==='ring'?4:5)||ref.part!=='ring'&&!n(ref.index,128))nwDiagnosticInvalid('polygon geometry reference');
   }else if(['path-point','path-segment'].includes(ref.part)){if(Object.keys(ref).length!==3||!n(ref.index,128))nwDiagnosticInvalid('path geometry reference');}
   else nwDiagnosticInvalid('geometry reference');
   return Object.freeze({...ref});
  });
  nwDiagnosticUnique(refs.map(ref=>JSON.stringify(ref)));
  diagnostic.geometryRefs=Object.freeze(refs);
 }
 if(Object.hasOwn(input,'work')){
  const {spent,budget}=nwDiagnosticRecord(input.work,['spent','budget']);
  if(!Number.isSafeInteger(spent)||!Number.isSafeInteger(budget)||Object.is(spent,-0)||Object.is(budget,-0)||spent<0||budget<spent||(budget>NW_NATIVE_LIMITS.work&&!(code==='RESOURCE_EXHAUSTED'&&budget===NW_RESEARCH_EDIT_WORK)))nwDiagnosticInvalid('work');
  diagnostic.work=Object.freeze({spent,budget});
 }
 Object.freeze(diagnostic);nwDiagnosticPayloads.add(diagnostic);return diagnostic;
}
export class NwDiagnosticError extends Error{
 constructor(code,message,evidence={},origin=null){
  const diagnostic=nwCreateDiagnostic(code,message,evidence);
  super(diagnostic.message);
  this.name='NwDiagnosticError';
  Object.defineProperty(this,'diagnostic',{value:diagnostic,enumerable:true});
  nwDiagnosticErrors.add(this);
  if(origin!==null)nwDiagnosticOrigins.set(this,origin);
 }
}
export function nwGetDiagnostic(error){
 return nwDiagnosticErrors.has(error)?error.diagnostic:null;
}
// A plain Error, a spoofed diagnostic, exhaustion or verification defect is
// never an ordinary candidate refusal. This helper grants no retry authority.
export function nwIsCandidateRefusal(error){
 const diagnostic=nwGetDiagnostic(error);
 return diagnostic!==null&&nwDiagnosticDefinitions[diagnostic.code][2];
}

// Internal producer provenance is not part of the public payload. Preserve the
// existing strategy-specific catch boundaries without matching readable prose.
export function nwIsEngineRefusal(error,...origins){
 return nwIsCandidateRefusal(error)&&origins.includes(nwDiagnosticOrigins.get(error));
}
export function nwDiagnosticCodeIs(error,...codes){
 return codes.includes(nwGetDiagnostic(error)?.code);
}

// Used only after proposal validation or for replay of private accepted history.
// Preserve resource faults; do not misreport verifier disagreement as refusal.
export function nwRequireIndependentVerification(check){
 try{return check();}
 catch(error){
  if(nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED','INTERNAL_VERIFICATION_DEFECT'))throw error;
  const message=typeof error?.message==='string'?error.message:'Unexpected verification failure';
  throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT',('Native independent verification: '+message).slice(0,NW_DIAGNOSTIC_LIMITS.message),{},'verification');
 }
}

// Terminal failure retains bounded genuine strategy evidence, never inferred IDs.
// A cause describes one rejected strategy, not a proven global blocker.
export function nwCreateCandidateFailure(message,diagnostics){
 const causes=Object.freeze(diagnostics.filter(d=>nwDiagnosticPayloads.has(d)).slice(0,16));
 const affectedRecordIds=[...new Set(causes.flatMap(d=>d.affectedRecordIds))].slice(0,NW_DIAGNOSTIC_LIMITS.records);
 const error=new NwDiagnosticError('NO_VERIFIED_CANDIDATE',message,{affectedRecordIds},'coordination');
 nwDiagnosticCauseLists.set(error,causes);
 Object.defineProperty(error,'diagnosticCauses',{value:causes,enumerable:true});
 return error;
}
export function nwGetDiagnosticCauses(error){return nwDiagnosticCauseLists.get(error)||Object.freeze([]);}


// A terminal preservation agenda is not an ordinary engine refusal.
// Only a genuine, nonempty aggregate of recoverable non-authority causes
// may be explicitly consumed by an enclosing lifecycle recovery agenda.
export function nwCanRecoverCandidateFailure(error){
 if(!nwDiagnosticCodeIs(error,'NO_VERIFIED_CANDIDATE')||nwDiagnosticOrigins.get(error)!=='coordination'||!nwDiagnosticCauseLists.has(error))return false;
 const causes=nwDiagnosticCauseLists.get(error);
 return causes.length>0&&causes.every(d=>nwDiagnosticDefinitions[d.code][2]&&d.code!=='AUTHORITY_RESTRICTION');
}

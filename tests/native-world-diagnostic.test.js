import {nwCreateCandidateFailure,nwCanRecoverCandidateFailure} from '../src/native/world-diagnostic.js';
import { nwRequireIndependentVerification } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NW_DIAGNOSTIC_VERSION,NW_DIAGNOSTIC_CODES,NW_DIAGNOSTIC_LIMITS,nwCreateDiagnostic,NwDiagnosticError,nwGetDiagnostic,nwIsCandidateRefusal,nwIsEngineRefusal,nwDiagnosticCodeIs } from '../src/native/world-diagnostic.js';
const id='e:'+'a'.repeat(32)+':1',other='e:'+'b'.repeat(32)+':2';
test('diagnostic v1 freezes the explicit vocabulary and derives classification from code',()=>{
 const expected=[
 ['INVALID_INPUT','invalid-input','user-action',false],
 ['UNSUPPORTED_CAPABILITY','unsupported-capability','none',false],
 ['GEOMETRIC_CONFLICT','geometry','candidate-recovery',true],
 ['RELATIONSHIP_CONFLICT','relationship','candidate-recovery',true],
 ['AUTHORITY_RESTRICTION','authority','user-action',true],
 ['RESOURCE_EXHAUSTED','resource','none',false],
 ['STALE_REVIEW','transaction','user-action',false],
 ['CONSENT_REQUIRED','transaction','user-action',false],
 ['INTERNAL_VERIFICATION_DEFECT','internal','none',false],
 ["CANDIDATE_UNSUPPORTED","unsupported-capability","candidate-recovery",true],
 ["CANDIDATE_UNAVAILABLE","candidate","candidate-recovery",true],
 ["MOVE_STATION_CONFLICT","relationship","candidate-recovery",true],
 ["MOVE_ALTERNATE_CONFLICT","relationship","candidate-recovery",true],
 ["OPTIONAL_RECONSTRUCTION_CAP","resource","none",false],
 ["NO_VERIFIED_CANDIDATE","candidate","user-action",false]];
 assert.equal(NW_DIAGNOSTIC_VERSION,1);
 assert.deepEqual(NW_DIAGNOSTIC_CODES,expected.map(row=>row[0]));
 assert(Object.isFrozen(NW_DIAGNOSTIC_CODES));
 for(const [code,category,recoverability,refusal] of expected){
  const error=new NwDiagnosticError(code,'Native test: readable message');
  const d=nwGetDiagnostic(error);
  assert(error instanceof Error);assert.equal(error.message,d.message);
  assert.deepEqual(d,{version:1,code,category,message:error.message,affectedRecordIds:[],recoverability});
  assert(Object.isFrozen(d)&&Object.isFrozen(d.affectedRecordIds));
  assert.equal(nwIsCandidateRefusal(error),refusal);
  assert.deepEqual(JSON.parse(JSON.stringify(d)),d);
 }
});
test('evidence is detached, bounded, frozen, and never inferred from prose',()=>{
 const ids=[id],geometryRefs=[{recordId:id,part:'whole'}],work={spent:12,budget:20};
 const d=nwCreateDiagnostic('GEOMETRIC_CONFLICT','conflict '+other,{affectedRecordIds:ids,geometryRefs,work});
 ids.push(other);geometryRefs[0].recordId=other;work.spent=20;
 assert.deepEqual(d.affectedRecordIds,[id]);assert.deepEqual(d.geometryRefs,[{recordId:id,part:'whole'}]);assert.deepEqual(d.work,{spent:12,budget:20});
 assert(Object.isFrozen(d.geometryRefs)&&Object.isFrozen(d.geometryRefs[0])&&Object.isFrozen(d.work));
 assert.deepEqual(nwCreateDiagnostic('GEOMETRIC_CONFLICT','conflict '+id).affectedRecordIds,[]);
 assert(!Object.hasOwn(nwCreateDiagnostic('RESOURCE_EXHAUSTED','work exhausted'),'work'));
});
test('malformed or unverified-shape evidence is rejected instead of fabricated or coerced',()=>{
 const cases=[
 {affectedRecordIds:[id,id]},{affectedRecordIds:['unknown']},{affectedRecordIds:['e:'+'a'.repeat(32)+':9007199254740992']},
 {affectedRecordIds:Array.from({length:NW_DIAGNOSTIC_LIMITS.records+1},(_,i)=>'e:'+'a'.repeat(32)+':'+(i+1))},
 {affectedRecordIds:Array(1)},{affectedRecordIds:[id],geometryRefs:[{recordId:other,part:'whole'}]},
 {affectedRecordIds:[id],geometryRefs:[{recordId:id,part:'vertex'}]},
 {affectedRecordIds:[id],geometryRefs:[{recordId:id,part:'whole'},{recordId:id,part:'whole'}]},
 {work:{spent:5,budget:4}},{work:{spent:-1,budget:4}},{work:{spent:0,budget:6000001}},
 {work:{spent:0,budget:1,remaining:1}},{category:'geometry'},null];
 for(const evidence of cases)assert.throws(()=>nwCreateDiagnostic('GEOMETRIC_CONFLICT','conflict',evidence),TypeError);
 let read=false;const accessor={get affectedRecordIds(){read=true;return [id];}};
 assert.throws(()=>nwCreateDiagnostic('GEOMETRIC_CONFLICT','conflict',accessor),TypeError);assert.equal(read,false);
 for(const code of ['UNKNOWN','__proto__','constructor'])assert.throws(()=>nwCreateDiagnostic(code,'x'),TypeError);
 for(const message of ['', ' ', 'a'.repeat(1001),42])assert.throws(()=>nwCreateDiagnostic('INVALID_INPUT',message),TypeError);
});
test('untyped, forged, internal and resource failures cannot enter ordinary candidate refusal handling',()=>{
 const real=new NwDiagnosticError('GEOMETRIC_CONFLICT','geometry conflict');
 const forged=Object.assign(new Error(real.message),{diagnostic:real.diagnostic});
 for(const failure of [forged,new Error('Native world geometry: conflict'),Object.create(NwDiagnosticError.prototype),null,undefined,'conflict']){
  assert.equal(nwGetDiagnostic(failure),null);assert.equal(nwIsCandidateRefusal(failure),false);
 }
 assert.throws(()=>{real.diagnostic=forged;},TypeError);
 assert.equal(nwIsCandidateRefusal(real),true);
 assert.equal(nwIsCandidateRefusal(new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','geometry conflict')),false);
 assert.equal(nwIsCandidateRefusal(new NwDiagnosticError('RESOURCE_EXHAUSTED','geometry conflict')),false);
});

test('producer-aware routing distinguishes real refusals, scope and cap exhaustion without prose',()=>{
 const e=new NwDiagnosticError('RELATIONSHIP_CONFLICT','arbitrary text',{},'access');
 assert(nwIsEngineRefusal(e,'access'));assert(!nwIsEngineRefusal(e,'clearance'));
 assert(!nwIsEngineRefusal(new Error('Native access repair: refused'),'access'));
 assert(!nwIsEngineRefusal(new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','refused',{},'access'),'access'));
 assert(nwDiagnosticCodeIs(new NwDiagnosticError('OPTIONAL_RECONSTRUCTION_CAP','anything'),'OPTIONAL_RECONSTRUCTION_CAP'));
 assert(!nwDiagnosticCodeIs(new Error('Native coordination: optional reconstruction cap exhausted'),'OPTIONAL_RECONSTRUCTION_CAP'));
});

test('independent verification preserves resource and internal errors but never converts defects to refusals',()=>{
 const resource=new NwDiagnosticError('RESOURCE_EXHAUSTED','work exhausted',{work:{spent:2,budget:3}});
 const internal=new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','delta differs');
 for(const error of [resource,internal])assert.throws(()=>nwRequireIndependentVerification(()=>{throw error;}),e=>e===error);
 for(const error of [Error('Native world geometry: unexpected'),new NwDiagnosticError('GEOMETRIC_CONFLICT','unexpected geometry',{affectedRecordIds:[id]}),null]){
  assert.throws(()=>nwRequireIndependentVerification(()=>{throw error;}),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT'&&!nwIsCandidateRefusal(e)&&nwGetDiagnostic(e).affectedRecordIds.length===0);
 }
 assert.equal(nwRequireIndependentVerification(()=>42),42);
});


test('precise producer references require bounded typed indices and actual affected IDs',()=>{
 const refs=[{recordId:id,part:'edge',polygonIndex:0,ringIndex:0,index:2},{recordId:id,part:'vertex',polygonIndex:0,ringIndex:0,index:3},{recordId:other,part:'path-segment',index:1}];
 const d=nwCreateDiagnostic('GEOMETRIC_CONFLICT','precise',{affectedRecordIds:[id,other],geometryRefs:refs});
 assert.deepEqual(d.geometryRefs,refs);assert(Object.isFrozen(d.geometryRefs[0]));
 for(const ref of [{...refs[0],index:128},{...refs[0],ringIndex:16},{...refs[0],index:-0},{...refs[2],polygonIndex:0},refs[0]]){
  const geometryRefs=ref===refs[0]?[ref,ref]:[ref];
  assert.throws(()=>nwCreateDiagnostic('GEOMETRIC_CONFLICT','bad',{affectedRecordIds:[id,other],geometryRefs}),TypeError);
 }
});

test('U-07 nested lifecycle accepts only authentic recoverable preservation aggregates',()=>{
 const aggregate=(...codes)=>nwCreateCandidateFailure('preservation failed',codes.map(c=>new NwDiagnosticError(c,'test cause').diagnostic));
 const valid=aggregate('RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE','GEOMETRIC_CONFLICT');
 assert.equal(nwIsCandidateRefusal(valid),false);
 assert.equal(nwCanRecoverCandidateFailure(valid),true);
 for(const e of [aggregate(),aggregate('AUTHORITY_RESTRICTION','RELATIONSHIP_CONFLICT'),aggregate('RESOURCE_EXHAUSTED'),aggregate('INTERNAL_VERIFICATION_DEFECT'),aggregate('INVALID_INPUT'),new NwDiagnosticError('NO_VERIFIED_CANDIDATE','forged aggregate',{},'coordination'),new Error('preservation failed'),Object.assign(new Error('forged'),{diagnostic:valid.diagnostic,diagnosticCauses:valid.diagnosticCauses})]){
  assert.equal(nwCanRecoverCandidateFailure(e),false);
 }
});


test('Treasury diagnostic admits only the fixed research exhaustion allowance above the ordinary ceiling',()=>{
 const work={spent:7999999,budget:8000000};
 assert.deepEqual(nwCreateDiagnostic('RESOURCE_EXHAUSTED','work exhausted',{work}).work,work);
 for(const budget of [6000001,7999999,8000001,12000000])assert.throws(()=>nwCreateDiagnostic('RESOURCE_EXHAUSTED','work exhausted',{work:{spent:0,budget}}),TypeError);
 assert.throws(()=>nwCreateDiagnostic('GEOMETRIC_CONFLICT','conflict',{work}),TypeError);
 assert.throws(()=>nwCreateDiagnostic('RESOURCE_EXHAUSTED','work exhausted',{work:{spent:8000001,budget:8000000}}),TypeError);
});

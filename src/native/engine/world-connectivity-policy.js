// U-02: one transaction-scoped connectivity admission policy. No world
// status persistence, no geometry exception, no permission grant. The
// independently verified engine supplies its exact intended loss set.
import {nwDisconnectedIds} from './world-access-service.js';
import {nwInventoryAffectedAccess} from './world-access-inventory.js';
import {nwParseAddress} from './world-structure.js';
import {NwDiagnosticError} from './world-diagnostic.js';
function nwConnectivityFail(message,code='RELATIONSHIP_CONFLICT',id=null){
 throw new NwDiagnosticError(code,'Native connectivity policy: '+message,id?{affectedRecordIds:[id]}:{},'connectivity-policy');
}
// One operation registry for public admission, editor discovery and
// independently derived dependency scope. Public translate is normalized
// to coordinated-move by the host; the alias is not a public operation.
export const NW_CONNECTIVITY_POLICY=Object.freeze({
 defaultMode:'strict',
 optInField:'allowAccessLoss',
 permissiveOperations:Object.freeze(['translate','group-translate','rotate','scale','frontage','vertex-frontage','road-reshape','vertex-move','vertex-delete','vertex-insert','edge-move']),
 explicitDisconnectOperation:'access-disconnect'
});
export function nwValidatePublicConnectivityRequest(request){
 if(!request||typeof request!=='object')return;
 const field=Object.getOwnPropertyDescriptor(request,NW_CONNECTIVITY_POLICY.optInField);
 if(!field)return;
 if(!field.enumerable||!Object.hasOwn(field,'value')||typeof field.value!=='boolean')
  nwConnectivityFail('invalid allowAccessLoss (access loss permission)','INVALID_INPUT');
 const op=Object.getOwnPropertyDescriptor(request,'operation')?.value;
 if(!NW_CONNECTIVITY_POLICY.permissiveOperations.includes(op))
  nwConnectivityFail('allowAccessLoss unsupported for this operation','UNSUPPORTED_CAPABILITY');
}
function nwConnectivitySame(a,b,m){
 if(a.length!==b.length)return false;
 for(let k=0;k<a.length;k++){m.spend();if(a[k]!==b[k])return false;}
 return true;
}
function nwConnectivityIds(ids,m){
 if(!Array.isArray(ids))nwConnectivityFail('invalid loss declaration','INTERNAL_VERIFICATION_DEFECT');
 const set=new Set();
 for(const id of ids){
  m.spend();nwParseAddress(id);
  if(set.has(id))nwConnectivityFail('duplicate loss declaration','INTERNAL_VERIFICATION_DEFECT',id);
  set.add(id);
 }
 return [...set].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;});
}
export function nwNewConnectivityLossIds(before,after,m){
 const prior=nwDisconnectedIds(before,m),loss=[];
 for(const id of nwDisconnectedIds(after,m)){m.spend();if(!prior.has(id))loss.push(id);}
 return nwConnectivityIds(loss,m);
}
export function nwAssertExactConnectivityLoss(before,after,declared,m){
 const expected=nwConnectivityIds(declared,m),actual=nwNewConnectivityLossIds(before,after,m);
 if(!nwConnectivitySame(expected,actual,m)){
  const expectedSet=new Set(expected),actualSet=new Set(actual);
  let id=null;
  for(const a of actual){m.spend();if(!expectedSet.has(a)){id=a;break;}}
  if(id===null)for(const a of expected){m.spend();if(!actualSet.has(a)){id=a;break;}}
  nwConnectivityFail('unreviewed connectivity loss or missing declared outcome','RELATIONSHIP_CONFLICT',id);
 }
 return actual;
}
// Explicit service disconnect or opt-in transaction. Affected dependent
// scope is independently derived below from original access and final root
// geometry, never inferred from a caller-supplied consumer list.
export function nwNormalizeConnectivityPolicy(intent){
 if(!intent||typeof intent!=='object')nwConnectivityFail('missing normalized transaction intent','INTERNAL_VERIFICATION_DEFECT');
 if(intent.allowAccessLoss!==undefined&&typeof intent.allowAccessLoss!=='boolean')nwConnectivityFail('invalid access loss permission','INVALID_INPUT');
 const explicit=intent.operation===NW_CONNECTIVITY_POLICY.explicitDisconnectOperation,permissive=explicit||intent.allowAccessLoss===true;
 const scope=permissive?(['group-translate','rotate','scale'].includes(intent.operation)?intent.targetIds:['vertex-frontage','vertex-move','vertex-delete','vertex-insert','edge-move'].includes(intent.operation)?[]:[intent.targetId]):[];
 if(!Array.isArray(scope))nwConnectivityFail('invalid connectivity root scope','INTERNAL_VERIFICATION_DEFECT');
 for(const id of scope)nwParseAddress(id);
 return Object.freeze({mode:permissive?'permissive':'strict',scope:Object.freeze([...scope]),explicit});
}
export function nwReviewConnectivity(before,after,intent,declared,effects,m){
 const policy=nwNormalizeConnectivityPolicy(intent),ids=nwConnectivityIds(declared,m),scope=new Set(policy.scope);
 if(policy.explicit&&!nwConnectivitySame(ids,policy.scope,m))nwConnectivityFail('explicit disconnect outcome missing','INTERNAL_VERIFICATION_DEFECT');
 const oldBindings=new Set(),effectCounts=new Map();
 if(ids.length){
  // Derive dependent scope from original paths and actual root geometry,
  // not from a caller-supplied list or the proposed loss declaration.
  if(policy.mode==='permissive'&&!policy.explicit&&(intent.operation==='coordinated-move'||NW_CONNECTIVITY_POLICY.permissiveOperations.includes(intent.operation)))for(const row of nwInventoryAffectedAccess(before,after,m)){m.spend();scope.add(row.targetId);}
  for(const r of before.world.relations){m.spend();if(r.kind==='access-binding')oldBindings.add(r.sourceId);}
  for(const e of effects){m.spend();if(e.kind==='building')effectCounts.set(e.id,(effectCounts.get(e.id)||0)+1);}
 }
 for(const id of ids){
  m.spend();
  if(!scope.has(id))nwConnectivityFail('loss outside transaction authorization','RELATIONSHIP_CONFLICT',id);
  if(!oldBindings.has(id))nwConnectivityFail('only existing connected consumers may lose access','RELATIONSHIP_CONFLICT',id);
  if(effectCounts.get(id)!==1)nwConnectivityFail('loss consumer missing exact affected-record consent','INTERNAL_VERIFICATION_DEFECT',id);
 }
 // Copying an already disconnected source is creation, not loss. Restrict
 // this exception to replication copies, require fresh exact create effects,
 // and leave the independent replication delta proof responsible for mapping
 // each new ID to its precise source, geometry, allocation and relations.
 if(intent.operation==='replicate'&&['copy','copy-mirror-x','copy-mirror-y'].includes(intent.mode)){
  const prior=nwDisconnectedIds(before,m),post=nwDisconnectedIds(after,m);
  let expected=0;for(const id of intent.targetIds){m.spend();if(prior.has(id))expected++;}
  const created=[];
  for(const id of post){m.spend();if(!prior.has(id))created.push(id);}
  if(expected||created.length){
   const old=new Set();for(const e of before.world.entities){m.spend();old.add(e.id);}
   const byId=new Map();for(const e of effects){m.spend();if(!byId.has(e.id))byId.set(e.id,[]);byId.get(e.id).push(e);}
   if(ids.length||created.length!==expected)nwConnectivityFail('unexpected disconnected copy count','RELATIONSHIP_CONFLICT');
   for(const id of created){m.spend();const effect=byId.get(id);if(old.has(id)||effect?.length!==1||effect[0].kind!=='building'||effect[0].action!=='create')nwConnectivityFail('disconnected copy is not a fresh reviewed building','RELATIONSHIP_CONFLICT',id);}
   return Object.freeze({mode:policy.mode,authorizedLossIds:Object.freeze([]),createdDisconnectedIds:Object.freeze(nwConnectivityIds(created,m))});
  }
  return Object.freeze({mode:policy.mode,authorizedLossIds:Object.freeze([])});
 }
 const actual=nwAssertExactConnectivityLoss(before,after,ids,m);
 return Object.freeze({mode:policy.mode,authorizedLossIds:Object.freeze(actual)});
}
export function nwVerifyConnectivityReview(before,after,intent,declared,effects,review,m){
 const actual=nwReviewConnectivity(before,after,intent,declared,effects,m);
 if(!review||review.mode!==actual.mode||!Array.isArray(review.authorizedLossIds)||!nwConnectivitySame(review.authorizedLossIds,actual.authorizedLossIds,m)||!Array.isArray(review.createdDisconnectedIds??[])||!nwConnectivitySame(review.createdDisconnectedIds??[],actual.createdDisconnectedIds??[],m))
  nwConnectivityFail('reviewed connectivity authorization differs','INTERNAL_VERIFICATION_DEFECT');
 return actual;
}

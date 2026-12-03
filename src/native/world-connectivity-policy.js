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
// Current qualified public authorization is limited to an explicit service
// disconnect or opt-in single-root intent. U-03 will establish the verified
// multi-consumer dependency scope; do not infer it from caller-supplied IDs.
export function nwNormalizeConnectivityPolicy(intent){
 if(!intent||typeof intent!=='object')nwConnectivityFail('missing normalized transaction intent','INTERNAL_VERIFICATION_DEFECT');
 if(intent.allowAccessLoss!==undefined&&typeof intent.allowAccessLoss!=='boolean')nwConnectivityFail('invalid access loss permission','INVALID_INPUT');
 const explicit=intent.operation==='access-disconnect',permissive=explicit||intent.allowAccessLoss===true;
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
  if(policy.mode==='permissive'&&!policy.explicit&&['coordinated-move','group-translate','rotate','scale','frontage','vertex-frontage','road-reshape','vertex-move','vertex-delete','vertex-insert','edge-move'].includes(intent.operation))for(const row of nwInventoryAffectedAccess(before,after,m)){m.spend();scope.add(row.targetId);}
  for(const r of before.world.relations){m.spend();if(r.kind==='access-binding')oldBindings.add(r.sourceId);}
  for(const e of effects){m.spend();if(e.kind==='building')effectCounts.set(e.id,(effectCounts.get(e.id)||0)+1);}
 }
 for(const id of ids){
  m.spend();
  if(!scope.has(id))nwConnectivityFail('loss outside transaction authorization','RELATIONSHIP_CONFLICT',id);
  if(!oldBindings.has(id))nwConnectivityFail('only existing connected consumers may lose access','RELATIONSHIP_CONFLICT',id);
  if(effectCounts.get(id)!==1)nwConnectivityFail('loss consumer missing exact affected-record consent','INTERNAL_VERIFICATION_DEFECT',id);
 }
 const actual=nwAssertExactConnectivityLoss(before,after,ids,m);
 return Object.freeze({mode:policy.mode,authorizedLossIds:Object.freeze(actual)});
}
export function nwVerifyConnectivityReview(before,after,intent,declared,effects,review,m){
 const actual=nwReviewConnectivity(before,after,intent,declared,effects,m);
 if(!review||review.mode!==actual.mode||!Array.isArray(review.authorizedLossIds)||!nwConnectivitySame(review.authorizedLossIds,actual.authorizedLossIds,m))
  nwConnectivityFail('reviewed connectivity authorization differs','INTERNAL_VERIFICATION_DEFECT');
 return actual;
}

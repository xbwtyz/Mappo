// Open Kingdom: versioned local integration facade. Explicit reviewed
// commitment only; no host handle, mutable accepted records or code loader.
import { nwNormalizeRoadEdit } from './world-road-edit.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
import { nwSecureNamespace } from './preview-host.js';
const NW_PUBLIC_API_VERSION='0.5.0';
const NW_PUBLIC_KINDS=Object.freeze(['settlement','region','junction','road','parcel','building','accessPath']);
function nwPublicFreeze(value){
 if(value&&typeof value==='object'){for(const v of Object.values(value))nwPublicFreeze(v);Object.freeze(value);}
 return value;
}
function nwPublicCopy(value){return nwPublicFreeze(structuredClone(value));}
function nwPublicFail(message){throw Error('Mappo API: '+message);}
export function nwCreatePublicApi({view,requestReview,isReviewCurrent,requestApply,requestCancel,requestHistory,getHistory,getWork}){
 const listeners=new Set();let active=null,sequence=0,namespace=null;
 function current(){const v=view();if(!v)nwPublicFail('no accepted world');return v;}
 // One retained private review. IDs are opaque correlation handles, not
 // permission to bypass the host. Trusted same-page callers can commit.
 function startReview(intent,extra={}){
  const base=current();
  namespace??=nwSecureNamespace();
  if(sequence>=Number.MAX_SAFE_INTEGER)nwPublicFail('review identity exhausted');
  const reviewId=namespace+':'+(++sequence);
  active=null;
  const review=requestReview(intent);
  if(!isReviewCurrent(review)||current()!==base)nwPublicFail('review no longer current');
  const result=nwPublicCopy({reviewId,baseRevision:review.baseRevision,intent:review.intent,effects:review.effects,...extra,...(review.strategy?{strategy:review.strategy}:{}),...(review.allowClearance!==undefined?{allowClearance:review.allowClearance}:{}),work:review.work,requiresConsent:true});
  active={reviewId,base,review};
  return result;
 }
 function findReview(id){
  if(typeof id!=='string'||!active||active.reviewId!==id)nwPublicFail('stale or unknown review ID');
  if(active.base!==current()||!isReviewCurrent(active.review)){active=null;nwPublicFail('stale or unknown review ID');}
  return active;
 }
 function approvedRecords(ids,effects){
  if(!Array.isArray(ids)||Object.getPrototypeOf(ids)!==Array.prototype||ids.length!==effects.length||Reflect.ownKeys(ids).length!==ids.length+1)nwPublicFail('exact affected-record consent required');
  const out=[];
  for(let k=0;k<effects.length;k++){
   const d=Object.getOwnPropertyDescriptor(ids,String(k));
   if(!d||!d.enumerable||!Object.hasOwn(d,'value')||d.value!==effects[k].id)nwPublicFail('exact affected-record consent required');
   out.push(d.value);
  }
  return out;
 }
 function receipt(result,baseRevision,reason,effects=[]){
  if(result!==current())nwPublicFail('accepted result differs');
  return nwPublicCopy({reason,baseRevision,revision:result.revision,worldId:result.document.project.world.id,effects,history:getHistory(),...(reason==='apply'?{work:getWork()}: {})});
 }
 function publish(reason){
  const v=current(),event=nwPublicCopy({type:'worldChanged',reason,revision:v.revision,worldId:v.document.project.world.id});
  const recipients=[...listeners];
  // Deliver after the synchronous host/UI update, isolate subscriber failures,
  // and honor unsubscribe before delivery. Events are notices, not authority.
  queueMicrotask(()=>{for(const callback of recipients)if(listeners.has(callback)){try{callback(event);}catch(error){globalThis.console?.error('Mappo API subscriber failed',error);}}});
 }
 const api=Object.freeze({
  apiVersion:NW_PUBLIC_API_VERSION,
  schemaVersion:12,
  capabilities:Object.freeze(['world.read','edit.requestReview','edit.roadLifecycle','edit.junctionLifecycle','edit.roadSplit','edit.groupTranslate','edit.applyReviewed','edit.cancelReview','edit.history','events.worldChanged']),
  world:Object.freeze({
   getSnapshot(){const v=current();return nwPublicCopy({revision:v.revision,project:v.document.project});},
   getEntities(kind){if(kind!==undefined&&!NW_PUBLIC_KINDS.includes(kind))nwPublicFail('unknown entity kind');return nwPublicCopy(current().document.project.world.entities.filter(e=>kind===undefined||e.kind===kind));},
   getEntity(id){if(typeof id!=='string')nwPublicFail('entity ID required');return nwPublicCopy(current().document.project.world.entities.find(e=>e.id===id)||null);}
  }),
  edit:Object.freeze({
   preview(q){
    if(q?.operation==='group-translate'){
     if(![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwPublicFail('invalid group request');
     const fields=['operation','targetIds','dx','dy','allowClearance'];
     for(const key of Reflect.ownKeys(q)){
      const d=Object.getOwnPropertyDescriptor(q,key);
      if(!fields.includes(key)||!d.enumerable||!Object.hasOwn(d,'value'))nwPublicFail('unsupported group request field');
     }
     if(Object.hasOwn(q,'allowClearance')&&typeof q.allowClearance!=='boolean')nwPublicFail('invalid allowClearance');
     const intent=nwNormalizeGroupIntent({operation:q.operation,targetIds:q.targetIds,dx:q.dx,dy:q.dy});
     return startReview({...intent,allowClearance:q.allowClearance===true});
    }
    if(q&&['road-create','road-retire','junction-create','junction-retire','road-split'].includes(q.operation)){
     return startReview(nwNormalizeRoadEdit(q));
    }
    if(!q||typeof q!=='object'||q.operation!=='translate'||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>100||Math.abs(q.dy)>100||(!q.dx&&!q.dy))nwPublicFail('unsupported or invalid translation intent');
    for(const k of ['allowClearance','allowReconstruction'])if(q[k]!==undefined&&typeof q[k]!=='boolean')nwPublicFail('invalid '+k);
    if(q.allowReconstruction&&!q.allowClearance)nwPublicFail('reconstruction requires clearance');
    return startReview({targetId:q.targetId,dx:q.dx,dy:q.dy,allowClearance:q.allowClearance===true,allowReconstruction:q.allowReconstruction===true});
   },
   apply(reviewId,approvedIds){
    const p=findReview(reviewId),ids=approvedRecords(approvedIds,p.review.effects);
    active=null;
    return receipt(requestApply(p.review,ids),p.base.revision,'apply',p.review.effects);
   },
   cancel(reviewId){
    const p=findReview(reviewId);active=null;requestCancel(p.review);
    return nwPublicCopy({canceled:true,revision:current().revision});
   },
   history(){return nwPublicCopy(getHistory());},
   undo(){const base=current();active=null;return receipt(requestHistory('undo'),base.revision,'undo');},
   redo(){const base=current();active=null;return receipt(requestHistory('redo'),base.revision,'redo');}
  }),
  events:Object.freeze({
   on(type,callback){
    if(type!=='worldChanged'||typeof callback!=='function')nwPublicFail('unsupported event or listener');
    if(!listeners.has(callback)&&listeners.size>=64)nwPublicFail('listener limit reached');
    listeners.add(callback);return ()=>{listeners.delete(callback);};
   }
  })
 });
 return Object.freeze({api,publish});
}

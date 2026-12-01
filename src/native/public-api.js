// Open Kingdom OK-1: versioned local integration facade, no public Apply,
// host handle, mutable accepted records, loader or arbitrary extension code.
import { nwNormalizeRoadEdit } from './world-road-edit.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
const NW_PUBLIC_API_VERSION='0.4.0';
const NW_PUBLIC_KINDS=Object.freeze(['settlement','region','junction','road','parcel','building','accessPath']);
function nwPublicFreeze(value){
 if(value&&typeof value==='object'){for(const v of Object.values(value))nwPublicFreeze(v);Object.freeze(value);}
 return value;
}
function nwPublicCopy(value){return nwPublicFreeze(structuredClone(value));}
function nwPublicFail(message){throw Error('Mappo API: '+message);}
export function nwCreatePublicApi({view,requestReview}){
 const listeners=new Set();
 function current(){const v=view();if(!v)nwPublicFail('no accepted world');return v;}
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
  capabilities:Object.freeze(['world.read','edit.requestReview','edit.roadLifecycle','edit.junctionLifecycle','edit.roadSplit','edit.groupTranslate','events.worldChanged']),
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
     const review=requestReview({...intent,allowClearance:q.allowClearance===true});
     return nwPublicCopy({baseRevision:review.baseRevision,intent:review.intent,effects:review.effects,strategy:review.strategy,work:review.work,allowClearance:review.allowClearance,requiresConsent:true});
    }
    if(q&&['road-create','road-retire','junction-create','junction-retire','road-split'].includes(q.operation)){
     const review=requestReview(nwNormalizeRoadEdit(q));
     return nwPublicCopy({baseRevision:review.baseRevision,intent:review.intent,effects:review.effects,work:review.work,requiresConsent:true});
    }
    if(!q||typeof q!=='object'||q.operation!=='translate'||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>100||Math.abs(q.dy)>100||(!q.dx&&!q.dy))nwPublicFail('unsupported or invalid translation intent');
    for(const k of ['allowClearance','allowReconstruction'])if(q[k]!==undefined&&typeof q[k]!=='boolean')nwPublicFail('invalid '+k);
    if(q.allowReconstruction&&!q.allowClearance)nwPublicFail('reconstruction requires clearance');
    const review=requestReview({targetId:q.targetId,dx:q.dx,dy:q.dy,allowClearance:q.allowClearance===true,allowReconstruction:q.allowReconstruction===true});
    return nwPublicCopy({baseRevision:review.baseRevision,intent:review.intent,effects:review.effects,strategy:review.strategy,work:review.work,requiresConsent:true});
   }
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

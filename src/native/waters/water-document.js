// RW-01 format-2 admission foundation. A successful result is detached data,
// never a host adoption receipt or permission to change an accepted city.
import {NW_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter} from '../engine/world-structure.js';
import {nwEncodeNativeDocument,nwDecodeNativeDocument} from '../engine/world-archive.js';
import {NwDiagnosticError} from '../engine/world-diagnostic.js';
import {nwOwnPortableData,nwReadPortableData,nwWritePortableData} from './portable-data.js';
import {nwCreateGeometryIndexContext,nwOpenGeometryReview,nwResetGeometryIndexContext} from '../engine/world-geometry.js';
import {nwWithResearchRelationshipGrid} from '../engine/world-relationships.js';
import {nwValidateWaterPhysical} from './water-laws.js';
export const NW_WATERS_DOMAIN='mappo.waters/1';
const newKind=e=>e.kind==='waterBody'||e.kind==='bridgeSpan';
function bad(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Royal Waters: '+message,{},'waters');}
function keys(v,want,m){m.spend(1+want.length);if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).sort().join('|')!==[...want].sort().join('|'))bad('record keys: '+want.join(','));}
function array(v,max,min,m){m.spend();if(!Array.isArray(v)||v.length<min||v.length>max)bad('array inventory');return v;}
function number(v,min,max){if(typeof v!=='number'||!Number.isFinite(v)||Object.is(v,-0)||v<min||v>max)bad('number range');}
function text(v){if(typeof v!=='string'||!v.trim()||v.length>256)bad('name');}
const placeholder={kind:'area',z:0,polygons:[{outer:[{x:0,y:0},{x:1,y:0},{x:0,y:1}],holes:[]}]};
function baseAdmission(m,run){const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);try{return nwWithResearchRelationshipGrid(m,run);}finally{scope.close();nwResetGeometryIndexContext(token);}}
function validateOwned(document,m){
 keys(document,['format','formatVersion','documentId','appVersion','createdAt','savedAt','project','requiredDomains',...(Object.hasOwn(document,'workspace')?['workspace']:[])],m);
 if(document.format!=='mappo-project'||document.formatVersion!==2)bad('unsupported portable format','UNSUPPORTED_CAPABILITY');
 const domains=array(document.requiredDomains,NW_LIMITS.entities,1,m);if(domains.length!==1||domains[0]!==NW_WATERS_DOMAIN)bad('unsupported required domain','UNSUPPORTED_CAPABILITY');
 keys(document.project,['schemaVersion','world'],m);const w=document.project.world;
 if(!w||typeof w!=='object')bad('world');array(w.entities,NW_LIMITS.entities,0,m);array(w.relations,NW_LIMITS.relations,0,m);
 const waterIds=new Set(),projection=[];
 for(const e of w.entities){
  m.spend();if(!e||typeof e!=='object')bad('entity');
  if(!newKind(e)){projection.push(e);continue;}
  keys(e,['id','kind','origin','geometry','payload'],m);waterIds.add(e.id);
  if(e.kind==='waterBody'){
   keys(e.payload,['waterKind','name'],m);if(!['river','lake','ocean'].includes(e.payload.waterKind))bad('water kind');text(e.payload.name);
   // Existing structure and geometry validate the unchanged area below.
   projection.push({...e,kind:'region',payload:{role:'conceptual'}});
  }else{
   keys(e.geometry,['kind','intervals'],m);if(e.geometry.kind!=='carrierIntervals')bad('bridge geometry');keys(e.payload,['name','deckWidth'],m);text(e.payload.name);number(e.payload.deckWidth,.01,NW_LIMITS.coordinate);
   for(const i of array(e.geometry.intervals,NW_LIMITS.path,1,m)){keys(i,['carrierId','fromDistance','toDistance'],m);if(typeof i.carrierId!=='string')bad('carrier identity');number(i.fromDistance,0,2*NW_LIMITS.coordinate*NW_LIMITS.path);number(i.toDistance,0,2*NW_LIMITS.coordinate*NW_LIMITS.path);if(i.fromDistance===i.toDistance)bad('empty bridge interval');}
   projection.push({...e,kind:'region',geometry:placeholder,payload:{role:'conceptual'}});
  }
 }
 // No projected region may accidentally confer ownership/connectivity on a
 // water/bridge record. Typed administrative relations require RW-02 policy.
 for(const r of w.relations){m.spend();if(r&& (waterIds.has(r.sourceId)||waterIds.has(r.targetId)))bad('water/bridge relation support not active','UNSUPPORTED_CAPABILITY');}
 const {requiredDomains,...base}=document;
 const projected={...base,formatVersion:1,project:{...document.project,world:{...w,entities:projection}}};
 // The existing strict envelope, allocator, policies, entity/geometry and
 // relationship law validates every original record and global inventory.
 // This projection is local validation input only and is NEVER returned.
 baseAdmission(m,()=>nwEncodeNativeDocument(projected,m));
 return nwValidateWaterPhysical(document.project,m);
}
export function nwValidateWatersDocument(document,m=nwCreateStructureMeter()){
 if(!nwIsNativeWorkMeter(m))bad('native meter required');const owned=nwOwnPortableData(document,m),evidence=validateOwned(owned,m);
 return {document:owned,evidence:Object.freeze({...evidence,formatVersion:2,requiredDomains:Object.freeze([NW_WATERS_DOMAIN]),work:m.snapshot()})};
}
export function nwEncodeWatersDocument(document,m=nwCreateStructureMeter()){
 const validated=nwValidateWatersDocument(document,m);return nwWritePortableData(validated.document,m);
}
export function nwDecodeWatersDocument(bytes,m=nwCreateStructureMeter()){
 const document=nwReadPortableData(bytes,m);
 if(document?.formatVersion===1){const result=baseAdmission(m,()=>nwDecodeNativeDocument(bytes,m));return {...result,evidence:Object.freeze({...result.evidence,validationOnly:true,work:m.snapshot()})};}
 const evidence=validateOwned(document,m);return {document,evidence:Object.freeze({...evidence,formatVersion:2,requiredDomains:Object.freeze([NW_WATERS_DOMAIN]),work:m.snapshot()})};
}

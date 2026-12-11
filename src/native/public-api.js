import {NW_THEME_UPDATE_CONTRACT,nwValidateThemeUpdate,nwThemeUpdateRows,nwThemeUpdateDefaultSelection} from './engine/world-theme-updates.js';
import {NW_SCATTER_PRESET_CONTRACT,nwReadScatterPreset,nwScatterPresetEligible} from './engine/world-scatter-preset.js';
import {NW_THEME_CONTRACT,nwValidateTheme,nwThemeRows,nwThemeDefaultSelection} from './engine/world-theme.js';
import {NW_ARTWORK_UPDATE_CONTRACT,nwArtworkUpdateRows,nwPinArtworkChanges} from './engine/world-artwork-updates.js';
import {NW_PRESET_UPDATE_CONTRACT,nwPresetUpdateRows,nwPresetCombinedSummary} from './engine/world-preset-updates.js';
import {NW_MATCHING_CONTRACT,nwValidateMatching,nwMatchingContext,nwMatchingResolveEntity,nwEmptyMatching} from './engine/world-matching.js';
import {NW_ARTWORK_CONTRACT,nwValidateArtwork,nwEmptyArtwork} from './engine/world-artwork.js';
import {NW_CANVAS_CONTRACT,nwValidateCanvas} from './engine/world-canvas.js';
import {NW_SCATTER_CONTRACT,nwEvaluateScatter} from './engine/world-scatter.js';
import {nwCreatePaletteReadMeter,NW_PALETTE_CONTRACT,nwResolvePaletteStyle,nwResolvePaletteJunction} from './engine/world-palette.js';
import {nwDecodePalettePackText,nwDecodePaletteStateText,nwPaletteParseText} from './engine/world-archive.js';
import {nwExportAssetPack} from './engine/world-archive.js';
import {NW_ACCESS_SERVICE_OPERATIONS,nwNormalizeAccessService} from './world-access-service.js';
import {NW_CONNECTIVITY_POLICY,nwValidatePublicConnectivityRequest} from './world-connectivity-policy.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import {nwNormalizeReplication} from './world-replication.js';
import {nwNormalizeFormation} from './world-formation.js';
import { nwCreateDiagnosticJournal } from './preview-intelligence.js';
import { nwFailureKind,nwObserveFailure } from './preview-failure.js';
import { NW_VERTEX_OPERATIONS,nwVertexOperation } from './world-vertex-edit.js';
import { nwNormalizeFrontage } from './world-frontage.js';
import { nwNormalizeScaleIntent } from './world-scale.js';
import { nwCreateStructureMeter } from './world-structure.js';
import { nwNormalizeRotationIntent } from './world-rotation.js';
import { NwDiagnosticError, nwGetDiagnostic, nwGetDiagnosticCauses, NW_DIAGNOSTIC_VERSION, NW_DIAGNOSTIC_CODES } from './world-diagnostic.js';
// Open Kingdom: versioned local integration facade. Explicit reviewed
// commitment only; no host handle, mutable accepted records or code loader.
import { nwNormalizeRoadEdit } from './world-road-edit.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
import { nwSecureNamespace } from './preview-host.js';
import {nwNormalizeLandIntent} from './engine/world-land.js';
import {nwNormalizePolicy,nwAuthorityAudit} from './world-authority.js';
import {nwNormalizeClearance} from './world-clearance.js';
import {NW_ARCHIVE_LIMITS} from './world-archive.js';
import {nwLandCensus} from './world-geometry.js';
import {NW_PUBLIC_API_VERSION,NW_SCHEMA_VERSION} from './version.js';
import {nwIsBridgeIntent,nwNormalizeBridgeIntent} from './world-water.js';
const NW_PUBLIC_KINDS=Object.freeze(['settlement','region','junction','road','parcel','building','accessPath','waterBody','bridgeSpan','assetDefinition','imageResource']);
function nwPublicFreeze(value){
 if(value&&typeof value==='object'){for(const v of Object.values(value))nwPublicFreeze(v);Object.freeze(value);}
 return value;
}
function nwPublicCopy(value){return nwPublicFreeze(structuredClone(value));}
function nwPublicFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Mappo API: '+message);}
function nwPublicExactFields(q,fields){
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==fields.length)nwPublicFail('invalid request fields');
 const out={};for(const key of fields){const d=Object.getOwnPropertyDescriptor(q,key);if(!d?.enumerable||!Object.hasOwn(d,'value'))nwPublicFail('invalid request field '+key);out[key]=d.value;}return out;
}
function nwPublicLawRequest(q,impact=false){
 const op=Object.getOwnPropertyDescriptor(q??{},'operation')?.value;
 let fields;
 if(op==='admin-attach')fields=['operation','sourceId','targetId','relationKind'];
 else if(op==='admin-detach')fields=['operation','relationId'];
 else if(op==='admin-reassign')fields=['operation','relationId','targetId'];
 else if(!impact&&op==='land-split')fields=['operation','targetId','axis','cut','policyLineage'];
 else if(!impact&&op==='land-merge')fields=['operation','targetId','otherId','policyLineage'];
 else if(!impact&&op==='container-retire')fields=['operation','targetId','policyLineage'];
 else if(!impact&&op==='policy')fields=['operation','kind','targetId','mode'];
 else nwPublicFail('unsupported Royal Law request');
 if(op.startsWith('admin-')&&!impact)fields.push('preserveAuthority');
 const out=nwPublicExactFields(q,fields);if(op==='land-split')out.operation='split';return out;
}
function nwPublicWaterContainer(q){
 if(q.containerKind!=='waterBody')return nwNormalizeLandIntent(q);
 if(!['river','lake','ocean'].includes(q.waterKind)||typeof q.name!=='string'||!q.name.trim()||q.name.length>256)nwPublicFail('water type and name required');
 const {waterKind,name,...shape}=q,normalized=nwNormalizeLandIntent({...shape,containerKind:'region'});
 return Object.freeze({...normalized,containerKind:'waterBody',waterKind,name});
}
function nwPublicLandPolicyIntent(q){
 const op=q.operation;
 if(op==='building-create')return nwNormalizeLandIntent(nwPublicExactFields(q,['operation','minX','minY','maxX','maxY','height',...(Object.hasOwn(q,'frontage')?['frontage']:[]),...(Object.hasOwn(q,'angleDegrees')?['angleDegrees']:[])]));
 if(['admin-attach','admin-detach','admin-reassign','land-merge','land-shared-edge'].includes(op))return nwNormalizeLandIntent(q);
 if(['land-create-polygon','land-reshape-polygon','container-create-polygon','container-reshape-polygon'].includes(op)){
  const create=op.includes('-create-'),container=op.startsWith('container-');
  const fields=['operation',...(create?(container?['containerKind']:[]):['targetId']),...(create&&container&&Object.getOwnPropertyDescriptor(q,'containerKind')?.value==='waterBody'?['waterKind','name']:[]),'polygons'];
  return nwPublicWaterContainer({...nwPublicExactFields(q,fields),operation:container?op.slice(0,-8):op.slice(5,-8)});
 }
 if(['container-create','container-reshape','container-retire'].includes(op)){
  const fields=['operation',...(op==='container-create'?['containerKind']:['targetId']),...(op==='container-create'&&Object.getOwnPropertyDescriptor(q,'containerKind')?.value==='waterBody'?['waterKind','name']:[]),...(op==='container-retire'?[]:['minX','minY','maxX','maxY'])];
  return nwPublicWaterContainer(nwPublicExactFields(q,fields));
 }
 if(op==='land-create'||op==='land-reshape'||op==='land-split'){
  const operation=op.slice(5),fields=operation==='split'?['operation','targetId','axis','cut']:['operation',...(operation==='reshape'?['targetId']:[]),'minX','minY','maxX','maxY'];
  return nwNormalizeLandIntent({...nwPublicExactFields(q,fields),operation});
 }
 if(op==='retire')return nwNormalizeClearance(nwPublicExactFields(q,['operation','targetId']));
 if(op==='group-retire')return nwNormalizeClearance(nwPublicExactFields(q,['operation','targetIds']));
 if(op==='policy'){
  const kind=Object.getOwnPropertyDescriptor(q,'kind')?.value;
  const fields=kind==='rule'?['operation','kind','targetId','actor','action','decision']:['operation','kind','targetId','aspect','enabled'];
  return nwNormalizePolicy(nwPublicExactFields(q,fields));
 }
 return null;
}
export function nwCreatePublicApi({view,requestReview,isReviewCurrent,requestApply,requestCancel,requestHistory,getHistory,getWork,requestGenerate,requestOpen,requestSave,requestAuthorityAudit=null,requestAdministrativeImpact=null,normalizeLawIntent=null,onError=()=>{},onFault=()=>{}}){
 const listeners=new Set(),journal=nwCreateDiagnosticJournal();let active=null,sequence=0,namespace=null,lastAttempt=null,generation=null,lastFault=null;
 function current(){const v=view();if(!v)nwPublicFail('no accepted world','INVALID_INPUT');return v;}
 function vertexReference(v=current()){return Object.freeze({session:v.session,revision:v.revision});}
 function requireReference(ref){
  if(!ref||typeof ref!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(ref))||Reflect.ownKeys(ref).length!==2)nwPublicFail('indexed edit requires session and revision reference');
  const s=Object.getOwnPropertyDescriptor(ref,'session'),r=Object.getOwnPropertyDescriptor(ref,'revision');
  if(!s?.enumerable||!r?.enumerable||!Object.hasOwn(s,'value')||!Object.hasOwn(r,'value')||typeof s.value!=='string'||!Number.isSafeInteger(r.value))nwPublicFail('invalid indexed edit reference');
  const v=current();if(s.value!==v.session||r.value!==v.revision)nwPublicFail('indexed geometry reference is stale; read current geometry','STALE_REVIEW');
 }
 function recordObservation(stage,error,extra={}){
  try{const v=view();journal.record({stage,error,revision:v?.revision,session:v?.session,...extra});}catch{/* Observation cannot affect accepted state. */}
 }
 function reportFault(error,context={}){
  const diagnostic=nwGetDiagnostic(error),v=view(),message=typeof error?.message==='string'?error.message.slice(0,1000):'Unexpected operation failure';
  lastFault=nwPublicCopy({stage:context.stage||'runtime',committed:context.committed===true,revision:context.revision??v?.revision??null,kind:nwFailureKind(error),message,...(diagnostic?{diagnostic}:{})});
  recordObservation(lastFault.stage,error,{revision:lastFault.revision,committed:lastFault.committed});
  nwObserveFailure(onFault,error,lastFault);
 }
 // One retained private review. IDs are opaque correlation handles, not
 // permission to bypass the host. Trusted same-page callers can commit.
 function generationInput(q,reset=false){
  if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwPublicFail('invalid generation request');
  const keys=reset?['replace']:['preset','seed','name','replace'];if(!reset&&Object.hasOwn(q,'mode'))keys.push('mode');
  if(Reflect.ownKeys(q).length!==keys.length)nwPublicFail('invalid generation fields');
  for(const k of keys){const d=Object.getOwnPropertyDescriptor(q,k);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))nwPublicFail('invalid generation field '+k);}
  if(q.replace!==true)nwPublicFail('explicit world replacement required','CONSENT_REQUIRED');
  if(reset){if(!generation)nwPublicFail('no API generation to reset','INVALID_INPUT');return generation;}
  if(!['small','medium','large'].includes(q.preset)||!Number.isSafeInteger(q.seed)||q.seed<0||q.seed>0xffffffff||Object.is(q.seed,-0)||typeof q.name!=='string'||!q.name.trim()||q.name.length>256)nwPublicFail('invalid generation input');
  if(Object.hasOwn(q,'mode')&&!['city','roads-only'].includes(q.mode))nwPublicFail('unsupported generation mode','UNSUPPORTED_CAPABILITY');
  return {preset:q.preset,seed:q.seed,name:q.name,...(Object.hasOwn(q,'mode')?{mode:q.mode}:{})};
 }
 function generatePublic(q,reset=false){
  const spec=generationInput(q,reset),base=view(),result=requestGenerate(spec);
  active=null;lastAttempt=null;generation=Object.freeze({...spec});
  return receipt(result,base?.revision??0,'generate');
 }
 // Capture only the new host meter record; never attribute a stale meter
 // to a refusal that occurred before the host received the request.
 function attemptRecord(stage,baseRevision,before,success,error=null,operation=null){
  const after=getWork(),field=stage==='review'?'review':'apply';
  const diagnostic=nwGetDiagnostic(error),diagnosticCauses=nwGetDiagnosticCauses(error);
  recordObservation(stage,error,{operation,revision:baseRevision,success,committed:stage==='apply'&&success,work:after[field]!==before[field]?after[field]:null});
  lastAttempt=nwPublicCopy({stage,baseRevision,success,work:after[field]!==before[field]?after[field]:null,...(error?{message:String(error.message||error).slice(0,1000)}:{}),...(diagnostic?{diagnostic}:{}),...(diagnosticCauses.length?{diagnosticCauses}:{})});
 }
 function startReview(intent,extra={}){
  const base=current();
  namespace??=nwSecureNamespace();
  if(sequence>=Number.MAX_SAFE_INTEGER)nwPublicFail('review identity exhausted','RESOURCE_EXHAUSTED');
  const reviewId=namespace+':'+(++sequence);
  active=null;
  const before=getWork();let review;
  try{review=requestReview(intent);if(!isReviewCurrent(review)||current()!==base)nwPublicFail('review no longer current','STALE_REVIEW');}
  catch(error){attemptRecord('review',base.revision,before,false,error,nwVertexOperation(intent));throw error;}
  attemptRecord('review',base.revision,before,true,null,nwVertexOperation(intent));
  const result=nwPublicCopy({reviewId,baseRevision:review.baseRevision,intent:review.intent,effects:review.effects,...(review.themeImpact?{themeImpact:review.themeImpact}:{}),...(review.themeUpdateImpact?{themeUpdateImpact:review.themeUpdateImpact}:{}),...(review.artworkUpdateImpact?{artworkUpdateImpact:review.artworkUpdateImpact}:{}),...(review.presetImpact?{presetImpact:review.presetImpact}:{}),...(review.matchingImpact?{matchingImpact:review.matchingImpact}:{}),...(review.artworkImpact?{artworkImpact:review.artworkImpact}:{}),...(review.scatter?{scatter:review.scatter}:{}),...(review.appearance?{appearance:review.appearance}:{}),...(review.appearanceImpact?{appearanceImpact:review.appearanceImpact}:{}),...((review.connectivity?.mode==='permissive'||review.connectivity?.createdDisconnectedIds?.length)?{connectivity:review.connectivity}:{}),...(review.policyTransfers?{policyTransfers:review.policyTransfers}:{}),...(review.authorityImpact?{authorityImpact:review.authorityImpact}:{}),...extra,...(review.strategy?{strategy:review.strategy}:{}),...(review.allowClearance!==undefined?{allowClearance:review.allowClearance,directOnly:review.directOnly}:{}),...(review.attempts?{attempts:review.attempts}:{}),...(review.vertexPlan?{vertexPlan:review.vertexPlan}:{}),work:review.work,requiresConsent:true});
  active={reviewId,base,review};
  return result;
 }
 function findReview(id){
  if(typeof id!=='string'||!active||active.reviewId!==id)nwPublicFail('stale or unknown review ID','STALE_REVIEW');
  if(active.base!==current()||!isReviewCurrent(active.review)){active=null;nwPublicFail('stale or unknown review ID','STALE_REVIEW');}
  return active;
 }
 function approvedRecords(ids,effects){
  if(!Array.isArray(ids)||Object.getPrototypeOf(ids)!==Array.prototype||ids.length!==effects.length||Reflect.ownKeys(ids).length!==ids.length+1)nwPublicFail('exact affected-record consent required','CONSENT_REQUIRED');
  const out=[];
  for(let k=0;k<effects.length;k++){
   const d=Object.getOwnPropertyDescriptor(ids,String(k));
   if(!d||!d.enumerable||!Object.hasOwn(d,'value')||d.value!==effects[k].id)nwPublicFail('exact affected-record consent required','CONSENT_REQUIRED');
   out.push(d.value);
  }
  return out;
 }
 function receipt(result,baseRevision,reason,effects=[]){
  if(result!==current())nwPublicFail('accepted result differs','INTERNAL_VERIFICATION_DEFECT');
  return nwPublicCopy({reason,baseRevision,revision:result.revision,worldId:result.document.project.world.id,effects,history:getHistory(),...(reason==='apply'?{work:getWork()}: {}),...(lastFault?.committed&&lastFault.revision===result.revision&&['presentation','presentation-repair','notification'].includes(lastFault.stage)?{presentationFault:lastFault}:{})});
 }
 function publish(reason){
  const v=current();recordObservation(reason,null,{operation:reason,success:true,committed:true});const event=nwPublicCopy({type:'worldChanged',reason,revision:v.revision,worldId:v.document.project.world.id});
  const recipients=[...listeners];
  // Deliver after the synchronous host/UI update, isolate subscriber failures,
  // and honor unsubscribe before delivery. Events are notices, not authority.
  queueMicrotask(()=>{for(const callback of recipients)if(listeners.has(callback)){
   const failed=error=>reportFault(error,{stage:'subscriber',committed:true,revision:event.revision});
   try{const result=callback(event);if(result&&typeof result.then==='function')Promise.resolve(result).catch(failed);}catch(error){failed(error);}
  }});
 }
 // Reporting is observational: never replace the original error or dispatch
 // another edit, including malformed consent or stale review rejection.
 function guard(methods){
  return Object.freeze(Object.fromEntries(Object.entries(methods).map(([key,fn])=>[key,function(...args){
   try{return fn(...args);}catch(error){nwObserveFailure(onError,error,{stage:'api',committed:false});throw error;}
  }])));
 }
 const api=Object.freeze({
  apiVersion:NW_PUBLIC_API_VERSION,
  schemaVersion:NW_SCHEMA_VERSION,
  diagnosticVersion:NW_DIAGNOSTIC_VERSION,
  diagnosticCodes:NW_DIAGNOSTIC_CODES,
  capabilities:Object.freeze(['world.themeUpdateContract','world.themeUpdateInspection','edit.themeUpdate','world.scatterPresetContract','world.scatterPresetInspection','world.themeContract','world.themeInspection','edit.themeImport','world.artworkUpdateContract','world.artworkUpdateInspection','edit.artworkUpdate','edit.artworkTracking','world.canvasPresetUpdateContract','world.canvasPresetUpdateInspection','edit.canvasPresetUpdate','edit.canvasPresetTracking','world.artworkMatchingContract','world.artworkMatchingInspection','world.artworkMatchExplanation','edit.artworkMatching','world.artworkCatalogueContract','world.artworkCatalogueInspection','edit.artworkCatalogue','world.canvasAppearanceContract','world.canvasAppearanceInspection','edit.canvasAppearance','world.read','world.scatterContract','world.scatterInspection','edit.scatter','edit.scatterConversion','world.paletteContracts','world.paletteInspection','world.paletteResolution','edit.buildingImagery','world.portableImagery','edit.imageAlignment','edit.illustratedStamps','world.sharedImagery','edit.imageResourceRetire','world.illustratedAssetExport','edit.illustratedAssetImport','world.assetDefinitions','world.assetExport','world.functionalAssetExport','edit.assetImport','edit.functionalAssetImport','edit.assetCapture','edit.functionalAssetCapture','edit.assetFunctionalize','edit.functionalAssetInstantiate','edit.assetInstantiate','edit.assetScale','edit.assetFrontage','edit.assetDetach','edit.assetRetireDefinition','edit.assetRemovePreserve','edit.assetRename','edit.buildingHeight','world.landCensus','world.authorityAudit','world.administrativeImpact','edit.law','edit.recoveryPresets','world.generate','world.reset','world.archiveExport','world.archiveImport','world.archiveWorkspace','world.initialGenerate','edit.land','edit.waterMove','edit.bridges','edit.atomicCrossings','edit.automaticBridges','edit.bridgeAppearance','edit.buildingCreate','edit.containers','edit.landPolygons','edit.administration','edit.landConsolidation','edit.retire','edit.policy','edit.translationModes','edit.requestReview','edit.roadLifecycle','edit.junctionLifecycle','edit.roadDraw','edit.roadSplit','edit.roadCrossroads','edit.dynamicCrossroads','edit.roadMerge','edit.junctionWeld','edit.roadReshape','edit.roadWidth','edit.groupTranslate','edit.formation','edit.replication','edit.groupDirectOnly','edit.attemptEvidence','edit.structuredDiagnostics','edit.rotate','edit.rotationClearance','edit.scale','edit.nonuniformScale','edit.localAxisScale','edit.resize','edit.groupScale','edit.spacingScale','edit.customPivot','edit.frontage','edit.accessService','edit.connectivityPolicy','edit.vertices','edit.vertexTopology','edit.vertexFrontage','edit.pathPoints','edit.revisionBoundReferences','edit.presentationFaults','edit.diagnosticJournal','edit.preciseDiagnosticRefs','edit.applyReviewed','edit.cancelReview','edit.history','events.worldChanged']),
  world:guard({
   getScatterPresetContract(){return nwPublicCopy(NW_SCATTER_PRESET_CONTRACT);},
   inspectScatterPreset(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),preset=nwReadScatterPreset(text,m);return nwPublicCopy({kind:'scatter-preset-inspection',inspectionOnly:true,physical:false,revision:v.revision,preset,eligibleDefinitions:nwScatterPresetEligible(v.document,m),fileBytes:new TextEncoder().encode(text).length,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getThemeUpdateContract(){return nwPublicCopy(NW_THEME_UPDATE_CONTRACT);},
   inspectThemeUpdate(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),checked=nwValidateThemeUpdate(nwPaletteParseText(text,m),m),rows=nwThemeUpdateRows(v.document,checked.bundle,m);return nwPublicCopy({kind:'theme-update-inspection',inspectionOnly:true,physical:false,revision:v.revision,...checked,rows,selection:nwThemeUpdateDefaultSelection(checked.bundle),work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getThemeContract(){return nwPublicCopy(NW_THEME_CONTRACT);},
   inspectTheme(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),checked=nwValidateTheme(nwPaletteParseText(text,m),m),rows=nwThemeRows(checked.theme,v.document,m);return nwPublicCopy({kind:'theme-inspection',inspectionOnly:true,physical:false,revision:v.revision,...checked,rows,selection:nwThemeDefaultSelection(rows),...(checked.theme.formatVersion===2?{eligibleDefinitions:nwScatterPresetEligible(v.document,m)}:{}),work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getArtworkUpdateContract(){return nwPublicCopy(NW_ARTWORK_UPDATE_CONTRACT);},
   inspectArtworkUpdate(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),r=nwArtworkUpdateRows(v.document,nwPaletteParseText(text,m),v.document.artworkUpdates?'update':'install',m);return nwPublicCopy({kind:'artwork-update-inspection',inspectionOnly:true,physical:false,revision:v.revision,pack:r.pack,action:r.prior?'update':'install',rows:r.rows,summary:nwPresetCombinedSummary(v.document,m,v.document.matching?null:nwValidateArtwork(v.document.artwork??nwEmptyArtwork(),v.document.project,m,v.document.palette??null,v.document.scatter??null,v.document.canvas??null).summary),work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getCanvasPresetUpdateContract(){return nwPublicCopy(NW_PRESET_UPDATE_CONTRACT);},
   inspectCanvasPresetUpdate(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),r=nwPresetUpdateRows(v.document,nwPaletteParseText(text,m),v.document.presetUpdates?'update':'install',m);return nwPublicCopy({kind:'canvas-preset-update-inspection',inspectionOnly:true,physical:false,revision:v.revision,preset:r.preset,action:r.prior?'update':'install',rows:r.rows,summary:nwPresetCombinedSummary(v.document,m),work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getArtworkMatchingContract(){return nwPublicCopy(NW_MATCHING_CONTRACT);},
   inspectArtworkMatching(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),r=nwValidateMatching(nwPaletteParseText(text,m),v.document.project,m,v.document.artwork??null,v.document.palette??null,v.document.scatter??null,v.document.canvas??null);if(v.document.presetUpdates||v.document.artworkUpdates)r.summary=nwPresetCombinedSummary({...v.document,matching:r.state},m,r.summary);return nwPublicCopy({kind:'artwork-matching-inspection',inspectionOnly:true,physical:false,revision:v.revision,summary:r.summary,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   explainArtworkMatch(q){const {targetId}=nwPublicExactFields(q,['targetId']),v=current(),m=nwCreatePaletteReadMeter();if(typeof targetId!=='string')nwPublicFail('Real building required');const e=v.document.project.world.entities.find(e=>{m.spend();return e.id===targetId;});if(e?.kind!=='building')nwPublicFail('Real building required');const r=nwMatchingResolveEntity(nwMatchingContext(v.document.matching??nwEmptyMatching(),v.document.project,v.document.artwork,m),e,m);return nwPublicCopy({kind:'artwork-match-explanation',inspectionOnly:true,physical:false,revision:v.revision,...r,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getArtworkCatalogueContract(){return nwPublicCopy(NW_ARTWORK_CONTRACT);},
   inspectArtworkCatalogue(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),r=nwValidateArtwork(nwPaletteParseText(text,m),v.document.project,m,v.document.palette??null,v.document.scatter??null,v.document.canvas??null);if(v.document.matching)r.summary.combinedRecords=nwValidateMatching(v.document.matching,v.document.project,m,r.summary.empty?null:r.state,v.document.palette??null,v.document.scatter??null,v.document.canvas??null).summary.combinedRecords;if(v.document.presetUpdates||v.document.artworkUpdates)r.summary=nwPresetCombinedSummary({...v.document,artwork:r.state,artworkUpdates:nwPinArtworkChanges(v.document.artworkUpdates,v.document.artwork,r.state,m)},m,r.summary);return nwPublicCopy({kind:'artwork-catalogue-inspection',inspectionOnly:true,physical:false,revision:v.revision,summary:r.summary,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getCanvasAppearanceContract(){return nwPublicCopy(NW_CANVAS_CONTRACT);},
   inspectCanvasAppearance(q){const {text}=nwPublicExactFields(q,['text']),v=current(),m=nwCreatePaletteReadMeter(),r=nwValidateCanvas(nwPaletteParseText(text,m),v.document.project,m,v.document.palette??null,v.document.scatter??null);if(v.document.presetUpdates||v.document.artworkUpdates)r.summary=nwPresetCombinedSummary({...v.document,canvas:r.state},m);return nwPublicCopy({kind:'canvas-appearance-inspection',inspectionOnly:true,physical:false,revision:v.revision,summary:r.summary,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getScatterContract(){return nwPublicCopy(NW_SCATTER_CONTRACT);},
   inspectScatter(q){const {sourceKey}=nwPublicExactFields(q,['sourceKey']),v=current(),m=nwCreatePaletteReadMeter();if(typeof sourceKey!=='string'||!v.document.scatter?.sources.some(s=>s.key===sourceKey))nwPublicFail('Unknown distribution source');const r=nwEvaluateScatter(v.document.scatter,v.document.project,m,v.document.palette??null);m.spend(r.instances.length*24);return nwPublicCopy({kind:'scatter-inspection',inspectionOnly:true,physical:false,sourceKey,instances:r.instances.filter(i=>i.sourceKey===sourceKey),summary:r.summary,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   getPaletteContract(){return nwPublicCopy(NW_PALETTE_CONTRACT);},
   inspectStylePack(q){const {text}=nwPublicExactFields(q,['text']),m=nwCreatePaletteReadMeter(2000000),r=nwDecodePalettePackText(text,m);return nwPublicCopy({kind:'palette-pack-inspection',inspectionOnly:true,...r.summary,work:{success:true,limit:2000000,spent:m.snapshot().spent}});},
   inspectPaletteState(q){const {text}=nwPublicExactFields(q,['text']),m=nwCreatePaletteReadMeter(),r=nwDecodePaletteStateText(text,current().document.project,m);return nwPublicCopy({kind:'palette-state-inspection',inspectionOnly:true,...r.summary,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   resolvePaletteStyle(q){const {text,...query}=nwPublicExactFields(q,['text','slot','point','targetId']),m=nwCreatePaletteReadMeter(),r=nwResolvePaletteStyle(nwPaletteParseText(text,m),current().document.project,query,m);return nwPublicCopy({...r,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   resolvePaletteJunction(q){const {text,junctionId}=nwPublicExactFields(q,['text','junctionId']),m=nwCreatePaletteReadMeter(),r=nwResolvePaletteJunction(nwPaletteParseText(text,m),current().document.project,{junctionId},m);return nwPublicCopy({...r,work:{success:true,limit:6000000,spent:m.snapshot().spent}});},
   generate(q){return generatePublic(q);},
   reset(q){return generatePublic(q,true);},
   exportAssetPack(definitionIds){return nwExportAssetPack(current().document.project,definitionIds);},
   exportArchive(workspace){current();return new TextDecoder('utf-8',{fatal:true}).decode(requestSave(workspace));},
   importArchive(q){
    const input=nwPublicExactFields(q,['text','replace']);
    if(input.replace!==true)nwPublicFail('explicit world replacement required','CONSENT_REQUIRED');
    if(typeof input.text!=='string'||!input.text.length)nwPublicFail('native archive text required');
    if(input.text.length>NW_ARCHIVE_LIMITS.bytes)nwPublicFail('native archive exceeds byte limit','RESOURCE_EXHAUSTED');
    if(/[\uD800-\uDFFF]/u.test(input.text))nwPublicFail('native archive contains unpaired surrogate');
    const bytes=new TextEncoder().encode(input.text);
    if(bytes.length>NW_ARCHIVE_LIMITS.bytes)nwPublicFail('native archive exceeds byte limit','RESOURCE_EXHAUSTED');
    const base=current(),result=requestOpen(bytes);
    active=null;lastAttempt=null;generation=null;
    return receipt(result,base.revision,'open');
   },
   getSnapshot(){const v=current();return nwPublicCopy({revision:v.revision,project:v.document.project,...(v.document.artworkUpdates?{artworkUpdates:v.document.artworkUpdates}:{}),...(v.document.presetUpdates?{presetUpdates:v.document.presetUpdates}:{}),...(v.document.matching?{matching:v.document.matching}:{}),...(v.document.artwork?{artwork:v.document.artwork}:{}),...(v.document.canvas?{canvas:v.document.canvas}:{})});},
   getAssetDefinitions(){return nwPublicCopy(current().document.project.world.entities.filter(e=>e.kind==='assetDefinition'));},
   getVertexSnapshot(){const v=current();return nwPublicCopy({reference:vertexReference(v),project:v.document.project});},
   getEntities(kind){if(kind!==undefined&&!NW_PUBLIC_KINDS.includes(kind))nwPublicFail('unknown entity kind');return nwPublicCopy(current().document.project.world.entities.filter(e=>kind===undefined||e.kind===kind));},
   getAuthorityAudit(id){if(typeof id!=='string'||!id||id.length>128)nwPublicFail('authority target ID required');const v=current();return nwPublicCopy(requestAuthorityAudit?requestAuthorityAudit(id):nwAuthorityAudit(v.document.project,id,v.revision));},
   getAdministrativeImpact(q){current();if(!requestAdministrativeImpact)nwPublicFail('Royal Law unavailable','UNSUPPORTED_CAPABILITY');return nwPublicCopy(requestAdministrativeImpact(nwPublicLawRequest(q,true)));},
   getLandCensus(id){if(typeof id!=='string'||!id)nwPublicFail('land container ID required');const v=current();return nwPublicCopy(nwLandCensus(v.document.project,id,v.revision));},
   getEntity(id){if(typeof id!=='string')nwPublicFail('entity ID required');return nwPublicCopy(current().document.project.world.entities.find(e=>e.id===id)||null);}
  }),
  edit:guard({
   previewThemeImport(q){const input=nwPublicExactFields(q,['text','selection','expectedRevision']);return startReview({...input,operation:'theme-import'});},
   previewThemeUpdate(q){const input=nwPublicExactFields(q,['text','selection','expectedRevision']);return startReview({...input,operation:'theme-update-bundle'});},
   previewArtworkUpdate(q){const input=nwPublicExactFields(q,['text','action','choices','cleanupResourceKeys','expectedRevision']);if(!['install','update'].includes(input.action))nwPublicFail('Unknown artwork update action');return startReview({...input,operation:'artwork-update-'+input.action});},
   previewArtworkTracking(q){const input=nwPublicExactFields(q,['action','expectedRevision']);if(input.action!=='untrack')nwPublicFail('Unknown artwork tracking action');return startReview({...input,operation:'artwork-update-untrack'});},
   previewCanvasPresetUpdate(q){const input=nwPublicExactFields(q,['text','action','choices','expectedRevision']);if(!['install','update'].includes(input.action))nwPublicFail('Unknown preset action');return startReview({...input,operation:'canvas-preset-'+input.action});},
   previewCanvasPresetTracking(q){const input=nwPublicExactFields(q,['action','paths','expectedRevision']);if(!['untrack','reset-local'].includes(input.action))nwPublicFail('Unknown tracking action');return startReview({...input,operation:'canvas-preset-'+input.action});},
   previewArtworkMatching(q){return startReview({...nwPublicExactFields(q,['text','expectedRevision']),operation:'artwork-matching-edit'});},
   previewArtworkCatalogue(q){return startReview({...nwPublicExactFields(q,['text','expectedRevision']),operation:'artwork-catalogue-edit'});},
   previewCanvasAppearance(q){return startReview({...nwPublicExactFields(q,['text','expectedRevision']),operation:'canvas-appearance-edit'});},
   previewScatter(q){return startReview({...nwPublicExactFields(q,['text','expectedRevision']),operation:'scatter-edit'});},
   previewScatterConversion(q){return startReview({...nwPublicExactFields(q,['sourceKey','instanceId','definitionId','expectedRevision']),operation:'scatter-convert'});},
   previewLaw(q){current();if(!normalizeLawIntent)nwPublicFail('Royal Law unavailable','UNSUPPORTED_CAPABILITY');return startReview(normalizeLawIntent(nwPublicLawRequest(q)));},
   vertexReference(){return vertexReference();},
   connectivityPolicy(){return nwPublicCopy(NW_CONNECTIVITY_POLICY);},
   lastFault(){return lastFault;},
   diagnosticJournal(){return journal.snapshot();},
   clearDiagnosticJournal(){journal.clear();},
   preview(q,reference){
    const operationField=q&&typeof q==='object'?Object.getOwnPropertyDescriptor(q,'operation'):null;if(operationField&&!Object.hasOwn(operationField,'value'))nwPublicFail('Operation accessors are unsupported');
    nwValidatePublicConnectivityRequest(q);
    if(q?.operation==='theme-import'){const input=nwPublicExactFields(q,['operation','text','selection','expectedRevision']);return startReview(input);}
    if(q?.operation==='theme-update-bundle'){const input=nwPublicExactFields(q,['operation','text','selection','expectedRevision']);return startReview(input);}
    if(['artwork-update-install','artwork-update-update','artwork-update-untrack'].includes(q?.operation)){const update=q.operation!=='artwork-update-untrack',input=nwPublicExactFields(q,update?['operation','text','choices','cleanupResourceKeys','expectedRevision']:['operation','expectedRevision']);return startReview({...input,action:input.operation.slice(15)});}
    if(['canvas-preset-install','canvas-preset-update','canvas-preset-untrack','canvas-preset-reset-local'].includes(q?.operation)){const update=['canvas-preset-install','canvas-preset-update'].includes(q.operation),input=nwPublicExactFields(q,update?['operation','text','choices','expectedRevision']:['operation','paths','expectedRevision']);return startReview({...input,action:input.operation.slice(14)});}
    if(q?.operation==='artwork-matching-edit')return startReview(nwPublicExactFields(q,['operation','text','expectedRevision']));
    if(q?.operation==='artwork-catalogue-edit')return startReview(nwPublicExactFields(q,['operation','text','expectedRevision']));
    if(q?.operation==='canvas-appearance-edit')return startReview(nwPublicExactFields(q,['operation','text','expectedRevision']));
    if(['building-image-attach','building-image-remove','building-image-create','building-image-align','image-resource-retire'].includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value))return startReview(nwNormalizeLandIntent(q));
    if(Object.getOwnPropertyDescriptor(q??{},'operation')?.value==='asset-import')return startReview(nwPublicExactFields(q,['operation','text']));
    if(['asset-capture','asset-functionalize','asset-instantiate','asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','building-height'].includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value))return startReview(nwPublicExactFields(q,q.operation==='asset-functionalize'?['operation','definitionId','name','polygonIndex','edgeIndex','fraction']:q.operation==='asset-capture'?['operation','targetId','name']:q.operation==='asset-instantiate'?['operation','definitionId','x','y','angleDegrees',...(Object.hasOwn(q,'scale')?['scale']:[]),...(Object.hasOwn(q,'frontage')?['frontage']:[])]:['operation','targetId',...(q.operation==='building-height'?['height']:q.operation==='asset-rename'?['name']:[])]));
    if(nwIsBridgeIntent(q))return startReview(nwNormalizeBridgeIntent(q));
    if(q&&['translate-direct','translate-access','translate-adaptive'].includes(Object.getOwnPropertyDescriptor(q,'operation')?.value)){
     const i=nwPublicExactFields(q,['operation','targetId','dx','dy']);
     if(typeof i.targetId!=='string'||!Number.isFinite(i.dx)||!Number.isFinite(i.dy)||Math.abs(i.dx)>NW_TRANSLATION_MAX||Math.abs(i.dy)>NW_TRANSLATION_MAX||(!i.dx&&!i.dy))nwPublicFail('invalid translation intent');
     return startReview(i);
    }
    if(q&&['building-create','land-create','land-reshape','land-split','land-merge','land-shared-edge','land-create-polygon','land-reshape-polygon','container-create-polygon','container-reshape-polygon','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign','retire','group-retire','policy'].includes(Object.getOwnPropertyDescriptor(q,'operation')?.value))return startReview(nwPublicLandPolicyIntent(q));
    if(NW_VERTEX_OPERATIONS.includes(nwVertexOperation(q))){requireReference(reference);return startReview(q);}
    if(NW_ACCESS_SERVICE_OPERATIONS.includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value))return startReview(nwNormalizeAccessService(q));
    if(q?.operation==='frontage'){requireReference(reference);return startReview(nwNormalizeFrontage(q,nwCreateStructureMeter()));}
    if(nwVertexOperation(q)==='replicate')return startReview(nwNormalizeReplication(q,nwCreateStructureMeter()));
    if(nwVertexOperation(q)==='formation')return startReview(nwNormalizeFormation(q,nwCreateStructureMeter()));
    if(q?.operation==='scale')return startReview(nwNormalizeScaleIntent(q,nwCreateStructureMeter()));
    if(q?.operation==='rotate'){
     if(![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwPublicFail('invalid rotation request');
     for(const key of Reflect.ownKeys(q)){
      const d=Object.getOwnPropertyDescriptor(q,key);
      if(!['operation','targetIds','angleDegrees','allowClearance','pivot','allowAccessLoss'].includes(key)||!d.enumerable||!Object.hasOwn(d,'value'))nwPublicFail('unsupported rotation field');
     }
     if(Object.hasOwn(q,'allowClearance')&&typeof q.allowClearance!=='boolean')nwPublicFail('invalid rotation clearance permission');
     const intent=nwNormalizeRotationIntent({operation:q.operation,targetIds:q.targetIds,angleDegrees:q.angleDegrees,...(Object.hasOwn(q,'pivot')?{pivot:q.pivot}:{}),...(Object.hasOwn(q,'allowAccessLoss')?{allowAccessLoss:q.allowAccessLoss}:{})},nwCreateStructureMeter());
     return startReview({...intent,allowClearance:q.allowClearance===true});
    }
    if(q?.operation==='group-translate'){
     if(![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwPublicFail('invalid group request');
     const fields=['operation','targetIds','dx','dy','allowClearance','directOnly','allowAccessLoss'];
     for(const key of Reflect.ownKeys(q)){
      const d=Object.getOwnPropertyDescriptor(q,key);
      if(!fields.includes(key)||!d.enumerable||!Object.hasOwn(d,'value'))nwPublicFail('unsupported group request field');
     }
     if(Object.hasOwn(q,'allowClearance')&&typeof q.allowClearance!=='boolean')nwPublicFail('invalid allowClearance');
     if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwPublicFail('invalid allowAccessLoss');
     if(Object.hasOwn(q,'directOnly')&&typeof q.directOnly!=='boolean'||q.directOnly===true&&(q.allowClearance===true||q.allowAccessLoss===true))nwPublicFail('invalid direct-only group permission');
     const intent=nwNormalizeGroupIntent({operation:q.operation,targetIds:q.targetIds,dx:q.dx,dy:q.dy,...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
     return startReview({...intent,allowClearance:q.allowClearance===true,directOnly:q.directOnly===true});
    }
    if(q&&['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(q.operation)){
     return startReview(nwNormalizeRoadEdit(q));
    }
    if(!q||typeof q!=='object'||q.operation!=='translate'||typeof q.targetId!=='string'||!Number.isFinite(q.dx)||!Number.isFinite(q.dy)||Math.abs(q.dx)>NW_TRANSLATION_MAX||Math.abs(q.dy)>NW_TRANSLATION_MAX||(!q.dx&&!q.dy))nwPublicFail('unsupported or invalid translation intent',q&&typeof q==='object'&&typeof q.operation==='string'&&q.operation!=='translate'?'UNSUPPORTED_CAPABILITY':'INVALID_INPUT');
    for(const k of ['allowClearance','allowReconstruction','allowAccessLoss'])if(q[k]!==undefined&&typeof q[k]!=='boolean')nwPublicFail('invalid '+k);
    if(q.allowReconstruction&&!q.allowClearance)nwPublicFail('reconstruction requires clearance');
    return startReview({targetId:q.targetId,dx:q.dx,dy:q.dy,allowClearance:q.allowClearance===true,allowReconstruction:q.allowReconstruction===true,...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
   },
   apply(reviewId,approvedIds){
    const p=findReview(reviewId),ids=approvedRecords(approvedIds,p.review.effects);
    active=null;
    const before=getWork();let result;
    try{result=requestApply(p.review,ids);}catch(error){attemptRecord('apply',p.base.revision,before,false,error,nwVertexOperation(p.review.intent));throw error;}
    attemptRecord('apply',p.base.revision,before,true,null,nwVertexOperation(p.review.intent));
    return receipt(result,p.base.revision,'apply',p.review.effects);
   },
   cancel(reviewId){
    const p=findReview(reviewId);active=null;requestCancel(p.review);
    return nwPublicCopy({canceled:true,revision:current().revision});
   },
   history(){return nwPublicCopy(getHistory());},
   lastAttempt(){return lastAttempt;},
   undo(){const base=current();active=null;return receipt(requestHistory('undo'),base.revision,'undo');},
   redo(){const base=current();active=null;return receipt(requestHistory('redo'),base.revision,'redo');}
  }),
  events:guard({
   on(type,callback){
    if(type!=='worldChanged'||typeof callback!=='function')nwPublicFail('unsupported event or listener','UNSUPPORTED_CAPABILITY');
    if(!listeners.has(callback)&&listeners.size>=64)nwPublicFail('listener limit reached','RESOURCE_EXHAUSTED');
    listeners.add(callback);return ()=>{listeners.delete(callback);};
   }
  })
 });
 return Object.freeze({api,publish,reportFault,recordObservation,reviewIdFor(expected){return expected&&active?.review===expected&&active.base===view()&&isReviewCurrent(expected)?active.reviewId:null;},bugReport(archive){const v=current();return journal.report({apiVersion:NW_PUBLIC_API_VERSION,revision:v.revision,session:v.session,archive});}});
}

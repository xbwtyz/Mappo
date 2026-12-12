import {nwMountThemeEditor} from './preview-theme-editor.js';
import {nwMountArtworkUpdatesEditor} from './preview-artwork-updates-editor.js';
import {nwMountPresetUpdatesEditor} from './preview-preset-updates-editor.js';
import {nwMountCanvasPresetEditor} from './preview-canvas-preset-editor.js';
import {nwMountArtworkPackEditor} from './preview-artwork-pack-editor.js';
import {nwMountArtworkImporter} from './preview-artwork-importer.js';
import {nwMountArtworkEditor} from './preview-artwork-editor.js';
import {nwMatchingPlan} from './preview-matching.js';
import {nwMountMatchingEditor} from './preview-matching-editor.js';
import {nwMountAppearanceEditor} from './preview-appearance-editor.js';
import {nwMountScatterEditor} from './preview-scatter-editor.js';
import {nwCreatePresentation,nwComposePresentation,nwRenderPresentation} from './preview-scene.js';
import {nwMountStyleExchange} from './preview-style-exchange.js';
import {nwDrawPaintStroke} from './engine/preview-renderer.js';
import {nwMountGroundPaint,nwAppendBrushSample} from './preview-ground-paint.js';
import {nwMountPaletteDesk} from './preview-palette.js';
import {nwSecureNamespace} from './preview-host.js';
import {nwMountImagery} from './preview-imagery.js';
import {nwMountAssetCollection} from './preview-assets.js';
import {nwBridgeHandleLayout,nwPickBridgeHandle,nwBridgeWidthSample} from './preview-bridge-handles.js';
import {nwIsBridgeIntent,nwBridgeDecks,nwConstructRiverBanks} from './world-water.js';
import {nwCreateEditorCommands} from './preview-editor-commands.js';
import {nwCreateApiPlayground} from './preview-api-playground.js';
import {nwCreateAuthority} from './world-authority.js';
import {nwCreateWorkbench} from './preview-workbench.js';
import { NW_TRANSLATION_MAX } from './world-primitives.js';
import {nwPlacementAngle,nwBuildingPlacementPose,nwPosePoint,nwPoseBasis} from './world-pose.js';
import {NW_SURVEY_LIMIT,nwSurveyMeasure,nwSurveySelection,nwSurveyText,nwDrawSurvey} from './preview-survey.js';
import {NW_ADMIN_LAYERS,nwAdminLayerPlan,nwAdminFilter,nwAdminBulk,nwAdminRelated,nwAdminFocus,nwCreateSavedGroups} from './preview-administration.js';
import { nwSnapInventory,nwSnapAnchor,nwSnapMovingAnchor,nwSnapDisplacement,nwDrawSnap,nwAngularReference,nwAngularSnap,nwWeldSnapInventory,nwWeldSnap } from './preview-snap.js';
import { nwCreateRecoverySlot,NW_CHECKPOINT_KEY,NW_CHECKPOINT_ALTERNATE_KEY } from './preview-intelligence.js';
import {NW_PREF_KEYS,NW_PREF_FIELDS,nwPreferenceDefaults,nwValidatePreferences,nwPreferenceDirection,nwPreferenceLabel,nwLoadPreferences,nwSavePreferences} from './preview-preferences.js';
import { nwFinishAccepted,nwObserveFailure } from './preview-failure.js';
import { nwVertexGuide,nwVertexPick,nwVertexInsertionHit,nwVertexMovementPoints,nwVertexVisual,nwDrawVertexGuide,nwBoundarySide,nwPhysicalBoundarySide,nwExteriorGripLayout,nwBoundaryDisplacement,nwBoundaryIntent,nwBoundaryCorner,nwCornerIntent,nwCornerVisual } from './preview-vertices.js';
import { NW_VERTEX_OPERATIONS,nwVertexOperation,nwVertexTarget } from './world-vertex-edit.js';
import { nwRoadReviewMessage,nwBuildDiagnosticOverlay,nwDrawDiagnosticOverlay,nwDiagnosticAdvice,nwDiagnosticIssues,nwDiagnosticRecordLabel,nwDiagnosticRecordBounds } from './preview-diagnostics.js';
import { NwDiagnosticError,nwGetDiagnostic } from './world-diagnostic.js';
import { nwCreateEditorHost,nwEditorHostWork } from './preview-host.js';
import { nwFitCamera,nwDrawNative,nwScreenToWorld,nwWorldToScreen } from './preview-renderer.js';
import { nwPanCamera,nwZoomCamera,nwPickNative,nwPickNativeCandidates,nwBoxNativeCandidates,nwSelectionIds,nwContextSelection,nwNextOverlap,nwInspectEntity } from './preview-inspection.js';
import { NW_LIMITS,nwCreateStructureMeter } from './world-structure.js';
import { nwInteriorSplitPoint,nwGeometryPointLocation } from './world-geometry.js';
import { NW_ARCHIVE_LIMITS } from './world-archive.js';
import { nwCreatePublicApi } from './public-api.js';
import { nwBoundaryHandleLayout,nwDrawAreaHandles,nwPickAreaHandle,nwSampleAreaHandle,nwAxisScaleGrip,nwSampleAxisScale,nwSamplePivotDrag } from './preview-handles.js';
import { nwFrontageGuide,nwPickFrontageEdge,nwDrawFrontageGuide } from './preview-frontage.js';
import { nwStubFollowersForSelection,nwLiveTranslation,nwLiveGroupTranslation,nwLiveVisual,nwLiveDisplacement,nwLiveFeedbackInventory,nwLiveSnapDisplacement,nwLiveGridStepValid,nwLiveFeedback,nwLiveBackground } from './preview-live.js';
// Session-local, immutable source witness. Current-world replication remains
// the only authority for geometry, relationships, allocation and permissions.
function nwClipboardWitness(view,ids){
 const world=view?.document.project.world;if(!world||!Array.isArray(ids)||!ids.length||ids.length>NW_LIMITS.entities||new Set(ids).size!==ids.length)return null;
 const byId=new Map(world.entities.map(e=>[e.id,e])),roots=new Set(ids);
 if(ids.some(id=>!['parcel','building','region','settlement'].includes(byId.get(id)?.kind)))return null;
 const captured=new Set(roots);
 for(const r of world.relations)if(r.kind==='access-binding'&&roots.has(r.sourceId))captured.add(r.targetId);
 const records=[...captured].sort().map(id=>byId.get(id));
 if(records.some(e=>!e))return null;
 const relations=world.relations.filter(r=>captured.has(r.sourceId)||captured.has(r.targetId)).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 return JSON.stringify([records,relations]);
}
export function nwCaptureClipboard(view,ids){
 const witness=nwClipboardWitness(view,ids);return witness===null?null:Object.freeze({session:view.session,ids:Object.freeze([...ids].sort()),witness});
}
export function nwClipboardState(clipboard,view){
 if(!clipboard||!view||clipboard.session!==view.session)return 'empty';
 return nwClipboardWitness(view,clipboard.ids)===clipboard.witness?'ready':'changed';
}
// Detached stamp geometry; the public replication engine remains authoritative.
export function nwStampSource(plan,ids,mode){
 if(!Array.isArray(ids)||!ids.length||ids.length>NW_LIMITS.entities||new Set(ids).size!==ids.length||!['copy','copy-mirror-x','copy-mirror-y'].includes(mode))return null;
 const wanted=new Set(ids),areas=plan.areas.filter(a=>wanted.has(a.id)&&['parcel','building','region','settlement'].includes(a.kind));
 if(areas.length!==ids.length)return null;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const a of areas)for(const p of a.polygons)for(const v of p.outer){minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}
 const anchor={x:(minX+maxX)/2,y:(minY+maxY)/2};
 if(!Number.isFinite(anchor.x)||!Number.isFinite(anchor.y))return null;
 return {areas,anchor,mode,ids:[...ids]};
}
export function nwStampSample(source,point){
 if(!source||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const dx=point.x-source.anchor.x,dy=point.y-source.anchor.y,axis=source.mode.endsWith('-x')?'x':source.mode.endsWith('-y')?'y':null;
 const valid=Math.abs(dx)<=NW_TRANSLATION_MAX&&Math.abs(dy)<=NW_TRANSLATION_MAX&&(source.mode!=='copy'||dx!==0||dy!==0);
 const ring=vs=>{const out=vs.map(v=>({x:(axis==='x'?2*source.anchor.x-v.x:v.x)+dx,y:(axis==='y'?2*source.anchor.y-v.y:v.y)+dy}));return axis?out.reverse():out;};
 return {valid,dx,dy,areas:source.areas.map(a=>({...a,polygons:a.polygons.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}))}))};
}
// Editor-only preference: never modify external API requests.
export function nwEditorConnectivityRequest(request,enabled,policy,targetKind){
 if(!enabled||Object.hasOwn(request,'allowAccessLoss')||request.directOnly===true||
    !policy.permissiveOperations.includes(request.operation)||request.operation==='translate'&&['parcel','region','settlement'].includes(targetKind))return request;
 return {...request,allowAccessLoss:true};
}
// UI gesture completion supplies consent only for exact, root-only area
// transforms. External previews, permissive requests and any collateral
// effect still need the user's separate explicit Apply.
export function nwEditorRoutineGesture(review,ids){
 if(!review||!Array.isArray(ids)||!ids.length||review.connectivity?.mode!=='strict'||review.connectivity.authorizedLossIds?.length!==0||review.allowClearance===true||review.intent?.allowClearance===true||review.intent?.allowReconstruction===true||review.intent?.allowAccessLoss===true||review.policyTransfers?.length)return false;
 const intent=review.intent,op=intent?.operation;
 if(op!==undefined&&!['coordinated-move','group-translate','rotate','scale','water-translate'].includes(op))return false;
 const roots=intent?.targetIds??[intent?.targetId],selected=new Set(ids);
 if(!Array.isArray(roots)||roots.length!==selected.size||new Set(roots).size!==roots.length||roots.some(id=>!selected.has(id)))return false;
 const action=op==='rotate'?'rotate':op==='scale'?'reshape':'translate',effects=review.effects;
 return Array.isArray(effects)&&effects.length===roots.length&&new Set(effects.map(e=>e.id)).size===roots.length&&effects.every(e=>selected.has(e.id)&&(['parcel','building','region','settlement'].includes(e.kind)||op==='water-translate'&&e.kind==='waterBody')&&e.action===action&&(e.actor===undefined||e.actor==='manual'));
}
// Only a trusted physical move gesture invokes this classifier. A
// container polygon request is produced by moving existing controls,
// never by the insertion/deletion or external API entry points.
// A detached footprint request: no allocation, review or world mutation.
export function nwInsertionRequest(kind,point,options={}){
 const sizes={building:10,'building-functional':10,parcel:20,region:60,settlement:100};
 if(!Object.hasOwn(sizes,kind)||!Number.isFinite(point?.x)||!Number.isFinite(point?.y))return null;
 const w=options.width??sizes[kind],d=options.depth??sizes[kind],height=options.height??3,frontage=options.frontage??'auto',building=kind.startsWith('building'),angle=building?nwPlacementAngle(options.angleDegrees??0):0;
 if(angle===null)return null;
 if(![w,d].every(v=>Number.isFinite(v)&&v>=.01&&v<=2*NW_LIMITS.coordinate)||building&&(!Number.isFinite(height)||height<=0||height>NW_LIMITS.coordinate)||kind==='building-functional'&&!['auto','south','east','north','west'].includes(frontage))return null;
 const {x,y}=point,bounds={minX:x-w/2,minY:y-d/2,maxX:x+w/2,maxY:y+d/2};
 if(Object.values(bounds).some(v=>!Number.isFinite(v)||Math.abs(v)>NW_LIMITS.coordinate)||bounds.maxX-bounds.minX<.01||bounds.maxY-bounds.minY<.01)return null;
 return building?{operation:'building-create',...bounds,height,...(kind==='building-functional'?{frontage}:{}),...(angle!==0?{angleDegrees:angle}:{})}:kind==='parcel'?{operation:'land-create',...bounds}:{operation:'container-create',containerKind:kind,...bounds};
}
export function nwInsertionRectangle(a,b){
 if(![a?.x,a?.y,b?.x,b?.y].every(Number.isFinite))return null;
 return {point:{x:(a.x+b.x)/2||0,y:(a.y+b.y)/2||0},width:Math.abs(b.x-a.x),depth:Math.abs(b.y-a.y)};
}
export function nwEditorRoutineVertexGesture(review,ids,request){
 if(!review||!Array.isArray(ids)||ids.length!==1||!request||!['vertex-move','edge-move','corner-move','container-reshape-polygon'].includes(request.operation))return false;
 const id=ids[0],target=request.operation==='container-reshape-polygon'?request.targetId:nwVertexTarget(request);
 if(target!==id||review.connectivity?.mode!=='strict'||review.connectivity.authorizedLossIds?.length!==0||request.allowAccessLoss===true||review.intent?.allowAccessLoss===true||review.policyTransfers?.length)return false;
 const effects=review.effects;
 return Array.isArray(effects)&&effects.length===1&&effects[0].id===id&&['parcel','building','region','settlement'].includes(effects[0].kind)&&effects[0].action==='reshape'&&(effects[0].actor===undefined||effects[0].actor==='manual');
}
export function nwEditorConnectivityText(review){
 if(!review)return '';
 const connectivity=review.connectivity;
 const ids=connectivity?.authorizedLossIds??[],op=review.intent?.operation;
 let message=op==='access-disconnect'?'Explicit disconnect — review affected records before Apply':
  op==='access-reconnect'?'Reconnect access — review affected records before Apply':
  op==='access-regenerate'?'Regenerate access — review replacement records before Apply':
  connectivity?.mode!=='permissive'?'Strict connectivity preservation':
  ids.length?'Access loss — '+ids.length+' building(s) will become disconnected. Review before Apply: '+ids.join(', '):'Permissive recovery — no new disconnections';
 if(op==='access-disconnect'&&ids.length)message+=': '+ids.join(', ');
 if(connectivity?.createdDisconnectedIds?.length)message+=' | '+connectivity.createdDisconnectedIds.length+' copied building(s) remain disconnected: '+connectivity.createdDisconnectedIds.join(', ');
 // Count only actual reviewed access-path effects. A creation and retirement
 // may concern different consumers, so do not infer one-to-one replacements.
 const paths=(review.effects??[]).filter(e=>e.kind==='accessPath');
 const counts=new Map();for(const e of paths)counts.set(e.action,(counts.get(e.action)||0)+1);
 const labels={create:'created',retire:'retired',reshape:'reshaped',move:'moved'};
 const changes=[...counts].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([action,n])=>n+' '+(Object.hasOwn(labels,action)?labels[action]:action));
 message+=' | Access paths: '+(changes.length?changes.join(', '):'no changes');
 if(review.authorityImpact)message+=' | '+(review.authorityImpact.authorityPreserved?'Effective permissions preserved':'Effective permissions change')+' across '+review.authorityImpact.records.length+' affected surviving records';
 if(review.policyTransfers?.length){
  message+=' | Direct rule transfers ('+review.policyTransfers.length+'): '+review.policyTransfers.map(r=>r.from+' → '+r.to+' ['+r.actor+' / '+r.action+' / '+r.decision+']').join('; ');
 }else if(op==='access-regenerate'&&review.intent.transferPolicy===true)message+=' | No direct rules to transfer';
 return message;
}
// Construct a detached ring addition. Existing rings are never rewritten.
export function nwLandRingAddition(polygons,points,ring,polygonIndex=polygons.length-1){
 if(!['outer','hole'].includes(ring)||points.length<3||points.length>NW_LIMITS.vertices||new Set(points.map(p=>p.x+','+p.y)).size!==points.length||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw new NwDiagnosticError('INVALID_INPUT','Draw at least three distinct ring vertices',{},'editor');
 if(ring==='outer'&&polygons.length>=NW_LIMITS.polygons||ring==='hole'&&(!Number.isInteger(polygonIndex)||polygonIndex<0||polygonIndex>=polygons.length||polygons[polygonIndex].holes.length>=NW_LIMITS.rings-1))throw new NwDiagnosticError('INVALID_INPUT','Choose an eligible polygon with capacity for the new ring',{},'editor');
 const r=points.map(p=>({x:p.x,y:p.y})),origin=r[0];let sum=0;
 for(let i=1;i<r.length-1;i++)sum+=(r[i].x-origin.x)*(r[i+1].y-origin.y)-(r[i].y-origin.y)*(r[i+1].x-origin.x);
 if(!Number.isFinite(sum)||!sum)throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Ring has no oriented area',{},'editor');
 if((sum>0)!==(ring==='outer'))r.reverse();
 const result=polygons.map(p=>({outer:p.outer,holes:[...p.holes]}));
 if(ring==='outer')result.push({outer:r,holes:[]});else result[polygonIndex].holes.push(r);
 return result;
}
export function nwMountPreview(doc=globalThis.document,win=globalThis.window){
 const el=id=>doc.getElementById(id),canvas=el('nw-map'),ctx=canvas.getContext('2d');
 // Keep the frozen standalone template unchanged. Mount the readable
 // failure summary around its existing, still available technical evidence.
 const diagnosticPanel=el('nw-diagnostic'),diagnosticHeadline=doc.createElement('strong'),diagnosticIssues=doc.createElement('ul'),diagnosticObjects=doc.createElement('ul'),diagnosticTechnical=doc.createElement('details'),diagnosticTechnicalTitle=doc.createElement('summary');
 diagnosticHeadline.id='nw-diagnostic-headline';diagnosticObjects.id='nw-diagnostic-objects';el('nw-diagnostic-evidence-empty').after(diagnosticObjects);diagnosticIssues.id='nw-diagnostic-issues';diagnosticIssues.setAttribute('aria-label','Why the edit stopped and what to try');diagnosticTechnical.id='nw-diagnostic-technical';diagnosticTechnicalTitle.textContent='Technical details and rejected attempts';diagnosticTechnical.append(diagnosticTechnicalTitle);
 for(const id of ['nw-diagnostic-code','nw-diagnostic-message','nw-diagnostic-precision','nw-diagnostic-causes','nw-diagnostic-evidence'])diagnosticTechnical.append(el(id));
 diagnosticPanel.prepend(diagnosticHeadline,diagnosticIssues);diagnosticPanel.append(diagnosticTechnical);diagnosticPanel.setAttribute('aria-live','polite');
 let collection=null,imagery=null,paletteDesk=null,groundPaint=null,styleExchange=null;const host=nwCreateEditorHost(),presentation=nwCreatePresentation();let camera=null,canvasCenter=null,layoutFitPending=false,openRequest=0,selectedId=null,gesture=null,review=null,frame=null,nudge=null;
 let bridgeWidgetCache=null;let diagnosticError=null,diagnosticCache=null,replicationClipboard=null,clipboardCache=null,weldPick=null,bridgePick=null,roadDraft=null,roadContextPoint=null,roadSplitContext=null,insertContextPoint=null,vertexContextPoint=null,ringContextPoint=null;
 let landDraft=null,insertionDraft=null,stampDraft=null,vertexReturnTool='select',waterControlTarget=null;
 let surveyPoints=[],surveyDone=false,surveyHit=null,surveyMode='off',surveyView=null;
 const hiddenLayers=new Set(),savedGroups=nwCreateSavedGroups();let layerCache=null,filterCache=null;
 let inspectorInfo=null,inspectorRoots=[],disconnectedIds=[],presentedConnectivity=null;
 let selectedIds=[],moveKey=false,hoverPoint=null,hoverId=null,hoverFrame=null,pickView=null,pickIds=null,groupMovable=false,groupClearance=false,groupMode=false,previousUnified=true;
 let themeEditor=null,scatterEditor=null,appearanceEditor=null,artworkEditor=null,matchingEditor=null,artworkImporter=null,artworkPacks=null,presetEditor=null,presetUpdatesEditor=null,artworkUpdatesEditor=null;
 const integration=nwCreatePublicApi({requestAuthorityAudit:host.authorityAudit?(id=>host.authorityAudit(id)):null,requestAdministrativeImpact:host.administrativeImpact?(q=>host.administrativeImpact(q)):null,normalizeLawIntent:host.normalizeLawIntent?(q=>host.normalizeLawIntent(q)):null,view:()=>host.view(),requestReview:requestPublicReview,isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:requestPublicApply,requestCancel:requestPublicCancel,requestHistory:requestPublicHistory,getHistory:()=>host.history(),getWork:()=>nwEditorHostWork(host),requestGenerate:requestPublicGenerate,requestOpen:requestPublicOpen,requestSave:workspace=>host.save(workspace),onError:reportError,onFault:showRuntimeFault});
 function previewEditorRequest(request,reference){
  if(request.preserveAuthority===true||request.policyLineage==='preserve'||request.kind==='recovery-preset')return integration.api.edit.previewLaw(request);
  const view=host.view(),op=request.operation,waterTarget=request.targetId&&view?.document.project.world.entities.some(e=>e.id===request.targetId&&e.kind==='waterBody');
  if(request.operation==='road-retire'&&view?.document.project.world.entities.some(e=>e.kind==='bridgeSpan'&&e.geometry.intervals.some(a=>a.carrierId===request.targetId)))request={operation:'bridge-carrier-retire',targetId:request.targetId};
  if(['container-create','container-create-polygon','container-reshape','container-reshape-polygon'].includes(op)&&(request.containerKind==='waterBody'||waterTarget))request={operation:'automatic-crossing',edit:{...request,operation:op.replace('-polygon','')}};
  else if(view?.document.project.world.entities.some(e=>e.kind==='waterBody')&&['road-draw','road-create'].includes(op))request={operation:'automatic-crossing',edit:op==='road-draw'?request:{operation:'road-draw',nodes:[{junctionId:request.startId},{junctionId:request.endId}],width:request.width}};
  return integration.api.edit.preview(nwEditorConnectivityRequest(request,el('nw-allow-access-loss').checked,integration.api.edit.connectivityPolicy(),request.operation==='translate'?host.view().document.project.world.entities.find(e=>e.id===request.targetId)?.kind:undefined),reference);
 }
 Object.defineProperty(win,'Mappo',{value:integration.api,writable:false,configurable:false,enumerable:true});
 const status=(s,error=false)=>{el('nw-status').textContent=s;el('nw-status').title=s;el('nw-status').dataset.error=String(error);};
 const blocked=()=>status('Apply or cancel this edit first',true);
 const workbench=nwCreateWorkbench(doc,win,{busy:()=>!!gesture||!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft,onBlocked:blocked,onLayout:(preserve=false)=>{cancelGesture();if(bridgePick)cancelBridgePick();if(!preserve)layoutFitPending=true;queuePaint();},onToolChange:()=>{moveKey=false;clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();paint();}});
 const roadNotice=doc.createElement('p');
 roadNotice.id='nw-road-contact';roadNotice.hidden=true;roadNotice.setAttribute('role','status');
 roadNotice.style.cssText='border-left:3px solid #a76612;padding:5px 8px;background:#fff7e8;color:#543009;overflow-wrap:anywhere';
 el('nw-connectivity-review').after(roadNotice);
 const stubPanel=doc.createElement('section'),stubSummary=doc.createElement('strong'),stubFocus=doc.createElement('button');stubPanel.id='nw-stub-followers';stubPanel.hidden=true;stubPanel.style.cssText='border-left:3px solid #a76612;padding:6px 8px;margin:6px 0';stubSummary.id='nw-stub-followers-summary';stubFocus.id='nw-stub-followers-focus';stubFocus.type='button';stubFocus.textContent='Show on map';stubPanel.append(stubSummary,doc.createTextNode(' '),stubFocus);el('nw-live-feedback').after(stubPanel);let stubCache=null,shownStubFollowers=[];

 const blockedBanner=doc.createElement('section'),blockedText=doc.createElement('span'),blockedFocus=doc.createElement('button');blockedBanner.id='nw-blocked-banner';blockedBanner.setAttribute('role','alert');blockedBanner.hidden=true;blockedBanner.style.cssText='position:absolute;left:12px;top:12px;right:12px;z-index:4;padding:10px;background:#fff7e8;border:2px solid #a32620;border-radius:5px;max-width:680px';blockedFocus.type='button';blockedFocus.textContent='Show blockers';blockedFocus.addEventListener('click',()=>focusDiagnostic());blockedBanner.append(blockedText,doc.createTextNode(' '),blockedFocus);canvas.parentElement.append(blockedBanner);
 function clearDiagnostic(){blockedBanner.hidden=true;diagnosticError=null;diagnosticCache=null;const panel=el('nw-diagnostic');panel.hidden=true;delete panel.dataset.code;el('nw-failed-request').value='';el('nw-failed-request-panel').hidden=true;}
 let presenting=false,recoveryEnabled=false,restoringRecovery=false;
 const recovery=nwCreateRecoverySlot(()=>win.localStorage);
 const preferenceStorage=()=>win.localStorage,loadedPreferences=nwLoadPreferences(preferenceStorage);
 let editorPreferences=loadedPreferences.value;
 function preferenceStatus(message){el('nw-pref-status').textContent=message;}
 function syncPreferences(){
  const {keys,fields}=editorPreferences;
  for(const name of Object.keys(NW_PREF_KEYS))el('nw-pref-'+name).value=keys[name];
  for(const [id,value] of Object.entries(fields)){const field=el(id);if(typeof value==='boolean')field.checked=value;else field.value=value;}
  const label=name=>nwPreferenceLabel(keys[name]);
  el('nw-pref-help').textContent='Hover to inspect; click to select. '+label('cycle')+' cycles overlapping objects; right-click to select or add an overlap. Hold '+label('move')+' + left drag to move the selection; ordinary drag pans. Shift + click toggles selection; Shift + drag adds enclosed objects.';
  el('nw-pref-nudge-help').textContent='Nudge: up '+label('up')+', down '+label('down')+', left '+label('left')+', right '+label('right')+'. Delete previews deletion; '+label('apply')+' applies, Esc cancels.';
  el('nw-pref-axis-help').textContent=label('axisX')+' / '+label('axisY')+': toggle X / Y drag axis before grabbing. '+label('vertices')+': toggle vertex editing. '+label('pivot')+': reset pivot to selection center.';
  el('nw-apply').textContent='Apply reviewed edit ('+label('apply')+')';
  for(const hint of doc.querySelectorAll('[data-nw-apply-key]'))hint.textContent=label('apply');
 }
 function updatePreferences(reset){
  if(gesture||review){preferenceStatus('Finish or cancel the reviewed edit first');return;}
  try{
   const value=reset?nwPreferenceDefaults():nwValidatePreferences({version:1,keys:Object.fromEntries(Object.keys(NW_PREF_KEYS).map(name=>[name,el('nw-pref-'+name).value])),fields:Object.fromEntries(Object.entries(NW_PREF_FIELDS).map(([id,spec])=>[id,typeof spec.value==='boolean'?el(id).checked:el(id).value]))});
   editorPreferences=value;moveKey=false;syncPreferences();
   preferenceStatus(nwSavePreferences(preferenceStorage,value)?(reset?'Defaults restored and saved':'Preferences saved'):'Preferences applied for this session; local storage unavailable');
  }catch(error){preferenceStatus(error.message);}
 }
 el('nw-pref-save').addEventListener('click',()=>updatePreferences(false));
 el('nw-pref-reset').addEventListener('click',()=>updatePreferences(true));
 syncPreferences();preferenceStatus(loadedPreferences.message||'Defaults active; save changes explicitly');
 // Recovery describes accepted revisions only. No time or revision is stored
 // in either archive format. Keep those facts only for exact matches in this tab.
 let queued=null,inventory=null,knownRows=[],protectedRow=null,storageIssue='',lastFailure='',notice='';
 const recoveryPanel=el('nw-recovery-status');
 recoveryPanel.setAttribute('role','status');
 recoveryPanel.style.cssText='white-space:pre-line;overflow-wrap:anywhere';
 const backupWarning=doc.createElement('div'),backupText=doc.createElement('span'),backupSave=doc.createElement('button');
 backupWarning.id='nw-recovery-warning';backupWarning.setAttribute('role','alert');backupWarning.hidden=true;
 backupWarning.style.cssText='flex-basis:100%;color:#762912;overflow-wrap:anywhere';
 backupSave.type='button';backupSave.textContent='Save current city';
 // Editing panels let the normal Save command pass their outside-click guards.
 win.addEventListener('click',event=>{
  if(event.target!==backupSave||backupWarning.hidden)return;
  event.stopPropagation();el('nw-save').click();
 },true);
 backupWarning.append(backupText,doc.createTextNode(' '),backupSave);
 el('nw-save').closest('header').append(backupWarning);
 function describeCheckpoint(row){
  return '“'+row.name+'” · generation '+row.generation+' · revision '+(row.revision??'unknown')+' · '+(row.time?'saved '+row.time:'time unknown');
 }
 function recoveryStatus(message=notice){
  notice=message;
  const view=host.view(),rows=inventory?.rows??[],[latest,previous]=rows;
  const protectedNow=protectedRow&&rows.includes(protectedRow);
  const active=view?'“'+view.document.project.world.name+'” · revision '+view.revision:'Current city';
  const lines=[recoveryEnabled?'Automatic checkpoints on':'Automatic checkpoints off',
   active+(protectedNow?' protected by generation '+protectedRow.generation:storageIssue?' · protection unknown':' · not protected')];
  if(queued)lines.push('Queued revision '+queued.revision+(queued.paused?' · paused during restore':''));
  if(storageIssue){
   lines.push(storageIssue);
   if(knownRows.length)lines.push('Last verified here (currently unconfirmed) '+describeCheckpoint(knownRows[0]));
  }
  else{
   lines.push(latest?'Latest recoverable city '+describeCheckpoint(latest):'No recoverable city');
   if(previous)lines.push('Previous '+describeCheckpoint(previous));
   if(inventory.damaged)lines.push(inventory.damaged+' unreadable checkpoint(s)');
  }
  if(lastFailure)lines.push(lastFailure);
  if(message)lines.push(message);
  recoveryPanel.textContent=lines.join('\n');
  const warning=lastFailure||(recoveryEnabled&&(storageIssue||(inventory?.damaged?'Unreadable checkpoint detected.':'')));
  backupWarning.hidden=!warning||!!protectedNow;
  backupText.textContent=backupWarning.hidden?'':warning+' '+(storageIssue?'Recovery cannot be verified.':latest?'Last recoverable city is “'+latest.name+'”.':'No recoverable city.')+' Pending edits are excluded.';
 }
 function syncRecovery(){
  try{
   const state=recovery.checkpoints();
   state.rows=state.rows.map(row=>knownRows.find(old=>old.generation===row.generation&&old.text===row.text)??row);
   inventory=state;knownRows=state.rows;storageIssue='';
  }catch(error){
   inventory=null;
   storageIssue=error.message==='Ambiguous recovery generations'?'Conflicting checkpoint generations.':'Local storage unavailable.';
  }
  if(!inventory?.rows.includes(protectedRow))protectedRow=null;
  el('nw-recovery-restore').disabled=!inventory?.present;
  el('nw-recovery-previous').disabled=!inventory||inventory.rows.length<2;
  el('nw-recovery-clear').disabled=!inventory?.present;
  recoveryStatus();
  return inventory;
 }
 function cancelRecovery(){
  if(queued)win.clearTimeout(queued.timer);
  queued=null;
 }
 function flushRecovery(task){
  if(!task||task!==queued||task.paused)return;
  cancelRecovery();
  if(!recoveryEnabled||restoringRecovery)return;
  const view=host.view();
  if(view.session!==task.session||view.revision!==task.revision){scheduleRecovery();return;}
  try{
   const text=integration.api.world.exportArchive();
   const saved=recovery.write(new TextEncoder().encode(text));
   const latest=syncRecovery()?.rows[0];
   if(!latest||latest.generation!==saved.generation||latest.text!==text)throw Error('Recovery verification failed');
   latest.revision=view.revision;latest.time=new Date().toISOString();
   protectedRow=latest;lastFailure='';
   recoveryStatus('Local checkpoint saved');
  }catch(error){
   syncRecovery();
   const reason=error.message==='Recovery checkpoint exceeds local limit'?'Exceeds the 1 MiB local recovery limit.':
    error.name==='QuotaExceededError'?'Local storage is full.':storageIssue||'Could not write and verify the checkpoint.';
   lastFailure='Checkpoint failed for “'+view.document.project.world.name+'” · revision '+view.revision+'. '+reason;
   recoveryStatus('');integration.recordObservation('checkpoint',error);
  }
 }
 function scheduleRecovery(message=''){
  cancelRecovery();protectedRow=null;
  if(recoveryEnabled&&!restoringRecovery){
   const {session,revision}=host.view(),task={session,revision};
   queued=task;task.timer=win.setTimeout(()=>flushRecovery(task),750);
  }
  recoveryStatus(message);
 }
 function downloadBytes(bytes,name,type){const url=URL.createObjectURL(new Blob([bytes],{type})),a=doc.createElement('a');a.href=url;a.download=name;a.click();win.setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function showRuntimeFault(error,fault){
  const prefix=fault.committed?'World accepted at revision '+fault.revision+' · '+fault.stage+' fault: ':'Application fault: ';
  status(prefix+fault.message,true);
  try{win.console?.error('Mappo '+fault.stage+' fault',error);}catch{}
 }
 function reportError(error){
  nwObserveFailure(()=>{
   const message=typeof error?.message==='string'?error.message:'Unexpected operation failure';
   if(diagnosticError===error&&el('nw-status').textContent===message)return;
   diagnosticError=nwGetDiagnostic(error)?error:null;diagnosticCache=null;diagnosticTechnical.open=false;diagnosticPanel.scrollTop=0;status(message,true);
   if(!diagnosticError)integration.reportFault(error,{stage:'command'});
   else integration.recordObservation('command',error,{operation:review?.intent.operation});
   paint();
  },error,{stage:'command'});
 }
 function finishAccepted(result,reason,presentation){
  if(reason==='open'||reason==='generate'){
   original=starting||reason==='open'&&!restoringRecovery?{session:result.session,document:result.document}:null;
  }
  dismiss();openRequest++;insertionDraft=null;stampDraft=null;review=null;nudge=null;vertexKeys=[];vertexBase=null;
  presenting=true;
  try{return nwFinishAccepted(result,{present:presentation,repair:v=>{clearReview();show(v,true);},notify:()=>{integration.publish(reason);scheduleRecovery();},report:(e,c)=>integration.reportFault(e,c)});}
  finally{presenting=false;}
 }
 function diagnosticOverlay(view){
  if(diagnosticCache?.view===view&&diagnosticCache.error===diagnosticError&&diagnosticCache.review===review)return diagnosticCache.overlay;
  const overlay=nwBuildDiagnosticOverlay(view,diagnosticError,review);
  diagnosticCache={view,error:diagnosticError,review,overlay};
  const panel=el('nw-diagnostic');panel.hidden=!overlay;blockedBanner.hidden=!overlay?.diagnostic;
  if(overlay?.diagnostic){const issue=nwDiagnosticIssues(overlay)[0];blockedText.textContent=(overlay.diagnostic.message.includes('widened road corridor')?'Width change':'Move')+' blocked · city unchanged. '+issue.title+'. '+issue.fix;blockedFocus.disabled=!overlay.bounds;}
  if(overlay){
   const d=overlay.diagnostic;
   panel.dataset.code=d?.code||'REVIEW_RETIREMENT';
   el('nw-diagnostic-code').textContent=d?d.code:'Proposed retirement — not applied';
   el('nw-diagnostic-message').textContent=d?d.message:'Retirement requires explicit approval of the reviewed effects.';
   el('nw-diagnostic-advice').textContent=nwDiagnosticAdvice(d);
   diagnosticHeadline.textContent=d?'Edit blocked · city unchanged':'Review proposed removals';diagnosticIssues.replaceChildren();
   for(const issue of nwDiagnosticIssues(overlay)){
    const li=doc.createElement('li'),title=doc.createElement('strong'),detail=doc.createElement('p'),fix=doc.createElement('p');title.textContent=issue.title;detail.textContent=issue.detail;fix.textContent='Try: '+issue.fix;li.append(title,detail,fix);
    const numbers=issue.ids.map(id=>overlay.records.findIndex(r=>r.row.id===id)+1).filter(n=>n>0);if(numbers.length){const refs=doc.createElement('span');refs.textContent='Map markers: '+numbers.join(', ')+'. ';li.append(refs);const focus=doc.createElement('button');focus.type='button';focus.textContent='Show on map';focus.addEventListener('click',()=>focusDiagnostic(issue.ids));li.append(focus);}
    diagnosticIssues.append(li);
   }
   const evidence=el('nw-diagnostic-evidence');evidence.replaceChildren();diagnosticObjects.replaceChildren();
   for(const row of overlay.evidence){const li=doc.createElement('li'),index=overlay.records.findIndex(r=>r.row.id===row.id),record=overlay.records[index];li.textContent=(record?nwDiagnosticRecordLabel(record,row.kind,row.name):row.kind)+' · '+row.id+' · '+row.codes.join(', ')+(row.sourceId?' · endpoints '+row.sourceId+' → '+row.targetId:'');evidence.append(li);if(record){const item=doc.createElement('li'),button=doc.createElement('button');item.dataset.recordId=row.id;item.textContent='['+(index+1)+'] '+nwDiagnosticRecordLabel(record,row.kind,row.name);button.type='button';button.textContent='Show';button.setAttribute('aria-label','Show '+nwDiagnosticRecordLabel(record,row.kind,row.name)+' on map');button.addEventListener('click',()=>focusDiagnostic([row.id]));item.append(' ',button);diagnosticObjects.append(item);}}
   el('nw-diagnostic-evidence-empty').hidden=overlay.evidence.length>0;
   const refs=d?.geometryRefs||[];el('nw-diagnostic-precision').textContent=refs.map(r=>r.part+' · '+r.recordId+(r.polygonIndex!==undefined?' · polygon '+(r.polygonIndex+1)+' / ring '+r.ringIndex:'')+(r.index!==undefined?' / index '+r.index:'')).join(' | ');
   el('nw-diagnostic-records').textContent=overlay.records.length+' located accepted record(s)'+(overlay.unlocatedCount?' · '+overlay.unlocatedCount+' without drawable geometry':'')+(overlay.causes.length?' · '+overlay.causes.length+' rejected strategy cause(s)':'')+(overlay.retirementCount?' · '+overlay.retirementCount+' proposed retirement(s)':'')+(overlay.records.length?' · outlines show accepted positions, not failed destinations':' · no verified map location');
   el('nw-diagnostic-focus').disabled=!overlay.bounds;
   const list=el('nw-diagnostic-causes');list.replaceChildren();
   for(const cause of overlay.causes){const li=doc.createElement('li');li.textContent=cause.code+' — '+cause.message+(cause.affectedRecordIds.length?' · involved: '+cause.affectedRecordIds.join(', '):' · no specific record identified');list.append(li);}
  }else{delete panel.dataset.code;}
  return overlay;
 }
 function dimensions(){const r=canvas.getBoundingClientRect();return {width:Math.max(1,r.width),height:Math.max(1,r.height)};}
 function pivotFields(){
  if(el('nw-pivot-mode').value==='center')return {};
  const x=el('nw-pivot-x').value,y=el('nw-pivot-y').value;
  if(!x.trim()||!y.trim()||![Number(x),Number(y)].every(n=>Number.isFinite(n)&&Math.abs(n)<=NW_LIMITS.coordinate))return null;
  return {pivot:{x:Number(x)||0,y:Number(y)||0}};
 }
 function syncPivot(pivot){
  el('nw-pivot-mode').value=pivot?'custom':'center';
  if(pivot){el('nw-pivot-x').value=String(pivot.x);el('nw-pivot-y').value=String(pivot.y);}
  syncPivotInputs();
 }
 function syncPivotInputs(){
  const enabled=el('nw-pivot-mode').value==='custom';
  el('nw-pivot-x').disabled=!enabled;el('nw-pivot-y').disabled=!enabled;
 }
 function areaHandles(view,width,height,plan=view.plan,pivotOverride,visibleAngleDelta=0){
  const fields=pivotFields(),pivot=pivotOverride??fields?.pivot??null,pose=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'?inspectorRoots[0].geometry.transform.rotation+visibleAngleDelta:0;
  const layout=fields===null?null:nwBoundaryHandleLayout(plan,selectedIds,camera,width,height,pivot,pose);
  if(!layout)return null;
  // Respect root permissions in the affordances; the transaction still
  // independently checks all dependent records and exact effects.
  const denied={move:!!permissionReason('translate'),rotate:!!permissionReason('rotate'),scale:!!permissionReason('reshape')};
  const guide=selectedIds.length===1?nwVertexGuide(plan,selectedIds[0]):null;
  const courtyard=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0);
  return nwExteriorGripLayout(layout,guide,camera,width,height,courtyard,denied);
 }
 // Instruments follow the visible geometry, not an invisible accepted pose.
 // A live/reviewed rotation or scale retains its original transaction pivot.
 function guidesVisible(){return !roadDraft&&!landDraft&&!insertionDraft&&!stampDraft&&!weldPick&&surveyMode==='off'&&vertexMode()==='off'&&!el('nw-frontage-pick').checked&&el('nw-transform-guides').checked&&workbench.active()==='select';}
 function visibleAreaHandles(view,width,height,live=null){
  const fixedPivot=gesture?.transform?gesture.descriptor.pivot:
   ['rotate','scale'].includes(review?.intent.operation)?review.intent.pivot??areaHandles(view,width,height)?.pivot:undefined;
  const angleDelta=gesture?.transform==='rotate'&&live?(gesture.sample?.angleDegrees??0)*Math.PI/180:review?.intent.operation==='rotate'?review.intent.angleDegrees*Math.PI/180:0;
  return areaHandles(view,width,height,live||review?.plan||view.plan,fixedPivot,angleDelta);
 }
 let frontageGuide=null,vertexGuide=null,vertexBase=null,vertexKeys=[],vertexMoveReview=null;
 function vertexMode(){return el('nw-vertex-mode').value;}
 function selectionUnlocked(){if(vertexMode()==='off')return true;status('Exit vertex mode before selecting another object');return false;}
 function exitVertexMode(){
  const prior=vertexReturnTool;vertexReturnTool='select';clearReview();el('nw-vertex-mode').value='off';vertexKeys=[];syncVertexOptions();
  if(['vertices','road-shape'].includes(workbench.active())){if(!editorCommands.describe(prior)?.enabled||!workbench.activate(prior))workbench.activate('select');}
  paint();status('Vertex mode exited');
 }
 function toggleVertexMode(){
  if(vertexMode()!=='off'){exitVertexMode();return;}
  const tool=inspectorInfo?.kind==='road'?'road-shape':'vertices',command=editorCommands.describe(tool);
  if(selectedIds.length!==1||!vertexGuide||!command?.enabled){status(command?.reason||'Select one editable area, road or access path',true);return;}
  const current=workbench.active();vertexReturnTool='select';
  clearReview();if(!workbench.activate(tool))return;
  el('nw-vertex-mode').value='points';vertexKeys=[];el('nw-frontage-pick').checked=false;syncVertexOptions();paint();status('Vertex point mode · '+nwPreferenceLabel(editorPreferences.keys.vertices)+' or Esc exits');
 }
 function syncVertex(view){
  vertexBase=view;vertexGuide=selectedId?nwVertexGuide(view.plan,selectedId):null;vertexKeys=[];el('nw-vertex-replacement').value='';
  el('nw-vertex-mode').disabled=!vertexGuide;if(!vertexGuide)el('nw-vertex-mode').value='off';
  syncVertexOptions();
 }
 function syncVertexOptions(){
  const mode=vertexMode(),list=el('nw-vertex-index'),rows=mode==='points'?vertexGuide?.points.filter(p=>p.editable):mode==='off'?[]:vertexGuide?.edges;
  const empty=doc.createElement('option');empty.value='';empty.textContent='Choose control point or edge';
  list.replaceChildren(empty,...(rows||[]).map(r=>{const o=doc.createElement('option');o.value=r.key;o.textContent=r.label;return o;}));
  list.value=vertexKeys.length===1?vertexKeys[0]:'';
  vertexControls();
 }
 function vertexControls(){
  const mode=vertexMode(),active=!!vertexGuide&&mode!=='off'&&vertexBase===host.view(),ready=active&&!review&&!gesture;
  for(const id of ['nw-entity','nw-kind','nw-clear','nw-select-all','nw-select-invert'])el(id).disabled=mode!=='off';
  el('nw-vertex-index').disabled=!ready;
  el('nw-vertex-move').disabled=!ready||!vertexKeys.length||mode==='insert'||mode==='edges'&&!vertexGuide.area;
  el('nw-vertex-insert').disabled=!ready||mode!=='insert'||vertexKeys.length!==1;
  el('nw-vertex-delete').disabled=!ready||mode!=='points'||!vertexKeys.length;
  el('nw-vertex-count').textContent=active?vertexKeys.length+' control(s) selected'+(review?' · apply or cancel review':''):'Select one parcel, building, region, settlement, road or access path';
 }
 function chooseVertex(key,toggle=false){
  if(toggle)vertexKeys=vertexKeys.includes(key)?vertexKeys.filter(k=>k!==key):[...vertexKeys,key];else vertexKeys=key?[key]:[];
  el('nw-vertex-index').value=vertexKeys.length===1?vertexKeys[0]:'';vertexControls();
 }
 function vertexIntent(op,dx=0,dy=0){
  if(vertexBase!==host.view()||!vertexGuide||!vertexKeys.length)throw new NwDiagnosticError('STALE_REVIEW','Select current control points first',{},'editor');
  const guide=vertexGuide,keys=new Set(vertexKeys),points=guide.points.filter(p=>keys.has(p.key)&&p.editable),edges=guide.edges.filter(e=>keys.has(e.key)),edge=edges[0],movingPoints=op==='move'&&vertexMode()==='edges'?nwVertexMovementPoints(guide,vertexKeys):points;let q;
  if(['region','settlement','waterBody'].includes(guide.kind)){
   const original=vertexBase.document.project.world.entities.find(e=>e.id===guide.id),polygons=original.geometry.polygons;
   const moved=new Set(movingPoints.map(p=>p.key));
   if(op==='move'&&vertexMode()==='edges'&&!edges.length)throw new NwDiagnosticError('INVALID_INPUT','Choose boundary edges',{},'editor');
   let inserted=null;
   if(op==='insert'){
    const raw=el('nw-vertex-fraction').value;if(!edge||!raw.trim())throw new NwDiagnosticError('INVALID_INPUT','Choose edge and interior fraction',{},'editor');
    inserted=nwInteriorSplitPoint(edge.a,edge.b,Number(raw),nwCreateStructureMeter(2000));if(!inserted)throw new NwDiagnosticError('INVALID_INPUT','Invalid interior split fraction',{},'editor');
   }
   const ring=(r,p,h)=>r.flatMap((v,i)=>{
    const key='p:'+p+':'+h+':'+i;
    if(op==='delete'&&moved.has(key))return [];
    if(op==='insert'&&edge.address.polygonIndex===p&&edge.address.ringIndex===h&&edge.address.vertexIndex===i)return [v,inserted];
    if(op==='move'&&moved.has(key))return [{x:v.x+dx||0,y:v.y+dy||0}];
    return [v];
   });
   return {operation:'container-reshape-polygon',targetId:guide.id,polygons:polygons.map((p,i)=>({outer:ring(p.outer,i,0),holes:p.holes.map((h,j)=>ring(h,i,j+1))}))};
  }
  if(op==='insert'){
   const raw=el('nw-vertex-fraction').value;if(!edge||!raw.trim())throw new NwDiagnosticError('INVALID_INPUT','Choose an edge and interior split fraction',{},'editor');
   const fraction=Number(raw);q=guide.area?{operation:'vertex-insert',edge:edge.address,fraction}:{operation:'path-point-insert',targetId:guide.id,segmentIndex:edge.address,fraction};
  }else if(op==='delete')q=guide.area?{operation:'vertex-delete',vertices:points.map(p=>p.address)}:{operation:'path-point-delete',targetId:guide.id,pointIndices:points.map(p=>p.address)};
  else if(vertexMode()==='edges'){
   if(!guide.area||!edge)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Select polygon edge or use point mode for paths',{},'editor');
   q=edges.length===1?{operation:'edge-move',edge:edge.address,dx,dy}:{operation:'vertex-move',vertices:movingPoints.map(p=>p.address),dx,dy};
  }else q=guide.area?{operation:'vertex-move',vertices:points.map(p=>p.address),dx,dy}:{operation:'path-point-move',targetId:guide.id,pointIndices:points.map(p=>p.address),dx,dy};
  // Explicitly choose the established recovery family if a simple functional
  // entrance face is affected. No speculative retry on generic failure.
  const entity=host.view().document.project.world.entities.find(e=>e.id===guide.id),front=frontageGuide?.current,replacement=el('nw-vertex-replacement').value.trim();
  if(entity?.kind==='building'&&frontageGuide&&entity.geometry.polygons.length===1&&!entity.geometry.polygons[0].holes.length){
   const n=entity.geometry.polygons[0].outer.length,ends=front?[front.edgeIndex,(front.edgeIndex+1)%n]:[];
   const affected=front&&(op==='insert'?edge?.address.vertexIndex===front.edgeIndex:movingPoints.some(p=>p.address.polygonIndex===front.polygonIndex&&p.address.ringIndex===0&&ends.includes(p.address.vertexIndex)));
   if(affected||replacement){if(replacement&&(!/^\\d+$/.test(replacement)||Number(replacement)<1))throw new NwDiagnosticError('INVALID_INPUT','Replacement edge must be a positive one-based index',{},'editor');q={operation:'vertex-frontage',edit:q,...(replacement?{replacementEdge:Number(replacement)-1}:{})};}
  }else if(replacement)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Replacement frontage requires a simple functional building',{},'editor');
  return q;
 }
 function previewVertexControl(op,dx,dy,pointer=false){
  if(review||gesture){status('Apply ('+nwPreferenceLabel(editorPreferences.keys.apply)+') or cancel (Esc) the reviewed edit first');return;}
  try{
   const q=vertexIntent(op,dx,dy),keys=[...vertexKeys],id=vertexGuide.id;
   previewEditorRequest(q,{session:vertexBase.session,revision:vertexBase.revision});
   if(op==='move'&&review&&vertexGuide?.id===id){
    // Review dispatch can refresh the inspector. Retain the existing
    // control addresses for a same-topology move, not a topology edit.
    vertexKeys=keys;vertexMoveReview=review;syncVertexOptions();paint();
    if(pointer&&el('nw-auto-commit-gesture').checked&&nwEditorRoutineVertexGesture(review,selectedIds,q)&&host.isReviewCurrent(review))el('nw-apply').click();
   }
  }catch(error){reportError(error);}
 }

 function syncFrontage(view){
  frontageGuide=selectedId?nwFrontageGuide(view,selectedId):null;
  const picker=el('nw-frontage-pick'),list=el('nw-frontage-edge'),btn=el('nw-frontage-preview');
  picker.checked=false;picker.disabled=!frontageGuide;list.disabled=btn.disabled=!frontageGuide;
  const options=[];
  for(const edge of frontageGuide?.edges||[]){
   const o=doc.createElement('option');o.value=edge.polygonIndex+':'+edge.edgeIndex;
   o.textContent='Polygon '+(edge.polygonIndex+1)+' · edge '+(edge.edgeIndex+1)+(edge===frontageGuide.current?' (current)':'');options.push(o);
  }
  list.replaceChildren(...options);
  if(frontageGuide?.current)list.value=frontageGuide.current.polygonIndex+':'+frontageGuide.current.edgeIndex;
  el('nw-frontage-current').textContent=frontageGuide?(frontageGuide.current?'Current: polygon '+(frontageGuide.current.polygonIndex+1)+' · edge '+(frontageGuide.current.edgeIndex+1):'Current entrance is not on a unique exterior edge'):'Select an eligible building';
 }
 function selectedFrontageEdge(){
  return frontageGuide?.edges.find(e=>el('nw-frontage-edge').value===e.polygonIndex+':'+e.edgeIndex);
 }
 function previewFrontage(intent,fromApi=false){
  if(!fromApi){try{return previewEditorRequest(intent,integration.api.edit.vertexReference());}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewFrontage(intent);
   el('nw-frontage-edge').value=intent.polygonIndex+':'+intent.edgeIndex;
   el('nw-effects').textContent=review.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n');
   el('nw-preview-label').textContent='REVIEW — '+(fromApi?'API ':'')+'functional frontage';
   status('Review entrance relocation and access repair');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 function reviewSelectedFrontage(edge){
  if(!edge||!frontageGuide)return;
  previewFrontage({operation:'frontage',targetId:frontageGuide.targetId,polygonIndex:edge.polygonIndex,edgeIndex:edge.edgeIndex});
 }
 function paint(){
  syncWaterControls();
  try{if(presentedConnectivity!==review){
   const notice=nwRoadReviewMessage(review?.roadContact);
   roadNotice.textContent=notice;roadNotice.hidden=!notice;
   const panel=el('nw-connectivity-review'),message=nwEditorConnectivityText(review);panel.textContent=message;panel.hidden=!message;panel.dataset.loss=String(!!review?.connectivity?.authorizedLossIds?.length);presentedConnectivity=review;}paintScene();}catch(error){if(presenting)throw error;integration.reportFault(error,{stage:'render'});}
 }
 function layerPlan(plan){
  if(!hiddenLayers.size)return plan;
  if(layerCache?.plan===plan)return layerCache.visible;
  const visible=nwAdminLayerPlan(plan,hiddenLayers);layerCache={plan,visible};return visible;
 }
 function adminAllowed(view,kind=el('nw-kind').value){
  const origin=el('nw-origin-filter').value;
  if(filterCache?.view===view&&filterCache.kind===kind&&filterCache.origin===origin)return filterCache.ids;
  const ids=nwAdminFilter(view.document.project,hiddenLayers,kind,origin);filterCache={view,kind,origin,ids};return ids;
 }
 function adminExisting(view=host.view()){return new Set(view.document.project.world.entities.map(e=>e.id));}
 function adminSync(view=host.view()){
  if(!view)return;
  const existing=adminExisting(view),select=el('nw-saved-groups'),prior=select.value,rows=savedGroups.list(existing);
  const blank=doc.createElement('option');blank.value='';blank.textContent='Choose saved group';
  select.replaceChildren(blank,...rows.map(r=>{const o=doc.createElement('option');o.value=r.name;o.textContent=r.name+' ('+r.available+'/'+r.count+')';return o;}));
  if(rows.some(r=>r.name===prior))select.value=prior;
  el('nw-group-save').disabled=!selectedIds.length||!!review||!!gesture;
  el('nw-group-recall').disabled=!select.value||!!review||!!gesture;el('nw-group-delete').disabled=!select.value||!!review||!!gesture;
  el('nw-focus-selection').disabled=!selectedIds.length||!!gesture;el('nw-select-related').disabled=!selectedIds.length||!!review||!!gesture;
 }
 function adminIdle(){if(gesture||review||landDraft||insertionDraft||stampDraft){status('Finish or cancel the current edit first');return false;}return true;}
 function adminFocus(){
  if(gesture||!selectedIds.length)return;
  const view=host.view(),{width,height}=dimensions(),next=nwAdminFocus(view.plan,selectedIds,width,height,review?.plan);
  if(next){clearHover();camera=next;paint();}
 }
 function adminReveal(ids,view){
  const selected=new Set(ids);let changed=false;
  for(const e of view.document.project.world.entities)if(selected.has(e.id)&&hiddenLayers.delete(e.kind)){el('nw-layer-'+e.kind).checked=true;changed=true;}
  if(changed){layerCache=null;filterCache=null;}
 }
 function adminCloseMenu(){insertContextPoint=null;roadContextPoint=null;roadSplitContext=null;vertexContextPoint=null;ringContextPoint=null;workbench.closeContext();}
 function surveyReset(off=false){
  surveyPoints=[];surveyDone=false;surveyHit=null;surveyView=host.view();
  if(off){surveyMode='off';el('nw-survey-mode').value='off';}
  el('nw-survey-result').textContent=surveyMode==='off'?'Choose a survey mode':'Click measurement points; drag or middle-drag to pan';
  el('nw-survey-finish').disabled=true;el('nw-survey-back').disabled=true;
 }
 function surveyReport(){
  el('nw-survey-back').disabled=!surveyPoints.length;
  el('nw-survey-finish').disabled=surveyDone||!((surveyMode==='path'&&surveyPoints.length>=2)||(surveyMode==='area'&&surveyPoints.length>=3));
  const count=surveyPoints.length,required=surveyMode==='distance'?2:surveyMode==='angle'?3:null;
  if(surveyDone||required===count){
   try{const result=nwSurveyMeasure(surveyMode,surveyPoints);surveyDone=true;el('nw-survey-finish').disabled=true;el('nw-survey-result').textContent=nwSurveyText(result);}
   catch(e){surveyDone=false;el('nw-survey-finish').disabled=!(surveyMode==='area'||surveyMode==='path');el('nw-survey-result').textContent=e.message;}
  }else el('nw-survey-result').textContent=count+' point(s)'+(required?' / '+required:' · Finish when ready');
 }
 function surveyClick(screen){
  const view=host.view();if(surveyView!==view||surveyDone)surveyReset();
  if(surveyPoints.length===NW_SURVEY_LIMIT||surveyMode==='distance'&&surveyPoints.length===2||surveyMode==='angle'&&surveyPoints.length===3){el('nw-survey-result').textContent='Remove a point or clear the survey first';return;}
  const {width,height}=dimensions(),raw=nwScreenToWorld(screen,camera,width,height);
  surveyHit=null;const mode=el('nw-geometry-snap').value;
  if(mode!=='off'&&el('nw-survey-snap').checked){
   const inventory=nwSnapInventory(layerPlan(view.plan),[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   surveyHit=nwSnapDisplacement(inventory,raw,{dx:0,dy:0},mode);
  }
  const point=surveyHit?.target||raw;
  if(Math.abs(point.x)>NW_LIMITS.coordinate||Math.abs(point.y)>NW_LIMITS.coordinate){el('nw-survey-result').textContent='Point outside world coordinate limits';return;}
  surveyPoints.push({x:point.x,y:point.y});surveyReport();
 }
 function paintScene(){
  const view=host.view();if(!view)return;
  workbench.render({review,gesture,roadDraft:(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),error:diagnosticError,inspection:inspectorInfo,roots:inspectorRoots,world:view.document.project.world});
  const {width,height}=dimensions(),dpr=win.devicePixelRatio||1;
  const cw=Math.max(1,Math.round(width*dpr)),ch=Math.max(1,Math.round(height*dpr));
  if(canvas.width!==cw)canvas.width=cw;if(canvas.height!==ch)canvas.height=ch;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  // Each frame starts with Canvas's default stroke shape. Carrier painters
  // preserve state; previous-frame roads must not change territory strokes
  // beneath translucent imported materials on the next repaint.
  ctx.lineJoin='miter';ctx.lineCap='butt';
  const rect=canvas.getBoundingClientRect(),center={x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  if(!camera||layoutFitPending){camera=workbench.fit(view.plan.bounds,nwFitCamera);layoutFitPending=false;}
  else if(canvasCenter&&(center.x!==canvasCenter.x||center.y!==canvasCenter.y))camera=nwPanCamera(camera,canvasCenter.x-center.x,canvasCenter.y-center.y);
  canvasCenter=center;
  if(stubCache?.view!==view||stubCache.review!==review){
   const roots=review?.intent?.targetIds??(review?.intent?.targetId?[review.intent.targetId]:[]),ids=new Set((review?.effects??[]).filter(e=>e.kind==='road'&&e.action==='translate'&&!roots.includes(e.id)).map(e=>e.id));
   stubCache={view,review,followers:ids.size?nwStubFollowersForSelection(view.document.project,roots).filter(f=>ids.has(f.roadId)):[]};
  }
  shownStubFollowers=review?stubCache.followers:gesture?.descriptor?.stubFollowers??[];stubPanel.hidden=!shownStubFollowers.length;stubFocus.disabled=!review;stubSummary.textContent=shownStubFollowers.length+' short connected road'+(shownStubFollowers.length===1?' will':'s will')+' move with this junction.'+(!review&&shownStubFollowers.length?' Drag preview · not validated.':'');
  const transform=gesture?.transform;
  const vertexLive=gesture?.vertex&&gesture.moved&&gesture.base===view?(gesture.boundary?.corner?nwCornerVisual(view.plan,gesture.boundary.guide,gesture.boundary.corner,gesture.dx,gesture.dy):nwVertexVisual(view.plan,gesture.boundary?.guide??vertexGuide,gesture.keys,gesture.dx,gesture.dy)):null;
  const live=gesture?.edit&&gesture.moved&&gesture.base===view?nwLiveVisual(gesture.descriptor,transform?(gesture.sample?transform==='rotate'?{angle:gesture.sample.angleDegrees*Math.PI/180}:{scaleX:gesture.sample.factorX??gesture.sample.factor,scaleY:gesture.sample.factorY??gesture.sample.factor}:null):{dx:gesture.dx-gesture.offset.dx,dy:gesture.dy-gesture.offset.dy}):null;
  if(live&&transform){
   el('nw-live-feedback').textContent=(transform==='rotate'?gesture.sample.angleDegrees+'°':gesture.grip?gesture.sample.factorX+'× X · '+gesture.sample.factorY+'× Y'+(gesture.grip.localFrame?' · local axes':''):gesture.sample.factor+'×')+' · unvalidated'+(gesture.angularHit?' · angle snap: '+gesture.angularHit.kind:'');
  }else if(live){
   live.feedback=nwLiveFeedback(gesture.inventory,live,gesture,gesture.snap,gesture.step,gesture.axis);
   live.motionGuide={start:gesture.start,dx:(gesture.dx-gesture.offset.dx)*gesture.camera.zoom,dy:-(gesture.dy-gesture.offset.dy)*gesture.camera.zoom,axis:gesture.axis};
   el('nw-live-feedback').textContent=live.feedback.measurement+' · '+live.feedback.hint;
  }else if(vertexLive)el('nw-live-feedback').textContent=gesture.dx+' m, '+gesture.dy+' m · unvalidated';
  else el('nw-live-feedback').textContent='';
  // A moving object is drawn exactly once, on the frozen visual scene
  // captured at pointerdown. Neither the accepted pose nor the previous
  // reviewed pose is drawn underneath its live replacement.
  themeEditor?.sync();scatterEditor?.sync();appearanceEditor?.sync();artworkEditor?.sync();matchingEditor?.sync();artworkImporter?.sync();artworkPacks?.sync();presetEditor?.sync();presetUpdatesEditor?.sync();artworkUpdatesEditor?.sync();
 const scene=presentation.scene({plan:layerPlan(live?gesture.background:vertexLive||review?.plan||view.plan),palette:themeEditor?.draftActive?themeEditor.draft.palette:review?.themeState?review.themeState.palette:review?.intent.operation==='city-palette'?review.palette:view.document.palette,entities:view.document.project.world.entities,revision:view.revision,worldId:view.document.project.world.id,scatter:review?.scatterState??view.document.scatter??null,project:review?.artworkProject??review?.scatterProject??view.document.project,matching:themeEditor?.draftActive?themeEditor.draft.matching:review?.themeState?review.themeState.matching:matchingEditor?.draftActive?matchingEditor.draft:Object.hasOwn(review??{},'matchingState')?review.matchingState:view.document.matching??null,artwork:themeEditor?.draftActive?themeEditor.draft.artwork:review?.themeState?review.themeState.artwork:artworkUpdatesEditor?.draftActive?artworkUpdatesEditor.draft:artworkEditor?.draftActive?artworkEditor.draft:Object.hasOwn(review??{},'artworkState')?review.artworkState:view.document.artwork??null,appearance:themeEditor?.draftActive?themeEditor.draft.canvas:review?.themeState?review.themeState.canvas:presetUpdatesEditor?.draftActive?presetUpdatesEditor.draft:presetEditor?.draftActive?presetEditor.draft:appearanceEditor?.draftActive?appearanceEditor.draft:Object.hasOwn(review??{},'canvasState')?review.canvasState:view.document.canvas??null,draft:!!(live||vertexLive||review||themeEditor?.draftActive)});
  nwRenderPresentation(ctx,nwComposePresentation(scene,{camera,width,height,dpr,mode:el('nw-display-mode').value,groundDetail:el('nw-ground-detail').checked,waterDetail:el('nw-water-detail').checked,roadDetail:el('nw-road-detail').checked,previewArchitecture:el('nw-preview-architecture')?.checked??false,scatterDetail:el('nw-scatter-detail').checked,architecture:{roofDetail:el('nw-roof-detail').checked,roofProfile:el('nw-roof-profile').value,roofMaterial:el('nw-roof-material').value,roofHeight:Number(el('nw-roof-height').value),lightAngle:Number(el('nw-light-angle').value),lightIntensity:Number(el('nw-light-intensity').value),lightColor:el('nw-light-color').value,roofShadows:el('nw-roof-shadows').checked}}),{selected:live?null:selectedIds,live,hover:gesture?null:hoverId,marquee:gesture?.box&&gesture.moved?{start:gesture.start,end:gesture.end}:null});
  scatterEditor?.draw(ctx,{camera,width,height});
  const followerIds=new Set(shownStubFollowers.map(f=>f.roadId));
  if(followerIds.size){ctx.save();ctx.strokeStyle='#a76612';ctx.lineWidth=3;ctx.setLineDash([5,3]);for(const row of (live?.roads??review?.plan.roads??[])){if(!followerIds.has(row.id))continue;ctx.beginPath();const a=nwWorldToScreen(row.points[0],camera,width,height);ctx.moveTo(a.x,a.y);for(const p of row.points.slice(1)){const q=nwWorldToScreen(p,camera,width,height);ctx.lineTo(q.x,q.y);}ctx.stroke();for(const p of [row.points[0],row.points.at(-1)]){const q=nwWorldToScreen(p,camera,width,height);ctx.beginPath();ctx.arc(q.x,q.y,8,0,2*Math.PI);ctx.stroke();}}ctx.restore();}
  const overlay=diagnosticOverlay(view);if(!live)nwDrawDiagnosticOverlay(ctx,overlay,camera,width,height);paintBridgePick(width,height);paintRoadDraft(width,height);paintLandDraft(width,height);paintInsertionDraft(width,height);paintStampDraft(width,height);imagery?.paintDraft(ctx,camera,width,height);const stampHint=collection?.paintGhost(ctx,camera,width,height);if(stampHint)el('nw-live-feedback').textContent=stampHint;
  if(surveyMode!=='off'&&surveyView===view&&!review&&!live){nwDrawSurvey(ctx,surveyPoints,surveyDone&&surveyMode==='area',camera,width,height);if(surveyHit)nwDrawSnap(ctx,surveyHit,camera,width,height);}
  if(gesture?.geometryHit){nwDrawSnap(ctx,gesture.geometryHit,camera,width,height);el('nw-live-feedback').textContent+=gesture.weldHit?' · release to review junction weld':' · geometry snap: '+gesture.geometryHit.kind;}
  else if(gesture?.geometryInventory?.overflow)el('nw-live-feedback').textContent+=' · geometry snap unavailable (dense viewport)';
  else if(gesture?.geometryMode&&!gesture.geometryInventory)el('nw-live-feedback').textContent+=' · invalid geometry snapping settings';
  if(surveyMode==='off'&&vertexMode()!=='off'&&vertexGuide){nwDrawVertexGuide(ctx,vertexLive||review?nwVertexGuide(vertexLive||review.plan,selectedId):vertexGuide,vertexMode(),review?[]:vertexKeys,camera,width,height,!!review);}
  if(guidesVisible())
   nwDrawAreaHandles(ctx,visibleAreaHandles(view,width,height,live||vertexLive),!!review||!!gesture?.edit||!!gesture?.vertex,workbench.handleMode());
  if(surveyMode==='off'&&vertexMode()==='off'&&!gesture&&frontageGuide&&(!review||review.intent.operation==='frontage'))nwDrawFrontageGuide(ctx,frontageGuide,review?.intent.operation==='frontage'||el('nw-frontage-pick').checked?selectedFrontageEdge():null,camera,width,height,el('nw-frontage-pick').checked);
  vertexControls();const appearanceAcknowledged=appearanceEditor?.reviewAcknowledged(review)??true;el('nw-apply').disabled=!review||!!gesture||!appearanceAcknowledged;collection?.sync();imagery?.sync();
  const weldButton=el('nw-junction-weld');weldButton.disabled=!!review||!!gesture||!selectedId||!view.plan.junctions.some(j=>j.id===selectedId);
  weldButton.textContent=weldPick?'Cancel weld':'Weld to junction';weldButton.setAttribute('aria-pressed',String(!!weldPick));
  el('nw-weld-hint').textContent=weldPick?'Source junction '+weldPick.sourceId.split(':').at(-1)+' · choose a distinct destination on map · Esc cancels':review?.intent.operation==='junction-weld'?'Review weld · E applies · Esc cancels':'';
  const busy=!!review||!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),groupChosen=!!el('nw-saved-groups').value;
  el('nw-next-disconnected').disabled=busy||vertexMode()!=='off'||!disconnectedIds.length;
  for(const button of el('nw-details').querySelectorAll('[data-nw-access-service]'))button.disabled=busy;
  el('nw-group-save').disabled=busy||!selectedIds.length;el('nw-group-recall').disabled=busy||vertexMode()!=='off'||!groupChosen;el('nw-group-delete').disabled=busy||!groupChosen;el('nw-select-related').disabled=busy||vertexMode()!=='off'||!selectedIds.length;el('nw-focus-selection').disabled=!!gesture||!selectedIds.length;
  if(!live)showFacts();
  syncHistory();el('nw-generate').disabled=busy;el('nw-open').disabled=busy;
  el('nw-zoom').textContent=camera.zoom.toFixed(2)+' px/m';
 }
 function queuePaint(){if(frame===null)frame=win.requestAnimationFrame(()=>{frame=null;paint();});}
 function clearHover(){
  const redraw=!!hoverId&&!selectedIds.includes(hoverId);
  if(hoverFrame!==null){win.cancelAnimationFrame(hoverFrame);hoverFrame=null;}
  hoverPoint=null;hoverId=null;el('nw-hover').textContent='';canvas.style.cursor='crosshair';
  return redraw;
 }
 // Royal Roadbuilder: transient world-coordinate draft only. Resolve a
 // unique visible junction by identity; never create a coincident stand-in.
 function roadDrawPoint(screen){
  const view=host.view(),{width,height}=dimensions(),p=nwScreenToWorld(screen,camera,width,height);
  const inv=nwWeldSnapInventory(layerPlan(view.plan),null,adminAllowed(view,'junction'),camera,width,height);
  if(!inv)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Road drawing: junction targeting unavailable; zoom in',{},'editor');
  const hits=inv.rows.filter(r=>Math.hypot(r.point.x-p.x,r.point.y-p.y)<=inv.radius);
  if(hits.length>1)throw new NwDiagnosticError('INVALID_INPUT','Road drawing: ambiguous junction; zoom in',{},'editor');
  if(hits.length)return {node:{junctionId:hits[0].id},point:hits[0].point};
  // Drawing onto a visible road uses the existing optional geometry snap.
  // Keep the exact target point (not the rounded movement displacement),
  // then let the ordinary crossroads engine prove the actual connection.
  const mode=el('nw-geometry-snap').value;
  if(mode!=='off'){
   const plan=layerPlan(view.plan),allowed=adminAllowed(view,'road'),inventory=nwSnapInventory({areas:[],roads:plan.roads.filter(r=>allowed.has(r.id)),paths:[],junctions:[]},[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   if(!inventory||inventory.overflow)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Road drawing: road targeting unavailable; zoom in',{},'editor');
   const hit=nwSnapDisplacement(inventory,p,{dx:0,dy:0},mode);
   if(hit){const point={x:hit.target.x||0,y:hit.target.y||0};return {node:point,point,roadId:hit.targetId};}
  }
  const point={x:p.x||0,y:p.y||0};return {node:point,point};
 }
 function insertAtContext(kind){
  const start=insertContextPoint;if(!start||start.base!==host.view()||review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;
  if(!nwInsertionRequest(kind,start.point))return;
  const initial=nwInsertionRequest(kind,start.point);
  clearReview();insertionDraft={base:start.base,kind,point:start.point};
  el('nw-insert-width').value=String(initial.maxX-initial.minX);el('nw-insert-depth').value=String(initial.maxY-initial.minY);
  el('nw-insert-height').value='3';el('nw-insert-angle').value='0';el('nw-insert-frontage').value='auto';
  canvas.focus({preventScroll:true});status('Position footprint · click or E reviews · Shift-drag draws rectangle · Esc cancels');paint();
 }
 function insertionPoint(screen){
  const {width,height}=dimensions();return nwScreenToWorld(screen,camera,width,height);
 }
 function insertionOptions(){
  const number=id=>{const raw=el(id).value.trim();return raw?Number(raw):NaN;};
  return {width:number('nw-insert-width'),depth:number('nw-insert-depth'),height:number('nw-insert-height'),angleDegrees:number('nw-insert-angle'),frontage:el('nw-insert-frontage').value};
 }
 function sampleInsertionRectangle(anchor,point){
  const rectangle=nwInsertionRectangle(anchor,point);if(!rectangle||!insertionDraft)return;
  insertionDraft.point=rectangle.point;el('nw-insert-width').value=String(rectangle.width);el('nw-insert-depth').value=String(rectangle.depth);el('nw-insert-angle').value='0';
 }
 function finishInsertion(screen=null){
  const d=insertionDraft;if(!d||gesture||d.base!==host.view())return;
  if(screen)d.point=insertionPoint(screen);
  const q=nwInsertionRequest(d.kind,d.point,insertionOptions());if(!q){status('Invalid footprint dimensions or position',true);paint();return;}
  try{
   previewEditorRequest(q,{session:d.base.session,revision:d.base.revision});
   el('nw-preview-label').textContent='REVIEW — insert '+d.kind+' · E applies';paint();
  }catch(error){
   if(d.base===host.view()&&!review)insertionDraft=d;
   reportError(error);paint();
  }
 }
 function paintInsertionDraft(width,height){
  const d=insertionDraft,active=!!d&&d.base===host.view();
  el('nw-insert-panel').hidden=!active;if(!active)return;
  el('nw-insert-height-row').hidden=!d.kind.startsWith('building');el('nw-insert-angle-row').hidden=!d.kind.startsWith('building');el('nw-insert-frontage-row').hidden=d.kind!=='building-functional';
  el('nw-preview-label').textContent='LIVE — insert '+d.kind+' · click or E reviews';
  const q=nwInsertionRequest(d.kind,d.point,insertionOptions());
  if(!q){el('nw-live-feedback').textContent='Invalid footprint dimensions or position · Esc cancels';return;}
  const w=q.maxX-q.minX,h=q.maxY-q.minY,pose=nwBuildingPlacementPose(q,q.angleDegrees??0),points=[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}].map(p=>nwWorldToScreen(nwPosePoint(p,pose),camera,width,height));
  ctx.save();ctx.strokeStyle='#087b83';ctx.fillStyle='rgba(8,123,131,.18)';ctx.lineWidth=2;ctx.setLineDash([5,3]);
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();ctx.stroke();ctx.setLineDash([]);
  if(q.frontage&&q.frontage!=='auto'){
   const index={south:0,east:1,north:2,west:3}[q.frontage],a=points[index],b=points[(index+1)%4];
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle='#d48612';ctx.lineWidth=4;ctx.stroke();
  }
  ctx.restore();
  el('nw-preview-label').textContent='LIVE — insert '+d.kind+' · click or E reviews';
  el('nw-live-feedback').textContent=(q.maxX-q.minX).toFixed(2)+' × '+(q.maxY-q.minY).toFixed(2)+' m'+(q.angleDegrees?' · '+q.angleDegrees+'°':'')+' · unvalidated · Esc cancels';
 }
 function startRoadDraft(){
  const start=roadContextPoint;if(!start||start.base!==host.view()||review||gesture)return;
  const width=Number(el('nw-road-width').value);
  if(!Number.isFinite(width)||width<.01||width>NW_LIMITS.coordinate){status('Choose a positive road width in Create road tools',true);return;}
  clearReview();roadDraft={base:start.base,width,nodes:[start.hit.node],points:[start.hit.point],hover:null};
  canvas.focus({preventScroll:true});status('Road drawing: click to add junctions · E reviews · Esc cancels');paint();
 }
 function finishRoadDraft(){
  const draft=roadDraft;if(!draft||draft.base!==host.view())return;
  let q={operation:'road-draw',nodes:draft.nodes,width:draft.width};
  if(draft.automaticPath)q={operation:'automatic-crossing',edit:{operation:'path-create',points:draft.points,width:draft.width}};
  else if(draft.crossing||el('nw-road-with-bridge')?.checked){const kind=draft.crossing??'road';q={operation:'crossing-create',carrier:{kind,[kind==='road'?'nodes':'points']:kind==='road'?draft.nodes:draft.points,width:draft.width},spans:[bridgeSpanFields()]};}
  try{previewEditorRequest(q);el('nw-preview-label').textContent='REVIEW — road drawing · E applies';paint();}
  catch(error){
   // Public review cleared transient state before attempting verification.
   // Restore only the still-current visual draft, never an approval token.
   if(draft.base===host.view()&&!review){roadDraft=draft;roadDraft.hover=null;}
   reportError(error);paint();
  }
 }
 function roadDrawClick(point){
  if(!roadDraft||roadDraft.base!==host.view()){clearReview();paint();return;}
  try{
   if(roadDraft.nodes.length>=12){status('Drawing has twelve nodes · E reviews · Backspace removes last',true);return;}
   const hit=roadDrawPoint(point);
   if(roadDraft.points.some(p=>p.x===hit.point.x&&p.y===hit.point.y)){status('Choose a distinct junction position',true);return;}
   roadDraft.nodes.push(hit.node);roadDraft.points.push(hit.point);roadDraft.hover=null;
   if(roadDraft.crossing==='road'&&roadDraft.nodes.length===2||!roadDraft.crossing&&(hit.node.junctionId&&roadDraft.nodes.length>1||roadDraft.nodes.length===12)){finishRoadDraft();return;}
   status('Road drawing: '+roadDraft.nodes.length+' nodes · click to extend · E reviews · Esc cancels');paint();
  }catch(error){reportError(error);}
 }
 // Living Canvas uses a detached draft and the existing public land commands.
 function landDrawPoint(screen){
  const view=host.view(),{width,height}=dimensions(),raw=nwScreenToWorld(screen,camera,width,height),mode=el('nw-geometry-snap').value;
  let hit=null;if(mode!=='off'){
   const inventory=nwSnapInventory(layerPlan(view.plan),[],camera,width,height,Number(el('nw-snap-radius').value),Number(el('nw-snap-pixel-cap').value));
   hit=nwSnapDisplacement(inventory,raw,{dx:0,dy:0},mode);
  }
  const p=hit?.target||raw;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)throw new NwDiagnosticError('INVALID_INPUT','Land drawing point outside coordinate limits',{},'editor');
  return {point:{x:p.x||0,y:p.y||0},hit};
 }
 const paletteBusy=()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft||bridgePick||weldPick||imagery?.drawing||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked);
 function showPaletteReview(text,base,description){
  const proposed=host.previewPalette(text,base);
  landDraft=null;
  clearDiagnostic();clearHover();review=proposed;
  el('nw-effects').textContent=description;
  el('nw-preview-label').textContent='REVIEW — Palette';
  status('Review city style, then Apply or Cancel');
  paint();
 }
 function startGroundDraft(spec){
  if(paletteBusy()||spec.before!==host.view())throw new NwDiagnosticError('STALE_REVIEW','Finish the current edit before drawing ground paint');
  clearReview();moveKey=false;
  landDraft={base:spec.before,kind:'ground paint',groundPaint:spec.finish,polygons:spec.polygons,append:spec.append,ring:spec.ring,holePolygonIndex:spec.holePolygonIndex,points:[],hover:null};
  canvas.focus({preventScroll:true});status('Ground paint: click vertices · E reviews · Esc cancels');paint();
 }
 function startGroundBrush(spec){
  if(paletteBusy()||spec.before!==host.view())throw new NwDiagnosticError('STALE_REVIEW','Finish the current edit before painting');
  clearReview();moveKey=false;
  landDraft={base:spec.before,brush:spec,points:[],hover:null};
  canvas.focus({preventScroll:true});
  status((spec.erase?'Eraser':'Brush')+' ready · drag on the map · Esc cancels');
  paint();
 }
 function brushPoint(event){
  const {width,height}=dimensions();
  return nwScreenToWorld(local(event),camera,width,height);
 }
 function sampleGroundBrush(event){
  const draft=landDraft;
  if(!draft?.brush||draft.base!==host.view()||!gesture?.paintBrush){cancelGesture();return;}
  try{
   for(const sample of event.getCoalescedEvents?.()??[])nwAppendBrushSample(draft.points,brushPoint(sample),draft.brush.radius);
   nwAppendBrushSample(draft.points,brushPoint(event),draft.brush.radius);
   draft.hover={point:draft.points.at(-1)};
   queuePaint();
  }catch(error){clearReview();reportError(error);}
 }
 function finishGroundBrush(){
  const draft=landDraft;
  if(!draft?.brush||!draft.points.length||draft.base!==host.view()){clearReview();paint();return;}
  try{
   showPaletteReview(draft.brush.finish(draft.points),draft.base,draft.brush.erase?'Erase from selected paint layer':'Decorative brush stroke');
  }catch(error){clearReview();reportError(error);}
 }
 function paintGroundBrush(d,width,height){
  const xy=point=>nwWorldToScreen(point,camera,width,height);
  const color=d.brush.erase?'#df866e':'#92d7b2';
  ctx.save();
  if(d.points.length){
   ctx.globalAlpha=.35;
   nwDrawPaintStroke(ctx,d.points,d.brush.radius,xy,camera.zoom,color);
  }
  if(d.hover){
   const p=xy(d.hover.point);
   ctx.globalAlpha=1;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(d.brush.erase?[6,4]:[]);
   ctx.beginPath();ctx.arc(p.x,p.y,d.brush.radius*camera.zoom,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
  el('nw-preview-label').textContent=(d.brush.erase?'ERASER':'BRUSH')+' · release to Review';
  el('nw-live-feedback').textContent=(d.brush.radius*2)+' m diameter · '+d.points.length+' points';
 }
 function startLandDraft(modeOverride=null,indexOverride=null){
  if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft){blocked();return;}
  const mode=modeOverride??el('nw-land-draw-kind').value,append=mode==='append-hole'||mode==='append-part',reshape=mode==='reshape'||append,view=host.view(),target=reshape?view.document.project.world.entities.find(e=>e.id===selectedId):null;
  if(reshape&&(selectedIds.length!==1||!['parcel','region','settlement','waterBody',...(append?['building']:[])].includes(target?.kind))){status('Select one eligible area to edit its boundary',true);return;}
  const building=target?.kind==='building',polygons=append?(building?view.plan.areas.find(e=>e.id===target.id).polygons:target.geometry.polygons):[],hole=mode==='append-hole',index=hole?(indexOverride??Number(el('nw-land-draw-polygon').value)-1):null;
  if(hole&&(!Number.isInteger(index)||index<0||index>=polygons.length||polygons[index].holes.length>=NW_LIMITS.rings-1)){status('Choose an existing polygon number with room for a hole',true);return;}
  if(mode==='append-part'&&polygons.length>=NW_LIMITS.polygons){status('Polygon part limit reached',true);return;}
  clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();moveKey=false;
  const waterRing=target?.kind==='waterBody'&&mode==='reshape'?(el('nw-water-ring').value||'0:0').split(':').map(Number):[0,0];
  if(target?.kind==='waterBody'&&mode==='reshape'&&(!Number.isInteger(waterRing[0])||!Number.isInteger(waterRing[1])||waterRing[1]<0||!target.geometry.polygons[waterRing[0]]||(waterRing[1]>0&&!target.geometry.polygons[waterRing[0]].holes[waterRing[1]-1]))){status('Choose a current shoreline or island ring',true);return;}
  landDraft={base:view,waterRing,waterReshape:target?.kind==='waterBody'&&mode==='reshape',originalWaterPolygons:target?.kind==='waterBody'?target.geometry.polygons:null,bridgeChanges:el('nw-water-with-bridge')?.checked?[bridgeDeclaration(el('nw-water-bridge-mode').value==='adjust')]:null,kind:target?.kind||(mode==='river-route'?'waterBody':mode),river:mode==='river-route',waterKind:el('nw-water-kind').value,waterName:el('nw-water-name').value,width:Number(el('nw-water-width').value),targetId:target?.id||null,polygons,ring:hole?'hole':'outer',append,holePolygonIndex:index,pose:building?target.geometry.transform:null,points:[],hover:null};
  canvas.focus({preventScroll:true});status(append?'Draw one new '+(hole?'hole in polygon '+(index+1):'separate polygon part')+' · E reviews · Esc cancels':'Land drawing: click vertices · E reviews · Esc cancels');paint();
 }
 function landDraftRing(d){
  if(d.river)return nwConstructRiverBanks(d.points,d.width).polygons;
  if(d.waterReshape){const replacement=nwLandRingAddition([],d.points,'outer')[0].outer,[part,ring]=d.waterRing;return d.originalWaterPolygons.map((p,i)=>i!==part?p:ring===0?{...p,outer:replacement}:{...p,holes:p.holes.map((h,j)=>j===ring-1?[...replacement].reverse():h)});}
  return nwLandRingAddition(d.polygons,d.points,d.ring,d.holePolygonIndex??d.polygons.length-1);
 }
 function nextLandRing(ring){
  const d=landDraft;if(!d||d.append||gesture||d.base!==host.view())return;
  try{
   const polygons=landDraftRing(d);
   if(ring==='outer'&&polygons.length>=NW_LIMITS.polygons||ring==='hole'&&polygons.at(-1).holes.length>=NW_LIMITS.rings-1)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native land ring limit reached',{},'editor');
   d.polygons=polygons;d.ring=ring;d.points=[];d.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();
  }catch(error){reportError(error);paint();}
 }
 function finishLandDraft(){
  const d=landDraft;if(!d||gesture||d.base!==host.view())return;
  try{
   if(d.shared){if(d.hover)finishSharedEdge(d,d.hover.point);return;}
   const polygons=d.append||d.points.length?landDraftRing(d):d.polygons;
   if(!polygons.length)throw new NwDiagnosticError('INVALID_INPUT','Draw an exterior ring first',{},'editor');
   if(d.groundPaint){
    if(d.append&&d.points.length<3)throw new NwDiagnosticError('INVALID_INPUT','Draw at least three vertices for the new ring');
    showPaletteReview(d.groundPaint(polygons),d.base,'Decorative ground fill');
    return;
   }
   let q;
   if(d.kind==='building'){
    const ring=d.ring==='hole'?polygons[d.holePolygonIndex].holes.at(-1):polygons.at(-1).outer,{cos,sin}=nwPoseBasis(d.pose.rotation);
    const points=ring.map(p=>{const x=p.x-d.pose.x,y=p.y-d.pose.y;return {x:cos*x+sin*y||0,y:-sin*x+cos*y||0};});
    q={operation:'building-ring-add',targetId:d.targetId,polygonIndex:d.ring==='hole'?d.holePolygonIndex:null,points};
   }else{
    const operation=d.kind==='parcel'?(d.targetId?'land-reshape-polygon':'land-create-polygon'):(d.targetId?'container-reshape-polygon':'container-create-polygon');
    q={operation,polygons,...(d.targetId?{targetId:d.targetId}:d.kind==='parcel'?{}:{containerKind:d.kind,...(d.kind==='waterBody'?{waterKind:d.river?'river':d.waterKind,name:d.waterName}:{})})};
   }
   if(d.kind==='waterBody'&&d.bridgeChanges){q={operation:'water-crossing',water:{...q,operation:q.operation.replace('-polygon','')},bridges:d.bridgeChanges};}
   previewEditorRequest(q,d.kind==='building'?{session:d.base.session,revision:d.base.revision}:undefined);el('nw-preview-label').textContent='REVIEW — land drawing · E applies';paint();
  }catch(error){if(d.base===host.view()&&!review){landDraft=d;d.hover=null;}reportError(error);paint();}
 }
 function startSharedEdgePick(targetId,otherId){
  if(review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;
  const view=host.view(),entities=view.document.project.world.entities;
  const rect=id=>{
   const e=entities.find(e=>e.id===id&&e.kind==='parcel'),p=e?.geometry.polygons;
   if(!p||p.length!==1||p[0].holes.length||p[0].outer.length!==4)return null;
   const r=p[0].outer,b={minX:Math.min(...r.map(v=>v.x)),maxX:Math.max(...r.map(v=>v.x)),minY:Math.min(...r.map(v=>v.y)),maxY:Math.max(...r.map(v=>v.y))};
   return r.every(v=>[b.minX,b.maxX].includes(v.x)&&[b.minY,b.maxY].includes(v.y))?b:null;
  };
  const a=rect(targetId),b=rect(otherId);
  if(!a||!b||targetId===otherId){status('Choose two distinct rectangular parcels',true);return;}
  const vertical=a.minY===b.minY&&a.maxY===b.maxY&&(a.maxX===b.minX||b.maxX===a.minX),horizontal=a.minX===b.minX&&a.maxX===b.maxX&&(a.maxY===b.minY||b.maxY===a.minY);
  if(!vertical&&!horizontal){status('Parcels must share a complete edge',true);return;}
  clearReview();el('nw-vertex-mode').value='off';el('nw-frontage-pick').checked=false;vertexKeys=[];syncVertexOptions();moveKey=false;
  landDraft={base:view,shared:true,targetId,otherId,axis:vertical?'x':'y',lo:vertical?a.minY:a.minX,hi:vertical?a.maxY:a.maxX,old:vertical?Math.max(a.minX,b.minX):Math.max(a.minY,b.minY),points:[],hover:null};
  canvas.focus({preventScroll:true});status('Shared edge: click its new position · Esc cancels');paint();
 }
 function finishSharedEdge(d,point){
  if(!d||!point||d.base!==host.view())return;
  try{previewEditorRequest({operation:'land-shared-edge',targetId:d.targetId,otherId:d.otherId,cut:point[d.axis]});el('nw-preview-label').textContent='REVIEW — shared edge · E applies';paint();}
  catch(error){if(d.base===host.view()&&!review){landDraft=d;d.hover=null;}reportError(error);paint();}
 }
 function landDrawClick(screen){
  const d=landDraft;if(!d||d.base!==host.view())return;
  try{const {point}=landDrawPoint(screen);
   if(d.shared){finishSharedEdge(d,point);return;}
   if(d.points.length>=NW_LIMITS.vertices)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Ring vertex limit reached',{},'editor');
   if(d.points.some(p=>p.x===point.x&&p.y===point.y)){status('Choose a distinct vertex; E closes the ring for review',true);return;}
   d.points.push(point);d.hover=null;clearDiagnostic();paint();
  }catch(error){reportError(error);paint();}
 }
 function paintLandDraft(width,height){
  const d=landDraft;
  el('nw-land-draw-start').disabled=!!d||!!review||!!gesture||!!roadDraft||!!insertionDraft||!!stampDraft;
  for(const id of ['nw-land-draw-hole','nw-land-draw-part','nw-land-draw-review','nw-land-draw-back'])el(id).disabled=!d||!!d.brush||!!gesture||!!d.shared||!!d.append&&['nw-land-draw-hole','nw-land-draw-part'].includes(id);
  paintDraftControls.hidden=!d?.groundPaint&&!d?.brush;
  for(const button of [paintDraftHole,paintDraftPart,paintDraftBack,paintDraftReview])button.hidden=!!d?.brush;
  paintDraftHole.disabled=paintDraftPart.disabled=!d?.groundPaint||d.append||!!gesture;
  paintDraftBack.disabled=!d?.points.length||!!gesture;
  paintDraftReview.disabled=!!gesture;
  if(!d||d.base!==host.view())return;
  if(d.brush){paintGroundBrush(d,width,height);return;}
  if(d.shared){
   const line=(cut,color,dashed)=>{const a=d.axis==='x'?{x:cut,y:d.lo}:{x:d.lo,y:cut},b=d.axis==='x'?{x:cut,y:d.hi}:{x:d.hi,y:cut},p=nwWorldToScreen(a,camera,width,height),q=nwWorldToScreen(b,camera,width,height);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash(dashed?[5,3]:[]);ctx.stroke();};
   ctx.save();line(d.old,'#888888',true);if(d.hover)line(d.hover.point[d.axis],'#087b83',false);ctx.restore();
   el('nw-preview-label').textContent='LIVE — shared edge · click to review';el('nw-live-feedback').textContent=d.axis.toUpperCase()+' coordinate · '+(d.hover?d.hover.point[d.axis].toFixed(3)+' m':'choose position')+' · unvalidated';return;
  }
  const xy=p=>nwWorldToScreen(p,camera,width,height),trace=(points,close)=>{if(!points.length)return;const first=xy(points[0]);ctx.moveTo(first.x,first.y);for(const v of points.slice(1)){const q=xy(v);ctx.lineTo(q.x,q.y);}if(close)ctx.closePath();};
  ctx.save();ctx.strokeStyle='#087b83';ctx.fillStyle='rgba(8,123,131,.15)';ctx.lineWidth=2;
  for(const p of d.polygons){ctx.beginPath();trace(p.outer,true);for(const h of p.holes)trace(h,true);ctx.fill('evenodd');ctx.stroke();}
  const points=[...d.points,...(d.hover?[d.hover.point]:[])];if(d.river&&points.length>=2){try{const banks=nwConstructRiverBanks(points,d.width);ctx.beginPath();for(const p of banks.polygons)trace(p.outer,true);ctx.fillStyle='rgba(70,157,200,.3)';ctx.fill('evenodd');ctx.stroke();}catch{ctx.strokeStyle='#ac3f35';}}ctx.beginPath();trace(points,points.length>=3);ctx.setLineDash([5,3]);ctx.stroke();ctx.setLineDash([]);
  for(const v of d.points){const p=xy(v);ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.restore();if(d.hover?.hit)nwDrawSnap(ctx,d.hover.hit,camera,width,height);
  el('nw-preview-label').textContent=d.groundPaint?'LIVE — ground paint · E reviews':'LIVE — land drawing · E reviews';
  el('nw-live-feedback').textContent=d.kind+' · '+(d.append?(d.ring==='hole'?'adding hole to polygon '+(d.holePolygonIndex+1):'adding separate part'):d.ring+' ring')+' · '+d.points.length+' vertices · '+d.polygons.length+' existing/finished parts · unvalidated';
 }
 function paintRoadDraft(width,height){
  if(!roadDraft||roadDraft.base!==host.view())return;
  const {points,hover}=roadDraft,xy=p=>nwWorldToScreen(p,camera,width,height);
  ctx.save();ctx.strokeStyle='#087b83';ctx.fillStyle='#86d4eb';ctx.lineCap='round';ctx.lineJoin='round';
  if(points.length&&(points.length>1||hover)){
   ctx.beginPath();const p=xy(points[0]);ctx.moveTo(p.x,p.y);
   for(const v of [...points.slice(1),...(hover?[hover.point]:[])]){const q=xy(v);ctx.lineTo(q.x,q.y);}
   ctx.globalAlpha=.75;ctx.lineWidth=Math.max(2,roadDraft.width*camera.zoom);ctx.stroke();ctx.globalAlpha=1;
  }
  for(const v of points){const p=xy(v);ctx.beginPath();ctx.arc(p.x,p.y,6,0,2*Math.PI);ctx.fill();ctx.lineWidth=2;ctx.stroke();}
  ctx.restore();
  if(hover?.node.junctionId)nwDrawSnap(ctx,{kind:'connect junction',target:hover.point},camera,width,height);
  else if(hover?.roadId)nwDrawSnap(ctx,{kind:'connect road',target:hover.point},camera,width,height);
  el('nw-live-feedback').textContent='Road draft · '+points.length+' nodes · '+roadDraft.width+' m width · unvalidated'+(hover?.node.junctionId?' · connect junction':hover?.roadId?' · connect road':'')+' · E reviews · Backspace removes last';
  el('nw-preview-label').textContent='LIVE — road drawing · E reviews';
 }
 function selectionHits(point){
  const view=host.view();if(!view||!camera||!point)return [];
  if(pickView!==view){pickView=view;pickIds=new Set(view.document.project.world.entities.map(e=>e.id));}
  const {width,height}=dimensions(),p=nwScreenToWorld(point,camera,width,height);
  // Match visible review geometry, but never select preview-only creations.
  const allowed=adminAllowed(view);
  return nwPickNativeCandidates(layerPlan(review?.plan||view.plan),p,camera,el('nw-kind').value).filter(h=>pickIds.has(h.id)&&allowed.has(h.id));
 }
 function queueHover(point){
  hoverPoint=point;if(gesture||hoverFrame!==null)return;
  hoverFrame=win.requestAnimationFrame(()=>{
   hoverFrame=null;if(gesture||!hoverPoint)return;
   const previous=hoverId;let hits=[];
   if(guidesVisible()&&!moveKey&&camera&&host.view()){
    const bridgeHandle=nwPickBridgeHandle(bridgeWidgetLayout(),hoverPoint);if(bridgeHandle){hoverId=null;el('nw-hover').textContent=bridgeHandle.kind==='width'?'Bridge width · drag sideways · release to Review':(bridgeHandle.internal?'Section '+(bridgeHandle.intervalIndex+1)+' '+bridgeHandle.kind+' · shorten to separate bridge sections · release to Review':'Bridge '+bridgeHandle.kind+' · drag along its road or path · release to Review');canvas.style.cursor='grab';return;}
    const {width,height}=dimensions(),layout=visibleAreaHandles(host.view(),width,height),h=nwPickAreaHandle(layout,hoverPoint,9,workbench.handleMode());
    if(h&&(h.kind!=='pivot'||layout.handles.some(v=>v.kind==='rotate'||v.kind==='scale'))){
     hoverId=null;
     el('nw-hover').textContent=h.kind==='pivot'?(review?'Pivot · finish or discard the current edit first':'Pivot · drag to set rotation/scale center · double-click to reset'):h.kind==='rotate'?'Rotate · drag around pivot':h.kind==='move'?'Move · drag along '+h.axis.toUpperCase()+' axis':(h.edge||h.boundaryKey)?'Expand or contract this boundary · drag perpendicular to edge':'Expand or contract two adjacent boundaries · drag corner'+(layout.localFrame?' · building axes':'');
     canvas.style.cursor=h.kind==='pivot'||h.kind==='move'?'grab':h.kind==='rotate'?'crosshair':h.boundaryKey?'move':h.edge?(['e','w'].includes(h.edge)?'ew-resize':'ns-resize'):['ne','sw'].includes(h.corner)?'nesw-resize':'nwse-resize';
     if(previous&&!selectedIds.includes(previous))paint();
     return;
    }
   }
   try{hits=selectionHits(hoverPoint);}catch{ /* A bounded inspection refusal is not an edit failure. */ }
   hoverId=hits[0]?.id||null;
   el('nw-hover').textContent=hits.length?'Hover: '+hits[0].kind+(hits.length>1?' · '+hits.length+' overlapping · '+nwPreferenceLabel(editorPreferences.keys.cycle)+' to cycle':''):'';
   canvas.style.cursor=hoverId?'pointer':'crosshair';
   if(previous!==hoverId&&(previous&&!selectedIds.includes(previous)||hoverId&&!selectedIds.includes(hoverId)))paint();
  });
 }
 function selectAt(point,cycle=false,toggle=false){
  if(vertexMode()!=='off')return;
  const hits=selectionHits(point);
  if((cycle||toggle)&&!hits.length)return;
  
  const id=cycle?nwNextOverlap(hits,selectedIds):hits[0]?.id||null;
  if(toggle)inspectSelection(nwSelectionIds(selectedIds,[id],'toggle'));
  else if(id!==selectedId||selectedIds.length>1||!review&&!cycle)inspect(id);
  queueHover(point);
 }
 function selectBox(g){
  if(vertexMode()!=='off')return;
  const {width,height}=dimensions(),a=nwScreenToWorld(g.start,g.camera,width,height),b=nwScreenToWorld(g.end,g.camera,width,height);
  const ids=new Set(g.base.document.project.world.entities.map(e=>e.id));
  const allowed=adminAllowed(g.base,g.kind),hits=nwBoxNativeCandidates(layerPlan(review?.plan||g.base.plan),a,b,g.kind).filter(h=>ids.has(h.id)&&allowed.has(h.id));
  if(hits.length)inspectSelection(nwSelectionIds(selectedIds,hits.map(h=>h.id),'add'));
  else paint();
 }
 function dropGesture(restore=true){
  const g=gesture;gesture=null;el('nw-live-feedback').textContent='';
  if(frame!==null){win.cancelAnimationFrame(frame);frame=null;}
  if(g&&canvas.hasPointerCapture(g.id))canvas.releasePointerCapture(g.id);
  if(g?.pivotDrag&&restore)syncPivot(g.priorPivot?.pivot);
  else if(g?.transform&&restore){el(g.field).value=g.previousValue;el('nw-preview-label').textContent='Accepted city';}
  else if(g?.edit&&restore){el('nw-dx').value=g.previous.dx;el('nw-dy').value=g.previous.dy;el('nw-preview-label').textContent='Accepted city';}
  return g;
 }
 function showFacts(){const s=host.factStats();el('nw-facts').textContent='Runtime facts: '+s.entries+' · hits '+s.hits+' · avoided '+s.avoidedWork+' work · cache overhead '+s.overheadWork+' work';}
 function clearReview(){imagery?.cancelDrawing();collection?.cancelPlacement();bridgePick=null;stampDraft=null;insertionDraft=null;el('nw-insert-panel').hidden=true;landDraft=null;roadDraft=null;roadContextPoint=null;weldPick=null;adminCloseMenu();if(surveyMode!=='off')surveyReset(true);clearDiagnostic();clearHover();dropGesture();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';el('nw-preview-label').textContent='Accepted city';}
 function syncHistory(){const h=host.history();el('nw-undo').disabled=!!review||!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft)||!h.undo;el('nw-redo').disabled=!!review||!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft)||!h.redo;el('nw-history').textContent=h.undo+' undo · '+h.redo+' redo (max '+h.limit+')';}
 function syncClearanceOption(kind=el('nw-selected-kind').textContent){
  if(groupMode){el('nw-adaptive').disabled=!groupClearance||!el('nw-unified').checked;if(el('nw-adaptive').disabled)el('nw-adaptive').checked=false;el('nw-reconstruct').disabled=true;el('nw-reconstruct').checked=false;return;}
  el('nw-adaptive').disabled=kind!=='building'&&(!['road','junction'].includes(kind)||!el('nw-unified').checked);
  if(el('nw-adaptive').disabled)el('nw-adaptive').checked=false;
  el('nw-reconstruct').disabled=!['road','junction'].includes(kind)||!el('nw-unified').checked||!el('nw-adaptive').checked;
  if(el('nw-reconstruct').disabled)el('nw-reconstruct').checked=false;
 }
 function showDetails(info){
  const root=el('nw-details');root.replaceChildren();
  if(!info){root.textContent='Click the map or choose an entity.';return;}
  const add=(label,value)=>{
   const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent=label;dd.textContent=String(value);root.append(dt,dd);
  };
  const g=info.geometry,p=info.payload,fmt=n=>Number(n.toFixed(3)).toString(),point=q=>fmt(q.x)+' m, '+fmt(q.y)+' m';
  add('Origin',info.origin);
  if(g.position)add('Position',point(g.position));
  if(g.transform){add('Position',point(g.transform));add('Rotation',fmt(g.transform.rotation*180/Math.PI)+'°');}
  if(g.polygons){add('Footprint',g.polygons.length+' polygon(s), '+g.polygons.reduce((n,q)=>n+q.outer.length,0)+' outer vertices');}
  if(g.interior)add('Interior control points',g.interior.length);
  if(g.points)add('Path points',g.points.length);
  if(p.name)add('Name',p.name);if(p.waterKind)add('Water type',p.waterKind);if(p.deckWidth!==undefined)add('Deck width',fmt(p.deckWidth)+' m');if(g.intervals)for(const [k,i] of g.intervals.entries())add('Carrier '+(k+1),i.carrierId+' · '+fmt(i.fromDistance)+' → '+fmt(i.toDistance)+' m');
  if(p.width!==undefined)add('Width',fmt(p.width)+' m');
  if(p.height!==undefined)add('Height',fmt(p.height)+' m');
  if(p.functionalClass)add('Function',p.functionalClass);
  if(p.functionalClass==='access-required'){
   const connected=info.relations.some(r=>r.kind==='access-binding'&&r.direction==='out');
   add('Pedestrian access',connected?'Connected':'Disconnected — access required');
   const dt=doc.createElement('dt'),dd=doc.createElement('dd');dt.textContent='Access service';
   for(const [operation,label] of connected?[['access-disconnect','Disconnect access'],['access-regenerate','Regenerate access']]:[['access-reconnect','Reconnect access']]){
    const button=doc.createElement('button');button.type='button';button.dataset.nwAccessService=operation;button.textContent=label;
    button.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation,targetId:info.id});}catch(error){reportError(error);}});
    dd.append(button,doc.createTextNode(' '));
   }
   if(connected){
    const transfer=doc.createElement('button');transfer.type='button';transfer.dataset.nwAccessService='access-regenerate-transfer';transfer.textContent='Regenerate and transfer direct rules';
    transfer.title='Request explicit transfer of direct access rules to their corresponding replacement records; locks and permissions still apply.';
    transfer.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'access-regenerate',targetId:info.id,transferPolicy:true});}catch(error){reportError(error);}});
    dd.append(transfer);
   }
   root.append(dt,dd);
  }
  if(p.class)add('Class',p.class);
  if(p.role)add('Role',p.role);
  if(p.rights)add('Rights',p.rights);
  if(p.startId)add('Start junction',p.startId);
  if(p.endId)add('End junction',p.endId);
  if(['parcel','region','settlement'].includes(info.kind)){
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),query=doc.createElement('button'),summary=doc.createElement('span'),select=doc.createElement('button');
   dt.textContent='Geographic census';query.type='button';query.textContent='Count occupants';query.dataset.nwCensus='query';select.type='button';select.textContent='Select occupying buildings';select.dataset.nwCensus='select';select.disabled=true;
   let result=null;
   query.addEventListener('click',()=>{if(review||gesture)return;try{
    result=integration.api.world.getLandCensus(info.id);const c=result.counts;
    summary.textContent=c.occupied+' occupying buildings ('+c.contained+' contained, '+c.partialOverlap+' partial), '+c.boundaryContact+' boundary-only; roads: '+c.roadCenterlineContact+' centerline / '+c.roadCorridorContact+' corridor contacts; revision '+result.revision;
    select.disabled=!c.occupied;
   }catch(e){result=null;select.disabled=true;summary.textContent='Census unavailable: '+String(e.message).slice(0,200);}});
   select.addEventListener('click',()=>{if(!selectionUnlocked()||review||gesture||!result||host.view().revision!==result.revision||selectedId!==info.id)return;inspectSelection(result.buildings.filter(b=>['contained','partial-overlap'].includes(b.classification)).map(b=>b.id));});
   dd.append(query,doc.createTextNode(' '),summary,doc.createTextNode(' '),select);root.append(dt,dd);
  }
  {
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),query=doc.createElement('button'),output=doc.createElement('pre');
   dt.textContent='Effective authority';query.type='button';query.textContent='Explain permissions';query.dataset.nwAuthorityAudit='query';output.dataset.nwAuthorityAudit='result';output.style.whiteSpace='pre-wrap';output.style.overflowWrap='anywhere';
   query.addEventListener('click',()=>{if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft)return;try{
    const r=integration.api.world.getAuthorityAudit(info.id);
    output.textContent=['Accepted revision '+r.revision,'Administrative scopes: '+(r.scopes.join(', ')||'none'),...r.decisions.map(d=>d.actor+' '+d.action+': '+(d.allowedWithoutOptIn?'allow':d.allowedWithDefaultAllowance?'conditional default':'deny')+' ('+d.reason+(d.sources.length?' · '+d.sources.join(', '):'')+')')].join('\n');
   }catch(e){output.textContent='Authority audit unavailable: '+String(e.message).slice(0,200);}});
   dd.append(query,output);root.append(dt,dd);
  }
  {
   const w=host.view().document.project.world,dt=doc.createElement('dt'),dd=doc.createElement('dd'),kind=doc.createElement('select'),destination=doc.createElement('select'),existing=doc.createElement('select');
   dt.textContent='Administrative links';kind.dataset.nwAdmin='kind';destination.dataset.nwAdmin='destination';existing.dataset.nwAdmin='existing';
   const option=(select,value,label)=>{const q=doc.createElement('option');q.value=value;q.textContent=label;select.append(q);};
   option(kind,'admin-owner','Owner');option(kind,'member-of','Membership');option(destination,'','Choose destination');option(existing,'','Choose outgoing link');
   for(const e of w.entities)if(e.id!==info.id&&['region','settlement'].includes(e.kind))option(destination,e.id,e.kind+' '+e.id);
   for(const r of w.relations)if(r.sourceId===info.id&&['admin-owner','member-of'].includes(r.kind))option(existing,r.id,r.kind+' → '+r.targetId);
   const action=(name,label,make)=>{const b=doc.createElement('button');b.type='button';b.dataset.nwAdmin=name;b.textContent=label;b.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest(make());}catch(e){reportError(e);}});return b;};
   dd.append(kind,destination,action('attach','Review attach',()=>({operation:'admin-attach',sourceId:info.id,targetId:destination.value,relationKind:kind.value})),existing,action('reassign','Review reassign',()=>({operation:'admin-reassign',relationId:existing.value,targetId:destination.value})),action('detach','Review detach',()=>({operation:'admin-detach',relationId:existing.value})));root.append(dt,dd);
  }
  {
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),panel=doc.createElement('details'),summary=doc.createElement('summary');dt.textContent='Royal Law';summary.textContent='Permissions and safe lifecycle';panel.append(summary);panel.dataset.nwLaw='panel';
   let built=false;panel.addEventListener('toggle',()=>{if(!panel.open||built)return;built=true;
   const w=host.view().document.project.world,record=w.entities.find(e=>e.id===info.id),make=(tag,name)=>{const e=doc.createElement(tag);e.dataset.nwLaw=name;return e;},option=(e,v,t)=>{const o=doc.createElement('option');o.value=v;o.textContent=t;e.append(o);};
   const mode=make('select','recovery');mode.setAttribute('aria-label','Automated recovery preset');for(const [v,t]of [['protect','Protect from automation'],['adapt','Allow automated adaptation'],['inherit','Inherit automated permissions']])option(mode,v,t);mode.value=record?.origin==='generated'?'adapt':'protect';
   const preset=make('button','preset');preset.type='button';preset.textContent='Review recovery preset';preset.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'policy',kind:'recovery-preset',targetId:info.id,mode:mode.value});}catch(e){reportError(e);}});
   const note=make('small','recommendation');note.textContent='Origin suggests a preset; explicit rules and hard locks govern. Manual permissions stay unchanged.';panel.append(mode,preset,note);
   const op=make('select','operation'),dest=make('select','destination'),relation=make('select','relation'),kind=make('select','kind');op.setAttribute('aria-label','Administrative operation');dest.setAttribute('aria-label','Administrative destination');relation.setAttribute('aria-label','Outgoing administrative link');kind.setAttribute('aria-label','Administrative relation kind');
   for(const [v,t]of [['admin-attach','Attach'],['admin-reassign','Reassign'],['admin-detach','Detach']])option(op,v,t);option(kind,'member-of','Membership');option(kind,'admin-owner','Owner');option(dest,'','Choose destination');option(relation,'','Choose outgoing link');
   for(const e of w.entities)if(e.id!==info.id&&['region','settlement'].includes(e.kind))option(dest,e.id,e.kind+' '+e.id);
   for(const r of w.relations)if(r.sourceId===info.id&&['admin-owner','member-of'].includes(r.kind))option(relation,r.id,r.kind+' → '+r.targetId);
   const request=()=>op.value==='admin-attach'?{operation:op.value,sourceId:info.id,targetId:dest.value,relationKind:kind.value}:{operation:op.value,relationId:relation.value,...(op.value==='admin-reassign'?{targetId:dest.value}:{})};
   const impact=make('button','impact'),transfer=make('button','transfer'),out=make('pre','impact-result');impact.type=transfer.type='button';impact.textContent='Preview permission impact';transfer.textContent='Review preserving transfer';out.style.whiteSpace='pre-wrap';out.style.overflowWrap='anywhere';
   impact.addEventListener('click',()=>{if(review||gesture)return;try{const r=integration.api.world.getAdministrativeImpact(request());out.textContent=['Revision '+r.revision+' · '+(r.authorityPreserved?'Permissions preserved':'Permissions would change'),r.records.length+' affected records; '+r.changedDecisions+' changed decisions',...r.records.slice(0,20).map(x=>x.id+': '+(x.changes.length?x.changes.length+' changed permission decisions':'same permissions, different scopes')),...(r.records.length>20?['Additional records are available through the API.']:[]),'Read-only explanation; this does not authorize Apply.'].join('\n');}catch(e){out.textContent=String(e.message);}});
   transfer.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({...request(),preserveAuthority:true});}catch(e){reportError(e);}});panel.append(op,kind,dest,relation,impact,transfer,out);
   if(info.kind==='parcel'){
    const axis=make('select','axis'),cut=make('input','cut'),other=make('select','other');option(axis,'x','Split X');option(axis,'y','Split Y');cut.type='number';cut.step='any';cut.setAttribute('aria-label','Policy-preserving split coordinate');other.setAttribute('aria-label','Policy-preserving merge parcel');option(other,'','Choose adjacent parcel');for(const e of w.entities)if(e.kind==='parcel'&&e.id!==info.id)option(other,e.id,e.id);
    const split=make('button','split'),merge=make('button','merge');split.type=merge.type='button';split.textContent='Review split with policies';merge.textContent='Review merge with policies';split.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'land-split',targetId:info.id,axis:axis.value,cut:Number(cut.value),policyLineage:'preserve'});}catch(e){reportError(e);}});merge.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'land-merge',targetId:info.id,otherId:other.value,policyLineage:'preserve'});}catch(e){reportError(e);}});panel.append(axis,cut,split,other,merge);
   }
   if(['region','settlement'].includes(info.kind)){const retire=make('button','retire');retire.type='button';retire.textContent='Review retirement preserving permissions';retire.addEventListener('click',()=>{if(review||gesture)return;try{previewEditorRequest({operation:'container-retire',targetId:info.id,policyLineage:'preserve'});}catch(e){reportError(e);}});panel.append(retire);}
   });
   dd.append(panel);root.append(dt,dd);
  }
  if(info.kind==='parcel'){
   const w=host.view().document.project.world,dt=doc.createElement('dt'),dd=doc.createElement('dd'),other=doc.createElement('select'),cut=doc.createElement('input');
   dt.textContent='Land consolidation';other.dataset.nwLandPair='other';cut.dataset.nwLandPair='cut';cut.type='number';cut.step='any';cut.placeholder='New shared edge (m)';cut.setAttribute('aria-label','New shared edge coordinate in metres');
   const placeholder=doc.createElement('option');placeholder.value='';placeholder.textContent='Choose adjacent parcel';other.append(placeholder);
   for(const e of w.entities)if(e.kind==='parcel'&&e.id!==info.id){const q=doc.createElement('option');q.value=e.id;q.textContent=e.id;other.append(q);}
   const action=(operation,label)=>{const b=doc.createElement('button');b.type='button';b.dataset.nwLandPair=operation;b.textContent=label;b.addEventListener('click',()=>{if(review||gesture)return;try{
    if(operation==='land-shared-edge'&&!cut.value.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter shared edge coordinate',{},'editor');
    previewEditorRequest({operation,targetId:info.id,otherId:other.value,...(operation==='land-shared-edge'?{cut:Number(cut.value)}:{})});
   }catch(e){reportError(e);}});return b;};
   const pick=doc.createElement('button');pick.type='button';pick.dataset.nwLandPair='map';pick.textContent='Place shared edge on map';pick.addEventListener('click',()=>startSharedEdgePick(info.id,other.value));
   dd.append(other,action('land-merge','Review merge (keep selected ID)'),cut,action('land-shared-edge','Review shared edge'),pick);root.append(dt,dd);
  }
  if(['parcel','region','settlement'].includes(info.kind)){
   const dt=doc.createElement('dt'),dd=doc.createElement('dd'),button=doc.createElement('button');dt.textContent='Boundary editing';button.type='button';button.textContent='Edit boundary vertices';button.dataset.nwBoundaryEdit='vertices';button.addEventListener('click',()=>{if(review||gesture||landDraft||roadDraft||insertionDraft||stampDraft)return;workbench.activate('vertices');el('nw-vertex-mode').value='points';vertexKeys=[];syncVertexOptions();paint();});dd.append(button);root.append(dt,dd);
  }
  add('Relationships',info.relations.length);
  for(const rel of info.relations)add(rel.kind,(rel.direction==='out'?'To ':'From ')+rel.otherId);
  add('Locks',info.locks.length?info.locks.join(', '):'None');
  add('Rules',info.rules.length?info.rules.map(r=>r.actor+' · '+r.action+' · '+r.decision).join('; '):'None');
 }
 function inspect(id){inspectSelection(id?[id]:[]);}
 function inspectSelection(ids,priorSelection=selectedIds){
  clearReview();
  const view=host.view(),entities=view?.document.project.world.entities||[],byId=new Map(entities.map(e=>[e.id,e]));
  selectedIds=nwSelectionIds([],ids).filter(id=>byId.has(id));if(selectedIds.length!==priorSelection.length||selectedIds.some(id=>!priorSelection.includes(id))){el('nw-vertex-mode').value='off';syncPivot(null);}el('nw-survey-selection-result').textContent='';
  // Explicit selection (dropdown, recalled group or API) can reveal its
  // layers. Picking and bulk operations never select hidden geometry.
  adminReveal(selectedIds,view);
  const group=selectedIds.length>1,id=selectedIds.length===1?selectedIds[0]:null,info=id?nwInspectEntity(view.document.project,id):null;
  const roots=selectedIds.map(id=>byId.get(id));inspectorInfo=info;inspectorRoots=roots;
  groupMovable=group&&roots.every(e=>['parcel','building','road','junction','region','settlement'].includes(e.kind));
  groupClearance=groupMovable&&roots.some(e=>['building','road','junction'].includes(e.kind));
  if(group&&!groupMode)previousUnified=el('nw-unified').checked;
  if(groupMode&&!group)el('nw-unified').checked=previousUnified;
  if(group||groupMode){el('nw-adaptive').checked=false;el('nw-reconstruct').checked=false;}
  groupMode=group;el('nw-unified').disabled=group&&!groupMovable;if(group)el('nw-unified').checked=true;
  selectedId=info?.id||null;el('nw-entity').value=selectedId||'';
  el('nw-selection-count').textContent=String(selectedIds.length)+' selected';
  const counts=new Map();for(const id of selectedIds){const kind=byId.get(id).kind;counts.set(kind,(counts.get(kind)||0)+1);}
  el('nw-selection-summary').textContent=group?[...counts].map(([k,n])=>n+' '+k).join(' · ')+(groupMovable?' — group translation':' — unsupported group translation'):'';
  for(const field of ['nw-land-load','nw-land-preview','nw-road-create','nw-junction-create'])el(field).disabled=group;
  el('nw-selected-kind').textContent=group?'Multiple selection':info?info.kind:'No selection';
  el('nw-selected-id').textContent=info?.id||'';
  showDetails(info);syncCompactBridge(info);if(group)el('nw-details').textContent='Multiple selection · select one object to inspect its individual properties.';
  el('nw-preview').disabled=group?!groupMovable:!info||!['parcel','building','road','junction','region','settlement','waterBody'].includes(info.kind);
  el('nw-rotate').disabled=!roots.length||roots.some(e=>!['parcel','building','road','junction','region','settlement','waterBody','bridgeSpan'].includes(e.kind))||roots.length===1&&roots[0].kind==='junction';
  el('nw-rotation-clearance').checked=false;
   const areaOnly=roots.length>0&&roots.every(e=>['parcel','building'].includes(e.kind)),scalable=roots.length>0&&roots.every(e=>['parcel','building','region','settlement'].includes(e.kind));
   el('nw-formation-preview').disabled=!areaOnly||roots.length<2||roots.length>12;
   for(const id of ['nw-copy','nw-duplicate'])el(id).disabled=!scalable||roots.length>NW_LIMITS.entities;
   for(const id of ['nw-mirror-x','nw-mirror-y'])el(id).disabled=!areaOnly||roots.length>NW_LIMITS.entities;
   syncClipboard(view);
  el('nw-resize').disabled=!scalable||group;
   el('nw-group-scale').disabled=!scalable||!group;
   el('nw-spacing-scale').disabled=!areaOnly||!group;
   el('nw-scale-factor').disabled=!scalable;
   for(const id of ['nw-scale-space','nw-scale-x','nw-scale-y','nw-axis-scale'])el(id).disabled=!scalable;
   const localOption=el('nw-scale-space').querySelector('option[value=local]');localOption.disabled=info?.kind!=='building';if(localOption.disabled)el('nw-scale-space').value='world';
  el('nw-retire').disabled=group?!roots.every(e=>['parcel','building','road','junction'].includes(e.kind)):!info||!['parcel','building','region','settlement'].includes(info.kind);
  el('nw-road-retire').disabled=info?.kind!=='road';
  el('nw-road-split').disabled=info?.kind!=='road';el('nw-road-crossroads').disabled=info?.kind!=='road';
  el('nw-road-edit-width').disabled=info?.kind!=='road';el('nw-road-width-preview').disabled=info?.kind!=='road';
  el('nw-road-edit-width').value=info?.kind==='road'?String(info.payload.width):'';
  el('nw-road-interior').disabled=info?.kind!=='road';el('nw-road-reshape').disabled=info?.kind!=='road';
  el('nw-road-interior').value=info?.kind==='road'?info.geometry.interior.map(p=>p.x+', '+p.y).join('\n'):'';
  el('nw-junction-retire').disabled=info?.kind!=='junction';el('nw-road-merge').disabled=info?.kind!=='junction';
  syncClearanceOption(info?.kind);
  el('nw-access-repair').disabled=info?.kind!=='building'||info?.payload?.functionalClass!=='access-required';if(el('nw-access-repair').disabled)el('nw-access-repair').checked=false;
  const policyTarget=el('nw-policy-target'),options=[];
  if(info){for(const [id,label] of [[info.id,info.kind],...info.relations.map(r=>[r.id,r.kind])]){const o=doc.createElement('option');o.value=id;o.textContent=label+' · '+id.slice(id.lastIndexOf(':')+1);options.push(o);}}
  policyTarget.replaceChildren(...options);el('nw-policy-rule').disabled=!info;el('nw-policy-lock').disabled=!info;refreshAuthority();
  if(workbench.active()==='road-shape'&&info?.kind!=='road'||workbench.active()==='vertices'&&!['parcel','building','accessPath','region','settlement'].includes(info?.kind))el('nw-vertex-mode').value='off';
  syncFrontage(view);syncVertex(view);syncHistory();adminSync(view);collection?.sync();imagery?.sync();paint();
 }
 // Reconcile labels/order while retaining unchanged option nodes. Every accepted
 // view still rebuilds its semantic rows;selection and inspector refresh normally.
 function syncAcceptedOptions(select,rows){
  const prior=new Map([...select.children].map(option=>[option.value,option]));
  const options=rows.map(([value,label])=>{
   const option=prior.get(value)||doc.createElement('option');
   if(option.textContent!==label)option.textContent=label;if(option.value!==value)option.value=value;
   return option;
  });
  // Initial imports and different worlds still use one bulk insertion.
  if(options.reduce((n,option)=>n+(option.parentElement===select),0)<options.length/2)select.replaceChildren(...options);
  else{
   // Remove obsolete nodes before aligning survivors:Undo must not move
   // every following option past a deleted copy.
   const wanted=new Set(options);for(const option of prior.values())if(!wanted.has(option))option.remove();
   for(let i=0;i<options.length;i++)if(select.children[i]!==options[i])select.insertBefore(options[i],select.children[i]||null);
   while(select.children.length>options.length)select.lastElementChild.remove();
  }
  select.value='';
 }
 function show(view,keep=false,nextSelection=null){
  collection?.refresh();surveyReset(true);savedGroups.adopt(view.session);adminCloseMenu();layerCache=null;filterCache=null;
  const priorIds=selectedIds;
  const w=view.document.project.world,counts={};for(const e of w.entities)counts[e.kind]=(counts[e.kind]||0)+1;
  disconnectedIds=view.plan.areas.filter(a=>a.kind==='building'&&a.disconnected).map(a=>a.id).sort();
  const nextDisconnected=el('nw-next-disconnected');nextDisconnected.textContent=disconnectedIds.length+' disconnected'+(disconnectedIds.length?' · Find next':'');nextDisconnected.dataset.count=String(disconnectedIds.length);
  el('nw-title').textContent=w.name;
  el('nw-counts').textContent=(counts.road||0)+' roads · '+(counts.building||0)+' buildings · '+(counts.parcel||0)+' parcels';
  el('nw-identity').textContent=w.id;
  el('nw-revision').textContent=String(view.revision);
  const v=view.document.workspace?.view;
  if(!keep){camera=v&&!v.fitOnLoad?{...v.camera}:null;canvasCenter=null;layoutFitPending=false;}gesture=null;selectedId=null;selectedIds=[];
  const list=el('nw-entity'),entities=w.entities.filter(e=>!['assetDefinition','imageResource'].includes(e.kind)).sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.id<b.id?-1:a.id>b.id?1:0);
  syncAcceptedOptions(list,[['','No selection'],...entities.map(e=>[e.id,e.kind+' · '+e.id.slice(e.id.lastIndexOf(':')+1)])]);
  for(const field of ['nw-road-start','nw-road-end']){
   const select=el(field),prior=select.value,rows=[['','Choose junction']];
   for(const e of entities)if(e.kind==='junction')rows.push([e.id,'Junction '+e.id.slice(e.id.lastIndexOf(':')+1)+' · '+e.geometry.position.x+', '+e.geometry.position.y]);
   syncAcceptedOptions(select,rows);if(keep&&rows.some(([value])=>value===prior))select.value=prior;
  }
  if(!keep)syncPivot(null);inspectSelection(nextSelection??(keep?priorIds:[]),keep?priorIds:[]);
 }
 function archiveText(bytes){
  if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>NW_ARCHIVE_LIMITS.bytes)throw new NwDiagnosticError('INVALID_INPUT','Native archive: file byte limit',{},'archive');
  try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{throw new NwDiagnosticError('INVALID_INPUT','Native archive: invalid UTF-8',{},'archive');}
 }
 // The host publishes immutable views. Camera and layout belong to the workspace.
 // Compare authored domains only at a replacement boundary, including after Undo.
 let original=null,starting=true,decision=null;
 const prompt=doc.createElement('dialog'),question=doc.createElement('h2'),warning=doc.createElement('p');
 prompt.id='nw-replace';question.id='nw-replace-title';prompt.setAttribute('aria-labelledby',question.id);
 warning.textContent='Continuing discards this city’s history and pending work. Save a copy downloads the accepted revision and keeps this city open.';
 prompt.append(question,warning);
 function choice(id,label){
  const button=doc.createElement('button');button.type='button';button.id='nw-replace-'+id;button.textContent=label;prompt.append(button);return button;
 }
 const stay=choice('cancel','Cancel'),copy=choice('save','Save a copy'),discard=choice('discard','Discard and continue');
 stay.autofocus=true;doc.body.append(prompt);
 function dismiss(){decision=null;if(prompt.open)prompt.close();}
 prompt.addEventListener('cancel',dismiss);
 prompt.addEventListener('close',()=>{if(!prompt.open)decision=null;});
 // Tool panels intercept outside clicks at document capture. Only the active
 // replacement dialog owns these buttons, including keyboard activation.
 win.addEventListener('click',event=>{
  const button=event.target;
  if(!prompt.open||![stay,copy,discard].includes(button))return;
  event.stopPropagation();
  const run=decision;dismiss();
  if(button===copy)saveCopy();
  else if(button===discard&&run)run();
 },true);
 function pendingWork(){
  return !!(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft||bridgePick||weldPick||
   imagery?.drawing||scatterEditor?.pending||matchingEditor?.dirty||appearanceEditor?.draftActive||
   artworkEditor?.draftActive||themeEditor?.draftActive||artworkImporter?.draftActive||
   presetEditor?.draftActive||presetUpdatesEditor?.draftActive||artworkUpdatesEditor?.draftActive||
   groundPaint?.open||paletteDesk?.open);
 }
 function protectedWork(view){
  if(!view)return false;
  if(pendingWork()||!original||original.session!==view.session)return true;
  const current=view.document,prior=original.document;
  if(current===prior)return false;
  // Replay can reorder records. Use the same indexed validation as Open.
  if(!host.matchesProject(prior.project))return true;
  return [...new Set([...Object.keys(current),...Object.keys(prior)])].some(key=>
   !['project','workspace','savedAt'].includes(key)&&current[key]!==prior[key]&&JSON.stringify(current[key])!==JSON.stringify(prior[key]));
 }
 // Invalidate an outstanding read even if a draft is edited and then cancelled.
 function invalidate(e){if(e.target!==picker&&!prompt.contains(e.target))openRequest++;}
 for(const type of ['input','change','pointerdown','keydown'])doc.addEventListener(type,invalidate,true);
 function beginReplacement(){
  dismiss();
  const serial=++openRequest,view=host.view(),pending=pendingWork();
  return ()=>serial===openRequest&&host.view()===view&&!review&&!gesture&&pendingWork()===pending;
 }
 function replaceCity(current,action,commit,bytes=null,fail=reportError){
  if(!current())return;
  const run=()=>{
   if(!current()){status('City or request changed. Try again.');return;}
   openRequest++;
   try{commit();}catch(error){fail(error);}
  };
  if(!protectedWork(host.view()))return run();
  // Reject malformed inputs before asking for discard. Host admission is still mandatory.
  if(bytes)host.checkArchive(bytes);
  question.textContent=action+' and replace “'+host.view().document.project.world.name+'”?';
  decision=run;prompt.showModal();stay.focus();
 }
 function requestPublicOpen(bytes){
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  const result=host.open(bytes);
  return finishAccepted(result,'open',()=>{clearReview();show(result);status(result.addedDomains?
   'Native archive opened. Added '+result.addedDomains.join(', ')+' to the required domains in memory. Save a copy to keep this correction.':
   'Native archive opened');});
 }
 function requestPublicGenerate(spec){
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  try{
   const result=host.generate(spec);
   return finishAccepted(result,'generate',()=>{clearReview();el('nw-preset').value=spec.preset;el('nw-seed').value=String(spec.seed);el('nw-name').value=spec.name;el('nw-playground').checked=spec.mode==='roads-only';syncGenerationMode();show(result);status(spec.mode==='roads-only'?'Roads-only playground generated':'Native city generated');});
  }catch(e){reportError(e);throw e;}
 }
 function syncGenerationMode(){el('nw-generate').textContent=el('nw-playground').checked?'Generate playground':'Generate';}
 function generate(){
  if(review||gesture){blocked();return;}
  const current=beginReplacement();
  try{
   const seedText=el('nw-seed').value.trim();
   if(!/^\d{1,10}$/.test(seedText)||Number(seedText)>4294967295)throw new NwDiagnosticError('INVALID_INPUT','Seed must be an unsigned 32-bit integer',{},'editor');
   const spec={preset:el('nw-preset').value,seed:Number(seedText),name:el('nw-name').value,...(el('nw-playground').checked?{mode:'roads-only'}:{})};
   replaceCity(current,spec.mode?'Generate playground':'Generate',()=>integration.api.world.generate({...spec,replace:true}));
  }catch(e){reportError(e);}
 }
 function reviewedTranslation(){
  const i=review?.intent;
  const sameGroup=i?.operation==='group-translate'&&groupMovable&&i.targetIds.length===selectedIds.length&&i.targetIds.every(id=>selectedIds.includes(id));
  const sameSingle=!!selectedId&&i?.targetId===selectedId&&(!i.operation||['coordinated-move','adaptive-move','access-move','water-translate'].includes(i.operation));
  return i&&(sameGroup||sameSingle)&&Number.isFinite(i.dx)&&Number.isFinite(i.dy)?{dx:i.dx,dy:i.dy}:null;
 }
 function local(e){const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
 canvas.addEventListener('pointerdown',e=>{
  adminCloseMenu();
  if(layoutFitPending&&!gesture)paint();
  if(!camera||gesture||e.button!==0&&e.button!==1)return;
  e.preventDefault();canvas.focus({preventScroll:true});
  if(clearHover())paint();
  const start=local(e),{width,height}=dimensions();
  if(stampDraft){if(e.button===0){gesture={id:e.pointerId,start,base:host.view(),stampDraw:true,moved:false};canvas.setPointerCapture(e.pointerId);}return;}
  if(insertionDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},insertDraw:true,rectangleAnchor:e.shiftKey?insertionPoint(start):null,moved:false};canvas.setPointerCapture(e.pointerId);return;}
  if(landDraft?.brush){
   if(e.button!==0)return;
   gesture={id:e.pointerId,base:host.view(),paintBrush:true};
   canvas.setPointerCapture(e.pointerId);sampleGroundBrush(e);return;
  }
  if(landDraft){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,landDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(roadDraft&&e.button===0){gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:false,roadDraw:true};canvas.setPointerCapture(e.pointerId);return;}
  if(weldPick){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,weld:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(surveyMode!=='off'){
   gesture={id:e.pointerId,start,base:host.view(),camera:{...camera},moved:e.button===1,panOnly:e.button===1,survey:true};canvas.setPointerCapture(e.pointerId);return;
  }
  if(e.button===0&&vertexMode()!=='off'&&vertexGuide){
   if(vertexBase!==host.view()||e.ctrlKey||e.metaKey||e.altKey)return;
   const mode=vertexMode(),visible=review===vertexMoveReview&&review?nwVertexGuide(review.plan,selectedId):null;
   // Only a known same-topology vertex move can be superseded through
   // its visible point addresses. Other pending edits remain guarded.
   const matching=visible&&visible.points.length===vertexGuide.points.length&&visible.edges.length===vertexGuide.edges.length&&visible.points.every((p,i)=>p.key===vertexGuide.points[i].key)&&visible.edges.every((p,i)=>p.key===vertexGuide.edges[i].key);
   const picked=!review||matching?(mode==='insert'?nwVertexInsertionHit(vertexGuide,start,camera,width,height)?.edge:nwVertexPick(matching?visible:vertexGuide,mode,start,camera,width,height,mode==='edges'?14:9)):null;
   const hit=picked&&(mode==='points'?vertexGuide.points:vertexGuide.edges).find(p=>p.key===picked.key);
   // Resolve insertion on pointer-up only; dragging an edge or empty map
   // pans instead. Preserve existing reviews and vertex selection.
   if(review&&!matching||review&&mode==='insert'||mode==='insert'||!hit||mode==='edges'&&!vertexGuide.area){
    gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertexPan:true,mode,hitKey:hit?.key??null,allowObjectSwitch:!e.shiftKey,camera:{...camera},moved:false};
    canvas.setPointerCapture(e.pointerId);paint();return;
   }
   if((mode==='points'||mode==='edges'&&vertexGuide.area)&&e.shiftKey){chooseVertex(hit.key,true);paint();return;}
   if(!vertexKeys.includes(hit.key))chooseVertex(hit.key);
   gesture={id:e.pointerId,start,base:host.view(),target:selectedIds,vertex:true,keys:[...vertexKeys],camera:{...camera},moved:false,dx:0,dy:0,axis:'free'};
   const anchor=mode==='points'?hit.point:{x:(hit.a.x+hit.b.x)/2,y:(hit.a.y+hit.b.y)/2};
   // Exclude the selected geometry itself and its directly related companions.
   const excluded=new Set(selectedIds),project=gesture.base.document.project;
   for(const rel of project.world.relations)if(rel.kind==='access-binding'&&excluded.has(rel.sourceId))excluded.add(rel.targetId);
   if(vertexGuide.kind==='road'){const road=project.world.entities.find(e=>e.id===selectedId);excluded.add(road.payload.startId);excluded.add(road.payload.endId);}
   configureGeometrySnap(gesture,gesture.base.plan,anchor,excluded);
   canvas.setPointerCapture(e.pointerId);paint();return;
  }
  // Hit the currently visible handle, then derive the new transform from
  // the accepted geometry. Translate the pointer coordinates to the
  // corresponding accepted handle so the discarded proposal cannot alter
  // the new scale factor or rotation angle.
  let axisHandle=null;
  if(e.button===0&&!moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&guidesVisible()){
    const base=host.view(),layout=areaHandles(base,width,height),visible=review?visibleAreaHandles(base,width,height):layout;
    const picked=nwPickAreaHandle(visible,start,9,workbench.handleMode());
    const hit=picked&&layout?.handles.find(h=>h.kind===picked.kind&&h.corner===picked.corner&&h.edge===picked.edge&&h.axis===picked.axis&&h.boundaryKey===picked.boundaryKey);
    if(picked&&!hit){status('Handle unavailable on accepted geometry',true);return;}
    if(review&&hit?.kind==='pivot'){status('Finish or discard the current edit before changing its pivot');return;}
    if(e.altKey&&!(hit?.kind==='scale'&&(hit.corner||hit.edge||hit.boundaryKey)))return;
    if(hit?.kind==='pivot'&&workbench.active()==='select'&&layout.handles.some(h=>h.kind==='rotate'||h.kind==='scale')){
     gesture={id:e.pointerId,start,base,target:selectedIds,pivotDrag:true,pivot:layout.pivot,priorPivot:pivotFields(),camera:{...camera},moved:false,sample:null};
     canvas.setPointerCapture(e.pointerId);return;
    }
    // Holed buildings resize as one footprint, including all rings and
    // entrances. A boundary-only corner move cannot preserve that intent.
    const courtyardResize=selectedIds.length===1&&inspectorRoots[0]?.kind==='building'&&inspectorRoots[0].geometry.polygons.some(p=>p.holes.length>0);
    if(hit?.kind==='scale'&&(hit.edge||hit.corner||hit.boundaryKey)&&!courtyardResize){
     const guide=nwVertexGuide(base.plan,selectedId),angle=layout.localFrame?.angle??0,side=hit.boundaryKey?nwPhysicalBoundarySide(guide,hit.boundaryKey):hit.edge?nwBoundarySide(guide,hit.edge,angle):null,corner=hit.corner?nwBoundaryCorner(guide,hit.corner,angle):null;
     if(!side&&!corner){status('Boundary is ambiguous; use vertex mode or numeric scaling',true);return;}
     gesture={id:e.pointerId,start,base,target:selectedIds,vertex:true,boundary:{guide,side,corner,entity:inspectorRoots[0],frontage:frontageGuide?.current},keys:side?(side.edges??[side.edge]).map(e=>e.key):corner.sides.map(s=>s.edge.key),camera:{...camera},moved:false,dx:0,dy:0};
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
    if(hit?.kind==='move')axisHandle=hit;
    else if(hit&&hit.kind!=='pivot'){
     const source=selectedIds.length===1?nwLiveTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,selectedId,false):nwLiveGroupTranslation(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),base.document.project,selectedIds,[],false);
     if(!source)return;
     const transform=hit.kind,independent=transform==='scale'&&(hit.edge||(courtyardResize||e.altKey)&&hit.corner);
     const priorPivot=pivotFields(),grip=independent?nwAxisScaleGrip(layout,hit,camera,width,height,!courtyardResize&&!!priorPivot?.pivot):null;
     if(independent&&!grip){status('Axis resize requires a pivot separated from the grip',true);return;}
     const descriptor={...source,operation:transform==='rotate'?'rotate':'resize',pivot:grip?.pivot??layout.pivot,...(grip?.localFrame?{axisAngle:grip.localFrame.angle}:{})},field=transform==='rotate'?'nw-angle':'nw-scale-factor';
     const sampleOffset={x:hit.x-picked.x,y:hit.y-picked.y};
     gesture={id:e.pointerId,start,base,target:selectedIds,edit:true,moved:false,transform,descriptor,background:nwLiveBackground(nwMatchingPlan(base.plan,base.document.project,base.document.artwork,base.document.matching),descriptor),center:layout.handles[0],sampleOffset,sampleStart:{x:start.x+sampleOffset.x,y:start.y+sampleOffset.y},pivotFields:grip?{pivot:grip.pivot}:priorPivot,priorPivot,grip,sample:null,field,previousValue:el(field).value,allowClearance:el('nw-rotation-clearance').checked};
     if(transform==='rotate'){
      gesture.angularMode=el('nw-angle-snap').value;gesture.angularStep=Number(el('nw-angle-step').value);gesture.angularTolerance=Number(el('nw-angle-tolerance').value);
      if(['geometry','both'].includes(gesture.angularMode)){
       gesture.angularReference=nwAngularReference(source.areas);
       const excluded=[...selectedIds,...source.areas.map(a=>a.id),...source.roads.map(a=>a.record.id),...source.paths.map(a=>a.record.id),...source.junctions.map(a=>a.id)];
       gesture.angularInventory=nwSnapInventory(layerPlan(base.plan),excluded,camera,width,height,1);
      }
     }
     el('nw-apply').disabled=true;canvas.setPointerCapture(e.pointerId);return;
    }
   }
   const box=e.button===0&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
  if(e.button===0&&moveKey&&!box&&selectedIds.length>1&&!groupMovable){reportError(new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Group contains an unsupported movement root',{},'editor'));return;}
  let edit=!!axisHandle,offset={dx:0,dy:0};
  if(axisHandle&&reviewedTranslation())offset=reviewedTranslation();
  if(!axisHandle&&e.button===0&&moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(selectedId||groupMovable)&&!el('nw-preview').disabled){
   const kind=groupMovable?'auto':el('nw-selected-kind').textContent,p=nwScreenToWorld(start,camera,width,height),prior=reviewedTranslation(),ids=new Set(selectedIds);
   // Hit-test the visible selected geometry, not the accepted location
   // behind it. Restrict picking to this ID, including overlapping parcels.
   const plan=review?.plan||host.view().plan,only={...plan,areas:plan.areas.filter(a=>ids.has(a.id)),roads:plan.roads.filter(a=>ids.has(a.id)),junctions:plan.junctions.filter(a=>ids.has(a.id)),paths:[]};
   try{edit=ids.has(nwPickNative(only,p,camera,kind));}catch(err){reportError(err);return;}
   if(edit&&prior)offset=prior;
  }
  const base=host.view(),prior=edit?reviewedTranslation():null,scene=nwMatchingPlan(prior?review.plan:base.plan,review?.artworkProject??base.document.project,base.document.artwork,base.document.matching);
  const snap=el('nw-live-snap').checked,step=Number(el('nw-grid-step').value),axis=axisHandle?.axis||el('nw-drag-axis').value;
  if(edit&&snap&&!nwLiveGridStepValid(step)){reportError(new NwDiagnosticError('INVALID_INPUT','Drag snap increment must be 0.001–100 m in millimetre steps',{},'editor'));return;}
  let descriptor;try{descriptor=edit?(groupMovable?nwLiveGroupTranslation(scene,base.document.project,selectedIds,prior?review.groupReassignments:[]):nwLiveTranslation(scene,base.document.project,selectedId)):null;}catch(error){reportError(error);return;}
  gesture={id:e.pointerId,start,end:start,box,kind:el('nw-kind').value,camera:{...camera},moved:e.button===1,panOnly:e.button===1,edit:!!descriptor,target:selectedIds,base,descriptor,background:descriptor?nwLiveBackground(scene,descriptor):null,inventory:descriptor?nwLiveFeedbackInventory(scene,descriptor):null,prior,snap,step,axis,offset,dx:offset.dx,dy:offset.dy,previous:{dx:el('nw-dx').value,dy:el('nw-dy').value}};
  if(descriptor){
   const excluded=[...selectedIds,...descriptor.areas.map(a=>a.id),...descriptor.roads.map(a=>a.record.id),...descriptor.paths.map(a=>a.record.id),...descriptor.junctions.map(a=>a.id)];
   configureGeometrySnap(gesture,scene,nwSnapMovingAnchor(descriptor,nwScreenToWorld(start,camera,width,height)),excluded);
   // A fresh, single selected junction can snap to another visible node.
   // Do not silently reinterpret group, road, or prior draft refinement.
   if(!prior&&selectedIds.length===1&&descriptor.junctions.length===1&&descriptor.junctions[0].id===selectedId&&el('nw-unified').checked){
    gesture.weldAnchor=descriptor.junctions[0].position;
    gesture.weldInventory=nwWeldSnapInventory(layerPlan(scene),selectedId,adminAllowed(base,'junction'),camera,width,height);
   }
  }
  if(edit)el('nw-apply').disabled=true;
  canvas.setPointerCapture(e.pointerId);
 });
 function configureGeometrySnap(g,plan,anchor,excluded){
  const mode=el('nw-geometry-snap').value,radius=Number(el('nw-snap-radius').value),pixelCap=Number(el('nw-snap-pixel-cap').value);
  if(mode==='off'||!anchor)return;
  g.geometryMode=mode;g.geometryAnchor=anchor;g.geometryInventory=nwSnapInventory(layerPlan(plan),excluded,g.camera,dimensions().width,dimensions().height,radius,pixelCap);
 }
 function sampleSnap(g,raw,grid){
  g.geometryHit=nwSnapDisplacement(g.geometryInventory,g.geometryAnchor,raw,g.geometryMode,g.axis||'free');
  if(g.geometryHit&&Math.abs((g.offset?.dx||0)+g.geometryHit.dx)<=NW_TRANSLATION_MAX&&Math.abs((g.offset?.dy||0)+g.geometryHit.dy)<=NW_TRANSLATION_MAX)return g.geometryHit;
  g.geometryHit=null;return grid;
 }
 function sampleGesture(e){
  if(!gesture||gesture.id!==e.pointerId)return;
  if(gesture.base!==host.view()||(gesture.edit||gesture.pivotDrag||gesture.vertex)&&gesture.target!==selectedIds){cancelGesture();return;}
  if(gesture.paintBrush){sampleGroundBrush(e);return;}
  const p=local(e),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y;
  if(!gesture.moved&&Math.hypot(dx,dy)<4)return;
  if(gesture.stampDraw){gesture.moved=true;if(stampDraft)stampDraft.point=insertionPoint(p);queuePaint();return;}
  if(gesture.insertDraw){gesture.moved=true;if(insertionDraft){if(gesture.rectangleAnchor)sampleInsertionRectangle(gesture.rectangleAnchor,insertionPoint(p));else insertionDraft.point=insertionPoint(p);}queuePaint();return;}
  if(gesture.roadDraw){gesture.moved=true;return;}
  if(gesture.landDraw&&!gesture.panOnly){gesture.moved=true;return;}
  if(gesture.pivotDrag){
   gesture.moved=true;gesture.sample=nwSamplePivotDrag(gesture.pivot,gesture.start,p,gesture.camera.zoom,NW_LIMITS.coordinate);
   if(gesture.sample)syncPivot(gesture.sample);
   else syncPivot(gesture.priorPivot?.pivot);
   queuePaint();return;
  }
  if(gesture.vertex){
   if(!gesture.moved){clearDiagnostic();host.cancelMove();review=null;vertexMoveReview=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';}
   gesture.moved=true;const raw=nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),delta=gesture.boundary?(gesture.boundary.corner?raw:nwBoundaryDisplacement(gesture.boundary.side,raw.dx,raw.dy)):sampleSnap(gesture,raw,raw);gesture.dx=delta.dx;gesture.dy=delta.dy;
   el('nw-preview-label').textContent='LIVE — unvalidated · release to review';queuePaint();return;
  }
  if(gesture.edit&&!gesture.moved){
   clearDiagnostic();host.cancelMove();review=null;nudge=null;el('nw-apply').disabled=true;el('nw-effects').textContent='';
  }
  gesture.moved=true;
  if(gesture.transform){
    const samplePoint={x:p.x+gesture.sampleOffset.x,y:p.y+gesture.sampleOffset.y};
    gesture.sample=gesture.grip?nwSampleAxisScale(gesture.grip,gesture.sampleStart,samplePoint):nwSampleAreaHandle(gesture.transform,gesture.center,gesture.sampleStart,samplePoint);
    if(gesture.transform==='rotate'&&gesture.sample){
     gesture.angularHit=nwAngularSnap(gesture.sample.angleDegrees,gesture.angularMode,gesture.angularStep,gesture.angularTolerance,gesture.angularReference,gesture.angularInventory);
     if(gesture.angularHit)gesture.sample={angleDegrees:gesture.angularHit.angleDegrees};
    }
    if(gesture.sample&&!gesture.grip)el(gesture.field).value=String(gesture.transform==='rotate'?gesture.sample.angleDegrees:gesture.sample.factor);
    el('nw-preview-label').textContent='LIVE — unvalidated · release to review';
   }else if(gesture.edit){
    const raw=nwLiveSnapDisplacement(nwLiveDisplacement(gesture.start,p,gesture.camera.zoom),false,gesture.step,gesture.axis),grid=nwLiveSnapDisplacement(raw,gesture.snap,gesture.step,gesture.axis);
   gesture.weldHit=nwWeldSnap(gesture.weldInventory,gesture.weldAnchor,raw,gesture.axis);
   if(gesture.weldHit&&(Math.abs(gesture.weldHit.dx)>NW_TRANSLATION_MAX||Math.abs(gesture.weldHit.dy)>NW_TRANSLATION_MAX))gesture.weldHit=null;
   const delta=gesture.weldHit||sampleSnap(gesture,raw,grid);
   if(gesture.weldHit)gesture.geometryHit=gesture.weldHit;
   gesture.dx=gesture.weldHit?delta.dx:Math.round((gesture.offset.dx+delta.dx)*1000)/1000;
   gesture.dy=gesture.weldHit?delta.dy:Math.round((gesture.offset.dy+delta.dy)*1000)/1000;
   el('nw-dx').value=String(gesture.dx);el('nw-dy').value=String(gesture.dy);
   el('nw-preview-label').textContent='LIVE — unvalidated · release to review';
  }else if(gesture.box)gesture.end=p;
  else camera=nwPanCamera(gesture.camera,dx,dy);
  queuePaint();
 }
 canvas.addEventListener('pointermove',e=>{if(gesture)sampleGesture(e);else if(stampDraft){stampDraft.point=insertionPoint(local(e));queuePaint();}else if(insertionDraft){insertionDraft.point=insertionPoint(local(e));queuePaint();}else if(landDraft){try{landDraft.hover=landDraft.brush?{point:brushPoint(e)}:landDrawPoint(local(e));}catch{landDraft.hover=null;}queuePaint();}else if(roadDraft){try{roadDraft.hover=roadDrawPoint(local(e));}catch{roadDraft.hover=null;}queuePaint();}else if(surveyMode==='off')queueHover(local(e));});
 canvas.addEventListener('pointerleave',()=>{if(!gesture&&landDraft?.brush){landDraft.hover=null;paint();}else if(!gesture&&clearHover())paint();});
 canvas.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  sampleGesture(e);
  if(!gesture)return;
  const g=dropGesture(false);
  if(g.paintBrush){finishGroundBrush();return;}
  if(g.stampDraw){if(g.base===host.view()&&stampDraft)finishStamp(local(e));else paint();return;}
  if(g.insertDraw){
   if(g.base===host.view()&&insertionDraft){
    if(g.rectangleAnchor){if(g.moved){sampleInsertionRectangle(g.rectangleAnchor,insertionPoint(local(e)));finishInsertion();}else paint();}
    else finishInsertion(local(e));
   }else paint();return;
  }
  if(g.landDraw){if(!g.moved&&!g.panOnly&&g.base===host.view())landDrawClick(local(e));else paint();return;}
  if(g.roadDraw){if(!g.moved&&g.base===host.view())roadDrawClick(local(e));else paint();return;}
  if(g.pivotDrag){
   if(g.moved&&g.sample&&g.base===host.view()&&g.target===selectedIds){syncPivot(g.sample);status('Custom pivot set · double-click pivot to reset');}
   else syncPivot(g.priorPivot?.pivot);
   paint();return;
  }
  if(g.weld){if(!g.moved&&!g.panOnly&&g.base===host.view())pickWeldDestination(local(e));paint();return;}
  if(g.survey){if(!g.moved&&!g.panOnly&&g.base===host.view())surveyClick(local(e));paint();return;}
  if(g.vertexPan){
   if(!g.moved&&!review&&g.base===host.view()&&g.target===selectedIds&&g.mode===vertexMode()){
    if(g.mode==='insert'&&g.hitKey){
     const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,local(e),g.camera,width,height);
     if(!hit||hit.edge.key!==g.hitKey){status('Click inside an unambiguous edge, away from its endpoints',true);paint();return;}
     chooseVertex(g.hitKey);el('nw-vertex-fraction').value=String(hit.fraction);previewVertexControl('insert');return;
    }
    if(g.hitKey&&g.mode==='edges'&&!vertexGuide.area){chooseVertex(g.hitKey);status('Use point mode to reshape paths');}
    else if(!g.hitKey){
     // A plain click on a different accepted object exits vertex mode.
     // Resolve only after release so panning and control hits take priority.
     // Empty space, modifier gestures and pending reviews never switch.
     if(g.allowObjectSwitch&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      try{
       const id=selectionHits(local(e))[0]?.id;
       if(id&&id!==selectedId){exitVertexMode();inspect(id);status('Vertex mode exited · selected another object');return;}
      }catch(error){reportError(error);paint();return;}
     }
     chooseVertex(null);
    }
   }
   paint();return;
  }
  if(g.vertex){
   if(g.moved&&g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    if(g.boundary){
     try{
      const b=g.boundary,q=b.corner?nwCornerIntent(b.entity,b.corner,g.dx,g.dy,b.frontage):nwBoundaryIntent(b.entity,b.side,g.dx,g.dy,b.frontage);
      previewEditorRequest(q,{session:g.base.session,revision:g.base.revision});
      if(review){
       el('nw-preview-label').textContent='REVIEW — '+(b.corner?'corner boundary expansion':'boundary expansion')+' · '+Math.hypot(g.dx,g.dy).toFixed(3)+' m';
       // Physical release grants consent only for the existing strict
       // root-only vertex family. Frontage, collateral edits, permissive
       // recovery and public API requests still require explicit Apply.
       if(el('nw-auto-commit-gesture').checked&&nwEditorRoutineVertexGesture(review,g.target,q)&&host.isReviewCurrent(review))el('nw-apply').click();
      }
     }catch(error){reportError(error);}
    }
    else previewVertexControl('move',g.dx,g.dy,true);
   }else{if(g.moved&&!review){el('nw-preview-label').textContent='Accepted city';}paint();}
   return;
  }
  if(g.transform){
    if(!g.moved){paint();return;}
    if(!g.sample||g.base!==host.view()||g.target!==selectedIds||
      (g.transform==='rotate'?g.sample.angleDegrees===0:g.grip?g.sample.factorX===1&&g.sample.factorY===1:g.sample.factor===1)){
     el(g.field).value=g.previousValue;clearReview();paint();return;
    }
    if(g.transform==='rotate')previewRotation({operation:'rotate',targetIds:[...g.target],angleDegrees:g.sample.angleDegrees,...g.pivotFields},g.allowClearance);
    else{
     previewScale({operation:'scale',mode:g.target.length===1?'resize':'group',targetIds:[...g.target],...g.sample,...(g.grip?.localFrame?{axisSpace:'local'}:{}),...g.pivotFields});
     if(g.grip){syncPivot(g.priorPivot?.pivot);paint();}
    }
    commitRoutineGesture(g.target);
    return;
   }
   if(g.box){try{if(g.moved)selectBox(g);else selectAt(local(e),false,true);}catch(err){reportError(err);}paint();return;}
  if(g.edit){
   if(!g.moved){paint();return;}
   if(g.base===host.view()&&g.target===selectedIds&&g.weldHit){
    try{
     previewEditorRequest({operation:'junction-weld',sourceId:g.target[0],targetId:g.weldHit.targetId});
     el('nw-preview-label').textContent='REVIEW — junction weld · apply to connect';
    }catch(err){reportError(err);}
    return;
   }
   if(g.base===host.view()&&g.target===selectedIds&&(g.dx||g.dy)){
    if(preview())commitRoutineGesture(g.target);
    else if(g.prior){
     // A failed refinement must not visually reset a valid earlier review.
     // Re-review the old intent from the accepted world; never reuse stale
     // approval or promote the visual starting scene into accepted state.
     const reason=el('nw-status').textContent;
     el('nw-dx').value=String(g.prior.dx);el('nw-dy').value=String(g.prior.dy);
     if(preview())status(reason+' · Previous valid preview restored',true);
     else status(reason+' · Previous preview could not be restored',true);
    }
   }else{clearReview();paint();}
   return;
  }
  if(g.moved)paint();
  if(!g.moved&&!g.panOnly){
   if(el('nw-frontage-pick').checked&&frontageGuide){
    const {width,height}=dimensions(),edge=nwPickFrontageEdge(frontageGuide,local(e),camera,width,height);
    if(edge)reviewSelectedFrontage(edge);else status('Choose an unambiguous exterior edge or use the indexed selector');
    return;
   }
   try{selectAt(local(e));}catch(err){reportError(err);}
  }
 });
 canvas.addEventListener('dblclick',e=>{
  if(gesture||review||!camera||!guidesVisible()||workbench.active()!=='select'||e.shiftKey||e.ctrlKey||e.metaKey||e.altKey)return;
  const {width,height}=dimensions(),layout=areaHandles(host.view(),width,height);
  if(nwPickAreaHandle(layout,local(e),9,workbench.handleMode())?.kind!=='pivot'||!layout.handles.some(h=>h.kind==='rotate'||h.kind==='scale'))return;
  e.preventDefault();syncPivot(null);status('Pivot reset to selection center');paint();
 });
 function cancelGesture(){if(!gesture)return;const g=dropGesture();if(g.paintBrush){clearReview();status('Brush stroke canceled');}else if(g.stampDraw){clearReview();status('Paste canceled');}else if(g.insertDraw){clearReview();status('Insertion canceled');}else if(g.edit||g.vertex){clearReview();status('Live gesture canceled');}else if(g.pivotDrag)status('Pivot drag canceled');paint();}
 function cancelPointer(e){if(gesture?.id===e.pointerId)cancelGesture();}
 canvas.addEventListener('pointercancel',cancelPointer);
 canvas.addEventListener('lostpointercapture',cancelPointer);
 win.addEventListener('blur',()=>{adminCloseMenu();moveKey=false;const redraw=clearHover();cancelGesture();if(landDraft?.brush){clearReview();status('Brush canceled');paint();}else if(redraw)paint();});
 const editable=target=>['INPUT','TEXTAREA','SELECT'].includes(target?.tagName)||target?.isContentEditable;
 doc.addEventListener('focusin',e=>{if(editable(e.target))moveKey=false;});
 win.addEventListener('keyup',e=>{if(e.key.toLowerCase()===editorPreferences.keys.move)moveKey=false;});
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden){moveKey=false;const redraw=clearHover();cancelGesture();if(redraw)paint();}});
 canvas.addEventListener('wheel',e=>{
  if(!camera||gesture)return;e.preventDefault();clearHover();
  const {width,height}=dimensions(),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  camera=nwZoomCamera(camera,Math.exp(Math.max(-1,Math.min(1,-delta*.002))),local(e),width,height);paint();
 },{passive:false});
 function centerZoom(factor){if(!camera||gesture)return;clearHover();const {width,height}=dimensions();camera=nwZoomCamera(camera,factor,{x:width/2,y:height/2},width,height);paint();}
 el('nw-zoom-in').addEventListener('click',()=>centerZoom(1.25));
 el('nw-zoom-out').addEventListener('click',()=>centerZoom(.8));
 el('nw-survey-mode').addEventListener('change',()=>{
  const mode=el('nw-survey-mode').value;if(!adminIdle()){el('nw-survey-mode').value=surveyMode;return;}
  weldPick=null;moveKey=false;clearHover();surveyMode=mode;surveyReset();paint();
 });
 el('nw-survey-clear').addEventListener('click',()=>{if(!gesture){surveyReset();paint();}});
 el('nw-survey-back').addEventListener('click',()=>{if(!gesture&&surveyPoints.length){surveyPoints.pop();surveyDone=false;surveyHit=null;surveyReport();paint();}});
 el('nw-survey-finish').addEventListener('click',()=>{if(!gesture&&!el('nw-survey-finish').disabled){surveyDone=true;surveyReport();paint();}});
 el('nw-survey-selection').addEventListener('click',()=>{if(gesture||!host.view())return;const result=nwSurveySelection(host.view().plan,selectedIds);el('nw-survey-selection-result').textContent=selectedIds.length?result.areas+' area(s) · '+result.paths+' path(s) · '+result.junctions+' junction(s) · '+nwSurveyText(result)+' (individual totals, not union area)':'Select entities first';});
 el('nw-kind').addEventListener('change',()=>{filterCache=null;cancelGesture();if(clearHover())paint();});
 el('nw-origin-filter').addEventListener('change',()=>{filterCache=null;cancelGesture();if(clearHover())paint();});
 const bridgeOption=doc.createElement('option');bridgeOption.value='bridgeSpan';bridgeOption.textContent='Bridge';el('nw-kind').append(bridgeOption);const bridgeLayerLabel=doc.createElement('label'),bridgeLayer=doc.createElement('input');bridgeLayer.type='checkbox';bridgeLayer.id='nw-layer-bridgeSpan';bridgeLayer.checked=true;bridgeLayerLabel.append(bridgeLayer,doc.createTextNode('Bridges'));el('nw-layers-all').before(bridgeLayerLabel);
 const waterOption=doc.createElement('option');waterOption.value='waterBody';waterOption.textContent='Water';el('nw-kind').append(waterOption);const waterLayerLabel=doc.createElement('label'),waterLayer=doc.createElement('input');waterLayer.type='checkbox';waterLayer.id='nw-layer-waterBody';waterLayer.checked=true;waterLayerLabel.append(waterLayer,doc.createTextNode('Water'));el('nw-layers-all').before(waterLayerLabel);
 el('nw-display-mode').addEventListener('change',()=>{paint();});
 el('nw-ground-detail').addEventListener('change',()=>{paint();});
 el('nw-water-detail').addEventListener('change',()=>{paint();});
 el('nw-road-detail').addEventListener('change',()=>{paint();});
 el('nw-scatter-detail').addEventListener('change',()=>{paint();});
 for(const id of ['nw-roof-detail','nw-roof-profile','nw-roof-material','nw-roof-height','nw-light-angle','nw-light-intensity','nw-light-color','nw-roof-shadows'])el(id).addEventListener('change',()=>{const input=el(id);if(id!=='nw-roof-detail'&&el('nw-preview-architecture'))el('nw-preview-architecture').checked=true;if(input.type==='number'&&!input.checkValidity()){input.value=input.defaultValue||({ 'nw-roof-height':'3','nw-light-angle':'135','nw-light-intensity':'0.6'}[id]);}paint();});
 for(const kind of NW_ADMIN_LAYERS)el('nw-layer-'+kind).addEventListener('change',()=>{
  const field=el('nw-layer-'+kind);
  if(!adminIdle()||vertexMode()!=='off'&&inspectorInfo?.kind===kind&&!field.checked){field.checked=!hiddenLayers.has(kind);return;}
  if(field.checked)hiddenLayers.delete(kind);else hiddenLayers.add(kind);
  layerCache=null;filterCache=null;clearHover();
  const v=host.view(),visible=selectedIds.filter(id=>v.document.project.world.entities.some(e=>e.id===id&&!hiddenLayers.has(e.kind)));
  if(visible.length!==selectedIds.length)inspectSelection(visible);else paint();
 });
 el('nw-layers-all').addEventListener('click',()=>{
  if(!adminIdle())return;hiddenLayers.clear();layerCache=null;filterCache=null;for(const kind of NW_ADMIN_LAYERS)el('nw-layer-'+kind).checked=true;clearHover();paint();
 });
 for(const [id,invert] of [['nw-select-all',false],['nw-select-invert',true]])el(id).addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle())return;const v=host.view();inspectSelection(nwAdminBulk(v.document.project,hiddenLayers,el('nw-kind').value,el('nw-origin-filter').value,selectedIds,invert));
 });
 el('nw-select-related').addEventListener('click',()=>editorCommands.run('related'));
 el('nw-focus-selection').addEventListener('click',()=>editorCommands.run('focus'));
 el('nw-saved-groups').addEventListener('change',()=>adminSync());
 el('nw-group-save').addEventListener('click',()=>{
  if(!adminIdle())return;try{const name=savedGroups.save(el('nw-group-name').value,selectedIds,adminExisting());adminSync();el('nw-saved-groups').value=name;adminSync();status('Selection group saved');}catch(e){reportError(e);}
 });
 el('nw-group-recall').addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle())return;const ids=savedGroups.recall(el('nw-saved-groups').value,adminExisting());if(!ids.length){status('No surviving members in this group');return;}inspectSelection(ids);status('Selection group recalled');
 });
 el('nw-group-delete').addEventListener('click',()=>{if(adminIdle()&&savedGroups.remove(el('nw-saved-groups').value)){adminSync();status('Selection group deleted');}});
 function currentRoadSplitContext(){
  const p=roadSplitContext;return p&&p.base===host.view()&&selectedIds.length===1&&selectedId===p.id&&vertexMode()==='off'&&!review&&!gesture&&!el('nw-frontage-pick').checked?p:null;
 }
 function splitRoadAtContext(){
  const p=currentRoadSplitContext();if(!p||p.reason)return;
  try{
   previewEditorRequest({operation:'road-split',targetId:p.id,distance:p.distance});
   el('nw-preview-label').textContent='REVIEW — road split · E applies';canvas.focus({preventScroll:true});
  }catch(error){reportError(error);paint();}
 }
 function currentRingContext(){
  const p=ringContextPoint;return p&&p.base===host.view()&&selectedIds.length===1&&selectedId===p.id&&!review&&!gesture?p:null;
 }
 function startContextRing(hole){
  const p=currentRingContext();if(!p||hole&&p.polygonIndex===null)return;
  el('nw-land-draw-kind').value=hole?'append-hole':'append-part';
  if(hole)el('nw-land-draw-polygon').value=String(p.polygonIndex+1);
  startLandDraft(hole?'append-hole':'append-part',p.polygonIndex);
 }
 function currentVertexContext(){
  const p=vertexContextPoint;
  return p&&p.base===host.view()&&vertexBase===p.base&&vertexGuide?.id===p.id&&selectedId===p.id&&vertexMode()!=='off'&&!review&&!gesture?p:null;
 }
 function insertContextVertex(){
  const p=currentVertexContext();if(!p)return;
  chooseVertex(p.key);el('nw-vertex-fraction').value=String(p.fraction);previewVertexControl('insert');
 }
 canvas.addEventListener('contextmenu',e=>{
  e.preventDefault();if(gesture||surveyMode!=='off'||weldPick||roadDraft||landDraft||insertionDraft||stampDraft)return;
  try{
   if(vertexMode()==='off'&&!el('nw-frontage-pick').checked){
    const hits=review?[]:selectionHits(local(e)),next=nwContextSelection(selectedIds,hits,!!review);if(next!==selectedIds)inspectSelection(next);
   }
   roadSplitContext=null;
   if(!review&&vertexMode()==='off'&&!el('nw-frontage-pick').checked){
    const {width,height}=dimensions(),point=nwScreenToWorld(local(e),camera,width,height);insertContextPoint={base:host.view(),point,screen:local(e)};
    const base=host.view(),road=selectedIds.length===1&&base.plan.roads.find(r=>r.id===selectedId);
    if(road&&selectionHits(local(e)).some(h=>h.id===road.id)){
     let distance=null,reason='',prefix=0;
     const vertices=[],segments=[];
     for(let k=0;k<road.points.length-1;k++){
      const a=road.points[k],b=road.points[k+1],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      const along=Math.max(0,Math.min(len,((point.x-a.x)*dx+(point.y-a.y)*dy)/len));
      segments.push({station:prefix+along,gap:Math.hypot(point.x-a.x-dx*along/len,point.y-a.y-dy*along/len)});
      prefix+=len;
      if(k<road.points.length-2){const gap=Math.hypot(point.x-b.x,point.y-b.y)*camera.zoom;if(gap<=9)vertices.push({station:prefix,gap});}
     }
     vertices.sort((a,b)=>a.gap-b.gap);segments.sort((a,b)=>a.gap-b.gap);
     if(vertices.length&&vertices[1]&&vertices[1].gap-vertices[0].gap<=1)reason='Ambiguous road vertex; zoom in';
     else if(vertices.length)distance=vertices[0].station;
     else if(segments.length){
      distance=segments[0].station;
      if(segments.some(s=>Math.abs(s.station-distance)>0.001&&(s.gap-segments[0].gap)*camera.zoom<=1))reason='Ambiguous road segment; zoom in';
     }
     if(!reason&&(!Number.isFinite(distance)||distance<=0.001||prefix-distance<=0.001))reason='Choose a point strictly inside the road, away from its junctions';
     roadSplitContext={base,id:road.id,distance,reason};
    }
    try{const hit=roadDrawPoint(local(e));roadContextPoint={base:host.view(),hit};}catch{roadContextPoint=null;}
   }
   if(!review&&vertexMode()!=='off'&&vertexBase===host.view()&&vertexGuide&&camera){
    const {width,height}=dimensions(),hit=nwVertexInsertionHit(vertexGuide,local(e),camera,width,height);
    if(hit)vertexContextPoint={base:vertexBase,id:vertexGuide.id,key:hit.edge.key,fraction:hit.fraction};
   }
   if(!review&&vertexMode()==='off'&&selectedIds.length===1&&camera&&!el('nw-frontage-pick').checked){
    const base=host.view(),area=base.plan.areas.find(p=>p.id===selectedId&&['building','parcel','region','settlement'].includes(p.kind));
    if(area&&selectionHits(local(e)).some(h=>h.id===area.id)){
     const {width,height}=dimensions(),point=nwScreenToWorld(local(e),camera,width,height);
     const candidates=area.polygons.flatMap((p,i)=>nwGeometryPointLocation(point,[p],nwCreateStructureMeter(20000))!=='outside'?[i]:[]);
     ringContextPoint={base,id:area.id,polygonIndex:candidates.length===1?candidates[0]:area.polygons.length===1?0:null,part:area.polygons.length<NW_LIMITS.polygons};
    }
   }
   workbench.openContext(e.clientX,e.clientY);
  }catch(error){adminCloseMenu();reportError(error);}
 });
 doc.addEventListener('pointerdown',e=>{if(!el('nw-context-menu').contains(e.target))adminCloseMenu();});
 doc.addEventListener('focusin',e=>{if(!el('nw-context-menu').hidden&&!el('nw-context-menu').contains(e.target))adminCloseMenu();});
 el('nw-entity').addEventListener('change',()=>{if(!selectionUnlocked()){el('nw-entity').value=selectedId||'';return;}if(gesture||roadDraft||landDraft||insertionDraft||stampDraft){el('nw-entity').value=selectedId||'';blocked();return;}const id=el('nw-entity').value;if(id!==selectedId||selectedIds.length>1||!review)inspect(id);});
 el('nw-clear').addEventListener('click',()=>editorCommands.run('clear'));
 for(const id of ['nw-live-snap','nw-grid-step','nw-drag-axis','nw-geometry-snap','nw-snap-radius','nw-snap-pixel-cap'])el(id).addEventListener('change',()=>cancelGesture());
 function requestPublicReview(request){
  openRequest++;dismiss();
  scatterEditor?.beforeReview();themeEditor?.beforeReview();artworkImporter?.beforeReview();artworkPacks?.beforeReview();presetEditor?.beforeReview();presetUpdatesEditor?.beforeReview();artworkUpdatesEditor?.beforeReview();
  if(matchingEditor?.dirty&&request.operation!=='artwork-matching-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the matching draft first');
  if(artworkEditor?.draftActive&&request.operation!=='artwork-catalogue-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the catalogue draft first');
  if(appearanceEditor?.draftActive&&request.operation!=='canvas-appearance-edit')throw new NwDiagnosticError('INVALID_INPUT','Apply or Cancel the appearance draft first');
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  if(selectedIds.length>1&&!['group-translate','group-retire'].includes(request.operation))inspect(null);
  clearReview();
  try{
   if(request.operation==='theme-import'||request.operation==='theme-update-bundle'){const {operation,...q}=request;review=operation==='theme-import'?host.previewThemeImport(q):host.previewThemeUpdate(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — combined theme';paint();status('Review selected theme parts, then Apply or Cancel');return review;}
   if(request.operation?.startsWith('artwork-update-')){const {operation,...q}=request;review=q.action==='untrack'?host.previewArtworkTracking(q):host.previewArtworkUpdate(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — tracked artwork update';paint();status('Review artwork choices, affected users and cleanup, then Apply or Cancel');return review;}
   if(request.operation?.startsWith('canvas-preset-')){const {operation,...q}=request;review=['install','update'].includes(q.action)?host.previewCanvasPresetUpdate(q):host.previewCanvasPresetTracking(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — tracked appearance preset';paint();status('Review preset fields and tracking, then Apply or Cancel');return review;}
   if(request.operation==='artwork-matching-edit'){const {operation,...q}=request;review=host.previewArtworkMatching(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — automatic matching; physical city unchanged';paint();status('Review matching, then Apply or Cancel');return review;}
   if(request.operation==='artwork-catalogue-edit'){const {operation,...q}=request;review=host.previewArtworkCatalogue(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — artwork catalogue; physical city unchanged';paint();status('Review catalogue, then Apply or Cancel');return review;}
   if(request.operation==='canvas-appearance-edit'){const {operation,...q}=request;review=host.previewCanvasAppearance(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent='REVIEW — saved appearance; physical city unchanged';paint();status('Review appearance, then Apply or Cancel');return review;}
   if(['scatter-edit','scatter-convert'].includes(request.operation)){
    const {operation,...q}=request;review=operation==='scatter-edit'?host.previewScatter(q):host.previewScatterConversion(q);el('nw-apply').disabled=false;el('nw-cancel').disabled=false;el('nw-preview-label').textContent=operation==='scatter-edit'?'REVIEW — visual distribution; physical city unchanged':'REVIEW — physical stamp conversion and visual suppression';paint();status('Review visual detail, then Apply or Cancel');return review;
   }
   if(NW_VERTEX_OPERATIONS.includes(nwVertexOperation(request))){
    const target=nwVertexTarget(request);if(typeof target==='string')inspect(target);
    review=host.previewVertex(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — API vertex edit';return review;
   }
   if(request.operation==='group-retire'){
    if(request.targetIds.length!==selectedIds.length||!request.targetIds.every(id=>selectedIds.includes(id)))inspectSelection(request.targetIds);
    review=host.previewClearance(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — group deletion';return review;
   }
   if(['asset-import','asset-capture','asset-functionalize','asset-instantiate','asset-detach','asset-retire-definition','asset-remove-preserve','asset-rename','building-height','building-image-attach','building-image-remove','building-image-create','building-image-align','image-resource-retire'].includes(request.operation)||nwIsBridgeIntent(request)||['create','reshape','split','building-create','land-merge','land-shared-edge','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign','retire','policy'].includes(request.operation)){
    if(request.operation.startsWith('admin-')){const source=request.sourceId||host.view().document.project.world.relations.find(r=>r.id===request.relationId)?.sourceId;if(source&&selectedId!==source)inspect(source);}
    else if(request.targetId&&!['policy','asset-retire-definition','asset-remove-preserve','asset-rename','image-resource-retire'].includes(request.operation)&&selectedId!==request.targetId)inspect(request.targetId);
    review=request.operation==='policy'?host.previewPolicy(request):request.operation==='retire'?host.previewClearance(request):host.previewLand(request);
    displayRoadReview(true);if(request.operation==='bridge-end-adjust'&&review.effects.some(e=>e.kind==='bridgeSpan'&&e.action==='create')){el('nw-preview-label').textContent='REVIEW — separate bridge sections · E applies · Esc cancels';status('Review separation into two independently editable bridge sections');}return review;
   }
   if(['access-disconnect','access-reconnect','access-regenerate'].includes(request.operation)){
    if(selectedId!==request.targetId)inspect(request.targetId);
    review=host.previewAccessService(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — '+request.operation;return review;
   }
   if(request.operation==='frontage'){inspect(request.targetId);return previewFrontage(request,true);}
   if(request.operation==='replicate'){
    inspectSelection(request.targetIds);review=host.previewReplication(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — replication · '+request.mode;return review;
   }
   if(request.operation==='formation'){
    inspectSelection(request.targetIds);el('nw-formation-mode').value=request.mode;
    review=host.previewFormation(request);displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — formation · '+request.mode;return review;
   }
   if(request.operation==='scale'){
    inspectSelection(request.targetIds);
    if(Object.hasOwn(request,'factor'))el('nw-scale-factor').value=String(request.factor);else{el('nw-scale-x').value=String(request.factorX);el('nw-scale-y').value=String(request.factorY);el('nw-scale-space').value=request.axisSpace==='local'&&inspectorRoots[0]?.kind==='building'?'local':'world';}syncPivot(request.pivot);
    return previewScale(request,true);
   }
   if(request.operation==='rotate'){
    const {allowClearance,...intent}=request;
    inspectSelection(intent.targetIds);
    el('nw-angle').value=String(intent.angleDegrees);syncPivot(intent.pivot);el('nw-rotation-clearance').checked=allowClearance;
    return previewRotation(intent,allowClearance,true);
   }
   if(request.operation==='group-translate'){
    const {allowClearance,directOnly,...intent}=request;
    if(intent.targetIds.length!==selectedIds.length||!intent.targetIds.every(id=>selectedIds.includes(id)))inspectSelection(intent.targetIds);
    if(!groupMovable||selectedIds.length!==intent.targetIds.length)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported or missing group target',{},'editor');
    if(allowClearance&&!groupClearance)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported group clearance option',{},'editor');
    el('nw-unified').checked=!directOnly;el('nw-adaptive').checked=allowClearance;syncClearanceOption();
    el('nw-dx').value=String(intent.dx);el('nw-dy').value=String(intent.dy);
    review=host.previewGroup(intent,allowClearance,directOnly);
    el('nw-effects').textContent=review.effects.map(e=>e.actor+' '+e.action+' '+e.kind+' '+e.id).join('\n');
    el('nw-preview-label').textContent='REVIEW — API request · '+review.strategy;
    status('Review exact affected records');paint();return review;
   }
   if(['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(request.operation)){
    const selectedRoadTarget=request.operation==='junction-weld'?request.sourceId:request.targetId;
    if(selectedRoadTarget&&selectedId!==selectedRoadTarget)inspect(selectedRoadTarget);
    review=host.previewRoad(request);displayRoadReview(true);return review;
   }
   const target=host.view().document.project.world.entities.find(e=>e.id===request.targetId);
   if(target?.kind==='waterBody'){
    if(request.allowClearance||request.allowReconstruction||request.allowAccessLoss||!['coordinated','translate-direct'].includes(request.operation||'coordinated'))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Water movement does not permit demolition, access loss or building recovery modes',{},'editor');
    if(selectedId!==target.id)inspect(target.id);el('nw-dx').value=String(request.dx);el('nw-dy').value=String(request.dy);
    review=host.previewLand({operation:'water-translate',targetId:target.id,dx:request.dx,dy:request.dy});displayRoadReview(true);el('nw-preview-label').textContent='REVIEW — water movement and required crossings';return review;
   }
   if(!target||!['parcel','building','road','junction','region','settlement'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported target',{},'editor');
   if(request.allowClearance&&['parcel','region','settlement'].includes(target.kind)||request.allowReconstruction&&!['road','junction'].includes(target.kind))throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: unsupported recovery option for target',{},'editor');
   const mode=request.operation||'coordinated';
   if((mode==='translate-access'||mode==='translate-adaptive')&&target.kind!=='building')throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Mappo API: movement mode requires a building',{},'editor');
   if(selectedId!==target.id)inspect(target.id);
   el('nw-unified').checked=mode==='coordinated';el('nw-access-repair').checked=mode==='translate-access';
   el('nw-adaptive').checked=mode==='translate-adaptive'||request.allowClearance===true;syncClearanceOption();
   el('nw-reconstruct').checked=request.allowReconstruction===true;
   el('nw-dx').value=String(request.dx);el('nw-dy').value=String(request.dy);
   const displacement={targetId:request.targetId,dx:request.dx,dy:request.dy};
   review=mode==='translate-direct'?host.previewMove(displacement):mode==='translate-access'?host.previewAccess(displacement):mode==='translate-adaptive'?host.previewClearance({...displacement,operation:'adaptive-move'}):host.previewCoordinated(request);
   el('nw-effects').textContent=review.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n');
   el('nw-preview-label').textContent='REVIEW — API request'+(review.strategy?' · '+review.strategy+' · '+review.work+' work':'');
   status('Review exact affected records');paint();return review;
  }catch(e){
   clearReview();
   const d=nwGetDiagnostic(e),view=host.view();
   if(d&&view){
    // Detached, read-only evidence from the exact public request. Never
    // capture the city itself, approve effects, or persist/transmit data.
    el('nw-failed-request').value=JSON.stringify({revision:view.revision,worldId:view.document.project.world.id,request,diagnostic:d},null,2);
    el('nw-failed-request-panel').hidden=false;
   }
   reportError(e);throw e;
  }
 }
 function preview(){
  clearReview();
  try{
   const group=selectedIds.length>1;
   if(group&&!groupMovable)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Group contains an unsupported movement root',{},'editor');
   if(!group&&!selectedId)throw new NwDiagnosticError('INVALID_INPUT','Select an entity first',{},'editor');
   const dx=el('nw-dx').value,dy=el('nw-dy').value;
   if(!dx.trim()||!dy.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter both displacement values',{},'editor');
   const request={targetId:selectedId,dx:Number(dx),dy:Number(dy)};
   const q=group?{operation:'group-translate',targetIds:[...selectedIds],dx:request.dx,dy:request.dy,allowClearance:el('nw-adaptive').checked,directOnly:!el('nw-unified').checked}:el('nw-unified').checked?{...request,operation:'translate',allowClearance:el('nw-adaptive').checked,allowReconstruction:el('nw-reconstruct').checked}:{...request,operation:el('nw-access-repair').checked?'translate-access':el('nw-adaptive').checked?'translate-adaptive':'translate-direct'};
   previewEditorRequest(q);return true;
  }catch(e){reportError(e);return false;}
 }
 function refreshAuthority(){
  const targetId=el('nw-policy-target').value;
  if(!targetId){el('nw-policy-result').textContent='Select an entity or relationship';return;}
  try{const d=host.eligibility({targetId,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value});el('nw-policy-result').textContent=(d.allowed?'Eligible':'Denied')+' · '+d.reason+(d.sources.length?' · '+d.sources.join(', '):'');}
  catch(e){el('nw-policy-result').textContent=e.message;}
 }
 for(const id of ['nw-policy-target','nw-policy-actor','nw-policy-action','nw-policy-decision','nw-policy-aspect','nw-policy-enabled'])el(id).addEventListener('change',()=>{clearReview();refreshAuthority();paint();});
 function previewPolicy(kind){
  clearReview();
  try{
   const targetId=el('nw-policy-target').value,q=kind==='rule'?{targetId,kind,actor:el('nw-policy-actor').value,action:el('nw-policy-action').value,decision:el('nw-policy-decision').value}:{targetId,kind,aspect:el('nw-policy-aspect').value,enabled:el('nw-policy-enabled').checked};
   previewEditorRequest({...q,operation:'policy'});
  }catch(e){reportError(e);}
 }
 el('nw-policy-rule').addEventListener('click',()=>previewPolicy('rule'));
 el('nw-policy-lock').addEventListener('click',()=>previewPolicy('lock'));
 function previewScale(intent,fromApi=false){
  if(!fromApi){try{return previewEditorRequest(intent);}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewScale(intent);
   el('nw-effects').textContent=review.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n');
   el('nw-preview-label').textContent='REVIEW — '+(fromApi?'API ':'')+review.intent.mode+' · '+(Object.hasOwn(review.intent,'factorX')?review.intent.factorX+'× X · '+review.intent.factorY+'× Y'+(review.intent.axisSpace==='local'?' · local axes':''):review.intent.factor+'×')+' · '+review.strategy;
   status('Review exact scaling effects');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 for(const [id,mode] of [['nw-resize','resize'],['nw-group-scale','group'],['nw-spacing-scale','spacing']]){
  el(id).addEventListener('click',()=>{
   const value=el('nw-scale-factor').value;
   if(!value.trim()){clearReview();paint();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a scale factor',{},'editor'));return;}
   const fields=pivotFields();if(fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a finite custom pivot within world bounds',{},'editor'));return;}
   previewScale({operation:'scale',mode,targetIds:[...selectedIds],factor:Number(value),...fields});
  });
 }
 function previewReplication(mode,ids){
  try{const mirror=mode.startsWith('mirror-'),x=el('nw-copy-dx').value,y=el('nw-copy-dy').value;if(!mirror&&(!x.trim()||!y.trim()))throw new NwDiagnosticError('INVALID_INPUT','Enter both copy offsets');previewEditorRequest({operation:'replicate',targetIds:[...ids],mode,dx:mirror?0:Number(x),dy:mirror?0:Number(y)});}catch(e){reportError(e);}
 }
 function syncClipboard(view=host.view()){
  if(replicationClipboard&&replicationClipboard.session!==view?.session){replicationClipboard=null;clipboardCache=null;}
  if(!clipboardCache||clipboardCache.view!==view||clipboardCache.clipboard!==replicationClipboard)clipboardCache={view,clipboard:replicationClipboard,state:nwClipboardState(replicationClipboard,view)};
  const state=clipboardCache.state;
  el('nw-paste').disabled=el('nw-paste-map').disabled=state!=='ready';
  el('nw-clipboard-status').textContent=state==='ready'?replicationClipboard.ids.length+' copied area(s) · reusable':state==='changed'?'Copied source changed or missing · copy again or undo source edit':'Clipboard empty';
  return state;
 }
 function copySelection(){
  const captured=nwCaptureClipboard(host.view(),selectedIds);if(!captured){status('Select eligible parcels, buildings, regions or settlements to copy',true);return;}
  replicationClipboard=captured;clipboardCache=null;syncClipboard();status('Copied '+captured.ids.length+' area(s)');
 }
 function pasteSelection(){
  if(syncClipboard()!=='ready'){status('Clipboard unavailable; copy eligible areas again',true);return;}
  previewReplication(el('nw-copy-mode').value,replicationClipboard.ids);
 }
 function startStamp(point=null){
  if(syncClipboard()!=='ready'||!camera||weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked)return;
  const base=host.view(),source=nwStampSource(base.plan,replicationClipboard.ids,el('nw-copy-mode').value);
  if(!source){status('No eligible clipboard geometry',true);return;}
  const destination=point??(hoverPoint?insertionPoint(hoverPoint):source.anchor);
  clearReview();moveKey=false;stampDraft={base,source,point:destination};
  canvas.focus({preventScroll:true});status('Position copied footprints · click or E reviews · Esc cancels');paint();
 }
 function finishStamp(screen=null){
  const d=stampDraft;if(!d||gesture||d.base!==host.view())return;
  if(screen)d.point=insertionPoint(screen);
  const sample=nwStampSample(d.source,d.point);
  if(!sample?.valid){status('Paste needs a nonzero translation or reflection within the native coordinate envelope',true);paint();return;}
  try{
   previewEditorRequest({operation:'replicate',targetIds:d.source.ids,mode:d.source.mode,dx:sample.dx,dy:sample.dy});
   el('nw-preview-label').textContent='REVIEW — paste · E applies';paint();
  }catch(error){if(d.base===host.view()&&!review)stampDraft=d;reportError(error);paint();}
 }
 function paintStampDraft(width,height){
  const d=stampDraft;if(!d||d.base!==host.view())return;
  const sample=nwStampSample(d.source,d.point);if(!sample)return;
  ctx.save();ctx.fillStyle=sample.valid?'rgba(8,123,131,.18)':'rgba(180,70,35,.18)';ctx.strokeStyle=sample.valid?'#087b83':'#b44623';ctx.lineWidth=2;ctx.setLineDash([5,3]);
  for(const area of sample.areas){
   ctx.beginPath();for(const p of area.polygons)for(const ring of [p.outer,...p.holes]){
    const points=ring.map(v=>nwWorldToScreen(v,camera,width,height));ctx.moveTo(points[0].x,points[0].y);for(const v of points.slice(1))ctx.lineTo(v.x,v.y);ctx.closePath();
   }ctx.fill('evenodd');ctx.stroke();
  }ctx.restore();
  el('nw-preview-label').textContent='LIVE — paste · click or E reviews';
  el('nw-live-feedback').textContent=sample.dx.toFixed(2)+' m X · '+sample.dy.toFixed(2)+' m Y · '+(sample.valid?'unvalidated':'outside placement envelope or zero offset')+' · Esc cancels';
 }
 el('nw-paste-map').addEventListener('click',()=>editorCommands.run('stamp'));
 el('nw-copy').addEventListener('click',()=>editorCommands.run('copy'));
 el('nw-paste').addEventListener('click',()=>editorCommands.run('paste'));
 el('nw-duplicate').addEventListener('click',()=>editorCommands.run('duplicate'));
 el('nw-mirror-x').addEventListener('click',()=>previewReplication('mirror-x',selectedIds));
 el('nw-mirror-y').addEventListener('click',()=>previewReplication('mirror-y',selectedIds));
 el('nw-formation-preview').addEventListener('click',()=>{try{previewEditorRequest({operation:'formation',targetIds:[...selectedIds],mode:el('nw-formation-mode').value});}catch(e){reportError(e);}});
 el('nw-formation-mode').addEventListener('change',()=>{clearReview();paint();});
 for(const id of ['nw-angle-snap','nw-angle-step','nw-angle-tolerance'])el(id).addEventListener('change',()=>cancelGesture());
 el('nw-vertex-mode').addEventListener('change',()=>{clearReview();vertexKeys=[];el('nw-vertex-replacement').value='';el('nw-frontage-pick').checked=false;syncVertexOptions();paint();});
 el('nw-vertex-index').addEventListener('change',()=>{if(!review&&!gesture){chooseVertex(el('nw-vertex-index').value);paint();}});
 el('nw-vertex-move').addEventListener('click',()=>{const x=el('nw-vertex-dx').value,y=el('nw-vertex-dy').value;if(x.trim()&&y.trim())previewVertexControl('move',Number(x),Number(y));else status('Enter both vertex displacement values',true);});
 el('nw-vertex-insert').addEventListener('click',()=>previewVertexControl('insert'));
 el('nw-vertex-delete').addEventListener('click',()=>previewVertexControl('delete'));
 el('nw-frontage-pick').addEventListener('change',()=>{clearReview();if(el('nw-frontage-pick').checked){el('nw-vertex-mode').value='off';vertexKeys=[];syncVertexOptions();}paint();});
 el('nw-frontage-edge').addEventListener('change',()=>{clearReview();paint();});
 el('nw-frontage-preview').addEventListener('click',()=>reviewSelectedFrontage(selectedFrontageEdge()));
 el('nw-scale-factor').addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-scale-space','nw-scale-x','nw-scale-y'])el(id).addEventListener('input',()=>{clearReview();paint();});
 el('nw-axis-scale').addEventListener('click',()=>{
  const x=el('nw-scale-x').value,y=el('nw-scale-y').value,fields=pivotFields();
  if(!x.trim()||!y.trim()||fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter both scale factors and a valid pivot',{},'editor'));return;}
  previewScale({operation:'scale',mode:selectedIds.length===1?'resize':'group',targetIds:[...selectedIds],factorX:Number(x),factorY:Number(y),...(el('nw-scale-space').value==='local'?{axisSpace:'local'}:{}),...fields});
 });
 el('nw-transform-guides').addEventListener('change',()=>{cancelGesture();paint();});
 for(const id of ['nw-pivot-mode','nw-pivot-x','nw-pivot-y'])el(id).addEventListener('input',()=>{clearReview();syncPivotInputs();paint();});
 function previewRotation(intent,allowClearance,fromApi=false){
  if(!fromApi){try{return previewEditorRequest({...intent,allowClearance});}catch(error){reportError(error);return null;}}
  clearReview();
  try{
   review=host.previewRotation(intent,allowClearance);
   el('nw-effects').textContent=review.effects.map(e=>(e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id).join('\n');
   el('nw-preview-label').textContent='REVIEW — '+(fromApi?'API rotation':'rotation')+' · '+review.intent.angleDegrees+'° · '+review.strategy;
   status('Review exact rotation effects');paint();return review;
  }catch(error){reportError(error);if(fromApi)throw error;return null;}
 }
 el('nw-rotate').addEventListener('click',()=>{
  const value=el('nw-angle').value;
  if(!value.trim()){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a rotation angle',{},'editor'));return;}
  const fields=pivotFields();if(fields===null){clearReview();reportError(new NwDiagnosticError('INVALID_INPUT','Enter a finite custom pivot within world bounds',{},'editor'));return;}
  previewRotation({operation:'rotate',targetIds:[...selectedIds],angleDegrees:Number(value),...fields},el('nw-rotation-clearance').checked);
 });
 el('nw-angle').addEventListener('input',()=>{clearReview();paint();});
 el('nw-rotation-clearance').addEventListener('change',()=>{clearReview();paint();});
 el('nw-allow-access-loss').addEventListener('change',()=>{clearReview();paint();});
 el('nw-next-disconnected').addEventListener('click',()=>{
  if(!selectionUnlocked()||!adminIdle()||!disconnectedIds.length)return;
  const index=(disconnectedIds.indexOf(selectedId)+1)%disconnectedIds.length;
  inspect(disconnectedIds[index]);adminFocus();status('Disconnected building '+(index+1)+' of '+disconnectedIds.length+' · Reconnect access in inspector');
 });
 el('nw-preview').addEventListener('click',preview);
 el('nw-adaptive').addEventListener('change',()=>{if(el('nw-adaptive').checked)el('nw-access-repair').checked=false;syncClearanceOption();clearReview();paint();});
 el('nw-reconstruct').addEventListener('change',()=>{clearReview();paint();});
 el('nw-access-repair').addEventListener('change',()=>{if(el('nw-access-repair').checked){el('nw-adaptive').checked=false;el('nw-unified').checked=false;}syncClearanceOption();clearReview();paint();});
 el('nw-unified').addEventListener('change',()=>{if(el('nw-unified').checked)el('nw-access-repair').checked=false;syncClearanceOption();clearReview();paint();});
 el('nw-retire').addEventListener('click',()=>editorCommands.run('retire'));
 el('nw-land-load').addEventListener('click',()=>{
  clearReview();
  try{
   const e=host.view().document.project.world.entities.find(e=>e.id===selectedId);
   if(!['parcel','settlement','region'].includes(e?.kind))throw new NwDiagnosticError('INVALID_INPUT','Select a parcel, settlement or region first',{},'editor');
   el('nw-land-polygons').value=JSON.stringify(e.geometry.polygons,null,2);
   const points=e.geometry.polygons.flatMap(p=>p.outer);
   for(const [id,value] of [['nw-land-minx',Math.min(...points.map(p=>p.x))],['nw-land-maxx',Math.max(...points.map(p=>p.x))],['nw-land-miny',Math.min(...points.map(p=>p.y))],['nw-land-maxy',Math.max(...points.map(p=>p.y))]])el(id).value=String(value);
   el('nw-land-cut').value=String((Number(el('nw-land-minx').value)+Number(el('nw-land-maxx').value))/2);
   paint();status('Selected '+e.kind+' bounds loaded; edit values to review');
  }catch(e){reportError(e);}
 });
 function previewLand(){
  clearReview();
  try{
   const number=id=>{const s=el(id).value;if(!s.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter land coordinates',{},'editor');return Number(s);};
   const operation=el('nw-land-operation').value;
   if(operation.endsWith('-polygon')){
    const raw=el('nw-land-polygons').value;
    if(raw.length>1048576)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Polygon input exceeds 1 MiB',{},'editor');
    let polygons;try{polygons=JSON.parse(raw);}catch{throw new NwDiagnosticError('INVALID_INPUT','Enter valid polygon JSON',{},'editor');}
    const q=operation==='settlement-create-polygon'||operation==='region-create-polygon'?{operation:'container-create-polygon',containerKind:operation.split('-')[0],polygons}:operation==='container-reshape-polygon'?{operation,targetId:selectedId,polygons}:operation==='reshape-polygon'?{operation:'land-reshape-polygon',targetId:selectedId,polygons}:{operation:'land-create-polygon',polygons};
    previewEditorRequest(q);return;
   }
   const op='land-'+operation;
   const bounds=()=>({minX:number('nw-land-minx'),minY:number('nw-land-miny'),maxX:number('nw-land-maxx'),maxY:number('nw-land-maxy')});
   const request=operation==='container-retire'?{operation,targetId:selectedId}:operation==='container-reshape'?{operation,targetId:selectedId,...bounds()}:['settlement-create','region-create'].includes(operation)?{operation:'container-create',containerKind:operation.split('-')[0],...bounds()}:operation==='split'?{operation:op,targetId:selectedId,axis:el('nw-land-axis').value,cut:number('nw-land-cut')}:{operation:op,...(operation==='reshape'?{targetId:selectedId}:{}),...bounds()};
   previewEditorRequest(request);
  }catch(e){reportError(e);}
 }
 el('nw-land-preview').addEventListener('click',previewLand);
 const waterPanel=doc.createElement('details');waterPanel.id='nw-water-tools';
 const waterSummary=doc.createElement('summary');waterSummary.textContent='Royal Waters — draw and edit';waterPanel.append(waterSummary);
 const waterField=(id,title,tag='input')=>{const label=doc.createElement('label'),field=doc.createElement(tag);label.textContent=title;field.id=id;label.append(field);waterPanel.append(label);return field;};
 const waterKind=waterField('nw-water-kind','New water type','select');for(const kind of ['river','lake','ocean']){const option=doc.createElement('option');option.value=kind;option.textContent=kind[0].toUpperCase()+kind.slice(1);waterKind.append(option);}waterKind.value='lake';
 const waterName=waterField('nw-water-name','New water name');waterName.value='New water';waterName.maxLength=256;
 const waterWidth=waterField('nw-water-width','New river width (m)');waterWidth.type='number';waterWidth.min='.01';waterWidth.step='any';waterWidth.value='8';waterWidth.title='Width for the next river route. Edit existing banks to change an accepted river.';
 const waterButton=(id,title,run)=>{const button=doc.createElement('button');button.id=id;button.type='button';button.textContent=title;button.addEventListener('click',run);waterPanel.append(button);};
 waterButton('nw-water-route','Draw river route',()=>startLandDraft('river-route'));
 waterButton('nw-water-outline','Draw shoreline',()=>startLandDraft('waterBody'));
 waterField('nw-water-ring','Shoreline or island to redraw','select');
 waterButton('nw-water-reshape','Redraw selected shoreline',()=>startLandDraft('reshape'));
 waterButton('nw-water-edit-banks','Edit banks — points and edges',()=>{if(inspectorInfo?.kind!=='waterBody'||selectedIds.length!==1)return;toggleVertexMode();canvas.focus({preventScroll:true});if(vertexMode()!=='off')status('Edit banks: drag points to bend, choose Edges to widen a stretch, or Insert to add detail. E reviews/applies; Esc cancels.');});
 waterButton('nw-water-island','Add island to selected water',()=>startLandDraft('append-hole'));
 waterButton('nw-water-delete','Review water deletion',()=>{try{previewEditorRequest({operation:'container-retire',targetId:selectedId});}catch(error){reportError(error);}});
 function syncWaterControls(){
  const list=el('nw-water-ring');if(!list)return;
  const target=selectedIds.length===1&&inspectorRoots[0]?.kind==='waterBody'?inspectorRoots[0]:null;
  if(target!==waterControlTarget||!list.options.length){const prior=target?.id===waterControlTarget?.id?list.value:'0:0';waterControlTarget=target;const options=[];target?.geometry.polygons.forEach((p,i)=>{for(let j=0;j<=p.holes.length;j++){const option=doc.createElement('option');option.value=i+':'+j;option.textContent='Part '+(i+1)+' — '+(j?'island '+j:'outer shoreline');options.push(option);}});list.replaceChildren(...options);list.value=[...list.options].some(o=>o.value===prior)?prior:(list.options[0]?.value??'');}
  const busy=!!review||!!gesture||!!landDraft||!!roadDraft||!!insertionDraft||!!stampDraft;
  for(const id of ['nw-water-ring','nw-water-reshape','nw-water-island','nw-water-edit-banks','nw-water-delete'])el(id).disabled=!target||busy;
 }
 const waterHelp=doc.createElement('p');waterHelp.textContent='Click route or shoreline points. E reviews, E applies; Esc cancels. Water blocks buildings and unbridged roads. Use the Water selection filter to pick beneath other objects. Islands are dry holes; another overlapping water body can still cover them.';waterPanel.append(waterHelp);doc.querySelector('aside').append(waterPanel);const waterToggle=doc.createElement('button');waterToggle.id='nw-water-toggle';waterToggle.type='button';waterToggle.textContent='Water';waterToggle.addEventListener('click',()=>{if(el('nw-inspector-toggle').getAttribute('aria-expanded')!=='true')el('nw-inspector-toggle').click();waterPanel.open=true;waterPanel.scrollIntoView({block:'nearest'});});doc.querySelector('header').append(waterToggle);

 const bridgePanel=doc.createElement('details');bridgePanel.id='nw-bridge-tools';const bridgeSummary=doc.createElement('summary');bridgeSummary.textContent='Advanced bridge construction';bridgePanel.append(bridgeSummary);doc.querySelector('aside').append(bridgePanel);
 const bridgeField=(id,title,tag='input')=>{const label=doc.createElement('label'),field=doc.createElement(tag);label.textContent=title;field.id=id;label.append(field);bridgePanel.append(label);return field;};
 const bridgeName=bridgeField('nw-bridge-name','Bridge name');bridgeName.value='New bridge';bridgeName.maxLength=256;
 const bridgeFrom=bridgeField('nw-bridge-from','Start station (m)'),bridgeTo=bridgeField('nw-bridge-to','End station (m)'),bridgeWidth=bridgeField('nw-bridge-width','Deck width (m)'),bridgeRoadWidth=bridgeField('nw-bridge-carrier-width','New road / pedestrian width (m)'),bridgeShift=bridgeField('nw-bridge-shift','Move along carrier (m)');
 for(const [field,value] of [[bridgeFrom,20],[bridgeTo,80],[bridgeWidth,8],[bridgeRoadWidth,4],[bridgeShift,5]]){field.type='number';field.step='any';field.value=String(value);}
 const bridgeCarrier=bridgeField('nw-bridge-carrier','Carrier','select');
 const bridgeButton=(id,title,fn)=>{const b=doc.createElement('button');b.id=id;b.type='button';b.textContent=title;b.addEventListener('click',()=>{try{fn();}catch(e){reportError(e);}});bridgePanel.append(b);};
 function bridgeCarriers(){const value=bridgeCarrier.value;bridgeCarrier.replaceChildren();for(const e of host.view()?.document.project.world.entities??[])if(['road','accessPath'].includes(e.kind)){const o=doc.createElement('option');o.value=e.id;o.textContent=(e.kind==='road'?'Road':'Pedestrian path')+' '+e.id;bridgeCarrier.append(o);}if([...bridgeCarrier.options].some(o=>o.value===value))bridgeCarrier.value=value;}
 function bridgeSpanFields(){return {fromDistance:Number(bridgeFrom.value),toDistance:Number(bridgeTo.value),deckWidth:Number(bridgeWidth.value),name:bridgeName.value};}
 function bridgeDeclaration(adjust=false){const s=bridgeSpanFields();return {operation:adjust?'bridge-reshape':'bridge-create',...(adjust?{targetId:bridgeSelected().id}:{}),intervals:[{carrierId:bridgeCarrier.value,fromDistance:s.fromDistance,toDistance:s.toDistance}],name:s.name,deckWidth:s.deckWidth};}
 function bridgeSelected(){const e=host.view()?.document.project.world.entities.find(e=>e.id===selectedId);if(e?.kind!=='bridgeSpan')throw new NwDiagnosticError('INVALID_INPUT','Select a bridge using the Bridge filter or entity selector',{},'editor');return e;}
 function bridgeLoad(){bridgeCarriers();const e=host.view()?.document.project.world.entities.find(e=>e.id===selectedId);if(e?.kind==='bridgeSpan'){if(e.geometry.intervals.length!==1)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','This control edits one carrier span; use the documented interval-chain command for a multi-carrier bridge',{},'editor');const i=e.geometry.intervals[0];bridgeCarrier.value=i.carrierId;bridgeFrom.value=String(i.fromDistance);bridgeTo.value=String(i.toDistance);bridgeWidth.value=String(e.payload.deckWidth);bridgeName.value=e.payload.name;}else if(['road','accessPath'].includes(e?.kind)){bridgeCarrier.value=e.id;bridgeWidth.value=String(Math.max(e.payload.width,Number(bridgeWidth.value)));}status('Bridge dimensions loaded · stations are metres from the carrier start');}
 function bridgeEdit(shift=0){const e=bridgeSelected();if(e.geometry.intervals.length!==1)throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Use the interval-chain command for this multi-carrier bridge',{},'editor');const s=bridgeSpanFields();previewEditorRequest({operation:'bridge-reshape',targetId:e.id,intervals:[{carrierId:bridgeCarrier.value,fromDistance:s.fromDistance+shift,toDistance:s.toDistance+shift}],name:s.name,deckWidth:s.deckWidth});}
 bridgeButton('nw-bridge-load','Load selected carrier / bridge',bridgeLoad);
 bridgeButton('nw-bridge-create','Review bridge on carrier',()=>previewEditorRequest(bridgeDeclaration()));
 bridgeButton('nw-bridge-reshape','Review bridge dimensions',()=>bridgeEdit());
 bridgeButton('nw-bridge-move','Review move along carrier',()=>bridgeEdit(Number(bridgeShift.value)));
 bridgeButton('nw-bridge-retire','Review bridge deletion',()=>previewEditorRequest({operation:'bridge-retire',targetId:bridgeSelected().id}));
 function startBridgeDrawing(kind){if(review||gesture||roadDraft||landDraft){blocked();return;}clearReview();roadDraft={base:host.view(),width:Number(bridgeRoadWidth.value),nodes:[],points:[],hover:null,crossing:kind};canvas.focus({preventScroll:true});status('Explicit '+(kind==='road'?'road':'pedestrian')+' + bridge · click road or path endpoints · E reviews · Esc cancels');paint();}
 bridgeButton('nw-bridge-draw-road','Draw road + declared bridge',()=>startBridgeDrawing('road'));
 bridgeButton('nw-bridge-draw-path','Draw pedestrian path + declared bridge',()=>startBridgeDrawing('accessPath'));
 const roadBridge=bridgeField('nw-road-with-bridge','Include declared bridge with ordinary Draw road');roadBridge.type='checkbox';
 const waterBridge=bridgeField('nw-water-with-bridge','Include declared bridge with next water drawing');waterBridge.type='checkbox';const waterBridgeMode=bridgeField('nw-water-bridge-mode','Bridge action for next water drawing','select');for(const [value,title] of [['create','Create declared bridge'],['adjust','Adjust selected bridge']]){const o=doc.createElement('option');o.value=value;o.textContent=title;waterBridgeMode.append(o);}
 function bridgeArm(which){if(review||gesture||roadDraft||landDraft){blocked();return;}bridgeLoad();const e=bridgeSelected();clearReview();bridgePick={base:host.view(),entity:e,which,dragging:false,preview:e};canvas.focus({preventScroll:true});status('Drag '+(which==='move'?'the bridge deck':'the '+which+' abutment')+' along its carrier · Esc cancels');paint();}
 bridgeButton('nw-bridge-drag-start','Drag start abutment',()=>bridgeArm('start'));bridgeButton('nw-bridge-drag-end','Drag end abutment',()=>bridgeArm('end'));bridgeButton('nw-bridge-drag-move','Drag span along carrier',()=>bridgeArm('move'));
 const bridgeHelp=doc.createElement('p');bridgeHelp.textContent='Choose explicit start/end metre stations and a deck wide enough for the carrier. Ends must be fully dry or reach an actual road/path endpoint. Blue drafts are unvalidated. E applies a reviewed crossing; Esc cancels. Roads may end or share connected bridge junctions over water. Ordinary drawing generates bridges automatically. These are optional explicit tools. Every wet branch needs its own bridge coverage. Supported carrier splits, merges and welds preserve their bridges.';bridgePanel.append(bridgeHelp);
 const bridgeToggle=doc.createElement('button');bridgeToggle.id='nw-bridge-toggle';bridgeToggle.type='button';bridgeToggle.textContent='Advanced bridges';bridgeToggle.addEventListener('click',()=>{if(el('nw-inspector-toggle').getAttribute('aria-expanded')!=='true')el('nw-inspector-toggle').click();bridgeCarriers();bridgePanel.open=true;bridgePanel.scrollIntoView({block:'nearest'});});doc.querySelector('header').append(bridgeToggle);
 function bridgeStationAt(screen,pick){const {width,height}=dimensions(),p=nwScreenToWorld(screen,camera,width,height),i=pick.entity.geometry.intervals[pick.intervalIndex??0],plan=pick.base.plan,line=[...plan.roads,...plan.paths].find(e=>e.id===i.carrierId);let station=0,best=null;for(let k=1;k<line.points.length;k++){const a=line.points[k-1],b=line.points[k],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(len*len))),d=Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);if(!best||d<best.distance)best={distance:d,station:station+t*len};station+=len;}return best;}
 function bridgeWidgetLayout(){
  if(!guidesVisible()||review||gesture||selectedIds.length!==1||hiddenLayers.has('bridgeSpan'))return null;
  const v=host.view();if(!v)return null;
  if(bridgeWidgetCache?.view!==v||bridgeWidgetCache.id!==selectedId){const e=v.document.project.world.entities.find(e=>e.id===selectedId);bridgeWidgetCache={view:v,id:selectedId,decks:e?.kind==='bridgeSpan'?nwBridgeDecks(e,new Map(v.document.project.world.entities.map(e=>[e.id,e]))):null};}
  const {width,height}=dimensions();return nwBridgeHandleLayout(bridgeWidgetCache.decks,camera,width,height);
 }

 function drawBridgeWidgets(layout){if(!layout)return;ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#087b83';ctx.fillStyle='#fff9df';for(const h of layout.handles){if(h.center){ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(h.center.x,h.center.y);ctx.lineTo(h.x,h.y);ctx.stroke();ctx.setLineDash([]);}ctx.beginPath();if(h.kind==='width')ctx.rect(h.x-6,h.y-6,12,12);else ctx.arc(h.x,h.y,7,0,Math.PI*2);ctx.fill();ctx.stroke();}ctx.restore();}
 function paintBridgePick(width,height){
  if(!bridgePick){drawBridgeWidgets(bridgeWidgetLayout());return;}if(bridgePick.base!==host.view())return;
  const es=bridgePick.entities??(bridgePick.entities=new Map(bridgePick.base.document.project.world.entities.map(e=>[e.id,e])));ctx.save();try{const decks=nwBridgeDecks(bridgePick.preview,es);ctx.strokeStyle='#087b83';ctx.fillStyle='#86d4eb';ctx.globalAlpha=.8;for(const deck of decks){const a=nwWorldToScreen(deck.points[0],camera,width,height);ctx.beginPath();ctx.moveTo(a.x,a.y);for(const p of deck.points.slice(1)){const q=nwWorldToScreen(p,camera,width,height);ctx.lineTo(q.x,q.y);}ctx.lineWidth=Math.max(2,deck.width*camera.zoom);ctx.stroke();}ctx.globalAlpha=1;drawBridgeWidgets(nwBridgeHandleLayout(decks,camera,width,height));}catch{}finally{ctx.restore();}
  el('nw-preview-label').textContent='LIVE — bridge '+(bridgePick.which==='width'?'width':'length')+' · unvalidated';
 }
 function cancelBridgePick(){const p=bridgePick;if(!p)return;bridgePick=null;if(p.pointerId!==undefined&&canvas.hasPointerCapture(p.pointerId))canvas.releasePointerCapture(p.pointerId);el('nw-preview-label').textContent='Accepted city';syncCompactBridge(host.view()?.document.project.world.entities.find(e=>e.id===selectedId));paint();status('Bridge adjustment canceled');}
 canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!bridgePick&&!moveKey&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const h=nwPickBridgeHandle(bridgeWidgetLayout(),local(e));if(h){const entity=bridgeSelected();clearDiagnostic();bridgePick={base:host.view(),entity,which:h.kind,intervalIndex:h.intervalIndex??0,widget:h,preview:entity,dragging:false};}}
  if(!bridgePick)return;e.preventDefault();e.stopImmediatePropagation();const p=bridgePick,hit=bridgeStationAt(local(e),p),i=p.entity.geometry.intervals[p.intervalIndex??0],end=p.which==='start'?i.fromDistance:i.toDistance;
  if(!p.widget&&(p.which==='move'?hit.station<Math.min(i.fromDistance,i.toDistance)||hit.station>Math.max(i.fromDistance,i.toDistance)||hit.distance>p.entity.payload.deckWidth/2+10/camera.zoom:Math.abs(hit.station-end)>12/camera.zoom||hit.distance>12/camera.zoom)){status('Grab the highlighted '+(p.which==='move'?'deck':'abutment'),true);return;}
  p.dragging=true;p.baseCameraZoom=camera.zoom;p.pointerId=e.pointerId;p.startScreen=local(e);p.startStation=hit.station;canvas.setPointerCapture(e.pointerId);
 },true);
 function sampleBridgePick(e){
  if(!bridgePick){return;}e.stopImmediatePropagation();const p=bridgePick;if(!p.dragging||p.pointerId!==e.pointerId)return;if(p.base!==host.view()){cancelBridgePick();return;}
  if(p.which==='width'){const width=nwBridgeWidthSample(p.entity.payload.deckWidth,p.widget,p.startScreen,local(e),p.baseCameraZoom??camera.zoom);p.preview={...p.entity,payload:{...p.entity.payload,deckWidth:width}};compactWidth.value=String(width);}
  else{const index=p.intervalIndex??0,i=p.entity.geometry.intervals[index],station=bridgeStationAt(local(e),p).station,delta=station-p.startStation,next={...i,...(p.which==='start'?{fromDistance:p.widget?i.fromDistance+delta:station}:p.which==='end'?{toDistance:p.widget?i.toDistance+delta:station}:{fromDistance:i.fromDistance+delta,toDistance:i.toDistance+delta})};p.preview={...p.entity,geometry:{...p.entity.geometry,intervals:p.entity.geometry.intervals.map((a,k)=>k===index?next:a)}};bridgeFrom.value=String(next.fromDistance);bridgeTo.value=String(next.toDistance);compactLength.value=String(p.preview.geometry.intervals.reduce((n,a)=>n+Math.abs(a.toDistance-a.fromDistance),0));}
  queuePaint();
 }
 canvas.addEventListener('pointermove',sampleBridgePick,true);
 canvas.addEventListener('wheel',e=>{if(bridgePick?.dragging){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
 canvas.addEventListener('pointerup',e=>{
  if(bridgePick?.dragging&&bridgePick.pointerId===e.pointerId)sampleBridgePick(e);
  const p=bridgePick;if(!p?.dragging||p.pointerId!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();p.dragging=false;bridgePick=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(p.base!==host.view()||selectedIds.length!==1||selectedId!==p.entity.id){paint();return;}
  if(JSON.stringify(p.preview)===JSON.stringify(p.entity)){paint();return;}
  try{if(p.widget?.internal){const index=p.intervalIndex,key=p.which==='start'?'fromDistance':'toDistance';previewEditorRequest({operation:'bridge-end-adjust',targetId:p.entity.id,intervalIndex:index,end:p.which,distance:p.preview.geometry.intervals[index][key]});}else previewEditorRequest({operation:'bridge-reshape',targetId:p.entity.id,intervals:p.preview.geometry.intervals,name:p.entity.payload.name,deckWidth:p.preview.payload.deckWidth});}catch(error){reportError(error);paint();}
 },true);
 canvas.addEventListener('pointercancel',cancelBridgePick,true);canvas.addEventListener('lostpointercapture',()=>{if(bridgePick?.dragging)cancelBridgePick();},true);win.addEventListener('blur',()=>{if(bridgePick)cancelBridgePick();});
 doc.addEventListener('keydown',e=>{if(prompt.open)return;if(!bridgePick?.dragging&&!(bridgePick&&e.key==='Escape'))return;e.preventDefault();e.stopImmediatePropagation();if(e.key==='Escape')cancelBridgePick();},true);

 const compactBridge=doc.createElement('details');compactBridge.id='nw-bridge-inspector';compactBridge.hidden=true;compactBridge.open=true;const compactSummary=doc.createElement('summary');compactSummary.textContent='Bridge';compactBridge.append(compactSummary);doc.querySelector('aside').prepend(compactBridge);
 const compactField=(id,title,tag='input')=>{const l=doc.createElement('label'),f=doc.createElement(tag);l.textContent=title;f.id=id;l.append(f);compactBridge.append(l);return f;};
 const compactStyle=compactField('nw-bridge-appearance','Appearance','select');for(const style of ['wood','stone','iron']){const o=doc.createElement('option');o.value=style;o.textContent=style[0].toUpperCase()+style.slice(1);compactStyle.append(o);}
 const compactWidth=compactField('nw-bridge-simple-width','Width (m)'),compactLength=compactField('nw-bridge-length','Length (m)');for(const f of [compactWidth,compactLength]){f.type='number';f.min='.01';f.step='any';}
 const compactHelp=doc.createElement('p');compactHelp.id='nw-bridge-bounds';compactBridge.append(compactHelp);const compactReview=doc.createElement('button');compactReview.id='nw-bridge-customize';compactReview.type='button';compactReview.textContent='Review changes';compactReview.addEventListener('click',()=>{try{const e=bridgeSelected(),q={operation:'bridge-customize',targetId:e.id},width=Number(compactWidth.value),length=Number(compactLength.value);if(compactStyle.value!==(e.payload.appearance??'wood'))q.appearance=compactStyle.value;if(width!==e.payload.deckWidth)q.deckWidth=width;if(!compactLength.disabled&&length!==Math.abs(e.geometry.intervals[0].toDistance-e.geometry.intervals[0].fromDistance))q.length=length;previewEditorRequest(q);}catch(error){reportError(error);}});compactBridge.append(compactReview);
 function syncCompactBridge(info){const panel=el('nw-bridge-inspector');if(!panel)return;const yes=info?.kind==='bridgeSpan';panel.hidden=!yes;if(!yes)return;const e=info,view=host.view(),i=e.geometry.intervals[0],carrier=view.document.project.world.entities.find(e=>e.id===i.carrierId),line=[...view.plan.roads,...view.plan.paths].find(e=>e.id===i.carrierId),length=line?.points.slice(1).reduce((n,p,k)=>n+Math.hypot(p.x-line.points[k].x,p.y-line.points[k].y),0)??0;el('nw-bridge-appearance').value=e.payload.appearance??'wood';el('nw-bridge-simple-width').value=String(e.payload.deckWidth);const es=new Map(view.document.project.world.entities.map(e=>[e.id,e]));el('nw-bridge-simple-width').min=String(Math.max(.01,...e.geometry.intervals.map(a=>es.get(a.carrierId)?.payload.width??.01)));el('nw-bridge-simple-width').max=String(NW_LIMITS.coordinate);el('nw-bridge-length').value=String(e.geometry.intervals.reduce((n,a)=>n+Math.abs(a.toDistance-a.fromDistance),0));el('nw-bridge-length').max=String(i.toDistance>i.fromDistance?length-i.fromDistance:i.fromDistance);el('nw-bridge-length').disabled=e.geometry.intervals.length!==1;el('nw-bridge-bounds').textContent='Drag round end handles for length or square side handles for width. Release to Review; E applies, Esc cancels. Paired middle handles separate sections when shortened. Width must cover every carrier; banks must stay dry.';if(el('nw-inspector-toggle').getAttribute('aria-expanded')!=='true')el('nw-inspector-toggle').click();panel.open=true;}
 function startAutomaticDrawing(path=false){if(review||gesture||roadDraft||landDraft){blocked();return;}clearReview();roadDraft={base:host.view(),width:path?2:Number(el('nw-road-width').value),nodes:[],points:[],hover:null,automaticPath:path};canvas.focus({preventScroll:true});status('Draw '+(path?'path':'road')+' · bridges appear automatically across water · wet endpoints and connected junctions are supported · E reviews');paint();}
 for(const [id,title,path] of [['nw-draw-road','Draw road',false],['nw-draw-path','Draw path',true]]){const b=doc.createElement('button');b.id=id;b.type='button';b.textContent=title;b.addEventListener('click',()=>startAutomaticDrawing(path));doc.querySelector('header').append(b);}
 el('nw-land-draw-start').addEventListener('click',()=>startLandDraft());
 el('nw-land-draw-hole').addEventListener('click',()=>nextLandRing('hole'));
 el('nw-land-draw-part').addEventListener('click',()=>nextLandRing('outer'));
 el('nw-land-draw-review').addEventListener('click',finishLandDraft);
 el('nw-land-draw-back').addEventListener('click',()=>{if(landDraft&&!gesture){landDraft.points.pop();landDraft.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();}});
 function displayRoadReview(fromApi=false){
  el('nw-effects').textContent=review.effects.map(e=>e.actor+' '+e.action+' '+e.kind+' '+e.id).join('\n');
  el('nw-preview-label').textContent='REVIEW — '+(fromApi?'API request':'not applied');status('Review exact affected records');paint();
 }
 function previewJunction(create){
  clearReview();
  try{
   const x=el('nw-junction-x').value,y=el('nw-junction-y').value;
   if(create&&(!x.trim()||!y.trim()))throw new NwDiagnosticError('INVALID_INPUT','Enter junction coordinates',{},'editor');
   previewEditorRequest(create?{operation:'junction-create',x:Number(x),y:Number(y)}:{operation:'junction-retire',targetId:selectedId});
  }catch(e){reportError(e);}
 }
 el('nw-junction-create').addEventListener('click',()=>previewJunction(true));
 el('nw-junction-retire').addEventListener('click',()=>editorCommands.run('retire'));
 el('nw-road-merge').addEventListener('click',()=>{try{previewEditorRequest({operation:'road-merge',targetId:selectedId});}catch(e){reportError(e);}});
 // A3: explicit map-based endpoint selection. No translation/snap fallback
 // and no mutation outside the existing reviewed public API operation.
 el('nw-junction-weld').addEventListener('click',()=>{
  if(weldPick){clearReview();paint();status('Junction weld canceled');return;}
  if(!adminIdle()||!selectedId||!host.view()?.plan.junctions.some(j=>j.id===selectedId))return;
  clearReview();moveKey=false;weldPick={base:host.view(),sourceId:selectedId};
  canvas.focus({preventScroll:true});status('Choose the destination junction on the map; source will retire only after Apply');paint();
 });
 function pickWeldDestination(point){
  const pending=weldPick,view=host.view();
  if(!pending||pending.base!==view||pending.sourceId!==selectedId){clearReview();return;}
  try{
   const {width,height}=dimensions(),world=nwScreenToWorld(point,camera,width,height),allowed=adminAllowed(view,'junction');
   const hits=nwPickNativeCandidates(layerPlan(view.plan),world,camera,'junction').filter(h=>allowed.has(h.id));
   if(hits.length!==1||hits[0].id===pending.sourceId){status('Choose one distinct visible destination junction; zoom in if ambiguous',true);return;}
   previewEditorRequest({operation:'junction-weld',sourceId:pending.sourceId,targetId:hits[0].id});
  }catch(e){reportError(e);}
 }
 for(const id of ['nw-junction-x','nw-junction-y'])el(id).addEventListener('input',()=>{clearReview();paint();});
 function previewRoad(create){
  clearReview();
  try{
   const width=el('nw-road-width').value;
   if(create&&!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter road width',{},'editor');
   previewEditorRequest(create?{operation:'road-create',startId:el('nw-road-start').value,endId:el('nw-road-end').value,width:Number(width)}:{operation:'road-retire',targetId:selectedId});
  }catch(e){reportError(e);}
 }
 el('nw-road-split').addEventListener('click',()=>{
  clearReview();
  try{
   const distance=el('nw-road-split-distance').value;
   if(!distance.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter split distance from start',{},'editor');
   previewEditorRequest({operation:'road-split',targetId:selectedId,distance:Number(distance)});
  }catch(e){reportError(e);}
 });
 el('nw-road-edit-width').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-width-preview').addEventListener('click',()=>{
  clearReview();
  try{
   const width=el('nw-road-edit-width').value;
   if(!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter selected road width in metres',{},'editor');
   previewEditorRequest({operation:'road-width',targetId:selectedId,width:Number(width)});
  }catch(e){reportError(e);}
 });
 el('nw-road-split-distance').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-interior').addEventListener('input',()=>{clearReview();paint();});
 el('nw-road-reshape').addEventListener('click',()=>{
  try{
   const text=el('nw-road-interior').value;
   if(text.length>8192)throw new NwDiagnosticError('INVALID_INPUT','Interior point text exceeds limit',{},'editor');
   const interior=text.trim()?text.trim().split(/\r?\n/).map(line=>{
    const fields=line.split(',').map(v=>v.trim());
    if(fields.length!==2||fields.some(v=>!v||!Number.isFinite(Number(v))))throw new NwDiagnosticError('INVALID_INPUT','Enter one x, y coordinate pair per line',{},'editor');
    return {x:Number(fields[0])||0,y:Number(fields[1])||0};
   }):[];
   previewEditorRequest({operation:'road-reshape',targetId:selectedId,interior});
  }catch(e){reportError(e);}
 });
 el('nw-road-create').addEventListener('click',()=>previewRoad(true));
 el('nw-road-crossroads').addEventListener('click',()=>{
  try{
   const width=el('nw-road-width').value;if(!width.trim())throw new NwDiagnosticError('INVALID_INPUT','Enter road width',{},'editor');
   previewEditorRequest({operation:'road-create-crossroads',targetId:selectedId,startId:el('nw-road-start').value,endId:el('nw-road-end').value,width:Number(width)});
  }catch(e){reportError(e);}
 });
 el('nw-road-retire').addEventListener('click',()=>editorCommands.run('retire'));
 for(const id of ['nw-road-start','nw-road-end','nw-road-width'])el(id).addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-land-operation','nw-land-polygons','nw-land-minx','nw-land-miny','nw-land-maxx','nw-land-maxy','nw-land-axis','nw-land-cut'])el(id).addEventListener('input',()=>{clearReview();paint();});
 for(const id of ['nw-dx','nw-dy'])el(id).addEventListener('input',()=>{clearReview();paint();});
 function cancelReviewedFromUI(){
  try{
   if(gesture)cancelGesture();
   if(review){
    if(review.intent.operation==='city-palette'){clearReview();paint();status('City style canceled');return;}
    const token=integration.reviewIdFor(review);
    if(!token)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale or unknown review ID',{},'editor');
    integration.api.edit.cancel(token);
   }else{clearReview();paint();status('Move canceled');}
  }catch(error){reportError(error);}
 }
 el('nw-cancel').addEventListener('click',cancelReviewedFromUI);
 for(const id of ['nw-insert-width','nw-insert-depth','nw-insert-height','nw-insert-angle','nw-insert-frontage'])el(id).addEventListener('input',()=>{if(insertionDraft&&!gesture){clearDiagnostic();paint();}});
 el('nw-insert-review').addEventListener('click',()=>{if(insertionDraft&&!gesture){canvas.focus({preventScroll:true});finishInsertion();}});
 el('nw-insert-cancel').addEventListener('click',()=>{if(insertionDraft){clearReview();paint();status('Insertion canceled');}});
 function commitReview(approvedIds,propagate=false){
  if(!review||gesture){if(propagate)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture or request a review first',{},'editor');return;}
  const id=selectedId;
  try{
   const service=['access-disconnect','access-reconnect','access-regenerate'].includes(review.intent.operation),replication=review.intent.operation==='replicate',formation=review.intent.operation==='formation',vertex=NW_VERTEX_OPERATIONS.includes(review.intent.operation),frontage=review.intent.operation==='frontage',scale=review.intent.operation==='scale',rotation=review.intent.operation==='rotate',clearance=['retire','group-retire','adaptive-move'].includes(review.intent.operation),access=review.intent.operation==='access-move',policy=review.intent.operation==='policy',coordinated=review.intent.operation==='coordinated-move',group=review.intent.operation==='group-translate',road=['road-create','road-retire','junction-create','junction-retire','road-split','road-create-crossroads','road-merge','road-reshape','road-width','junction-weld','road-draw'].includes(review.intent.operation),land=!!review.intent.operation&&!clearance&&!access&&!policy&&!coordinated&&!road&&!group&&!rotation&&!scale&&!frontage&&!vertex&&!formation&&!replication&&!service,roadCreated=review.effects.find(e=>['road','junction'].includes(e.kind)&&e.action==='create')?.id,created=review.effects.find(e=>['bridgeSpan','parcel','building','region','settlement','waterBody'].includes(e.kind)&&e.action==='create')?.id;
   const reviewIntentOperation=review.intent.operation,groupRetire=reviewIntentOperation==='group-retire';
   const weldedTarget=review.intent.operation==='junction-weld'?review.intent.targetId:null;
   const replicationCopies=replication?review.effects.filter(e=>e.action==='create'&&['parcel','building','region','settlement'].includes(e.kind)).map(e=>e.id):[];
   const automaticCreated=review.intent.operation==='automatic-crossing'?review.effects.find(e=>e.action==='create'&&['waterBody','road','accessPath'].includes(e.kind))?.id:null;
   const applied=review,result=host.applyMove(applied,approvedIds);
   return finishAccepted(result,'apply',()=>{
   scatterEditor?.accepted(applied,result);
   clearReview();
   if(reviewIntentOperation==='artwork-matching-edit'){show(result,true);status('Automatic matching applied');}
   else if(reviewIntentOperation==='artwork-catalogue-edit'){show(result,true);status('Artwork catalogue applied');}
   else if(reviewIntentOperation==='theme-import'||reviewIntentOperation==='theme-update-bundle'){show(result,true);status(reviewIntentOperation==='theme-import'?'Combined theme applied':'Tracked theme parts updated');}
   else if(reviewIntentOperation?.startsWith('artwork-update-')){show(result,true);status('Tracked artwork change applied');}
   else if(reviewIntentOperation?.startsWith('canvas-preset-')){show(result,true);status('Tracked appearance preset applied');}
   else if(reviewIntentOperation==='canvas-appearance-edit'){show(result,true);status('Saved appearance applied');}
   else if(reviewIntentOperation==='scatter-edit'){show(result,true);status('Visual detail applied');}
   else if(service){show(result,true);status('Native access service applied');}
   else if(replication){show(result,true,replicationCopies.length?replicationCopies:null);status('Royal replication applied');}
   else if(formation){show(result,true);status('Royal formation applied');}
   else if(vertex){show(result,true);status('Native vertex edit applied');}
   else if(frontage){show(result,true);status('Functional frontage applied');}
   else if(scale){show(result,true);status('Scaling applied');}
    else if(rotation){show(result,true);status('Rotation applied');}
   else if(clearance){show(result,true);status(groupRetire?'Native group deletion applied':'Native clearance applied');}
   else if(access){show(result,true);status('Native access repair applied');}
   else if(policy){show(result,true);status('Native policy applied');}
   else if(coordinated){show(result,true);status('Native coordinated move applied');}
   else if(group){show(result,true);status('Native group move applied');}
   else if(road){show(result,true);if(weldedTarget||roadCreated)inspect(weldedTarget||roadCreated);status(weldedTarget?'Junction weld applied':'Native road edit applied');}
   else if(land){show(result,true);inspect(automaticCreated|| (created&&(['asset-instantiate','building-create','building-image-create','create','container-create'].includes(reviewIntentOperation)||!id||!result.document.project.world.entities.some(e=>e.id===id))?created:id));status(reviewIntentOperation==='water-translate'?'Water moved':automaticCreated?'Edit and required crossings applied':'Native land edit applied');}
   else{el('nw-revision').textContent=String(result.revision);inspect(id);status('Native move applied');}
   });
  }catch(e){nwObserveFailure(()=>{clearReview();paint();},e,{stage:'cleanup'});reportError(e);if(propagate)throw e;}
 }
 function commitRoutineGesture(ids){
  if(el('nw-auto-commit-gesture').checked&&nwEditorRoutineGesture(review,ids)&&host.isReviewCurrent(review))el('nw-apply').click();
 }
 el('nw-apply').addEventListener('click',()=>{
  if(!review||gesture)return;
  try{
   if(review.intent.operation==='city-palette'){
    let result;
    try{result=host.applyPalette(review);}
    catch(error){clearReview();paint();throw error;}
    finishAccepted(result,'apply',()=>{clearReview();show(result,true);status('City style applied');});
    return;
   }
   const token=integration.reviewIdFor(review);
   if(!token)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale or unknown review ID',{},'editor');
   integration.api.edit.apply(token,review.effects.map(e=>e.id));
  }catch(error){reportError(error);}
 });
 function requestPublicApply(expected,approvedIds){
  if(gesture||review!==expected||!host.isReviewCurrent(expected))throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale review or active pointer gesture',{},'editor');
  return commitReview(approvedIds,true);
 }
 function requestPublicCancel(expected){
  if(gesture||review!==expected||!host.isReviewCurrent(expected))throw new NwDiagnosticError('STALE_REVIEW','Mappo API: stale review or active pointer gesture',{},'editor');
  clearReview();paint();status('Move canceled');
 }
 function requestPublicHistory(direction){
  if(gesture)throw new NwDiagnosticError('STALE_REVIEW','Mappo API: finish current pointer gesture first',{},'editor');
  return replay(direction,true);
 }
 function replay(direction,propagate=false){
  clearReview();cancelGesture();
  try{const result=host[direction]();return finishAccepted(result,direction,()=>{show(result,true);status(direction==='undo'?'Native edit undone':'Native edit redone');});}
  catch(e){nwObserveFailure(()=>{syncHistory();paint();},e,{stage:'cleanup'});reportError(e);if(propagate)throw e;}
 }
 function replayFromUI(direction){
  if(review||gesture||insertionDraft||stampDraft){blocked();return;}
  try{integration.api.edit[direction]();}catch(error){reportError(error);}
 }
 el('nw-undo').addEventListener('click',()=>replayFromUI('undo'));
 el('nw-redo').addEventListener('click',()=>replayFromUI('redo'));
 win.addEventListener('keydown',e=>{
  if(prompt.open)return;
  if(el('nw-api-playground')?.open||paletteDesk?.open||groundPaint?.open||styleExchange?.open||scatterEditor?.open||appearanceEditor?.open||artworkEditor?.open||matchingEditor?.open||artworkImporter?.open||artworkPacks?.open||presetEditor?.open||presetUpdatesEditor?.open||artworkUpdatesEditor?.open||themeEditor?.open)return;
  if(!el('nw-context-menu').hidden){if(e.key==='Escape'){e.preventDefault();adminCloseMenu();canvas.focus({preventScroll:true});}return;}
  if(stampDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Paste canceled');}
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishStamp();}
   return;
  }
  if(insertionDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Insertion canceled');}
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishInsertion();}
   return;
  }
  if(landDraft?.brush){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Brush canceled');}
   return;
  }
 if(landDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Land drawing canceled');}
   else if(!editable(e.target)&&!gesture&&e.key==='Backspace'){e.preventDefault();landDraft.points.pop();landDraft.hover=null;clearDiagnostic();paint();}
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishLandDraft();}
   return;
  }
  if(roadDraft){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Road drawing canceled');}
   else if(!editable(e.target)&&!gesture&&e.key==='Backspace'){
    e.preventDefault();if(roadDraft.nodes.length>1){roadDraft.nodes.pop();roadDraft.points.pop();roadDraft.hover=null;clearDiagnostic();paint();status('Last drawing node removed');}
   }
   else if(!editable(e.target)&&!gesture&&e.key.toLowerCase()===editorPreferences.keys.apply){e.preventDefault();if(!e.repeat)finishRoadDraft();}
   return;
  }
  if(weldPick){
   if(e.key==='Escape'){e.preventDefault();clearReview();paint();status('Junction weld canceled');}
   return;
  }
  if(e.key==='Escape'&&(gesture||review||nudge||diagnosticError)){e.preventDefault();if(gesture)cancelGesture();else cancelReviewedFromUI();return;}
  if(editable(e.target))return;
  if(surveyMode!=='off'){if(e.key==='Escape'){e.preventDefault();surveyReset(true);paint();}else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();el('nw-survey-back').click();}return;}
  if(e.key==='Escape'&&el('nw-frontage-pick').checked){e.preventDefault();el('nw-frontage-pick').checked=false;paint();return;}
  if(e.key==='Escape'&&vertexMode()!=='off'){e.preventDefault();exitVertexMode();return;}
  if(e.key==='Escape'&&selectedIds.length>1){e.preventDefault();inspect(null);return;}
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&key==='z'){
   e.preventDefault();if(review){blocked();return;}if(e.shiftKey?!el('nw-redo').disabled:!el('nw-undo').disabled)replayFromUI(e.shiftKey?'redo':'undo');return;
  }
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&(key==='v'||key==='c'&&!e.shiftKey)&&e.target===canvas&&vertexMode()==='off'&&!el('nw-frontage-pick').checked){
   e.preventDefault();if(!e.repeat)editorCommands.run(key==='c'?'copy':e.shiftKey?'paste':'stamp');return;
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||gesture)return;
  if(key===editorPreferences.keys.pivot){e.preventDefault();if(!e.repeat&&selectedIds.length&&workbench.active()==='select'&&vertexMode()==='off'){clearReview();syncPivot(null);paint();status('Pivot reset to selection center');}return;}
  if(key===editorPreferences.keys.vertices){e.preventDefault();if(!e.repeat)toggleVertexMode();return;}
  if(key===editorPreferences.keys.move){e.preventDefault();if(!e.repeat&&workbench.canModifierTranslate()&&vertexMode()==='off'&&!el('nw-frontage-pick').checked)moveKey=true;return;}
  if(key===editorPreferences.keys.axisX||key===editorPreferences.keys.axisY){e.preventDefault();if(!e.repeat){const axis=key===editorPreferences.keys.axisX?'x':'y',field=el('nw-drag-axis');field.value=field.value===axis?'free':axis;}return;}
  if(key===editorPreferences.keys.cycle&&hoverPoint){e.preventDefault();if(!selectionUnlocked())return;if(!e.repeat)try{selectAt(hoverPoint,true);}catch(err){reportError(err);}return;}
  if(key==='delete'){
   if(vertexMode()!=='off'){e.preventDefault();if(!e.repeat&&vertexMode()==='points'&&vertexKeys.length)previewVertexControl('delete');else if(!e.repeat)status('Select editable control points to delete');return;}
   if(!selectedIds.length)return;
   e.preventDefault();if(e.repeat)return;
   editorCommands.run('retire');
   return;
  }
  if(key===editorPreferences.keys.apply){
   if(review&&!el('nw-apply').disabled){e.preventDefault();if(!e.repeat)el('nw-apply').click();}
   return;
  }
  if(vertexMode()!=='off'){
   const dir=nwPreferenceDirection(editorPreferences.keys,key);
   if(dir){e.preventDefault();if(!e.repeat&&vertexMode()!=='insert'&&vertexKeys.length){const step=Number(el('nw-nudge-step').value);previewVertexControl('move',dir[0]*step,dir[1]*step);}return;}
  }
  if(!selectedId&&!groupMovable||el('nw-preview').disabled)return;
  const direction=nwPreferenceDirection(editorPreferences.keys,key);
  if(!Array.isArray(direction))return;
  e.preventDefault();if(e.repeat)return;
  if(!workbench.canTranslate()){status('Return to Edit for keyboard nudges');return;}
  const step=Number(el('nw-nudge-step').value);
  if(!Number.isFinite(step)||step<.001||step>100){reportError(new NwDiagnosticError('INVALID_INPUT','Keyboard step must be between 0.001 and 100 m',{},'editor'));return;}
  const prior=reviewedTranslation()||(nudge&&nudge.target===selectedIds&&nudge.base===host.view()?nudge:{dx:0,dy:0});
  const dx=Math.round((prior.dx+direction[0]*step)*1000)/1000,dy=Math.round((prior.dy+direction[1]*step)*1000)/1000;
  if(Math.abs(dx)>NW_TRANSLATION_MAX||Math.abs(dy)>NW_TRANSLATION_MAX){reportError(new NwDiagnosticError('INVALID_INPUT','Keyboard displacement outside native translation envelope',{},'editor'));return;}
  el('nw-dx').value=String(dx);el('nw-dy').value=String(dy);
  if(!dx&&!dy){clearReview();paint();status('Keyboard displacement returned to zero');return;}
  preview();
  if(review)nudge={target:selectedIds,base:host.view(),dx,dy};
 });
 doc.addEventListener('click',e=>{if(review&&['nw-generate','nw-undo','nw-redo'].includes(e.target.closest('button')?.id)){e.preventDefault();e.stopImmediatePropagation();blocked();}},true);
 el('nw-generate').addEventListener('click',generate);
 el('nw-playground').addEventListener('change',syncGenerationMode);
 function fitCity(){clearHover();cancelGesture();camera=null;paint();}
 el('nw-fit').addEventListener('click',()=>editorCommands.run('fit'));
 function focusDiagnostic(ids=null){
  if(gesture)return;const overlay=diagnosticOverlay(host.view()),records=ids?overlay?.records.filter(r=>ids.includes(r.row.id)):overlay?.records;if(!records?.length)return;
  const boxes=records.map(nwDiagnosticRecordBounds),bounds={minX:Math.min(...boxes.map(b=>b.minX)),minY:Math.min(...boxes.map(b=>b.minY)),maxX:Math.max(...boxes.map(b=>b.maxX)),maxY:Math.max(...boxes.map(b=>b.maxY))};
  clearHover();const {width,height}=dimensions(),cx=(bounds.minX+bounds.maxX)/2,cy=(bounds.minY+bounds.maxY)/2,rx=Math.max(6,(bounds.maxX-bounds.minX)/2),ry=Math.max(6,(bounds.maxY-bounds.minY)/2);
  camera=nwFitCamera({minX:cx-rx,maxX:cx+rx,minY:cy-ry,maxY:cy+ry},width,height);paint();
 }
 el('nw-diagnostic-focus').addEventListener('click',()=>focusDiagnostic());
 stubFocus.addEventListener('click',()=>{if(gesture||!review||!shownStubFollowers.length)return;const ids=new Set(shownStubFollowers.map(f=>f.roadId)),rows=review.plan.roads.filter(r=>ids.has(r.id)),boxes=rows.map(row=>nwDiagnosticRecordBounds({kind:'line',row}));if(!boxes.length)return;const bounds={minX:Math.min(...boxes.map(b=>b.minX))-6,minY:Math.min(...boxes.map(b=>b.minY))-6,maxX:Math.max(...boxes.map(b=>b.maxX))+6,maxY:Math.max(...boxes.map(b=>b.maxY))+6},{width,height}=dimensions();camera=nwFitCamera(bounds,width,height);clearHover();paint();});
 el('nw-journal-preview').addEventListener('click',()=>{try{el('nw-report-preview').textContent=JSON.stringify(integration.bugReport(),null,2);}catch(error){reportError(error);}});
 el('nw-journal-clear').addEventListener('click',()=>{integration.api.edit.clearDiagnosticJournal();el('nw-report-preview').textContent='Journal cleared';});
 el('nw-report-download').addEventListener('click',()=>{try{const include=el('nw-report-world').checked,archive=include?JSON.parse(integration.api.world.exportArchive()):undefined;const report=integration.bugReport(archive);downloadBytes(JSON.stringify(report,null,2),'mappo-bug-report.json','application/json');}catch(error){reportError(error);}});
 el('nw-recovery-enable').addEventListener('change',()=>{
  recoveryEnabled=el('nw-recovery-enable').checked;
  cancelRecovery();
  const state=syncRecovery();
  if(!recoveryEnabled||!state){recoveryStatus('');return;}
  if(state.present)recoveryStatus('Existing checkpoints retained until next accepted edit');
  else scheduleRecovery();
 });
 function restoreRecovery(previous){
  if(!el('nw-recovery-consent').checked){recoveryStatus('Confirm replacing the current world first');return;}
  if(review||gesture||roadDraft||landDraft||insertionDraft||stampDraft){blocked();return;}
  const current=beginReplacement();
  const refuse=error=>{syncRecovery();recoveryStatus('Recovery refused; current city retained');reportError(error);};
  try{
   const chosen=recovery.readInfo(previous);if(!chosen)throw Error('No recovery checkpoint');
   const text=archiveText(chosen.bytes);
   replaceCity(current,previous?'Restore previous checkpoint':'Restore latest checkpoint',()=>{
    const latest=recovery.readInfo(previous);
    if(!el('nw-recovery-consent').checked||!latest||latest.generation!==chosen.generation||
       latest.source!==chosen.source||archiveText(latest.bytes)!==text)throw Error('Checkpoint changed. Choose it again.');
    restoringRecovery=true;try{integration.api.world.importArchive({text,replace:true});}finally{restoringRecovery=false;}
    cancelRecovery();
    el('nw-recovery-consent').checked=false;
    protectedRow=syncRecovery()?.rows.find(row=>row.generation===chosen.generation&&row.text===text)??null;
    if(el('nw-status').textContent==='Native archive opened')status('Local recovery checkpoint restored');
    recoveryStatus(chosen.source==='fallback'?'Recovered surviving checkpoint · other generation unreadable':chosen.source==='previous'?'Previous checkpoint restored':'Latest checkpoint restored');
   },chosen.bytes,refuse);
   // A write during the confirmation could evict the selected previous
   // generation. Resume only if the user stays on this same revision.
   if(prompt.open&&queued){
    win.clearTimeout(queued.timer);queued.paused=true;recoveryStatus();
   }
  }catch(error){refuse(error);}
 }
 prompt.addEventListener('close',()=>{
  if(!prompt.open&&queued?.paused)scheduleRecovery(notice);
 });
 el('nw-recovery-restore').addEventListener('click',()=>restoreRecovery(false));
 el('nw-recovery-previous').addEventListener('click',()=>restoreRecovery(true));
 el('nw-recovery-clear').addEventListener('click',()=>{
  cancelRecovery();recoveryEnabled=false;el('nw-recovery-enable').checked=false;el('nw-recovery-consent').checked=false;
  try{
   recovery.clear();lastFailure='';syncRecovery();recoveryStatus('Local checkpoints cleared');
  }catch(error){syncRecovery();recoveryStatus('Checkpoint clear incomplete');reportError(error);}
 });
 win.addEventListener('pagehide',()=>flushRecovery(queued));
 // Firefox can restore checkbox state across reloads. A new page must
 // never inherit opt-in or replacement consent from a previous session.
 for(const id of ['nw-recovery-enable','nw-recovery-consent'])el(id).setAttribute('autocomplete','off');
 win.addEventListener('pageshow',event=>{
  el('nw-recovery-enable').checked=recoveryEnabled;el('nw-recovery-consent').checked=false;
  if(event.persisted){notice='';syncRecovery();}
 });
 win.addEventListener('storage',event=>{
  if(event.key===null||event.key===NW_CHECKPOINT_KEY||event.key===NW_CHECKPOINT_ALTERNATE_KEY){
   notice='';syncRecovery();
  }
 });
 syncRecovery();
 el('nw-save').addEventListener('click',saveCopy);
 function saveCopy(){
  const revision=host.view().revision,pending=pendingWork();
  try{
   // Layout callbacks queue a refit; an immediate save must never serialize an empty camera.
   if(layoutFitPending||!camera)paint();
   const bytes=integration.api.world.exportArchive({schemaVersion:2,view:{camera:{...camera},fitOnLoad:false}});
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/json'})),a=doc.createElement('a');
   a.href=url;a.download='new-world.mappo.json';a.click();win.setTimeout(()=>URL.revokeObjectURL(url),1000);status('Download prepared for revision '+revision+'.'+(pending?' Pending edits were excluded.':''));
  }catch(e){reportError(e);}
 }
 const picker=el('nw-open');
 let latestRead=0;
 picker.addEventListener('cancel',()=>{openRequest++;});
 picker.addEventListener('change',async()=>{
  const file=picker.files?.[0];picker.value='';
  if(!file){openRequest++;return;}
  if(review||gesture){openRequest++;blocked();return;}
  // A focused text field can still owe a change event for an earlier edit.
  // Settle it before the read so showing the dialog cannot invalidate itself.
  const focused=doc.activeElement;
  if(focused!==picker&&focused?.matches('input,textarea'))focused.blur();
  const current=beginReplacement();
  const read=++latestRead;picker.setAttribute('aria-busy','true');
  try{
   if(file.size>NW_ARCHIVE_LIMITS.bytes)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Native archive exceeds byte limit',{},'editor');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(!current())return;
   const text=archiveText(bytes);
   replaceCity(current,'Open '+file.name,()=>integration.api.world.importArchive({text,replace:true}),bytes);
  }catch(e){if(current())reportError(e);}
  finally{if(read===latestRead)picker.removeAttribute('aria-busy');}
 });
 win.addEventListener('error',event=>{integration.reportFault(event.error||new Error(event.message||'Unhandled runtime error'),{stage:'runtime'});});
 win.addEventListener('unhandledrejection',event=>{integration.reportFault(event.reason,{stage:'unhandled-rejection'});});
 win.addEventListener('resize',()=>{clearHover();cancelGesture();paint();});
 let permissionView=null,permissionSelection=null,commandAuthority=null,permissionReasons=new Map();
 function permissionReason(action){
  const view=host.view();if(!view)return 'No accepted world';
  if(permissionView!==view||permissionSelection!==selectedIds){permissionView=view;permissionSelection=selectedIds;permissionReasons=new Map();commandAuthority=nwCreateAuthority(view.document.project.world);}
  if(!permissionReasons.has(action)){
   let reason='';try{for(const id of selectedIds){const d=commandAuthority.resolve({targetId:id,actor:'manual',action});if(!d.allowed){reason='Permission denied: '+d.reason;break;}}}catch{reason='Permission check unavailable';}
   permissionReasons.set(action,reason);
  }
  return permissionReasons.get(action);
 }
 // Use exactly the same filtered hit stack as ordinary picking.
 function contextOverlaps(){
  const start=insertContextPoint;
  return start&&start.base===host.view()&&!review&&!gesture?selectionHits(start.screen):[];
 }
 function selectContextOverlap(add){
  try{
   const hits=contextOverlaps();if(hits.length<2)return;
   const id=nwNextOverlap(hits,selectedIds,add);if(!id)return;
   inspectSelection(add?nwSelectionIds(selectedIds,[id],'add'):[id]);
  }catch(error){reportError(error);}
 }
 const playground=nwCreateApiPlayground(doc,win);
 const selected=c=>c.ids.length>0,area=c=>selected(c)&&inspectorRoots.every(e=>['parcel','building','region','settlement'].includes(e.kind));
 const structural=(id,reason)=>el(id).disabled?reason:'';
 const editorCommands=nwCreateEditorCommands({
  context:()=>({ids:[...selectedIds],session:host.view()?.session,revision:host.view()?.revision,gesture:!!gesture||(!!roadDraft||!!landDraft||!!insertionDraft||!!stampDraft),review:!!review}),
  onRefused:message=>status(message,true),
  definitions:[
   {id:'select',label:'Edit',reviewSafe:true,run:()=>workbench.activate('select')},
   {id:'select-overlap',label:'Select next overlapping object',visible:()=>contextOverlaps().length>1,run:()=>selectContextOverlap(false)},
   {id:'add-overlap',label:'Add overlapping object to selection',visible:()=>{const hits=contextOverlaps();return selectedIds.length>0&&hits.length>1&&nwNextOverlap(hits,selectedIds,true)!==null;},run:()=>selectContextOverlap(true)},
   ...['building','building-functional','parcel','region','settlement'].map(kind=>({id:'insert-'+kind,label:kind==='building'?'Building (decorative)':kind==='building-functional'?'Building (functional)':kind[0].toUpperCase()+kind.slice(1),visible:()=>!!insertContextPoint,run:()=>insertAtContext(kind)})),
   {id:'add-hole-context',label:'Add hole',visible:()=>{const p=currentRingContext();return !!p&&p.polygonIndex!==null;},run:()=>startContextRing(true)},
   {id:'add-part-context',label:'Add separate polygon part',visible:()=>!!currentRingContext()?.part,run:()=>startContextRing(false)},
   {id:'vertex-insert-context',label:'Insert vertex here',visible:()=>!!currentVertexContext(),run:insertContextVertex},
   {id:'split-road-context',label:'Split road here',visible:()=>!!currentRoadSplitContext(),reason:()=>currentRoadSplitContext()?.reason||permissionReason('reshape')||permissionReason('detach')||permissionReason('connect'),run:splitRoadAtContext},
   {id:'start-road',label:'Start road here',visible:()=>!!roadContextPoint&&!roadDraft,run:startRoadDraft},
   {id:'road-create',label:'Create road',reviewSafe:true,reason:c=>c.ids.length>1?'Clear the group selection to create roads':'',run:()=>workbench.activate('road-create')},
   {id:'road-shape',label:'Road shape',visible:()=>inspectorInfo?.kind==='road',reviewSafe:true,reason:()=>inspectorInfo?.kind!=='road'?'Select one road':permissionReason('reshape'),run:()=>workbench.activate('road-shape')},
   {id:'road-topology',label:'Topology',visible:()=>['road','junction'].includes(inspectorInfo?.kind),reviewSafe:true,reason:()=>!['road','junction'].includes(inspectorInfo?.kind)?'Select one road or junction':'',run:()=>workbench.activate('road-topology')},
   {id:'groups',label:'Groups',reviewSafe:true,run:()=>workbench.activate('groups')},
   {id:'vertices',label:'Vertices',visible:()=>['parcel','building','accessPath','region','settlement','waterBody'].includes(inspectorInfo?.kind),reviewSafe:true,reason:()=>!['parcel','building','accessPath','region','settlement','waterBody'].includes(inspectorInfo?.kind)?'Select one parcel, building, region, settlement, water or access path':permissionReason('reshape'),run:()=>workbench.activate('vertices')},
   {id:'frontage',label:'Frontage',visible:()=>inspectorInfo?.kind==='building',reviewSafe:true,reason:()=>structural('nw-frontage-pick','Select an eligible functional building'),run:()=>workbench.activate('frontage')},
   {id:'land',label:'Land',reviewSafe:true,reason:c=>c.ids.length>1?'Clear the group selection to edit land':'',run:()=>workbench.activate('land')},
   {id:'measure',label:'Measure',reviewSafe:true,run:()=>workbench.activate('measure')},
   {id:'protections',label:'Protections',visible:selected,reviewSafe:true,reason:c=>c.ids.length!==1?'Select one object or its relationship':'',run:()=>workbench.activate('protections')},
   {id:'workspace',label:'Workspace',reviewSafe:true,run:()=>workbench.activate('workspace')},
   {id:'focus',label:'Focus selection',visible:selected,reviewSafe:true,reason:()=>structural('nw-focus-selection','Nothing to focus'),run:adminFocus},
   {id:'detach-stamp',label:'Detach to edit',visible:()=>selectedIds.length===1&&!!inspectorInfo?.payload.assetDefinitionId,reason:()=>permissionReason('detach'),run:()=>collection.detach()},
   {id:'create-stamp',label:'Create Stamp',visible:()=>selectedIds.length===1&&inspectorInfo?.kind==='building',reason:()=>inspectorInfo?.payload.functionalClass==='access-required'&&inspectorInfo.payload.ports.length!==1?'Functional stamps require one entrance':permissionReason('create'),run:()=>collection.capture({reveal:true})},
   {id:'copy',label:'Copy selection',visible:area,reason:()=>structural('nw-copy','Select eligible area objects'),run:copySelection},
   {id:'stamp',label:'Paste on map',visible:()=>!!replicationClipboard,reason:()=>weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked?'Finish current targeting first':structural('nw-paste-map','Copied source changed or missing; copy again'),run:()=>startStamp()},
   {id:'paste',label:'Preview numeric paste',visible:()=>!!replicationClipboard,reason:()=>structural('nw-paste','Copied source changed or missing; copy again'),run:pasteSelection},
   {id:'duplicate',label:'Preview duplicate',visible:area,reason:()=>structural('nw-duplicate','Select eligible area objects'),run:()=>previewReplication(el('nw-copy-mode').value,selectedIds)},
   {id:'related',label:'Select related',visible:selected,reason:()=>vertexMode()!=='off'?'Exit vertex mode first':structural('nw-select-related','No related selection available'),run:()=>{if(selectionUnlocked()&&adminIdle())inspectSelection(nwAdminRelated(host.view().document.project,selectedIds));}},
   {id:'clear',label:'Clear selection',visible:selected,reviewSafe:true,reason:()=>vertexMode()!=='off'?'Exit vertex mode first':'',run:()=>{if(selectionUnlocked())inspect(null)}},
   {id:'retire',label:'Review deletion',visible:selected,reason:()=>!selectedIds.length?'Select objects':selectedIds.length>1&&inspectorRoots.some(e=>['region','settlement','waterBody','bridgeSpan','accessPath'].includes(e.kind))?'Delete territories, water, bridges and pedestrian paths individually; dependencies are checked':inspectorRoots.some(e=>!['parcel','building','road','junction','region','settlement','waterBody','bridgeSpan','accessPath'].includes(e.kind))?'No supported deletion operation':permissionReason('retire'),run:()=>{try{
    const kind=el('nw-selected-kind').textContent,territory=['region','settlement','waterBody'].includes(kind),request=selectedIds.length>1?{operation:'group-retire',targetIds:[...selectedIds]}:{operation:kind==='accessPath'?'bridge-carrier-retire':kind==='bridgeSpan'?'bridge-retire':territory?'container-retire':kind==='road'?'road-retire':kind==='junction'?'junction-retire':'retire',targetId:selectedId};
    previewEditorRequest(request);
    if(territory&&review){el('nw-preview-label').textContent='REVIEW — delete territory · preserve members';status('Review territory and administrative links to remove; member objects remain');}
   }catch(error){reportError(error);}}},
   {id:'api-playground',label:'API Playground',reason:()=>weldPick||surveyMode!=='off'||vertexMode()!=='off'||el('nw-frontage-pick').checked?'Finish or cancel current targeting first':'',run:()=>{moveKey=false;playground.open();}},
   {id:'fit',label:'Fit city',reviewSafe:true,run:fitCity}
  ]
 });
 workbench.setCommands(editorCommands);
 collection=nwMountAssetCollection({doc,canvas,repaint:queuePaint,getView:()=>host.view(),getSelection:()=>selectedIds.length===1?selectedId:null,getReview:()=>review,busy:()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft),clear:()=>{clearReview();el('nw-vertex-mode').value='off';surveyReset();paint();},preview:previewEditorRequest,point:e=>insertionPoint(local(e)),exportPack:ids=>integration.api.world.exportAssetPack(ids),apply:()=>el('nw-apply').click(),status,onError:reportError});
 imagery=nwMountImagery({doc,canvas,getView:()=>host.view(),getSelection:()=>selectedIds.length===1?selectedId:null,busy:()=>!!(review||gesture||insertionDraft||landDraft||roadDraft||stampDraft),clear:()=>{collection?.cancelPlacement();clearReview();el('nw-vertex-mode').value='off';surveyReset();paint();},preview:previewEditorRequest,point:e=>insertionPoint(local(e)),repaint:queuePaint,editFootprint:()=>{workbench.activate('vertices');el('nw-vertex-mode').value='points';vertexKeys=[];syncVertexOptions();paint();status('Edit physical footprint vertices · artwork alignment stays fixed');},status,onError:reportError});
 const paintDraftControls=doc.createElement('div');
 paintDraftControls.id='nw-paint-drawing';paintDraftControls.hidden=true;
 el('nw-preview-label').after(paintDraftControls);
 const paintDraftButton=(id,label,action)=>{
  const button=doc.createElement('button');button.type='button';button.id='nw-paint-draft-'+id;
  button.textContent=label;button.addEventListener('click',action);paintDraftControls.append(button);return button;
 };
 const paintDraftHole=paintDraftButton('hole','Start hole',()=>nextLandRing('hole'));
 const paintDraftPart=paintDraftButton('part','Start separate part',()=>nextLandRing('outer'));
 const paintDraftBack=paintDraftButton('back','Remove last point',()=>{
  if(landDraft?.groundPaint&&!gesture){landDraft.points.pop();landDraft.hover=null;clearDiagnostic();canvas.focus({preventScroll:true});paint();}
 });
 const paintDraftReview=paintDraftButton('review','Review fill',finishLandDraft);
 paintDraftButton('cancel','Cancel drawing',()=>{clearReview();paint();status('Ground paint canceled');});
 paletteDesk=nwMountPaletteDesk({doc,view:()=>host.view(),identity:nwSecureNamespace,selection:()=>selectedIds.length===1?selectedId:null,resolveStyle:q=>integration.api.world.resolvePaletteStyle(q),
  busy:paletteBusy,review:showPaletteReview,onError:reportError});
 groundPaint=nwMountGroundPaint({doc,view:()=>host.view(),busy:paletteBusy,identity:nwSecureNamespace,
  begin:startGroundDraft,beginBrush:startGroundBrush,review:showPaletteReview,onError:reportError});
 styleExchange=nwMountStyleExchange({doc,view:()=>host.view(),busy:paletteBusy,identity:nwSecureNamespace,
  review:showPaletteReview,onError:reportError});
 scatterEditor=nwMountScatterEditor({doc,canvas,view:()=>host.view(),camera:()=>camera,busy:paletteBusy,api:integration.api,currentReview:()=>review,cancel:cancelReviewedFromUI,repaint:paint,status,onError:reportError});
 themeEditor=nwMountThemeEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!appearanceEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!scatterEditor?.open||!!scatterEditor?.dirty||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,openScatter:key=>scatterEditor.openSource(key)});
 appearanceEditor=nwMountAppearanceEditor({doc,view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError});
 artworkEditor=nwMountArtworkEditor({doc,view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError});
 matchingEditor=nwMountMatchingEditor({doc,view:()=>host.view(),selection:()=>selectedIds.length===1?selectedId:null,busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkImporter=nwMountArtworkImporter({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkPacks=nwMountArtworkPackEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 artworkUpdatesEditor=nwMountArtworkUpdatesEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!appearanceEditor?.open||!!scatterEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!presetEditor?.open||!!presetUpdatesEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,catalogue:artworkEditor});
 presetUpdatesEditor=nwMountPresetUpdatesEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!artworkUpdatesEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!scatterEditor?.open||!!presetEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,appearance:appearanceEditor});
 presetEditor=nwMountCanvasPresetEditor({doc,view:()=>host.view(),busy:()=>paletteBusy()||!!themeEditor?.open||!!artworkUpdatesEditor?.open||!!presetUpdatesEditor?.open||!!artworkUpdatesEditor?.open||!!artworkEditor?.open||!!matchingEditor?.open||!!artworkImporter?.open||!!artworkPacks?.open||!!scatterEditor?.open,api:integration.api,repaint:paint,status,onError:reportError,appearance:appearanceEditor});
 generate();starting=false;
}

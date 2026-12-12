import {nwPlanThemeUpdate} from './world-theme-updates.js';
import {nwScatterPresetSummary} from './world-scatter-preset.js';
import {nwPlanTheme,nwThemeDelta,nwMeasureThemeArchive} from './world-theme.js';
import {NW_ARTWORK_UPDATES_DOMAIN,nwPinArtworkChanges,nwPlanArtworkUpdate,nwPlanArtworkUntrack} from './world-artwork-updates.js';
import {NW_PRESET_UPDATES_DOMAIN,nwCanonicalPresetUpdates,nwPresetCombinedSummary,nwPinPresetChanges,nwPlanPresetUpdate,nwPlanPresetTracking} from './world-preset-updates.js';
import {NW_MATCHING_DOMAIN,nwValidateMatching,nwMatchingImpact,nwMatchingAfterPhysical,nwMatchingEmpty,nwResolveMatching,nwCanonicalMatching} from './world-matching.js';
import {NW_ARTWORK_DOMAIN,nwValidateArtwork,nwEmptyArtwork,nwArtworkEmpty,nwArtworkStructural,nwArtworkChanges,nwArtworkAfterPhysical} from './world-artwork.js';
import {NW_CANVAS_DOMAIN,nwValidateCanvas,nwCanvasEmpty,nwCanvasChanges,nwCanvasSyncOrder,nwCanvasAfterPhysical} from './world-canvas.js';
import {NW_SCATTER_DOMAIN,NW_SCATTER_CURRENT,nwEvaluateScatter,nwValidateScatterState,nwScatterValidateRequest} from './world-scatter.js';
import {nwValidateCityPalette,nwHasPaletteScopes,nwHasPalettePaint,nwHasPaletteBrush,nwHasPaletteUpdates} from './world-palette.js';
import {nwBeginOwnedStructure,nwBeginInfrastructureStructure,nwOwnedRetainAllocation,nwOwnedStructureKnown} from './world-structure.js';
import {nwTwoKBeginFrozen,accelerationClock} from './acceleration-clock.js';
import {nwPackFluentHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage} from './world-history-bytes.js';
import {nwLedgerMeasure} from './world-ledger.js';
import {nwNormalizeAccessService,nwChooseAccessService,nwBuildAccessService,nwVerifyAccessServiceDelta} from './world-access-service.js';
import {nwReviewConnectivity,nwVerifyConnectivityReview} from './world-connectivity-policy.js';
import {nwNormalizeReplication,nwChooseReplication,nwBuildReviewedReplication,nwVerifyReplicationDelta} from './world-replication.js';
import {nwNormalizeFormation,nwChooseFormation,nwBuildReviewedFormation,nwVerifyFormationDelta} from './world-formation.js';
import { nwChooseVertexEdit,nwBuildReviewedVertexEdit,nwVerifyVertexEditDelta } from './world-vertex-edit.js';
import { nwNormalizeFrontage,nwChooseFrontage,nwBuildReviewedFrontage,nwVerifyFrontageDelta } from './world-frontage.js';
import { nwNormalizeScaleIntent } from './world-scale.js';
import { nwChooseScale,nwBuildReviewedScale,nwVerifyReviewedScaleDelta } from './world-scale-edit.js';
import { nwNormalizeRotationIntent } from './world-rotation.js';
import { nwBuildReviewedRotation,nwVerifyReviewedRotationDelta,nwChooseRotation } from './world-rotation-edit.js';
import { NwDiagnosticError,nwRequireIndependentVerification,nwDiagnosticCodeIs } from './world-diagnostic.js';
// Private native accepted world. New world and import prepare before swap.
// Session identity and reversible history are separate and never persisted.
import { nwGenerateTown } from './town-generator.js';
import { nwEncodeNativeDocument,nwDecodeNativeDocument,nwPaletteParseText,nwEncodeCityPaletteValue,nwCheckCombinedPaletteArchive } from './world-archive.js';
import { nwValidateRelationships,nwWithCanonicalSeal,nwWithResearchRouteBounds,nwWithResearchRelationshipGrid,nwCreateResearchLocalRelationships,nwWithResearchLocalCandidate,nwWithResearchApplyLaw,nwWithResearchTransactionLaw } from './world-relationships.js';
import { nwRenderPlan } from './preview-renderer.js';
import { nwBuildTranslation } from './world-transformation.js';
import { nwCreateStructureMeter,nwCreateResearchEditMeter,nwAssertMonotoneAllocation,nwValidateStructure } from './world-structure.js';
import { nwVerifyTranslationDelta } from './world-transaction-delta.js';
import { nwCanonicalWorldBytes,NW_ARCHIVE_LIMITS,nwCreateResearchCanonicalScribe,nwWithResearchCanonicalScribe } from './world-archive.js';
import { nwAdministrativeImpact,nwNormalizeLandIntent,nwReserveLand,nwBuildLand,nwVerifyLandDelta,nwIsFunctionalConstruction,nwChooseFunctionalConstruction,nwBuildFunctionalConstruction,nwVerifyFunctionalConstruction } from './world-land.js';
import { nwNormalizeClearance,nwPlanClearance,nwBuildClearance,nwVerifyClearanceDelta } from './world-clearance.js';
import { nwNormalizeAccess,nwChooseAccess,nwBuildAccess,nwVerifyAccessDelta } from './world-access.js';
import { nwNormalizePolicy,nwBuildPolicy,nwVerifyPolicyDelta,nwCreateAuthority,nwAuthorityAudit } from './world-authority.js';
import { nwNormalizeCoordinated,nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta,nwChooseGroupCandidate,nwBuildReviewedGroup } from './world-coordinator.js';
import { nwNormalizeGroupIntent } from './world-group-intent.js';
import { nwVerifyGroupDelta } from './world-group-delta.js';
import { nwCreateFactCache,nwAttachFacts } from './world-facts.js';
import { nwCreateGeometryIndexContext,nwResetGeometryIndexContext,nwOpenGeometryReview,nwSetResearchGridSize } from './world-geometry.js';
import { nwRoadReviewContact,nwNormalizeRoadEdit,nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta,nwChooseRoadReshapeLifecycle } from './world-road-edit.js';
// Same narrow eligibility in Review and independent Apply. No caller proof.
function nwHostProofEligible({road,coordinated,group,intent,reservation,allowGroupClearance}){
 return road&&intent.operation==='road-draw'||coordinated&&!intent.allowAccessLoss&&!intent.allowClearance&&!intent.allowReconstruction&&['direct','access'].includes(reservation.strategy)||group&&!intent.allowAccessLoss&&!allowGroupClearance&&['direct','same-provider','alternate-provider'].includes(reservation.strategy);
}
function nwHostFreeze(v,known=null){
 // Only private callsites supply a child already completely frozen in this
 // invocation, or authenticated by this meter's owned structure traversal.
 if(v&&typeof v==='object'){if(v===known)return v;for(const x of Object.values(v))nwHostFreeze(x,known);Object.freeze(v);}return v;
}
function nwHostLegacyWaterDocument(document,project,m){
 const {requiredDomains,...base}=document;
 let water=false,bridge=false,appearance=false,assets=false,functionalAssets=false,scaledAssets=false,frontageAssets=false,imagery=false,imagePlacement=false,sharedImagery=false,imageWarp=false;for(const e of project.world.entities){m.spend();if(e.kind==='assetDefinition'||Object.hasOwn(e.payload,'assetDefinitionId'))assets=true;if(e.kind==='assetDefinition'&&e.payload.assetKind==='functional-building')functionalAssets=true;if(Object.hasOwn(e.payload,'assetScale'))scaledAssets=true;if(Object.hasOwn(e.payload,'assetFrontage'))frontageAssets=true;if(e.payload.imagery)imagery=true;if(e.payload.imagePlacement)imagePlacement=true;if(e.payload.imagePlacement?.warp)imageWarp=true;if(e.kind==='imageResource'||e.payload.imageResourceId)sharedImagery=true;if(e.kind==='waterBody')water=true;if(e.kind==='bridgeSpan'){bridge=true;if(Object.hasOwn(e.payload,'appearance'))appearance=true;}}
 return {...base,project,...(water||bridge||assets||imagery||base.palette?{formatVersion:2,requiredDomains:[...(water||bridge?['mappo.waters/1']:[]),...(bridge?['mappo.bridges/1']:[]),...(appearance?['mappo.bridge-appearance/1']:[]),...(assets?['mappo.assets/1']:[]),...(functionalAssets?['mappo.functional-assets/1']:[]),...(scaledAssets?['mappo.asset-scale/1']:[]),...(frontageAssets?['mappo.asset-frontage/1']:[]),...(imagery?['mappo.imagery/1']:[]),...(imagePlacement?['mappo.image-placement/1']:[]),...(sharedImagery?['mappo.shared-imagery/1']:[]),...(base.palette?['mappo.palette-city/1']:[]),...(nwHasPaletteScopes(base.palette)?['mappo.palette-scopes/1']:[]),...(nwHasPalettePaint(base.palette)?['mappo.palette-paint/1']:[]),...(nwHasPaletteBrush(base.palette,m)?['mappo.palette-brush/1']:[]),...(nwHasPaletteUpdates(base.palette,m)?['mappo.palette-updates/1']:[]),...(imageWarp?['mappo.image-warp/1']:[]),...(base.scatter?[NW_SCATTER_DOMAIN]:[])]}:{formatVersion:1}),...(base.scatter?{formatVersion:3,requiredDomains:[...(water||bridge?['mappo.waters/1']:[]),...(bridge?['mappo.bridges/1']:[]),...(appearance?['mappo.bridge-appearance/1']:[]),...(assets?['mappo.assets/1']:[]),...(functionalAssets?['mappo.functional-assets/1']:[]),...(scaledAssets?['mappo.asset-scale/1']:[]),...(frontageAssets?['mappo.asset-frontage/1']:[]),...(imagery?['mappo.imagery/1']:[]),...(imagePlacement?['mappo.image-placement/1']:[]),...(sharedImagery?['mappo.shared-imagery/1']:[]),...(base.palette?['mappo.palette-city/1']:[]),...(nwHasPaletteScopes(base.palette)?['mappo.palette-scopes/1']:[]),...(nwHasPalettePaint(base.palette)?['mappo.palette-paint/1']:[]),...(nwHasPaletteBrush(base.palette,m)?['mappo.palette-brush/1']:[]),...(nwHasPaletteUpdates(base.palette,m)?['mappo.palette-updates/1']:[]),...(imageWarp?['mappo.image-warp/1']:[]),NW_SCATTER_DOMAIN]}:{})};
}
function nwHostWaterDocument(document,project,m){let d=nwHostLegacyWaterDocument(document,project,m);if(document.canvas)d={...d,formatVersion:4,requiredDomains:[...(d.requiredDomains??[]),NW_CANVAS_DOMAIN]};if(document.artwork)d={...d,formatVersion:5,requiredDomains:[...(d.requiredDomains??[]),NW_ARTWORK_DOMAIN]};if(document.matching)d={...d,formatVersion:6,requiredDomains:[...(d.requiredDomains??[]),NW_MATCHING_DOMAIN]};if(document.presetUpdates)d={...d,formatVersion:7,requiredDomains:[...(d.requiredDomains??[]),NW_PRESET_UPDATES_DOMAIN]};return document.artworkUpdates?{...d,formatVersion:8,requiredDomains:[...(d.requiredDomains??[]),NW_ARTWORK_UPDATES_DOMAIN]}:d;}
function nwCanvasArchiveDelta(document,state,m,nextPreset=document.presetUpdates){
 const {canvas,presetUpdates,...base}=document,candidate=nwHostWaterDocument({...base,...(state?{canvas:state}:{}),...(nextPreset?{presetUpdates:nextPreset}:{})},document.project,m);
 // The physical project and timestamps are unchanged by this visual edit.
 // Measure only the complete differing envelope metadata, under this meter.
 return nwEncodeCityPaletteValue({...candidate,project:null},m).length-nwEncodeCityPaletteValue({...document,project:null},m).length;
}
export function nwSecureNamespace(){
 const crypto=globalThis.crypto;
 if(!crypto||typeof crypto.getRandomValues!=='function')throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Secure entropy unavailable');
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
}
// RC-7B production admission is narrower than research. The raw host
// remains a reference oracle; both mounted hosts use the ratified factory.
// No retry, new budget, persisted switch or external API mode selector.
const NW_EDITOR_PROFILE=Symbol('qualified-editor-profile');
const NW_EDITOR_PIPELINE=Object.freeze({researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,researchApplyProofReuse:true,researchRelationshipGrid:true,researchHighwayProofGrid:true});
export function nwAppearanceDocumentCapabilities(document,m){return nwHostWaterDocument(document,document.project,m);}
export function nwCreateEditorHost({geometryMode='adaptive-seal',...options}={}){
 for(const [key,value] of Object.entries(options))if(key==='editorProfile'||key.startsWith('research')&&value!==false&&value!==null&&value!==undefined)throw new NwDiagnosticError('INVALID_INPUT','Editor research options are not caller-selectable');
 return geometryMode==='adaptive-seal'
  ?nwCreatePreviewHost({...options,...NW_EDITOR_PIPELINE,qualifiedOnly:true,geometryMode,editorProfile:NW_EDITOR_PROFILE})
  :nwCreatePreviewHost({...options,qualifiedOnly:true,geometryMode});
}
export function nwEditorHostWork(host){
 const {review,apply}=host.attemptWork();
 return Object.freeze({review,apply});
}
function nwHostQualifiedScope(project,kind,intent,allowGroupClearance,m){
 if(kind==='road')return intent.operation==='road-draw';
 if(kind!=='coordinated'&&kind!=='group')return false;
 if(intent.allowAccessLoss||intent.allowClearance||intent.allowReconstruction||allowGroupClearance)return false;
 const ids=kind==='group'?intent.targetIds:[intent.targetId];
 m.spend(1+ids.length);const remaining=new Set(ids);
 for(const e of project.world.entities){
  m.spend();if(!remaining.has(e.id))continue;
  if(e.kind!=='building'&&(kind!=='coordinated'||e.kind!=='parcel'))return false;
  remaining.delete(e.id);if(!remaining.size)return true;
 }
 return false;
}
export function nwCreatePreviewHost({entropy=nwSecureNamespace,now=()=>new Date().toISOString(),factMode='warm',qualifiedOnly=false,editorProfile=null,geometryMode='scan',researchHistoryLocality=false,researchLocality=false,researchLiving=false,researchImmortal=false,researchThousand=false,researchCanonicalHistory=false,researchHistoryIndex=false,researchReplicationIndex=false,researchAccessRadius=null,researchRelationshipGrid=false,researchHighwayProofGrid=false,researchDoubleWork=false,researchConnectedLocality=false,researchGridSize=null,researchJurisdiction=false,researchJurisdictionProof=false,researchJurisdictionScribe=false,researchJurisdictionLifecycle=false,researchHistoryScribe=false,researchHistoryProofReuse=false,researchMovementAgenda=false,researchApplyProofReuse=false,researchMovementPreflight=false,researchHistoryGrid=false,researchGridSeal=false,researchMovementDiscovery=null,researchMovementProofGrid=false,researchMovementBounds=false,researchMovementGrid=false,researchAdmissionGrid=false}={}){
 const editorQualifiedProfile=editorProfile===NW_EDITOR_PROFILE;
 if(editorProfile!==null&&!editorQualifiedProfile)throw new NwDiagnosticError('INVALID_INPUT','Invalid editor profile authority');
 if(typeof researchApplyProofReuse!=='boolean'||researchApplyProofReuse&&(!researchMovementAgenda||!researchJurisdictionScribe))throw new NwDiagnosticError('INVALID_INPUT','Apply proof reuse requires research movement agenda and Scribe');
 if(typeof researchMovementAgenda!=='boolean'||researchMovementAgenda&&(!researchJurisdictionLifecycle||researchMovementDiscovery!=='grid'))throw new NwDiagnosticError('INVALID_INPUT','Movement agenda requires research lifecycle and grid discovery');
 if(typeof researchHistoryProofReuse!=='boolean'||researchHistoryProofReuse&&(!researchHistoryScribe||!researchThousand))throw new NwDiagnosticError('INVALID_INPUT','Replay proof reuse requires research history Scribe and exact history comparison');
 if(typeof researchHistoryScribe!=='boolean'||researchHistoryScribe&&(!researchJurisdictionScribe||!researchHistoryGrid))throw new NwDiagnosticError('INVALID_INPUT','History Scribe requires research canonical fragments and history grid');
 if(typeof researchJurisdictionLifecycle!=='boolean'||researchJurisdictionLifecycle&&!researchJurisdictionProof)throw new NwDiagnosticError('INVALID_INPUT','Jurisdiction lifecycle requires research proof integration');
 if(typeof researchJurisdictionScribe!=='boolean'||researchJurisdictionScribe&&!researchJurisdictionProof)throw new NwDiagnosticError('INVALID_INPUT','Jurisdiction Scribe requires research proof integration');
 if(typeof researchJurisdictionProof!=='boolean'||researchJurisdictionProof&&!researchJurisdiction)throw new NwDiagnosticError('INVALID_INPUT','Jurisdiction proof requires research candidate integration');
 if(typeof researchJurisdiction!=='boolean'||researchJurisdiction&&(qualifiedOnly&&!editorQualifiedProfile||!researchMovementPreflight||!researchAdmissionGrid||!researchMovementGrid||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Jurisdiction candidate integration is research-only');
 if(researchGridSize!==null&&(![8,32].includes(researchGridSize)||qualifiedOnly||!researchMovementPreflight||!researchHistoryGrid||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Grid cell sizing is research-only');
 if(typeof researchMovementPreflight!=='boolean'||researchMovementPreflight&&(qualifiedOnly&&!editorQualifiedProfile||!researchMovementGrid||!researchGridSeal||!researchMovementProofGrid||!researchMovementDiscovery))throw new NwDiagnosticError('INVALID_INPUT','Movement terminal preflight is research-only');
 if(typeof researchHistoryGrid!=='boolean'||researchHistoryGrid&&(qualifiedOnly&&!editorQualifiedProfile||!researchHistoryIndex||!researchHistoryLocality||!researchAdmissionGrid||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','History grid contender is research-only');
 if(typeof researchGridSeal!=='boolean'||researchGridSeal&&(qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'||!researchThousand))throw new NwDiagnosticError('INVALID_INPUT','Grid seal contender is research-only');
 if(researchMovementDiscovery!==null&&(!['bounds','grid'].includes(researchMovementDiscovery)||!researchMovementGrid||qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Movement discovery inventory is research-only');
 if(typeof researchMovementProofGrid!=='boolean'||researchMovementProofGrid&&(!researchMovementGrid||qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Movement proof grid contender is research-only');
 if(typeof researchMovementGrid!=='boolean'||researchMovementGrid&&(!researchMovementBounds||qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Movement candidate grid contender is research-only');
 if(typeof researchMovementBounds!=='boolean'||researchMovementBounds&&(qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Movement bounds contender is research-only');
 if(typeof researchAdmissionGrid!=='boolean'||researchAdmissionGrid&&(qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Admission grid contender is research-only');
 if(typeof researchDoubleWork!=='boolean'||researchDoubleWork&&(qualifiedOnly||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Double work allowance is research-only');
 if(typeof researchHighwayProofGrid!=='boolean'||researchHighwayProofGrid&&(!researchRelationshipGrid||(qualifiedOnly&&!editorQualifiedProfile)))throw new NwDiagnosticError('INVALID_INPUT','Highway proof grid contender is research-only');
 if(typeof researchRelationshipGrid!=='boolean'||researchRelationshipGrid&&(qualifiedOnly&&!editorQualifiedProfile||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Highway grid contender is research-only');
 if(researchAccessRadius!==null&&(![25,50,100,200].includes(researchAccessRadius)||!researchConnectedLocality||qualifiedOnly))throw new NwDiagnosticError('INVALID_INPUT','Local Access radius contender is research-only');
 if(typeof researchConnectedLocality!=='boolean'||researchConnectedLocality&&(qualifiedOnly||!researchLocality||geometryMode!=='adaptive-seal'))throw new NwDiagnosticError('INVALID_INPUT','Connected Locality contender is research-only');
 if(typeof researchHistoryLocality!=='boolean'||researchHistoryLocality&&!researchLocality)throw new NwDiagnosticError('INVALID_INPUT','History Locality contender is research-only');
 if(typeof researchLocality!=='boolean'||researchLocality&&!researchLiving)throw new NwDiagnosticError('INVALID_INPUT','Locality contender is research-only');
 if(typeof researchLiving!=='boolean'||researchLiving&&!researchImmortal)throw new NwDiagnosticError('INVALID_INPUT','Living contender is research-only');
 if(typeof researchImmortal!=='boolean'||researchImmortal&&!researchThousand)throw new NwDiagnosticError('INVALID_INPUT','Immortal contender is research-only');
 if(typeof researchThousand!=='boolean'||researchThousand&&!researchCanonicalHistory)throw new NwDiagnosticError('INVALID_INPUT','Thousand contender is research-only');
 if(typeof researchCanonicalHistory!=='boolean'||researchCanonicalHistory&&!researchHistoryIndex)throw new NwDiagnosticError('INVALID_INPUT','Canonical history comparison is research-only');
 if(typeof researchHistoryIndex!=='boolean'||researchHistoryIndex&&!researchReplicationIndex)throw new NwDiagnosticError('INVALID_INPUT','History indexing is research-only');
 // Caller-selected research remains excluded; only the private ratified profile is admitted.
 if(typeof researchReplicationIndex!=='boolean'||researchReplicationIndex&&(qualifiedOnly&&!editorQualifiedProfile||!['adaptive-apply','adaptive-seal'].includes(geometryMode)))throw new NwDiagnosticError('INVALID_INPUT','Replication indexing is research-only');
 if(!['off','demand','warm'].includes(factMode))throw new NwDiagnosticError('INVALID_INPUT','Invalid native fact mode');
 if(!['scan','adaptive','adaptive-proof','adaptive-apply','adaptive-seal'].includes(geometryMode))throw new NwDiagnosticError('INVALID_INPUT','Invalid internal geometry mode');
 const indexContext=geometryMode!=='scan'?nwCreateGeometryIndexContext():null;
 const optimizedApply=geometryMode==='adaptive-apply'||geometryMode==='adaptive-seal',sealMode=geometryMode==='adaptive-seal';
 let lastIndexReview=null,lastIndexApply=null,lastHistoryWork=null,lastSealReview=null,lastSealApply=null;
 function resetIndex(){if(indexContext)nwResetGeometryIndexContext(indexContext);}
 let facts=null,adoptionWork=0,maintenanceWork=0,lastReviewWork=null,lastApplyWork=null;
 let accepted=null,used=new Set(),revision=0,pending=null,undoStack=[],redoStack=[],jurisdiction=null,lastPreparationBase=null,lastPreparationWork=null,preparationBudget=null,compactHistoryBytes=0;
 const EDIT_WORK=researchDoubleWork?12000000:6000000,REVIEW_WORK=researchDoubleWork?4000000:2000000,APPLY_WORK=EDIT_WORK-REVIEW_WORK,HISTORY_BYTES=16*1024*1024,HISTORY_ENTRIES=32;
 const editMeter=limit=>{const m=researchDoubleWork&&limit===8000000?nwCreateResearchEditMeter():nwCreateStructureMeter(limit);return researchGridSize===null?m:nwSetResearchGridSize(m,researchGridSize);};
 function fresh(excluded){
  for(let i=0;i<16;i++){const n=entropy();if(typeof n!=='string'||!/^[a-f0-9]{32}$/.test(n))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Invalid secure namespace');if(!used.has(n)&&!excluded.has(n)){excluded.add(n);return n;}}
  throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Unable to allocate a distinct secure namespace');
 }
 // Full admission proofs are independent of edit scopes and each other.
 // No localBase, retained seal or proof from the archive decoder.
 function admissionProof(m,run){
  if(!researchAdmissionGrid)return run();
  const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
  try{return nwWithResearchRelationshipGrid(m,run);}
  finally{scope.close();nwResetGeometryIndexContext(token);}
 }
 // Preflight and publication use identical admission rules, with fresh work
 // meters and index scopes. No preflight result is trusted by open().
 function decodeForOpen(bytes){
  const m=nwCreateStructureMeter();
  return admissionProof(m,()=>nwDecodeNativeDocument(bytes,m));
 }
 function projectBytes(project){
  const m=nwCreateStructureMeter();
  return admissionProof(m,()=>nwCanonicalWorldBytes(project,m));
 }
 function stage(document,extra,imported=false,addedDomains){
  // All fallible validation, identity creation and render preparation precede publication.
  const ex=new Set(extra),w=document.project.world;
  ex.add(w.id.slice(2));ex.add(document.documentId.slice(2));
  for(const n of w.allocation.namespaces)ex.add(n.namespace);
  const session=fresh(ex);
  const detached=nwHostFreeze(imported?document:structuredClone(document)),m=nwCreateStructureMeter();
  const nextFacts=factMode==='off'?null:nwCreateFactCache();
  if(nextFacts)nextFacts.registerWorld(detached.project,m);
  if(factMode==='warm')nwAttachFacts(m,nextFacts);
  if(imported)admissionProof(m,()=>nwValidateRelationships(detached.project,m));
  else nwValidateRelationships(detached.project,m);
  const plan=nwHostFreeze(nwRenderPlan(detached.project,m));
  const next=Object.freeze({document:detached,plan,session,revision:revision+1,...(addedDomains?{addedDomains}:{})});
  used=new Set([...used,...ex]);revision++;accepted=next;pending=null;undoStack=[];redoStack=[];compactHistoryBytes=0;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;lastPreparationWork=null;
  resetIndex();lastIndexReview=null;lastIndexApply=null;facts=nextFacts;adoptionWork=m.snapshot().spent;maintenanceWork=0;lastReviewWork=null;lastApplyWork=null;lastHistoryWork=null;return accepted;
 }
 function sameBytes(a,b,m){
  m.spend(1+Math.ceil((a.length+b.length)/64));
  if(a.length!==b.length)return false;
  // Compare all bytes exactly; aligned native encoders permit four at once.
  // Unaligned inputs and the final tail retain the byte comparison.
  let at=0;
  if((a.byteOffset&3)===0&&(b.byteOffset&3)===0){const count=Math.floor(a.length/4),aw=new Uint32Array(a.buffer,a.byteOffset,count),bw=new Uint32Array(b.buffer,b.byteOffset,count);for(let i=0;i<count;i++)if(aw[i]!==bw[i])return false;at=count*4;}
  for(;at<a.length;at++)if(a[at]!==b[at])return false;
  return true;
 }
 // Exact sufficient equality of native JSON records, not a hash or a
 // retained validation receipt. Array order is deliberately strict;
 // canonical-equivalent reorderings fall back to the reference comparison.
 function historyExact(a,b,m){
  m.spend();
  // Same frozen native object is exactly equal to itself, not a cached
  // law receipt or a hash. Replay first authenticates full snapshot law;
  // the explicit contender also requires fresh structure before reuse.
  // Different objects recurse and compare all native JSON fields.
  if(researchImmortal&&a!==null&&typeof a==='object'&&a===b&&Object.isFrozen(a))return true;
  if(typeof a==='string'&&typeof b==='string')m.spend(1+Math.ceil((a.length+b.length)/64));
  if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return Object.is(a,b);
  if(Array.isArray(a)!==Array.isArray(b))return false;
  const ka=Object.keys(a),kb=Object.keys(b);m.spend(1+ka.length+kb.length);
  if(ka.length!==kb.length||Array.isArray(a)&&a.length!==b.length)return false;
  for(const k of ka){m.spend(1+Math.ceil(k.length/64));if(!Object.hasOwn(b,k)||!historyExact(a[k],b[k],m))return false;}
  return true;
 }
 // Stored expected bytes were freshly verified in this replay. For a
 // fixed namespace roster, only safe integer counter tokens can change.
 // Exact live equality, monotone allocation, and fresh full live law
 // remain mandatory. Unknown namespace additions retain full encoding.
 function historyAllocationEncodingSafe(before,after,bytes,m){
  m.spend();
  if(before.namespaces.length!==after.namespaces.length)return false;
  const rows=new Map();
  for(const n of before.namespaces){m.spend();rows.set(n.namespace,n.highWater);}
  let growth=0;
  for(const n of after.namespaces){
   m.spend();
   const old=rows.get(n.namespace),next=n.highWater;
   if(!Number.isSafeInteger(old)||!Number.isSafeInteger(next)||Object.is(old,-0)||Object.is(next,-0)||old<0||next<old)return false;
   growth+=String(next).length-String(old).length;
   rows.delete(n.namespace);
  }
  return rows.size===0&&bytes.byteLength+growth<=NW_ARCHIVE_LIMITS.bytes;
 }
 function retainAllocation(project,allocation,m){
  nwAssertMonotoneAllocation(project.world.allocation,allocation,m);
  return nwOwnedRetainAllocation(project,allocation,m)??(project.world.allocation===allocation?project:{...project,world:{...project.world,allocation}});
 }
 function matchingDocument(base,state,m){
  const {matching:prior,...rest}=base,checked=state?nwValidateMatching(state,base.project,m,base.artwork??null,base.palette??null,base.scatter??null,base.canvas??null):null,candidate=nwHostWaterDocument({...rest,...(checked&&!checked.summary.empty?{matching:checked.state}:{})},base.project,m);admissionProof(m,()=>nwEncodeNativeDocument(candidate,m));return nwHostFreeze(candidate,base.project);
 }
 function applyMatchingReview(review,approvedIds){
  const p=pending;pending=null;if(!p?.matchingEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Matching review changed');if(!Array.isArray(approvedIds)||approvedIds.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Matching requires exact empty physical consent');const m=editMeter(APPLY_WORK);let success=false;
  try{const document=matchingDocument(p.base.document,nwPaletteParseText(p.text,m),m);if(!sameBytes(nwEncodeCityPaletteValue(document.matching??null,m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed catalogue changed');const entry={matchingEdit:true,beforeMatching:p.base.document.matching,afterMatching:document.matching,session:p.base.session,bytes:p.beforeBytes.length+p.bytes.length},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}
 }
 function artworkDocument(base,state,m,tracking=undefined,restore=false){
  const {artwork:prior,artworkUpdates:oldTracking,...rest}=base,artworkUpdates=restore?tracking:nwPinArtworkChanges(base.artworkUpdates,base.artwork,state,m),checked=state?nwValidateArtwork(state,base.project,m,base.palette??null,base.scatter??null,base.canvas??null):null,candidate=nwHostWaterDocument({...rest,...(artworkUpdates?{artworkUpdates}:{}),...(checked&&!checked.summary.empty?{artwork:checked.state}:{})},base.project,m);admissionProof(m,()=>nwEncodeNativeDocument(candidate,m));return nwHostFreeze(candidate,base.project);
 }
 function applyArtworkReview(review,approvedIds){
  const p=pending;pending=null;if(!p?.artworkEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Catalogue review changed');if(!Array.isArray(approvedIds)||approvedIds.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Catalogue requires exact empty physical consent');const m=editMeter(APPLY_WORK);let success=false;
  try{const document=artworkDocument(p.base.document,nwPaletteParseText(p.text,m),m);if(!sameBytes(nwEncodeCityPaletteValue(document.artwork??null,m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed catalogue changed');if(p.trackingBytes&&!sameBytes(nwEncodeCityPaletteValue(document.artworkUpdates??null,m),p.trackingBytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed artwork pins differ');const entry={artworkEdit:true,...(p.trackingBytes?{trackingBeforeAfter:true,beforeArtworkUpdates:p.base.document.artworkUpdates,afterArtworkUpdates:document.artworkUpdates}:{}),beforeArtwork:p.base.document.artwork,afterArtwork:document.artwork,session:p.base.session,bytes:p.beforeBytes.length+p.bytes.length+(p.trackingBytes?p.trackingBytes.length+p.beforeTrackingBytes.length:0)},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}
 }
 function canvasDocument(base,state,m,palette=base.palette,presetTarget=undefined,restorePreset=false){
  const {canvas:prior,palette:oldPalette,presetUpdates:oldPreset,...rest}=base;const presetUpdates=restorePreset?presetTarget:nwPinPresetChanges(base.presetUpdates,base.canvas,state,m);const checked=state?nwValidateCanvas(state,base.project,m,palette??null,base.scatter??null):null;const candidate=nwHostWaterDocument({...rest,...(presetUpdates?{presetUpdates}:{}),...(palette?{palette}:{}),...(checked&&!checked.summary.empty?{canvas:checked.state}:{})},base.project,m);admissionProof(m,()=>nwEncodeNativeDocument(candidate,m));return nwHostFreeze(candidate,base.project);
 }
 function applyCanvasReview(review,approvedIds){
  const p=pending;pending=null;if(!p?.canvasEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Appearance review changed');if(!Array.isArray(approvedIds)||approvedIds.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Appearance requires exact empty effect consent');const m=editMeter(APPLY_WORK);let success=false;try{const parsed=nwPaletteParseText(p.text,m),document=canvasDocument(p.base.document,parsed,m);if(!sameBytes(nwEncodeCityPaletteValue(document.canvas??null,m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed appearance changed');if(p.presetBytes&&!sameBytes(nwEncodeCityPaletteValue(document.presetUpdates??null,m),p.presetBytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed local pins changed');const entry={canvasEdit:true,beforeCanvas:p.base.document.canvas,afterCanvas:document.canvas,beforePalette:p.base.document.palette,afterPalette:document.palette,...(p.presetBytes?{presetBeforeAfter:true,beforePreset:p.base.document.presetUpdates,afterPreset:document.presetUpdates}:{}),session:p.base.session,bytes:p.beforeBytes.length+p.bytes.length+(p.presetBytes?p.presetBytes.length+p.beforePresetBytes.length:0)},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}
 }
 function themePayload(request,m){return nwArtworkStructural(request,{type:'object',properties:{text:{type:'string',minLength:1,maxLength:NW_ARCHIVE_LIMITS.bytes},selection:{},expectedRevision:{type:'integer',minimum:0,maximum:Number.MAX_SAFE_INTEGER}},required:['text','selection','expectedRevision'],additionalProperties:false},m);}
 function previewThemeImport(request,themeUpdate=false){pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{const q=themePayload(request,m);if(!accepted||q.expectedRevision!==accepted.revision)throw new NwDiagnosticError('STALE_REVIEW','Theme revision changed');const base=accepted,planned=(themeUpdate?nwPlanThemeUpdate:nwPlanTheme)(base.document,nwPaletteParseText(q.text,m),q.selection,m),candidate=nwHostWaterDocument(planned.candidate,base.document.project,m),delta=nwThemeDelta(base.document,candidate,m);if(!delta.changed)throw new NwDiagnosticError('INVALID_INPUT','Theme selection makes no change');const archiveBytes=nwMeasureThemeArchive(candidate,m),historyBytes=delta.beforeBytes.length+delta.bytes.length;if(historyBytes>HISTORY_BYTES)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Theme history capacity exceeded');const review=nwHostFreeze({intent:{operation:themeUpdate?'theme-update-bundle':'theme-import'},effects:[],themeState:candidate,[themeUpdate?'themeUpdateImpact':'themeImpact']:{...planned.impact,archiveBytes,historyBytes,changedSections:Object.keys(delta.before)},matchingImpact:planned.matchingImpact,baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,themeEdit:true,themeUpdate,request:{...q,selection:planned.selection},...delta};success=true;return review;}finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}}
 function applyThemeReview(review,ids){const p=pending;pending=null;if(!p?.themeEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Theme review changed');if(!Array.isArray(ids)||ids.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Theme requires exact empty physical consent');const m=editMeter(APPLY_WORK);let success=false;try{const q=themePayload(p.request,m),planned=(p.themeUpdate?nwPlanThemeUpdate:nwPlanTheme)(p.base.document,nwPaletteParseText(q.text,m),q.selection,m),document=nwHostFreeze(nwHostWaterDocument(planned.candidate,p.base.document.project,m),p.base.document.project),delta=nwThemeDelta(p.base.document,document,m);if(!sameBytes(delta.bytes,p.bytes,m)||!sameBytes(delta.beforeBytes,p.beforeBytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed theme differs');admissionProof(m,()=>nwEncodeNativeDocument(document,m));const entry={themeEdit:true,before:delta.before,after:delta.after,session:p.base.session,bytes:delta.beforeBytes.length+delta.bytes.length},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}}
 function artworkUpdatePayload(request,m){
  const action=Object.getOwnPropertyDescriptor(request??{},'action')?.value,update=['install','update'].includes(action),key={type:'string',minLength:1,maxLength:128,pattern:'^[A-Za-z0-9:._-]+$'},schema={type:'object',properties:{action:{enum:update?['install','update']:['untrack']},expectedRevision:{type:'integer',minimum:0,maximum:Number.MAX_SAFE_INTEGER},...(update?{text:{type:'string',minLength:1,maxLength:NW_ARCHIVE_LIMITS.bytes},choices:{type:'array',maxItems:64,items:{type:'object',properties:{sourceEntryKey:key,decision:{enum:['keep-local','use-incoming']}},required:['sourceEntryKey','decision'],additionalProperties:false}},cleanupResourceKeys:{type:'array',maxItems:32,uniqueItems:true,items:key}}:{})},required:update?['action','expectedRevision','text','choices','cleanupResourceKeys']:['action','expectedRevision'],additionalProperties:false};return nwArtworkStructural(request,schema,m);
 }
 function artworkUpdatePlan(base,q,m){return q.action==='untrack'?nwPlanArtworkUntrack(base,m):nwPlanArtworkUpdate(base,nwPaletteParseText(q.text,m),q.action,q.choices,q.cleanupResourceKeys,m);}
 function artworkUpdateSection(document){return {artwork:document.artwork??null,artworkUpdates:document.artworkUpdates??null};}
 function artworkUpdateCandidate(base,planned,m){const {artwork,artworkUpdates,...rest}=base,state=planned.artwork&&!nwArtworkEmpty( planned.artwork)?planned.artwork:undefined;return nwHostWaterDocument({...rest,...(state?{artwork:state}:{}),...(planned.artworkUpdates?{artworkUpdates:planned.artworkUpdates}:{})},base.project,m);}
 function previewArtworkUpdate(request){pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{const q=artworkUpdatePayload(request,m);if(!accepted||q.expectedRevision!==accepted.revision)throw new NwDiagnosticError('STALE_REVIEW','Artwork update revision changed');const base=accepted,planned=artworkUpdatePlan(base.document,q,m),candidate=artworkUpdateCandidate(base.document,planned,m),summary=nwPresetCombinedSummary(candidate,m,candidate.artwork||candidate.matching?null:nwValidateArtwork(nwEmptyArtwork(),candidate.project,m,candidate.palette??null,candidate.scatter??null,candidate.canvas??null).summary),bytes=nwEncodeCityPaletteValue(artworkUpdateSection(candidate),m),beforeBytes=nwEncodeCityPaletteValue(artworkUpdateSection(base.document),m);if(sameBytes(bytes,beforeBytes,m))throw new NwDiagnosticError('INVALID_INPUT','No artwork tracking change');const matchingImpact=base.document.matching?nwMatchingImpact(base.document.matching,base.document.matching,base.document.project,candidate.artwork,m,base.document.project,base.document.artwork):null,impact={...planned.impact,summary,canonicalBytes:bytes.length,historyBytes:bytes.length+beforeBytes.length,archiveDeltaBytes:nwEncodeCityPaletteValue({...candidate,project:null},m).length-nwEncodeCityPaletteValue({...base.document,project:null},m).length,manualUsers:nwArtworkChanges(base.document.artwork,candidate.artwork,m).filter(x=>x.startsWith('affected-building:')).map(x=>x.slice(18))},review=nwHostFreeze({intent:{operation:'artwork-update-'+q.action},effects:[],artworkState:candidate.artwork??null,artworkUpdateState:candidate.artworkUpdates??null,artworkUpdateImpact:impact,...(matchingImpact?{matchingImpact}:{}),baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,artworkUpdateEdit:true,request:q,bytes,beforeBytes};success=true;return review;}finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}}
 function applyArtworkUpdateReview(review,ids){const p=pending;pending=null;if(!p?.artworkUpdateEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Artwork update review changed');if(!Array.isArray(ids)||ids.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Artwork update requires exact empty physical consent');const m=editMeter(APPLY_WORK);let success=false;try{const q=artworkUpdatePayload(p.request,m),planned=artworkUpdatePlan(p.base.document,q,m),document=artworkDocument(p.base.document,planned.artwork,m,planned.artworkUpdates,true);if(!sameBytes(nwEncodeCityPaletteValue(artworkUpdateSection(document),m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed artwork update differs');const entry={artworkUpdateEdit:true,beforeArtwork:p.base.document.artwork,afterArtwork:document.artwork,beforeArtworkUpdates:p.base.document.artworkUpdates,afterArtworkUpdates:document.artworkUpdates,session:p.base.session,bytes:p.bytes.length+p.beforeBytes.length},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}}
 function presetPayload(request,m){
  const update=['install','update'].includes(Object.getOwnPropertyDescriptor(request??{},'action')?.value),schema={type:'object',properties:{action:{enum:update?['install','update']:['untrack','reset-local']},...(update?{text:{type:'string',minLength:1,maxLength:20971520},choices:{type:'array',maxItems:50,items:{type:'object',properties:{path:{type:'array',minItems:2,maxItems:3,items:{type:'string',maxLength:32}},decision:{enum:['keep-local','use-incoming']}},required:['path','decision'],additionalProperties:false}}}:{paths:{type:'array',maxItems:50,items:{type:'array',minItems:2,maxItems:3,items:{type:'string',maxLength:32}}}}),expectedRevision:{type:'integer',minimum:0,maximum:Number.MAX_SAFE_INTEGER}},required:update?['action','text','choices','expectedRevision']:['action','paths','expectedRevision'],additionalProperties:false};return nwArtworkStructural(request,schema,m);
 }
 function presetChange(base,request,m){const planned=['install','update'].includes(request.action)?nwPlanPresetUpdate(base,request.action,nwPaletteParseText(request.text,m),request.choices,m):nwPlanPresetTracking(base,request.action,request.paths,m);const document=canvasDocument(base,planned.canvas,m,base.palette,planned.presetUpdates,true);return {...planned,document};}
 function presetSection(document){return {canvas:document.canvas??null,presetUpdates:document.presetUpdates??null};}
 function previewPreset(request){pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{const q=presetPayload(request,m);if(!accepted||q.expectedRevision!==accepted.revision)throw new NwDiagnosticError('STALE_REVIEW','Preset revision changed');const base=accepted,planned=['install','update'].includes(q.action)?nwPlanPresetUpdate(base.document,q.action,nwPaletteParseText(q.text,m),q.choices,m):nwPlanPresetTracking(base.document,q.action,q.paths,m),state=planned.canvas&&!nwCanvasEmpty(planned.canvas)?planned.canvas:undefined,parts={canvas:state??null,presetUpdates:planned.presetUpdates??null},bytes=nwEncodeCityPaletteValue(parts,m),beforeBytes=nwEncodeCityPaletteValue(presetSection(base.document),m);if(sameBytes(bytes,beforeBytes,m))throw new NwDiagnosticError('INVALID_INPUT','No tracking change');const {canvas,presetUpdates,...rest}=base.document,candidate=nwHostWaterDocument({...rest,...(state?{canvas:state}:{}),...(planned.presetUpdates?{presetUpdates:planned.presetUpdates}:{})},base.document.project,m),summary=nwPresetCombinedSummary(candidate,m),impact={...planned.impact,summary,canonicalBytes:bytes.length,historyBytes:bytes.length+beforeBytes.length,archiveDeltaBytes:nwEncodeCityPaletteValue({...candidate,project:null},m).length-nwEncodeCityPaletteValue({...base.document,project:null},m).length},review=nwHostFreeze({intent:{operation:'canvas-preset-'+q.action},effects:[],canvasState:state??null,presetState:planned.presetUpdates??null,presetImpact:impact,baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,presetEdit:true,request:q,bytes,beforeBytes};success=true;return review;}finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}}
 function applyPresetReview(review,ids){const p=pending;pending=null;if(!p?.presetEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Preset review changed');if(!Array.isArray(ids)||ids.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Preset requires exact empty physical consent');const m=editMeter(APPLY_WORK);let success=false;try{const {document}=presetChange(p.base.document,presetPayload(p.request,m),m);if(!sameBytes(nwEncodeCityPaletteValue(presetSection(document),m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed preset differs');const entry={presetEdit:true,beforeCanvas:p.base.document.canvas,afterCanvas:document.canvas,beforePreset:p.base.document.presetUpdates,afterPreset:document.presetUpdates,session:p.base.session,bytes:p.beforeBytes.length+p.bytes.length},h=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=h.history;redoStack=[];compactHistoryBytes=h.total;revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}}
 function paletteDocument(base,palette,m,canvas=base.canvas){
  const {palette:prior,canvas:oldCanvas,...rest}=base;
  const synced=canvas?nwValidateCanvas(nwCanvasSyncOrder(canvas,palette),base.project,m,palette??null,base.scatter??null).state:null;if(synced)rest.canvas=synced;
  const candidate=nwHostWaterDocument(palette===undefined?rest:{...rest,palette},base.project,m);
  admissionProof(m,()=>nwEncodeNativeDocument(candidate,m));
  if(palette!==undefined)nwHostFreeze(palette);
  return Object.freeze(candidate);
 }
 function paletteCandidate(base,text,m){
  return paletteDocument(base.document,text===null?undefined:nwPaletteParseText(text,m),m);
 }
 function scatterDocument(base,state,project,m){
  const {scatter:prior,...rest}=base,candidate=nwHostWaterDocument(state?.sources.length?{...rest,scatter:state}:rest,project,m);admissionProof(m,()=>nwEncodeNativeDocument(candidate,m));return nwHostFreeze(candidate,project);
 }
 function scatterHistoryEntry(before,after,m){
  const beforeBytes=nwEncodeCityPaletteValue(before.scatter??null,m),afterBytes=nwEncodeCityPaletteValue(after.scatter??null,m),physical=before.project!==after.project?nwCanonicalWorldBytes(before.project,m).length+nwCanonicalWorldBytes(after.project,m).length:0;
  return Object.freeze({scatterEdit:true,beforeScatter:before.scatter,afterScatter:after.scatter,beforeProject:before.project,afterProject:after.project,session:accepted.session,bytes:beforeBytes.length+afterBytes.length+physical});
 }
 // Only an edit can introduce a new source. Open, history replay and existing
 // keys retain their placement version even in a mixed document.
 function scatterEditState(text,base,m){
  const state=nwPaletteParseText(text,m);
  if(!Array.isArray(state?.sources)||state.sources.length>64)return state;
  const prior=new Map();
  for(const s of base.scatter?.sources??[]){m.spend();prior.set(s.key,s.algorithm);}
  for(const s of state.sources){
   m.spend();
   if(s?.algorithm!=='grid-jitter-1'&&s?.algorithm!==NW_SCATTER_CURRENT)continue;
   const algorithm=prior.get(s.key);
   if(algorithm&&algorithm!==s.algorithm)throw new NwDiagnosticError('INVALID_INPUT','Existing scatter source placement rules cannot change');
   if(!algorithm)s.algorithm=NW_SCATTER_CURRENT;
  }
  return state;
 }
 function applyScatterReview(review,approvedIds){
   const p=pending;pending=null;if(!p?.scatterEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Scatter review changed');if(!Array.isArray(approvedIds)||approvedIds.length)throw new NwDiagnosticError('INVALID_INPUT','Unexpected scatter effect consent');const m=editMeter(APPLY_WORK);let success=false;try{const state=scatterEditState(p.text,p.base.document,m),document=scatterDocument(p.base.document,state,p.base.document.project,m);if(!sameBytes(nwEncodeCityPaletteValue(state.sources.length?state:null,m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Scatter changed after review');const entry=scatterHistoryEntry(p.base.document,document,m),{history,total}=appendHistory(entry,m),next=Object.freeze({...p.base,document,revision:revision+1});undoStack=history;redoStack=[];revision++;accepted=next;compactHistoryBytes=total;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot()});}
  }
 function appendHistory(entry,m){
  const history=[...undoStack,entry];
  const storage=()=>editorQualifiedProfile?nwHistoryStorage(history,m).bytes:history.reduce((n,e)=>n+e.bytes,0);
  let total=storage();
  while(history.length&&(history.length>HISTORY_ENTRIES||total>HISTORY_BYTES)){history.shift();total=storage();}
  if(!history.length)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','History capacity exceeded');
  return {history,total};
 }
 function replay(direction){
  pending=null;resetIndex();lastIndexReview=null;lastIndexApply=null;
  const from=direction==='undo'?undoStack:redoStack,to=direction==='undo'?redoStack:undoStack;
  if(!accepted||!from.length)throw new NwDiagnosticError('INVALID_INPUT','No '+direction+' history');
  const base=accepted,entry=from.at(-1),m=editMeter(APPLY_WORK);
  if(entry.themeEdit){let success=false;try{const expected=direction==='undo'?entry.after:entry.before,target=direction==='undo'?entry.before:entry.after;if(entry.session!==base.session)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Theme history session differs');let d={...base.document};for(const k of Object.keys(expected)){if(!historyExact(d[k]??null,expected[k],m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Theme history base differs');if(target[k]===null)delete d[k];else d[k]=target[k];}const document=nwHostFreeze(nwHostWaterDocument(d,base.document.project,m),base.document.project);admissionProof(m,()=>nwEncodeNativeDocument(document,m));const next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}}
  if(entry.artworkUpdateEdit){let success=false;try{const expected=direction==='undo'?entry.afterArtwork:entry.beforeArtwork,expectedTracking=direction==='undo'?entry.afterArtworkUpdates:entry.beforeArtworkUpdates,target=direction==='undo'?entry.beforeArtwork:entry.afterArtwork,targetTracking=direction==='undo'?entry.beforeArtworkUpdates:entry.afterArtworkUpdates;if(entry.session!==base.session||!historyExact(base.document.artwork,expected,m)||!historyExact(base.document.artworkUpdates,expectedTracking,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Artwork update history differs');const document=artworkDocument(base.document,target,m,targetTracking,true),next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}}
  if(entry.presetEdit){let success=false;try{const expectedCanvas=direction==='undo'?entry.afterCanvas:entry.beforeCanvas,expectedPreset=direction==='undo'?entry.afterPreset:entry.beforePreset,targetCanvas=direction==='undo'?entry.beforeCanvas:entry.afterCanvas,targetPreset=direction==='undo'?entry.beforePreset:entry.afterPreset;if(entry.session!==base.session||!historyExact(base.document.canvas,expectedCanvas,m)||!historyExact(base.document.presetUpdates,expectedPreset,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Preset history base differs');const document=canvasDocument(base.document,targetCanvas,m,base.document.palette,targetPreset,true),next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}}
  if(entry.matchingEdit){let success=false;try{const expected=direction==='undo'?entry.afterMatching:entry.beforeMatching,target=direction==='undo'?entry.beforeMatching:entry.afterMatching;if(entry.session!==base.session||!historyExact(base.document.matching,expected,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Matching history base differs');const document=matchingDocument(base.document,target,m),next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}}
  if(entry.artworkEdit){let success=false;try{const expected=direction==='undo'?entry.afterArtwork:entry.beforeArtwork,target=direction==='undo'?entry.beforeArtwork:entry.afterArtwork;if(entry.session!==base.session||!historyExact(base.document.artwork,expected,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Catalogue history base differs');if(entry.trackingBeforeAfter&&!historyExact(base.document.artworkUpdates,direction==='undo'?entry.afterArtworkUpdates:entry.beforeArtworkUpdates,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Artwork pin history differs');const document=artworkDocument(base.document,target,m,entry.trackingBeforeAfter?(direction==='undo'?entry.beforeArtworkUpdates:entry.afterArtworkUpdates):undefined,entry.trackingBeforeAfter===true),next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return next;}finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}}
  if(entry.canvasEdit){
   const expected=direction==='undo'?entry.afterCanvas:entry.beforeCanvas,paletteExpected=direction==='undo'?entry.afterPalette:entry.beforePalette,target=direction==='undo'?entry.beforeCanvas:entry.afterCanvas,targetPalette=direction==='undo'?entry.beforePalette:entry.afterPalette;if(entry.session!==base.session||!historyExact(base.document.canvas,expected,m)||base.document.palette!==paletteExpected)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Appearance history base differs');if(entry.presetBeforeAfter&&!historyExact(base.document.presetUpdates,direction==='undo'?entry.afterPreset:entry.beforePreset,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Local pin history base differs');const document=canvasDocument(base.document,target,m,targetPalette,entry.presetBeforeAfter?(direction==='undo'?entry.beforePreset:entry.afterPreset):undefined,entry.presetBeforeAfter===true),next=Object.freeze({...base,document,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;lastHistoryWork=null;return next;
  }
  if(entry.scatterEdit){
   let success=false;try{
   const expected=direction==='undo'?entry.afterProject:entry.beforeProject,target=direction==='undo'?entry.beforeProject:entry.afterProject,state=direction==='undo'?entry.beforeScatter:entry.afterScatter,expectedScatter=direction==='undo'?entry.afterScatter:entry.beforeScatter;
   if(entry.session!==base.session||!historyExact(base.document.project,retainAllocation(expected,base.document.project.world.allocation,m),m)||base.document.scatter!==expectedScatter)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Scatter history base differs');
   const targetLive=retainAllocation(target,base.document.project.world.allocation,m),document=scatterDocument(base.document,state,targetLive,m),plan=nwHostFreeze(nwRenderPlan(document.project,m));const next=Object.freeze({document,plan,session:base.session,revision:revision+1}),remaining=from.slice(0,-1),destination=[...to,entry];
   if(facts)facts.registerWorld(document.project,m);if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;resetIndex();return accepted;
   }finally{lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:[]});}
  }
  if(entry.paletteEdit){
   const expected=direction==='undo'?entry.after:entry.before,target=direction==='undo'?entry.before:entry.after;
   if(entry.session!==base.session||base.document.palette!==expected||entry.canvasBeforeAfter&&!historyExact(base.document.canvas,direction==='undo'?entry.afterCanvas:entry.beforeCanvas,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Palette history base differs');
   const document=paletteDocument(base.document,target,m,entry.canvasBeforeAfter?(direction==='undo'?entry.beforeCanvas:entry.afterCanvas):base.document.canvas);
   const next=Object.freeze({...base,document,revision:revision+1});
   const remaining=from.slice(0,-1),destination=[...to,entry];
   if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}
   revision++;accepted=next;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;lastHistoryWork=null;
   return accepted;
  }
  const replayFacts=nwCreateFactCache();nwAttachFacts(m,replayFacts);
  const closeReplayOwned=nwBeginOwnedStructure(m);let success=false;const historyScopes=[];
  // Authenticated by this call's successful full canonical gates only.
  // Stored snapshots are private and deeply immutable. Discard on return
  // or exception; no Apply/candidate/previous-replay receipt is accepted.
  const freshHistoryProofs=[],proofReuseStats={fresh:0,reused:0,fallbacks:0};
  lastHistoryWork=null;
  // No retained candidate/proof/previous replay index or seal. Each
  // validation gets its own independent context on the same meter. The
  // explicit contender may match fresh immutable snapshot law below.
  function historyProof(kind,run,indexed=true){
   const before=m.snapshot().spent;
   let token=null,scope=null,passed=false;
   try{
    if(researchHistoryIndex&&indexed){token=nwCreateGeometryIndexContext();scope=nwOpenGeometryReview(m,token,{localBase:researchHistoryLocality?base.document.project:null});}
    const result=researchHistoryGrid&&indexed?nwWithResearchRelationshipGrid(m,run):run();passed=true;return result;
   }finally{
    scope?.close();if(token)nwResetGeometryIndexContext(token);
    historyScopes.push({kind,success:passed,work:m.snapshot().spent-before,index:scope?.stats()??null});
   }
  }
  // Serialization data only; every canonical call still runs its fresh
  // complete relationship/geometry gate inside the original replay meter.
  const historyScribe=researchHistoryScribe?entry.scribe:null;
  const scribeStats={calls:0,reused:0,bytes:0};
  const canonical=(kind,project)=>historyProof(kind,()=>{
   const run=()=>nwCanonicalWorldBytes(project,m,!!(base.document.palette||base.document.canvas||base.document.artwork||base.document.matching||base.document.scatter||entry.matchingBeforeAfter||entry.canvasBeforeAfter||entry.artworkBeforeAfter)&&kind==='stored-target');
   const bytes=historyScribe?nwWithResearchCanonicalScribe(m,historyScribe,scribeStats,run):run();
   if(researchHistoryProofReuse&&(kind==='stored-expected'||kind==='stored-target')){
    m.spend();freshHistoryProofs.push({project,bytes});proofReuseStats.fresh++;
   }
   return bytes;
  });
  const historyLaw=(kind,project)=>historyProof(kind,()=>{
   if(researchHistoryProofReuse){
    // Fresh structural law and exact full-record equality are mandatory.
    // Qualified history may additionally match monotone counter-only changes
    // against this replay's fresh snapshot law. Other differences use full law.
    nwValidateStructure(project,m);
    const allocationHistory=editorQualifiedProfile;
    for(const checked of freshHistoryProofs){
     m.spend();if(historyExact(checked.project,project,m)){proofReuseStats.reused++;return;}
     // No geometry/relationship law depends on a counter's high-water value.
     // Structure above validates IDs/allocation; same roster,monotone counters,
     // byte growth and exact equality of ALL other fields are still required.
     if(allocationHistory&&historyAllocationEncodingSafe(checked.project.world.allocation,project.world.allocation,checked.bytes,m)&&historyExact({...checked.project,world:{...checked.project.world,allocation:project.world.allocation}},project,m)){
      proofReuseStats.reused++;proofReuseStats.allocationReused=(proofReuseStats.allocationReused??0)+1;return;
     }
    }
    proofReuseStats.fallbacks++;
   }
   return nwValidateRelationships(project,m);
  });
  try{
  const {document,plan}=nwRequireIndependentVerification(()=>{
  replayFacts.registerWorld(entry.before,m);replayFacts.registerWorld(entry.after,m);
  const expected=direction==='undo'?entry.after:entry.before,target=direction==='undo'?entry.before:entry.after;
  const expectedBytes=entry.packed?nwUnpackHistoryBytes(entry.packed,direction==='undo'?1:0,m):direction==='undo'?entry.afterBytes:entry.beforeBytes;
  const targetBytes=entry.packed?nwUnpackHistoryBytes(entry.packed,direction==='undo'?0:1,m):direction==='undo'?entry.beforeBytes:entry.afterBytes;
  if(base.session!==entry.session||!sameBytes(canonical('stored-expected',expected),expectedBytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','History base differs');
  const targetCanonical=canonical('stored-target',target);
  if(!sameBytes(targetCanonical,targetBytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','History target differs');
  const allocation=base.document.project.world.allocation;
  const expectedLive=retainAllocation(expected,allocation,m),targetLive=retainAllocation(target,allocation,m);
  if(researchThousand){
   // Exact equality with allocation unchanged means the stored-expected
   // canonical bytes just independently checked also cover the live record.
   // The default repeats full live law. The explicit contender may match
   // this replay's fresh snapshot law after structure and exact equality.
   // No proof crosses a meter or replay. Changed allocation retains encoding.
   const comparison=historyProof('expected-live-exact',()=>({exact:historyExact(base.document.project,expectedLive,m),sameAllocation:historyExact(expected.world.allocation,allocation,m)}),false);
   const allocationSafe=researchLiving&&comparison.exact&&!comparison.sameAllocation&&historyProof('allocation-encoding-bound',()=>historyAllocationEncodingSafe(expected.world.allocation,allocation,expectedBytes,m),false);
   if(comparison.exact&&(comparison.sameAllocation||allocationSafe))historyLaw('live-base-law',base.document.project);
   else{
    const liveBytes=canonical('live-base',base.document.project);
    if(!comparison.exact&&!sameBytes(liveBytes,canonical('expected-live',expectedLive),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','History base differs');
   }
  }else{
  const liveBytes=canonical('live-base',base.document.project);
  // The live world has just passed a fresh canonical law check. An exact
  // comparison proves the allocation-adjusted expected world is the same
  // native record. On any difference retain the original byte comparison.
  const exact=researchCanonicalHistory&&historyProof('expected-live-exact',()=>historyExact(base.document.project,expectedLive,m),false);
  if(!exact&&!sameBytes(liveBytes,canonical('expected-live',expectedLive),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','History base differs');
  }
  historyLaw('target-law',targetLive);
  let replayBase=base.document;if(entry.canvasBeforeAfter){const expectedCanvas=direction==='undo'?entry.afterCanvas:entry.beforeCanvas;if(!historyExact(base.document.canvas,expectedCanvas,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical appearance history base differs');const {canvas,...rest}=base.document,targetCanvas=direction==='undo'?entry.beforeCanvas:entry.afterCanvas;replayBase={...rest,...(targetCanvas?{canvas:targetCanvas}:{})};}
  if(entry.artworkBeforeAfter){const expected=direction==='undo'?entry.afterArtwork:entry.beforeArtwork;if(!historyExact(base.document.artwork,expected,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical catalogue history base differs');const {artwork,...rest}=replayBase,target=direction==='undo'?entry.beforeArtwork:entry.afterArtwork;replayBase={...rest,...(target?{artwork:target}:{})};}
  if(entry.matchingBeforeAfter){const expected=direction==='undo'?entry.afterMatching:entry.beforeMatching;if(!historyExact(base.document.matching,expected,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical matching history base differs');const {matching,...rest}=replayBase,target=direction==='undo'?entry.beforeMatching:entry.afterMatching;replayBase={...rest,...(target?{matching:target}:{})};}
  const document=nwHostWaterDocument(replayBase,targetLive,m);
  if(document.palette||document.canvas||document.artwork||document.matching||document.scatter)nwCheckCombinedPaletteArchive(document,targetCanonical,m);

  return {document:nwHostFreeze(document,nwOwnedStructureKnown(targetLive,m)?targetLive:null),plan:nwHostFreeze(nwRenderPlan(targetLive,m))};
  });
  const staged=Object.freeze({document,plan,session:base.session,revision:revision+1});
  const remaining=from.slice(0,-1),destination=[...to,entry];
  if(accepted!==base)throw new NwDiagnosticError('STALE_REVIEW','Stale history base');
  if(facts){const before=m.snapshot().spent;facts.registerWorld(document.project,m);maintenanceWork+=m.snapshot().spent-before;}
  if(direction==='undo'){undoStack=remaining;redoStack=destination;}else{redoStack=remaining;undoStack=destination;}
  revision++;accepted=staged;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return accepted;
  }finally{closeReplayOwned();lastHistoryWork=nwHostFreeze({direction,success,limit:APPLY_WORK,...m.snapshot(),scopes:historyScopes,...(historyScribe?{scribe:{...scribeStats}}:{}),...(researchHistoryProofReuse?{proofReuse:{...proofReuseStats}}:{})});}
 }
 function prepareJurisdiction(scribeOnly=false,broadOnly=false){
  if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');
  const base=accepted,light=editorQualifiedProfile&&broadOnly;
  if(editorQualifiedProfile&&preparationBudget?.base!==base)preparationBudget={base,m:nwCreateStructureMeter(),fullAttempted:false,ms:0,facts:facts};
  const m=editorQualifiedProfile?preparationBudget.m:nwCreateStructureMeter(),start=performance.now();let success=false;
  const prior=editorQualifiedProfile&&jurisdiction?.base===base?jurisdiction:null;
  if(editorQualifiedProfile&&!light)preparationBudget.fullAttempted=true;let closeFrozen=()=>{},closePreparationStructure=()=>{};
  try{
if(editorQualifiedProfile){if(!light)closePreparationStructure=nwBeginInfrastructureStructure(m);closeFrozen=nwTwoKBeginFrozen(m);}
if(editorQualifiedProfile){nwAttachFacts(m,preparationBudget.facts);preparationBudget.facts.registerWorld(base.document.project,m);}
    // Copy consumes immutable serialization fragments, not movement districts.
    // A later movement may add its district using the SAME revision's6M meter.
    const district=light?null:nwCreateResearchLocalRelationships(base.document.project,m);
    const stats=()=>({calls:0,completed:0,refused:0,fallbacks:0});
    // The lifecycle contender shares private read-only baseline data only.
    // Every phase still calls validate with its own candidate and meter;
    // no candidate result, seal, or validation receipt is retained here.
    // The control retains three preparations on the same 6M setup cap.
    const proof=!light&&researchJurisdictionProof?(researchJurisdictionLifecycle?district:nwCreateResearchLocalRelationships(base.document.project,m)):null;
    const reviewProof=!light&&researchJurisdictionProof?(researchJurisdictionLifecycle?district:nwCreateResearchLocalRelationships(base.document.project,m)):null;
    const scribe=prior?.scribe??(researchJurisdictionScribe?nwCreateResearchCanonicalScribe(base.document.project,m,editorQualifiedProfile?([...undoStack,...redoStack].find(e=>{m.spend();return e.scribe;})?.scribe??null):null):null);
    jurisdiction={base,district,proof,reviewProof,scribe,inventories:light?0:researchJurisdictionProof&&!researchJurisdictionLifecycle?3:1,setup:m.snapshot(),stats:stats(),proofStats:stats(),reviewStats:stats(),scribeReview:{calls:0,reused:0,bytes:0}};
    success=true;return Object.freeze({...jurisdiction.setup});
  }finally{closeFrozen();closePreparationStructure();lastPreparationBase=base;const elapsed=performance.now()-start;if(editorQualifiedProfile)preparationBudget.ms+=elapsed;lastPreparationWork=Object.freeze({success,revision:base.revision,...m.snapshot(),ms:editorQualifiedProfile?preparationBudget.ms:elapsed,...(editorQualifiedProfile?{kind:light?'scribe':'district',preparationFacts:preparationBudget.facts.stats()}:{})});}
 }
 function prepare(request,kind,allowGroupClearance=false,directOnly=false,scatterConversion=null){
  pending=null;if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');
  const base=accepted,m=nwAttachFacts(editMeter(REVIEW_WORK),facts),project=base.document.project;
  lastReviewWork=null;lastApplyWork=null;lastIndexReview=null;lastIndexApply=null;lastSealReview=null;lastSealApply=null;const moveTarget=["move","coordinated"].includes(kind)?Object.getOwnPropertyDescriptor(request??{},"targetId")?.value:null;const infrastructureMove=["move","coordinated"].includes(kind)&&project.world.entities.some(e=>{m.spend();return e.id===moveTarget&&["region","settlement","parcel","road","junction"].includes(e.kind);});const retirementScopedReview=kind==="clearance"&&["retire","group-retire"].includes(Object.getOwnPropertyDescriptor(request??{},"operation")?.value);const transformScopedReview=retirementScopedReview||infrastructureMove||["group","rotation","scale","vertex","road","land"].includes(kind);const closeReviewOwned=kind==="coordinated"?nwBeginInfrastructureStructure(m):retirementScopedReview||infrastructureMove||["road","land","scale","rotation"].includes(kind)?nwBeginInfrastructureStructure(m):transformScopedReview?nwBeginOwnedStructure(m):["coordinated","replication"].includes(kind)||kind==="road"&&Object.getOwnPropertyDescriptor(request??{},"operation")?.value==="road-split"?nwBeginOwnedStructure(m):()=>{};let success=false;
  const reviewLawStats={captured:0,reused:0,fallbacks:0,immutableWork:0};
  const localityBase=researchLocality&&['move','replication'].includes(kind)?project:null;
  const openIndexReview=()=>nwOpenGeometryReview(m,indexContext,{proofEnabled:geometryMode==='adaptive-proof'||optimizedApply,localBase:localityBase});
  let indexReview=indexContext&&!qualifiedOnly?openIndexReview():null;
  try{
  if(scatterConversion)m.spend(scatterConversion.debt);
  const service=kind==='service',vertex=kind==='vertex',frontage=kind==='frontage',scale=kind==='scale',rotation=kind==='rotation',land=kind==='land',clearance=kind==='clearance',access=kind==='access',policy=kind==='policy',coordinated=kind==='coordinated',road=kind==='road',group=kind==='group',formation=kind==='formation',replication=kind==='replication';
  if(group&&(typeof allowGroupClearance!=='boolean'||typeof directOnly!=='boolean'||directOnly&&allowGroupClearance))throw new NwDiagnosticError('INVALID_INPUT','Invalid group recovery permission');
  const intent=service?nwNormalizeAccessService(request):frontage?nwNormalizeFrontage(request,m):scale?nwNormalizeScaleIntent(request,m):rotation?nwNormalizeRotationIntent(request,m):formation?nwNormalizeFormation(request,m):replication?nwNormalizeReplication(request,m):group?nwNormalizeGroupIntent(request,m):road?nwNormalizeRoadEdit(request):land?nwNormalizeLandIntent(request,m):clearance?nwNormalizeClearance(request):access?nwNormalizeAccess(request):policy?nwNormalizePolicy(request):coordinated?nwNormalizeCoordinated(request):null;
  const needsDistrict=editorQualifiedProfile&&(lastPreparationBase!==base||jurisdiction?.base===base&&!jurisdiction.district&&!preparationBudget.fullAttempted)&&coordinated&&!intent.allowAccessLoss&&!intent.allowClearance&&!intent.allowReconstruction&&project.world.entities.some(e=>{m.spend();return e.id===intent.targetId&&e.kind==='building'&&e.payload.functionalClass==='access-required';});
  const broadWriter=editorQualifiedProfile&&(transformScopedReview||road&&intent.operation==='road-split');
  const needsPreparation=editorQualifiedProfile&&(broadWriter||(replication&&intent.mode==='copy'||road&&intent.operation==='road-split'||needsDistrict));
  const upgrade=needsDistrict&&jurisdiction?.base===base&&!jurisdiction.district&&!preparationBudget.fullAttempted;
  if(needsPreparation&&(jurisdiction?.base!==base&&lastPreparationBase!==base||upgrade)){
   try{prepareJurisdiction(replication&&intent.mode==='copy',broadWriter);}catch(error){if(!nwDiagnosticCodeIs(error,'RESOURCE_EXHAUSTED'))throw error;}
  }
  if(indexContext&&qualifiedOnly&&(transformScopedReview||nwHostQualifiedScope(project,kind,intent,allowGroupClearance,m)||editorQualifiedProfile&&(replication&&intent.mode==='copy'||road&&intent.operation==='road-split')))indexReview=openIndexReview();
  const roadLifecycle=road&&intent.operation==='road-reshape'&&intent.allowAccessLoss===true;
   const construction=land&&nwIsFunctionalConstruction(intent,project,m);
  const buildCandidate=()=>nwLedgerMeasure(m,'review-candidate',()=>{
  const chosen=construction?nwChooseFunctionalConstruction(project,intent,m):roadLifecycle?nwChooseRoadReshapeLifecycle(project,intent,m):service?nwChooseAccessService(project,intent,m):vertex?nwChooseVertexEdit(project,request,m):frontage?nwChooseFrontage(project,intent,m):scale?nwChooseScale(project,intent,m):rotation?nwChooseRotation(project,intent,m,allowGroupClearance):group?nwChooseGroupCandidate(project,intent,m,allowGroupClearance,directOnly):formation?nwChooseFormation(project,intent,m):replication?(researchConnectedLocality||editorQualifiedProfile?nwWithResearchRouteBounds(m,()=>nwChooseReplication(project,intent,m,researchAccessRadius,editorQualifiedProfile?'grid':null)):nwChooseReplication(project,intent,m)):access?nwChooseAccess(project,intent,m):coordinated?nwChooseCoordinated(project,intent,m,researchMovementBounds,researchMovementGrid,researchMovementDiscovery,researchMovementPreflight,jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null,researchMovementAgenda):null;
  const reservation=construction?chosen.plan:service||vertex||frontage||scale||rotation||formation||replication?chosen.plan:roadLifecycle?chosen.plan:road?nwReserveRoadEdit(project,intent,m):land?nwReserveLand(project,intent,m):clearance?nwPlanClearance(project,intent,m):access||coordinated||group?chosen.plan:null;
  const proposal=construction?chosen.proposal:service||vertex||frontage||scale||rotation||formation||replication?chosen.proposal:roadLifecycle?chosen.proposal:road?nwBuildRoadEdit(project,intent,reservation,m):land?nwBuildLand(project,intent,reservation,m):clearance?nwBuildClearance(project,intent,reservation,m):access||coordinated||group?chosen.proposal:policy?nwBuildPolicy(project,intent,m):nwBuildTranslation(project,request,m);
  return {chosen,reservation,proposal};
  });
  const reuseReviewLaw=editorQualifiedProfile&&(transformScopedReview||replication&&intent.mode==='copy'||road&&intent.operation==='road-split');
  const buildCopyCandidate=()=>replication&&intent.mode==='copy'&&jurisdiction?.base===base&&jurisdiction.district?nwWithResearchLocalCandidate(m,jurisdiction.proof,jurisdiction.stats,buildCandidate):buildCandidate();const construct=()=>transformScopedReview?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,buildCopyCandidate)):(researchRelationshipGrid&&road&&intent.operation==='road-split'||reuseReviewLaw)?nwWithResearchRelationshipGrid(m,buildCopyCandidate):buildCopyCandidate();
  const completeReview=({chosen,reservation,proposal})=>{
  indexReview?.close(); // Candidate scope always ends before independent proof.
  const proofEligible=transformScopedReview||!!localityBase||researchReplicationIndex&&replication||researchGridSeal&&researchHighwayProofGrid&&road&&intent.operation==='road-split'||nwHostProofEligible({road,coordinated,group,intent,reservation,allowGroupClearance});
  const highwayProof=researchHighwayProofGrid&&road&&intent.operation==='road-split';
  // Only completed preservation candidates for functional building movement.
  // Scope each outer proof separately; no coordinator receipt or grid is reused.
  const copyProof=researchGridSeal&&replication&&intent.mode==='copy'&&(researchAccessRadius!==null||editorQualifiedProfile);
   const movementProof=researchMovementProofGrid&&coordinated&&!intent.allowAccessLoss&&!intent.allowClearance&&!intent.allowReconstruction&&['direct','access'].includes(reservation.strategy)&&project.world.entities.some(e=>{m.spend();return e.id===intent.targetId&&e.kind==='building'&&e.payload.functionalClass==='access-required';});
  const localReview=researchJurisdictionProof&&(movementProof||copyProof)&&jurisdiction?.base===base&&jurisdiction.district?jurisdiction:null;
  const reviewProof=run=>{
   const proof=()=>indexReview?indexReview.proof(m,proofEligible,run):run();
   const checked=()=>transformScopedReview?nwWithResearchRouteBounds(m,()=>nwWithResearchRelationshipGrid(m,proof)):highwayProof||movementProof||copyProof?nwWithResearchRelationshipGrid(m,proof):proof();
   const routed=()=>movementProof||copyProof?nwWithResearchRouteBounds(m,checked):checked();return localReview?nwWithResearchLocalCandidate(m,localReview.reviewProof,localReview.reviewStats,routed):routed();
  };
  const verifyReview=()=>nwLedgerMeasure(m,'review-proof',()=>reviewProof(()=>{
  const connectivity=nwReviewConnectivity(project,proposal.project,proposal.intent,proposal.accessLossIds??[],proposal.effects,m);
  nwRequireIndependentVerification(()=>{
  if(service)nwVerifyAccessServiceDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(vertex)nwVerifyVertexEditDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(frontage)nwVerifyFrontageDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(scale)nwVerifyReviewedScaleDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(rotation)nwVerifyReviewedRotationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,allowGroupClearance);
  else if(group)nwVerifyGroupDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,allowGroupClearance);
  else if(formation)nwVerifyFormationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,proposal.formationTrace,m);
  else if(replication)nwVerifyReplicationDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m,researchAccessRadius,editorQualifiedProfile?'grid':null);
  else if(road)nwVerifyRoadEditDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(construction)nwVerifyFunctionalConstruction(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
   else if(land)nwVerifyLandDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(clearance)nwVerifyClearanceDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(access)nwVerifyAccessDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else if(policy)nwVerifyPolicyDelta(project,proposal.project,proposal.intent,proposal.effects,m);
  else if(coordinated)nwVerifyCoordinatedDelta(project,proposal.project,proposal.intent,reservation,proposal.effects,m);
  else nwVerifyTranslationDelta(project,proposal.project,proposal.intent,proposal.effects,m);
  });
  return connectivity;
  }));
  const canonicalReview=()=>reviewProof(()=>nwCanonicalWorldBytes(proposal.project,m));
  const reviewScribe=localReview?.scribe??((reuseReviewLaw||broadWriter)&&jurisdiction?.base===base?jurisdiction.scribe:null);
  const encodeReview=()=>nwRequireIndependentVerification(()=>({plan:nwHostFreeze(nwRenderPlan(proposal.project,m)),bytes:reviewScribe?nwWithResearchCanonicalScribe(m,reviewScribe,jurisdiction.scribeReview,canonicalReview):canonicalReview()}));
  const gridSeal=researchGridSeal&&(transformScopedReview||highwayProof||movementProof||copyProof);
   const sealEligible=(!highwayProof||gridSeal)&&!!indexReview&&proofEligible&&proposal.project.world.entities.length>=64&&(gridSeal||sealMode&&(road||group||coordinated&&reservation.strategy==='access')||researchThousand&&replication&&intent.mode==='copy');
  const sealed=sealEligible?nwWithCanonicalSeal(nwHostFreeze(proposal.project,nwOwnedStructureKnown(proposal.project,m)?proposal.project:null),m,verifyReview,encodeReview,{researchGrid:gridSeal}):{proof:verifyReview(),encoded:encodeReview(),used:false};
  if(researchThousand)lastSealReview=sealed.used;
  const connectivity=sealed.proof,{plan,bytes}=sealed.encoded;
  if(base.document.scatter){m.spend(proposal.project.world.entities.length);nwEvaluateScatter(scatterConversion?.after??base.document.scatter,proposal.project,m,base.document.palette??null);}
  const canvasNext=base.document.canvas?nwValidateCanvas(nwCanvasAfterPhysical(base.document.canvas,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.project,m,base.document.palette??null,base.document.scatter??null).state:null;
  const artworkChecked=base.document.artwork?nwValidateArtwork(nwArtworkAfterPhysical(base.document.artwork,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.project,m,base.document.palette??null,base.document.scatter??null,canvasNext):null,artworkNext=artworkChecked&&!artworkChecked.summary.empty?artworkChecked.state:null;
  const matchingChecked=base.document.matching?nwValidateMatching(nwMatchingAfterPhysical(base.document.matching,project,proposal.project,proposal.intent,proposal.effects,m,reservation?.reservation?.addresses??reservation?.addresses??[]),proposal.project,m,artworkNext,base.document.palette??null,base.document.scatter??null,canvasNext):null,matchingNext=matchingChecked&&!matchingChecked.summary.empty?matchingChecked.state:null;
  const matchingImpact=base.document.matching?{...nwMatchingImpact(base.document.matching,matchingNext,proposal.project,artworkNext,m,project,base.document.artwork),omittedForStamp:proposal.intent.operation==='asset-capture'&&(base.document.matching.objects.some(o=>o.targetId===proposal.intent.targetId)||nwResolveMatching(base.document.matching,project,base.document.artwork,m).rows.some(r=>r.targetId===proposal.intent.targetId&&r.source==='automatic-rule'))}:null;
  const artworkImpact=base.document.artwork?{changedScopes:nwArtworkChanges(base.document.artwork,artworkNext,m),omittedForStamp:proposal.intent.operation==='asset-capture'&&base.document.artwork.objects.some(r=>r.targetId===proposal.intent.targetId)}:null;
  const appearanceImpact=base.document.canvas?{changedScopes:nwCanvasChanges(base.document.canvas,canvasNext),omittedForStamp:proposal.intent.operation==='asset-capture'&&base.document.canvas.objects.some(r=>r.targetId===proposal.intent.targetId)}:null;
  const artworkUpdateImpact=base.document.artworkUpdates?{omittedForStamp:proposal.intent.operation==='asset-capture',sourceTrackingRetained:true}:null;
  const presetImpact=base.document.presetUpdates?{omittedForStamp:proposal.intent.operation==='asset-capture',sourceTrackingRetained:true}:null;
  const roadContact=nwRoadReviewContact(proposal,m);
  const review=nwHostFreeze({intent:proposal.intent,effects:proposal.effects,connectivity,...(roadContact?{roadContact}:{}),...(artworkUpdateImpact?{artworkUpdateImpact}:{}),...(presetImpact?{presetImpact}:{}),...(base.document.matching?{matchingState:matchingNext,matchingImpact,artworkProject:proposal.project}:{}),...(base.document.artwork?{artworkState:artworkNext,artworkImpact,artworkProject:proposal.project}:{}),...(canvasNext?{canvasState:canvasNext,appearanceImpact}:{}),...(base.document.scatter?{scatterProject:proposal.project}:{}),...(scatterConversion?{scatterState:scatterConversion.after,scatter:{operation:'convert',sourceKey:scatterConversion.request.sourceKey,instanceId:scatterConversion.request.instanceId}}:{}),...(proposal.policyTransfers?{policyTransfers:proposal.policyTransfers}:{}),...(proposal.authorityImpact?{authorityImpact:proposal.authorityImpact}:{}),plan,baseRevision:base.revision,work:m.snapshot().spent,...(rotation?{strategy:reservation.strategy,allowClearance:allowGroupClearance}:{}),...(scale?{strategy:reservation.strategy,scaleReassignments:reservation.reassignments||[]}:{}),...(frontage?{frontageStation:reservation}:{}),...(formation||replication?{strategy:reservation.strategy}:{}),...(vertex?{vertexPlan:reservation}:{}),...(roadLifecycle?{strategy:reservation.strategy||'road-reshape-preservation'}:{}),...(coordinated||group?{strategy:reservation.strategy,attempts:chosen.attempts}:{}),...(group?{allowClearance:allowGroupClearance,directOnly,groupReassignments:reservation.reassignments||[]}:{})},plan);
  pending={base,review,bytes,...(scatterConversion?{scatterConversion}:{}),infrastructureMove:infrastructureMove,construction,movementProof,copyProof,gridSeal,localityEligible:!!localityBase,indexEligible:!!indexReview,service,vertex,frontage,scale,rotation,formation,replication,land,clearance,access,policy,coordinated,road,group,allowGroupClearance,reservation:construction||service||vertex||frontage||scale||rotation||formation||replication||access||coordinated||group||roadLifecycle?nwHostFreeze(reservation):reservation};success=true;return review;
  };
  return reuseReviewLaw?nwWithResearchTransactionLaw(m,construct,completeReview,reviewLawStats):completeReview(construct());
  }finally{closeReviewOwned();indexReview?.close();lastIndexReview=indexReview?.stats()??null;if(!success)resetIndex();lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot(),...(reviewLawStats.captured?{proofReuse:Object.freeze({...reviewLawStats})}:{})});}
 }
 return Object.freeze({
  view(){return accepted;},
  previewThemeImport(request){return previewThemeImport(request);},
  previewThemeUpdate(request){return previewThemeImport(request,true);},
  previewArtworkUpdate(request){return previewArtworkUpdate(request);},
  previewArtworkTracking(request){return previewArtworkUpdate(request);},
  preparationWork(){return lastPreparationWork;},
  ...(researchJurisdiction&&!editorQualifiedProfile?{
   // Explicit measured setup on an accepted revision, not a hidden edit
   // allowance. It is discarded on any accepted-world change.
   prepareJurisdiction,
   jurisdictionStats(){return jurisdiction?.base===accepted?Object.freeze({setup:jurisdiction.setup,baselineInventories:jurisdiction.inventories,...jurisdiction.stats,...(researchJurisdictionProof?{coordinatorProof:Object.freeze({...jurisdiction.proofStats}),reviewProof:Object.freeze({...jurisdiction.reviewStats})}:{}),...(jurisdiction.scribe?{scribe:Object.freeze({...jurisdiction.scribeReview,retainedBytes:jurisdiction.scribe.retainedBytes})}:{})}):null;}
  }:{}),
  attemptWork(){return Object.freeze({review:lastReviewWork,apply:lastApplyWork,...(indexContext?{indexReview:lastIndexReview}:{}),...(optimizedApply?{indexApply:lastIndexApply}:{}),...(researchThousand?{sealReview:lastSealReview,sealApply:lastSealApply}:{})});},
  factStats(){return Object.freeze({mode:factMode,adoptionWork,maintenanceWork,...(facts?.stats()||{entries:0,hits:0,misses:0,evictions:0,estimatedBytes:0,avoidedWork:0,overheadWork:0})});},
  historyWork(){return lastHistoryWork;},
  history(){return Object.freeze({undo:undoStack.length,redo:redoStack.length,limit:HISTORY_ENTRIES,bytes:editorQualifiedProfile?compactHistoryBytes:[...undoStack,...redoStack].reduce((n,e)=>n+e.bytes,0),byteLimit:HISTORY_BYTES});},
  undo(){return replay('undo');},
  redo(){return replay('redo');},
  generate({preset,seed,name,mode='city'}){
   const ex=new Set(),worldNamespace=fresh(ex),allocationNamespace=fresh(ex),docNamespace=fresh(ex);
   const r=nwGenerateTown({preset,seed,name,worldNamespace,allocationNamespace,mode});
   const time=now(),document={format:'mappo-project',formatVersion:1,documentId:'d:'+docNamespace,appVersion:'0.4.0-dev',createdAt:time,savedAt:time,project:r.project};
   return stage(document,ex);
  },
  checkArchive(bytes){decodeForOpen(bytes);},
  matchesProject(prior){
   if(!accepted)return false;
   const current=accepted.document.project;
   return current===prior||sameBytes(projectBytes(current),projectBytes(prior),nwCreateStructureMeter());
  },
  open(bytes){
   const {document,evidence}=decodeForOpen(bytes);
   return stage(document,[],true,evidence.addedDomains);
  },
  previewScatterConversion(request){
   pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{nwScatterValidateRequest(request,true,m);if(!accepted||accepted.revision!==request.expectedRevision||!accepted.document.scatter)throw new NwDiagnosticError('STALE_REVIEW','Scatter revision changed');const base=accepted,definition=base.document.project.world.entities.find(e=>{m.spend();return e.id===request.definitionId;});if(definition?.kind!=='assetDefinition'||definition.payload.assetKind!=='decorative-building')throw new NwDiagnosticError('INVALID_INPUT','Choose an existing decorative stamp');const derived=nwEvaluateScatter(base.document.scatter,base.document.project,m,base.document.palette??null),instance=derived.instances.find(i=>i.id===request.instanceId&&i.sourceKey===request.sourceKey);if(!instance)throw new NwDiagnosticError('INVALID_INPUT','Scatter instance absent or suppressed');const after=nwPaletteParseText(JSON.stringify(base.document.scatter),m),source=after.sources.find(s=>s.key===request.sourceKey);source.suppressed.push(instance.id);nwValidateScatterState(after,base.document.project,m,base.document.palette??null);const intent={operation:'asset-instantiate',definitionId:request.definitionId,x:instance.x,y:instance.y,angleDegrees:instance.rotationDegrees,scale:instance.scale},conversion=nwHostFreeze({request:{...request},after,instance,debt:m.snapshot().spent});success=true;return prepare(intent,'land',false,false,conversion);
   }finally{if(!success)lastReviewWork=Object.freeze({success:false,limit:REVIEW_WORK,...m.snapshot()});}
  },
  previewArtworkMatching(request){
   pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{
    if(!request||![Object.prototype,null].includes(Object.getPrototypeOf(request))||Reflect.ownKeys(request).length!==2||!['text','expectedRevision'].every(k=>{const d=Object.getOwnPropertyDescriptor(request,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof request.text!=='string'||!Number.isSafeInteger(request.expectedRevision)||Object.is(request.expectedRevision,-0)||request.expectedRevision<0)throw new NwDiagnosticError('INVALID_INPUT','Matching request fields');
    if(!accepted||accepted.revision!==request.expectedRevision)throw new NwDiagnosticError('STALE_REVIEW','Matching revision changed');const base=accepted,checked=nwValidateMatching(nwPaletteParseText(request.text,m),base.document.project,m,base.document.artwork??null,base.document.palette??null,base.document.scatter??null,base.document.canvas??null),state=checked.summary.empty?undefined:checked.state,bytes=nwEncodeCityPaletteValue(state??null,m),beforeBytes=nwEncodeCityPaletteValue(base.document.matching??null,m);if(sameBytes(bytes,beforeBytes,m))throw new NwDiagnosticError('INVALID_INPUT','No catalogue change');const {matching,...rest}=base.document,candidate=nwHostWaterDocument({...rest,...(state?{matching:state}:{})},base.document.project,m),delta=nwEncodeCityPaletteValue({...candidate,project:null},m).length-nwEncodeCityPaletteValue({...base.document,project:null},m).length;
    if(base.document.presetUpdates||base.document.artworkUpdates)checked.summary=nwPresetCombinedSummary({...base.document,matching:state},m,checked.summary);const review=nwHostFreeze({intent:{operation:'artwork-matching-edit'},effects:[],matchingState:state??null,matchingImpact:{...nwMatchingImpact(base.document.matching,state,base.document.project,base.document.artwork,m),summary:checked.summary,canonicalBytes:bytes.length,historyBytes:beforeBytes.length+bytes.length,archiveDeltaBytes:delta},baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,matchingEdit:true,text:request.text,bytes,beforeBytes};success=true;return review;
   }finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}
  },
  previewArtworkCatalogue(request){
   pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{
    if(!request||![Object.prototype,null].includes(Object.getPrototypeOf(request))||Reflect.ownKeys(request).length!==2||!['text','expectedRevision'].every(k=>{const d=Object.getOwnPropertyDescriptor(request,k);return d?.enumerable&&Object.hasOwn(d,'value');})||typeof request.text!=='string'||!Number.isSafeInteger(request.expectedRevision)||Object.is(request.expectedRevision,-0)||request.expectedRevision<0)throw new NwDiagnosticError('INVALID_INPUT','Catalogue request fields');
    if(!accepted||accepted.revision!==request.expectedRevision)throw new NwDiagnosticError('STALE_REVIEW','Catalogue revision changed');const base=accepted,checked=nwValidateArtwork(nwPaletteParseText(request.text,m),base.document.project,m,base.document.palette??null,base.document.scatter??null,base.document.canvas??null),state=checked.summary.empty?undefined:checked.state,bytes=nwEncodeCityPaletteValue(state??null,m),beforeBytes=nwEncodeCityPaletteValue(base.document.artwork??null,m);if(sameBytes(bytes,beforeBytes,m))throw new NwDiagnosticError('INVALID_INPUT','No catalogue change');const nextTracking=nwPinArtworkChanges(base.document.artworkUpdates,base.document.artwork,state,m),trackingBytes=nextTracking?nwEncodeCityPaletteValue(nextTracking,m):null,beforeTrackingBytes=nextTracking?nwEncodeCityPaletteValue(base.document.artworkUpdates,m):null,{artwork,artworkUpdates,...rest}=base.document,candidate=nwHostWaterDocument({...rest,...(nextTracking?{artworkUpdates:nextTracking}:{}),...(state?{artwork:state}:{})},base.document.project,m),delta=nwEncodeCityPaletteValue({...candidate,project:null},m).length-nwEncodeCityPaletteValue({...base.document,project:null},m).length;
    const matchingImpact=base.document.matching?{...nwMatchingImpact(base.document.matching,base.document.matching,base.document.project,state,m,base.document.project,base.document.artwork),summary:nwValidateMatching(base.document.matching,base.document.project,m,state??null,base.document.palette??null,base.document.scatter??null,base.document.canvas??null).summary}:null;
    if(base.document.presetUpdates||base.document.artworkUpdates){checked.summary=nwPresetCombinedSummary(candidate,m,matchingImpact?.summary??checked.summary);if(matchingImpact)matchingImpact.summary=checked.summary;}
    const review=nwHostFreeze({...(matchingImpact?{matchingImpact}:{}),...(nextTracking?{artworkUpdateImpact:{action:'local-edit',pinned:nextTracking.installation.entries.filter(r=>r.pinned).length,tombstones:nextTracking.installation.entries.filter(r=>r.entryKey===null).length,historyBytes:beforeBytes.length+bytes.length+beforeTrackingBytes.length+trackingBytes.length}}:{}),intent:{operation:'artwork-catalogue-edit'},effects:[],artworkState:state??null,artworkImpact:{changedScopes:nwArtworkChanges(base.document.artwork,state,m),summary:checked.summary,canonicalBytes:bytes.length,archiveDeltaBytes:delta},baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,artworkEdit:true,text:request.text,bytes,beforeBytes,trackingBytes,beforeTrackingBytes};success=true;return review;
   }finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}
  },
  previewCanvasPresetUpdate(request){return previewPreset(request);},
  previewCanvasPresetTracking(request){return previewPreset(request);},
  previewCanvasAppearance(request){
   pending=null;const m=editMeter(REVIEW_WORK);let success=false;try{if(!request||Reflect.ownKeys(request).length!==2||typeof request.text!=='string'||!Number.isSafeInteger(request.expectedRevision)||Object.is(request.expectedRevision,-0)||request.expectedRevision<0)throw new NwDiagnosticError('INVALID_INPUT','Appearance request fields');if(!accepted||accepted.revision!==request.expectedRevision)throw new NwDiagnosticError('STALE_REVIEW','Appearance revision changed');const base=accepted,checked=nwValidateCanvas(nwPaletteParseText(request.text,m),base.document.project,m,base.document.palette??null,base.document.scatter??null),state=checked.summary.empty?undefined:checked.state,bytes=nwEncodeCityPaletteValue(state??null,m),beforeBytes=nwEncodeCityPaletteValue(base.document.canvas??null,m);if(sameBytes(bytes,beforeBytes,m))throw new NwDiagnosticError('INVALID_INPUT','No appearance change');if(base.document.matching)nwValidateMatching(base.document.matching,base.document.project,m,base.document.artwork??null,base.document.palette??null,base.document.scatter??null,state??null);else if(base.document.artwork)nwValidateArtwork(base.document.artwork,base.document.project,m,base.document.palette??null,base.document.scatter??null,state??null);const nextPreset=nwPinPresetChanges(base.document.presetUpdates,base.document.canvas,state,m),presetBytes=nextPreset?nwEncodeCityPaletteValue(nextPreset,m):null,beforePresetBytes=nextPreset?nwEncodeCityPaletteValue(base.document.presetUpdates,m):null;if(nextPreset)nwPresetCombinedSummary({...base.document,canvas:state,presetUpdates:nextPreset},m);const review=nwHostFreeze({...(nextPreset?{presetImpact:{action:'local-edit',pinned:nextPreset.installation.fields.filter(r=>r.pinned).length,canonicalBytes:presetBytes.length}}:{}),intent:{operation:'canvas-appearance-edit'},effects:[],canvasState:state??null,appearance:{operation:state?'edit':'clear',changedScopes:nwCanvasChanges(base.document.canvas,state),canonicalBytes:bytes.length,archiveDeltaBytes:nwCanvasArchiveDelta(base.document,state,m,nextPreset)},baseRevision:base.revision,plan:base.plan,work:m.snapshot().spent});pending={base,review,canvasEdit:true,text:request.text,bytes,beforeBytes,presetBytes,beforePresetBytes};success=true;return review;}finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}
  },
  previewScatter(request){
   pending=null;const m=editMeter(REVIEW_WORK);nwScatterValidateRequest(request,false,m);const {text,expectedRevision}=request;if(!accepted||accepted.revision!==expectedRevision)throw new NwDiagnosticError('STALE_REVIEW','Scatter revision changed');const base=accepted;let success=false;try{
    const state=scatterEditState(text,base.document,m),derived=nwEvaluateScatter(state,base.document.project,m,base.document.palette??null),beforeBytes=nwEncodeCityPaletteValue(base.document.scatter??null,m),bytes=nwEncodeCityPaletteValue(state.sources.length?state:null,m);if(sameBytes(beforeBytes,bytes,m))throw new NwDiagnosticError('INVALID_INPUT','No visual detail change');
    for(const old of base.document.scatter?.sources??[]){const next=state.sources.find(s=>s.key===old.key);if(next&&(old.seed!==next.seed||old.cellMetres!==next.cellMetres)&&old.suppressed.length)throw new NwDiagnosticError('CONSENT_REQUIRED','Remove or reset suppression in a separate reviewed edit before reseeding');}
    const portable=nwHostWaterDocument(state.sources.length?{...base.document,scatter:state}:Object.fromEntries(Object.entries(base.document).filter(([k])=>k!=='scatter')),base.document.project,m),shell=d=>({formatVersion:d.formatVersion,requiredDomains:d.requiredDomains??[],...(d.scatter?{scatter:d.scatter}:{})}),archiveDeltaBytes=nwEncodeCityPaletteValue(shell(portable),m).length-nwEncodeCityPaletteValue(shell(base.document),m).length;
    const jointSummary=nwScatterPresetSummary(portable,m);
    const review=nwHostFreeze({intent:{operation:'scatter-edit'},effects:[],scatterState:state,scatter:{operation:'edit',...derived.summary,jointSummary,sourceBytes:bytes.length,historyBytes:beforeBytes.length+bytes.length,archiveDeltaBytes},plan:base.plan,baseRevision:base.revision,work:m.snapshot().spent});pending={base,review,scatterEdit:true,text,bytes};success=true;return review;
   }finally{lastReviewWork=Object.freeze({success,limit:REVIEW_WORK,...m.snapshot()});lastApplyWork=null;}
  },
  applyScatter(review,approvedIds){return applyScatterReview(review,approvedIds);},
  previewPalette(text,base){
   if(!accepted||base!==accepted||pending)throw new NwDiagnosticError('STALE_REVIEW','City or review changed');
   const m=editMeter(REVIEW_WORK),palette=text===null?undefined:nwPaletteParseText(text,m);
   // This base is privately admitted and immutable. Review budgets just the
   // style delta. Apply checks the complete portable envelope independently.
   if(palette!==undefined)nwValidateCityPalette(palette,base.document.project,m);
   const bytes=nwEncodeCityPaletteValue(palette??null,m);
   const beforeBytes=nwEncodeCityPaletteValue(base.document.palette??null,m);
   if(sameBytes(beforeBytes,bytes,m))throw new NwDiagnosticError('INVALID_INPUT','No city style change');
   const canvas=base.document.canvas?nwValidateCanvas(nwCanvasSyncOrder(base.document.canvas,palette),base.document.project,m,palette??null,base.document.scatter??null).state:undefined;if(base.document.matching)nwValidateMatching(base.document.matching,base.document.project,m,base.document.artwork??null,palette??null,base.document.scatter??null,canvas??null);else if(base.document.artwork)nwValidateArtwork(base.document.artwork,base.document.project,m,palette??null,base.document.scatter??null,canvas??null);const review=Object.freeze({intent:Object.freeze({operation:'city-palette'}),effects:Object.freeze([]),palette:nwHostFreeze(palette),...(canvas?{canvasState:canvas,appearanceImpact:{changedScopes:nwCanvasChanges(base.document.canvas,canvas)}}:{}),plan:base.plan});
   pending={base,review,text,bytes,beforeBytes,paletteEdit:true};return review;
  },
  applyPalette(review){
   const p=pending;pending=null;
   if(!p?.paletteEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Stale city style review');
   const m=editMeter(APPLY_WORK),document=paletteCandidate(p.base,p.text,m);
   if(!sameBytes(nwEncodeCityPaletteValue(document.palette??null,m),p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed city style differs');
   const canvasBytes=p.base.document.canvas?nwEncodeCityPaletteValue(p.base.document.canvas,m).length+nwEncodeCityPaletteValue(document.canvas,m).length:0;const entry={paletteEdit:true,before:p.base.document.palette,after:document.palette,...(p.base.document.canvas?{canvasBeforeAfter:true,beforeCanvas:p.base.document.canvas,afterCanvas:document.canvas}:{}),session:p.base.session,bytes:p.beforeBytes.length+p.bytes.length+canvasBytes};
   const {history,total}=appendHistory(entry,m);
   const next=Object.freeze({...p.base,document,revision:revision+1});
   undoStack=history;redoStack=[];revision++;accepted=next;compactHistoryBytes=total;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;
   return next;
  },
  previewReplication(request){return prepare(request,'replication');},
  previewFormation(request){return prepare(request,'formation');},
  previewVertex(request){return prepare(request,'vertex');},
  previewFrontage(request){return prepare(request,'frontage');},
  previewScale(request){return prepare(request,'scale');},
  previewRotation(request,allowClearance=false){return prepare(request,'rotation',allowClearance);},
  previewMove(request){return prepare(request,'move');},
  authorityAudit(id){if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');return nwAuthorityAudit(accepted.document.project,id,accepted.revision,nwCreateStructureMeter());},
  administrativeImpact(request){if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');const m=nwCreateStructureMeter(2000000),report=nwAdministrativeImpact(accepted.document.project,request,m);return {revision:accepted.revision,...report,work:{limit:2000000,...m.snapshot()},authorization:false};},
  normalizeLawIntent(request){
   const op=Object.getOwnPropertyDescriptor(request??{},'operation')?.value;
   if(op==='policy')return nwNormalizePolicy(request);
   const intent=nwNormalizeLandIntent(request);if(!intent.preserveAuthority&&!intent.policyLineage)throw new NwDiagnosticError('INVALID_INPUT','Explicit authority preservation or lineage required');return intent;
  },
  previewLand(request){return prepare(request,'land');},
  previewRoad(request){return prepare(request,'road');},
  previewClearance(request){return prepare(request,'clearance');},
  previewAccess(request){return prepare(request,'access');},
  previewAccessService(request){return prepare(request,'service');},
  previewPolicy(request){return prepare(request,'policy');},
  previewCoordinated(request){return prepare(request,'coordinated');},
  previewGroup(request,allowClearance=false,directOnly=false){return prepare(request,'group',allowClearance,directOnly);},
  eligibility(query){if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');const m=nwCreateStructureMeter(2000000);return nwCreateAuthority(accepted.document.project.world,m).resolve({targetId:query.targetId,actor:query.actor,action:query.action});},
  isReviewCurrent(review){return !!pending&&pending.review===review&&pending.base===accepted;},
  cancelMove(){pending=null;resetIndex();},
  applyMove(review,approvedIds){
   if(pending?.themeEdit)return applyThemeReview(review,approvedIds);
   if(pending?.artworkUpdateEdit)return applyArtworkUpdateReview(review,approvedIds);
   if(pending?.presetEdit)return applyPresetReview(review,approvedIds);
   if(pending?.matchingEdit)return applyMatchingReview(review,approvedIds);
   if(pending?.artworkEdit)return applyArtworkReview(review,approvedIds);
   if(pending?.canvasEdit)return applyCanvasReview(review,approvedIds);
   if(pending?.scatterEdit)return applyScatterReview(review,approvedIds);
   const p=pending;pending=null;lastApplyWork=null;lastIndexApply=null;lastSealApply=null;
   if(!p||p.paletteEdit||p.review!==review||p.base!==accepted)throw new NwDiagnosticError('STALE_REVIEW','Stale or absent move review');
   const expected=review.effects.map(e=>e.id);
   if(!Array.isArray(approvedIds)||approvedIds.length!==expected.length||approvedIds.some((id,i)=>id!==expected[i]))throw new NwDiagnosticError('CONSENT_REQUIRED','Exact affected-record consent required');
   const m=editMeter(APPLY_WORK);const retirementScopedApply=p.clearance&&["retire","group-retire"].includes(review.intent.operation);const transformScopedApply=!!(retirementScopedApply||p.group||p.rotation||p.scale||p.vertex||p.road||p.land||p.infrastructureMove);const closeOwned=p.movementProof?nwBeginInfrastructureStructure(m):retirementScopedApply||p.road||p.land||p.scale||p.rotation||p.infrastructureMove?nwBeginInfrastructureStructure(m):transformScopedApply?nwBeginOwnedStructure(m):p.movementProof||p.copyProof||p.road&&review.intent.operation==="road-split"?nwBeginOwnedStructure(m):()=>{};let success=false;
   const applyScribe=researchJurisdictionScribe&&(transformScopedApply||p.movementProof||editorQualifiedProfile&&(p.copyProof||p.road&&review.intent.operation==='road-split'))&&jurisdiction?.base===p.base?jurisdiction.scribe:null;
   // A bounded immutable writer cache may follow this entry through replay.
   // It grants no validation authority and is counted in history capacity.
   const applyLawStats={captured:0,reused:0,fallbacks:0,immutableWork:0};
   const reuseApplyLaw=researchApplyProofReuse&&(transformScopedApply||p.movementProof||editorQualifiedProfile&&(p.copyProof||p.road&&review.intent.operation==='road-split'))&&!!applyScribe;
   const compactCopy=editorQualifiedProfile&&p.replication&&review.intent.mode==='copy';
   const historyScribe=researchHistoryScribe?(editorQualifiedProfile?([...undoStack,...redoStack].find(e=>e.scribe)?.scribe??applyScribe):applyScribe):null;
   const historyCacheBytes=historyScribe?.retainedBytes??0;
   // All qualified edits store the same exact canonical bytes with private,
   // lossless chunk sharing. No law or verification receipt is reused.
   const packedHistory=editorQualifiedProfile;
   const scribeApplyStats={calls:0,reused:0,bytes:0};
   const canonicalApply=(project,paletteBounds=false)=>{const run=()=>applyProof(()=>nwCanonicalWorldBytes(project,m,paletteBounds));return applyScribe?nwWithResearchCanonicalScribe(m,applyScribe,scribeApplyStats,run):run();};
   const eligible=optimizedApply&&p.indexEligible&&(transformScopedApply||p.gridSeal||p.localityEligible||researchReplicationIndex&&p.replication||nwHostProofEligible({...p,intent:review.intent}));
   // Apply never borrows Review state, facts, index or approval. Each phase
   // gets a fresh context using the original Apply meter, then discards it.
   const applyStats=optimizedApply?{scopes:0,calls:0,completed:0,filtered:0,rebuilt:0,reused:0}:null;
   if(p.localityEligible)Object.assign(applyStats,{localCalls:0,localPairs:0,localUnchanged:0,localFallbacks:0});
   const highwayProof=researchHighwayProofGrid&&p.road&&review.intent.operation==='road-split';
   function applyProof(run){
    const withGrid=()=>transformScopedApply||highwayProof||p.movementProof||p.copyProof?nwWithResearchRelationshipGrid(m,run):run();const checked=()=>transformScopedApply||p.movementProof||p.copyProof?nwWithResearchRouteBounds(m,withGrid):withGrid();
    if(!eligible)return checked();
    const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token,{localBase:p.localityEligible?p.base.document.project:null});
    applyStats.scopes++;
    try{return checked();}
    finally{
     scope.close();nwResetGeometryIndexContext(token);
     const stats=scope.stats();applyStats.calls+=stats.calls;applyStats.completed+=stats.completed;applyStats.filtered+=stats.obstructionFiltered;applyStats.rebuilt+=stats.rebuilt;applyStats.reused+=stats.reused;
     if(p.localityEligible)for(const key of ['localCalls','localPairs','localUnchanged','localFallbacks'])applyStats[key]+=stats[key];
    }
   }
   try{
   // Reconstruct from the immutable accepted base, not from caller geometry.
   const project=p.base.document.project;
   // Fresh per Apply: never borrow Review facts or validation receipts.
   // Registration and all lookups spend the original Apply allowance.
   if(compactCopy||p.movementProof||transformScopedApply){const applyFacts=nwCreateFactCache();nwAttachFacts(m,applyFacts);applyFacts.registerWorld(project,m);}
   const construct=()=>nwLedgerMeasure(m,'apply-reconstruction',()=>applyProof(()=>nwRequireIndependentVerification(()=>p.service?nwBuildAccessService(project,review.intent,p.reservation,m):p.vertex?nwBuildReviewedVertexEdit(project,review.intent,p.reservation,m):p.frontage?nwBuildReviewedFrontage(project,review.intent,p.reservation,m):p.scale?nwBuildReviewedScale(project,review.intent,p.reservation,m):p.rotation?nwBuildReviewedRotation(project,review.intent,p.reservation,m,p.allowGroupClearance):p.group?nwBuildReviewedGroup(project,review.intent,p.reservation,m,p.allowGroupClearance):p.formation?nwBuildReviewedFormation(project,review.intent,p.reservation,m):p.replication?nwBuildReviewedReplication(project,review.intent,p.reservation,m,researchAccessRadius,editorQualifiedProfile?'grid':null):p.road?nwBuildRoadEdit(project,review.intent,p.reservation,m):p.construction?nwBuildFunctionalConstruction(project,review.intent,p.reservation,m):p.land?nwBuildLand(project,review.intent,p.reservation,m):p.clearance?nwBuildClearance(project,review.intent,p.reservation,m):p.access?nwBuildAccess(project,review.intent,p.reservation,m):p.policy?nwBuildPolicy(project,review.intent,m):p.coordinated?nwBuildCoordinated(project,review.intent,p.reservation,m):nwBuildTranslation(project,review.intent,m))));
   const complete=next=>{
   const verifyApply=()=>nwLedgerMeasure(m,'apply-proof',()=>applyProof(()=>nwRequireIndependentVerification(()=>{
   nwVerifyConnectivityReview(project,next.project,review.intent,next.accessLossIds??[],next.effects,review.connectivity,m);
   if(p.service)nwVerifyAccessServiceDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.vertex)nwVerifyVertexEditDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.frontage)nwVerifyFrontageDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.scale)nwVerifyReviewedScaleDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.rotation)nwVerifyReviewedRotationDelta(project,next.project,review.intent,p.reservation,next.effects,m,p.allowGroupClearance);
   else if(p.group)nwVerifyGroupDelta(project,next.project,review.intent,p.reservation,next.effects,m,p.allowGroupClearance);
   else if(p.formation)nwVerifyFormationDelta(project,next.project,review.intent,p.reservation,next.effects,next.formationTrace,m);
   else if(p.replication)nwVerifyReplicationDelta(project,next.project,review.intent,p.reservation,next.effects,m,researchAccessRadius,editorQualifiedProfile?'grid':null);
   else if(p.road)nwVerifyRoadEditDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.construction)nwVerifyFunctionalConstruction(project,next.project,review.intent,p.reservation,next.effects,m);
    else if(p.land)nwVerifyLandDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.clearance)nwVerifyClearanceDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.access)nwVerifyAccessDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else if(p.policy)nwVerifyPolicyDelta(project,next.project,review.intent,next.effects,m);
   else if(p.coordinated)nwVerifyCoordinatedDelta(project,next.project,review.intent,p.reservation,next.effects,m);
   else nwVerifyTranslationDelta(project,next.project,review.intent,next.effects,m);
   nwAssertMonotoneAllocation(project.world.allocation,next.project.world.allocation,m);
   })));
   const encodeApply=()=>nwRequireIndependentVerification(()=>canonicalApply(next.project,!!(p.base.document.palette||p.base.document.canvas||p.base.document.artwork||p.base.document.matching||p.base.document.scatter)));
   const sealEligible=(!highwayProof||p.gridSeal)&&eligible&&next.project.world.entities.length>=64&&(p.gridSeal||sealMode&&(p.road||p.group||p.coordinated&&p.reservation.strategy==='access')||researchThousand&&p.replication&&review.intent.mode==='copy');
   const sealed=sealEligible?nwWithCanonicalSeal(nwHostFreeze(next.project,nwOwnedStructureKnown(next.project,m)?next.project:null),m,verifyApply,encodeApply,{researchGrid:p.gridSeal}):{proof:verifyApply(),encoded:encodeApply(),used:false};
   if(researchThousand)lastSealApply=sealed.used;
   const bytes=sealed.encoded;
   if(!sameBytes(bytes,p.bytes,m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed geometry differs from independently verified result');
   if(JSON.stringify(next.effects)!==JSON.stringify(review.effects))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed effects differ');
    if(JSON.stringify(next.policyTransfers??[])!==JSON.stringify(review.policyTransfers??[]))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Reviewed policy transfers differ');
   const beforeBytes=nwRequireIndependentVerification(()=>canonicalApply(p.base.document.project));
   // Packed history retains owned chunks, not these contiguous buffers.
   // Its codec meters each hash scan, exact comparison and owned byte copy.
   // The raw representation keeps its original full-buffer retention charge.
   m.spend(packedHistory?1:Math.ceil((bytes.length+beforeBytes.length)/64));
   if(!packedHistory&&beforeBytes.length+bytes.length+historyCacheBytes>HISTORY_BYTES)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','History capacity exceeded');
   let scatterBase=p.base.document;if(p.scatterConversion){const q=p.scatterConversion.request,derived=nwEvaluateScatter(p.base.document.scatter,p.base.document.project,m,p.base.document.palette??null),instance=derived.instances.find(i=>i.id===q.instanceId&&i.sourceKey===q.sourceKey);if(!instance||JSON.stringify(instance)!==JSON.stringify(p.scatterConversion.instance))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Converted instance changed');const after=nwPaletteParseText(JSON.stringify(p.base.document.scatter),m);after.sources.find(s=>s.key===q.sourceKey).suppressed.push(q.instanceId);if(!sameBytes(nwEncodeCityPaletteValue(after,m),nwEncodeCityPaletteValue(p.scatterConversion.after,m),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Converted suppression changed');scatterBase={...p.base.document,scatter:nwHostFreeze(after)};}
   if(p.base.document.canvas){const checked=nwValidateCanvas(nwCanvasAfterPhysical(p.base.document.canvas,p.base.document.project,next.project,review.intent,next.effects,m,p.reservation?.reservation?.addresses??p.reservation?.addresses??[]),next.project,m,scatterBase.palette??null,scatterBase.scatter??null);if(!sameBytes(nwEncodeCityPaletteValue(checked.state,m),nwEncodeCityPaletteValue(review.canvasState,m),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical appearance result differs');const {canvas,...rest}=scatterBase;scatterBase={...rest,...(!checked.summary.empty?{canvas:checked.state}:{})};}
   if(p.base.document.artwork){const checked=nwValidateArtwork(nwArtworkAfterPhysical(p.base.document.artwork,p.base.document.project,next.project,review.intent,next.effects,m,p.reservation?.reservation?.addresses??p.reservation?.addresses??[]),next.project,m,scatterBase.palette??null,scatterBase.scatter??null,scatterBase.canvas??null),target=checked.summary.empty?null:checked.state;if(!sameBytes(nwEncodeCityPaletteValue(target,m),nwEncodeCityPaletteValue(review.artworkState,m),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical catalogue result differs');const {artwork,...rest}=scatterBase;scatterBase={...rest,...(target?{artwork:target}:{})};}
   // Canonical comparison here; full matching/reference/fit admission occurs
   // once below in this Apply's independent complete-envelope gate.
   if(p.base.document.matching){const state=nwCanonicalMatching(nwMatchingAfterPhysical(p.base.document.matching,p.base.document.project,next.project,review.intent,next.effects,m,p.reservation?.reservation?.addresses??p.reservation?.addresses??[]),m),target=nwMatchingEmpty(state)?null:state;if(!sameBytes(nwEncodeCityPaletteValue(target,m),nwEncodeCityPaletteValue(review.matchingState,m),m))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Physical matching result differs');const {matching,...rest}=scatterBase;scatterBase={...rest,...(target?{matching:target}:{})};}
   const document=nwHostFreeze(nwHostWaterDocument(scatterBase,next.project,m),nwOwnedStructureKnown(next.project,m)||sealEligible?next.project:null),plan=nwRequireIndependentVerification(()=>nwHostFreeze(nwRenderPlan(document.project,m)));
   // Physical bytes were independently validated in this Apply; validate all visual state and exact combined bounds freshly on the same meter.
   if(document.palette||document.canvas||document.artwork||document.matching||document.scatter)nwCheckCombinedPaletteArchive(document,bytes,m);

   const staged=Object.freeze({document,plan,session:p.base.session,revision:revision+1});
   // Private immutable snapshots and exact bytes; discard redo only after
   // successful new commit. Evict oldest undo entries at explicit limits.
   const packed=packedHistory&&!p.scatterConversion?accelerationClock('history-packing',m,()=>nwPackFluentHistoryBytes(beforeBytes,bytes,[...undoStack,...redoStack].filter(e=>e.packed).map(e=>e.packed),m)):null;
   const canvasBytes=p.base.document.canvas?nwEncodeCityPaletteValue(p.base.document.canvas,m).length+nwEncodeCityPaletteValue(document.canvas??null,m).length:0;
   const matchingBytes=p.base.document.matching?nwEncodeCityPaletteValue(p.base.document.matching,m).length+nwEncodeCityPaletteValue(document.matching??null,m).length:0;
   const artworkBytes=p.base.document.artwork?nwEncodeCityPaletteValue(p.base.document.artwork,m).length+nwEncodeCityPaletteValue(document.artwork??null,m).length:0;
   const entry=p.scatterConversion?scatterHistoryEntry(p.base.document,document,m):Object.freeze({before:p.base.document.project,after:document.project,...(packed?{packed}:{beforeBytes,afterBytes:bytes,bytes:beforeBytes.length+bytes.length+historyCacheBytes+canvasBytes+artworkBytes+matchingBytes}),session:p.base.session,effects:review.effects,...(p.base.document.matching?{matchingBeforeAfter:true,beforeMatching:p.base.document.matching,afterMatching:document.matching,matchingBytes}:{}),...(p.base.document.artwork?{artworkBeforeAfter:true,beforeArtwork:p.base.document.artwork,afterArtwork:document.artwork,artworkBytes}:{}),...(p.base.document.canvas?{canvasBeforeAfter:true,beforeCanvas:p.base.document.canvas,afterCanvas:document.canvas,canvasBytes}:{}),...(historyScribe?{scribe:historyScribe}:{})});
   const {history,total}=appendHistory(entry,m);
   if(accepted!==p.base)throw new NwDiagnosticError('STALE_REVIEW','Stale accepted world');
   if(facts){const before=m.snapshot().spent;facts.registerWorld(document.project,m);maintenanceWork+=m.snapshot().spent-before;}
   undoStack=history;redoStack=[];revision++;accepted=staged;compactHistoryBytes=total;jurisdiction=null;lastPreparationBase=null;preparationBudget=null;success=true;return accepted;
   };
   return reuseApplyLaw?nwWithResearchApplyLaw(m,construct,complete,applyLawStats):complete(construct());
   }finally{closeOwned();lastIndexApply=applyStats?Object.freeze({...applyStats}):null;if(!success)resetIndex();lastApplyWork=Object.freeze({success,limit:APPLY_WORK,...m.snapshot(),...(applyScribe?{scribe:Object.freeze({...scribeApplyStats})}:{}),...(reuseApplyLaw?{proofReuse:Object.freeze({...applyLawStats})}:{})});}
  },
  save(workspace){
   if(!accepted)throw new NwDiagnosticError('INVALID_INPUT','No accepted world');
   const document={...accepted.document,savedAt:now()};
   if(workspace!==undefined)document.workspace=workspace;
   const m=nwCreateStructureMeter(),scribe=editorQualifiedProfile?(jurisdiction?.base===accepted?jurisdiction.scribe:null)??[...undoStack,...redoStack].find(e=>e.scribe)?.scribe:null;
   // Reuse bytes only after the unchanged fresh archive envelope/law gate.
   return admissionProof(m,()=>scribe?nwWithResearchCanonicalScribe(m,scribe,{calls:0,reused:0,bytes:0},()=>nwEncodeNativeDocument(document,m)):nwEncodeNativeDocument(document,m));
  }
 });
}

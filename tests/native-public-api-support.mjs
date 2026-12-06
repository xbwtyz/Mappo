// Shared test-only fixtures/imports extracted without changing their implementations.
import { NwDiagnosticError, nwGetDiagnostic } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import {nwDc5Fixture} from '../scripts/development/native-browser-helpers.mjs';
import assert from 'node:assert/strict';
import { nwCreatePublicApi } from '../src/native/public-api.js';
import { nwVerifyGroupMovementDelta } from '../src/native/world-group-delta.js';
import { nwCreatePreviewHost,nwCreateEditorHost } from '../src/native/preview-host.js';
function fixture(factMode='warm'){
 let n=0;const host=nwCreatePreviewHost({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 host.generate({preset:'small',seed:42,name:'Open Kingdom'});
 let review=null;
 const integration=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{if(['vertex-move','vertex-insert','vertex-delete','edge-move','vertex-frontage','path-point-move','path-point-insert','path-point-delete','building-ring-add'].includes(q.operation)){review=host.previewVertex(q);}else if(q.operation==='replicate'){review=host.previewReplication(q);}else if(q.operation==='formation'){review=host.previewFormation(q);}else if(['access-disconnect','access-reconnect','access-regenerate'].includes(q.operation)){review=host.previewAccessService(q);}else if(q.operation==='frontage'){review=host.previewFrontage(q);}else if(q.operation==='scale'){review=host.previewScale(q);}else if(q.operation==='rotate'){const {allowClearance,...intent}=q;review=host.previewRotation(intent,allowClearance);}else if(q.operation==='group-translate'){const {allowClearance,directOnly,...intent}=q;review=host.previewGroup(intent,allowClearance,directOnly);}else if(['create','reshape','split','building-create','land-merge','land-shared-edge','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign'].includes(q.operation)){review=host.previewLand(q);}else if(['retire','group-retire'].includes(q.operation)){review=host.previewClearance(q);}else if(q.operation==='policy'){review=host.previewPolicy(q);}else if(['translate-direct','translate-access','translate-adaptive'].includes(q.operation)){const {operation,...d}=q;review=operation==='translate-direct'?host.previewMove(d):operation==='translate-access'?host.previewAccess(d):host.previewClearance({...d,operation:'adaptive-move'});}else review=q.operation?host.previewRoad(q):host.previewCoordinated(q);return review;},
  isReviewCurrent:r=>host.isReviewCurrent(r),
  requestApply:(r,ids)=>{const result=host.applyMove(r,ids);integration.publish('apply');return result;},
  requestCancel:r=>{assert(host.isReviewCurrent(r));host.cancelMove();},
  requestHistory:direction=>{const result=host[direction]();integration.publish(direction);return result;},
  getHistory:()=>host.history(),getWork:()=>host.attemptWork(),requestSave:workspace=>host.save(workspace),requestOpen:bytes=>{const result=host.open(bytes);integration.publish('open');return result;},requestGenerate:spec=>{const result=host.generate(spec);integration.publish('generate');return result;}
 });
 return {host,...integration,review:()=>review};
}




const apiGroup=(api,dx=1,dy=0)=>({operation:'group-translate',targetIds:api.world.getEntities('parcel').slice(0,2).map(e=>e.id),dx,dy});
const apiApprove=r=>r.effects.map(e=>e.id);








function indexed(api,q){return api.edit.preview(q,api.edit.vertexReference());}




import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwValidateRelationships,nwValidateExclusiveAccessRoute,nwWithResearchRouteBounds,nwWithResearchRelationshipGrid} from '../src/native/world-relationships.js';
import {nwRepairReshapedRoadDependents,nwAccessFrontageProvider} from '../src/native/world-access.js';
import {nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta} from '../src/native/world-road-edit.js';
import {nwBuildPathPointEdit,nwVerifyPathPointDelta} from '../src/native/world-path-vertices.js';


import {nwFinishAccepted,nwFailureKind} from '../src/native/preview-failure.js';


import {nwCreateDiagnosticJournal,nwCreateRecoverySlot,NW_CHECKPOINT_KEY,NW_CHECKPOINT_ALTERNATE_KEY,NW_CHECKPOINT_LIMIT,NW_JOURNAL_LIMITS} from '../src/native/preview-intelligence.js';


import {readFile} from 'node:fs/promises';
import {nwRequireIndependentVerification} from '../src/native/world-diagnostic.js';
// RS-C: instrument a private test-only copy of the real host source. The
// production module, standalone bundle and API contain no injection hook.
async function calamityHostFactory(editor=false){
 const url=new URL('../src/native/preview-host.js',import.meta.url);
 let source=await readFile(url,'utf8');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 function inject(anchor,replacement){assert.equal(source.split(anchor).length,2,'fault anchor changed: '+anchor);source=source.replace(anchor,replacement);}
 inject("researchAdmissionGrid=false}={})","researchAdmissionGrid=false,calamity=()=>{},historyTamper=(kind,project)=>project,applyTamper=next=>next}={})");
 inject('const reservation=construction?chosen.plan:service||vertex||frontage','calamity("review-after-choice",m);\n  const reservation=construction?chosen.plan:service||vertex||frontage');
 inject('if(service)nwVerifyAccessServiceDelta(project,proposal.project','calamity("review-verifier",m);\n  if(service)nwVerifyAccessServiceDelta(project,proposal.project');
 inject('const project=p.base.document.project;','const project=p.base.document.project;calamity("apply-before-replay",m);');
 inject('if(p.service)nwVerifyAccessServiceDelta(project,next.project','calamity("apply-verifier",m);\n   if(p.service)nwVerifyAccessServiceDelta(project,next.project');
 inject('const encodeApply=()=>nwRequireIndependentVerification(()=>canonicalApply(next.project));','const encodeApply=()=>nwRequireIndependentVerification(()=>{calamity("apply-canonical",m);return canonicalApply(next.project);});');
 inject('const run=()=>nwCanonicalWorldBytes(project,m);','const run=()=>{calamity("history-canonical",m);return nwCanonicalWorldBytes(project,m);};');
 inject('const historyLaw=(kind,project)=>historyProof(kind,()=>{','const historyLaw=(kind,project)=>historyProof(kind,()=>{project=historyTamper(kind,project,m);');
 inject('const complete=next=>{','const complete=next=>{next=applyTamper(next);');
 inject('const expectedBytes=entry.packed?', 'calamity("history-before-unpack",m);const expectedBytes=entry.packed?');
 inject('const packed=compactCopy?nwPackHistoryBytes', 'calamity("apply-before-pack",m);const packed=compactCopy?nwPackHistoryBytes');
 inject('const entry=Object.freeze({before:p.base.document.project', 'calamity("apply-after-pack",m);const entry=Object.freeze({before:p.base.document.project');
 inject('if(accepted!==p.base)throw new NwDiagnosticError','calamity("apply-before-cache",m);\n   if(accepted!==p.base)throw new NwDiagnosticError');
 inject('undoStack=history;redoStack=[];revision++;accepted=staged;','calamity("apply-after-cache",m);\n   undoStack=history;redoStack=[];revision++;accepted=staged;');
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')))[editor?'nwCreateEditorHost':'nwCreatePreviewHost'];
}


import {nwFormationMoves,nwNormalizeFormation} from '../src/native/world-formation.js';



import {nwEncodeNativeDocument,nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwCreateStructureMeter,nwCreateResearchEditMeter} from '../src/native/world-structure.js';
import {nwGeometryWorldPolygons,nwBuildObstructionGrid,nwQueryObstructionGrid,nwValidateGeometry as nwGuardianGeometry} from '../src/native/world-geometry.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseReplication,nwBuildReviewedReplication,nwVerifyReplicationDelta} from '../src/native/world-replication.js';
// Controlled sparse city retains a real generated road and exclusive
// entrance. Remove other consumers and routes, not the service network.
function replicationFunctionalFixture(){
 const {api,host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world;
 const b=w.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 const removed=new Set(w.entities.filter(e=>e.kind==='building'&&e.id!==b.id||e.kind==='accessPath'&&e.id!==path.id).map(e=>e.id));
 w.entities=w.entities.filter(e=>!removed.has(e.id));w.relations=w.relations.filter(r=>!removed.has(r.sourceId)&&!removed.has(r.targetId));
 const view=host.open(nwEncodeNativeDocument(doc));
 return {api,host,base:view.document.project,b,binding,path,connection};
}
function replicationAssertService(p,id,source){
 const w=p.world,b=w.entities.find(e=>e.id===id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
 assert(binding);const path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 assert(connection);assert(w.entities.some(e=>e.id===connection.targetId&&e.kind==='road'));
 assert.equal(b.payload.height,source.payload.height);assert.equal(b.payload.functionalClass,'access-required');
 assert.equal(b.payload.ports[0].key,source.payload.ports[0].key);
 const entry=nwPosePoint(b.payload.ports[0].point,b.geometry.transform),v=path.geometry.points[binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1];
 assert.deepEqual(v,{...entry,z:0});nwValidateRelationships(p);
 return {b,binding,path,connection};
}





import {readFileSync as nwReadApiManifestFile} from 'node:fs';

// Execute the actual documented tutorial blocks, not duplicated test snippets.

// The manifest describes canonical JSON inputs, not native geometric or authority validation.
function nwManifestAccepts(schema,value){
 if(schema.oneOf)return schema.oneOf.filter(s=>nwManifestAccepts(s,value)).length===1;
 if(Object.hasOwn(schema,'const')&&value!==schema.const)return false;
 if(schema.enum&&!schema.enum.includes(value))return false;
 if(schema.not&&nwManifestAccepts(schema.not,value))return false;
 if(schema.type==='object'){
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  if((schema.required||[]).some(k=>!Object.hasOwn(value,k)))return false;
  if(schema.additionalProperties===false&&Object.keys(value).some(k=>!Object.hasOwn(schema.properties,k)))return false;
  return Object.entries(schema.properties||{}).every(([k,s])=>!Object.hasOwn(value,k)||nwManifestAccepts(s,value[k]));
 }
 if(schema.type==='array')return Array.isArray(value)&&value.length>=(schema.minItems??0)&&value.length<=(schema.maxItems??Infinity)&&(!schema.uniqueItems||new Set(value.map(v=>JSON.stringify(v))).size===value.length)&&value.every(v=>nwManifestAccepts(schema.items,v));
 if(schema.type==='string')return typeof value==='string'&&value.length>=(schema.minLength??0)&&value.length<=(schema.maxLength??Infinity);
 if(schema.type==='boolean')return typeof value==='boolean';
 if(schema.type==='null')return value===null;
 if(schema.type==='number'||schema.type==='integer')return Number.isFinite(value)&&(schema.type!=='integer'||Number.isInteger(value))&&value>=(schema.minimum??-Infinity)&&value<=(schema.maximum??Infinity)&&value>(schema.exclusiveMinimum??-Infinity)&&value<(schema.exclusiveMaximum??Infinity);
 return true;
}





// B3: construct an independently admissible native archive, retaining one
// generated consumer and its original accepted first-segment station. The
// road bends east of the footprint; its second segment faces the east door.
// All changes to the adopted world then use the actual public API.
function nwApiBentFrontageFixture(withSecondConsumer=false){
 const {api,host}=fixture(),archive=JSON.parse(api.world.exportArchive()),w=archive.project.world;
 const firstGeneratedId=api.world.getEntities('building')[0].id;
 const building=w.entities.find(e=>e.id===firstGeneratedId),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id);
 const path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=w.entities.find(e=>e.id===connection.targetId);
 const start=w.entities.find(e=>e.id===road.payload.startId),end=w.entities.find(e=>e.id===road.payload.endId);
 assert.equal(start.geometry.position.x,0);assert.equal(start.geometry.position.y,0);
 assert(connection.payload.targetPort.distance<24);
 const keep=new Set([building.id,path.id,road.id,start.id,end.id,...w.entities.filter(e=>e.kind==='settlement'||e.kind==='region').map(e=>e.id)]);
 if(withSecondConsumer){
  const secondId=api.world.getEntities('building')[2].id;
  const secondBinding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===secondId),secondEdge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===secondBinding.targetId);
  assert.equal(secondEdge.targetId,road.id);assert(secondEdge.payload.targetPort.distance<24);
  keep.add(secondId);keep.add(secondBinding.targetId);
 }
 w.entities=w.entities.filter(e=>keep.has(e.id));w.relations=w.relations.filter(r=>keep.has(r.sourceId)&&keep.has(r.targetId));
 road.geometry.interior=[{x:24,y:0,z:0}];end.geometry.position={x:24,y:35,z:0};
 nwValidateRelationships(archive.project,nwCreateStructureMeter());
 const imported=api.world.importArchive({text:JSON.stringify(archive),replace:true});
 assert.equal(imported.reason,'open');
 return {api,host,buildingId:building.id,pathId:path.id,connectionId:connection.id,roadId:road.id};
}


















// Royal Crossroads Revisited A2: use the actual facade, host and archive.
// The fixture has two initially separate road components and a bent source.











 

 

 

 

 
// CW-3: an unrelated road cap expands into a long straight access path.
// Keep the original consumer/provider and extend the approach away from
// the road to leave a verified same-side detour around the cap.
function cw3ObstructionFixture(){
 const {api,host,roadId,pathId,buildingId,connectionId}=nwApiBentFrontageFixture();
 const archive=JSON.parse(api.world.exportArchive()),w=archive.project.world,road=w.entities.find(e=>e.id===roadId),path=w.entities.find(e=>e.id===pathId),building=w.entities.find(e=>e.id===buildingId);
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===buildingId),entryIndex=binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1;
 const entry=path.geometry.points[entryIndex],terminal=path.geometry.points[entryIndex===0?path.geometry.points.length-1:0];
 const sign=Math.sign(entry.y-terminal.y);assert(sign!==0);assert.equal(entry.x,terminal.x);
 road.geometry.interior=[];w.entities.find(e=>e.id===road.payload.endId).geometry.position={x:48,y:0,z:0};
 building.geometry.transform.y+=sign*30;entry.y+=sign*30;
 const y=(entry.y+terminal.y)/2,capX=entry.x-path.payload.width/2-1;
 const a=w.allocation.namespaces[0],id=()=> 'e:'+a.namespace+':'+(++a.highWater),startId=id(),endId=id(),targetId=id();
 for(const [jid,x] of [[startId,capX-30],[endId,capX]])w.entities.push({id:jid,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y,z:0}},payload:{}});
 w.entities.push({id:targetId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId,endId,width:1,class:'ordinary',rights:'public'}});
 nwValidateRelationships(archive.project,nwCreateStructureMeter());
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 return {api,host,roadId,pathId,buildingId,connectionId,targetId};
}








import {nwClassifyOccupiedArea as nwCensusClassify,nwGeometryWorldPolygons as nwCensusWorldPolygons} from '../src/native/world-geometry.js';
import {nwCreateStructureMeter as nwCensusMeter} from '../src/native/world-structure.js';







import {nwPosePoint as nwConstructionPosePoint} from '../src/native/world-pose.js';





// Exercise the same existing anchored resize API with a functional courtyard.



// The contender is not an editor option. Compare actual full transactions
// at a bounded common size, including independently scoped proof and Apply.
























import {unitedCityFixture,assertUnitedRoadNetwork,encodeUnitedAdmission,decodeUnitedAdmission,withUnitedAdmissionGrid} from '../scripts/development/royal-connected-fixture.mjs';






















// First real host wiring: use local law only during candidate construction.


// Distinct immutable inventories; independently execute the existing delta
// verifiers, never consume a candidate validation result as proof.


// Scribe is a writer optimization, never a relationship-law bypass.



// Lifecycle reuses only the read-only accepted baseline. Every candidate
// and verifier still runs; counters and charged edit work must be identical.



import {nwCreateRoyalLedger} from '../src/native/world-ledger.js';
// This is a movement-capacity witness, not a full-interaction claim.
// Observe the original replay refusal and require atomic accepted state.


// Writer data survives with a history entry, never a validation receipt.






// Only fresh full snapshot law from this very replay may be reused after
// structural validation and exact whole-project comparison; never a hash.




// Record actual supported edits and known refusals. Green qualification
// certifies these outcomes, not universal 1024-building interaction.



// Compare the complete ranked agenda to the unchanged eager generator.
// Detached oracles use the existing 6M structural meter; host search stays1.4M.











// R1/R2 approved development-editor integration. No manual setup or research switches.




// Batch1 refusal receipts remain in the recorded metrics. Batch2 now requires
// successful cold/warm copies, rather than accepting those old refusal outcomes.

export { NwDiagnosticError, nwGetDiagnostic, test, nwDc5Fixture, assert, nwCreatePublicApi, nwVerifyGroupMovementDelta, nwCreatePreviewHost, nwCreateEditorHost, nwCanonicalWorldBytes, nwValidateRelationships, nwValidateExclusiveAccessRoute, nwWithResearchRouteBounds, nwWithResearchRelationshipGrid, nwRepairReshapedRoadDependents, nwAccessFrontageProvider, nwReserveRoadEdit, nwBuildRoadEdit, nwVerifyRoadEditDelta, nwBuildPathPointEdit, nwVerifyPathPointDelta, nwFinishAccepted, nwFailureKind, nwCreateDiagnosticJournal, nwCreateRecoverySlot, NW_CHECKPOINT_KEY, NW_CHECKPOINT_ALTERNATE_KEY, NW_CHECKPOINT_LIMIT, NW_JOURNAL_LIMITS, readFile, nwRequireIndependentVerification, nwFormationMoves, nwNormalizeFormation, nwEncodeNativeDocument, nwDecodeNativeDocument, nwCreateStructureMeter, nwCreateResearchEditMeter, nwGeometryWorldPolygons, nwBuildObstructionGrid, nwQueryObstructionGrid, nwGuardianGeometry, nwPosePoint, nwChooseReplication, nwBuildReviewedReplication, nwVerifyReplicationDelta, nwReadApiManifestFile, nwCensusClassify, nwCensusWorldPolygons, nwCensusMeter, nwConstructionPosePoint, unitedCityFixture, assertUnitedRoadNetwork, encodeUnitedAdmission, decodeUnitedAdmission, withUnitedAdmissionGrid, nwCreateRoyalLedger, fixture, apiGroup, apiApprove, indexed, calamityHostFactory, replicationFunctionalFixture, replicationAssertService, nwManifestAccepts, nwApiBentFrontageFixture, cw3ObstructionFixture };

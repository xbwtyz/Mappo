import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {normalizeRoadCrossingsC3,draftRoadConnectionC3,roadTopologyId} from '../src/core/road-crossings.js';
import {prepareJunctionIntentC7} from '../src/core/road-intent-c1.js';
import {extractRoadFaces,matchExistingFaces} from '../src/core/road-faces.js';
import {buildRoadFaceLineage023} from '../src/core/road-face-lineage-023.js';

import {createSpatialPreservationBudget} from '../src/core/spatial-recovery-contract.js';
import {LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {buildRoadGraph} from '../src/core/road-graph.js';
import {observeP6RelocationCompatibility,observeP6RelocationExtension} from '../scripts/development/research/ares-p6-relocation-compatibility.mjs';
import {tryP6AlternativeFrontageAssembly} from '../scripts/development/research/ares-p6-frontage-assembly.mjs';
import {selectP6JointArrangement,focusP6JointOwners} from '../scripts/development/research/ares-p6-collective-assembly.mjs';
import {qualifyP6RoadMovement,verifyP6AssembledRoadCity} from '../scripts/development/research/ares-p6-road-qualification.mjs';
import {roundTripProjectDocument} from '../src/data/project-format.js';
import {verifySpatialStrictRoadWitness,normalizeSpatialRoadGroup} from '../src/core/spatial-recovery-road-adapter.js';
import {prepareRoadGroupReflowB1} from '../src/core/neighborhood-reflow.js';
import {assembleP6DetachedCity} from '../scripts/development/research/ares-p6-detached-city.mjs';
import {observeP6RigidTranslations} from '../scripts/development/research/ares-p6-rigid-translations.mjs';
import {observeP6FixedBuildings} from '../scripts/development/research/ares-p6-fixed-buildings.mjs';
import {observeP6AlternativeFrontages} from '../scripts/development/research/ares-p6-alternative-frontages.mjs';
import {observeP6SameFrontageAccess,observeP6RelocatedAccess} from '../scripts/development/research/ares-p6-same-frontage-access.mjs';
import {observeP6CooperativeParcels} from '../scripts/development/research/ares-p6-cooperative-parcels.mjs';
import {observeP6ParcelConflicts} from '../scripts/development/research/ares-p6-parcel-conflicts.mjs';
import {observeP6ParcelReshapes} from '../scripts/development/research/ares-p6-parcel-reshapes.mjs';
import {stampRoadGenerated} from '../src/core/road-provenance.js';
import {validatePlotTiling027} from '../src/core/plot-partition-027.js';
import {observeP6PropertyFit} from '../scripts/development/research/ares-p6-property-fit.mjs';
import {shapeContained} from '../src/core/building-validation.js';
import {propertyFits} from '../src/core/placement.js';
import {auditP6AffectedProperties} from '../scripts/development/research/ares-p6-property-audit.mjs';
import {observeP6AffectedProperties} from '../scripts/development/research/ares-p6-affected-properties.mjs';
import {previewP6BlockLabels} from '../scripts/development/research/ares-p6-block-label-preview.mjs';
import {observeP6BlockOwnership} from '../scripts/development/research/ares-p6-block-ownership.mjs';
import {planP6BlockRecords,equalP6BlockRecord} from '../scripts/development/research/ares-p6-block-record-plan.mjs';
import {observeP6DryPipeline} from '../scripts/development/research/ares-p6-budgeted-pipeline.mjs';
import {buildP6BudgetedLineage} from '../scripts/development/research/ares-p6-budgeted-lineage.mjs';
import {generateFortifications} from '../src/generators/fortifications.js';
function fixture(kind){
  const planned=kind==='R2';
  const project=createProject({seed:planned?'c2-planned':'c2-radial',size:'small',morphology:planned?'planned':'radial'});
  const before=structuredClone(project);
  let draft;
  if(planned){
    const to=project.city.nodes.find(n=>n.id==='N-0140');
    draft=prepareJunctionIntentC7(project,'N-0139',{x:to.x,y:to.y});
  }else draft=draftRoadConnectionC3(project.city,'RD-0098',{kind:'remove'});
  const normalized=normalizeRoadCrossingsC3(structuredClone(draft.proposedCity),
    planned?{preferredNodeId:'N-0140'}:{});
  const extraction=extractRoadFaces(normalized.graph,project.city);
  const matching=matchExistingFaces(project.city,extraction);
  return {project,before,extraction,matching,candidate:{nodes:[...normalized.graph.nodesById.values()],roads:[...normalized.graph.roadsById.values()]}};
}



const root=work=>createSpatialPreservationBudget({work,stateExpansions:32768});
const rows=['preserved','changed','added','removed','split','merged','ambiguous'];
function verify(source,candidate,legacy,extraction,label){
 const before=JSON.stringify([source,candidate]),b=root(8000000);
 b.spend(7);
 const result=observeP6DryPipeline(source,candidate,b);
 assert.ok(result.diagnosticsComplete,JSON.stringify(result));
 assert.equal(result.valid,false);assert.equal(result.authority,'none');
 assert.equal(result.identity.valid,false);assert.equal(result.lineage.valid,false);
 for(const key of rows)assert.deepEqual(result.identity[key],legacy[key]);
 const old=buildRoadFaceLineage023(source,extraction,legacy);
 assert.ok(old.valid);
 for(const key of ['faces','groups','reverse','issues'])assert.deepEqual(result.lineage[key],old[key]);
 assert.equal(buildP6BudgetedLineage(source,extraction,result.identity,root(8000000)).valid,false);
 for(const [key,code] of [['districts','district-reference'],['defenses','defense-reference']]){
  assert.equal(result[key].checked,true);
  assert.equal(result[key].passed,!legacy.issues.some(i=>i.code===code));
 }
 const used=b.snapshot().work-7;assert.equal(result.ledger.reduce((n,r)=>n+r.work,0),used);
 assert.equal(result.ledger.length,25);
 const plan=result.blockPlan;
 assert.equal(plan.status,'block-plan-observed');assert.equal(plan.valid,false);
 assert.equal(plan.authority,'none');assert.equal(plan.landVerified,false);
 assert.equal(plan.rows.length,extraction.faces.filter(f=>f.kind==='block').length);
 assert.deepEqual(plan.reverse,old.reverse);
 assert.equal(plan.retained,legacy.preserved.filter(r=>r.kind==='block').length+legacy.changed.filter(r=>r.kind==='block').length);
 const matches=new Map([...legacy.preserved,...legacy.changed].map(r=>[r.candidateKey,r]));
 const faces=new Map(extraction.faces.map(f=>[f.key,f]));
 for(const row of plan.rows){
  if(row.status==='retained-record-proposal')assert.deepEqual(row.record,matches.get(row.key).record);
  else{
   assert.equal(row.status,'unallocated-structural-shell');assert.equal(row.record,undefined);assert.equal(row.geometry.id,undefined);
   assert.deepEqual(row.geometry.vertices,faces.get(row.key).vertices);
   assert.equal(row.geometry.area,Math.round(faces.get(row.key).area*100)/100);
  }
 }
 assert.equal(plan.structural>0,label!=='fortified-unchanged');
 const ownership=result.blockOwnership;
 assert.equal(ownership.status,'block-ownership-observed');
 assert.equal(ownership.valid,false);assert.equal(ownership.authority,'none');assert.equal(ownership.landVerified,false);
 assert.equal(ownership.retained,plan.retained);
 assert.equal(ownership.allocation,'not-performed');assert.equal(ownership.retirement,'not-authorized');
 // Registration is now available; this dry observer still cannot allocate or retire.
 assert.equal(ownership.allocationTypeRegistered,true);
 assert.deepEqual(ownership.ledger.map(r=>({oldId:r.oldId,candidateKeys:r.candidateKeys})),old.reverse);
 const expectedRefs=source.blocks.map(block=>({oldId:block.id,references:['properties','plots','buildings','openSpaces'].flatMap(collection=>source[collection].filter(r=>r.blockId===block.id).map(r=>({collection,id:r.id}))).sort((a,b)=>a.collection<b.collection?-1:a.collection>b.collection?1:a.id<b.id?-1:a.id>b.id?1:0)})).sort((a,b)=>a.oldId<b.oldId?-1:a.oldId>b.oldId?1:0);
 assert.deepEqual(ownership.ledger.map(({oldId,references})=>({oldId,references})),expectedRefs);
 assert.equal(ownership.pendingFaces.length,plan.structural);
 assert.equal(ownership.minimumNewIds,Math.max(0,plan.rows.length-source.blocks.length));
 assert.equal(ownership.minimumRetirements,Math.max(0,source.blocks.length-plan.rows.length));
 assert.equal(observeP6BlockOwnership(source,{...plan,reverse:plan.reverse.slice(1)},root(8000000)).status,'refused');
 assert.equal(observeP6BlockOwnership({...source,properties:[...source.properties,{id:'invalid-test-reference',blockId:'absent'}]},plan,root(8000000)).reason,'invalid-land-reference');
 assert.throws(()=>observeP6BlockOwnership(source,plan,root(1)),LareBudgetExceeded);
 console.log('P6_BLOCK_OWNERSHIP '+JSON.stringify({label,retained:ownership.retained,pendingOld:ownership.pendingOld,pendingFaces:ownership.pendingFaces.length,minimumNewIds:ownership.minimumNewIds,minimumRetirements:ownership.minimumRetirements,references:ownership.ledger.reduce((n,r)=>n+r.references.length,0),authority:'none'}));
 const preview=result.blockLabels;
 assert.equal(preview.status,'block-label-preview-observed');assert.equal(preview.authority,'none');
 assert.equal(preview.valid,false);assert.equal(preview.landVerified,false);
 assert.equal(preview.allocation,'not-performed');assert.equal(preview.retirement,'not-authorized');
 const usedLabels=new Set([source.plaza.id,...source.blocks.map(r=>r.id),...(source.waterFaces??[]).map(r=>r.id),...(source.terrainFaces??[]).map(r=>r.id)]);
 const expectedLabels=new Map([...legacy.preserved,...legacy.changed].filter(r=>r.kind==='block').map(r=>[r.candidateKey,r.id]));
 for(const g of [...legacy.split,...legacy.merged,...legacy.ambiguous])for(const k of g.candidateKeys)
  expectedLabels.set(k,g.oldIds.length===1&&g.candidateKeys.length===1?g.oldIds[0]:roadTopologyId('BLK-X',k,usedLabels));
 assert.deepEqual(preview.rows.map(r=>[r.key,r.label]),[...expectedLabels].sort(([a],[b])=>a<b?-1:a>b?1:0));
 assert.equal(new Set(preview.rows.map(r=>r.label)).size,preview.rows.length);
 assert.deepEqual(preview.reverse.map(r=>({oldId:r.oldId,successorLabels:r.successorLabels})),old.reverse.map(r=>({oldId:r.oldId,successorLabels:r.candidateKeys.map(k=>expectedLabels.get(k))})));
 assert.equal(preview.historicalNonreuse,'not-established');
 assert.throws(()=>previewP6BlockLabels(source,plan,ownership,result.identity,result.lineage,root(1)),LareBudgetExceeded);
 if(plan.structural){
  const k=preview.rows.find(r=>r.kind==='new-label-preview').key;
  const id=expectedLabels.get(k);
  const collision={...source,waterFaces:[...(source.waterFaces??[]),{id}]};
  const collided=previewP6BlockLabels(collision,plan,ownership,result.identity,result.lineage,root(8000000));
  assert.equal(collided.status,'block-label-preview-observed');
  assert.ok(collided.rows.find(r=>r.key===k).label!==id);
  const predecessor=preview.rows.find(r=>r.key===k).predecessorIds[0];
  const opaque={...source,blocks:source.blocks.map(r=>r.id===predecessor?{...r,ownerNote:'keep'}:r)};
  const flagged=previewP6BlockLabels(opaque,plan,ownership,result.identity,result.lineage,root(8000000));
  assert.ok(flagged.rows.find(r=>r.key===k).blockers.includes('opaque-predecessor'));
 }
 console.log('P6_BLOCK_LABEL_PREVIEW '+JSON.stringify({label,newLabels:preview.newLabels,potentialRetirements:preview.potentialRetirements,blockedChoices:preview.blockedChoices,authority:'none'}));
 const discovery=result.affectedProperties;
 assert.equal(discovery.status,'affected-properties-observed',JSON.stringify(discovery));
 assert.equal(discovery.authority,'none');assert.equal(discovery.valid,false);assert.equal(discovery.landVerified,false);
 assert.equal(discovery.scanned,source.properties.length);
 const changedBlocks=new Set([...legacy.changed.filter(r=>r.kind==='block').map(r=>r.id),...[...legacy.split,...legacy.merged,...legacy.ambiguous].flatMap(g=>g.oldIds)]);
 assert.deepEqual(discovery.affectedBlockIds,[...changedBlocks].sort());
 const beforeNodes=new Map(source.nodes.map(r=>[r.id,r])),afterNodes=new Map(candidate.nodes.map(r=>[r.id,r]));
 const beforeRoads=new Map(source.roads.map(r=>[r.id,r])),afterRoads=new Map(candidate.roads.map(r=>[r.id,r]));
 const expectedRoads=[...new Set([...beforeRoads.keys(),...afterRoads.keys()])].filter(id=>{
  const x=beforeRoads.get(id),y=afterRoads.get(id);
  return !x||!y||x.a!==y.a||x.b!==y.b||x.kind!==y.kind||[x.a,x.b].some(k=>beforeNodes.get(k).x!==afterNodes.get(k)?.x||beforeNodes.get(k).y!==afterNodes.get(k)?.y);
 }).sort();
 assert.deepEqual(discovery.changedRoadIds,expectedRoads);
 const found=new Map(discovery.rows.map(r=>[r.id,r]));
 for(const p of source.properties){
  if(changedBlocks.has(p.blockId))assert.ok(found.get(p.id)?.reasons.includes('changed-block'));
  if(expectedRoads.includes(p.frontageRoadId))assert.ok(found.get(p.id)?.reasons.includes('changed-frontage'));
 }
 for(const r of discovery.rows){
  const p=source.properties.find(p=>p.id===r.id);
  assert.deepEqual(r.plotIds,[...p.plotIds].sort());assert.deepEqual(r.buildingIds,[...p.buildingIds].sort());
  assert.deepEqual(r.candidateKeys,old.reverse.find(x=>x.oldId===p.blockId).candidateKeys);
  assert.equal(r.classification,'observe-only');
 }
 if(label==='fortified-unchanged')assert.equal(discovery.rows.length,0);
 const oldGraph=buildRoadGraph(source),newGraph=buildRoadGraph(candidate);
 assert.throws(()=>observeP6AffectedProperties(source,oldGraph,newGraph,plan,ownership,root(1)),LareBudgetExceeded);
 const invalid={...source,properties:source.properties.map((p,i)=>i===0?{...p,blockId:'missing'}:p)};
 assert.equal(observeP6AffectedProperties(invalid,oldGraph,newGraph,plan,ownership,root(8000000)).reason,'missing-property-block');
 console.log('P6_AFFECTED_PROPERTIES '+JSON.stringify({label,scanned:discovery.scanned,affected:discovery.rows.length,changedRoads:discovery.changedRoadIds.length,counts:discovery.counts,authority:'none'}));
 const audit=result.propertyAudit;
 assert.equal(audit.status,'matched');assert.equal(audit.authority,'none');assert.equal(audit.landVerified,false);
 assert.equal(audit.baseCount,discovery.rows.length);
 assert.deepEqual(audit.rows.filter(r=>r.baseObserved).map(r=>r.id),discovery.rows.map(r=>r.id));
 assert.equal(audit.extraCount,audit.expandedCount-audit.baseCount);
 assert.ok(audit.knownScopeCount<=10000);
 if(label==='fortified-unchanged')assert.equal(audit.expandedCount,0);
 if(discovery.rows.length)assert.equal(auditP6AffectedProperties(source,candidate,result.identity,result.lineage,{...discovery,rows:discovery.rows.slice(1)},root(8000000)).status,'mismatch');
 assert.throws(()=>auditP6AffectedProperties(source,candidate,result.identity,result.lineage,discovery,root(1)),LareBudgetExceeded);
 if(discovery.changedRoadIds.length){
  // Detached negative geometry control: a dependent path reaches a changed
  // street while its owning parcel is outside the original property survey.
  const other=source.buildings.find(x=>!found.has(x.propertyId));
  const roadId=discovery.changedRoadIds[0],road=beforeRoads.get(roadId)??afterRoads.get(roadId);
  const point=(beforeRoads.has(roadId)?beforeNodes:afterNodes).get(road.a);
  assert.ok(other&&point);
  const extended={...source,buildings:source.buildings.map(x=>x.id===other.id?{...x,accessPath:[...x.accessPath,{x:point.x,y:point.y}]}:x)};
  const expanded=auditP6AffectedProperties(extended,candidate,result.identity,result.lineage,discovery,root(8000000));
  assert.equal(expanded.status,'matched');
  assert.ok(expanded.rows.find(r=>r.id===other.propertyId)?.dependentGeometryHits.some(r=>r.id===other.id&&r.roadIds.includes(roadId)));
 }
 console.log('P6_PROPERTY_AUDIT '+JSON.stringify({label,base:audit.baseCount,expanded:audit.expandedCount,extra:audit.extraCount,knownScope:audit.knownScopeCount,unsupported:audit.unsupportedDependentGeometry.length,coverage:audit.geometryCoverage,authority:'none'}));
 const fit=result.propertyFit;
 assert.equal(fit.status,'property-fit-observed');assert.equal(fit.authority,'none');assert.equal(fit.landVerified,false);
 assert.deepEqual(fit.rows.map(r=>r.id),audit.rows.map(r=>r.id));
 for(const r of fit.rows){
  const p=source.properties.find(x=>x.id===r.id);
  assert.deepEqual(r.options.map(x=>x.key),audit.rows.find(x=>x.id===r.id).candidateKeys);
  for(const option of r.options){
   const face=extraction.faces.find(x=>x.key===option.key);
   const edges=face.polygon.map((a,i)=>({a,b:face.polygon[(i+1)%face.polygon.length],road:extraction.graph.roadsById.get(face.roadIds[i])}));
   const expected=shapeContained(p.boundary,face.polygon)&&propertyFits(p.boundary,face.polygon,edges);
   assert.equal(option.fixedGeometry,expected?'fits-original-boundary':'original-boundary-does-not-fit');
   assert.equal(option.originalFrontagePresent,face.roadIds.includes(p.frontageRoadId));
   assert.equal(option.ownership,'not-assigned');
  }
 }
 assert.equal(fit.counts.unchangedShapeOption+fit.counts.noUnchangedShapeOption+fit.counts.unresolved,fit.rows.length);
 assert.throws(()=>observeP6PropertyFit(source,extraction,audit,root(1)),LareBudgetExceeded);
 if(audit.rows.length)assert.equal(observeP6PropertyFit(source,extraction,{...audit,rows:[{...audit.rows[0],candidateKeys:['absent']}]},root(8000000)).reason,'invalid-successor-face');
 console.log('P6_PROPERTY_FIT '+JSON.stringify({label,rows:fit.rows.length,counts:fit.counts,authority:'none'}));
 const reshapes=result.parcelReshapes;
 assert.equal(reshapes.status,'parcel-reshape-observed');assert.equal(reshapes.authority,'none');assert.equal(reshapes.landVerified,false);
 assert.deepEqual(reshapes.rows.map(r=>r.id),fit.rows.map(r=>r.id));
 for(const row of reshapes.rows){
  const p=source.properties.find(x=>x.id===row.id);
  for(const option of row.options){
   const face=extraction.faces.find(x=>x.key===option.key);
   assert.equal(option.frontageRoadId,p.frontageRoadId);assert.equal(option.authority,'none');
   assert.deepEqual(option.plots.map(q=>q.id),p.plotIds);
   assert.ok(shapeContained(option.boundary,face.polygon));
   assert.ok(propertyFits(option.boundary,face.polygon,face.polygon.map((a,i)=>({a,b:face.polygon[(i+1)%face.polygon.length],road:extraction.graph.roadsById.get(face.roadIds[i])}))));
   validatePlotTiling027(option.boundary,option.plots);
   for(const building of source.buildings.filter(x=>x.propertyId===p.id))for(const region of building.geometry.regions)assert.ok(shapeContained(region.ring,option.boundary));
   if(option.family==='world-preserved')assert.deepEqual(option.boundary,p.boundary);
  }
 }
 assert.equal(Object.values(reshapes.counts).reduce((n,c)=>n+c,0),fit.rows.length);
 assert.throws(()=>observeP6ParcelReshapes(source,extraction,fit,root(1)),LareBudgetExceeded);
 console.log('P6_PARCEL_RESHAPES '+JSON.stringify({label,counts:reshapes.counts,attempts:reshapes.rows.reduce((n,r)=>n+r.attempts,0),authority:'none'}));
 const conflicts=result.parcelConflicts;
 assert.equal(conflicts.status,'parcel-conflicts-observed');assert.equal(conflicts.authority,'none');assert.equal(conflicts.valid,false);
 assert.equal(conflicts.counts.candidates,reshapes.rows.reduce((n,r)=>n+r.options.length,0));
 assert.equal(conflicts.counts.pairConflicts,conflicts.pairs.length);
 for(const row of reshapes.rows)assert.equal(row.attempts,row.options.length+Object.values(row.rejections).reduce((n,v)=>n+v,0));
 assert.throws(()=>observeP6ParcelConflicts(source,reshapes,root(1)),LareBudgetExceeded);
 console.log('P6_PARCEL_CONFLICTS '+JSON.stringify({label,counts:conflicts.counts,authority:'none'}));
 const cooperative=result.cooperativeParcels;
 assert.equal(cooperative.status,'cooperative-parcels-observed');assert.equal(cooperative.authority,'none');assert.equal(cooperative.landVerified,false);
 assert.deepEqual(cooperative.unresolved,reshapes.rows.filter(r=>!r.options.length).map(r=>r.id).sort());
 if(cooperative.selection==='compatible-candidate-bearing-subset'){
  assert.equal(cooperative.selected.length,reshapes.rows.filter(r=>r.options.length).length);
  const chosen=new Set(cooperative.selected.map(r=>JSON.stringify([r.id,r.index])));
  for(const row of conflicts.rows)if(chosen.has(JSON.stringify([row.id,row.index])))assert.ok(!row.fixedHits.length&&!row.unresolvedHits.length);
  for(const pair of conflicts.pairs)assert.ok(!chosen.has(JSON.stringify(pair.a))||!chosen.has(JSON.stringify(pair.b)));
 }else assert.equal(cooperative.selected.length,0);
 assert.throws(()=>observeP6CooperativeParcels(reshapes,conflicts,root(1)),LareBudgetExceeded);
 console.log('P6_COOPERATIVE_PARCELS '+JSON.stringify({label,selection:cooperative.selection,selected:cooperative.selected.length,unresolved:cooperative.unresolved.length,reason:cooperative.reason,attempts:cooperative.attempts,authority:'none'}));
 const access=result.sameFrontageAccess;
 assert.equal(access.status,'same-frontage-access-observed');assert.equal(access.authority,'none');assert.equal(access.landVerified,false);
 assert.deepEqual(access.unresolvedProperties,cooperative.unresolved);
 const selectedIds=new Set(cooperative.selected.map(r=>r.id));
 assert.deepEqual(access.rows.map(r=>r.id).sort(),source.buildings.filter(b=>selectedIds.has(b.propertyId)).map(b=>b.id).sort());
 for(const row of access.rows)if(row.route){const building=source.buildings.find(b=>b.id===row.id);assert.deepEqual(row.route.entrance,building.entrance);assert.equal(row.route.frontageRoadId,building.frontageRoadId);if(row.classification==='retained')assert.deepEqual(row.route.accessPath,building.accessPath);}
 assert.throws(()=>observeP6SameFrontageAccess(source,extraction,reshapes,cooperative,root(1)),LareBudgetExceeded);
 console.log('P6_SAME_FRONTAGE_ACCESS '+JSON.stringify({label,counts:access.counts,unknown:access.unknown.length,authority:'none'}));
 const alternatives=result.alternativeFrontages;
 assert.equal(alternatives.status,'alternative-frontage-observed');assert.equal(alternatives.authority,'none');assert.equal(alternatives.permission,'not-granted');
 assert.deepEqual(alternatives.rows.map(r=>r.id),fit.rows.map(r=>r.id));
 assert.equal(Object.values(alternatives.counts).reduce((n,v)=>n+v,0),fit.rows.length);
 for(const row of alternatives.rows)for(const option of row.options){
  const face=extraction.faces.find(f=>f.key===option.key),i=face.roadIds.indexOf(row.originalFrontage),m=face.roadIds.length;
  assert.ok([(i+m-1)%m,(i+1)%m].includes(option.edgeIndex));assert.equal(option.roadId,face.roadIds[option.edgeIndex]);assert.equal(option.authority,'none');
 }
 assert.throws(()=>observeP6AlternativeFrontages(source,extraction,result.identity,fit,reshapes,access,root(1)),LareBudgetExceeded);
 console.log('P6_ALTERNATIVE_FRONTAGES '+JSON.stringify({label,counts:alternatives.counts,options:alternatives.rows.reduce((n,r)=>n+r.options.length,0),authority:'none'}));
 const fixed=result.fixedBuildings;
 assert.equal(fixed.status,'fixed-buildings-observed');assert.equal(fixed.authority,'none');assert.equal(fixed.landVerified,false);
 const affectedIds=new Set(reshapes.rows.map(r=>r.id));
 assert.deepEqual(fixed.rows.map(r=>r.id).sort(),source.buildings.filter(b=>affectedIds.has(b.propertyId)).map(b=>b.id).sort());
 assert.equal(Object.values(fixed.counts).reduce((n,v)=>n+v,0),fixed.rows.length);
 for(const row of fixed.rows)if(row.classification==='fixedPreserved'){
  const original=source.buildings.find(b=>b.id===row.id);assert.deepEqual([...row.occupiedPlotIds].sort(),[...original.plotIds].sort());assert.ok(Math.abs(row.area-original.area)<=.02);
 }
 assert.throws(()=>observeP6FixedBuildings(source,reshapes,cooperative,root(1)),LareBudgetExceeded);
 console.log('P6_FIXED_BUILDINGS '+JSON.stringify({label,counts:fixed.counts,policies:fixed.policies,authority:'none'}));
 const rigid=result.rigidTranslations;
 assert.equal(rigid.status,'rigid-translations-observed');assert.equal(rigid.authority,'none');assert.equal(rigid.landVerified,false);
 assert.equal(Object.values(rigid.counts).reduce((n,v)=>n+v,0),reshapes.rows.length);
 for(const row of rigid.rows)if(row.witness){assert.ok(row.witness.buildings.some(b=>b.transform.dx!==0||b.transform.dy!==0||b.transform.angle!==0));assert.equal(row.witness.access,'not-verified');}
 assert.throws(()=>observeP6RigidTranslations(source,reshapes,fixed,root(1)),LareBudgetExceeded);
 console.log('P6_RIGID_TRANSLATIONS '+JSON.stringify({label,counts:rigid.counts,conditional:rigid.rows.reduce((n,r)=>n+r.conditionalCount,0),attempts:rigid.rows.reduce((n,r)=>n+r.attempts,0),authority:'none'}));
 const compatibility=result.relocationCompatibility;
 assert.equal(compatibility.status,'relocation-compatibility-observed');assert.equal(compatibility.authority,'none');assert.equal(compatibility.landVerified,false);
 assert.equal(compatibility.counts.relocationCandidates,rigid.rows.filter(r=>r.witness).length);
 assert.equal(compatibility.counts.selectedOrdinary+compatibility.counts.selectedRelocated,compatibility.cooperative.selected.length);
 assert.equal(compatibility.access,'not-verified');
 assert.throws(()=>observeP6RelocationCompatibility(source,reshapes,rigid,root(1)),LareBudgetExceeded);
 console.log('P6_RELOCATION_COMPATIBILITY '+JSON.stringify({label,counts:compatibility.counts,selection:compatibility.cooperative.selection,reason:compatibility.cooperative.reason,authority:'none'}));
 const extension=result.relocationExtension;
 assert.equal(extension.status,'relocation-extension-observed');assert.equal(extension.authority,'none');assert.equal(extension.landVerified,false);
 assert.equal(extension.counts.ordinary,cooperative.selected.length);
 assert.equal(extension.counts.ordinary+extension.counts.relocated+extension.counts.unresolved,reshapes.rows.length);
 assert.deepEqual(extension.selected.filter(s=>s.kind==='ordinary').map(s=>s.id),cooperative.selected.map(s=>s.id).sort((a,c)=>source.properties.findIndex(p=>p.id===a)-source.properties.findIndex(p=>p.id===c)));
 assert.throws(()=>observeP6RelocationExtension(source,reshapes,rigid,cooperative,compatibility,root(1)),LareBudgetExceeded);
 console.log('P6_RELOCATION_EXTENSION '+JSON.stringify({label,counts:extension.counts,attempts:extension.attempts,passes:extension.passes,reason:extension.reason,authority:'none'}));
 const relocatedAccess=result.relocatedAccess;
 assert.equal(relocatedAccess.status,'relocated-access-observed');assert.equal(relocatedAccess.authority,'none');assert.equal(relocatedAccess.landVerified,false);
 const extendedIds=new Set(extension.selected.map(s=>s.id));
 assert.deepEqual(relocatedAccess.rows.map(r=>r.id).sort(),source.buildings.filter(b=>extendedIds.has(b.propertyId)).map(b=>b.id).sort());
 assert.equal(Object.values(relocatedAccess.counts).reduce((n,v)=>n+v,0),relocatedAccess.rows.length);
 assert.deepEqual(relocatedAccess.unresolvedProperties,extension.unresolved);
 assert.throws(()=>observeP6RelocatedAccess(source,extraction,reshapes,rigid,extension,root(1)),LareBudgetExceeded);
 console.log('P6_RELOCATED_ACCESS '+JSON.stringify({label,counts:relocatedAccess.counts,relocatedCounts:relocatedAccess.relocatedCounts,propertiesWithAllRoutes:relocatedAccess.propertiesWithAllRoutes.length,authority:'none'}));
 const assembly=result.assembly;
 assert.equal(assembly.authority,'none');assert.equal(assembly.valid,false);assert.equal(assembly.landVerified,false);
 if(label==='fortified-unchanged'){
  assert.equal(assembly.status,'candidate-assembled');assert.deepEqual(assembly.candidate,structuredClone(source));
  assert.notEqual(assembly.candidate,source);
 }else{assert.equal(assembly.status,'assembly-refused');assert.equal(assembly.candidate,null);}
 console.log('P6_DETACHED_ASSEMBLY '+JSON.stringify({label,status:assembly.status,reason:assembly.reason,counts:assembly.counts??assembly.details,authority:'none'}));
 const changed=[...result.identity.preserved,...result.identity.changed].find(m=>m.kind==='block');
 const tamper=items=>items.map(m=>m===changed?{...m,record:{...m.record,unexpectedMetadata:'wrong'}}:m);
 assert.equal(planP6BlockRecords(source,extraction,{...result.identity,preserved:tamper(result.identity.preserved),changed:tamper(result.identity.changed)},result.lineage,root(8000000)).reason,'record-mismatch');
 assert.equal(planP6BlockRecords(source,extraction,result.identity,{...result.lineage,faces:result.lineage.faces.slice(1)},root(8000000)).status,'refused');
 assert.equal(planP6BlockRecords(source,extraction,result.identity,{...result.lineage,reverse:[]},root(8000000)).reason,'reverse-lineage-mismatch');
 console.log('P6_BLOCK_RECORD_PLAN '+JSON.stringify({label,retained:plan.retained,structural:plan.structural,sourceBlocks:source.blocks.length,successorBlocks:plan.rows.length,authority:'none'}));
 assert.deepEqual(observeP6DryPipeline(source,candidate,b),result);
 assert.equal(b.snapshot().work,7+2*used);
 assert.throws(()=>observeP6DryPipeline(source,candidate,root(used-1)),LareBudgetExceeded);
 assert.equal(JSON.stringify([source,candidate]),before);
 console.log('P6_DRY_PIPELINE '+JSON.stringify({label,work:used,ledger:result.ledger,districts:result.districts.passed,defenses:result.defenses.passed,authority:'none'}));
}
for(const kind of ['R1','R2'])test('P6 combined dry changed fixture '+kind,()=>{
 const {project,extraction,matching,candidate}=fixture(kind);
 verify(project.city,candidate,matching,extraction,kind);
});
test('P6 combined dry unchanged fortified control',()=>{
 const source=generateFortifications(createProject({seed:'wall-stress',size:'small',morphology:'planned'}).city,{seed:'wall-stress',gateCount:4,towerSpacing:100});
 // Use independent legacy graph/extraction only as the outside-budget oracle.
 const graph=buildRoadGraph(source),extraction=extractRoadFaces(graph,source);
 verify(source,source,matchExistingFaces(source,extraction),extraction,'fortified-unchanged');
});
test('P6 combined dry refusal controls',()=>{
 const source=createProject({seed:'p6-pipeline-invalid',size:'small',morphology:'radial'}).city;
 const b=root(8000000),r=observeP6DryPipeline(source,{nodes:source.nodes,roads:[...source.roads,{...source.roads[0]}]},b);
 assert.equal(r.reason,'invalid-candidate-graph');assert.equal(r.valid,false);assert.equal(r.diagnosticsComplete,false);
 assert.equal(observeP6DryPipeline({...source,waterFeatures:[{}]},source,b).reason,'unsupported-landscape');
 assert.throws(()=>observeP6DryPipeline(source,source),/Shared P6 budget/);
});

test('P6 block record semantic equality accepts key order only',()=>{
 const a={id:'b',data:{z:-0,a:[1,2]},area:1};
 const c={area:1,data:{a:[1,2],z:-0},id:'b'};
 assert.ok(equalP6BlockRecord(a,c,root(8000000)));
 assert.ok(!equalP6BlockRecord(a,{...c,data:{...c.data,z:0}},root(8000000)));
 assert.ok(!equalP6BlockRecord(a,{...c,data:{...c.data,a:[2,1]}},root(8000000)));
 assert.ok(!equalP6BlockRecord(a,{...c,extra:true},root(8000000)));
 assert.throws(()=>equalP6BlockRecord(a,c,root(1)),LareBudgetExceeded);
});

test('P6 bounded affine parcel candidates preserve plot IDs and refuse protected or fixed obstruction',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p={id:'p',blockId:'old',plotIds:['q'],buildingIds:[],frontageRoadId:'r0',boundary:rect(10,2,20,12)};
 const q={id:'q',propertyId:'p',blockId:'old',frontageRoadId:'r0',boundary:rect(10,2,20,12)};
 stampRoadGenerated(p,[q]);
 const face={kind:'block',key:'face',polygon:rect(0,0,60,40),roadIds:['r0','r1','r2','r3']};
 const extraction={valid:true,faces:[face],graph:{roadsById:new Map(face.roadIds.map(id=>[id,{id,kind:'lane'}]))}};
 const fit={status:'property-fit-observed',authority:'none',rows:[{id:'p',oldBlockId:'old',options:[{key:'face',originalFrontagePresent:true}]}]};
 const source={properties:[p],plots:[q],buildings:[]};
 assert.equal(observeP6ParcelReshapes(source,{...extraction,faces:[face,{...face}]},fit,root(8000000)).reason,'duplicate-inventory');
 const before=JSON.stringify(source),result=observeP6ParcelReshapes(source,extraction,fit,root(8000000));
 assert.equal(result.rows[0].classification,'reshaped');
 assert.ok(result.rows[0].options.every(o=>o.family==='positive-affine'&&o.plots[0].id==='q'));
 assert.equal(JSON.stringify(source),before);
 const protectedSource={...source,properties:[{...p,customName:'Keep'}]};
 assert.equal(observeP6ParcelReshapes(protectedSource,extraction,fit,root(8000000)).rows[0].classification,'protected');
 const fixed={...p,buildingIds:['b']};stampRoadGenerated(fixed,[q]);
 const blocked={...source,properties:[fixed],buildings:[{id:'b',propertyId:'p',geometry:{regions:[{ring:rect(12,2.2,2,1)}]}}]};
 assert.equal(observeP6ParcelReshapes(blocked,extraction,fit,root(8000000)).rows[0].classification,'noCandidate');
});

test('P6 candidate compatibility distinguishes fixed, unresolved, and alternative conflicts',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p=(id,x)=>({id,boundary:rect(x,0,10,10)});
 const option=(x)=>({key:'face',authority:'none',boundary:rect(x,0,10,10)});
 const source={properties:[p('a',0),p('b',20),p('fixed',40),p('unresolved',60)]};
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[
  {id:'a',classification:'reshaped',options:[option(35),option(55),option(15)]},
  {id:'b',classification:'worldPreserved',options:[option(20)]},
  {id:'unresolved',classification:'noCandidate',options:[]}]};
 const before=JSON.stringify([source,reshapes]);
 const result=observeP6ParcelConflicts(source,reshapes,root(8000000));
 assert.equal(result.status,'parcel-conflicts-observed');
 assert.deepEqual(result.rows.map(r=>[r.id,r.index,r.fixedHits,r.unresolvedHits]),[
  ['a',0,['fixed'],[]],['a',1,[],['unresolved']],['a',2,[],[]],['b',0,[],[]]]);
 assert.deepEqual(result.pairs,[{a:['a',2],b:['b',0]}]);
 assert.equal(result.counts.fixedBlocked,1);assert.equal(result.counts.unresolvedContact,1);
 assert.equal(result.selection,'not-performed');assert.equal(JSON.stringify([source,reshapes]),before);
 assert.equal(observeP6ParcelConflicts(source,{...reshapes,rows:[...reshapes.rows,reshapes.rows[0]]},root(8000000)).reason,'invalid-candidate-census');
});

test('P6 cooperative parcel selection backtracks without dropping any candidate-bearing owner',()=>{
 const option=family=>({key:'face',family,authority:'none'});
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[
  {id:'a',options:[option('world-preserved'),option('positive-affine')]},
  {id:'b',options:[option('world-preserved'),option('positive-affine')]},
  {id:'u',options:[]}]};
 const conflicts={status:'parcel-conflicts-observed',authority:'none',unknown:[],rows:[
  {id:'a',index:0,key:'face',fixedHits:[],unresolvedHits:[]},
  {id:'a',index:1,key:'face',fixedHits:[],unresolvedHits:[]},
  {id:'b',index:0,key:'face',fixedHits:[],unresolvedHits:[]},
  {id:'b',index:1,key:'face',fixedHits:[],unresolvedHits:[]}],
  pairs:[{a:['a',0],b:['b',0]},{a:['a',0],b:['b',1]}]};
 const before=JSON.stringify([reshapes,conflicts]);
 const result=observeP6CooperativeParcels(reshapes,conflicts,root(8000000));
 assert.deepEqual(result.selected.map(r=>[r.id,r.index]),[['a',1],['b',0]]);
 assert.deepEqual(result.unresolved,['u']);assert.equal(result.allObservedOwnersCovered,false);
 assert.ok(result.attempts>2);assert.equal(JSON.stringify([reshapes,conflicts]),before);
 const impossible={...conflicts,pairs:[...conflicts.pairs,{a:['a',1],b:['b',0]},{a:['a',1],b:['b',1]}]};
 const refusal=observeP6CooperativeParcels(reshapes,impossible,root(8000000));
 assert.equal(refusal.reason,'no-compatible-combination');assert.deepEqual(refusal.selected,[]);
 const blocked={...conflicts,rows:conflicts.rows.map(r=>r.id==='a'?{...r,unresolvedHits:['u']}:r)};
 assert.equal(observeP6CooperativeParcels(reshapes,blocked,root(8000000)).reason,'blocked-owner');
 assert.equal(observeP6CooperativeParcels(reshapes,{...conflicts,unknown:[{id:'z'}]},root(8000000)).reason,'unknown-context');
 assert.equal(observeP6CooperativeParcels(reshapes,{...conflicts,rows:conflicts.rows.slice(1)},root(8000000)).reason,'missing-compatibility-row');
});

test('P6 same-frontage routes keep the original door, repair generated paths, protect authored access',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p={id:'p',blockId:'old',plotIds:['q'],buildingIds:['b'],frontageRoadId:'r',boundary:rect(5,5,30,25)};
 const q={id:'q',propertyId:'p',blockId:'old',frontageRoadId:'r',boundary:p.boundary};
 stampRoadGenerated(p,[q]);
 const door={x:15,y:10};
 const building={id:'b',blockId:'old',propertyId:'p',plotIds:['q'],frontageRoadId:'r',geometry:{version:1,regions:[{id:'reg',parentId:null,kind:'solid',componentId:'comp',ring:rect(12,10,6,6)}]},components:[{id:'comp',parentId:null,name:'Main'}],entrance:door,orientation:0,accessPath:[door,{x:15,y:0}]};
 stampRoadGenerated(building);
 const face={key:'face',kind:'block',roadIds:['r']};
 const extraction={valid:true,faces:[face],graph:{roadsById:new Map([['r',{id:'r',a:'a',b:'c'}]]),nodesById:new Map([['a',{x:0,y:0}],['c',{x:40,y:0}]])}};
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'p',options:[{key:'face',authority:'none',frontageRoadId:'r',boundary:p.boundary}]}]};
 const cooperative={status:'cooperative-parcels-observed',authority:'none',selected:[{id:'p',index:0,key:'face'}],unresolved:[]};
 const source={properties:[p],plots:[q],buildings:[building]},before=JSON.stringify(source);
 const run=(city,graph=extraction)=>observeP6SameFrontageAccess(city,graph,reshapes,cooperative,root(8000000));
 assert.equal(run(source).rows[0].classification,'retained');
 const moved={...extraction,graph:{...extraction.graph,nodesById:new Map([['a',{x:0,y:1}],['c',{x:40,y:1}]])}};
 const repaired=run(source,moved).rows[0];assert.equal(repaired.classification,'repaired');assert.deepEqual(repaired.route.entrance,door);assert.equal(repaired.route.accessPath.at(-1).y,1);
 const {roadProvenance:removedStamp,...unstampedBuilding}=building;
 assert.ok(removedStamp);
 const authored={...source,buildings:[unstampedBuilding]};
 assert.equal(run(authored,moved).rows[0].classification,'protected');
 const blocked={...source,properties:[p,{id:'obstruction',boundary:rect(0,1.5,40,3)}]};
 assert.equal(run(blocked,moved).rows[0].classification,'blocked');
 assert.equal(JSON.stringify(source),before);
});

test('P6 alternative frontage eligibility is adjacent, generated only and never grants authorization',()=>{
 const ring=[{x:0,y:0},{x:40,y:0},{x:40,y:40},{x:0,y:40}];
 const p={id:'p',blockId:'old',plotIds:['q'],buildingIds:[],frontageRoadId:'r0',boundary:ring};
 const q={id:'q',propertyId:'p',blockId:'old',frontageRoadId:'r0',boundary:ring};
 stampRoadGenerated(p,[q]);
 const face={kind:'block',key:'face',polygon:ring,roadIds:['r0','r1','r2','r3']};
 const roads=new Map(face.roadIds.map(id=>[id,{id,kind:'lane',...(id==='r3'?{boundary:true}:{})}]));
 const extraction={valid:true,faces:[face],graph:{roadsById:roads}};
 const identity={correspondenceValid:true,changed:[{kind:'block',id:'old'}]};
 const fit={status:'property-fit-observed',authority:'none',rows:[{id:'p',oldBlockId:'old',options:[{key:'face'}]}]};
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'p',options:[]}]};
 const access={status:'same-frontage-access-observed',authority:'none',rows:[]};
 const source={properties:[p],plots:[q],buildings:[]},before=JSON.stringify(source);
 const run=(city=source,match=identity)=>observeP6AlternativeFrontages(city,extraction,match,fit,reshapes,access,root(8000000));
 const result=run();assert.equal(result.rows[0].classification,'eligible');assert.deepEqual(result.rows[0].options.map(o=>o.roadId),['r1']);
 assert.equal(result.permission,'not-granted');assert.equal(result.valid,false);
 assert.equal(run({...source,properties:[{...p,customName:'Keep'}]}).rows[0].classification,'protected');
 assert.equal(run(source,{...identity,changed:[]}).rows[0].classification,'unsupported');
 assert.equal(JSON.stringify(source),before);
});

test('P6 fixed building occupancy distinguishes retained geometry, plot references and deferred movement',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p={id:'p',blockId:'old',plotIds:['q1','q2'],buildingIds:['b'],frontageRoadId:'r',boundary:rect(0,0,30,20)};
 const q1={id:'q1',propertyId:'p',blockId:'old',frontageRoadId:'r',boundary:rect(0,0,15,20)};
 const q2={...q1,id:'q2',boundary:rect(15,0,15,20)};
 stampRoadGenerated(p,[q1,q2]);
 const door={x:10,y:5};
 const building={id:'b',blockId:'old',propertyId:'p',plotIds:['q1'],frontageRoadId:'r',geometry:{version:1,regions:[{id:'reg',parentId:null,kind:'solid',componentId:'comp',ring:rect(10,5,4,4)}]},components:[{id:'comp',parentId:null,name:'Main'}],entrance:door,orientation:0,area:16,accessPath:[door,{x:10,y:0}]};
 stampRoadGenerated(building);
 const option={key:'face',authority:'none',frontageRoadId:'r',boundary:p.boundary,plots:[q1,q2]};
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'p',options:[option]}]};
 const cooperative={status:'cooperative-parcels-observed',authority:'none',selected:[{id:'p',index:0,key:'face'}],unresolved:[]};
 const source={properties:[p],plots:[q1,q2],buildings:[building]},before=JSON.stringify(source);
 const run=(r=reshapes,c=cooperative,city=source)=>observeP6FixedBuildings(city,r,c,root(8000000));
 const preserved=run();assert.equal(preserved.rows[0].classification,'fixedPreserved');assert.equal(preserved.rows[0].permission.mode,'rigid');
 const shifted={...reshapes,rows:[{id:'p',options:[{...option,plots:[{...q1,boundary:rect(0,0,12,20)},{...q2,boundary:rect(12,0,18,20)}]}]}]};
 assert.equal(run(shifted).rows[0].classification,'plotReferenceChange');
 const deferred=run(reshapes,{...cooperative,selected:[],unresolved:['p']});assert.equal(deferred.rows[0].classification,'deferred');
 const {roadProvenance:stamp,...authored}=building;assert.ok(stamp);
 assert.equal(run(reshapes,cooperative,{...source,buildings:[authored]}).rows[0].permission.mode,'fixed');
 assert.equal(JSON.stringify(source),before);
});

test('P6 conditional parcel enables rigid translation without authorizing protected buildings',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p={id:'p',blockId:'old',plotIds:['q'],buildingIds:['b'],frontageRoadId:'r0',boundary:rect(10,2,20,12)};
 const q={id:'q',propertyId:'p',blockId:'old',frontageRoadId:'r0',boundary:p.boundary};
 stampRoadGenerated(p,[q]);
 const door={x:13,y:2.2};
 const building={id:'b',blockId:'old',propertyId:'p',plotIds:['q'],frontageRoadId:'r0',geometry:{version:1,regions:[{id:'reg',parentId:null,kind:'solid',componentId:'comp',ring:rect(12,2.2,2,2)}]},components:[{id:'comp',parentId:null,name:'Main'}],entrance:door,orientation:0,area:4,accessPath:[door,{x:13,y:0}]};
 stampRoadGenerated(building);
 const face={kind:'block',key:'face',polygon:rect(0,0,60,40),roadIds:['r0','r1','r2','r3']};
 const extraction={valid:true,faces:[face],graph:{roadsById:new Map(face.roadIds.map(id=>[id,{id,kind:'lane'}]))}};
 const fit={status:'property-fit-observed',authority:'none',rows:[{id:'p',oldBlockId:'old',options:[{key:'face',originalFrontagePresent:true}]}]};
 const cooperative={status:'cooperative-parcels-observed',authority:'none',selected:[],unresolved:['p']};
 const source={properties:[p],plots:[q],buildings:[building]},before=JSON.stringify(source);
 const reshapes=observeP6ParcelReshapes(source,extraction,fit,root(8000000));
 assert.equal(reshapes.rows[0].options.length,0);assert.ok(reshapes.rows[0].conditionalOptions.length>0);
 const fixed=observeP6FixedBuildings(source,reshapes,cooperative,root(8000000));
 const result=observeP6RigidTranslations(source,reshapes,fixed,root(8000000));
 assert.equal(result.rows[0].classification,'placementObserved');
 const moved=result.rows[0].witness.buildings[0];assert.equal(moved.area,4);assert.deepEqual(moved.occupiedPlotIds,['q']);assert.equal(moved.transform.angle,0);assert.equal(result.rows[0].witness.phase,'translation');assert.equal(result.rows[0].rotationAttempts,0);
 assert.equal(result.rows[0].witness.access,'not-verified');assert.equal(JSON.stringify(source),before);
 const w=result.rows[0].witness;
 const extended={status:'relocation-extension-observed',authority:'none',selected:[{id:'p',kind:'relocated',index:w.optionIndex,key:w.key}],unresolved:[]};
 const graph={...extraction.graph,roadsById:new Map([['r0',{id:'r0',a:'a',b:'z',kind:'lane'}]]),nodesById:new Map([['a',{x:0,y:0}],['z',{x:60,y:0}]])};
 const access=observeP6RelocatedAccess(source,{...extraction,graph},reshapes,result,extended,root(8000000));
 assert.equal(access.status,'relocated-access-observed');assert.equal(access.relocatedCounts.repaired,1);
 assert.deepEqual(access.rows[0].route.entrance,moved.entrance);assert.equal(access.rows[0].route.accessPath.at(-1).y,0);
 assert.deepEqual(access.propertiesWithAllRoutes,['p']);assert.equal(JSON.stringify(source),before);
 const tampered={...result,rows:[{...result.rows[0],witness:{...w,buildings:[{...moved,area:moved.area+1}]}}]};
 assert.equal(observeP6RelocatedAccess(source,{...extraction,graph},reshapes,tampered,extended,root(8000000)).reason,'rigid-witness-mismatch');

 const {roadProvenance:stamp,...authored}=building;assert.ok(stamp);
 const protectedSource={...source,buildings:[authored]};
 assert.equal(observeP6ParcelReshapes(protectedSource,extraction,fit,root(8000000)).rows[0].conditionalOptions.length,0);
 assert.equal(observeP6RigidTranslations(protectedSource,reshapes,fixed,root(8000000)).rows[0].classification,'protected');
});

test('P6 rigid fallback rotates an otherwise too-wide building without scaling',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const p={id:'p',blockId:'old',plotIds:['q'],buildingIds:['b'],frontageRoadId:'r',boundary:rect(0,0,20,20)};
 const q={id:'q',propertyId:'p',blockId:'old',frontageRoadId:'r',boundary:p.boundary};stampRoadGenerated(p,[q]);
 const door={x:10,y:8};
 const building={id:'b',blockId:'old',propertyId:'p',plotIds:['q'],frontageRoadId:'r',geometry:{version:1,regions:[{id:'reg',parentId:null,kind:'solid',componentId:'comp',ring:rect(4,8,12,4)}]},components:[{id:'comp',parentId:null,name:'Main'}],entrance:door,orientation:0,area:48,accessPath:[door,{x:10,y:0}]};
 stampRoadGenerated(building);
 const boundary=rect(7,3,6,14),option={key:'face',authority:'none',requiresRigidPlacement:true,frontageRoadId:'r',boundary,plots:[{id:'q',boundary}]};
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'p',options:[],conditionalOptions:[option]}]};
 const cooperative={status:'cooperative-parcels-observed',authority:'none',selected:[],unresolved:['p']};
 const source={properties:[p],plots:[q],buildings:[building]},before=JSON.stringify(source);
 const fixed=observeP6FixedBuildings(source,reshapes,cooperative,root(8000000));
 const result=observeP6RigidTranslations(source,reshapes,fixed,root(8000000)),row=result.rows[0];
 assert.equal(row.classification,'placementObserved');assert.equal(row.witness.phase,'rotation');assert.ok(row.rotationAttempts>0);
 const placed=row.witness.buildings[0];assert.ok(Math.abs(Math.abs(placed.transform.angle)-Math.PI/2)<1e-6);
 assert.ok(Math.abs(placed.area-building.area)<1e-6);assert.ok(shapeContained(placed.geometry.regions[0].ring,boundary));assert.deepEqual(placed.occupiedPlotIds,['q']);
 assert.equal(JSON.stringify(source),before);assert.deepEqual(observeP6RigidTranslations(source,reshapes,fixed,root(8000000)),result);
});

test('P6 combined relocation compatibility retains unresolved obstacles and rejects overlapping proposals',()=>{
 const rect=(x,y,w,d)=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
 const source={properties:[{id:'a',buildingIds:[],frontageRoadId:'r',boundary:rect(0,0,10,10)},{id:'b',buildingIds:['house'],frontageRoadId:'r',boundary:rect(20,0,10,10)},{id:'u',buildingIds:[],frontageRoadId:'r',boundary:rect(40,0,10,10)}]};
 const ordinary={key:'face',family:'world-preserved',authority:'none',boundary:source.properties[0].boundary};
 const conditional=x=>({key:'face',family:'positive-affine',authority:'none',requiresRigidPlacement:true,frontageRoadId:'r',boundary:rect(x,0,10,10)});
 const run=x=>{
  const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'a',options:[ordinary]},{id:'b',options:[],conditionalOptions:[conditional(x)]},{id:'u',options:[]}]};
  const witness={optionIndex:0,key:'face',authority:'none',access:'not-verified',buildings:[{id:'house',authority:'none',geometry:{regions:[{ring:rect(x+1,1,2,2)}]}}]};
  const rigid={status:'rigid-translations-observed',authority:'none',rows:[{id:'a',witness:null},{id:'b',classification:'placementObserved',witness},{id:'u',witness:null}]};
  const before=JSON.stringify([source,reshapes,rigid]),result=observeP6RelocationCompatibility(source,reshapes,rigid,root(8000000));
  assert.equal(JSON.stringify([source,reshapes,rigid]),before);return result;
 };
 const good=run(22);assert.equal(good.counts.selectedRelocated,1);assert.equal(good.counts.selectedOrdinary,1);assert.deepEqual(good.cooperative.unresolved,['u']);assert.equal(good.landVerified,false);
 const pair=run(5);assert.equal(pair.counts.relocationPairConflicts,1);assert.equal(pair.cooperative.selection,'no-selection');
 const unresolved=run(42);assert.equal(unresolved.counts.relocationUnresolvedContact,1);assert.equal(unresolved.cooperative.reason,'blocked-owner');assert.deepEqual(unresolved.cooperative.selected,[]);
});

test('P6 monotonic relocation extension preserves ordinary choices and unresolved original boundaries',()=>{
 const rect=(x)=>[{x,y:0},{x:x+10,y:0},{x:x+10,y:10},{x,y:10}];
 const p=(id,x,buildingIds=[])=>({id,buildingIds,frontageRoadId:'r',boundary:rect(x)});
 const source={properties:[p('a',0),p('b',20,['house-b']),p('c',40,['house-c']),p('u',80)]};
 const ordinaryOption={key:'face',family:'world-preserved',authority:'none',boundary:rect(0)};
 const option=x=>({key:'face',authority:'none',requiresRigidPlacement:true,frontageRoadId:'r',boundary:rect(x)});
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'a',options:[ordinaryOption]},{id:'b',options:[],conditionalOptions:[option(40)]},{id:'c',options:[],conditionalOptions:[option(60)]},{id:'u',options:[]}]};
 const witness=(id,x)=>({optionIndex:0,key:'face',authority:'none',access:'not-verified',buildings:[{id:'house-'+id,authority:'none',geometry:{regions:[{ring:rect(x)}]}}]});
 const rigid={status:'rigid-translations-observed',authority:'none',rows:[{id:'a',witness:null},{id:'b',classification:'placementObserved',witness:witness('b',40)},{id:'c',classification:'placementObserved',witness:witness('c',60)},{id:'u',witness:null}]};
 const ordinary={status:'cooperative-parcels-observed',authority:'none',selection:'compatible-candidate-bearing-subset',selected:[{id:'a',index:0,key:'face'}]};
 const before=JSON.stringify([source,reshapes,rigid,ordinary]);
 const compatibility=observeP6RelocationCompatibility(source,reshapes,rigid,root(8000000));
 const result=observeP6RelocationExtension(source,reshapes,rigid,ordinary,compatibility,root(8000000));
 assert.deepEqual(result.counts,{ordinary:1,relocated:2,unresolved:1});assert.deepEqual(result.selected.map(s=>s.id),['a','c','b']);assert.deepEqual(result.unresolved,['u']);assert.equal(result.passes,2);
 const blocked={...source,properties:[...source.properties,p('fixed',60)]};
 const noExtension=observeP6RelocationExtension(blocked,reshapes,rigid,ordinary,observeP6RelocationCompatibility(blocked,reshapes,rigid,root(8000000)),root(8000000));
 assert.deepEqual(noExtension.counts,{ordinary:1,relocated:0,unresolved:3});assert.deepEqual(noExtension.blockers.map(r=>[r.id,r.blockers]),[['b',['c']],['c',['fixed']]]);
 assert.equal(JSON.stringify([source,reshapes,rigid,ordinary]),before);
 assert.equal(result.landVerified,false);assert.equal(result.access,'not-verified');
});

test('P6 whole-project independent gate accepts legacy positive control and rejects forged complete assembly',async()=>{
 const project=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 const ids=['RD-0113','RD-0114'],offset={x:.05,y:0},before=JSON.stringify(project);
 const op=normalizeSpatialRoadGroup(project,1,ids,offset);
 const legacy=prepareRoadGroupReflowB1(project,ids,offset);
 assert.ok(legacy.candidateProject,JSON.stringify(legacy.unresolved));
 const assembly={status:'candidate-assembled',authority:'none',valid:false,landVerified:false,candidate:legacy.candidateProject.city};
 const control=await verifyP6AssembledRoadCity(project,op,assembly,root(8000000));
 assert.equal(control.status,'verified-detached-road-movement');assert.ok(control.counts.modified>0);assert.equal(control.counts.retired,0);
 const forged=structuredClone(assembly);forged.candidate.roads[0].opaque='unauthorized';
 await assert.rejects(verifyP6AssembledRoadCity(project,op,forged,root(8000000)),/preservation refused/);
 const wrongIntent=normalizeSpatialRoadGroup(project,1,ids,{x:.06,y:0});
 await assert.rejects(verifyP6AssembledRoadCity(project,wrongIntent,assembly,root(8000000)));
 await assert.rejects(verifyP6AssembledRoadCity(project,op,{...assembly,candidate:null},root(8000000)),/Complete detached/);
 await assert.rejects(verifyP6AssembledRoadCity(project,op,assembly,root(1)),LareBudgetExceeded);
 assert.equal(JSON.stringify(project),before);
 console.log('P6_WHOLE_CITY_GATE_CONTROL '+JSON.stringify({status:control.status,counts:control.counts,source:'legacy-positive-control-not-P6-recovery',authority:'none'}));
});
for(const f of [
 {label:'planned-small',seed:'c2-planned',morphology:'planned',ids:['RD-0113','RD-0114'],offset:{x:.05,y:0}},
 {label:'linear-small',seed:'b1-linear',morphology:'linear',irregularProperties:true,ids:['RD-0122','RD-0123'],offset:{x:1,y:1}}
])test('P6 first actual road movement qualification '+f.label,async()=>{
 const project=createProject({seed:f.seed,size:'small',morphology:f.morphology,...(f.irregularProperties?{irregularProperties:true}:{})});
 const before=JSON.stringify(project),b=root(8000000);
 const result=await qualifyP6RoadMovement(project,1,f.ids,f.offset,b);
 assert.equal(result.authority,'none');assert.ok(b.snapshot().work<=8000000);assert.ok(b.snapshot().expansions<=32768);
 if(f.label==='planned-small')assert.equal(result.status,'verified-detached-road-movement',JSON.stringify(result));
 if(result.status==='verified-detached-road-movement'){
  assert.equal(result.landVerified,true);assert.ok(result.counts.modified>0);assert.equal(result.counts.added,0);assert.equal(result.counts.retired,0);
  assert.ok(result.delta.modified.some(row=>row.collection==='nodes'||row.ref?.collection==='nodes'));
 }else{assert.equal(result.status,'refused');assert.equal(result.landVerified,false);assert.equal(result.delta,null);assert.ok(result.reason);}
 assert.equal(JSON.stringify(project),before);
 console.log('P6_ACTUAL_MOVEMENT '+JSON.stringify({label:f.label,status:result.status,stage:result.stage,reason:result.reason,details:result.details??null,counts:result.counts??null,assemblyCounts:result.assemblyCounts??null,jointCounts:result.jointCounts??null,stats:result.stats,authority:'none'}));
});

test('P6 joint arrangement changes ordinary choice to admit a rigid relocation without dropping any owner',()=>{
 const rect=x=>[{x,y:0},{x:x+10,y:0},{x:x+10,y:10},{x,y:10}];
 const source={properties:[{id:'a',boundary:rect(0)},{id:'b',boundary:rect(20)}]};
 const option=(x,family='positive-affine')=>({key:'face',authority:'none',family,boundary:rect(x)});
 const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[
  {id:'a',options:[option(0,'world-preserved'),option(10)],conditionalOptions:[]},
  {id:'b',options:[],conditionalOptions:[{...option(0),requiresRigidPlacement:true}]}]};
 const w={optionIndex:0,key:'face',authority:'none',access:'not-verified'};
 const rigid={status:'rigid-translations-observed',authority:'none',rows:[{id:'a',witnesses:[]},{id:'b',witnesses:[w]}]};
 const before=JSON.stringify([source,reshapes,rigid]),result=selectP6JointArrangement(source,reshapes,rigid,root(8000000));
 assert.equal(result.complete,true);assert.equal(result.selected.find(r=>r.id==='a').index,1);
 assert.equal(result.selected.find(r=>r.id==='b').kind,'relocated');assert.deepEqual(result.chosenWitnesses,[{id:'b',witness:w}]);
 const blocked={...source,properties:[...source.properties,{id:'fixed',boundary:rect(0)}]};
 const refused=selectP6JointArrangement(blocked,reshapes,rigid,root(8000000));assert.equal(refused.complete,false);assert.deepEqual(refused.selected,[]);
 assert.equal(JSON.stringify([source,reshapes,rigid]),before);
});

test('P6 focused collective search expands unresolved block and candidate-face neighbors only',()=>{
 const fit={rows:[
 {id:'a',oldBlockId:'A',options:[{key:'X'}]},
 {id:'b',oldBlockId:'A',options:[{key:'Y'}]},
 {id:'c',oldBlockId:'B',options:[{key:'X'}]},
 {id:'d',oldBlockId:'C',options:[{key:'Z'}]}]};
 const extension={unresolved:['a']},before=JSON.stringify([fit,extension]);
 assert.deepEqual([...focusP6JointOwners(fit,extension,root(8000000))],['a','b','c']);
 assert.equal(focusP6JointOwners(fit,{unresolved:[]},root(8000000)).size,0);
 assert.throws(()=>focusP6JointOwners(fit,extension,root(1)),LareBudgetExceeded);
 assert.equal(JSON.stringify([fit,extension]),before);
});

test('P6 alternative frontage requires explicit operation permission and retains strict recovery',async()=>{
 const project=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 const ids=['RD-0113','RD-0114'],offset={x:.05,y:0},before=JSON.stringify(project),op=normalizeSpatialRoadGroup(project,1,ids,offset);
 assert.equal(tryP6AlternativeFrontageAssembly(project,op,null,null,null,root(8000000)).reason,'alternative-frontage-not-authorized');
 const result=await qualifyP6RoadMovement(project,1,ids,offset,root(8000000),{permissions:{alternativeFrontage:true}});
 assert.equal(result.status,'verified-detached-road-movement',JSON.stringify(result));
 assert.equal(result.counts.retired,0);assert.equal(result.counts.added,0);
 assert.equal(result.operation.permissions.alternativeFrontage,true);assert.equal(result.frontageDetails,null);
 const denied=await qualifyP6RoadMovement(project,1,ids,offset,root(8000000),{permissions:{destruction:true}});
 assert.equal(denied.status,'refused');assert.equal(denied.delta,null);
 assert.equal(JSON.stringify(project),before);
});
test('P6 permitted linear frontage fallback records complete movement or bounded refusal',async()=>{
 const project=createProject({seed:'b1-linear',size:'small',morphology:'linear',irregularProperties:true});
 const before=JSON.stringify(project),b=root(8000000);
 const result=await qualifyP6RoadMovement(project,1,['RD-0122','RD-0123'],{x:1,y:1},b,{permissions:{alternativeFrontage:true}});
 assert.equal(result.authority,'none');assert.ok(b.snapshot().work<=8000000);assert.ok(b.snapshot().expansions<=32768);
 if(result.status==='verified-detached-road-movement'){assert.equal(result.counts.added,0);assert.equal(result.counts.retired,0);assert.equal(result.landVerified,true);}
 else{assert.equal(result.status,'refused');assert.equal(result.delta,null);assert.ok(result.reason);}
 assert.equal(JSON.stringify(project),before);
 console.log('P6_FRONTAGE_MOVEMENT '+JSON.stringify({status:result.status,stage:result.stage,reason:result.reason,details:result.details??null,frontageDetails:result.frontageDetails??null,counts:result.counts??null,stats:result.stats,authority:'none'}));
});

test('P6 recovered dry city survives real project save/load; deterministic replay rejects stale and forged witnesses',async()=>{
 const project=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 const ids=['RD-0113','RD-0114'],offset={x:.05,y:0},before=JSON.stringify(project);
 // Independent qualification repetitions each own a full existing root;
 // none increases the allowance of a single recovery invocation.
 const first=await qualifyP6RoadMovement(project,1,ids,offset,root(8000000));
 const second=await qualifyP6RoadMovement(project,1,ids,offset,root(8000000));
 assert.equal(first.status,'verified-detached-road-movement',JSON.stringify(first));
 assert.deepEqual(second,first);
 const candidate=await verifySpatialStrictRoadWitness(project,first.operation,first.delta,root(8000000));
 const loaded=roundTripProjectDocument(candidate).project;
 assert.equal(JSON.stringify(loaded),JSON.stringify(candidate));
 assert.equal(loaded.schemaVersion,11);
 assert.deepEqual(loaded.identityAllocation,project.identityAllocation);
 for(const key of ['nodes','roads','blocks','properties','plots','buildings','openSpaces']){
  assert.deepEqual(loaded.city[key].map(x=>x.id),project.city[key].map(x=>x.id),key);
 }
 const acceptedReloaded=roundTripProjectDocument(project).project;
 const replay=await verifySpatialStrictRoadWitness(acceptedReloaded,first.operation,first.delta,root(8000000));
 assert.equal(JSON.stringify(replay),JSON.stringify(loaded));
 const stale=normalizeSpatialRoadGroup(project,2,ids,offset);
 await assert.rejects(()=>verifySpatialStrictRoadWitness(project,stale,first.delta,root(8000000)));
 const different=normalizeSpatialRoadGroup(project,1,ids,{x:.06,y:0});
 await assert.rejects(()=>verifySpatialStrictRoadWitness(project,different,first.delta,root(8000000)));
 const forged=structuredClone(first.delta);
 const moved=forged.modified.find(row=>row.ref.collection==='nodes');
 assert.ok(moved);moved.record.x+=.1;
 await assert.rejects(()=>verifySpatialStrictRoadWitness(project,first.operation,forged,root(8000000)));
 const tampered=structuredClone(project);tampered.city.name+=' altered';
 await assert.rejects(()=>verifySpatialStrictRoadWitness(tampered,first.operation,first.delta,root(8000000)));
 await assert.rejects(()=>verifySpatialStrictRoadWitness(project,first.operation,first.delta,root(1)),LareBudgetExceeded);
 for(const permissions of [{uniformScaling:true},{destruction:true},{regeneration:true}]){
  const result=await qualifyP6RoadMovement(project,1,ids,offset,root(8000000),{permissions});
  assert.equal(result.status,'refused');assert.equal(result.delta,null);assert.equal(result.authority,'none');
 }
 assert.equal(JSON.stringify(project),before);
 console.log('P6_PERSISTENCE_SAFETY '+JSON.stringify({kind:'dry',modified:first.counts.modified,deterministic:true,saveLoad:true,replayAfterReload:true,negativeControls:8,authority:'none'}));
});

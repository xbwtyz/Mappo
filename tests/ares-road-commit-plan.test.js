import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {SecureIdentityHost} from '../src/core/secure-identity-host.js';
import {parseAllocatedIdentity} from '../src/core/identity-allocation.js';
import {verifyIdentityAdditions} from '../src/core/identity-verification.js';
import {validateStoredProject} from '../src/data/project-validation.js';
import {defaultWorkspace,roundTripProjectDocument,copyJson} from '../src/data/project-format.js';
import {reconcileRoadWorkspace,reconcileRoadBoundaryWorkspace} from '../src/editor/road-workspace.js';
import {prepareAresRoadCommitPlan} from '../src/editor/ares-road-commit-plan.js';
import {recoverAresDetachedCity} from '../scripts/development/research/ares-p7-browser-recovery.mjs';
import {replayAresDetachedCity} from '../scripts/development/research/ares-p7-detached-replay.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';

const profile={trialWork:16000000,experimental:false};
async function replay(project,view,roadIds,offset,destruction){
 const input={version:1,research:true,operation:{sessionId:view.context.projectId+':ares:1',
  revision:view.context.revision,selectedRoadIds:roadIds,offset,permissions:{destruction}},budgetProfile:profile};
 const found=await recoverAresDetachedCity(project,input);
 const checked=await replayAresDetachedCity(project,input,JSON.parse(aresReplayJson(found)));
 assert.equal(checked.status,'verified-detached-candidate',checked.reason??found.reason);
 return {found,checked};
}
test('host allocation preflight for a preserving ARES result is detached and allocates nothing',async()=>{
 const host=new SecureIdentityHost();host.adopt(createProject({seed:'c2-planned',size:'small',morphology:'planned'}));
 const view=host.view(),before=JSON.stringify(view.project),result=await replay(view.project,view,['RD-0113','RD-0114'],{x:.05,y:0},false);
 const plan=prepareAresRoadCommitPlan(view,result.checked.candidate);
 assert.equal(plan.identityMap.length,0);
 assert.deepEqual(plan.candidate.identityAllocation,view.project.identityAllocation);
 assert.equal(JSON.stringify(plan.candidate),JSON.stringify(result.checked.candidate));
 assert.equal(plan.boundaryChanged,false);assert.equal(host.view(),view);assert.equal(JSON.stringify(view.project),before);
 assert.equal(host.view().history.length,0);
});
test('real structural ARES witness is rekeyed into separate strict host reservations and remains portable',{timeout:240000},async()=>{
 const f=materializeFreshBoundaryCase('p7:fresh:p6-linear-01'),op=f.context.operation,host=new SecureIdentityHost();
 host.adopt(f.project);
 const view=host.view(),before=JSON.stringify(view.project);
 // Use the actual replay transport on the accepted host snapshot; do not
 // substitute the generator object for the accepted serialization.
 const {found,checked}=await replay(view.project,view,op.editedRefs.map(r=>r.id),op.geometry.offset,true);
 assert.equal(found.status,'verified-detached-structural-city',found.reason);
 const plan=prepareAresRoadCommitPlan(view,checked.candidate);
 assert.ok(plan.structuralRequests.length>0&&plan.landRequests.length>0);
 assert.ok(plan.identityMap.every(r=>parseAllocatedIdentity(r.id).namespace===view.context.namespace));
 assert.equal(Object.keys(plan.candidate.identityAllocation.namespaces).length,1);
 assert.ok(plan.identityMap.every(r=>plan.candidate.city[r.collection].some(row=>row.id===r.id)&&
  !plan.candidate.city[r.collection].some(row=>row.id===r.prior)));
 const nodeMap=new Map(plan.identityMap.filter(r=>r.type==='node').map(r=>[r.prior,r.id]));
 const propertyMap=new Map(plan.identityMap.filter(r=>r.type==='property').map(r=>[r.prior,r.id]));
 const framed=checked.candidate.city.properties.filter(r=>nodeMap.has(r.frame?.origin?.id));
 assert.ok(framed.length>0,'Structural fixture must exercise provisional frame origins');
 for(const row of framed){
  const next=plan.candidate.city.properties.find(r=>r.id===(propertyMap.get(row.id)??row.id));
  assert.deepEqual(next.frame.origin,{...row.frame.origin,id:nodeMap.get(row.frame.origin.id)});
 }
 const opaque=copyJson(checked.candidate);
 opaque.city.properties[0].unrecognizedIdentityMetadata=framed[0].frame.origin.id;
 assert.throws(()=>prepareAresRoadCommitPlan(view,opaque),/Unsupported provisional ARES identity at city.properties/);
 assert.deepEqual(plan,prepareAresRoadCommitPlan(view,checked.candidate));
 validateStoredProject(plan.candidate);
 const originalWorkspace=defaultWorkspace(view.project);
 const workspace=reconcileRoadBoundaryWorkspace(reconcileRoadWorkspace(originalWorkspace,view.project.city,plan.candidate.city),view.project.city,plan.candidate.city);
 const dirty={...originalWorkspace,editor:{...originalWorkspace.editor,dirty:true}};
 assert.equal(reconcileRoadBoundaryWorkspace(dirty,view.project.city,plan.candidate.city),dirty);
 const canonical=roundTripProjectDocument(plan.candidate,workspace);
 assert.equal(JSON.stringify(canonical.project),JSON.stringify(plan.candidate));
 assert.equal(host.view(),view);assert.equal(JSON.stringify(view.project),before);assert.equal(view.history.length,0);
 const transaction={family:'road',operation:'ares-road-recovery',label:'ARES',targetIds:op.editedRefs.map(r=>r.id)};
 const command={requests:plan.landRequests,receipt:plan.landReceipt,candidateCity:plan.candidate.city,
  aresCommit:{structuralRequests:plan.structuralRequests,structuralReceipt:plan.structuralReceipt},
  transaction,validateDomain:()=>true};
 assert.throws(()=>host.commit({...command,aresCommit:undefined}),/two-stage reservation/);
 assert.throws(()=>host.commit({...command,transaction:{...transaction,operation:'road-reflow'}}),/two-stage reservation/);
 const tampered=copyJson(plan.structuralReceipt);tampered.binding.revision++;
 assert.throws(()=>host.commit({...command,aresCommit:{...command.aresCommit,structuralReceipt:tampered}}),/Stale/);
 assert.throws(()=>host.commit({...command,validateDomain:()=>false}),/domain validation refused/);
 assert.equal(host.view(),view);assert.equal(view.history.length,0);
 const bad=copyJson(checked.candidate);bad.options.center={x:0,y:0};
 assert.throws(()=>prepareAresRoadCommitPlan(view,bad),/protected project metadata/);
});

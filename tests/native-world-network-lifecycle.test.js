import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwChooseAccessRecoveryCollection,nwInventoryAccessRecovery} from '../src/native/world-access-recovery.js';
import {nwNormalizeCoordinated,nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta,nwChooseGroupCandidate,nwBuildReviewedGroup} from '../src/native/world-coordinator.js';
import {nwBuildTranslation} from '../src/native/world-transformation.js';
import {nwStageGroupAccessRecovery,nwBuildGroupTranslation} from '../src/native/world-group-translation.js';
import {nwVerifyGroupDelta} from '../src/native/world-group-delta.js';
import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
const meter=()=>nwCreateStructureMeter(),bytes=nwCanonicalWorldBytes,code=c=>e=>e.diagnostic?.code===c;
const entities=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
function fixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const base=h.generate({preset:'small',seed:42,name:'Infrastructure Accord'}).document.project;
 return {h,base,roads:entities(base,'road')};
}
const approve=r=>r.effects.map(e=>e.id);
test('U-08A network group lifecycle fixed replay independently proves all endpoints and consumer effects',()=>{
 const {base,roads}=fixture(),q={operation:'group-translate',targetIds:roads.map(e=>e.id),dx:0,dy:1,allowAccessLoss:true};
 const stage=(p,m)=>nwStageGroupAccessRecovery(p,q,m),build=(p,m)=>nwBuildGroupTranslation(p,q,m);
 const inventory=nwInventoryAccessRecovery(base,stage(base,meter()),meter());
 assert.equal(inventory.length,entities(base,'building').length);
 const chosen=nwChooseAccessRecoveryCollection(base,stage,build,meter(),true);
 const p=chosen.proposal.project,plan=chosen.plan;
 assert.equal(plan.rows.length,inventory.length);
 assert.deepEqual(bytes(nwBuildReviewedGroup(base,q,plan).project),bytes(p));
 assert.deepEqual(nwVerifyGroupDelta(base,p,q,plan,chosen.proposal.effects),chosen.proposal.effects);
 assert.throws(()=>nwBuildReviewedGroup(base,{...q,allowAccessLoss:false},plan),code('CONSENT_REQUIRED'));
 for(const j of entities(base,'junction'))assert.deepEqual(get(p,j.id).geometry.position,{...j.geometry.position,y:j.geometry.position.y+1});
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:inventory[0].pathId,aspect:'existence'});
 assert.throws(()=>nwBuildReviewedGroup(locked,q,plan),code('AUTHORITY_RESTRICTION'));
 const altered=structuredClone(p);get(altered,entities(base,'junction')[0].id).geometry.position.y+=.1;
 assert.throws(()=>nwVerifyGroupDelta(base,altered,q,plan,chosen.proposal.effects));
});
test('U-08A single road and junction opt-in uses existing exact geometry and review consent',()=>{
 for(const kind of ['road','junction']){
  const {h,base,roads}=fixture(),road=roads[0],target=kind==='road'?road:get(base,road.payload.endId);
  const q={targetId:target.id,dx:0,dy:1,allowClearance:false,allowAccessLoss:true};
  const r=h.previewCoordinated(q),before=h.view();
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');
  assert.throws(()=>h.applyMove(r,approve(r).slice(1)),code('CONSENT_REQUIRED'));assert.equal(h.view(),before);
  const fresh=h.previewCoordinated(q),p=h.applyMove(fresh,approve(fresh)).document.project;
  for(const id of kind==='road'?[road.payload.startId,road.payload.endId]:[target.id])assert.equal(get(p,id).geometry.position.y,get(base,id).geometry.position.y+1);
  assert.deepEqual(entities(p,'building'),entities(base,'building'));nwValidateRelationships(p,meter());
  const undone=h.undo().document.project;assert.deepEqual(undone.world.entities,base.world.entities);assert.deepEqual(undone.world.relations,base.world.relations);assert.deepEqual(undone.world.policies,base.world.policies);
  assert.deepEqual(bytes(h.redo().document.project),bytes(p));
 }
});
test('U-08A network group 250 metre movement has exact connected or disconnected outcomes',t=>{
 const {h,base,roads}=fixture(),q={operation:'group-translate',targetIds:roads.map(e=>e.id),dx:0,dy:250,allowAccessLoss:true},r=h.previewGroup(q);
 const p=h.applyMove(r,approve(r)).document.project;
 const lost=entities(base,'building').filter(b=>!p.world.relations.some(x=>x.kind==='access-binding'&&x.sourceId===b.id)).map(b=>b.id).sort();
 assert.deepEqual(lost,r.connectivity.authorizedLossIds);
 for(const j of entities(base,'junction'))assert.equal(get(p,j.id).geometry.position.y,j.geometry.position.y+250);
 assert.deepEqual(entities(p,'building'),entities(base,'building'));nwValidateRelationships(p,meter());
 const undone=h.undo().document.project;assert.deepEqual(undone.world.entities,base.world.entities);assert.deepEqual(undone.world.relations,base.world.relations);assert.deepEqual(undone.world.policies,base.world.policies);
 assert.deepEqual(bytes(h.redo().document.project),bytes(p));
 t.diagnostic(JSON.stringify({strategy:r.strategy,metres:250,connected:entities(base,'building').length-lost.length,disconnected:lost.length,reviewWork:h.attemptWork().review.spent,applyWork:h.attemptWork().apply.spent}));
});
test('U-08A mixed network rotation keeps co-moving roots and routes when valid',()=>{
 const {h,base}=fixture(),ids=base.world.entities.filter(e=>['building','parcel','road','junction'].includes(e.kind)).map(e=>e.id);
 const q={operation:'rotate',targetIds:ids,angleDegrees:10,allowAccessLoss:true},r=h.previewRotation(q),p=h.applyMove(r,approve(r)).document.project;
 assert.deepEqual(r.connectivity.authorizedLossIds,[]);assert.equal(r.effects.filter(e=>e.action==='retire').length,0);
 assert.deepEqual(p.world.allocation,base.world.allocation);nwValidateRelationships(p,meter());
 const undone=h.undo().document.project;assert.deepEqual(undone.world.entities,base.world.entities);assert.deepEqual(undone.world.relations,base.world.relations);assert.deepEqual(undone.world.policies,base.world.policies);assert.deepEqual(bytes(h.redo().document.project),bytes(p));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwStageScaleRoots} from '../src/native/world-scale.js';
import {nwChooseScale,nwBuildReviewedScale,nwVerifyReviewedScaleDelta} from '../src/native/world-scale-edit.js';
import {nwChooseRotation,nwBuildReviewedRotation,nwVerifyReviewedRotationDelta} from '../src/native/world-rotation-edit.js';
import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
const meter=()=>nwCreateStructureMeter(),code=c=>e=>e.diagnostic?.code===c;
function fixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const base=h.generate({preset:'small',seed:42,name:'Freedom of Transformation'}).document.project;
 const north=base.world.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0),first=north[0];
 const roadId=b=>{const r=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);return base.world.relations.find(e=>e.kind==='connection'&&e.sourceId===r.targetId).targetId;};
 const neighbor=north.find(b=>b.id!==first.id&&roadId(b)===roadId(first));
 return {h,base,first,neighbor,north};
}
const get=(p,id)=>p.world.entities.find(e=>e.id===id),apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
test('U-07 exact blocked pocket resize: permissive fallback preserves requested affine roots and history',()=>{
 const {h,base,first,neighbor}=fixture(),factor=.5,t=first.geometry.transform,n=neighbor.geometry.transform;
 const top=Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y)),x=n.x+neighbor.payload.ports[0].point.x-first.payload.ports[0].point.x*factor,y=n.y+top+.1;
 const q={operation:'scale',mode:'resize',targetIds:[first.id],factor,pivot:{x:(x-factor*t.x)/(1-factor),y:(y-factor*t.y)/(1-factor)}};
 const before=h.view();assert.throws(()=>h.previewScale(q),code('NO_VERIFIED_CANDIDATE'));assert.equal(h.view(),before);
 const i={...q,allowAccessLoss:true},r=h.previewScale(i);
 assert.equal(r.strategy,'access-lifecycle-collection');assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[first.id]});
 const expected=get(nwStageScaleRoots(base,i,meter()).project,first.id);
 assert.throws(()=>h.applyMove(r,r.effects.slice(1).map(e=>e.id)),code('CONSENT_REQUIRED'));assert.equal(h.view(),before);
 const accepted=apply(h,h.previewScale(i));assert.deepEqual(get(accepted,first.id),expected);nwValidateRelationships(accepted,meter());
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(accepted));
});
test('U-07 fixed scale collection plan refuses unapproved loss and unrelated mutation',()=>{
 const {base,first,neighbor}=fixture(),factor=.5,t=first.geometry.transform,n=neighbor.geometry.transform;
 const x=n.x+neighbor.payload.ports[0].point.x-first.payload.ports[0].point.x*factor,y=n.y+Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y))+.1;
 const q={operation:'scale',mode:'resize',targetIds:[first.id],factor,pivot:{x:(x-factor*t.x)/(1-factor),y:(y-factor*t.y)/(1-factor)},allowAccessLoss:true};
 const chosen=nwChooseScale(base,q,meter());assert.equal(chosen.plan.strategy,'access-lifecycle-collection');
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildReviewedScale(base,q,chosen.plan,meter()).project),nwCanonicalWorldBytes(chosen.proposal.project));
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,chosen.proposal.project,q,chosen.plan,chosen.proposal.effects,meter()),chosen.proposal.effects);
 assert.throws(()=>nwBuildReviewedScale(base,{...q,allowAccessLoss:false},chosen.plan,meter()),code('CONSENT_REQUIRED'));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:first.id,aspect:'geometry'});
 assert.throws(()=>nwChooseScale(locked,q,meter()),code('AUTHORITY_RESTRICTION'));
});
test('U-07 arbitrary rotation and oblique world/local resize maintain exact stage geometry',()=>{
 const {h,first}=fixture(),id=first.id;
 for(const angleDegrees of [17,73,-39]){
  const before=h.view(),q={operation:'rotate',targetIds:[id],angleDegrees,allowAccessLoss:true},r=h.previewRotation(q);
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(h.view(),before);const after=apply(h,r);nwValidateRelationships(after,meter());
 }
 for(const axisSpace of ['local',null]){
  const p=h.view().document.project,q={operation:'scale',mode:'resize',targetIds:[id],factorX:.8,factorY:.9,...(axisSpace?{axisSpace}:{}),allowAccessLoss:true};
  const expected=get(nwStageScaleRoots(p,q,meter()).project,id),r=h.previewScale(q),after=apply(h,r);
  assert.deepEqual(get(after,id),expected);nwValidateRelationships(after,meter());
 }
});
test('U-07 group scale/rotation opt-in keeps fixed root geometry and exact replay',()=>{
 const {base,north}=fixture(),ids=north.slice(0,2).map(e=>e.id);
 const q={operation:'scale',mode:'spacing',targetIds:ids,factor:1.1,allowAccessLoss:true},s=nwChooseScale(base,q,meter());
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildReviewedScale(base,q,s.plan,meter()).project),nwCanonicalWorldBytes(s.proposal.project));
 nwVerifyReviewedScaleDelta(base,s.proposal.project,q,s.plan,s.proposal.effects,meter());
 const r={operation:'rotate',targetIds:ids,angleDegrees:10,allowAccessLoss:true},turn=nwChooseRotation(base,r,meter());
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildReviewedRotation(base,r,turn.plan,meter()).project),nwCanonicalWorldBytes(turn.proposal.project));
 nwVerifyReviewedRotationDelta(base,turn.proposal.project,r,turn.plan,turn.proposal.effects,meter());
});

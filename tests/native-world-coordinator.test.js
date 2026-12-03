import {nwChooseAccessRecovery} from '../src/native/world-access-recovery.js';
import {nwBuildTranslation} from '../src/native/world-transformation.js';
import { nwGetDiagnostic,nwGetDiagnosticCauses } from '../src/native/world-diagnostic.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {nwDisconnectedIds} from '../src/native/world-access-service.js';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwNormalizeCoordinated,nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta } from '../src/native/world-coordinator.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function unionFixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'}),base=host.generate({preset:'small',seed:42,name:'Reunification'}).document.project,w=base.world;
 const bs=w.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const route=b=>{const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);return {path,connection};};
 const first=bs[0],a=route(first),neighbor=bs.find(b=>b.id!==first.id&&route(b).connection.targetId===a.connection.targetId),b=route(neighbor);
 const dx=b.path.geometry.points[0].x-a.path.geometry.points[0].x,dy=b.path.geometry.points[0].y-a.path.geometry.points[0].y;
 return {host,base,first,neighbor,a,b,intent:{targetId:first.id,dx,dy,allowClearance:true}};
}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
test('combined strategy succeeds when direct, access-only and clearance-only fail',()=>{
 const {host:h,base,first,neighbor,a,intent}=unionFixture();
 assert.throws(()=>h.previewMove(intent));assert.throws(()=>h.previewAccess(intent));
 assert.throws(()=>h.previewClearance({...intent,operation:'adaptive-move'}));
 assert.throws(()=>h.previewCoordinated({...intent,allowClearance:false}),/no verified/);
 const r=h.previewCoordinated(intent);assert.equal(r.strategy,'combined');assert.equal(h.view().document.project,base);
 assert.deepEqual(r.attempts.map(a=>a.strategy),['direct','access','clearance','combined']);
 assert(r.work<=2000000);assert(r.effects.some(e=>e.id===neighbor.id&&e.action==='retire'&&e.actor==='automated'));
 assert(r.effects.some(e=>e.id===a.connection.id&&e.action==='rebind'));
 const p=apply(h,r);assert(!p.world.entities.some(e=>e.id===neighbor.id));
 assert.equal(p.world.entities.find(e=>e.id===first.id).geometry.transform.x,first.geometry.transform.x+intent.dx);
 assert.deepEqual(p.world.allocation,base.world.allocation);
 assert.deepEqual(p.world.entities.filter(e=>['parcel','road'].includes(e.kind)),base.world.entities.filter(e=>['parcel','road'].includes(e.kind)));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
});
test('direct or non-destructive access takes precedence over clearance permission',()=>{
 const {host:h,base,first}=unionFixture(),parcel=base.world.entities.find(e=>e.kind==='parcel');
 const direct=h.previewCoordinated({targetId:parcel.id,dx:1,dy:0,allowClearance:true});assert.equal(direct.strategy,'direct');assert.equal(direct.attempts.length,1);
 const repair=h.previewCoordinated({targetId:first.id,dx:1,dy:0,allowClearance:true});assert.equal(repair.strategy,'access');assert(repair.effects.every(e=>e.action!=='retire'));
});
test('combined plans cannot bypass original locks or grant clearance implicitly',()=>{
 const {base,neighbor,intent}=unionFixture(),i=nwNormalizeCoordinated(intent),p=structuredClone(base);
 p.world.policies.locks.push({targetId:neighbor.id,aspect:'existence'});
 assert.throws(()=>nwChooseCoordinated(p,i),/no verified.*protected/);
 assert.throws(()=>nwChooseCoordinated(base,i,nwCreateStructureMeter(600001)),e=>/search work exhausted/.test(e.message)&&nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'&&nwGetDiagnostic(e).work.budget===1);
 const chosen=nwChooseCoordinated(base,i);
 assert.throws(()=>nwBuildCoordinated(base,{...i,allowClearance:false},chosen.plan),/not admitted|not authorized/);
});
test('independent combined verifier rejects unrelated retirement and incorrect inventory; review is one-shot',()=>{
 const {host:h,base,intent}=unionFixture(),i=nwNormalizeCoordinated(intent),chosen=nwChooseCoordinated(base,i),r=nwBuildCoordinated(base,i,chosen.plan);
 nwVerifyCoordinatedDelta(base,r.project,i,chosen.plan,r.effects);
 const bad=structuredClone(r.project);bad.world.entities=bad.world.entities.filter(e=>e.id!==base.world.entities.find(x=>x.kind==='parcel').id);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,bad,i,chosen.plan,r.effects),/unrelated record retired/);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,r.project,i,chosen.plan,r.effects.filter(e=>e.action!=='retire')),/inventory/);
 const review=h.previewCoordinated(intent);h.cancelMove();assert.throws(()=>apply(h,review),/Stale/);
 const review2=h.previewCoordinated(intent);assert.throws(()=>h.applyMove(review2,[]),/consent/);assert.equal(h.view().document.project,base);
});

test('road liberation: same-provider multi-consumer access repairs with no demolition',()=>{
 for(const kind of ['road','junction']){
  const {host:h,base,a}=unionFixture(),w=base.world,road=w.entities.find(e=>e.id===a.connection.targetId);
  const target=kind==='road'?road:w.entities.find(e=>e.id===road.payload.endId);
  const i={targetId:target.id,dx:0,dy:1,allowClearance:false};
  assert.throws(()=>h.previewMove(i),/station|road/);
  const r=h.previewCoordinated(i);assert.equal(r.strategy,'road-access');
  assert.deepEqual(r.attempts.map(a=>a.strategy),['direct','road-access']);
  assert.equal(h.view().document.project,base);assert(r.effects.filter(e=>e.kind==='accessPath').length>=4);
  assert(r.effects.every(e=>e.action!=='retire'));
  assert(r.effects.every(e=>e.actor===(e.id===target.id?'manual':'automated')));
  const p=apply(h,r);
  assert.deepEqual(p.world.entities.filter(e=>['building','parcel','road'].includes(e.kind)),w.entities.filter(e=>['building','parcel','road'].includes(e.kind)));
  assert.deepEqual(p.world.allocation,w.allocation);assert.deepEqual(p.world.policies,w.policies);
  for(const edge of w.relations.filter(e=>e.kind==='connection')){
   const n=p.world.relations.find(e=>e.id===edge.id);assert.equal(n.targetId,edge.targetId);assert.equal(n.payload.targetPort.side,edge.payload.targetPort.side);
  }
  const ids=kind==='road'?[road.payload.startId,road.payload.endId]:[target.id];
  for(const id of ids)assert.equal(p.world.entities.find(e=>e.id===id).geometry.position.y,w.entities.find(e=>e.id===id).geometry.position.y+1);
  assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
  assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 }
});
test('road liberation: protection and tampered delta refuse',()=>{
 const {base,a}=unionFixture(),i=nwNormalizeCoordinated({targetId:a.connection.targetId,dx:0,dy:1,allowClearance:true});
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:a.path.id,aspect:'geometry'});
 assert.throws(()=>nwChooseCoordinated(locked,i),/no verified.*protected/);
 const chosen=nwChooseCoordinated(base,i),p=structuredClone(chosen.proposal.project);
 p.world.entities.find(e=>e.kind==='building').geometry.transform.x+=1;
 assert.throws(()=>nwVerifyCoordinatedDelta(base,p,i,chosen.plan,chosen.proposal.effects),/ineligible route/);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,chosen.proposal.project,i,chosen.plan,chosen.proposal.effects.slice(1)),/inventory/);
 const mislabel=chosen.proposal.effects.map(e=>e.kind==='accessPath'?{...e,actor:'manual'}:e);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,chosen.proposal.project,i,chosen.plan,mislabel),/inventory/);
});

test('road reassignment transfers fixed entrances to the adjacent extended road atomically',()=>{
 const {host:h,base,a}=unionFixture(),w=base.world,road=w.entities.find(e=>e.id===a.connection.targetId),junction=w.entities.find(e=>e.id===road.payload.endId);
 const adjacent=w.entities.find(e=>e.kind==='road'&&e.payload.startId===junction.id);
 const i=nwNormalizeCoordinated({targetId:junction.id,dx:16,dy:0,allowClearance:false});
 const r=h.previewCoordinated(i);assert.equal(r.strategy,'road-reassign');
 assert.equal(h.view().document.project,base);
 assert(r.effects.every(e=>e.action!=='retire'));
 const chosen=nwChooseCoordinated(base,i);
 assert(chosen.plan.reassignments.length>=2);
 assert(chosen.plan.reassignments.every(row=>row.roadId===road.id));
 for(const row of chosen.plan.reassignments){
  const edge=w.relations.find(e=>e.id===row.connectionId);assert.equal(edge.targetId,adjacent.id);
 }
 const p=apply(h,r);
 assert.deepEqual(p.world.entities.filter(e=>['building','parcel','road'].includes(e.kind)),w.entities.filter(e=>['building','parcel','road'].includes(e.kind)));
 assert.deepEqual(p.world.allocation,w.allocation);assert.deepEqual(p.world.policies,w.policies);
 for(const row of chosen.plan.reassignments)assert.equal(p.world.relations.find(e=>e.id===row.connectionId).targetId,road.id);
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:chosen.plan.reassignments[0].connectionId,aspect:'function'});
 assert.throws(()=>nwChooseCoordinated(locked,i),/no verified/);
 const denied=structuredClone(base);denied.world.policies.rules.push({targetId:road.id,actor:'automated',action:'rebind',decision:'deny'});
 assert.throws(()=>nwChooseCoordinated(denied,i),/no verified/);
 assert.throws(()=>nwBuildCoordinated(base,i,{...chosen.plan,reassignments:[]}),/reviewed alternate/);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,p,i,{...chosen.plan,reassignments:[]},r.effects),/alternate plan/);
});

test('road clearance retires exact occupied obstruction and its exclusive route, repairing survivors',()=>{
 const {host:h,first,a}=unionFixture(),doc=structuredClone(h.view().document),w=doc.project.world;
 const building=w.entities.find(e=>e.id===first.id),path=w.entities.find(e=>e.id===a.path.id);
 building.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 const base=h.open(nwEncodeNativeDocument(doc)).document.project;
 const i=nwNormalizeCoordinated({targetId:a.connection.targetId,dx:0,dy:2,allowClearance:true});
 assert.throws(()=>h.previewCoordinated({...i,allowClearance:false}),/no verified/);
 const r=h.previewCoordinated(i);assert.equal(r.strategy,'road-clearance');
 assert.equal(h.view().document.project,base);
 assert.deepEqual(r.effects.filter(e=>e.kind==='building'&&e.action==='retire').map(e=>e.id),[building.id]);
 assert(r.effects.some(e=>e.id===path.id&&e.action==='retire'));
 assert(r.effects.some(e=>e.kind==='accessPath'&&e.action==='reshape'));
 const chosen=nwChooseCoordinated(base,i);
 assert.throws(()=>nwBuildCoordinated(base,{...i,allowClearance:false},chosen.plan),/not authorized/);
 const badPlan={...chosen.plan,clearance:{...chosen.plan.clearance,roots:[]}};
 assert.throws(()=>nwBuildCoordinated(base,i,badPlan),/plan differs/);
 h.cancelMove();assert.throws(()=>apply(h,r),/Stale/);
 const p=apply(h,h.previewCoordinated(i));
 assert(!p.world.entities.some(e=>e.id===building.id||e.id===path.id));
 assert.deepEqual(p.world.entities.filter(e=>e.kind==='building'),base.world.entities.filter(e=>e.kind==='building'&&e.id!==building.id));
 assert.deepEqual(p.world.entities.filter(e=>['parcel','road'].includes(e.kind)),base.world.entities.filter(e=>['parcel','road'].includes(e.kind)));
 assert.deepEqual(p.world.allocation,base.world.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(p));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:building.id,aspect:'existence'});
 assert.throws(()=>nwChooseCoordinated(locked,i),/no verified/);
 const authored=structuredClone(base);authored.world.entities.find(e=>e.id===building.id).origin='authored';
 assert.throws(()=>nwChooseCoordinated(authored,i),/no verified/);
 const extra=structuredClone(p);extra.world.entities=extra.world.entities.filter(e=>e.id!==base.world.entities.find(e=>e.kind==='parcel').id);
 assert.throws(()=>nwVerifyCoordinatedDelta(base,extra,i,chosen.plan,r.effects),/retirement inventory/);
});

test('road reconstruction creates fresh replacement identities, optional open space, and monotone undo',()=>{
 const {host:h,first,a}=unionFixture(),doc=structuredClone(h.view().document),w=doc.project.world;
 const building=w.entities.find(e=>e.id===first.id),path=w.entities.find(e=>e.id===a.path.id);
 building.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 const base=h.open(nwEncodeNativeDocument(doc)).document.project;
 const i=nwNormalizeCoordinated({targetId:a.connection.targetId,dx:0,dy:2,allowClearance:true,allowReconstruction:true});
 const plain=nwChooseCoordinated(base,{...i,allowReconstruction:false});
 assert.equal(plain.plan.strategy,'road-clearance');
 const chosen=nwChooseCoordinated(base,i);assert.equal(chosen.plan.strategy,'road-reconstruction');
 const r=h.previewCoordinated(i);assert.equal(r.strategy,'road-reconstruction');assert.equal(h.view().document.project,base);
 const adds=r.effects.filter(e=>e.action==='create');assert.equal(adds.length,5);assert(adds.every(e=>e.actor==='automated'));
 assert.throws(()=>nwBuildCoordinated(base,{...i,allowReconstruction:false},chosen.plan),/not authorized/);
 const p=apply(h,r),newBuilding=p.world.entities.find(e=>e.origin==='reconstructed');
 assert(newBuilding&&newBuilding.id!==building.id);
 assert(!p.world.entities.some(e=>e.id===building.id||e.id===path.id));
 assert.deepEqual(p.world.entities.filter(e=>e.kind==='parcel'),base.world.entities.filter(e=>e.kind==='parcel'));
 assert.equal(p.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+5);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(p));
 const undo=h.undo().document.project;
 assert.deepEqual(undo.world.entities,base.world.entities);assert.deepEqual(undo.world.relations,base.world.relations);
 assert.deepEqual(undo.world.allocation,p.world.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 const bad=structuredClone(p);bad.world.entities.find(e=>e.id===newBuilding.id).geometry.transform.y+=1;
 assert.throws(()=>nwVerifyCoordinatedDelta(base,bad,i,chosen.plan,r.effects),/inventory differs/);
 const owner=w.relations.find(e=>e.kind==='admin-owner'&&e.sourceId===building.id);
 const denied=structuredClone(base);denied.world.policies.rules.push({targetId:owner.targetId,actor:'automated',action:'create',decision:'deny'});
 const fallback=nwChooseCoordinated(denied,i);assert.equal(fallback.plan.strategy,'road-clearance');
 assert(!fallback.proposal.effects.some(e=>e.action==='create'));
 assert(fallback.attempts.some(e=>e.strategy==='road-reconstruction'&&e.result==='refused'));
});

test('reconstructed buildings and paths can adapt, retire and rebuild in later distinct edits without ID reuse',()=>{
 const {host:h,first,a}=unionFixture(),doc=structuredClone(h.view().document),w=doc.project.world;
 const building=w.entities.find(e=>e.id===first.id),path=w.entities.find(e=>e.id===a.path.id);
 // First root has exactly 8m depth; other north entrances have sufficient room.
 for(const e of w.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0&&e.id!==building.id)){
  e.geometry.transform.y+=4;
  const b=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===e.id);
  w.entities.find(p=>p.id===b.targetId).geometry.points[0].y+=4;
 }
 for(const v of building.geometry.polygons[0].outer)if(v.y>0)v.y=8;
 building.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 const base=h.open(nwEncodeNativeDocument(doc)).document.project;
 const i=nwNormalizeCoordinated({targetId:a.connection.targetId,dx:0,dy:2,allowClearance:true,allowReconstruction:true});
 const firstReview=h.previewCoordinated(i);assert.equal(firstReview.strategy,'road-reconstruction');
 const p=apply(h,firstReview),b=p.world.entities.find(e=>e.kind==='building'&&e.origin==='reconstructed'),route=p.world.entities.find(e=>e.kind==='accessPath'&&e.origin==='reconstructed');
 assert(b&&route);assert.equal(b.geometry.transform.y,8.5);
 const firstNewIds=firstReview.effects.filter(e=>e.action==='create').map(e=>e.id);
 const adaptive=h.previewCoordinated({targetId:b.id,dx:0.1,dy:0,allowClearance:false});
 assert.equal(adaptive.strategy,'access');assert(adaptive.effects.some(e=>e.id===route.id&&e.action==='reshape'));h.cancelMove();
 const next=nwNormalizeCoordinated({...i,dy:3.75});
 const repair=h.previewCoordinated({...next,allowReconstruction:false});assert.equal(repair.strategy,'road-clearance');
 assert(repair.effects.some(e=>e.id===b.id&&e.action==='retire'));assert(repair.effects.some(e=>e.id===route.id&&e.action==='retire'));h.cancelMove();
 const locked=structuredClone(p);locked.world.policies.locks.push({targetId:b.id,aspect:'existence'});
 assert.throws(()=>nwChooseCoordinated(locked,next),/no verified/);
 const authored=structuredClone(p);authored.world.entities.find(e=>e.id===b.id).origin='authored';
 assert.throws(()=>nwChooseCoordinated(authored,next),/no verified/);
 const secondReview=h.previewCoordinated(next);assert.equal(secondReview.strategy,'road-reconstruction');
 const secondIds=secondReview.effects.filter(e=>e.action==='create').map(e=>e.id);
 assert.equal(secondIds.length,5);assert(secondIds.every(id=>!firstNewIds.includes(id)));
 const p2=apply(h,secondReview);
 assert(!p2.world.entities.some(e=>e.id===b.id||e.id===route.id));
 assert(p2.world.entities.some(e=>e.kind==='building'&&e.origin==='reconstructed'&&secondIds.includes(e.id)));
 assert.equal(p2.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+10);
 const undo=h.undo().document.project;
 assert.deepEqual(undo.world.entities,p.world.entities);assert.deepEqual(undo.world.relations,p.world.relations);assert.deepEqual(undo.world.allocation,p2.world.allocation);
 const undo2=h.undo().document.project;assert.deepEqual(undo2.world.entities,base.world.entities);assert.deepEqual(undo2.world.relations,base.world.relations);assert.deepEqual(undo2.world.allocation,p2.world.allocation);
 h.redo();assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p2));
});


// AE-4: legal placement whose entrance clearance is physically blocked
// by a neighbouring footprint, even though buildings do not touch.
function accessPocket(f){
 const {first,neighbor}=f,entry=first.payload.ports[0].point,other=neighbor.payload.ports[0].point;
 const top=Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y));
 return {targetId:first.id,dx:neighbor.geometry.transform.x+other.x-(first.geometry.transform.x+entry.x),dy:neighbor.geometry.transform.y+top+.1-first.geometry.transform.y,allowClearance:false};
}
test('Unification single move: strict refusal, explicit disconnected recovery, exact replay and history',()=>{
 const f=unionFixture(),{host:h,base,first,neighbor,a}=f,q=accessPocket(f);
 assert.throws(()=>h.previewCoordinated(q),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
 const r=h.previewCoordinated({...q,allowAccessLoss:true});
 assert.equal(r.strategy,'access-lifecycle');assert.equal(h.view().document.project,base);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[first.id]});
 assert.equal(r.effects.filter(e=>e.action==='retire').length,3);
 assert.equal(r.effects.filter(e=>e.action==='create').length,0);
 assert.equal(new Set(r.effects.map(e=>e.id)).size,r.effects.length);
 assert.throws(()=>h.applyMove(r,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 const accepted=apply(h,h.previewCoordinated({...q,allowAccessLoss:true}));
 assert(!accepted.world.entities.some(e=>e.id===a.path.id));
 assert(!accepted.world.relations.some(e=>e.kind==='access-binding'&&e.sourceId===first.id));
 assert.deepEqual(accepted.world.entities.find(e=>e.id===neighbor.id),neighbor);
 assert.deepEqual(accepted.world.allocation,base.world.allocation);
 assert.equal(accepted.world.entities.find(e=>e.id===first.id).geometry.transform.y,first.geometry.transform.y+q.dy);
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(accepted));
 const saved=h.save();assert.deepEqual(nwCanonicalWorldBytes(h.open(saved).document.project),nwCanonicalWorldBytes(accepted));
});
test('Unification refuses invalid root, protected access, exhausted work and unreviewed effects',()=>{
 const f=unionFixture(),{base,first,neighbor,a}=f,q=accessPocket(f),i=nwNormalizeCoordinated({...q,allowAccessLoss:true});
 const protectedWorld=structuredClone(base);protectedWorld.world.policies.locks.push({targetId:a.path.id,aspect:'existence'});
 assert.throws(()=>nwChooseCoordinated(protectedWorld,i),e=>['AUTHORITY_RESTRICTION','NO_VERIFIED_CANDIDATE'].includes(nwGetDiagnostic(e)?.code));
 const manual=structuredClone(base);manual.world.entities.find(e=>e.id===a.path.id).origin='authored';
 assert.throws(()=>nwChooseCoordinated(manual,i),e=>['AUTHORITY_RESTRICTION','NO_VERIFIED_CANDIDATE'].includes(nwGetDiagnostic(e)?.code));
 const overlap=nwNormalizeCoordinated({...q,dy:neighbor.geometry.transform.y-first.geometry.transform.y,allowAccessLoss:true});
 assert.throws(()=>nwChooseCoordinated(base,overlap),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
 assert.throws(()=>nwChooseCoordinated(base,i,nwCreateStructureMeter(600001)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 const {plan,proposal}=nwChooseCoordinated(base,i);
 assert.equal(plan.strategy,'access-lifecycle');assert.equal(plan.route,null);
 assert.throws(()=>nwBuildCoordinated(base,{...i,allowAccessLoss:false},plan),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.throws(()=>nwVerifyCoordinatedDelta(base,proposal.project,i,plan,proposal.effects.slice(1)),/inventory/);
 const bad=structuredClone(proposal.project);bad.world.entities.find(e=>e.id===first.id).geometry.transform.y+=1;
 assert.throws(()=>nwVerifyCoordinatedDelta(base,bad,i,plan,proposal.effects),/displacement/);
});
test('Unification lifecycle primitive regenerates with old width, monotone new IDs and fixed reviewed route',()=>{
 const {base,first,a}=unionFixture(),i=nwNormalizeCoordinated({targetId:first.id,dx:1,dy:0,allowClearance:false,allowAccessLoss:true});
 const {plan,proposal}=nwChooseAccessRecovery(base,first.id,(p,m)=>nwBuildTranslation(p,i,m),nwCreateStructureMeter());
 assert(plan.route);assert.equal(proposal.effects.filter(e=>e.action==='retire').length,3);assert.equal(proposal.effects.filter(e=>e.action==='create').length,3);
 const binding=proposal.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===first.id),path=proposal.project.world.entities.find(e=>e.id===binding.targetId);
 assert.notEqual(path.id,a.path.id);assert.equal(path.payload.width,a.path.payload.width);
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildCoordinated(base,i,plan).project),nwCanonicalWorldBytes(proposal.project));
 assert.deepEqual(nwVerifyCoordinatedDelta(base,proposal.project,i,plan,proposal.effects),proposal.effects);
});


// U-10A: small paired empirical cohort, no enlarged budget, no demolition.
// Each division starts from the same deterministic fresh accepted project.
test('The Access Trials — strict versus permissive paired Scout',()=>{
 const cases=['short-building-move','blocked-entrance-move','building-rotation','blocked-entrance-resize','two-building-long-move','network-long-move'],rows=[];
 const digest=p=>createHash('sha256').update(nwCanonicalWorldBytes(p)).digest('hex');
 const routeStats=p=>{
  const paths=p.world.entities.filter(e=>e.kind==='accessPath');
  let length=0,bends=0;
  for(const path of paths){const pts=path.geometry.points;
   for(let i=1;i<pts.length;i++)length+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
   for(let i=1;i+1<pts.length;i++){const a=pts[i-1],b=pts[i],c=pts[i+1],x=b.x-a.x,y=b.y-a.y,u=c.x-b.x,v=c.y-b.y;
    if(Math.abs(x*v-y*u)>1e-8||x*u+y*v<0)bends++;
   }
  }
  return {paths:paths.length,lengthM:Math.round(length*1000)/1000,bends};
 };
 for(const id of cases)for(const mode of ['strict','permissive']){
  const f=unionFixture(),{host:h,base,first,neighbor}=f,prior=h.view(),history=h.history(),baseHash=digest(base);
  const targetIds=[first.id],permissive=mode==='permissive';
  let request,preview;
  if(id==='short-building-move'||id==='blocked-entrance-move'){
   request=id==='short-building-move'?{targetId:first.id,dx:1,dy:0,allowClearance:false}:accessPocket(f);
   preview=q=>h.previewCoordinated(q);
  }else if(id==='building-rotation'){
   request={operation:'rotate',targetIds,angleDegrees:90};preview=q=>h.previewRotation(q,false);
  }else if(id==='blocked-entrance-resize'){
   const factor=.5,t=first.geometry.transform,n=neighbor.geometry.transform,top=Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y));
   const x=n.x+neighbor.payload.ports[0].point.x-first.payload.ports[0].point.x*factor,y=n.y+top+.1;
   request={operation:'scale',mode:'resize',targetIds,factor,pivot:{x:(x-factor*t.x)/(1-factor),y:(y-factor*t.y)/(1-factor)}};
   preview=q=>h.previewScale(q);
  }else{
   request={operation:'group-translate',targetIds:id==='two-building-long-move'?[first.id,neighbor.id]:base.world.entities.filter(e=>e.kind==='road').map(e=>e.id),dx:id==='two-building-long-move'?250:0,dy:id==='network-long-move'?250:0};
   preview=q=>h.previewGroup(q,false,false);
  }
  const q={...request,...(permissive?{allowAccessLoss:true}:{})};
  let review=null,diagnostic=null,causes=[];
  try{review=preview(q);}catch(e){
   diagnostic=nwGetDiagnostic(e);causes=nwGetDiagnosticCauses(e).map(d=>d.code);
   if(!diagnostic||!['NO_VERIFIED_CANDIDATE','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','RESOURCE_EXHAUSTED','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED'].includes(diagnostic.code))throw e;
  }
  assert.equal(h.view(),prior);assert.deepEqual(h.history(),history);
  assert.equal(h.attemptWork().review.limit,2000000);
  assert(h.attemptWork().review.spent<=2000000);
  let after=base,loss=[],effects=[],applyWork=null;
  if(review){
   after=apply(h,review);effects=review.effects;
   const priorLost=nwDisconnectedIds(base,nwCreateStructureMeter()),nextLost=nwDisconnectedIds(after,nwCreateStructureMeter());
   loss=[...nextLost].filter(id=>!priorLost.has(id)).sort();
   assert.deepEqual(loss,review.connectivity.authorizedLossIds);
   if(!permissive)assert.equal(loss.length,0);
   assert.deepEqual(after.world.policies,base.world.policies);
   const nextIds=new Set(after.world.entities.map(e=>e.id));
   assert(base.world.entities.filter(e=>e.kind!=='accessPath').every(e=>nextIds.has(e.id)),'no demolition division');
   nwValidateRelationships(after,nwCreateStructureMeter());
   assert.equal(h.attemptWork().apply.limit,4000000);
   assert(h.attemptWork().apply.spent<=4000000&&h.attemptWork().apply.success);
   applyWork=h.attemptWork().apply.spent;
  }else assert.equal(h.attemptWork().review.success,false);
  const row={caseId:id,mode,baseHash,resultHash:digest(after),outcome:review?(loss.length?'accepted-disconnected':'accepted-connected'):'refused',lossCount:loss.length,strategy:review?.strategy??null,reason:diagnostic?.code??null,causes,reviewWork:h.attemptWork().review.spent,applyWork,pathsCreated:effects.filter(e=>e.kind==='accessPath'&&e.action==='create').length,pathsRetired:effects.filter(e=>e.kind==='accessPath'&&e.action==='retire').length,pathsReshaped:effects.filter(e=>e.kind==='accessPath'&&e.action==='reshape').length,before:routeStats(base),after:routeStats(after)};
  if(review){
   const allocation=after.world.allocation,withAllocation=p=>({...p,world:{...p.world,allocation}});
   assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(withAllocation(base)));
   assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
   assert.deepEqual(nwCanonicalWorldBytes(h.open(h.save()).document.project),nwCanonicalWorldBytes(after));
  }else{assert.equal(h.view(),prior);assert.deepEqual(h.history(),history);}
  rows.push(row);console.log('NATIVE_ACCESS_TRIAL '+JSON.stringify(row));
 }
 assert.equal(rows.length,12);
 for(const id of cases){const [a,b]=rows.filter(r=>r.caseId===id);assert.equal(a.baseHash,b.baseHash);assert.equal(a.mode,'strict');assert.equal(b.mode,'permissive');}
 for(const id of ['blocked-entrance-move','blocked-entrance-resize']){
  const [a,b]=rows.filter(r=>r.caseId===id);assert.equal(a.outcome,'refused');assert.equal(b.outcome,'accepted-disconnected');assert.equal(b.lossCount,1);
 }
 const summary=Object.fromEntries(['strict','permissive'].map(mode=>{
  const r=rows.filter(x=>x.mode===mode),sum=k=>r.reduce((n,x)=>n+(x[k]??0),0);
  return [mode,{scheduled:r.length,connected:r.filter(x=>x.outcome==='accepted-connected').length,disconnected:r.filter(x=>x.outcome==='accepted-disconnected').length,refused:r.filter(x=>x.outcome==='refused').length,authorityRefusals:r.filter(x=>x.outcome==='refused'&&(x.reason==='AUTHORITY_RESTRICTION'||x.causes.includes('AUTHORITY_RESTRICTION'))).length,exhaustionRefusals:r.filter(x=>x.outcome==='refused'&&(x.reason==='RESOURCE_EXHAUSTED'||x.causes.includes('RESOURCE_EXHAUSTED'))).length,reviewWork:sum('reviewWork'),applyWork:sum('applyWork'),pathsCreated:sum('pathsCreated'),pathsRetired:sum('pathsRetired'),pathsReshaped:sum('pathsReshaped'),lossCount:sum('lossCount')}];
 }));
 console.log('NATIVE_ACCESS_TRIAL_SUMMARY '+JSON.stringify({seed:42,preset:'small',pairedCases:cases.length,executed:rows.length,summary}));
});


test('DC-3B coordinated road and junction movement constructs reviewed intersections atomically',()=>{
 for(const singleJunction of [false,true]){
  const {host:h}=unionFixture(),add=q=>{const r=h.previewRoad(q);apply(h,r);return r.effects.find(e=>e.action==='create').id;};
  const j=(x,y)=>add({operation:'junction-create',x,y});
  const a=j(400,400),b=j(500,400),r=add({operation:'road-create',startId:a,endId:b,width:6});
  add({operation:'road-create',startId:j(450,430),endId:j(450,490),width:6});
  const before=h.view(),q=nwNormalizeCoordinated({targetId:singleJunction?b:r,dx:0,dy:singleJunction?80:60,allowClearance:false});
  const winner=nwChooseCoordinated(before.document.project,q);
  assert.equal(winner.plan.strategy,'dynamic-crossroads');assert.equal(winner.proposal.effects.filter(e=>e.action==='create').length,3);
  const review=h.previewCoordinated(q);assert.equal(review.strategy,'dynamic-crossroads');assert.equal(h.view(),before);
  h.cancelMove();assert.equal(h.view(),before);
  const after=apply(h,h.previewCoordinated(q));assert.deepEqual(nwCanonicalWorldBytes(after),nwCanonicalWorldBytes(winner.proposal.project));
  assert.throws(()=>nwVerifyCoordinatedDelta(before.document.project,after,q,winner.plan,winner.proposal.effects.slice(1)),/effect inventory differs/);
  assert.equal(h.undo().document.project.world.entities.length,before.document.project.world.entities.length);
  assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
 }
});

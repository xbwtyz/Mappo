import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwNormalizeCoordinated,nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta } from '../src/native/world-coordinator.js';
import { nwCanonicalWorldBytes } from '../src/native/world-archive.js';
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
 assert.throws(()=>nwChooseCoordinated(base,i,nwCreateStructureMeter(600001)),/search work exhausted/);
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

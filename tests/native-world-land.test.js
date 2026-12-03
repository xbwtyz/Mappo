import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwNormalizeLandIntent,nwReserveLand,nwBuildLand,nwVerifyLandDelta } from '../src/native/world-land.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwDecodeNativeDocument,nwCanonicalWorldBytes } from '../src/native/world-archive.js';
function fixture(){let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});const view=host.generate({preset:'small',seed:42,name:'Land'});return {host,base:view.document.project};}
const create={operation:'create',minX:160,minY:0,maxX:180,maxY:20};
const apply=(h,q)=>{const r=h.previewLand(q);return h.applyMove(r,r.effects.map(e=>e.id)).document.project;};
const get=(p,id)=>p.world.entities.find(e=>e.id===id);
const high=p=>p.world.allocation.namespaces[0].highWater;
test('creation is detached, consent-bound, persisted and never reuses an undone identity',()=>{
 const {host:h,base}=fixture(),r=h.previewLand(create),id=r.effects[0].id;
 assert.deepEqual(h.view().document.project,base);h.cancelMove();assert.throws(()=>h.applyMove(r,[id]),/Stale/);
 const p=apply(h,create);assert.equal(high(p),high(base)+1);assert.equal(get(p,id).kind,'parcel');
 const u=h.undo().document.project;assert.equal(high(u),high(p));assert.equal(get(u,id),undefined);
 assert.equal(get(h.redo().document.project,id).id,id);
 h.undo();const q=apply(h,create);assert.equal(high(q),high(p)+1);assert.equal(get(q,id),undefined);assert.equal(h.history().redo,0);
 const reopened=nwDecodeNativeDocument(h.save()).document.project;
 // Archive canonicalizes the order of addressable records; compare every
 // canonical semantic byte rather than incidental generator array order.
 assert.deepEqual(nwCanonicalWorldBytes(reopened),nwCanonicalWorldBytes(q));
 assert.equal(high(reopened),high(q));assert.equal(get(reopened,id),undefined);
 const replacement=q.world.entities.find(e=>!get(base,e.id));assert.deepEqual(get(reopened,replacement.id),replacement);
});
test('subdivision preserves low-side identity and explicit owner; other world facts unchanged',()=>{
 const {host:h,base}=fixture(),parcel=base.world.entities.find(e=>e.kind==='parcel'),r=parcel.geometry.polygons[0].outer;
 const cut=(r[0].x+r[1].x)/2,p=apply(h,{operation:'split',targetId:parcel.id,axis:'x',cut});
 assert.equal(high(p),high(base)+2);assert.equal(p.world.entities.length,base.world.entities.length+1);
 const added=p.world.entities.find(e=>!get(base,e.id));assert.equal(added.origin,'authored');
 assert.equal(Math.max(...get(p,parcel.id).geometry.polygons[0].outer.map(v=>v.x)),cut);
 assert.equal(Math.min(...added.geometry.polygons[0].outer.map(v=>v.x)),cut);
 const owner=base.world.relations.find(x=>x.sourceId===parcel.id);assert(p.world.relations.some(x=>x.sourceId===added.id&&x.targetId===owner.targetId&&x.kind===owner.kind));
 assert.deepEqual(p.world.entities.filter(e=>e.kind!=='parcel'),base.world.entities.filter(e=>e.kind!=='parcel'));
 assert.deepEqual(h.undo().document.project.world.entities,base.world.entities);assert.equal(high(h.view().document.project),high(p));assert.deepEqual(h.redo().document.project,p);
});
test('mixed translation, reshape and creation history retains high water through every replay',()=>{
 const {host:h,base}=fixture(),id=base.world.entities.find(e=>e.kind==='parcel').id;
 const r=h.previewMove({targetId:id,dx:1,dy:0});const moved=h.applyMove(r,r.effects.map(e=>e.id)).document.project;
 const created=apply(h,create),fresh=created.world.entities.find(e=>!get(base,e.id)).id;
 const reshaped=apply(h,{...create,operation:'reshape',targetId:fresh,maxY:24});assert.equal(high(reshaped),high(created));
 h.undo();h.undo();assert.deepEqual(h.view().document.project.world.entities,moved.world.entities);
 h.undo();assert.deepEqual(h.view().document.project.world.entities,base.world.entities);assert.equal(high(h.view().document.project),high(created));
 h.redo();h.redo();assert.deepEqual(h.redo().document.project,reshaped);
});
test('independent land delta rejects unrelated changes, wrong reservation and omitted effects',()=>{
 const {base}=fixture(),intent=nwNormalizeLandIntent(create),res=nwReserveLand(base,intent,nwCreateStructureMeter());
 const r=nwBuildLand(base,intent,res);assert.deepEqual(nwVerifyLandDelta(base,r.project,intent,res,r.effects),r.effects);
 assert.throws(()=>nwVerifyLandDelta(base,r.project,intent,res,[]),/inventory/);
 const bad=structuredClone(r.project);bad.world.entities.find(e=>e.kind==='building').geometry.transform.x++;
 assert.throws(()=>nwVerifyLandDelta(base,bad,intent,res,r.effects),/unrelated/);
 const wrong=structuredClone(res);wrong.allocation.namespaces[0].highWater++;
 assert.throws(()=>nwVerifyLandDelta(base,r.project,intent,wrong,r.effects),/allocation/);
});
test('invalid cuts, protected parcels and unresolved scoped policies refuse atomically',()=>{
 const {host:h,base}=fixture(),p=base.world.entities.find(e=>e.kind==='parcel'),r=p.geometry.polygons[0].outer;
 assert.throws(()=>h.previewLand({operation:'split',targetId:p.id,axis:'x',cut:r[0].x}),/cut/);
 assert.equal(h.view().document.project,base);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:p.id,aspect:'geometry'});
 const intent=nwNormalizeLandIntent({operation:'split',targetId:p.id,axis:'x',cut:(r[0].x+r[1].x)/2});
 assert.throws(()=>nwReserveLand(locked,intent,nwCreateStructureMeter()),/protected/);
 const scoped=structuredClone(base);scoped.world.policies.rules.push({targetId:scoped.world.entities.find(e=>e.kind==='region').id,actor:'manual',action:'create',decision:'deny'});
 assert.throws(()=>nwReserveLand(scoped,nwNormalizeLandIntent(create),nwCreateStructureMeter()),/permission/);
});

test('RL-1 independent container boundary and retirement proofs, no cascading changes',()=>{
 const {host:h,base}=fixture(),region=base.world.entities.find(e=>e.kind==='region'),settlement=base.world.entities.find(e=>e.kind==='settlement');
 const q={operation:'container-create',containerKind:'settlement',minX:90000,minY:90000,maxX:90050,maxY:90050};
 const p=apply(h,q),id=p.world.entities.find(e=>!get(base,e.id)).id;
 assert.equal(get(p,id).kind,'settlement');assert.equal(high(p),high(base)+1);assert.equal(p.world.id,base.world.id);
 assert.deepEqual(p.world.entities.filter(e=>e.id!==id),base.world.entities);
 const reshaped=apply(h,{operation:'container-reshape',targetId:region.id,minX:80000,minY:80000,maxX:80100,maxY:80100});
 assert.deepEqual(reshaped.world.entities.filter(e=>e.id!==region.id),p.world.entities.filter(e=>e.id!==region.id));assert.deepEqual(reshaped.world.relations,p.world.relations);
 const i=nwNormalizeLandIntent({operation:'container-retire',targetId:settlement.id}),res=nwReserveLand(reshaped,i,nwCreateStructureMeter()),r=nwBuildLand(reshaped,i,res);
 assert.deepEqual(nwVerifyLandDelta(reshaped,r.project,i,res,r.effects),r.effects);assert.deepEqual(r.project.world.entities,reshaped.world.entities.filter(e=>e.id!==settlement.id));
 const bad=structuredClone(r.project);bad.world.entities.find(e=>e.kind==='building').geometry.transform.x++;
 assert.throws(()=>nwVerifyLandDelta(reshaped,bad,i,res,r.effects),/unrelated/);
 assert.throws(()=>nwVerifyLandDelta(reshaped,r.project,i,res,r.effects.slice(1)),/inventory/);
 const locked=structuredClone(reshaped);locked.world.policies.locks.push({targetId:region.id,aspect:'function'});
 assert.throws(()=>nwReserveLand(locked,i,nwCreateStructureMeter()),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 const scoped=structuredClone(reshaped);scoped.world.policies.rules.push({targetId:region.id,actor:'automated',action:'translate',decision:'deny'});
 assert.throws(()=>nwReserveLand(scoped,i,nwCreateStructureMeter()),/policy reconciliation/);
 const done=apply(h,i);assert.deepEqual(done,r.project);assert.deepEqual(h.undo().document.project,reshaped);assert.deepEqual(h.redo().document.project,done);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(done));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwBuildTranslation } from '../src/native/world-transformation.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210';
const input={preset:'medium',seed:42,name:'First Transformation',worldNamespace:wn,allocationNamespace:ns};
const gen=()=>nwGenerateTown(input).project;
const get=(p,id)=>p.world.entities.find(e=>e.id===id);
test('independent parcel translation writes exactly one record and preserves all road/building identities',()=>{
 const p=gen(),before=structuredClone(p),parcel=p.world.entities.find(e=>e.kind==='parcel');
 const r=nwBuildTranslation(p,{targetId:parcel.id,dx:1,dy:2});
 assert.deepEqual(p,before);assert.equal(r.effects.length,1);
 assert.equal(r.effects[0].id,parcel.id);
 for(const e of p.world.entities)if(e.id!==parcel.id)assert.equal(get(r.project,e.id),e);
 assert.equal(r.project.world.allocation,p.world.allocation);
});
test('occupied building translation explicitly reshapes its existing path while preserving independent land',()=>{
 const p=gen(),b=p.world.entities.find(e=>e.kind==='building'),r=nwBuildTranslation(p,{targetId:b.id,dx:0,dy:1});
 const binding=p.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===b.id);
 assert.deepEqual(new Set(r.effects.map(e=>e.id)),new Set([b.id,binding.targetId]));
 assert.equal(get(r.project,b.id).geometry.transform.y,b.geometry.transform.y+1);
 assert.equal(get(r.project,binding.targetId).geometry.points[0].y,get(p,binding.targetId).geometry.points[0].y+1);
 assert.throws(()=>nwBuildTranslation(p,{targetId:b.id,dx:0,dy:-b.geometry.transform.y}),/road|building|corridor|route/);
});
test('straight road slides longitudinally with explicit junction, incident road and station effects',()=>{
 const p=gen(),road=p.world.entities.find(e=>e.kind==='road'&&get(p,e.payload.startId).geometry.position.y===0&&get(p,e.payload.endId).geometry.position.y===0);
 const r=nwBuildTranslation(p,{targetId:road.id,dx:1,dy:0});
 assert(r.effects.some(e=>e.id===road.id));assert(r.effects.some(e=>e.kind==='connection'));
 assert.equal(get(r.project,road.payload.startId).geometry.position.x,get(p,road.payload.startId).geometry.position.x+1);
 for(const e of p.world.entities.filter(e=>['parcel','building','accessPath'].includes(e.kind)))assert.equal(get(r.project,e.id),e);
 assert.equal(r.project.world.allocation,p.world.allocation);
});
test('protection, incident relationship permission and unsupported station changes refuse',()=>{
 const p=gen(),b=p.world.entities.find(e=>e.kind==='building'),r=p.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===b.id);
 p.world.policies.locks.push({targetId:r.id,aspect:'function'});
 assert.throws(()=>nwBuildTranslation(p,{targetId:b.id,dx:0,dy:1}),/protected incident/);
 p.world.policies.locks=[];p.world.policies.rules.push({targetId:r.targetId,actor:'manual',action:'reshape',decision:'deny'});
 assert.throws(()=>nwBuildTranslation(p,{targetId:b.id,dx:0,dy:1}),/permission denied/);
 const road=p.world.entities.find(e=>e.kind==='road'&&get(p,e.payload.startId).geometry.position.y===0&&get(p,e.payload.endId).geometry.position.y===0);
 assert.throws(()=>nwBuildTranslation(p,{targetId:road.id,dx:0,dy:1}),/station|road/);
});
test('host exact review consent, cancel, stale token and accepted-only save',()=>{
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const a=h.generate({preset:'small',seed:42,name:'City'}),parcel=a.document.project.world.entities.find(e=>e.kind==='parcel'),intent={targetId:parcel.id,dx:1,dy:0};
 const first=h.previewMove(intent);assert.equal(h.view(),a);h.cancelMove();
 assert.throws(()=>h.applyMove(first,first.effects.map(e=>e.id)),/Stale/);
 const second=h.previewMove(intent);assert.throws(()=>h.applyMove(second,[]),/consent/);assert.equal(h.view(),a);
 const third=h.previewMove(intent);assert.deepEqual(h.save(),nwEncodeNativeDocument(a.document));assert(Object.isFrozen(third.plan));
 const b=h.applyMove(third,third.effects.map(e=>e.id));
 assert.equal(b.revision,a.revision+1);assert.equal(b.session,a.session);assert.notEqual(b.document.project,a.document.project);
 assert.throws(()=>h.applyMove(third,third.effects.map(e=>e.id)),/Stale/);
 const reopened=nwDecodeNativeDocument(h.save()).document.project;
 assert.equal(get(reopened,parcel.id).geometry.polygons[0].outer[0].x,parcel.geometry.polygons[0].outer[0].x+1);
});

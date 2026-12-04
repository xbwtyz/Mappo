import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwVerifyTranslationDelta } from '../src/native/world-transaction-delta.js';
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
 p.world.policies.locks=[];p.world.policies.rules.push({targetId:r.targetId,actor:'automated',action:'reshape',decision:'deny'});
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

test('independent effect inventory detects omitted effects, unrelated changes and false no-op',()=>{
 const p=gen(),parcel=p.world.entities.find(e=>e.kind==='parcel'),intent={targetId:parcel.id,dx:1,dy:0};
 const r=nwBuildTranslation(p,intent);
 assert.deepEqual(nwVerifyTranslationDelta(p,r.project,intent,r.effects),r.effects);
 assert.throws(()=>nwVerifyTranslationDelta(p,r.project,intent,[]),/inventory differs/);
 assert.throws(()=>nwVerifyTranslationDelta(p,p,intent,r.effects),/no actual/);
 const bad=structuredClone(r.project);bad.world.entities.find(e=>e.kind==='building').geometry.transform.x+=1;
 assert.throws(()=>nwVerifyTranslationDelta(p,bad,intent,r.effects),/unexpected companion/);
 const road=p.world.entities.find(e=>e.kind==='road'&&get(p,e.payload.startId).geometry.position.y===0&&get(p,e.payload.endId).geometry.position.y===0);
 const rr=nwBuildTranslation(p,{targetId:road.id,dx:1,dy:0});
 assert.deepEqual(nwVerifyTranslationDelta(p,rr.project,rr.intent,rr.effects),rr.effects);
});
test('native history replays exact logical worlds, monotone revisions and stale review invalidation',()=>{
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const a=h.generate({preset:'small',seed:42,name:'City'}),parcel=a.document.project.world.entities.find(e=>e.kind==='parcel');
 const move=()=>{const r=h.previewMove({targetId:parcel.id,dx:1,dy:0});return h.applyMove(r,r.effects.map(e=>e.id));};
 const b=move(),c=move(),pending=h.previewMove({targetId:parcel.id,dx:2,dy:0});
 const u=h.undo();assert.deepEqual(u.document.project,b.document.project);assert.equal(u.revision,4);
 assert.throws(()=>h.applyMove(pending,pending.effects.map(e=>e.id)),/Stale/);
 assert.deepEqual(h.undo().document.project,a.document.project);
 assert.deepEqual(h.redo().document.project,b.document.project);assert.deepEqual(h.redo().document.project,c.document.project);
 assert.equal(h.history().undo,2);assert.equal(h.history().redo,0);
 h.undo();move();assert.equal(h.history().redo,0);assert.throws(()=>h.redo(),/No redo/);
 const bytes=h.save(),prior=h.view();assert.throws(()=>h.open(new Uint8Array([0xff])));assert.equal(h.view(),prior);assert.equal(h.history().undo,2);
 h.open(bytes);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);assert.notEqual(h.view().session,a.session);
});
test('bounded history retains newest 32 entries and never saves replay authority',()=>{
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const a=h.generate({preset:'small',seed:42,name:'City'}),parcel=a.document.project.world.entities.find(e=>e.kind==='parcel');
 for(let i=0;i<34;i++){const r=h.previewMove({targetId:parcel.id,dx:0.25,dy:0});h.applyMove(r,r.effects.map(e=>e.id));}
 assert.equal(h.history().undo,32);assert(h.history().bytes<=h.history().byteLimit);
 for(let i=0;i<32;i++)h.undo();
 assert.equal(h.history().undo,0);assert.equal(h.history().redo,32);
 assert.equal(get(h.view().document.project,parcel.id).geometry.polygons[0].outer[0].x,parcel.geometry.polygons[0].outer[0].x+0.5);
 assert.throws(()=>h.undo(),/No undo/);
 const d=nwDecodeNativeDocument(h.save()).document;assert(!Object.hasOwn(d,'history'));assert(!Object.hasOwn(d,'session'));
});


// Royal Foundations: retain exact owner archive, not a rounded reconstruction.
test('RR-B04 fractional translation constructs recovered entrance from authoritative staged pose',async()=>{
 const {readFileSync}=await import('node:fs');
 const {nwPosePoint}=await import('../src/native/world-pose.js');
 const {nwChooseAccess,nwVerifyAccessDelta}=await import('../src/native/world-access.js');
 const archive=JSON.parse(readFileSync(new URL('./fixtures/royal-renovations/rr-b04.json',import.meta.url),'utf8'));
 const p=archive.project,b=p.world.entities.find(e=>e.id.endsWith(':189')),binding=p.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===b.id),path=get(p,binding.targetId);
 const intent={targetId:b.id,dx:0,dy:29.4};
 const oldEntry=path.geometry.points[0],pose={...b.geometry.transform,y:b.geometry.transform.y+intent.dy};
 const expected={...nwPosePoint(b.payload.ports[0].point,pose),z:0};
 assert.notEqual(oldEntry.y+intent.dy,expected.y);
 const chosen=nwChooseAccess(p,intent),after=chosen.proposal.project;
 assert.deepEqual(get(after,path.id).geometry.points[0],expected);
 nwVerifyAccessDelta(p,after,intent,chosen.plan,chosen.proposal.effects);
 for(const e of p.world.entities)if(e.id!==b.id&&e.id!==path.id)assert.deepEqual(get(after,e.id),e);
});

// RR-B02: isolate the actual saved oblique road and its four served routes.
// Longitudinal movement leaves the physical access terminals stationary.
test('RR-B02 saved oblique road admits direct longitudinal single and group moves',async()=>{
 const {readFileSync}=await import('node:fs');
 const {nwBuildGroupTranslation}=await import('../src/native/world-group-translation.js');
 const {nwVerifyGroupMovementDelta}=await import('../src/native/world-group-delta.js');
 const {nwValidateRelationships}=await import('../src/native/world-relationships.js');
 const p=JSON.parse(readFileSync(new URL('./fixtures/royal-renovations/rr-b02.json',import.meta.url),'utf8')).project,w=p.world;
 const road=w.entities.find(e=>e.id.endsWith(':183')),a=get(p,road.payload.startId).geometry.position,b=get(p,road.payload.endId).geometry.position;
 assert.notEqual(a.x,b.x);assert.notEqual(a.y,b.y);
 const connections=w.relations.filter(r=>r.kind==='connection'&&r.targetId===road.id),pathIds=new Set(connections.map(r=>r.sourceId));
 const bindings=w.relations.filter(r=>r.kind==='access-binding'&&pathIds.has(r.targetId));
 assert.equal(connections.length,4);assert.equal(bindings.length,4);
 const ids=new Set([road.id,road.payload.startId,road.payload.endId,...pathIds,...bindings.map(r=>r.sourceId)]);
 const base={...p,world:{...w,entities:w.entities.filter(e=>ids.has(e.id)),relations:w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId))}};
 nwValidateRelationships(base);
 const len=Math.hypot(b.x-a.x,b.y-a.y),dx=(b.x-a.x)/len*.5,dy=(b.y-a.y)/len*.5;
 const single={targetId:road.id,dx,dy},group={operation:'group-translate',targetIds:[road.id,road.payload.startId],dx,dy};
 const before=structuredClone(base);
 const s=nwBuildTranslation(base,single),g=nwBuildGroupTranslation(base,group);
 nwVerifyTranslationDelta(base,s.project,single,s.effects);
 nwVerifyGroupMovementDelta(base,g.project,group,{strategy:'direct'},g.effects);
 for(const after of [s.project,g.project]){
  for(const id of pathIds)assert.deepEqual(get(after,id),get(base,id));
  for(const r of connections){const n=after.world.relations.find(e=>e.id===r.id);assert.equal(n.targetId,road.id);assert.equal(n.payload.targetPort.side,r.payload.targetPort.side);assert(Math.abs(n.payload.targetPort.distance-(r.payload.targetPort.distance-.5))<1e-9);}
 }
 assert.deepEqual(base,before);
 assert.throws(()=>nwBuildTranslation(base,{targetId:road.id,dx:0,dy:1}),/station|disconnect/);
});

// RR-B02: saved building 189 departs parallel to its serving road 186.
// A one-bend cardinal projection with a strictly positive approach cannot
// represent this route, but the shared bounded turn sampler can.
test('RR-B02 parallel doorway survives road translation with fixed provider and entrance',async()=>{
 const {readFileSync}=await import('node:fs');
 const {nwValidateRelationships}=await import('../src/native/world-relationships.js');
 const {nwVerifyRoadRepairDelta}=await import('../src/native/world-transaction-delta.js');
 const p=JSON.parse(readFileSync(new URL('./fixtures/royal-renovations/rr-b02.json',import.meta.url),'utf8')).project,w=p.world;
 const building=w.entities.find(e=>e.id.endsWith(':189')),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),path=get(p,binding.targetId),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=get(p,edge.targetId);
 assert(road.id.endsWith(':186'));assert.equal(path.geometry.points[0].y,path.geometry.points[1].y);
 const ids=new Set([building.id,path.id,road.id,road.payload.startId,road.payload.endId]);
 const base={...p,world:{...w,entities:w.entities.filter(e=>ids.has(e.id)),relations:w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId))}};
 nwValidateRelationships(base);const before=structuredClone(base),intent={targetId:road.id,dx:0,dy:-1};
 assert.throws(()=>nwBuildTranslation(base,intent),/station|disconnect/);
 const result=nwBuildTranslation(base,intent,undefined,true),after=result.project;
 nwVerifyRoadRepairDelta(base,after,intent,result.effects);
 assert.deepEqual(get(after,building.id),building);assert.deepEqual(get(after,path.id).geometry.points[0],path.geometry.points[0]);
 const connection=after.world.relations.find(r=>r.id===edge.id);assert.equal(connection.targetId,road.id);assert.equal(connection.payload.targetPort.side,edge.payload.targetPort.side);
 assert.equal(get(after,path.id).geometry.points.at(-1).y,46);
 assert(result.effects.every(e=>!['retire','create'].includes(e.action)));assert.deepEqual(base,before);
 // Group movement must admit the same parallel departure on this isolated
 // owner geometry, and its independently derived record verifier must agree.
 const {nwBuildGroupTranslation}=await import('../src/native/world-group-translation.js');
 const {nwVerifyGroupMovementDelta}=await import('../src/native/world-group-delta.js');
 const q={operation:'group-translate',targetIds:[road.id,road.payload.startId],dx:0,dy:-1};
 const group=nwBuildGroupTranslation(base,q,undefined,'same-provider');
 nwVerifyGroupMovementDelta(base,group.project,q,{strategy:'same-provider'},group.effects);
 assert.deepEqual(get(group.project,building.id),building);
 assert.deepEqual(get(group.project,path.id).geometry.points[0],path.geometry.points[0]);
 assert.equal(get(group.project,path.id).geometry.points.at(-1).y,46);
 const gEdge=group.project.world.relations.find(r=>r.id===edge.id);assert.equal(gEdge.targetId,road.id);assert.equal(gEdge.payload.targetPort.side,edge.payload.targetPort.side);
 assert.deepEqual(base,before);
});

test('Royal Passage U1: saved parallel entrance retains provider near a shared junction during single road move',async()=>{
 const {readFileSync}=await import('node:fs');
 const {nwValidateRelationships}=await import('../src/native/world-relationships.js');
 const {nwVerifyRoadRepairDelta}=await import('../src/native/world-transaction-delta.js');
 const p=JSON.parse(readFileSync(new URL('./fixtures/royal-renovations/rr-b02.json',import.meta.url),'utf8')).project,w=p.world;
 const id=n=>w.entities.find(e=>e.id.endsWith(':'+n)).id,ids=new Set([189,192,186,182,97,101,102].map(id));
 const base={...p,world:{...w,entities:w.entities.filter(e=>ids.has(e.id)),relations:w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId))}};
 nwValidateRelationships(base);const before=structuredClone(base);
 // A 1m longitudinal slide retains an interior station and does not force
 // repair. Move beyond the original 2.3734m station instead.
 const q={targetId:id(186),dx:2.5,dy:0};
 assert.throws(()=>nwBuildTranslation(base,q),e=>e.diagnostic?.code==='MOVE_STATION_CONFLICT');
 const out=nwBuildTranslation(base,q,undefined,true);
 assert(out.effects.some(e=>e.id===id(192)&&e.action==='reshape'));
 nwVerifyRoadRepairDelta(base,out.project,q,out.effects);
 nwValidateRelationships(out.project);
 const edge=base.world.relations.find(r=>r.kind==='connection'),next=out.project.world.relations.find(r=>r.id===edge.id);
 assert.equal(next.targetId,edge.targetId);assert.equal(next.payload.targetPort.side,edge.payload.targetPort.side);
 assert.deepEqual(get(out.project,id(189)),get(base,id(189)));
 assert.deepEqual(get(out.project,id(192)).geometry.points[0],get(base,id(192)).geometry.points[0]);
 assert(out.effects.every(e=>!['create','retire'].includes(e.action)));assert.deepEqual(base,before);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePublicApi } from '../src/native/public-api.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
function fixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 host.generate({preset:'small',seed:42,name:'Open Kingdom'});
 let review=null;
 const integration=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{if(q.operation==='group-translate'){const {allowClearance,...intent}=q;review=host.previewGroup(intent,allowClearance);}else review=q.operation?host.previewRoad(q):host.previewCoordinated(q);return review;}});
 return {host,...integration,review:()=>review};
}
test('public world API provides detached deeply frozen data and explicit versions',()=>{
 const {host,api}=fixture(),p=api.world.getEntities('parcel')[0],snapshot=api.world.getSnapshot();
 assert.equal(api.apiVersion,'0.4.0');assert.equal(api.schemaVersion,12);
 assert(Object.isFrozen(api)&&Object.isFrozen(api.world)&&Object.isFrozen(api.capabilities));
 assert.notEqual(snapshot.project,host.view().document.project);
 assert(Object.isFrozen(p.geometry.polygons[0].outer[0]));
 assert.throws(()=>{p.geometry.polygons[0].outer[0].x+=1;},TypeError);
 assert.deepEqual(api.world.getEntity(p.id),p);assert.equal(api.world.getEntity('missing'),null);
 assert.throws(()=>api.world.getEntities('unsupported'),/unknown entity kind/);
 assert.equal(api.edit.apply,undefined);
});
test('public preview forwards only normalized movement intent, returns detached summary and never commits',()=>{
 const {host,api,review}=fixture(),p=api.world.getEntities('parcel')[0],before=host.view();
 const r=api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,extra:'ignored'});
 assert.equal(r.requiresConsent,true);assert.equal(r.strategy,'direct');assert.equal(r.baseRevision,before.revision);
 assert.equal(r.intent.allowClearance,false);assert(!Object.hasOwn(r.intent,'extra'));
 assert(Object.isFrozen(r.effects));assert.equal(host.view(),before);assert.notEqual(r,review());
 assert.throws(()=>api.edit.preview({operation:'retire',targetId:p.id,dx:1,dy:0}),/invalid translation/);
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,allowClearance:'true'}),/invalid allowClearance/);
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,allowReconstruction:true}),/requires clearance/);
 host.cancelMove();assert.throws(()=>host.applyMove(review(),r.effects.map(e=>e.id)),/Stale/);
});
test('events are immutable asynchronous notices, unsubscribe is honored and listeners are bounded',async()=>{
 const {api,publish,host}=fixture(),received=[];
 const off=api.events.on('worldChanged',e=>received.push(e));
 publish('generate');assert.equal(received.length,0);await Promise.resolve();
 assert.equal(received.length,1);assert(Object.isFrozen(received[0]));
 assert.equal(received[0].revision,host.view().revision);
 publish('undo');off();await Promise.resolve();assert.equal(received.length,1);
 const offs=Array.from({length:64},()=>api.events.on('worldChanged',()=>{}));
 assert.throws(()=>api.events.on('worldChanged',()=>{}),/listener limit/);offs.forEach(f=>f());
 assert.throws(()=>api.events.on('invalid',()=>{}),/unsupported event/);
});

test('public API offers road and junction lifecycle through the same nonmutating review',()=>{
 const {host,api,review}=fixture(),before=host.view();
 const r=api.edit.preview({operation:'junction-create',x:170,y:44,extra:'ignored'});
 assert.equal(r.requiresConsent,true);assert.equal(r.intent.operation,'junction-create');assert.equal(r.effects[0].kind,'junction');assert.equal(host.view(),before);
 assert(!Object.hasOwn(r.intent,'extra'));assert(api.capabilities.includes('edit.junctionLifecycle'));
 const p=host.applyMove(review(),r.effects.map(e=>e.id)).document.project,id=r.effects[0].id;
 const retire=api.edit.preview({operation:'junction-retire',targetId:id});
 assert.equal(retire.effects[0].action,'retire');assert.equal(host.view().document.project,p);
});

test('public road split submits normalized consent-bound lifecycle intent',()=>{
 const {host,api,review}=fixture(),before=host.view(),road=api.world.getEntities('road').find(e=>before.document.project.world.relations.some(x=>x.kind==='connection'&&x.targetId===e.id));
 const r=api.edit.preview({operation:'road-split',targetId:road.id,distance:24,extra:'ignored'});
 assert.equal(host.view(),before);assert(r.requiresConsent);assert(api.capabilities.includes('edit.roadSplit'));
 assert(!Object.hasOwn(r.intent,'extra'));assert.equal(r.intent.distance,24);assert(Object.isFrozen(r.effects));
 const p=host.applyMove(review(),r.effects.map(e=>e.id)).document.project;
 assert.equal(p.world.entities.length,before.document.project.world.entities.length+2);
});

test('group API canonicalizes intent, exposes only immutable review summary and requires host consent',async()=>{
 const {host,api,review,publish}=fixture(),before=host.view(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),notices=[];
 const off=api.events.on('worldChanged',e=>notices.push(e));
 assert(api.capabilities.includes('edit.groupTranslate'));
 const r=api.edit.preview({operation:'group-translate',targetIds:[...ids].reverse(),dx:1,dy:2});
 assert.deepEqual(r.intent.targetIds,[...ids].sort());assert.equal(r.allowClearance,false);assert.equal(r.strategy,'direct');assert(r.requiresConsent);
 assert(Object.isFrozen(r)&&Object.isFrozen(r.intent.targetIds)&&Object.isFrozen(r.effects));assert.notEqual(r,review());
 assert.equal(r.plan,undefined);assert.equal(r.groupReassignments,undefined);assert.equal(api.edit.apply,undefined);
 assert.equal(host.view(),before);assert.equal(host.history().undo,0);await Promise.resolve();assert.equal(notices.length,0);
 host.applyMove(review(),r.effects.map(e=>e.id));publish('apply');await Promise.resolve();
 assert.equal(notices.length,1);assert.equal(host.history().undo,1);assert.equal(host.view().revision,before.revision+1);off();
});
test('group API rejects malformed or unsupported intent without dispatch or mutation',()=>{
 const {host,api}=fixture(),before=host.view(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),q={operation:'group-translate',targetIds:ids,dx:1,dy:0};
 const malformed=[{...q,targetIds:[ids[0],ids[0]]},{...q,targetIds:[ids[0]]},{...q,dx:101},{...q,dx:0},{...q,allowClearance:'true'},{...q,allowReconstruction:true},{...q,targetId:ids[0]},{...q,unknown:true},{...q,targetIds:[ids[0],'missing']}];
 for(const value of malformed){assert.throws(()=>api.edit.preview(value));assert.equal(host.view(),before);assert.equal(host.history().undo,0);}
 const accessor={...q};Object.defineProperty(accessor,'allowClearance',{enumerable:true,get(){throw Error('getter executed');}});
 assert.throws(()=>api.edit.preview(accessor),/unsupported group request field/);
 assert.throws(()=>api.edit.preview({...q,targetIds:[ids[0],api.world.getEntities('region')[0].id]}),/unsupported selected root/);
});
test('group API recovery uses existing consent-bound coordinator',()=>{
 const {host,api,review}=fixture(),before=host.view(),ids=api.world.getEntities('road').map(e=>e.id);
 const r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:0,dy:1,allowClearance:true});
 assert.equal(r.strategy,'same-provider');assert.equal(r.allowClearance,true);assert(r.effects.some(e=>e.kind==='accessPath'));assert.equal(host.view(),before);
 host.cancelMove();assert.throws(()=>host.applyMove(review(),r.effects.map(e=>e.id)),/Stale/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePublicApi } from '../src/native/public-api.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
function fixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 host.generate({preset:'small',seed:42,name:'Open Kingdom'});
 let review=null;
 const integration=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{review=q.operation?host.previewRoad(q):host.previewCoordinated(q);return review;}});
 return {host,...integration,review:()=>review};
}
test('public world API provides detached deeply frozen data and explicit versions',()=>{
 const {host,api}=fixture(),p=api.world.getEntities('parcel')[0],snapshot=api.world.getSnapshot();
 assert.equal(api.apiVersion,'0.3.0');assert.equal(api.schemaVersion,12);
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

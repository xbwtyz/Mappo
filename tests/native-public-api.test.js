import { NwDiagnosticError, nwGetDiagnostic } from '../src/native/world-diagnostic.js';
import test from 'node:test';
import {nwDc5Fixture} from '../scripts/development/native-browser-helpers.mjs';
import assert from 'node:assert/strict';
import { nwCreatePublicApi } from '../src/native/public-api.js';
import { nwVerifyGroupMovementDelta } from '../src/native/world-group-delta.js';
import { nwCreatePreviewHost,nwCreateEditorHost } from '../src/native/preview-host.js';
function fixture(factMode='warm'){
 let n=0;const host=nwCreatePreviewHost({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 host.generate({preset:'small',seed:42,name:'Open Kingdom'});
 let review=null;
 const integration=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{if(['vertex-move','vertex-insert','vertex-delete','edge-move','vertex-frontage','path-point-move','path-point-insert','path-point-delete','building-ring-add'].includes(q.operation)){review=host.previewVertex(q);}else if(q.operation==='replicate'){review=host.previewReplication(q);}else if(q.operation==='formation'){review=host.previewFormation(q);}else if(['access-disconnect','access-reconnect','access-regenerate'].includes(q.operation)){review=host.previewAccessService(q);}else if(q.operation==='frontage'){review=host.previewFrontage(q);}else if(q.operation==='scale'){review=host.previewScale(q);}else if(q.operation==='rotate'){const {allowClearance,...intent}=q;review=host.previewRotation(intent,allowClearance);}else if(q.operation==='group-translate'){const {allowClearance,directOnly,...intent}=q;review=host.previewGroup(intent,allowClearance,directOnly);}else if(['create','reshape','split','building-create','land-merge','land-shared-edge','container-create','container-reshape','container-retire','admin-attach','admin-detach','admin-reassign'].includes(q.operation)){review=host.previewLand(q);}else if(['retire','group-retire'].includes(q.operation)){review=host.previewClearance(q);}else if(q.operation==='policy'){review=host.previewPolicy(q);}else if(['translate-direct','translate-access','translate-adaptive'].includes(q.operation)){const {operation,...d}=q;review=operation==='translate-direct'?host.previewMove(d):operation==='translate-access'?host.previewAccess(d):host.previewClearance({...d,operation:'adaptive-move'});}else review=q.operation?host.previewRoad(q):host.previewCoordinated(q);return review;},
  isReviewCurrent:r=>host.isReviewCurrent(r),
  requestApply:(r,ids)=>{const result=host.applyMove(r,ids);integration.publish('apply');return result;},
  requestCancel:r=>{assert(host.isReviewCurrent(r));host.cancelMove();},
  requestHistory:direction=>{const result=host[direction]();integration.publish(direction);return result;},
  getHistory:()=>host.history(),getWork:()=>host.attemptWork(),requestSave:workspace=>host.save(workspace),requestOpen:bytes=>{const result=host.open(bytes);integration.publish('open');return result;},requestGenerate:spec=>{const result=host.generate(spec);integration.publish('generate');return result;}
 });
 return {host,...integration,review:()=>review};
}
test('public world API provides detached deeply frozen data and explicit versions',()=>{
 const {host,api}=fixture(),p=api.world.getEntities('parcel')[0],snapshot=api.world.getSnapshot();
 assert.equal(api.apiVersion,'0.43.0');assert.equal(api.diagnosticVersion,1);assert(api.capabilities.includes('edit.structuredDiagnostics'));assert(Object.isFrozen(api.diagnosticCodes));assert(api.diagnosticCodes.includes('NO_VERIFIED_CANDIDATE'));assert.equal(api.schemaVersion,12);
 assert(Object.isFrozen(api)&&Object.isFrozen(api.world)&&Object.isFrozen(api.capabilities));
 assert.notEqual(snapshot.project,host.view().document.project);
 assert(Object.isFrozen(p.geometry.polygons[0].outer[0]));
 assert.throws(()=>{p.geometry.polygons[0].outer[0].x+=1;},TypeError);
 assert.deepEqual(api.world.getEntity(p.id),p);assert.equal(api.world.getEntity('missing'),null);
 assert.throws(()=>api.world.getEntities('unsupported'),/unknown entity kind/);
 assert.equal(typeof api.edit.apply,'function');
});
test('public preview forwards only normalized movement intent, returns detached summary and never commits',()=>{
 const {host,api,review}=fixture(),p=api.world.getEntities('parcel')[0],before=host.view();
 const r=api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0,extra:'ignored'});
 assert.equal(r.requiresConsent,true);assert.equal(r.strategy,'direct');assert.equal(r.baseRevision,before.revision);
 assert.equal(r.intent.allowClearance,false);assert(!Object.hasOwn(r.intent,'extra'));
 assert(Object.isFrozen(r.effects));assert.equal(host.view(),before);assert.notEqual(r,review());
 assert.throws(()=>api.edit.preview({operation:'retire',targetId:p.id,dx:1,dy:0}),/invalid request fields/);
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
 assert.equal(r.plan,undefined);assert.equal(r.groupReassignments,undefined);assert.equal(typeof api.edit.apply,'function');
 assert.equal(host.view(),before);assert.equal(host.history().undo,0);await Promise.resolve();assert.equal(notices.length,0);
 host.applyMove(review(),r.effects.map(e=>e.id));publish('apply');await Promise.resolve();
 assert.equal(notices.length,1);assert.equal(host.history().undo,1);assert.equal(host.view().revision,before.revision+1);off();
});
test('group API rejects malformed or unsupported intent without dispatch or mutation',()=>{
 const {host,api}=fixture(),before=host.view(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),q={operation:'group-translate',targetIds:ids,dx:1,dy:0};
 const malformed=[{...q,targetIds:[ids[0],ids[0]]},{...q,targetIds:[ids[0]]},{...q,dx:Infinity},{...q,dx:0},{...q,allowClearance:'true'},{...q,allowReconstruction:true},{...q,targetId:ids[0]},{...q,unknown:true},{...q,targetIds:[ids[0],'missing']}];
 for(const value of malformed){assert.throws(()=>api.edit.preview(value));assert.equal(host.view(),before);assert.equal(host.history().undo,0);}
 const accessor={...q};Object.defineProperty(accessor,'allowClearance',{enumerable:true,get(){throw Error('getter executed');}});
 assert.throws(()=>api.edit.preview(accessor),/unsupported group request field/);
 assert.throws(()=>api.edit.preview({...q,targetIds:[ids[0],api.world.getEntities('accessPath')[0].id]}),/unsupported selected root/);
});
test('group API recovery uses existing consent-bound coordinator',()=>{
 const {host,api,review}=fixture(),before=host.view(),ids=api.world.getEntities('road').map(e=>e.id);
 const r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:0,dy:1,allowClearance:true});
 assert.equal(r.strategy,'same-provider');assert.equal(r.allowClearance,true);assert(r.effects.some(e=>e.kind==='accessPath'));assert.equal(host.view(),before);
 host.cancelMove();assert.throws(()=>host.applyMove(review(),r.effects.map(e=>e.id)),/Stale/);
});

const apiGroup=(api,dx=1,dy=0)=>({operation:'group-translate',targetIds:api.world.getEntities('parcel').slice(0,2).map(e=>e.id),dx,dy});
const apiApprove=r=>r.effects.map(e=>e.id);
test('API commits exact reviewed group and exposes bounded receipt, history and one notice per operation',async()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),notices=[];
 const off=api.events.on('worldChanged',e=>notices.push(e));
 const q=apiGroup(api,2,1),r=api.edit.preview(q);
 assert.equal(typeof r.reviewId,'string');assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const receipt=api.edit.apply(r.reviewId,apiApprove(r)),after=api.world.getSnapshot();
 assert.equal(receipt.baseRevision,base.revision);assert.equal(receipt.revision,base.revision+1);assert.equal(receipt.reason,'apply');
 assert.deepEqual(receipt.effects,r.effects);assert(Object.isFrozen(receipt)&&Object.isFrozen(receipt.history)&&Object.isFrozen(receipt.work));
 assert.equal(receipt.work.review.limit,2000000);assert.equal(receipt.work.apply.limit,4000000);assert(receipt.work.apply.success);
 const expected=structuredClone(base.project);
 for(const e of expected.world.entities)if(q.targetIds.includes(e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring){p.x+=2;p.y+=1;}
 assert.deepEqual(after.project,expected);assert.equal(api.edit.history().undo,1);
 assert.throws(()=>api.edit.apply(r.reviewId,apiApprove(r)),/stale or unknown/);
 assert.equal(api.edit.undo().reason,'undo');assert.deepEqual(api.world.getSnapshot().project,base.project);assert.equal(api.edit.history().redo,1);
 assert.equal(api.edit.redo().reason,'redo');assert.deepEqual(api.world.getSnapshot().project,after.project);
 await Promise.resolve();assert.deepEqual(notices.map(e=>e.reason),['apply','undo','redo']);off();
 assert.equal(host.history().undo,1);
});
test('API rejects incomplete, reordered, sparse, forged and accessor-based consent without modifying the city',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),r=api.edit.preview(apiGroup(api)),ids=apiApprove(r);
 const sparse=new Array(ids.length),accessor=[...ids];Object.defineProperty(accessor,'0',{enumerable:true,get(){throw Error('getter executed');}});
 for(const wrong of [undefined,[],ids.slice(1),[...ids].reverse(),[...ids,'extra'],sparse,accessor]){
  assert.throws(()=>api.edit.apply(r.reviewId,wrong),/exact affected-record consent/);
  assert.deepEqual(api.world.getSnapshot(),before);assert.equal(api.edit.history().undo,0);
 }
 assert.throws(()=>api.edit.apply({...r},ids),/stale or unknown/);
 assert.throws(()=>api.edit.apply('forged',ids),/stale or unknown/);
 assert.equal(api.edit.apply(r.reviewId,ids).revision,before.revision+1);
});
test('API review identities are single-use, superseded by newer review or invalidated by host state changes',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),q=apiGroup(api),r=api.edit.preview(q),s=api.edit.preview(q);
 assert.notEqual(r.reviewId,s.reviewId);
 assert.throws(()=>api.edit.apply(r.reviewId,apiApprove(r)),/stale or unknown/);
 assert.throws(()=>api.edit.cancel(r.reviewId),/stale or unknown/);
 assert.equal(api.edit.cancel(s.reviewId).canceled,true);
 assert.throws(()=>api.edit.apply(s.reviewId,apiApprove(s)),/stale or unknown/);
 const t=api.edit.preview(q);host.cancelMove();assert.throws(()=>api.edit.apply(t.reviewId,apiApprove(t)),/stale or unknown/);
 const u=api.edit.preview(q);host.previewCoordinated({targetId:q.targetIds[0],dx:1,dy:0,allowClearance:false});assert.throws(()=>api.edit.cancel(u.reviewId),/stale or unknown/);
 assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const w=api.edit.preview(q);host.generate({preset:'small',seed:42,name:'Different world'});
 assert.throws(()=>api.edit.apply(w.reviewId,apiApprove(w)),/stale or unknown/);assert.equal(api.edit.history().undo,0);
});
test('API requires exact consent for destructive effects, commits recovery and restores retired records by undo',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),[a,b]=api.world.getEntities('building').filter(e=>e.geometry.transform.y>0),parcel=api.world.getEntities('parcel')[0];
 const q={operation:'group-translate',targetIds:[a.id,parcel.id],dx:b.geometry.transform.x-a.geometry.transform.x,dy:b.geometry.transform.y-a.geometry.transform.y};
 assert.throws(()=>api.edit.preview(q),/no group candidate/);
 const r=api.edit.preview({...q,allowClearance:true});
 assert(r.strategy.startsWith('clearance-'));assert(r.effects.some(e=>e.id===b.id&&e.action==='retire'));
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.filter(e=>e.action!=='retire').map(e=>e.id)),/exact affected-record consent/);
 assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.apply(r.reviewId,apiApprove(r));assert.equal(api.world.getEntity(b.id),null);assert(api.world.getEntity(a.id));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);assert.equal(host.history().redo,1);
});
test('API single-object and road lifecycle commitment use identical reviewed host semantics',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0];
 const move=api.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0});api.edit.apply(move.reviewId,apiApprove(move));
 assert.equal(api.world.getEntity(p.id).geometry.polygons[0].outer[0].x,p.geometry.polygons[0].outer[0].x+1);
 const create=api.edit.preview({operation:'junction-create',x:170,y:44});
 api.edit.apply(create.reviewId,apiApprove(create));const id=create.effects[0].id;assert(api.world.getEntity(id));
 const allocation=api.world.getSnapshot().project.world.allocation;
 assert.notDeepEqual(allocation,base.project.world.allocation);
 assert.equal(api.edit.history().undo,2);api.edit.undo();assert.equal(api.world.getEntity(id),null);api.edit.undo();
 const restored=api.world.getSnapshot().project;
 assert.deepEqual(restored.world.allocation,allocation);
 assert.deepEqual(restored,{...base.project,world:{...base.project.world,allocation}});
});

test('public API deterministic generation and reset replace only with explicit consent and fresh identities',async()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={preset:'small',seed:42,name:'Tournament',replace:true};
 for(const bad of [{...q,replace:false},{...q,seed:-1},{...q,preset:'unknown'},{...q,extra:true}])assert.throws(()=>api.world.generate(bad));
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
 assert.deepEqual(api.world.getSnapshot(),before);
 const notices=[],off=api.events.on('worldChanged',e=>notices.push(e.reason));
 const gen=api.world.generate(q),base=api.world.getSnapshot(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id);
 assert.equal(gen.revision,before.revision+1);assert.equal(gen.reason,'generate');assert.equal(gen.history.undo,0);assert.notEqual(base.project.world.id,before.project.world.id);
 const r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:2,dy:0});api.edit.apply(r.reviewId,apiApprove(r));
 const next=api.edit.preview({operation:'group-translate',targetIds:ids,dx:1,dy:0});
 assert.throws(()=>api.world.reset({replace:false}),/explicit world replacement/);
 const reset=api.world.reset({replace:true}),restored=api.world.getSnapshot();
 assert.equal(reset.history.undo,0);assert.equal(reset.history.redo,0);assert.equal(api.edit.lastAttempt(),null);
 assert.notEqual(restored.project.world.id,base.project.world.id);assert.equal(api.world.getEntity(ids[0]),null);
 const shapes=p=>p.project.world.entities.map(e=>({kind:e.kind,geometry:e.geometry}));
 assert.deepEqual(shapes(restored),shapes(base));
 assert.throws(()=>api.edit.apply(next.reviewId,apiApprove(next)),/stale or unknown/);
 await Promise.resolve();assert.deepEqual(notices,['generate','apply','generate']);off();
});
test('API direct-only comparison refuses recovery while preserving same base and reports actual meter work',()=>{
 const {api}=fixture(),ids=api.world.getEntities('road').map(e=>e.id),base=api.world.getSnapshot(),q={operation:'group-translate',targetIds:ids,dx:0,dy:1};
 assert.throws(()=>api.edit.preview({...q,directOnly:true,allowClearance:true}),/direct-only/);
 assert.throws(()=>api.edit.preview({...q,directOnly:'true'}),/direct-only/);
 assert.throws(()=>api.edit.preview({...q,directOnly:true}),/no group candidate/);
 const refused=api.edit.lastAttempt();assert.equal(refused.stage,'review');assert.equal(refused.success,false);assert(refused.work.spent>0);assert.equal(refused.work.limit,2000000);assert.match(refused.message,/no group candidate/);assert.equal(refused.diagnostic.code,'NO_VERIFIED_CANDIDATE');
 assert(Object.isFrozen(refused));assert.deepEqual(api.world.getSnapshot(),base);assert.equal(api.edit.history().undo,0);
 const r=api.edit.preview(q);assert.equal(r.strategy,'same-provider');assert.equal(r.directOnly,false);assert(r.attempts.some(a=>a.strategy==='direct'&&a.result==='refused'&&a.diagnostic?.code==='MOVE_STATION_CONFLICT'));
 assert.equal(api.edit.lastAttempt().success,true);
 api.edit.apply(r.reviewId,apiApprove(r));const accepted=api.edit.lastAttempt();assert.equal(accepted.stage,'apply');assert(accepted.success);assert.equal(accepted.work.limit,4000000);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 const direct=api.edit.preview({...apiGroup(api),directOnly:true});assert.equal(direct.directOnly,true);assert.equal(direct.attempts.length,1);assert.equal(direct.strategy,'direct');api.edit.cancel(direct.reviewId);
});

test('typed API and host boundary diagnostics preserve intent, consent and accepted state',()=>{
 const {host,api,review}=fixture(),base=host.view(),q=apiGroup(api);
 const expect=(fn,code,pattern)=>assert.throws(fn,error=>error instanceof NwDiagnosticError&&nwGetDiagnostic(error).code===code&&pattern.test(error.message));
 expect(()=>api.edit.preview({...q,dx:Infinity}),'INVALID_INPUT',/invalid or zero displacement/);
 expect(()=>api.edit.preview({operation:'mirror'}),'UNSUPPORTED_CAPABILITY',/invalid translation/);
 expect(()=>api.world.generate({preset:'small',seed:42,name:'Test',replace:false}),'CONSENT_REQUIRED',/replacement required/);
 expect(()=>api.edit.preview({operation:'road-split',targetId:q.targetIds[0],distance:0}),'INVALID_INPUT',/positive split distance/);
 expect(()=>api.edit.apply('absent',[]),'STALE_REVIEW',/stale or unknown/);
 const r=api.edit.preview(q);
 expect(()=>api.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED',/exact affected-record consent/);
 assert.equal(host.view(),base);assert(host.isReviewCurrent(review()));
 api.edit.cancel(r.reviewId);
 expect(()=>host.applyMove(review(),[]),'STALE_REVIEW',/Stale/);
 assert.equal(host.view(),base);assert.equal(host.history().undo,0);
});
test('real road geometry refusal carries explicit record evidence and API attempt preserves it',()=>{
 const {host,api}=fixture(),base=host.view(),junction=api.world.getEntities('junction')[0],{x,y}=junction.geometry.position;
 let diagnostic;
 assert.throws(()=>api.edit.preview({operation:'junction-create',x,y}),error=>{
  diagnostic=nwGetDiagnostic(error);return diagnostic?.code==='GEOMETRIC_CONFLICT'&&/junction already occupies coordinates/.test(error.message);
 });
 assert.deepEqual(diagnostic.affectedRecordIds,[junction.id]);
 assert(!Object.hasOwn(diagnostic,'geometryRefs'));
 const a=api.edit.lastAttempt();assert.equal(a.success,false);assert.equal(a.stage,'review');assert.deepEqual(a.diagnostic,diagnostic);
 assert(Object.isFrozen(a.diagnostic)&&Object.isFrozen(a.diagnostic.affectedRecordIds));assert(a.work.spent>0);
 assert.equal(host.view(),base);assert.equal(host.history().undo,0);
});
test('unconverted or unexpected producer errors propagate unchanged without fabricated diagnostics',()=>{
 const error=Error('Native world geometry: unexpected plain error'),v={revision:1};
 const {api}=nwCreatePublicApi({view:()=>v,requestReview:()=>{throw error;},getWork:()=>({review:null,apply:null})});
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:'x',dx:1,dy:0}),e=>e===error);
 const a=api.edit.lastAttempt();assert.equal(a.message,error.message);assert.equal(a.work,null);assert(!Object.hasOwn(a,'diagnostic'));
});

test('API pre-dispatch reporting is observational and does not overwrite attempt evidence or consume consent',()=>{
 const {host,api:original}=fixture(),base=host.view(),seen=[];
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>host.previewCoordinated(q),isReviewCurrent:r=>host.isReviewCurrent(r),requestApply:(r,ids)=>host.applyMove(r,ids),requestCancel:()=>host.cancelMove(),getHistory:()=>host.history(),getWork:()=>host.attemptWork(),onError:e=>seen.push(e)});
 const id=original.world.getEntities('parcel')[0].id,r=api.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),prior=api.edit.lastAttempt();
 for(const [fn,code] of [[()=>api.edit.preview({operation:'mirror'}),'UNSUPPORTED_CAPABILITY'],[()=>api.edit.apply(r.reviewId,[]),'CONSENT_REQUIRED'],[()=>api.edit.apply('stale',[]),'STALE_REVIEW']]){
  assert.throws(fn,e=>seen.at(-1)===e&&nwGetDiagnostic(e).code===code);assert.equal(api.edit.lastAttempt(),prior);assert.equal(host.view(),base);
 }
 assert.equal(api.edit.apply(r.reviewId,apiApprove(r)).revision,base.revision+1);
});
test('diagnostic reporter cannot replace unexpected thrown error',()=>{
 const original=Error('unexpected'),v={revision:1};
 const {api}=nwCreatePublicApi({view:()=>v,requestReview:()=>{throw original;},getWork:()=>({review:null,apply:null}),onError:()=>{throw Error('reporter failed');}});
 assert.throws(()=>api.edit.preview({operation:'translate',targetId:'x',dx:1,dy:0}),e=>e===original);
});

test('public rotation uses exact reviewed commitment and preserves pending reviews on invalid input',async()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id);
 assert(api.capabilities.includes('edit.rotate'));assert(api.capabilities.includes('edit.rotationClearance'));
 const r=api.edit.preview({operation:'rotate',targetIds:[...ids].reverse(),angleDegrees:180});
 assert.equal(r.intent.angleDegrees,-180);assert.deepEqual(r.intent.targetIds,[...ids].sort());assert.equal(r.allowClearance,false);
 assert.deepEqual(api.world.getSnapshot(),base);
 for(const bad of [{operation:'rotate',targetIds:ids,angleDegrees:0},{operation:'rotate',targetIds:ids,angleDegrees:90,allowClearance:'yes'},{operation:'rotate',targetIds:ids,angleDegrees:90,pivot:{x:0,y:Infinity}}])assert.throws(()=>api.edit.preview(bad),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const notices=[],off=api.events.on('worldChanged',e=>notices.push(e.reason));
 const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(receipt.revision,base.revision+1);assert.equal(receipt.history.undo,1);
 const after=api.world.getSnapshot();api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 await Promise.resolve();assert.deepEqual(notices,['apply','undo','redo']);off();
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>e.diagnostic?.code==='STALE_REVIEW');
});

test('public scaling exposes capabilities and uses exact review, consent and history',()=>{
 const {api}=fixture(),building=api.world.getEntities('building')[0],base=api.world.getSnapshot();
 for(const c of ['edit.scale','edit.resize','edit.groupScale','edit.spacingScale'])assert(api.capabilities.includes(c));
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factor:0.5};
 const review=api.edit.preview(q);
 assert.deepEqual(review.intent,q);assert.equal(review.requiresConsent,true);
 assert.deepEqual(api.world.getSnapshot(),base);
 for(const bad of [{...q,factor:1},{...q,mode:'group'},{...q,allowClearance:true},{...q,pivot:{x:0,y:'0'}}])
  assert.throws(()=>api.edit.preview(bad),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),base);
 const result=api.edit.apply(review.reviewId,review.effects.map(e=>e.id)),after=api.world.getSnapshot();
 assert.equal(result.history.undo,1);assert.equal(after.revision,base.revision+1);
 assert.notDeepEqual(after.project,base.project);
 assert.equal(api.world.getEntity(building.id).geometry.transform.rotation,building.geometry.transform.rotation);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
});

test('group scaling and spacing compose with translation and rotation through one API history',()=>{
 const {api,host}=fixture(),base=api.world.getSnapshot().project,ids=api.world.getEntities('parcel').slice(0,2).map(e=>e.id),states=[base];
 const commit=q=>{
  const before=api.world.getSnapshot(),r=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),before);
  assert(r.effects.every(e=>ids.includes(e.id)));
  const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  assert.equal(receipt.revision,before.revision+1);
  states.push(api.world.getSnapshot().project);
 };
 commit({operation:'group-translate',targetIds:ids,dx:1,dy:0});
 commit({operation:'rotate',targetIds:ids,angleDegrees:180});
 commit({operation:'scale',mode:'group',targetIds:[...ids].reverse(),factor:0.5});
 const scaled=ids.map(id=>api.world.getEntity(id));
 commit({operation:'scale',mode:'spacing',targetIds:ids,factor:1.05});
 for(const old of scaled){
  const next=api.world.getEntity(old.id),a=old.geometry.polygons[0].outer,b=next.geometry.polygons[0].outer;
  for(let i=0;i<a.length;i++){
   assert(Math.abs((b[i].x-b[0].x)-(a[i].x-a[0].x))<1e-9);
   assert(Math.abs((b[i].y-b[0].y)-(a[i].y-a[0].y))<1e-9);
  }
 }
 commit({operation:'group-translate',targetIds:ids,dx:-0.5,dy:0});
 assert.equal(api.edit.history().undo,5);
 const before=host.view(),history=host.history(),road=api.world.getEntities('road')[0];
 assert.throws(()=>api.edit.preview({operation:'scale',mode:'resize',targetIds:[road.id],factor:0.5}),e=>e.diagnostic?.code==='UNSUPPORTED_CAPABILITY');
 assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,states[i]);}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states[i]);}
});

test('custom world pivot survives API review and replay, with exact geometry and history',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],pivot={x:0,y:0};
 assert(api.capabilities.includes('edit.customPivot'));
 for(const q of [{operation:'rotate',targetIds:[p.id],angleDegrees:90,pivot},{operation:'scale',mode:'resize',targetIds:[p.id],factor:.5,pivot}]){
  const r=api.edit.preview(q);assert.deepEqual(r.intent.pivot,pivot);assert.deepEqual(api.world.getSnapshot().project,base.project);
  assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
  api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  const after=api.world.getSnapshot().project,points=api.world.getEntity(p.id).geometry.polygons[0].outer;
  assert.deepEqual(points,p.geometry.polygons[0].outer.map(v=>q.operation==='rotate'?{x:-v.y||0,y:v.x||0}:{x:v.x*.5,y:v.y*.5}));
  api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
  api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after);
  api.edit.undo();
 }
});

function indexed(api,q){return api.edit.preview(q,api.edit.vertexReference());}
test('functional frontage uses exact reviewed API transactions and retains the named entrance',()=>{
 const {api,host}=fixture(),b=api.world.getEntities('building')[0],before=host.view(),q={operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1};
 assert(api.capabilities.includes('edit.frontage'));
 const r=indexed(api,q);assert.deepEqual(r.intent,q);assert.equal(host.view(),before);assert(r.requiresConsent);
 api.edit.cancel(r.reviewId);assert.equal(host.view(),before);
 const review=indexed(api,q);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const after=api.world.getEntity(b.id),a=b.geometry.polygons[0].outer[1],d=b.geometry.polygons[0].outer[2];
 assert.deepEqual(after.payload.ports[0].point,{x:(a.x+d.x)/2,y:(a.y+d.y)/2});assert.equal(after.payload.ports[0].key,b.payload.ports[0].key);assert.deepEqual(after.geometry,b.geometry);
 assert.throws(()=>api.edit.apply(review.reviewId,review.effects.map(e=>e.id)),/stale or unknown/);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.document.project);api.edit.redo();assert.deepEqual(api.world.getEntity(b.id),after);
 assert.throws(()=>indexed(api,{...q,edgeIndex:-1}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('public vertex edits use the same immutable reviewed transaction, exact consent and history',()=>{
 const {api,host}=fixture(),base=host.view(),parcel=api.world.getEntities('parcel')[0],edge={targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0};
 for(const capability of ['edit.vertices','edit.vertexTopology','edit.vertexFrontage','edit.pathPoints'])assert(api.capabilities.includes(capability));
 const q={operation:'vertex-insert',edge,fraction:.5},r=indexed(api,q);
 assert.equal(host.view(),base);assert.equal(r.vertexPlan.family,'polygon');assert(Object.isFrozen(r.vertexPlan.lineage));
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view();
 assert.equal(api.world.getEntity(parcel.id).geometry.polygons[0].outer.length,parcel.geometry.polygons[0].outer.length+1);
 api.edit.undo();assert.deepEqual(host.view().document.project,base.document.project);
 api.edit.redo();const restored=host.view(),restoredHistory=host.history();assert.deepEqual(restored.document.project,after.document.project);
 const stale=indexed(api,{operation:'vertex-delete',vertices:[{...edge,vertexIndex:1}]});
 api.edit.cancel(stale.reviewId);assert.throws(()=>api.edit.apply(stale.reviewId,stale.effects.map(e=>e.id)),e=>e.diagnostic?.code==='STALE_REVIEW');
 assert.equal(host.view(),restored);assert.deepEqual(host.history(),restoredHistory);
 assert.throws(()=>indexed(api,{...q,extra:true}),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.equal(host.view(),restored);assert.deepEqual(host.history(),restoredHistory);
});
test('public recovered frontage is reviewed and cold-replayed with exact route plan',()=>{
 const {api,host}=fixture(),base=host.view(),b=api.world.getEntities('building')[0],ring=b.geometry.polygons[0].outer,p=b.payload.ports[0].point;
 const i=ring.findIndex((a,k)=>{const d=ring[(k+1)%ring.length];return a.y===d.y&&p.y===a.y&&p.x>Math.min(a.x,d.x)&&p.x<Math.max(a.x,d.x);});
 const a=ring[i],d=ring[(i+1)%ring.length],dy=Math.sign(d.x-a.x)*.25;
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:b.id,polygonIndex:0,ringIndex:0,vertexIndex:i},dx:0,dy}};
 const r=indexed(api,q);assert.equal(host.view(),base);assert.equal(r.vertexPlan.family,'frontage');assert(Object.isFrozen(r.vertexPlan.station));
 assert(r.effects.length>=2);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getEntity(b.id).payload.ports[0].point.y,p.y+dy);
 api.edit.undo();assert.deepEqual(host.view().document.project,base.document.project);
});
test('public path insert and remove are atomic and reject endpoint movement',()=>{
 const {api,host}=fixture(),path=api.world.getEntities('accessPath')[0],base=host.view(),q={operation:'path-point-insert',targetId:path.id,segmentIndex:0,fraction:.5};
 const r=indexed(api,q);assert.equal(r.vertexPlan.family,'path');api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.equal(api.world.getEntity(path.id).geometry.points.length,3);
 const before=host.view();assert.throws(()=>indexed(api,{operation:'path-point-move',targetId:path.id,pointIndices:[0],dx:1,dy:0}),e=>e.diagnostic?.code==='INVALID_INPUT');assert.equal(host.view(),before);
 const del=indexed(api,{operation:'path-point-delete',targetId:path.id,pointIndices:[1]});api.edit.apply(del.reviewId,del.effects.map(e=>e.id));assert.deepEqual(host.view().document.project,base.document.project);
});


import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwValidateRelationships,nwValidateExclusiveAccessRoute,nwWithResearchRouteBounds,nwWithResearchRelationshipGrid} from '../src/native/world-relationships.js';
import {nwRepairReshapedRoadDependents,nwAccessFrontageProvider} from '../src/native/world-access.js';
import {nwReserveRoadEdit,nwBuildRoadEdit,nwVerifyRoadEditDelta} from '../src/native/world-road-edit.js';
import {nwBuildPathPointEdit,nwVerifyPathPointDelta} from '../src/native/world-path-vertices.js';
test('RE-12H composed vertex transactions are identical in off, demand and warm fact modes',()=>{
 const results=[];
 for(const mode of ['off','demand','warm']){
  const {api,host}=fixture(mode),base=api.world.getSnapshot(),states=[base.project],outcomes=[],work=[];
  const parcel=api.world.getEntities('parcel')[0],building=api.world.getEntities('building')[0],path=api.world.getEntities('accessPath')[0];
  const addr=(entity,vertexIndex=0)=>({targetId:entity.id,polygonIndex:0,ringIndex:0,vertexIndex});
  const run=q=>{
   const before=host.view(),history=host.history(),r=indexed(api,q);
   assert.equal(host.view(),before);assert.deepEqual(host.history(),history);assert(r.requiresConsent);
   const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),after=api.world.getSnapshot();
   assert.equal(after.revision,before.revision+1);assert.equal(receipt.history.undo,history.undo+1);
   assert.deepEqual(receipt.effects,r.effects);assert.deepEqual(after.project.world.allocation,base.project.world.allocation);
   assert.deepEqual(after.project.world.entities.map(e=>e.id),base.project.world.entities.map(e=>e.id));
   assert.deepEqual(after.project.world.relations.map(e=>e.id),base.project.world.relations.map(e=>e.id));
   assert.deepEqual(after.project.world.policies,base.project.world.policies);
   nwValidateRelationships(after.project);states.push(after.project);
   outcomes.push({operation:q.operation,intent:r.intent,plan:r.vertexPlan,effects:r.effects});
   assert(r.work<=2000000);assert(receipt.work.apply.success&&receipt.work.apply.spent<=4000000);
   work.push({operation:q.operation,review:r.work,apply:receipt.work.apply.spent});
  };
  const ring=parcel.geometry.polygons[0].outer,a=ring[0],b=ring[1],center={x:ring.reduce((n,p)=>n+p.x,0)/ring.length,y:ring.reduce((n,p)=>n+p.y,0)/ring.length};
  const dx=Math.sign(center.x-(a.x+b.x)/2)*.25,dy=Math.sign(center.y-(a.y+b.y)/2)*.25;
  run({operation:'vertex-insert',edge:addr(parcel),fraction:.5});
  run({operation:'vertex-move',vertices:[addr(parcel,1)],dx,dy});
  run({operation:'vertex-delete',vertices:[addr(parcel,1)]});
  assert.deepEqual(api.world.getEntity(parcel.id),parcel);
  run({operation:'edge-move',edge:addr(parcel),dx,dy});
  const br=building.geometry.polygons[0].outer,port=building.payload.ports[0].point;
  const i=br.findIndex((a,k)=>{const b=br[(k+1)%br.length];return a.y===b.y&&a.y===port.y&&port.x>Math.min(a.x,b.x)&&port.x<Math.max(a.x,b.x);});
  assert(i>=0);
  run({operation:'vertex-frontage',edit:{operation:'edge-move',edge:addr(building,i),dx:0,dy:Math.sign(br[(i+1)%br.length].x-br[i].x)*.25}});
  // The next path is a different consumer from the reshaped building.
  const other=api.world.getEntities('accessPath').find(e=>e.id!==path.id&&e.geometry.points.length===2);
  assert(other);const endpoints=other.geometry.points;
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:0,fraction:.5});
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:0,fraction:.5});
  run({operation:'path-point-insert',targetId:other.id,segmentIndex:2,fraction:.5});
  run({operation:'path-point-move',targetId:other.id,pointIndices:[2],dx:.25,dy:0});
  const bent=api.world.getEntity(other.id).geometry.points;assert.deepEqual([bent[0],bent.at(-1)],endpoints);
  run({operation:'path-point-delete',targetId:other.id,pointIndices:[3,1,2]});
  assert.deepEqual(api.world.getEntity(other.id),other);
  // Refusal with redo history: no unintended state or history mutation.
  api.edit.undo();const preserved=host.view(),history=host.history();
  assert.throws(()=>indexed(api,{operation:'path-point-move',targetId:other.id,pointIndices:[0],dx:1,dy:0}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.equal(host.view(),preserved);assert.deepEqual(host.history(),history);
  api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states.at(-1));
  for(let k=states.length-2;k>=0;k--){api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,states[k]);}
  for(let k=1;k<states.length;k++){api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,states[k]);}
  const final=api.world.getSnapshot().project,save=host.save(),r=indexed(api,{operation:'vertex-insert',edge:addr(parcel),fraction:.5});
  host.open(save);assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(final));
  assert.deepEqual(host.save(),save);assert.equal(host.history().undo,0);
  assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  results.push({states,outcomes});
  console.log('ROYAL_SCULPTOR_COMPOSITION '+JSON.stringify({mode,operations:work.length,work,archive:true,history:true,stale:true}));
 }
 assert.deepEqual(results[1],results[0]);assert.deepEqual(results[2],results[0]);
});


import {nwFinishAccepted,nwFailureKind} from '../src/native/preview-failure.js';
test('indexed requests are bound to the exact session and revision, without consuming an existing valid review',()=>{
 const {api,host}=fixture(),before=api.world.getVertexSnapshot(),p=before.project.world.entities.find(e=>e.kind==='parcel'),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 assert(Object.isFrozen(before.reference));assert.deepEqual(before.reference,api.edit.vertexReference());
 assert(api.capabilities.includes('edit.revisionBoundReferences'));
 const r=api.edit.preview(q,before.reference),base=host.view();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const invalid={...before.reference};Object.defineProperty(invalid,'revision',{enumerable:true,get(){throw Error('getter called');}});
 assert.throws(()=>api.edit.preview(q,invalid),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 for(const change of [()=>{},()=>api.edit.undo(),()=>api.edit.redo(),()=>host.open(host.save()),()=>api.world.generate({preset:'small',seed:42,name:'Fresh',replace:true})]){
  change();const v=host.view(),hist=host.history();
  assert.throws(()=>api.edit.preview(q,before.reference),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  assert.equal(host.view(),v);assert.deepEqual(host.history(),hist);
 }
 const other=fixture(),foreign={...api.edit.vertexReference(),session:'not-this-session'};
 assert.throws(()=>other.api.edit.preview(q,foreign),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
});
test('accepted presentation faults cannot undo or duplicate commitment; repair and notification are independent',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],base=host.view(),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5},r=indexed(api,q);
 const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),accepted=host.view(),history=host.history(),first=new Error('draw failure'),second=new Error('repair failure'),third=new Error('notice failure'),faults=[];let presents=0,repairs=0,notices=0;
 const result=nwFinishAccepted(accepted,{present(){presents++;throw first;},repair(){repairs++;throw second;},notify(){notices++;throw third;},report(e,c){faults.push({e,c});}});
 assert.equal(result,accepted);assert.equal(host.view(),accepted);assert.equal(accepted.revision,base.revision+1);assert.equal(receipt.revision,accepted.revision);assert.deepEqual(host.history(),history);
 assert.deepEqual([presents,repairs,notices],[1,1,1]);assert.deepEqual(faults.map(f=>f.e),[first,second,third]);assert.deepEqual(faults.map(f=>f.c.stage),['presentation','presentation-repair','notification']);assert(faults.every(f=>f.c.committed&&f.c.revision===accepted.revision));
 assert.equal(nwFailureKind(first),'internal');assert.equal(nwFailureKind(new NwDiagnosticError('RESOURCE_EXHAUSTED','cap')),'resource');assert.equal(nwFailureKind(new NwDiagnosticError('INVALID_INPUT','bad request')),'refusal');
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
});
test('subscriber exceptions and rejected promises are observational and do not consume accepted history',async()=>{
 const {api,host}=fixture(),events=[];api.events.on('worldChanged',()=>{throw new Error('sync listener');});api.events.on('worldChanged',async()=>{throw new Error('async listener');});api.events.on('worldChanged',e=>events.push(e));
 const p=api.world.getEntities('parcel')[0],r=indexed(api,{operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5}),receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),accepted=host.view();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(events.length,1);assert.equal(events[0].revision,receipt.revision);assert.equal(host.view(),accepted);assert.equal(host.history().undo,1);
 assert.equal(api.edit.lastFault().stage,'subscriber');assert.equal(api.edit.lastFault().committed,true);assert.equal(api.edit.lastFault().revision,receipt.revision);
});


import {nwCreateDiagnosticJournal,nwCreateRecoverySlot,NW_CHECKPOINT_KEY,NW_CHECKPOINT_ALTERNATE_KEY,NW_CHECKPOINT_LIMIT,NW_JOURNAL_LIMITS} from '../src/native/preview-intelligence.js';
test('journal is bounded, redacted, detached and observational; reports omit world unless explicitly supplied',()=>{
 const journal=nwCreateDiagnosticJournal(),id='e:'+'a'.repeat(32)+':1',error=new NwDiagnosticError('GEOMETRIC_CONFLICT','secret@example.com',{affectedRecordIds:[id],geometryRefs:[{recordId:id,part:'edge',polygonIndex:0,ringIndex:0,index:1}]});
 for(let i=0;i<100;i++)journal.record({stage:'review',operation:'vertex-move',revision:i,session:'a'.repeat(32),error,work:{spent:50,limit:100}});
 const snapshot=journal.snapshot();assert.equal(snapshot.entries.length,64);assert(snapshot.bytes<=NW_JOURNAL_LIMITS.bytes);assert.equal(snapshot.entries[0].revision,36);assert(Object.isFrozen(snapshot.entries[0]));
 const report=journal.report({apiVersion:'0.15.0',revision:99,session:'a'.repeat(32)});
 assert(!JSON.stringify(report).includes('secret@example.com'));assert(!Object.hasOwn(report,'archive'));assert.equal(report.journal.entries.at(-1).diagnostic.geometryRefs[0].index,1);
 journal.clear();assert.equal(journal.snapshot().entries.length,0);assert.equal(snapshot.entries.length,64);
});
test('recovery slot preserves last good archive on quota, corrupt input and oversize failure',()=>{
 const {api,host}=fixture(),store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},slot=nwCreateRecoverySlot(()=>storage),base=host.view(),save=host.save();
 assert.equal(slot.present(),false);slot.write(save);assert.deepEqual(slot.read(),save);
 const prior=store.get(NW_CHECKPOINT_KEY);storage.setItem=()=>{throw Error('quota');};
 assert.throws(()=>slot.write(save),/quota/);assert.equal(store.get(NW_CHECKPOINT_KEY),prior);
 assert.throws(()=>slot.write(new Uint8Array(NW_CHECKPOINT_LIMIT+1)));assert.throws(()=>slot.write(new TextEncoder().encode('bad')));
 store.set(NW_CHECKPOINT_KEY,'bad');assert.throws(()=>slot.read());assert.equal(host.view(),base);
 store.set(NW_CHECKPOINT_KEY,prior);host.open(slot.read());assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(base.document.project));assert.equal(host.history().undo,0);
 slot.clear();assert.equal(slot.present(),false);
});
test('public journal records genuine attempt and accepted evidence and can be cleared',()=>{
 const {api}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 const r=indexed(api,q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const entries=api.edit.diagnosticJournal().entries;
 assert(entries.some(e=>e.stage==='review'&&e.operation==='vertex-insert'&&e.success&&e.work.spent>0));
 assert(entries.some(e=>e.stage==='apply'&&e.committed));api.edit.clearDiagnosticJournal();assert.equal(api.edit.diagnosticJournal().entries.length,0);
});


import {readFile} from 'node:fs/promises';
import {nwRequireIndependentVerification} from '../src/native/world-diagnostic.js';
// RS-C: instrument a private test-only copy of the real host source. The
// production module, standalone bundle and API contain no injection hook.
async function calamityHostFactory(editor=false){
 const url=new URL('../src/native/preview-host.js',import.meta.url);
 let source=await readFile(url,'utf8');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 function inject(anchor,replacement){assert.equal(source.split(anchor).length,2,'fault anchor changed: '+anchor);source=source.replace(anchor,replacement);}
 inject("researchAdmissionGrid=false}={})","researchAdmissionGrid=false,calamity=()=>{},historyTamper=(kind,project)=>project,applyTamper=next=>next}={})");
 inject('const reservation=construction?chosen.plan:service||vertex||frontage','calamity("review-after-choice",m);\n  const reservation=construction?chosen.plan:service||vertex||frontage');
 inject('if(service)nwVerifyAccessServiceDelta(project,proposal.project','calamity("review-verifier",m);\n  if(service)nwVerifyAccessServiceDelta(project,proposal.project');
 inject('const project=p.base.document.project;','const project=p.base.document.project;calamity("apply-before-replay",m);');
 inject('if(p.service)nwVerifyAccessServiceDelta(project,next.project','calamity("apply-verifier",m);\n   if(p.service)nwVerifyAccessServiceDelta(project,next.project');
 inject('const encodeApply=()=>nwRequireIndependentVerification(()=>canonicalApply(next.project));','const encodeApply=()=>nwRequireIndependentVerification(()=>{calamity("apply-canonical",m);return canonicalApply(next.project);});');
 inject('const run=()=>nwCanonicalWorldBytes(project,m);','const run=()=>{calamity("history-canonical",m);return nwCanonicalWorldBytes(project,m);};');
 inject('const historyLaw=(kind,project)=>historyProof(kind,()=>{','const historyLaw=(kind,project)=>historyProof(kind,()=>{project=historyTamper(kind,project,m);');
 inject('const complete=next=>{','const complete=next=>{next=applyTamper(next);');
 inject('const expectedBytes=entry.packed?', 'calamity("history-before-unpack",m);const expectedBytes=entry.packed?');
 inject('if(accepted!==p.base)throw new NwDiagnosticError','calamity("apply-before-cache",m);\n   if(accepted!==p.base)throw new NwDiagnosticError');
 inject('undoStack=history;redoStack=[];revision++;accepted=staged;','calamity("apply-after-cache",m);\n   undoStack=history;redoStack=[];revision++;accepted=staged;');
 return (await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64')))[editor?'nwCreateEditorHost':'nwCreatePreviewHost'];
}
test('Royal Calamity matrix: genuine host review, verification, apply and cache-boundary failures preserve accepted world',async()=>{
 const create=await calamityHostFactory(),results=[];
 for(const factMode of ['off','warm']){
  let n=0,armed=null,kind=null;
  const injected=new Error('calamity: unexpected subsystem exception');
  const host=create({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-01T00:00:00.000Z',calamity(stage,m){if(stage!==armed)return;if(kind==='budget'){m.spend(m.snapshot().remaining+1);return;}throw injected;}});
  host.generate({preset:'small',seed:42,name:'Calamity'});
  const p=host.view().document.project.world.entities.find(e=>e.kind==='parcel'),q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
  const initial=host.previewVertex(q);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  for(const stage of ['review-after-choice','review-verifier','apply-before-replay','apply-verifier','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
   armed=null;const review=stage.startsWith('apply')?host.previewVertex(q):null;armed=stage;kind=fault;
   const expected=fault==='budget'?'RESOURCE_EXHAUSTED':stage.includes('verifier')?'INTERNAL_VERIFICATION_DEFECT':null;
   assert.throws(()=>review?host.applyMove(review,review.effects.map(e=>e.id)):host.previewVertex(q),e=>expected?nwGetDiagnostic(e)?.code===expected:e===injected);
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
   const work=host.attemptWork()[review?'apply':'review'];assert.equal(work.success,false);assert(work.spent<=work.limit);
   if(review){assert.equal(host.isReviewCurrent(review),false);assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');}
   results.push({mode:factMode,stage,fault,spent:work.spent,limit:work.limit});
  }
  armed=null;host.redo();host.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const r=host.previewVertex(q);host.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(host.view().document.project);assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
 }
 console.log('ROYAL_CALAMITY_HOST '+JSON.stringify({cases:results.length,results,atomic:true,recovered:true}));
});
test('Royal Calamity: malformed review/consent, corrupt archive and cache modes retain exact accepted state',()=>{
 for(const mode of ['off','warm']){
  const {api,host}=fixture(mode),base=host.view(),bytes=nwCanonicalWorldBytes(base.document.project),history=host.history(),p=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
  let reads=0;const malicious={...q.edge};Object.defineProperty(malicious,'vertexIndex',{enumerable:true,get(){reads++;throw Error('accessor executed');}});
  assert.throws(()=>indexed(api,{...q,edge:malicious}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(reads,0);
  const r=indexed(api,q),ids=r.effects.map(e=>e.id),bad=[...ids];Object.defineProperty(bad,'0',{enumerable:true,get(){reads++;throw Error('consent getter');}});
  assert.throws(()=>api.edit.apply(r.reviewId,bad),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(reads,0);
  assert.throws(()=>host.open(new TextEncoder().encode('{"format":"mappo-project"}')));
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  api.edit.apply(r.reviewId,ids);assert.equal(host.history().undo,1);
 }
});


import {nwFormationMoves,nwNormalizeFormation} from '../src/native/world-formation.js';
test('Royal Compass formation uses one exact reviewed transaction, one event and one undo',async()=>{
 const {api,host}=fixture(),base=host.view(),parcels=api.world.getEntities('parcel'),history=host.history(),events=[];
 const off=api.events.on('worldChanged',e=>events.push(e));
 let request,moves;
 for(const a of parcels.slice(0,8))for(const b of parcels.slice(0,8)){
  if(request||a.id===b.id)continue;
  const q={operation:'formation',targetIds:[a.id,b.id],mode:'left'};
  try{moves=nwFormationMoves(base.document.project,q);request=q;}catch(e){if(nwGetDiagnostic(e)?.code!=='INVALID_INPUT')throw e;}
 }
 assert(request);assert(api.capabilities.includes('edit.formation'));
 const r=api.edit.preview(request);assert.equal(r.strategy,'formation');assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 assert.deepEqual(r.effects.map(e=>e.id),moves.map(q=>q.targetId));api.edit.cancel(r.reviewId);
 const again=api.edit.preview({...request,targetIds:[...request.targetIds].reverse()});assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));await Promise.resolve();assert.equal(events.length,1);assert.equal(host.history().undo,1);
 for(const q of moves){const a=base.document.project.world.entities.find(e=>e.id===q.targetId),b=api.world.getEntity(q.targetId);assert.deepEqual(b.geometry.polygons,a.geometry.polygons.map(p=>({outer:p.outer.map(v=>({...v,x:v.x+q.dx||0,y:v.y+q.dy||0})),holes:p.holes.map(h=>h.map(v=>({...v,x:v.x+q.dx||0,y:v.y+q.dy||0})))})));}
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.document.project);off();
 const bad={...request};Object.defineProperty(bad,'mode',{enumerable:true,get(){throw Error('getter must not execute');}});assert.throws(()=>nwNormalizeFormation(bad),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});
test('formation distribution fixes outer anchors and computes equal centers or gaps',()=>{
 const p=(id,x,w)=>({id,kind:'parcel',geometry:{kind:'area',polygons:[{outer:[{x,y:0},{x:x+w,y:0},{x:x+w,y:2},{x,y:2}],holes:[]}]}});
 const base={world:{entities:[p('a',0,2),p('b',4,4),p('c',20,2)]}},ids=['c','a','b'];
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'centers-x'}).map(q=>[q.targetId,q.dx]),[['b',5]]);
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'gaps-x'}).map(q=>[q.targetId,q.dx]),[['b',5]]);
 assert.deepEqual(nwFormationMoves(base,{operation:'formation',targetIds:ids,mode:'left'}).map(q=>[q.targetId,q.dx]),[['b',-4],['c',-20]]);
});

test('Royal Replication creates fresh IDs atomically, retains allocation after undo, and preserves originals',()=>{
 const {api,host}=fixture(),base=host.view(),p=api.world.getEntities('parcel')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy',dx:1,dy:2};
 assert(api.capabilities.includes('edit.replication'));const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='parcel').id;
 assert.notEqual(id,p.id);assert.equal(host.view(),base);assert(r.effects.every(e=>e.action==='create'));api.edit.cancel(r.reviewId);
 const again=api.edit.preview(q);assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));assert.equal(host.history().undo,1);
 assert.deepEqual(api.world.getEntity(p.id),p);const copy=api.world.getEntity(id);assert.equal(copy.origin,'authored');
 assert.deepEqual(copy.geometry.polygons[0].outer,p.geometry.polygons[0].outer.map(v=>({x:v.x+1,y:v.y+2})));
 api.edit.undo();assert.equal(api.world.getEntities('parcel').some(e=>e.id===id),false);
 const next=api.edit.preview(q);assert.notEqual(next.effects.find(e=>e.kind==='parcel').id,id);api.edit.cancel(next.reviewId);
});
test('Royal Replication mirror copy preserves winding and original, reflection is exact on parcel',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy-mirror-x',dx:5,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='parcel').id;api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const ring=p.geometry.polygons[0].outer,pivot=(Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2;
 assert.deepEqual(api.world.getEntity(id).geometry.polygons[0].outer,ring.map(v=>({x:2*pivot-v.x+5,y:v.y})).reverse());
 assert.deepEqual(api.world.getEntity(p.id),p);assert.equal(host.history().undo,1);
});
test('replication refuses copying protected source, duplicate roots and unsupported road',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],road=api.world.getEntities('road')[0],q={operation:'replicate',targetIds:[p.id],mode:'copy',dx:2,dy:0};
 const lock=host.previewPolicy({kind:'lock',targetId:p.id,aspect:'existence',enabled:true});host.applyMove(lock,lock.effects.map(e=>e.id));const base=host.view();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.throws(()=>api.edit.preview({...q,targetIds:[p.id,p.id]}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({...q,targetIds:[road.id]}),e=>nwGetDiagnostic(e)?.code==='UNSUPPORTED_CAPABILITY');assert.equal(host.view(),base);
});


import {nwEncodeNativeDocument,nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwCreateStructureMeter,nwCreateResearchEditMeter} from '../src/native/world-structure.js';
import {nwGeometryWorldPolygons,nwBuildObstructionGrid,nwQueryObstructionGrid,nwValidateGeometry as nwGuardianGeometry} from '../src/native/world-geometry.js';
import {nwPosePoint} from '../src/native/world-pose.js';
import {nwChooseReplication,nwBuildReviewedReplication,nwVerifyReplicationDelta} from '../src/native/world-replication.js';
// Controlled sparse city retains a real generated road and exclusive
// entrance. Remove other consumers and routes, not the service network.
function replicationFunctionalFixture(){
 const {api,host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world;
 const b=w.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 const removed=new Set(w.entities.filter(e=>e.kind==='building'&&e.id!==b.id||e.kind==='accessPath'&&e.id!==path.id).map(e=>e.id));
 w.entities=w.entities.filter(e=>!removed.has(e.id));w.relations=w.relations.filter(r=>!removed.has(r.sourceId)&&!removed.has(r.targetId));
 const view=host.open(nwEncodeNativeDocument(doc));
 return {api,host,base:view.document.project,b,binding,path,connection};
}
function replicationAssertService(p,id,source){
 const w=p.world,b=w.entities.find(e=>e.id===id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
 assert(binding);const path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 assert(connection);assert(w.entities.some(e=>e.id===connection.targetId&&e.kind==='road'));
 assert.equal(b.payload.height,source.payload.height);assert.equal(b.payload.functionalClass,'access-required');
 assert.equal(b.payload.ports[0].key,source.payload.ports[0].key);
 const entry=nwPosePoint(b.payload.ports[0].point,b.geometry.transform),v=path.geometry.points[binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1];
 assert.deepEqual(v,{...entry,z:0});nwValidateRelationships(p);
 return {b,binding,path,connection};
}
test('functional replication creates independent access records and exact replay; no source mutation',()=>{
 const {api,host,base,b,binding,path,connection}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const result=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000));assert.deepEqual(result.project,chosen.proposal.project);
 nwVerifyReplicationDelta(base,result.project,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000));
 const r=api.edit.preview(q),newId=r.effects.find(e=>e.kind==='building').id;
 assert.equal(host.view().document.project,base);assert.equal(r.effects.length,5);assert(r.effects.every(e=>e.action==='create'));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project,service=replicationAssertService(after,newId,b);
 assert.notEqual(service.binding.id,binding.id);assert.notEqual(service.path.id,path.id);assert.notEqual(service.connection.id,connection.id);
 assert.equal(service.path.origin,'reconstructed');assert.equal(service.b.origin,'authored');
 assert.deepEqual(service.b.geometry.transform,{...b.geometry.transform,x:b.geometry.transform.x+20});
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 const altered=structuredClone(result.project);altered.world.entities.find(e=>e.id===b.id).payload.height++;
 assert.throws(()=>nwVerifyReplicationDelta(base,altered,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
 api.edit.undo();assert.deepEqual(host.view().document.project,{...base,world:{...base.world,allocation:after.world.allocation}});
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(after));
});
test('functional mirror X preserves identities; reflected copy Y reaches opposite road side',()=>{
 const {api,host,base,b,binding,path,connection}=replicationFunctionalFixture();
 const mirror={operation:'replicate',targetIds:[b.id],mode:'mirror-x',dx:0,dy:0};
 const before=host.view(),r=api.edit.preview(mirror);assert.equal(host.view(),before);assert(r.effects.every(e=>e.action!=='create'&&e.action!=='retire'));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project,s=replicationAssertService(after,b.id,b);
 assert.equal(s.binding.id,binding.id);assert.equal(s.path.id,path.id);assert.equal(s.connection.id,connection.id);assert.deepEqual(after.world.allocation,base.world.allocation);
 const points=e=>nwGeometryWorldPolygons(e,nwCreateStructureMeter()).flatMap(p=>p.outer).map(v=>[v.x,v.y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 assert.deepEqual(points(s.b),points(b));api.edit.undo();assert.deepEqual(host.view().document.project,base);
 // Reflect across the source bounds center then offset across the
 // horizontal provider centerline, giving the copy a north-facing door.
 const ys=points(b).map(v=>v[1]),pivot=(Math.min(...ys)+Math.max(...ys))/2,road=base.world.entities.find(e=>e.id===connection.targetId),j=base.world.entities.find(e=>e.id===road.payload.startId);
 const q={operation:'replicate',targetIds:[b.id],mode:'copy-mirror-y',dx:0,dy:2*(j.geometry.position.y-pivot)};
 const rr=api.edit.preview(q),id=rr.effects.find(e=>e.kind==='building').id;api.edit.apply(rr.reviewId,rr.effects.map(e=>e.id));
 const ss=replicationAssertService(host.view().document.project,id,b);
 assert.equal(ss.connection.targetId,connection.targetId);assert.notEqual(ss.connection.payload.targetPort.side,connection.payload.targetPort.side);
 assert.deepEqual(points(ss.b),points(b).map(([x,y])=>[x,2*j.geometry.position.y-y]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]));
});
test('overlapping functional copy refuses atomically without allocation, history or events',()=>{
 const {api,host,b}=replicationFunctionalFixture(),before=host.view(),history=host.history();
 assert.throws(()=>api.edit.preview({operation:'replicate',targetIds:[b.id],mode:'copy',dx:1,dy:0}),e=>['NO_VERIFIED_CANDIDATE','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT'].includes(nwGetDiagnostic(e)?.code));
 assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
});

test('Open Kingdom: land, protection and retirement use exact public review and commit',()=>{
 const {api,host}=fixture();
 const before=host.view(),q={operation:'land-create',minX:160,minY:0,maxX:180,maxY:20};
 assert(api.capabilities.includes('edit.land'));assert(api.capabilities.includes('edit.policy'));assert(api.capabilities.includes('edit.retire'));
 const create=api.edit.preview(q);assert.equal(host.view(),before);
 const id=create.effects.find(e=>e.kind==='parcel'&&e.action==='create').id;
 api.edit.apply(create.reviewId,create.effects.map(e=>e.id));assert(api.world.getEntity(id));
 const reshape=api.edit.preview({operation:'land-reshape',targetId:id,minX:160,minY:0,maxX:182,maxY:20});
 api.edit.apply(reshape.reviewId,reshape.effects.map(e=>e.id));
 const split=api.edit.preview({operation:'land-split',targetId:id,axis:'x',cut:170});api.edit.apply(split.reviewId,split.effects.map(e=>e.id));
 assert(api.world.getEntity(id));
 const lock=api.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'existence',enabled:true});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const protectedBase=host.view();assert.throws(()=>api.edit.preview({operation:'retire',targetId:id}));assert.equal(host.view(),protectedBase);
 const unlock=api.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'existence',enabled:false});api.edit.apply(unlock.reviewId,unlock.effects.map(e=>e.id));
 const retire=api.edit.preview({operation:'retire',targetId:id});assert(api.world.getEntity(id));api.edit.apply(retire.reviewId,retire.effects.map(e=>e.id));assert.equal(api.world.getEntity(id),null);
 api.edit.undo();assert(api.world.getEntity(id));
});
test('Open Kingdom: native archive import is explicit, bounded, atomic and invalidates old reviews',async()=>{
 const {api,host}=fixture(),snapshot=api.world.getSnapshot(),text=api.world.exportArchive(),base=host.view();
 assert.equal(typeof text,'string');assert(api.capabilities.includes('world.archiveImport'));
 assert.throws(()=>api.world.importArchive({text,replace:false}),/replacement required/);
 assert.throws(()=>api.world.importArchive({text:'{',replace:true}));assert.equal(host.view(),base);
 assert.throws(()=>api.world.importArchive({text:'x'.repeat(20*1024*1024+1),replace:true}),/byte limit/);assert.equal(host.view(),base);
 const id=api.world.getEntities('parcel')[0].id,r=api.edit.preview({operation:'translate',targetId:id,dx:1,dy:0});
 const notices=[];const off=api.events.on('worldChanged',e=>notices.push(e));
 const receipt=api.world.importArchive({text,replace:true});assert.equal(receipt.reason,'open');assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(snapshot.project));
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),/stale/i);
 await Promise.resolve();assert.equal(notices.length,1);assert.equal(notices[0].reason,'open');off();
});

test('Open Kingdom: explicit direct translation mode retains review and exact consent',()=>{
 const {api,host}=fixture(),p=api.world.getEntities('parcel')[0],base=host.view();
 const q={operation:'translate-direct',targetId:p.id,dx:1,dy:0};assert(api.capabilities.includes('edit.translationModes'));
 assert.throws(()=>api.edit.preview({...q,allowClearance:true}),/invalid request fields/);assert.equal(host.view(),base);
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.equal(api.edit.lastAttempt().success,true);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.notEqual(host.view(),base);api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(base.document.project));
});

test('Open Kingdom: private mounted token lookup cannot authorize a stale or superseded review',()=>{
 const {api,host,review,reviewIdFor}=fixture(),p=api.world.getEntities('parcel')[0],q={operation:'translate-direct',targetId:p.id,dx:1,dy:0};
 const first=api.edit.preview(q),old=review();assert.equal(reviewIdFor(old),first.reviewId);assert.equal(reviewIdFor({...old}),null);
 const second=api.edit.preview(q),now=review();assert.equal(reviewIdFor(old),null);assert.equal(reviewIdFor(now),second.reviewId);
 api.edit.cancel(second.reviewId);assert.equal(reviewIdFor(now),null);
 const third=api.edit.preview(q),pending=review();host.cancelMove();assert.equal(reviewIdFor(pending),null);
 assert.throws(()=>api.edit.apply(third.reviewId,third.effects.map(e=>e.id)),/stale/i);
 const fourth=api.edit.preview(q),committed=review();api.edit.apply(fourth.reviewId,fourth.effects.map(e=>e.id));assert.equal(reviewIdFor(committed),null);assert.equal(api.edit.lastAttempt().stage,'apply');
});

test('Open Kingdom: initial generation through the public API has revision zero baseline',()=>{
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestGenerate:spec=>host.generate(spec),getHistory:()=>host.history(),getWork:()=>host.attemptWork()});
 assert.equal(host.view(),null);assert.throws(()=>api.world.getSnapshot(),/no accepted world/);
 const q={preset:'small',seed:42,name:'First world',replace:true};assert.throws(()=>api.world.generate({...q,replace:false}),/replacement required/);assert.equal(host.view(),null);
 const first=api.world.generate(q);assert.equal(first.baseRevision,0);assert.equal(first.revision,1);assert.equal(api.world.getSnapshot().project.world.name,q.name);
 const reset=api.world.reset({replace:true});assert.equal(reset.baseRevision,1);assert.equal(reset.revision,2);assert.notEqual(reset.worldId,first.worldId);
});
test('Open Kingdom: workspace archive export validates camera without accepted-state mutation',()=>{
 const {api,host}=fixture(),base=host.view(),workspace={schemaVersion:2,view:{camera:{x:12,y:24,zoom:2},fitOnLoad:false}};
 assert(api.capabilities.includes('world.archiveWorkspace'));assert.deepEqual(JSON.parse(api.world.exportArchive(workspace)).workspace,workspace);assert.equal(host.view(),base);
 assert.throws(()=>api.world.exportArchive({...workspace,view:{...workspace.view,camera:{x:0,y:0,zoom:0}}}),/camera range/);assert.equal(host.view(),base);
 const malformed=String.fromCharCode(0xd800);assert.throws(()=>api.world.importArchive({text:malformed,replace:true}),/unpaired surrogate/);assert.equal(host.view(),base);
 const receipt=api.world.importArchive({text:api.world.exportArchive(workspace),replace:true});assert.equal(receipt.reason,'open');assert.deepEqual(host.view().document.workspace,workspace);
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
});

import {readFileSync as nwReadApiManifestFile} from 'node:fs';
test('Royal Library: versioned manifest matches actual public namespace, capability and diagnostic vocabulary',()=>{
 const {api}=fixture();const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.apiVersion,api.apiVersion);assert.equal(manifest.schemaVersion,api.schemaVersion);assert.equal(manifest.diagnosticVersion,api.diagnosticVersion);
 assert.deepEqual(manifest.capabilities,api.capabilities);assert.deepEqual(manifest.diagnostics.map(d=>d.code),api.diagnosticCodes);
 const names=Object.keys(api).filter(k=>['world','edit','events'].includes(k)).flatMap(k=>Object.keys(api[k]).map(n=>k+'.'+n)).sort();
 assert.deepEqual(Object.keys(manifest.methods).sort(),names);
 for(const operation of manifest.operations){assert.equal(operation.requestSchema.properties.operation.const,operation.operation);assert(operation.requestSchema.required.includes('operation'));}
 const reference=nwReadApiManifestFile(new URL('../docs/api/0.43.0/reference.md',import.meta.url),'utf8');for(const name of names)assert(reference.includes('`'+name+'`')||reference.includes(name));
});

// Execute the actual documented tutorial blocks, not duplicated test snippets.
test('Royal Handbook: every registered executable tutorial uses the real public API',async t=>{
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 const guide=nwReadApiManifestFile(new URL('../docs/api/0.43.0/quickstart.md',import.meta.url),'utf8');
 const blocks=[...guide.matchAll(/<!-- example:([a-z-]+) -->\n\x60\x60\x60js\n([\s\S]*?)\n\x60\x60\x60/g)];
 assert.deepEqual(blocks.map(b=>b[1]),manifest.examples.map(e=>e.id));
 for(const [,id,source] of blocks)await t.test(id,async()=>{
  const {api}=fixture();let approvals=0,checks=0;
  // Repository-owned code only; no arbitrary user/mod execution in the application.
  const run=Function('"use strict"; return '+source)();
  const approve=review=>{assert(review.requiresConsent);assert(Object.isFrozen(review.effects));approvals++;return true;};
  const check=(condition,label)=>{checks++;assert(condition,label);};
  const result=await run(api,approve,check);assert(result);assert(checks>0);
  if(id!=='archive-and-refusal')assert(approvals>0);
 });
});

// The manifest describes canonical JSON inputs, not native geometric or authority validation.
function nwManifestAccepts(schema,value){
 if(schema.oneOf)return schema.oneOf.filter(s=>nwManifestAccepts(s,value)).length===1;
 if(Object.hasOwn(schema,'const')&&value!==schema.const)return false;
 if(schema.enum&&!schema.enum.includes(value))return false;
 if(schema.not&&nwManifestAccepts(schema.not,value))return false;
 if(schema.type==='object'){
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  if((schema.required||[]).some(k=>!Object.hasOwn(value,k)))return false;
  if(schema.additionalProperties===false&&Object.keys(value).some(k=>!Object.hasOwn(schema.properties,k)))return false;
  return Object.entries(schema.properties||{}).every(([k,s])=>!Object.hasOwn(value,k)||nwManifestAccepts(s,value[k]));
 }
 if(schema.type==='array')return Array.isArray(value)&&value.length>=(schema.minItems??0)&&value.length<=(schema.maxItems??Infinity)&&(!schema.uniqueItems||new Set(value.map(v=>JSON.stringify(v))).size===value.length)&&value.every(v=>nwManifestAccepts(schema.items,v));
 if(schema.type==='string')return typeof value==='string'&&value.length>=(schema.minLength??0)&&value.length<=(schema.maxLength??Infinity);
 if(schema.type==='boolean')return typeof value==='boolean';
 if(schema.type==='null')return value===null;
 if(schema.type==='number'||schema.type==='integer')return Number.isFinite(value)&&(schema.type!=='integer'||Number.isInteger(value))&&value>=(schema.minimum??-Infinity)&&value<=(schema.maximum??Infinity)&&value>(schema.exclusiveMinimum??-Infinity)&&value<(schema.exclusiveMaximum??Infinity);
 return true;
}
test('Royal Archives: all canonical edit variants match manifest and public admission',()=>{
 const {host}=fixture(),base=host.view();const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 let admitted=null;const sentinel=new NwDiagnosticError('CANDIDATE_UNAVAILABLE','Royal Library admission probe');
 const {api}=nwCreatePublicApi({view:()=>host.view(),requestReview:q=>{admitted=q;throw sentinel;},getWork:()=>host.attemptWork(),getHistory:()=>host.history()});
 const [p,p2]=api.world.getEntities('parcel'),b=api.world.getEntities('building')[0],road=api.world.getEntities('road')[0],path=api.world.getEntities('accessPath')[0],[j,j2]=api.world.getEntities('junction');
 const edge={targetId:p.id,polygonIndex:0,ringIndex:0,vertexIndex:0},delta={dx:1,dy:0},bounds={minX:160,minY:0,maxX:180,maxY:20};
 const requests=[
  {operation:'translate',targetId:p.id,...delta},{operation:'translate-direct',targetId:p.id,...delta},{operation:'translate-access',targetId:b.id,...delta},{operation:'translate-adaptive',targetId:b.id,...delta},
  {operation:'group-translate',targetIds:[p.id,p2.id],...delta},{operation:'rotate',targetIds:[p.id],angleDegrees:45},{operation:'scale',mode:'resize',targetIds:[b.id],factor:.5},{operation:'scale',mode:'resize',targetIds:[b.id],factorX:.5,factorY:.75},{operation:'formation',targetIds:[p.id,p2.id],mode:'left'},{operation:'replicate',targetIds:[p.id],mode:'copy',...delta},
  {operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1},{operation:'building-create',...bounds,height:3,angleDegrees:37},{operation:'land-create',...bounds},{operation:'land-reshape',targetId:p.id,...bounds},{operation:'land-split',targetId:p.id,axis:'x',cut:170},{operation:'land-merge',targetId:p.id,otherId:p2.id},{operation:'land-shared-edge',targetId:p.id,otherId:p2.id,cut:170},{operation:'container-create',containerKind:'settlement',...bounds},{operation:'container-reshape',targetId:api.world.getEntities('settlement')[0].id,...bounds},{operation:'land-create-polygon',polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'land-reshape-polygon',targetId:p.id,polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'container-create-polygon',containerKind:'region',polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'container-reshape-polygon',targetId:api.world.getEntities('settlement')[0].id,polygons:[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}]},{operation:'admin-attach',sourceId:p.id,targetId:api.world.getEntities('region')[0].id,relationKind:'member-of'},{operation:'admin-detach',relationId:base.document.project.world.relations.find(r=>r.kind==='admin-owner').id},{operation:'admin-reassign',relationId:base.document.project.world.relations.find(r=>r.kind==='admin-owner').id,targetId:api.world.getEntities('settlement')[0].id},{operation:'container-retire',targetId:api.world.getEntities('region')[0].id},{operation:'retire',targetId:p.id},{operation:'group-retire',targetIds:[p.id,p2.id]},
  {operation:'road-draw',nodes:[{x:300,y:300},{x:340,y:300}],width:6},{operation:'junction-create',x:170,y:44},{operation:'junction-retire',targetId:j.id},{operation:'road-create',startId:j.id,endId:j2.id,width:6},{operation:'road-retire',targetId:road.id},{operation:'road-split',targetId:road.id,distance:24},{operation:'road-create-crossroads',targetId:road.id,startId:j.id,endId:j2.id,width:6},{operation:'road-merge',targetId:j.id},{operation:'junction-weld',sourceId:j.id,targetId:j2.id},{operation:'road-reshape',targetId:road.id,interior:[{x:24,y:5}]},{operation:'road-width',targetId:road.id,width:8},
  {operation:'policy',targetId:p.id,kind:'rule',actor:'manual',action:'translate',decision:'deny'},{operation:'policy',targetId:p.id,kind:'lock',aspect:'existence',enabled:true},
  {operation:'vertex-move',vertices:[edge],...delta},{operation:'vertex-delete',vertices:[edge]},{operation:'vertex-insert',edge,fraction:.5},{operation:'edge-move',edge,...delta},{operation:'vertex-frontage',edit:{operation:'edge-move',edge:{...edge,targetId:b.id},...delta}},
  {operation:'corner-move',edges:[edge,{...edge,vertexIndex:1}],...delta},{operation:'building-ring-add',targetId:b.id,polygonIndex:null,points:[{x:30,y:0},{x:38,y:0},{x:38,y:8},{x:30,y:8}]},
  {operation:'path-point-move',targetId:path.id,pointIndices:[1],...delta},{operation:'path-point-delete',targetId:path.id,pointIndices:[1]},{operation:'path-point-insert',targetId:path.id,segmentIndex:0,fraction:.5},
  ...['access-disconnect','access-reconnect','access-regenerate'].map(operation=>({operation,targetId:b.id}))
 ];
 const seen=new Set(),reference=api.edit.vertexReference();
 assert.equal(requests.length,manifest.operations.length);
 for(const request of requests){
  const matches=manifest.operations.map((op,i)=>({op,i})).filter(({op})=>nwManifestAccepts(op.requestSchema,request));
  assert.equal(matches.length,1,request.operation);const {op,i}=matches[0];assert(!seen.has(i));seen.add(i);
  assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,request));
  const invalid={...request};delete invalid.operation;assert(!nwManifestAccepts(op.requestSchema,invalid));
  admitted=null;
  if(op.referenceRequired){assert.throws(()=>api.edit.preview(request),e=>e.diagnostic?.code==='INVALID_INPUT');assert.equal(admitted,null);assert.throws(()=>api.edit.preview(request,{...reference,revision:reference.revision+1}),e=>e.diagnostic?.code==='STALE_REVIEW');assert.equal(admitted,null);}
  assert.throws(()=>api.edit.preview(request,op.referenceRequired?reference:undefined),e=>e===sentinel,request.operation);
  assert(admitted,request.operation+' reached public adapter');assert.equal(host.view(),base);assert.equal(host.history().undo,0);
 }
 assert.equal(seen.size,manifest.operations.length);
});
test('Royal Archives: representative actual response shapes match the manifest',()=>{
 const {api}=fixture(),m=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 const shape=(name,v)=>{const expected=m.responses[name];assert(v&&typeof v==='object',name);for(const field of Object.keys(expected.fields))assert(Object.hasOwn(v,field),name+'.'+field);for(const field of Object.keys(v))assert(Object.hasOwn(expected.fields,field)||Object.hasOwn(expected.optional||{},field),name+' undocumented '+field);};
 const before=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],v=api.world.getVertexSnapshot();shape('Snapshot',before);shape('Entity',p);shape('VertexSnapshot',v);shape('Reference',v.reference);shape('History',api.edit.history());shape('Journal',api.edit.diagnosticJournal());
 const q={operation:'translate',targetId:p.id,dx:1,dy:0};const canceled=api.edit.preview(q);shape('Review',canceled);for(const effect of canceled.effects)shape('Effect',effect);shape('CancelReceipt',api.edit.cancel(canceled.reviewId));
 const r=api.edit.preview(q);shape('Attempt',api.edit.lastAttempt());const receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));shape('Receipt',receipt);shape('History',receipt.history);shape('Attempt',api.edit.lastAttempt());
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),error=>{shape('Diagnostic',error.diagnostic);return error.diagnostic.code==='STALE_REVIEW';});
 shape('Receipt',api.edit.undo());shape('Receipt',api.edit.redo());
});

test('Open Kingdom: crossroads uses exact public review, consent and atomic road lifecycle',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);return {r,receipt:api.edit.apply(r.reviewId,r.effects.map(e=>e.id))};};
 const add=(x,y)=>commit({operation:'junction-create',x,y}).r.effects[0].id;
 const a=add(200,200),b=add(240,200),c=add(220,180),d=add(220,220),targetId=commit({operation:'road-create',startId:a,endId:b,width:6}).r.effects[0].id;
 const before=api.world.getSnapshot(),request={operation:'road-create-crossroads',targetId,startId:c,endId:d,width:4};
 assert(api.capabilities.includes('edit.roadCrossroads'));assert.throws(()=>api.edit.preview({...request,extra:true}),/exact crossroads intent/);
 const r=api.edit.preview(request);assert.deepEqual(api.world.getSnapshot(),before);assert.equal(r.effects.length,5);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getSnapshot().revision,before.revision+1);api.edit.undo();
 assert.deepEqual(api.world.getSnapshot().project.world.entities,before.project.world.entities);
});

test('Open Kingdom: explicit road merge through public API',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);return {r,receipt:api.edit.apply(r.reviewId,r.effects.map(e=>e.id))};};
 const target=api.world.getEntities('road')[0],split=commit({operation:'road-split',targetId:target.id,distance:24}).r;
 const targetId=split.effects.find(e=>e.kind==='junction').id,before=api.world.getSnapshot(),q={operation:'road-merge',targetId};
 assert(api.capabilities.includes('edit.roadMerge'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road merge/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);assert.equal(r.effects.filter(e=>e.action==='retire').length,2);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getEntity(targetId),null);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
});

test('Open Kingdom: road reshape through the public API, exact preview and consent',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
 const startId=commit({operation:'junction-create',x:200,y:200}),endId=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'road-create',startId,endId,width:6});
 const before=api.world.getSnapshot(),q={operation:'road-reshape',targetId,interior:[{x:220,y:215}]};
 assert(api.capabilities.includes('edit.roadReshape'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road reshape/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(r.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.deepEqual(api.world.getEntity(targetId).geometry.interior,[{x:220,y:215,z:0}]);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
});


// B3: construct an independently admissible native archive, retaining one
// generated consumer and its original accepted first-segment station. The
// road bends east of the footprint; its second segment faces the east door.
// All changes to the adopted world then use the actual public API.
function nwApiBentFrontageFixture(withSecondConsumer=false){
 const {api,host}=fixture(),archive=JSON.parse(api.world.exportArchive()),w=archive.project.world;
 const firstGeneratedId=api.world.getEntities('building')[0].id;
 const building=w.entities.find(e=>e.id===firstGeneratedId),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id);
 const path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=w.entities.find(e=>e.id===connection.targetId);
 const start=w.entities.find(e=>e.id===road.payload.startId),end=w.entities.find(e=>e.id===road.payload.endId);
 assert.equal(start.geometry.position.x,0);assert.equal(start.geometry.position.y,0);
 assert(connection.payload.targetPort.distance<24);
 const keep=new Set([building.id,path.id,road.id,start.id,end.id,...w.entities.filter(e=>e.kind==='settlement'||e.kind==='region').map(e=>e.id)]);
 if(withSecondConsumer){
  const secondId=api.world.getEntities('building')[2].id;
  const secondBinding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===secondId),secondEdge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===secondBinding.targetId);
  assert.equal(secondEdge.targetId,road.id);assert(secondEdge.payload.targetPort.distance<24);
  keep.add(secondId);keep.add(secondBinding.targetId);
 }
 w.entities=w.entities.filter(e=>keep.has(e.id));w.relations=w.relations.filter(r=>keep.has(r.sourceId)&&keep.has(r.targetId));
 road.geometry.interior=[{x:24,y:0,z:0}];end.geometry.position={x:24,y:35,z:0};
 nwValidateRelationships(archive.project,nwCreateStructureMeter());
 const imported=api.world.importArchive({text:JSON.stringify(archive),replace:true});
 assert.equal(imported.reason,'open');
 return {api,host,buildingId:building.id,pathId:path.id,connectionId:connection.id,roadId:road.id};
}
test('Royal Curvature B3: native bent-road frontage uses public preview, consent, protection, history and archive replay',async()=>{
 const {api,host,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const q={operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1};
 const initial=api.world.getSnapshot(),bytes=p=>nwCanonicalWorldBytes(p),original=initial.project.world;
 const relation=p=>p.world.relations.find(r=>r.id===connectionId);
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const lock=api.edit.preview({operation:'policy',targetId:buildingId,kind:'lock',aspect:'function',enabled:true});commit(lock);
 const locked=api.world.getSnapshot();assert.throws(()=>indexed(api,q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(initial.project));
 const before=api.world.getSnapshot(),history=api.edit.history(),notices=[],off=api.events.on('worldChanged',e=>notices.push(e));
 let r=indexed(api,q);assert(Object.isFrozen(r)&&Object.isFrozen(r.effects));assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.cancel(r.reviewId);assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 r=indexed(api,q);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 r=indexed(api,q);assert.deepEqual(r.effects.map(e=>e.id).sort(),[buildingId,pathId,connectionId].sort());
 const receipt=commit(r),after=api.world.getSnapshot(),world=after.project.world,building=api.world.getEntity(buildingId),path=api.world.getEntity(pathId),edge=relation(after.project);
 assert.equal(receipt.revision,before.revision+1);assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,'left');
 const entryY=building.geometry.transform.y+building.payload.ports[0].point.y;
 assert.equal(edge.payload.targetPort.distance,24+entryY);
 assert.deepEqual(path.geometry.points,[{x:building.geometry.transform.x+building.payload.ports[0].point.x,y:entryY,z:0},{x:21,y:entryY,z:0}]);
 assert.deepEqual(world.allocation,original.allocation);
 assert.deepEqual(world.entities.filter(e=>e.id!==buildingId&&e.id!==pathId),original.entities.filter(e=>e.id!==buildingId&&e.id!==pathId));
 assert.deepEqual(world.relations.filter(e=>e.id!==connectionId),original.relations.filter(e=>e.id!==connectionId));
 nwValidateRelationships(after.project,nwCreateStructureMeter());
 assert.throws(()=>commit(r),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 await Promise.resolve();assert.equal(notices.length,1);assert.equal(notices[0].reason,'apply');
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(before.project));
 api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after.project));
 // Choose the north face next. Its departure is parallel to the second
 // segment; a valid route must turn before it can reach that segment.
 const next=indexed(api,{...q,edgeIndex:2});commit(next);
 const turned=api.world.getSnapshot(),turnedPath=api.world.getEntity(pathId),turnedEdge=relation(turned.project);
 assert(turnedPath.geometry.points.length>=3&&turnedPath.geometry.points.length<=4);
 assert.equal(turnedEdge.targetId,roadId);assert(turnedEdge.payload.targetPort.distance>24);
 nwValidateRelationships(turned.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after.project));
 api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(turned.project));
 const saved=api.world.exportArchive(),open=api.world.importArchive({text:saved,replace:true});
 assert.equal(open.reason,'open');assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(turned.project));
 assert.equal(api.edit.history().undo,0);assert.equal(api.edit.history().redo,0);
 off();assert.equal(host.view().revision,open.revision);
});


test('Royal Curvature C1a: explicit single-building access movement repairs a bent provider repeatedly through the public API',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const edge=p=>p.world.relations.find(r=>r.id===connectionId);
 // First move sideways from the original south-facing entrance. The
 // original road is bent but its first segment remains a valid provider.
 const first=api.world.getSnapshot(),r=api.edit.preview({operation:'translate-access',targetId:buildingId,dx:1,dy:0});
 assert.deepEqual(api.world.getSnapshot(),first);commit(r);
 let after=api.world.getSnapshot();
 assert.equal(edge(after.project).targetId,roadId);
 assert.equal(edge(after.project).payload.targetPort.distance,edge(first.project).payload.targetPort.distance+1);
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(first.project));
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 // Select the east face, then shift parallel to the later segment and
 // ensure the cumulative station is repaired rather than left stale.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1}));
 for(const dy of [1,-1,1]){
  const before=api.world.getSnapshot(),old=api.world.getEntity(buildingId);
  const q={operation:'translate-access',targetId:buildingId,dx:0,dy};
  const review=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
  assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
  commit(review);after=api.world.getSnapshot();
  assert.equal(api.world.getEntity(buildingId).geometry.transform.y,old.geometry.transform.y+dy);
  assert.equal(edge(after.project).targetId,roadId);
  assert.equal(edge(after.project).payload.targetPort.distance,edge(before.project).payload.targetPort.distance+dy);
  assert.deepEqual(after.project.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)),before.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)));
  assert.deepEqual(after.project.world.relations.filter(e=>e.id!==connectionId),before.project.world.relations.filter(e=>e.id!==connectionId));
  nwValidateRelationships(after.project,nwCreateStructureMeter());
 }
 // A parallel departure needs a turn; prove the shared route sampler is
 // also available to the explicit movement transaction after frontage.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:2}));
 const before=api.world.getSnapshot();
 commit(api.edit.preview({operation:'translate-access',targetId:buildingId,dx:0,dy:1}));
 after=api.world.getSnapshot();assert.equal(edge(after.project).targetId,roadId);
 assert(api.world.getEntity(pathId).geometry.points.length>=3);
 nwValidateRelationships(after.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(before.project));
 api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
 const lock=api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true});commit(lock);
 const locked=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview({operation:'translate-access',targetId:buildingId,dx:0,dy:1}));
 assert.deepEqual(api.world.getSnapshot(),locked);
});


test('Royal Curvature C1b: building rotation and resize retain bent-road access through public transactions',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const original=api.world.getSnapshot().project,edge=p=>p.world.relations.find(r=>r.id===connectionId),states=[original];
 const transact=q=>{
  const before=api.world.getSnapshot(),review=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),before);
  assert(review.effects.some(e=>e.id===pathId));
  assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
  api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
  const after=api.world.getSnapshot().project;states.push(after);
  assert.equal(edge(after).targetId,roadId);
  assert.equal(edge(after).payload.targetPort.side,'left');
  assert.deepEqual(after.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.world.entities.filter(e=>![buildingId,pathId].includes(e.id)),before.project.world.entities.filter(e=>![buildingId,pathId].includes(e.id)));
  nwValidateRelationships(after,nwCreateStructureMeter());
  return after;
 };
 const rotated=transact({operation:'rotate',targetIds:[buildingId],angleDegrees:90,allowClearance:false});
 // Public rotation intent is degrees; the authoritative native pose is radians.
 assert.equal(api.world.getEntity(buildingId).geometry.transform.rotation,Math.PI/2);
 assert(edge(rotated).payload.targetPort.distance>24);
 const resized=transact({operation:'scale',mode:'resize',targetIds:[buildingId],factor:.75,pivot:{x:0,y:0}});
 assert.notEqual(edge(resized).payload.targetPort.distance,edge(rotated).payload.targetPort.distance);
 assert.notDeepEqual(api.world.getEntity(buildingId).geometry.polygons,original.world.entities.find(e=>e.id===buildingId).geometry.polygons);
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(resized));
});


test('Royal Curvature C1c: simultaneous building movement repairs two exclusive routes on a stationary bent provider',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture(true);
 const targetIds=api.world.getEntities('building').map(e=>e.id).sort(),base=api.world.getSnapshot(),states=[base.project];
 const paths=api.world.getEntities('accessPath').map(e=>e.id),connections=base.project.world.relations.filter(r=>r.kind==='connection').map(r=>r.id);
 assert.equal(targetIds.length,2);assert.equal(paths.length,2);assert.equal(connections.length,2);
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const edge=(p,id)=>p.world.relations.find(r=>r.id===id);
 const q={operation:'group-translate',targetIds,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,directOnly:true}));assert.deepEqual(api.world.getSnapshot(),base);
 let canceled=api.edit.preview(q);api.edit.cancel(canceled.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 for(const dx of [1,-1,1]){
  const request={...q,dx},before=api.world.getSnapshot(),r=api.edit.preview(request);
  assert.equal(r.strategy,'same-provider');assert.deepEqual(api.world.getSnapshot(),before);
  assert.deepEqual(r.effects.map(e=>e.id).sort(),[...targetIds,...paths,...connections].sort());
  commit(r);const after=api.world.getSnapshot().project;states.push(after);
  for(const id of connections){
   assert.equal(edge(after,id).targetId,roadId);
   assert.equal(edge(after,id).payload.targetPort.distance,edge(before.project,id).payload.targetPort.distance+dx);
   assert.equal(edge(after,id).payload.targetPort.side,edge(before.project,id).payload.targetPort.side);
  }
  const plan={strategy:'same-provider'};
  assert.deepEqual(nwVerifyGroupMovementDelta(before.project,after,request,plan,r.effects,nwCreateStructureMeter()),r.effects);
  const forged=structuredClone(after);forged.world.relations.find(e=>e.id===connectionId).payload.targetPort.distance+=1;
  assert.throws(()=>nwVerifyGroupMovementDelta(before.project,forged,request,plan,r.effects,nwCreateStructureMeter()));
  // Station insertion order is not a semantic change. Retain refusal for
  // altered locator kind or extra fields instead of discarding them.
  const reordered=structuredClone(after),reorderedEdge=reordered.world.relations.find(e=>e.id===connectionId);
  const {kind,distance,side}=reorderedEdge.payload.targetPort;
  reorderedEdge.payload.targetPort={distance,kind,side};
  assert.deepEqual(nwVerifyGroupMovementDelta(before.project,reordered,request,plan,r.effects,nwCreateStructureMeter()),r.effects);
  for(const station of [{distance,kind:'endpoint',side},{distance,kind,side,extra:true}]){
   const bad=structuredClone(after);bad.world.relations.find(e=>e.id===connectionId).payload.targetPort=station;
   assert.throws(()=>nwVerifyGroupMovementDelta(before.project,bad,request,plan,r.effects,nwCreateStructureMeter()),/unexpected repaired relation semantics/);
  }
  assert.throws(()=>nwVerifyGroupMovementDelta(before.project,after,request,plan,r.effects.slice(1),nwCreateStructureMeter()));
  assert.deepEqual(after.world.allocation,before.project.world.allocation);
  assert.deepEqual(after.world.entities.filter(e=>![...targetIds,...paths].includes(e.id)),before.project.world.entities.filter(e=>![...targetIds,...paths].includes(e.id)));
  nwValidateRelationships(after,nwCreateStructureMeter());
 }
 // Relocate one entrance to the later segment, then move both consumers.
 commit(indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1}));states.push(api.world.getSnapshot().project);
 const before=api.world.getSnapshot(),review=api.edit.preview({...q,dx:0,dy:1});commit(review);
 const after=api.world.getSnapshot().project;states.push(after);
 assert.equal(edge(after,connectionId).payload.targetPort.distance,edge(before.project,connectionId).payload.targetPort.distance+1);
 assert(edge(after,connectionId).payload.targetPort.distance>24);
 nwValidateRelationships(after,nwCreateStructureMeter());
 for(let i=states.length-2;i>=0;i--){api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 for(let i=1;i<states.length;i++){api.edit.redo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(states[i]));}
 const saved=api.world.exportArchive();api.world.importArchive({text:saved,replace:true});assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after));
 commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q));assert.deepEqual(api.world.getSnapshot(),locked);
});


test('Royal Freedom of Movement: 250 m public translation and access recovery',()=>{
 const {api}=fixture(),commit=q=>{const before=api.world.getSnapshot(),r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const parcels=api.world.getEntities('parcel').slice(0,2),p=parcels[0],p2=parcels[1];
 const bytes=()=>nwCanonicalWorldBytes(api.world.getSnapshot().project),start=bytes();
 for(const operation of ['translate','translate-direct']){
  commit({operation,targetId:p.id,dx:250,dy:0});
  assert.equal(api.world.getEntity(p.id).geometry.polygons[0].outer[0].x,p.geometry.polygons[0].outer[0].x+250);
  api.edit.undo();assert.deepEqual(bytes(),start);
 }
 commit({operation:'group-translate',targetIds:[p.id,p2.id],dx:250,dy:0});
 for(const old of parcels)assert.equal(api.world.getEntity(old.id).geometry.polygons[0].outer[0].x,old.geometry.polygons[0].outer[0].x+250);
 api.edit.undo();assert.deepEqual(bytes(),start);
 const building=api.world.getEntities('building')[0],world=api.world.getSnapshot().project.world;
 const binding=world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
 const originalRoad=api.world.getEntity(connection.targetId),a=api.world.getEntity(originalRoad.payload.startId).geometry.position,z=api.world.getEntity(originalRoad.payload.endId).geometry.position;
 const j1=commit({operation:'junction-create',x:a.x+250,y:a.y}).effects[0].id,j2=commit({operation:'junction-create',x:z.x+250,y:z.y}).effects[0].id;
 const remote=commit({operation:'road-create',startId:j1,endId:j2,width:originalRoad.payload.width}).effects[0].id;
 const before=bytes(),request={operation:'translate-access',targetId:building.id,dx:250,dy:0};
 const reviewed=api.edit.preview(request);assert.deepEqual(bytes(),before);api.edit.cancel(reviewed.reviewId);
 for(const operation of ['translate-access','translate']){
  const r=commit({...request,operation});assert(r.effects.every(e=>!['create','retire'].includes(e.action)));
  assert.equal(api.world.getEntity(building.id).geometry.transform.x,building.geometry.transform.x+250);
  assert.equal(api.world.getSnapshot().project.world.relations.find(e=>e.id===connection.id).targetId,remote);
  nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());const after=bytes();
  api.edit.undo();assert.deepEqual(bytes(),before);api.edit.redo();assert.deepEqual(bytes(),after);api.edit.undo();
 }
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 for(const operation of ['translate','translate-direct','translate-access','translate-adaptive'])assert(nwManifestAccepts(manifest.operations.find(o=>o.operation===operation).requestSchema,{...request,operation}));
 commit({operation:'policy',targetId:building.id,kind:'lock',aspect:'pose',enabled:true});const locked=bytes();
 assert.throws(()=>api.edit.preview(request));assert.deepEqual(bytes(),locked);
});


test('Royal Curvature C2a: detached road-dependent repair preserves a continuing terminal and rebuilds an invalid route',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const fixtureBase=api.world.getSnapshot().project;
 const run=(base,interior)=>{
  const before=structuredClone(base),old=base.world.entities.find(e=>e.id===roadId),next={...old,geometry:{...old.geometry,interior}};
  const changes=nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter());
  const project={...base,world:{...base.world,entities:base.world.entities.map(e=>e.id===roadId?next:changes.entityChanges.get(e.id)||e),relations:base.world.relations.map(r=>changes.relationChanges.get(r.id)||r)}};
  nwValidateRelationships(project,nwCreateStructureMeter());
  assert.deepEqual(base,before);
  assert.deepEqual(nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter()),changes);
  assert.throws(()=>nwRepairReshapedRoadDependents(base,old,next,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  assert.deepEqual(project.world.allocation,base.world.allocation);
  assert.deepEqual(project.world.entities.filter(e=>![roadId,pathId].includes(e.id)),base.world.entities.filter(e=>![roadId,pathId].includes(e.id)));
  assert.deepEqual(project.world.relations.filter(e=>e.id!==connectionId),base.world.relations.filter(e=>e.id!==connectionId));
  return {changes,project,old,next};
 };
 // Change the segment hosting the original south-facing access.
 const repaired=run(fixtureBase,[{x:24,y:-2,z:0}]);
 assert(repaired.changes.entityChanges.has(pathId));assert(repaired.changes.relationChanges.has(connectionId));
 assert.deepEqual(repaired.changes.effects.map(e=>e.id).sort(),[pathId,connectionId].sort());
 const edge=repaired.project.world.relations.find(r=>r.id===connectionId);
 assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,'left');
 const locked=structuredClone(fixtureBase);locked.world.policies.locks.push({targetId:pathId,aspect:'geometry'});
 assert.throws(()=>nwRepairReshapedRoadDependents(locked,repaired.old,repaired.next,nwCreateStructureMeter()),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 // Keep the later vertical segment physically identical; only its prefix
 // length changes. Preserve the path record and remap its station.
 const review=indexed(api,{operation:'frontage',targetId:buildingId,polygonIndex:0,edgeIndex:1});
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const base=api.world.getSnapshot().project,oldEdge=base.world.relations.find(r=>r.id===connectionId);
 const retained=run(base,[{x:12,y:-4,z:0},{x:24,y:0,z:0}]);
 assert.equal(retained.changes.entityChanges.size,0);
 assert.deepEqual(retained.changes.effects,[{id:connectionId,kind:'connection',action:'rebind',actor:'automated'}]);
 const newEdge=retained.project.world.relations.find(r=>r.id===connectionId);
 assert(Math.abs(newEdge.payload.targetPort.distance-oldEdge.payload.targetPort.distance-(2*Math.hypot(12,4)-24))<1e-9);
 assert.equal(newEdge.targetId,roadId);assert.equal(newEdge.payload.targetPort.side,oldEdge.payload.targetPort.side);
 assert.deepEqual(retained.project.world.entities.find(e=>e.id===pathId),base.world.entities.find(e=>e.id===pathId));
});


test('Royal Curvature C2b: whole road reshape and interior control point edit repair identical dependent access',()=>{
 const {api,buildingId,pathId,connectionId,roadId}=nwApiBentFrontageFixture();
 const initial=api.world.getSnapshot(),base=initial.project,bytes=p=>nwCanonicalWorldBytes(p);
 const whole={operation:'road-reshape',targetId:roadId,interior:[{x:24,y:-2}]};
 const point={operation:'path-point-move',targetId:roadId,pointIndices:[1],dx:0,dy:-2};
 const reservation=nwReserveRoadEdit(base,whole),a=nwBuildRoadEdit(base,whole,reservation),b=nwBuildPathPointEdit(base,point);
 assert.deepEqual(bytes(a.project),bytes(b.project));assert.deepEqual(a.effects,b.effects);
 assert.deepEqual(a.effects.map(e=>e.id).sort(),[roadId,pathId,connectionId].sort());
 assert.deepEqual(nwVerifyRoadEditDelta(base,a.project,whole,reservation,a.effects),a.effects);
 assert.deepEqual(nwVerifyPathPointDelta(base,b.project,point,b.effects),b.effects);
 for(const [verify,proposal] of [[(p,e)=>nwVerifyRoadEditDelta(base,p,whole,reservation,e),a],[(p,e)=>nwVerifyPathPointDelta(base,p,point,e),b]]){
  const forged=structuredClone(proposal.project);forged.world.relations.find(e=>e.id===connectionId).payload.targetPort.distance+=1;
  assert.throws(()=>verify(forged,proposal.effects),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
  assert.throws(()=>verify(proposal.project,proposal.effects.filter(e=>e.id!==pathId)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 }
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 let review=api.edit.preview(whole);assert.deepEqual(api.world.getSnapshot(),initial);
 api.edit.cancel(review.reviewId);assert.deepEqual(api.world.getSnapshot(),initial);
 review=api.edit.preview(whole);assert.throws(()=>api.edit.apply(review.reviewId,[roadId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),initial);
 commit(api.edit.preview(whole));const reshaped=api.world.getSnapshot().project;
 assert.deepEqual(bytes(reshaped),bytes(a.project));
 api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(base));
 review=indexed(api,point);assert.deepEqual(review.effects,a.effects);commit(review);
 assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(reshaped));
 assert.deepEqual(api.world.getEntity(buildingId),base.world.entities.find(e=>e.id===buildingId));
 const insert={operation:'path-point-insert',targetId:roadId,segmentIndex:1,fraction:.5};
 // The added collinear point is on the unserved later segment.
 const originalEdge=reshaped.world.relations.find(r=>r.id===connectionId);
 const inserted=indexed(api,insert);
 assert.deepEqual(inserted.effects,[{id:roadId,kind:'road',action:'reshape',actor:'manual'}]);
 commit(inserted);assert.equal(api.world.getEntity(roadId).geometry.interior.length,2);
 assert.deepEqual(api.world.getEntity(pathId),reshaped.world.entities.find(e=>e.id===pathId));
 assert.deepEqual(api.world.getSnapshot().project.world.relations.find(r=>r.id===connectionId),originalEdge);
 const deleted=indexed(api,{operation:'path-point-delete',targetId:roadId,pointIndices:[2]});
 assert.deepEqual(deleted.effects,inserted.effects);commit(deleted);
 const restored=api.world.getSnapshot().project;assert.deepEqual(bytes(restored),bytes(reshaped));
 api.edit.undo();api.edit.redo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(restored));
 const save=api.world.exportArchive();api.world.importArchive({text:save,replace:true});
 assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(restored));
 commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
 const locked=api.world.getSnapshot(),reverse={...whole,interior:[{x:24,y:0}]};
 assert.throws(()=>api.edit.preview(reverse),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.throws(()=>indexed(api,{...point,dy:2}),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');
 assert.deepEqual(api.world.getSnapshot(),locked);
});

test('Royal Highways A1: public reviewed width edit and exact preservation',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
 const startId=commit({operation:'junction-create',x:200,y:200}),endId=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'road-create',startId,endId,width:6});
 const before=api.world.getSnapshot(),q={operation:'road-width',targetId,width:9};
 assert(api.capabilities.includes('edit.roadWidth'));assert.throws(()=>api.edit.preview({...q,extra:true}),/exact road width/);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert.deepEqual(r.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const expected=structuredClone(before.project);expected.world.entities.find(e=>e.id===targetId).payload.width=9;
 assert.deepEqual(api.world.getSnapshot().project,expected);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,expected);
});

test('Royal Highways A2: exact station and dependent terminal preservation for straight and bent served roads',()=>{
 for(const bent of [false,true])for(const connected of [false,true]){
  const {api,roadId,pathId}=nwApiBentFrontageFixture(true);
  if(!bent){
   const archive=JSON.parse(api.world.exportArchive()),w=archive.project.world,road=w.entities.find(e=>e.id===roadId);
   road.geometry.interior=[];w.entities.find(e=>e.id===road.payload.endId).geometry.position={x:48,y:0,z:0};
   nwValidateRelationships(archive.project,nwCreateStructureMeter());
   api.world.importArchive({text:JSON.stringify(archive),replace:true});
  }
  if(connected){
   const road=api.world.getEntity(roadId),endId=road.payload.endId,end=api.world.getEntity(endId).geometry.position;
   const j=api.edit.preview({operation:'junction-create',x:end.x+(bent?0:40),y:end.y+(bent?40:0)});api.edit.apply(j.reviewId,j.effects.map(e=>e.id));
   const r=api.edit.preview({operation:'road-create',startId:endId,endId:j.effects[0].id,width:4});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
  }
  const before=api.world.getSnapshot(),base=before.project,road=api.world.getEntity(roadId),connections=base.world.relations.filter(r=>r.kind==='connection'&&r.targetId===roadId);
  assert.equal(connections.length,2);
  const paths=connections.map(r=>r.sourceId),commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id)),bytes=p=>nwCanonicalWorldBytes(p);
  const q={operation:'road-width',targetId:roadId,width:road.payload.width+.2};
  const res=nwReserveRoadEdit(base,q),proposal=nwBuildRoadEdit(base,q,res);
  assert.deepEqual(nwVerifyRoadEditDelta(base,proposal.project,q,res,proposal.effects),proposal.effects);
  assert.deepEqual(proposal.effects.map(e=>e.id).sort(),[roadId,...paths].sort());
  assert.deepEqual(proposal.project.world.relations,base.world.relations);
  assert.deepEqual(proposal.project.world.allocation,base.world.allocation);
  assert.deepEqual(proposal.project.world.entities.filter(e=>e.id!==roadId&&!paths.includes(e.id)),base.world.entities.filter(e=>e.id!==roadId&&!paths.includes(e.id)));
  for(const edge of connections){
   const old=base.world.entities.find(e=>e.id===edge.sourceId),next=proposal.project.world.entities.find(e=>e.id===edge.sourceId),terminal=edge.payload.sourcePort.end==='start'?0:old.geometry.points.length-1;
   assert.notDeepEqual(next.geometry.points[terminal],old.geometry.points[terminal]);
   assert.deepEqual(next.geometry.points.filter((_,i)=>i!==terminal),old.geometry.points.filter((_,i)=>i!==terminal));
  }
  const forged=structuredClone(proposal.project);forged.world.relations.find(r=>r.id===connections[0].id).payload.targetPort.distance+=1;
  assert.throws(()=>nwVerifyRoadEditDelta(base,forged,q,res,proposal.effects),/relation delta/);
  let review=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(review.reviewId);
  review=api.edit.preview(q);assert.throws(()=>api.edit.apply(review.reviewId,[roadId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
  assert.deepEqual(api.world.getSnapshot(),before);
  commit(api.edit.preview(q));assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(proposal.project));
  api.edit.undo();assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(base));api.edit.redo();
  const narrow={...q,width:road.payload.width-.2};commit(api.edit.preview(narrow));
  const after=api.world.getSnapshot().project;assert.deepEqual(after.world.relations,base.world.relations);
  api.world.importArchive({text:api.world.exportArchive(),replace:true});assert.deepEqual(bytes(api.world.getSnapshot().project),bytes(after));
  commit(api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true}));
  const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
  api.edit.undo();
  const authored=JSON.parse(api.world.exportArchive());authored.project.world.entities.find(e=>e.id===pathId).origin='authored';
  api.world.importArchive({text:JSON.stringify(authored),replace:true});
  const unsupported=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/exclusive procedural/);assert.deepEqual(api.world.getSnapshot(),unsupported);
 }
});

test('Royal Highways B1: rigid bent road translation, isolated junction reshape and served access repair',()=>{
 const {api,roadId,pathId,buildingId,connectionId}=nwApiBentFrontageFixture();
 const commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const before=api.world.getSnapshot(),road=api.world.getEntity(roadId);
 const q={operation:'translate',targetId:roadId,dx:0,dy:-.2};
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert(r.effects.some(e=>e.id===pathId));assert(r.effects.some(e=>e.id===roadId));
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const moved=api.world.getSnapshot();
 assert.deepEqual(api.world.getEntity(roadId).geometry.interior,road.geometry.interior.map(p=>({...p,y:p.y-.2||0})));
 assert.deepEqual(api.world.getEntity(buildingId),before.project.world.entities.find(e=>e.id===buildingId));
 assert.equal(moved.project.world.relations.find(e=>e.id===connectionId).targetId,roadId);
 nwValidateRelationships(moved.project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 const end=api.world.getEntity(road.payload.endId),junction={operation:'translate-direct',targetId:end.id,dx:0,dy:1};
 commit(junction);assert.deepEqual(api.world.getEntity(roadId),road);
 assert.equal(api.world.getEntity(end.id).geometry.position.y,end.geometry.position.y+1);
 assert.deepEqual(api.world.getEntity(pathId),before.project.world.entities.find(e=>e.id===pathId));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 commit({operation:'policy',targetId:roadId,kind:'lock',aspect:'geometry',enabled:true});const locked=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview(q));assert.deepEqual(api.world.getSnapshot(),locked);
});
test('Royal Highways B1: 250m rigid bent road translation and rotation, exact root delta and history',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const startId=commit({operation:'junction-create',x:200,y:200}).effects[0].id,endId=commit({operation:'junction-create',x:240,y:200}).effects[0].id;
 const targetId=commit({operation:'road-create',startId,endId,width:6}).effects[0].id;
 commit({operation:'road-reshape',targetId,interior:[{x:220,y:215}]});
 const base=api.world.getSnapshot().project,road=api.world.getEntity(targetId);
 commit({operation:'translate-direct',targetId,dx:250,dy:0});
 assert.deepEqual(api.world.getEntity(targetId).geometry.interior,[{x:470,y:215,z:0}]);
 assert.equal(api.world.getEntity(startId).geometry.position.x,450);
 assert.equal(api.world.getEntity(endId).geometry.position.x,490);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
 commit({operation:'rotate',targetIds:[targetId],angleDegrees:90});
 const turned=api.world.getEntity(targetId);
 assert.notDeepEqual(turned.geometry.interior,road.geometry.interior);
 assert.deepEqual(api.world.getEntity(targetId).payload,road.payload);
 nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

test('Royal Highways B2: connected bent roads translate once, rotate atomically and preserve unselected incident interiors',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const junction=(x,y)=>commit({operation:'junction-create',x,y}).effects[0].id;
 const a=junction(200,200),b=junction(240,200),c=junction(280,200),d=junction(320,200);
 const road=(startId,endId,x,y)=>{const targetId=commit({operation:'road-create',startId,endId,width:6}).effects[0].id;commit({operation:'road-reshape',targetId,interior:[{x,y}]});return targetId;};
 const r1=road(a,b,220,215),r2=road(b,c,260,215),r3=road(c,d,300,215),ids=[r1,r2,b];
 const base=api.world.getSnapshot(),q={operation:'group-translate',targetIds:ids,dx:0,dy:250,directOnly:true};
 const all={...q,targetIds:[r1,r2,r3,b]};
 const p=api.edit.preview(all);assert.deepEqual(api.world.getSnapshot(),base);assert.equal(p.effects.filter(e=>e.id===b).length,1);
 api.edit.apply(p.reviewId,p.effects.map(e=>e.id));const moved=api.world.getSnapshot().project;
 for(const id of [r1,r2,r3])assert.deepEqual(api.world.getEntity(id).geometry.interior,base.project.world.entities.find(e=>e.id===id).geometry.interior.map(v=>({...v,y:v.y+250})));
 assert.equal(api.world.getEntity(b).geometry.position.y,450);
 assert.deepEqual(moved.world.allocation,base.project.world.allocation);api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,moved);api.edit.undo();
 commit({...q,dy:-2});assert.equal(api.world.getEntity(b).geometry.position.y,198);
 assert.deepEqual(api.world.getEntity(r3),base.project.world.entities.find(e=>e.id===r3));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 commit({operation:'rotate',targetIds:[r1,r2,r3,b],angleDegrees:90});
 const turned=api.world.getSnapshot().project;assert.notDeepEqual(turned,base.project);nwValidateRelationships(turned,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 commit({operation:'policy',targetId:r2,kind:'lock',aspect:'geometry',enabled:true});const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(all));assert.deepEqual(api.world.getSnapshot(),locked);
});
test('Royal Highways B2: co-translated bent provider and consumer retain exact route and cumulative station',()=>{
 const {api,roadId,buildingId,pathId,connectionId}=nwApiBentFrontageFixture();
 const base=api.world.getSnapshot().project,path=api.world.getEntity(pathId),road=api.world.getEntity(roadId),q={operation:'group-translate',targetIds:[roadId,buildingId],dx:250,dy:0,directOnly:true};
 const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.deepEqual(api.world.getEntity(pathId).geometry.points,path.geometry.points.map(p=>({...p,x:p.x+250})));
 assert.deepEqual(api.world.getEntity(roadId).geometry.interior,road.geometry.interior.map(p=>({...p,x:p.x+250})));
 assert.deepEqual(api.world.getSnapshot().project.world.relations.find(e=>e.id===connectionId),base.world.relations.find(e=>e.id===connectionId));
 nwValidateRelationships(api.world.getSnapshot().project,nwCreateStructureMeter());
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

test('Royal Playground public generation and reset preserve explicit mode, native archive and history',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={preset:'medium',seed:42,name:'Road Playground',mode:'roads-only',replace:true};
 for(const bad of [{...q,mode:'unknown'},{...q,replace:false},{...q,extra:true}])assert.throws(()=>api.world.generate(bad));
 assert.deepEqual(api.world.getSnapshot(),before);
 api.world.generate(q);const base=api.world.getSnapshot(),roads=api.world.getEntities('road');
 assert.equal(roads.length,7);assert(roads.some(r=>r.geometry.interior.length));assert(roads.some(r=>!r.geometry.interior.length));
 for(const kind of ['parcel','building','accessPath'])assert.equal(api.world.getEntities(kind).length,0);
 const ids=base.project.world.entities.filter(e=>['road','junction'].includes(e.kind)).map(e=>e.id),r=api.edit.preview({operation:'group-translate',targetIds:ids,dx:250,dy:0});
 api.edit.apply(r.reviewId,apiApprove(r));const moved=api.world.getSnapshot();assert.equal(api.edit.history().undo,1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,moved.project);
 api.world.reset({replace:true});assert.equal(api.edit.history().undo,0);assert.notEqual(api.world.getSnapshot().project.world.id,base.project.world.id);
 assert.deepEqual(api.world.getEntities('road').map(e=>e.geometry),roads.map(e=>e.geometry));
 const archived=api.world.getSnapshot().project,text=api.world.exportArchive();
 api.world.importArchive({text,replace:true});assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(archived));
 assert.throws(()=>api.world.reset({replace:true}),/no API generation/);
 api.world.generate({preset:'small',seed:42,name:'Ordinary City',replace:true});assert.equal(api.world.getEntities('building').length,8);
});

// Royal Crossroads Revisited A2: use the actual facade, host and archive.
// The fixture has two initially separate road components and a bent source.
test('Royal junction weld API: exact consent, fixed replay, retained identities and atomic history',()=>{
 const {api}=fixture(),commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,apiApprove(r));return r.effects.find(e=>e.action==='create')?.id;};
 const junction=(x,y)=>commit({operation:'junction-create',x,y});
 const a=junction(200,200),targetId=junction(220,200),sourceId=junction(230,210),b=junction(250,210),c=junction(230,230);
 const original=commit({operation:'road-create',startId:a,endId:targetId,width:6}),r1=commit({operation:'road-create',startId:sourceId,endId:b,width:6}),r2=commit({operation:'road-create',startId:c,endId:sourceId,width:6});
 commit({operation:'road-reshape',targetId:r1,interior:[{x:240,y:214}]});
 const before=api.world.getSnapshot(),history=api.edit.history(),q={operation:'junction-weld',sourceId,targetId},road=api.world.getEntity(r1);
 assert(api.capabilities.includes('edit.junctionWeld'));
 for(const bad of [{...q,extra:true},{...q,sourceId:targetId},{...q,targetId:b}])assert.throws(()=>api.edit.preview(bad));
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 const canceled=api.edit.preview(q);api.edit.cancel(canceled.reviewId);
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);
 assert.deepEqual(r.effects.map(e=>[e.id,e.action]).sort(),[[sourceId,'retire'],[r1,'reshape'],[r2,'reshape']].sort());
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.filter(e=>e.id!==sourceId).map(e=>e.id)),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.apply(r.reviewId,apiApprove(r));const after=api.world.getSnapshot();
 assert.equal(api.world.getEntity(sourceId),null);assert.deepEqual(api.world.getEntity(r1),{...road,payload:{...road.payload,startId:targetId}});
 assert.equal(api.world.getEntity(r2).payload.endId,targetId);assert.deepEqual(api.world.getEntity(original),before.project.world.entities.find(e=>e.id===original));
 assert.deepEqual(after.project.world.allocation,before.project.world.allocation);assert.deepEqual(after.project.world.relations,before.project.world.relations);
 assert.equal(api.edit.history().undo,history.undo+1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,before.project);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 const text=api.world.exportArchive();api.world.importArchive({text,replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(after.project));
});
test('Royal junction weld API refuses served source roads and protected destination',()=>{
 const {api}=fixture(),j=api.world.getEntities('junction'),served=api.world.getSnapshot();
 assert.throws(()=>api.edit.preview({operation:'junction-weld',sourceId:j[0].id,targetId:j.at(-1).id}),e=>e.diagnostic?.code==='CANDIDATE_UNSUPPORTED');
 assert.deepEqual(api.world.getSnapshot(),served);
 const commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,apiApprove(r));return r.effects.find(e=>e.action==='create')?.id;};
 const a=commit({operation:'junction-create',x:200,y:200}),b=commit({operation:'junction-create',x:240,y:200}),targetId=commit({operation:'junction-create',x:190,y:220});
 commit({operation:'road-create',startId:a,endId:b,width:6});commit({operation:'policy',kind:'lock',targetId,aspect:'function',enabled:true});
 const before=api.world.getSnapshot(),history=api.edit.history();
 assert.throws(()=>api.edit.preview({operation:'junction-weld',sourceId:a,targetId}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
 assert.deepEqual(api.world.getSnapshot(),before);assert.deepEqual(api.edit.history(),history);
});

test('atomic group retirement preserves survivors, requires exact consent and supports one-step history',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),bs=api.world.getEntities('building').slice(0,2),p=api.world.getEntities('parcel')[0],ids=[...bs.map(b=>b.id),p.id];
 const q={operation:'group-retire',targetIds:ids},r=api.edit.preview(q);
 assert.deepEqual(api.world.getSnapshot(),base);assert.equal(host.history().undo,0);
 assert.deepEqual(r.effects.filter(e=>e.actor==='manual').map(e=>e.id).sort(),[...ids].sort());
 assert(r.effects.every(e=>e.action==='retire'));assert.equal(r.effects.filter(e=>e.kind==='accessPath').length,2);
 api.edit.cancel(r.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 const next=api.edit.preview({...q,targetIds:[...ids].reverse()});assert.deepEqual(next.effects,r.effects);
 assert.throws(()=>api.edit.apply(next.reviewId,next.effects.slice(1).map(e=>e.id)),/consent/);assert.deepEqual(api.world.getSnapshot(),base);
 const fresh=api.edit.preview(q);api.edit.apply(fresh.reviewId,fresh.effects.map(e=>e.id));
 const after=api.world.getSnapshot(),removed=new Set(fresh.effects.map(e=>e.id));
 assert.deepEqual(after.project.world.entities,base.project.world.entities.filter(e=>!removed.has(e.id)));
 assert.deepEqual(after.project.world.relations,base.project.world.relations.filter(e=>!removed.has(e.id)));
 assert.deepEqual(after.project.world.allocation,base.project.world.allocation);assert.equal(host.history().undo,1);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
});
test('group retirement refuses protected or surviving dependencies and admits explicitly selected topology closure',()=>{
 const {host,api}=fixture(),base=api.world.getSnapshot(),w=base.project.world,roads=api.world.getEntities('road'),road=roads[0],j=road.payload.startId;
 const served=w.relations.filter(e=>e.kind==='connection'&&e.targetId===road.id);
 assert(served.length>0);
 const consumers=served.map(e=>w.relations.find(b=>b.kind==='access-binding'&&b.targetId===e.sourceId).sourceId);
 const p=api.world.getEntities('parcel')[0].id;
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[road.id,p]}),/dependen/);
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[j,p]}),/incident road/);
 assert.throws(()=>api.edit.preview({operation:'group-retire',targetIds:[p,p]}),/duplicate/);
 assert.deepEqual(api.world.getSnapshot(),base);
 const q={operation:'group-retire',targetIds:[road.id,...consumers]},r=api.edit.preview(q);
 assert(r.effects.some(e=>e.id===road.id));assert(!r.effects.some(e=>e.kind==='junction'));
 api.edit.cancel(r.reviewId);
 const lock=api.edit.preview({operation:'policy',kind:'lock',targetId:consumers[0],aspect:'existence',enabled:true});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/protected/);assert.deepEqual(api.world.getSnapshot(),locked);
 api.world.generate({preset:'small',seed:42,name:'Retire roads',mode:'roads-only',replace:true});
 const roadBase=api.world.getSnapshot(),network=roadBase.project.world.entities.filter(e=>['road','junction'].includes(e.kind)),all={operation:'group-retire',targetIds:network.map(e=>e.id)},review=api.edit.preview(all);
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));assert.equal(api.world.getEntities('road').length,0);assert.equal(api.world.getEntities('junction').length,0);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,roadBase.project);
});

test('public independent scaling commits through canonical API',()=>{
 const {api,host}=fixture(),base=api.world.getSnapshot(),p=api.world.getEntities('parcel')[0],q={operation:'scale',mode:'resize',targetIds:[p.id],factorX:.5,factorY:.75,pivot:{x:0,y:0}};
 const r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot();
 assert.deepEqual(api.world.getEntity(p.id).geometry.polygons[0].outer,p.geometry.polygons[0].outer.map(v=>({x:v.x*.5,y:v.y*.75})));
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);assert.equal(host.history().undo,1);
});

test('local-axis capability and optional manifest field agree with public review admission',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),building=api.world.getEntities('building')[0];
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX:.5,factorY:.75,axisSpace:'local'};
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 assert(api.capabilities.includes('edit.localAxisScale'));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,q));
 const r=api.edit.preview(q);assert.equal(r.intent.axisSpace,'local');assert.deepEqual(api.world.getSnapshot(),base);api.edit.cancel(r.reviewId);
});

test('Royal Liberation public review supports explicit disconnect and reconnect with exact consent',()=>{
 const {api}=fixture(),base=api.world.getSnapshot(),b=api.world.getEntities('building')[0],request=operation=>({operation,targetId:b.id});
 assert(api.capabilities.includes('edit.accessService'));
 let review=api.edit.preview(request('access-disconnect'));assert.equal(review.effects.length,4);assert.deepEqual(review.connectivity,{mode:'permissive',authorizedLossIds:[review.intent.targetId]});assert.deepEqual(api.world.getSnapshot(),base);
 api.edit.cancel(review.reviewId);assert.deepEqual(api.world.getSnapshot(),base);
 review=api.edit.preview(request('access-disconnect'));api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
 const off=api.world.getSnapshot().project;assert(!off.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===b.id));
 assert.deepEqual(api.world.getEntity(b.id),b);
 const on=api.edit.preview(request('access-reconnect'));api.edit.apply(on.reviewId,on.effects.map(e=>e.id));
 assert(api.world.getSnapshot().project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===b.id));
});


test('Unification opt-in movement remains backward compatible and is forwarded to the reviewed host',()=>{
 const {api,host}=fixture(),b=api.world.getEntities('building')[0],base=host.view();
 const q={operation:'translate',targetId:b.id,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/invalid allowAccessLoss/);
 const strict=api.edit.preview(q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const permissive=api.edit.preview({...q,allowAccessLoss:true});assert.equal(permissive.intent.allowAccessLoss,true);assert.equal(host.view(),base);
 assert(!Object.hasOwn(strict,'connectivity'));assert.deepEqual(permissive.connectivity,{mode:'permissive',authorizedLossIds:[]});assert(Object.isFrozen(permissive.connectivity.authorizedLossIds));
 assert.equal(permissive.strategy,strict.strategy);assert.deepEqual(permissive.effects,strict.effects);
 api.edit.apply(permissive.reviewId,permissive.effects.map(e=>e.id));
});

test('U-06 public group connectivity opt-in is normalized, strict defaults unchanged',()=>{
 const {host,api}=fixture(),base=host.view(),ids=api.world.getEntities('building').filter(e=>e.geometry.transform.y>0).slice(0,2).map(e=>e.id),q={operation:'group-translate',targetIds:ids,dx:1,dy:0};
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/invalid allowAccessLoss/);
 assert.throws(()=>api.edit.preview({...q,allowAccessLoss:true,directOnly:true}),/direct-only/);
 const strict=api.edit.preview(q);api.edit.cancel(strict.reviewId);
 const r=api.edit.preview({...q,allowAccessLoss:true});
 assert.equal(r.intent.allowAccessLoss,true);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});
 assert.deepEqual(r.effects,strict.effects);assert.equal(host.view(),base);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(host.history().undo,1);
});

test('U-07 transformation API normalizes opt-in and leaves default strict',()=>{
 const {api,host}=fixture(),base=host.view(),b=api.world.getEntities('building')[0];
 for(const q of [{operation:'rotate',targetIds:[b.id],angleDegrees:10},{operation:'scale',mode:'resize',targetIds:[b.id],factor:.8}]){
  assert.throws(()=>api.edit.preview({...q,allowAccessLoss:'true'}),/access loss permission/);
  const strict=api.edit.preview(q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
  const r=api.edit.preview({...q,allowAccessLoss:true});
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');assert.equal(host.view(),base);api.edit.cancel(r.reviewId);
 }
});


test('U-08A public road and junction movement accepts connectivity opt-in',()=>{
 const {api,host}=fixture(),base=host.view(),road=api.world.getEntities('road')[0];
 for(const targetId of [road.id,road.payload.endId]){
  const r=api.edit.preview({operation:'translate',targetId,dx:0,dy:1,allowAccessLoss:true});
  assert.equal(r.intent.allowAccessLoss,true);assert.equal(r.connectivity.mode,'permissive');assert.equal(host.view(),base);api.edit.cancel(r.reviewId);
 }
});

 
test('U-08D1: public polygon lifecycle opt-in matches manifest and keeps strict default',()=>{
 const {api,host}=fixture(),base=host.view(),parcel=api.world.getEntities('parcel')[0],q={operation:'vertex-insert',edge:{targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5};
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,{...q,allowAccessLoss:true}));
 const strict=indexed(api,q);assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const review=indexed(api,{...q,allowAccessLoss:true});assert.equal(review.intent.allowAccessLoss,true);assert.deepEqual(review.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.equal(host.view(),base);
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));assert.notEqual(host.view(),base);
});

 
test('U-08D2: public indexed frontage on a disconnected building creates no access or new loss',()=>{
 const {api}=fixture(),b=api.world.getEntities('building')[0],cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});
 api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));const base=api.world.getSnapshot().project,q={operation:'frontage',targetId:b.id,polygonIndex:0,edgeIndex:1,allowAccessLoss:true};
 const r=indexed(api,q);assert.deepEqual(r.effects,[{id:b.id,kind:'building',action:'rebind',actor:'manual'}]);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot().project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);assert.deepEqual(api.world.getEntity(b.id).geometry,b.geometry);
});

 
test('U-08D3: indexed combined frontage edits on disconnected roots remain public and atomic',()=>{
 const {api}=fixture(),b=api.world.getEntities('building')[0],cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});
 api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));const base=api.world.getSnapshot().project;
 const q={operation:'vertex-frontage',edit:{operation:'edge-move',edge:{targetId:b.id,polygonIndex:0,ringIndex:0,vertexIndex:0},dx:0,dy:.25},replacementEdge:2,allowAccessLoss:true};
 const r=indexed(api,q);assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.deepEqual(r.effects,[{id:b.id,kind:'building',action:'reshape',actor:'manual'}]);
 api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=api.world.getSnapshot().project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base);
});

 
test('U-09A connectivity policy discovery matches every manifest operation and stays immutable',()=>{
 const {api,host}=fixture(),base=host.view(),policy=api.edit.connectivityPolicy();
 const manifest=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 const supported=[...new Set(manifest.operations.filter(o=>Object.hasOwn(o.requestSchema.properties,'allowAccessLoss')).map(o=>o.operation))].sort();
 assert.deepEqual([...policy.permissiveOperations].sort(),supported);
 assert.deepEqual(policy,{defaultMode:'strict',optInField:'allowAccessLoss',permissiveOperations:policy.permissiveOperations,explicitDisconnectOperation:'access-disconnect'});
 assert(api.capabilities.includes('edit.connectivityPolicy'));assert(Object.isFrozen(policy)&&Object.isFrozen(policy.permissiveOperations));
 assert.notEqual(api.edit.connectivityPolicy(),policy);assert.equal(host.view(),base);
});
test('U-09A public connectivity admission rejects unsupported and malformed flags before dispatch',()=>{
 const {api,host}=fixture(),base=host.view(),road=api.world.getEntities('road')[0],b=api.world.getEntities('building')[0],q={operation:'translate',targetId:b.id,dx:1,dy:0};
 for(const flag of [true,false])for(const operation of ['road-width','junction-create','translate-direct','access-disconnect','path-point-move']){
  assert.throws(()=>api.edit.preview({operation,targetId:road.id,width:road.payload.width,x:200,y:200,allowAccessLoss:flag}),e=>e.diagnostic.code==='UNSUPPORTED_CAPABILITY');
 }
 for(const value of [undefined,null,0,'true'])assert.throws(()=>api.edit.preview({...q,allowAccessLoss:value}),e=>e.diagnostic.code==='INVALID_INPUT');
 const getter={...q};Object.defineProperty(getter,'allowAccessLoss',{enumerable:true,get(){throw Error('getter executed');}});
 assert.throws(()=>api.edit.preview(getter),e=>e.diagnostic.code==='INVALID_INPUT');
 const parcel=api.world.getEntities('parcel')[0];assert.throws(()=>api.edit.preview({...q,targetId:parcel.id,allowAccessLoss:true}),e=>e.diagnostic.code==='UNSUPPORTED_CAPABILITY');
 const strict=api.edit.preview({...q,allowAccessLoss:false});assert(!Object.hasOwn(strict,'connectivity'));assert(!Object.hasOwn(strict.intent,'allowAccessLoss'));api.edit.cancel(strict.reviewId);
 const permissive=api.edit.preview({...q,allowAccessLoss:true});assert.deepEqual(permissive.connectivity,{mode:'permissive',authorizedLossIds:[]});assert.deepEqual(strict.effects,permissive.effects);api.edit.cancel(permissive.reviewId);
 assert.equal(host.view(),base);
});

 
// CW-3: an unrelated road cap expands into a long straight access path.
// Keep the original consumer/provider and extend the approach away from
// the road to leave a verified same-side detour around the cap.
function cw3ObstructionFixture(){
 const {api,host,roadId,pathId,buildingId,connectionId}=nwApiBentFrontageFixture();
 const archive=JSON.parse(api.world.exportArchive()),w=archive.project.world,road=w.entities.find(e=>e.id===roadId),path=w.entities.find(e=>e.id===pathId),building=w.entities.find(e=>e.id===buildingId);
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===buildingId),entryIndex=binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1;
 const entry=path.geometry.points[entryIndex],terminal=path.geometry.points[entryIndex===0?path.geometry.points.length-1:0];
 const sign=Math.sign(entry.y-terminal.y);assert(sign!==0);assert.equal(entry.x,terminal.x);
 road.geometry.interior=[];w.entities.find(e=>e.id===road.payload.endId).geometry.position={x:48,y:0,z:0};
 building.geometry.transform.y+=sign*30;entry.y+=sign*30;
 const y=(entry.y+terminal.y)/2,capX=entry.x-path.payload.width/2-1;
 const a=w.allocation.namespaces[0],id=()=> 'e:'+a.namespace+':'+(++a.highWater),startId=id(),endId=id(),targetId=id();
 for(const [jid,x] of [[startId,capX-30],[endId,capX]])w.entities.push({id:jid,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y,z:0}},payload:{}});
 w.entities.push({id:targetId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId,endId,width:1,class:'ordinary',rights:'public'}});
 nwValidateRelationships(archive.project,nwCreateStructureMeter());
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 return {api,host,roadId,pathId,buildingId,connectionId,targetId};
}
test('CW-3 widening repairs actually obstructed unrelated access without retiring or reassigning records',()=>{
 const {api,roadId,pathId,buildingId,connectionId,targetId}=cw3ObstructionFixture();
 const before=api.world.getSnapshot(),base=before.project,q={operation:'road-width',targetId,width:5};
 const res=nwReserveRoadEdit(base,q),out=nwBuildRoadEdit(base,q,res);
 assert.deepEqual(nwVerifyRoadEditDelta(base,out.project,q,res,out.effects),out.effects);
 assert.deepEqual(out.effects.map(e=>e.id).sort(),[targetId,pathId,connectionId].sort());
 assert.deepEqual(out.project.world.allocation,base.world.allocation);
 assert.deepEqual(out.project.world.entities.filter(e=>![pathId,targetId].includes(e.id)),base.world.entities.filter(e=>![pathId,targetId].includes(e.id)));
 const edge=out.project.world.relations.find(r=>r.id===connectionId),old=base.world.relations.find(r=>r.id===connectionId);
 assert.equal(edge.targetId,roadId);assert.equal(edge.payload.targetPort.side,old.payload.targetPort.side);
 assert.notEqual(edge.payload.targetPort.distance,old.payload.targetPort.distance);
 assert.deepEqual(out.project.world.relations.filter(r=>r.id!==connectionId),base.world.relations.filter(r=>r.id!==connectionId));
 const commit=r=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 let r=api.edit.preview(q);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(r.reviewId);
 r=api.edit.preview(q);assert.throws(()=>api.edit.apply(r.reviewId,[targetId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.deepEqual(api.world.getSnapshot(),before);
 commit(api.edit.preview(q));assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(out.project));
 api.edit.undo();assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(base));api.edit.redo();
 api.world.importArchive({text:api.world.exportArchive(),replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(api.world.getSnapshot().project),nwCanonicalWorldBytes(out.project));
});
test('CW-3 protected or authored obstructed access refuses the entire width edit',()=>{
 const {api,pathId,targetId}=cw3ObstructionFixture(),q={operation:'road-width',targetId,width:5};
 const r=api.edit.preview({operation:'policy',targetId:pathId,kind:'lock',aspect:'geometry',enabled:true});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const locked=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.deepEqual(api.world.getSnapshot(),locked);
 api.edit.undo();
 const archive=JSON.parse(api.world.exportArchive());archive.project.world.entities.find(e=>e.id===pathId).origin='authored';
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 const authored=api.world.getSnapshot();assert.throws(()=>api.edit.preview(q),/exclusive procedural/);assert.deepEqual(api.world.getSnapshot(),authored);
});

test('DC-5 public crossroads consent, fixed replay, group parity, history and archive',()=>{
 const {api,host}=fixture(),archive=JSON.parse(api.world.exportArchive()),ids=nwDc5Fixture(archive);
 api.world.importArchive({text:JSON.stringify(archive),replace:true});
 const before=api.world.getSnapshot(),q={operation:'translate',targetId:ids.targetId,dx:0,dy:20};
 assert(api.capabilities.includes('edit.dynamicCrossroads'));
 const r=api.edit.preview(q);assert.equal(r.strategy,'dynamic-crossroads');assert.equal(r.effects.filter(e=>e.action==='create').length,3);assert(r.work<=2000000);
 assert.deepEqual(api.world.getSnapshot(),before);
 api.edit.cancel(r.reviewId);
 const group=api.edit.preview({operation:'group-translate',targetIds:[ids.targetId,ids.start],dx:0,dy:20});
 assert.equal(group.strategy,'dynamic-crossroads');api.edit.cancel(group.reviewId);
 assert.throws(()=>api.edit.preview({operation:'group-translate',targetIds:[ids.targetId,ids.start],dx:0,dy:20,directOnly:true}));assert.deepEqual(api.world.getSnapshot(),before);
 const bad=api.edit.preview(q);assert.throws(()=>api.edit.apply(bad.reviewId,[ids.targetId]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.deepEqual(api.world.getSnapshot(),before);
 const good=api.edit.preview(q);assert.deepEqual(good.effects,r.effects);
 api.edit.apply(good.reviewId,good.effects.map(e=>e.id));const after=api.world.getSnapshot();
 assert.equal(after.project.world.entities.length,before.project.world.entities.length+3);
 assert.deepEqual(api.world.getEntity(ids.pathId).geometry.points,[{x:72,y:35,z:0},{x:72,y:23,z:0}]);
 assert(host.attemptWork().apply.spent<=4000000);
 api.edit.undo();assert.deepEqual(api.world.getSnapshot().project.world.entities,before.project.world.entities);assert.deepEqual(api.world.getSnapshot().project.world.relations,before.project.world.relations);
 api.edit.redo();assert.deepEqual(api.world.getSnapshot().project,after.project);
 api.world.importArchive({text:api.world.exportArchive(),replace:true});assert.deepEqual(api.world.getSnapshot().project,after.project);
});


test('Royal Roadbuilder public request creates standalone and existing-node-connected roads',()=>{
 const {api}=fixture(),before=api.world.getSnapshot(),q={operation:'road-draw',nodes:[{x:300,y:300},{x:340,y:300}],width:6};
 assert(api.capabilities.includes('edit.roadDraw'));
 const r=api.edit.preview(q);assert.equal(r.effects.length,3);assert.deepEqual(api.world.getSnapshot(),before);api.edit.cancel(r.reviewId);
 const next=api.edit.preview(q);api.edit.apply(next.reviewId,next.effects.map(e=>e.id));
 const j=api.world.getEntities('junction').find(e=>e.geometry.position.x===340&&e.geometry.position.y===300);
 const tail=api.edit.preview({operation:'road-draw',nodes:[{junctionId:j.id},{x:380,y:300}],width:6});
 assert.equal(tail.effects.length,2);api.edit.apply(tail.reviewId,tail.effects.map(e=>e.id));
 assert(api.world.getEntities('road').some(e=>e.payload.startId===j.id));
});

test('RC-5D optimized Apply: genuine late failures preserve accepted world and history',async()=>{
 const create=await calamityHostFactory();for(const geometryMode of ['adaptive-apply','adaptive-seal']){let n=0,armed=null,kind=null;
 const injected=new Error('optimized Apply fault');
 const host=create({geometryMode,factMode:'warm',entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-01T00:00:00.000Z',calamity(stage,m){if(stage!==armed)return;if(kind==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}});
 host.generate({preset:'large',seed:42,name:'Apply Treasury Calamity'});
 const q={operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6};
 const initial=host.previewRoad(q);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();
 const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project),rows=[];
 for(const stage of ['apply-verifier','apply-canonical','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
  armed=null;const r=host.previewRoad(q);armed=stage;kind=fault;
  const expected=fault==='budget'?'RESOURCE_EXHAUSTED':stage==='apply-verifier'||stage==='apply-canonical'?'INTERNAL_VERIFICATION_DEFECT':null;
  assert.throws(()=>host.applyMove(r,r.effects.map(e=>e.id)),e=>expected?nwGetDiagnostic(e)?.code===expected:e===injected);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const work=host.attemptWork();assert.equal(work.apply.success,false);assert(work.apply.spent<=work.apply.limit);assert(work.indexApply.scopes>0);
  assert.equal(host.isReviewCurrent(r),false);assert.throws(()=>host.applyMove(r,r.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  rows.push({stage,fault,work:work.apply.spent,index:work.indexApply});
 }
 armed=null;
 const denied=host.previewRoad(q);assert.throws(()=>host.applyMove(denied,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 host.redo();host.undo();assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
 const r=host.previewRoad(q);host.applyMove(r,r.effects.map(e=>e.id));assert(host.attemptWork().indexApply.filtered>0);nwValidateRelationships(host.view().document.project);assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
 console.log('ROYAL_APPLY_CALAMITY '+JSON.stringify({geometryMode,cases:rows.length,rows,atomic:true,recovered:true}));
 }
});

test('RP-2 Royal Vault: alternating atomic publication, old checkpoint compatibility and independent valid fallback',()=>{
 const {api,host}=fixture(),store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},vault=nwCreateRecoverySlot(()=>storage);
 const key=NW_CHECKPOINT_KEY,alt=NW_CHECKPOINT_ALTERNATE_KEY,first=host.save(),project=host.view().document.project;
 store.set(key,new TextDecoder().decode(first));assert.deepEqual(vault.read(),first);assert.equal(vault.readInfo().generation,0);
 const parcel=api.world.getEntities('parcel')[0];
 const move=()=>{const r=api.edit.preview({operation:'translate',targetId:parcel.id,dx:1,dy:0});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return host.save();};
 const second=move();assert.deepEqual(vault.write(second),{generation:1,valid:2});assert.deepEqual(vault.read(),second);assert.deepEqual(vault.readInfo(true).bytes,first);
 const third=move(),before=[...store],originalSet=storage.setItem;
 for(const reason of ['quota','interrupted before atomic publication']){
  storage.setItem=()=>{throw Error(reason);};assert.throws(()=>vault.write(third),e=>e.message===reason);assert.deepEqual([...store],before);assert.deepEqual(vault.read(),second);assert.deepEqual(vault.readInfo(true).bytes,first);
 }
 storage.setItem=originalSet;
 assert.throws(()=>vault.write(new TextEncoder().encode('corrupt input')));assert.deepEqual([...store],before);
 assert.deepEqual(vault.write(third),{generation:2,valid:2});assert.deepEqual(vault.read(),third);assert.deepEqual(vault.readInfo(true).bytes,second);
 const latest=store.get(key);store.set(key,'corrupt newest');assert.deepEqual(vault.readInfo(),{bytes:second,generation:1,source:'fallback',damaged:1});assert.throws(()=>vault.readInfo(true),/previous valid/);
 const fourth=move();assert.deepEqual(vault.write(fourth),{generation:2,valid:2});assert.deepEqual(vault.read(),fourth);assert.deepEqual(vault.readInfo(true).bytes,second);
 const stable=host.view(),backup=api.world.exportArchive(),raw=store.get(key);
 storage.getItem=k=>{if(k===alt)throw Error('storage unavailable');return store.get(k)??null;};assert.throws(()=>vault.write(first),/unavailable/);assert.equal(store.get(key),raw);assert.throws(()=>vault.read(),/unavailable/);
 storage.getItem=k=>store.get(k)??null;store.set(key,'corrupt');store.set(alt,'corrupt');assert.throws(()=>vault.read(),/No valid/);assert.equal(host.view(),stable);
 vault.clear();assert.equal(vault.read(),null);assert.equal(store.size,0);api.world.importArchive({text:backup,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(stable.document.project));
 assert.notDeepEqual(nwCanonicalWorldBytes(project),nwCanonicalWorldBytes(stable.document.project));assert.equal(typeof latest,'string');
});
test('RP-2 Royal Vault: disconnected draft, accepted-only save and stale review after restore',()=>{
 const {api,host}=fixture(),store=new Map(),vault=nwCreateRecoverySlot(()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}));
 const b=api.world.getEntities('building').find(e=>e.payload.functionalClass==='access-required'),r=api.edit.preview({operation:'access-disconnect',targetId:b.id});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const accepted=host.view(),parcel=api.world.getEntities('parcel')[0],pending=api.edit.preview({operation:'translate',targetId:parcel.id,dx:1,dy:0});
 vault.write(host.save());assert.equal(host.view(),accepted);
 api.world.importArchive({text:new TextDecoder().decode(vault.read()),replace:true});
 assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(accepted.document.project));assert.equal(host.history().undo,0);
 assert.throws(()=>api.edit.apply(pending.reviewId,pending.effects.map(e=>e.id)),/stale/i);
 assert.throws(()=>nwValidateRelationships(host.view().document.project,nwCreateStructureMeter(),{strictConnectivity:true}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
});

test('RL-1 public settlement and region authoring preserves world, contents, exact consent and archive',()=>{
 const {api,host}=fixture(),base=host.view().document.project,bounds={minX:5000,minY:5000,maxX:5100,maxY:5100};
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const r=api.edit.preview({operation:'container-create',containerKind:'settlement',...bounds});
 assert.equal(host.view().document.project,base);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const created=apply({operation:'container-create',containerKind:'settlement',...bounds}),id=created.effects[0].id;
 assert.equal(api.world.getEntities('settlement').length,2);assert.equal(host.view().document.project.world.id,base.world.id);
 apply({operation:'container-reshape',targetId:id,...bounds,maxX:5120});
 const region=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 assert.equal(api.world.getEntity(region).payload.role,'conceptual');assert.deepEqual(host.view().document.project.world.relations,base.world.relations);
 const original=api.world.getEntities('region').find(e=>e.id!==region),old=host.view().document.project;
 const retired=apply({operation:'container-retire',targetId:original.id}),now=host.view().document.project,incident=old.world.relations.filter(r=>r.sourceId===original.id||r.targetId===original.id);
 assert(incident.length);assert.deepEqual(retired.effects.map(e=>e.id).sort(),[original.id,...incident.map(r=>r.id)].sort());
 assert.deepEqual(now.world.entities,old.world.entities.filter(e=>e.id!==original.id));assert.deepEqual(now.world.relations,old.world.relations.filter(r=>!incident.some(x=>x.id===r.id)));
 api.edit.undo();assert.deepEqual(host.view().document.project,old);api.edit.redo();assert.deepEqual(host.view().document.project,now);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(now));
 assert.throws(()=>api.edit.preview({operation:'container-create',containerKind:'parcel',...bounds}),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({operation:'container-retire',targetId:id,allowAccessLoss:true}),e=>e.diagnostic?.code==='UNSUPPORTED_CAPABILITY');
});

test('RL-2: polygon land commands preserve unrelated records, reject invalid shapes and replay exact boundaries',()=>{
 const {api,host}=fixture(),base=host.view().document.project,polygons=[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}];
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 for(const q of [{operation:'land-create-polygon'},{operation:'container-create-polygon',containerKind:'settlement'},{operation:'container-create-polygon',containerKind:'region'}]){
  const before=host.view().document.project,r=api.edit.preview({...q,polygons});
  assert.equal(host.view().document.project,before);assert.equal(r.effects.length,1);
  const id=api.edit.apply(r.reviewId,r.effects.map(e=>e.id)).effects[0].id;
  assert.deepEqual(api.world.getEntity(id).geometry.polygons,polygons);
  assert.deepEqual(host.view().document.project.world.entities.filter(e=>e.id!==id),before.world.entities);
  const changed=structuredClone(polygons);changed[1].outer[1].x+=5;changed[1].outer[2].x+=5;
  const op=q.operation.startsWith('land')?'land-reshape-polygon':'container-reshape-polygon';
  const prior=host.view().document.project;apply({operation:op,targetId:id,polygons:changed});const after=host.view().document.project;
  assert.deepEqual(api.world.getEntity(id).geometry.polygons,changed);
  api.edit.undo();assert.deepEqual(host.view().document.project,prior);api.edit.redo();assert.deepEqual(host.view().document.project,after);
  // Redo may reconstruct the accepted view; capture its actual identity before refusal.
  const replayedView=host.view();
  const bad=structuredClone(changed);bad[0].outer.reverse();assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:bad}));assert.equal(host.view(),replayedView);
  const overlap=structuredClone(changed);overlap[1]=structuredClone(overlap[0]);assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:overlap}));
  const outside=structuredClone(changed);outside[0].holes[0]=outside[0].holes[0].map(p=>({x:p.x+1000,y:p.y}));assert.throws(()=>api.edit.preview({operation:op,targetId:id,polygons:outside}));
  assert.equal(host.view(),replayedView);assert.deepEqual(host.view().document.project,after);
 }
 const accepted=host.view().document.project;assert.deepEqual(accepted.world.relations,base.world.relations);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(accepted));
});

import {nwClassifyOccupiedArea as nwCensusClassify,nwGeometryWorldPolygons as nwCensusWorldPolygons} from '../src/native/world-geometry.js';
import {nwCreateStructureMeter as nwCensusMeter} from '../src/native/world-structure.js';
test('RL-2B: exact area classification, coincident and hole boundaries, concavity, multipart and distant coordinates',()=>{
 const rect=(x,y,w,h)=>[{outer:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}],holes:[]}];
 const land=rect(0,0,20,20);land[0].holes=[rect(5,5,10,10)[0].outer.reverse()];
 const check=(a,b,c)=>assert.equal(nwCensusClassify(a,b),c);
 check(rect(1,1,2,2),land,'contained');check(rect(5,5,10,10),land,'boundary-contact');check(rect(6,6,2,2),land,'disjoint');check(rect(4,4,4,4),land,'partial-overlap');
 check(rect(0,0,20,20),land,'partial-overlap');check(land,land,'contained');check(rect(20,0,3,3),land,'boundary-contact');check(rect(20,20,3,3),land,'boundary-contact');check(rect(21,21,3,3),land,'disjoint');
 const concave=[{outer:[{x:0,y:0},{x:10,y:0},{x:10,y:4},{x:4,y:4},{x:4,y:10},{x:0,y:10}],holes:[]}];
 check(rect(2,2,4,4),concave,'partial-overlap');check(rect(5,5,1,1),concave,'disjoint');
 const multi=[...rect(0,0,4,4),...rect(10,0,4,4)];check([...rect(1,1,2,2),...rect(11,1,2,2)],multi,'contained');check(rect(1,1,12,2),multi,'partial-overlap');
 check(rect(90000,90000,1,1),rect(90000,90000,2,2),'contained');
 // Cross at endpoints rather than proper edge crossings.
 check(rect(0,0,4,4),[{outer:[{x:2,y:0},{x:6,y:2},{x:2,y:4},{x:-2,y:2}],holes:[]}],'partial-overlap');
});
test('RL-2B: accepted revision census distinguishes spatial occupancy from administration and stays read-only',()=>{
 const {api,host}=fixture(),building=api.world.getEntities('building')[0],p=nwCensusWorldPolygons(building,nwCensusMeter()),pts=p.flatMap(x=>x.outer),bounds={minX:Math.min(...pts.map(v=>v.x))-1,minY:Math.min(...pts.map(v=>v.y))-1,maxX:Math.max(...pts.map(v=>v.x))+1,maxY:Math.max(...pts.map(v=>v.y))+1};
 const apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const id=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 const base=host.view(),result=api.world.getLandCensus(id);
 assert.equal(host.view(),base);assert.equal(result.revision,base.revision);assert.equal(result.buildings.find(x=>x.id===building.id).classification,'contained');
 assert(Object.isFrozen(result)&&Object.isFrozen(result.buildings[0]));assert.equal(result.counts.occupied,result.counts.contained+result.counts.partialOverlap);
 assert.equal(result.buildings.length,api.world.getEntities('building').length);assert.equal(result.roads.length,api.world.getEntities('road').length);
 assert(result.roads.every(x=>!x.centerlineContact||x.corridorContact));assert(!base.document.project.world.relations.some(x=>x.sourceId===id||x.targetId===id));
 const request={operation:'container-reshape',targetId:id,minX:80000,minY:80000,maxX:80020,maxY:80020};
 const r=api.edit.preview(request);assert.deepEqual(api.world.getLandCensus(id),result);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 assert.equal(api.world.getLandCensus(id).counts.occupied,0);api.edit.undo();assert.deepEqual(api.world.getLandCensus(id).buildings,result.buildings);api.edit.redo();assert.equal(api.world.getLandCensus(id).counts.occupied,0);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.equal(api.world.getLandCensus(id).counts.occupied,0);
 assert.throws(()=>api.world.getLandCensus(building.id),e=>e.diagnostic?.code==='INVALID_INPUT');
});

test('RL-3A: explicit administrative attach, reassign, detach, authority and cycles',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));},parcel=api.world.getEntities('parcel')[0],settlement=api.world.getEntities('settlement')[0];
 const region=apply({operation:'container-create',containerKind:'region',minX:5000,minY:5000,maxX:5010,maxY:5010}).effects[0].id;
 const base=host.view(),q={operation:'admin-attach',sourceId:parcel.id,targetId:region,relationKind:'member-of'};
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const id=apply(q).effects[0].id,attached=host.view().document.project;
 assert.deepEqual(attached.world.entities,base.document.project.world.entities);assert.deepEqual(attached.world.relations.find(x=>x.id===id),{id,kind:'member-of',sourceId:parcel.id,targetId:region,payload:{role:'member'}});
 assert.throws(()=>api.edit.preview(q),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 apply({operation:'admin-reassign',relationId:id,targetId:settlement.id});const reassigned=host.view().document.project;assert.equal(reassigned.world.relations.find(x=>x.id===id).targetId,settlement.id);
 api.edit.undo();assert.deepEqual(host.view().document.project,attached);api.edit.redo();assert.deepEqual(host.view().document.project,reassigned);
 apply({operation:'admin-detach',relationId:id});assert(!host.view().document.project.world.relations.some(x=>x.id===id));assert.deepEqual(host.view().document.project.world.entities,base.document.project.world.entities);
 const owner=apply({operation:'admin-attach',sourceId:region,targetId:settlement.id,relationKind:'admin-owner'}).effects[0].id;
 assert.throws(()=>api.edit.preview({operation:'admin-attach',sourceId:settlement.id,targetId:region,relationKind:'member-of'}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 assert.throws(()=>api.edit.preview({operation:'admin-attach',sourceId:region,targetId:api.world.getEntities('region')[0].id,relationKind:'admin-owner'}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 apply({operation:'policy',targetId:settlement.id,kind:'rule',actor:'manual',action:'reshape',decision:'deny'});
 const protectedView=host.view();assert.throws(()=>api.edit.preview({operation:'admin-detach',relationId:owner}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),protectedView);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(protectedView.document.project));
});

test('RL-3B: split and consolidate same-owner populated parcels and coordinate their shared edge',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const parcel=api.world.getEntities('parcel')[0],pts=parcel.geometry.polygons[0].outer,lo=Math.min(...pts.map(p=>p.x)),hi=Math.max(...pts.map(p=>p.x)),cut=(lo+hi)/2;
 const before=host.view().document.project,original=before.world.entities.find(e=>e.id===parcel.id);
 const split=apply({operation:'land-split',targetId:parcel.id,axis:'x',cut}),other=split.effects.find(e=>e.kind==='parcel'&&e.action==='create').id;
 const splitWorld=host.view().document.project,changedCut=lo+(hi-lo)*0.6;
 const review=api.edit.preview({operation:'land-shared-edge',targetId:parcel.id,otherId:other,cut:changedCut});
 assert.deepEqual(host.view().document.project,splitWorld);assert.equal(review.effects.length,2);assert(review.effects.every(e=>e.action==='reshape'));
 api.edit.apply(review.reviewId,review.effects.map(e=>e.id));const adjusted=host.view().document.project;
 assert.equal(Math.max(...api.world.getEntity(parcel.id).geometry.polygons[0].outer.map(p=>p.x)),changedCut);
 assert.equal(Math.min(...api.world.getEntity(other).geometry.polygons[0].outer.map(p=>p.x)),changedCut);
 assert.deepEqual(adjusted.world.relations,splitWorld.world.relations);
 assert.deepEqual(adjusted.world.entities.filter(e=>![parcel.id,other].includes(e.id)),before.world.entities.filter(e=>e.id!==parcel.id));
 api.edit.undo();assert.deepEqual(host.view().document.project,splitWorld);api.edit.redo();assert.deepEqual(host.view().document.project,adjusted);
 const lock=apply({operation:'policy',kind:'lock',targetId:other,aspect:'existence',enabled:true}),locked=host.view();
 assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:parcel.id,otherId:other}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
 api.edit.undo();assert.deepEqual(host.view().document.project,adjusted);
 const merge=api.edit.preview({operation:'land-merge',targetId:parcel.id,otherId:other});assert(merge.effects.some(e=>e.id===other&&e.action==='retire'));assert.throws(()=>api.edit.apply(merge.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 apply({operation:'land-merge',targetId:parcel.id,otherId:other});const merged=host.view().document.project;
 assert.equal(api.world.getEntity(other),null);assert.deepEqual(api.world.getEntity(parcel.id),original);assert.deepEqual(merged.world.entities,before.world.entities);assert.deepEqual(merged.world.relations,before.world.relations);
 assert.deepEqual(merged.world.allocation,adjusted.world.allocation);
 api.edit.undo();assert.deepEqual(host.view().document.project,adjusted);api.edit.redo();assert.deepEqual(host.view().document.project,merged);
 const bytes=api.world.exportArchive();api.world.importArchive({text:bytes,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(merged));
});
test('RL-3B: reject gaps, partial edges and incompatible administrative associations',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const make=(x,y,w,h)=>apply({operation:'land-create',minX:x,minY:y,maxX:x+w,maxY:y+h}).effects[0].id;
 const a=make(5000,5000,10,10),b=make(5010,5000,10,10),c=make(5030,5000,10,10),d=make(5000,5010,5,10);
 for(const otherId of [c,d])assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:a,otherId}),e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT');
 apply({operation:'admin-attach',sourceId:b,targetId:api.world.getEntities('region')[0].id,relationKind:'member-of'});
 const base=host.view();assert.throws(()=>api.edit.preview({operation:'land-merge',targetId:a,otherId:b}),e=>e.diagnostic?.code==='RELATIONSHIP_CONFLICT');
 assert.throws(()=>api.edit.preview({operation:'land-shared-edge',targetId:a,otherId:b,cut:5020}),e=>e.diagnostic?.code==='GEOMETRIC_CONFLICT');assert.equal(host.view(),base);
});

test('RW-1A: accepted authority audit explains explicit scope inheritance, direct overrides, hard locks and profile defaults',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const create=(kind,x)=>apply({operation:'container-create',containerKind:kind,minX:x,minY:5000,maxX:x+10,maxY:5010}).effects[0].id;
 const region=create('region',5000),settlement=create('settlement',5020),p=apply({operation:'land-create',minX:8000,minY:8000,maxX:8010,maxY:8010}).effects[0].id;
 const link=apply({operation:'admin-attach',sourceId:p,targetId:region,relationKind:'admin-owner'}).effects[0].id;
 apply({operation:'admin-attach',sourceId:region,targetId:settlement,relationKind:'member-of'});
 const rule=(targetId,actor,action,decision)=>apply({operation:'policy',kind:'rule',targetId,actor,action,decision});
 const row=(r,actor,action)=>r.decisions.find(d=>d.actor===actor&&d.action===action);
 rule(settlement,'manual','reshape','deny');rule(region,'automated','translate','allow');
 const base=host.view(),a=api.world.getAuthorityAudit(p);
 assert.equal(host.view(),base);assert.equal(a.revision,base.revision);assert.deepEqual(a.scopes,[region,settlement].sort());assert.equal(a.decisions.length,18);
 assert.deepEqual(row(a,'manual','reshape'),{actor:'manual',action:'reshape',allowedWithoutOptIn:false,allowedWithDefaultAllowance:false,reason:'inherited-rule',sources:[settlement]});
 assert.equal(row(a,'automated','translate').allowedWithoutOptIn,true);
 assert.equal(row(a,'automated','create').allowedWithoutOptIn,false);assert.equal(row(a,'automated','create').allowedWithDefaultAllowance,true);
 assert(Object.isFrozen(a)&&Object.isFrozen(a.decisions[0])&&Object.isFrozen(a.rules[0]));assert.deepEqual(api.world.getAuthorityAudit(link).scopes,[region,settlement].sort());
 rule(p,'manual','reshape','allow');assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'direct-rule');
 apply({operation:'policy',kind:'lock',targetId:region,aspect:'geometry',enabled:true});const locked=host.view(),b=api.world.getAuthorityAudit(p);
 assert.equal(row(b,'manual','reshape').reason,'hard-lock');assert.equal(row(b,'manual','reshape').allowedWithDefaultAllowance,false);assert.equal(host.view(),locked);
 api.edit.undo();assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'direct-rule');api.edit.redo();assert.equal(row(api.world.getAuthorityAudit(p),'manual','reshape').reason,'hard-lock');
 assert.throws(()=>api.world.getAuthorityAudit('missing'),e=>e.diagnostic?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({operation:'admin-detach',relationId:link}),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');
});

test('Royal Lands acceptance: insert decorative building and transform independent containers through public API',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));},bounds={minX:7000,minY:7000,maxX:7010,maxY:7010};
 const initial=host.view(),review=api.edit.preview({operation:'building-create',...bounds,height:3});assert.equal(host.view(),initial);
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const b=apply({operation:'building-create',...bounds,height:3}).effects[0].id;
 assert.equal(api.world.getEntity(b).payload.functionalClass,'decorative');assert.deepEqual(api.world.getEntity(b).payload.ports,[]);assert.deepEqual(host.view().document.project.world.relations,initial.document.project.world.relations);
 const occupied=host.view();assert.throws(()=>api.edit.preview({operation:'building-create',...bounds,height:3}));assert.equal(host.view(),occupied);
 for(const kind of ['region','settlement']){
  const id=apply({operation:'container-create',containerKind:kind,...bounds}).effects[0].id;
  const accepted=host.view().document.project,original=api.world.getEntity(id);
  const q={operation:'translate-direct',targetId:id,dx:10,dy:20};const moved=apply(q);assert.equal(moved.effects.length,1);assert.deepEqual(api.world.getEntity(id).geometry.polygons[0].outer,original.geometry.polygons[0].outer.map(p=>({x:p.x+10,y:p.y+20})));
  apply({operation:'rotate',targetIds:[id],angleDegrees:35});apply({operation:'scale',mode:'resize',targetIds:[id],factorX:1.2,factorY:1.4});
  const after=host.view().document.project;assert.deepEqual(after.world.entities.filter(e=>e.id!==id),accepted.world.entities.filter(e=>e.id!==id));assert.deepEqual(after.world.relations,accepted.world.relations);assert.deepEqual(after.world.allocation,accepted.world.allocation);
  api.edit.undo();api.edit.redo();assert.deepEqual(host.view().document.project,after);
  apply({operation:'policy',kind:'lock',targetId:id,aspect:'pose',enabled:true});const locked=host.view();assert.throws(()=>api.edit.preview(q),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
 }
});

test('RL-A2 mixed territory transforms share exact consent, explicit selection and history',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const bounds={minX:7000,minY:7000,maxX:7010,maxY:7010};
 const region=apply({operation:'container-create',containerKind:'region',...bounds}).effects[0].id;
 const settlement=apply({operation:'container-create',containerKind:'settlement',minX:6990,minY:6990,maxX:7030,maxY:7030}).effects[0].id;
 const parcel=apply({operation:'land-create',minX:7100,minY:7100,maxX:7110,maxY:7110}).effects[0].id;
 const building=apply({operation:'building-create',...bounds,height:3}).effects[0].id;
 const ids=[region,settlement,parcel,building],selected=new Set(ids),pivot={x:7000,y:7000};
 const base=host.view().document.project;
 const requests=[{operation:'group-translate',targetIds:ids,dx:10,dy:20,directOnly:true},{operation:'rotate',targetIds:ids,angleDegrees:90,pivot},{operation:'scale',mode:'group',targetIds:ids,factor:2,pivot},{operation:'scale',mode:'group',targetIds:ids,factorX:.5,factorY:2,pivot}];
 for(const q of requests){
  const before=host.view(),r=api.edit.preview(q);
  assert.equal(host.view(),before);assert.deepEqual(r.effects.map(e=>e.id).sort(),[...ids].sort());
  assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
  apply(q);const after=host.view().document.project;
  assert.deepEqual(after.world.entities.filter(e=>!selected.has(e.id)),base.world.entities.filter(e=>!selected.has(e.id)));
  assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
  const map=p=>q.operation==='group-translate'?{...p,x:p.x+q.dx,y:p.y+q.dy}:q.operation==='rotate'?{...p,x:pivot.x-(p.y-pivot.y),y:pivot.y+(p.x-pivot.x)}:{...p,x:pivot.x+(p.x-pivot.x)*(q.factorX??q.factor),y:pivot.y+(p.y-pivot.y)*(q.factorY??q.factor)};
  for(const id of [region,settlement,parcel]){
   const prior=before.document.project.world.entities.find(e=>e.id===id);
   const now=after.world.entities.find(e=>e.id===id);
   assert.deepEqual(now.geometry.polygons,prior.geometry.polygons.map(p=>({outer:p.outer.map(map),holes:p.holes.map(h=>h.map(map))})));
  }
  api.edit.undo();assert.deepEqual(host.view().document.project,before.document.project);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 }
 apply({operation:'policy',kind:'lock',targetId:region,aspect:'pose',enabled:true});
 const locked=host.view();assert.throws(()=>api.edit.preview(requests[0]),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(host.view(),locked);
});

test('RL-A3 functional insertion atomically creates one building and its reviewed public access',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 apply({operation:'road-draw',nodes:[{x:7000,y:7000},{x:7040,y:7000}],width:6});
 const base=host.view(),q={operation:'building-create',minX:7015,minY:7010,maxX:7025,maxY:7020,height:3,frontage:'auto'};
 const r=api.edit.preview(q);assert.equal(host.view(),base);assert.deepEqual(r.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());assert(r.effects.every(e=>e.action==='create'));
 assert.throws(()=>api.edit.apply(r.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);
 const committed=apply(q),after=host.view().document.project,id=committed.effects.find(e=>e.kind==='building').id,building=api.world.getEntity(id);
 assert.equal(building.payload.functionalClass,'access-required');assert.deepEqual(building.payload.ports,[{key:'entry',point:{x:5,y:0},role:'entrance'}]);
 const binding=after.world.relations.find(x=>x.kind==='access-binding'&&x.sourceId===id),path=api.world.getEntity(binding.targetId),connection=after.world.relations.find(x=>x.kind==='connection'&&x.sourceId===path.id);
 assert.equal(api.world.getEntity(connection.targetId).kind,'road');assert.equal(path.payload.width,1);
 for(const old of base.document.project.world.entities)assert.deepEqual(api.world.getEntity(old.id),old);
 assert.deepEqual(after.world.relations.filter(x=>x.id!==binding.id&&x.id!==connection.id),base.document.project.world.relations);
 const beforeUndo=host.view();api.edit.undo();assert.equal(api.world.getEntity(id),null);assert.deepEqual(host.view().document.project.world.entities,base.document.project.world.entities);api.edit.redo();assert.deepEqual(host.view().document.project,beforeUndo.document.project);
 const accepted=host.view();assert.throws(()=>api.edit.preview(q));assert.equal(host.view(),accepted);
 assert.throws(()=>api.edit.preview({...q,frontage:'invalid'}));assert.equal(host.view(),accepted);
 const archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(after));
});

import {nwPosePoint as nwConstructionPosePoint} from '../src/native/world-pose.js';
test('Royal Architect P4B: public rotated functional construction commits one building and exact access together',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);return api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 apply({operation:'road-draw',nodes:[{x:7000,y:7000},{x:7040,y:7000}],width:6});
 const base=host.view(),q={operation:'building-create',minX:7014,minY:7011,maxX:7026,maxY:7019,height:6,frontage:'east',angleDegrees:-90};
 const review=api.edit.preview(q);assert.equal(host.view(),base);assert.deepEqual(review.effects.map(e=>e.kind).sort(),['access-binding','accessPath','building','connection'].sort());
 assert.throws(()=>api.edit.apply(review.reviewId,[]),e=>e.diagnostic?.code==='CONSENT_REQUIRED');
 const committed=apply(q),after=host.view().document.project,id=committed.effects.find(e=>e.kind==='building').id,b=api.world.getEntity(id);
 assert.equal(b.geometry.transform.rotation,-Math.PI/2);assert.deepEqual(b.geometry.polygons[0].outer,[{x:0,y:0},{x:12,y:0},{x:12,y:8},{x:0,y:8}]);
 assert.deepEqual(nwConstructionPosePoint({x:6,y:4},b.geometry.transform),{x:7020,y:7015});
 assert.deepEqual(b.payload.ports[0].point,{x:12,y:4});
 const binding=after.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=api.world.getEntity(binding.targetId),end=binding.payload.providerPort.end;
 assert.deepEqual(path.geometry.points[end==='start'?0:path.geometry.points.length-1],{...nwConstructionPosePoint(b.payload.ports[0].point,b.geometry.transform),z:0});
 assert.deepEqual(after.world.entities.filter(e=>base.document.project.world.entities.some(x=>x.id===e.id)),base.document.project.world.entities);
 api.edit.undo();assert.equal(api.world.getEntity(id),null);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 const accepted=host.view();assert.throws(()=>api.edit.preview({...q,angleDegrees:361}));assert.equal(host.view(),accepted);
 const decorative=apply({operation:'building-create',minX:7100,minY:7100,maxX:7112,maxY:7108,height:3,angleDegrees:37}),d=api.world.getEntity(decorative.effects.find(e=>e.kind==='building').id);
 assert.equal(d.geometry.transform.rotation,37*(Math.PI/180));const center=nwConstructionPosePoint({x:6,y:4},d.geometry.transform);assert(Math.abs(center.x-7106)<1e-9&&Math.abs(center.y-7104)<1e-9);
 const final=host.view().document.project,archive=api.world.exportArchive();api.world.importArchive({text:archive,replace:true});assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),nwCanonicalWorldBytes(final));
});

test('Royal Replication copies disconnected functional building without inventing access or losing existing connectivity',()=>{
 const {api,host,b}=replicationFunctionalFixture();
 const cut=api.edit.preview({operation:'access-disconnect',targetId:b.id});api.edit.apply(cut.reviewId,cut.effects.map(e=>e.id));
 const before=host.view(),source=api.world.getEntity(b.id),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='building').id;
 const owners=before.document.project.world.relations.filter(r=>r.sourceId===b.id&&['admin-owner','member-of'].includes(r.kind));
 assert.notEqual(id,b.id);assert.equal(r.effects.length,1+owners.length);assert(r.effects.every(e=>e.action==='create'));
 assert.deepEqual(r.effects.map(e=>e.kind).sort(),['building',...owners.map(r=>r.kind)].sort());
 assert(owners.length>0,'fixture must exercise administrative relationship copying');
 assert.deepEqual(r.connectivity,{mode:'strict',authorizedLossIds:[],createdDisconnectedIds:[id]});assert.equal(host.view(),before);
 api.edit.cancel(r.reviewId);assert.equal(host.view(),before);
 const again=api.edit.preview(q);assert.deepEqual(again.effects,r.effects);
 api.edit.apply(again.reviewId,again.effects.map(e=>e.id));
 const after=host.view().document.project,copy=api.world.getEntity(id);
 assert.deepEqual(copy.payload,source.payload);assert.deepEqual(copy.geometry.transform,{...source.geometry.transform,x:source.geometry.transform.x+20});
 assert.deepEqual(api.world.getEntity(b.id),source);
 for(const e of before.document.project.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 const oldRelations=before.document.project.world.relations,oldIds=new Set(oldRelations.map(r=>r.id));
 for(const rel of oldRelations)assert.deepEqual(after.world.relations.find(x=>x.id===rel.id),rel);
 const added=after.world.relations.filter(r=>!oldIds.has(r.id));
 assert.equal(added.length,owners.length);
 assert.deepEqual(added.map(r=>r.id).sort(),r.effects.filter(e=>e.kind!=='building').map(e=>e.id).sort());
 for(const owner of owners){
  const matches=added.filter(rel=>rel.kind===owner.kind&&rel.targetId===owner.targetId);
  assert.equal(matches.length,1);assert.deepEqual(matches[0],{...owner,id:matches[0].id,sourceId:id});
 }
 assert.equal(after.world.entities.filter(e=>e.kind==='accessPath').length,0);nwValidateRelationships(after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
 api.edit.undo();assert(!api.world.getEntities('building').some(e=>e.id===id));api.edit.redo();assert.deepEqual(api.world.getEntity(id),copy);
 const mirror=api.edit.preview({operation:'replicate',targetIds:[id],mode:'mirror-x',dx:0,dy:0});
 assert(!mirror.connectivity?.createdDisconnectedIds?.length);api.edit.cancel(mirror.reviewId);
});

test('Royal Territories copies boundaries without moving members, with exact parent relation and fresh identity',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const bounds={minX:5000,minY:5000,maxX:5010,maxY:5010};
 const parent=apply({operation:'container-create',containerKind:'settlement',...bounds}).effects[0].id;
 const region=apply({operation:'container-create-polygon',containerKind:'region',polygons:[{outer:[{x:5000,y:5000},{x:5010,y:5000},{x:5010,y:5010},{x:5000,y:5010}],holes:[[{x:5002,y:5002},{x:5002,y:5004},{x:5004,y:5004},{x:5004,y:5002}]]}]}).effects[0].id;
 const parcel=apply({operation:'land-create',minX:5001,minY:5001,maxX:5002,maxY:5002}).effects[0].id;
 const link=apply({operation:'admin-attach',sourceId:region,targetId:parent,relationKind:'member-of'}).effects[0].id;
 const incoming=apply({operation:'admin-attach',sourceId:parcel,targetId:region,relationKind:'admin-owner'}).effects[0].id;
 const base=host.view().document.project,source=api.world.getEntity(region),originalLink=base.world.relations.find(r=>r.id===link);
 const q={operation:'replicate',targetIds:[region],mode:'copy-mirror-x',dx:30,dy:0};
 const r=api.edit.preview(q),id=r.effects.find(e=>e.kind==='region').id,relId=r.effects.find(e=>e.kind==='member-of').id;
 assert.equal(r.effects.length,2);assert(r.effects.every(e=>e.action==='create'));assert.notEqual(id,region);
 assert.equal(host.view().document.project,base);api.edit.cancel(r.reviewId);
 const pair=api.edit.preview({...q,targetIds:[region,parent]});assert.equal(pair.effects.length,3);api.edit.cancel(pair.reviewId);assert.equal(host.view().document.project,base);
 assert.throws(()=>api.edit.preview({...q,mode:'mirror-x',dx:0}),e=>nwGetDiagnostic(e)?.code==='UNSUPPORTED_CAPABILITY');
 const again=apply(q);assert.deepEqual(again.effects,r.effects);
 const after=host.view().document.project,copy=api.world.getEntity(id);
 assert.deepEqual(copy.payload,source.payload);assert.equal(copy.geometry.kind,'area');
 const reflect=ring=>ring.map(p=>({x:10010-p.x+30,y:p.y})).reverse();
 assert.deepEqual(copy.geometry.polygons,source.geometry.polygons.map(p=>({outer:reflect(p.outer),holes:p.holes.map(reflect)})));
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 assert.deepEqual(after.world.relations.find(x=>x.id===relId),{...originalLink,id:relId,sourceId:id});
 assert.equal(after.world.relations.find(x=>x.id===incoming).targetId,region);
 assert(!after.world.relations.some(x=>x.targetId===id));
 api.edit.undo();assert(!api.world.getEntities('region').some(e=>e.id===id));api.edit.redo();assert.deepEqual(api.world.getEntity(id),copy);
 const s=apply({operation:'replicate',targetIds:[parent],mode:'copy',dx:40,dy:0});
 const sid=s.effects.find(e=>e.kind==='settlement').id;assert.equal(s.effects.length,1);assert(!host.view().document.project.world.relations.some(r=>r.targetId===sid));
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(host.view().document.project));
});

test('Royal Lineage copies exactly selected hierarchy, remaps internal links, retains external parents and excludes unselected descendants',()=>{
 const {api,host}=fixture(),apply=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const rect=(x,y)=>({minX:x,minY:y,maxX:x+8,maxY:y+8});
 const outer=apply({operation:'container-create',containerKind:'settlement',...rect(5000,5000)}).effects[0].id;
 const parent=apply({operation:'container-create',containerKind:'settlement',...rect(5010,5000)}).effects[0].id;
 const region=apply({operation:'container-create',containerKind:'region',...rect(5020,5000)}).effects[0].id;
 const parcel=apply({operation:'land-create',...rect(5030,5000)}).effects[0].id;
 const building=apply({operation:'building-create',...rect(5040,5000),height:3,angleDegrees:37}).effects[0].id;
 const outsider=apply({operation:'land-create',...rect(5050,5000)}).effects[0].id;
 const attach=(sourceId,targetId,relationKind)=>apply({operation:'admin-attach',sourceId,targetId,relationKind}).effects[0].id;
 attach(parent,outer,'member-of');attach(region,parent,'admin-owner');attach(parcel,region,'admin-owner');attach(building,region,'member-of');attach(outsider,region,'admin-owner');
 const base=host.view().document.project,ids=[parent,region,parcel,building],q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:30};
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const result=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000));
 const map=new Map(chosen.plan.reservation.addresses.map(r=>[r.key,r.id]));
 assert.equal(chosen.proposal.effects.length,8);assert.equal(map.size,8);assert(!map.has(outsider));assert(!map.has(outer));
 assert.deepEqual(result.project,chosen.proposal.project);
 nwVerifyReplicationDelta(base,result.project,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000));
 const r=api.edit.preview(q);assert.deepEqual(r.effects,result.effects);assert.equal(host.view().document.project,base);
 api.edit.cancel(r.reviewId);const reverse=api.edit.preview({...q,targetIds:[...ids].reverse()});assert.deepEqual(reverse.effects,r.effects);api.edit.cancel(reverse.reviewId);
 const approved=apply(q);assert.deepEqual(approved.effects,r.effects);
 const after=host.view().document.project;
 assert.equal(after.world.entities.length,base.world.entities.length+4);assert.equal(after.world.relations.length,base.world.relations.length+4);
 for(const e of base.world.entities)assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 for(const e of base.world.relations)assert.deepEqual(after.world.relations.find(x=>x.id===e.id),e);
 for(const id of ids){
  const a=base.world.entities.find(e=>e.id===id),b=after.world.entities.find(e=>e.id===map.get(id));
  assert.equal(b.kind,a.kind);assert.deepEqual(b.payload,a.payload);
  if(a.kind==='building')assert.deepEqual(b.geometry.transform,{...a.geometry.transform,y:a.geometry.transform.y+30});
  else assert.deepEqual(b.geometry.polygons,a.geometry.polygons.map(p=>({outer:p.outer.map(v=>({...v,y:v.y+30})),holes:p.holes.map(h=>h.map(v=>({...v,y:v.y+30})))})));
 }
 for(const old of base.world.relations.filter(r=>ids.includes(r.sourceId))){
  const copy=after.world.relations.find(r=>r.id===map.get(old.id));
  assert.deepEqual(copy,{...old,id:map.get(old.id),sourceId:map.get(old.sourceId),targetId:map.get(old.targetId)??old.targetId});
 }
 assert(!after.world.relations.some(r=>r.sourceId===outsider&&r.targetId===map.get(region)));
 const altered=structuredClone(after),internal=altered.world.relations.find(r=>r.sourceId===map.get(parcel));
 internal.targetId=region;
 assert.throws(()=>nwVerifyReplicationDelta(base,altered,q,chosen.plan,result.effects,nwCreateStructureMeter(4000000)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after);
 api.edit.undo();assert.deepEqual(host.view().document.project.world.relations,base.world.relations);api.edit.redo();assert.deepEqual(host.view().document.project,after);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
});

test('building ring addition preserves existing local footprint, pose, payload and exact relationship inventory',()=>{
 const {api,host}=fixture(),reference=()=>({session:host.view().session,revision:host.view().revision}),apply=q=>{const r=api.edit.preview(q,q.operation==='building-ring-add'?reference():undefined);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
 const id=apply({operation:'building-create',minX:5000,minY:5000,maxX:5020,maxY:5020,height:4,angleDegrees:37}).effects[0].id;
 const base=host.view().document.project,b=api.world.getEntity(id),hole=[{x:4,y:4},{x:4,y:8},{x:8,y:8},{x:8,y:4}],part=[{x:30,y:0},{x:38,y:0},{x:38,y:8},{x:30,y:8}];
 const q={operation:'building-ring-add',targetId:id,polygonIndex:0,points:hole};
 assert.throws(()=>api.edit.preview(q),/indexed edit requires session and revision reference/);
 const stale=reference();assert.throws(()=>api.edit.preview(q,{...stale,revision:stale.revision-1}),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 const r=api.edit.preview(q,reference());assert.equal(host.view().document.project,base);assert.deepEqual(r.effects,[{id,kind:'building',action:'reshape',actor:'manual'}]);api.edit.cancel(r.reviewId);
 apply(q);const withHole=api.world.getEntity(id);assert.deepEqual(withHole.geometry,{...b.geometry,polygons:[{outer:b.geometry.polygons[0].outer,holes:[hole]}]});assert.deepEqual(withHole.payload,b.payload);
 apply({...q,polygonIndex:null,points:part});const after=host.view().document.project,withPart=api.world.getEntity(id);
 assert.deepEqual(withPart.geometry,{...withHole.geometry,polygons:[...withHole.geometry.polygons,{outer:part,holes:[]}]});
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.allocation,base.world.allocation);
 assert.deepEqual(after.world.entities.filter(e=>e.id!==id),base.world.entities.filter(e=>e.id!==id));
 assert.throws(()=>api.edit.preview({...q,polygonIndex:8},reference()));assert.throws(()=>api.edit.preview({...q,points:part.slice().reverse()},reference()));
 assert.equal(host.view().document.project,after);api.edit.undo();assert.deepEqual(api.world.getEntity(id),withHole);api.edit.redo();assert.deepEqual(api.world.getEntity(id),withPart);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(host.save()).document.project),nwCanonicalWorldBytes(after));
});
test('connected building interior ring preserves the existing entrance and access without reconstruction',()=>{
 const {api,host,b}=replicationFunctionalFixture(),base=host.view().document.project,outer=b.geometry.polygons[0].outer;
 const x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 const r=api.edit.preview({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points},{session:host.view().session,revision:host.view().revision});
 assert.equal(r.effects.length,1);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=host.view().document.project;
 assert.deepEqual(after.world.relations,base.world.relations);assert.deepEqual(after.world.entities.filter(e=>e.id!==b.id),base.world.entities.filter(e=>e.id!==b.id));
 assert.deepEqual(api.world.getEntity(b.id).payload,b.payload);nwValidateRelationships(after);
});

// Exercise the same existing anchored resize API with a functional courtyard.
test('courtyard expansion transforms the complete functional footprint and preserves service',()=>{
 const {api,host,b}=replicationFunctionalFixture(),outer=b.geometry.polygons[0].outer;
 const x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 const hole=api.edit.preview({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points},api.edit.vertexReference());api.edit.apply(hole.reviewId,hole.effects.map(e=>e.id));
 const base=host.view().document.project,old=api.world.getEntity(b.id),fx=1.0625,fy=1.0625,pivot=nwPosePoint({x,y:y+h},old.geometry.transform);
 const q={operation:'scale',mode:'resize',targetIds:[b.id],factorX:fx,factorY:fy,axisSpace:'local',pivot};
 const r=api.edit.preview(q);assert.equal(host.view().document.project,base);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const after=host.view().document.project,next=api.world.getEntity(b.id),scale=p=>({x:p.x*fx||0,y:p.y*fy||0});
 assert.deepEqual(next.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map(scale));assert.deepEqual(next.geometry.polygons[0].holes,old.geometry.polygons[0].holes.map(r=>r.map(scale)));
 assert.deepEqual(next.payload.ports[0].point,scale(old.payload.ports[0].point));replicationAssertService(after,b.id,old);
 api.edit.undo();assert.deepEqual(host.view().document.project,base);api.edit.redo();assert.deepEqual(host.view().document.project,after);
});

test('Royal Codex: ring destinations, initial orientation and nested corner reference are documented',()=>{
 const m=JSON.parse(nwReadApiManifestFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8')),schema=m.methods['edit.preview'].parameters[0].schema,{api}=fixture(),id=api.world.getEntities('building')[0].id;
 const q={operation:'building-ring-add',targetId:id,polygonIndex:0,points:[{x:1,y:1},{x:1,y:2},{x:2,y:2},{x:2,y:1}]};
 for(const index of [0,7,null])assert(nwManifestAccepts(schema,{...q,polygonIndex:index}));for(const index of [-1,8,'0',false])assert(!nwManifestAccepts(schema,{...q,polygonIndex:index}));
 const edge={targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},edit={operation:'corner-move',edges:[edge,{...edge,vertexIndex:1}],dx:1,dy:1};assert(nwManifestAccepts(schema,{operation:'vertex-frontage',edit}));assert(!nwManifestAccepts(schema,{...edit,allowAccessLoss:true}));
 assert(m.operations.find(o=>o.operation==='building-ring-add').referenceRequired);assert(m.operations.find(o=>o.operation==='corner-move').referenceRequired);
});

test('Abolition of Eight: public 16-root distant paste, repeat, undo/redo and bounded refusal',()=>{
 const {api,host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 const ids=Array.from({length:16},(_,i)=>'e:'+ns.namespace+':'+(++ns.highWater));
 w.entities.push(...ids.map((id,i)=>({id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:600+(i%8)*4,y:600+Math.floor(i/8)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}})));
 host.open(nwEncodeNativeDocument(doc));const base=host.view(),originals=ids.map(id=>api.world.getEntity(id));
 const q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250};
 const r=api.edit.preview(q);assert.equal(r.effects.length,16);assert.equal(host.view(),base);
 assert.throws(()=>api.edit.apply(r.reviewId,r.effects.slice(1).map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(host.view(),base);
 const apply=intent=>{const review=api.edit.preview(intent);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));return review;};
 const first=apply(q),one=host.view();assert.equal(host.history().undo,1);
 assert.equal(new Set(first.effects.map(e=>e.id)).size,16);
 assert.deepEqual(ids.map(id=>api.world.getEntity(id)),originals);
 const second=apply({...q,dy:500}),two=host.view();assert.equal(host.history().undo,2);
 assert(second.effects.every(e=>!first.effects.some(f=>f.id===e.id)));
 api.edit.undo();assert.deepEqual(host.view().document.project.world.entities,one.document.project.world.entities);assert.equal(host.history().redo,1);
 api.edit.redo();assert.deepEqual(host.view().document.project,two.document.project);
 const before=host.view(),history=host.history();
 assert.throws(()=>api.edit.preview(q),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');assert.equal(host.view(),before);assert.deepEqual(host.history(),history);
 assert.throws(()=>nwChooseReplication(base.document.project,q,nwCreateStructureMeter(8)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.throws(()=>api.edit.preview({...q,targetIds:Array.from({length:4609},(_,i)=>'e:'+ns.namespace+':'+(i+1))}),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.throws(()=>api.edit.preview({...q,dy:200001}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>api.edit.preview({...q,dy:100000}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT'&&/transform y/.test(e.message));assert.equal(host.view(),before);
});

// The contender is not an editor option. Compare actual full transactions
// at a bounded common size, including independently scoped proof and Apply.
test('Royal Multiplication II: research-only index preserves exact replication result',async()=>{
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchReplicationIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const {host}=fixture(),doc=structuredClone(host.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 const ids=Array.from({length:64},()=> 'e:'+ns.namespace+':'+(++ns.highWater));
 w.entities=ids.map((id,i)=>({id,kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%16)*4,y:Math.floor(i/16)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}}));
 const bytes=nwEncodeNativeDocument(doc),q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250};
 const outcomes=[];
 for(const [indexed,historyIndexed,canonicalHistory,thousand,immortal,living] of [[false,false,false,false,false,false],[true,false,false,false,false,false],[true,true,false,false,false,false],[true,true,true,false,false,false],[true,true,true,true,false,false],[true,true,true,true,true,false],[true,true,true,true,true,true]]){
  let n=100;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),...(indexed?{geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:historyIndexed,researchCanonicalHistory:canonicalHistory,researchThousand:thousand,researchImmortal:immortal,researchLiving:living}:{})});
  h.open(bytes);const base=h.view(),r=h.previewReplication(q);assert.equal(h.view(),base);
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  if(indexed){assert(work.indexReview.calls>0&&work.indexReview.proofCalls>0);assert(work.indexApply.calls>0&&work.indexApply.scopes>=2);}
  if(thousand){assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
  outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project.world.entities,base.document.project.world.entities);
  const undo=h.historyWork();assert.deepEqual(h.redo().document.project,after.document.project);const redo=h.historyWork();
  for(const m of [undo,redo]){assert.equal(m.limit,4000000);assert.equal(m.success,true);assert.equal(m.scopes.length,living&&m.direction==='redo'?6:5);if(thousand){assert.deepEqual(m.scopes.map(v=>v.kind),['stored-expected','stored-target','expected-live-exact',...(living&&m.direction==='redo'?['allocation-encoding-bound']:[]),m.direction==='undo'||living?'live-base-law':'live-base','target-law']);assert(m.scopes.every(v=>v.success&&(['expected-live-exact','allocation-encoding-bound'].includes(v.kind)?v.index===null:v.index?.completed===1)));}else if(canonicalHistory){assert.deepEqual(m.scopes.map(v=>v.kind),['stored-expected','stored-target','live-base','expected-live-exact','target-law']);assert(m.scopes.every(v=>v.success&&(v.kind==='expected-live-exact'?v.index===null:v.index?.completed===1)));}else if(historyIndexed)assert(m.scopes.every(v=>v.success&&v.index?.completed===1));else assert(m.scopes.every(v=>v.index===null));}
 }
 assert.deepEqual(outcomes[0],outcomes[1]);assert.deepEqual(outcomes[1],outcomes[2]);assert.deepEqual(outcomes[2],outcomes[3]);assert.deepEqual(outcomes[3],outcomes[4]);assert.deepEqual(outcomes[4],outcomes[5]);assert.deepEqual(outcomes[5],outcomes[6]);
 // Private test-only host variants: exercise a canonical-equivalent
 // reordered expected record and a genuinely different valid expected record.
 // No production injection option, no skipped stored-state or law checks.
 const url=new URL('../src/native/preview-host.js',import.meta.url);
 let source=await readFile(url,'utf8');
 source=source.replace(/from ['"](\.\/[^'"]+)['"]/g,(_,rel)=>'from '+JSON.stringify(new URL(rel,url).href));
 const anchor='const expectedLive=retainAllocation(expected,allocation,m),targetLive=retainAllocation(target,allocation,m);';
 assert.equal(source.split(anchor).length,2);
 for(const [thousand,immortal,living] of [[false,false,false],[true,false,false],[true,true,false],[true,true,true]])for(const variant of ['reorder','mismatch']){
  const edit=variant==='reorder'?'expectedLive.world.entities=[...expectedLive.world.entities].reverse();':'expectedLive.world.name="Different valid history world";';
  const module=await import('data:text/javascript;base64,'+Buffer.from(source.replace(anchor,anchor+edit)).toString('base64'));
  let n=100;const h=module.nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:thousand,researchImmortal:immortal,researchLiving:living});
  h.open(bytes);const base=h.view(),r=h.previewReplication(q),after=h.applyMove(r,r.effects.map(e=>e.id)),history=h.history();
  if(variant==='reorder'){
   assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});
   assert.deepEqual(h.historyWork().scopes.map(v=>v.kind),['stored-expected','stored-target',...(thousand?['expected-live-exact','live-base']:['live-base','expected-live-exact']),'expected-live','target-law']);
   assert.deepEqual(h.redo().document.project,after.document.project);
   assert(h.historyWork().scopes.some(v=>v.kind==='expected-live'&&v.success&&v.index?.completed===1));
  }else{
   assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
   assert.equal(h.view(),after);assert.deepEqual(h.history(),history);
   assert.equal(h.historyWork().success,false);assert(h.historyWork().scopes.some(v=>v.kind==='expected-live'&&v.success));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchHistoryIndex:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchCanonicalHistory:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchThousand:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchImmortal:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchLiving:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Locality: immutable accepted base, exact move/copy parity and collision refusal',()=>{
 const opts={geometryMode:'adaptive-apply',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true};
 const host=(locality,historyLocality=false)=>{let n=100;return nwCreatePreviewHost({...opts,researchLocality:locality,researchHistoryLocality:historyLocality,entropy:()=>String(++n).padStart(32,'0')});};
 const {host:original}=fixture(),doc=structuredClone(original.view().document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 for(let i=0;i<64;i++)w.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%16)*4,y:Math.floor(i/16)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}});
 const id=w.entities[0].id,bytes=nwEncodeNativeDocument(doc);
 for(const operation of ['move','copy']){
  const preview=(h,dx)=>operation==='move'?h.previewMove({targetId:id,dx,dy:0}):h.previewReplication({operation:'replicate',targetIds:[id],mode:'copy',dx,dy:0});
  const results=[];
  for(const [locality,historyLocality] of [[false,false],[true,false],[true,true]]){
   const h=host(locality,historyLocality);h.open(bytes);
   for(const dx of [2,4]){
    const base=h.view(),history=h.history();
    assert.throws(()=>preview(h,dx),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
    assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   }
   const r=preview(h,-10),after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   if(locality){assert(work.indexReview.localCalls>=2);assert(work.indexApply.localCalls>=2);assert(work.indexReview.localPairs>0);assert(work.indexApply.localPairs>0);}
   results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
   const beforeUndo=h.view().document.project;const restored=h.undo();
   assert.equal(restored.document.project.world.entities.length,64);
   if(historyLocality)assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls>0));
   assert.deepEqual(h.redo().document.project,beforeUndo);
   if(historyLocality)assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls>0));
  }
  assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
 }
 // Any nondecorative record causes conservative full-world fallback.
 w.entities[1].payload={functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:1,y:0},role:'entrance'}]};
 const h=host(true,true);h.open(nwEncodeNativeDocument(doc));const r=h.previewMove({targetId:id,dx:-10,dy:0});h.applyMove(r,r.effects.map(e=>e.id));
 const work=h.attemptWork();assert.equal(work.indexReview.localCalls,0);assert(work.indexReview.localFallbacks>0);assert.equal(work.indexApply.localCalls,0);assert(work.indexApply.localFallbacks>0);
 h.undo();assert(h.historyWork().scopes.filter(s=>s.index).every(s=>s.index.localCalls===0&&s.index.localFallbacks>0));
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHistoryLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true,researchLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('United Neighborhoods research retains qualified coordinated-move canonical seals',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const create=research=>{let n=0;const options={entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'};return research?nwCreatePreviewHost({...options,...opts}):nwCreatePreviewHost({...options,geometryMode:'adaptive-seal',qualifiedOnly:true});};
 const original=create(false),doc=original.generate({preset:'medium',seed:42,name:'United Neighborhoods'}).document,bytes=nwEncodeNativeDocument(doc),w=doc.project.world;
 assert(w.entities.length>=64);
 const road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id&&r.payload.targetPort.side==='left'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);
 const q={targetId:binding.sourceId,dx:1,dy:0,allowClearance:false},results=[];
 for(const research of [false,true]){
  const h=create(research);h.open(bytes);const r=h.previewCoordinated(q);
  assert.equal(r.strategy,'access');
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  if(research){assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
  results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  nwValidateRelationships(after.document.project);
 }
 assert.deepEqual(results[0],results[1]);
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Dependency Charter: detached route bounds preserve reference route decisions and changed obstacles',()=>{
 const {base,b,binding,path,connection}=replicationFunctionalFixture();
 const entities=new Map(base.world.entities.map(e=>[e.id,e]));
 // Detached witness IDs must still satisfy the native diagnostic address contract.
 const ns=base.world.allocation.namespaces[0],obstacleId='e:'+ns.namespace+':'+(ns.highWater+1),roadId='e:'+ns.namespace+':'+(ns.highWater+2);
 assert(!entities.has(obstacleId)&&!entities.has(roadId));
 const obstacle={...b,id:obstacleId,geometry:{...b.geometry,transform:{...b.geometry.transform,x:b.geometry.transform.x+10000}}};
 const check=(es,filtered,m)=>{try{const run=()=>nwValidateExclusiveAccessRoute(path,binding,connection,es,m);return {result:filtered?nwWithResearchRouteBounds(m,run):run()};}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return {code:d.code,message:d.message,ids:d.affectedRecordIds};}};
 const variants=[new Map(entities),new Map([...entities,[obstacle.id,obstacle]]),new Map([...entities,[obstacle.id,{...obstacle,geometry:b.geometry}]]),new Map([...entities,[roadId,{...entities.get(connection.targetId),id:roadId}]])];
 for(const [i,es] of variants.entries()){
  const m=nwCreateStructureMeter(),n=nwCreateStructureMeter();const a=check(es,false,m),r=check(es,true,n);assert.deepEqual(r,a);
  if(i<2)assert.equal(r.result,true);else{assert.equal(r.code,'RELATIONSHIP_CONFLICT');assert.deepEqual(r.ids,[path.id,i===2?obstacleId:roadId]);}
  if(i===1)assert(n.snapshot().spent<m.snapshot().spent,'distant building must reduce exact work');
  const next=check(es,false,nwCreateStructureMeter());assert.deepEqual(next,a);
 }
 const q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0},m=nwCreateStructureMeter(2000000),n=nwCreateStructureMeter(2000000);
 const reference=nwChooseReplication(base,q,m),research=nwWithResearchRouteBounds(n,()=>nwChooseReplication(base,q,n));
 assert.deepEqual(research.plan,reference.plan);assert.deepEqual(research.proposal.project,reference.proposal.project);assert.deepEqual(research.proposal.effects,reference.proposal.effects);
 nwVerifyReplicationDelta(base,research.proposal.project,q,research.plan,research.proposal.effects,nwCreateStructureMeter(4000000));
 const low=nwCreateStructureMeter(1);assert.throws(()=>nwWithResearchRouteBounds(low,()=>nwValidateExclusiveAccessRoute(path,binding,connection,entities,low)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 assert.equal(nwWithResearchRouteBounds(low,()=>true),true);
});


test('Connected Locality candidate-only research preserves exact functional copy and replay',()=>{
 const {host:original,b}=replicationFunctionalFixture(),bytes=original.save(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const researchConnectedLocality of [false,true]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchConnectedLocality,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),review=h.previewReplication(q);assert.equal(h.view(),base);const after=h.applyMove(review,review.effects.map(e=>e.id));
  nwValidateRelationships(after.document.project);results.push({project:after.document.project,effects:review.effects,connectivity:review.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.deepEqual(h.redo().document.project,after.document.project);
 }
 assert.deepEqual(results[1],results[0]);
 assert.throws(()=>nwCreatePreviewHost({...opts,researchConnectedLocality:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchConnectedLocality:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Local Access doctrine: radius limits automatic copy discovery, preserves independent reconstruction and qualified-host exclusion',()=>{
 const {base,b}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const control=nwChooseReplication(base,q,nwCreateStructureMeter(2000000));
 const chosen=nwChooseReplication(base,q,nwCreateStructureMeter(2000000),200);
 assert.deepEqual(chosen.plan,control.plan);assert.deepEqual(chosen.proposal.project,control.proposal.project);
 const after=nwBuildReviewedReplication(base,q,chosen.plan,nwCreateStructureMeter(4000000),200);
 nwVerifyReplicationDelta(base,after.project,q,chosen.plan,after.effects,nwCreateStructureMeter(4000000),200);nwValidateRelationships(after.project);
 assert.throws(()=>nwChooseReplication(base,q,nwCreateStructureMeter(2000000),0.000001),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
 assert.throws(()=>nwCreatePreviewHost({researchAccessRadius:50}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchAccessRadius:25,researchConnectedLocality:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Local Access: exact straight and bent service boundary, distant-only and wide-road witnesses',()=>{
 const straight=replicationFunctionalFixture();
 const bent=nwApiBentFrontageFixture();
 const r=indexed(bent.api,{operation:'frontage',targetId:bent.buildingId,polygonIndex:0,edgeIndex:1});bent.api.edit.apply(r.reviewId,r.effects.map(e=>e.id));
 const worlds=[{project:straight.base,buildingId:straight.b.id},{project:bent.host.view().document.project,buildingId:bent.buildingId}];
 function prepared(project,buildingId){
  const w=project.world,es=new Map(w.entities.map(e=>[e.id,e])),building=es.get(buildingId),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===buildingId),path=es.get(binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=es.get(connection.targetId);
  const points=binding.payload.providerPort.end==='start'?path.geometry.points:[...path.geometry.points].reverse();
  assert.equal(points.length,2);const [a,b]=points,len=Math.hypot(b.x-a.x,b.y-a.y),direction={x:(b.x-a.x)/len,y:(b.y-a.y)/len};
  const subset=new Map([building,road,es.get(road.payload.startId),es.get(road.payload.endId),path].map(e=>[e.id,e]));
  return {building,binding,path,connection,road,direction,es:subset};
 }
 const run=(c,radius)=>{const m=nwCreateStructureMeter(),points=nwGeometryWorldPolygons(c.es.get(c.building.id),m).flatMap(p=>p.outer),bounds={minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};return nwAccessFrontageProvider(c.path,c.binding,c.connection,c.es.get(c.road.id),c.es,c.direction,bounds,m,null,radius);};
 const distance=route=>Math.hypot(route.points.at(-1).x-route.points[0].x,route.points.at(-1).y-route.points[0].y);
 for(const world of worlds){
  const c=prepared(world.project,world.buildingId),control=run(c,null),d=distance(control);assert(d>0);assert.deepEqual(run(c,d),control);assert.deepEqual(run(c,d+0.001),control);
  // A tighter radius may select another station, but it may never admit a terminal outside it.
  try{const tighter=run(c,d-0.001);assert(distance(tighter)<=d-0.001);}catch(error){assert(['RELATIONSHIP_CONFLICT','GEOMETRIC_CONFLICT','CANDIDATE_UNAVAILABLE'].includes(nwGetDiagnostic(error)?.code));}
 }
 const c=prepared(straight.base,straight.b.id);assert.equal(c.road.geometry.interior.length,0);
 const t=c.building.geometry.transform,far={...c.building,geometry:{...c.building.geometry,transform:{...t,x:t.x-c.direction.x*60,y:t.y-c.direction.y*60}}};
 c.es.set(far.id,far);const control=run(c,null),d=distance(control);assert(d>50&&d<100);
 for(const radius of [25,50])assert.throws(()=>run(c,radius),e=>['RELATIONSHIP_CONFLICT','CANDIDATE_UNAVAILABLE'].includes(nwGetDiagnostic(e)?.code));
 for(const radius of [100,200])assert.deepEqual(run(c,radius),control);
 const wide={...c.road,payload:{...c.road.payload,width:c.road.payload.width+2}};c.es.set(wide.id,wide);
 const wider=run(c,null),wd=distance(wider);assert(wd<d);assert.deepEqual(run(c,wd),wider);
});


test('Royal Cartography II: fresh obstruction grid includes every reference envelope hit and preserves order or falls back',()=>{
 const box=(x,y,w=2,h=2)=>({minX:x,minY:y,maxX:x+w,maxY:y+h});
 const rows=Array.from({length:64},(_,i)=>({id:String(i),box:box((i%8)*32-128,Math.floor(i/8)*32-128)}));
 rows.push({id:'overflow',box:box(-10000,-1,20000,2)});rows.push({id:'boundary',box:box(16,16)});
 const m=nwCreateStructureMeter(),grid=nwBuildObstructionGrid(rows,m);assert(grid);
 for(const [query,pad] of [[box(-130,-130),0],[box(13,13),1],[box(15.99999999,16,0,0),0],[box(0,0),20],[box(-500,0),0],[box(-10000,-10000,20000,20000),0]]){
  const hits=nwQueryObstructionGrid(grid,query,pad,m);if(hits===null)continue;
  assert.deepEqual(hits,[...new Set(hits)].sort((a,b)=>a-b));
  for(const [i,{box:b}] of rows.entries())if(query.maxX+pad+1e-7>=b.minX&&b.maxX+pad+1e-7>=query.minX&&query.maxY+pad+1e-7>=b.minY&&b.maxY+pad+1e-7>=query.minY)assert(hits.includes(i),'missing obstruction '+i);
 }
 assert.equal(nwQueryObstructionGrid(grid,box(-10000,-10000,20000,20000),0,m),null);
 assert.equal(nwBuildObstructionGrid(rows.slice(0,2),m),null);
 const shifted=rows.map((r,i)=>i===0?{...r,box:box(15,15)}:r),fresh=nwBuildObstructionGrid(shifted,m);assert(nwQueryObstructionGrid(fresh,box(15,15),0,m).includes(0));
});

test('Royal Cartography II: detached full relationship grid retains scan and bounds admission',()=>{
 const {base,b}=replicationFunctionalFixture(),project=structuredClone(base),w=project.world,ns=w.allocation.namespaces[0];
 for(let i=0;i<64;i++)w.entities.push({...structuredClone(b),id:'e:'+ns.namespace+':'+(++ns.highWater),geometry:{...structuredClone(b.geometry),transform:{...b.geometry.transform,x:2000+(i%8)*32,y:2000+Math.floor(i/8)*32}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 // A medium generated world supplies many real consumers and connections.
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});const medium=h.generate({preset:'medium',seed:42,name:'Cartography II'}).document.project;
 for(const p of [project,medium]){
  const results=['scan','bounds','grid'].map(obstructionMode=>nwValidateRelationships(p,nwCreateStructureMeter(),{obstructionMode,obstructionTelemetry:true}));
  for(const r of results)assert.deepEqual([r.entityCount,r.relationCount,r.requiredBindings],[results[0].entityCount,results[0].relationCount,results[0].requiredBindings]);
  assert(results[2].obstructionTelemetry.buildingVisits<=results[1].obstructionTelemetry.buildingVisits);
 }
});


test('Liberation of Highways: fresh candidate and proof grid road split retains exact result and replay',()=>{
 const original=fixture().host,doc=structuredClone(original.view().document),w=doc.project.world,ns=w.allocation.namespaces[0],b=w.entities.find(e=>e.kind==='building');
 for(let i=0;i<40;i++)w.entities.push({...structuredClone(b),id:'e:'+ns.namespace+':'+(++ns.highWater),geometry:{...structuredClone(b.geometry),transform:{...b.geometry.transform,x:2000+(i%8)*32,y:2000+Math.floor(i/8)*32}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 const bytes=nwEncodeNativeDocument(doc),road=w.entities.find(e=>e.kind==='road'),q={operation:'road-split',targetId:road.id,distance:24};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const [researchRelationshipGrid,researchHighwayProofGrid] of [[false,false],[true,false],[true,true]]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchRelationshipGrid,researchHighwayProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),before=h.history(),r=h.previewRoad(q);assert.equal(h.view(),base);assert.deepEqual(h.history(),before);
  const after=h.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(after.document.project);results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.deepEqual(h.redo().document.project,after.document.project);
 }
 assert.deepEqual(results[1],results[0]);assert.deepEqual(results[2],results[0]);
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHighwayProofGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchHighwayProofGrid:true,researchRelationshipGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchRelationshipGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({researchRelationshipGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const m=nwCreateStructureMeter(1);assert.throws(()=>nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(doc.project,m)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(nwWithResearchRelationshipGrid(m,()=>true),true);
});


test('Royal Treasury: doubled edit allowances remain research-only, exact and bounded',()=>{
 assert.throws(()=>nwCreateStructureMeter(8000000),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const meter=nwCreateResearchEditMeter();meter.spend(8000000);assert.deepEqual(meter.snapshot(),{spent:8000000,remaining:0});assert.throws(()=>meter.spend(),e=>{const d=nwGetDiagnostic(e);return d?.code==='RESOURCE_EXHAUSTED'&&d.work.spent===8000000&&d.work.budget===8000000;});
 const {host:original,b}=replicationFunctionalFixture(),bytes=original.save(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx:20,dy:0};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true};
 const results=[];
 for(const researchDoubleWork of [false,true]){
  let n=100;const h=nwCreatePreviewHost({...opts,researchDoubleWork,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);
  const base=h.view(),r=h.previewReplication(q);assert.equal(h.view(),base);const after=h.applyMove(r,r.effects.map(e=>e.id)),factor=researchDoubleWork?2:1,work=h.attemptWork();
  assert.equal(work.review.limit,2000000*factor);assert.equal(work.apply.limit,4000000*factor);nwValidateRelationships(after.document.project);
  results.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity});
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}});assert.equal(h.historyWork().limit,4000000*factor);
  assert.deepEqual(h.redo().document.project,after.document.project);assert.equal(h.historyWork().limit,4000000*factor);
 }
 assert.deepEqual(results[1],results[0]);assert.throws(()=>nwCreatePreviewHost({researchDoubleWork:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.throws(()=>nwCreatePreviewHost({...opts,researchDoubleWork:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Guardians I: independent grid rejects changed path obstacles, width contacts and preserves first diagnostic',()=>{
 const {base,b,path,connection}=replicationFunctionalFixture(),project=structuredClone(base),w=project.world,ns=w.allocation.namespaces[0];
 const add=e=>{e.id='e:'+ns.namespace+':'+(++ns.highWater);w.entities.push(e);return e;};
 // Detached unbound routes are legitimate explicit editor records. Place them
 // away from the generated neighborhood, with at least 32 rows per index.
 const p=add({...structuredClone(path),geometry:{kind:'freePath',points:[{x:-50,y:-16,z:0},{x:-10,y:-16,z:0}]}});
 const makeBuilding=(x,y)=>add({...structuredClone(b),geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x,y,z:0,rotation:0}},payload:{...b.payload,functionalClass:'decorative',ports:[]}});
 for(let i=0;i<40;i++)makeBuilding(2000+(i%8)*32,2000+Math.floor(i/8)*32);
 // Resting footprints must stay clear even of the widened road corridor.
 const first=makeBuilding(-40,-50),second=makeBuilding(-20,-50);
 const template=w.entities.find(e=>e.id===connection.targetId),junction=w.entities.find(e=>e.id===template.payload.startId);
 function road(x,y,width){const a=add({...structuredClone(junction),geometry:{kind:'point',position:{x,y,z:0}}}),z=add({...structuredClone(junction),geometry:{kind:'point',position:{x:x+12,y,z:0}}});
  return add({...structuredClone(template),geometry:{kind:'path',interior:[]},payload:{...template.payload,startId:a.id,endId:z.id,width}});
 }
 for(let i=0;i<34;i++)road(3000+i*40,3000,2);
 const other=road(-37,-24,2);
 const inspect=(mode)=>{try{const r=nwValidateRelationships(project,nwCreateStructureMeter(),{obstructionMode:mode,obstructionTelemetry:true});return {accepted:true,stats:r.obstructionTelemetry};}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return {accepted:false,code:d.code,message:d.message,ids:d.affectedRecordIds};}};
 const check=(id=null)=>{const a=inspect('scan'),r=inspect('grid'),bounds=inspect('bounds');
  if(id===null){assert(a.accepted&&r.accepted&&bounds.accepted);assert(r.stats.buildingVisits<bounds.stats.buildingVisits);assert(r.stats.roadVisits<bounds.stats.roadVisits);}
  else{assert.equal(a.accepted,false);assert.equal(a.code,'RELATIONSHIP_CONFLICT');assert.deepEqual(a.ids,[p.id,id]);assert.deepEqual(r,a);assert.deepEqual(bounds,a);}
 };
 check();first.geometry.transform.y=-17;check(first.id);
 second.geometry.transform.y=-17;check(first.id);
 first.geometry.transform.y=-50;check(second.id);
 second.geometry.transform.y=-50;check();
 // Confirm the widened road is geometrically admissible before testing
 // its relationship-only interference with the unbound access route.
 other.payload.width=16;nwGuardianGeometry(project,nwCreateStructureMeter());check(other.id);
 other.payload.width=2;check();
});

test('Royal Guardians II: research road proof grid preserves consent, authority and stale-review atomicity',()=>{
 const {api,host:original}=fixture(),road=api.world.getEntities('road')[0],q={operation:'road-split',targetId:road.id,distance:24};
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchRelationshipGrid:true,researchHighwayProofGrid:true};
 const open=bytes=>{let n=100;const h=nwCreatePreviewHost({...opts,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(bytes);return h;};
 const h=open(original.save()),base=h.view(),history=h.history();
 const r=h.previewRoad(q);assert.throws(()=>h.applyMove(r,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 const stale=h.previewRoad(q);h.cancelMove();assert.throws(()=>h.applyMove(stale,stale.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 const lock=api.edit.preview({operation:'policy',targetId:road.id,kind:'rule',actor:'manual',action:'reshape',decision:'deny'});api.edit.apply(lock.reviewId,lock.effects.map(e=>e.id));
 const protectedHost=open(original.save()),protectedBase=protectedHost.view(),protectedHistory=protectedHost.history();
 assert.throws(()=>protectedHost.previewRoad(q),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION');assert.equal(protectedHost.view(),protectedBase);assert.deepEqual(protectedHost.history(),protectedHistory);
});


import {unitedCityFixture,assertUnitedRoadNetwork,encodeUnitedAdmission,decodeUnitedAdmission,withUnitedAdmissionGrid} from '../scripts/development/royal-connected-fixture.mjs';
test('United Kingdom A: deterministic connected city fixtures and independent network witness',()=>{
 for(const tiles of [1,4,8,16]){
  const a=unitedCityFixture(tiles),b=unitedCityFixture(tiles);
  assert.deepEqual(a.bytes,b.bytes);assert.deepEqual(a.counts,b.counts);
  assert.equal(a.counts.buildings,tiles*8);assert.equal(a.counts.components,1);assert.equal(a.counts.servedBuildings,tiles*8);
  assert.equal(a.counts.reachableJunctions,tiles*3);assert.equal(a.counts.roads,tiles*3-1);
  nwValidateRelationships(a.document.project);
  if(tiles>1){
   const disconnected=structuredClone(a.document.project);
   disconnected.world.entities=disconnected.world.entities.filter(e=>e.id!==a.bridges[0]);
   // A disconnected city is valid native geometry, but not this benchmark.
   nwValidateRelationships(disconnected);
   assert.throws(()=>assertUnitedRoadNetwork(disconnected),/not a single connected component/);
  }
 }
});
test('United Kingdom A: connector split preserves network service through apply and replay',()=>{
 const input=unitedCityFixture(4),h=fixture().host;h.open(input.bytes);
 const base=h.view(),r=h.previewRoad({operation:'road-split',targetId:input.bridges[0],distance:52});
 assert.equal(h.view(),base);const after=h.applyMove(r,r.effects.map(e=>e.id)),counts=assertUnitedRoadNetwork(after.document.project);
 assert.equal(counts.roads,input.counts.roads+1);assert.equal(counts.junctions,input.counts.junctions+1);assert.equal(counts.servedBuildings,input.counts.servedBuildings);
 nwValidateRelationships(after.document.project);
 assert.deepEqual(assertUnitedRoadNetwork(h.undo().document.project),input.counts);
 assert.deepEqual(assertUnitedRoadNetwork(h.redo().document.project),counts);
});


test('United Kingdom B: fresh full admission grids preserve canonical archive bytes and independent decode',()=>{
 for(const tiles of [4,16]){
  const a=unitedCityFixture(tiles),b=unitedCityFixture(tiles,{admission:'grid'});
  assert.deepEqual(b.bytes,a.bytes);assert.deepEqual(b.counts,a.counts);
  const m=nwCreateStructureMeter(),n=nwCreateStructureMeter();
  const scan=decodeUnitedAdmission(a.bytes,m),grid=decodeUnitedAdmission(a.bytes,n,'grid');
  assert.deepEqual(grid.document,scan.document);
  assert.deepEqual(assertUnitedRoadNetwork(grid.document.project),a.counts);
  assert.deepEqual([grid.evidence.entityCount,grid.evidence.relationCount,grid.evidence.requiredBindings],[scan.evidence.entityCount,scan.evidence.relationCount,scan.evidence.requiredBindings]);
  if(tiles===16)assert(n.snapshot().spent<m.snapshot().spent,'fresh grid must reduce full admission work');
  // A fresh grid must reject changed invalid geometry, not reuse the proof
  // from a previous successful archive. Both paths see identical diagnostics.
  const invalid=structuredClone(a.document),buildings=invalid.project.world.entities.filter(e=>e.kind==='building');
  buildings[1].geometry=structuredClone(buildings[0].geometry);
  const reject=mode=>{try{encodeUnitedAdmission(invalid,nwCreateStructureMeter(),mode);assert.fail('invalid geometry admitted');}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return d;}};
  const expected=reject('scan');assert.equal(expected.code,'GEOMETRIC_CONFLICT');assert.deepEqual(reject('grid'),expected);
  const badArchive=JSON.stringify(invalid);
  const rejectDecode=mode=>{try{decodeUnitedAdmission(new TextEncoder().encode(badArchive),nwCreateStructureMeter(),mode);assert.fail('invalid archive admitted');}catch(e){const d=nwGetDiagnostic(e);if(!d)throw e;return d;}};
  assert.deepEqual(rejectDecode('grid'),rejectDecode('scan'));
 }
 const low=nwCreateStructureMeter(1);
 assert.throws(()=>encodeUnitedAdmission(unitedCityFixture(1).document,low,'grid'),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
 // Both geometry and relationship scopes must close even on refusal.
 assert.equal(withUnitedAdmissionGrid(low,()=>true),true);
});


test('Royal Gatehouse E: research host independently adopts and saves full connected cities',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const create=()=>{let n=10000;return nwCreatePreviewHost({...opts,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});};
 const h=create();
 for(const tiles of [16,64,128]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),before=h.view(),next=h.open(input.bytes);
  assert.equal(h.view(),next);assert.equal(next.revision,(before?.revision??0)+1);assert(Object.isFrozen(next.document.project.world.entities));
  assert.deepEqual(assertUnitedRoadNetwork(next.document.project),input.counts);
  assert.deepEqual(next.document,decodeUnitedAdmission(input.bytes,nwCreateStructureMeter(),'grid').document);
  assert(next.plan);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);
  assert(h.factStats().adoptionWork<=6000000);
  assert.deepEqual(h.save(),input.bytes);
 }
 // Malformed or invalid imports must preserve the accepted session and history.
 const before=h.view(),history=h.history(),facts=h.factStats();
 const bad=structuredClone(before.document),buildings=bad.project.world.entities.filter(e=>e.kind==='building');
 buildings[1].geometry=structuredClone(buildings[0].geometry);
 assert.throws(()=>h.open(new TextEncoder().encode(JSON.stringify(bad))),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT');
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.deepEqual(h.factStats(),facts);
 assert.throws(()=>h.open(new TextEncoder().encode('{')),e=>!!nwGetDiagnostic(e));
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 assert.throws(()=>nwCreatePreviewHost({researchAdmissionGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Movement Locality A: scoped candidate discovery preserves coordinated movement and independent replay',()=>{
 const input=unitedCityFixture(16),opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const outcomes=[];
 for(const researchMovementBounds of [false,true]){
  let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementBounds,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});h.open(input.bytes);
  const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  const after=h.applyMove(r,r.effects.map(e=>e.id));nwValidateRelationships(after.document.project);
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
  outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,work:h.attemptWork()});
  assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
 }
 const {work:reference,...a}=outcomes[0],{work:research,...b}=outcomes[1];
 assert.deepEqual(b,a);assert.equal(research.review.limit,reference.review.limit);assert.equal(research.apply.limit,reference.apply.limit);
 assert.throws(()=>nwCreatePreviewHost({researchMovementBounds:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementBounds:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Movement Locality C: fresh candidate grids preserve independent coordinated movement',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true};
 for(const tiles of [16,32]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),outcomes=[];
  for(const researchMovementGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
   assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
   outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,work});
  }
  const {work:a,...reference}=outcomes[0],{work:b,...grid}=outcomes[1];
  assert.deepEqual(grid,reference);assert.equal(b.review.limit,a.review.limit);assert.deepEqual(b.apply,a.apply);
  if(tiles===32)assert(b.review.spent<a.review.spent,'Candidate grid must reduce 256-building Review work');
 }
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementBounds:false,researchMovementGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Proof Consolidation A: outer movement proofs use fresh grids with exact independent results',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true,researchMovementGrid:true};
 for(const tiles of [16,32]){
  const input=unitedCityFixture(tiles,{admission:'grid'}),outcomes=[];
  for(const researchMovementProofGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
   assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
   outcomes.push({project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy,attempts:r.attempts,work});
  }
  const {work:a,...reference}=outcomes[0],{work:b,...grid}=outcomes[1];
  assert.deepEqual(grid,reference);assert.equal(b.review.limit,a.review.limit);assert.equal(b.apply.limit,a.apply.limit);
  // Performance is an experimental result, not a correctness assertion.
  console.log('ROYAL_PROOF_GRID_WITNESS '+JSON.stringify({tiles,control:{review:a.review.spent,apply:a.apply.spent},grid:{review:b.review.spent,apply:b.apply.spent}}));
 }
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:false,researchMovementProofGrid:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementProofGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Batched Discovery: bounds inventory, grid inventory and combined proof contender',()=>{
 const opts={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchMovementBounds:true,researchMovementGrid:true};
 const input=unitedCityFixture(32,{admission:'grid'});let control=null,controlWork=null;
 for(const [researchMovementDiscovery,researchMovementProofGrid] of [[null,false],['bounds',false],['grid',false],['grid',true]]){
  let n=10000;const h=nwCreatePreviewHost({...opts,researchMovementDiscovery,researchMovementProofGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  h.open(input.bytes);const base=h.view(),history=h.history(),r=h.previewCoordinated(input.requests.move);
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),input.counts);
  assert.deepEqual(h.undo().document.project,base.document.project);assert.deepEqual(h.redo().document.project,after.document.project);
  const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy};
  if(!control){control=result;controlWork=work;}else{
   assert.deepEqual(result,control);assert.equal(work.review.limit,controlWork.review.limit);assert.equal(work.apply.limit,controlWork.apply.limit);
   if(!researchMovementProofGrid)assert.deepEqual(work.apply,controlWork.apply);
  }
  console.log('ROYAL_DISCOVERY_WITNESS '+JSON.stringify({researchMovementDiscovery,researchMovementProofGrid,review:work.review.spent,apply:work.apply.spent}));
 }
 for(const mode of ['bounds','grid']){
  assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementGrid:false,researchMovementDiscovery:mode}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.throws(()=>nwCreatePreviewHost({...opts,researchMovementDiscovery:mode,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 }
});


test('Royal Grid Seal Battalion: move, copy and road split independently preserve full proof and replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const [op,options] of [['move',{researchMovementBounds:true,researchMovementGrid:true,researchMovementDiscovery:'grid',researchMovementProofGrid:true}],['copy',{researchConnectedLocality:true,researchAccessRadius:100}],['split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}]]){
  let control=null;
  for(const researchGridSeal of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...common,...options,researchGridSeal,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),q=input.requests[op];
   const r=op==='move'?h.previewCoordinated(q):op==='copy'?h.previewReplication(q):h.previewRoad(q);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   const network=assertUnitedRoadNetwork(after.document.project);
   assert.equal(network.servedBuildings,input.counts.buildings+(op==='copy'?1:0));
   // Undo restores all original records but must retain consumed IDs.
   const restored={...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}};
   assert.deepEqual(h.undo().document.project,restored);assert.deepEqual(h.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,strategy:r.strategy};
   if(!control)control=result;else{assert.deepEqual(result,control);assert.equal(work.sealReview,true);assert.equal(work.sealApply,true);}
   console.log('ROYAL_GRID_SEAL_WITNESS '+JSON.stringify({op,researchGridSeal,review:work.review.spent,apply:work.apply.spent,sealReview:work.sealReview,sealApply:work.sealApply}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSeal:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Reclamation: fresh history grids preserve exact allocation-monotone replay of sealed copy and splits',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const [op,options] of [['copy',{researchConnectedLocality:true,researchAccessRadius:100}],['split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}],['connector-split',{researchRelationshipGrid:true,researchHighwayProofGrid:true}]]){
  let control=null;
  for(const researchHistoryGrid of [false,true]){
   let n=10000;const h=nwCreatePreviewHost({...common,...options,researchHistoryGrid,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   h.open(input.bytes);const base=h.view(),history=h.history(),q=op==='connector-split'?{operation:'road-split',targetId:input.bridges[0],distance:52}:input.requests[op];
   const r=op==='copy'?h.previewReplication(q):h.previewRoad(q);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
   const after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   const expectedUndo={...base.document.project,world:{...base.document.project.world,allocation:after.document.project.world.allocation}};
   const undone=h.undo(),undo=h.historyWork();
   assert.deepEqual(undone.document.project,expectedUndo);
   assert.equal(h.history().undo,0);assert.equal(h.history().redo,1);
   nwValidateRelationships(undone.document.project,nwCreateStructureMeter());
   const redone=h.redo(),redo=h.historyWork();
   assert.deepEqual(redone.document.project,after.document.project);
   assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
   nwValidateRelationships(redone.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(after.document.project));
   const result={project:after.document.project,effects:r.effects,connectivity:r.connectivity,work,undoProject:undone.document.project,redoProject:redone.document.project};
   if(!control)control=result;else assert.deepEqual(result,control);
   assert.equal(undo.limit,4000000);assert.equal(redo.limit,4000000);
   console.log('ROYAL_RECLAMATION_WITNESS '+JSON.stringify({op,researchHistoryGrid,undo:undo.spent,redo:redo.spent}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchHistoryGrid:true,researchAdmissionGrid:false}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...common,researchHistoryGrid:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Vanguard: staged terminal preflight rejects only invalid direct candidates, preserves sealed movement',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const researchMovementDiscovery of ['bounds','grid']){
  for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
   let control=null;
   for(const researchMovementPreflight of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchMovementDiscovery,researchMovementPreflight,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view(),history=host.history();
    const review=host.previewCoordinated(q);
    assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
    const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
    nwValidateRelationships(after.document.project,nwCreateStructureMeter());
    assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
    assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
    const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
    if(!control)control=result;else assert.deepEqual(result,control);
    console.log('ROYAL_VANGUARD_WITNESS '+JSON.stringify({researchMovementDiscovery,researchMovementPreflight,dx:q.dx,dy:q.dy,strategy:review.strategy,review:work.review.spent,apply:work.apply.spent}));
   }
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchMovementDiscovery:'grid',researchMovementPreflight:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


test('Royal Cartography III: 8m and 32m grids preserve sealed movement, independent scan and replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid'};
 const input=unitedCityFixture(16,{admission:'grid'});
 let control=null;
 for(const researchGridSize of [null,8,32]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchGridSize,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  host.open(input.bytes);const base=host.view(),history=host.history();
  const review=host.previewCoordinated(input.requests.move);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
  const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
  assert.deepEqual(host.undo().document.project,base.document.project);const undo=host.historyWork();
  assert.deepEqual(host.redo().document.project,after.document.project);const redo=host.historyWork();
  const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy};
  if(!control)control=result;else assert.deepEqual(result,control);
  assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert.equal(undo.limit,4000000);assert.equal(redo.limit,4000000);
  console.log('ROYAL_CELL_WITNESS '+JSON.stringify({researchGridSize,review:work.review.spent,apply:work.apply.spent,undo:undo.spent,redo:redo.spent}));
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSize:8,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({...common,researchGridSize:64}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


// First real host wiring: use local law only during candidate construction.
test('Royal Integration I: prepared jurisdiction on the coordinator candidate lease, exact independent host proof',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid'};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdiction of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdiction,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();let setup=null,stats=null;
   if(researchJurisdiction){const start=performance.now();setup={...host.prepareJurisdiction(),ms:performance.now()-start};assert.equal(host.view(),base);assert.deepEqual(host.history(),history);}
   const start=performance.now(),review=host.previewCoordinated(q),reviewMs=performance.now()-start;
   if(researchJurisdiction){stats=host.jurisdictionStats();assert(stats.calls>0);assert(stats.completed>0);}
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   const at=performance.now(),after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-at,work=host.attemptWork();
   if(researchJurisdiction)assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   console.log('ROYAL_INTEGRATION_WITNESS '+JSON.stringify({researchJurisdiction,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({...common,researchJurisdiction:true,qualifiedOnly:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


// Distinct immutable inventories; independently execute the existing delta
// verifiers, never consume a candidate validation result as proof.
test('Royal Integration II: independently scoped coordinator and Review jurisdiction proofs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdictionProof of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert(stats.completed>0);
   if(researchJurisdictionProof){
    // Direct translation's coordinator delta verifier checks exact changes,
    // not relationship law. The canonical gate still executes that law in
    // the separate outer Review scope. Access repair verifies both.
    if(review.strategy==='direct')assert.deepEqual(stats.coordinatorProof,{calls:0,completed:0,refused:0,fallbacks:0});
    else{assert.equal(review.strategy,'access');assert(stats.coordinatorProof.completed>0);}
    assert(stats.reviewProof.completed>0);
   }
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,apply:work.apply};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
   console.log('ROYAL_INTEGRATION_PROOF_WITNESS '+JSON.stringify({researchJurisdictionProof,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionProof:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});


// Scribe is a writer optimization, never a relationship-law bypass.
test('Royal Integration III: exact canonical fragments in Review and independent Apply',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let reference=null;
  for(const researchJurisdictionScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionScribe,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert(stats.reviewProof.completed>0);
   if(researchJurisdictionScribe){assert.equal(stats.scribe.calls,1);assert(stats.scribe.reused>0);}
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   if(researchJurisdictionScribe){assert.equal(work.apply.scribe.calls,2);assert(work.apply.scribe.reused>stats.scribe.reused);}
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes:host.save()};
   if(!reference)reference=result;else assert.deepEqual(result,reference);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
   console.log('ROYAL_INTEGRATION_SCRIBE_WITNESS '+JSON.stringify({researchJurisdictionScribe,dx:q.dx,dy:q.dy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs,scribeApply:work.apply.scribe}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration III: canonical Apply faults preserve accepted state with and without fragment reuse',async()=>{
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 for(const researchJurisdictionLifecycle of [false,true])for(const researchJurisdictionScribe of [false,true]){
  let n=10000,armed=false,fault=null,hits=0;
  const injected=new Error('Scribe Apply fault');
  const host=create({...common,researchJurisdictionScribe,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){
   if(!armed||stage!=='apply-canonical')return;
   hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  host.open(input.bytes);host.prepareJurisdiction();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  for(fault of ['budget','exception']){
   const review=host.previewCoordinated(input.requests.move);armed=true;
   assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
   armed=false;
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
   assert.equal(host.attemptWork().apply.success,false);
   assert.equal(host.isReviewCurrent(review),false);
   assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
  }
  assert.equal(hits,2);
  const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  assert.equal(host.attemptWork().apply.success,true);
  if(researchJurisdictionScribe)assert(host.attemptWork().apply.scribe.reused>0);
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  assert.deepEqual(host.undo().document.project,base.document.project);
  assert.deepEqual(host.redo().document.project,after.document.project);
 }
});


// Lifecycle reuses only the read-only accepted baseline. Every candidate
// and verifier still runs; counters and charged edit work must be identical.
test('Royal Integration IV: one baseline inventory retains independent phases and exact lifecycle',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchJurisdictionLifecycle of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionScribe:true,researchJurisdictionProof:true,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view(),history=host.history();
   let start=performance.now();const setup={...host.prepareJurisdiction(),ms:performance.now()-start};
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   assert.equal(host.jurisdictionStats().baselineInventories,researchJurisdictionLifecycle?1:3);
   // Cancel and repeated preparation must never inherit candidate outcomes.
   const cancelled=host.previewCoordinated(q);host.cancelMove();
   assert.equal(host.isReviewCurrent(cancelled),false);
   const again=host.prepareJurisdiction();assert.equal(again.spent,setup.spent);
   assert.equal(host.jurisdictionStats().completed,0);
   start=performance.now();const review=host.previewCoordinated(q),reviewMs=performance.now()-start,stats=host.jurisdictionStats();
   assert(stats.completed>0);assert(stats.reviewProof.completed>0);
   if(review.strategy==='access')assert(stats.coordinatorProof.completed>0);
   else{assert.equal(review.strategy,'direct');assert.equal(stats.coordinatorProof.calls,0);}
   assert(stats.scribe.reused>0);
   assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   assert.equal(host.jurisdictionStats(),null);
   nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   const bytes=host.save();assert.deepEqual(host.undo().document.project,base.document.project);assert.equal(host.jurisdictionStats(),null);
   assert.deepEqual(host.redo().document.project,after.document.project);assert.equal(host.jurisdictionStats(),null);
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes,work,stats:{...stats,setup:null,baselineInventories:null}};
   if(!control)control={result,setup};else{assert.deepEqual(result,control.result);assert(setup.spent<control.setup.spent);}
   // Rebuild on a new accepted revision, then opening a city must invalidate it.
   host.prepareJurisdiction();assert(host.jurisdictionStats());host.open(input.bytes);assert.equal(host.jurisdictionStats(),null);
   console.log('ROYAL_INTEGRATION_LIFECYCLE_WITNESS '+JSON.stringify({researchJurisdictionLifecycle,buildings:input.counts.buildings,strategy:review.strategy,setup,stats,review:work.review.spent,reviewMs,apply:work.apply.spent,applyMs}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchJurisdictionLifecycle:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionLifecycle:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration IV: 1024-building baseline setup fits the original cap without editing',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 for(const researchJurisdictionLifecycle of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);const base=host.view(),history=host.history(),start=performance.now();
  if(researchJurisdictionLifecycle){
   const setup=host.prepareJurisdiction();assert(setup.spent<6000000);assert.equal(host.jurisdictionStats().baselineInventories,1);
   console.log('ROYAL_INTEGRATION_LIFECYCLE_CAPACITY '+JSON.stringify({buildings:input.counts.buildings,setup,ms:performance.now()-start}));
  }else{
   assert.throws(()=>host.prepareJurisdiction(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
   assert.equal(host.jurisdictionStats(),null);
  }
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 }
});


import {nwCreateRoyalLedger} from '../src/native/world-ledger.js';
// This is a movement-capacity witness, not a full-interaction claim.
// Observe the original replay refusal and require atomic accepted state.
test('Royal Integration V: 1024-building Review and Apply succeed; replay exhaustion remains atomic',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
  const phases={};
  const measure=(stage,run)=>{
   const ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();
   try{return ledger.observe(run);}
   finally{
    const report=ledger.stats();assert.equal(report.dropped,0);
    phases[stage]={ms:performance.now()-start,...report};
   }
  };
  measure('open',()=>host.open(input.bytes));
  const base=host.view(),history=host.history(),network=assertUnitedRoadNetwork(base.document.project);
  const setup=measure('setup',()=>host.prepareJurisdiction());
  const review=measure('review',()=>host.previewCoordinated(q)),stats=host.jurisdictionStats();
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
  assert.equal(review.strategy,q.dy===0?'access':'direct');
  assert(stats.completed>0);assert(stats.reviewProof.completed>0);
  if(review.strategy==='access')assert(stats.coordinatorProof.completed>0);
  const after=measure('apply',()=>host.applyMove(review,review.effects.map(e=>e.id))),work=host.attemptWork();
  assert.equal(work.review.success,true);assert.equal(work.review.limit,2000000);
  assert.equal(work.apply.success,true);assert.equal(work.apply.limit,4000000);
  assert(work.apply.scribe.reused>0);assert.equal(host.jurisdictionStats(),null);
  // Full fresh grid/canonical law is independent of the retained district,
  // Scribe fragments and the host's candidate/proof contexts.
  const bytes=canonical(after.document.project);
  const reopened=decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid');
  assert.deepEqual(canonical(reopened.document.project),bytes);
  assert.deepEqual(assertUnitedRoadNetwork(after.document.project),network);
  const beforeTarget=base.document.project.world.entities.find(e=>e.id===q.targetId),afterTarget=after.document.project.world.entities.find(e=>e.id===q.targetId);
  assert.deepEqual(afterTarget.geometry.transform,{...beforeTarget.geometry.transform,x:beforeTarget.geometry.transform.x+q.dx,y:beforeTarget.geometry.transform.y+q.dy});
  assert.deepEqual(after.document.project.world.allocation,base.document.project.world.allocation);
  const effects=new Set(review.effects.map(e=>e.id));
  for(const kind of ['entities','relations']){
   const rows=new Map(after.document.project.world[kind].map(e=>[e.id,e]));
   assert.equal(rows.size,base.document.project.world[kind].length);
   for(const e of base.document.project.world[kind])if(!effects.has(e.id))assert.deepEqual(rows.get(e.id),e);
  }
  const acceptedHistory=host.history();assert.equal(acceptedHistory.undo,1);assert.equal(acceptedHistory.redo,0);
  measure('undo',()=>assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'));
  const undo=host.historyWork();assert.equal(undo.success,false);assert.equal(undo.limit,4000000);assert(undo.spent<=undo.limit);
  assert(undo.scopes.some(s=>s.kind==='stored-expected'&&s.success));
  assert(undo.scopes.some(s=>s.kind==='stored-target'&&!s.success));
  assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);
  assert.deepEqual(canonical(host.view().document.project),bytes);
  assert.throws(()=>host.redo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);
  console.log('ROYAL_INTEGRATION_1024_MOVEMENT '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,setup,stats,work,undo,phases,atomicReplayRefusal:true,redo:'unavailable-after-refused-undo'}));
 }
});


// Writer data survives with a history entry, never a validation receipt.
test('Royal Integration VI: history fragments preserve exact replay and account for retained bytes',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchHistoryScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const stats=host.jurisdictionStats();
   const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork(),history=host.history();
   let start=performance.now();const undone=host.undo(),undoMs=performance.now()-start,undo=host.historyWork();
   assert.deepEqual(undone.document.project,base.document.project);nwValidateRelationships(undone.document.project,nwCreateStructureMeter());
   start=performance.now();const redone=host.redo(),redoMs=performance.now()-start,redo=host.historyWork();
   assert.deepEqual(redone.document.project,after.document.project);nwValidateRelationships(redone.document.project,nwCreateStructureMeter());
   assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(base.document.project));
   for(const row of [undo,redo]){
    assert.equal(row.success,true);assert.equal(row.limit,4000000);
    for(const kind of ['stored-expected','stored-target','live-base-law','target-law'])assert(row.scopes.some(s=>s.kind===kind&&s.success));
    if(researchHistoryScribe){assert.equal(row.scribe.calls,2);assert(row.scribe.reused>0);}
   }
   const result={project:redone.document.project,bytes:host.save(),effects:review.effects,connectivity:review.connectivity,work};
   if(!control)control={result,history,undo,redo};else{
    assert.deepEqual(result,control.result);
    assert(undo.spent<control.undo.spent);assert(redo.spent<control.redo.spent);
    assert.equal(history.bytes,control.history.bytes+stats.scribe.retainedBytes);
    assert.equal(history.byteLimit,control.history.byteLimit);assert.equal(history.limit,control.history.limit);
   }
   console.log('ROYAL_HISTORY_SCRIBE_WITNESS '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,researchHistoryScribe,history,retainedBytes:stats.scribe.retainedBytes,undo,undoMs,redo,redoMs}));
  }
 }
 // No prepared writer is available for this edit: retain the full writer.
 let n=10000;const fallback=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true,entropy:()=>String(++n).padStart(32,'0')});
 fallback.open(input.bytes);const base=fallback.view(),review=fallback.previewCoordinated(input.requests.move),after=fallback.applyMove(review,review.effects.map(e=>e.id));
 assert.deepEqual(fallback.undo().document.project,base.document.project);assert.equal(fallback.historyWork().scribe,undefined);
 assert.deepEqual(fallback.redo().document.project,after.document.project);
 assert.throws(()=>nwCreatePreviewHost({researchHistoryScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration VI: cached history canonical failures remain atomic and recoverable',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 for(const researchHistoryProofReuse of [false,true])for(const direction of ['undo','redo'])for(const fault of ['budget','exception']){
  let n=10000,armed=false,hits=0;const injected=new Error('History Scribe fault');
  const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){
   if(!armed||stage!=='history-canonical')return;
   if(++hits!==2)return;
   if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  host.open(input.bytes);const original=host.view();host.prepareJurisdiction();
  const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  if(direction==='redo')host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);
  armed=true;
  assert.throws(()=>host[direction](),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
  armed=false;assert.equal(hits,2);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  assert.equal(host.historyWork().success,false);assert.equal(host.historyWork().scribe.calls,1);
  const result=host[direction]();assert.equal(host.historyWork().success,true);assert.equal(host.historyWork().scribe.calls,2);
  assert.deepEqual(result.document.project,(direction==='undo'?original:after).document.project);
 }
});

test('Royal Integration VI: 1024 history clears serialization and fails atomically at remaining full target law',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(128,{admission:'grid'});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
  let control=null;
  for(const researchHistoryScribe of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe,entropy:()=>String(++n).padStart(32,'0')});
   host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),history=host.history(),work=host.attemptWork();
   const bytes=canonical(after.document.project),ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();
   ledger.observe(()=>assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED'));
   const undoMs=performance.now()-start,undo=host.historyWork();
   assert.equal(ledger.stats().dropped,0);assert.equal(undo.success,false);assert.equal(undo.limit,4000000);
   assert.equal(host.view(),after);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),bytes);
   const expected=undo.scopes.find(s=>s.kind==='stored-expected');assert(expected.success);
   if(!control)control={expected,work,bytes};else{
    assert.deepEqual(work,control.work);assert.deepEqual(bytes,control.bytes);
    assert(expected.work<control.expected.work);
    for(const kind of ['stored-target','live-base-law'])assert(undo.scopes.some(s=>s.kind===kind&&s.success));
    assert(undo.scopes.some(s=>s.kind==='target-law'&&!s.success));
    assert.equal(undo.scribe.calls,2);assert(undo.scribe.reused>0);
   }
   console.log('ROYAL_HISTORY_SCRIBE_CAPACITY '+JSON.stringify({strategy:review.strategy,researchHistoryScribe,history,undo,undoMs,ledger:ledger.stats()}));
  }
 }
});


test('Royal Integration VI: mixed cached movement and uncached allocation history retain consumed IDs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,entropy:()=>String(++n).padStart(32,'0')});
 host.open(input.bytes);const original=host.view();host.prepareJurisdiction();
 const move=host.previewCoordinated(input.requests.move),moved=host.applyMove(move,move.effects.map(e=>e.id));
 const road=host.previewRoad({operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6}),drawn=host.applyMove(road,road.effects.map(e=>e.id));
 const allocation=drawn.document.project.world.allocation;
 const withAllocation=project=>({...project,world:{...project.world,allocation}});
 assert.deepEqual(host.undo().document.project,withAllocation(moved.document.project));assert.equal(host.historyWork().scribe,undefined);
 assert.deepEqual(host.undo().document.project,withAllocation(original.document.project));assert(host.historyWork().scribe.reused>0);
 assert.deepEqual(host.redo().document.project,withAllocation(moved.document.project));assert(host.historyWork().scribe.reused>0);
 assert.deepEqual(host.redo().document.project,drawn.document.project);assert.equal(host.historyWork().scribe,undefined);
 assert.equal(host.history().undo,2);assert.equal(host.history().redo,0);
 nwValidateRelationships(host.view().document.project,nwCreateStructureMeter());
});


// Only fresh full snapshot law from this very replay may be reused after
// structural validation and exact whole-project comparison; never a hash.
test('Royal Integration VII: exact same-replay proof reuse enables 1024 movement Undo and Redo',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 for(const tiles of [16,128]){
  const input=unitedCityFixture(tiles,{admission:'grid'});
  for(const q of [input.requests.move,{...input.requests.move,dx:0,dy:1}]){
   let control=null;
   for(const researchHistoryProofReuse of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const review=host.previewCoordinated(q),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork(),history=host.history();
    const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,work,history,bytes:host.save()};
    if(!control)control={result};else assert.deepEqual(result,control.result);
    if(tiles===128&&!researchHistoryProofReuse){
     assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
     assert.equal(host.view(),after);assert.deepEqual(host.history(),history);continue;
    }
    let start=performance.now();const undone=host.undo(),undoMs=performance.now()-start,undo=host.historyWork();
    assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),canonical(base.document.project));
    assert.equal(host.history().undo,0);assert.equal(host.history().redo,1);
    start=performance.now();const redone=host.redo(),redoMs=performance.now()-start,redo=host.historyWork();
    assert.deepEqual(redone.document.project,after.document.project);assert.deepEqual(canonical(redone.document.project),canonical(after.document.project));
    assert.deepEqual(assertUnitedRoadNetwork(redone.document.project),assertUnitedRoadNetwork(base.document.project));
    assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
    for(const row of [undo,redo]){
     assert.equal(row.success,true);assert.equal(row.limit,4000000);assert(row.spent<row.limit);
     if(researchHistoryProofReuse){
      assert.deepEqual(row.proofReuse,{fresh:2,reused:2,fallbacks:0});
      for(const kind of ['stored-expected','stored-target'])assert(row.scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
     }
    }
    if(!researchHistoryProofReuse){control.undo=undo;control.redo=redo;}
    else{
     if(tiles===16){assert(undo.spent<control.undo.spent);assert(redo.spent<control.redo.spent);}
     // A second complete cycle must freshly validate both snapshots again.
     assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
     for(const kind of ['stored-expected','stored-target'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
     assert.deepEqual(host.redo().document.project,after.document.project);assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
     for(const kind of ['stored-expected','stored-target'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
    }
    console.log('ROYAL_REPLAY_PROOF_WITNESS '+JSON.stringify({buildings:input.counts.buildings,strategy:review.strategy,researchHistoryProofReuse,undo,undoMs,redo,redoMs}));
   }
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchHistoryProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchHistoryScribe:true,researchHistoryProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration VII: changed allocation retains full replay law and consumed IDs',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0')});
 host.open(input.bytes);const original=host.view();host.prepareJurisdiction();const move=host.previewCoordinated(input.requests.move),moved=host.applyMove(move,move.effects.map(e=>e.id));
 const road=host.previewRoad({operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6}),drawn=host.applyMove(road,road.effects.map(e=>e.id)),allocation=drawn.document.project.world.allocation;
 const withAllocation=project=>({...project,world:{...project.world,allocation}});
 assert.deepEqual(host.undo().document.project,withAllocation(moved.document.project));
 assert.deepEqual(host.undo().document.project,withAllocation(original.document.project));
 assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:0,fallbacks:2});
 for(const kind of ['live-base-law','target-law'])assert(host.historyWork().scopes.some(s=>s.kind===kind&&s.success&&s.index.calls>0));
 assert.deepEqual(host.redo().document.project,withAllocation(moved.document.project));assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:0,fallbacks:2});
 assert.deepEqual(host.redo().document.project,drawn.document.project);nwValidateRelationships(host.view().document.project,nwCreateStructureMeter());
});

test('Royal Integration VII: altered replay inputs fail exact reuse and preserve accepted state',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});
 for(const direction of ['undo','redo'])for(const stage of ['live-base-law','target-law'])for(const fault of ['geometry','budget','exception']){
  let n=10000,armed=false,hits=0;const injected=new Error('Replay proof fault');
  const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project,m){
   if(!armed||kind!==stage)return project;
   hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);if(fault==='exception')throw injected;
   // Structurally valid changed geometry: exact equality must fail and
   // full relationship law must catch the disconnected entrance.
   return {...project,world:{...project.world,entities:project.world.entities.map(e=>e.id===input.requests.move.targetId?{...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:e.geometry.transform.x+1000}}}:e)}};
  }});
  host.open(input.bytes);const original=host.view();host.prepareJurisdiction();const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));
  if(direction==='redo')host.undo();
  const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);armed=true;
  assert.throws(()=>host[direction](),e=>nwGetDiagnostic(e)?.code===(fault==='budget'?'RESOURCE_EXHAUSTED':'INTERNAL_VERIFICATION_DEFECT'));
  armed=false;assert.equal(hits,1);assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  const failed=host.historyWork();assert.equal(failed.success,false);assert.equal(failed.proofReuse.fresh,2);
  if(fault==='geometry')assert.equal(failed.proofReuse.fallbacks,1);
  const result=host[direction]();assert.deepEqual(result.document.project,(direction==='undo'?original:after).document.project);
  assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
 }
});


// Record actual supported edits and known refusals. Green qualification
// certifies these outcomes, not universal 1024-building interaction.
test('Royal Integration VIII: diversified 1024 matrix distinguishes roundtrips, search and structural limits',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 const rows=[],options={...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true};
 const fixtures=new Map();
 for(const columns of [1,4,16]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});fixtures.set(columns,input);
  const reference=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),offset={x:127%columns*200,y:Math.floor(127/columns)*64};
  const target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===reference.geometry.transform.x+offset.x&&e.geometry.transform.y===reference.geometry.transform.y+offset.y);
  assert(target);assert.deepEqual(target.geometry.polygons,reference.geometry.polygons);assert.deepEqual(target.payload,reference.payload);
  for(const operation of ['direct','access']){
   let n=10000;const host=nwCreatePreviewHost({...options,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   const times={},measure=(stage,run)=>{const start=performance.now();try{return run();}finally{times[stage]=performance.now()-start;}};
   measure('open',()=>host.open(input.bytes));const base=host.view(),history=host.history(),baseBytes=canonical(base.document.project);
   measure('setup',()=>host.prepareJurisdiction());let stage='review',diagnostic=null,review,after,undo,redo;
   const ledger=nwCreateRoyalLedger({detail:true});
   try{
    review=measure('review',()=>ledger.observe(()=>host.previewCoordinated({...input.requests.move,targetId:target.id,dx:operation==='direct'?0:1,dy:operation==='direct'?1:0})));
    assert.equal(review.strategy,operation);stage='apply';after=measure('apply',()=>host.applyMove(review,review.effects.map(e=>e.id)));
    const project=after.document.project,bytes=canonical(project),moved=project.world.entities.find(e=>e.id===target.id);
    assert.deepEqual(moved.geometry.transform,{...target.geometry.transform,x:target.geometry.transform.x+(operation==='access'?1:0),y:target.geometry.transform.y+(operation==='direct'?1:0)});
    const effects=new Set(review.effects.map(e=>e.id));assert(effects.has(target.id));
    for(const kind of ['entities','relations']){
     const records=new Map(project.world[kind].map(e=>[e.id,e]));assert.equal(records.size,base.document.project.world[kind].length);
     for(const e of base.document.project.world[kind])if(!effects.has(e.id))assert.deepEqual(records.get(e.id),e);
    }
    assert.deepEqual(project.world.allocation,base.document.project.world.allocation);
    assert.deepEqual(assertUnitedRoadNetwork(project),assertUnitedRoadNetwork(base.document.project));
    assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
    stage='undo';const undone=measure('undo',()=>host.undo());undo=host.historyWork();
    assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),baseBytes);
    stage='redo';const redone=measure('redo',()=>host.redo());redo=host.historyWork();
    assert.deepEqual(redone.document.project,project);assert.deepEqual(canonical(redone.document.project),bytes);
    for(const r of [undo,redo]){assert.equal(r.success,true);assert.equal(r.limit,4000000);assert.deepEqual(r.proofReuse,{fresh:2,reused:2,fallbacks:0});}
   }catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;}
   assert.equal(ledger.stats().dropped,0);
   if(columns===1){
    assert(diagnostic);assert.equal(stage,'review');assert.equal(diagnostic.code,'RESOURCE_EXHAUSTED');assert(diagnostic.message.includes('search work exhausted'));assert.equal(diagnostic.work.budget,1400000);
    assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
   }else assert.equal(diagnostic,null,JSON.stringify(diagnostic));
   const row={columns,operation,target:'last-tile',buildings:input.counts.buildings,outcome:diagnostic?'search-refusal':'complete-roundtrip',times,diagnostic,work:host.attemptWork(),undo,redo,reviewLedger:ledger.stats()};rows.push(row);
   console.log('ROYAL_DIVERSIFIED_1024_CASE '+JSON.stringify(row));
  }
 }
 const input=fixtures.get(4);assert.equal(input.counts.entities,4095);
 for(const operation of ['copy','road-split','connector-split']){
  let n=10000;const host=nwCreatePreviewHost({...options,researchConnectedLocality:true,researchAccessRadius:100,researchRelationshipGrid:true,researchHighwayProofGrid:true,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);const base=host.view(),history=host.history(),bytes=canonical(base.document.project),start=performance.now();let diagnostic=null;
  try{if(operation==='copy')host.previewReplication(input.requests.copy);else host.previewRoad(operation==='road-split'?input.requests.split:{operation:'road-split',targetId:input.bridges[0],distance:52});}catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;}
  const reviewMs=performance.now()-start;assert(diagnostic);
  // Ratification explicitly moves the entity gate to4608. This historical
  // raw-host configuration now reaches its unchanged computational limit.
  assert.equal(diagnostic.code,'RESOURCE_EXHAUSTED');assert(diagnostic.message.includes('work exhausted'));assert.equal(diagnostic.work.budget,2000000);
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),bytes);
  const row={columns:4,operation,buildings:input.counts.buildings,entities:input.counts.entities,entityLimit:4608,additionalEntitiesRequired:2,outcome:'review-work-refusal',reviewMs,diagnostic,work:host.attemptWork()};rows.push(row);
  console.log('ROYAL_DIVERSIFIED_1024_CASE '+JSON.stringify(row));
 }
 const summary={planned:9,completed:rows.filter(r=>r.outcome==='complete-roundtrip').length,searchRefusals:rows.filter(r=>r.outcome==='search-refusal').length,reviewWorkRefusals:rows.filter(r=>r.outcome==='review-work-refusal').length};
 assert.deepEqual(summary,{planned:9,completed:4,searchRefusals:2,reviewWorkRefusals:3});
 console.log('ROYAL_DIVERSIFIED_1024_SUMMARY '+JSON.stringify(summary));
});

test('Royal Integration VIII: 1024 consent, stale-review and replay-budget guards preserve exact state',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(128,{admission:'grid'});let n=10000,armed=false,hits=0;
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){if(armed&&stage==='history-canonical'){hits++;m.spend(m.snapshot().remaining+1);}}});
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
 host.open(input.bytes);const base=host.view(),history=host.history(),baseBytes=canonical(base.document.project);host.prepareJurisdiction();
 const rows=[];let start=performance.now();
 const denied=host.previewCoordinated(input.requests.move);assert.throws(()=>host.applyMove(denied,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
 rows.push({guard:'exact-consent',passed:true,ms:performance.now()-start});
 start=performance.now();const stale=host.previewCoordinated(input.requests.move);host.cancelMove();
 assert.throws(()=>host.applyMove(stale,stale.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(canonical(host.view().document.project),baseBytes);
 rows.push({guard:'stale-review',passed:true,ms:performance.now()-start});
 const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id)),acceptedHistory=host.history(),bytes=canonical(after.document.project);start=performance.now();armed=true;
 assert.throws(()=>host.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');armed=false;assert.equal(hits,1);
 assert.equal(host.historyWork().success,false);assert.equal(host.historyWork().proofReuse.fresh,0);
 assert.equal(host.view(),after);assert.deepEqual(host.history(),acceptedHistory);assert.deepEqual(canonical(host.view().document.project),bytes);
 assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
 assert.deepEqual(host.historyWork().proofReuse,{fresh:2,reused:2,fallbacks:0});
 rows.push({guard:'injected-replay-budget',passed:true,recovered:true,ms:performance.now()-start});
 assert.equal(rows.length,3);console.log('ROYAL_DIVERSIFIED_1024_GUARDS '+JSON.stringify({planned:3,passed:rows.length,rows}));
});


// Compare the complete ranked agenda to the unchanged eager generator.
// Detached oracles use the existing 6M structural meter; host search stays1.4M.
test('Royal Integration IX: proximity batches retain exact eager order, direct-score bounds and scope recovery',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const access=await import('../src/native/world-access.js'),law=await import('../src/native/world-relationships.js'),coord=await import('../src/native/world-coordinator.js');
 for(const [tiles,columns] of [[2,1],[2,2],[128,1]]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'});let n=10000;
  const host=nwCreatePreviewHost({...common,entropy:()=>String(++n).padStart(32,'0')});host.open(input.bytes);const base=host.view().document.project;
  const ref=base.world.entities.find(e=>e.id===input.requests.move.targetId),tile=tiles-1,target=base.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+tile%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(tile/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0]]){
   const q={targetId:target.id,dx,dy,allowClearance:false},intent=access.nwNormalizeAccess(q),em=nwCreateStructureMeter();
   const eager=law.nwWithResearchRouteBounds(em,()=>access.nwAccessPlans(base,intent,em,false,'grid'));
   const lm=nwCreateStructureMeter(),agenda=access.nwResearchAccessPlanBatches(base,intent,lm,'grid'),plans=[];let batch;
   while((batch=law.nwWithResearchRouteBounds(lm,()=>agenda.next()))!==null){assert(batch.length>0);plans.push(...batch);assert(plans.length<=8);}
   assert.deepEqual(plans,eager);assert.equal(agenda.next(),null);
   if(dx===0){
    const cm=nwCreateStructureMeter(),direct=withUnitedAdmissionGrid(cm,()=>coord.nwBuildCoordinated(base,coord.nwNormalizeCoordinated(q),{strategy:'direct'},cm));
    const bm=nwCreateStructureMeter(),bounded=access.nwResearchAccessPlanBatches(base,intent,bm,'grid',direct.project),boundedPlans=[];
    while((batch=law.nwWithResearchRouteBounds(bm,()=>bounded.next()))!==null)boundedPlans.push(...batch);
    assert.deepEqual(access.nwAccessBetterThanDirect(base,intent,direct.project,boundedPlans,bm),access.nwAccessBetterThanDirect(base,intent,direct.project,eager,nwCreateStructureMeter()));
   }
   console.log('ROYAL_RANKED_AGENDA_ORDER '+JSON.stringify({buildings:input.counts.buildings,columns,dx,dy,plans:eager.length,eagerWork:em.snapshot().spent,batchedWork:lm.snapshot().spent,exactOrder:true}));
  }
 }
 const input=unitedCityFixture(2,{admission:'grid'}),root=nwCreateStructureMeter();let armed=false,n=10000;
 const host=nwCreatePreviewHost({...common,entropy:()=>String(++n).padStart(32,'0')});host.open(input.bytes);const base=host.view().document.project,injected=new Error('agenda scope failure');
 const meter=Object.freeze({spend(n=1){if(armed){armed=false;throw injected;}root.spend(n);},snapshot:()=>root.snapshot()});
 const agenda=access.nwResearchAccessPlanBatches(base,access.nwNormalizeAccess(input.requests.move),meter,'grid');armed=true;
 assert.throws(()=>law.nwWithResearchRouteBounds(meter,()=>agenda.next()),e=>e===injected);
 assert(law.nwWithResearchRouteBounds(meter,()=>agenda.next()).length>0);
});

test('Royal Integration IX: ranked agenda preserves paired 128 outcomes, effects and independent Apply',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(16,{admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),last=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+600&&e.geometry.transform.y===ref.geometry.transform.y+192);assert(last);
 for(const targetId of [ref.id,last.id])for(const [dx,dy] of [[1,0],[0,1]]){
  let control=null;
  for(const researchMovementAgenda of [false,true]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
   host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const start=performance.now(),review=host.previewCoordinated({targetId,dx,dy,allowClearance:false}),reviewMs=performance.now()-start;
   const after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork();
   assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);nwValidateRelationships(after.document.project,nwCreateStructureMeter());
   const result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,bytes:host.save(),apply:work.apply};
   if(!control)control={result,work};else{assert.deepEqual(result,control.result);assert(work.review.spent<control.work.review.spent);}
   console.log('ROYAL_RANKED_AGENDA_PAIR '+JSON.stringify({target:targetId===ref.id?'first':'last',dx,dy,researchMovementAgenda,strategy:review.strategy,reviewWork:work.review.spent,reviewMs,applyWork:work.apply.spent}));
  }
 }
 assert.throws(()=>nwCreatePreviewHost({researchMovementAgenda:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration IX: all six distant 1024 moves complete with ranked discovery and exact replay',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};const rows=[];
 for(const columns of [1,4,16]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+127%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(127/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1]]){
   let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,entropy:()=>String(++n).padStart(32,'0')});
   host.open(input.bytes);const base=host.view(),bytes=canonical(base.document.project);host.prepareJurisdiction();const ledger=nwCreateRoyalLedger({detail:true});
   let start=performance.now();const review=ledger.observe(()=>host.previewCoordinated({targetId:target.id,dx,dy,allowClearance:false})),reviewMs=performance.now()-start;assert.equal(review.strategy,dx?'access':'direct');assert.equal(ledger.stats().dropped,0);
   start=performance.now();const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork();
   const moved=after.document.project.world.entities.find(e=>e.id===target.id);assert.deepEqual(moved.geometry.transform,{...target.geometry.transform,x:target.geometry.transform.x+dx,y:target.geometry.transform.y+dy});
   assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
   const afterBytes=canonical(after.document.project);assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),afterBytes);
   start=performance.now();const undone=host.undo(),undoMs=performance.now()-start;assert.deepEqual(undone.document.project,base.document.project);assert.deepEqual(canonical(undone.document.project),bytes);
   start=performance.now();const redone=host.redo(),redoMs=performance.now()-start;assert.deepEqual(redone.document.project,after.document.project);assert.deepEqual(canonical(redone.document.project),afterBytes);
   assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert.equal(host.historyWork().limit,4000000);
   const row={columns,strategy:review.strategy,reviewMs,applyMs,undoMs,redoMs,reviewWork:work.review.spent,applyWork:work.apply.spent,reviewLedger:ledger.stats()};rows.push(row);console.log('ROYAL_RANKED_AGENDA_1024 '+JSON.stringify(row));
  }
 }
 assert.equal(rows.length,6);console.log('ROYAL_RANKED_AGENDA_SUMMARY '+JSON.stringify({planned:6,completeRoundtrips:rows.length,limitsUnchanged:true}));
});

test('Royal Integration IX: ranked discovery never bypasses an access-path authority denial',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(2,{admission:'grid'}),binding=input.document.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===input.requests.move.targetId);
 input.document.project.world.policies.rules.push({targetId:binding.targetId,actor:'automated',action:'reshape',decision:'deny'});
 const bytes=encodeUnitedAdmission(input.document,nwCreateStructureMeter(),'grid');
 for(const researchMovementAgenda of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0')});
  host.open(bytes);const base=host.view(),history=host.history();host.prepareJurisdiction();
  assert.throws(()=>host.previewCoordinated(input.requests.move),e=>nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE');
  assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 }
});


test('Royal Integration IX: a better repair still replaces a verified direct move',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const input=unitedCityFixture(2,{columns:1,admission:'grid'});let control=null;
 for(const researchMovementAgenda of [false,true]){
  let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda,entropy:()=>String(++n).padStart(32,'0')});
  host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated({...input.requests.move,dx:0,dy:8});
  assert.equal(review.strategy,'access');assert(review.attempts.some(a=>a.strategy==='direct'&&a.result==='verified'));assert(review.attempts.some(a=>a.strategy==='access'&&a.result==='verified'));
  const after=host.applyMove(review,review.effects.map(e=>e.id)),result={project:after.document.project,effects:review.effects,connectivity:review.connectivity,apply:host.attemptWork().apply};
  nwValidateRelationships(after.document.project,nwCreateStructureMeter());
  if(!control)control=result;else assert.deepEqual(result,control);
 }
});


test('Royal Integration X: same-Apply law proof is deeply immutable, exact-object and invocation-local',async()=>{
 const law=await import('../src/native/world-relationships.js'),input=unitedCityFixture(2,{admission:'grid'}),project=structuredClone(input.document.project),m=nwCreateStructureMeter();
 const stats={captured:0,reused:0,fallbacks:0,immutableWork:0};let reuseWork=0;
 const forgedMeter={spend:n=>m.spend(n),snapshot:()=>m.snapshot()};let entered=false;
 assert.throws(()=>law.nwWithResearchApplyLaw(forgedMeter,()=>{entered=true;},()=>{},stats),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(entered,false);

 law.nwWithResearchApplyLaw(m,()=>withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m)),()=>{
  assert.equal(stats.captured,1);assert(stats.immutableWork>0);
  assert(Object.isFrozen(project));assert(Object.isFrozen(project.world));assert(Object.isFrozen(project.world.entities[0].payload));
  assert.throws(()=>{project.world.name='mutated';},TypeError);
  const start=m.snapshot().spent;withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m));reuseWork=m.snapshot().spent-start;
  assert.equal(stats.reused,1);
  const clone=structuredClone(project);withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(clone,m));assert.equal(stats.fallbacks,1);assert.equal(stats.reused,1);
  const telemetry=withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m,{obstructionTelemetry:true}));assert(telemetry.obstructionTelemetry);assert.equal(stats.reused,1);
 },stats);
 const before=m.snapshot().spent;withUnitedAdmissionGrid(m,()=>law.nwValidateRelationships(project,m));assert(m.snapshot().spent-before>reuseWork);assert.equal(stats.reused,1);
 const other=nwCreateStructureMeter(),uncaptured={captured:0,reused:0,fallbacks:0,immutableWork:0};
 law.nwWithResearchApplyLaw(other,()=>project,()=>withUnitedAdmissionGrid(other,()=>law.nwValidateRelationships(project,other)),uncaptured);
 assert.deepEqual(uncaptured,{captured:0,reused:0,fallbacks:1,immutableWork:0});
 const bad=structuredClone(project),building=bad.world.entities.find(e=>e.kind==='building');building.geometry.transform.x+=1000;Object.freeze(bad);
 const bm=nwCreateStructureMeter(),forged={captured:0,reused:0,fallbacks:0,immutableWork:0};
 assert.throws(()=>law.nwWithResearchApplyLaw(bm,()=>bad,()=>withUnitedAdmissionGrid(bm,()=>law.nwValidateRelationships(bad,bm)),forged),e=>nwGetDiagnostic(e)?.code==='RELATIONSHIP_CONFLICT');assert.equal(forged.reused,0);
});

test('Royal Integration X: paired Apply retains exact output and grows 1024 movement headroom',()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};const rows=[];
 for(const [tiles,columns] of [[16,4],[128,1],[128,4],[128,16]]){
  const input=unitedCityFixture(tiles,{columns,admission:'grid'}),ref=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId),tile=tiles-1,target=input.document.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===ref.geometry.transform.x+tile%columns*200&&e.geometry.transform.y===ref.geometry.transform.y+Math.floor(tile/columns)*64);assert(target);
  for(const [dx,dy] of [[1,0],[0,1]]){
   let control=null;
   for(const researchApplyProofReuse of [false,true]){
    let n=10000;const host=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,researchApplyProofReuse,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
    host.open(input.bytes);const base=host.view();host.prepareJurisdiction();const review=host.previewCoordinated({targetId:target.id,dx,dy,allowClearance:false}),start=performance.now();
    const after=host.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=host.attemptWork(),history=host.history();
    const bytes=canonical(after.document.project);assert.deepEqual(canonical(decodeUnitedAdmission(host.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
    assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
    assert.deepEqual(assertUnitedRoadNetwork(after.document.project),assertUnitedRoadNetwork(base.document.project));
    const result={project:after.document.project,bytes,effects:review.effects,connectivity:review.connectivity,strategy:review.strategy,history,reviewWork:work.review};
    if(!control)control={result,work};else{
     assert.deepEqual(result,control.result);assert(work.apply.spent<control.work.apply.spent);assert.equal(work.apply.limit,4000000);
     assert.equal(work.apply.proofReuse.captured,1);assert.equal(work.apply.proofReuse.reused,1);assert.equal(work.apply.proofReuse.fallbacks,1);assert(work.apply.proofReuse.immutableWork>0);
     assert.deepEqual(work.apply.scribe,control.work.apply.scribe);
    }
    const row={buildings:input.counts.buildings,columns,strategy:review.strategy,researchApplyProofReuse,applyMs,apply:work.apply,index:work.indexApply,seal:work.sealApply};rows.push(row);console.log('ROYAL_APPLY_PROOF_PAIR '+JSON.stringify(row));
   }
  }
 }
 assert.equal(rows.filter(r=>r.buildings===1024&&r.researchApplyProofReuse).length,6);
 assert.throws(()=>nwCreatePreviewHost({researchApplyProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreateEditorHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Integration X: a cloned reconstructed project falls back to full Apply law',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});let n=10000;
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),applyTamper:next=>({...next,project:{...next.project}})});
 host.open(input.bytes);host.prepareJurisdiction();const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id)),work=host.attemptWork().apply;
 assert.equal(work.proofReuse.captured,1);assert.equal(work.proofReuse.reused,0);assert.equal(work.proofReuse.fallbacks,2);
 nwValidateRelationships(after.document.project,nwCreateStructureMeter());
 const fallback=nwCreatePreviewHost({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0')});
 fallback.open(input.bytes);const unprepared=fallback.previewCoordinated(input.requests.move);fallback.applyMove(unprepared,unprepared.effects.map(e=>e.id));assert.equal(fallback.attemptWork().apply.proofReuse,undefined);
});

test('Royal Integration X: late Apply faults clear proof scope and preserve city and redo history',async()=>{
 const common={geometryMode:'adaptive-seal',researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:true,researchHistoryLocality:true,researchAdmissionGrid:true,researchGridSeal:true,researchMovementBounds:true,researchMovementGrid:true,researchMovementProofGrid:true,researchHistoryGrid:true,researchMovementPreflight:true,researchMovementDiscovery:'grid',researchJurisdiction:true,researchJurisdictionProof:true};
 const create=await calamityHostFactory(),input=unitedCityFixture(16,{admission:'grid'});let n=10000,armed=null,kind=null;
 const injected=new Error('Apply proof fault');
 const host=create({...common,researchJurisdictionProof:true,researchJurisdictionScribe:true,researchJurisdictionLifecycle:true,researchHistoryScribe:true,researchHistoryProofReuse:true,researchMovementAgenda:true,researchApplyProofReuse:true,entropy:()=>String(++n).padStart(32,'0'),calamity(stage,m){if(stage!==armed)return;if(kind==='budget')m.spend(m.snapshot().remaining+1);else throw injected;}});
 host.open(input.bytes);host.prepareJurisdiction();const initial=host.previewCoordinated(input.requests.move);host.applyMove(initial,initial.effects.map(e=>e.id));host.undo();host.prepareJurisdiction();
 const base=host.view(),history=host.history(),bytes=nwCanonicalWorldBytes(base.document.project);assert.equal(history.redo,1);
 for(const stage of ['apply-verifier','apply-canonical','apply-before-cache','apply-after-cache'])for(const fault of ['budget','exception']){
  armed=null;const review=host.previewCoordinated(input.requests.move);armed=stage;kind=fault;
  assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),e=>fault==='budget'?nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED':stage==='apply-verifier'||stage==='apply-canonical'?nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT':e===injected);
  armed=null;assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.deepEqual(nwCanonicalWorldBytes(host.view().document.project),bytes);
  assert.equal(host.attemptWork().apply.success,false);assert.equal(host.attemptWork().apply.proofReuse.captured,1);assert.equal(host.isReviewCurrent(review),false);
 }
 const review=host.previewCoordinated(input.requests.move),after=host.applyMove(review,review.effects.map(e=>e.id));assert.equal(host.attemptWork().apply.proofReuse.captured,1);assert.equal(host.attemptWork().apply.proofReuse.reused,1);
 assert.equal(host.history().redo,0);assert.deepEqual(host.undo().document.project,base.document.project);assert.deepEqual(host.redo().document.project,after.document.project);
});

// R1/R2 approved development-editor integration. No manual setup or research switches.
test('Royal Ratification: fixed editor profile owns revision preparation and1024 edit/history admission',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});
  for(const operation of ['direct','access','road-split','connector-split','copy']){
   let n=20000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});
   assert.equal(h.prepareJurisdiction,undefined);assert.equal(h.jurisdictionStats,undefined);
   const times={},measure=(key,run)=>{const start=performance.now();try{return run();}finally{times[key]=performance.now()-start;}};
   measure('open',()=>h.open(input.bytes));const base=h.view(),history=h.history(),before=canonical(base.document.project);
   assert.equal(h.preparationWork(),null);
   let review,transactionWork=null;
   {
    const q=operation==='copy'?input.requests.copy:['direct','access'].includes(operation)?{...input.requests.move,dx:operation==='access'?1:0,dy:operation==='direct'?1:0}:operation==='road-split'?input.requests.split:{operation:'road-split',targetId:input.bridges[0],distance:52};
    const preview=()=>operation==='copy'?h.previewReplication(q):['direct','access'].includes(operation)?h.previewCoordinated(q):h.previewRoad(q);
    review=measure('review',preview);const preparation=h.preparationWork();assert.equal(preparation.success,true);assert.equal(preparation.revision,base.revision);assert(preparation.spent<=6000000);
    assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
    // Cancel/review retains immutable baseline preparation on this revision.
    h.cancelMove();assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='STALE_REVIEW');
    review=preview();assert.equal(h.preparationWork(),preparation);
    assert.throws(()=>h.applyMove(review,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);review=preview();
    const after=measure('apply',()=>h.applyMove(review,review.effects.map(e=>e.id))),project=after.document.project;
    assertUnitedRoadNetwork(project);const bytes=canonical(project);transactionWork=h.attemptWork();
    assert.deepEqual(canonical(decodeUnitedAdmission(measure('save',()=>h.save()),nwCreateStructureMeter(),'grid').document.project),bytes);
    const undo=measure('undo',()=>h.undo()),undoWork=h.historyWork();
    assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
    assert.deepEqual(canonical(measure('redo',()=>h.redo()).document.project),bytes);const redoWork=h.historyWork();
    for(const work of [h.attemptWork().review,h.attemptWork().apply,undoWork,redoWork]){assert(work.success);assert(work.spent<=work.limit);}
    // New accepted revision must prepare again, never reuse a candidate proof.
    const prior=h.preparationWork();h.previewCoordinated({...input.requests.move,dx:0,dy:1});assert.notEqual(h.preparationWork(),prior);assert.equal(h.preparationWork().revision,h.view().revision);h.cancelMove();
   }
   console.log('ROYAL_RATIFICATION_1024 '+JSON.stringify({columns,operation,outcome:review?'complete-roundtrip':'review-work-refusal',times,preparation:h.preparationWork(),work:transactionWork??h.attemptWork(),history:h.historyWork()}));
   h.open(input.bytes);assert.equal(h.preparationWork(),null);assert.equal(h.history().undo,0);
  }
 }
});

test('Royal Ratification: caller cannot select private editor research policy or proof authority',()=>{
 for(const options of [{editorProfile:Symbol('qualified-editor-profile')},{researchDoubleWork:true},{researchAccessRadius:100},{researchConnectedLocality:true},{researchGridSize:8},{researchMovementAgenda:true},{researchJurisdiction:true}])assert.throws(()=>nwCreateEditorHost(options),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 assert.throws(()=>nwCreatePreviewHost({qualifiedOnly:true,researchReplicationIndex:true,geometryMode:'adaptive-seal'}),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
});

test('Royal Ratification: current manifest entity and selection ceilings match the approved structural policy',async()=>{
 const {readFile}=await import('node:fs/promises'),manifest=JSON.parse(await readFile(new URL('../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.limits.entities,4608);assert.equal(manifest.limits.relations,8192);assert.equal(manifest.limits.reviewWork,2000000);assert.equal(manifest.limits.applyWork,4000000);
 let selections=0;const todo=[manifest];while(todo.length){const v=todo.pop();if(!v||typeof v!=='object')continue;if(v.properties?.targetIds?.maxItems>12){assert.equal(v.properties.targetIds.maxItems,4608);selections++;}todo.push(...Object.values(v));}assert.equal(selections,12);
});

test('I4 medium courtyard local grip fixture preserves all rings and exact anchored replay at both viewport sizes',async()=>{
 const {nwAreaHandleLayout,nwLocalScaleLayout,nwAxisScaleGrip,nwSampleAxisScale}=await import('../src/native/preview-handles.js');
 const {nwRenderPlan,nwWorldToScreen}=await import('../src/native/preview-renderer.js');
 const {api,host}=fixture();host.generate({preset:'medium',seed:42,name:'Grand Transformer Inspection'});
 const apply=q=>{const r=api.edit.preview(q,q.operation==='building-ring-add'?api.edit.vertexReference():undefined);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
 const b=api.world.getEntities('building')[0],outer=b.geometry.polygons[0].outer,x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,h=Math.max(...outer.map(p=>p.y))-y;
 const points=[{x:x+w*.25,y:y+h*.25},{x:x+w*.25,y:y+h*.5},{x:x+w*.5,y:y+h*.5},{x:x+w*.5,y:y+h*.25}];
 apply({operation:'building-ring-add',targetId:b.id,polygonIndex:0,points});apply({operation:'rotate',targetIds:[b.id],angleDegrees:90});
 for(const {width,height} of [{width:1920,height:1080},{width:2560,height:720}]){
  const base=api.world.getSnapshot(),old=api.world.getEntity(b.id),render=nwRenderPlan(base.project),angle=old.geometry.transform.rotation;
  const pivot=nwAreaHandleLayout(render,[b.id],{x:0,y:0,zoom:1},1000,600).pivot,camera={...pivot,zoom:20};
  const layout=nwLocalScaleLayout(render,[b.id],camera,width,height,angle,pivot,true),handle=layout.handles.find(h=>h.edge==='e'),grip=nwAxisScaleGrip(layout,handle,camera,width,height,false);
  assert(grip.localFrame);assert.notDeepEqual(grip.pivot,pivot);
  const center=nwWorldToScreen(grip.pivot,camera,width,height),to={x:center.x+(handle.x-center.x)*.75,y:center.y+(handle.y-center.y)*.75},sample=nwSampleAxisScale(grip,handle,to);
  assert.deepEqual(sample,{factorX:.75,factorY:1});
  const q={operation:'scale',mode:'resize',targetIds:[b.id],...sample,axisSpace:'local',pivot:grip.pivot},review=api.edit.preview(q);
  assert.deepEqual(api.world.getSnapshot(),base);api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
  const after=api.world.getSnapshot(),next=api.world.getEntity(b.id),scale=v=>({x:v.x*.75||0,y:v.y});
  assert.deepEqual(next.geometry.polygons[0].outer,old.geometry.polygons[0].outer.map(scale));assert.deepEqual(next.geometry.polygons[0].holes,[old.geometry.polygons[0].holes[0].map(scale)]);
  assert.equal(next.geometry.transform.rotation,angle);nwValidateRelationships(after.project);
  api.edit.undo();assert.deepEqual(api.world.getSnapshot().project,base.project);apply(q);assert.deepEqual(api.world.getSnapshot().project,after.project);
 }
});

// Batch1 refusal receipts remain in the recorded metrics. Batch2 now requires
// successful cold/warm copies, rather than accepting those old refusal outcomes.
test('Royal Copy Caravan batch2: cold and warm1024 copies finish within unchanged limits with exact history',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=30000;
  const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=canonical(base.document.project),observations=[];
  assert.equal(h.preparationWork(),null);let preparation=null,review;
  for(const temperature of ['cold','warm']){
   const ledger=nwCreateRoyalLedger({detail:true}),start=performance.now();review=ledger.observe(()=>h.previewReplication(input.requests.copy));
   const elapsedMs=performance.now()-start,work=h.attemptWork(),stats=ledger.stats();
   assert(work.review.success);assert.equal(work.review.limit,2000000);assert(work.review.spent<2000000);assert.equal(work.apply,null);
   assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(canonical(h.view().document.project),before);
   assert.equal(stats.dropped,0);assert(h.preparationWork().success);assert.equal(h.preparationWork().kind,'scribe');assert(h.preparationWork().spent<2000000);
   if(temperature==='cold')preparation=h.preparationWork();else assert.equal(h.preparationWork(),preparation);
   observations.push({temperature,elapsedMs,preparation:temperature==='cold'?preparation:{reused:true,revision:preparation.revision},review:work.review,ledger:stats});
   if(temperature==='cold')h.cancelMove();
  }
  const warm=observations[1],events=warm.ledger.events,details=warm.ledger.detailByKind;
  assert.equal(warm.review.spent,observations[0].review.spent);
  for(const kind of ['review-candidate','review-proof','canonical'])assert(events.find(e=>e.kind===kind)?.success);
  assert(details['replication-provider-pruned'].calls>0);assert.equal(details['replication-route'].failed,0);
  const measured=events.filter(e=>e.parent===null).reduce((sum,e)=>sum+e.work,0),unattributedWork=warm.review.spent-measured;assert(unattributedWork>=0);
  const start=performance.now(),after=h.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,work=h.attemptWork();
  assert(work.apply.success);assert.equal(work.apply.limit,4000000);assert(work.apply.spent<4000000);assert(work.apply.scribe.reused>0);
  const project=after.document.project,bytes=canonical(project),ids=new Set([...base.document.project.world.entities,...base.document.project.world.relations].map(e=>e.id));
  assert.equal(review.effects.length,5);assert(review.effects.every(e=>e.action==='create'&&!ids.has(e.id)));
  for(const kind of ['entities','relations'])for(const record of base.document.project.world[kind])assert.deepEqual(project.world[kind].find(e=>e.id===record.id),record);
  assertUnitedRoadNetwork(project);const source=base.document.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),id=review.effects.find(e=>e.kind==='building').id;
  // Independent full-law walk under a fresh full-world grid, not the route cache.
  const m=nwCreateStructureMeter();withUnitedAdmissionGrid(m,()=>nwValidateRelationships(project,m));
  const copy=project.world.entities.find(e=>e.id===id);assert.deepEqual(copy.payload,source.payload);assert.equal(copy.geometry.transform.x,source.geometry.transform.x+input.requests.copy.dx);
  assert.deepEqual(canonical(decodeUnitedAdmission(h.save(),nwCreateStructureMeter(),'grid').document.project),bytes);
  assert.deepEqual(h.undo().document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
  const undoWork=h.historyWork();assert.deepEqual(canonical(h.redo().document.project),bytes);const redoWork=h.historyWork();
  assert(undoWork.success&&redoWork.success);
  console.log('ROYAL_COPY_CARAVAN_OPTIMIZED '+JSON.stringify({source:process.env.GITHUB_SHA??null,environment:'node-fixed-editor',columns,buildings:input.counts.buildings,outcome:'complete-roundtrip',unattributedWarmReviewWork:unattributedWork,detailAccounting:'inclusive-overlapping-do-not-sum',observations,applyMs,work,undoWork,redoWork}));
 }
});

test('Royal Copy Caravan batch1: small fixed-editor copy matches independent full reference and exact history/archive',()=>{
 const input=unitedCityFixture(1,{columns:1,admission:'grid'});let n=30000;
 const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'}),h=create();
 h.open(input.bytes);const base=h.view(),history=h.history(),source=base.document.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),q=input.requests.copy;
 const measure=(ledger,run)=>{const start=performance.now(),result=ledger.observe(run);return {result,elapsedMs:performance.now()-start,ledger:ledger.stats()};};
 const preview=measure(nwCreateRoyalLedger({detail:true}),()=>h.previewReplication(q)),review=preview.result;
 assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert(h.preparationWork().success);
 assert.throws(()=>h.applyMove(review,[]),e=>nwGetDiagnostic(e)?.code==='CONSENT_REQUIRED');assert.equal(h.view(),base);
 const again=h.previewReplication(q);assert.deepEqual(again.effects,review.effects);
 const chosen=nwChooseReplication(base.document.project,q,nwCreateStructureMeter(2000000)),independent=nwBuildReviewedReplication(base.document.project,q,chosen.plan,nwCreateStructureMeter(4000000));
 nwVerifyReplicationDelta(base.document.project,independent.project,q,chosen.plan,independent.effects,nwCreateStructureMeter(4000000));
 assert.deepEqual(again.effects,independent.effects);
 const applied=measure(nwCreateRoyalLedger({detail:true}),()=>h.applyMove(again,again.effects.map(e=>e.id))),after=applied.result,project=after.document.project;
 assert.deepEqual(project,independent.project);const beforeIds=new Set([...base.document.project.world.entities,...base.document.project.world.relations].map(e=>e.id));
 assert.equal(again.effects.length,5);assert(again.effects.every(e=>e.action==='create'&&!beforeIds.has(e.id)));
 for(const kind of ['entities','relations'])for(const e of base.document.project.world[kind])assert.deepEqual(project.world[kind].find(x=>x.id===e.id),e);
 const copy=project.world.entities.find(e=>e.id===again.effects.find(e=>e.kind==='building').id),service=replicationAssertService(project,copy.id,source);
 assert.deepEqual(copy.geometry,{...source.geometry,transform:{...source.geometry.transform,x:source.geometry.transform.x+q.dx,y:source.geometry.transform.y+q.dy}});
 assert.deepEqual(copy.payload,source.payload);assert.notEqual(service.path.id,base.document.project.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===source.id).targetId);
 assertUnitedRoadNetwork(project);const bytes=nwCanonicalWorldBytes(project),work=h.attemptWork();
 assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),bytes);
 const undo=h.undo(),undoWork=h.historyWork();assert.deepEqual(undo.document.project,{...base.document.project,world:{...base.document.project.world,allocation:project.world.allocation}});
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),bytes);const redoWork=h.historyWork();
 const reopened=create();reopened.open(h.save());assert.deepEqual(nwCanonicalWorldBytes(reopened.view().document.project),bytes);
 assert.equal(preview.ledger.dropped,0);assert.equal(applied.ledger.dropped,0);
 console.log('ROYAL_COPY_CARAVAN_REFERENCE '+JSON.stringify({source:process.env.GITHUB_SHA??null,environment:'node-fixed-editor',buildings:input.counts.buildings,outcome:'complete-roundtrip',freshRecords:again.effects.length,independentReference:true,sourcePreserved:true,access:true,history:true,saveReopen:true,preparation:h.preparationWork(),reviewMs:preview.elapsedMs,applyMs:applied.elapsedMs,work,undoWork,redoWork,reviewLedger:preview.ledger,applyLedger:applied.ledger}));
});

test('Royal Copy Caravan batch2: indexed provider search matches full reference for admitted and obstructed placements',()=>{
 for(const reverse of [false,true])for(const dx of [-40,-20,-1,1,20,40])for(const dy of [-20,0,20]){
  const {base,b}=replicationFunctionalFixture(),q={operation:'replicate',targetIds:[b.id],mode:'copy',dx,dy};
  const ordered=reverse?{...base,world:{...base.world,entities:[...base.world.entities].reverse()}}:base;
  const outcomes=[];
  for(const inventory of [null,'bounds','grid']){
   try{outcomes.push({chosen:nwChooseReplication(ordered,q,nwCreateStructureMeter(2000000),null,inventory)});}
   catch(e){const diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;assert.notEqual(diagnostic.code,'RESOURCE_EXHAUSTED');outcomes.push({diagnostic});}
  }
  for(const result of outcomes.slice(1)){
   assert.equal(!!result.chosen,!!outcomes[0].chosen,JSON.stringify({dx,dy,outcomes}));
   if(result.chosen){
    assert.deepEqual(result.chosen.plan,outcomes[0].chosen.plan);
    for(const field of ['project','intent','effects'])assert.deepEqual(result.chosen.proposal[field],outcomes[0].chosen.proposal[field]);
    const replay=nwBuildReviewedReplication(ordered,q,result.chosen.plan,nwCreateStructureMeter(4000000),null,'grid');assert.deepEqual(replay.project,result.chosen.proposal.project);
    nwVerifyReplicationDelta(ordered,replay.project,q,result.chosen.plan,replay.effects,nwCreateStructureMeter(4000000));
   }else assert.equal(result.diagnostic.code,outcomes[0].diagnostic.code);
  }
 }
});

test('Royal Copy Caravan batch2: copy-first movement preparation shares one revision cap and resets on import',()=>{
 const input=unitedCityFixture(1,{admission:'grid'});let n=30000;
 const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}),copyFirst=create(),moveFirst=create();
 for(const h of [copyFirst,moveFirst])h.open(input.bytes);
 const base=copyFirst.view(),history=copyFirst.history();copyFirst.previewReplication(input.requests.copy);const light=copyFirst.preparationWork();
 assert.equal(light.kind,'scribe');copyFirst.cancelMove();copyFirst.previewCoordinated({...input.requests.move,dx:0,dy:1});const upgraded=copyFirst.preparationWork();
 moveFirst.previewCoordinated({...input.requests.move,dx:0,dy:1});const full=moveFirst.preparationWork();
 assert.equal(upgraded.kind,'district');assert(upgraded.spent>light.spent);assert.equal(upgraded.spent,full.spent);assert.equal(upgraded.remaining,6000000-upgraded.spent);
 assert.equal(copyFirst.view(),base);assert.deepEqual(copyFirst.history(),history);
 copyFirst.cancelMove();copyFirst.previewReplication(input.requests.copy);assert.equal(copyFirst.preparationWork(),upgraded);
 copyFirst.cancelMove();copyFirst.open(input.bytes);assert.equal(copyFirst.preparationWork(),null);copyFirst.previewReplication(input.requests.copy);assert.equal(copyFirst.preparationWork().kind,'scribe');
});

test('Royal Copy Caravan batch3:1024 refusal,consent,cancel and source protection preserve exact city and history',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=40000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});
  h.open(input.bytes);let base=h.view(),history=h.history(),bytes=canonical(base.document.project);const rows=[];
  const unchanged=()=>{assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(canonical(h.view().document.project),bytes);};
  const refusal=(guard,run,codes)=>{let diagnostic;assert.throws(run,e=>{diagnostic=nwGetDiagnostic(e);return codes.includes(diagnostic?.code)&&(diagnostic.code!=='RESOURCE_EXHAUSTED'||diagnostic.work.budget===2000000);});unchanged();rows.push({guard,code:diagnostic.code,passed:true});};
  refusal('overlapping destination',()=>h.previewReplication({...input.requests.copy,dx:1}),['NO_VERIFIED_CANDIDATE','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','RESOURCE_EXHAUSTED']);
  refusal('duplicate source',()=>h.previewReplication({...input.requests.copy,targetIds:[...input.requests.copy.targetIds,...input.requests.copy.targetIds]}),['INVALID_INPUT']);
  refusal('unsupported road',()=>h.previewReplication({...input.requests.copy,targetIds:[input.requests.split.targetId]}),['UNSUPPORTED_CAPABILITY']);
  let review=h.previewReplication(input.requests.copy);h.cancelMove();refusal('canceled review',()=>h.applyMove(review,review.effects.map(e=>e.id)),['STALE_REVIEW']);
  review=h.previewReplication(input.requests.copy);refusal('incomplete consent',()=>h.applyMove(review,review.effects.slice(1).map(e=>e.id)),['CONSENT_REQUIRED']);
  review=h.previewReplication(input.requests.copy);const replacement=h.previewReplication(input.requests.copy);refusal('superseded review',()=>h.applyMove(review,review.effects.map(e=>e.id)),['STALE_REVIEW']);h.cancelMove();
  const sourceId=input.requests.copy.targetIds[0],pathId=base.document.project.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===sourceId).targetId;
  for(const targetId of [sourceId,pathId]){
   const document=structuredClone(input.document);document.project.world.policies.locks.push({targetId,aspect:'existence'});
   const m=nwCreateStructureMeter();h.open(withUnitedAdmissionGrid(m,()=>nwEncodeNativeDocument(document,m)));base=h.view();history=h.history();bytes=canonical(base.document.project);
   refusal(targetId===sourceId?'protected source':'protected source access',()=>h.previewReplication(input.requests.copy),['AUTHORITY_RESTRICTION']);
  }
  assert(replacement.effects.length>0);console.log('ROYAL_COPY_CARAVAN_GUARDS '+JSON.stringify({columns,buildings:1024,rows}));
 }
});

test('Royal Copy Caravan batch3: repeated1024 clipboard copies retain exact bounded history,branch and archive',async()=>{
 const {nwCaptureClipboard,nwClipboardState}=await import('../src/native/preview-app.js');
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=40000;
  const create=()=>nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-05T00:00:00.000Z'}),h=create();h.open(input.bytes);
  const original=h.view(),sourceId=input.requests.copy.targetIds[0],source=original.document.project.world.entities.find(e=>e.id===sourceId),clipboard=nwCaptureClipboard(original,[sourceId]);
  assert.equal(nwClipboardState(clipboard,original),'ready');const states=[original.document.project],allIds=new Set([...states[0].world.entities,...states[0].world.relations].map(e=>e.id)),rows=[];
  for(const step of [0,24,48]){
   const before=h.view(),history=h.history(),q={...input.requests.copy,targetIds:clipboard.ids,dx:input.requests.copy.dx+step};
   const canceled=h.previewReplication(q);assert.equal(h.view(),before);h.cancelMove();assert.deepEqual(h.history(),history);assert.equal(nwClipboardState(clipboard,h.view()),'ready');
   const review=h.previewReplication(q);assert.deepEqual(review.effects,canceled.effects);const start=performance.now(),after=h.applyMove(review,review.effects.map(e=>e.id)),applyMs=performance.now()-start,project=after.document.project;
   assert.equal(review.effects.length,5);assert(review.effects.every(e=>e.action==='create'&&!allIds.has(e.id)));for(const e of review.effects)allIds.add(e.id);
   for(const kind of ['entities','relations'])for(const e of before.document.project.world[kind])assert.deepEqual(project.world[kind].find(v=>v.id===e.id),e);
   const id=review.effects.find(e=>e.kind==='building').id,b=project.world.entities.find(e=>e.id===id);assert.deepEqual(b.payload,source.payload);assert.deepEqual(b.geometry,{...source.geometry,transform:{...source.geometry.transform,x:source.geometry.transform.x+q.dx,y:source.geometry.transform.y+q.dy}});
   assert.equal(nwClipboardState(clipboard,after),'ready');assertUnitedRoadNetwork(project);canonical(project);assert(h.history().bytes<=h.history().byteLimit);
   const work=h.attemptWork();assert(work.review.success&&work.apply.success);assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
   states.push(project);rows.push({step,applyMs,work:{review:work.review,apply:work.apply},history:h.history(),created:review.effects.map(e=>e.id)});
  }
  const action=(label,run)=>{try{return run();}catch(e){throw new Error('Copy history stage '+label,{cause:e});}};
  // Compact storage retains all three entries under the unchanged16MiB cap.
  assert.equal(h.history().undo,3);assert.equal(h.history().redo,0);assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16*1024*1024);
  const allocation=states[3].world.allocation,allocated=p=>({...p,world:{...p.world,allocation}});
  assert.deepEqual(action('undo third',()=>h.undo()).document.project,allocated(states[2]));assert.deepEqual(action('undo second',()=>h.undo()).document.project,allocated(states[1]));
  assert.deepEqual(action('undo first',()=>h.undo()).document.project,allocated(states[0]));
  const floor=h.view(),floorHistory=h.history();assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.view(),floor);assert.deepEqual(h.history(),floorHistory);
  assert.deepEqual(action('redo first',()=>h.redo()).document.project,allocated(states[1]));
  assert.deepEqual(action('redo second',()=>h.redo()).document.project,allocated(states[2]));assert.deepEqual(action('redo third',()=>h.redo()).document.project,states[3]);assert.equal(nwClipboardState(clipboard,h.view()),'ready');
  action('branch undo third',()=>h.undo());const branchBase=h.view(),q={...input.requests.copy,targetIds:clipboard.ids,dx:input.requests.copy.dx+48},review=h.previewReplication(q);
  assert(review.effects.every(e=>!allIds.has(e.id)));const branched=action('branch apply',()=>h.applyMove(review,review.effects.map(e=>e.id)));assert.equal(h.history().redo,0);
  assert.deepEqual(branched.document.project.world.entities.find(e=>e.id===sourceId),source);assert.equal(nwClipboardState(clipboard,branched),'ready');
  const archived=h.save(),archiveBytes=canonical(branched.document.project),reopened=create();action('archive reopen',()=>reopened.open(archived));assert.deepEqual(canonical(reopened.view().document.project),archiveBytes);assert.equal(nwClipboardState(clipboard,reopened.view()),'empty');
  assert.deepEqual(canonical(decodeUnitedAdmission(archived,nwCreateStructureMeter(),'grid').document.project),archiveBytes);
  const moved=h.previewCoordinated({...input.requests.move,dx:0,dy:1});const edited=action('source edit',()=>h.applyMove(moved,moved.effects.map(e=>e.id)));assert.equal(nwClipboardState(clipboard,edited),'changed');
  action('source undo',()=>h.undo());assert.equal(nwClipboardState(clipboard,h.view()),'ready');assert.deepEqual(canonical(h.view().document.project),archiveBytes);
  assert.notEqual(branchBase,branched);console.log('ROYAL_COPY_CARAVAN_REPEAT '+JSON.stringify({columns,initialBuildings:1024,copies:3,historyRetained:3,oldestEvicted:false,consumedIds:true,branchFresh:true,sourceEditInvalidates:true,undoRestoresClipboard:true,archive:true,replacementSessionClears:true,rows}));
 }
});

test('Royal Copy Caravan batch3: fixed-editor copy work exhaustion at Review,Apply and history is atomic and recoverable',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'}),rows=[];
 for(const stage of ['review-after-choice','review-verifier','apply-before-replay','apply-verifier','apply-canonical','apply-after-cache','history-canonical']){
  let n=40000,armed=null,hits=0;const h=create({entropy:()=>String(++n).padStart(32,'0'),calamity(at,m){if(at===armed){hits++;m.spend(m.snapshot().remaining+1);}}});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=nwCanonicalWorldBytes(base.document.project);let review;
  if(stage.startsWith('review')){
   armed=stage;assert.throws(()=>h.previewReplication(input.requests.copy),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  }else{
   review=h.previewReplication(input.requests.copy);
   if(stage==='history-canonical'){
    h.applyMove(review,review.effects.map(e=>e.id));const accepted=h.view(),acceptedHistory=h.history(),bytes=nwCanonicalWorldBytes(accepted.document.project);armed=stage;
    assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(h.view(),accepted);assert.deepEqual(h.history(),acceptedHistory);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
    armed=null;h.undo();const undone=h.view(),undoHistory=h.history();armed=stage;assert.throws(()=>h.redo(),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');assert.equal(h.view(),undone);assert.deepEqual(h.history(),undoHistory);
    armed=null;assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),bytes);assert.equal(hits,2);rows.push({stage,failures:hits,recovered:true});continue;
   }
   armed=stage;assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
  }
  assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),before);
  armed=null;const next=h.previewReplication(input.requests.copy),after=h.applyMove(next,next.effects.map(e=>e.id));assert.equal(after.document.project.world.entities.length,base.document.project.world.entities.length+2);assert(h.attemptWork().apply.success);
  rows.push({stage,failures:hits,recovered:true});
 }
 console.log('ROYAL_COPY_CARAVAN_FAULTS '+JSON.stringify({fixedEditor:true,fixtureBuildings:8,rows}));
});

test('Royal Copy Caravan batch3: independent Apply rejects source and copied-record corruption without spending IDs',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});
 for(const target of ['source','copy']){
  let n=40000,armed=false;const h=create({entropy:()=>String(++n).padStart(32,'0'),applyTamper(next){
   if(!armed)return next;const project=structuredClone(next.project),id=target==='source'?input.requests.copy.targetIds[0]:next.effects.find(e=>e.kind==='building').id;
   project.world.entities.find(e=>e.id===id).payload.height++;return {...next,project};
  }});
  h.open(input.bytes);const base=h.view(),history=h.history(),before=nwCanonicalWorldBytes(base.document.project),review=h.previewReplication(input.requests.copy);armed=true;
  assert.throws(()=>h.applyMove(review,review.effects.map(e=>e.id)),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),before);
  armed=false;const recovered=h.previewReplication(input.requests.copy);assert.deepEqual(recovered.effects,review.effects);h.applyMove(recovered,recovered.effects.map(e=>e.id));assert(h.attemptWork().apply.success);
 }
});

test('Royal Copy Caravan batch3: allocation-aware history rejects invalid counters,geometry and record schemas',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});
 for(const fault of ['counter','geometry','metadata']){
  let n=40000,armed=false,hits=0;const h=create({entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project){
   if(!armed||kind!=='target-law')return project;hits++;const altered=structuredClone(project);
   if(fault==='counter')altered.world.allocation.namespaces[0].highWater=0;
   else if(fault==='geometry')altered.world.entities.find(e=>e.kind==='building').geometry.polygons[0].outer[1].x=NaN;
   else altered.world.entities.find(e=>e.kind==='building').payload.functionalClass='invalid';
   return altered;
  }});
  h.open(input.bytes);for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});h.applyMove(r,r.effects.map(e=>e.id));}
  h.undo();const base=h.view(),history=h.history(),bytes=nwCanonicalWorldBytes(base.document.project);armed=true;
  assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
  armed=false;h.undo();assert(h.historyWork().success);assert(h.historyWork().proofReuse.allocationReused>0);h.redo();assert.deepEqual(nwCanonicalWorldBytes(h.view().document.project),bytes);
 }
});

test('Royal Copy Caravan batch3: valid non-allocation differences retain full history law instead of matching counter-only proof',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'});let n=40000,armed=false;
 const h=create({entropy:()=>String(++n).padStart(32,'0'),historyTamper(kind,project){
  if(!armed||kind!=='target-law')return project;const altered=structuredClone(project);altered.world.entities.find(e=>e.kind==='building').payload.height++;return altered;
 }});
 h.open(input.bytes);const original=h.view().document.project;
 for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});h.applyMove(r,r.effects.map(e=>e.id));}
 h.undo();armed=true;const restored=h.undo(),work=h.historyWork();assert(work.success);assert(work.proofReuse.fallbacks>0);
 assert(work.scopes.find(s=>s.kind==='target-law').index.calls>0);
 // The hook changes only the verifier's input; publication retains the exact
 // target reconstructed from the independently authenticated private snapshot.
 assert.deepEqual(restored.document.project,{...original,world:{...original.world,allocation:restored.document.project.world.allocation}});
});

test('Royal Memory and Momentum batch1: diagnostic clocks preserve exact editor work and expose retained storage duplication',async()=>{
 const {measureMemoryBaseline}=await import('../scripts/development/royal-memory-baseline.mjs');
 const report=await measureMemoryBaseline({samples:1});
 assert.deepEqual(report.limits,{review:2000000,apply:4000000,preparation:6000000,historyBytes:16777216,historyEntries:32});
 assert.equal(report.heapBytes,null);assert.equal(report.layouts.length,2);
 for(const layout of report.layouts){
  assert.equal(layout.initialBuildings,1024);assert.equal(layout.pairs.length,1);assert(layout.pairs[0].exactParity);
  const latest=layout.retention.at(-1);assert.equal(latest.format,'chunked');assert.equal(latest.history.undo,3);assert.equal(latest.history.bytes,latest.storage.bytes);assert.equal(latest.storage.rawBytes,0);assert.equal(latest.storage.scribes,1);assert(latest.storage.bytes<report.limits.historyBytes);
  assert(layout.uncompressed32EntryFloorBytes>report.limits.historyBytes);
  const phases=layout.pairs[0].observed.phases.apply;for(const kind of ['apply-reconstruction','apply-proof','canonical-with-law','render-plan-build'])assert(phases.some(p=>p.kind===kind&&p.success));
  assert.equal(layout.quietTiming.apply.samples,1);assert.equal(layout.quietTiming.apply.median,layout.pairs[0].quiet.times.apply);
 }
 let n=50000;assert.equal(nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}).auditHistory,undefined);
 await assert.rejects(()=>measureMemoryBaseline({samples:0}));await assert.rejects(()=>measureMemoryBaseline({samples:6}));
 console.log('ROYAL_MEMORY_BASELINE '+JSON.stringify({source:process.env.GITHUB_SHA??null,limits:report.limits,layouts:report.layouts.map(l=>({columns:l.columns,exactParity:l.pairs[0].exactParity,times:l.quietTiming,retained:l.retention.at(-1),uncompressed32EntryFloorBytes:l.uncompressed32EntryFloorBytes}))}));
});

test('Royal Memory and Momentum batch2:32 functional copies and every Undo/Redo fit unchanged budgets in both1024 layouts',()=>{
 const canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'});let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
  const states=[h.view().document.project],source=states[0].world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),ids=new Set([...states[0].world.entities,...states[0].world.relations].map(e=>e.id)),rows=[];
  for(let i=0;i<32;i++){
   const tile=Math.floor(i/3),q={...input.requests.copy,dx:input.requests.copy.dx+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64},base=h.view(),r=h.previewReplication(q);
   assert.equal(h.view(),base);const start=performance.now(),after=h.applyMove(r,r.effects.map(e=>e.id)),work=h.attemptWork();
   assert.equal(r.effects.length,5);assert(r.effects.every(e=>e.action==='create'&&!ids.has(e.id)));for(const e of r.effects)ids.add(e.id);
   assert.deepEqual(after.document.project.world.entities.find(e=>e.id===source.id),source);assert.equal(h.history().undo,i+1);assert(h.history().bytes<=16*1024*1024);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);assert(work.review.success&&work.apply.success);
   states.push(after.document.project);rows.push({copy:i+1,applyMs:performance.now()-start,reviewWork:work.review.spent,applyWork:work.apply.spent,bytes:h.history().bytes});
  }
  const final=states.at(-1),bytes=canonical(final),saved=h.save();assert.deepEqual(canonical(decodeUnitedAdmission(saved,nwCreateStructureMeter(),'grid').document.project),bytes);
  const allocation=final.world.allocation,adjusted=p=>({...p,world:{...p.world,allocation}}),replay=[];
  for(let i=31;i>=0;i--){assert.deepEqual(h.undo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.equal(h.history().undo,0);assert.equal(h.history().redo,32);assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
  for(let i=1;i<=32;i++){assert.deepEqual(h.redo().document.project,adjusted(states[i]));assert(h.historyWork().success);assert(h.historyWork().spent<=4000000);replay.push(h.historyWork().spent);}
  assert.deepEqual(canonical(h.view().document.project),bytes);assert.equal(h.history().undo,32);assert.equal(h.history().limit,32);assert.equal(h.history().byteLimit,16777216);
  console.log('ROYAL_MEMORY_32 '+JSON.stringify({columns,initialBuildings:1024,copies:32,history:h.history(),maxReplayWork:Math.max(...replay),rows}));
 }
});

test('Royal Memory and Momentum batch2: entry ceiling,branch disposal and replacement retain exact ownership',()=>{
 let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Compact history ceiling'});const original=h.view().document.project,p=original.world.entities.find(e=>e.kind==='parcel'),states=[original];
 for(let i=1;i<=33;i++){const r=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:i,dy:0});states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);}
 assert.equal(h.history().undo,32);const allocation=states[33].world.allocation;
 for(let i=32;i>=1;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.history().redo,32);
 const r=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:40,dy:0}),before=h.view(),history=h.history();h.cancelMove();assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const next=h.previewReplication({operation:'replicate',targetIds:[p.id],mode:'copy',dx:40,dy:0});h.applyMove(next,next.effects.map(e=>e.id));assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);assert(h.history().bytes<history.bytes);
 const saved=h.save();h.open(saved);assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);assert.equal(h.history().bytes,0);
});

test('Royal Memory and Momentum batch2: mixed compact copies and full-reference edits replay exact states',()=>{
 let n=70000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')}),input=unitedCityFixture(1,{admission:'grid'});h.open(input.bytes);const states=[h.view().document.project];
 for(const [kind,q] of [['copy',input.requests.copy],['move',{...input.requests.move,dx:0,dy:1}],['policy',{kind:'lock',targetId:input.requests.move.targetId,aspect:'existence',enabled:true}]]){
  const r=kind==='copy'?h.previewReplication(q):kind==='move'?h.previewCoordinated(q):h.previewPolicy(q);states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);assert(h.history().bytes<=16777216);
 }
 const allocation=states.at(-1).world.allocation;
 for(let i=states.length-2;i>=0;i--)assert.deepEqual(h.undo().document.project,{...states[i],world:{...states[i].world,allocation}});
 for(let i=1;i<states.length;i++)assert.deepEqual(h.redo().document.project,{...states[i],world:{...states[i].world,allocation}});
});

test('Royal Memory and Momentum batch3: matched control preserves exact copies and history while reducing Apply and later preparation work',async()=>{
 const {measureMomentum}=await import('../scripts/development/royal-memory-baseline.mjs');const report=await measureMomentum({samples:1});
 for(const layout of report.layouts){
  const pair=layout.pairs[0];assert(pair.exactParity);
  for(let i=0;i<3;i++){assert(pair.candidate[i].applyWork<pair.control[i].applyWork);assert.deepEqual(pair.candidate[i].history,pair.control[i].history);if(i)assert(pair.candidate[i].preparation.spent<pair.control[i].preparation.spent);}
 }
 await assert.rejects(()=>measureMomentum({samples:0}));await assert.rejects(()=>measureMomentum({samples:6}));
});

test('Royal Memory and Momentum batch4: forty mixed edits preserve the bounded history floor,branch,archive and cache disposal',async()=>{
 const {memoryAuditFactory}=await import('../scripts/development/royal-memory-baseline.mjs'),create=await memoryAuditFactory();let n=90000;
 const input=unitedCityFixture(8,{columns:1,admission:'grid'}),h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(input.bytes);
 const states=[h.view().document.project],policyTarget=states[0].world.entities.filter(e=>e.kind==='parcel').at(-1).id,rows=[];let copies=0;
 const copyRequest=i=>{const tile=Math.floor(i/3);return {...input.requests.copy,dx:input.requests.copy.dx+(i%3)*24,dy:tile*64};};
 for(let i=0;i<40;i++){
  const kind=i%4;const r=kind===0?h.previewReplication(copyRequest(copies++)):kind===2?h.previewPolicy({kind:'lock',targetId:policyTarget,aspect:'existence',enabled:Math.floor(i/4)%2===0}):h.previewCoordinated({...input.requests.move,dx:0,dy:kind===1?1:-1});
  states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);assert.equal(h.history().undo,Math.min(i+1,32));assert(h.history().bytes<=16777216);rows.push({kind,review:h.attemptWork().review.spent,apply:h.attemptWork().apply.spent});
 }
 const final=states.at(-1),allocation=final.world.allocation,adjusted=p=>({...p,world:{...p.world,allocation}}),history=h.history(),replay=[];
 for(let i=39;i>=8;i--){assert.deepEqual(h.undo().document.project,adjusted(states[i]));replay.push(h.historyWork().spent);assert(h.historyWork().success);}
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');assert.equal(h.history().redo,32);assert.equal(h.history().bytes,history.bytes);
 const base=h.view(),before=h.history(),r=h.previewReplication(copyRequest(copies));h.cancelMove();assert.equal(h.view(),base);assert.deepEqual(h.history(),before);assert(r.effects.length>0);
 for(let i=9;i<=40;i++){assert.deepEqual(h.redo().document.project,adjusted(states[i]));replay.push(h.historyWork().spent);}
 assert.deepEqual(h.view().document.project,final);for(let i=0;i<3;i++)h.undo();
 const branch=h.previewReplication(copyRequest(copies)),branched=h.applyMove(branch,branch.effects.map(e=>e.id));assert.equal(h.history().redo,0);assert.equal(h.history().undo,30);assert.throws(()=>h.redo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');
 const saved=h.save(),canonical=p=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(p,m));};
 assert.deepEqual(canonical(decodeUnitedAdmission(saved,nwCreateStructureMeter(),'grid').document.project),canonical(branched.document.project));
 const imported=h.open(saved);assert.deepEqual(canonical(imported.document.project),canonical(branched.document.project));assert.equal(h.history().bytes,0);assert.deepEqual(h.auditHistory().undo,[]);assert.deepEqual(h.auditHistory().redo,[]);assert.equal(h.preparationWork(),null);assert.notEqual(imported.document.project,branched.document.project);
 const isolated=create({entropy:()=>String(++n).padStart(32,'0')});isolated.open(saved);assert.deepEqual(h.factStats(),isolated.factStats());
 assert.throws(()=>h.undo(),e=>nwGetDiagnostic(e)?.code==='INVALID_INPUT');h.previewReplication(copyRequest(copies+1));assert(h.preparationWork().success);assert.equal(h.preparationWork().kind,'scribe');h.cancelMove();
 console.log('ROYAL_MOMENTUM_MIXED '+JSON.stringify({edits:40,initialBuildings:64,floor:8,history,maxReview:Math.max(...rows.map(r=>r.review)),maxApply:Math.max(...rows.map(r=>r.apply)),maxReplay:Math.max(...replay),branch:true,importDisposal:true,exact:true}));
});

test('Royal Memory and Momentum batch4: packed staging and replay budget or exception failures preserve city,IDs,redo and exact recovery',async()=>{
 const create=await calamityHostFactory(true),input=unitedCityFixture(1,{admission:'grid'}),rows=[];
 for(const stage of ['apply-before-cache','apply-after-cache','undo','redo'])for(const fault of ['budget','exception']){
  let n=90000,armed=false,hits=0;const injected=new Error('Momentum injected failure'),h=create({entropy:()=>String(++n).padStart(32,'0'),calamity(at,m){
   if(!armed||at!==(['undo','redo'].includes(stage)?'history-before-unpack':stage))return;hits++;if(fault==='budget')m.spend(m.snapshot().remaining+1);else throw injected;
  }});
  h.open(input.bytes);const states=[h.view().document.project];for(const step of [0,24]){const r=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+step});states.push(h.applyMove(r,r.effects.map(e=>e.id)).document.project);}
  if(stage!=='undo')h.undo();const base=h.view(),history=h.history();
  let review;if(stage.startsWith('apply'))review=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48});
  const run=()=>review?h.applyMove(review,review.effects.map(e=>e.id)):h[stage]();armed=true;
  assert.throws(run,e=>fault==='budget'?nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED':review?e===injected:nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');assert.equal(hits,1);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  assert.equal(review?h.attemptWork().apply.success:h.historyWork().success,false);armed=false;
  if(review){const retry=h.previewReplication({...input.requests.copy,dx:input.requests.copy.dx+48});assert.deepEqual(retry.effects.map(e=>e.id),review.effects.map(e=>e.id));h.applyMove(retry,retry.effects.map(e=>e.id));assert.equal(h.history().redo,0);}
  else {const expected=stage==='undo'?states[1]:states[2],after=h[stage]();assert.deepEqual(after.document.project,{...expected,world:{...expected.world,allocation:states[2].world.allocation}});assert(h.historyWork().success);}
  rows.push({stage,fault,exactPreservation:true,recovered:true});
 }
 console.log('ROYAL_MOMENTUM_FAILURES '+JSON.stringify(rows));
});

test('Royal Quickening batch1: four matched cold/warm workloads preserve exact engine work and expose bounded phase costs',async()=>{
 const {measureQuickening}=await import('../scripts/development/royal-memory-baseline.mjs');const r=await measureQuickening({samples:1,tiles:1});
 assert.deepEqual(r.limits,{review:2000000,applyReplay:4000000,preparation:6000000,historyEntries:32,historyBytes:16777216});assert.equal(r.layouts.length,1);
 assert.deepEqual(r.layouts[0].cases.map(c=>c.kind),['copy','direct','access','mixed']);
 for(const c of r.layouts[0].cases){const p=c.pairs[0];assert(p.exactParity);assert.equal(c.quietTiming.apply.samples,1);for(const rows of Object.values(p.observed.phases)){assert(rows.length<512);assert(rows.every(x=>x.success));}
  assert(p.observed.phases.apply.some(x=>x.kind==='canonical-writer'&&x.calls>0));assert(p.observed.phases.apply.some(x=>x.kind==='freeze'&&x.work===null));
  assert(p.observed.accounting.apply.observedTopLevelMs<=p.observed.times.apply+.1);
  if(c.kind==='copy')assert(p.observed.phases.apply.some(x=>x.kind==='history-pack'));
 }
 await assert.rejects(()=>measureQuickening({samples:0}));await assert.rejects(()=>measureQuickening({tiles:2}));
});

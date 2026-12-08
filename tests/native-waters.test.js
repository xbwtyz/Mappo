import test from 'node:test';
import assert from 'node:assert/strict';
import {nwEmptyProject,nwCreateStructureMeter,NW_LIMITS} from '../src/native/engine/world-structure.js';
import {nwCreateEditorHost} from '../src/native/preview-host.js';
import {nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwEncodeWatersDocument,nwDecodeWatersDocument,nwValidateWatersDocument,NW_WATERS_DOMAIN} from '../src/native/waters/water-document.js';
import {nwWaterLocation} from '../src/native/waters/water-laws.js';
import {nwOwnPortableData,nwReadPortableData,nwWritePortableData} from '../src/native/waters/portable-data.js';
const ring=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
function city(){
 const project=nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Royal Waters'),d={format:'mappo-project',formatVersion:2,requiredDomains:[NW_WATERS_DOMAIN],documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:'2026-12-07T00:00:00.000Z',savedAt:'2026-12-07T00:00:00.000Z',project},es=project.world.entities;
 const add=(kind,geometry,payload)=>{const id='e:'+'b'.repeat(32)+':'+(++project.world.allocation.namespaces[0].highWater),e={id,kind,origin:'authored',geometry,payload};es.push(e);return e;};
 const water=(x=40,y=-10,w=20,h=20,waterKind='river')=>add('waterBody',{kind:'area',z:0,polygons:[{outer:ring(x,y,w,h),holes:[]}]},{waterKind,name:'Water'});
 const road=(width=4,x=0,end=100)=>{const a=add('junction',{kind:'point',position:{x,y:0,z:0}},{}),b=add('junction',{kind:'point',position:{x:end,y:0,z:0}},{});return add('road',{kind:'path',interior:[]},{startId:a.id,endId:b.id,width,class:'ordinary',rights:'public'});};
 const bridge=(carrier,fromDistance=20,toDistance=80,deckWidth=8)=>add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:carrier.id,fromDistance,toDistance}]},{name:'Crossing',deckWidth});
 const building=(x,y,w=5,h=5)=>add('building',{kind:'localArea',polygons:[{outer:ring(0,0,w,h),holes:[]}],transform:{x,y,z:0,rotation:0}},{functionalClass:'decorative',height:5,ports:[]});
 return {d,add,water,road,bridge,building};
}
const validate=d=>nwValidateWatersDocument(d);
test('Waters format2 supports river lake ocean holes and multipart with exact offline roundtrip and original laws',()=>{
 const f=city();f.water(10,10,10,10,'river');const lake=f.water(50,50,20,20,'lake');lake.geometry.polygons[0].holes.push(ring(55,55,5,5).reverse());const ocean=f.water(100,100,50,50,'ocean');ocean.geometry.polygons.push({outer:ring(200,200,10,10),holes:[]});
 const before=structuredClone(f.d),bytes=nwEncodeWatersDocument(f.d),r=nwDecodeWatersDocument(bytes);assert.deepEqual(r.document,f.d);assert.deepEqual(f.d,before);assert.equal(r.evidence.validationOnly,true);assert.equal(r.evidence.waterBodies,3);assert.deepEqual(nwEncodeWatersDocument(r.document),bytes);
 const m=nwCreateStructureMeter();assert.equal(nwWaterLocation({x:57,y:57},[lake],m),'dry');assert.equal(nwWaterLocation({x:55,y:57},[lake],m),'shoreline');assert.equal(nwWaterLocation({x:52,y:52},[lake],m),'wet');
 const overlapping=f.water(56,56,2,2);assert.equal(nwWaterLocation({x:57,y:57},[lake,overlapping],m),'wet');validate(f.d);
});
test('Water contact differs from positive building overlap and does not change accepted inputs',()=>{
 const f=city();f.water(10,0,10,10);f.building(5,0);validate(f.d);f.d.project.world.entities.at(-1).geometry.transform.x=5.001;const before=structuredClone(f.d);assert.throws(()=>validate(f.d),/building overlaps water/);assert.deepEqual(f.d,before);
});
test('Wet roads require declared complete full-width bridge coverage and dry ends',()=>{
 const f=city();f.water();const road=f.road();assert.throws(()=>validate(f.d),/unbridged wet corridor/);const b=f.bridge(road);validate(f.d);
 b.payload.deckWidth=3;assert.throws(()=>validate(f.d),/deck narrower/);b.payload.deckWidth=8;b.geometry.intervals[0].fromDistance=45;assert.throws(()=>validate(f.d),/wet bridge abutment/);b.geometry.intervals[0].fromDistance=20;f.water(85,-10,5,20);assert.throws(()=>validate(f.d),/unbridged wet corridor/);
});
test('Full corridor width catches water when the centreline is dry and allows exact tangency',()=>{
 const f=city();f.water(40,2,20,10);const r=f.road(4);validate(f.d);r.payload.width=4.002;assert.throws(()=>validate(f.d),/unbridged wet corridor/);
});
test('Wet junctions refuse even with declared spans and permissive connectivity',()=>{
 const f=city();f.water(-2,-2,4,4);const r=f.road();f.bridge(r,0,80);assert.throws(()=>validate(f.d),/wet junction unsupported/);
});
test('Pedestrian carriers, reverse stations and explicit dry shared-junction chains validate',()=>{
 const f=city();f.water();const path=f.add('accessPath',{kind:'freePath',points:[{x:0,y:0,z:0},{x:100,y:0,z:0}]},{width:2,rights:'public'});f.bridge(path,80,20,4);validate(f.d);
 const g=city();g.water(20,-5,10,10);g.water(70,-5,10,10);const a=g.road(4,0,50),b=g.road(4,50,100);const redundant=b.payload.startId;b.payload.startId=a.payload.endId;g.d.project.world.entities.splice(g.d.project.world.entities.findIndex(e=>e.id===redundant),1);const span=g.bridge(a,10,50,8);span.geometry.intervals.push({carrierId:b.id,fromDistance:0,toDistance:40});validate(g.d);
 span.geometry.intervals[1].fromDistance=1;assert.throws(()=>validate(g.d),/discontinuous bridge chain/);
});
test('Bridge metadata validates carrier kinds, stations, deck collisions and allocator inventory',()=>{
 const f=city(),body=f.water(),r=f.road(),b=f.bridge(r);validate(f.d);const i=b.geometry.intervals[0];i.carrierId=body.id;assert.throws(()=>validate(f.d),/missing or wrong-kind/);i.carrierId=r.id;i.toDistance=101;assert.throws(()=>validate(f.d),/station outside/);i.toDistance=80;f.building(25,3,2,2);assert.throws(()=>validate(f.d),/deck overlaps building/);
 const g=city();g.water();g.d.project.world.allocation.namespaces[0].highWater=0;assert.throws(()=>validate(g.d),/allocation|address/);
});
test('Metre anchors remain explicit and invalid after carrier shortening; no automatic clamp or percentage scaling',()=>{
 const f=city();f.water();const r=f.road(),b=f.bridge(r);validate(f.d);f.d.project.world.entities.find(e=>e.id===r.payload.endId).geometry.position.x=70;const before=structuredClone(f.d);assert.throws(()=>validate(f.d),/station outside/);assert.deepEqual(f.d,before);assert.equal(b.geometry.intervals[0].toDistance,80);
});
test('Format2 required domains refuse before host adoption; plain Schema12 format1 stays supported',()=>{
 const f=city();f.water();const bytes=nwEncodeWatersDocument(f.d);assert.throws(()=>nwDecodeNativeDocument(bytes),/envelope|unsupported/);let n=900000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Existing city'});const before=h.view(),history=h.history();assert.throws(()=>h.open(bytes),/envelope|unsupported/);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const plain=h.save();assert.deepEqual(nwDecodeWatersDocument(plain).document,nwDecodeNativeDocument(plain).document);
 f.d.requiredDomains.push('unknown/1');assert.throws(()=>validate(f.d),/unsupported required domain/);f.d.requiredDomains=[NW_WATERS_DOMAIN,NW_WATERS_DOMAIN];assert.throws(()=>validate(f.d),/unsupported required domain/);
});
test('Portable staging retains strict duplicate, UTF8, token, depth, accessor, dense-array and unsafe-key refusals',()=>{
 const parse=s=>nwReadPortableData(new TextEncoder().encode(s),nwCreateStructureMeter());
 for(const s of ['{"a":1,"\\u0061":2}','{"__proto__":{}}','{"x":-0}','{"x":1e999}','[1,]','{} true','"\\ud800"'])assert.throws(()=>parse(s));assert.throws(()=>nwReadPortableData(new Uint8Array([255]),nwCreateStructureMeter()));assert.throws(()=>parse('['.repeat(66)+'0'+']'.repeat(66)));assert.throws(()=>parse(JSON.stringify('x'.repeat(4097))));
 let calls=0;const evil={get x(){calls++;return 1;}};assert.throws(()=>nwOwnPortableData(evil,nwCreateStructureMeter()),/accessor/);assert.equal(calls,0);assert.throws(()=>nwOwnPortableData([,1],nwCreateStructureMeter()),/dense/);const cyc={};cyc.x=cyc;assert.throws(()=>nwOwnPortableData(cyc,nwCreateStructureMeter()),/cyclic/);assert.throws(()=>nwOwnPortableData({[Symbol('x')]:1},nwCreateStructureMeter()));assert.throws(()=>nwWritePortableData({x:NaN},nwCreateStructureMeter()));
});
test('Water records preserve shared structural budgets, locks and malformed geometry refusals',()=>{
 const f=city(),body=f.water();f.d.project.world.policies.locks.push({targetId:body.id,aspect:'geometry'});assert.deepEqual(validate(f.d).document.project.world.policies,f.d.project.world.policies);assert.throws(()=>validate({...f.d,project:{...f.d.project,schemaVersion:11}}),/schema/);assert.throws(()=>nwValidateWatersDocument(f.d,nwCreateStructureMeter(5)),/work exhausted/);
 const before=structuredClone(f.d);body.geometry.polygons[0].outer=[{x:0,y:0},{x:10,y:10},{x:0,y:10},{x:10,y:0}];assert.throws(()=>validate(f.d),/geometry|ring|area|cross/);assert.equal(NW_LIMITS.entities,9216);assert.equal(NW_LIMITS.relations,10240);assert.equal(NW_LIMITS.work,6000000);assert.equal(before.project.schemaVersion,12);
});
test('Independent analytical corridor controls distinguish straight edges, round caps, bends and island holes',async()=>{
 const {nwWaterCorridorOverlaps}=await import('../src/native/waters/water-laws.js');
 for(const radius of [1,2,5])for(const distance of [radius-.001,radius,radius+.001]){
  const polygons=[{outer:ring(20,distance,10,5),holes:[]}],m=nwCreateStructureMeter();assert.equal(nwWaterCorridorOverlaps([{x:0,y:0},{x:100,y:0}],radius,polygons,m),distance<radius);
 }
 const corner=[{outer:ring(103,4,10,10),holes:[]}],path=[{x:0,y:0},{x:100,y:0}];assert.equal(nwWaterCorridorOverlaps(path,5,corner,nwCreateStructureMeter()),false);assert.equal(nwWaterCorridorOverlaps(path,5.001,corner,nwCreateStructureMeter()),true);
 const bend=[{x:0,y:0},{x:50,y:0},{x:50,y:50}],box=[{outer:ring(51,20,5,5),holes:[]}];assert(nwWaterCorridorOverlaps(bend,2,box,nwCreateStructureMeter()));
 const island=[{outer:ring(-100,-100,200,200),holes:[ring(-10,-10,20,20).reverse()]}];assert.equal(nwWaterCorridorOverlaps([{x:-5,y:0},{x:5,y:0}],2,island,nwCreateStructureMeter()),false);assert(nwWaterCorridorOverlaps([{x:-5,y:0},{x:5,y:0}],6,island,nwCreateStructureMeter()));
});
test('Actual 2K-city staged admission includes authored water within the existing shared 6M preparation budget',async t=>{
 const {buildUnitedCityDocument}=await import('../scripts/development/royal-connected-fixture.mjs'),input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true}),d=structuredClone(input.document);d.formatVersion=2;d.requiredDomains=[NW_WATERS_DOMAIN];
 const allocator=d.project.world.allocation.namespaces[0];d.project.world.entities.push({id:'e:'+allocator.namespace+':'+(++allocator.highWater),kind:'waterBody',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer:ring(90000,90000,10,10),holes:[]}]},payload:{waterKind:'lake',name:'Frontier lake'}});
 const m=nwCreateStructureMeter(),before=structuredClone(d),r=nwValidateWatersDocument(d,m);assert.equal(d.project.world.entities.filter(e=>e.kind==='building').length,2048);assert.equal(r.evidence.waterBodies,1);assert(r.evidence.work.spent<=6000000);assert.deepEqual(d,before);t.diagnostic(JSON.stringify({buildings:2048,entities:d.project.world.entities.length,relations:d.project.world.relations.length,preparation:r.evidence.work.spent,limit:6000000}));
});
test('Route-plus-width foundation constructs validated authoritative banks with flat caps and bounded miter joins',async()=>{
 const {nwConstructRiverBanks}=await import('../src/native/waters/river-banks.js'),route=[{x:0,y:0},{x:20,y:0},{x:20,y:20}],before=structuredClone(route),geometry=nwConstructRiverBanks(route,4),f=city(),body=f.water();body.geometry=geometry;validate(f.d);assert.deepEqual(route,before);assert.deepEqual(Object.keys(geometry).sort(),['kind','polygons','z']);assert.equal(geometry.polygons[0].outer.length,6);assert.deepEqual(nwConstructRiverBanks([{x:0,y:0},{x:10,y:0}],2).polygons[0].outer,[{x:0,y:-1},{x:10,y:-1},{x:10,y:1},{x:0,y:1}]);
 assert.throws(()=>nwConstructRiverBanks([{x:0,y:0},{x:1,y:0},{x:1,y:1}],10),/bend consumes/);assert.throws(()=>nwConstructRiverBanks([{x:0,y:0},{x:10,y:0},{x:0,y:0}],2),/reversing/);assert.throws(()=>nwConstructRiverBanks(route,NaN),/width/);assert.throws(()=>nwConstructRiverBanks([{x:99999,y:0},{x:99999,y:20}],10),/coordinate/);
});
test('RW02 active F water uses exact Review Apply consent, history, format2 Save Open and original-law refusals',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{nwDecodeNativeDocument}=await import('../src/native/engine/world-archive.js');let n=980000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Water editor'});const initial=h.view(),request={operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Authored lake',polygons:[{outer:ring(500,500,20,20),holes:[]}]};const review=h.previewLand(request);assert.equal(h.view(),initial);assert.throws(()=>h.applyMove(review,[]),/consent/);const next=h.previewLand(request);h.applyMove(next,next.effects.map(e=>e.id));const water=h.view().document.project.world.entities.find(e=>e.kind==='waterBody');assert.equal(water.payload.name,'Authored lake');assert.equal(h.view().document.formatVersion,2);assert.deepEqual(h.view().document.requiredDomains,[NW_WATERS_DOMAIN]);assert.equal(nwDecodeNativeDocument(h.save()).document.project.world.entities.find(e=>e.id===water.id).kind,'waterBody');h.undo();assert.equal(h.view().document.formatVersion,1);h.redo();h.open(h.save());assert.equal(h.view().document.project.world.entities.find(e=>e.id===water.id).kind,'waterBody');
 const base=h.view(),history=h.history();assert.throws(()=>h.previewLand({operation:'building-create',minX:505,minY:505,maxX:510,maxY:510,height:4}),/overlaps water/);assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert(h.attemptWork().review.spent<=2000000);
 const lock=h.previewPolicy({kind:'lock',targetId:water.id,aspect:'geometry',enabled:true});h.applyMove(lock,lock.effects.map(e=>e.id));assert.throws(()=>h.previewLand({operation:'container-reshape',targetId:water.id,minX:520,minY:520,maxX:540,maxY:540}),/protected|lock|authority/i);
});
test('RW02 public container grammar supports water and rejects extra fields without mutable aliasing',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{nwCreatePublicApi}=await import('../src/native/public-api.js');let n=990000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'API water'});const a=nwCreatePublicApi({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>h.previewLand(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),getWork:()=>h.attemptWork(),getHistory:()=>h.history()}).api;const q={operation:'container-create-polygon',containerKind:'waterBody',waterKind:'ocean',name:'Sea',polygons:[{outer:ring(600,600,50,50),holes:[]}]};const r=a.edit.preview(q);assert.equal(r.requiresConsent,true);q.polygons[0].outer[0].x=700;a.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(h.view().document.project.world.entities.find(e=>e.kind==='waterBody').geometry.polygons[0].outer[0].x,600);assert.throws(()=>a.edit.preview({...q,extra:true}));let calls=0;const accessor={...q};Object.defineProperty(accessor,'containerKind',{enumerable:true,get(){calls++;return 'waterBody';}});assert.throws(()=>a.edit.preview(accessor));assert.equal(calls,0);const {nwManifestAccepts}=await import('./native-public-api-support.mjs'),manifest=JSON.parse((await import('node:fs')).readFileSync(new URL('../docs/api/0.45.0/manifest.json',import.meta.url),'utf8'));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,{...q,polygons:[{outer:ring(600,600,50,50),holes:[]}]}));
});
test('RW02 hosted water receipts reject foreign builds, missing gestures, incomplete proofs and stale inputs',async()=>{
 const {verifyWatersReceipt,watersBrowserInputs}=await import('../scripts/development/royal-waters-browser.mjs'),m={source:'a'.repeat(40),sha256:'b'.repeat(64),runId:'42',attempt:'1',engine:'chromium',inputSha256:watersBrowserInputs().inputSha256},proof={review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1},independent:{status:'passed',limit:6000000,spent:1}},r={...m,version:1,kind:'royal-waters-rw02',offline:true,errors:[],network:[],applies:5,proofs:Array.from({length:5},()=>structuredClone(proof)),elapsedMs:1,...Object.fromEntries(['canvasLake','riverRoute','ocean','island','reshape','cancel','history','saveOpen','conflictAtomic'].map(k=>[k,true]))};assert(verifyWatersReceipt(r,m));for(const mutate of [x=>x.source='f'.repeat(40),x=>x.inputSha256='0'.repeat(64),x=>x.engine='firefox',x=>x.proofs.pop(),x=>x.island=false,x=>x.conflictAtomic=false,x=>x.proofs[0].apply.spent=4000001,x=>x.network.push('https://invalid.test')]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyWatersReceipt(bad,m));}
});

test('RW03 active F atomically creates road and pedestrian crossings with exact consent history and offline domains',async()=>{
 const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js'),{nwDecodeNativeDocument:decode}=await import('../src/native/engine/world-archive.js');
 for(const kind of ['road','accessPath']){
  const f=city();f.water();let n=970000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(f.d)));const before=h.view(),history=h.history();
  const q={operation:'crossing-create',carrier:{kind,[kind==='road'?'nodes':'points']:[{x:0,y:0},{x:100,y:0}],width:4},spans:[{fromDistance:20,toDistance:80,name:'King’s crossing',deckWidth:8}]};
  const r=h.previewLand(q);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.equal(r.effects.filter(e=>e.kind==='bridgeSpan').length,1);assert.throws(()=>h.applyMove(r,[]),/consent/i);assert.equal(h.view(),before);
  h.cancelMove();const fresh=h.previewLand(q);h.applyMove(fresh,fresh.effects.map(e=>e.id));const saved=decode(h.save()).document;assert.deepEqual(saved.requiredDomains,['mappo.waters/1','mappo.bridges/1']);assert.equal(saved.project.world.entities.filter(e=>e.kind==='bridgeSpan').length,1);assert.equal(h.history().undo,1);
  h.undo();assert.deepEqual(h.view().document.project.world.entities,before.document.project.world.entities);h.redo();assert.deepEqual(h.view().document.project.world.entities,saved.project.world.entities);
  const h2=create({entropy:()=>String(++n).padStart(32,'0')});h2.open(h.save());assert.deepEqual(h2.view().document.project,saved.project);
 }
});
test('RW03 active bridge end width and movement edits preserve identity and refuse wet invalid or protected proposals',async()=>{
 const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js');const f=city();f.water();const road=f.road();f.bridge(road);f.d.requiredDomains.push('mappo.bridges/1');let n=971000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(f.d)));
 const bridge=h.view().document.project.world.entities.find(e=>e.kind==='bridgeSpan');
 const request=(from=15,to=85,width=10)=>({operation:'bridge-reshape',targetId:bridge.id,intervals:[{carrierId:road.id,fromDistance:from,toDistance:to}],name:'Edited crossing',deckWidth:width});
 let r=h.previewLand(request());h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.view().document.project.world.entities.find(e=>e.kind==='bridgeSpan').id,bridge.id);
 for(const q of [request(45,85),request(15,110),request(15,85,2),{operation:'bridge-retire',targetId:bridge.id},{operation:'road-retire',targetId:road.id}]){const before=h.view(),history=h.history();assert.throws(()=>q.operation==='road-retire'?h.previewRoad(q):h.previewLand(q));assert.equal(h.view(),before);assert.deepEqual(h.history(),history);}
 const locked=structuredClone(h.view().document);locked.project.world.policies.locks.push({targetId:road.id,aspect:'geometry'});h.open(new TextEncoder().encode(JSON.stringify(locked)));assert.throws(()=>h.previewLand(request(10,90)),/hard-protected/);
});
test('RW03 water and explicitly selected bridges commit once with no accepted invalid intermediate revision',async()=>{
 const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js');const f=city(),road=f.road();f.d.formatVersion=1;delete f.d.requiredDomains;let n=972000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(f.d)));const before=h.view();
 const q={operation:'water-crossing',water:{operation:'container-create',containerKind:'waterBody',waterKind:'river',name:'New river',minX:40,minY:-10,maxX:60,maxY:10},bridges:[{operation:'bridge-create',intervals:[{carrierId:road.id,fromDistance:20,toDistance:80}],name:'Declared crossing',deckWidth:8}]};
 const r=h.previewLand(q);assert.equal(h.view(),before);h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().undo,1);assert.equal(h.view().document.project.world.entities.length,before.document.project.world.entities.length+2);h.undo();assert.deepEqual(h.view().document.project.world.entities,before.document.project.world.entities);
});
test('RW03 complete delta proof rejects forged unrelated records effects reservations and exhausted work',async()=>{
 const {nwReserveBridge,nwBuildBridge,nwVerifyBridgeDelta}=await import('../src/native/engine/world-water.js');const f=city();f.water();const road=f.road();f.bridge(road);const base=f.d.project,i={operation:'bridge-reshape',targetId:base.world.entities.at(-1).id,intervals:[{carrierId:road.id,fromDistance:15,toDistance:85}],name:'Bridge',deckWidth:8},m=nwCreateStructureMeter(2000000),res=nwReserveBridge(base,i,m),r=nwBuildBridge(base,i,res,m);
 for(const alter of [x=>x.world.entities[0].payload.name='Forged',x=>x.world.relations.push({id:'extra'}),x=>x.world.allocation.namespaces[0].highWater++]){const after=structuredClone(r.project);alter(after);assert.throws(()=>nwVerifyBridgeDelta(base,after,i,res,r.effects,nwCreateStructureMeter()),/delta differs/);}
 assert.throws(()=>nwVerifyBridgeDelta(base,r.project,i,res,[],nwCreateStructureMeter()),/delta differs/);assert.throws(()=>nwBuildBridge(base,i,{...res,addresses:[]},nwCreateStructureMeter(1)),/work exhausted/);
});
test('RW03 strict bridge requests and format matrix reject accessors sparse arrays unsupported domains and dry dangling spans',async()=>{
 const {nwNormalizeBridgeIntent}=await import('../src/native/engine/world-water.js'),{nwValidateRelationships}=await import('../src/native/engine/world-relationships.js'),{nwDecodeNativeDocument:decode}=await import('../src/native/engine/world-archive.js');let called=0;
 assert.throws(()=>nwNormalizeBridgeIntent({operation:'bridge-create',get intervals(){called++;return [];},name:'X',deckWidth:4}));assert.equal(called,0);
 const f=city(),r=f.road();f.bridge(r);f.d.requiredDomains.push('mappo.bridges/1');decode(new TextEncoder().encode(JSON.stringify(f.d)));f.d.requiredDomains.pop();assert.throws(()=>decode(new TextEncoder().encode(JSON.stringify(f.d))),/bridge.*domain/);
 f.d.project.world.entities=f.d.project.world.entities.filter(e=>e.id!==r.id);assert.throws(()=>nwValidateRelationships(f.d.project),/carrier/);
});
test('RW03 active carrier reshape retains metre stations and rejects wider unrelated infrastructure conflicts',async()=>{
 const {nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js'),{nwValidateRelationships}=await import('../src/native/engine/world-relationships.js');const f=city();f.water();const r=f.road(),b=f.bridge(r);f.d.requiredDomains.push('mappo.bridges/1');let n=973000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(f.d)));
 const review=h.previewRoad({operation:'road-reshape',targetId:r.id,interior:[{x:50,y:4}]});h.applyMove(review,review.effects.map(e=>e.id));assert.deepEqual(h.view().document.project.world.entities.find(e=>e.id===b.id),b);
 const before=h.view(),history=h.history();assert.throws(()=>h.previewRoad({operation:'road-width',targetId:r.id,width:10}),/deck narrower/);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const g=city(),road=g.road(),bridge=g.bridge(road);g.add('accessPath',{kind:'freePath',points:[{x:30,y:5,z:0},{x:70,y:5,z:0}]},{width:1,rights:'public'});nwValidateRelationships(g.d.project);bridge.payload.deckWidth=10;assert.throws(()=>nwValidateRelationships(g.d.project),/unrelated carrier/);
});
test('RW03 bridge public grammar and hosted receipts reject incomplete evidence and malformed canonical requests',async()=>{
 const {nwCreatePublicApi}=await import('../src/native/public-api.js'),{nwCreateEditorHost:create}=await import('../src/native/engine/preview-host.js'),{verifyBridgesReceipt}=await import('../scripts/development/royal-bridges-browser.mjs'),{nwManifestAccepts}=await import('./native-public-api-support.mjs');
 const f=city();f.water();let n=974000;const h=create({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(f.d)));const {api}=nwCreatePublicApi({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview:q=>h.previewLand(q),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),getWork:()=>h.attemptWork(),getHistory:()=>h.history()});
 const q={operation:'crossing-create',carrier:{kind:'accessPath',points:[{x:0,y:0},{x:100,y:0}],width:2},spans:[{fromDistance:20,toDistance:80,name:'Pedestrian bridge',deckWidth:4}]},manifest=JSON.parse(await(await import('node:fs/promises')).readFile(new URL('../docs/api/0.46.0/manifest.json',import.meta.url),'utf8'));assert(nwManifestAccepts(manifest.methods['edit.preview'].parameters[0].schema,q));const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));assert.equal(api.world.getEntities('bridgeSpan').length,1);assert(api.capabilities.includes('edit.atomicCrossings'));
 for(const bad of [{...q,carrier:null},{...q,spans:[null]},{...q,spans:[{...q.spans[0],extra:true}]}])assert.throws(()=>api.edit.preview(bad));
 const identity={source:'a'.repeat(40),runId:'1',attempt:'1',sha256:'b'.repeat(64),engine:'chromium',inputSha256:'c'.repeat(64)},proof={review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1},independent:{status:'passed',limit:6000000,spent:1}},receipt={...identity,version:1,kind:'royal-waters-rw03',offline:true,errors:[],network:[],applies:8,proofs:Array.from({length:8},()=>structuredClone(proof)),elapsedMs:1,...Object.fromEntries(['waterDraw','atomicWaterBridge','atomicRoadBridge','atomicPedestrianBridge','numericWidth','dragAbutment','moveSpan','wetRefusal','cancel','history','saveOpen','deliveredCoordinates'].map(k=>[k,true]))};assert(verifyBridgesReceipt(receipt,identity));for(const mutate of [x=>x.applies--,x=>x.proofs[0].apply.spent=-1,x=>x.deliveredCoordinates=false,x=>x.atomicRoadBridge=false,x=>x.proofs.pop(),x=>x.sha256='f'.repeat(64),x=>x.attempt='2',x=>x.proofs[0].apply.spent=4000001,x=>x.network.push('https://invalid.test')]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>verifyBridgesReceipt(bad,identity));}
});

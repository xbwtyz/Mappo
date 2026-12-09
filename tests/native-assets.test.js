import test from 'node:test';
import assert from 'node:assert/strict';
import {royalAssetsFixture,admitRoyalAssets} from '../scripts/development/royal-assets-fixture.mjs';
import {nwCreateEditorHost} from '../src/native/engine/preview-host.js';
import {nwCreateStructureMeter,nwValidateStructure,NW_LIMITS} from '../src/native/engine/world-structure.js';
import {nwDecodeNativeDocument} from '../src/native/engine/world-archive.js';
import {nwNormalizeLandIntent,nwReserveLand,nwBuildLand,nwVerifyLandDelta} from '../src/native/engine/world-land.js';
import {nwCreatePublicApi} from '../src/native/public-api.js';
const bytes=d=>new TextEncoder().encode(JSON.stringify(d));
function setup(doc=royalAssetsFixture()){const h=nwCreateEditorHost();h.open(bytes(doc));return h;}
const capture=h=>({operation:'asset-capture',targetId:h.view().document.project.world.entities[0].id,name:'Courtyard <tower>'});
function accept(h,q){const before=h.view(),r=h.previewLand(q);assert.equal(h.view(),before);h.applyMove(r,r.effects.map(e=>e.id));const a=h.view();assert(h.attemptWork().review.spent<=2000000);assert(h.attemptWork().apply.spent<=4000000);admitRoyalAssets(h.save());return {r,a};}
function stamp(h,x=20,y=20,angleDegrees=0){return {operation:'asset-instantiate',definitionId:h.view().document.project.world.entities.find(e=>e.kind==='assetDefinition').id,x,y,angleDegrees};}
const logical=p=>{const {allocation,...world}=p.world;return {...p,world};};
test('Royal Collection captures multipart courtyard source exactly and three stamped identities remain independent through history and archive',()=>{
 const h=setup(),base=h.view(),{a}=accept(h,capture(h)),definition=a.document.project.world.entities.at(-1);assert.deepEqual(a.document.project.world.entities[0],base.document.project.world.entities[0]);assert.equal(definition.kind,'assetDefinition');assert.deepEqual(definition.geometry.polygons,base.document.project.world.entities[0].geometry.polygons);assert.deepEqual(definition.geometry.transform,{x:0,y:0,z:0,rotation:0});assert.deepEqual(a.plan,base.plan);assert.deepEqual(a.document.requiredDomains,['mappo.assets/1']);
 for(const [x,y,angle]of [[20,20,0],[60,20,37],[20,60,-90]])accept(h,stamp(h,x,y,angle));
 const after=h.view(),copies=after.document.project.world.entities.filter(e=>e.payload.assetDefinitionId);assert.equal(copies.length,3);assert.equal(new Set(copies.map(e=>e.id)).size,3);assert.equal(after.plan.areas.length,4);for(const e of copies){assert.deepEqual(e.geometry.polygons,definition.geometry.polygons);assert.equal(e.payload.assetDefinitionId,definition.id);}
 for(let k=0;k<4;k++)h.undo();assert.deepEqual(logical(h.view().document.project),logical(base.document.project));for(let k=0;k<4;k++)h.redo();assert.deepEqual(h.view().document.project,after.document.project);const reopened=setup(JSON.parse(new TextDecoder().decode(h.save())));assert.deepEqual(reopened.view().document.project,after.document.project);
});
test('Royal Collection cancellation stale review and exact consent cannot mutate or allocate accepted records',()=>{
 const h=setup(),base=h.view(),r=h.previewLand(capture(h));h.cancelMove();assert.equal(h.view(),base);assert.throws(()=>h.applyMove(r,r.effects.map(e=>e.id)));const r2=h.previewLand(capture(h));assert.throws(()=>h.applyMove(r2,[]));assert.equal(h.view(),base);h.cancelMove();accept(h,capture(h));const before=h.view(),p=h.previewLand(stamp(h));h.cancelMove();assert.equal(h.view(),before);assert.throws(()=>h.applyMove(p,p.effects.map(e=>e.id)));
});
test('Royal Collection placement preserves occupancy water conflicts and atomic refusal',()=>{
 const h=setup();accept(h,capture(h));const source=h.view().document.project.world.entities[0],before=h.view(),history=h.history();assert.throws(()=>h.previewLand(stamp(h,source.geometry.transform.x,source.geometry.transform.y,source.geometry.transform.rotation*180/Math.PI)));assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 accept(h,{operation:'container-create',containerKind:'waterBody',waterKind:'lake',name:'Lake',minX:15,minY:15,maxX:50,maxY:50});const wet=h.view();assert.throws(()=>h.previewLand(stamp(h,20,20)));assert.equal(h.view(),wet);assert.deepEqual(wet.document.requiredDomains,['mappo.waters/1','mappo.assets/1']);
});
test('Royal Collection source creation permissions and protected scopes remain original-law guarded',()=>{
 const doc=royalAssetsFixture(),id=doc.project.world.entities[0].id;doc.project.world.policies.rules.push({targetId:id,actor:'manual',action:'create',decision:'deny'});const h=setup(doc),base=h.view();assert.throws(()=>h.previewLand(capture(h)),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(h.view(),base);
 const h2=setup();accept(h2,capture(h2));const d=structuredClone(h2.view().document);d.project.world.policies.rules.push({targetId:d.project.world.entities.at(-1).id,actor:'manual',action:'create',decision:'deny'});const guarded=setup(d),v=guarded.view();assert.throws(()=>guarded.previewLand(stamp(guarded)),e=>e.diagnostic?.code==='AUTHORITY_RESTRICTION');assert.equal(guarded.view(),v);
});
test('Royal Collection independent verifier rejects forged allocation effects source edits and instances',()=>{
 const b=royalAssetsFixture().project,m=nwCreateStructureMeter(),i=nwNormalizeLandIntent(capture({view:()=>({document:{project:b}})})),res=nwReserveLand(b,i,m),p=nwBuildLand(b,i,res,m);nwVerifyLandDelta(b,p.project,i,res,p.effects,m);
 for(const edit of [p=>p.world.entities[0].payload.height++,p=>p.world.entities.at(-1).payload.name='Forged',p=>p.world.allocation.namespaces[0].highWater++,p=>p.world.entities.at(-1).geometry.transform.x=1]){const bad=structuredClone(p.project);edit(bad);assert.throws(()=>nwVerifyLandDelta(b,bad,i,res,p.effects,nwCreateStructureMeter()));}assert.throws(()=>nwVerifyLandDelta(b,p.project,i,res,[],nwCreateStructureMeter()));
});
test('Royal Collection archive rejects missing wrong-kind malformed definition graph and unsupported required domains',()=>{
 const h=setup();accept(h,capture(h));accept(h,stamp(h));const doc=structuredClone(h.view().document);
 for(const mutate of [d=>d.requiredDomains=[],d=>d.requiredDomains=['mappo.assets/2'],d=>{d.formatVersion=1;delete d.requiredDomains;},d=>d.project.world.entities.splice(1,1),d=>d.project.world.entities[2].payload.assetDefinitionId=d.project.world.entities[0].id,d=>d.project.world.entities[2].geometry.polygons[0].outer[0].x++,d=>d.project.world.entities[1].geometry.transform.x=1,d=>d.project.world.entities[1].payload.assetKind='executable',d=>d.project.world.entities[1].geometry.polygons[0].outer.reverse(),d=>d.project.world.entities.push(structuredClone(d.project.world.entities[1]))]){const bad=structuredClone(doc);mutate(bad);const before=h.view();assert.throws(()=>h.open(bytes(bad)));assert.equal(h.view(),before);}
});
test('Royal Collection attached shape changes refuse but move rotate and ordinary deletion preserve siblings and definition',()=>{
 const h=setup();accept(h,capture(h));accept(h,stamp(h));accept(h,stamp(h,60,20));const base=h.view(),target=base.document.project.world.entities[2],untouched=base.document.project.world.entities.filter(e=>e.id!==target.id);
 const move=h.previewMove({targetId:target.id,dx:5,dy:0});h.applyMove(move,move.effects.map(e=>e.id));assert.deepEqual(h.view().document.project.world.entities.filter(e=>e.id!==target.id),untouched);
 const rotation=h.previewRotation({operation:'rotate',targetIds:[target.id],angleDegrees:20});h.applyMove(rotation,rotation.effects.map(e=>e.id));assert.deepEqual(h.view().document.project.world.entities.filter(e=>e.id!==target.id),untouched);
 const before=h.view();assert.throws(()=>h.previewScale({operation:'scale',targetIds:[target.id],factor:2}));assert.equal(h.view(),before);const retirement=h.previewClearance({operation:'retire',targetId:target.id});h.applyMove(retirement,retirement.effects.map(e=>e.id));assert.deepEqual(h.view().document.project.world.entities,untouched);h.undo();assert.deepEqual(logical(h.view().document.project),logical(before.document.project));
});
test('Royal Collection hostile fields exhausted work and unchanged fixed limits refuse safely',()=>{
 let calls=0;const q={operation:'asset-capture',targetId:'e:bad',get name(){calls++;return 'bad';}};assert.throws(()=>nwNormalizeLandIntent(q));assert.equal(calls,0);for(const q of [{operation:'asset-capture',targetId:'x',name:''},{operation:'asset-instantiate',definitionId:'x',x:Infinity,y:0,angleDegrees:0},{operation:'asset-instantiate',definitionId:'x',x:0,y:0,angleDegrees:361},{operation:'asset-capture',targetId:'x',name:'a',extra:1}])assert.throws(()=>nwNormalizeLandIntent(q));
 const h=setup(),base=h.view(),i=nwNormalizeLandIntent(capture(h));assert.throws(()=>nwReserveLand(base.document.project,i,nwCreateStructureMeter(1)),e=>e.diagnostic?.code==='RESOURCE_EXHAUSTED');assert.equal(h.view(),base);assert.equal(NW_LIMITS.entities,9216);assert.equal(NW_LIMITS.relations,10240);
});
test('Royal Collection public API inventory and preview use current accepted references without exposing mutable records',()=>{
 const h=setup();const {api}=nwCreatePublicApi({view:()=>h.view(),requestReview:q=>h.previewLand(q),isReviewCurrent:r=>h.isReviewCurrent(r),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),getWork:()=>h.attemptWork(),getHistory:()=>h.history()});const r=api.edit.preview(capture(h));api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const defs=api.world.getAssetDefinitions();assert.equal(defs.length,1);assert(Object.isFrozen(defs));assert(Object.isFrozen(defs[0]));assert.deepEqual(api.world.getEntities('assetDefinition'),defs);
});
test('Royal Collection capture placement and exact history fit the unchanged limits in an admitted 2K city',async()=>{
 const {coronationFixture}=await import('../scripts/development/royal-coronation.mjs'),f=await coronationFixture('compact'),doc=f.document,w=doc.project.world,a=w.allocation.namespaces[0],source=royalAssetsFixture().project.world.entities[0];assert.equal(w.entities.filter(e=>e.kind==='building').length,2048);source.id='e:'+a.namespace+':'+(++a.highWater);source.geometry.transform={x:9000,y:9000,z:0,rotation:0};w.entities.push(source);const h=setup(doc),base=h.view();
 accept(h,{operation:'asset-capture',targetId:source.id,name:'2K Courtyard'});accept(h,stamp(h,9100,9000,37));const after=h.view();h.undo();h.undo();assert.deepEqual(logical(h.view().document.project),logical(base.document.project));h.redo();h.redo();assert.deepEqual(h.view().document.project,after.document.project);admitRoyalAssets(h.save());assert.equal(h.attemptWork().apply.limit,4000000);
});
test('Royal Collection browser receipts reject missing steps foreign builds false recovery and exceeded work',async()=>{
 const {verifyAssetsBrowserReceipt,ASSET_BROWSER_ACTIONS}=await import('../scripts/development/royal-assets-browser.mjs'),m={source:'a'.repeat(40),sha256:'b'.repeat(64),engine:'chromium',runId:'1',attempt:'1',inputSha256:'c'.repeat(64)},r={version:1,kind:'royal-assets-collection',...m,offline:true,errors:[],network:[],proofs:ASSET_BROWSER_ACTIONS.map(label=>({label,review:{success:true,limit:2000000,spent:1},apply:{success:true,limit:4000000,spent:1},independent:{success:true,limit:6000000,spent:1}})),thumbnail:true,sourcePreserved:true,independentInstances:true,cancel:true,history:true,saveOpen:true,panelReopened:true,instantCapture:true,automaticNames:true,contextCapture:true,minimalPanel:true,elapsedMs:1};assert(verifyAssetsBrowserReceipt(r,m));for(const change of [x=>x.proofs.pop(),x=>x.sha256='d'.repeat(64),x=>x.history=false,x=>x.proofs[0].review.spent=2000001,x=>x.proofs[0].independent.limit=6000001,x=>x.network.push('https://example.com'),x=>x.proofs[1].label=x.proofs[0].label]){const bad=structuredClone(r);change(bad);assert.throws(()=>verifyAssetsBrowserReceipt(bad,m));}
});
test('Royal Collection definitions consume the existing entity allowance and cannot form an unmetered inventory',()=>{
 const doc=royalAssetsFixture(),w=doc.project.world,g={kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:0,y:2}],holes:[]}],transform:{x:0,y:0,z:0,rotation:0}};
 w.entities=Array.from({length:NW_LIMITS.entities},(_,k)=>({id:'e:'+'b'.repeat(32)+':'+(k+1),kind:'assetDefinition',origin:'authored',geometry:g,payload:{name:'Stored stamp '+k,assetKind:'decorative-building',height:3}}));w.allocation.namespaces[0].highWater=w.entities.length+1;assert.equal(nwValidateStructure(doc.project).entityCount,9216);w.entities.push({...w.entities[0],id:'e:'+'b'.repeat(32)+':9217'});assert.throws(()=>nwValidateStructure(doc.project),/entities length/);
});

test('Royal Collection automatic names are deterministic collision-free and derived from saved definitions',async()=>{
 const {nwNextStampName}=await import('../src/native/preview-assets.js');const defs=names=>names.map(name=>({payload:{name}}));assert.equal(nwNextStampName([]),'Stamp 001');assert.equal(nwNextStampName(defs(['Tower','Stamp 001','Stamp 002'])),'Stamp 003');assert.equal(nwNextStampName(defs(['Stamp 001','Stamp 003'])),'Stamp 002');assert.equal(nwNextStampName(defs(Array.from({length:1000},(_,k)=>'Stamp '+String(k+1).padStart(3,'0')))),'Stamp 1001');
});

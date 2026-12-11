import test from 'node:test';import assert from 'node:assert/strict';
import {auditRealityEngine,auditRealityFocus,auditRealityChain,realityCases,REALITY_ANGLES} from '../scripts/development/royal-reality-check.mjs';
import {buildUnitedCityDocument} from '../scripts/development/royal-connected-fixture.mjs';
import {verifyRealityReceipt,realityFixture} from '../scripts/development/royal-reality-browser.mjs';
test('Reality audit declares twenty-two editing trials and executes complete small lifecycles',()=>{
 const input=buildUnitedCityDocument(4,{columns:4,capacityAudit:true}),cases=realityCases(input);assert.equal(cases.length,22);assert.equal(new Set(cases.map(c=>c.id)).size,22);assert.deepEqual(cases.slice(0,10).map(c=>c.request.angleDegrees),REALITY_ANGLES);const r=auditRealityEngine();assert.equal(r.rows.length,22);assert(r.rows.every(x=>x.status==='passed'&&x.cancel&&x.exactReplay));
});
test('Reality reproduces the distant pending-Review focus defect on the actual 2K render plan',()=>{assert.equal(auditRealityFocus().buildings,2048);});
test('Reality browser evidence cannot omit actual controls or substitute source, build, trial or camera',()=>{
 const m={source:'a'.repeat(40),runId:'42',attempt:'1',engine:'firefox',sha256:'b'.repeat(64),inputSha256:'c'.repeat(64)},r=realityFixture(m);assert(verifyRealityReceipt(r,m));
 for(const mutate of [x=>x.source='d'.repeat(40),x=>x.sha256='d'.repeat(64),x=>x.trials.pop(),x=>x.trials[0].status='refused',x=>x.controls.keyboardApply=false,x=>x.controls.focusExpected.x++,x=>x.controls.buildings=32,x=>x.errors.push('failure'),x=>x.controls.reviewAtomic=false]){const x=structuredClone(r);mutate(x);assert.throws(()=>verifyRealityReceipt(x,m));}
});

test('Reality copy move rotate resize chain replays every edit and branches safely',()=>{const r=auditRealityChain();assert.equal(r.rows.length,4);assert.equal(r.replays,8);assert(r.branch&&r.reopened);});

test('Reality browser chain uses the exact compiled public API through branch and archive reopen',async()=>{
 const {buildPlayable}=await import('../scripts/development/native-playable.mjs'),{runRealityPublicChain}=await import('../scripts/development/royal-reality-browser.mjs'),{Script}=await import('node:vm'),html=await buildPlayable(),script=html.slice(html.lastIndexOf('<script>')+8,html.lastIndexOf('</script>')),prior=globalThis.__realityProtocol;
 try{
  new Script(script.replace('\nnwMountPreview();\n})();','\nglobalThis.__realityProtocol={create:nwCreateEditorHost,api:nwCreatePublicApi};\n})();')).runInThisContext();let n=140000;const h=globalThis.__realityProtocol.create({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-07T00:00:00.000Z'}),input=buildUnitedCityDocument(4,{columns:4,capacityAudit:true});h.open(new TextEncoder().encode(JSON.stringify(input.document)));
  const requestReview=q=>{if(!q.operation)return h.previewCoordinated(q);if(q.operation==='replicate')return h.previewReplication(q);if(q.operation==='rotate'){const {allowClearance,...intent}=q;return h.previewRotation(intent,allowClearance);}if(q.operation==='scale')return h.previewScale(q);throw Error('Unexpected chain request');};
  const a=globalThis.__realityProtocol.api({view:()=>h.view(),isReviewCurrent:r=>h.isReviewCurrent(r),requestReview,requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:d=>h[d](),getHistory:()=>h.history(),getWork:()=>({review:h.attemptWork().review,apply:h.attemptWork().apply}),requestOpen:b=>h.open(b),requestSave:w=>h.save(w)}).api,source=input.document.project.world.entities.find(e=>e.kind==='parcel').id;
  let observedReopen=false;const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id.localeCompare(b.id)),relations:[...p.world.relations].sort((a,b)=>a.id.localeCompare(b.id))}});
  const observed={...a,world:{...a.world,importArchive:q=>{const before=a.world.getSnapshot().project,result=a.world.importArchive(q);assert.deepEqual(sorted(a.world.getSnapshot().project),sorted(before),'Every city value must survive reopen exactly');observedReopen=true;return result;}}};
  const r=runRealityPublicChain(observed,source);assert(observedReopen);assert.equal(r.chainEdits,4);assert.equal(r.chainReplays,8);assert(r.chainBranch&&r.chainReopened);
  for(const mutate of [p=>p.world.entities.find(e=>e.kind==='parcel').geometry.polygons[0].outer[0].x+=1,p=>p.world.relations.pop()]){
   a.world.importArchive({text:JSON.stringify(input.document),replace:true});let reopened=false;
   const corrupt={...a,world:{...a.world,importArchive:q=>{const result=a.world.importArchive(q);reopened=true;return result;},getSnapshot:()=>{const value=a.world.getSnapshot();if(!reopened)return value;const changed=structuredClone(value);mutate(changed.project);return changed;}}};
   assert.throws(()=>runRealityPublicChain(corrupt,source),/Chain reopen differs/,'Actual city changes must still fail');
  }
 }finally{if(prior===undefined)delete globalThis.__realityProtocol;else globalThis.__realityProtocol=prior;}
});

test('Reality camera probe reads mounted Save workspace and restores transport hooks on every exit',async()=>{
 const {nwReadMountedArchive,nwCaptureCameraFrame}=await import('../scripts/development/native-browser-helpers.mjs'),saved=new Map(['document','HTMLAnchorElement'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),originalCreate=URL.createObjectURL;let mode='ok',live={x:10,y:20,zoom:2},status='',downloads=0,saves=0;
 class Anchor{click(){downloads++;}}
 const originalClick=Anchor.prototype.click,create=()=> 'blob:mounted-camera-probe';URL.createObjectURL=create;
 Object.defineProperty(globalThis,'HTMLAnchorElement',{configurable:true,writable:true,value:Anchor});
 Object.defineProperty(globalThis,'document',{configurable:true,writable:true,value:{getElementById(id){if(id==='nw-status')return {textContent:status};if(id==='focus')return {click(){live={x:30,y:40,zoom:3};}};assert.equal(id,'nw-save');return {click(){saves++;if(mode==='throw')throw Error('Save failed');if(mode==='missing')return;const blob=new Blob([JSON.stringify({project:{unchanged:true},workspace:{view:{camera:live}}})]),url=URL.createObjectURL(blob),a=new Anchor();a.href=mode==='wrong-anchor'?'blob:wrong':url;a.download=mode==='wrong-name'?'wrong.json':'new-world.mappo.json';a.click();status='Download prepared for revision 12.';}};}}});
 const restored=()=>{assert.equal(URL.createObjectURL,create);assert.equal(Anchor.prototype.click,originalClick);};
 try{
  const first=await nwReadMountedArchive({cameraOnly:true});assert.deepEqual(first.workspace.view.camera,live);assert(first.harness.archiveBytes>0);restored();
  const next=await nwReadMountedArchive({beforeSave:'focus'});assert.deepEqual(next.workspace.view.camera,{x:30,y:40,zoom:3});assert.deepEqual(next.project,{unchanged:true});restored();
  const frame=await nwCaptureCameraFrame(()=>nwReadMountedArchive({cameraOnly:true}),async()=>({x:0,y:0,width:800,height:600}));assert.deepEqual(frame.camera,live);assert.equal(downloads,0);assert.equal(saves,3);
  for(mode of ['throw','missing','wrong-anchor','wrong-name']){status='';await assert.rejects(()=>nwReadMountedArchive());restored();}
  mode='ok';live=null;await assert.rejects(()=>nwCaptureCameraFrame(()=>nwReadMountedArchive({cameraOnly:true}),async()=>({x:0,y:0,width:800,height:600})),/Invalid mounted camera frame/);restored();
 }finally{URL.createObjectURL=originalCreate;for(const [k,d]of saved)if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
});

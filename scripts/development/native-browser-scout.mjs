import {quickeningUiHtml,quickeningOptionsReferenceHtml} from './royal-memory-baseline.mjs';
import {unitedCityFixture} from './royal-connected-fixture.mjs';
// Swift Preview Scout: independent mounted smoke in both offline browsers.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {nwExpectedApiInventory,nwCaptureCameraFrame,nwFramePoint,nwExpectedEffectText,nwDc5Fixture} from './native-browser-helpers.mjs';
import {nwRenderPlan} from '../../src/native/preview-renderer.js';
import {nwAreaHandleLayout,nwBoundaryHandleLayout} from '../../src/native/preview-handles.js';
import {nwVertexGuide,nwPhysicalBoundarySide,nwExteriorGripLayout,nwBoundaryDisplacement} from '../../src/native/preview-vertices.js';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {qualifyRotationApi,verifyRotationWitnesses} from './native-browser-rotation.mjs';
import {verifyNativePreview} from './native-standalone.mjs';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {RC_COHORT,rcFixture} from './native-cartography-cohort.mjs';
const dir=new URL('../../artifacts/native-preview/',import.meta.url);
const manifest=await verifyNativePreview();
// Test-only oracle from the exact verified artifact. Never modify or upload
// the artifact, nor expose a host/mode switch in the mounted editor.
// JavaScript sort comparator counts are implementation-dependent; compare
// deterministic charged work within the same runtime, not Node vs browser.
const royalHtml=await readFile(new URL('mappo-new-world.html',dir),'utf8');
const royalBundleStart=royalHtml.lastIndexOf('<script>'),royalBundleEnd=royalHtml.lastIndexOf('</script>');
assert(royalBundleStart>=0&&royalBundleEnd>royalBundleStart);
const royalBundle=royalHtml.slice(royalBundleStart+'<script>'.length,royalBundleEnd),royalMount='\nnwMountPreview();\n})();';
assert(royalBundle.endsWith(royalMount));assert.equal(royalBundle.split(royalMount).length,2);
const royalOracleScript=royalBundle.slice(0,-royalMount.length)+`
globalThis.__royalRatificationOracle=({bytes,intent})=>['scan','adaptive-seal'].map(geometryMode=>{
 let n=0;const h=nwCreateEditorHost({geometryMode,entropy:()=>String(++n).padStart(32,'0')});
 h.open(new Uint8Array(bytes));const base=h.view().document.project;
 const ledger=nwCreateRoyalLedger(),r=ledger.observe(()=>h.previewRoad(intent)),reviewStages=ledger.stats().events;
 const out=ledger.observe(()=>h.applyMove(r,r.effects.map(e=>e.id))),applyStages=ledger.stats().events;
 return {base,review:r.work,apply:h.attemptWork().apply.spent,project:out.document.project,effects:r.effects,reviewStages,applyStages};
});
})();`;
const apiContract=JSON.parse(await readFile(new URL('../../docs/api/0.43.0/manifest.json',import.meta.url),'utf8'));
const inventory=nwExpectedApiInventory(apiContract),results=[],rotation=[],representative=[];
const mode=process.env.MAPPO_PREVIEW_MODE||'scout';
if(!['scout','vanguard-rotation'].includes(mode))throw Error('Invalid bounded browser mode');
// Detached diagnostic pages:instrumentation never edits the candidate artifact.
const quickeningOriginal=await readFile(new URL('mappo-new-world.html',dir),'utf8');
await writeFile(new URL('quickening-observed.html',dir),quickeningUiHtml(quickeningOriginal));
await writeFile(new URL('quickening-rebuilt.html',dir),quickeningOptionsReferenceHtml(quickeningUiHtml(quickeningOriginal)));
const quickeningUiResults=[];
async function quickeningBrowserProbe(browser,engine){
 for(const columns of [1,4]){
  const input=unitedCityFixture(128,{columns,admission:'grid'}),pair={browser:engine,columns,initialBuildings:1024,modes:{}},products={};
  for(const mode of columns===1?['quiet','observed','rebuilt']:['rebuilt','observed','quiet']){
   const p=await browser.newPage({viewport:{width:1600,height:900},offline:true}),faults=[],requests=[];p.on('pageerror',e=>faults.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
   try{
    await p.goto(new URL(mode==='quiet'?'mappo-new-world.html':mode==='observed'?'quickening-observed.html':'quickening-rebuilt.html',dir).href);await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
    await p.locator('#nw-open').setInputFiles({name:'quickening1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(input.bytes)});await p.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
    const result=await p.evaluate(async request=>{
     const api=window.Mappo,probe=window.__nwQuickeningUi,phases={},times={},frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     const measure=async(kind,run)=>{if(probe){probe.rows=[];probe.dropped=0;probe.enabled=true;}let value;try{const start=performance.now();value=run();times[kind]=performance.now()-start;await frame();phases[kind]=probe?{rows:[...probe.rows],dropped:probe.dropped}:null;return value;}finally{if(probe)probe.enabled=false;}};
     const optionRoots=['nw-entity','nw-road-start','nw-road-end'],initialOptions=new Map(optionRoots.map(id=>[id,new Map([...document.getElementById(id).children].map(o=>[o.value,o]))]));
     const checkOptions=()=>{
      const project=api.world.getSnapshot().project,entities=[...project.world.entities].sort((a,b)=>a.kind<b.kind?-1:a.kind>b.kind?1:a.id<b.id?-1:a.id>b.id?1:0);
      for(const id of optionRoots){const rows=id==='nw-entity'?[['','No selection'],...entities.map(e=>[e.id,e.kind+' · '+e.id.slice(e.id.lastIndexOf(':')+1)])]:[['','Choose junction'],...entities.filter(e=>e.kind==='junction').map(e=>[e.id,'Junction '+e.id.slice(e.id.lastIndexOf(':')+1)+' · '+e.geometry.position.x+', '+e.geometry.position.y])];
       const options=[...document.getElementById(id).children];if(JSON.stringify(options.map(o=>[o.value,o.textContent]))!==JSON.stringify(rows))throw Error('Quickening option semantics differ');
       if(!location.pathname.endsWith('quickening-rebuilt.html'))for(const o of options){const old=initialOptions.get(id).get(o.value);if(old&&o!==old)throw Error('Quickening discarded unchanged option');}
      }
     };
     await frame();const base=JSON.stringify(api.world.getSnapshot().project),history=api.edit.history();let r=await measure('firstReview',()=>api.edit.preview(request));
     if(JSON.stringify(api.world.getSnapshot().project)!==base)throw Error('Quickening Review mutated accepted city');api.edit.cancel(r.reviewId);await frame();
     if(JSON.stringify(api.edit.history())!==JSON.stringify(history))throw Error('Quickening Cancel changed history');
     r=await measure('repeatReview',()=>api.edit.preview(request));const applied=await measure('apply',()=>api.edit.apply(r.reviewId,r.effects.map(e=>e.id))),accepted=api.world.getSnapshot().project;checkOptions();
     await measure('undo',()=>api.edit.undo());const allocation=accepted.world.allocation,original=JSON.parse(base);original.world.allocation=allocation;
     if(JSON.stringify(api.world.getSnapshot().project)!==JSON.stringify(original))throw Error('Quickening Undo differs');checkOptions();
     await measure('redo',()=>api.edit.redo());if(JSON.stringify(api.world.getSnapshot().project)!==JSON.stringify(accepted))throw Error('Quickening Redo differs');checkOptions();
     return {times,phases,optionSemantics:true,project:accepted,effects:r.effects,work:applied.work,history:api.edit.history()};
    },input.requests.copy);
    products[mode]={project:result.project,effects:result.effects,work:result.work,history:result.history};pair.modes[mode]={times:result.times,phases:result.phases,optionSemantics:result.optionSemantics};
    if(mode!=='quiet'){for(const phase of Object.values(result.phases)){assert.equal(phase.dropped,0);assert(phase.rows.every(r=>r.success&&Number.isFinite(r.ms)&&r.ms>=0));}const apply=result.phases.apply.rows;assert.equal(apply.filter(r=>r.kind==='show').length,1);assert.equal(apply.filter(r=>r.kind==='inspectSelection').length,1);assert(apply.some(r=>r.kind==='paintScene'));}
    assert.deepEqual(faults,[]);assert.deepEqual(requests,[]);
   }finally{await p.close();}
  }
  assert.deepEqual(products.observed,products.quiet,'UI observation changed exact project,work,effects or history');assert.deepEqual(products.rebuilt,products.quiet,'Option reconciliation changed exact project,work,effects or history');pair.exactParity=true;quickeningUiResults.push(pair);console.log('ROYAL_QUICKENING_UI '+JSON.stringify(pair));
 }
}
for(const engine of [chromium,firefox]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true});
  page.setDefaultTimeout(15000);
  const errors=[],network=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  await page.goto(new URL('mappo-new-world.html',dir).href);
  assert.deepEqual(errors,[]);
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const get=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert(await get('nw-auto-commit-gesture').isChecked());
  // Retain manual-review coverage in historical pointer witnesses.
  await get('nw-auto-commit-gesture').uncheck();
  await get('nw-all-controls').click();
  assert.match(await get('nw-counts').textContent(),/7 roads · 24 buildings · 24 parcels/);
  const pixels=await page.evaluate(()=>{
   const c=document.getElementById('nw-map'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
   for(let i=0;i<d.length;i+=400)colors.add([d[i],d[i+1],d[i+2]].join(','));
   return colors.size;
  });
  assert(pixels>=4);
  const surface=await page.evaluate(({methods,capabilities})=>{
   const a=window.Mappo;
   return {apiVersion:a.apiVersion,schemaVersion:a.schemaVersion,diagnosticVersion:a.diagnosticVersion,frozen:Object.isFrozen(a),
    methods:methods.every(n=>{const [group,key]=n.split('.');return typeof a[group]?.[key]==='function';}),
    capabilities:capabilities.every(n=>a.capabilities.includes(n))};
  },inventory);
  assert.deepEqual(surface,{apiVersion:apiContract.apiVersion,schemaVersion:apiContract.schemaVersion,diagnosticVersion:apiContract.diagnosticVersion,frozen:true,methods:true,capabilities:true});
  const base=await snapshot(),pending=page.waitForEvent('download');
  await get('nw-save').click();
  const saved=await readFile(await (await pending).path()),archive=JSON.parse(saved.toString('utf8'));
  assert.equal(archive.project.schemaVersion,12);
  assert.deepEqual(nwCanonicalWorldBytes(archive.project),nwCanonicalWorldBytes(base.project));
  await page.evaluate(()=>{
   const a=window.Mappo,p=a.world.getEntities('parcel')[0];
   window.__scoutParcel=p.id;
   const r=a.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0});
   if(!r.requiresConsent||r.strategy!=='direct')throw Error('Scout expected direct consent-bound review');
  });
  assert.deepEqual(await snapshot(),base);
  assert(await get('nw-apply').isEnabled());
  await get('nw-cancel').click();assert.deepEqual(await snapshot(),base);
  // Capture the actual rejected public request, not the accepted pose or
  // a guessed transform reconstructed from the map.
  {
   const id=base.project.world.entities.find(e=>e.kind==='building').id;
   const q={operation:'scale',mode:'resize',targetIds:[id],factor:100};
   const code=await page.evaluate(q=>{try{window.Mappo.edit.preview(q);return 'accepted';}catch(e){return e.diagnostic?.code;}},q);
   assert(code&&code!=='accepted');
   const capture=JSON.parse(await get('nw-failed-request').inputValue());
   assert.equal(capture.request.operation,'scale');assert.equal(capture.request.factor,100);assert.deepEqual(capture.request.targetIds,[id]);
   assert.equal(capture.revision,base.revision);assert.equal(capture.worldId,base.project.world.id);assert.equal(capture.diagnostic.code,code);
   assert(await get('nw-diagnostic-advice').isVisible());assert((await get('nw-diagnostic-advice').textContent()).trim().length>0);
   const reportedIds=capture.diagnostic.affectedRecordIds,shown=await get('nw-diagnostic-evidence').locator('li').allTextContents();
   assert.equal(shown.length,reportedIds.length);for(const id of reportedIds)assert(shown.some(s=>s.includes(id)));
   assert.equal(await get('nw-diagnostic-evidence-empty').isVisible(),reportedIds.length===0);
   assert.deepEqual(await snapshot(),base);assert(await get('nw-apply').isDisabled());
   await get('nw-map').focus();await page.keyboard.press('Escape');
   assert.equal(await get('nw-failed-request').inputValue(),'');assert(await get('nw-failed-request-panel').isHidden());
   console.log('ROYAL_FAILED_REQUEST '+JSON.stringify({engine:engine.name(),exactIntent:true,revision:true,diagnostic:true,immutable:true,clear:true}));
  }
  // Freedom of Interaction: selecting another accepted object or switching
  // tools cancels the old token, while zoom and reselecting the active tool
  // preserve it. No automatic publication or history change.
  {
   const h=await page.evaluate(()=>window.Mappo.edit.history());
   const ids=base.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id);
   await get('nw-tool-select').click();
   const review=async()=>page.evaluate(id=>window.Mappo.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),ids[0]);
   const stale=async r=>{assert.equal(await page.evaluate(r=>{try{window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));return 'accepted';}catch(e){return e.diagnostic?.code;}},r),'STALE_REVIEW');};
   const first=await review();await get('nw-tool-select').click();assert(await get('nw-apply').isEnabled());
   await get('nw-zoom-in').click();assert(await get('nw-apply').isEnabled());
   await get('nw-entity').selectOption(ids[1]);assert.equal(await get('nw-selected-id').textContent(),ids[1]);assert(await get('nw-apply').isDisabled());await stale(first);
   const second=await review();await get('nw-tool-land').click();assert(await get('nw-apply').isDisabled());await stale(second);
   const third=await review();await get('nw-clear').click();assert(await get('nw-apply').isDisabled());await stale(third);
   assert.deepEqual(await snapshot(),base);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),h);
   await get('nw-tool-select').click();await get('nw-fit').click();
   console.log('ROYAL_FREEDOM '+JSON.stringify({engine:engine.name(),selection:true,toolSwitch:true,clear:true,sameToolPreserved:true,zoomPreserved:true,staleRejected:true,historyUnchanged:true}));
  }
  {
   const id=base.project.world.entities.find(e=>e.kind==='parcel').id,h=await page.evaluate(()=>window.Mappo.edit.history());
   await get('nw-kind').selectOption('parcel');await get('nw-entity').selectOption(id);await get('nw-tool-select').click();
   const pending=await page.evaluate(id=>window.Mappo.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),id);
   const press=async key=>{await get('nw-map').focus();await page.keyboard.press(key);};
   await press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'points');assert.equal(await get('nw-tool-vertices').getAttribute('aria-pressed'),'true');
   assert.equal(await get('nw-selected-id').textContent(),id);assert(await get('nw-apply').isDisabled());
   assert.equal(await page.evaluate(r=>{try{window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id));return 'accepted';}catch(e){return e.diagnostic?.code;}},pending),'STALE_REVIEW');
   await press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'off');assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');assert.equal(await get('nw-selected-id').textContent(),id);
   await press('v');await press('Escape');assert.equal(await get('nw-vertex-mode').inputValue(),'off');assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
   await get('nw-preferences').evaluate(el=>{el.open=true;});
   await get('nw-pref-vertices').fill('b');await get('nw-pref-pivot').fill('g');await get('nw-pref-save').click();
   assert.equal(await get('nw-pref-vertices').inputValue(),'b');
   await press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'off');await press('b');assert.equal(await get('nw-vertex-mode').inputValue(),'points');
   await press('b');assert.equal(await get('nw-vertex-mode').inputValue(),'off');
   await get('nw-pivot-mode').selectOption('custom');await press('g');assert.equal(await get('nw-pivot-mode').inputValue(),'center');
   await get('nw-pref-vertices').focus();await page.keyboard.press('b');assert.equal(await get('nw-vertex-mode').inputValue(),'off');
   await get('nw-pref-reset').click();await get('nw-preferences').evaluate(el=>{el.open=false;});
   assert.equal(await get('nw-pref-vertices').inputValue(),'v');assert.deepEqual(await snapshot(),base);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),h);
   await get('nw-tool-select').click();
   console.log('ROYAL_VERTEX_SHORTCUT '+JSON.stringify({engine:engine.name(),toggle:true,restoreTool:true,selection:true,staleRejected:true,escape:true,customBinding:true,inputSafety:true,historyUnchanged:true}));
  }
  await page.evaluate(()=>window.Mappo.edit.preview({operation:'translate',targetId:window.__scoutParcel,dx:1,dy:0}));
  await get('nw-apply').click();
  const moved=await snapshot();
  assert.equal(moved.revision,base.revision+1);assert.notDeepEqual(moved.project,base.project);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,base.project);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,moved.project);
  await get('nw-open').setInputFiles({name:'native-scout.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const restored=await snapshot();
  assert.deepEqual(nwCanonicalWorldBytes(restored.project),nwCanonicalWorldBytes(base.project));
  await get('nw-open').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"format":1,"format":2}')});
  await page.waitForFunction(()=>document.getElementById('nw-status').dataset.error==='true');
  assert.deepEqual(await snapshot(),restored);
  // RP-2 mounted local Vault: actual storage and explicit restore, with
  // accepted-only archive, previous generation and corrupted newest fallback.
  const vaultKeys=['mappo.native.recovery.v1','mappo.native.recovery.alternate.v2'];
  const vaultAvailable=await page.evaluate(()=>{try{localStorage.setItem('mappo-vault-probe','1');localStorage.removeItem('mappo-vault-probe');return true;}catch{return false;}});
  if(vaultAvailable){
   const slots=()=>page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),vaultKeys);
   await page.evaluate(keys=>keys.forEach(k=>localStorage.removeItem(k)),vaultKeys);
   await get('nw-recovery-enable').evaluate(el=>{el.closest('details').open=true;});
   await get('nw-recovery-enable').check();
   await page.waitForFunction(()=>document.getElementById('nw-recovery-status').textContent.includes('checkpoint saved'));
   const old=await slots();assert(old[0]&&!old[1]);
   const vaultBase=await snapshot(),vaultParcel=vaultBase.project.world.entities.find(e=>e.kind==='parcel');
   const move={operation:'translate',targetId:vaultParcel.id,dx:1,dy:0};
   const vp=await page.evaluate(q=>window.Mappo.edit.preview(q),move);assert.deepEqual(await slots(),old);assert.deepEqual(await snapshot(),vaultBase);
   await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),vp);
   const accepted=await snapshot();
   await page.evaluate(q=>window.Mappo.edit.preview(q),move);
   await page.waitForFunction(keys=>keys.every(k=>localStorage.getItem(k)),vaultKeys);
   const two=await slots();assert.equal(two[0],old[0]);assert(two[1].startsWith('mappo-recovery-v2:2\n'));
   const savedAccepted=JSON.parse(two[1].slice(two[1].indexOf('\n')+1));
   assert.deepEqual(nwCanonicalWorldBytes(savedAccepted.project),nwCanonicalWorldBytes(accepted.project));assert.deepEqual(await snapshot(),accepted);
   await get('nw-cancel').click();
   await get('nw-recovery-previous').click();assert.match(await get('nw-recovery-status').textContent(),/Confirm/);assert.deepEqual(await snapshot(),accepted);
   await get('nw-recovery-consent').check();await get('nw-recovery-previous').click();
   assert.match(await get('nw-recovery-status').textContent(),/Previous checkpoint restored/);assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(vaultBase.project));assert.deepEqual(await slots(),two);
   await get('nw-recovery-consent').check();await get('nw-recovery-restore').click();
   assert.match(await get('nw-recovery-status').textContent(),/Latest checkpoint restored/);assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(accepted.project));assert.deepEqual(await slots(),two);
   await page.evaluate(k=>localStorage.setItem(k,'corrupt newest'),vaultKeys[1]);
   await get('nw-recovery-consent').check();await get('nw-recovery-restore').click();
   assert.match(await get('nw-recovery-status').textContent(),/surviving checkpoint/);assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(vaultBase.project));
   const survivor=await snapshot();await page.evaluate(k=>localStorage.setItem(k,'corrupt previous'),vaultKeys[0]);
   await get('nw-recovery-consent').check();await get('nw-recovery-restore').click();
   assert.match(await get('nw-recovery-status').textContent(),/Recovery refused/);assert.deepEqual(await snapshot(),survivor);
   await get('nw-recovery-clear').click();assert.deepEqual(await slots(),[null,null]);assert(!(await get('nw-recovery-enable').isChecked()));
   await get('nw-open').setInputFiles({name:'rp2-portable-backup.mappo.json',mimeType:'application/json',buffer:saved});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(base.project));
   await get('nw-recovery-enable').evaluate(el=>{el.closest('details').open=false;});
  }
  console.log('ROYAL_VAULT_MOUNTED '+JSON.stringify({engine:engine.name(),storageAvailable:vaultAvailable,previous:vaultAvailable,latest:vaultAvailable,corruptFallback:vaultAvailable,acceptedOnly:vaultAvailable,portableIndependent:vaultAvailable}));
  // RL-1: mounted creation, independent reshape and populated retirement.
  if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
  const landsBase=await snapshot();
  await get('nw-land-operation').selectOption('settlement-create');
  for(const [id,v] of [['nw-land-minx',5000],['nw-land-miny',5000],['nw-land-maxx',5100],['nw-land-maxy',5100]])await get(id).fill(String(v));
  await get('nw-land-preview').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),landsBase);
  await get('nw-apply').click();const landsCreated=await snapshot(),newSettlement=landsCreated.project.world.entities.find(e=>e.kind==='settlement'&&!landsBase.project.world.entities.some(x=>x.id===e.id));
  assert(newSettlement);assert.equal(landsCreated.project.world.id,landsBase.project.world.id);
  assert.deepEqual(landsCreated.project.world.entities.filter(e=>e.id!==newSettlement.id),landsBase.project.world.entities);assert.deepEqual(landsCreated.project.world.relations,landsBase.project.world.relations);
  const ls=await page.evaluate(id=>window.Mappo.edit.preview({operation:'container-reshape',targetId:id,minX:4990,minY:4990,maxX:5120,maxY:5120}),newSettlement.id);
  await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),ls);
  const landsReshaped=await snapshot();assert.notDeepEqual(landsReshaped.project.world.entities.find(e=>e.id===newSettlement.id),newSettlement);
  // P8A: existing empty-settlement retirement through the ordinary Delete key.
  await get('nw-kind').selectOption('settlement');await get('nw-entity').selectOption(newSettlement.id);await get('nw-tool-select').click();
  assert(await get('nw-retire').isEnabled());await get('nw-map').focus();await page.keyboard.press('Delete');
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/delete territory.*preserve members/);
  assert.deepEqual(await snapshot(),landsReshaped);await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),landsReshaped);
  await get('nw-map').focus();await page.keyboard.press('Delete');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await page.keyboard.press('e');
  assert.deepEqual((await snapshot()).project.world.entities,landsBase.project.world.entities);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,landsReshaped.project);await get('nw-redo').click();assert.deepEqual((await snapshot()).project.world.entities,landsBase.project.world.entities);
  const originalRegion=landsBase.project.world.entities.find(e=>e.kind==='region'),incident=landsBase.project.world.relations.filter(r=>r.sourceId===originalRegion.id||r.targetId===originalRegion.id);
  assert(incident.length>0);
  await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(originalRegion.id);
  assert(await get('nw-retire').isEnabled());await get('nw-retire').click();
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/preserve members/);
  const listed=(await get('nw-effects').textContent()).split('\n').filter(Boolean).map(s=>s.split(' ').at(-1)).sort();
  assert.deepEqual(listed,[originalRegion.id,...incident.map(r=>r.id)].sort());
  const populatedBefore=await snapshot();await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),populatedBefore);
  const rr=await page.evaluate(id=>window.Mappo.edit.preview({operation:'container-retire',targetId:id}),originalRegion.id);
  assert.deepEqual(rr.effects.map(e=>e.id).sort(),[originalRegion.id,...incident.map(r=>r.id)].sort());
  await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),rr);
  const landsRetired=await snapshot();assert.deepEqual(landsRetired.project.world.entities,landsBase.project.world.entities.filter(e=>e.id!==originalRegion.id));
  assert.deepEqual(landsRetired.project.world.relations,landsBase.project.world.relations.filter(r=>!incident.some(x=>x.id===r.id)));
  console.log('ROYAL_HOUSEKEEPING '+JSON.stringify({engine:engine.name(),settlementDeleteKey:true,regionInspector:true,exactEffects:true,cancel:true,membersPreserved:true}));
  const boundaryBase=await snapshot(),polygons=[{outer:[{x:5000,y:5000},{x:5100,y:5000},{x:5100,y:5100},{x:5050,y:5050},{x:5000,y:5100}],holes:[[{x:5010,y:5010},{x:5010,y:5020},{x:5020,y:5020},{x:5020,y:5010}]]},{outer:[{x:5200,y:5000},{x:5220,y:5000},{x:5220,y:5020},{x:5200,y:5020}],holes:[]}];
  await get('nw-land-operation').selectOption('settlement-create-polygon');
  await get('nw-land-polygons').fill(JSON.stringify(polygons));await get('nw-land-preview').click();
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),boundaryBase);
  await get('nw-apply').click();const boundaryCreated=await snapshot(),polySettlement=boundaryCreated.project.world.entities.find(e=>!boundaryBase.project.world.entities.some(x=>x.id===e.id));
  assert.deepEqual(polySettlement.geometry.polygons,polygons);
  const edited=structuredClone(polygons);edited[1].outer[1].x+=5;edited[1].outer[2].x+=5;
  const br=await page.evaluate(q=>window.Mappo.edit.preview(q),{operation:'container-reshape-polygon',targetId:polySettlement.id,polygons:edited});
  await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),br);
  const boundaryEdited=await snapshot();assert.deepEqual(boundaryEdited.project.world.entities.find(e=>e.id===polySettlement.id).geometry.polygons,edited);
  assert.deepEqual(boundaryEdited.project.world.relations,boundaryBase.project.world.relations);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,boundaryCreated.project);await get('nw-redo').click();assert.deepEqual((await snapshot()).project,boundaryEdited.project);
  // Undo and redo advance revision even when the restored project is identical.
  const censusBase=await snapshot();assert.deepEqual(censusBase.project,boundaryEdited.project);assert.equal(censusBase.revision,boundaryEdited.revision+2);
  const census=await page.evaluate(id=>window.Mappo.world.getLandCensus(id),polySettlement.id);
  assert.equal(census.revision,censusBase.revision);assert.equal(census.counts.occupied,0);
  const censusPicker=get('nw-selection-picker');
  if((await censusPicker.getAttribute('open'))===null)await censusPicker.locator('summary').click();
  await get('nw-kind').selectOption('settlement');await get('nw-entity').selectOption(polySettlement.id);
  await page.locator('[data-nw-census="query"]').click();assert.match(await get('nw-details').textContent(),/0 occupying buildings/);
  assert.deepEqual(await snapshot(),censusBase);console.log('ROYAL_CENSUS '+JSON.stringify({engine:engine.name(),acceptedRevision:true,readOnly:true,inspector:true}));
  const surveyBase=await snapshot(),surveySource=surveyBase.project.world.entities.find(e=>e.kind==='parcel');
  await get('nw-kind').selectOption('parcel');await get('nw-entity').selectOption(surveySource.id);
  await page.locator('[data-nw-admin="kind"]').selectOption('member-of');await page.locator('[data-nw-admin="destination"]').selectOption(polySettlement.id);
  await page.locator('[data-nw-admin="attach"]').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),surveyBase);
  await get('nw-apply').click();const surveyAttached=await snapshot(),link=surveyAttached.project.world.relations.find(r=>!surveyBase.project.world.relations.some(x=>x.id===r.id));
  assert.equal(link.kind,'member-of');assert.equal(link.sourceId,surveySource.id);assert.equal(link.targetId,polySettlement.id);assert.deepEqual(surveyAttached.project.world.entities,surveyBase.project.world.entities);
  const detach=await page.evaluate(relationId=>window.Mappo.edit.preview({operation:'admin-detach',relationId}),link.id);await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),detach);
  assert.deepEqual((await snapshot()).project.world.relations,surveyBase.project.world.relations);
  const pairCreate=await page.evaluate(()=>window.Mappo.edit.preview({operation:'land-create',minX:6000,minY:6000,maxX:6040,maxY:6020}));
  const pairId=pairCreate.effects.find(e=>e.kind==='parcel').id;await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),pairCreate);
  const pairSplit=await page.evaluate(targetId=>window.Mappo.edit.preview({operation:'land-split',targetId,axis:'x',cut:6020}),pairId);
  const pairOther=pairSplit.effects.find(e=>e.kind==='parcel'&&e.action==='create').id;await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),pairSplit);
  const pairBase=await snapshot();await get('nw-kind').selectOption('parcel');await get('nw-entity').selectOption(pairId);
  await page.locator('[data-nw-land-pair="other"]').selectOption(pairOther);await page.locator('[data-nw-land-pair="cut"]').fill('6025');await page.locator('[data-nw-land-pair="land-shared-edge"]').click();
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),pairBase);await get('nw-apply').click();
  const pairShift=await snapshot();assert.equal(Math.max(...pairShift.project.world.entities.find(e=>e.id===pairId).geometry.polygons[0].outer.map(p=>p.x)),6025);
  const pairMerge=await page.evaluate(q=>window.Mappo.edit.preview(q),{operation:'land-merge',targetId:pairId,otherId:pairOther});
  await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),pairMerge);
  const pairMerged=await snapshot();assert(!pairMerged.project.world.entities.some(e=>e.id===pairOther));assert.deepEqual(pairMerged.project.world.entities.filter(e=>e.id!==pairId),pairBase.project.world.entities.filter(e=>![pairId,pairOther].includes(e.id)));
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,pairShift.project);await get('nw-redo').click();assert.deepEqual((await snapshot()).project,pairMerged.project);
  console.log('ROYAL_SURVEYORS_LAND '+JSON.stringify({engine:engine.name(),sharedEdge:true,merge:true,contentsPreserved:true,apiParity:true,undoRedo:true}));
  console.log('ROYAL_SURVEYORS_ADMIN '+JSON.stringify({engine:engine.name(),attach:true,detach:true,contentsPreserved:true,apiParity:true}));
  await get('nw-kind').selectOption('auto');
  console.log('ROYAL_BOUNDARIES '+JSON.stringify({engine:engine.name(),concave:true,holes:true,multipart:true,apiParity:true,undoRedo:true}));
  await get('nw-open').setInputFiles({name:'rl1-restore.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  console.log('ROYAL_NEW_SETTLEMENTS '+JSON.stringify({engine:engine.name(),secondSettlement:true,farBoundary:true,populatedRetirement:true,contentsPreserved:true,undoRedo:true,apiParity:true}));
  // U-09B3: mounted editor policy parity, isolated from the rotation cohort.
  const checkbox=get('nw-allow-access-loss'),panel=get('nw-connectivity-review');
  assert.equal(await checkbox.isChecked(),false);
  const building=await page.evaluate(()=>window.Mappo.world.getEntities('building').find(e=>e.payload.functionalClass==='access-required'));
  const picker=get('nw-selection-picker');
  if((await picker.getAttribute('open'))===null)await picker.locator('summary').click();
  await get('nw-kind').selectOption('building');
  await get('nw-entity').selectOption(building.id);
  await get('nw-unified').check();
  await checkbox.check();
  const unchanged=await snapshot();
  const reviewed=async(label,pattern=/Permissive recovery|Access loss/)=>{
   assert(await get('nw-apply').isEnabled(),label+': '+await get('nw-status').textContent());
   assert.match(await panel.textContent(),pattern,label);
   assert.deepEqual(await snapshot(),unchanged,label+' changed accepted state');
   await get('nw-cancel').click();assert(await panel.isHidden());
  };
  await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
  await reviewed('numeric move');
  await get('nw-nudge-step').fill('1');await get('nw-map').focus();await page.keyboard.press('ArrowRight');
  await reviewed('keyboard move');
  await get('nw-angle').fill('90');await get('nw-rotate').click();
  await reviewed('numeric rotation');
  await get('nw-scale-factor').fill('0.75');await get('nw-resize').click();
  await reviewed('numeric resize');
  await page.evaluate(id=>window.Mappo.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),building.id);
  await reviewed('external API remains strict',/Strict connectivity preservation/);
  await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert(await get('nw-apply').isEnabled());
  await checkbox.uncheck();assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),unchanged);
  // Explicit access-service buttons must not inherit the permissive edit flag.
  await page.locator('[data-nw-access-service="access-disconnect"]').click();
  await reviewed('explicit disconnect',/Explicit disconnect/);
  await page.locator('[data-nw-access-service="access-regenerate-transfer"]').click();
  await reviewed('explicit regenerate and transfer',/Regenerate access.*No direct rules to transfer/);
  // B3B: the policy and review outcome must be usable without Advanced tools.
  await get('nw-all-controls').click();
  assert(await checkbox.isVisible(),'connectivity policy must be visible in the compact workbench');
  await checkbox.check();
  await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert(await panel.isVisible(),'connectivity outcome must be visible beside Apply');
  await reviewed('compact workbench move');
  await checkbox.uncheck();
  await get('nw-all-controls').click();
  await get('nw-kind').selectOption('parcel');
  const parcel=await page.evaluate(()=>window.Mappo.world.getEntities('parcel')[0]);
  await get('nw-entity').selectOption(parcel.id);
  await checkbox.check();
  await get('nw-vertex-mode').selectOption('insert');
  await get('nw-vertex-index').selectOption('e:0:0:0');
  await get('nw-vertex-fraction').fill('0.5');
  await get('nw-vertex-insert').click();
  await reviewed('vertex insertion');
  await get('nw-vertex-mode').selectOption('off');
  await checkbox.uncheck();
  await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(building.id);
  const connected=()=>page.evaluate(id=>window.Mappo.world.getSnapshot().project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===id),building.id);
  assert(await connected());
  const nextDisconnected=get('nw-next-disconnected');assert.equal(await nextDisconnected.getAttribute('data-count'),'0');assert(await nextDisconnected.isDisabled());
  await page.locator('[data-nw-access-service="access-disconnect"]').click();
  assert(await nextDisconnected.isDisabled());
  assert.match(await panel.textContent(),/Explicit disconnect.*Access paths: 1 retired/);assert.equal(await panel.getAttribute('data-loss'),'true');assert(await get('nw-apply').isEnabled());
  assert.deepEqual(await snapshot(),unchanged);
  await get('nw-apply').click();assert.equal(await connected(),false);
  assert.match(await get('nw-details').textContent(),/Disconnected/);
  const disconnected=await snapshot();
  assert.equal(await nextDisconnected.getAttribute('data-count'),'1');assert(await nextDisconnected.isEnabled());
  await get('nw-clear').click();await nextDisconnected.click();assert.equal(await get('nw-selected-id').textContent(),building.id);assert.deepEqual(await snapshot(),disconnected);
  await page.locator('[data-nw-access-service="access-reconnect"]').click();
  assert.match(await panel.textContent(),/Reconnect access.*Access paths: 1 created/);assert.equal(await panel.getAttribute('data-loss'),'false');assert(await get('nw-apply').isEnabled());
  assert.deepEqual(await snapshot(),disconnected);
  await get('nw-apply').click();assert(await connected());
  const reconnected=(await snapshot()).project,allocation=reconnected.world.allocation;
  assert.equal(await nextDisconnected.getAttribute('data-count'),'0');assert(await nextDisconnected.isDisabled());
  // History restores records, not spent identities. The three newly
  // allocated access records must never be recycled after undo.
  const priorAllocation=unchanged.project.world.allocation;
  assert.deepEqual(allocation,{...priorAllocation,namespaces:priorAllocation.namespaces.map(n=>({...n,highWater:n.highWater+3}))});
  const withAllocation=project=>({...project,world:{...project.world,allocation}});
  await get('nw-undo').click();assert.equal(await connected(),false);
  assert.deepEqual((await snapshot()).project,withAllocation(disconnected.project));assert.equal(await nextDisconnected.getAttribute('data-count'),'1');
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,withAllocation(unchanged.project));
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,withAllocation(disconnected.project));
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,reconnected);
  console.log('NATIVE_EDITOR_CONNECTIVITY_LIFECYCLE '+JSON.stringify({engine:engine.name(),compactPolicy:true,compactReview:true,vertexInsert:true,disconnectApply:true,reconnectApply:true,undo:true}));
  console.log('NATIVE_EDITOR_CONNECTIVITY '+JSON.stringify({engine:engine.name(),numericMove:true,keyboardMove:true,rotation:true,resize:true,strictApi:true,preferenceCancels:true,disconnect:true,regenerateTransfer:true}));
  // B3C: real pointer input in the same bounded offline Scout. Reopen the
  // known accepted seed-42 archive, independent of the lifecycle history.
  await get('nw-open').setInputFiles({name:'pointer.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(building.id);
  await get('nw-tool-select').click();
  await get('nw-transform-guides').check();
  await get('nw-pivot-mode').selectOption('center');
  await get('nw-scale-space').selectOption('world');
  await get('nw-geometry-snap').selectOption('off');
  await get('nw-live-snap').uncheck();
  await get('nw-drag-axis').selectOption('free');
  await get('nw-unified').check();
  await checkbox.check();
  const admin=get('nw-administration'),wasOpen=await admin.evaluate(e=>e.open);
  if(!wasOpen)await admin.locator(':scope > summary').click();
  await get('nw-focus-selection').click();
  if(!wasOpen)await admin.locator(':scope > summary').click();
  await get('nw-zoom-out').click();await get('nw-zoom-out').click();
  const pointerBase=await snapshot(),render=nwRenderPlan(pointerBase.project);
  const frame=await nwCaptureCameraFrame(async()=>{
   const event=page.waitForEvent('download');await get('nw-save').click();
   return JSON.parse((await readFile(await (await event).path())).toString('utf8'));
  },()=>get('nw-map').boundingBox());
  const layout=nwAreaHandleLayout(render,[building.id],frame.camera,frame.rect.width,frame.rect.height);
  assert(layout);
  const center=nwFramePoint(frame,layout.pivot);
  const screen=h=>({x:frame.rect.x+h.x,y:frame.rect.y+h.y});
  // D2/D3: grab outside the former 9px pivot hit area, then reset.
  const pivotStart={x:center.x+11,y:center.y},pivotEnd={x:pivotStart.x+18,y:pivotStart.y-12};
  const pivotHistory=await page.evaluate(()=>window.Mappo.edit.history());
  await page.mouse.move(pivotStart.x,pivotStart.y);
  await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('double-click to reset'));
  await page.mouse.down();await page.mouse.move(pivotEnd.x,pivotEnd.y,{steps:4});await page.mouse.up();
  assert.equal(await get('nw-pivot-mode').inputValue(),'custom');
  const px=Number(await get('nw-pivot-x').inputValue()),py=Number(await get('nw-pivot-y').inputValue());
  assert(Math.abs(px-layout.pivot.x-18/frame.camera.zoom)<1e-6);assert(Math.abs(py-layout.pivot.y-12/frame.camera.zoom)<1e-6);
  await get('nw-map').focus();await page.keyboard.press('p');
  assert.equal(await get('nw-pivot-mode').inputValue(),'center');
  assert.deepEqual(await snapshot(),pointerBase);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),pivotHistory);
  console.log('ROYAL_PIVOT '+JSON.stringify({engine:engine.name(),expandedCapture:true,drag:true,reset:true,hoverHelp:true,historyUnchanged:true}));
  const drag=async(from,to,label,move=false,strict=false)=>{
   assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',from),label+' grip obscured');
   await get('nw-map').focus();
   if(move)await page.keyboard.down('q');
   try{
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/,label);
    assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),pointerBase);
    await page.mouse.up();
   }finally{if(move)await page.keyboard.up('q');}
   assert(await get('nw-apply').isEnabled(),label+': '+await get('nw-status').textContent());
   if(strict)assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);else assert.match(await panel.textContent(),/Permissive recovery|Access loss/,label);
   assert.deepEqual(await snapshot(),pointerBase);
   await get('nw-cancel').click();assert.deepEqual(await snapshot(),pointerBase);
  };
  await get('nw-auto-commit-gesture').check(); // permissive/collateral pointer reviews must still wait for E
  const movePixels=Math.max(6,frame.camera.zoom);
  await drag(center,{x:center.x+movePixels,y:center.y},'Q drag',true);
  assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
  for(const old of ['move','rotate','scale'])assert.equal(await page.locator('#nw-tool-'+old).count(),0);
  console.log('ROYAL_UNIFIED_Q '+JSON.stringify({engine:engine.name(),oneEditMode:true,liveImmutable:true,explicitCollateralConsent:true}));
  assert.deepEqual(layout.handles.filter(h=>h.kind==='rotate').map(h=>h.corner),['ne']);
  const rotate=screen(layout.handles.find(h=>h.kind==='rotate'&&h.corner==='ne'));
  await drag(rotate,{x:center.x+(rotate.y-center.y),y:center.y-(rotate.x-center.x)},'rotation grip');
  const scale=screen(layout.handles.find(h=>h.kind==='scale'&&h.corner==='se'));
  await drag(scale,{x:center.x+(scale.x-center.x)*.75,y:center.y+(scale.y-center.y)*.75},'resize corner',false,true);
  // F2: create a genuine pending translation with the same physical
  // Q-drag used above, then hit the translated preview's scale handle.
  // The next gesture starts from the accepted building, not its draft.
  await get('nw-map').focus();await page.keyboard.down('q');
  try{await page.mouse.move(center.x,center.y);await page.mouse.down();await page.mouse.move(center.x+movePixels,center.y,{steps:5});await page.mouse.up();}
  finally{await page.keyboard.up('q');}
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
  const oldEffects=await get('nw-effects').textContent(),dx=Number(await get('nw-dx').inputValue()),dy=Number(await get('nw-dy').inputValue());
  assert(dx||dy);
  const movedScale={x:scale.x+dx*frame.camera.zoom,y:scale.y-dy*frame.camera.zoom};
  // A plain click on the pending handle is not a new edit.
  assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',movedScale));
  await page.mouse.click(movedScale.x,movedScale.y);assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),oldEffects);
  await page.mouse.move(movedScale.x,movedScale.y);await page.mouse.down();
  await page.mouse.move(movedScale.x+(center.x-scale.x)*.25,movedScale.y+(center.y-scale.y)*.25,{steps:5});
  assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),pointerBase);
  await page.mouse.up();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
  assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);
  assert.deepEqual(await snapshot(),pointerBase);await get('nw-cancel').click();assert.deepEqual(await snapshot(),pointerBase);
  console.log('ROYAL_FREEDOM_HANDLES '+JSON.stringify({engine:engine.name(),clickPreserved:true,translationToResize:true,acceptedImmutable:true,cancel:true}));
  await get('nw-auto-commit-gesture').uncheck();await checkbox.uncheck();
  console.log('NATIVE_EDITOR_CONNECTIVITY_POINTER '+JSON.stringify({engine:engine.name(),qDrag:true,rotationGrip:true,resizeCorner:true,liveImmutable:true,cancel:true}));
  // Instruments IV: world numeric scaling must not hide rotated physical
  // boundary handles. Use an accepted quarter-turn and a short corner
  // contraction on its non-frontage side; review then cancel.
  {
   const q={operation:'rotate',targetIds:[building.id],angleDegrees:90};
   await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},q);
   const before=await snapshot(),b=before.project.world.entities.find(e=>e.id===building.id),angle=b.geometry.transform.rotation;
   assert(angle!==0);assert.equal(await get('nw-scale-space').inputValue(),'world');
   const f=await nwCaptureCameraFrame(async()=>{const event=page.waitForEvent('download');await get('nw-save').click();return JSON.parse((await readFile(await (await event).path())).toString('utf8'));},()=>get('nw-map').boundingBox());
   const rotated=nwBoundaryHandleLayout(nwRenderPlan(before.project),[building.id],f.camera,f.rect.width,f.rect.height,null,angle);
   const grip=rotated.handles.find(h=>h.kind==='scale'&&h.corner==='ne'),from={x:f.rect.x+grip.x,y:f.rect.y+grip.y};
   const c=Math.cos(angle),s=Math.sin(angle),dx=-.25*c+.25*s,dy=-.25*s-.25*c;
   const to={x:from.x+dx*f.camera.zoom,y:from.y-dy*f.camera.zoom};
   // Ensure the physical pointer exceeds the gesture threshold without
   // imposing a larger geometry change on a tightly served fixture.
   await get('nw-map').focus();
   await page.mouse.move(from.x,from.y);await page.mouse.down();
   await page.mouse.move(from.x+12,from.y+12,{steps:4});
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),before);
   await page.keyboard.press('Escape');await page.mouse.up();assert.deepEqual(await snapshot(),before);assert(await get('nw-apply').isDisabled());
   console.log('ROYAL_ROTATED_BOUNDARY '+JSON.stringify({engine:engine.name(),worldNumericSpace:true,automaticLocalGrip:true,liveImmutable:true,cancel:true}));
  }
  // CW-4: one mounted served bent road with an unequal-width continuation.
  // Use the qualified seed-42 public API fixture, not a random city corpus.
  await get('nw-preset').selectOption('small');await get('nw-seed').fill('42');await get('nw-generate').click();
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');
  const cw=await page.evaluate(()=>{
   const a=window.Mappo,archive=JSON.parse(a.world.exportArchive()),w=archive.project.world;
   const building=w.entities.find(e=>e.kind==='building'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id);
   const path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=w.entities.find(e=>e.id===connection.targetId);
   const start=w.entities.find(e=>e.id===road.payload.startId),end=w.entities.find(e=>e.id===road.payload.endId);
   if(start.geometry.position.x!==0||start.geometry.position.y!==0||connection.payload.targetPort.distance>=24)throw Error('CW fixture seed mismatch');
   const keep=new Set([building.id,path.id,road.id,start.id,end.id,...w.entities.filter(e=>e.kind==='settlement'||e.kind==='region').map(e=>e.id)]);
   w.entities=w.entities.filter(e=>keep.has(e.id));w.relations=w.relations.filter(r=>keep.has(r.sourceId)&&keep.has(r.targetId));
   road.geometry.interior=[{x:24,y:0,z:0}];end.geometry.position={x:24,y:35,z:0};
   a.world.importArchive({text:JSON.stringify(archive),replace:true});
   const apply=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
   const j=apply({operation:'junction-create',x:24,y:75}),neighbor=apply({operation:'road-create',startId:end.id,endId:j,width:4});
   return {targetId:road.id,pathId:path.id,buildingId:building.id,neighbor};
  });
  if((await picker.getAttribute('open'))===null)await picker.locator('summary').click();
  await get('nw-kind').selectOption('road');await get('nw-entity').selectOption(cw.targetId);
  // Exercise the actual compact road-shape control, not just the facade.
  await get('nw-all-controls').click();await get('nw-tool-road-shape').click();
  assert(await get('nw-road-shape-panel').isVisible());
  const cwBase=await snapshot(),entity=(s,id)=>s.project.world.entities.find(e=>e.id===id);
  const oldWidth=entity(cwBase,cw.targetId).payload.width;
  const previewWidth=async width=>{await get('nw-road-edit-width').fill(String(width));await get('nw-road-width-preview').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());};
  const width=oldWidth+.2;
  const apiWidth=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},{operation:'road-width',targetId:cw.targetId,width});
  assert.deepEqual(apiWidth.effects.map(e=>e.id).sort(),[cw.targetId,cw.pathId].sort());
  await previewWidth(width);
  assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(apiWidth.effects,{legacyPrefix:true}));
  assert.deepEqual(await snapshot(),cwBase);await get('nw-cancel').click();assert.deepEqual(await snapshot(),cwBase);
  await previewWidth(width);await get('nw-map').focus();await page.keyboard.press('e');
  const cwWide=await snapshot();
  assert.equal(entity(cwWide,cw.targetId).payload.width,width);
  assert.deepEqual(entity(cwWide,cw.targetId).geometry,entity(cwBase,cw.targetId).geometry);
  assert.notDeepEqual(entity(cwWide,cw.pathId),entity(cwBase,cw.pathId));
  assert.deepEqual(cwWide.project.world.entities.filter(e=>![cw.targetId,cw.pathId].includes(e.id)),cwBase.project.world.entities.filter(e=>![cw.targetId,cw.pathId].includes(e.id)));
  assert.deepEqual(cwWide.project.world.relations,cwBase.project.world.relations);
  assert.deepEqual(cwWide.project.world.allocation,cwBase.project.world.allocation);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,cwBase.project);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,cwWide.project);
  await previewWidth(oldWidth-.2);await get('nw-apply').click();
  const cwNarrow=await snapshot();assert.equal(entity(cwNarrow,cw.targetId).payload.width,oldWidth-.2);
  assert.deepEqual(entity(cwNarrow,cw.neighbor),entity(cwBase,cw.neighbor));
  const cwDownload=page.waitForEvent('download');await get('nw-save').click();
  const cwArchive=await readFile(await (await cwDownload).path());
  await get('nw-open').setInputFiles({name:'cw4-width.mappo.json',mimeType:'application/json',buffer:cwArchive});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(cwNarrow.project));
  await page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'geometry',enabled:true});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},cw.pathId);
  if((await picker.getAttribute('open'))===null)await picker.locator('summary').click();
  await get('nw-kind').selectOption('road');await get('nw-entity').selectOption(cw.targetId);await get('nw-tool-road-shape').click();
  const cwLocked=await snapshot();
  await get('nw-road-edit-width').fill(String(width));await get('nw-road-width-preview').click();
  assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),cwLocked);
  console.log('ROYAL_HIGHWAYS_CW4 '+JSON.stringify({engine:engine.name(),connectedBent:true,unequalWidths:true,apiParity:true,access:true,cancel:true,keyboardApply:true,undoRedo:true,narrow:true,archive:true,protectedRefusal:true}));

  // DC-5: actual mounted API and numeric editor movement on a served road.
  const dc=await page.evaluate(()=>JSON.parse(window.Mappo.world.exportArchive()));
  const dcIds=nwDc5Fixture(dc);
  await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(dc));
  await get('nw-all-controls').click();
  if((await picker.getAttribute('open'))===null)await picker.locator('summary').click();
  await get('nw-kind').selectOption('road');await get('nw-entity').selectOption(dcIds.targetId);
  await get('nw-unified').check();await checkbox.uncheck();await get('nw-adaptive').uncheck();
  const dcBase=await snapshot(),dcRequest={operation:'translate',targetId:dcIds.targetId,dx:0,dy:20};
  const dcReview=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},dcRequest);
  assert.equal(dcReview.strategy,'dynamic-crossroads');assert.equal(dcReview.effects.filter(e=>e.action==='create').length,3);
  assert(dcReview.work<=2000000);
  const dcNumeric=async()=>{await get('nw-dx').fill('0');await get('nw-dy').fill('20');await get('nw-preview').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(dcReview.effects));};
  await dcNumeric();assert.deepEqual(await snapshot(),dcBase);await get('nw-cancel').click();assert.deepEqual(await snapshot(),dcBase);
  await dcNumeric();await get('nw-map').focus();await page.keyboard.press('e');
  const dcAfter=await snapshot(),dcPath=entity(dcAfter,dcIds.pathId);
  assert.deepEqual(dcPath.geometry.points,[{x:72,y:35,z:0},{x:72,y:23,z:0}]);assert.deepEqual(entity(dcAfter,dcIds.buildingId),entity(dcBase,dcIds.buildingId));
  assert.equal(dcAfter.project.world.entities.length,dcBase.project.world.entities.length+3);
  const dcEdge=dcAfter.project.world.relations.find(r=>r.id===dcIds.connectionId);assert.notEqual(dcEdge.targetId,dcIds.targetId);assert.equal(dcEdge.payload.targetPort.distance,32);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project.world.entities,dcBase.project.world.entities);assert.deepEqual((await snapshot()).project.world.relations,dcBase.project.world.relations);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,dcAfter.project);
  const dcDownload=page.waitForEvent('download');await get('nw-save').click();
  const dcArchive=await readFile(await (await dcDownload).path());
  await get('nw-open').setInputFiles({name:'dc5-crossroads.mappo.json',mimeType:'application/json',buffer:dcArchive});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(dcAfter.project));
  await page.evaluate(({text,id})=>{const a=window.Mappo;a.world.importArchive({text,replace:true});const r=a.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'geometry',enabled:true});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},{text:JSON.stringify(dc),id:dcIds.pathId});
  const dcLocked=await snapshot();
  const refused=await page.evaluate(q=>{try{window.Mappo.edit.preview(q);return false;}catch{return true;}},dcRequest);
  assert(refused);assert.deepEqual(await snapshot(),dcLocked);
  console.log('ROYAL_CROSSROADS_DC5 '+JSON.stringify({engine:engine.name(),apiParity:true,reviewWork:dcReview.work,creates:3,servedRepair:true,cancel:true,keyboardApply:true,undoRedo:true,archive:true,protectedRefusal:true}));

  // Drag-to-weld: use two unserved roads from the deterministic DC fixture.
  // The accepted archive and public explicit weld are the oracle; the
  // actual mouse gesture must produce the same review and atomic result.
  const weldArchive=structuredClone(dc),ww=weldArchive.project.world;
  ww.entities=ww.entities.filter(e=>['road','junction'].includes(e.kind));ww.relations=[];
  const weldRoot=ww.entities.find(e=>e.id===dcIds.targetId),weldOther=ww.entities.find(e=>e.kind==='road'&&e.id!==dcIds.targetId);
  const weldSource=weldOther.payload.startId,weldTarget=weldRoot.payload.startId;
  await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(weldArchive));
  // The preceding DC witness can leave Advanced tools either open or
  // closed. Ensure the actual presentation state, never blind-toggle it.
  if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
  if((await picker.getAttribute('open'))===null)await picker.locator('summary').click();
  await get('nw-kind').selectOption('junction');await get('nw-entity').selectOption(weldSource);
  await get('nw-tool-select').click();await get('nw-unified').check();
  await get('nw-transform-guides').uncheck();await get('nw-geometry-snap').selectOption('off');
  await get('nw-live-snap').uncheck();await get('nw-drag-axis').selectOption('free');
  const weldBase=await snapshot(),weldQ={operation:'junction-weld',sourceId:weldSource,targetId:weldTarget};
  const weldExpected=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},weldQ);
  await get('nw-fit').click();
  // Leave room around both endpoints for the mounted inspector and review
  // strip, and read the actual camera after each cancel/layout change.
  await get('nw-zoom-out').click();await get('nw-zoom-out').click();
  const weldDrag=async()=>{
   const weldFrame=await nwCaptureCameraFrame(async()=>{
    const event=page.waitForEvent('download');await get('nw-save').click();
    return JSON.parse((await readFile(await (await event).path())).toString('utf8'));
   },()=>get('nw-map').boundingBox());
   const weldFrom=nwFramePoint(weldFrame,entity(weldBase,weldSource).geometry.position),weldTo=nwFramePoint(weldFrame,entity(weldBase,weldTarget).geometry.position);
   for(const point of [weldFrom,weldTo])assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',point),'weld endpoint obscured');
   await get('nw-map').focus();await page.keyboard.down('q');
   try{
    await page.mouse.move(weldFrom.x,weldFrom.y);await page.mouse.down();await page.mouse.move(weldTo.x,weldTo.y,{steps:5});
    await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('release to review junction weld'));
    assert.match(await get('nw-live-feedback').textContent(),/release to review junction weld/);
    assert.deepEqual(await snapshot(),weldBase);assert(await get('nw-apply').isDisabled());
    await page.mouse.up();
   }finally{await page.keyboard.up('q');}
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
   assert.match(await get('nw-preview-label').textContent(),/junction weld/);
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(weldExpected.effects,{legacyPrefix:true}));
   assert.deepEqual(await snapshot(),weldBase);
  };
  await weldDrag();await get('nw-cancel').click();assert.deepEqual(await snapshot(),weldBase);
  await weldDrag();await get('nw-map').focus();await page.keyboard.press('e');
  const weldAfter=await snapshot();assert.equal(entity(weldAfter,weldSource),undefined);
  assert.deepEqual(entity(weldAfter,weldTarget),entity(weldBase,weldTarget));
  assert.equal(entity(weldAfter,weldOther.id).payload.startId,weldTarget);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,weldBase.project);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,weldAfter.project);
  console.log('ROYAL_DRAG_WELD '+JSON.stringify({engine:engine.name(),apiParity:true,liveImmutable:true,cancel:true,keyboardApply:true,undoRedo:true}));
  // RB-3A: actual right-click menu and pointer construction in both browsers.
  // Reimport the independent unserved network for each bounded witness.
  const drawArchive=JSON.stringify(weldArchive),drawWidth=6;
  // Camera witnesses need the actual mounted Save payload, not dozens of
  // browser-managed downloads. Capture the Blob at the save handoff only,
  // restoring both browser methods synchronously before reading its bytes.
  // Keep the separate real download/import witnesses unchanged.
  const captureDrawFrame=()=>nwCaptureCameraFrame(()=>page.evaluate(async()=>{
   const make=URL.createObjectURL,click=HTMLAnchorElement.prototype.click,blobs=new Map();
   let captured=null,deliveries=0;
   try{
    URL.createObjectURL=function(blob){const url=make.call(URL,blob);blobs.set(url,blob);return url;};
    HTMLAnchorElement.prototype.click=function(){
     if(this.download==='new-world.mappo.json'&&blobs.has(this.href)){captured=blobs.get(this.href);deliveries++;return;}
     return click.call(this);
    };
    const save=document.getElementById('nw-save');if(save.disabled)throw Error('Camera witness: Save disabled');
    save.focus({preventScroll:true});save.click();
   }finally{URL.createObjectURL=make;HTMLAnchorElement.prototype.click=click;}
   const status=document.getElementById('nw-status').textContent;
   if(deliveries!==1||!(captured instanceof Blob)||captured.type!=='application/json'||status!=='Native download prepared')throw Error('Camera witness: expected one actual Save payload; '+status);
   return JSON.parse(await captured.text());
  }),()=>get('nw-map').boundingBox());
  const drawPoint=async(world)=>{
   const frame=await captureDrawFrame(),p=nwFramePoint(frame,world),screen={x:Math.round(p.x),y:Math.round(p.y)};
   assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',screen),'road drawing point obscured '+JSON.stringify(world));
   return {screen,world,frame};
  };
  const setupDraw=async()=>{
   await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),drawArchive);
   if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
   await get('nw-tool-road-create').click();await get('nw-road-width').fill(String(drawWidth));await get('nw-tool-select').click();
   await get('nw-fit').click();await get('nw-zoom-out').click();await get('nw-zoom-out').click();
   return snapshot();
  };
  const startDraw=async(world)=>{
   const {screen}=await drawPoint(world);await page.mouse.click(screen.x,screen.y,{button:'right'});
   await get('nw-context-start-road').click();
   await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.includes('LIVE — road drawing'));
   assert(await get('nw-apply').isDisabled());
  };
  const extendDraw=async(world,connect=false)=>{
   const {screen}=await drawPoint(world);await page.mouse.move(screen.x,screen.y);
   if(connect)await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('connect junction'));
   await page.mouse.click(screen.x,screen.y);
  };
  const reviewDraw=async()=>{await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());};
  const commitDraw=async()=>{await get('nw-map').focus();await page.keyboard.press('e');return snapshot();};
  let drawBase=await setupDraw();
  await startDraw({x:10,y:35});await extendDraw({x:10,y:55});assert.deepEqual(await snapshot(),drawBase);
  await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),drawBase);assert(await get('nw-apply').isDisabled());
  await startDraw({x:10,y:35});await reviewDraw();assert.deepEqual(await snapshot(),drawBase);
  await get('nw-cancel').click();assert.deepEqual(await snapshot(),drawBase);
  await startDraw({x:10,y:35});await reviewDraw();
  const single=await commitDraw();assert.equal(single.project.world.entities.length,drawBase.project.world.entities.length+1);
  assert.equal(single.project.world.entities.filter(e=>e.kind==='road').length,drawBase.project.world.entities.filter(e=>e.kind==='road').length);
  // Independent road chain and exact public replay of the clicked nodes.
  drawBase=await setupDraw();const chain=[{x:10,y:35},{x:10,y:55},{x:25,y:55}];
  await startDraw(chain[0]);await extendDraw(chain[1]);await extendDraw(chain[2]);
  assert.deepEqual(await snapshot(),drawBase);await reviewDraw();
  const drawEffectText=await get('nw-effects').textContent(),drawAfter=await commitDraw();
  const added=drawAfter.project.world.entities.filter(e=>!entity(drawBase,e.id)),newNodes=added.filter(e=>e.kind==='junction'),newRoads=added.filter(e=>e.kind==='road');
  assert.equal(newNodes.length,3);assert.equal(newRoads.length,2);
  const clicked=chain.map(p=>{const e=[...newNodes].sort((a,b)=>Math.hypot(a.geometry.position.x-p.x,a.geometry.position.y-p.y)-Math.hypot(b.geometry.position.x-p.x,b.geometry.position.y-p.y))[0];assert(Math.hypot(e.geometry.position.x-p.x,e.geometry.position.y-p.y)<2,'clicked position differs');return {x:e.geometry.position.x,y:e.geometry.position.y};});
  assert.equal(new Set(clicked.map(p=>JSON.stringify(p))).size,3);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project.world.entities,drawBase.project.world.entities);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,drawAfter.project);
  const drawDownload=page.waitForEvent('download');await get('nw-save').click();
  const drawSaved=await readFile(await (await drawDownload).path());
  await get('nw-open').setInputFiles({name:'rb3-chain.mappo.json',mimeType:'application/json',buffer:drawSaved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(drawAfter.project));
  await setupDraw();
  const oracle=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;},{operation:'road-draw',nodes:clicked,width:drawWidth});
  assert.equal(drawEffectText,nwExpectedEffectText(oracle.effects,{legacyPrefix:true}));
  assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(drawAfter.project));
  // Snap an independent new endpoint to an existing junction identity.
  drawBase=await setupDraw();const join=entity(drawBase,weldRoot.payload.endId);
  await startDraw({x:80,y:40});await extendDraw(join.geometry.position,true);
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),drawBase);
  const joined=await commitDraw(),joinedNew=joined.project.world.entities.filter(e=>!entity(drawBase,e.id));
  assert.equal(joinedNew.filter(e=>e.kind==='junction').length,1);assert.equal(joinedNew.filter(e=>e.kind==='road').length,1);
  assert.equal(joinedNew.find(e=>e.kind==='road').payload.endId,join.id);
  // A proper X across the original horizontal road creates one shared node.
  drawBase=await setupDraw();await startDraw({x:70,y:-20});await extendDraw({x:70,y:25});await reviewDraw();
  const crossed=await commitDraw(),crossedNew=crossed.project.world.entities.filter(e=>!entity(drawBase,e.id));
  assert.equal(crossedNew.filter(e=>e.kind==='junction').length,3);assert.equal(crossedNew.filter(e=>e.kind==='road').length,3);
  const site=crossedNew.find(e=>e.kind==='junction'&&Math.abs(e.geometry.position.y)<1e-8);
  assert(site);assert.equal(crossed.project.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(site.id)).length,4);
  console.log('ROYAL_ROADBUILDER '+JSON.stringify({engine:engine.name(),standalone:true,independentChain:true,existingJunction:true,crossroads:true,apiParity:true,cancel:true,liveImmutable:true,undoRedo:true,archive:true}));
  // Royal Cut: actual context click on a served road, not a numeric field.
  // Keep the existing archive/validation route and compare public replay.
  const cutKind=await get('nw-kind').inputValue();
  await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(dc));
  await get('nw-kind').selectOption('road');await get('nw-tool-select').click();await get('nw-fit').click();
  const cutBase=await snapshot(),cutMenu=get('nw-context-split-road-context');let cutDistance;
  const cutReview=async()=>{
   const cutPoint=await drawPoint({x:55,y:1});cutDistance=cutPoint.frame.camera.x+((cutPoint.screen.x-cutPoint.frame.rect.x)-cutPoint.frame.rect.width/2)/cutPoint.frame.camera.zoom;
   await page.mouse.click(cutPoint.screen.x,cutPoint.screen.y,{button:'right'});
   assert.equal(await get('nw-selected-id').textContent(),dcIds.targetId);assert(await cutMenu.isVisible());assert(await cutMenu.isEnabled(),await cutMenu.getAttribute('title'));
   await cutMenu.click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),cutBase);
  };
  await cutReview();await get('nw-cancel').click();assert.deepEqual(await snapshot(),cutBase);
  await cutReview();await get('nw-map').focus();await page.keyboard.press('e');
  const cutAfter=await snapshot(),cutAdded=cutAfter.project.world.entities.filter(e=>!entity(cutBase,e.id)),cutJunction=cutAdded.find(e=>e.kind==='junction'),cutRoad=cutAdded.find(e=>e.kind==='road');
  assert.equal(cutAdded.length,2);assert(cutJunction&&cutRoad);
  assert(Math.abs(cutJunction.geometry.position.x-cutDistance)<1e-8);assert.equal(cutJunction.geometry.position.y,0);
  assert.equal(entity(cutAfter,dcIds.targetId).payload.endId,cutJunction.id);assert.equal(cutRoad.payload.startId,cutJunction.id);assert.equal(cutRoad.payload.endId,entity(cutBase,dcIds.targetId).payload.endId);
  const cutConnection=cutAfter.project.world.relations.find(r=>r.id===dcIds.connectionId);
  assert.equal(cutConnection.targetId,cutRoad.id);assert(Math.abs(cutConnection.payload.targetPort.distance-(72-cutJunction.geometry.position.x))<1e-8);
  assert.deepEqual(entity(cutAfter,dcIds.pathId),entity(cutBase,dcIds.pathId));
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,{...cutBase.project,world:{...cutBase.project.world,allocation:cutAfter.project.world.allocation}});
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,cutAfter.project);
  // Served polyline: the first two segments total 50 m rather than 30.
  // The existing horizontal serving segment stays physically identical.
  const bentCutArchive=structuredClone(dc),bentWorld=bentCutArchive.project.world;
  bentWorld.entities.find(e=>e.id===dcIds.targetId).geometry.interior=[{x:15,y:-20,z:0},{x:30,y:0,z:0}];
  bentWorld.relations.find(r=>r.id===dcIds.connectionId).payload.targetPort.distance=92;
  for(const onVertex of [false,true]){
   await page.evaluate(text=>window.Mappo.world.importArchive({text,replace:true}),JSON.stringify(bentCutArchive));
   await get('nw-kind').selectOption('road');await get('nw-tool-select').click();await get('nw-fit').click();
   const before=await snapshot(),hit=await drawPoint(onVertex?{x:30,y:0}:{x:55,y:1});
   const x=hit.frame.camera.x+((hit.screen.x-hit.frame.rect.x)-hit.frame.rect.width/2)/hit.frame.camera.zoom;
   await page.mouse.click(hit.screen.x,hit.screen.y,{button:'right'});assert.equal(await get('nw-selected-id').textContent(),dcIds.targetId);
   assert(await cutMenu.isEnabled(),await cutMenu.getAttribute('title'));await cutMenu.click();
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),before);
   await get('nw-map').focus();await page.keyboard.press('e');
   const after=await snapshot(),added=after.project.world.entities.filter(e=>!entity(before,e.id)),j=added.find(e=>e.kind==='junction'),tail=added.find(e=>e.kind==='road');
   assert.equal(added.length,2);assert(j&&tail);
   assert(Math.abs(j.geometry.position.x-(onVertex?30:x))<1e-8);assert.equal(j.geometry.position.y,0);
   assert.deepEqual(entity(after,dcIds.targetId).geometry.interior,onVertex?[{x:15,y:-20,z:0}]:[{x:15,y:-20,z:0},{x:30,y:0,z:0}]);
   assert.deepEqual(tail.geometry.interior,[]);
   assert.equal(tail.payload.startId,j.id);assert.equal(entity(after,dcIds.targetId).payload.endId,j.id);
   const connection=after.project.world.relations.find(r=>r.id===dcIds.connectionId);
   assert.equal(connection.targetId,tail.id);assert(Math.abs(connection.payload.targetPort.distance-(72-j.geometry.position.x))<1e-8);
   assert.deepEqual(entity(after,dcIds.pathId),entity(before,dcIds.pathId));
  }
  await get('nw-kind').selectOption(cutKind);
  console.log('ROYAL_CUT '+JSON.stringify({engine:engine.name(),mouseProjection:true,reviewImmutable:true,cancel:true,sharedJunction:true,accessRebound:true,undoRedo:true}));
  // RL-4: mounted map authoring through the public polygon transaction.
  const canvasBase=await setupDraw();await get('nw-tool-land').click();
  await get('nw-geometry-snap').selectOption('off');
  const canvasFrame=await captureDrawFrame();
  const landClick=async p=>{const q=nwFramePoint(canvasFrame,p);await page.mouse.click(Math.round(q.x),Math.round(q.y));};
  await get('nw-land-draw-kind').selectOption('region');await get('nw-land-draw-start').click();
  await landClick({x:10,y:35});await landClick({x:30,y:35});await landClick({x:30,y:55});
  assert.deepEqual(await snapshot(),canvasBase);await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),canvasBase);assert(await get('nw-apply').isDisabled());
  await get('nw-land-draw-start').click();
  for(const p of [{x:10,y:35},{x:35,y:35},{x:35,y:60},{x:10,y:60}])await landClick(p);
  await get('nw-land-draw-hole').click();
  for(const p of [{x:16,y:41},{x:25,y:41},{x:25,y:50},{x:16,y:50}])await landClick(p);
  await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),canvasBase);
  await page.keyboard.press('e');const canvasAfter=await snapshot(),canvasRegion=canvasAfter.project.world.entities.find(e=>!canvasBase.project.world.entities.some(x=>x.id===e.id));
  assert.equal(canvasRegion.kind,'region');assert.equal(canvasRegion.geometry.polygons[0].holes.length,1);assert.deepEqual(canvasAfter.project.world.entities.filter(e=>e.id!==canvasRegion.id),canvasBase.project.world.entities);
  // Permanent IDs remain reserved after undo; only accepted semantic records rewind.
  const expectedCanvasAllocation=structuredClone(canvasBase.project.world.allocation);
  expectedCanvasAllocation.namespaces[0].highWater++;
  assert.deepEqual(canvasAfter.project.world.allocation,expectedCanvasAllocation);
  const expectedCanvasUndo=structuredClone(canvasBase.project);expectedCanvasUndo.world.allocation=expectedCanvasAllocation;
  await get('nw-undo').click();const canvasUndone=await snapshot();assert.deepEqual(canvasUndone.project,expectedCanvasUndo);
  assert.equal(canvasUndone.revision,canvasAfter.revision+1);
  assert(!canvasUndone.project.world.entities.some(e=>e.id===canvasRegion.id));
  await get('nw-redo').click();const canvasRedone=await snapshot();assert.deepEqual(canvasRedone.project,canvasAfter.project);assert.equal(canvasRedone.revision,canvasUndone.revision+1);
  console.log('ROYAL_LIVING_CANVAS '+JSON.stringify({engine:engine.name(),pointer:true,hole:true,cancel:true,liveImmutable:true,reviewApply:true,undoRedo:true}));
  {
  // B1: physical side grip expands a territory without affine stretching.
  {
   await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(canvasRegion.id);await get('nw-tool-select').click();await get('nw-transform-guides').check();await get('nw-pivot-mode').selectOption('center');
   const f=await captureDrawFrame(),initial=await snapshot(),layout=nwAreaHandleLayout(nwRenderPlan(initial.project),[canvasRegion.id],f.camera,f.rect.width,f.rect.height);
   const sides=[['e',16,6,'x',1],['w',-16,6,'x',-1],['n',6,-16,'y',1],['s',6,16,'y',-1]];
   for(const [side,dx,dy,axis,sign] of sides){
    const before=await snapshot(),region=before.project.world.entities.find(e=>e.id===canvasRegion.id),old=region.geometry.polygons[0],h=layout.handles.find(h=>h.edge===side),from={x:f.rect.x+h.x,y:f.rect.y+h.y};
    assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',from),'boundary grip '+side+' obscured');
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+dx,from.y+dy,{steps:4});
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),before);await page.mouse.up();
    assert(await get('nw-apply').isEnabled(),side+': '+await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/boundary expansion/);
    await get('nw-apply').click();const after=await snapshot(),r=after.project.world.entities.find(e=>e.id===region.id),next=r.geometry.polygons[0],extreme=Math.max(...old.outer.map(p=>sign*p[axis])),other=axis==='x'?'y':'x';
    assert.deepEqual(next.holes,old.holes);for(let k=0;k<old.outer.length;k++){assert.equal(next.outer[k][other],old.outer[k][other]);if(sign*old.outer[k][axis]===extreme)assert(sign*next.outer[k][axis]>extreme);else assert.equal(next.outer[k][axis],old.outer[k][axis]);}
    assert.deepEqual(after.project.world.entities.filter(e=>e.id!==region.id),before.project.world.entities.filter(e=>e.id!==region.id));assert.deepEqual(after.project.world.relations,before.project.world.relations);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,before.project);
    await get('nw-redo').click();assert.deepEqual((await snapshot()).project,after.project);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,initial.project);
   }
   // Four actual corner drags: move the two supporting sides and no
   // intermediate/inner geometry, then undo back to the accepted base.
   for(const [name,dx,dy] of [['ne',12,-10],['nw',-12,-10],['se',12,10],['sw',-12,10]]){
    const before=await snapshot(),region=before.project.world.entities.find(e=>e.id===canvasRegion.id),old=region.geometry.polygons[0],h=layout.handles.find(h=>h.kind==='scale'&&h.corner===name),from={x:f.rect.x+h.x,y:f.rect.y+h.y};
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+dx,from.y+dy,{steps:4});
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),before);await page.mouse.up();
    assert(await get('nw-apply').isEnabled(),name+': '+await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);
    await get('nw-apply').click();const after=await snapshot(),next=after.project.world.entities.find(e=>e.id===region.id).geometry.polygons[0],sx=Math.sign(dx),sy=-Math.sign(dy),ex=Math.max(...old.outer.map(v=>sx*v.x)),ey=Math.max(...old.outer.map(v=>sy*v.y));
    assert.deepEqual(next.holes,old.holes);
    for(let i=0;i<old.outer.length;i++){const a=old.outer[i],b=next.outer[i];if(sx*a.x===ex)assert(sx*b.x>ex);else assert.equal(b.x,a.x);if(sy*a.y===ey)assert(sy*b.y>ey);else assert.equal(b.y,a.y);}
    assert.deepEqual(after.project.world.entities.filter(e=>e.id!==region.id),before.project.world.entities.filter(e=>e.id!==region.id));assert.deepEqual(after.project.world.relations,before.project.world.relations);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,before.project);
   }
   console.log('ROYAL_DIAGONALS '+JSON.stringify({engine:engine.name(),corners:4,oppositeFixed:true,holes:true,liveImmutable:true,undo:true}));
   // A short inward east contraction stays clear of the existing hole.
   const before=await snapshot(),h=layout.handles.find(h=>h.edge==='e'),from={x:f.rect.x+h.x,y:f.rect.y+h.y};
   await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x-6,from.y,{steps:4});await page.mouse.up();
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),before);
   await get('nw-cancel').click();assert.deepEqual(await snapshot(),before);
   // Same accepted geometry, now with routine release consent enabled.
   await get('nw-auto-commit-gesture').check();
   for(const [name,dx,dy] of [['e',12,0],['ne',12,-10]]){
    const accepted=await snapshot(),old=accepted.project.world.entities.find(e=>e.id===canvasRegion.id).geometry.polygons[0],grip=layout.handles.find(h=>h.kind==='scale'&&(h.edge===name||h.corner===name)),p={x:f.rect.x+grip.x,y:f.rect.y+grip.y};
    await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+dx,p.y+dy,{steps:4});
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),accepted);
    await page.mouse.up();const after=await snapshot(),next=after.project.world.entities.find(e=>e.id===canvasRegion.id).geometry.polygons[0];
    assert.equal(after.revision,accepted.revision+1);assert(await get('nw-apply').isDisabled(),await get('nw-status').textContent());
    const mx=Math.max(...old.outer.map(v=>v.x)),my=Math.max(...old.outer.map(v=>v.y));
    assert.deepEqual(next.holes,old.holes);
    for(let i=0;i<old.outer.length;i++){const a=old.outer[i],b=next.outer[i];if(a.x===mx)assert(b.x>mx);else assert.equal(b.x,a.x);if(name==='ne'&&a.y===my)assert(b.y>my);else assert.equal(b.y,a.y);}
    assert.deepEqual(after.project.world.entities.filter(e=>e.id!==canvasRegion.id),accepted.project.world.entities.filter(e=>e.id!==canvasRegion.id));assert.deepEqual(after.project.world.relations,accepted.project.world.relations);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,accepted.project);
    await get('nw-redo').click();assert.deepEqual((await snapshot()).project,after.project);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,accepted.project);
   }
   await get('nw-auto-commit-gesture').uncheck();await get('nw-transform-guides').uncheck();
   console.log('ROYAL_BOUNDARY_RELEASE '+JSON.stringify({engine:engine.name(),side:true,corner:true,rootOnly:true,holes:true,liveImmutable:true,undoRedo:true}));
   console.log('ROYAL_BOUNDARY '+JSON.stringify({engine:engine.name(),physicalSides:4,inwardReview:true,sideOnly:true,holePreserved:true,liveImmutable:true,undoRedo:true,cancel:true}));
  }
  // RL-4B: region vertex drag, then shared-edge placement at bounded 32:9.
  const sculptBase=await snapshot();
  await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(canvasRegion.id);
  await get('nw-tool-vertices').click();await get('nw-vertex-mode').selectOption('points');
  const sculptFrame=await captureDrawFrame(),vertex=canvasRegion.geometry.polygons[0].outer[0],sculptScreen=nwFramePoint(sculptFrame,vertex);
  await page.mouse.move(Math.round(sculptScreen.x),Math.round(sculptScreen.y));await page.mouse.down();await page.mouse.move(Math.round(sculptScreen.x)-18,Math.round(sculptScreen.y)-12,{steps:4});
  assert.deepEqual(await snapshot(),sculptBase);await page.mouse.up();
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),sculptBase);
  // I2: click the visible moved control without discarding its review,
  // then drag it again. The new displacement starts at accepted geometry.
  const initialX=Math.round(sculptScreen.x),initialY=Math.round(sculptScreen.y),movedX=initialX-18,movedY=initialY-12;
  await page.mouse.click(movedX,movedY);assert(await get('nw-apply').isEnabled());
  await page.mouse.move(movedX,movedY);await page.mouse.down();await page.mouse.move(movedX-12,movedY-8,{steps:4});
  assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),sculptBase);await page.mouse.up();
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),sculptBase);
  await get('nw-map').focus();await page.keyboard.press('e');const sculpted=await snapshot(),sculptRegion=sculpted.project.world.entities.find(e=>e.id===canvasRegion.id);
  const expectedDx=Math.round(-12/sculptFrame.camera.zoom*1000)/1000,expectedDy=Math.round(8/sculptFrame.camera.zoom*1000)/1000;
  assert.deepEqual(sculptRegion.geometry.polygons[0].outer,canvasRegion.geometry.polygons[0].outer.map((p,i)=>i===0?{x:p.x+expectedDx,y:p.y+expectedDy}:p));
  assert.notDeepEqual(sculptRegion.geometry.polygons,canvasRegion.geometry.polygons);assert.deepEqual(sculptRegion.geometry.polygons[0].holes,canvasRegion.geometry.polygons[0].holes);
  assert.deepEqual(sculpted.project.world.entities.filter(e=>e.id!==canvasRegion.id),sculptBase.project.world.entities.filter(e=>e.id!==canvasRegion.id));assert.deepEqual(sculpted.project.world.relations,sculptBase.project.world.relations);
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project,sculptBase.project);await get('nw-redo').click();assert.deepEqual((await snapshot()).project,sculpted.project);
  // Same root-only point edit can now commit on release with the toggle on.
  await get('nw-undo').click();const autoBase=await snapshot();assert.deepEqual(autoBase.project,sculptBase.project);
  await get('nw-auto-commit-gesture').check();
  await page.mouse.move(initialX,initialY);await page.mouse.down();await page.mouse.move(initialX-12,initialY-8,{steps:4});
  assert.deepEqual(await snapshot(),autoBase);await page.mouse.up();
  const autoAfter=await snapshot();assert.equal(autoAfter.revision,autoBase.revision+1);assert.deepEqual(autoAfter.project,sculpted.project);
  assert(await get('nw-apply').isDisabled());await get('nw-undo').click();assert.deepEqual((await snapshot()).project,autoBase.project);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,autoAfter.project);
  await get('nw-auto-commit-gesture').uncheck();
  console.log('ROYAL_VERTEX_FREEDOM '+JSON.stringify({engine:engine.name(),clickPreserves:true,replacementFromAccepted:true,releaseCommit:true,undoRedo:true}));
  await get('nw-vertex-mode').selectOption('off');
  await page.setViewportSize({width:3840,height:1080});await get('nw-tool-land').click();
  const pairMake=async(x)=>page.evaluate(x=>{const a=window.Mappo,r=a.edit.preview({operation:'land-create',minX:x,minY:65,maxX:x+20,maxY:85});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects.find(e=>e.kind==='parcel').id;},x);
  const sculptA=await pairMake(10),sculptB=await pairMake(30),wideBase=await snapshot();
  await get('nw-kind').selectOption('parcel');await get('nw-entity').selectOption(sculptA);
  await get('nw-fit').click();const wideFrame=await captureDrawFrame(),widePoint=nwFramePoint(wideFrame,{x:35,y:75});
  await page.locator('[data-nw-land-pair="other"]').selectOption(sculptB);await page.locator('[data-nw-land-pair="map"]').click();
  assert.deepEqual(await snapshot(),wideBase);await page.mouse.move(Math.round(widePoint.x),Math.round(widePoint.y));await page.mouse.click(Math.round(widePoint.x),Math.round(widePoint.y));
  assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),wideBase);await get('nw-map').focus();await page.keyboard.press('e');
  const wideAfter=await snapshot(),aEdge=Math.max(...wideAfter.project.world.entities.find(e=>e.id===sculptA).geometry.polygons[0].outer.map(p=>p.x)),bEdge=Math.min(...wideAfter.project.world.entities.find(e=>e.id===sculptB).geometry.polygons[0].outer.map(p=>p.x));
  assert.equal(aEdge,bEdge);assert(aEdge>30&&aEdge<40);assert.deepEqual(wideAfter.project.world.entities.filter(e=>![sculptA,sculptB].includes(e.id)),wideBase.project.world.entities.filter(e=>![sculptA,sculptB].includes(e.id)));assert.deepEqual(wideAfter.project.world.relations,wideBase.project.world.relations);
  await page.setViewportSize({width:1600,height:900});
  console.log('ROYAL_SCULPTOR '+JSON.stringify({engine:engine.name(),vertexDrag:true,sharedEdge:true,liveImmutable:true,unrelatedPreserved:true,undoRedo:true,ultrawide:true}));
  }
  {
   const lawBase=await snapshot(),lawTarget=lawBase.project.world.entities.find(e=>e.kind==='parcel');
   await get('nw-kind').selectOption('parcel');await get('nw-entity').selectOption(lawTarget.id);
   await page.locator('[data-nw-authority-audit="query"]').click();
   const lawAudit=await page.evaluate(id=>window.Mappo.world.getAuthorityAudit(id),lawTarget.id);
   assert.equal(lawAudit.revision,lawBase.revision);assert.equal(lawAudit.decisions.length,18);
   assert((await page.locator('[data-nw-authority-audit="result"]').textContent()).includes('Accepted revision '+lawBase.revision));
   assert.deepEqual(await snapshot(),lawBase);console.log('ROYAL_LAW_AUDIT '+JSON.stringify({engine:engine.name(),readOnly:true,scope:true,decisions:18,apiParity:true}));
  }
  {
   let insertionBase=await setupDraw();const insertedIds=[];await get('nw-tool-select').click();
   const cancelPoint=await drawPoint({x:80,y:40});await page.mouse.click(cancelPoint.screen.x,cancelPoint.screen.y,{button:'right'});await get('nw-context-insert').click();await get('nw-context-insert-parcel').click();
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*insert/);assert(await get('nw-apply').isDisabled());
   await page.mouse.move(cancelPoint.screen.x+10,cancelPoint.screen.y+10);await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),insertionBase);
   console.log('ROYAL_PLACEMENT_CANCEL '+JSON.stringify({engine:engine.name(),detached:true,cancel:true}));
   // Draw a custom parcel directly on the map, prove detached geometry
   // and review, then cancel without allocating any permanent ID.
   {
    const from=await drawPoint({x:70,y:34}),to=await drawPoint({x:90,y:46});
    await page.mouse.click(from.screen.x,from.screen.y,{button:'right'});await get('nw-context-insert').click();await get('nw-context-insert-parcel').click();
    await page.keyboard.down('Shift');
    try{await page.mouse.move(from.screen.x,from.screen.y);await page.mouse.down();await page.mouse.move(to.screen.x,to.screen.y,{steps:5});assert.deepEqual(await snapshot(),insertionBase);await page.mouse.up();}
    finally{await page.keyboard.up('Shift');}
    assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),insertionBase);
    const tolerance=2/from.frame.camera.zoom+.001;
    assert(Math.abs(Number(await get('nw-insert-width').inputValue())-20)<=tolerance);assert(Math.abs(Number(await get('nw-insert-depth').inputValue())-12)<=tolerance);
    await get('nw-cancel').click();assert.deepEqual(await snapshot(),insertionBase);assert(await get('nw-insert-panel').isHidden());
   }
   for(const kind of ['building','parcel','region','settlement']){
    const point=await drawPoint({x:70,y:40});await page.mouse.click(point.screen.x,point.screen.y,{button:'right'});
    await get('nw-context-insert').click();
    for(const option of ['building','parcel','region','settlement'])assert(await get('nw-context-insert-'+option).isVisible());
    await get('nw-context-insert-'+kind).click();assert.match(await get('nw-preview-label').textContent(),/LIVE.*insert/);assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),insertionBase);
    if(kind==='building'){await get('nw-insert-width').fill('12');await get('nw-insert-depth').fill('8');await get('nw-insert-height').fill('6');assert.deepEqual(await snapshot(),insertionBase);}
    const destination=await drawPoint({x:80,y:40});await page.mouse.move(destination.screen.x,destination.screen.y);assert.deepEqual(await snapshot(),insertionBase);
    await page.mouse.click(destination.screen.x,destination.screen.y);assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),insertionBase);
    await get('nw-map').focus();await page.keyboard.press('e');const inserted=await snapshot(),added=inserted.project.world.entities.find(e=>!insertionBase.project.world.entities.some(x=>x.id===e.id));assert.equal(added.kind,kind);insertedIds.push(added.id);
    if(kind==='building'){
     assert.equal(added.payload.functionalClass,'decorative');assert.equal(added.payload.height,6);
     const ring=added.geometry.polygons[0].outer;assert.equal(Math.max(...ring.map(v=>v.x))-Math.min(...ring.map(v=>v.x)),12);assert.equal(Math.max(...ring.map(v=>v.y))-Math.min(...ring.map(v=>v.y)),8);
     console.log('ROYAL_ARCHITECT '+JSON.stringify({engine:engine.name(),dimensions:true,height:true,drawRectangle:true,liveImmutable:true,reviewCancel:true}));
    }
    const ring=added.geometry.polygons[0].outer,pose=added.geometry.transform??{x:0,y:0},tolerance=1/destination.frame.camera.zoom+.001;
    assert(Math.abs((Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2+pose.x-80)<=tolerance);
    assert(Math.abs((Math.min(...ring.map(v=>v.y))+Math.max(...ring.map(v=>v.y)))/2+pose.y-40)<=tolerance);
    if(['region','settlement'].includes(kind)){
     await get('nw-kind').selectOption(kind);await get('nw-entity').selectOption(added.id);
     assert(await get('nw-preview').isEnabled());assert(await get('nw-rotate').isEnabled());assert(await get('nw-resize').isEnabled());
     await get('nw-tool-select').click();await get('nw-map').focus();await page.keyboard.press('d');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),inserted);
     await page.keyboard.press('e');const translated=await snapshot();assert.notDeepEqual(translated.project.world.entities.find(e=>e.id===added.id).geometry,added.geometry);assert.deepEqual(translated.project.world.entities.filter(e=>e.id!==added.id),inserted.project.world.entities.filter(e=>e.id!==added.id));
     await get('nw-tool-select').click();insertionBase=translated;
    }else insertionBase=inserted;
   }
   const groupBefore=await snapshot();
    await page.evaluate(ids=>window.Mappo.edit.preview({operation:'group-translate',targetIds:ids,dx:10,dy:5,directOnly:true}),insertedIds);
    assert(await get('nw-preview').isEnabled());assert(await get('nw-rotate').isEnabled());assert(await get('nw-group-scale').isEnabled());assert(await get('nw-axis-scale').isEnabled());
    assert(await get('nw-retire').isDisabled());assert(await get('nw-copy').isEnabled());assert(await get('nw-mirror-x').isDisabled());assert(await get('nw-formation-preview').isDisabled());assert.deepEqual(await snapshot(),groupBefore);
    await get('nw-apply').click();const groupAfter=await snapshot();
    for(const id of insertedIds)assert.notDeepEqual(groupAfter.project.world.entities.find(e=>e.id===id).geometry,groupBefore.project.world.entities.find(e=>e.id===id).geometry);
    assert.deepEqual(groupAfter.project.world.entities.filter(e=>!insertedIds.includes(e.id)),groupBefore.project.world.entities.filter(e=>!insertedIds.includes(e.id)));
    assert.deepEqual(groupAfter.project.world.relations,groupBefore.project.world.relations);
    console.log('ROYAL_ASSEMBLY '+JSON.stringify({engine:engine.name(),mixedTranslation:true,rotationControl:true,groupScaleControl:true,independentAxisControl:true,unchangedOccupants:true}));
     // P6B: the previously disabled territorial copy controls now have
     // their own mounted Review/cancel witness; mirror and formation stay gated.
     for(const [kind,index] of [['region',2],['settlement',3]]){
      const source=groupAfter.project.world.entities.find(e=>e.id===insertedIds[index]),ring=source.geometry.polygons[0].outer;
      await get('nw-kind').selectOption(kind);await get('nw-entity').selectOption(source.id);await get('nw-tool-select').click();
      assert(await get('nw-copy').isEnabled());assert(await get('nw-duplicate').isEnabled());assert(await get('nw-mirror-x').isDisabled());
      await get('nw-copy-mode').selectOption('copy');await get('nw-map').focus();await page.keyboard.press('Control+c');
      assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
      const destination=await drawPoint({x:(Math.min(...ring.map(p=>p.x))+Math.max(...ring.map(p=>p.x)))/2+20,y:(Math.min(...ring.map(p=>p.y))+Math.max(...ring.map(p=>p.y)))/2});
      // drawPoint exports an archive via the Save button, which owns focus.
      await get('nw-map').focus();assert(await get('nw-map').evaluate(node=>node===document.activeElement));
      await page.keyboard.press('Control+v');assert.match(await get('nw-preview-label').textContent(),/LIVE.*paste/,await get('nw-status').textContent());assert(await get('nw-apply').isDisabled());
      await page.mouse.move(destination.screen.x,destination.screen.y);assert.deepEqual(await snapshot(),groupAfter);
      await page.mouse.click(destination.screen.x,destination.screen.y);assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
      assert.deepEqual(await snapshot(),groupAfter);await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),groupAfter);
     }
     console.log('ROYAL_TERRITORIES '+JSON.stringify({engine:engine.name(),region:true,settlement:true,liveImmutable:true,reviewCancel:true,mirrorGated:true}));
    {
     const [buildingId,parcelId,regionId]=insertedIds,b=groupAfter.project.world.entities.find(e=>e.id===buildingId),t=b.geometry.transform;
     await get('nw-kind').selectOption('auto');await get('nw-entity').selectOption(regionId);
     const overlap=await drawPoint({x:t.x+5,y:t.y+5});
     const openOverlap=async()=>{await page.mouse.click(overlap.screen.x,overlap.screen.y,{button:'right'});assert(await get('nw-context-menu').isVisible());};
     await openOverlap();assert.equal(await get('nw-selected-id').textContent(),regionId);
     await get('nw-context-add-overlap').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
     await openOverlap();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
     await get('nw-context-select-overlap').click();assert.equal(await get('nw-selected-id').textContent(),buildingId);
     await openOverlap();await get('nw-context-select-overlap').click();assert.equal(await get('nw-selected-id').textContent(),parcelId);
     assert.deepEqual(await snapshot(),groupAfter);assert(await get('nw-apply').isDisabled());
     console.log('ROYAL_INTERACTION '+JSON.stringify({engine:engine.name(),lowerLayerPreserved:true,groupPreserved:true,addOverlap:true,cycleOverlap:true,acceptedUnchanged:true}));
    }
    {
     const regionId=insertedIds[2],b=await snapshot(),region=b.project.world.entities.find(e=>e.id===regionId),ring=region.geometry.polygons[0].outer;
     await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(regionId);await get('nw-tool-select').click();
     await get('nw-auto-commit-gesture').check();await get('nw-allow-access-loss').uncheck();
     const world={x:ring.reduce((n,p)=>n+p.x,0)/ring.length,y:ring.reduce((n,p)=>n+p.y,0)/ring.length};
     const {screen,frame}=await drawPoint(world),pixels=Math.max(8,Math.round(frame.camera.zoom));
     await get('nw-map').focus();await page.keyboard.down('q');try{await page.mouse.move(screen.x,screen.y);await page.mouse.down();await page.mouse.move(screen.x+pixels,screen.y,{steps:5});
     assert.deepEqual(await snapshot(),b);await page.mouse.up();}finally{await page.keyboard.up('q');}
     const committed=await snapshot();assert.equal(committed.revision,b.revision+1);assert(await get('nw-apply').isDisabled(),await get('nw-status').textContent());
     assert.notDeepEqual(committed.project.world.entities.find(e=>e.id===regionId),region);
     assert.deepEqual(committed.project.world.entities.filter(e=>e.id!==regionId),b.project.world.entities.filter(e=>e.id!==regionId));assert.deepEqual(committed.project.world.relations,b.project.world.relations);
     await get('nw-undo').click();assert.deepEqual((await snapshot()).project,b.project);
     await get('nw-redo').click();assert.deepEqual((await snapshot()).project,committed.project);
     const beforeApi=await snapshot(),apiReview=await page.evaluate(id=>window.Mappo.edit.preview({operation:'translate',targetId:id,dx:1,dy:0}),regionId);
     assert(apiReview.requiresConsent);assert.deepEqual(await snapshot(),beforeApi);await get('nw-cancel').click();
     await get('nw-auto-commit-gesture').uncheck();console.log('ROYAL_ROUTINE_GESTURE '+JSON.stringify({engine:engine.name(),liveImmutable:true,releaseCommit:true,rootOnly:true,undoRedo:true,apiConsent:true}));
    }
    // Integration Trial V1: the same inserted and moved region passes
    // through pending boundary -> V -> routine point edit -> restored
    // transform tool -> reviewed boundary -> history -> offline archive.
    {
     const id=insertedIds[2],before=await snapshot(),hist=await page.evaluate(()=>window.Mappo.edit.history());
     const getRegion=s=>s.project.world.entities.find(e=>e.id===id);
     const press=async key=>{await get('nw-map').focus();await page.keyboard.press(key);};
     await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(id);
     await get('nw-tool-select').click();await get('nw-transform-guides').check();await get('nw-pivot-mode').selectOption('center');
     await get('nw-geometry-snap').selectOption('off');await get('nw-live-snap').uncheck();
     await get('nw-auto-commit-gesture').check();await get('nw-allow-access-loss').uncheck();
     const boundary=async base=>{
      const f=await captureDrawFrame(),layout=nwAreaHandleLayout(nwRenderPlan(base.project),[id],f.camera,f.rect.width,f.rect.height),h=layout.handles.find(h=>h.edge==='e');
      const from={x:f.rect.x+h.x,y:f.rect.y+h.y};
      assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',from),'integration side grip obscured');
      await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+12,from.y,{steps:4});
      assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),base);
      await page.mouse.up();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/boundary expansion/);assert.deepEqual(await snapshot(),base);
     };
     await get('nw-auto-commit-gesture').uncheck();
     await boundary(before);
     await press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'points');assert(await get('nw-apply').isDisabled());
     assert.equal(await get('nw-selected-id').textContent(),id);assert.deepEqual(await snapshot(),before);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),hist);
     await get('nw-auto-commit-gesture').check();
     const ring=getRegion(before).geometry.polygons[0].outer,v=ring[0],cx=ring.reduce((n,p)=>n+p.x,0)/ring.length,cy=ring.reduce((n,p)=>n+p.y,0)/ring.length;
     const {screen:p,frame:f}=await drawPoint(v),dx=v.x<cx?-9:9,dy=v.y<cy?9:-9;
     await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+dx,p.y+dy,{steps:4});
     assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),before);
     await page.mouse.up();const moved=await snapshot();assert.equal(moved.revision,before.revision+1);assert(await get('nw-apply').isDisabled(),await get('nw-status').textContent());
     const mx=Math.round(dx/f.camera.zoom*1000)/1000,my=Math.round(-dy/f.camera.zoom*1000)/1000;
     assert.deepEqual(getRegion(moved).geometry.polygons[0].outer,ring.map((v,i)=>i===0?{x:v.x+mx||0,y:v.y+my||0}:v));
     assert.deepEqual(moved.project.world.entities.filter(e=>e.id!==id),before.project.world.entities.filter(e=>e.id!==id));assert.deepEqual(moved.project.world.relations,before.project.world.relations);
     await press('v');assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');assert.equal(await get('nw-selected-id').textContent(),id);
     await get('nw-undo').click();const restored=await snapshot();assert.deepEqual(restored.project,before.project);
     await get('nw-redo').click();assert.deepEqual((await snapshot()).project,moved.project);
     await get('nw-undo').click();const edgeBase=await snapshot();assert.deepEqual(edgeBase.project,before.project);
     await get('nw-auto-commit-gesture').uncheck();
     await boundary(edgeBase);await press('e');const expanded=await snapshot();
     assert.equal(expanded.revision,edgeBase.revision+1);assert(await get('nw-apply').isDisabled());
     const east=Math.max(...ring.map(p=>p.x)),expandedRing=getRegion(expanded).geometry.polygons[0].outer;
     for(let k=0;k<ring.length;k++){assert.equal(expandedRing[k].y,ring[k].y);if(ring[k].x===east)assert(expandedRing[k].x>east);else assert.equal(expandedRing[k].x,ring[k].x);}
     assert.deepEqual(expanded.project.world.relations,edgeBase.project.world.relations);
     await get('nw-undo').click();assert.deepEqual((await snapshot()).project,edgeBase.project);
     await get('nw-redo').click();assert.deepEqual((await snapshot()).project,expanded.project);
     const download=page.waitForEvent('download');await get('nw-save').click();const bytes=await readFile(await (await download).path());
     await get('nw-open').setInputFiles({name:'royal-integration-v1.mappo.json',mimeType:'application/json',buffer:bytes});
     await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
     assert.deepEqual(nwCanonicalWorldBytes((await snapshot()).project),nwCanonicalWorldBytes(expanded.project));assert(await get('nw-apply').isDisabled());
     await get('nw-auto-commit-gesture').uncheck();await get('nw-transform-guides').uncheck();await get('nw-tool-select').click();
     console.log('ROYAL_INTEGRATION_V1 '+JSON.stringify({engine:engine.name(),oneObject:true,boundaryConsent:true,vSupersession:true,pointReleaseCommit:true,restoredScaleTool:true,exactGeometry:true,undoRedo:true,archiveRoundTrip:true}));
    }
    console.log('ROYAL_LANDS_ACCEPTANCE '+JSON.stringify({engine:engine.name(),insertMenu:true,allFourKinds:true,move:true,rotateControl:true,resizeControl:true}));
   await setupDraw();
   await page.evaluate(()=>{const a=window.Mappo,r=a.edit.preview({operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));});
   await get('nw-fit').click();
   const constructionBase=await snapshot(),position=await drawPoint({x:520,y:515});await page.mouse.click(position.screen.x,position.screen.y,{button:'right'});await get('nw-context-insert').click();await get('nw-context-insert-building-functional').click();
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*insert/);assert.deepEqual(await snapshot(),constructionBase);
   await get('nw-insert-angle').fill('-90');await get('nw-insert-frontage').selectOption('east');assert.deepEqual(await snapshot(),constructionBase);
   await page.mouse.click(position.screen.x,position.screen.y);
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),constructionBase);await get('nw-map').focus();await page.keyboard.press('e');
   const constructionAfter=await snapshot(),newBuilding=constructionAfter.project.world.entities.find(e=>e.kind==='building'&&!constructionBase.project.world.entities.some(x=>x.id===e.id));assert.equal(newBuilding.payload.functionalClass,'access-required');assert.equal(newBuilding.geometry.transform.rotation,-Math.PI/2);assert.deepEqual(newBuilding.payload.ports[0].point,{x:10,y:5});assert(constructionAfter.project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===newBuilding.id));
   console.log('ROYAL_CONSTRUCTION '+JSON.stringify({engine:engine.name(),functionalInsert:true,atomicAccess:true}));
   // Reusable clipboard against real mounted public Review/Apply.
   const applyClipboardIntent=async q=>page.evaluate(intent=>{const a=window.Mappo,r=a.edit.preview(intent);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects.find(e=>e.kind==='building')?.id;},q);
   const sourceId=await applyClipboardIntent({operation:'building-create',minX:600,minY:600,maxX:608,maxY:608,height:3,angleDegrees:37});
   await get('nw-entity').selectOption(sourceId);await get('nw-map').focus();await page.keyboard.press('Control+c');
   assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
   await applyClipboardIntent({operation:'building-create',minX:660,minY:660,maxX:668,maxY:668,height:3});
   await get('nw-copy-dx').fill('20');await get('nw-copy-dy').fill('0');await get('nw-copy-mode').selectOption('copy');
   const clipBase=await snapshot(),original=entity(clipBase,sourceId);
   await get('nw-map').focus();await page.keyboard.press('Control+Shift+v');
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),clipBase);
   await get('nw-map').focus();
   await page.evaluate(()=>{const root=document.getElementById('nw-details');window.__momentumDetails={clears:0};window.__momentumDetailsObserver=new MutationObserver(records=>{window.__momentumDetails.clears+=records.filter(r=>r.target===root&&r.removedNodes.length>0).length;});window.__momentumDetailsObserver.observe(root,{childList:true});});
   await page.keyboard.press('e');
   const detailsPass=await page.evaluate(()=>{window.__momentumDetailsObserver.disconnect();const result=window.__momentumDetails;delete window.__momentumDetailsObserver;delete window.__momentumDetails;return result;});
   assert.equal(detailsPass.clears,1,'Accepted clipboard copy refreshes inspector once');
   console.log('ROYAL_MOMENTUM_UI '+JSON.stringify({engine:engine.name(),inspectorClears:detailsPass.clears}));
   const clipOne=await snapshot();assert.deepEqual(entity(clipOne,sourceId),original);
   const copiedSelection=clipOne.project.world.entities.find(e=>e.kind==='building'&&!entity(clipBase,e.id));assert.equal(await get('nw-entity').inputValue(),copiedSelection.id);
   assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
   await get('nw-copy-dx').fill('40');await get('nw-map').focus();await page.keyboard.press('Control+Shift+v');
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),clipOne);
   await get('nw-map').focus();await page.keyboard.press('e');
   const clipTwo=await snapshot(),copies=clipTwo.project.world.entities.filter(e=>e.kind==='building'&&!entity(clipBase,e.id));
   assert.equal(copies.length,2);assert.deepEqual(copies.map(e=>e.geometry.transform.x-original.geometry.transform.x).sort((a,b)=>a-b),[20,40]);
   assert(copies.every(e=>e.geometry.transform.rotation===original.geometry.transform.rotation));
   await get('nw-copy-dx').fill('60');await get('nw-map').focus();await page.keyboard.press('Control+Shift+v');
   assert(await get('nw-apply').isEnabled());await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),clipTwo);
   await get('nw-fit').click();
   const stampPoint=await drawPoint({x:604,y:640});
   await page.mouse.move(stampPoint.screen.x,stampPoint.screen.y);await get('nw-map').focus();await page.keyboard.press('Control+v');
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*paste/);assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),clipTwo);
   await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),clipTwo);
   await page.keyboard.press('Control+v');await page.mouse.move(stampPoint.screen.x,stampPoint.screen.y);await page.mouse.click(stampPoint.screen.x,stampPoint.screen.y);
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),clipTwo);
   await get('nw-map').focus();await page.keyboard.press('e');
   const stampAfter=await snapshot(),stamped=stampAfter.project.world.entities.find(e=>e.kind==='building'&&!entity(clipTwo,e.id));
   assert(stamped);assert.equal(stamped.geometry.transform.rotation,original.geometry.transform.rotation);assert.deepEqual(entity(stampAfter,sourceId),original);
   const stampTolerance=2/stampPoint.frame.camera.zoom+.001;
   assert(Math.abs(stamped.geometry.transform.x-original.geometry.transform.x)<=stampTolerance);
   assert(Math.abs(stamped.geometry.transform.y-original.geometry.transform.y-36)<=stampTolerance);
   console.log('ROYAL_STAMP '+JSON.stringify({engine:engine.name(),liveImmutable:true,cancel:true,clickReview:true,apply:true,pose:true}));
   await setupDraw();assert.match(await get('nw-clipboard-status').textContent(),/empty/i);
   // Nine roots exercise real keyboard clipboard, map stamp, distant numeric paste and atomic history.
   const bulkIds=await page.evaluate(text=>{const a=window.Mappo,doc=JSON.parse(text),w=doc.project.world;w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];a.world.importArchive({text:JSON.stringify(doc),replace:true});const ids=[];for(let i=0;i<9;i++){const x=700+i*4,r=a.edit.preview({operation:'building-create',minX:x,minY:700,maxX:x+2,maxY:702,height:3});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));ids.push(r.effects.find(e=>e.kind==='building').id);}return ids;},drawArchive);
   if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
   await get('nw-tool-select').click();
   if(!await get('nw-administration').evaluate(e=>e.open))await get('nw-administration').locator('summary').click();
   await get('nw-kind').selectOption('building');await get('nw-origin-filter').selectOption('all');await get('nw-select-all').click();
   assert.equal(await get('nw-selection-count').textContent(),'9 selected');assert(await get('nw-copy').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('Control+c');assert.match(await get('nw-clipboard-status').textContent(),/9 copied/);
   await get('nw-copy-dx').fill('0');await get('nw-copy-dy').fill('250');await get('nw-copy-mode').selectOption('copy');
   const bulkBefore=await snapshot();await get('nw-map').focus();await page.keyboard.press('Control+v');assert.match(await get('nw-preview-label').textContent(),/LIVE.*paste/);await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),bulkBefore);
   await get('nw-map').focus();await page.keyboard.press('Control+Shift+v');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await page.keyboard.press('e');
   const bulkAfter=await snapshot();assert.equal(bulkAfter.project.world.entities.length,bulkBefore.project.world.entities.length+9);for(const id of bulkIds)assert.deepEqual(entity(bulkAfter,id),entity(bulkBefore,id));
   assert.match(await get('nw-clipboard-status').textContent(),/9 copied/);
   await page.evaluate(()=>window.Mappo.edit.undo());assert.deepEqual((await snapshot()).project.world.entities,bulkBefore.project.world.entities);
   await page.evaluate(()=>window.Mappo.edit.redo());assert.deepEqual((await snapshot()).project,bulkAfter.project);
   console.log('ROYAL_ABOLITION '+JSON.stringify({engine:engine.name(),roots:9,offset:250,clipboard:true,stamp:true,paste:true,undoRedo:true}));
   await setupDraw();
   // Mounted public hierarchy Review/Apply; original endpoints and unselected
   // member remain untouched. Use explicit IDs rather than hit-test ambiguity.
   const lineage=await page.evaluate(()=>{
    const a=window.Mappo,apply=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
    const box=x=>({minX:x,minY:600,maxX:x+8,maxY:608});
    const parent=apply({operation:'container-create',containerKind:'settlement',...box(600)});
    const region=apply({operation:'container-create',containerKind:'region',...box(612)});
    const parcel=apply({operation:'land-create',...box(624)});
    const outsider=apply({operation:'land-create',...box(636)});
    apply({operation:'admin-attach',sourceId:region,targetId:parent,relationKind:'member-of'});
    apply({operation:'admin-attach',sourceId:parcel,targetId:region,relationKind:'admin-owner'});
    apply({operation:'admin-attach',sourceId:outsider,targetId:region,relationKind:'admin-owner'});
    return {parent,region,parcel,outsider};
   });
   const lineageBase=await snapshot(),lineageReview=await page.evaluate(({parent,region,parcel})=>window.Mappo.edit.preview({operation:'replicate',targetIds:[parent,region,parcel],mode:'copy',dx:0,dy:30}),lineage);
   assert.equal(lineageReview.effects.length,5);assert.deepEqual(await snapshot(),lineageBase);assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');
   const lineageAfter=await snapshot(),newByKind=kind=>lineageReview.effects.find(e=>e.kind===kind).id;
   assert.equal(await get('nw-selection-count').textContent(),'3 selected');
   assert(lineageAfter.project.world.relations.some(r=>r.kind==='member-of'&&r.sourceId===newByKind('region')&&r.targetId===newByKind('settlement')));
   assert(lineageAfter.project.world.relations.some(r=>r.kind==='admin-owner'&&r.sourceId===newByKind('parcel')&&r.targetId===newByKind('region')));
   for(const r of lineageBase.project.world.relations)assert.deepEqual(lineageAfter.project.world.relations.find(x=>x.id===r.id),r);
   assert(!lineageAfter.project.world.relations.some(r=>r.sourceId===lineage.outsider&&r.targetId===newByKind('region')));
   console.log('ROYAL_LINEAGE '+JSON.stringify({engine:engine.name(),selectedRoots:3,internalLinks:2,originalsPreserved:true,reviewImmutable:true}));
   // P7A: a physical non-midpoint click determines the fraction on an
   // axis-aligned region edge; numeric fraction remains an independent input.
   await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(lineage.region);await get('nw-tool-select').click();
   await get('nw-fit').click();
   const sculptBase=await snapshot(),sculptRegion=entity(sculptBase,lineage.region),sculptRing=sculptRegion.geometry.polygons[0].outer;
   const a0=sculptRing[0],b0=sculptRing[1],quarter={x:a0.x+(b0.x-a0.x)/4,y:a0.y+(b0.y-a0.y)/4};
   const quarterPoint=await drawPoint(quarter);
   await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-fraction').fill('0.75');
   await page.mouse.click(quarterPoint.screen.x,quarterPoint.screen.y);
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),sculptBase);
   const clickFraction=Number(await get('nw-vertex-fraction').inputValue()),fractionTolerance=1/(quarterPoint.frame.camera.zoom*Math.hypot(b0.x-a0.x,b0.y-a0.y))+.001;
   assert(Math.abs(clickFraction-.25)<=fractionTolerance);assert(clickFraction<.5);
   await get('nw-map').focus();await page.keyboard.press('e');
   const sculptAfter=await snapshot(),newRing=entity(sculptAfter,lineage.region).geometry.polygons[0].outer;
   assert.equal(newRing.length,sculptRing.length+1);assert.deepEqual(newRing[1],{x:a0.x+(b0.x-a0.x)*clickFraction,y:a0.y+(b0.y-a0.y)*clickFraction});
   assert.deepEqual(newRing.filter((_,i)=>i!==1),sculptRing);assert.deepEqual(sculptAfter.project.world.relations,sculptBase.project.world.relations);
   console.log('ROYAL_SCULPTOR_INSERT '+JSON.stringify({engine:engine.name(),nonMidpoint:true,exactFraction:true,reviewImmutable:true,unchangedRelations:true}));
   // Use the opposite edge and deliberately right-click six CSS pixels
   // outside it, not on the mathematically exact line.
   const oppositeA=newRing[3],oppositeB=newRing[4],mid={x:(oppositeA.x+oppositeB.x)/2,y:(oppositeA.y+oppositeB.y)/2};
   const target=await drawPoint(mid),pa=nwFramePoint(target.frame,oppositeA),pb=nwFramePoint(target.frame,oppositeB);
   const length=Math.hypot(pb.x-pa.x,pb.y-pa.y),right={x:Math.round(target.screen.x+(pa.y-pb.y)/length*6),y:Math.round(target.screen.y+(pb.x-pa.x)/length*6)};
   await get('nw-vertex-mode').selectOption('off');
   await page.mouse.click(right.x,right.y,{button:'right'});assert(await get('nw-context-vertex-insert-context').isHidden());
   await page.keyboard.press('Escape');
   await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(lineage.region);
   await get('nw-vertex-mode').selectOption('points');
   await page.mouse.click(right.x,right.y,{button:'right'});assert(await get('nw-context-vertex-insert-context').isVisible());assert(await get('nw-context-vertex-insert-context').isEnabled());
   await get('nw-context-vertex-insert-context').click();
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),sculptAfter);assert.equal(await get('nw-vertex-mode').inputValue(),'points');
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),sculptAfter);
   await page.mouse.click(right.x,right.y,{button:'right'});await get('nw-context-vertex-insert-context').click();
   await get('nw-map').focus();await page.keyboard.press('e');
   const contextAfter=await snapshot(),contextRing=entity(contextAfter,lineage.region).geometry.polygons[0].outer;
   assert.equal(contextRing.length,newRing.length+1);assert.deepEqual(contextRing.filter((_,i)=>i!==4),newRing);
   assert.deepEqual(contextAfter.project.world.relations,sculptAfter.project.world.relations);
   console.log('ROYAL_SCULPTOR_CONTEXT '+JSON.stringify({engine:engine.name(),offEdgePixels:6,vertexOnly:true,pointModeRetained:true,cancel:true,apply:true}));
   await get('nw-vertex-mode').selectOption('off');
   const chiselId=await page.evaluate(()=>{const a=window.Mappo,r=a.edit.preview({operation:'container-create',containerKind:'region',minX:700,minY:600,maxX:760,maxY:640});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;});
   await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(chiselId);await get('nw-tool-select').click();await get('nw-fit').click();
   const chiselBase=await snapshot(),chiselRing=entity(chiselBase,chiselId).geometry.polygons[0].outer;
   const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
   const edge0=await drawPoint(midpoint(chiselRing[0],chiselRing[1])),edge1=await drawPoint(midpoint(chiselRing[1],chiselRing[2]));
   await get('nw-vertex-mode').selectOption('edges');await page.mouse.click(edge0.screen.x,edge0.screen.y);
   await page.keyboard.down('Shift');try{await page.mouse.click(edge1.screen.x,edge1.screen.y);}finally{await page.keyboard.up('Shift');}
   assert.match(await get('nw-vertex-count').textContent(),/2 control/);assert.deepEqual(await snapshot(),chiselBase);
   await get('nw-vertex-dx').fill('3');await get('nw-vertex-dy').fill('2');await get('nw-vertex-move').click();
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),chiselBase);
   await get('nw-map').focus();await page.keyboard.press('e');
   const chiselAfter=await snapshot(),movedRing=entity(chiselAfter,chiselId).geometry.polygons[0].outer;
   assert.deepEqual(movedRing,chiselRing.map((v,i)=>i<3?{x:v.x+3,y:v.y+2}:v));
   assert.deepEqual(chiselAfter.project.world.relations,chiselBase.project.world.relations);
   assert.deepEqual(chiselAfter.project.world.entities.filter(e=>e.id!==chiselId),chiselBase.project.world.entities.filter(e=>e.id!==chiselId));
   console.log('ROYAL_CHISEL '+JSON.stringify({engine:engine.name(),shiftMultiEdge:true,sharedEndpointOnce:true,reviewImmutable:true,exactMovement:true}));
   // Append a hole to the existing region, preserving the accepted outer ring.
   await get('nw-vertex-mode').selectOption('off');
   await get('nw-kind').selectOption('region');await get('nw-entity').selectOption(chiselId);await get('nw-tool-select').click();await get('nw-fit').click();
   const engravingBase=await snapshot(),engravingPolygon=entity(engravingBase,chiselId).geometry.polygons[0];
   const holePoints=[];for(const p of [{x:716,y:612},{x:738,y:612},{x:738,y:628},{x:716,y:628}])holePoints.push(await drawPoint(p));
   await get('nw-land-draw-kind').selectOption('append-hole');await get('nw-land-draw-polygon').fill('1');await get('nw-land-draw-start').click();
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*land drawing/);assert(await get('nw-land-draw-part').isDisabled());
   for(const p of holePoints)await page.mouse.click(p.screen.x,p.screen.y);
   assert.deepEqual(await snapshot(),engravingBase);
   await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),engravingBase);
   await get('nw-map').focus();await page.keyboard.press('e');
   const engraved=await snapshot(),engravedPolygon=entity(engraved,chiselId).geometry.polygons[0];
   assert.deepEqual(engravedPolygon.outer,engravingPolygon.outer);assert.equal(engravedPolygon.holes.length,engravingPolygon.holes.length+1);assert.equal(engravedPolygon.holes.at(-1).length,4);
   assert.deepEqual(engraved.project.world.relations,engravingBase.project.world.relations);assert.deepEqual(engraved.project.world.entities.filter(e=>e.id!==chiselId),engravingBase.project.world.entities.filter(e=>e.id!==chiselId));
   await get('nw-undo').click();assert.deepEqual((await snapshot()).project,engravingBase.project);await get('nw-redo').click();assert.deepEqual((await snapshot()).project,engraved.project);
   console.log('ROYAL_ENGRAVER '+JSON.stringify({engine:engine.name(),appendHole:true,originalOuter:true,reviewImmutable:true,undoRedo:true}));
   const buildingId=await page.evaluate(()=>{const a=window.Mappo,r=a.edit.preview({operation:'building-create',minX:800,minY:600,maxX:850,maxY:650,height:4});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;});
   await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(buildingId);await get('nw-tool-select').click();await get('nw-fit').click();
   const ringBase=await snapshot(),originalBuilding=entity(ringBase,buildingId),contextPoint=await drawPoint({x:825,y:625}),ringPoints=[];
   for(const p of [{x:812,y:612},{x:838,y:612},{x:838,y:638},{x:812,y:638}])ringPoints.push(await drawPoint(p));
   await page.mouse.click(contextPoint.screen.x,contextPoint.screen.y,{button:'right'});assert(await get('nw-context-add-hole-context').isVisible());assert(await get('nw-context-add-part-context').isVisible());
   await get('nw-context-add-hole-context').click();assert.match(await get('nw-preview-label').textContent(),/LIVE.*land drawing/);
   for(const p of ringPoints)await page.mouse.click(p.screen.x,p.screen.y);
   assert.deepEqual(await snapshot(),ringBase);await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snapshot(),ringBase);
   await get('nw-map').focus();await page.keyboard.press('e');
   const ringAfter=await snapshot(),newBuildingRing=entity(ringAfter,buildingId);assert.equal(newBuildingRing.geometry.polygons[0].holes.length,1);
   assert.deepEqual(newBuildingRing.geometry.polygons[0].outer,originalBuilding.geometry.polygons[0].outer);assert.deepEqual(newBuildingRing.geometry.transform,originalBuilding.geometry.transform);assert.deepEqual(ringAfter.project.world.relations,ringBase.project.world.relations);
   console.log('ROYAL_BUILDING_ENGRAVER '+JSON.stringify({engine:engine.name(),contextHole:true,contextPartVisible:true,posePreserved:true,immutableReview:true}));
   // Presentation-only: preserve command nodes, eligibility and accepted city.
   const simplificationBase=await snapshot(),moreCommands=get('nw-more-commands');
   await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(buildingId);
   assert(await get('nw-inspector-copy').isVisible());assert(await get('nw-inspector-retire').isVisible());
   assert.equal(await moreCommands.getAttribute('open'),null);
   assert(await get('nw-inspector-workspace').isHidden());await moreCommands.locator('summary').click();
   assert(await get('nw-inspector-workspace').isVisible());assert(await get('nw-inspector-fit').isVisible());
   assert(await get('nw-inspector-copy').isVisible());await moreCommands.locator('summary').click();
   assert(await get('nw-inspector-workspace').isHidden());assert.deepEqual(await snapshot(),simplificationBase);
   console.log('ROYAL_SIMPLIFICATION '+JSON.stringify({engine:engine.name(),primaryVisible:true,secondaryDisclosure:true,acceptedUnchanged:true}));
   // Owner courtyard regression: physical side/corner grips must scale holes.
   await get('nw-tool-select').click();await get('nw-transform-guides').check();await get('nw-auto-commit-gesture').uncheck();await get('nw-pivot-mode').selectOption('center');
   const courtyardFrame=await captureDrawFrame();
   for(const [name,dx,dy] of [['e',12,0],['ne',12,-10]]){
    const before=await snapshot(),old=entity(before,buildingId).geometry;
    const layout=nwBoundaryHandleLayout(nwRenderPlan(before.project),[buildingId],courtyardFrame.camera,courtyardFrame.rect.width,courtyardFrame.rect.height,null,old.transform.rotation);
    const h=layout.handles.find(h=>h.kind==='scale'&&(h.edge===name||h.corner===name)),from={x:courtyardFrame.rect.x+h.x,y:courtyardFrame.rect.y+h.y};
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+dx,from.y+dy,{steps:4});
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),before);
    await page.mouse.up();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
    assert.match(await get('nw-preview-label').textContent(),/resize.*× X.*× Y/);assert.deepEqual(await snapshot(),before);
    await get('nw-apply').click();const after=await snapshot(),next=entity(after,buildingId).geometry;
    const span=(ring,key)=>Math.max(...ring.map(p=>p[key]))-Math.min(...ring.map(p=>p[key]));
    const a=old.polygons[0],b=next.polygons[0],fx=span(b.outer,'x')/span(a.outer,'x'),fy=span(b.outer,'y')/span(a.outer,'y');
    assert(fx>1);assert(name==='ne'?fy>1:Math.abs(fy-1)<1e-9);
    assert(Math.abs(span(b.holes[0],'x')/span(a.holes[0],'x')-fx)<1e-9);
    assert(Math.abs(span(b.holes[0],'y')/span(a.holes[0],'y')-fy)<1e-9);
    assert(Math.abs(next.transform.x-old.transform.x)<1e-7&&Math.abs(next.transform.y-old.transform.y)<1e-7);
    assert.equal(next.transform.rotation,old.transform.rotation);assert.deepEqual(after.project.world.relations,before.project.world.relations);
    await get('nw-undo').click();assert.deepEqual((await snapshot()).project,before.project);
   }
   await get('nw-transform-guides').uncheck();
   console.log('ROYAL_COURTYARD_RESIZE '+JSON.stringify({engine:engine.name(),side:true,corner:true,holeScales:true,anchor:true,immutableReview:true,undo:true}));
   // A new decorative building with skewed edges, independent of courtyard tests.
   const angledId=await page.evaluate(()=>{const api=window.Mappo,r=api.edit.preview({operation:'building-create',minX:870,minY:600,maxX:930,maxY:660,height:4});api.edit.apply(r.reviewId,r.effects.map(e=>e.id));const id=r.effects[0].id,q=api.edit.preview({operation:'vertex-move',vertices:[{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:2}],dx:-12,dy:-8},api.edit.vertexReference());api.edit.apply(q.reviewId,q.effects.map(e=>e.id));return id;});
   await get('nw-kind').selectOption('building');await get('nw-entity').selectOption(angledId);await get('nw-tool-select').click();await get('nw-fit').click();await get('nw-transform-guides').check();
   const angledFrame=await captureDrawFrame(),angledBase=await snapshot(),angledEntity=entity(angledBase,angledId),angledPlan=nwRenderPlan(angledBase.project),angledGuide=nwVertexGuide(angledPlan,angledId);
   const angledLayout=nwExteriorGripLayout(nwBoundaryHandleLayout(angledPlan,[angledId],angledFrame.camera,angledFrame.rect.width,angledFrame.rect.height,null,angledEntity.geometry.transform.rotation),angledGuide,angledFrame.camera,angledFrame.rect.width,angledFrame.rect.height);
   const skew=angledLayout.handles.find(h=>h.boundaryKey);assert(skew,'no physical angled edge grip');const skewSide=nwPhysicalBoundarySide(angledGuide,skew.boundaryKey);
   const start={x:Math.round(angledFrame.rect.x+skew.x),y:Math.round(angledFrame.rect.y+skew.y)},delta={x:Math.round(skewSide.axis.x*10),y:Math.round(-skewSide.axis.y*10)};
   await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(start.x+delta.x,start.y+delta.y,{steps:4});
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);assert.deepEqual(await snapshot(),angledBase);
   await page.mouse.up();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/boundary expansion/);
   await get('nw-apply').click();const angledAfter=await snapshot(),beforeRing=angledEntity.geometry.polygons[0].outer,afterRing=entity(angledAfter,angledId).geometry.polygons[0].outer,i=skewSide.edge.address.vertexIndex,j=(i+1)%beforeRing.length;
   assert.notDeepEqual(afterRing[i],beforeRing[i]);for(let k=0;k<beforeRing.length;k++)if(k!==i&&k!==j)assert.deepEqual(afterRing[k],beforeRing[k]);
   const moved={x:afterRing[i].x-beforeRing[i].x,y:afterRing[i].y-beforeRing[i].y},edgeVector={x:beforeRing[j].x-beforeRing[i].x,y:beforeRing[j].y-beforeRing[i].y};
   assert(Math.abs(moved.x*edgeVector.x+moved.y*edgeVector.y)<1e-7);assert.deepEqual(angledAfter.project.world.relations,angledBase.project.world.relations);
   await get('nw-undo').click();assert.deepEqual((await snapshot()).project,angledBase.project);await get('nw-transform-guides').uncheck();
   console.log('ROYAL_ANGLES '+JSON.stringify({engine:engine.name(),physicalSkewGrip:true,normalMotion:true,untouchedVertices:true,undo:true}));
   // Owner QA: V must not refit the city, even when compact toolbar rows
   // disappear. Screen projection of the same point and zoom stay fixed.
   const wasAdvanced=await get('nw-all-controls').getAttribute('aria-expanded')==='true';
   if(wasAdvanced)await get('nw-all-controls').click();
   await get('nw-tool-select').click();await get('nw-fit').click();await get('nw-zoom-in').click();
   const cameraBase=await snapshot(),cameraBefore=await captureDrawFrame(),probe=angledPlan.areas.find(a=>a.id===angledId).polygons[0].outer[0];
   const assertStable=async()=>{const f=await captureDrawFrame(),a=nwFramePoint(cameraBefore,probe),b=nwFramePoint(f,probe);assert.equal(f.camera.zoom,cameraBefore.camera.zoom);assert(Math.hypot(a.x-b.x,a.y-b.y)<.5,'vertex mode shifted map '+JSON.stringify({a,b}));};
   await get('nw-map').focus();await page.keyboard.press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'points');await assertStable();
   assert(await get('nw-entity').isDisabled());assert(await get('nw-kind').isDisabled());assert(await get('nw-clear').isDisabled());
   // The old test clicked inside the other building's hole. Use that
   // empty point to prove no switch, and its solid wall for real picking.
   const empty=await drawPoint({x:825,y:625});await page.mouse.click(empty.screen.x,empty.screen.y);
   assert.equal(await get('nw-selected-id').textContent(),angledId);assert.equal(await get('nw-vertex-mode').inputValue(),'points');
   const other=await drawPoint({x:805,y:625});
   await page.mouse.move(other.screen.x,other.screen.y);await get('nw-map').focus();await page.keyboard.press('c');
   await page.mouse.click(other.screen.x,other.screen.y,{button:'right'});assert.equal(await get('nw-selected-id').textContent(),angledId);assert(await get('nw-context-clear').isDisabled());
   await page.keyboard.press('Escape');assert.equal(await get('nw-vertex-mode').inputValue(),'points');assert.deepEqual(await snapshot(),cameraBase);
   await page.mouse.click(other.screen.x,other.screen.y);assert.equal(await get('nw-vertex-mode').inputValue(),'off');assert.equal(await get('nw-selected-id').textContent(),buildingId);assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');await assertStable();assert.deepEqual(await snapshot(),cameraBase);
   await get('nw-map').focus();await page.keyboard.press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'points');
   await page.keyboard.press('v');assert.equal(await get('nw-vertex-mode').inputValue(),'off');await assertStable();
   // Compact inspector intentionally collapses Find or filter selection.
   // Open its actual disclosure before interacting with the restored picker.
   assert(await get('nw-entity').isEnabled());const focusPicker=get('nw-selection-picker');
   if(await focusPicker.getAttribute('open')===null)await focusPicker.locator('summary').click();
   assert(await get('nw-entity').isVisible());await get('nw-entity').selectOption(buildingId);assert.equal(await get('nw-selected-id').textContent(),buildingId);
   if(wasAdvanced)await get('nw-all-controls').click();
   console.log('ROYAL_VERTEX_FOCUS '+JSON.stringify({engine:engine.name(),screenAnchor:true,zoomPreserved:true,emptyClickPreservesMode:true,contextAndCycleLocked:true,clickExitsAndSelects:true,unlockedOnExit:true}));
   await setupDraw();
   console.log('ROYAL_CLIPBOARD '+JSON.stringify({engine:engine.name(),unrelatedEdit:true,repeatedPaste:true,exactPose:true,reviewCancel:true,sessionReset:true}));
  }
  // RC-7B: prove the actual compiled editor uses the ratified path, not
  // merely the test host. Same fixture, real public Review/Apply, exact
  // reference result, exact production work and unchanged receipt shape.
  const royalBytes=rcFixture(RC_COHORT[2]),royalIntent={operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6};
  const royalHosts=['scan','adaptive-seal'].map(geometryMode=>nwCreateEditorHost({geometryMode}));
  const royalNode=royalHosts.map(h=>{h.open(royalBytes);const r=h.previewRoad(royalIntent),out=h.applyMove(r,r.effects.map(e=>e.id));return {review:r.work,apply:h.attemptWork().apply.spent,project:out.document.project,effects:r.effects};});
  assert(royalNode[1].review<royalNode[0].review&&royalNode[1].apply<royalNode[0].apply);
  const oraclePage=await browser.newPage({offline:true});let royalExpected;
  try{
   await oraclePage.addScriptTag({content:royalOracleScript});
   royalExpected=await oraclePage.evaluate(q=>globalThis.__royalRatificationOracle(q),{bytes:Array.from(royalBytes),intent:royalIntent});
  }finally{await oraclePage.close();}
  assert(royalExpected[1].review<royalExpected[0].review&&royalExpected[1].apply<royalExpected[0].apply);
  for(let i=0;i<2;i++){
   assert.deepEqual(royalExpected[i].effects,royalNode[i].effects);
   assert.deepEqual(nwCanonicalWorldBytes(royalExpected[i].project),nwCanonicalWorldBytes(royalNode[i].project));
  }
  assert.deepEqual(nwCanonicalWorldBytes(royalExpected[0].project),nwCanonicalWorldBytes(royalExpected[1].project));
  const stages=events=>events.filter(e=>e.parent===null).map(({kind,work})=>({kind,work}));
  console.log('ROYAL_RATIFICATION_ORACLE '+JSON.stringify({engine:engine.name(),node:royalNode.map(({review,apply})=>({review,apply})),browser:royalExpected.map(({review,apply,reviewStages,applyStages})=>({review,apply,reviewStages:stages(reviewStages),applyStages:stages(applyStages)}))}));
  await get('nw-open').setInputFiles({name:'royal-ratification.mappo.json',mimeType:'application/json',buffer:Buffer.from(royalBytes)});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const royalBase=await snapshot(),royalReview=await page.evaluate(q=>window.Mappo.edit.preview(q),royalIntent);
  assert.deepEqual(await snapshot(),royalBase);assert.deepEqual(nwCanonicalWorldBytes(royalBase.project),nwCanonicalWorldBytes(royalExpected[1].base));assert.deepEqual(royalReview.effects,royalExpected[1].effects);assert.equal(royalReview.work,royalExpected[1].review,'mounted Review must equal same-browser optimized oracle');
  const royalReceipt=await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),royalReview);
  assert.deepEqual(Object.keys(royalReceipt.work).sort(),['apply','review']);assert.equal(royalReceipt.work.apply.spent,royalExpected[1].apply,'mounted Apply must equal same-browser optimized oracle');
  const royalAfter=await snapshot();assert.deepEqual(nwCanonicalWorldBytes(royalAfter.project),nwCanonicalWorldBytes(royalExpected[0].project));
  await get('nw-undo').click();assert.deepEqual((await snapshot()).project.world.entities,royalBase.project.world.entities);
  await get('nw-redo').click();assert.deepEqual((await snapshot()).project,royalAfter.project);
  console.log('ROYAL_RATIFICATION_MOUNTED '+JSON.stringify({engine:engine.name(),review:[royalExpected[0].review,royalReview.work],apply:[royalExpected[0].apply,royalReceipt.work.apply.spent],canonicalParity:true,receiptStable:true,undoRedo:true}));
  // Restore the original city before the existing rotation evidence.
  await get('nw-open').setInputFiles({name:'cw4-restore.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await get('nw-all-controls').click();
  if(mode==='vanguard-rotation'){
   const result=await qualifyRotationApi(page,engine.name(),'vanguard');
   rotation.push(result);
   representative.push({browser:result.browser,trials:result.trials.filter(t=>t.group==='first-building'&&t.angleDegrees===90)});
  }else representative.push(await qualifyRotationApi(page,engine.name(),'scout'));
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  await page.screenshot({path:new URL(engine.name()+'-scout.png',dir).pathname});
  results.push({engine:engine.name(),offline:true,generation:true,render:true,publicApi:true,review:true,history:true,archive:true,invalidPreserved:true,rotation:true});
  await quickeningBrowserProbe(browser,engine.name());
 }finally{await browser.close();}
}
assert.equal(quickeningUiResults.length,4);
await writeFile(new URL('quickening-ui-baseline.json',dir),JSON.stringify({version:1,source:manifest.source,manifest,scope:'private observed and option-rebuild controls versus candidate artifact;copy Review/Apply/replay;timing probe is not product telemetry or presentation FPS',results:quickeningUiResults},null,2)+'\n');
verifyScoutWitnesses(results);
verifyRotationWitnesses(representative,'scout');
if(mode==='vanguard-rotation'){
 const totalTrials=verifyRotationWitnesses(rotation,'vanguard');
 await writeFile(new URL('browser-vanguard-rotation.json',dir),JSON.stringify({version:1,tier:'vanguard',category:'rotation',manifest,totalTrials,browsers:rotation},null,2)+'\n');
 console.log('NATIVE_BROWSER_VANGUARD_ROTATION '+JSON.stringify({totalTrials,browsers:rotation.map(r=>({engine:r.browser,accepted:r.trials.filter(t=>t.accepted).length,refused:r.trials.filter(t=>!t.accepted).length}))}));
}
assert.deepEqual(await verifyNativePreview(),manifest);
await writeFile(new URL('browser-results.json',dir),JSON.stringify(results,null,2)+'\n');
await writeFile(new URL('browser-scout-evidence.json',dir),JSON.stringify({version:3,tier:'scout',mode,source:manifest.source,runId:process.env.GITHUB_RUN_ID||null,attempt:process.env.GITHUB_RUN_ATTEMPT||null,manifest,results,representativeRotation:representative},null,2)+'\n');
console.log('NATIVE_BROWSER_SCOUT '+JSON.stringify(results));

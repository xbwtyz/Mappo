import {qualifyQuickeningBrowser} from './royal-memory-baseline.mjs';
import {unitedCityFixture,withUnitedAdmissionGrid,assertUnitedRoadNetwork} from './royal-connected-fixture.mjs';
import {nwAreaHandleLayout,nwAxisScaleGrip,nwLocalScaleLayout} from '../../src/native/preview-handles.js';
import assert from 'node:assert/strict';
import {nwExpectedApiInventory,nwExpectedEffectText,nwCaptureCameraFrame,nwFramePoint,nwInstallSnapshotWitness} from './native-browser-helpers.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwGeometryWorldPolygons} from '../../src/native/world-geometry.js';
import {nwRenderPlan} from '../../src/native/preview-renderer.js';
import {nwSnapInventory,nwSnapDisplacement} from '../../src/native/preview-snap.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {qualifyRotationApi} from './native-browser-rotation.mjs';
const lane=process.env.MAPPO_BROWSER_LANE||'all';
if(!['all','chromium-core','firefox-core','chromium-large','firefox-large'].includes(lane))throw Error('Invalid full browser lane');
const cohort=lane==='all'?'all':lane.split('-')[1],engines=[chromium,firefox].filter(e=>lane==='all'||lane.startsWith(e.name()+'-'));
const dir=new URL('../../artifacts/native-preview/'+(lane==='all'?'':'lanes/'+lane+'/'),import.meta.url),file=new URL('mappo-new-world.html',dir);
const results=[];
const lcPerfResults=[];
const ratificationResults=[];
const quickeningResults=[];
const rotationQualification=[];
// Versioned public contract, never inferred from the implementation under test.
const expectedApi=nwExpectedApiInventory(JSON.parse(await readFile(new URL('../../docs/api/0.43.0/manifest.json',import.meta.url),'utf8')));

function lcTiming(values){
 const sorted=[...values].sort((a,b)=>a-b);
 const percentile=p=>Number(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)].toFixed(2));
 return {samples:sorted.length,p50:percentile(.5),p95:percentile(.95),max:percentile(1)};
}
for(const engine of engines){
 const browser=await engine.launch({headless:true});let page=null;
 try{
  page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true});
  const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
  // Test-only frame instrumentation. Count actual canvas redraw callbacks,
  // not pointer events or synthetic FPS estimates. No app/API telemetry.
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window),proto=CanvasRenderingContext2D.prototype,fill=proto.fillRect;
   proto.fillRect=function(...args){
    if(window.__lcTrial&&this.canvas.id==='nw-map')window.__lcTrial.canvasFills++;
    return fill.apply(this,args);
   };
   window.requestAnimationFrame=fn=>raf(ts=>{
    const trial=window.__lcTrial;
    if(!trial)return fn(ts);
    const before=trial.canvasFills,start=performance.now();
    try{return fn(ts);}
    finally{
     if(trial.canvasFills>before){trial.costs.push(performance.now()-start);trial.times.push(ts);}
    }
   });
  });
  // Fail with the actual browser exception rather than hiding a bundle
  // parse or initialization error behind a 30-second readiness timeout.
  await page.goto(file.href);
  assert.deepEqual(errors,[],'Native preview failed during startup: '+errors.join(' | '));
  try{await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');}
  catch(error){throw new Error('Native preview startup failed: '+JSON.stringify({errors,status:await page.locator('#nw-status').textContent()}),{cause:error});}
  const get=id=>page.locator('#'+id);
  // Existing exhaustive manual-review operation fixtures retain their explicit E workflow.
  await get('nw-auto-commit-gesture').uncheck();
  // Existing exhaustive operation fixtures use the retained full-control workspace.
  // R2's default compact shell is exercised separately below with real input.
  await get('nw-all-controls').click();
  const openPicker=async()=>{if((await get('nw-selection-picker').getAttribute('open'))===null)await get('nw-selection-picker').locator('summary').click();};
  const chooseEntity=async id=>{if(await get('nw-apply').isEnabled())await get('nw-cancel').click();await openPicker();assert(await get('nw-entity').isEnabled(),'Fixture must exit vertex mode before dropdown selection: '+await get('nw-vertex-mode').inputValue());await get('nw-entity').selectOption(id);};
  const chooseKind=async kind=>{await openPicker();await get('nw-kind').selectOption(kind);};
  let nativeDownloadEvents=0;page.on('download',()=>nativeDownloadEvents++);
  // Camera probes need the exact mounted save bytes, not a real OS download.
  // Chromium limits repeated downloads in one tab. Preserve the actual save
  // click/serialization and verify its output, intercepting transport only
  // during these explicitly read-only probes. Real archive roundtrips below
  // continue to require actual Playwright download events.
  const cameraOverhead=[];
  const readCameraArchive=async(beforeSave=null,cameraOnly=false)=>{const hostStart=performance.now();const archive=await page.evaluate(async({beforeSave,cameraOnly})=>{
   const browserStart=performance.now();
   const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
   let blob=null,filename=null,anchorUrl=null,createdUrl=null;
   try{
    URL.createObjectURL=function(value){if(blob)throw Error('multiple camera archive blobs');blob=value;createdUrl=create.call(URL,value);return createdUrl;};
    HTMLAnchorElement.prototype.click=function(){if(this.href!==createdUrl)throw Error('unexpected camera download anchor');filename=this.download;anchorUrl=this.href;};
    if(beforeSave)document.getElementById(beforeSave).click();
    document.getElementById('nw-save').click();
   }finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;}
   const status=document.getElementById('nw-status').textContent;
   if(!(blob instanceof Blob)||filename!=='new-world.mappo.json'||anchorUrl!==createdUrl||status!=='Native download prepared')throw Error('Camera archive serialization failed: '+status);
   const archive=JSON.parse(await blob.text());
   if(!cameraOnly)return archive;
   return {workspace:{view:{camera:archive.workspace?.view?.camera}},harness:{browserMs:performance.now()-browserStart,archiveBytes:blob.size}};
  },{beforeSave,cameraOnly});if(cameraOnly)cameraOverhead.push({hostMs:performance.now()-hostStart,...archive.harness});return archive;};
  const captureCameraFrame=()=>nwCaptureCameraFrame(()=>readCameraArchive(null,true),()=>get('nw-map').boundingBox());
  if(cohort!=='large'){
  assert(await get('nw-unified').isChecked());await get('nw-unified').uncheck();
  assert.match(await get('nw-counts').textContent(),/7 roads · 24 buildings · 24 parcels/);
  const original=await get('nw-identity').textContent();
  const pixels=await page.evaluate(()=>{const c=document.getElementById('nw-map'),data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let colors=new Set();for(let i=0;i<data.length;i+=400)colors.add([data[i],data[i+1],data[i+2]].join(','));return colors.size;});
  assert(pixels>=4,'Expected visible native map colors');
  await page.screenshot({path:new URL(engine.name()+'-medium.png',dir).pathname});
  const pending=page.waitForEvent('download');await get('nw-save').click();const download=await pending;
  const saved=await readFile(await download.path());const d=JSON.parse(saved.toString('utf8'));assert.equal(d.project.schemaVersion,12);assert.equal(d.project.world.id,original);
  // Use saved real world geometry/camera to click a building on the canvas.
  const building=d.project.world.entities.find(e=>e.kind==='building'),t=building.geometry.transform,c=d.workspace.view.camera,box=await get('nw-map').boundingBox();
  const p={x:box.x+box.width/2+(t.x+1-c.x)*c.zoom,y:box.y+box.height/2-(t.y+1-c.y)*c.zoom};
  const hoverBefore=await page.evaluate(()=>({pixels:document.getElementById('nw-map').toDataURL(),world:window.Mappo.world.getSnapshot()}));
  await page.mouse.move(p.x,p.y);
  await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('Hover: building'));
  await page.waitForFunction(v=>document.getElementById('nw-map').toDataURL()!==v,hoverBefore.pixels);
  assert.equal(await get('nw-selected-id').textContent(),'');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),hoverBefore.world);
  assert(await get('nw-transform-guides').isChecked(),'automatic handles must default on');
  await page.evaluate(()=>{const ctx=document.getElementById('nw-map').getContext('2d'),stroke=ctx.strokeRect;window.__firstGizmo=0;ctx.strokeRect=function(...args){if(this.strokeStyle==='#087b83'&&this.getLineDash().length)window.__firstGizmo++;return stroke.apply(this,args);};window.__restoreFirstGizmo=()=>{ctx.strokeRect=stroke;delete window.__firstGizmo;delete window.__restoreFirstGizmo;};});
  await page.mouse.click(p.x,p.y);
  assert(await page.evaluate(()=>window.__firstGizmo>0),'first object click must actually draw gizmo');
  await page.evaluate(()=>window.__restoreFirstGizmo());
  assert.equal(await get('nw-selected-id').textContent(),building.id);
  assert.equal(await get('nw-selected-kind').textContent(),'building');
  assert.match(await get('nw-details').textContent(),/access-binding/);
  // Keep the real canvas focus and pointer hover intact for overlap cycling,
  // and prove the shortcut works with the automatic gizmo still enabled.
  await page.keyboard.press('c');
  assert.notEqual(await get('nw-selected-id').textContent(),building.id);
  assert.notEqual(await get('nw-selected-id').textContent(),'');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),hoverBefore.world);
  // Historical picking and pan fixtures exercise the optional hidden-guide mode.
  // Change that presentation only after the keyboard/hover assertion.
  await get('nw-transform-guides').uncheck();
  await chooseKind('parcel');
  await page.mouse.move(p.x+1,p.y);
  await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('Hover: parcel'));
  await page.mouse.click(p.x,p.y);
  assert.equal(await get('nw-selected-kind').textContent(),'parcel');
  await chooseEntity(building.id);
  assert.equal(await get('nw-selected-id').textContent(),building.id);
  // Shift now selects, never edits; Q typed in a field must not latch.
  const shiftWorld=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await get('nw-map').focus();await page.keyboard.down('Shift');
  await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+20,p.y,{steps:3});await page.mouse.up();await page.keyboard.up('Shift');
  assert.equal(await get('nw-preview-label').textContent(),'Accepted city');
  assert(await get('nw-apply').isDisabled());
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),shiftWorld);
  // RE-7F1: add/toggle two objects, review group keyboard movement, and
  // marquee-select all buildings with a filtered reverse-direction drag.
  await chooseKind('building');await chooseEntity(building.id);
  const other=d.project.world.entities.filter(e=>e.kind==='building')[1],ot=other.geometry.transform;
  const op={x:box.x+box.width/2+(ot.x+1-c.x)*c.zoom,y:box.y+box.height/2-(ot.y+1-c.y)*c.zoom};
  await get('nw-map').focus();await page.keyboard.down('Shift');await page.mouse.click(op.x,op.y);await page.keyboard.up('Shift');
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');
  assert.equal(await get('nw-selected-id').textContent(),'');assert(await get('nw-preview').isEnabled());assert(await get('nw-retire').isEnabled());assert(await get('nw-land-preview').isDisabled());assert(await get('nw-unified').isEnabled());assert(await get('nw-unified').isChecked());assert(await get('nw-reconstruct').isDisabled());
  const beforeGroup=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await page.keyboard.press('d');assert(await get('nw-apply').isEnabled());
  await page.keyboard.press('d');assert.equal(Number(await get('nw-dx').inputValue()),2);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeGroup);
  await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
  await page.keyboard.down('q');await page.mouse.move(op.x,op.y);await page.mouse.down();await page.mouse.move(op.x+15,op.y);
  await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeGroup);
  await page.keyboard.press('Escape');await page.mouse.up();await page.keyboard.up('q');
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');assert(await get('nw-apply').isDisabled());
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeGroup);
  await page.keyboard.down('Shift');await page.mouse.click(op.x,op.y);await page.keyboard.up('Shift');
  assert.equal(await get('nw-selection-count').textContent(),'1 selected');assert.equal(await get('nw-selected-id').textContent(),building.id);
  const groupPixels=await get('nw-map').evaluate(c=>c.toDataURL());
  await page.keyboard.down('Shift');await page.mouse.move(box.x+box.width-5,box.y+box.height-5);await page.mouse.down();await page.mouse.move(box.x+5,box.y+5,{steps:5});
  await page.waitForFunction(v=>document.getElementById('nw-map').toDataURL()!==v,groupPixels);
  assert.equal(await get('nw-selection-count').textContent(),'1 selected');
  await page.mouse.up();await page.keyboard.up('Shift');
  assert.equal(await get('nw-selection-count').textContent(),'24 selected');
  assert.match(await get('nw-selection-summary').textContent(),/24 building/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeGroup);
  await page.screenshot({path:new URL(engine.name()+'-multi-selection.png',dir).pathname});
  // RE-16/17 presentation-only controls; preserve accepted snapshot and
  // existing click/keyboard behavior after restoring initial editor state.
  {
   const baseline=await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()}));
   await get('nw-administration').evaluate(e=>e.open=true);
   await get('nw-group-name').fill('City houses');await get('nw-group-save').click();assert.equal(await get('nw-saved-groups').inputValue(),'City houses');
   await get('nw-clear').click();await get('nw-group-recall').click();assert.equal(await get('nw-selection-count').textContent(),'24 selected');
   await get('nw-layer-building').uncheck();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-select-all').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-layer-building').check();await get('nw-origin-filter').selectOption('authored');await get('nw-select-all').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-origin-filter').selectOption('generated');await get('nw-select-all').click();assert.equal(await get('nw-selection-count').textContent(),'24 selected');
   await get('nw-select-invert').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-group-recall').click();assert.equal(await get('nw-selection-count').textContent(),'24 selected');
   await get('nw-group-delete').click();assert(await get('nw-group-recall').isDisabled());
   await chooseEntity(building.id);await get('nw-focus-selection').click();assert.notEqual(await get('nw-zoom').textContent(),c.zoom.toFixed(2));
   await get('nw-fit').click();await chooseEntity(building.id);
   await page.mouse.click(p.x,p.y,{button:'right'});assert(await get('nw-context-menu').isVisible());await get('nw-context-related').click();
   assert(Number((await get('nw-selection-count').textContent()).split(' ')[0])>1);assert(!(await get('nw-context-menu').isVisible()));
   assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),baseline);
   await get('nw-layers-all').click();await get('nw-origin-filter').selectOption('all');await get('nw-administration').evaluate(e=>e.open=false);
   await get('nw-map').focus();
   console.log('ROYAL_ADMINISTRATION '+JSON.stringify({browser:engine.name(),groups:true,filters:true,layers:true,focus:true,context:true,immutable:true}));
  }
  await page.keyboard.press('Escape');assert.equal(await get('nw-selection-count').textContent(),'0 selected');
  // RE-18 real pointer surveying with an unchanged accepted world and
  // history. Use integer screen coordinates and compare actual world deltas.
  {
   const base=await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()}));
   await get('nw-surveyor').evaluate(e=>e.open=true);await get('nw-survey-snap').uncheck();
   const bounds=await get('nw-map').boundingBox(),a={x:Math.round(bounds.x+bounds.width/2-60),y:Math.round(bounds.y+bounds.height/2-40)},b={x:a.x+60,y:a.y},cc={x:b.x,y:b.y+80},dd={x:a.x,y:cc.y};
   await get('nw-survey-mode').selectOption('distance');await page.mouse.click(a.x,a.y);await page.mouse.click(cc.x,cc.y);
   const result=await get('nw-survey-result').textContent();assert.match(result,/Length:/);assert(Math.abs(Number(result.match(/Length: ([0-9.]+)/)[1])-100/c.zoom)<.002);
   await get('nw-zoom-in').click();assert.equal(await get('nw-survey-result').textContent(),result);
   await get('nw-fit').click();await get('nw-survey-mode').selectOption('angle');for(const p of [a,b,cc])await page.mouse.click(p.x,p.y);assert.equal(await get('nw-survey-result').textContent(),'Angle: 90.000°');
   await get('nw-survey-mode').selectOption('area');for(const p of [a,b,cc,dd])await page.mouse.click(p.x,p.y);
   await get('nw-survey-finish').click();assert.match(await get('nw-survey-result').textContent(),/Area:/);assert(Math.abs(Number((await get('nw-survey-result').textContent()).match(/Area: ([0-9.]+)/)[1])-4800/c.zoom**2)<.002);
   const areaResult=await get('nw-survey-result').textContent();await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x+20,a.y+20,{steps:3});await page.mouse.up();assert.equal(await get('nw-survey-result').textContent(),areaResult);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.equal(await get('nw-survey-mode').inputValue(),'off');
   await chooseEntity(building.id);await get('nw-survey-selection').click();assert.match(await get('nw-survey-selection-result').textContent(),/1 area\(s\).*Area:/);
   assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),base);
   // RE-20A: actual offset pointer clicks must resolve to geometry points, not pixels.
   await get('nw-fit').click();
   const cameraNow=async()=>(await readCameraArchive()).workspace.view.camera;
   const snapPlan=nwRenderPlan(base.world.project),snapBounds=await get('nw-map').boundingBox(),snapCamera=await cameraNow();
   const screen=(pt,cam)=>({x:Math.round(snapBounds.x+snapBounds.width/2+(pt.x-cam.x)*cam.zoom),y:Math.round(snapBounds.y+snapBounds.height/2-(pt.y-cam.y)*cam.zoom)});
   const raw=(pt,cam)=>({x:cam.x+(pt.x-snapBounds.x-snapBounds.width/2)/cam.zoom,y:cam.y-(pt.y-snapBounds.y-snapBounds.height/2)/cam.zoom});
   const inv=nwSnapInventory(snapPlan,[],snapCamera,snapBounds.width,snapBounds.height,2,0);
   assert(inv&&!inv.overflow);
   const candidates=[];
   for(const row of inv.rows){
    if(row.b)continue;
    const at=screen(row.a,snapCamera);
    for(const [dx,dy] of [[3,0],[-3,0],[0,3],[0,-3]]){
     const click={x:at.x+dx,y:at.y+dy};
     if(click.x<snapBounds.x+30||click.x>snapBounds.x+snapBounds.width-30||click.y<snapBounds.y+30||click.y>snapBounds.y+snapBounds.height-30)continue;
     const point=raw(click,snapCamera),hit=nwSnapDisplacement(inv,point,{dx:0,dy:0},'points');
     if(hit&&hit.target.x===row.a.x&&hit.target.y===row.a.y&&hit.distance>.01)candidates.push({target:row.a,click,point});
    }
   }
   let pair=null;
   for(const a of candidates.slice(0,100)){
    for(const b of candidates){
     const expected=Math.hypot(a.target.x-b.target.x,a.target.y-b.target.y),unsnapped=Math.hypot(a.point.x-b.point.x,a.point.y-b.point.y);
     if(expected>5&&Math.abs(expected-unsnapped)>.03){pair={a,b,expected,unsnapped};break;}
    }
    if(pair)break;
   }
   assert(pair,'survey fixture needs distinguishable snapped and raw distances');
   const previousSnap=await get('nw-geometry-snap').inputValue(),previousRadius=await get('nw-snap-radius').inputValue(),previousCap=await get('nw-snap-pixel-cap').inputValue();
   await get('nw-geometry-snap').selectOption('points');await get('nw-snap-radius').fill('2');await get('nw-snap-pixel-cap').fill('0');
   const measure=async enabled=>{
    if(enabled)await get('nw-survey-snap').check();else await get('nw-survey-snap').uncheck();
    await get('nw-survey-mode').selectOption('distance');await get('nw-survey-clear').click();
    for(const v of [pair.a,pair.b])await page.mouse.click(v.click.x,v.click.y);
    const text=await get('nw-survey-result').textContent();assert.match(text,/Length:/);return Number(text.match(/Length: ([0-9.]+)/)[1]);
   };
   assert(Math.abs(await measure(false)-pair.unsnapped)<.002,'survey raw distance');
   assert(Math.abs(await measure(true)-pair.expected)<.002,'survey snapped world distance');
   const snappedText=await get('nw-survey-result').textContent();await get('nw-zoom-in').click();assert.equal(await get('nw-survey-result').textContent(),snappedText);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.equal(await get('nw-survey-mode').inputValue(),'off');
   assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),base);
   await get('nw-geometry-snap').selectOption(previousSnap);await get('nw-snap-radius').fill(previousRadius);await get('nw-snap-pixel-cap').fill(previousCap);
   await get('nw-survey-snap').check();await get('nw-surveyor').evaluate(e=>e.open=false);await get('nw-fit').click();
   console.log('ROYAL_CORONATION_SURVEY_SNAP '+JSON.stringify({browser:engine.name(),raw:pair.unsnapped,snapped:pair.expected,metres:2,zoomPreserved:true,immutable:true}));
   console.log('ROYAL_SURVEYOR '+JSON.stringify({browser:engine.name(),distance:true,angle:true,area:true,zoom:true,pan:true,selection:true,immutable:true}));
  }
  await chooseKind('parcel');await chooseEntity(building.id);
  await get('nw-fit').click();
  await get('nw-name').focus();await page.keyboard.down('q');
  await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+20,p.y,{steps:3});await page.mouse.up();await page.keyboard.up('q');
  assert.equal(await get('nw-preview-label').textContent(),'Accepted city');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),shiftWorld);
  await get('nw-name').fill('First Living City');await get('nw-fit').click();
  const beforeZoom=await get('nw-zoom').textContent();
  await get('nw-zoom-in').click();assert.notEqual(await get('nw-zoom').textContent(),beforeZoom);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();await page.mouse.move(box.x+box.width/2+100,box.y+box.height/2+40,{steps:4});await page.mouse.up();
  assert.equal(await get('nw-selected-id').textContent(),building.id);
  await page.mouse.wheel(0,-120);
  await page.waitForFunction(v=>document.getElementById('nw-zoom').textContent!==v,beforeZoom);
  const second=page.waitForEvent('download');await get('nw-save').click();
  const changed=JSON.parse((await readFile(await (await second).path())).toString('utf8'));
  assert.deepEqual(changed.project,d.project);assert.notDeepEqual(changed.workspace.view.camera,c);
  assert.equal(await get('nw-revision').textContent(),'1');
  await get('nw-clear').click();assert.equal(await get('nw-selected-id').textContent(),'');
  await page.setViewportSize({width:2560,height:720});await get('nw-fit').click();
  await chooseEntity(building.id);
  await page.screenshot({path:new URL(engine.name()+'-inspection-ultrawide.png',dir).pathname});
  // Native parcel move is independent from buildings/roads; canceled
  // preview and save during preview must preserve the accepted world.
  const parcel=d.project.world.entities.find(e=>e.kind==='parcel');
  await chooseEntity(parcel.id);
  await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
  assert.equal(await get('nw-revision').textContent(),'1');
  assert.equal(await get('nw-apply').isDisabled(),false);
  const during=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await during).path())).toString()).project,d.project);
  await get('nw-cancel').click();assert.equal(await get('nw-revision').textContent(),'1');
  await get('nw-preview').click();await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native move applied');
  assert.equal(await get('nw-revision').textContent(),'2');
  const movedSave=page.waitForEvent('download');await get('nw-save').click();
  const moved=JSON.parse((await readFile(await (await movedSave).path())).toString()).project;
  const expected=structuredClone(d.project);
  const movedParcel=expected.world.entities.find(e=>e.id===parcel.id);
  for(const p of movedParcel.geometry.polygons)for(const ring of [p.outer,...p.holes])for(const v of ring)v.x+=1;
  assert.deepEqual(moved,expected);
  await get('nw-undo').click();assert.equal(await get('nw-status').textContent(),'Native edit undone');
  const us=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await us).path())).toString()).project,d.project);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  const rs=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await rs).path())).toString()).project,moved);
  // A drag of the selected independent parcel only prepares a review.
  await chooseKind('parcel');
  await get('nw-fit').click();
  const ds=page.waitForEvent('download');await get('nw-save').click();
  const dragDoc=JSON.parse((await readFile(await (await ds).path())).toString()),dc=dragDoc.workspace.view.camera,db=await get('nw-map').boundingBox();
  const corner=movedParcel.geometry.polygons[0].outer[0];
  const px=db.x+db.width/2+(corner.x+2-dc.x)*dc.zoom,py=db.y+db.height/2-(corner.y+2-dc.y)*dc.zoom;
  const liveBefore=await page.evaluate(()=>({pixels:document.getElementById('nw-map').toDataURL(),world:window.Mappo.world.getSnapshot()}));
  await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px+20,py,{steps:4});
  await page.waitForFunction(p=>document.getElementById('nw-map').toDataURL()!==p,liveBefore.pixels);
  assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);
  assert.match(await get('nw-live-feedback').textContent(),/ΔX .* m · ΔY .* m/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),liveBefore.world);
  assert(await get('nw-apply').isDisabled());
  await page.screenshot({path:new URL(engine.name()+'-living-canvas-parcel.png',dir).pathname});
  await page.mouse.up();await page.keyboard.up('q');
  assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
  assert.equal(await get('nw-revision').textContent(),'4');assert(await get('nw-apply').isEnabled());
  // Regrab near the far edge of the visible translated parcel, beyond
  // its accepted east edge. Keep the first review displacement as origin.
  const firstDx=Number(await get('nw-dx').inputValue()),firstDy=Number(await get('nw-dy').inputValue());
  const east=Math.max(...movedParcel.geometry.polygons[0].outer.map(p=>p.x));
  const grabX=db.x+db.width/2+(east-1+firstDx-dc.x)*dc.zoom,grabY=py-firstDy*dc.zoom;
  assert(east-1+firstDx>east,'fixture must regrab outside accepted parcel');
  // Inspect actual canvas path submissions, not merely input values.
  // The first vertex of the sole live parcel must track the cursor from
  // the reviewed location; no selected outline at the accepted origin.
  const reviewedPixels=await get('nw-map').evaluate(c=>c.toDataURL());
  await page.evaluate(()=>{
   const ctx=document.getElementById('nw-map').getContext('2d'),begin=ctx.beginPath,move=ctx.moveTo,stroke=ctx.stroke;
   let first=null;window.__reTrace=[];
   ctx.beginPath=function(...a){first=null;return begin.apply(this,a);};
   ctx.moveTo=function(x,y){if(!first)first={x,y};return move.call(this,x,y);};
   ctx.stroke=function(...a){if(first&&(this.strokeStyle==='#075c87'||this.strokeStyle==='#087b83'))window.__reTrace.push({color:this.strokeStyle,...first});return stroke.apply(this,a);};
   window.__reRestore=()=>{ctx.beginPath=begin;ctx.moveTo=move;ctx.stroke=stroke;};
  });
  await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(grabX,grabY);await page.mouse.down();
  assert.equal(await get('nw-map').evaluate(c=>c.toDataURL()),reviewedPixels,'regrab must not redraw at accepted origin');
  await page.mouse.move(grabX+10,grabY,{steps:4});
  await page.waitForFunction(()=>window.__reTrace.some(s=>s.color==='#075c87'));
  await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));
  const cumulativeX=Number(await get('nw-dx').inputValue()),cumulativeY=Number(await get('nw-dy').inputValue());
  assert(Math.abs(cumulativeX-firstDx-10/dc.zoom)<.01);
  const expectedX=db.width/2+(corner.x+cumulativeX-dc.x)*dc.zoom,expectedY=db.height/2-(corner.y+cumulativeY-dc.y)*dc.zoom;
  await page.waitForFunction(({x,y})=>window.__reTrace.some(s=>s.color==='#075c87'&&Math.abs(s.x-x)<.1&&Math.abs(s.y-y)<.1),{x:expectedX,y:expectedY});
  const trace=await page.evaluate(()=>{window.__reRestore();return window.__reTrace;});
  assert(!trace.some(s=>s.color==='#087b83'),'no accepted-position selection outline during re-drag');
  assert(cumulativeX>firstDx);
  await page.screenshot({path:new URL(engine.name()+'-repeat-drag-continuity.png',dir).pathname});
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),liveBefore.world);
  await page.mouse.up();await page.keyboard.up('q');
  assert.match(await get('nw-preview-label').textContent(),/REVIEW/);assert(await get('nw-apply').isEnabled());
  assert.equal(await get('nw-revision').textContent(),'4');
  // E commits the complete accumulated drag as one atomic edit. Undo and
  // redo must restore both positions exactly; undo before other fixtures.
  await page.keyboard.press('e');
  const committedDrag=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.equal(committedDrag.revision,liveBefore.world.revision+1);
  const movedAgain=committedDrag.project.world.entities.find(e=>e.id===parcel.id).geometry.polygons[0].outer[0];
  assert.equal(movedAgain.x,corner.x+cumulativeX);assert.equal(movedAgain.y,corner.y+cumulativeY);
  assert(await get('nw-apply').isDisabled());
  await get('nw-undo').click();
  assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,liveBefore.world.project);
  // RE-5: actual diagonal pointer gestures, axis locks and quarter-metre
  // increments, with the same sampled displacement passed to review.
  await chooseEntity(parcel.id);
  await get('nw-live-snap').check();await get('nw-grid-step').fill('0.25');
  const precisionBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  for(const axis of ['x','y']){
   await get('nw-drag-axis').selectOption('free');await get('nw-map').focus();await page.keyboard.press(axis);
   assert.equal(await get('nw-drag-axis').inputValue(),axis);
   await page.keyboard.down('q');await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px+19,py-13,{steps:4});
   await page.waitForFunction(axis=>document.getElementById('nw-live-feedback').textContent.includes(axis.toUpperCase()+' locked'),axis);
   assert.match(await get('nw-live-feedback').textContent(),/0\.25 m snap/);
   const dx=Number(await get('nw-dx').inputValue()),dy=Number(await get('nw-dy').inputValue());
   assert.equal(axis==='x'?dy:dx,0);assert((axis==='x'?dx:dy)>0);assert(Number.isInteger((axis==='x'?dx:dy)*4));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),precisionBase);
   await page.mouse.up();await page.keyboard.up('q');
   assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
   assert.equal(Number(await get('nw-dx').inputValue()),dx);assert.equal(Number(await get('nw-dy').inputValue()),dy);
   await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),precisionBase);
   await page.keyboard.press(axis);assert.equal(await get('nw-drag-axis').inputValue(),'free');
  }
  await get('nw-grid-step').fill('1');
  // Each remaining supported target must visibly change before pointerup;
  // Escape cancels the gesture without review, event, revision or history.
  await get('nw-live-snap').check();
  for(const kind of ['building','road','junction']){
   await chooseKind(kind);
   const entity=dragDoc.project.world.entities.find(e=>e.kind===kind);
   // Building transforms are local footprint origins (corners), not centers.
   // Use an interior point of the generated rectangular footprint so screen
   // rounding cannot put pointerdown outside the selected building.
   const point=kind==='building'?(()=>{
    const t=entity.geometry.transform,ring=entity.geometry.polygons[0].outer;
    const x=ring.reduce((sum,p)=>sum+p.x,0)/ring.length,y=ring.reduce((sum,p)=>sum+p.y,0)/ring.length;
    return {x:t.x+x*Math.cos(t.rotation)-y*Math.sin(t.rotation),y:t.y+x*Math.sin(t.rotation)+y*Math.cos(t.rotation)};
   })():kind==='junction'?entity.geometry.position:(()=>{
    const a=dragDoc.project.world.entities.find(e=>e.id===entity.payload.startId).geometry.position,b=dragDoc.project.world.entities.find(e=>e.id===entity.payload.endId).geometry.position;
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   })();
   await chooseEntity(entity.id);
   const x=db.x+db.width/2+(point.x-dc.x)*dc.zoom,y=db.y+db.height/2-(point.y-dc.y)*dc.zoom;
   const before=await page.evaluate(()=>({pixels:document.getElementById('nw-map').toDataURL(),world:window.Mappo.world.getSnapshot()}));
   await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+20,y-10,{steps:4});
   await page.waitForFunction(p=>document.getElementById('nw-map').toDataURL()!==p,before.pixels);
   assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/,engine.name()+' '+kind+' must enter live editing rather than pan');
   assert.match(await get('nw-live-feedback').textContent(),/1 m snap/);
   assert(Number.isInteger(Number(await get('nw-dx').inputValue())));
   assert(Number.isInteger(Number(await get('nw-dy').inputValue())));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),before.world);
   await page.screenshot({path:new URL(engine.name()+'-living-canvas-'+kind+'.png',dir).pathname});
   await page.keyboard.press('Escape');await page.mouse.up();await page.keyboard.up('q');
   assert.equal(await get('nw-preview-label').textContent(),'Accepted city');
   assert.equal(await get('nw-live-feedback').textContent(),'');
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),before.world);
   assert(await get('nw-apply').isDisabled());
  }
  await get('nw-live-snap').uncheck();
  await chooseEntity(building.id);
  await get('nw-dx').fill('0');await get('nw-dy').fill(String(t.y>0?-t.y:t.y===0?20:-t.y));
  await get('nw-preview').click();assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  assert.equal(await get('nw-apply').isDisabled(),true);assert.equal(await get('nw-revision').textContent(),String(committedDrag.revision+1));
  await page.screenshot({path:new URL(engine.name()+'-transformation.png',dir).pathname});
  await get('nw-preset').selectOption('large');await get('nw-generate').click();
  assert.match(await get('nw-counts').textContent(),/14 roads · 48 buildings/);
  assert.notEqual(await get('nw-identity').textContent(),original);
  assert.equal(await get('nw-selected-id').textContent(),'');assert(await get('nw-undo').isDisabled());assert(await get('nw-redo').isDisabled());
  await get('nw-open').setInputFiles({name:'native.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.equal(await get('nw-identity').textContent(),original);
  assert.match(await get('nw-counts').textContent(),/24 buildings/);
  const revision=await get('nw-revision').textContent();
  assert(await page.evaluate(()=>{try{window.Mappo.world.reset({replace:false});return false;}catch(e){return e.diagnostic?.code==='CONSENT_REQUIRED';}}));
  await get('nw-open').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{"format":1,"format":2}')});
  await page.waitForFunction(()=>document.getElementById('nw-status').dataset.error==='true');
  assert.equal(await get('nw-revision').textContent(),revision);assert.equal(await get('nw-identity').textContent(),original);
  // Native land lifecycle, real controls and archive with monotone allocation.
  await get('nw-land-operation').selectOption('create');
  await get('nw-land-preview').click();assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
  assert.equal(await page.evaluate(()=>window.Mappo.edit.lastAttempt()?.success),true,'mounted land preview must pass through public API');
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native land edit applied');assert.match(await get('nw-counts').textContent(),/25 parcels/);
  const createdId=await get('nw-selected-id').textContent();assert(createdId);
  await get('nw-land-load').click();await get('nw-land-operation').selectOption('reshape');await get('nw-land-maxy').fill('24');
  await get('nw-land-preview').click();await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native land edit applied');
  await get('nw-land-load').click();await get('nw-land-operation').selectOption('split');
  await get('nw-land-preview').click();await get('nw-apply').click();
  assert.match(await get('nw-counts').textContent(),/26 parcels/);
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/25 parcels/);
  await get('nw-redo').click();assert.match(await get('nw-counts').textContent(),/26 parcels/);
  const landDownload=page.waitForEvent('download');await get('nw-save').click();
  const landBytes=await readFile(await (await landDownload).path()),landDoc=JSON.parse(landBytes.toString());
  assert.equal(landDoc.project.world.entities.filter(e=>e.kind==='parcel').length,26);
  assert.deepEqual(landDoc.project.world.entities.filter(e=>e.kind!=='parcel'),d.project.world.entities.filter(e=>e.kind!=='parcel'));
  await page.screenshot({path:new URL(engine.name()+'-land-liberation.png',dir).pathname});
  await get('nw-open').setInputFiles({name:'land.mappo.json',mimeType:'application/json',buffer:landBytes});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  assert.match(await get('nw-counts').textContent(),/26 parcels/);assert(await get('nw-undo').isDisabled());
  // Manual parcel demolition and exact restoration, no effect on buildings.
  await chooseEntity(createdId);
  const deleteBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await get('nw-name').focus();await page.keyboard.press('Delete');assert(await get('nw-apply').isDisabled());
  await get('nw-map').focus();await page.keyboard.press('Delete');assert(await get('nw-apply').isEnabled());
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),deleteBase);
  await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
  await page.keyboard.press('Delete');
  assert.match(await get('nw-effects').textContent(),/manual retire parcel/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native clearance applied');assert.match(await get('nw-counts').textContent(),/25 parcels/);
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/26 parcels/);
  // Native fixture: one authored decorative building above the northernmost
  // generated building. Exact translation onto its footprint requires clearance.
  const collisionDoc=structuredClone(landDoc),cw=collisionDoc.project.world;
  const obstacle=cw.entities.filter(e=>e.kind==='building').sort((a,b)=>b.geometry.transform.y-a.geometry.transform.y)[0];
  const allocator=cw.allocation.namespaces[0],targetId='e:'+allocator.namespace+':'+(++allocator.highWater);
  const target=structuredClone(obstacle);target.id=targetId;target.origin='authored';
  target.geometry.transform.y+=30;target.payload.functionalClass='decorative';target.payload.ports=[];cw.entities.push(target);
  await get('nw-open').setInputFiles({name:'clearance.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(collisionDoc))});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await chooseEntity(targetId);await get('nw-dx').fill('0');await get('nw-dy').fill('-30');
  await get('nw-preview').click();assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  await get('nw-adaptive').check();await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
  assert.match(await get('nw-effects').textContent(),/automated retire building/);
  assert((await get('nw-effects').textContent()).includes(obstacle.id));
  await get('nw-cancel').click();assert.match(await get('nw-counts').textContent(),/25 buildings/);
  await get('nw-preview').click();await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native clearance applied');assert.match(await get('nw-counts').textContent(),/24 buildings/);
  const clearSave=page.waitForEvent('download');await get('nw-save').click();
  const cleared=JSON.parse((await readFile(await (await clearSave).path())).toString()).project;
  assert(!cleared.world.entities.some(e=>e.id===obstacle.id));
  assert.equal(cleared.world.entities.find(e=>e.id===targetId).geometry.transform.y,obstacle.geometry.transform.y);
  assert.deepEqual(cleared.world.allocation,cw.allocation);
  await page.screenshot({path:new URL(engine.name()+'-adaptive-clearance.png',dir).pathname});
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/25 buildings/);
  await get('nw-redo').click();assert.match(await get('nw-counts').textContent(),/24 buildings/);
  // A lateral building move normally leaves a diagonal invalid terminal.
  // Freedom of Access keeps its identity and finds a new perpendicular station.
  await get('nw-open').setInputFiles({name:'access.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await chooseEntity(building.id);await get('nw-dx').fill('1');await get('nw-dy').fill('0');
  await get('nw-adaptive').uncheck();await get('nw-preview').click();
  assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  await get('nw-access-repair').check();await get('nw-preview').click();
  assert.equal(await page.evaluate(()=>window.Mappo.edit.lastAttempt()?.success),true,'mounted access preview must use API');
  assert.match(await get('nw-preview-label').textContent(),/REVIEW/);
  assert.match(await get('nw-effects').textContent(),/automated reshape accessPath/);
  assert.match(await get('nw-effects').textContent(),/automated rebind connection/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native access repair applied');
  const repairedDownload=page.waitForEvent('download');await get('nw-save').click();
  const repaired=JSON.parse((await readFile(await (await repairedDownload).path())).toString()).project;
  assert.equal(repaired.world.entities.find(e=>e.id===building.id).geometry.transform.x,t.x+1);
  assert.equal(repaired.world.entities.length,d.project.world.entities.length);
  assert.deepEqual(repaired.world.allocation,d.project.world.allocation);
  await page.screenshot({path:new URL(engine.name()+'-freedom-of-access.png',dir).pathname});
  await get('nw-undo').click();const accessUndo=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await accessUndo).path())).toString()).project,d.project);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  // Owner lock is an independent reviewed revision, survives archive,
  // blocks direct movement and can be removed only by a separate edit.
  await chooseEntity(building.id);await get('nw-policy-lock').click();
  assert.match(await get('nw-effects').textContent(),/owner set lock pose/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native policy applied');
  assert.match(await get('nw-policy-result').textContent(),/Denied.*hard-lock/);
  await get('nw-access-repair').uncheck();await get('nw-dx').fill('0');await get('nw-dy').fill('1');await get('nw-preview').click();
  assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  const policyDownload=page.waitForEvent('download');await get('nw-save').click();
  const policyBytes=await readFile(await (await policyDownload).path());
  const policyDoc=JSON.parse(policyBytes.toString());
  assert(policyDoc.project.world.policies.locks.some(l=>l.targetId===building.id&&l.aspect==='pose'));
  await get('nw-undo').click();assert.match(await get('nw-policy-result').textContent(),/Eligible/);
  await get('nw-redo').click();assert.match(await get('nw-policy-result').textContent(),/Denied/);
  await get('nw-open').setInputFiles({name:'policy.mappo.json',mimeType:'application/json',buffer:policyBytes});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await chooseEntity(building.id);assert.match(await get('nw-policy-result').textContent(),/Denied/);
  await get('nw-policy-enabled').uncheck();await get('nw-policy-lock').click();await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native policy applied');assert.match(await get('nw-policy-result').textContent(),/Eligible/);
  await page.screenshot({path:new URL(engine.name()+'-royal-authority.png',dir).pathname});
  // Combined case: two occupied buildings on the same side of the same
  // road. Exact move onto the neighbor requires clearance AND station repair.
  await get('nw-open').setInputFiles({name:'unified.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const uw=d.project.world,ub=uw.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0);
  const routeFor=b=>{const binding=uw.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=uw.entities.find(e=>e.id===binding.targetId),connection=uw.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);return {path,connection};};
  const first=ub[0],fr=routeFor(first),neighbor=ub.find(b=>b.id!==first.id&&routeFor(b).connection.targetId===fr.connection.targetId),nr=routeFor(neighbor);
  const ux=nr.path.geometry.points[0].x-fr.path.geometry.points[0].x,uy=nr.path.geometry.points[0].y-fr.path.geometry.points[0].y;
  await chooseEntity(first.id);await get('nw-dx').fill(String(ux));await get('nw-dy').fill(String(uy));
  await get('nw-unified').check();await get('nw-adaptive').uncheck();await get('nw-preview').click();
  assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  await get('nw-adaptive').check();await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*combined/);
  const inventory=await get('nw-effects').textContent();assert.match(inventory,/automated retire building/);assert.match(inventory,/automated rebind connection/);assert(inventory.includes(neighbor.id));
  await get('nw-apply').click();assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  assert.match(await get('nw-counts').textContent(),/23 buildings/);
  const unionDownload=page.waitForEvent('download');await get('nw-save').click();
  const unified=JSON.parse((await readFile(await (await unionDownload).path())).toString()).project;
  assert(!unified.world.entities.some(e=>e.id===neighbor.id));assert.equal(unified.world.entities.find(e=>e.id===first.id).geometry.transform.x,first.geometry.transform.x+ux);
  assert.deepEqual(unified.world.allocation,uw.allocation);
  assert.deepEqual(unified.world.entities.filter(e=>e.kind==='parcel'||e.kind==='road'),uw.entities.filter(e=>e.kind==='parcel'||e.kind==='road'));
  await page.screenshot({path:new URL(engine.name()+'-engine-reunification.png',dir).pathname});
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/24 buildings/);
  await get('nw-redo').click();assert.match(await get('nw-counts').textContent(),/23 buildings/);
  // Road Liberation: exercise mounted coordinated road move using a fresh
  // small city, with no clearance opt-in. Shared junctions move exactly.
  await get('nw-preset').selectOption('small');await get('nw-generate').click();
  const roadBaseDownload=page.waitForEvent('download');await get('nw-save').click();
  const roadBase=JSON.parse((await readFile(await (await roadBaseDownload).path())).toString()).project;
  const rw=roadBase.world,rc=rw.relations.find(e=>e.kind==='connection'),rr=rw.entities.find(e=>e.id===rc.targetId);
  await chooseEntity(rr.id);await get('nw-unified').check();
  await get('nw-dx').fill('0');await get('nw-dy').fill('1');await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*road-access/);
  assert.match(await get('nw-effects').textContent(),/automated reshape accessPath/);
  assert.doesNotMatch(await get('nw-effects').textContent(),/retire/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  const roadDownload=page.waitForEvent('download');await get('nw-save').click();
  const roadResult=JSON.parse((await readFile(await (await roadDownload).path())).toString()).project;
  for(const id of [rr.payload.startId,rr.payload.endId]){
   assert.equal(roadResult.world.entities.find(e=>e.id===id).geometry.position.y,rw.entities.find(e=>e.id===id).geometry.position.y+1);
  }
  assert.deepEqual(roadResult.world.entities.filter(e=>e.kind==='building'||e.kind==='parcel'),rw.entities.filter(e=>e.kind==='building'||e.kind==='parcel'));
  await get('nw-undo').click();const roadUndo=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await roadUndo).path())).toString()).project,roadBase);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  await page.screenshot({path:new URL(engine.name()+'-road-liberation.png',dir).pathname});
  // The shared junction moves along its axis, extending one provider
  // while shrinking the neighboring provider past two fixed entrances.
  await get('nw-preset').selectOption('small');await get('nw-generate').click();
  const reassignBaseDownload=page.waitForEvent('download');await get('nw-save').click();
  const reassignBase=JSON.parse((await readFile(await (await reassignBaseDownload).path())).toString()).project;
  const aw=reassignBase.world,ac=aw.relations.find(e=>e.kind==='connection'),ar=aw.entities.find(e=>e.id===ac.targetId);
  await chooseEntity(ar.payload.endId);await get('nw-unified').check();
  await get('nw-dx').fill('16');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*road-reassign/);
  assert.match(await get('nw-effects').textContent(),/automated rebind connection/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  const reassignedDownload=page.waitForEvent('download');await get('nw-save').click();
  const reassigned=JSON.parse((await readFile(await (await reassignedDownload).path())).toString()).project;
  assert(reassigned.world.relations.some(e=>e.kind==='connection'&&e.targetId!==aw.relations.find(r=>r.id===e.id).targetId));
  assert.deepEqual(reassigned.world.entities.filter(e=>e.kind==='building'||e.kind==='parcel'),aw.entities.filter(e=>e.kind==='building'||e.kind==='parcel'));
  await get('nw-undo').click();const reassignUndo=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await reassignUndo).path())).toString()).project,reassignBase);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  await page.screenshot({path:new URL(engine.name()+'-road-reassignment.png',dir).pathname});
  // Place one generated occupied obstruction just beyond the original
  // road edge. A two-metre road move requires demolition and route repair.
  const wreckDoc=JSON.parse((await readFile(await (await reassignBaseDownload).path())).toString()),ww=wreckDoc.project.world;
  const wreck=ww.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0),wb=ww.relations.find(e=>e.kind==='access-binding'&&e.sourceId===wreck.id);
  const wp=ww.entities.find(e=>e.id===wb.targetId),wc=ww.relations.find(e=>e.kind==='connection'&&e.sourceId===wp.id);
  wreck.geometry.transform.y=4.5;wp.geometry.points[0].y=4.5;
  await get('nw-open').setInputFiles({name:'road-clearance.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wreckDoc))});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await chooseEntity(wc.targetId);await get('nw-unified').check();await get('nw-adaptive').uncheck();
  await get('nw-dx').fill('0');await get('nw-dy').fill('2');await get('nw-preview').click();
  assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  await get('nw-adaptive').check();await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*road-clearance/);
  const wreckEffects=await get('nw-effects').textContent();assert.match(wreckEffects,/automated retire building/);assert.match(wreckEffects,/automated reshape accessPath/);assert(wreckEffects.includes(wreck.id));
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  const wreckDownload=page.waitForEvent('download');await get('nw-save').click();
  const wreckResult=JSON.parse((await readFile(await (await wreckDownload).path())).toString()).project;
  assert(!wreckResult.world.entities.some(e=>e.id===wreck.id||e.id===wp.id));
  assert.deepEqual(wreckResult.world.entities.filter(e=>e.kind==='building'),ww.entities.filter(e=>e.kind==='building'&&e.id!==wreck.id));
  assert.deepEqual(wreckResult.world.entities.filter(e=>e.kind==='parcel'),ww.entities.filter(e=>e.kind==='parcel'));
  await get('nw-undo').click();const wreckUndo=page.waitForEvent('download');await get('nw-save').click();
  assert.deepEqual(JSON.parse((await readFile(await (await wreckUndo).path())).toString()).project,wreckDoc.project);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  await page.screenshot({path:new URL(engine.name()+'-road-clearance.png',dir).pathname});
  // Optional replacement uses the same original obstruction fixture.
  await get('nw-open').setInputFiles({name:'road-reconstruction.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wreckDoc))});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await chooseEntity(wc.targetId);await get('nw-unified').check();await get('nw-adaptive').check();await get('nw-reconstruct').check();
  await get('nw-dx').fill('0');await get('nw-dy').fill('2');await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*road-reconstruction/);
  assert.match(await get('nw-effects').textContent(),/automated create building/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  const rebuiltDownload=page.waitForEvent('download');await get('nw-save').click();
  const rebuilt=JSON.parse((await readFile(await (await rebuiltDownload).path())).toString()).project;
  assert(rebuilt.world.entities.some(e=>e.kind==='building'&&e.origin==='reconstructed'&&e.id!==wreck.id));
  assert(!rebuilt.world.entities.some(e=>e.id===wreck.id));
  assert.equal(rebuilt.world.allocation.namespaces[0].highWater,ww.allocation.namespaces[0].highWater+5);
  await get('nw-undo').click();const rebuildUndo=page.waitForEvent('download');await get('nw-save').click();
  const undoRebuilt=JSON.parse((await readFile(await (await rebuildUndo).path())).toString()).project;
  assert.deepEqual(undoRebuilt.world.entities,ww.entities);assert.deepEqual(undoRebuilt.world.relations,ww.relations);assert.deepEqual(undoRebuilt.world.allocation,rebuilt.world.allocation);
  await get('nw-redo').click();assert.equal(await get('nw-status').textContent(),'Native edit redone');
  await page.screenshot({path:new URL(engine.name()+'-road-reconstruction.png',dir).pathname});
  // Reconstructed access participates in later coordinated adaptation,
  // and retirement removes the exclusive pair with exact consent.
  const replacement=rebuilt.world.entities.find(e=>e.kind==='building'&&e.origin==='reconstructed');
  const replacementBinding=rebuilt.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===replacement.id);
  const replacementPath=rebuilt.world.entities.find(e=>e.id===replacementBinding.targetId);
  assert.equal(replacementPath.origin,'reconstructed');
  await chooseEntity(replacement.id);await get('nw-unified').check();await get('nw-adaptive').uncheck();
  await get('nw-dx').fill('0.1');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*access/);
  assert.match(await get('nw-effects').textContent(),/automated reshape accessPath/);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  await chooseEntity(replacement.id);await get('nw-retire').click();
  assert.match(await get('nw-effects').textContent(),/manual retire building/);
  assert.match(await get('nw-effects').textContent(),/automated retire accessPath/);
  await get('nw-apply').click();
  const cycleDownload=page.waitForEvent('download');await get('nw-save').click();
  const cycle=JSON.parse((await readFile(await (await cycleDownload).path())).toString()).project;
  assert(!cycle.world.entities.some(e=>[replacement.id,replacementPath.id].includes(e.id)));
  assert.deepEqual(cycle.world.allocation,rebuilt.world.allocation);
  await get('nw-undo').click();assert.equal(await get('nw-status').textContent(),'Native edit undone');
  await page.screenshot({path:new URL(engine.name()+'-reconstructed-lifecycle.png',dir).pathname});
  // Warm facts are runtime-only; repeated exact previews reuse pure inputs.
  await get('nw-open').setInputFiles({name:'foreknowledge.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const fp=d.project.world.entities.find(e=>e.kind==='parcel');
  await chooseEntity(fp.id);await get('nw-unified').check();await get('nw-dx').fill('1');await get('nw-dy').fill('0');
  const stats0=await get('nw-facts').textContent();assert.match(stats0,/Runtime facts: [1-9]/);
  await get('nw-preview').click();assert.match(await get('nw-preview-label').textContent(),/REVIEW.*direct/);
  await get('nw-cancel').click();await get('nw-preview').click();
  assert.notEqual(await get('nw-facts').textContent(),stats0);
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  const rfDownload=page.waitForEvent('download');await get('nw-save').click();
  const rf=JSON.parse((await readFile(await (await rfDownload).path())).toString());
  assert.deepEqual(Object.keys(rf.project.world).sort(),Object.keys(d.project.world).sort());
  await page.screenshot({path:new URL(engine.name()+'-royal-foreknowledge.png',dir).pathname});
  // Road Dominion: use two existing far-right junctions of the medium city.
  await get('nw-open').setInputFiles({name:'road-dominion.mappo.json',mimeType:'application/json',buffer:saved});
  await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const dominion=d.project.world,ends=dominion.entities.filter(e=>e.kind==='junction'&&e.geometry.position.x===144).sort((a,b)=>a.geometry.position.y-b.geometry.position.y);
  assert.equal(ends.length,2);
  await get('nw-road-start').selectOption(ends[0].id);await get('nw-road-end').selectOption(ends[1].id);await get('nw-road-width').fill('6');
  await get('nw-road-create').click();assert.match(await get('nw-effects').textContent(),/manual create road/);
  await get('nw-apply').click();assert.equal(await get('nw-status').textContent(),'Native road edit applied');
  const newRoadId=await get('nw-selected-id').textContent();assert.match(await get('nw-counts').textContent(),/8 roads/);
  await get('nw-map').focus();await page.keyboard.press('Delete');assert.match(await get('nw-effects').textContent(),/manual retire road/);
  await get('nw-apply').click();assert.equal(await get('nw-status').textContent(),'Native road edit applied');
  const rdDownload=page.waitForEvent('download');await get('nw-save').click();
  const rd=JSON.parse((await readFile(await (await rdDownload).path())).toString()).project;
  assert.deepEqual(rd.world.entities,dominion.entities);assert.deepEqual(rd.world.relations,dominion.relations);
  assert.equal(rd.world.allocation.namespaces[0].highWater,dominion.allocation.namespaces[0].highWater+1);
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/8 roads/);
  await chooseEntity(newRoadId);await page.screenshot({path:new URL(engine.name()+'-road-dominion.png',dir).pathname});
  await get('nw-redo').click();assert.match(await get('nw-counts').textContent(),/7 roads/);
  const served=dominion.relations.find(r=>r.kind==='connection').targetId;
  await chooseEntity(served);await get('nw-map').focus();await page.keyboard.press('Delete');
  assert.equal(await get('nw-status').getAttribute('data-error'),'true');
  assert.match(await get('nw-status').textContent(),/dependent relationships/);
  // Public API: immutable snapshots, real mounted review, UI consent,
  // accepted change events and no event on cancellation or invalid review.
  await page.evaluate(()=>{
   const a=window.Mappo;
   if(a.apiVersion!=='0.43.0'||!['edit.land','edit.retire','edit.policy','world.archiveExport','world.archiveImport','world.archiveWorkspace','world.initialGenerate','edit.translationModes','edit.roadCrossroads','edit.roadMerge','edit.roadReshape','edit.roadWidth'].every(k=>a.capabilities.includes(k))||typeof a.world.exportArchive!=='function'||typeof a.world.importArchive!=='function'||a.diagnosticVersion!==1||!a.capabilities.includes('edit.structuredDiagnostics')||a.schemaVersion!==12||typeof a.edit.apply!=='function'||!Object.isFrozen(a))throw Error('invalid API surface');
   window.apiNotices=[];window.apiUnsubscribe=a.events.on('worldChanged',e=>window.apiNotices.push(e));
   const p=a.world.getEntities('parcel')[0],copy=a.world.getEntity(p.id);
   if(!Object.isFrozen(copy.geometry.polygons[0].outer)||copy===p)throw Error('snapshot alias');
   window.apiParcel=p.id;window.apiBefore=a.world.getSnapshot();
   const r=a.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0});
   if(!r.requiresConsent||r.strategy!=='direct'||a.world.getSnapshot().revision!==window.apiBefore.revision)throw Error('uncommitted review differs');
  });
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*API request/);
  assert(await get('nw-apply').isEnabled());
  await get('nw-cancel').click();assert.equal(await page.evaluate(()=>window.apiNotices.length),0);
  await page.evaluate(()=>window.Mappo.edit.preview({operation:'translate',targetId:window.apiParcel,dx:1,dy:0}));
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native coordinated move applied');
  assert.deepEqual(await page.evaluate(()=>window.apiNotices.map(e=>e.reason)),['apply']);
  await get('nw-undo').click();await get('nw-redo').click();
  assert.deepEqual(await page.evaluate(()=>window.apiNotices.map(e=>e.reason)),['apply','undo','redo']);
  await page.evaluate(()=>window.apiUnsubscribe());
  await get('nw-undo').click();assert.equal(await page.evaluate(()=>window.apiNotices.length),3);
  // RD-2: create a junction through API, extend a road through UI,
  // refuse retirement while connected, retire road and junction separately.
  await page.evaluate(()=>window.Mappo.edit.preview({operation:'junction-create',x:170,y:44}));
  assert.match(await get('nw-effects').textContent(),/manual create junction/);
  assert(await get('nw-apply').isEnabled());await get('nw-apply').click();
  const freshJunction=await get('nw-selected-id').textContent();
  assert.equal(await get('nw-selected-kind').textContent(),'junction');
  await get('nw-road-start').selectOption(ends[1].id);await get('nw-road-end').selectOption(freshJunction);
  await get('nw-road-create').click();assert.match(await get('nw-effects').textContent(),/manual create road/);
  await get('nw-apply').click();
  const extension=await get('nw-selected-id').textContent();
  await chooseEntity(freshJunction);await get('nw-junction-retire').click();
  assert.match(await get('nw-status').textContent(),/incident roads/);
  await page.evaluate(id=>window.Mappo.edit.preview({operation:'road-retire',targetId:id}),extension);
  await get('nw-apply').click();
  await chooseEntity(freshJunction);await get('nw-map').focus();await page.keyboard.press('Delete');
  assert.match(await get('nw-effects').textContent(),/manual retire junction/);
  await get('nw-apply').click();
  assert.equal(await page.evaluate(id=>window.Mappo.world.getEntity(id),freshJunction),null);
  await get('nw-undo').click();assert(await page.evaluate(id=>!!window.Mappo.world.getEntity(id),freshJunction));
  await page.screenshot({path:new URL(engine.name()+'-junction-lifecycle.png',dir).pathname});
  await get('nw-redo').click();assert.equal(await page.evaluate(id=>window.Mappo.world.getEntity(id),freshJunction),null);
  // RD-3: split the original served street at its midpoint, through UI and API.
  await chooseEntity(served);
  const splitBefore=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await get('nw-road-split-distance').fill('24');await get('nw-road-split').click();
  assert.match(await get('nw-effects').textContent(),/manual reshape road/);
  assert.match(await get('nw-effects').textContent(),/manual rebind connection/);
  assert(await get('nw-apply').isEnabled());
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),splitBefore);
  await get('nw-cancel').click();
  const splitReview=await page.evaluate(id=>window.Mappo.edit.preview({operation:'road-split',targetId:id,distance:24}),served);
  assert(splitReview.requiresConsent);assert(await get('nw-apply').isEnabled());
  await get('nw-apply').click();
  assert.equal(await get('nw-status').textContent(),'Native road edit applied');
  assert.match(await get('nw-counts').textContent(),/8 roads/);
  const splitAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.equal(splitAfter.project.world.relations.length,splitBefore.project.world.relations.length);
  assert.deepEqual(splitAfter.project.world.entities.filter(e=>e.kind==='building'),splitBefore.project.world.entities.filter(e=>e.kind==='building'));
  await get('nw-undo').click();assert.match(await get('nw-counts').textContent(),/7 roads/);
  await get('nw-redo').click();assert.match(await get('nw-counts').textContent(),/8 roads/);
  await page.screenshot({path:new URL(engine.name()+'-road-split.png',dir).pathname});
  // Royal Unification B: reuse the existing split served-street fixture.
  {
   const targetId=splitReview.effects.find(e=>e.kind==='junction'&&e.action==='create').id,tail=splitReview.effects.find(e=>e.kind==='road'&&e.action==='create').id;
   const base=await page.evaluate(()=>window.Mappo.world.getSnapshot()),history=await page.evaluate(()=>window.Mappo.edit.history());
   const q={operation:'road-merge',targetId};
   const apiReview=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   assert.equal(apiReview.effects.filter(e=>e.action==='retire').length,2);
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   await chooseEntity(targetId);await get('nw-road-merge').click();
   assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(apiReview.effects,{legacyPrefix:true}));
   await get('nw-cancel').click();assert(await get('nw-apply').isDisabled());
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),history);
   await get('nw-road-merge').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Native road edit applied');
   const after=await page.evaluate(()=>window.Mappo.world.getSnapshot()),w=after.project.world,old=base.project.world;
   assert.equal(after.revision,base.revision+1);assert.equal((await page.evaluate(()=>window.Mappo.edit.history())).undo,history.undo+1);
   assert(!w.entities.some(e=>e.id===targetId||e.id===served));assert(w.entities.some(e=>e.id===tail));
   assert.deepEqual(w.allocation,old.allocation);
   assert.deepEqual(w.entities.filter(e=>!['road','junction'].includes(e.kind)),old.entities.filter(e=>!['road','junction'].includes(e.kind)));
   let rebound=0;
   for(const rel of old.relations){
    const actual=w.relations.find(r=>r.id===rel.id);
    if(rel.kind==='connection'&&[served,tail].includes(rel.targetId)){
     rebound++;assert.deepEqual(actual,{...rel,targetId:tail,payload:{...rel.payload,targetPort:{...rel.payload.targetPort,distance:rel.payload.targetPort.distance+(rel.targetId===tail?24:0)}}});
    }else assert.deepEqual(actual,rel);
   }
   assert(rebound>0);nwValidateRelationships(after.project,nwCreateStructureMeter());
   await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),base.project);
   await get('nw-redo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),after.project);
   const download=page.waitForEvent('download');await get('nw-save').click();
   const archive=await readFile(await (await download).path());await get('nw-open').setInputFiles({name:'unification-roundtrip.mappo.json',mimeType:'application/json',buffer:archive});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   const reopened=await page.evaluate(()=>window.Mappo.world.getSnapshot().project);
   assert.deepEqual(nwCanonicalWorldBytes(reopened),nwCanonicalWorldBytes(after.project));
   console.log('ROYAL_UNIFICATION '+JSON.stringify({browser:engine.name(),apiUiParity:true,atomic:true,cancel:true,undo:true,redo:true,archive:true,rebound,retiredRoads:1,retiredJunctions:1,buildingsPreserved:true,accessGeometryPreserved:true,noAllocation:true}));
  }
  // RD-4B2: real mounted crossroads on a served road. Regenerate a
  // disposable small city; preserve every building and physical access path.
  {
   const setup=await page.evaluate(()=>{
    const api=window.Mappo,commit=q=>{const r=api.edit.preview(q);api.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
    api.world.generate({preset:'small',seed:42,name:'Royal Crossroads',replace:true});
    const targetId=api.world.getSnapshot().project.world.relations.find(r=>r.kind==='connection').targetId;
    const startId=commit({operation:'junction-create',x:24,y:-24}),endId=commit({operation:'junction-create',x:24,y:24});
    return {targetId,startId,endId,base:api.world.getSnapshot(),history:api.edit.history()};
   });
   const {targetId,startId,endId,base,history}=setup,q={operation:'road-create-crossroads',targetId,startId,endId,width:2};
   const first=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   assert(first.effects.some(e=>e.kind==='connection'&&e.action==='rebind'));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   await chooseEntity(targetId);await get('nw-road-start').selectOption(startId);await get('nw-road-end').selectOption(endId);await get('nw-road-width').fill('2');
   await get('nw-road-create').click();assert(await get('nw-apply').isDisabled(),'ordinary creation must remain strict');
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   await get('nw-road-crossroads').click();assert(await get('nw-apply').isEnabled());
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(first.effects,{legacyPrefix:true}));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   await get('nw-cancel').click();assert(await get('nw-apply').isDisabled());
   assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),history);
   await get('nw-road-crossroads').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Native road edit applied');
   const after=await page.evaluate(()=>window.Mappo.world.getSnapshot()),w=after.project.world,old=base.project.world;
   assert.equal(after.revision,base.revision+1);
   const junctionId=first.effects.find(e=>e.kind==='junction'&&e.action==='create').id;
   const tail=w.entities.find(e=>e.kind==='road'&&e.payload.startId===junctionId&&e.payload.width===6);
   assert(tail);assert.deepEqual(w.entities.find(e=>e.id===junctionId).geometry.position,{x:24,y:0,z:0});
   assert.equal(w.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(junctionId)).length,4);
   assert.deepEqual(w.entities.filter(e=>!['road','junction'].includes(e.kind)),old.entities.filter(e=>!['road','junction'].includes(e.kind)));
   let rebound=0;
   for(const r of old.relations){
    const actual=w.relations.find(e=>e.id===r.id);
    if(r.kind==='connection'&&r.targetId===targetId&&r.payload.targetPort.distance>24){
     rebound++;assert.deepEqual(actual,{...r,targetId:tail.id,payload:{...r.payload,targetPort:{...r.payload.targetPort,distance:r.payload.targetPort.distance-24}}});
    }else assert.deepEqual(actual,r);
   }
   assert(rebound>0);nwValidateRelationships(after.project,nwCreateStructureMeter());
   await chooseEntity(junctionId);await get('nw-road-merge').click();
   assert(await get('nw-apply').isDisabled());assert.match(await get('nw-status').textContent(),/exactly two incident roads/);
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),after);
   console.log('ROYAL_UNIFICATION_BRANCH_REFUSAL '+JSON.stringify({browser:engine.name(),degree:4,immutable:true}));
   assert.equal((await page.evaluate(()=>window.Mappo.edit.history())).undo,history.undo+1);
   await get('nw-fit').click();await page.screenshot({path:new URL(engine.name()+'-royal-crossroads.png',dir).pathname});
   await get('nw-undo').click();const undone=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   assert.deepEqual(undone.project.world.entities,old.entities);assert.deepEqual(undone.project.world.relations,old.relations);
   await get('nw-redo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),after.project);
   const download=page.waitForEvent('download');await get('nw-save').click();
   const archive=await readFile(await (await download).path());await get('nw-open').setInputFiles({name:'crossroads-roundtrip.mappo.json',mimeType:'application/json',buffer:archive});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   // Archive encoding canonicalizes entity/relation inventories; compare
   // complete validated canonical bytes, not insertion-order arrays.
   const reopened=await page.evaluate(()=>window.Mappo.world.getSnapshot().project);
   assert.deepEqual(nwCanonicalWorldBytes(reopened),nwCanonicalWorldBytes(after.project));
   console.log('ROYAL_CROSSROADS '+JSON.stringify({browser:engine.name(),apiUiParity:true,strictCreate:true,atomic:true,cancel:true,undo:true,redo:true,archive:true,incidentRoads:4,rebound,buildingsPreserved:true,accessGeometryPreserved:true}));
  }
  // Royal Curvature A1: bounded mounted numeric interior geometry.
  {
   const setup=await page.evaluate(()=>{
    const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
    const startId=commit({operation:'junction-create',x:200,y:200}),endId=commit({operation:'junction-create',x:240,y:200});
    const targetId=commit({operation:'road-create',startId,endId,width:6});return {targetId,base:a.world.getSnapshot(),history:a.edit.history()};
   });
   const {targetId,base,history}=setup,q={operation:'road-reshape',targetId,interior:[{x:220,y:215}]};
   const r=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   await chooseEntity(targetId);await get('nw-road-interior').fill('220, 215');await get('nw-road-reshape').click();
   assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(r.effects,{legacyPrefix:true}));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   await get('nw-cancel').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),history);
   await get('nw-road-interior').fill('220, 215');await get('nw-road-reshape').click();await get('nw-map').focus();await page.keyboard.press('e');
   assert.equal(await get('nw-status').textContent(),'Native road edit applied');
   const after=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   assert.deepEqual(after.project.world.entities.find(e=>e.id===targetId).geometry.interior,[{x:220,y:215,z:0}]);
   assert.deepEqual(after.project.world.allocation,base.project.world.allocation);assert.deepEqual(after.project.world.relations,base.project.world.relations);
   await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),base.project);
   await get('nw-redo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),after.project);
   await chooseEntity(targetId);await get('nw-road-interior').fill('');await get('nw-road-reshape').click();assert(await get('nw-apply').isEnabled());await get('nw-apply').click();
   assert.deepEqual(await page.evaluate(id=>window.Mappo.world.getEntity(id).geometry.interior,targetId),[]);
   console.log('ROYAL_CURVATURE_A1 '+JSON.stringify({browser:engine.name(),apiUiParity:true,addBend:true,removeBend:true,cancel:true,undo:true,redo:true,immutable:true}));
   // A2: use the existing Royal Sculptor path-point operations for road
   // control points; no second editing engine or endpoint mutation.
   await chooseEntity(targetId);await get('nw-fit').click();
   // Exact midpoint witness: align world220,200 to integer CSS pixels at
   // binary-exact zoom. Browser pointer coordinates otherwise quantize a
   // fractional projected point; that is a different valid insert intent.
   const calibration=await captureCameraFrame(),cr=calibration.rect,px=Math.round(cr.x+cr.width/2),py=Math.round(cr.y+cr.height/2),zoom=8;
   const centered=await readCameraArchive();centered.workspace.view={camera:{x:220-(px-cr.x-cr.width/2)/zoom,y:200+(py-cr.y-cr.height/2)/zoom,zoom},fitOnLoad:false};
   const centeredBytes=nwCanonicalWorldBytes(centered.project);
   await get('nw-open').setInputFiles({name:'exact-midpoint.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(centered))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   const straight=await page.evaluate(()=>window.Mappo.world.getSnapshot()),straightHistory=await page.evaluate(()=>window.Mappo.edit.history());
   assert.deepEqual(nwCanonicalWorldBytes(straight.project),centeredBytes);await chooseEntity(targetId);
   await get('nw-live-snap').uncheck();await get('nw-geometry-snap').selectOption('off');
   await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-fraction').fill('0.5');
   const cameraDownload=page.waitForEvent('download');await get('nw-save').click();
   const cameraDoc=JSON.parse((await readFile(await (await cameraDownload).path())).toString()),cam=cameraDoc.workspace.view.camera,rect=await get('nw-map').boundingBox();
   const screen=(x,y)=>({x:rect.x+rect.width/2+(x-cam.x)*cam.zoom,y:rect.y+rect.height/2-(y-cam.y)*cam.zoom});
   const pt=screen(220,200);assert.equal(pt.x,px);assert.equal(pt.y,py);
   const insertRequest={operation:'path-point-insert',targetId,segmentIndex:0,fraction:.5};
   const insertReview=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q,a.edit.vertexReference());a.edit.cancel(r.reviewId);return r;},insertRequest);
   await page.mouse.click(pt.x,pt.y);assert(await get('nw-apply').isEnabled());
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(insertReview.effects,{legacyPrefix:true}));
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),straight);
   await get('nw-map').focus();await page.keyboard.press('e');
   const inserted=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   assert.deepEqual(inserted.project.world.entities.find(e=>e.id===targetId).geometry.interior,[{x:220,y:200,z:0}]);
   await get('nw-vertex-mode').selectOption('points');
   assert.deepEqual(await get('nw-vertex-index').locator('option').evaluateAll(options=>options.map(o=>o.value)),['','p:0:0:1']);
   // Real pointer drag, no accepted mutation during the live or reviewed pose.
   await page.mouse.move(pt.x,pt.y);await page.mouse.down();await page.mouse.move(pt.x,pt.y+12,{steps:3});
   assert.match(await get('nw-preview-label').textContent(),/LIVE/);
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),inserted);
   await page.mouse.up();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('Escape');
   assert(await get('nw-apply').isDisabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),inserted);
   await page.mouse.move(pt.x,pt.y);await page.mouse.down();await page.mouse.move(pt.x,pt.y+12,{steps:3});await page.mouse.up();
   assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');
   const bent=await page.evaluate(()=>window.Mappo.world.getSnapshot()),point=bent.project.world.entities.find(e=>e.id===targetId).geometry.interior[0];
   assert.equal(point.x,220);assert(point.y<200);assert(Math.abs(point.y-(200-12/cam.zoom))<1/cam.zoom+.001);
   assert.deepEqual(bent.project.world.allocation,straight.project.world.allocation);assert.deepEqual(bent.project.world.relations,straight.project.world.relations);
   assert.deepEqual(bent.project.world.entities.filter(e=>e.id!==targetId),straight.project.world.entities.filter(e=>e.id!==targetId));
   await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),inserted.project);
   await get('nw-redo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),bent.project);
   await get('nw-vertex-mode').selectOption('points');const bend=screen(point.x,point.y);
   await page.mouse.click(bend.x,bend.y);await get('nw-map').focus();await page.keyboard.press('Delete');
   assert(await get('nw-apply').isEnabled());await page.keyboard.press('e');
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),straight.project);
   assert.equal((await page.evaluate(()=>window.Mappo.edit.history())).undo,straightHistory.undo+3);
   await get('nw-vertex-mode').selectOption('off');
   console.log('ROYAL_CURVATURE_A2_POINTER '+JSON.stringify({browser:engine.name(),insertClick:true,drag:true,delete:true,fixedEndpoints:true,apiUiInsertParity:true,cancel:true,undo:true,redo:true,immutable:true}));
  }
  // C2c: real mounted road editing on a served bent road, using the
  // same small canonical geometry as the qualified API proof.
  {
   const served=await page.evaluate(()=>{
    const api=window.Mappo;api.world.generate({preset:'small',seed:42,name:'Royal Curvature C2c',replace:true});
    const id=api.world.getEntities('building')[0].id,archive=JSON.parse(api.world.exportArchive()),w=archive.project.world;
    const building=w.entities.find(e=>e.id===id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
    const path=w.entities.find(e=>e.id===binding.targetId),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id),road=w.entities.find(e=>e.id===edge.targetId);
    const start=w.entities.find(e=>e.id===road.payload.startId),end=w.entities.find(e=>e.id===road.payload.endId);
    const keep=new Set([id,path.id,road.id,start.id,end.id,...w.entities.filter(e=>e.kind==='settlement'||e.kind==='region').map(e=>e.id)]);
    w.entities=w.entities.filter(e=>keep.has(e.id));w.relations=w.relations.filter(r=>keep.has(r.sourceId)&&keep.has(r.targetId));
    road.geometry.interior=[{x:24,y:0,z:0}];end.geometry.position={x:24,y:35,z:0};
    api.world.importArchive({text:JSON.stringify(archive),replace:true});
    return {targetId:road.id,buildingId:id,pathId:path.id,connectionId:edge.id,base:api.world.getSnapshot()};
   });
   const {targetId,buildingId,pathId,connectionId,base}=served;
   const snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const canonical=(a,b)=>assert.deepEqual(nwCanonicalWorldBytes(a),nwCanonicalWorldBytes(b));
   const effectsText=r=>nwExpectedEffectText(r.effects,{legacyPrefix:true});
   const lookup=(s,id)=>s.project.world.entities.find(e=>e.id===id);
   const station=s=>s.project.world.relations.find(r=>r.id===connectionId);
   const probe=q=>page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q,q.operation.startsWith('path-point-')?a.edit.vertexReference():undefined);a.edit.cancel(r.reviewId);return r;},q);
   const applyKey=async()=>{assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');};
   await chooseEntity(targetId);await get('nw-fit').click();
   await get('nw-live-snap').uncheck();await get('nw-geometry-snap').selectOption('off');
   const numeric={operation:'road-reshape',targetId,interior:[{x:24,y:-2}]},numericReview=await probe(numeric);
   assert.deepEqual(numericReview.effects.map(e=>e.id).sort(),[targetId,pathId,connectionId].sort());
   await get('nw-road-interior').fill('24, -2');await get('nw-road-reshape').click();
   assert.equal(await get('nw-effects').textContent(),effectsText(numericReview));assert.deepEqual(await snapshot(),base);
   await applyKey();const shaped=await snapshot();
   assert.deepEqual(lookup(shaped,buildingId),lookup(base,buildingId));assert.notDeepEqual(lookup(shaped,pathId),lookup(base,pathId));assert.notEqual(station(shaped).payload.targetPort.distance,station(base).payload.targetPort.distance);
   nwValidateRelationships(shaped.project,nwCreateStructureMeter());
   await get('nw-undo').click();canonical((await snapshot()).project,base.project);
   await get('nw-redo').click();canonical((await snapshot()).project,shaped.project);
   await get('nw-undo').click();canonical((await snapshot()).project,base.project);
   await chooseEntity(targetId);await get('nw-fit').click();await get('nw-vertex-mode').selectOption('points');
   const camSave=page.waitForEvent('download');await get('nw-save').click();
   const cam=JSON.parse((await readFile(await (await camSave).path())).toString()).workspace.view.camera,rect=await get('nw-map').boundingBox();
   const screen=(x,y)=>({x:rect.x+rect.width/2+(x-cam.x)*cam.zoom,y:rect.y+rect.height/2-(y-cam.y)*cam.zoom});
   const from=screen(24,0),to=screen(24,-2),beforeDrag=await snapshot();
   await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});
   assert.match(await get('nw-preview-label').textContent(),/LIVE/);assert.deepEqual(await snapshot(),beforeDrag);
   await page.mouse.up();assert(await get('nw-apply').isEnabled());
   assert.match(await get('nw-effects').textContent(),/automated reshape accessPath/);
   assert.match(await get('nw-effects').textContent(),/automated rebind connection/);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),beforeDrag);
   await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await page.mouse.up();await applyKey();
   const dragged=await snapshot(),bend=lookup(dragged,targetId).geometry.interior[0];
   assert(Math.abs(bend.y+2)<1/cam.zoom+.001);assert(Math.abs(bend.x-24)<1/cam.zoom+.001);
   assert.deepEqual(lookup(dragged,buildingId),lookup(base,buildingId));assert.notDeepEqual(lookup(dragged,pathId),lookup(base,pathId));
   nwValidateRelationships(dragged.project,nwCreateStructureMeter());assert.deepEqual(dragged.project.world.allocation,base.project.world.allocation);
   await get('nw-undo').click();canonical((await snapshot()).project,base.project);
   await get('nw-redo').click();canonical((await snapshot()).project,dragged.project);
   await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-fraction').fill('0.5');
   const midpoint=screen((bend.x+24)/2,(bend.y+35)/2);
   const insert={operation:'path-point-insert',targetId,segmentIndex:1,fraction:.5},insertReview=await probe(insert);
   assert.deepEqual(insertReview.effects,[{id:targetId,kind:'road',action:'reshape',actor:'manual'}]);
   await page.mouse.click(midpoint.x,midpoint.y);assert.equal(await get('nw-effects').textContent(),effectsText(insertReview));await applyKey();
   const inserted=await snapshot();assert.equal(lookup(inserted,targetId).geometry.interior.length,2);
   assert.deepEqual(lookup(inserted,pathId),lookup(dragged,pathId));assert.deepEqual(station(inserted),station(dragged));
   await get('nw-vertex-mode').selectOption('points');const extra=lookup(inserted,targetId).geometry.interior[1],p=screen(extra.x,extra.y);
   await page.mouse.click(p.x,p.y);await get('nw-map').focus();await page.keyboard.press('Delete');assert.equal(await get('nw-effects').textContent(),effectsText(insertReview));await applyKey();
   canonical((await snapshot()).project,dragged.project);
   const save=page.waitForEvent('download');await get('nw-save').click();const archive=await readFile(await (await save).path());
   await get('nw-open').setInputFiles({name:'c2c-roundtrip.mappo.json',mimeType:'application/json',buffer:archive});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   canonical((await snapshot()).project,dragged.project);
   // Reopening clears selection and disables the vertex editor. Verify
   // that reset rather than interacting with the disabled control.
   assert(await get('nw-vertex-mode').isDisabled());
   assert.equal(await get('nw-vertex-mode').inputValue(),'off');
   await page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'geometry',enabled:true});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},pathId);
   const locked=await snapshot();await chooseEntity(targetId);await get('nw-road-interior').fill('24, 0');await get('nw-road-reshape').click();
   assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),locked);
   await get('nw-undo').click();canonical((await snapshot()).project,dragged.project);
   console.log('ROYAL_CURVATURE_C2C '+JSON.stringify({browser:engine.name(),numericApiParity:true,dragRepair:true,insertDeletePreserve:true,cancel:true,undo:true,redo:true,archive:true,protection:true,immutable:true,allocation:true}));
   // A3: reuse the small served-road fixture, not a separate generated corpus.
   await page.evaluate(project=>{const a=window.Mappo,archive=JSON.parse(a.world.exportArchive());archive.project=project;a.world.importArchive({text:JSON.stringify(archive),replace:true});},base.project);
   assert(await get('nw-road-edit-width').isDisabled());assert(await get('nw-road-width-preview').isDisabled());
   await chooseEntity(targetId);
   const original=await snapshot(),oldWidth=lookup(original,targetId).payload.width;
   assert.equal(Number(await get('nw-road-edit-width').inputValue()),oldWidth);
   const width=oldWidth+.2,request={operation:'road-width',targetId,width},apiReview=await probe(request);
   assert.deepEqual(apiReview.effects.map(e=>e.id).sort(),[targetId,pathId].sort());
   const previewWidth=async n=>{await get('nw-road-edit-width').fill(String(n));await get('nw-road-width-preview').click();};
   await previewWidth(width);
   assert.equal(await get('nw-effects').textContent(),effectsText(apiReview));
   assert.deepEqual(await snapshot(),original);
   await get('nw-cancel').click();assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),original);
   await previewWidth(width);await applyKey();
   const widened=await snapshot();
   assert.equal(lookup(widened,targetId).payload.width,width);
   assert.deepEqual(lookup(widened,targetId).geometry,lookup(original,targetId).geometry);
   assert.deepEqual(lookup(widened,buildingId),lookup(original,buildingId));
   assert.notDeepEqual(lookup(widened,pathId),lookup(original,pathId));
   assert.deepEqual(station(widened),station(original));
   assert.deepEqual(widened.project.world.allocation,original.project.world.allocation);
   nwValidateRelationships(widened.project,nwCreateStructureMeter());
   assert.equal(Number(await get('nw-road-edit-width').inputValue()),width);
   await get('nw-undo').click();canonical((await snapshot()).project,original.project);
   await get('nw-redo').click();canonical((await snapshot()).project,widened.project);
   await chooseEntity(targetId);
   const narrow=oldWidth-.2;await previewWidth(narrow);await get('nw-apply').click();
   const narrowed=await snapshot();assert.equal(lookup(narrowed,targetId).payload.width,narrow);
   nwValidateRelationships(narrowed.project,nwCreateStructureMeter());
   const saveWidth=page.waitForEvent('download');await get('nw-save').click();const widthArchive=await readFile(await (await saveWidth).path());
   await get('nw-open').setInputFiles({name:'a3-width-roundtrip.mappo.json',mimeType:'application/json',buffer:widthArchive});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   canonical((await snapshot()).project,narrowed.project);
   assert(await get('nw-road-edit-width').isDisabled());assert(await get('nw-road-width-preview').isDisabled());
   await page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'geometry',enabled:true});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},pathId);
   await chooseEntity(targetId);const protectedWidth=await snapshot();
   await previewWidth(width);assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),protectedWidth);
   await get('nw-undo').click();canonical((await snapshot()).project,narrowed.project);
   console.log('ROYAL_HIGHWAYS_A3 '+JSON.stringify({browser:engine.name(),numericApiParity:true,widen:true,narrow:true,dependentRepair:true,stationPreserved:true,cancel:true,keyboardApply:true,undo:true,redo:true,archive:true,protection:true,selectionReset:true,immutable:true,allocation:true}));
  }
  // LC-7: bounded medium/large mounted interaction trials. Real pointerdown
  // and initial move establish capture; scripted bursts stress the same
  // pointermove handler without introducing Playwright transport latency
  // into the measured callback or animation-frame intervals.
  for(const profile of [{preset:'medium',width:1600,height:900},{preset:'large',width:2560,height:720}]){
   await page.setViewportSize({width:profile.width,height:profile.height});
   await get('nw-preset').selectOption(profile.preset);await get('nw-generate').click();await get('nw-fit').click();
   await get('nw-live-snap').uncheck();
   const savedPerf=page.waitForEvent('download');await get('nw-save').click();
   const perfDoc=JSON.parse((await readFile(await (await savedPerf).path())).toString());
   const pc=perfDoc.workspace.view.camera,entities=perfDoc.project.world.entities;
   for(const kind of ['parcel','building','road','junction']){
    const entity=entities.find(e=>e.kind===kind);
    let point;
    if(kind==='building'||kind==='parcel'){
     const ring=entity.geometry.polygons[0].outer,x=ring.reduce((n,p)=>n+p.x,0)/ring.length,y=ring.reduce((n,p)=>n+p.y,0)/ring.length;
     if(kind==='building'){const t=entity.geometry.transform;point={x:t.x+x*Math.cos(t.rotation)-y*Math.sin(t.rotation),y:t.y+x*Math.sin(t.rotation)+y*Math.cos(t.rotation)};}
     else point={x,y};
    }else if(kind==='junction')point=entity.geometry.position;
    else{
     const a=entities.find(e=>e.id===entity.payload.startId).geometry.position,b=entities.find(e=>e.id===entity.payload.endId).geometry.position;
     point={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    }
    await chooseKind(kind);await chooseEntity(entity.id);
    const rect=await get('nw-map').boundingBox(),x=rect.x+rect.width/2+(point.x-pc.x)*pc.zoom,y=rect.y+rect.height/2-(point.y-pc.y)*pc.zoom;
    const snapshot=await page.evaluate(()=>window.Mappo.world.getSnapshot()),history=await get('nw-history').textContent(),facts=await get('nw-facts').textContent();
    await page.evaluate(()=>{
     window.__lcPointer=null;window.__lcEvents=[];
     window.__lcStop=window.Mappo.events.on('worldChanged',e=>window.__lcEvents.push(e));
     document.getElementById('nw-map').addEventListener('pointerdown',e=>{window.__lcPointer=e.pointerId;},{once:true});
    });
    await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+12,y-4);
    await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('ΔX'));
    const timing=await page.evaluate(async({x,y})=>{
     const canvas=document.getElementById('nw-map'),id=window.__lcPointer;
     if(id===null||!canvas.hasPointerCapture(id))throw Error('LC-7 requires captured real pointer');
     const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));
     // Settle the previous real pointer movement before starting the sample.
     await tick();await tick();
     const trial={canvasFills:0,costs:[],times:[]};window.__lcTrial=trial;
     try{
      for(let i=0;i<24;i++){
       await tick();
       for(let j=0;j<4;j++)canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,pointerId:id,pointerType:'mouse',buttons:1,clientX:x+12+i*1.5+j*.25,clientY:y-4-i*.3}));
      }
      await tick();await tick();
      return {costs:trial.costs,times:trial.times,canvas:{width:canvas.width,height:canvas.height}};
     }finally{window.__lcTrial=null;}
    },{x,y});
    const label=engine.name()+' '+profile.preset+' '+kind;
    assert.equal(timing.costs.length,24,label+' must coalesce 96 samples into 24 actual canvas redraws');
    assert(timing.costs.every(n=>Number.isFinite(n)&&n>=0),label+' invalid redraw timing');
    const intervals=timing.times.slice(1).map((n,i)=>n-timing.times[i]);
    assert(intervals.every(n=>Number.isFinite(n)&&n>0),label+' invalid frame spacing');
    assert.match(await get('nw-preview-label').textContent(),/LIVE.*unvalidated/);
    assert(await get('nw-apply').isDisabled());
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),snapshot);
    assert.equal(await get('nw-history').textContent(),history);assert.equal(await get('nw-facts').textContent(),facts);
    assert.equal(await page.evaluate(()=>window.__lcEvents.length),0);
    await page.keyboard.press('Escape');await page.mouse.up();await page.keyboard.up('q');
    assert.equal(await get('nw-preview-label').textContent(),'Accepted city');assert.equal(await get('nw-live-feedback').textContent(),'');
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),snapshot);
    assert.equal(await get('nw-history').textContent(),history);assert.equal(await page.evaluate(()=>window.__lcEvents.length),0);
    await page.evaluate(()=>window.__lcStop());
    const redrawMs=lcTiming(timing.costs),frameIntervalMs=lcTiming(intervals);
    const record={engine:engine.name(),...profile,kind,canvas:timing.canvas,pointerSamples:96,redraws:timing.costs.length,redrawMs,frameIntervalMs,redrawBudgetMet:timing.costs.filter(n=>n<=1000/60).length,redrawBudgetSamples:24};
    // Timing is evidence, not an absolute FPS promise; no machine-speed
    // dependent hard pass/fail threshold on shared hosted runners.
    lcPerfResults.push(record);console.log('LIVING_CANVAS_TRIAL '+JSON.stringify(record));
   }
   
  }
  // Royal Etiquette: independent keyboard steps, no checkbox, inspector
  // uses readable structured text, and typing into a field never nudges.
  await chooseEntity((await page.evaluate(()=>window.Mappo.world.getEntities('parcel')[0])).id);
  assert.equal(await get('nw-drag-mode').count(),0);assert.equal(await get('nw-consent').count(),0);
  assert.equal(await get('nw-details').evaluate(e=>e.tagName),'DL');
  assert(await get('nw-details').locator('dt').count()>0);
  const keyboardBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),keyboardId=await get('nw-selected-id').textContent();
  await get('nw-nudge-step').fill('2.5');await get('nw-map').focus();
  await page.keyboard.press('ArrowRight');await page.keyboard.press('d');await page.keyboard.press('w');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowLeft');
  assert.equal(Number(await get('nw-dx').inputValue()),2.5);assert.equal(Number(await get('nw-dy').inputValue()),0);
  assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),keyboardBase);
  await get('nw-nudge-step').focus();await page.keyboard.press('e');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),keyboardBase,'E in an input does not commit');
  await get('nw-map').focus();await page.keyboard.press('e');
  const keyboardAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),keyboardBeforeParcel=keyboardBase.project.world.entities.find(e=>e.id===keyboardId),keyboardAfterParcel=keyboardAfter.project.world.entities.find(e=>e.id===keyboardId);
  assert.equal(keyboardAfterParcel.geometry.polygons[0].outer[0].x,keyboardBeforeParcel.geometry.polygons[0].outer[0].x+2.5);
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,keyboardBase.project);
  await get('nw-nudge-step').focus();await page.keyboard.press('ArrowUp');assert(await get('nw-apply').isDisabled());
  await get('nw-nudge-step').fill('1');await get('nw-map').focus();await page.keyboard.press('s');assert(await get('nw-apply').isEnabled());await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
  const noReview=await page.evaluate(()=>window.Mappo.world.getSnapshot());await page.keyboard.press('e');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),noReview);
  // RE-19: remap keys without changing the world, preserve fixed safety and restore defaults.
  await get('nw-preferences').evaluate(el=>{el.open=true;});
  await get('nw-pref-apply').fill('q');await get('nw-pref-save').click();
  assert.match(await get('nw-pref-status').textContent(),/conflict/i);
  await get('nw-pref-apply').fill('f');await get('nw-pref-right').fill('l,arrowright');await get('nw-pref-axisX').fill('j');await get('nw-pref-save').click();
  assert.match(await get('nw-apply').textContent(),/\(F\)/);
  const decreeBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await get('nw-map').focus();await page.keyboard.press('j');assert.equal(await get('nw-drag-axis').inputValue(),'x');
  await page.keyboard.press('j');assert.equal(await get('nw-drag-axis').inputValue(),'free');
  await page.keyboard.press('d');assert(await get('nw-apply').isDisabled());
  await page.keyboard.press('l');assert(await get('nw-apply').isEnabled());
  await page.keyboard.press('e');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),decreeBase);
  await get('nw-pref-apply').focus();await page.keyboard.press('f');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),decreeBase);
  await get('nw-map').focus();await page.keyboard.press('f');assert(await get('nw-apply').isDisabled());
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,decreeBase.project);
  const decreeStored=await page.evaluate(()=>{try{return localStorage.getItem('mappo.native.preferences.v1');}catch{return null;}});
  if(decreeStored)assert.equal(JSON.parse(decreeStored).keys.apply,'f');
  await get('nw-pref-reset').click();assert.match(await get('nw-apply').textContent(),/\(E\)/);assert.equal(await get('nw-pref-right').inputValue(),'d,arrowright');
  await get('nw-preferences').evaluate(el=>{el.open=false;});console.log('ROYAL_DECREE '+JSON.stringify({browser:engine.name(),conflict:true,remap:true,axis:true,inputSafety:true,undo:true,defaults:true,storage:!!decreeStored}));
  await page.screenshot({path:new URL(engine.name()+'-royal-etiquette.png',dir).pathname});
  // RE-7F1: committed group numeric and keyboard translation from
  // actual canvas-selected parcels; no per-root history or publication.
  await get('nw-preset').selectOption('small');await get('nw-generate').click();await get('nw-fit').click();
  const groupSave=page.waitForEvent('download');await get('nw-save').click();
  const gd=JSON.parse((await readFile(await (await groupSave).path())).toString()),gc=gd.workspace.view.camera,gb=await get('nw-map').boundingBox();
  const parcels=gd.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2),coords=parcels.map(e=>{
   const ring=e.geometry.polygons[0].outer,x=ring.reduce((n,p)=>n+p.x,0)/ring.length,y=ring.reduce((n,p)=>n+p.y,0)/ring.length;
   return {x:gb.x+gb.width/2+(x-gc.x)*gc.zoom,y:gb.y+gb.height/2-(y-gc.y)*gc.zoom};
  });
  await chooseKind('parcel');await page.mouse.click(coords[0].x,coords[0].y);
  await page.keyboard.down('Shift');await page.mouse.click(coords[1].x,coords[1].y);await page.keyboard.up('Shift');
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');
  assert(await get('nw-preview').isEnabled());assert(await get('nw-adaptive').isDisabled());assert(await get('nw-retire').isEnabled());
  const groupBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  await get('nw-dx').fill('1');await get('nw-dy').fill('2');await get('nw-preview').click();
  assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/REVIEW.*direct/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),groupBase);
  await get('nw-cancel').click();
  await get('nw-nudge-step').fill('1');await get('nw-map').focus();await page.keyboard.press('d');await page.keyboard.press('ArrowRight');await page.keyboard.press('w');
  assert.equal(Number(await get('nw-dx').inputValue()),2);assert.equal(Number(await get('nw-dy').inputValue()),1);
  assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),groupBase);
  await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Native group move applied');
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');
  assert.match(await get('nw-history').textContent(),/^1 undo · 0 redo/);
  const groupAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),expectedGroup=structuredClone(groupBase.project);
  for(const e of expectedGroup.world.entities)if(parcels.some(p=>p.id===e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring){p.x+=2;p.y+=1;}
  assert.deepEqual(groupAfter.project,expectedGroup);assert.equal(groupAfter.revision,groupBase.revision+1);
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,groupBase.project);
  await get('nw-redo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,groupAfter.project);
  await page.screenshot({path:new URL(engine.name()+'-group-keyboard.png',dir).pathname});
  // RE-7F2: regrab the visible reviewed group, not its accepted pose.
  await get('nw-undo').click();
  const grabBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),grabHistory=await get('nw-history').textContent(),grabFacts=await get('nw-facts').textContent();
  await get('nw-live-snap').check();await get('nw-grid-step').fill('1');await get('nw-drag-axis').selectOption('x');
  const drag=async(start,delta)=>{
   await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(start.x,start.y);await page.mouse.down();
   await page.mouse.move(start.x+delta*gc.zoom,start.y-8,{steps:4});
   await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));
   assert(await get('nw-apply').isDisabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),grabBase);
   assert.equal(await get('nw-history').textContent(),grabHistory);
   await page.mouse.up();await page.keyboard.up('q');
   assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/REVIEW.*direct/);
  };
  await drag(coords[0],2);
  assert.equal(Number(await get('nw-dx').inputValue()),2);assert.equal(Number(await get('nw-dy').inputValue()),0);
  await drag({x:coords[1].x+2*gc.zoom,y:coords[1].y},3);
  assert.equal(Number(await get('nw-dx').inputValue()),5);assert.equal(Number(await get('nw-dy').inputValue()),0);
  await page.screenshot({path:new URL(engine.name()+'-group-drag.png',dir).pathname});
  await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Native group move applied');
  const grabAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),expectedGrab=structuredClone(grabBase.project);
  for(const e of expectedGrab.world.entities)if(parcels.some(p=>p.id===e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring)p.x+=5;
  assert.deepEqual(grabAfter.project,expectedGrab);assert.equal(grabAfter.revision,grabBase.revision+1);
  assert.match(await get('nw-history').textContent(),/^1 undo · 0 redo/);
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,grabBase.project);
  await get('nw-live-snap').uncheck();await get('nw-drag-axis').selectOption('free');
  // RE-7F3: mounted API uses the same consent-bound group selection.
  const apiGroupBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),apiIds=parcels.map(e=>e.id);
  const apiGroupReview=await page.evaluate(ids=>window.Mappo.edit.preview({operation:'group-translate',targetIds:[...ids].reverse(),dx:3,dy:1}),apiIds);
  assert(apiGroupReview.requiresConsent);assert.equal(apiGroupReview.strategy,'direct');assert.equal(apiGroupReview.allowClearance,false);
  assert.deepEqual(apiGroupReview.intent.targetIds,[...apiIds].sort());assert.equal(apiGroupReview.plan,undefined);
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');assert(await get('nw-apply').isEnabled());
  assert.match(await get('nw-preview-label').textContent(),/REVIEW.*API request/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),apiGroupBase);
  await page.evaluate(()=>{window.groupApiEvents=[];window.groupApiOff=window.Mappo.events.on('worldChanged',e=>window.groupApiEvents.push(e));});
  await get('nw-cancel').click();assert(await get('nw-apply').isDisabled());assert.equal(await page.evaluate(()=>window.groupApiEvents.length),0);
  await page.evaluate(ids=>window.Mappo.edit.preview({operation:'group-translate',targetIds:ids,dx:3,dy:1}),apiIds);
  await get('nw-map').focus();await page.keyboard.press('e');
  assert.equal(await get('nw-status').textContent(),'Native group move applied');assert.equal(await get('nw-selection-count').textContent(),'2 selected');
  const apiGroupAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),expectedApiGroup=structuredClone(apiGroupBase.project);
  for(const e of expectedApiGroup.world.entities)if(apiIds.includes(e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring){p.x+=3;p.y+=1;}
  assert.deepEqual(apiGroupAfter.project,expectedApiGroup);assert.equal(apiGroupAfter.revision,apiGroupBase.revision+1);
  const mountedApplyAttempt=await page.evaluate(()=>window.Mappo.edit.lastAttempt());assert.equal(mountedApplyAttempt.stage,'apply');assert.equal(mountedApplyAttempt.success,true);assert(mountedApplyAttempt.work?.spent>0,'mounted Apply must use public receipt and attempt evidence');
  assert.deepEqual(await page.evaluate(()=>window.groupApiEvents.map(e=>e.reason)),['apply']);
  await page.evaluate(()=>window.groupApiOff());
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,apiGroupBase.project);
  await page.screenshot({path:new URL(engine.name()+'-group-api.png',dir).pathname});
  // RE-7F4A: public Apply/cancel/history only, no simulated control input.
  const publicCommitBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  const commitResult=await page.evaluate(ids=>{
   const a=window.Mappo,before=a.world.getSnapshot(),q={operation:'group-translate',targetIds:ids,dx:2,dy:1},notices=[];
   window.__apiCommitNotices=notices;window.__apiCommitOff=a.events.on('worldChanged',e=>notices.push(e.reason));
   const reject=fn=>{try{fn();return false;}catch{return true;}};
   const canceled=a.edit.preview(q);a.edit.cancel(canceled.reviewId);
   if(!reject(()=>a.edit.apply(canceled.reviewId,canceled.effects.map(e=>e.id))))throw Error('canceled review accepted');
   const older=a.edit.preview(q),r=a.edit.preview(q),approved=r.effects.map(e=>e.id);
   if(!reject(()=>a.edit.apply(older.reviewId,approved)))throw Error('superseded review accepted');
   if(!reject(()=>a.edit.apply(r.reviewId,approved.slice(1))))throw Error('partial consent accepted');
   if(a.world.getSnapshot().revision!==before.revision)throw Error('refusal changed world');
   return {receipt:a.edit.apply(r.reviewId,approved),reviewId:r.reviewId,approved};
  },apiIds);
  const {receipt}=commitResult;
  assert.equal(receipt.reason,'apply');assert.equal(receipt.revision,publicCommitBase.revision+1);assert.equal(receipt.history.redo,0);
  assert.equal(await get('nw-status').textContent(),'Native group move applied');assert(await get('nw-apply').isDisabled());
  assert(!(await get('nw-diagnostic').isVisible()));
  const publicCommitAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),expectedPublic=structuredClone(publicCommitBase.project);
  for(const e of expectedPublic.world.entities)if(apiIds.includes(e.id))for(const poly of e.geometry.polygons)for(const ring of [poly.outer,...poly.holes])for(const p of ring){p.x+=2;p.y+=1;}
  assert.deepEqual(publicCommitAfter.project,expectedPublic);
  const replayedApply=await page.evaluate(({reviewId,approved})=>{
   const a=window.Mappo,attempt=a.edit.lastAttempt();
   try{a.edit.apply(reviewId,approved);}
   catch(error){return {diagnostic:error.diagnostic,attempt,afterAttempt:a.edit.lastAttempt(),snapshot:a.world.getSnapshot(),history:a.edit.history()};}
   throw Error('replayed review accepted');
  },commitResult);
  assert.equal(replayedApply.diagnostic.code,'STALE_REVIEW');
  assert.equal(await get('nw-status').textContent(),replayedApply.diagnostic.message);
  assert(await get('nw-diagnostic').isVisible());assert.equal(await get('nw-diagnostic').getAttribute('data-code'),'STALE_REVIEW');
  assert(await get('nw-apply').isDisabled());
  assert.equal(replayedApply.attempt.stage,'apply');assert.equal(replayedApply.attempt.success,true);
  assert.deepEqual(replayedApply.afterAttempt,replayedApply.attempt);
  assert.deepEqual(replayedApply.snapshot,publicCommitAfter);assert.deepEqual(replayedApply.history,receipt.history);
  await page.evaluate(()=>window.Mappo.edit.undo());assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,publicCommitBase.project);
  await page.evaluate(()=>window.Mappo.edit.redo());assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,publicCommitAfter.project);
  assert.deepEqual(await page.evaluate(()=>window.__apiCommitNotices),['apply','undo','redo']);
  await page.evaluate(()=>window.__apiCommitOff());
  // UI cancellation must invalidate the public token without canceling a newer review.
  const uiCanceled=await page.evaluate(ids=>window.Mappo.edit.preview({operation:'group-translate',targetIds:ids,dx:1,dy:0}),apiIds);
  await get('nw-cancel').click();
  await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),uiCanceled),/stale or unknown/);
  const afterUiCancellation=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.deepEqual(afterUiCancellation.project,publicCommitAfter.project);
  assert.equal(afterUiCancellation.revision,publicCommitAfter.revision+2);
  // RE-7F4B: exercise complete tournament workflow via public API only.
  const tournamentApi=await page.evaluate(()=>{
   const a=window.Mappo,generate=a.world.generate({preset:'small',seed:42,name:'API Tournament',replace:true}),base=a.world.getSnapshot();
   const targetIds=a.world.getEntities('road').map(e=>e.id),q={operation:'group-translate',targetIds,dx:0,dy:1};
   let refused=false;try{a.edit.preview({...q,directOnly:true});}catch{refused=true;}
   if(!refused)throw Error('expected unassisted refusal');
   const failure=a.edit.lastAttempt();if(failure.success||!failure.work||!failure.work.spent)throw Error('missing refusal work');
   if(a.world.getSnapshot().revision!==base.revision||a.edit.history().undo!==0)throw Error('refusal mutated state');
   const r=a.edit.preview(q);if(r.strategy!=='same-provider'||r.directOnly)throw Error('unexpected preservation strategy');
   const receipt=a.edit.apply(r.reviewId,r.effects.map(e=>e.id)),after=a.world.getSnapshot();
   a.edit.undo();const undone=a.world.getSnapshot();a.edit.redo();const redone=a.world.getSnapshot();
   const reset=a.world.reset({replace:true}),fresh=a.world.getSnapshot();
   return {generate,base,failure,r,receipt,after,undone,redone,reset,fresh,oldEntity:a.world.getEntity(targetIds[0]),lastAttempt:a.edit.lastAttempt()};
  });
  assert.equal(tournamentApi.receipt.revision,tournamentApi.base.revision+1);
  assert.deepEqual(tournamentApi.undone.project,tournamentApi.base.project);assert.deepEqual(tournamentApi.redone.project,tournamentApi.after.project);
  assert.equal(tournamentApi.reset.history.undo,0);assert.equal(tournamentApi.reset.history.redo,0);assert.equal(tournamentApi.oldEntity,null);assert.equal(tournamentApi.lastAttempt,null);
  assert.notEqual(tournamentApi.fresh.project.world.id,tournamentApi.base.project.world.id);
  assert.deepEqual(tournamentApi.fresh.project.world.entities.map(e=>e.geometry),tournamentApi.base.project.world.entities.map(e=>e.geometry));
  assert.equal(await get('nw-title').textContent(),'API Tournament');assert.equal(await get('nw-selection-count').textContent(),'0 selected');
  // RE-8C: real mounted API and editor failures use the same accepted map evidence.
  const diagBase=await page.evaluate(()=>{const a=window.Mappo,j=a.world.getEntities('junction')[0];return {snapshot:a.world.getSnapshot(),id:j.id,position:j.geometry.position};});
  const failure=await page.evaluate(p=>{try{window.Mappo.edit.preview({operation:'junction-create',x:p.x,y:p.y});}catch(e){return e.diagnostic;}},diagBase.position);
  assert.equal(failure.code,'GEOMETRIC_CONFLICT');assert.deepEqual(failure.affectedRecordIds,[diagBase.id]);
  assert(await get('nw-diagnostic').isVisible());assert.equal(await get('nw-diagnostic').getAttribute('data-code'),'GEOMETRIC_CONFLICT');
  assert.match(await get('nw-diagnostic-records').textContent(),/1 located accepted record/);
  assert(!(await get('nw-diagnostic-focus').isDisabled()));await get('nw-diagnostic-focus').click();
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),diagBase.snapshot);
  await get('nw-cancel').click();assert(!(await get('nw-diagnostic').isVisible()));
  await get('nw-junction-x').fill(String(diagBase.position.x));await get('nw-junction-y').fill(String(diagBase.position.y));await get('nw-junction-create').click();
  assert.equal(await get('nw-diagnostic').getAttribute('data-code'),'GEOMETRIC_CONFLICT');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),diagBase.snapshot);
  await get('nw-cancel').click();assert(!(await get('nw-diagnostic').isVisible()));
  // RE-8D: pre-dispatch rejection surfaces identical typed evidence, without
  // consuming a valid review or replacing the last dispatched work record.
  const parity=await page.evaluate(()=>{
   const a=window.Mappo,p=a.world.getEntities('parcel')[0],base=a.world.getSnapshot();
   const r=a.edit.preview({operation:'translate',targetId:p.id,dx:1,dy:0}),prior=a.edit.lastAttempt();
   let consent;try{a.edit.apply(r.reviewId,[]);}catch(e){consent=e.diagnostic;}
   return {base,r,prior,consent,after:a.edit.lastAttempt()};
  });
  assert.equal(parity.consent.code,'CONSENT_REQUIRED');assert.deepEqual(parity.prior,parity.after);
  assert.equal(await get('nw-diagnostic').getAttribute('data-code'),parity.consent.code);
  assert.equal(await get('nw-diagnostic-message').textContent(),parity.consent.message);
  assert(await get('nw-diagnostic-focus').isDisabled());assert(!(await get('nw-apply').isDisabled()));
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),parity.base);
  await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),parity.r);
  assert(!(await get('nw-diagnostic').isVisible()));
  // RE-9G: real numeric controls and public group rotation share host history.
  await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Rotation Controls',replace:true}));
  const rotationBase=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  const rotateParcel=rotationBase.project.world.entities.find(e=>e.kind==='parcel');
  await chooseEntity(rotateParcel.id);
  assert(await get('nw-rotate').isEnabled());assert(!(await get('nw-rotation-clearance').isChecked()));
  await get('nw-angle').fill('90');await get('nw-rotate').click();
  assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/rotation.*90°/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),rotationBase);
  await get('nw-map').focus();await page.keyboard.press('e');
  assert.equal(await get('nw-status').textContent(),'Rotation applied');
  const rotationAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),rotationExpected=structuredClone(rotationBase.project);
  const expectedParcel=rotationExpected.world.entities.find(e=>e.id===rotateParcel.id),ring=rotateParcel.geometry.polygons[0].outer;
  const cx=(Math.min(...ring.map(p=>p.x))+Math.max(...ring.map(p=>p.x)))/2,cy=(Math.min(...ring.map(p=>p.y))+Math.max(...ring.map(p=>p.y)))/2;
  for(const polygon of expectedParcel.geometry.polygons)for(const r of [polygon.outer,...polygon.holes])for(const point of r){const x=point.x;point.x=cx-(point.y-cy);point.y=cy+(x-cx);}
  assert.deepEqual(rotationAfter.project,rotationExpected);assert.equal(rotationAfter.revision,rotationBase.revision+1);
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,rotationBase.project);
  await get('nw-redo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,rotationExpected);
  await get('nw-undo').click();
  const rotationIds=rotationBase.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id);
  const groupRotation=await page.evaluate(ids=>window.Mappo.edit.preview({operation:'rotate',targetIds:ids,angleDegrees:180,allowClearance:false}),rotationIds);
  assert.equal(await get('nw-selection-count').textContent(),'2 selected');assert.equal(await get('nw-angle').inputValue(),'-180');
  await get('nw-angle').fill('45');assert(await get('nw-apply').isDisabled());
  await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),groupRotation),/stale or unknown/);
  const committedRotation=await page.evaluate(ids=>{const a=window.Mappo,r=a.edit.preview({operation:'rotate',targetIds:ids,angleDegrees:180});return {review:r,receipt:a.edit.apply(r.reviewId,r.effects.map(e=>e.id)),after:a.world.getSnapshot()};},rotationIds);
  assert.equal(committedRotation.review.intent.angleDegrees,-180);assert.equal(committedRotation.receipt.history.undo,1);
  assert.equal(await get('nw-status').textContent(),'Rotation applied');assert.equal(await get('nw-selection-count').textContent(),'2 selected');
  await page.evaluate(()=>window.Mappo.edit.undo());assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,rotationBase.project);
  // RE-10E: mounted scaling controls and public API share the reviewed transaction host.
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Proportions',replace:true}));
   const scaleBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),scaleBuilding=scaleBase.project.world.entities.find(e=>e.kind==='building');
   await chooseEntity(scaleBuilding.id);
   assert(await get('nw-resize').isEnabled());assert(await get('nw-group-scale').isDisabled());assert(await get('nw-spacing-scale').isDisabled());
   await get('nw-scale-factor').fill('0.5');await get('nw-resize').click();
   assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/resize.*0.5/);
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),scaleBase);
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Scaling applied');
   const scaleAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,scaleBase.project);
   const apiScale=await page.evaluate(id=>window.Mappo.edit.preview({operation:'scale',mode:'resize',targetIds:[id],factor:0.5}),scaleBuilding.id);
   assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/API resize/);
   await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),apiScale);
   assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,scaleAfter.project);
   await page.evaluate(()=>window.Mappo.edit.undo());
   assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,scaleBase.project);
   {
   // RE-10F: group scale and spacing through mounted controls, API and shared history.
   const scaleIds=scaleBase.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2).map(e=>e.id);
   const groupScale=await page.evaluate(ids=>window.Mappo.edit.preview({operation:'scale',mode:'group',targetIds:[...ids].reverse(),factor:0.5}),scaleIds);
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   assert(await get('nw-resize').isDisabled());assert(await get('nw-group-scale').isEnabled());assert(await get('nw-spacing-scale').isEnabled());
   await get('nw-scale-factor').fill('0.75');assert(await get('nw-apply').isDisabled());
   await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),groupScale),/stale or unknown/);
   await get('nw-scale-factor').fill('0.5');await get('nw-group-scale').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Scaling applied');
   const groupAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   const groupRoots=scaleIds.map(id=>groupAfter.project.world.entities.find(e=>e.id===id));
   await get('nw-transform-guides').check();
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),groupAfter);
   await page.screenshot({path:new URL(engine.name()+'-transform-guides.png',dir).pathname});
   await get('nw-transform-guides').uncheck();
   await get('nw-scale-factor').fill('1.05');await get('nw-spacing-scale').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Scaling applied');
   const spacingAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   for(const root of groupRoots){
    const a=root.geometry.polygons[0].outer,b=spacingAfter.project.world.entities.find(e=>e.id===root.id).geometry.polygons[0].outer;
    for(let i=0;i<a.length;i++){
     assert(Math.abs((b[i].x-b[0].x)-(a[i].x-a[0].x))<1e-9);
     assert(Math.abs((b[i].y-b[0].y)-(a[i].y-a[0].y))<1e-9);
    }
   }
   await page.evaluate(()=>window.Mappo.edit.undo());assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,groupAfter.project);
   await page.evaluate(()=>window.Mappo.edit.undo());assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,scaleBase.project);
   await page.evaluate(()=>window.Mappo.edit.redo());await page.evaluate(()=>window.Mappo.edit.redo());
   assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,spacingAfter.project);
   await page.screenshot({path:new URL(engine.name()+'-scale-controls.png',dir).pathname});
   }
   {
    // RE-11B real canvas handle gestures, frozen view and review/commit.
    await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Instruments',replace:true}));
    const hb=await page.evaluate(()=>window.Mappo.world.getSnapshot()),parcel=hb.project.world.entities.find(e=>e.kind==='parcel');
    await chooseEntity(parcel.id);await get('nw-transform-guides').check();await get('nw-fit').click();
    const download=page.waitForEvent('download');await get('nw-save').click();
    const saved=JSON.parse((await readFile(await (await download).path())).toString()),cam=saved.workspace.view.camera,box=await get('nw-map').boundingBox();
    // Bug hunt: select a junction near, not exactly on, its center in both modes.
    const junction=hb.project.world.entities.find(e=>e.kind==='junction'),jp=junction.geometry.position;
    const jx=box.x+box.width/2+(jp.x-cam.x)*cam.zoom,jy=box.y+box.height/2-(jp.y-cam.y)*cam.zoom;
    const previousKind=await get('nw-kind').inputValue();
    await get('nw-transform-guides').uncheck();await chooseKind('auto');
    await page.mouse.move(jx,jy+7);await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('Hover: junction'));
    await page.mouse.click(jx,jy+7);assert.equal(await get('nw-selected-id').textContent(),junction.id);
    await chooseKind('junction');await page.mouse.click(jx,jy+11);assert.equal(await get('nw-selected-id').textContent(),junction.id);
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),hb);
    await chooseKind(previousKind);await chooseEntity(parcel.id);await get('nw-transform-guides').check();
    // Observe the actual canvas guide bounds during live and reviewed edits.
    await page.evaluate(()=>{
     const ctx=document.getElementById('nw-map').getContext('2d'),strokeRect=ctx.strokeRect;
     window.__guideRects=[];
     // The dashed bounds and solid 10px scale handle both use strokeRect.
     // Record only the dashed guide bounds, with the actual pending alpha.
     ctx.strokeRect=function(x,y,w,h){if(this.strokeStyle==='#087b83'&&this.getLineDash().length>0)window.__guideRects.push({x,y,w,h,alpha:this.globalAlpha});return strokeRect.call(this,x,y,w,h);};
     window.__guideRestore=()=>{ctx.strokeRect=strokeRect;delete window.__guideRects;delete window.__guideRestore;};
    });
    const points=parcel.geometry.polygons[0].outer,minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
    const c={x:box.x+box.width/2+((minX+maxX)/2-cam.x)*cam.zoom,y:box.y+box.height/2-((minY+maxY)/2-cam.y)*cam.zoom};
    const initialLayout=nwAreaHandleLayout(nwRenderPlan(hb.project),[parcel.id],cam,box.width,box.height),rotationGrip=initialLayout.handles.find(h=>h.kind==='rotate'&&h.corner==='ne'),rotation={x:box.x+rotationGrip.x,y:box.y+rotationGrip.y};
    const rx=rotation.x-c.x,ry=rotation.y-c.y,quarter={x:c.x+ry,y:c.y-rx};
    await page.mouse.move(rotation.x,rotation.y);await page.mouse.down();await page.mouse.move(quarter.x,quarter.y,{steps:4});
    assert.match(await get('nw-preview-label').textContent(),/LIVE/);assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),hb);
    await page.waitForFunction(()=>window.__guideRects.some(r=>r.alpha<1));
    await page.keyboard.press('Escape');await page.mouse.up();assert(await get('nw-apply').isDisabled());
    await page.mouse.move(rotation.x,rotation.y);await page.mouse.down();await page.mouse.move(quarter.x,quarter.y,{steps:4});await page.mouse.up();
    assert(await get('nw-apply').isEnabled());assert(Math.abs(Number(await get('nw-angle').inputValue())-90)<2);
    const reviewedGuide=await page.evaluate(()=>window.__guideRects.at(-1));
    assert(reviewedGuide&&reviewedGuide.alpha<1,'rotation review must retain pending instruments');
    // Compute the expected rotated screen bounds using the actual sampled angle.
    const angle=Number(await get('nw-angle').inputValue())*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),px=(minX+maxX)/2,py=(minY+maxY)/2;
    const rotated=points.map(v=>({x:box.width/2+(px+cos*(v.x-px)-sin*(v.y-py)-cam.x)*cam.zoom,y:box.height/2-(py+sin*(v.x-px)+cos*(v.y-py)-cam.y)*cam.zoom}));
    const expected={x:Math.min(...rotated.map(v=>v.x)),y:Math.min(...rotated.map(v=>v.y))};
    expected.w=Math.max(...rotated.map(v=>v.x))-expected.x;expected.h=Math.max(...rotated.map(v=>v.y))-expected.y;
    for(const k of ['x','y','w','h'])assert(Math.abs(reviewedGuide[k]-expected[k])<.1,`rotation guide ${k}: actual ${reviewedGuide[k]}, expected ${expected[k]}`);
    const reviewedRotation={x:box.x+expected.x+expected.w/2+Math.max(24,expected.w/2)+24,y:box.y+expected.y+expected.h/2-Math.max(24,expected.h/2)-24};
    await page.mouse.click(reviewedRotation.x,reviewedRotation.y);
    assert(await get('nw-apply').isEnabled(),'clicking a pending guide must not clear the review');
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),hb);
    await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Rotation applied');
    await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,hb.project);
    // RE-20A: deliberately off-axis pointer rotation, snapped to exactly 90 degrees.
    const angularBase=await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()}));
    const angleMode=await get('nw-angle-snap').inputValue(),angleStep=await get('nw-angle-step').inputValue(),angleTolerance=await get('nw-angle-tolerance').inputValue();
    await get('nw-angle-step').fill('15');await get('nw-angle-tolerance').fill('5');
    const rawAngle=87*Math.PI/180,offAxis={x:c.x+rx*Math.cos(rawAngle)+ry*Math.sin(rawAngle),y:c.y-rx*Math.sin(rawAngle)+ry*Math.cos(rawAngle)};
    for(const mode of ['increment','geometry']){
     await get('nw-angle-snap').selectOption(mode);
     await page.mouse.move(rotation.x,rotation.y);await page.mouse.down();await page.mouse.move(offAxis.x,offAxis.y,{steps:4});
     await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('angle snap:'));
     assert.equal(Number(await get('nw-angle').inputValue()),90);
     const feedback=await get('nw-live-feedback').textContent();
     assert.match(feedback,mode==='increment'?/angle snap: increment/:/angle snap: (parallel|perpendicular)/);
     assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),angularBase);
     await page.mouse.up();assert(await get('nw-apply').isEnabled());assert.equal(Number(await get('nw-angle').inputValue()),90);
     assert.equal(await page.evaluate(()=>window.Mappo.edit.lastAttempt().stage),'review');
     await get('nw-map').focus();
     if(mode==='increment'){
      await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
      assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),angularBase);
     }else{
      await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Rotation applied');
      const actual=await page.evaluate(id=>window.Mappo.world.getEntity(id).geometry.polygons[0].outer,parcel.id),px=(minX+maxX)/2,py=(minY+maxY)/2;
      assert.deepEqual(actual,points.map(v=>({x:px-(v.y-py)||0,y:py+(v.x-px)||0})));
      await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),hb.project);
     }
    }
    await get('nw-angle-snap').selectOption(angleMode);await get('nw-angle-step').fill(angleStep);await get('nw-angle-tolerance').fill(angleTolerance);
    console.log('ROYAL_CORONATION_ANGULAR_SNAP '+JSON.stringify({browser:engine.name(),rawDegrees:87,snappedDegrees:90,increment:true,geometry:true,live:true,cancel:true,commit:true,undo:true}));
    const cornerLayout=nwAreaHandleLayout(nwRenderPlan(hb.project),[parcel.id],cam,box.width,box.height),primary=cornerLayout.handles.find(h=>h.kind==='scale'&&h.corner==='se'),handle={x:box.x+primary.x,y:box.y+primary.y};
    await page.evaluate(()=>{window.__guideRects=[];});
    await page.mouse.move(handle.x,handle.y);await page.mouse.down();await page.mouse.move((c.x+handle.x)/2,(c.y+handle.y)/2,{steps:4});
    await page.waitForFunction(w=>window.__guideRects.some(r=>r.alpha<1&&r.w<w*.8),(maxX-minX)*cam.zoom);
    await page.mouse.up();
    assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);
    const scaleGuide=await page.evaluate(()=>window.__guideRects.at(-1));assert(scaleGuide&&scaleGuide.alpha<1);
    await page.evaluate(()=>window.__guideRestore());
    await get('nw-map').focus();await page.keyboard.press('e');
    const cornerAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot()),cornerRing=cornerAfter.project.world.entities.find(e=>e.id===parcel.id).geometry.polygons[0].outer;
    assert(cornerRing.some(p=>p.x===minX&&p.y===maxY));
    await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,hb.project);
    // Every new corner is a real reviewed gesture, not a decorative mark.
    for(const h of cornerLayout.handles.filter(h=>h.corner&&!(h.kind==='scale'&&h.corner==='se'))){
     const from={x:box.x+h.x,y:box.y+h.y},dx=from.x-c.x,dy=from.y-c.y;
     const to=h.kind==='rotate'?{x:c.x+dy,y:c.y-dx}:{x:c.x+dx*.75,y:c.y+dy*.75};
     await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await page.mouse.up();
     assert(await get('nw-apply').isEnabled(),h.kind+' '+h.corner+' must produce a review');
     assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,hb.project);
     if(h.kind==='rotate')assert(Math.abs(Number(await get('nw-angle').inputValue())-90)<2);
     else assert.match(await get('nw-preview-label').textContent(),/corner boundary expansion/);
     await get('nw-map').focus();await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
    }
    console.log('ROYAL_INSTRUMENTS_II_CORNERS '+JSON.stringify({browser:engine.name(),rotationCorners:1,scaleCorners:4,live:true,review:true,cancel:true,primaryScaleHistory:true}));
    await get('nw-transform-guides').uncheck();
    // RE-11C custom numeric pivot and public API share exact reviewed intent.
    await get('nw-pivot-mode').selectOption('custom');await get('nw-pivot-x').fill('0');await get('nw-pivot-y').fill('0');
    await get('nw-angle').fill('90');await get('nw-rotate').click();assert(await get('nw-apply').isEnabled());
    await get('nw-map').focus();await page.keyboard.press('e');
    const pivotAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    const pivotPoints=pivotAfter.project.world.entities.find(e=>e.id===parcel.id).geometry.polygons[0].outer;
    assert.deepEqual(pivotPoints,points.map(v=>({x:-v.y||0,y:v.x||0})));
    await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,hb.project);
    const custom=await page.evaluate(id=>window.Mappo.edit.preview({operation:'rotate',targetIds:[id],angleDegrees:90,pivot:{x:0,y:0}}),parcel.id);
    assert.deepEqual(custom.intent.pivot,{x:0,y:0});
    await get('nw-pivot-x').fill('1');assert(await get('nw-apply').isDisabled());
    await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),custom),/stale or unknown/);
    await get('nw-pivot-mode').selectOption('center');
   }
   // RE-11E: actual map edge selection, indexed review and public API.
   {
    await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Functional Frontage',replace:true}));
    const base=await page.evaluate(()=>window.Mappo.world.getSnapshot()),b=base.project.world.entities.find(e=>e.kind==='building');
    await chooseEntity(b.id);await get('nw-fit').click();
    assert(await get('nw-frontage-pick').isEnabled());assert.match(await get('nw-frontage-current').textContent(),/Current: polygon/);
    const download=page.waitForEvent('download');await get('nw-save').click();
    const saved=JSON.parse((await readFile(await (await download).path())).toString()),cam=saved.workspace.view.camera,box=await get('nw-map').boundingBox();
    const ring=b.geometry.polygons[0].outer,t=b.geometry.transform,a=ring[1],d=ring[2],p={x:(a.x+d.x)/2,y:(a.y+d.y)/2},c=Math.cos(t.rotation),s=Math.sin(t.rotation);
    const x=t.x+c*p.x-s*p.y,y=t.y+s*p.x+c*p.y;
    await get('nw-frontage-pick').check();await page.mouse.click(box.x+box.width/2+(x-cam.x)*cam.zoom,box.y+box.height/2-(y-cam.y)*cam.zoom);
    assert.equal(await get('nw-frontage-edge').inputValue(),'0:1');assert(await get('nw-apply').isEnabled());
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
    await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
    await get('nw-frontage-edge').selectOption('0:1');await get('nw-frontage-preview').click();assert(await get('nw-apply').isEnabled());
    await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Functional frontage applied');
    const after=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    assert.deepEqual(after.project.world.entities.find(e=>e.id===b.id).payload.ports[0].point,p);
    assert.match(await get('nw-frontage-current').textContent(),/edge 2/);nwValidateRelationships(after.project,nwCreateStructureMeter());
    await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,base.project);
    const review=await page.evaluate(id=>window.Mappo.edit.preview({operation:'frontage',targetId:id,polygonIndex:0,edgeIndex:1},window.Mappo.edit.vertexReference()),b.id);
    assert(review.requiresConsent);assert.match(await get('nw-preview-label').textContent(),/API functional frontage/);
    await page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),review);
    assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,after.project);
    await page.screenshot({path:new URL(engine.name()+'-functional-frontage.png',dir).pathname});
   }
   // RE-11F: mounted, compositional qualification through the public API.
   {
    const first=await page.evaluate(()=>window.Mappo.world.getSnapshot()),b=first.project.world.entities.find(e=>e.kind==='building'),id=b.id;
    const binding=first.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
    const pathId=binding.targetId,portKey=b.payload.ports[0].key,states=[first.project],outcomes=[];
    assert.match(await get('nw-frontage-current').textContent(),/edge 2/);
    await get('nw-transform-guides').check();
    // Camera operations during a pending API review must retain exact consent,
    // accepted revision and the review on screen.
    const parcel=first.project.world.entities.find(e=>e.kind==='parcel');
    const staged=await page.evaluate(id=>window.Mappo.edit.preview({operation:'rotate',targetIds:[id],angleDegrees:90}),parcel.id);
    await get('nw-zoom-in').click();await get('nw-zoom-out').click();await get('nw-fit').click();
    assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),first);
    await page.evaluate(r=>window.Mappo.edit.cancel(r.reviewId),staged);
    assert(await get('nw-apply').isDisabled());
    await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),staged),/stale or unknown/);
    const superseded=await page.evaluate(id=>window.Mappo.edit.preview({operation:'scale',mode:'resize',targetIds:[id],factor:.5}),parcel.id);
    await chooseEntity(id);assert(await get('nw-apply').isDisabled());
    await assert.rejects(page.evaluate(r=>window.Mappo.edit.apply(r.reviewId,r.effects.map(e=>e.id)),superseded),/stale or unknown/);
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),first);
    // Track the actual entrance on the chosen exterior edge after every
    // accepted operation, including scaled local coordinates and rotated pose.
    function verifyFrontage(project){
     nwValidateRelationships(project,nwCreateStructureMeter());
     const w=project.world,building=w.entities.find(e=>e.id===id),port=building.payload.ports[0],ring=building.geometry.polygons[0].outer,a=ring[1],d=ring[2];
     assert.equal(port.key,portKey);assert(Math.hypot(port.point.x-(a.x+d.x)/2,port.point.y-(a.y+d.y)/2)<1e-9);
     const bound=w.relations.find(r=>r.id===binding.id),path=w.entities.find(e=>e.id===pathId);
     assert.deepEqual(bound,binding);assert(path&&path.kind==='accessPath');
     const t=building.geometry.transform,c=Math.cos(t.rotation),s=Math.sin(t.rotation),end=bound.payload.providerPort.end==='start'?path.geometry.points[0]:path.geometry.points.at(-1);
     assert(Math.hypot(end.x-(t.x+c*port.point.x-s*port.point.y),end.y-(t.y+s*port.point.x+c*port.point.y))<1e-8);
    }
    verifyFrontage(first.project);
    const families=[
     [{operation:'translate',targetId:id,dx:.5,dy:0},{operation:'translate',targetId:id,dx:-.5,dy:0}],
     [{operation:'rotate',targetIds:[id],angleDegrees:90},{operation:'rotate',targetIds:[id],angleDegrees:-90},{operation:'rotate',targetIds:[id],angleDegrees:180}],
     [{operation:'scale',mode:'resize',targetIds:[id],factor:.8},{operation:'scale',mode:'resize',targetIds:[id],factor:.5}]
    ];
    for(const candidates of families){
     let accepted=false;
     for(const q of candidates){
      const result=await page.evaluate(q=>{
       const api=window.Mappo,before=api.world.getSnapshot(),history=api.edit.history();let review;
       try{review=api.edit.preview(q);}catch(error){return {before,history,after:api.world.getSnapshot(),afterHistory:api.edit.history(),diagnostic:error.diagnostic,attempt:api.edit.lastAttempt()};}
       const preview=api.world.getSnapshot(),receipt=api.edit.apply(review.reviewId,review.effects.map(e=>e.id));
       return {before,history,preview,review,receipt,after:api.world.getSnapshot()};
      },q);
      if(!result.review){
       assert(['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','NO_VERIFIED_CANDIDATE','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','MOVE_STATION_CONFLICT','MOVE_ALTERNATE_CONFLICT'].includes(result.diagnostic?.code),'unexpected frontage composition refusal '+JSON.stringify(result.diagnostic));
       assert.deepEqual(result.before,result.after);assert.deepEqual(result.history,result.afterHistory);
       assert.equal(result.attempt.success,false);assert(await get('nw-apply').isDisabled());
       outcomes.push({operation:q.operation,accepted:false,code:result.diagnostic.code});continue;
      }
      assert.deepEqual(result.preview,result.before);assert.equal(result.after.revision,result.before.revision+1);
      assert.equal(result.receipt.history.undo,result.history.undo+1);assert(result.review.work<=2000000);assert(result.receipt.work.apply.spent<=4000000);
      verifyFrontage(result.after.project);assert.match(await get('nw-frontage-current').textContent(),/edge 2/);
      states.push(result.after.project);outcomes.push({operation:q.operation,accepted:true,strategy:result.review.strategy});accepted=true;break;
     }
     assert(accepted,'no accepted composition for '+candidates[0].operation);
    }
    const final=states.at(-1);
    for(let i=states.length-2;i>=0;i--){await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,states[i]);verifyFrontage(states[i]);}
    for(let i=1;i<states.length;i++){await get('nw-redo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,states[i]);verifyFrontage(states[i]);}
    // Refuse a repeated no-op frontage selection without altering history.
    const beforeRefusal=await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()}));
    const refusal=await page.evaluate(id=>{try{window.Mappo.edit.preview({operation:'frontage',targetId:id,polygonIndex:0,edgeIndex:1},window.Mappo.edit.vertexReference());return null;}catch(e){return e.diagnostic;}},id);
    assert.equal(refusal?.code,'INVALID_INPUT');assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),beforeRefusal);
    const pending=page.waitForEvent('download');await get('nw-save').click();const bytes=await readFile(await (await pending).path());
    await get('nw-open').setInputFiles({name:'integrated-frontage.mappo.json',mimeType:'application/json',buffer:bytes});
    await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
    const reopened=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    assert.deepEqual(nwCanonicalWorldBytes(reopened.project),nwCanonicalWorldBytes(final));verifyFrontage(reopened.project);
    assert.equal(await page.evaluate(()=>window.Mappo.edit.history().undo),0);
    await chooseEntity(id);assert.match(await get('nw-frontage-current').textContent(),/edge 2/);
    await page.screenshot({path:new URL(engine.name()+'-integrated-instruments.png',dir).pathname});
   // RE-12G1 mounted public API: exact split, undo, redo and cancel.
   {
    const vb=await page.evaluate(()=>window.Mappo.world.getSnapshot()),parcel=vb.project.world.entities.find(e=>e.kind==='parcel'),edge={targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0};
    const split=await page.evaluate(edge=>window.Mappo.edit.preview({operation:'vertex-insert',edge,fraction:.5},window.Mappo.edit.vertexReference()),edge);
    assert.equal(split.vertexPlan.family,'polygon');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),vb);
    await get('nw-apply').click();assert.equal(await get('nw-status').textContent(),'Native vertex edit applied');
    assert.equal(await page.evaluate(id=>window.Mappo.world.getEntity(id).geometry.polygons[0].outer.length,parcel.id),parcel.geometry.polygons[0].outer.length+1);
    await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),vb.project);
    await get('nw-redo').click();
    const removal=await page.evaluate(edge=>window.Mappo.edit.preview({operation:'vertex-delete',vertices:[{...edge,vertexIndex:1}]},window.Mappo.edit.vertexReference()),edge);
    await page.evaluate(id=>window.Mappo.edit.cancel(id),removal.reviewId);assert(await get('nw-apply').isDisabled());
    await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),vb.project);
   }
   // G2 mounted vertex mode: insertion, Delete isolation, live mouse preview.
   {
    const original=await page.evaluate(()=>window.Mappo.world.getSnapshot()),parcel=original.project.world.entities.find(e=>e.kind==='parcel'),ring=parcel.geometry.polygons[0].outer;
    await chooseEntity(parcel.id);await get('nw-vertex-mode').selectOption('insert');
    // Owner regression: insertion is a click; even an edge-start drag pans.
    {
     const captureCamera=async()=>(await readCameraArchive()).workspace.view.camera;
     const bounds=await get('nw-map').boundingBox(),edgeMid={x:(ring[0].x+ring[1].x)/2,y:(ring[0].y+ring[1].y)/2};
     const screen=(pt,c)=>({x:bounds.x+bounds.width/2+(pt.x-c.x)*c.zoom,y:bounds.y+bounds.height/2-(pt.y-c.y)*c.zoom});
     const drag=async(pt,button='left')=>{await page.mouse.move(pt.x,pt.y);await page.mouse.down({button});await page.mouse.move(pt.x+24,pt.y+18,{steps:3});await page.mouse.up({button});};
     const panMatches=(before,after)=>{assert.equal(after.zoom,before.zoom);assert(Math.abs(after.x-(before.x-24/before.zoom))<1e-6);assert(Math.abs(after.y-(before.y+18/before.zoom))<1e-6);};
     const blank={x:bounds.x+8,y:bounds.y+8};
     await get('nw-fit').click();let beforePan=await captureCamera();await drag(screen(edgeMid,beforePan));let afterPan=await captureCamera();panMatches(beforePan,afterPan);
     assert(await get('nw-apply').isDisabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),original);
     for(const mode of ['points','edges','insert']){
      await get('nw-vertex-mode').selectOption(mode);await get('nw-fit').click();beforePan=await captureCamera();await drag(blank);afterPan=await captureCamera();panMatches(beforePan,afterPan);
      assert.equal(await get('nw-entity').inputValue(),parcel.id);assert(await get('nw-apply').isDisabled());
     }
     await get('nw-fit').click();beforePan=await captureCamera();const pt=screen(edgeMid,beforePan);
     await page.mouse.move(pt.x,pt.y);await page.mouse.down();assert(await get('nw-apply').isDisabled());await page.mouse.up();
     assert(await get('nw-apply').isEnabled());const effects=await get('nw-effects').textContent();
     await drag(pt);afterPan=await captureCamera();panMatches(beforePan,afterPan);
     assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects);
     beforePan=afterPan;await drag(blank,'middle');afterPan=await captureCamera();panMatches(beforePan,afterPan);
     assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects);
     assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),original);
     console.log('ROYAL_SCULPTOR_PAN '+JSON.stringify({browser:engine.name(),insertClick:true,edgeDrag:true,blankModes:3,middle:true,reviewPreserved:true,nativeDownloadEvents,cameraArchiveProbe:true}));
    }
    assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),original);
    await get('nw-map').focus();await page.keyboard.press('e');
    assert.equal(await get('nw-status').textContent(),'Native vertex edit applied');
    assert.equal(await page.evaluate(id=>window.Mappo.world.getEntity(id).geometry.polygons[0].outer.length,parcel.id),ring.length+1);
    await get('nw-vertex-mode').selectOption('points');await get('nw-vertex-index').selectOption('p:0:0:1');
    await get('nw-map').focus();await page.keyboard.press('Delete');assert(await get('nw-apply').isEnabled());
    assert.match(await get('nw-effects').textContent(),/manual reshape parcel/);
    await page.keyboard.press('e');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    assert.match(await get('nw-vertex-count').textContent(),/^0 control/);
    await page.keyboard.press('Delete');assert(await get('nw-apply').isDisabled());
    await get('nw-fit').click();
    const saved=await readCameraArchive(),cam=saved.workspace.view.camera,rect=await get('nw-map').boundingBox();
    const a=ring[0],center={x:ring.reduce((sum,p)=>sum+p.x,0)/ring.length,y:ring.reduce((sum,p)=>sum+p.y,0)/ring.length};
    const sx=rect.x+rect.width/2+(a.x-cam.x)*cam.zoom,sy=rect.y+rect.height/2-(a.y-cam.y)*cam.zoom;
    const mx=Math.sign(center.x-a.x)*5,my=-Math.sign(center.y-a.y)*5;
    const before=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(sx+mx,sy+my,{steps:3});
    assert.match(await get('nw-preview-label').textContent(),/LIVE/);
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),before);
    await page.mouse.up();assert(await get('nw-apply').isEnabled());
    await get('nw-map').focus();await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),before);
    await get('nw-vertex-mode').selectOption('off');
    await get('nw-undo').click();await get('nw-undo').click();
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    // RE-12H numeric edge edits and access point controls on the mounted API.
    await chooseEntity(parcel.id);await get('nw-vertex-mode').selectOption('edges');await get('nw-vertex-index').selectOption('e:0:0:0');
    const ea=ring[0],eb=ring[1],ex=Math.sign(center.x-(ea.x+eb.x)/2)*.25,ey=Math.sign(center.y-(ea.y+eb.y)/2)*.25;
    await get('nw-vertex-dx').fill(String(ex));await get('nw-vertex-dy').fill(String(ey));await get('nw-vertex-move').click();
    assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    await get('nw-map').focus();await page.keyboard.press('e');const shaped=await page.evaluate(id=>window.Mappo.world.getEntity(id),parcel.id);
    assert.deepEqual(shaped.geometry.polygons[0].outer,ring.map((v,i)=>i<2?{x:v.x+ex||0,y:v.y+ey||0}:v));
    assert.match(await get('nw-vertex-count').textContent(),/^0 control/);
    await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    const access=original.project.world.entities.find(e=>e.kind==='accessPath'&&e.geometry.points.length===2);assert(access);
    // Numeric edge editing retains its mode across Undo. The dropdown is
    // deliberately locked in vertex mode; explicitly leave it before
    // choosing another object, just as the inspector workflow requires.
    assert.equal(await get('nw-vertex-mode').inputValue(),'edges');assert(await get('nw-entity').isDisabled());
    await get('nw-vertex-mode').selectOption('off');assert(await get('nw-entity').isEnabled());
    await chooseEntity(access.id);assert.equal(await get('nw-entity').inputValue(),access.id);await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-index').selectOption('e:0:0:0');await get('nw-vertex-insert').click();
    assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');
    await get('nw-vertex-mode').selectOption('points');
    assert.deepEqual(await get('nw-vertex-index').locator('option').evaluateAll(options=>options.map(o=>o.value)),['','p:0:0:1']);
    await get('nw-vertex-index').selectOption('p:0:0:1');await get('nw-map').focus();await page.keyboard.press('Delete');
    assert(await get('nw-apply').isEnabled());await page.keyboard.press('e');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    await get('nw-vertex-mode').selectOption('off');await get('nw-undo').click();await get('nw-undo').click();
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
    // RE-13B: choose a verified, reachable vertex snap in the existing
    // city, then exercise the actual pointer path at two zoom levels.
    {
     await chooseEntity(parcel.id);await get('nw-vertex-mode').selectOption('points');await get('nw-fit').click();
     const cameraNow=async()=>(await readCameraArchive()).workspace.view.camera;
     const bounds=await get('nw-map').boundingBox(),cam=await cameraNow(),plan=nwRenderPlan(original.project),inv=nwSnapInventory(plan,[parcel.id],cam,bounds.width,bounds.height,1);
     assert(inv&&!inv.overflow);
     const mm=n=>Math.round(n*1000)/1000||0,screen=(p,c)=>({x:bounds.x+bounds.width/2+(p.x-c.x)*c.zoom,y:bounds.y+bounds.height/2-(p.y-c.y)*c.zoom});
     const choices=[];
     for(const [i,a] of ring.entries())for(const row of inv.rows){
      const b=row.b?{x:(row.a.x+row.b.x)/2,y:(row.a.y+row.b.y)/2}:row.a,dx=mm(b.x-a.x),dy=mm(b.y-a.y),distance=Math.hypot(dx,dy);
      if(distance<2||distance>20||distance*cam.zoom*.8<12)continue;
      const raw={dx:mm(dx*.98),dy:mm(dy*.98)},hit=nwSnapDisplacement(inv,a,raw,'points');
      if(!hit||hit.dx!==dx||hit.dy!==dy)continue;
      const q=screen(b,cam);if(q.x<bounds.x+24||q.x>bounds.x+bounds.width-24||q.y<bounds.y+24||q.y>bounds.y+bounds.height-24)continue;
      choices.push({i,a,raw,dx,dy,distance});
     }
     choices.sort((a,b)=>a.distance-b.distance||a.i-b.i||a.dx-b.dx||a.dy-b.dy);
     let choice=null;
     for(const c of choices.slice(0,24)){
      const valid=await page.evaluate(({id,i,dx,dy})=>{const api=window.Mappo;try{const r=api.edit.preview({operation:'vertex-move',vertices:[{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:i}],dx,dy},api.edit.vertexReference());api.edit.cancel(r.reviewId);return true;}catch{return false;}},{id:parcel.id,i:c.i,dx:c.dx,dy:c.dy});
      if(valid){choice=c;break;}
     }
     assert(choice,'fixture needs a verified nearby geometry snap');
     await get('nw-geometry-snap').selectOption('points');await get('nw-snap-radius').fill('1');await get('nw-snap-pixel-cap').fill('0');
     const beforeSnap=await page.evaluate(()=>window.Mappo.world.getSnapshot()),historySnap=await get('nw-history').textContent();
     const zooms=[];
     for(const z of [0,1]){
      if(z)await get('nw-zoom-out').click();
      const c=await cameraNow(),from=screen(choice.a,c),to=screen({x:choice.a.x+choice.raw.dx,y:choice.a.y+choice.raw.dy},c);
      await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});
      await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('geometry snap:'));
      assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeSnap);
      await page.mouse.up();assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-history').textContent(),historySnap);
      await get('nw-map').focus();
      if(!z){await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),beforeSnap);}
      else{await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Native vertex edit applied');
       const moved=await page.evaluate(({id,i})=>window.Mappo.world.getEntity(id).geometry.polygons[0].outer[i],{id:parcel.id,i:choice.i});
       assert.deepEqual(moved,{x:choice.a.x+choice.dx||0,y:choice.a.y+choice.dy||0});
       await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),original.project);
      }
      zooms.push(c.zoom);
     }
     assert(zooms[1]<zooms[0]);await get('nw-geometry-snap').selectOption('off');await get('nw-vertex-mode').selectOption('off');
     console.log('ROYAL_MAGNET_METRES '+JSON.stringify({browser:engine.name(),zooms,metres:1,live:true,cancel:true,commit:true,undo:true}));
    }
    // RE-15: mounted API and UI share the same atomic formation review.
    {
     const apiBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),ids=apiBase.project.world.entities.filter(e=>e.kind==='parcel').slice(0,8).map(e=>e.id);
     const choice=await page.evaluate(ids=>{const api=window.Mappo;for(const a of ids)for(const b of ids){if(a===b)continue;try{const q={operation:'formation',targetIds:[a,b],mode:'left'},r=api.edit.preview(q);api.edit.cancel(r.reviewId);return {q,effects:r.effects};}catch(e){if(e.diagnostic?.code!=='INVALID_INPUT')throw e;}}return null;},ids);
     assert(choice);await get('nw-formation-preview').click();assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/formation/);
     assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),apiBase);
     await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Royal formation applied');
     const after=await page.evaluate(()=>window.Mappo.world.getSnapshot()),min=e=>Math.min(...e.geometry.polygons.flatMap(p=>p.outer.map(v=>v.x)));
     const selected=after.project.world.entities.filter(e=>choice.q.targetIds.includes(e.id));assert(Math.abs(min(selected[0])-min(selected[1]))<1e-8);assert.equal(after.revision,apiBase.revision+1);
     await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),apiBase.project);
     await chooseEntity(parcel.id);
     console.log('ROYAL_COMPASS_FORMATION '+JSON.stringify({browser:engine.name(),api:true,ui:true,atomic:true,undo:true}));
    }
    // RE-14 mounted clipboard and exact API review/apply/undo.
    {
     await chooseEntity(parcel.id);const base=await page.evaluate(()=>window.Mappo.world.getSnapshot());
     await get('nw-copy-dx').fill('1');await get('nw-copy-dy').fill('2');await get('nw-copy').click();
     assert(await get('nw-paste').isEnabled());await get('nw-paste').click();assert(await get('nw-apply').isEnabled());
     assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
     await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Royal replication applied');
     const after=await page.evaluate(()=>window.Mappo.world.getSnapshot()),oldIds=new Set(base.project.world.entities.map(e=>e.id)),added=after.project.world.entities.filter(e=>!oldIds.has(e.id));
     assert.equal(added.length,1);assert.equal(added[0].kind,'parcel');assert.equal(after.revision,base.revision+1);
     // P5A made the clipboard reusable while its source witness is unchanged.
     assert(await get('nw-paste').isEnabled());assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
     const repeatHistory=await page.evaluate(()=>window.Mappo.edit.history());
     await get('nw-paste').click();assert(await get('nw-apply').isEnabled());
     const repeatIds=(await get('nw-effects').textContent()).match(/e:[a-f0-9]{32}:[1-9][0-9]*/g)||[],acceptedIds=new Set([...after.project.world.entities,...after.project.world.relations].map(e=>e.id));
     assert(repeatIds.length>0);assert(repeatIds.every(id=>!acceptedIds.has(id)),'repeat copy must reserve fresh IDs');
     assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),after);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),repeatHistory);
     await get('nw-cancel').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),after);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),repeatHistory);assert(await get('nw-paste').isEnabled());
     await get('nw-undo').click();const restored=await page.evaluate(()=>window.Mappo.world.getSnapshot());
     // Undo restores all original world records but cannot unallocate IDs.
     const beforeHigh=base.project.world.allocation.namespaces[0].highWater,afterHigh=after.project.world.allocation.namespaces[0].highWater;
     assert.equal(afterHigh-beforeHigh,after.project.world.entities.length-base.project.world.entities.length+after.project.world.relations.length-base.project.world.relations.length);
     assert(afterHigh>beforeHigh);
     assert.deepEqual(restored.project,{...base.project,world:{...base.project.world,allocation:after.project.world.allocation}});
     assert.deepEqual(restored.project.world.allocation,after.project.world.allocation);assert(await get('nw-paste').isEnabled());
     // A source edit invalidates reuse; undo restores the original witness.
     await page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'vertex-insert',edge:{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5},a.edit.vertexReference());a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},parcel.id);
     assert(await get('nw-paste').isDisabled());assert.match(await get('nw-clipboard-status').textContent(),/Copied source changed or missing/);
     await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),restored.project);assert(await get('nw-paste').isEnabled());
     await chooseEntity(parcel.id);
     console.log('ROYAL_REPLICATION '+JSON.stringify({browser:engine.name(),clipboard:true,copy:true,reusable:true,freshIds:true,repeatCancel:true,sourceChangeInvalidates:true,undoRestoresClipboard:true,undo:true,stale:true}));
    }
    // RS-B: export without city by default. Offline file storage is
    // browser-dependent; the deterministic storage tests cover slot semantics.
    await get('nw-report-download').evaluate(el=>{el.closest('details').open=true;});
    await get('nw-journal-preview').click();const meta=JSON.parse(await get('nw-report-preview').textContent());assert.equal(meta.format,'mappo-bug-report');assert(!Object.hasOwn(meta,'archive'));assert(meta.journal.entries.length<=64);
    const bugDownload=page.waitForEvent('download');await get('nw-report-download').click();const bug=JSON.parse((await readFile(await (await bugDownload).path())).toString());assert(!Object.hasOwn(bug,'archive'));
    await get('nw-journal-clear').click();assert.equal(await page.evaluate(()=>window.Mappo.edit.diagnosticJournal().entries.length),0);
    await get('nw-report-download').evaluate(el=>{el.closest('details').open=false;});
    console.log('ROYAL_INTELLIGENCE '+JSON.stringify({browser:engine.name(),metadata:true,download:true,clear:true}));
    // RS-C actual mounted post-commit render fault, one repair, one notice.
    const calamity=await page.evaluate(async id=>{
     const api=window.Mappo,base=api.world.getSnapshot(),history=api.edit.history(),notices=[];
     const off=api.events.on('worldChanged',e=>notices.push(e));
     const r=api.edit.preview({operation:'vertex-insert',edge:{targetId:id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5},api.edit.vertexReference());
     const ctx=document.getElementById('nw-map').getContext('2d'),original=ctx.fillRect;let calls=0,receipt,injected=0;
     ctx.fillRect=function(...args){if(++calls===1){injected++;throw Error('RS-C injected redraw fault');}return original.apply(this,args);};
     try{receipt=api.edit.apply(r.reviewId,r.effects.map(e=>e.id));}finally{ctx.fillRect=original;}
     await Promise.resolve();off();
     const accepted=api.world.getSnapshot(),fault=api.edit.lastFault(),afterHistory=api.edit.history();let stale=false;
     try{api.edit.apply(r.reviewId,r.effects.map(e=>e.id));}catch(e){stale=e.diagnostic?.code==='STALE_REVIEW';}
     return {base,history,accepted,afterHistory,receipt,fault,notices,calls,injected,stale,journal:api.edit.diagnosticJournal()};
    },parcel.id);
    assert.equal(calamity.accepted.revision,calamity.base.revision+1);assert.equal(calamity.afterHistory.undo,calamity.history.undo+1);
    assert.equal(calamity.injected,1,'mounted redraw fault must actually execute');assert(calamity.receipt.presentationFault,'accepted receipt must report the injected presentation fault');
    assert.equal(calamity.receipt.presentationFault.stage,'presentation');assert.equal(calamity.fault.committed,true);assert.equal(calamity.notices.length,1);assert(calamity.calls>=2&&calamity.stale);
    assert(calamity.journal.entries.some(e=>e.stage==='presentation'&&e.committed));
    // The fault trial starts after replication has allocated and undone
    // records; compare with its actual pre-commit world, including the
    // retained high-water mark, not the pre-replication snapshot.
    assert.deepEqual(calamity.base.project,{...original.project,world:{...original.project.world,allocation:calamity.base.project.world.allocation}});
    await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),calamity.base.project);
    // Real browser checkpoint storage, if supported by this file origin.
    const storageAvailable=await page.evaluate(()=>{try{localStorage.setItem('mappo-rs-c-probe','1');localStorage.removeItem('mappo-rs-c-probe');return true;}catch{return false;}});
    if(storageAvailable){
     await page.evaluate(()=>{localStorage.removeItem('mappo.native.recovery.v1');localStorage.removeItem('mappo.native.recovery.alternate.v2');});
     await get('nw-recovery-enable').evaluate(el=>{el.closest('details').open=true;});
     await get('nw-recovery-enable').check();
     await page.waitForFunction(()=>document.getElementById('nw-recovery-status').textContent.includes('checkpoint saved'));
     const savedSlot=await page.evaluate(()=>localStorage.getItem('mappo.native.recovery.v1'));assert(savedSlot);
     await page.evaluate(()=>localStorage.setItem('mappo.native.recovery.v1','corrupt'));
     const stable=await page.evaluate(()=>window.Mappo.world.getSnapshot());
     await get('nw-recovery-consent').check();await get('nw-recovery-restore').click();
     assert.match(await get('nw-recovery-status').textContent(),/refused/);assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),stable);
     await page.evaluate(v=>localStorage.setItem('mappo.native.recovery.v1',v),savedSlot);
     await get('nw-recovery-restore').click();assert.match(await get('nw-status').textContent(),/checkpoint restored/);
     assert.deepEqual(nwCanonicalWorldBytes((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project),nwCanonicalWorldBytes(stable.project));
     await get('nw-recovery-clear').click();await get('nw-recovery-enable').evaluate(el=>{el.closest('details').open=false;});
    }
    console.log('ROYAL_CALAMITY_MOUNTED '+JSON.stringify({browser:engine.name(),committed:true,repair:true,oneNotice:true,stale:true,storageAvailable,checkpoint:storageAvailable?'exercised':'unavailable'}));
    console.log('ROYAL_SCULPTOR_MOUNTED '+JSON.stringify({browser:engine.name(),edge:true,path:true,endpoints:true,selectionReset:true,history:true}));
    console.log('ROYAL_VERTEX_UI '+JSON.stringify({browser:engine.name(),insert:true,delete:true,live:true,cancel:true,history:true}));
   }
    console.log('ROYAL_INSTRUMENTS_INTEGRATION '+JSON.stringify({browser:engine.name(),outcomes,archive:true,history:true,camera:true,stale:true}));
    await get('nw-transform-guides').uncheck();
   }
   // RE-14 functional building copy and in-place mirror in a controlled
   // sparse native document; independent subsequent scenarios regenerate.
   {
    const sparse=JSON.parse(saved.toString('utf8')),w=sparse.project.world,b=w.entities.find(e=>e.kind==='building'&&e.geometry.transform.y>0);
    const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId);
    const removed=new Set(w.entities.filter(e=>e.kind==='building'&&e.id!==b.id||e.kind==='accessPath'&&e.id!==path.id).map(e=>e.id));
    w.entities=w.entities.filter(e=>!removed.has(e.id));w.relations=w.relations.filter(r=>!removed.has(r.sourceId)&&!removed.has(r.targetId));
    await get('nw-open').setInputFiles({name:'royal-replication.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(sparse))});
    await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
    await chooseEntity(b.id);const base=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    await get('nw-mirror-x').click();assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Royal replication applied');
    const mirrored=await page.evaluate(()=>window.Mappo.world.getSnapshot());assert.deepEqual(mirrored.project.world.allocation,base.project.world.allocation);assert.equal(mirrored.project.world.entities.length,base.project.world.entities.length);
    assert.equal(mirrored.project.world.entities.find(e=>e.id===b.id).geometry.transform.rotation,Math.PI);
    nwValidateRelationships(mirrored.project,nwCreateStructureMeter());
    await get('nw-undo').click();assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot().project),base.project);
    await chooseEntity(b.id);await get('nw-copy-dx').fill('20');await get('nw-copy-dy').fill('0');await get('nw-copy-mode').selectOption('copy');await get('nw-duplicate').click();
    assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Royal replication applied');
    const after=await page.evaluate(()=>window.Mappo.world.getSnapshot()),newBuilding=after.project.world.entities.find(e=>e.kind==='building'&&e.id!==b.id),newBinding=after.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===newBuilding.id);
    assert.notEqual(newBinding.targetId,path.id);assert.equal(newBuilding.geometry.transform.x,b.geometry.transform.x+20);
    assert.deepEqual(after.project.world.entities.find(e=>e.id===b.id),b);nwValidateRelationships(after.project,nwCreateStructureMeter());
    assert.equal(after.project.world.entities.length,base.project.world.entities.length+2);assert.equal(after.project.world.relations.length,base.project.world.relations.length+3);
    await get('nw-undo').click();const restored=await page.evaluate(()=>window.Mappo.world.getSnapshot());assert.deepEqual(restored.project,{...base.project,world:{...base.project.world,allocation:after.project.world.allocation}});
    console.log('ROYAL_REPLICATION_FUNCTIONAL '+JSON.stringify({browser:engine.name(),copy:true,mirror:true,access:true,source:true,undo:true}));
   }
   // Owner regression: 90 degrees on a building in a fresh default city.
  await page.evaluate(()=>window.Mappo.world.generate({preset:'medium',seed:42,name:'Fresh Building Rotation',replace:true}));
  const freshRotationBase=await page.evaluate(()=>window.Mappo.world.getSnapshot()),freshBuilding=freshRotationBase.project.world.entities.find(e=>e.kind==='building');
  await chooseEntity(freshBuilding.id);await get('nw-angle').fill('90');await get('nw-rotate').click();
  assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/same-provider/);
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),freshRotationBase);
  await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Rotation applied');
  const freshRotationAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.equal(freshRotationAfter.project.world.entities.find(e=>e.id===freshBuilding.id).geometry.transform.rotation,Math.PI/2);
  const freshBinding=freshRotationBase.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===freshBuilding.id),freshConnection=freshRotationBase.project.world.relations.find(r=>r.kind==='connection'&&r.sourceId===freshBinding.targetId);
  assert.equal(freshRotationAfter.project.world.relations.find(r=>r.id===freshConnection.id).targetId,freshConnection.targetId);
  for(let repeat=0;repeat<3;repeat++){
   await get('nw-angle').fill('90');await get('nw-rotate').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Rotation applied');
  }
  for(let undo=0;undo<4;undo++)await get('nw-undo').click();
  assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,freshRotationBase.project);
  for(const angle of ['37','143','-127']){
   await get('nw-angle').fill(angle);await get('nw-rotate').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert.equal(await get('nw-status').textContent(),'Rotation applied');
  }
  await page.screenshot({path:new URL(engine.name()+'-rotation-controls.png',dir).pathname});
  // Owner regression: move through numeric UI and API after road rotation.
  const roadTurn=await page.evaluate(()=>{
   const a=window.Mappo;a.world.generate({preset:'small',seed:42,name:'Road Rotation Then Move',replace:true});
   const road=a.world.getEntities('road')[0],w=a.world.getSnapshot().project.world,connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);
   const r=a.edit.preview({operation:'rotate',targetIds:[road.id],angleDegrees:1});a.edit.apply(r.reviewId,r.effects.map(e=>e.id));
   return {road,buildingId:binding.sourceId,pathId:binding.targetId,base:a.world.getSnapshot()};
  });
  assert.equal(roadTurn.base.project.world.entities.find(e=>e.id===roadTurn.pathId).geometry.points.length,3);
  await chooseEntity(roadTurn.buildingId);await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),roadTurn.base);
  await get('nw-map').focus();await page.keyboard.press('e');
  const roadTurnMoved=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.equal(roadTurnMoved.project.world.entities.find(e=>e.id===roadTurn.buildingId).geometry.transform.x,roadTurn.base.project.world.entities.find(e=>e.id===roadTurn.buildingId).geometry.transform.x+1);
  nwValidateRelationships(roadTurnMoved.project,nwCreateStructureMeter());
  const moveAfterTurn=await page.evaluate(({road,buildingId})=>{
   const a=window.Mappo,move=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));};
   move({operation:'translate',targetId:buildingId,dx:-1,dy:0});
   move({operation:'translate',targetId:road.id,dx:0,dy:0.5});
   move({operation:'translate',targetId:road.payload.endId,dx:0,dy:0.5});
   move({operation:'group-translate',targetIds:[buildingId,a.world.getEntities('parcel')[0].id],dx:0.5,dy:0});
   const after=a.world.getSnapshot();a.edit.undo();a.edit.redo();return {after,redone:a.world.getSnapshot()};
  },roadTurn);
  assert.deepEqual(moveAfterTurn.after.project,moveAfterTurn.redone.project);nwValidateRelationships(moveAfterTurn.after.project,nwCreateStructureMeter());
  await page.screenshot({path:new URL(engine.name()+'-move-after-rotation.png',dir).pathname});
  // Royal Freedom: mounted numeric translation and Apply across 250 m.
  await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Freedom',replace:true}));
  const freedom=await page.evaluate(()=>{
   const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r;};
   const building=a.world.getEntities('building')[0],w=a.world.getSnapshot().project.world,binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId),road=a.world.getEntity(connection.targetId);
   const start=a.world.getEntity(road.payload.startId).geometry.position,end=a.world.getEntity(road.payload.endId).geometry.position;
   const startId=commit({operation:'junction-create',x:start.x+250,y:start.y}).effects[0].id,endId=commit({operation:'junction-create',x:end.x+250,y:end.y}).effects[0].id;
   const remote=commit({operation:'road-create',startId,endId,width:road.payload.width}).effects[0].id;
   return {building,connectionId:connection.id,remote,before:a.world.getSnapshot()};
  });
  await chooseEntity(freedom.building.id);await get('nw-unified').check();await get('nw-dx').fill('250');await get('nw-dy').fill('0');await get('nw-preview').click();
  assert(await get('nw-apply').isEnabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),freedom.before);
  await get('nw-map').focus();await page.keyboard.press('e');
  const freedomAfter=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.equal(freedomAfter.project.world.entities.find(e=>e.id===freedom.building.id).geometry.transform.x,freedom.building.geometry.transform.x+250);
  assert.equal(freedomAfter.project.world.relations.find(r=>r.id===freedom.connectionId).targetId,freedom.remote);
  nwValidateRelationships(freedomAfter.project,nwCreateStructureMeter());
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,freedom.before.project);
  await get('nw-redo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,freedomAfter.project);
  console.log('ROYAL_FREEDOM '+JSON.stringify({browser:engine.name(),meters:250,accessRebind:true,undo:true,redo:true}));
  rotationQualification.push(await qualifyRotationApi(page,engine.name(),'grand'));
  // Royal Playground: mounted toggle, public parity, edits and archive.
  await get('nw-preset').selectOption('medium');await get('nw-playground').check();
  assert.equal(await get('nw-generate').textContent(),'Generate playground');
  await get('nw-generate').click();
  const playground=await page.evaluate(()=>{
   const a=window.Mappo,base=a.world.getSnapshot(),roads=a.world.getEntities('road');
   if(a.world.getEntities('building').length||a.world.getEntities('parcel').length||a.world.getEntities('accessPath').length||!roads.some(r=>r.geometry.interior.length)||!roads.some(r=>!r.geometry.interior.length))throw Error('invalid playground inventory');
   const ids=base.project.world.entities.filter(e=>e.kind==='road'||e.kind==='junction').map(e=>e.id),r=a.edit.preview({operation:'group-translate',targetIds:ids,dx:250,dy:0});
   a.edit.apply(r.reviewId,r.effects.map(e=>e.id));const moved=a.world.getSnapshot();
   a.edit.undo();const undone=a.world.getSnapshot();a.edit.redo();const redone=a.world.getSnapshot();
   const text=a.world.exportArchive();a.world.importArchive({text,replace:true});
   const restored=a.world.getSnapshot();return {base,moved,undone,redone,restored};
  });
  assert.deepEqual(playground.undone.project,playground.base.project);assert.deepEqual(playground.redone.project,playground.moved.project);assert.deepEqual(nwCanonicalWorldBytes(playground.restored.project),nwCanonicalWorldBytes(playground.moved.project));
  nwValidateRelationships(playground.restored.project,nwCreateStructureMeter());
  await page.screenshot({path:new URL(engine.name()+'-royal-playground.png',dir).pathname});
  await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'API Playground',mode:'roads-only',replace:true}));
  assert(await get('nw-playground').isChecked());
  await get('nw-playground').uncheck();assert.equal(await get('nw-generate').textContent(),'Generate');await get('nw-generate').click();
  assert((await page.evaluate(()=>window.Mappo.world.getEntities('building').length))>0);
  console.log('ROYAL_PLAYGROUND '+JSON.stringify({browser:engine.name(),toggle:true,roads:playground.base.project.world.entities.filter(e=>e.kind==='road').length,move250:true,archive:true,undoRedo:true,cityRestored:true}));
  // A2 mounted public API dispatch (not yet a pointer welding control).
  const weld=await page.evaluate(()=>{
   const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects.find(e=>e.action==='create')?.id;};
   const j=(x,y)=>commit({operation:'junction-create',x,y}),startId=j(200,200),targetId=j(220,200),sourceId=j(230,210),endId=j(250,210);
   commit({operation:'road-create',startId,endId:targetId,width:6});
   const roadId=commit({operation:'road-create',startId:sourceId,endId,width:6}),base=a.world.getSnapshot(),q={operation:'junction-weld',sourceId,targetId};
   const preview=a.edit.preview(q);a.edit.cancel(preview.reviewId);
   const canceled=a.world.getSnapshot(),r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));const after=a.world.getSnapshot();
   a.edit.undo();const undone=a.world.getSnapshot();a.edit.redo();const redone=a.world.getSnapshot();
   return {base,canceled,after,undone,redone,sourceId,targetId,roadId,effects:r.effects};
  });
  assert.deepEqual(weld.canceled,weld.base);assert.deepEqual(weld.undone.project,weld.base.project);assert.deepEqual(weld.redone.project,weld.after.project);
  assert(!weld.after.project.world.entities.some(e=>e.id===weld.sourceId));
  assert.equal(weld.after.project.world.entities.find(e=>e.id===weld.roadId).payload.startId,weld.targetId);
  assert.equal(weld.effects.filter(e=>e.action==='retire').length,1);nwValidateRelationships(weld.after.project,nwCreateStructureMeter());
  console.log('ROYAL_WELD_A2 '+JSON.stringify({browser:engine.name(),publicApi:true,cancel:true,undoRedo:true,retired:1}));
  // A3 actual pointer workflow, using qualified A2 fixture restored by Undo.
  {
  await get('nw-undo').click();await chooseKind('junction');await get('nw-fit').click();
  const wb=await page.evaluate(()=>window.Mappo.world.getSnapshot()),wc=(await readCameraArchive()).workspace.view.camera,wr=await get('nw-map').boundingBox();
  const weldPoint=id=>{const p=wb.project.world.entities.find(e=>e.id===id).geometry.position;return {x:wr.x+wr.width/2+(p.x-wc.x)*wc.zoom,y:wr.y+wr.height/2-(p.y-wc.y)*wc.zoom};};
  const sourcePoint=weldPoint(weld.sourceId),targetPoint=weldPoint(weld.targetId);
  assert.deepEqual(wb.project,weld.base.project);
  await page.mouse.click(sourcePoint.x,sourcePoint.y);assert.equal(await get('nw-selected-id').textContent(),weld.sourceId);
  await get('nw-junction-weld').click();assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'true');
  await page.keyboard.press('Escape');assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'false');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),wb);
  await get('nw-junction-weld').click();await page.mouse.click(sourcePoint.x,sourcePoint.y);
  assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'true');assert(await get('nw-apply').isDisabled());
  await page.mouse.click(targetPoint.x,targetPoint.y);assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'false');
  assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),wb);
  assert.match(await get('nw-effects').textContent(),/manual retire junction/);
  assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(weld.effects,{legacyPrefix:true}));
  await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),wb);
  await get('nw-junction-weld').click();await page.mouse.click(targetPoint.x,targetPoint.y);assert(await get('nw-apply').isEnabled());
  await page.keyboard.press('e');const wa=await page.evaluate(()=>window.Mappo.world.getSnapshot());
  assert.deepEqual(wa.project,weld.after.project);assert.equal(await get('nw-selected-id').textContent(),weld.targetId);
  await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,wb.project);
  await get('nw-redo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,wa.project);
  console.log('ROYAL_WELD_A3 '+JSON.stringify({browser:engine.name(),mapSource:true,mapDestination:true,selfRefused:true,escapePick:true,escapeReview:true,effectParity:true,keyboardApply:true,destinationSelected:true,undoRedo:true}));
  }
  // Renaissance R2: exercise the default shell, not the advanced workspace.
  {
   await get('nw-live-snap').uncheck();await get('nw-geometry-snap').selectOption('off');await get('nw-drag-axis').selectOption('free');
   await get('nw-all-controls').click();
   await get('nw-generation').locator('summary').click();await get('nw-preset').selectOption('small');await get('nw-seed').fill('42');await get('nw-generation').locator('summary').click();
   await get('nw-playground').check();await get('nw-generate').click();
   assert.equal(await get('nw-advanced').getAttribute('open'),null);
   const base=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   assert(!base.project.world.entities.some(e=>['parcel','building','accessPath'].includes(e.kind)));
   const road=base.project.world.entities.find(e=>e.kind==='road'&&e.geometry.interior.length===0);
   await chooseKind('road');
   const initial=await readCameraArchive(),camera=initial.workspace.view.camera;
   const rect=await get('nw-map').boundingBox(),all=base.project.world.entities;
   const a=all.find(e=>e.id===road.payload.startId).geometry.position,b=all.find(e=>e.id===road.payload.endId).geometry.position;
   const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
   await page.mouse.click(rect.x+rect.width/2+(mid.x-camera.x)*camera.zoom,rect.y+rect.height/2-(mid.y-camera.y)*camera.zoom);
   assert.equal(await get('nw-selected-id').textContent(),road.id);await get('nw-tool-select').click();
   assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
   let total=0,expectedTotal=0,afterFirst=null;
   for(let step=0;step<2;step++){
    // Compact toolbar/inspector layout can refit the camera on tool
    // activation or after applying. Sample the actual current frame.
    const dragFrame=await captureCameraFrame(),dragCamera=dragFrame.camera;
    const pixels=Math.max(4,Math.round(dragCamera.zoom)),delta=pixels/dragCamera.zoom;
    expectedTotal+=delta;
    const p=nwFramePoint(dragFrame,{x:mid.x+total,y:mid.y});
    await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+pixels,p.y,{steps:3});await page.keyboard.up('q');
    await page.waitForFunction(()=>document.getElementById('nw-review-strip').dataset.state==='live');
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),step?afterFirst:base);
    await page.mouse.up();assert(await get('nw-apply').isEnabled());
    assert.equal(await get('nw-review-strip').getAttribute('data-state'),'review');
    const held=await get('nw-effects').textContent();assert(held.includes(road.id));
    // Selection/tool navigation is now available during review; keep this
    // particular move pending for the repeated-translation assertion.
    const selectTool=get('nw-tool-select'),selectCommand=get('nw-inspector-select');
    assert(await selectTool.isEnabled());assert(await selectCommand.isEnabled());
    assert.equal(await selectCommand.getAttribute('aria-describedby'),'nw-inspector-reasons');
    assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
    assert.equal(await get('nw-review-strip').getAttribute('data-state'),'review');
    assert(await get('nw-apply').isEnabled());
    assert.equal(await get('nw-effects').textContent(),held);
    assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),step?afterFirst:base);
    await get('nw-map').focus();await page.keyboard.press('e');
    const accepted=await page.evaluate(()=>window.Mappo.world.getSnapshot());
    assert.equal(accepted.revision,base.revision+step+1);
    const current=accepted.project.world.entities.find(e=>e.id===road.payload.startId);
    total=current.geometry.position.x-a.x;assert(Math.abs(total-expectedTotal)<.01,`repeated road drag ${step}: actual ${total}, expected ${expectedTotal}, zoom ${dragCamera.zoom}`);
    if(!step)afterFirst=accepted;
   }
   await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,afterFirst.project);
   await get('nw-redo').click();
   const stable=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();
   await get('nw-map').focus();await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),stable);
   await get('nw-dx').fill('4');await get('nw-dx').focus();await page.keyboard.press('e');
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),stable);
   await get('nw-inspector-toggle').click();assert(!(await page.locator('aside').isVisible()));
   await get('nw-inspector-toggle').click();assert(await page.locator('aside').isVisible());
   const controlIds=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(controlIds).size,controlIds.length);
   for(const viewport of [{width:1280,height:720},{width:2560,height:720}]){
    await page.setViewportSize(viewport);await get('nw-fit').click();
    const box=await get('nw-apply').boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height);
    assert(await get('nw-map').evaluate(e=>e.getBoundingClientRect().height>250));
   }
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r2.png',dir).pathname});
   console.log('RENAISSANCE_R2 '+JSON.stringify({browser:engine.name(),compact:true,moveTool:true,repeatedDrag:true,immutablePreview:true,reviewGuard:true,cancel:true,fieldFocus:true,history:true,panels:true,uniqueIds:true,desktopAndUltrawide:true}));
  }
  // Renaissance R3: canonical numeric controls, tool-specific handles,
  // snap settings and pivots through the mounted compact editor.
  {
   assert(await get('nw-resize').isDisabled());assert.match(await get('nw-tool-availability').textContent(),/scaling unavailable/);
   await get('nw-tool-select').click();assert(await get('nw-angle').isVisible());
   await get('nw-tool-select').click();await get('nw-playground').uncheck();await get('nw-generate').click();
   const base=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   const parcel=base.project.world.entities.find(e=>e.kind==='parcel'),pivot={...parcel.geometry.polygons[0].outer[0]};delete pivot.z;
   await chooseKind('parcel');await chooseEntity(parcel.id);await get('nw-tool-select').click();
   assert(await get('nw-angle').isVisible());assert(await get('nw-dx').isVisible());
   await get('nw-tool-pivot').locator('summary').click();await get('nw-pivot-mode').selectOption('custom');
   await get('nw-pivot-x').fill(String(pivot.x));await get('nw-pivot-y').fill(String(pivot.y));await get('nw-tool-pivot').locator('summary').click();
   const expectedEffects=async request=>nwExpectedEffectText(await page.evaluate(q=>{const api=window.Mappo,r=api.edit.preview(q);api.edit.cancel(r.reviewId);return r.effects;},request));
   const rotationEffects=await expectedEffects({operation:'rotate',targetIds:[parcel.id],angleDegrees:30,pivot,allowClearance:false});
   await get('nw-angle').fill('30');await get('nw-rotate').click();assert.equal(await get('nw-effects').textContent(),rotationEffects);
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),base);
   // Same active tool must not cancel a pending edit; another eligible tool is available.
   await get('nw-tool-select').click();assert(await get('nw-apply').isEnabled());
   assert(await get('nw-tool-select').isEnabled());assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
   assert.equal(await get('nw-effects').textContent(),rotationEffects);
   await get('nw-map').focus(); // Do not supersede numeric rotation before applying.
   await page.keyboard.press('e');const rotated=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   const rotatedParcel=rotated.project.world.entities.find(e=>e.id===parcel.id),cos=Math.cos(Math.PI/6),sin=Math.sin(Math.PI/6);
   for(let i=0;i<parcel.geometry.polygons[0].outer.length;i++){
    const p=parcel.geometry.polygons[0].outer[i],q=rotatedParcel.geometry.polygons[0].outer[i];
    assert(Math.abs(q.x-(pivot.x+cos*(p.x-pivot.x)-sin*(p.y-pivot.y)))<1e-8);
    assert(Math.abs(q.y-(pivot.y+sin*(p.x-pivot.x)+cos*(p.y-pivot.y)))<1e-8);
   }
   await get('nw-tool-select').click();assert(await get('nw-scale-factor').isVisible());assert(await get('nw-angle').isVisible());
   const scaleEffects=await expectedEffects({operation:'scale',mode:'resize',targetIds:[parcel.id],factor:.5,pivot});
   await get('nw-scale-factor').fill('0.5');await get('nw-resize').click();assert.equal(await get('nw-effects').textContent(),scaleEffects);
   await get('nw-scale-factor').focus();await page.keyboard.press('e');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),rotated);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),rotated);
   await get('nw-scale-factor').fill('0.5');await get('nw-resize').click();await get('nw-map').focus();await page.keyboard.press('e');
   const scaled=await page.evaluate(()=>window.Mappo.world.getSnapshot()),scaledParcel=scaled.project.world.entities.find(e=>e.id===parcel.id);
   for(let i=0;i<rotatedParcel.geometry.polygons[0].outer.length;i++){
    const p=rotatedParcel.geometry.polygons[0].outer[i],q=scaledParcel.geometry.polygons[0].outer[i];
    assert(Math.abs(q.x-(pivot.x+.5*(p.x-pivot.x)))<1e-8);assert(Math.abs(q.y-(pivot.y+.5*(p.y-pivot.y)))<1e-8);
   }
   await get('nw-undo').click();assert.deepEqual((await page.evaluate(()=>window.Mappo.world.getSnapshot())).project,rotated.project);
   await get('nw-redo').click();const afterHistory=await page.evaluate(()=>window.Mappo.world.getSnapshot());
   assert.deepEqual(afterHistory.project,scaled.project);assert.equal(afterHistory.revision,scaled.revision+2);
   // A snapped rotation drag submits the same request/effects as the numeric API.
   await get('nw-tool-select').click();await get('nw-tool-snapping').locator('summary').click();
   await get('nw-angle-snap').selectOption('increment');await get('nw-angle-step').fill('15');await get('nw-angle-tolerance').fill('5');
   await get('nw-tool-snapping').locator('summary').click();
   const snappedEffects=await expectedEffects({operation:'rotate',targetIds:[parcel.id],angleDegrees:45,pivot,allowClearance:false});
   // Compact R8a owns guides in Workspace > Preferences, not the
   // transform toolbar. Navigate the actual UI and return before sampling.
   const setCompactGuides=async checked=>{
    const before=await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),section=await get('nw-workspace-section').inputValue();
    assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
    await get('nw-tool-workspace').click();assert(await get('nw-workspace-panel').isVisible());
    await get('nw-workspace-section').selectOption('preferences');assert(await get('nw-transform-guides').isVisible());assert(await get('nw-transform-guides').isEnabled());
    await get('nw-transform-guides').setChecked(checked);assert.equal(await get('nw-transform-guides').isChecked(),checked);
    await get('nw-workspace-section').selectOption(section);await get('nw-tool-select').click();
    assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');assert.equal(await get('nw-selected-id').textContent(),parcel.id);
    assert.equal(await get('nw-pivot-mode').inputValue(),'custom');assert.equal(Number(await get('nw-pivot-x').inputValue()),pivot.x);assert.equal(Number(await get('nw-pivot-y').inputValue()),pivot.y);
    assert.deepEqual(await page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()})),before);
   };
   const priorGuides=await get('nw-transform-guides').isChecked();await setCompactGuides(true);
   const {camera,rect}=await captureCameraFrame();
   const layout=nwAreaHandleLayout(nwRenderPlan(scaled.project),[parcel.id],camera,rect.width,rect.height,pivot),center=layout.handles[0],handle=layout.handles.find(h=>h.kind==='rotate');
   assert(handle,'selected parcel needs a rotation handle');
   const theta=43*Math.PI/180,v={x:handle.x-center.x,y:handle.y-center.y},from={x:rect.x+handle.x,y:rect.y+handle.y},to={x:rect.x+center.x+Math.cos(theta)*v.x+Math.sin(theta)*v.y,y:rect.y+center.y-Math.sin(theta)*v.x+Math.cos(theta)*v.y};
   for(const point of [from,to])assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='nw-map',point),'rotation pointer must reach unobscured canvas');
   await page.mouse.move(from.x,from.y);await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('Rotate · drag around pivot'));
   await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});
   await page.waitForFunction(()=>document.getElementById('nw-review-strip').dataset.state==='live');
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),afterHistory);await page.mouse.up();
   assert.equal(Number(await get('nw-angle').inputValue()),45);assert.equal(await get('nw-effects').textContent(),snappedEffects);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),afterHistory);
   await setCompactGuides(priorGuides);
   // Movement snapping is visible in the workbench and does not quantize numeric nudges.
   await get('nw-tool-select').click();await get('nw-tool-snapping').locator('summary').click();
   await get('nw-live-snap').check();await get('nw-grid-step').fill('1');await get('nw-geometry-snap').selectOption('off');
   await get('nw-tool-snapping').locator('summary').click();await get('nw-drag-axis').selectOption('x');await get('nw-nudge-step').fill('0.25');
   await get('nw-map').focus();await page.keyboard.press('d');assert.equal(Number(await get('nw-dx').inputValue()),.25);await page.keyboard.press('Escape');
   const moveCamera=(await readCameraArchive()).workspace.view.camera,moveRect=await get('nw-map').boundingBox(),points=scaledParcel.geometry.polygons[0].outer;
   const mid={x:points.reduce((n,p)=>n+p.x,0)/points.length,y:points.reduce((n,p)=>n+p.y,0)/points.length};
   const at={x:moveRect.x+moveRect.width/2+(mid.x-moveCamera.x)*moveCamera.zoom,y:moveRect.y+moveRect.height/2-(mid.y-moveCamera.y)*moveCamera.zoom};
   await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(at.x,at.y);await page.mouse.down();await page.mouse.move(at.x+1.2*moveCamera.zoom,at.y,{steps:4});await page.mouse.up();await page.keyboard.up('q');
   assert.equal(Number(await get('nw-dx').inputValue()),1);assert.equal(Number(await get('nw-dy').inputValue()),0);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),afterHistory);
   // Canonical controls return to their old homes without value/listener duplication.
   await get('nw-all-controls').click();assert(await get('nw-angle').evaluate(e=>!!e.closest('#nw-advanced-content')));
   await get('nw-all-controls').click();await get('nw-tool-select').click();assert(await get('nw-angle').isVisible());
   assert.equal(await get('nw-pivot-mode').inputValue(),'custom');
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
   await get('nw-angle').fill('');await get('nw-rotate').click();assert(await get('nw-apply').isDisabled());
   assert.deepEqual(await page.evaluate(()=>window.Mappo.world.getSnapshot()),afterHistory);
   await get('nw-angle').fill('30');await get('nw-map').focus();await page.keyboard.press('Escape');
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r3.png',dir).pathname});
   console.log('RENAISSANCE_R3 '+JSON.stringify({browser:engine.name(),numericRotation:true,numericScale:true,customPivot:true,apiEffectParity:true,handleSnap:true,moveSnap:true,exactKeyboardStep:true,toolReviewGuard:true,fieldFocus:true,history:true,restoredControls:true,unsupportedRoadScale:true,invalidPreserved:true}));
  }
  // Renaissance R4: selection properties and shared inspector/menu/tool commands.
  {
   const snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const initial=await snapshot(),parcel=initial.project.world.entities.find(e=>e.kind==='parcel');
   await chooseKind('parcel');await chooseEntity(parcel.id);
   assert.match(await get('nw-selection-properties').textContent(),/parcel.*Footprint/);
   const screenPoint=async id=>{
    const {camera,rect}=await captureCameraFrame(),world=(await snapshot()).project.world,e=world.entities.find(e=>e.id===id);
    let p;
    if(e.geometry.position)p=e.geometry.position;
    else if(e.kind==='road'){
     const a=world.entities.find(j=>j.id===e.payload.startId).geometry.position,b=e.geometry.interior[0]||world.entities.find(j=>j.id===e.payload.endId).geometry.position;p={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    }else{const points=e.geometry.polygons[0].outer;p={x:points.reduce((n,q)=>n+q.x,0)/points.length,y:points.reduce((n,q)=>n+q.y,0)/points.length};}
    return {x:rect.x+rect.width/2+(p.x-camera.x)*camera.zoom,y:rect.y+rect.height/2-(p.y-camera.y)*camera.zoom};
   };
   const openAt=async id=>{const p=await screenPoint(id),hit=await page.evaluate(p=>{const e=document.elementFromPoint(p.x,p.y);return {id:e?.id,tag:e?.tagName};},p);assert.equal(hit.id,'nw-map','Object context pointer is obscured: '+JSON.stringify({id,point:p,hit}));await page.mouse.click(p.x,p.y,{button:'right'});assert(await get('nw-context-menu').isVisible());};
   await openAt(parcel.id);await get('nw-context-copy').click();assert.match(await get('nw-clipboard-status').textContent(),/1 copied/);
   await get('nw-inspector-copy').click();assert.deepEqual(await snapshot(),initial);
   await openAt(parcel.id);await get('nw-context-select').click();assert.equal(await get('nw-tool-select').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await snapshot(),initial);
   // Arrow navigation follows visual order, clamps to viewport and returns focus.
   await openAt(parcel.id);await page.keyboard.press('End');assert.equal(await page.evaluate(()=>document.activeElement.id),'nw-context-fit');
   const bounds=await get('nw-context-menu').boundingBox(),viewport=page.viewportSize();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=viewport.width&&bounds.y+bounds.height<=viewport.height,JSON.stringify({browser:engine.name(),bounds,viewport}));
   const focusedVisibility=await get('nw-context-menu').evaluate(menu=>{
    const item=document.activeElement,r=item.getBoundingClientRect(),m=menu.getBoundingClientRect(),top=m.top+menu.clientTop,bottom=top+menu.clientHeight;
    return {id:item.id,top:r.top,bottom:r.bottom,scrollportTop:top,scrollportBottom:bottom,scrollTop:menu.scrollTop};
   });
   assert.equal(focusedVisibility.id,'nw-context-fit');assert(focusedVisibility.top>=focusedVisibility.scrollportTop&&focusedVisibility.bottom<=focusedVisibility.scrollportBottom,JSON.stringify(focusedVisibility));
   await page.keyboard.press('Escape');assert(!(await get('nw-context-menu').isVisible()));assert.equal(await page.evaluate(()=>document.activeElement.id),'nw-map');
   // Deletion is a real API review; opening it never changes accepted state.
   await openAt(parcel.id);await get('nw-context-retire').click();assert(await get('nw-apply').isEnabled());
   assert.match(await get('nw-effects').textContent(),/retire parcel/);assert.deepEqual(await snapshot(),initial);
   assert(await get('nw-inspector-copy').isDisabled());const retirementEffects=await get('nw-effects').textContent();
   await openAt(parcel.id);assert(await get('nw-context-copy').isDisabled());assert(await get('nw-context-focus').isEnabled());
   assert.equal(await get('nw-selected-id').textContent(),parcel.id);assert.equal(await get('nw-selection-count').textContent(),'1 selected');assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),retirementEffects);assert.deepEqual(await snapshot(),initial);
   await get('nw-context-focus').click();assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),retirementEffects);assert.deepEqual(await snapshot(),initial);assert.equal(await get('nw-selected-id').textContent(),parcel.id);
   // Focus changes the camera, while floating review/inspector controls
   // may cover the projected source. During Review the menu stays bound
   // to its existing selection at any unobscured canvas location.
   const preferred=await screenPoint(parcel.id),mapRect=await get('nw-map').boundingBox();
   const contextPointer=await page.evaluate(({preferred,r})=>{
    const top=p=>{const e=document.elementFromPoint(p.x,p.y);return {id:e?.id||null,tag:e?.tagName||null};};
    const candidates=[preferred,...[.15,.3,.5,.7].flatMap(y=>[.15,.3,.5,.7].map(x=>({x:r.x+r.width*x,y:r.y+r.height*y})))];
    return {preferred,preferredHit:top(preferred),point:candidates.find(p=>top(p).id==='nw-map')||null};
   },{preferred,r:mapRect});
   assert(contextPointer.point,'Review context needs an unobscured canvas point: '+JSON.stringify(contextPointer));console.log('R4_REVIEW_CONTEXT_POINTER '+JSON.stringify({browser:engine.name(),...contextPointer}));
   await page.mouse.click(contextPointer.point.x,contextPointer.point.y,{button:'right'});assert(await get('nw-context-menu').isVisible());assert(await get('nw-context-copy').isDisabled());assert(await get('nw-context-focus').isEnabled());
   assert.equal(await get('nw-selected-id').textContent(),parcel.id);assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),retirementEffects);assert.deepEqual(await snapshot(),initial);
   await page.keyboard.press('Escape');assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),retirementEffects);await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),initial);assert(await get('nw-apply').isDisabled());
   await get('nw-fit').click();assert.deepEqual(await snapshot(),initial);
   // Use an explicit policy fixture to prove inherited native eligibility is shared.
   const setLock=async enabled=>page.evaluate(({id,enabled})=>{const a=window.Mappo,r=a.edit.preview({operation:'policy',targetId:id,kind:'lock',aspect:'pose',enabled});return a.edit.apply(r.reviewId,r.effects.map(e=>e.id));},{id:parcel.id,enabled});
   await openAt(parcel.id);await setLock(true);assert(!(await get('nw-context-menu').isVisible()));
   const locked=await snapshot();assert(await get('nw-tool-select').isEnabled());assert(await get('nw-inspector-select').isEnabled());
   await openAt(parcel.id);assert(await get('nw-context-select').isEnabled());
   assert.equal(await get('nw-context-select').getAttribute('title'),await get('nw-inspector-select').getAttribute('title'));
   assert.equal(await get('nw-context-select').getAttribute('title'),await get('nw-tool-select').getAttribute('title'));
   assert(await get('nw-context-select').isEnabled());
   assert.deepEqual(await snapshot(),locked);await page.keyboard.press('Escape');await setLock(false);
   const editable=await snapshot(),road=editable.project.world.entities.find(e=>e.kind==='road');
   await chooseKind('road');await chooseEntity(road.id);assert.match(await get('nw-selection-properties').textContent(),/Width/);
   await openAt(road.id);assert(!(await get('nw-context-copy').isVisible()));assert(await get('nw-resize').isDisabled());
   await page.keyboard.press('Escape');
   // Right click inside a group keeps the group and the same command target set.
   const parcels=editable.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2);
   await chooseKind('parcel');await chooseEntity(parcels[0].id);const p=await screenPoint(parcels[1].id);
   await get('nw-map').focus();await page.keyboard.down('Shift');await page.mouse.click(p.x,p.y);await page.keyboard.up('Shift');assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await openAt(parcels[0].id);assert.equal(await get('nw-selection-count').textContent(),'2 selected');assert.match(await get('nw-selection-properties').textContent(),/2 objects/);
   assert(await get('nw-context-retire').isEnabled());
    await get('nw-context-retire').click();
    assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-selection-count').textContent(),'2 selected');
    assert.deepEqual(await snapshot(),editable);
    const deletionEffects=await get('nw-effects').textContent();
    for(const parcel of parcels)assert(deletionEffects.includes('manual retire parcel '+parcel.id));
    await get('nw-map').focus();await page.keyboard.press('Escape');assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),editable);
   // Background menu clears idle selection and cannot offer object commands.
   await get('nw-fit').click();const rect=await get('nw-map').boundingBox();await page.mouse.click(rect.x+4,rect.y+4,{button:'right'});
   assert.equal(await get('nw-selection-count').textContent(),'0 selected');assert(!(await get('nw-context-copy').isVisible()));assert(!(await get('nw-context-retire').isVisible()));assert(await get('nw-context-fit').isEnabled());
   await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),editable);
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
   await chooseKind('road');await chooseEntity(road.id);await page.screenshot({path:new URL(engine.name()+'-renaissance-r4.png',dir).pathname});
   console.log('RENAISSANCE_R4 '+JSON.stringify({browser:engine.name(),contextualFacts:true,sharedCommands:true,copyNonmutating:true,keyboardMenu:true,menuBounds:true,reviewedDeletion:true,pendingGuard:true,permissionParity:true,worldChangeDismissal:true,roadAvailability:true,groupPreserved:true,backgroundContext:true,uniqueIds:true}));
  }
  // Renaissance R5: canonical road creation, width and point tools in the compact workbench.
  {
   const snapshot=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const probe=async q=>page.evaluate(q=>{const a=window.Mappo,r=q.operation.startsWith('path-point-')?a.edit.preview(q,a.edit.vertexReference()):a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   const effects=r=>nwExpectedEffectText(r.effects,{legacyPrefix:true});
   const reviewMatches=async(base,r)=>{assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects(r));assert.deepEqual(await snapshot(),base);};
   const applyKey=async()=>{await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isDisabled());};
   await get('nw-playground').check();await get('nw-generate').click();
   assert.equal(await get('nw-advanced').getAttribute('open'),null);assert(await get('nw-tool-road-shape').isDisabled());
   await get('nw-tool-road-create').click();assert(await get('nw-road-create-panel').isVisible());
   const junction=async(x,y)=>{
    const before=await snapshot(),expected=await probe({operation:'junction-create',x,y});
    await get('nw-junction-x').fill(String(x));await get('nw-junction-y').fill(String(y));await get('nw-junction-create').click();
    await reviewMatches(before,expected);assert(await get('nw-junction-create').isDisabled());await applyKey();
    const id=expected.effects.find(e=>e.action==='create'&&e.kind==='junction').id;
    assert.deepEqual((await snapshot()).project.world.entities.find(e=>e.id===id).geometry.position,{x,y,z:0});return id;
   };
   const startId=await junction(200,200),endId=await junction(240,200);
   const beforeRoad=await snapshot(),creation=await probe({operation:'road-create',startId,endId,width:6});
   await get('nw-road-start').selectOption(startId);await get('nw-road-end').selectOption(endId);await get('nw-road-width').fill('6');await get('nw-road-create').click();
   await reviewMatches(beforeRoad,creation);await applyKey();
   const targetId=creation.effects.find(e=>e.action==='create'&&e.kind==='road').id;
   await chooseKind('road');await chooseEntity(targetId);await get('nw-inspector-road-shape').click();
   assert.equal(await get('nw-tool-road-shape').getAttribute('aria-pressed'),'true');assert(await get('nw-road-shape-panel').isVisible());assert(!(await get('nw-road-create-panel').isVisible()));
   const beforeWidth=await snapshot(),width=await probe({operation:'road-width',targetId,width:7});
   await get('nw-road-edit-width').fill('7');await get('nw-road-width-preview').click();await reviewMatches(beforeWidth,width);
   assert(await get('nw-tool-road-create').isEnabled());assert(await get('nw-vertex-mode').isDisabled());assert(await get('nw-road-edit-width').isDisabled());
   const widthHistory=await page.evaluate(()=>window.Mappo.edit.history());
   await get('nw-tool-road-create').click();assert(await get('nw-road-create-panel').isVisible());assert(await get('nw-apply').isDisabled());assert.deepEqual(await snapshot(),beforeWidth);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),widthHistory);
   await get('nw-tool-road-shape').click();await get('nw-road-edit-width').fill('7');await get('nw-road-width-preview').click();await reviewMatches(beforeWidth,width);
   await get('nw-cancel').click();assert.deepEqual(await snapshot(),beforeWidth);
   await get('nw-road-edit-width').fill('7');await get('nw-road-width-preview').click();await applyKey();
   const straight=await snapshot(),find=s=>s.project.world.entities.find(e=>e.id===targetId);
   assert.equal(find(straight).payload.width,7);assert.deepEqual(find(straight).geometry,find(beforeWidth).geometry);
   await get('nw-fit').click();await get('nw-tool-snapping').locator('summary').click();
   await get('nw-live-snap').uncheck();await get('nw-geometry-snap').selectOption('off');await get('nw-tool-snapping').locator('summary').click();
   // Same exact-midpoint calibration as Curvature A2, through a real
   // archive roundtrip. Keep the strict220,200 geometry expectations.
   const calibration=await captureCameraFrame(),cr=calibration.rect,px=Math.round(cr.x+cr.width/2),py=Math.round(cr.y+cr.height/2),zoom=8,centered=await readCameraArchive();
   centered.workspace.view={camera:{x:220-(px-cr.x-cr.width/2)/zoom,y:200+(py-cr.y-cr.height/2)/zoom,zoom},fitOnLoad:false};
   await get('nw-open').setInputFiles({name:'compact-exact-midpoint.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(centered))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   await chooseKind('road');await chooseEntity(targetId);await get('nw-inspector-road-shape').click();
   const insertionBase=await snapshot();assert.deepEqual(nwCanonicalWorldBytes(insertionBase.project),nwCanonicalWorldBytes(straight.project));
   await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-fraction').fill('0.5');
   const {camera,rect}=await captureCameraFrame();
   const at={x:rect.x+rect.width/2+(220-camera.x)*camera.zoom,y:rect.y+rect.height/2-(200-camera.y)*camera.zoom};assert(Number.isInteger(at.x)&&Number.isInteger(at.y),'Final compact projection must use integer CSS pixels: '+JSON.stringify({at,calibrated:{x:px,y:py},camera,rect}));assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='nw-map',at));
   const insertedReview=await probe({operation:'path-point-insert',targetId,segmentIndex:0,fraction:.5});
   await page.mouse.click(at.x,at.y);await reviewMatches(insertionBase,insertedReview);await applyKey();
   const inserted=await snapshot();assert.deepEqual(find(inserted).geometry.interior,[{x:220,y:200,z:0}]);
   await get('nw-vertex-mode').selectOption('points');
   assert.deepEqual(await get('nw-vertex-index').locator('option').evaluateAll(a=>a.map(o=>o.value)),['','p:0:0:1']);
   // Inspect the native option itself; label-following state queries can target the select.
   assert.equal(await get('nw-tool-road-shape').getAttribute('aria-pressed'),'true');
   assert(await get('nw-road-shape-panel').isVisible());
   assert(await get('nw-vertex-mode').isEnabled());
   assert(await get('nw-vertex-mode').locator('option[value="edges"]').evaluate(option=>option.disabled&&option.matches(':disabled')));
   assert.deepEqual(await snapshot(),inserted);
   await page.mouse.move(at.x,at.y);await page.mouse.down();await page.mouse.move(at.x,at.y+12,{steps:3});
   await page.waitForFunction(()=>document.getElementById('nw-review-strip').dataset.state==='live');
   assert.deepEqual(await snapshot(),inserted);await page.mouse.up();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snapshot(),inserted);
   // API vertex probes synchronize selection and clear indexed targets.
   const movedReview=await probe({operation:'path-point-move',targetId,pointIndices:[1],dx:0,dy:-2});
   await get('nw-vertex-index').selectOption('p:0:0:1');await get('nw-vertex-dx').fill('0');await get('nw-vertex-dy').fill('-2');
   await get('nw-vertex-move').click();await reviewMatches(inserted,movedReview);await applyKey();
   const moved=await snapshot();assert.deepEqual(find(moved).geometry.interior,[{x:220,y:198,z:0}]);
   assert.deepEqual(moved.project.world.entities.filter(e=>e.id!==targetId),inserted.project.world.entities.filter(e=>e.id!==targetId));
   await get('nw-undo').click();assert.deepEqual((await snapshot()).project,inserted.project);
   await get('nw-redo').click();assert.deepEqual((await snapshot()).project,moved.project);
   const beforeDelete=await snapshot(),deletedReview=await probe({operation:'path-point-delete',targetId,pointIndices:[1]});
   await get('nw-vertex-mode').selectOption('points');await get('nw-vertex-index').selectOption('p:0:0:1');
   await get('nw-vertex-delete').click();await reviewMatches(beforeDelete,deletedReview);await applyKey();assert.deepEqual(find(await snapshot()).geometry.interior,[]);
   await get('nw-vertex-mode').selectOption('off');await get('nw-road-numeric').locator('summary').click();await get('nw-road-interior').fill('220, 215');
   const beforeReshape=await snapshot(),reshape=await probe({operation:'road-reshape',targetId,interior:[{x:220,y:215}]});
   await get('nw-road-reshape').click();await reviewMatches(beforeReshape,reshape);await applyKey();
   assert.deepEqual(find(await snapshot()).geometry.interior,[{x:220,y:215,z:0}]);
   const stable=await snapshot();await get('nw-all-controls').click();assert(await get('nw-road-interior').evaluate(e=>!!e.closest('#nw-advanced-content')));
   assert(await get('nw-vertex-mode').evaluate(e=>!!e.closest('#nw-advanced-content')));
   await get('nw-all-controls').click();assert(await get('nw-road-shape-panel').isVisible());assert(await get('nw-road-interior').evaluate(e=>!!e.closest('#nw-road-shape-panel')));
   assert.deepEqual(await snapshot(),stable);nwValidateRelationships(stable.project,nwCreateStructureMeter());
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r5.png',dir).pathname});
   console.log('RENAISSANCE_R5 '+JSON.stringify({browser:engine.name(),compactCreation:true,sharedShapeTool:true,apiEffectParity:true,width:true,reviewGuard:true,segmentInsertion:true,fixedEndpoints:true,livePointDrag:true,cancel:true,numericPointMove:true,pointDelete:true,exactReshape:true,history:true,restoredControls:true,uniqueIds:true}));
  }
  // R6 compact topology tools, with the same served-road and bounded weld contracts.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),effects=r=>nwExpectedEffectText(r.effects,{legacyPrefix:true});
   const probe=q=>page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   const reviewed=async(base,r)=>{assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects(r));assert.deepEqual(await snap(),base);};
   const apply=async()=>{await get('nw-map').focus();await page.keyboard.press('e');assert(await get('nw-apply').isDisabled());};
   const served=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'small',seed:42,name:'R6 split and merge',replace:true});return a.world.getSnapshot().project.world.relations.find(r=>r.kind==='connection').targetId;});
   assert(await get('nw-tool-road-topology').isDisabled());
   await chooseKind('road');await chooseEntity(served);await get('nw-inspector-road-topology').click();
   assert(await get('nw-road-topology-panel').isVisible());assert(await get('nw-road-split').isVisible());assert(!(await get('nw-road-merge').isVisible()));
   const splitBase=await snap(),split=await probe({operation:'road-split',targetId:served,distance:24});
   await get('nw-road-split-distance').fill('24');await get('nw-road-split').click();await reviewed(splitBase,split);
   assert(await get('nw-tool-road-create').isEnabled());assert(await get('nw-road-split-distance').isDisabled());
   const splitHistory=await page.evaluate(()=>window.Mappo.edit.history());
   await get('nw-tool-road-create').click();assert(await get('nw-road-create-panel').isVisible());assert(await get('nw-apply').isDisabled());assert.deepEqual(await snap(),splitBase);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),splitHistory);
   await get('nw-tool-road-topology').click();await get('nw-road-split-distance').fill('24');await get('nw-road-split').click();await reviewed(splitBase,split);
   await get('nw-cancel').click();assert.deepEqual(await snap(),splitBase);
   await get('nw-road-split').click();await reviewed(splitBase,split);await apply();
   const junctionId=split.effects.find(e=>e.kind==='junction'&&e.action==='create').id,splitAfter=await snap();
   assert.deepEqual(splitAfter.project.world.entities.filter(e=>e.kind==='building'),splitBase.project.world.entities.filter(e=>e.kind==='building'));
   await chooseKind('junction');await chooseEntity(junctionId);await get('nw-tool-road-topology').click();
   assert(await get('nw-road-merge').isVisible());assert(await get('nw-junction-weld').isVisible());assert(!(await get('nw-road-split').isVisible()));
   const merge=await probe({operation:'road-merge',targetId:junctionId});await get('nw-road-merge').click();await reviewed(splitAfter,merge);
   assert.equal(merge.effects.filter(e=>e.action==='retire').length,2);await apply();
   const merged=await snap();assert(!merged.project.world.entities.some(e=>e.id===junctionId));
   nwValidateRelationships(merged.project,nwCreateStructureMeter());
   await get('nw-undo').click();assert.deepEqual((await snap()).project,splitAfter.project);
   await get('nw-redo').click();assert.deepEqual((await snap()).project,merged.project);
   // A served crossing retains the strict ordinary-creation boundary.
   const cross=await page.evaluate(()=>{const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
    a.world.generate({preset:'small',seed:42,name:'R6 crossing',replace:true});
    const targetId=a.world.getSnapshot().project.world.relations.find(r=>r.kind==='connection').targetId;
    return {targetId,startId:commit({operation:'junction-create',x:24,y:-24}),endId:commit({operation:'junction-create',x:24,y:24})};});
   const crossBase=await snap(),crossRequest={operation:'road-create-crossroads',...cross,width:2},crossReview=await probe(crossRequest);
   await chooseKind('road');await chooseEntity(cross.targetId);await get('nw-tool-road-topology').click();
   assert(await get('nw-road-start').evaluate(e=>!!e.closest('#nw-topology-crossing-fields')));
   await get('nw-road-start').selectOption(cross.startId);await get('nw-road-end').selectOption(cross.endId);await get('nw-road-width').fill('2');
   await get('nw-tool-road-create').click();assert(await get('nw-road-start').evaluate(e=>!!e.closest('#nw-road-create-panel')));
   await get('nw-road-create').click();assert(await get('nw-apply').isDisabled());assert.deepEqual(await snap(),crossBase);
   await get('nw-tool-road-topology').click();assert.equal(await get('nw-road-start').inputValue(),cross.startId);assert.equal(await get('nw-road-end').inputValue(),cross.endId);
   await get('nw-road-crossroads').click();await reviewed(crossBase,crossReview);await apply();
   const crossed=await snap(),crossId=crossReview.effects.find(e=>e.kind==='junction'&&e.action==='create').id;
   assert.equal(crossed.project.world.entities.filter(e=>e.kind==='road'&&[e.payload.startId,e.payload.endId].includes(crossId)).length,4);
   assert.deepEqual(crossed.project.world.entities.filter(e=>!['road','junction'].includes(e.kind)),crossBase.project.world.entities.filter(e=>!['road','junction'].includes(e.kind)));
   await chooseKind('junction');await chooseEntity(crossId);await get('nw-tool-road-topology').click();await get('nw-road-merge').click();
   assert(await get('nw-apply').isDisabled());assert.match(await get('nw-status').textContent(),/exactly two incident roads/);assert.deepEqual(await snap(),crossed);
   // Restore the already-proven unserved weld geometry in a fresh disposable world.
   const w=await page.evaluate(()=>{const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects.find(e=>e.action==='create').id;};
    a.world.generate({preset:'small',seed:42,name:'R6 weld',mode:'roads-only',replace:true});
    const j=(x,y)=>commit({operation:'junction-create',x,y}),startId=j(200,200),targetId=j(220,200),sourceId=j(230,210),endId=j(250,210);
    commit({operation:'road-create',startId,endId:targetId,width:6});const roadId=commit({operation:'road-create',startId:sourceId,endId,width:6});return {sourceId,targetId,roadId};});
   const weldBase=await snap(),weldReview=await probe({operation:'junction-weld',sourceId:w.sourceId,targetId:w.targetId});
   await chooseKind('junction');await chooseEntity(w.sourceId);await get('nw-tool-road-topology').click();await get('nw-fit').click();
   const cam=(await readCameraArchive()).workspace.view.camera,rect=await get('nw-map').boundingBox();
   const point=id=>{const p=weldBase.project.world.entities.find(e=>e.id===id).geometry.position;return {x:rect.x+rect.width/2+(p.x-cam.x)*cam.zoom,y:rect.y+rect.height/2-(p.y-cam.y)*cam.zoom};};
   const src=point(w.sourceId),dst=point(w.targetId);
   await get('nw-junction-weld').click();assert.match(await get('nw-weld-hint').textContent(),/Source junction .*distinct destination/);
   await page.mouse.click(src.x,src.y);assert(await get('nw-apply').isDisabled());assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'true');
   await page.keyboard.press('Escape');assert.equal(await get('nw-junction-weld').getAttribute('aria-pressed'),'false');assert.deepEqual(await snap(),weldBase);
   await get('nw-junction-weld').click();await page.mouse.click(dst.x,dst.y);await reviewed(weldBase,weldReview);
   await page.keyboard.press('Escape');assert.deepEqual(await snap(),weldBase);
   await get('nw-junction-weld').click();await page.mouse.click(dst.x,dst.y);await reviewed(weldBase,weldReview);await apply();
   const welded=await snap();assert(!welded.project.world.entities.some(e=>e.id===w.sourceId));assert.equal(welded.project.world.entities.find(e=>e.id===w.roadId).payload.startId,w.targetId);
   assert.equal(await get('nw-selected-id').textContent(),w.targetId);nwValidateRelationships(welded.project,nwCreateStructureMeter());
   await get('nw-undo').click();assert.deepEqual((await snap()).project,weldBase.project);
   await get('nw-redo').click();assert.deepEqual((await snap()).project,welded.project);
   await chooseEntity(w.targetId);await get('nw-tool-road-topology').click();await get('nw-all-controls').click();
   for(const id of ['nw-road-split','nw-road-crossroads','nw-road-start','nw-road-merge','nw-junction-weld'])assert(await get(id).evaluate(e=>!!e.closest('#nw-advanced-content')));
   await get('nw-all-controls').click();assert(await get('nw-junction-weld').evaluate(e=>!!e.closest('#nw-road-topology-panel')));
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r6.png',dir).pathname});
   console.log('RENAISSANCE_R6 '+JSON.stringify({browser:engine.name(),compactTopology:true,kindSpecific:true,split:true,merge:true,strictCreation:true,crossing:true,branchRefusal:true,weld:true,selfRefusal:true,cancel:true,apiEffects:true,immutable:true,reviewGuard:true,history:true,restoredControls:true,uniqueIds:true}));
  }
  // R7: real compact selection/group controls; reuse existing atomic API contracts.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),history=()=>page.evaluate(()=>window.Mappo.edit.history());
   const effects=r=>nwExpectedEffectText(r.effects,{legacyPrefix:true});
   const probe=q=>page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   const reviewed=async(base,r)=>{assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects(r));assert.deepEqual(await snap(),base);};
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'R7 groups',replace:true}));
   await get('nw-tool-groups').click();assert(await get('nw-group-panel').isVisible());
   const base=await snap(),h=await history(),parcels=base.project.world.entities.filter(e=>e.kind==='parcel'),pair=parcels.slice(0,2);
   await chooseKind('parcel');await get('nw-fit').click();await chooseEntity(pair[0].id);
   const cam=(await readCameraArchive()).workspace.view.camera,rect=await get('nw-map').boundingBox();
   const point=e=>{const a=e.geometry.polygons[0].outer,p={x:a.reduce((n,v)=>n+v.x,0)/a.length,y:a.reduce((n,v)=>n+v.y,0)/a.length};return {x:rect.x+rect.width/2+(p.x-cam.x)*cam.zoom,y:rect.y+rect.height/2-(p.y-cam.y)*cam.zoom};};
   const second=point(pair[1]);await get('nw-map').focus();await page.keyboard.down('Shift');await page.mouse.click(second.x,second.y);await page.keyboard.up('Shift');
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   assert.match(await get('nw-group-availability').textContent(),/distribution requires a third/);
   await get('nw-group-name').fill('Royal pair');await get('nw-group-save').click();
   assert.equal(await get('nw-saved-groups').inputValue(),'Royal pair');
   // P8A moved secondary inspector actions under a real disclosure.
   // Open it normally, use the canonical command, then restore its state.
   const more=get('nw-more-commands'),moreWasOpen=await more.getAttribute('open')!==null;
   assert(await get('nw-inspector-clear').evaluate(e=>!!e.closest('#nw-secondary-commands')));
   if(!moreWasOpen)await more.locator(':scope > summary').click();
   assert(await get('nw-inspector-clear').isVisible());assert(await get('nw-inspector-clear').isEnabled());
   await get('nw-inspector-clear').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');assert.deepEqual(await snap(),base);assert.deepEqual(await history(),h);
   if(!moreWasOpen)await more.locator(':scope > summary').click();assert.equal(await more.getAttribute('open')!==null,moreWasOpen);
   await get('nw-group-recall').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await get('nw-origin-filter').selectOption('authored');await get('nw-select-all').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-origin-filter').selectOption('generated');await get('nw-select-all').click();assert.equal(await get('nw-selection-count').textContent(),parcels.length+' selected');
   await get('nw-select-invert').click();assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   await get('nw-origin-filter').selectOption('all');
   // Marquee entirely within the safe map viewport, around all generated parcels.
   const xy=v=>({x:rect.x+rect.width/2+(v.x-cam.x)*cam.zoom,y:rect.y+rect.height/2-(v.y-cam.y)*cam.zoom});
   const all=parcels.flatMap(e=>e.geometry.polygons.flatMap(p=>p.outer.map(xy)));
   const left=Math.min(...all.map(p=>p.x))-3,right=Math.max(...all.map(p=>p.x))+3,top=Math.min(...all.map(p=>p.y))-3,bottom=Math.max(...all.map(p=>p.y))+3;
   await get('nw-map').focus();await page.keyboard.down('Shift');await page.mouse.move(left,top);await page.mouse.down();await page.mouse.move(right,bottom,{steps:5});await page.mouse.up();await page.keyboard.up('Shift');
   assert.equal(await get('nw-selection-count').textContent(),parcels.length+' selected');await get('nw-group-recall').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   assert.deepEqual(await snap(),base);assert.deepEqual(await history(),h);
   // Existing group translation review, exact effects and retained selection.
   const move=await probe({operation:'group-translate',targetIds:pair.map(e=>e.id),dx:1,dy:0});
   await get('nw-tool-select').click();await get('nw-dx').fill('1');await get('nw-dy').fill('0');await get('nw-preview').click();await reviewed(base,move);
   assert(await get('nw-tool-groups').isEnabled());await get('nw-tool-groups').click();assert(await get('nw-apply').isDisabled());assert.deepEqual(await snap(),base);
   await get('nw-tool-groups').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   // Find a qualified alignment pair in the same bounded small fixture.
   const choice=await page.evaluate(ids=>{const a=window.Mappo;for(const x of ids)for(const y of ids){if(x===y)continue;try{const q={operation:'formation',targetIds:[x,y],mode:'left'},r=a.edit.preview(q);a.edit.cancel(r.reviewId);return {q,effects:r.effects};}catch(e){if(e.diagnostic?.code!=='INVALID_INPUT')throw e;}}return null;},parcels.slice(0,8).map(e=>e.id));
   assert(choice);await get('nw-formation-mode').selectOption('left');await get('nw-formation-preview').click();await reviewed(base,choice);
   assert(await get('nw-group-name').isDisabled());assert(await get('nw-copy-mode').isDisabled());await get('nw-cancel').click();assert.deepEqual(await snap(),base);
   await get('nw-formation-preview').click();await reviewed(base,choice);await get('nw-map').focus();await page.keyboard.press('e');
   const formed=await snap();assert.equal(formed.revision,base.revision+1);assert.equal((await history()).undo,h.undo+1);
   const selected=formed.project.world.entities.filter(e=>choice.q.targetIds.includes(e.id)),min=e=>Math.min(...e.geometry.polygons.flatMap(p=>p.outer.map(v=>v.x)));assert(Math.abs(min(selected[0])-min(selected[1]))<1e-8);
   await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,formed.project);
   await get('nw-group-recall').click();assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await get('nw-copy-mode').selectOption('copy');await get('nw-copy-dx').fill('1');await get('nw-copy-dy').fill('2');
   const copyBase=await snap();await get('nw-copy').click();assert(await get('nw-paste').isEnabled());assert.deepEqual(await snap(),copyBase);
   // Mixed selection: road and parcel, using the existing kind filter + Shift.
   const road=copyBase.project.world.entities.find(e=>e.kind==='road');await chooseKind('road');await chooseEntity(road.id);
   await chooseKind('parcel');await get('nw-fit').click();
   const camera=(await readCameraArchive()).workspace.view.camera,box=await get('nw-map').boundingBox(),v=copyBase.project.world.entities.find(e=>e.id===pair[0].id).geometry.polygons[0].outer,p={x:v.reduce((n,q)=>n+q.x,0)/v.length,y:v.reduce((n,q)=>n+q.y,0)/v.length};
   await get('nw-map').focus();await page.keyboard.down('Shift');await page.mouse.click(box.x+box.width/2+(p.x-camera.x)*camera.zoom,box.y+box.height/2-(p.y-camera.y)*camera.zoom);await page.keyboard.up('Shift');
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');assert.match(await get('nw-group-availability').textContent(),/Mixed\/network selection/);
   assert(await get('nw-group-scale').isDisabled());assert(await get('nw-formation-preview').isDisabled());assert(await get('nw-duplicate').isDisabled());
   assert.deepEqual(await snap(),copyBase);await get('nw-group-recall').click();await get('nw-group-delete').click();assert(await get('nw-group-recall').isDisabled());
   await get('nw-all-controls').click();for(const id of ['nw-group-name','nw-formation-mode','nw-copy-dx','nw-origin-filter'])assert(await get(id).evaluate(e=>!!e.closest('#nw-advanced-content')));
   await get('nw-all-controls').click();assert(await get('nw-group-panel').isVisible());assert(await get('nw-formation-mode').evaluate(e=>!!e.closest('#nw-group-panel')));
   assert.deepEqual(await snap(),copyBase);nwValidateRelationships(copyBase.project,nwCreateStructureMeter());
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r7.png',dir).pathname});
   console.log('RENAISSANCE_R7 '+JSON.stringify({browser:engine.name(),compactGroups:true,shiftToggle:true,marquee:true,bulkFilter:true,savedGroups:true,sessionImmutable:true,groupMoveParity:true,formationParity:true,reviewGuard:true,cancel:true,history:true,clipboard:true,mixedGuidance:true,restoredControls:true,uniqueIds:true}));
  }
  // R8a: remaining compact capabilities and their existing canonical contracts.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),history=()=>page.evaluate(()=>window.Mappo.edit.history());
   const effects=r=>nwExpectedEffectText(r.effects,{legacyPrefix:true});
   const probe=(q,vertex=false)=>page.evaluate(({q,vertex})=>{const a=window.Mappo,r=vertex?a.edit.preview(q,a.edit.vertexReference()):a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},{q,vertex});
   const reviewed=async(base,r)=>{assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects(r));assert.deepEqual(await snap(),base);};
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'R8a compact tools',replace:true}));
   const base=await snap(),h=await history(),parcel=base.project.world.entities.find(e=>e.kind==='parcel'),building=base.project.world.entities.find(e=>e.kind==='building');
   // Layout invalidation and Save occur in the same JS task, before RAF.
   for(let i=0;i<2;i++){const saved=await readCameraArchive('nw-inspector-toggle'),c=saved.workspace.view.camera;assert(Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.zoom)&&c.zoom>0);assert.deepEqual(await snap(),base);}
   await get('nw-tool-workspace').click();assert(await get('nw-workspace-panel').isVisible());
   await get('nw-workspace-section').selectOption('layers');await get('nw-layer-building').uncheck();assert(!(await get('nw-layer-building').isChecked()));await get('nw-layers-all').click();
   assert(await get('nw-layer-building').isChecked());assert.deepEqual(await snap(),base);
   await get('nw-workspace-section').selectOption('preferences');assert(await get('nw-pref-apply').isVisible());await get('nw-pref-apply').fill('q');await get('nw-pref-save').click();assert.match(await get('nw-pref-status').textContent(),/conflict/i);await get('nw-pref-reset').click();assert.match(await get('nw-apply').textContent(),/\(E\)/);
   await get('nw-workspace-section').selectOption('diagnostics');assert(await get('nw-journal-preview').isVisible());await get('nw-journal-preview').click();const meta=JSON.parse(await get('nw-report-preview').textContent());assert.equal(meta.format,'mappo-bug-report');assert(!Object.hasOwn(meta,'archive'));assert(!(await get('nw-recovery-consent').isChecked()));assert.deepEqual(await snap(),base);assert.deepEqual(await history(),h);
   await get('nw-tool-measure').click();assert(await get('nw-measure-panel').isVisible());await get('nw-survey-snap').uncheck();await get('nw-survey-mode').selectOption('distance');await get('nw-fit').click();
   const {camera,rect}=await captureCameraFrame(),a={x:rect.x+40,y:rect.y+40};
   await page.mouse.click(a.x,a.y);await page.mouse.click(a.x+100,a.y);const result=await get('nw-survey-result').textContent();assert.match(result,/Length:/);assert(Math.abs(Number(result.match(/Length: ([0-9.]+)/)[1])-100/camera.zoom)<.002);
   await get('nw-map').focus();await page.keyboard.press('e');assert.deepEqual(await snap(),base);await page.keyboard.press('Escape');assert.equal(await get('nw-survey-mode').inputValue(),'off');assert.deepEqual(await history(),h);
   await chooseKind('parcel');await chooseEntity(parcel.id);await get('nw-inspector-vertices').click();assert(await get('nw-vertices-panel').isVisible());assert(await get('nw-vertex-mode').evaluate(e=>!!e.closest('#nw-vertices-panel')));
   const insert=await probe({operation:'vertex-insert',edge:{targetId:parcel.id,polygonIndex:0,ringIndex:0,vertexIndex:0},fraction:.5},true);
   await get('nw-vertex-mode').selectOption('insert');await get('nw-vertex-index').selectOption('e:0:0:0');await get('nw-vertex-fraction').fill('0.5');await get('nw-vertex-insert').click();await reviewed(base,insert);
   assert(await get('nw-tool-land').isEnabled());await get('nw-tool-land').click();assert(await get('nw-apply').isDisabled());assert.deepEqual(await snap(),base);
   await chooseKind('building');await chooseEntity(building.id);await get('nw-inspector-frontage').click();assert(await get('nw-frontage-panel').isVisible());
   const frontage=await probe({operation:'frontage',targetId:building.id,polygonIndex:0,edgeIndex:1},true);
   await get('nw-frontage-edge').selectOption('0:1');await get('nw-frontage-preview').click();await reviewed(base,frontage);await get('nw-cancel').click();
   await get('nw-tool-protections').click();assert(await get('nw-protection-panel').isVisible());
   const lock=await probe({operation:'policy',targetId:building.id,kind:'lock',aspect:'pose',enabled:true});await get('nw-policy-target').selectOption(building.id);await get('nw-policy-aspect').selectOption('pose');await get('nw-policy-enabled').check();await get('nw-policy-lock').click();await reviewed(base,lock);
   assert(await get('nw-policy-enabled').isDisabled());await get('nw-cancel').click();assert.deepEqual(await snap(),base);
   await get('nw-tool-select').click();await get('nw-move-recovery').locator('summary').click();assert(await get('nw-adaptive').isVisible());assert(!(await get('nw-adaptive').isChecked()));assert(!(await get('nw-reconstruct').isChecked()));
   await get('nw-tool-land').click();assert(await get('nw-land-panel').isVisible());await get('nw-land-operation').selectOption('create');for(const [id,v] of [['nw-land-minx','200'],['nw-land-miny','200'],['nw-land-maxx','220'],['nw-land-maxy','220']])await get(id).fill(v);
   await get('nw-land-preview').click();assert(await get('nw-apply').isEnabled());assert.match(await get('nw-effects').textContent(),/create parcel/);assert.deepEqual(await snap(),base);await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();assert.equal(after.revision,base.revision+1);assert.equal(after.project.world.entities.filter(e=>e.kind==='parcel').length,base.project.world.entities.filter(e=>e.kind==='parcel').length+1);
   await get('nw-undo').click();const undone=await snap();assert.deepEqual(undone.project.world.entities,base.project.world.entities);await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   await get('nw-all-controls').click();for(const id of ['nw-vertex-mode','nw-frontage-pick','nw-land-preview','nw-survey-mode','nw-policy-lock','nw-pref-apply','nw-layer-road','nw-journal-preview','nw-recovery-consent','nw-adaptive'])assert(await get(id).evaluate(e=>!!e.closest('#nw-advanced-content')));
   await get('nw-all-controls').click();assert(await get('nw-land-panel').isVisible());assert(await get('nw-land-preview').evaluate(e=>!!e.closest('#nw-land-panel')));
   const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));assert.equal(new Set(ids).size,ids.length);assert.deepEqual((await snap()).project,after.project);
   nwValidateRelationships(after.project,nwCreateStructureMeter());await page.screenshot({path:new URL(engine.name()+'-renaissance-r8a.png',dir).pathname});
   console.log('RENAISSANCE_R8A '+JSON.stringify({browser:engine.name(),immediateLayoutSave:true,layers:true,preferences:true,diagnostics:true,recoveryConsent:true,measure:true,measureImmutable:true,areaVertices:true,frontage:true,protections:true,clearanceControls:true,land:true,reviewGuard:true,history:true,restoredControls:true,uniqueIds:true}));
  }
  // R8b: a real mounted, independent public-facade sandbox.
  {
   const snapshot=()=>page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history(),ref:window.Mappo.edit.vertexReference()}));
   const before=await snapshot(),archiveBefore=await readCameraArchive(),permissions=before.world.project.world.entities.map(e=>({id:e.id,locks:e.locks,rules:e.rules}));
   const storage=()=>page.evaluate(()=>{try{return {prefs:localStorage.getItem('mappo.native.preferences.v1'),recovery:localStorage.getItem('mappo.native.recovery.v1')};}catch{return null;}});
   const stored=await storage(),reply=async()=>JSON.parse(await get('nw-api-response').textContent());
   await get('nw-open-api-playground').click();assert(await get('nw-api-playground').isVisible());const generated=await reply();assert.notEqual(generated.worldId,before.world.project.world.id);
   await get('nw-api-run').click();const roads=await reply();assert(roads.length);assert(!before.world.project.world.entities.some(e=>e.id===roads[0].id));
   await get('nw-api-example').selectOption('junction');await get('nw-api-run').click();const reviewed=await reply();
   assert(reviewed.requiresConsent);assert(await get('nw-api-apply').isEnabled());assert(await get('nw-api-reset').isDisabled());assert(await get('nw-api-request').isDisabled());
   assert.equal(await get('nw-api-effects').textContent(),nwExpectedEffectText(reviewed.effects,{legacyPrefix:true}));
   await get('nw-api-cancel').click();assert((await reply()).canceled);assert(await get('nw-api-apply').isDisabled());assert.deepEqual(await snapshot(),before);
   await get('nw-api-run').click();const second=await reply();assert.notEqual(second.reviewId,reviewed.reviewId);await get('nw-api-apply').click();const applied=await reply();assert.equal(applied.revision,generated.revision+1);assert.equal(applied.history.undo,1);assert.deepEqual(applied.effects,second.effects);
   await get('nw-api-undo').click();assert.equal((await reply()).history.redo,1);await get('nw-api-redo').click();assert.equal((await reply()).history.undo,1);
   await get('nw-api-example').selectOption('vertex');assert(await get('nw-api-reference').isChecked());await get('nw-api-run').click();assert((await reply()).requiresConsent);await get('nw-api-cancel').click();
   await get('nw-api-example').selectOption('invalid');await get('nw-api-run').click();assert.equal(await get('nw-api-status').getAttribute('data-error'),'true');assert.equal((await reply()).diagnostic.code,'UNSUPPORTED_CAPABILITY');assert(await get('nw-api-apply').isDisabled());
   await get('nw-api-example').selectOption('junction');await get('nw-api-request').fill('alert("not code")');await get('nw-api-run').click();assert.equal(await get('nw-api-status').getAttribute('data-error'),'true');
   await get('nw-api-example').selectOption('junction');await get('nw-api-copy').click();assert.match(await get('nw-api-copy-text').inputValue(),/Mappo\.edit\.preview/);
   await get('nw-api-reset').click();const reset=await reply();assert.notEqual(reset.worldId,generated.worldId);assert.equal(reset.history.undo,0);assert.equal(reset.history.redo,0);
   await get('nw-api-example').selectOption('policy');await get('nw-api-run').click();assert((await reply()).requiresConsent);await get('nw-api-apply').click();assert.equal((await reply()).history.undo,1);
   await get('nw-api-example').selectOption('land');await get('nw-api-run').click();assert(await get('nw-api-apply').isEnabled());
   await page.screenshot({path:new URL(engine.name()+'-renaissance-r8b.png',dir).pathname});
   await get('nw-api-close').click();assert(!(await get('nw-api-playground').isVisible()));assert.deepEqual(await snapshot(),before);
   const afterArchive=await readCameraArchive();assert.deepEqual(afterArchive.project,archiveBefore.project);assert.deepEqual(afterArchive.workspace,archiveBefore.workspace);assert.deepEqual(await storage(),stored);
   assert.deepEqual((await snapshot()).world.project.world.entities.map(e=>({id:e.id,locks:e.locks,rules:e.rules})),permissions);
   await get('nw-open-api-playground').click();const reopened=await reply();assert.notEqual(reopened.worldId,reset.worldId);assert.equal(reopened.history.undo,0);await get('nw-api-close').click();
   assert.deepEqual(await snapshot(),before);
   console.log('RENAISSANCE_R8B '+JSON.stringify({browser:engine.name(),isolatedWorld:true,publicReads:true,exactReview:true,cancel:true,apply:true,history:true,vertexReference:true,diagnostic:true,noCodeExecution:true,copyExample:true,reset:true,closeDiscards:true,mainSnapshot:true,mainArchive:true,mainPermissions:true,mainStorage:true}));
  }
  // R9: retained original inventory, final compact layout and document guards.
  {
   const controls=[["nw-name","input"],["nw-seed","input"],["nw-preset","select"],["nw-playground","input"],["nw-generate","button"],["nw-fit","button"],["nw-junction-weld","button"],["nw-zoom-out","button"],["nw-zoom-in","button"],["nw-undo","button"],["nw-redo","button"],["nw-save","button"],["nw-open","input"],["nw-context-focus","button"],["nw-context-copy","button"],["nw-context-duplicate","button"],["nw-context-related","button"],["nw-context-clear","button"],["nw-context-fit","button"],["nw-kind","select"],["nw-entity","select"],["nw-clear","button"],["nw-origin-filter","select"],["nw-select-all","button"],["nw-select-invert","button"],["nw-select-related","button"],["nw-focus-selection","button"],["nw-group-name","input"],["nw-group-save","button"],["nw-saved-groups","select"],["nw-group-recall","button"],["nw-group-delete","button"],["nw-layer-settlement","input"],["nw-layer-region","input"],["nw-layer-parcel","input"],["nw-layer-building","input"],["nw-layer-road","input"],["nw-layer-accessPath","input"],["nw-layer-junction","input"],["nw-layers-all","button"],["nw-survey-mode","select"],["nw-survey-snap","input"],["nw-survey-finish","button"],["nw-survey-back","button"],["nw-survey-clear","button"],["nw-survey-selection","button"],["nw-pref-move","input"],["nw-pref-apply","input"],["nw-pref-cycle","input"],["nw-pref-vertices","input"],["nw-pref-pivot","input"],["nw-pref-axisX","input"],["nw-pref-axisY","input"],["nw-pref-up","input"],["nw-pref-down","input"],["nw-pref-left","input"],["nw-pref-right","input"],["nw-pref-save","button"],["nw-pref-reset","button"],["nw-nudge-step","input"],["nw-drag-axis","select"],["nw-live-snap","input"],["nw-grid-step","input"],["nw-geometry-snap","select"],["nw-snap-radius","input"],["nw-snap-pixel-cap","input"],["nw-dx","input"],["nw-dy","input"],["nw-unified","input"],["nw-adaptive","input"],["nw-reconstruct","input"],["nw-access-repair","input"],["nw-preview","button"],["nw-retire","button"],["nw-angle-snap","select"],["nw-angle-step","input"],["nw-angle-tolerance","input"],["nw-angle","input"],["nw-rotation-clearance","input"],["nw-rotate","button"],["nw-transform-guides","input"],["nw-pivot-mode","select"],["nw-pivot-x","input"],["nw-pivot-y","input"],["nw-scale-factor","input"],["nw-scale-space","select"],["nw-scale-x","input"],["nw-scale-y","input"],["nw-axis-scale","button"],["nw-resize","button"],["nw-group-scale","button"],["nw-spacing-scale","button"],["nw-copy-dx","input"],["nw-copy-dy","input"],["nw-copy-mode","select"],["nw-copy","button"],["nw-paste","button"],["nw-duplicate","button"],["nw-mirror-x","button"],["nw-mirror-y","button"],["nw-formation-mode","select"],["nw-formation-preview","button"],["nw-vertex-mode","select"],["nw-vertex-index","select"],["nw-vertex-dx","input"],["nw-vertex-dy","input"],["nw-vertex-fraction","input"],["nw-vertex-replacement","input"],["nw-vertex-move","button"],["nw-vertex-insert","button"],["nw-vertex-delete","button"],["nw-frontage-pick","input"],["nw-frontage-edge","select"],["nw-frontage-preview","button"],["nw-junction-x","input"],["nw-junction-y","input"],["nw-junction-create","button"],["nw-junction-retire","button"],["nw-road-merge","button"],["nw-road-start","select"],["nw-road-end","select"],["nw-road-width","input"],["nw-road-create","button"],["nw-road-crossroads","button"],["nw-road-retire","button"],["nw-road-split-distance","input"],["nw-road-split","button"],["nw-road-interior","textarea"],["nw-road-reshape","button"],["nw-road-edit-width","input"],["nw-road-width-preview","button"],["nw-land-operation","select"],["nw-land-load","button"],["nw-land-minx","input"],["nw-land-miny","input"],["nw-land-maxx","input"],["nw-land-maxy","input"],["nw-land-axis","select"],["nw-land-cut","input"],["nw-land-preview","button"],["nw-cancel","button"],["nw-diagnostic-focus","button"],["nw-apply","button"],["nw-policy-target","select"],["nw-policy-actor","select"],["nw-policy-action","select"],["nw-policy-decision","select"],["nw-policy-rule","button"],["nw-policy-aspect","select"],["nw-policy-enabled","input"],["nw-policy-lock","button"],["nw-journal-preview","button"],["nw-journal-clear","button"],["nw-report-world","input"],["nw-report-download","button"],["nw-recovery-enable","input"],["nw-recovery-consent","input"],["nw-recovery-restore","button"],["nw-recovery-previous","button"],["nw-recovery-clear","button"]];
   const {methods,capabilities}=expectedApi;
   const inventory=()=>page.evaluate(({controls,methods,capabilities})=>{
    const absent=[],wrong=[],duplicate=[];
    for(const [id,tag] of controls){const hits=document.querySelectorAll('[id="'+id+'"]');if(hits.length!==1){(hits.length?duplicate:absent).push(id);continue;}if(hits[0].localName!==tag)wrong.push(id);}
    const api=window.Mappo,missingMethods=methods.filter(name=>{const [scope,key]=name.split('.');return typeof api[scope]?.[key]!=='function';});
    const actual=[...api.capabilities].sort(),actualMethods=['world','edit','events'].flatMap(scope=>Object.keys(api[scope]).map(name=>scope+'.'+name)).sort();return {absent,wrong,duplicate,missingMethods,actual,expected:[...capabilities].sort(),actualMethods,expectedMethods:[...methods].sort()};
   },{controls,methods,capabilities});
   const checkInventory=async()=>{const audit=await inventory();assert.deepEqual(audit.absent,[]);assert.deepEqual(audit.wrong,[]);assert.deepEqual(audit.duplicate,[]);assert.deepEqual(audit.missingMethods,[]);assert.deepEqual(audit.actual,audit.expected);assert.deepEqual(audit.actualMethods,audit.expectedMethods);};
   await checkInventory();await get('nw-all-controls').click();await checkInventory();await get('nw-all-controls').click();
   const snap=()=>page.evaluate(()=>({world:window.Mappo.world.getSnapshot(),history:window.Mappo.edit.history()}));
   const base=await snap();
   await get('nw-tool-land').click();await get('nw-land-operation').selectOption('create');
   for(const [id,v] of [['nw-land-minx','300'],['nw-land-miny','300'],['nw-land-maxx','320'],['nw-land-maxy','320']])await get(id).fill(v);
   await get('nw-land-preview').click();assert(await get('nw-apply').isEnabled());const effects=await get('nw-effects').textContent();
   for(const id of ['nw-generate','nw-open','nw-undo','nw-redo','nw-open-api-playground'])assert(await get(id).isDisabled(),id+' must retain pending review');
   // Programmatic archive probe still saves accepted state, never proposal.
   const archived=await readCameraArchive();assert.deepEqual(nwCanonicalWorldBytes(archived.project),nwCanonicalWorldBytes(base.world.project));
   assert.deepEqual(await snap(),base);assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),effects);
   await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snap(),base);assert(await get('nw-generate').isEnabled());assert(await get('nw-open').isEnabled());
   assert(effects.includes('create parcel'));
   await get('nw-tool-select').click();
   for(const viewport of [{width:1280,height:720},{width:1920,height:1080},{width:2560,height:720},{width:5120,height:1440}]){
    await page.setViewportSize(viewport);await get('nw-fit').click();
    await page.locator('aside').evaluate(e=>e.style.width='420px');
    await page.waitForFunction(()=>{const a=document.querySelector('aside').getBoundingClientRect(),r=document.getElementById('nw-review-strip').getBoundingClientRect();return r.right<=a.left-8;});
    const boxes=await page.evaluate(()=>{const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,height:r.height};};return {map:rect('nw-map'),review:rect('nw-review-strip'),apply:rect('nw-apply')};});
    assert(boxes.map.height>250);assert(boxes.apply.left>=0&&boxes.apply.right<=viewport.width&&boxes.apply.bottom<=viewport.height);
    await get('nw-inspector-toggle').click();assert(!(await page.locator('aside').isVisible()));await get('nw-inspector-toggle').click();assert(await page.locator('aside').isVisible());
    await page.locator('aside').evaluate(e=>e.style.removeProperty('width'));await get('nw-fit').click();
    await page.screenshot({path:new URL(engine.name()+'-renaissance-r9-'+viewport.width+'x'+viewport.height+'.png',dir).pathname});
   }
   await page.setViewportSize({width:2560,height:720});await get('nw-fit').click();
   await checkInventory();assert.deepEqual(await snap(),base);
   console.log('RENAISSANCE_R9 '+JSON.stringify({browser:engine.name(),originalControls:controls.length,publicMethods:methods.length,capabilities:capabilities.length,compactInventory:true,advancedInventory:true,documentReviewGuard:true,acceptedArchive:true,cancel:true,resizableInspector:true,collapse:true,fourViewports:true,offline:true}));
  }
  // R9 owner inspection: one metre split on a genuinely oblique straight road.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const target=await page.evaluate(()=>{const a=window.Mappo,commit=q=>{const r=a.edit.preview(q);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return r.effects[0].id;};
    a.world.generate({preset:'small',seed:42,name:'Angled split regression',mode:'roads-only',replace:true});
    const startId=commit({operation:'junction-create',x:300,y:300}),endId=commit({operation:'junction-create',x:340,y:303});
    return commit({operation:'road-create',startId,endId,width:6});});
   const before=await snap(),road=before.project.world.entities.find(e=>e.id===target),q={operation:'road-split',targetId:target,distance:1};
   await chooseKind('road');await chooseEntity(target);await get('nw-tool-road-topology').click();
   const probe=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   await get('nw-road-split-distance').fill('1');await get('nw-road-split').click();assert(await get('nw-apply').isEnabled());
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(probe.effects,{legacyPrefix:true}));assert.deepEqual(await snap(),before);
   await get('nw-cancel').click();assert.deepEqual(await snap(),before);await get('nw-road-split').click();
   await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();assert.equal(after.revision,before.revision+1);
   const jid=probe.effects.find(e=>e.kind==='junction').id,p=after.project.world.entities.find(e=>e.id===jid).geometry.position,start=before.project.world.entities.find(e=>e.id===road.payload.startId).geometry.position;
   assert(Math.abs(Math.hypot(p.x-start.x,p.y-start.y)-1)<=1e-9);
   nwValidateRelationships(after.project,nwCreateStructureMeter());
   await get('nw-undo').click();assert.deepEqual((await snap()).project.world.entities,before.project.world.entities);
   await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   await chooseKind('junction');await chooseEntity(jid);await get('nw-tool-road-topology').click();await get('nw-road-merge').click();assert(await get('nw-apply').isEnabled());
   await get('nw-map').focus();await page.keyboard.press('e');assert(!(await snap()).project.world.entities.some(e=>e.id===jid));
   console.log('ANGLED_SPLIT '+JSON.stringify({browser:engine.name(),oneMetre:true,apiEffects:true,immutable:true,cancel:true,apply:true,history:true,merge:true}));
  }
  // Owner inspection: two buildings move together near a shared road junction.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),history=()=>page.evaluate(()=>window.Mappo.edit.history());
   const q=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'small',seed:42,name:'Group junction access regression',replace:true});
    const w=a.world.getSnapshot().project.world,road=w.entities.find(e=>e.kind==='road'&&w.entities.find(j=>j.id===e.payload.startId).geometry.position.x===0);
    const stations=w.relations.filter(r=>r.kind==='connection'&&r.targetId===road.id&&r.payload.targetPort.side==='left').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance);
    return {operation:'group-translate',targetIds:stations.map(r=>w.relations.find(b=>b.kind==='access-binding'&&b.targetId===r.sourceId).sourceId),dx:49.2-stations[1].payload.targetPort.distance,dy:0};});
   const before=await snap(),h=await history();
   const review=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   assert(review.effects.some(e=>e.kind==='accessPath'&&e.action==='reshape'));assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await get('nw-tool-select').click();await get('nw-dx').fill(String(q.dx));await get('nw-dy').fill('0');await get('nw-preview').click();
   assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(review.effects,{legacyPrefix:true}));assert.deepEqual(await snap(),before);
   await get('nw-cancel').click();assert.deepEqual(await snap(),before);assert.deepEqual(await history(),h);
   await get('nw-preview').click();await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();
   assert.equal(after.revision,before.revision+1);assert.equal((await history()).undo,h.undo+1);
   for(const id of q.targetIds)assert.equal(after.project.world.entities.find(e=>e.id===id).geometry.transform.x,before.project.world.entities.find(e=>e.id===id).geometry.transform.x+q.dx);
   assert.deepEqual(after.project.world.entities.filter(e=>['road','junction'].includes(e.kind)),before.project.world.entities.filter(e=>['road','junction'].includes(e.kind)));
   nwValidateRelationships(after.project,nwCreateStructureMeter());
   await get('nw-undo').click();assert.deepEqual((await snap()).project,before.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   console.log('GROUP_JUNCTION_ACCESS '+JSON.stringify({browser:engine.name(),group:true,validRoute:true,exactEffects:true,immutable:true,cancel:true,history:true,roadPreservation:true}));
  }
  // Three consumers: one forced reassignment and two quality improvements.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const fixture=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'medium',seed:42,name:'First alternate quality',replace:true});
    const archive=JSON.parse(a.world.exportArchive()),w=archive.project.world,pos=id=>w.entities.find(e=>e.id===id).geometry.position;
    const road=w.entities.find(e=>e.kind==='road'&&pos(e.payload.startId).x===0&&pos(e.payload.startId).y===0&&pos(e.payload.endId).x===48);
    const adjacent=w.entities.find(e=>e.kind==='road'&&e.payload.startId===road.payload.endId);
    const edges=w.relations.filter(e=>e.kind==='connection'),first=edges.filter(e=>e.targetId===road.id&&e.payload.targetPort.side==='left').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance);
    const third=edges.filter(e=>e.targetId===adjacent.id&&e.payload.targetPort.side==='right').sort((a,b)=>a.payload.targetPort.distance-b.payload.targetPort.distance)[0],selected=[...first,third];
    const targetIds=selected.map(e=>w.relations.find(b=>b.kind==='access-binding'&&b.targetId===e.sourceId).sourceId),keep=new Set([...targetIds,...selected.map(e=>e.sourceId)]);
    w.entities=w.entities.filter(e=>!['building','accessPath'].includes(e.kind)||keep.has(e.id));const ids=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(e=>ids.has(e.sourceId)&&ids.has(e.targetId));
    a.world.importArchive({text:JSON.stringify(archive),replace:true});
    return {q:{operation:'group-translate',targetIds,dx:5,dy:22},edges:selected.map(e=>({id:e.id,pathId:e.sourceId,oldRoad:e.targetId,oldSide:e.payload.targetPort.side})),first:first.map(e=>e.id)};});
   const before=await snap(),review=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},fixture.q);
   assert.equal(await get('nw-selection-count').textContent(),'3 selected');assert.deepEqual(await snap(),before);
   await get('nw-tool-select').click();await get('nw-dx').fill('5');await get('nw-dy').fill('22');await get('nw-preview').click();assert(await get('nw-apply').isEnabled());
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(review.effects,{legacyPrefix:true}));assert.deepEqual(await snap(),before);
   await get('nw-map').focus();await page.keyboard.press('e');const after=await snap(),w=after.project.world;
   const lengths=[];
   for(const edge of fixture.edges){const next=w.relations.find(e=>e.id===edge.id),road=w.entities.find(e=>e.id===next.targetId),points=w.entities.find(e=>e.id===edge.pathId).geometry.points;
    assert(next.targetId!==edge.oldRoad||next.payload.targetPort.side!==edge.oldSide,'reviewed provider or side must change');
    const length=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);lengths.push(length);
    console.log('GROUP_FIRST_ALTERNATE_BROWSER_ROUTE '+JSON.stringify({browser:engine.name(),connectionId:edge.id,roadId:next.targetId,providerStart:w.entities.find(e=>e.id===road.payload.startId).geometry.position,providerEnd:w.entities.find(e=>e.id===road.payload.endId).geometry.position,points,length}));
    if(fixture.first.includes(edge.id)){assert.equal(w.entities.find(e=>e.id===road.payload.startId).geometry.position.y,44);const originalDistance=points[0].y-3;assert(length<originalDistance);}
   }
   assert.deepEqual(w.entities.filter(e=>['road','junction'].includes(e.kind)),before.project.world.entities.filter(e=>['road','junction'].includes(e.kind)));
   nwValidateRelationships(after.project,nwCreateStructureMeter());await get('nw-undo').click();assert.deepEqual((await snap()).project,before.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   for(const id of fixture.q.targetIds){const from=before.project.world.entities.find(e=>e.id===id).geometry.transform,to=w.entities.find(e=>e.id===id).geometry.transform;assert.equal(to.x,from.x+5);assert.equal(to.y,from.y+22);}
   console.log('GROUP_FIRST_ALTERNATE_BROWSER '+JSON.stringify({browser:engine.name(),buildings:3,reassignments:3,shorterRoutes:2,exactEffects:true,history:true,lengths}));
  }
  // Full owner-city geometry, no unrelated building removal.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const fixture=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'medium',seed:42,name:'Owner full city access',replace:true});
    const w=a.world.getSnapshot().project.world,targetIds=[66,69,70].map(n=>w.entities.find(e=>e.kind==='building'&&e.id.endsWith(':'+n)).id);
    const edges=targetIds.map(id=>{const b=w.relations.find(e=>e.kind==='access-binding'&&e.sourceId===id),e=w.relations.find(e=>e.kind==='connection'&&e.sourceId===b.targetId);return {id:e.id,pathId:e.sourceId,oldRoad:e.targetId};});
    return {targetIds,edges};});
   const before=await snap();assert.equal(before.project.world.entities.filter(e=>e.kind==='building').length,24);
   assert.deepEqual(fixture.edges.map(e=>before.project.world.entities.find(p=>p.id===e.pathId).geometry.points[0]),[{x:84,y:54,z:0},{x:107,y:53,z:0},{x:131,y:53,z:0}]);
   for(const dy of [-24,-44]){
    const base=await snap(),q={operation:'group-translate',targetIds:fixture.targetIds,dx:-12,dy};
    const review=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
    assert.equal(await get('nw-selection-count').textContent(),'3 selected');assert.deepEqual(await snap(),base);
    await get('nw-tool-select').click();await get('nw-dx').fill('-12');await get('nw-dy').fill(String(dy));await get('nw-preview').click();assert(await get('nw-apply').isEnabled());
    assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(review.effects,{legacyPrefix:true}));assert.deepEqual(await snap(),base);
    await get('nw-map').focus();await page.keyboard.press('e');const after=await snap(),w=after.project.world,metrics=[];
    for(const [i,e] of fixture.edges.entries()){
     const edge=w.relations.find(r=>r.id===e.id),provider=w.entities.find(r=>r.id===edge.targetId),points=w.entities.find(r=>r.id===e.pathId).geometry.points,entry=points[0];
     const providerY=w.entities.find(r=>r.id===provider.payload.startId).geometry.position.y,length=points.slice(1).reduce((n,p,j)=>n+Math.hypot(p.x-points[j].x,p.y-points[j].y),0);
     console.log('OWNER_FULL_CITY_BROWSER_ROUTE '+JSON.stringify({browser:engine.name(),dy,building:fixture.targetIds[i].split(':').at(-1),providerY,side:edge.payload.targetPort.side,points,length}));
     assert.equal(providerY,dy===-24?44:0);
     if(dy===-24){assert.equal(edge.payload.targetPort.side,'right');if(i!==1)assert.equal(edge.targetId,e.oldRoad);assert(length<entry.y-3);}
     else{assert.equal(edge.payload.targetPort.side,'left');assert(length<=entry.y-3+6);}
     metrics.push({length,providerY,side:edge.payload.targetPort.side,sameRoad:edge.targetId===e.oldRoad});
    }
    nwValidateRelationships(after.project,nwCreateStructureMeter());
    assert.deepEqual(w.entities.filter(e=>['road','junction'].includes(e.kind)),base.project.world.entities.filter(e=>['road','junction'].includes(e.kind)));
    await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);
    await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
    await get('nw-undo').click();assert.deepEqual((await snap()).project,before.project);
    console.log('OWNER_FULL_CITY_BROWSER '+JSON.stringify({browser:engine.name(),dx:-12,dy,buildings:3,exactEffects:true,history:true,metrics}));
   }
  }
  // Single-root owner-city parity: real editor preview and API review
  // must describe identical effects on both stationary street crossings.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const fixture=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'medium',seed:42,name:'Owner single access',replace:true});const w=a.world.getSnapshot().project.world;
    return [66,69].map(n=>{const building=w.entities.find(e=>e.kind==='building'&&e.id.endsWith(':'+n)),binding=w.relations.find(e=>e.kind==='access-binding'&&e.sourceId===building.id),edge=w.relations.find(e=>e.kind==='connection'&&e.sourceId===binding.targetId);return {id:building.id,pathId:binding.targetId,edgeId:edge.id,oldRoad:edge.targetId};});});
   const original=await snap();assert.equal(original.project.world.entities.filter(e=>e.kind==='building').length,24);
   for(const [i,f] of fixture.entries()){
    const dy=i===0?-24:-44,q={operation:'translate',targetId:f.id,dx:-12,dy};
    await chooseKind('building');await chooseEntity(f.id);
    const base=await snap(),review=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
    assert.equal(await get('nw-selection-count').textContent(),'1 selected');assert.deepEqual(await snap(),base);
    await get('nw-tool-select').click();await get('nw-dx').fill('-12');await get('nw-dy').fill(String(dy));await get('nw-preview').click();
    assert(await get('nw-apply').isEnabled());assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(review.effects,{legacyPrefix:true}));assert.deepEqual(await snap(),base);
    await get('nw-map').focus();await page.keyboard.press('e');const after=await snap(),w=after.project.world,edge=w.relations.find(r=>r.id===f.edgeId),road=w.entities.find(e=>e.id===edge.targetId),providerY=w.entities.find(e=>e.id===road.payload.startId).geometry.position.y;
    const points=w.entities.find(e=>e.id===f.pathId).geometry.points,length=points.slice(1).reduce((n,p,j)=>n+Math.hypot(p.x-points[j].x,p.y-points[j].y),0);
    assert.equal(providerY,i===0?44:0);assert.equal(edge.payload.targetPort.side,i===0?'right':'left');if(i===0)assert.equal(edge.targetId,f.oldRoad);
    nwValidateRelationships(after.project,nwCreateStructureMeter());assert(review.effects.every(e=>!['create','retire'].includes(e.action)));
    await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);
    await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
    await get('nw-undo').click();assert.deepEqual((await snap()).project,original.project);
    console.log('OWNER_SINGLE_BROWSER_ACCESS '+JSON.stringify({browser:engine.name(),building:f.id.split(':').at(-1),dy,providerY,side:edge.payload.targetPort.side,length}));
   }
  }
  // Group deletion through keyboard and the same public review pipeline.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const ids=await page.evaluate(()=>{const a=window.Mappo;a.world.generate({preset:'small',seed:42,name:'Group retirement',replace:true});return a.world.getEntities('building').slice(0,2).map(e=>e.id);});
   const before=await snap(),q={operation:'group-retire',targetIds:ids};
   const expected=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   await get('nw-map').focus();await page.keyboard.press('Delete');assert(await get('nw-apply').isEnabled());assert.deepEqual(await snap(),before);
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(expected.effects,{legacyPrefix:true}));
   await page.keyboard.press('Escape');assert.deepEqual(await snap(),before);
   await page.keyboard.press('Delete');await page.keyboard.press('e');const after=await snap(),removed=new Set(expected.effects.map(e=>e.id));
   assert.deepEqual(after.project.world.entities,before.project.world.entities.filter(e=>!removed.has(e.id)));
   assert.deepEqual(after.project.world.relations,before.project.world.relations.filter(e=>!removed.has(e.id)));
   await get('nw-undo').click();assert.deepEqual((await snap()).project,before.project);
   await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   console.log('ROYAL_GROUP_RETIRE '+JSON.stringify({browser:engine.name(),roots:ids.length,effects:expected.effects.length,exactConsent:true,history:true}));
  }
  // Network gizmos and axis arrows use canonical reviewed edits. Exercise
  // an actual junction gesture, independent of the current axis dropdown.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Network Instruments',mode:'roads-only',replace:true}));
   await get('nw-tool-select').click();if(!(await get('nw-pivot-mode').isVisible())&&!(await get('nw-all-controls').getAttribute('aria-expanded')==='true'))await get('nw-all-controls').click();await get('nw-transform-guides').check();
   await get('nw-pivot-mode').selectOption('center');await get('nw-geometry-snap').selectOption('off');await get('nw-live-snap').check();await get('nw-grid-step').fill('1');await get('nw-drag-axis').selectOption('y');
   const base=await snap(),road=base.project.world.entities.find(e=>e.kind==='road');
   const junction=base.project.world.entities.find(e=>e.id===road.payload.endId);
   await chooseKind('junction');await chooseEntity(junction.id);await get('nw-fit').click();
   const q={operation:'translate',targetId:junction.id,dx:1,dy:0};
   const expected=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   const {camera,rect}=await captureCameraFrame(),layout=nwAreaHandleLayout(nwRenderPlan(base.project),[junction.id],camera,rect.width,rect.height),arrow=layout.handles.find(h=>h.kind==='move'&&h.axis==='x');
   const from={x:rect.x+arrow.x,y:rect.y+arrow.y};
   // Drag farther than the four-pixel threshold in the ignored direction,
   // while moving exactly one metre along the explicit X arrow.
   await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(from.x+camera.zoom,from.y-12,{steps:4});await page.mouse.up();
   assert(await get('nw-apply').isEnabled());assert.equal(Number(await get('nw-dx').inputValue()),1);assert.equal(Number(await get('nw-dy').inputValue()),0);
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(expected.effects));assert.deepEqual(await snap(),base);
   await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();
   const moved=after.project.world.entities.find(e=>e.id===junction.id);assert.equal(moved.geometry.position.x,junction.geometry.position.x+1);assert.equal(moved.geometry.position.y,junction.geometry.position.y);
   await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);
   await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   await chooseKind('road');await chooseEntity(road.id);await get('nw-tool-select').click();assert(!(await get('nw-rotate').isDisabled()));assert(await get('nw-resize').isDisabled());
   await get('nw-transform-guides').uncheck();
   console.log('ROYAL_INSTRUMENTS_II_NETWORK '+JSON.stringify({browser:engine.name(),junctionAxis:true,exactEffects:true,history:true,roadRotationAvailability:true}));
  }
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Independent Scale',replace:true}));
   await get('nw-tool-select').click();await get('nw-transform-guides').check();await get('nw-pivot-mode').selectOption('center');
   const base=await snap(),parcel=base.project.world.entities.find(e=>e.kind==='parcel');await chooseKind('parcel');await chooseEntity(parcel.id);await get('nw-fit').click();
   for(const edge of ['e','w','n','s']){
    const {camera,rect}=await captureCameraFrame(),layout=nwAreaHandleLayout(nwRenderPlan(base.project),[parcel.id],camera,rect.width,rect.height),h=layout.handles.find(h=>h.edge===edge),grip=nwAxisScaleGrip(layout,h,camera,rect.width,rect.height);
    const from={x:rect.x+h.x,y:rect.y+h.y},to={x:rect.x+grip.center.x+(h.x-grip.center.x)*.5,y:rect.y+grip.center.y+(h.y-grip.center.y)*.5};
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:4});await page.mouse.up();
    assert(await get('nw-apply').isEnabled(),'axis grip '+edge+' should review');assert.deepEqual(await snap(),base);
    const label=await get('nw-preview-label').textContent();assert.match(label,/boundary expansion/);
    const effects=await get('nw-effects').textContent();await get('nw-map').focus();await page.keyboard.press('Escape');assert.deepEqual(await snap(),base);
    assert(effects.includes(parcel.id));
    await get('nw-pivot-mode').selectOption('center');
   }
   console.log('ROYAL_INSTRUMENTS_II_AXIS_SCALE '+JSON.stringify({browser:engine.name(),edgeGrips:4,exactApiEffects:true,immutable:true,cancel:true}));
   await get('nw-transform-guides').uncheck();
  }
  // Transformer I3a: actual automatic selection bounds and transient pivot.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot()),history=()=>page.evaluate(()=>window.Mappo.edit.history());
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Pivot Instruments',replace:true}));
   await get('nw-tool-select').click();await get('nw-transform-guides').check();await get('nw-pivot-mode').selectOption('center');
   await chooseKind('parcel');await get('nw-fit').click();
   const base=await snap(),hist=await history(),parcels=base.project.world.entities.filter(e=>e.kind==='parcel').slice(0,2),render=nwRenderPlan(base.project);
   const midpoint=e=>{const v=e.geometry.polygons[0].outer;return {x:v.reduce((n,p)=>n+p.x,0)/v.length,y:v.reduce((n,p)=>n+p.y,0)/v.length};};
   await page.evaluate(()=>{const ctx=document.getElementById('nw-map').getContext('2d'),stroke=ctx.strokeRect;window.__i3Bounds=[];ctx.strokeRect=function(x,y,w,h){if(this.strokeStyle==='#087b83'&&this.getLineDash().length)window.__i3Bounds.push({x,y,w,h});return stroke.call(this,x,y,w,h);};window.__restoreI3=()=>{ctx.strokeRect=stroke;delete window.__i3Bounds;delete window.__restoreI3;};});
   let frame=await captureCameraFrame(),at=nwFramePoint(frame,midpoint(parcels[0]));
   await page.mouse.click(at.x,at.y);assert.equal(await get('nw-selected-id').textContent(),parcels[0].id);
   assert(await page.evaluate(()=>window.__i3Bounds.length>0));
   frame=await captureCameraFrame();at=nwFramePoint(frame,midpoint(parcels[1]));
   await page.keyboard.down('Shift');await page.mouse.click(at.x,at.y);await page.keyboard.up('Shift');
   assert.equal(await get('nw-selection-count').textContent(),'2 selected');
   frame=await captureCameraFrame();const group=nwAreaHandleLayout(render,parcels.map(e=>e.id),frame.camera,frame.rect.width,frame.rect.height),bounds=await page.evaluate(()=>window.__i3Bounds.at(-1));
   assert(Math.abs(bounds.w-(group.bounds.right-group.bounds.left))<.1);assert(Math.abs(bounds.h-(group.bounds.bottom-group.bounds.top))<.1);
   await page.evaluate(()=>{window.__i3Bounds=[];});
   await page.mouse.click(frame.rect.x+4,frame.rect.y+4);assert.equal(await get('nw-selection-count').textContent(),'0 selected');
   assert.equal(await page.evaluate(()=>window.__i3Bounds.length),0);
   await chooseEntity(parcels[0].id);frame=await captureCameraFrame();
   const layout=nwAreaHandleLayout(render,[parcels[0].id],frame.camera,frame.rect.width,frame.rect.height),pivot=nwFramePoint(frame,layout.pivot);
   const getPivot=async()=>({x:Number(await get('nw-pivot-x').inputValue()),y:Number(await get('nw-pivot-y').inputValue())});
   await page.mouse.move(pivot.x,pivot.y);await page.mouse.down();await page.mouse.move(pivot.x+20,pivot.y-15,{steps:4});await page.mouse.up();
   assert.equal(await get('nw-pivot-mode').inputValue(),'custom');const custom=await getPivot();
   assert(Math.abs(custom.x-layout.pivot.x-20/frame.camera.zoom)<.01);assert(Math.abs(custom.y-layout.pivot.y-15/frame.camera.zoom)<.01);
   assert.deepEqual(await snap(),base);assert.deepEqual(await history(),hist);assert(!(await get('nw-apply').isEnabled()));
   frame=await captureCameraFrame();at=nwFramePoint(frame,custom);
   await page.mouse.move(at.x,at.y);await page.mouse.down();await page.mouse.move(at.x-12,at.y+9,{steps:4});await get('nw-map').focus();await page.keyboard.press('Escape');await page.mouse.up();
   assert.deepEqual(await getPivot(),custom);assert.deepEqual(await snap(),base);assert.deepEqual(await history(),hist);
   frame=await captureCameraFrame();at=nwFramePoint(frame,custom);await page.mouse.dblclick(at.x,at.y);
   assert.equal(await get('nw-pivot-mode').inputValue(),'center');assert.deepEqual(await snap(),base);assert.deepEqual(await history(),hist);
   await page.evaluate(()=>window.__restoreI3());
   await get('nw-transform-guides').uncheck();
   console.log('ROYAL_INSTRUMENTS_II_PIVOT '+JSON.stringify({browser:engine.name(),firstClick:true,groupBounds:true,emptyDeselection:true,drag:true,escape:true,doubleClickReset:true,worldAndHistoryUnchanged:true}));
  }
  // Royal Precision: exact numeric axes share the mounted API contract.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Precision',replace:true}));
   const base=await snap(),building=base.project.world.entities.find(e=>e.kind==='building');
   await chooseKind('building');await chooseEntity(building.id);await get('nw-tool-select').click();await get('nw-pivot-mode').selectOption('center');
   const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX:.5,factorY:.75,axisSpace:'local'};
   const expected=await page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q);a.edit.cancel(r.reviewId);return r;},q);
   await get('nw-scale-space').selectOption('local');await get('nw-scale-x').fill('0.5');await get('nw-scale-y').fill('0.75');await get('nw-axis-scale').click();
   assert(await get('nw-apply').isEnabled());assert.match(await get('nw-preview-label').textContent(),/local axes/);
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(expected.effects));assert.deepEqual(await snap(),base);
   await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();assert.equal(after.revision,base.revision+1);
   await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,after.project);
   const parcel=base.project.world.entities.find(e=>e.kind==='parcel');await chooseKind('parcel');await chooseEntity(parcel.id);
   assert.equal(await get('nw-selected-id').textContent(),parcel.id);
   assert.equal(await get('nw-selected-kind').textContent(),'parcel');
   assert.equal(await get('nw-scale-space').inputValue(),'world');
   // HTML option disabledness is distinct from the owning select's enabled
   // state. Read the actual native option property, attribute and CSS state;
   // locator.isDisabled() is not a reliable probe for an individual option.
   assert(await get('nw-scale-space').isEnabled());
   const localOption=await get('nw-scale-space').locator('option[value=local]').evaluate(o=>({disabled:o.disabled,attribute:o.hasAttribute('disabled'),css:o.matches(':disabled'),selected:o.selected}));
   assert.deepEqual(localOption,{disabled:true,attribute:true,css:true,selected:false});
   console.log('ROYAL_INSTRUMENTS_II_PRECISION '+JSON.stringify({browser:engine.name(),numericLocal:true,exactApiEffects:true,history:true,unsupportedLocalGuard:true}));
  }
  // I4: integrated real pointer gestures on already qualified seed-42 worlds.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const applyApi=async q=>page.evaluate(q=>{const a=window.Mappo,r=a.edit.preview(q,q.operation==='building-ring-add'?a.edit.vertexReference():undefined);a.edit.apply(r.reviewId,r.effects.map(e=>e.id));return a.world.getSnapshot();},q);
   const inspectApi=async q=>page.evaluate(q=>{const a=window.Mappo;try{const r=a.edit.preview(q);a.edit.cancel(r.reviewId);return {review:r};}catch(e){return {diagnostic:e.diagnostic};}},q);
   const actualReview=async()=>({label:await get('nw-preview-label').textContent(),effects:await get('nw-effects').textContent()});
   // The advanced control is inside a collapsed native details element,
   // not directly exposed by entering advanced mode. Preserve its prior
   // presentation state, then give the camera handles room at both sizes.
   const focusForGrip=async()=>{
    assert(await get('nw-transform-guides').isVisible());await get('nw-transform-guides').check();
    assert(await get('nw-transform-guides').isChecked());
    const admin=get('nw-administration'),wasOpen=await admin.evaluate(e=>e.open);
    if(!wasOpen)await admin.locator(':scope > summary').click();
    assert(await get('nw-focus-selection').isVisible());
    await get('nw-focus-selection').click();
    if(!wasOpen)await admin.locator(':scope > summary').click();
    await get('nw-zoom-out').click();await get('nw-zoom-out').click();
   };
   // Ordinary building grips now expand boundaries. Courtyard grips retain
   // whole-footprint local affine resize; use that real supported gesture,
   // including its opposite-edge anchor, and verify both outer and hole rings.
   await page.evaluate(()=>window.Mappo.world.generate({preset:'medium',seed:42,name:'Grand Transformer Inspection',replace:true}));
   const initial=await snap(),id=initial.project.world.entities.find(e=>e.kind==='building').id;
   const original=initial.project.world.entities.find(e=>e.id===id),outer=original.geometry.polygons[0].outer;
   const x=Math.min(...outer.map(p=>p.x)),y=Math.min(...outer.map(p=>p.y)),w=Math.max(...outer.map(p=>p.x))-x,height=Math.max(...outer.map(p=>p.y))-y;
   const points=[{x:x+w*.25,y:y+height*.25},{x:x+w*.25,y:y+height*.5},{x:x+w*.5,y:y+height*.5},{x:x+w*.5,y:y+height*.25}];
   await applyApi({operation:'building-ring-add',targetId:id,polygonIndex:0,points});
   await applyApi({operation:'rotate',targetIds:[id],angleDegrees:90});
   if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
   await chooseKind('building');await chooseEntity(id);await get('nw-tool-select').click();
   assert(await get('nw-transform-guides').isVisible());await get('nw-transform-guides').check();
   assert(await get('nw-transform-guides').isChecked());
   const states=[(await snap()).project],trials=[];
   assert.equal(states[0].world.entities.find(e=>e.id===id).geometry.transform.rotation,Math.PI/2);
   for(const viewport of [{width:1920,height:1080},{width:2560,height:720}]){
    await page.setViewportSize(viewport);
    const base=await snap(),building=base.project.world.entities.find(e=>e.id===id),angle=building.geometry.transform.rotation;
    const render=nwRenderPlan(base.project),pivot=nwAreaHandleLayout(render,[id],{x:0,y:0,zoom:1},1000,600).pivot;
    const probeCamera={x:0,y:0,zoom:1},probeLayout=nwLocalScaleLayout(render,[id],probeCamera,1000,600,angle,pivot,true);
    assert.equal(building.geometry.polygons[0].holes.length,1);
    // Choose a bounded admitted shrink from real public reviews. A valid
    // route is not assumed for every axis; report refusal causes honestly.
    let candidate=null;const refusals=[];
    for(const [edge,fx,fy] of [['e',.75,1],['n',1,.75],['e',.5,1],['n',1,.5],['e',.9,1],['n',1,.9]]){
     const probeGrip=nwAxisScaleGrip(probeLayout,probeLayout.handles.find(h=>h.edge===edge),probeCamera,1000,600,false);
     assert(probeGrip?.localFrame);
     const q={operation:'scale',mode:'resize',targetIds:[id],factorX:fx,factorY:fy,axisSpace:'local',pivot:probeGrip.pivot};
     const probe=await inspectApi(q);
     assert.deepEqual(await snap(),base);
     if(probe.review){candidate={edge,fx,fy,pivot:probeGrip.pivot};break;}
     refusals.push({edge,fx,fy,code:probe.diagnostic?.code});
    }
    assert(candidate,'No admissible rotated local shrink: '+JSON.stringify(refusals));
    await get('nw-scale-space').selectOption('local');await get('nw-pivot-mode').selectOption('custom');
    await get('nw-pivot-x').fill(String(pivot.x));await get('nw-pivot-y').fill(String(pivot.y));
    await focusForGrip();
    const frame=await captureCameraFrame(),{camera,rect}=frame,layout=nwLocalScaleLayout(render,[id],camera,rect.width,rect.height,angle,pivot,true);
    const h=layout.handles.find(h=>h.edge===candidate.edge),grip=nwAxisScaleGrip(layout,h,camera,rect.width,rect.height,false);
    assert(grip&&grip.localFrame);assert(Math.hypot(grip.pivot.x-candidate.pivot.x,grip.pivot.y-candidate.pivot.y)<1e-8);
    const p=nwFramePoint(frame,grip.pivot),from={x:rect.x+h.x,y:rect.y+h.y},factor=candidate.edge==='e'?candidate.fx:candidate.fy,to={x:p.x+(from.x-p.x)*factor,y:p.y+(from.y-p.y)*factor};
    assert(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',from),'local grip is obscured');
    await page.mouse.move(from.x,from.y);await page.mouse.down();await page.mouse.move(to.x,to.y,{steps:5});
    await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('local axes'));
    assert.deepEqual(await snap(),base);await page.mouse.up();
    assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
    const displayed=await actualReview();assert.match(displayed.label,/local axes/);
    const fx=Number(await get('nw-scale-x').inputValue()),fy=Number(await get('nw-scale-y').inputValue());
    assert(Math.abs(fx-candidate.fx)<.025&&Math.abs(fy-candidate.fy)<.025);
    const exact={operation:'scale',mode:'resize',targetIds:[id],factorX:fx,factorY:fy,axisSpace:'local',pivot:grip.pivot};
    // Commit the actual gesture, then independently replay the same exact
    // request from undo-restored geometry and compare full accepted state.
    await get('nw-map').focus();await page.keyboard.press('e');const after=await snap();
    assert.equal(after.revision,base.revision+1);nwValidateRelationships(after.project,nwCreateStructureMeter());
    const next=after.project.world.entities.find(e=>e.id===id);
    assert.equal(next.geometry.transform.rotation,angle);
    assert.equal(next.geometry.polygons.length,building.geometry.polygons.length);
    for(let pi=0;pi<building.geometry.polygons.length;pi++){
     const beforePolygon=building.geometry.polygons[pi],afterPolygon=next.geometry.polygons[pi];
     assert.equal(afterPolygon.holes.length,beforePolygon.holes.length);
     const oldRings=[beforePolygon.outer,...beforePolygon.holes],newRings=[afterPolygon.outer,...afterPolygon.holes];
     for(let ri=0;ri<oldRings.length;ri++){
      assert.equal(newRings[ri].length,oldRings[ri].length);
      for(let i=0;i<oldRings[ri].length;i++){
       const v=oldRings[ri][i],z=newRings[ri][i];assert(Math.hypot(z.x-v.x*fx,z.y-v.y*fy)<1e-8);
      }
     }
    }
    await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);
    const replay=await inspectApi(exact);assert(replay.review,JSON.stringify(replay.diagnostic));assert.equal(displayed.effects,nwExpectedEffectText(replay.review.effects));
    assert.deepEqual((await applyApi(exact)).project,after.project);
    states.push(after.project);trials.push({viewport,edge:candidate.edge,factorX:fx,factorY:fy,pivot:grip.pivot,courtyard:true,refusals});
    await page.screenshot({path:new URL(engine.name()+'-transformer-local-'+viewport.width+'.png',dir).pathname});
   }
   for(let i=states.length-2;i>=0;i--){await get('nw-undo').click();assert.deepEqual((await snap()).project,states[i]);}
   for(let i=1;i<states.length;i++){await get('nw-redo').click();assert.deepEqual((await snap()).project,states[i]);}
   const accepted=await snap(),archive=await readCameraArchive();assert.deepEqual(nwCanonicalWorldBytes(archive.project),nwCanonicalWorldBytes(accepted.project));
   await get('nw-open').setInputFiles({name:'transformer-inspection.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(archive))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
   assert.deepEqual(nwCanonicalWorldBytes((await snap()).project),nwCanonicalWorldBytes(accepted.project));
   await applyApi({operation:'policy',targetId:id,kind:'lock',aspect:'geometry',enabled:true});
   await chooseKind('building');await chooseEntity(id);
   assert(await get('nw-tool-select').isEnabled(),'protected geometry must not disable editor');
   const locked=await snap(),refused=await inspectApi({operation:'scale',mode:'resize',targetIds:[id],factorX:.9,factorY:1,axisSpace:'local'});
   assert.equal(refused.diagnostic?.code,'AUTHORITY_RESTRICTION');assert.deepEqual(await snap(),locked);
   console.log('TRANSFORMER_I4_LOCAL '+JSON.stringify({browser:engine.name(),trials,repeat:true,apiParity:true,history:true,archive:true,protected:true}));
   // Connected road rotation: same accepted 1-degree fixture as the
   // earlier Road Rotation Then Move regression, now through a real grip.
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Transformer road grip',replace:true}));
   const roadBase=await snap(),road=roadBase.project.world.entities.find(e=>e.kind==='road'),q={operation:'rotate',targetIds:[road.id],angleDegrees:1,allowClearance:false};
   const expected=await inspectApi(q);assert(expected.review,JSON.stringify(expected.diagnostic));
   await chooseKind('road');await chooseEntity(road.id);await get('nw-tool-select').click();
   await get('nw-pivot-mode').selectOption('center');await get('nw-rotation-clearance').uncheck();
   await get('nw-angle-snap').selectOption('increment');await get('nw-angle-step').fill('1');await get('nw-angle-tolerance').fill('0.5');
   await focusForGrip();
   const {camera,rect}=await captureCameraFrame(),layout=nwAreaHandleLayout(nwRenderPlan(roadBase.project),[road.id],camera,rect.width,rect.height),center=layout.handles[0];
   // Choose the largest reachable lever arm; sample a larger initial
   // movement to cross the pointer threshold, then settle at one degree.
   const handles=layout.handles.filter(h=>h.kind==='rotate'&&h.x>5&&h.y>5&&h.x<rect.width-5&&h.y<rect.height-5).sort((a,b)=>Math.hypot(b.x-center.x,b.y-center.y)-Math.hypot(a.x-center.x,a.y-center.y));
   let h=null;for(const v of handles)if(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.id==='nw-map',{x:rect.x+v.x,y:rect.y+v.y})){h=v;break;}
   assert(h,'No reachable road rotation handle');
   const v={x:h.x-center.x,y:h.y-center.y},radius=Math.hypot(v.x,v.y);
   assert(radius>120,'Insufficient pointer lever arm for one-degree road rotation: '+radius);
   const point=degrees=>{const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x:rect.x+center.x+c*v.x+s*v.y,y:rect.y+center.y-s*v.x+c*v.y};};
   const start={x:rect.x+h.x,y:rect.y+h.y},overshoot=point(5),end=point(1);
   await page.mouse.move(start.x,start.y);await page.mouse.down();await page.mouse.move(overshoot.x,overshoot.y,{steps:3});await page.mouse.move(end.x,end.y,{steps:3});await page.mouse.up();
   assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
   assert.equal(Number(await get('nw-angle').inputValue()),1);
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(expected.review.effects));assert.deepEqual(await snap(),roadBase);
   await get('nw-map').focus();await page.keyboard.press('e');const roadAfter=await snap();nwValidateRelationships(roadAfter.project,nwCreateStructureMeter());assert.equal(roadAfter.revision,roadBase.revision+1);
   await get('nw-undo').click();assert.deepEqual((await snap()).project,roadBase.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,roadAfter.project);
   await page.screenshot({path:new URL(engine.name()+'-transformer-road.png',dir).pathname});
   console.log('TRANSFORMER_I4_ROAD '+JSON.stringify({browser:engine.name(),angle:1,exactApiEffects:true,relationships:true,history:true}));
  }
  // Liberation: actual inspector commands, reviewed service, archive and history.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   await page.evaluate(()=>window.Mappo.world.generate({preset:'small',seed:42,name:'Royal Liberation',replace:true}));
   await get('nw-tool-select').click();const base=await snap(),building=base.project.world.entities.find(e=>e.kind==='building'),id=building.id;
   await chooseKind('building');await chooseEntity(id);
   const disconnect=page.locator('[data-nw-access-service="access-disconnect"]'),reconnect=page.locator('[data-nw-access-service="access-reconnect"]');
   const detailPanel=get('nw-details').locator('..');
   if(!await detailPanel.evaluate(e=>e.open))await detailPanel.locator(':scope > summary').click();
   assert(await disconnect.isVisible());assert.match(await get('nw-details').textContent(),/Pedestrian accessConnected/);
   // Programmatic API review proves the same mounted path before the
   // inspector gesture. Use the canonical accepted-state API only.
   const expected=await page.evaluate(id=>{const a=window.Mappo,r=a.edit.preview({operation:'access-disconnect',targetId:id});a.edit.cancel(r.reviewId);return r;},id);
   await disconnect.click();assert(await get('nw-apply').isEnabled());assert(await disconnect.isDisabled());
   assert.equal(await get('nw-effects').textContent(),nwExpectedEffectText(expected.effects));assert.deepEqual(await snap(),base);
   await get('nw-map').focus();await page.keyboard.press('e');
   const off=await snap();assert(!off.project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===id));assert.deepEqual(off.project.world.entities.find(e=>e.id===id),building);
   assert.match(await get('nw-details').textContent(),/Disconnected/);assert(await reconnect.isVisible());assert(await reconnect.isEnabled());
   const archive=await readCameraArchive();assert.deepEqual(nwCanonicalWorldBytes(archive.project),nwCanonicalWorldBytes(off.project));
   await reconnect.click();assert(await get('nw-apply').isEnabled());await get('nw-map').focus();await page.keyboard.press('e');const on=await snap();
   assert(on.project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===id));assert.match(await get('nw-details').textContent(),/Pedestrian accessConnected/);
   await get('nw-undo').click();assert(!(await snap()).project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===id));
   await get('nw-redo').click();assert.deepEqual((await snap()).project,on.project);
   await get('nw-open').setInputFiles({name:'disconnected.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(archive))});
   await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');assert.deepEqual(nwCanonicalWorldBytes((await snap()).project),nwCanonicalWorldBytes(off.project));
   console.log('ACCESS_LIBERATION '+JSON.stringify({browser:engine.name(),inspector:true,exactEffects:true,disconnect:true,reconnect:true,history:true,archive:true}));
  }
  }
  if(cohort!=='core'){
  // R3: actual mounted1,024-building editor. Never call private host setup.
  {
   const snap=()=>page.evaluate(()=>window.Mappo.world.getSnapshot());
   const canonical=project=>{const m=nwCreateStructureMeter();return withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));};
   const expose=async id=>get(id).evaluate(e=>{for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;});
   const click=async id=>{await expose(id);await get(id).click();};
   const timed=async(run)=>{const start=performance.now();const value=await run();return {value,ms:performance.now()-start};};
   await page.setViewportSize({width:1600,height:900});
   if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();
   await click('nw-pref-reset');await get('nw-auto-commit-gesture').uncheck();
   await expose('nw-nudge-step');await get('nw-nudge-step').fill('1');await get('nw-live-snap').check();await get('nw-grid-step').fill('1');await get('nw-geometry-snap').selectOption('off');await get('nw-drag-axis').selectOption('free');
   await get('nw-unified').check();await get('nw-adaptive').uncheck();await get('nw-reconstruct').uncheck();
   // Operation10: isolated real clipboard controls and mouse placement.
   // Public API reads supply evidence; no API call performs a copy here.
   const qualifyClipboard=async(input,columns)=>{
    const viewport=columns===1?{width:1920,height:1080}:{width:2560,height:720};await page.setViewportSize(viewport);
    const priorImport=(await snap()).revision;
    await get('nw-open').setInputFiles({name:'clipboard1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(input.bytes)});
    await page.waitForFunction(revision=>window.Mappo.world.getSnapshot().revision>revision&&document.getElementById('nw-status').textContent==='Native archive opened',priorImport);
    await get('nw-tool-select').click();
    if(await get('nw-all-controls').getAttribute('aria-expanded')==='true')await get('nw-all-controls').click();
    await chooseKind('building');await chooseEntity(input.requests.copy.targetIds[0]);await get('nw-tool-groups').click();
    for(const id of ['nw-copy','nw-paste','nw-paste-map','nw-copy-dx','nw-copy-dy','nw-copy-mode'])assert(await get(id).isVisible(),id+' must be reachable in Groups');
    assert(await get('nw-paste').isDisabled());await get('nw-copy-mode').selectOption('copy');await get('nw-copy-dx').fill(String(input.requests.copy.dx));await get('nw-copy-dy').fill('0');
    const initial=await snap(),source=initial.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),placements=[];
    assert.deepEqual(canonical(initial.project),canonical(input.document.project));
    await get('nw-copy').click();assert.match(await get('nw-clipboard-status').textContent(),/1 copied.*reusable/);assert(await get('nw-paste').isEnabled());assert.deepEqual(await snap(),initial);
    const lastWork=async(stage,revision)=>{
     const attempt=await page.evaluate(()=>window.Mappo.edit.lastAttempt());assert.equal(attempt.stage,stage);assert.equal(attempt.success,true);assert.equal(attempt.baseRevision,revision);assert.equal(attempt.work.limit,stage==='review'?2000000:4000000);assert(attempt.work.spent<=attempt.work.limit);return attempt.work;
    };
    const reviewIds=async()=>{const text=await get('nw-effects').textContent(),ids=[...new Set(text.match(/e:[a-f0-9]{32}:[1-9][0-9]*/g)||[])];assert.equal(ids.length,5,text);return ids;};
    const commitCopy=async(mode,before,reviewMs,reviewWork,expectedOffset,extra={})=>{
     assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());const expectedIds=await reviewIds();assert.deepEqual(await snap(),before);
     await get('nw-map').focus();const applied=await timed(()=>page.keyboard.press('e')),after=await snap(),applyWork=await lastWork('apply',before.revision);
     assert.equal(after.revision,before.revision+1);const oldIds=new Set([...before.project.world.entities,...before.project.world.relations].map(e=>e.id)),created=[...after.project.world.entities,...after.project.world.relations].filter(e=>!oldIds.has(e.id));
     assert.equal(created.length,5);assert.deepEqual(created.map(e=>e.id).sort(),expectedIds.sort());
     for(const kind of ['entities','relations'])for(const record of before.project.world[kind])assert.deepEqual(after.project.world[kind].find(e=>e.id===record.id),record);
     const building=created.find(e=>e.kind==='building');assert(building);assert.deepEqual(building.payload,source.payload);assert.deepEqual(building.geometry.polygons,source.geometry.polygons);assert.equal(building.geometry.transform.rotation,source.geometry.transform.rotation);
     const actualOffset={dx:building.geometry.transform.x-source.geometry.transform.x,dy:building.geometry.transform.y-source.geometry.transform.y};
     assert(Math.abs(actualOffset.dx-expectedOffset.dx)<=expectedOffset.tolerance&&Math.abs(actualOffset.dy-expectedOffset.dy)<=expectedOffset.tolerance,JSON.stringify({mode,actualOffset,expectedOffset}));
     assert(after.project.world.relations.some(e=>e.kind==='access-binding'&&e.sourceId===building.id));assertUnitedRoadNetwork(after.project);canonical(after.project);
     assert(await get('nw-paste').isEnabled());assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
     placements.push({mode,reviewMs,applyMs:applied.ms,work:{review:reviewWork,apply:applyWork},ids:created.map(e=>e.id),actualOffset,expectedOffset,sourcePreserved:true,access:true,...extra});return after;
    };
    // First revision's first Review includes automatic baseline preparation.
    const beforeFirst=await snap(),historyBefore=await page.evaluate(()=>window.Mappo.edit.history()),firstReview=await timed(()=>get('nw-paste').click());assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await lastWork('review',beforeFirst.revision);
    await get('nw-cancel').click();assert.deepEqual(await snap(),beforeFirst);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),historyBefore);assert(await get('nw-paste').isEnabled());
    const numericReview=await timed(()=>get('nw-paste').click()),numericWork=await lastWork('review',beforeFirst.revision);
    const first=await commitCopy('numeric',beforeFirst,numericReview.ms,numericWork,{dx:input.requests.copy.dx,dy:0,tolerance:0},{firstReviewMs:firstReview.ms});
    // Focus the unchanged source through the visible inspector command,then
    // give the second destination room. Resample after every layout change.
    await chooseEntity(source.id);assert(await get('nw-inspector-focus').isVisible());await get('nw-inspector-focus').click();
    for(let i=0;i<7;i++)await get('nw-zoom-out').click();
    const polygons=nwGeometryWorldPolygons(source,nwCreateStructureMeter()),vertices=polygons.flatMap(p=>p.outer),anchor={x:(Math.min(...vertices.map(p=>p.x))+Math.max(...vertices.map(p=>p.x)))/2,y:(Math.min(...vertices.map(p=>p.y))+Math.max(...vertices.map(p=>p.y)))/2};
    const wanted={dx:input.requests.copy.dx+24,dy:0},destination={x:anchor.x+wanted.dx,y:anchor.y};
    const pointer=async()=>{
     const frame=await captureCameraFrame(),point=nwFramePoint(frame,destination);assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='nw-map',point),'Clipboard destination obscured: '+JSON.stringify({viewport,point,rect:frame.rect,camera:frame.camera}));return {frame,point};
    };
    const beforeSecond=await snap(),secondHistory=await page.evaluate(()=>window.Mappo.edit.history());
    await get('nw-paste-map').click();let sample=await pointer();await page.mouse.move(sample.point.x,sample.point.y);
    await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE — paste'));assert(await get('nw-apply').isDisabled());assert.deepEqual(await snap(),beforeSecond);
    await page.keyboard.press('Escape');assert.deepEqual(await snap(),beforeSecond);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),secondHistory);assert(await get('nw-paste-map').isEnabled());
    await get('nw-paste-map').click();sample=await pointer();await page.mouse.move(sample.point.x,sample.point.y);await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE — paste'));assert.deepEqual(await snap(),beforeSecond);
    const stampReview=await timed(()=>page.mouse.click(sample.point.x,sample.point.y));assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.match(await get('nw-preview-label').textContent(),/REVIEW — paste/);
    const stampWork=await lastWork('review',beforeSecond.revision),second=await commitCopy('pointer',beforeSecond,stampReview.ms,stampWork,{...wanted,tolerance:1/sample.frame.camera.zoom+1e-7},{cameraZoom:sample.frame.camera.zoom});
    assert(placements[1].ids.every(id=>!placements[0].ids.includes(id)));
    // Both retained entries must replay through real toolbar controls.
    const allocation=second.project.world.allocation,allocated=p=>({...p,world:{...p.world,allocation}});
    await get('nw-undo').click();assert.deepEqual((await snap()).project,allocated(first.project));await get('nw-undo').click();assert.deepEqual((await snap()).project,allocated(initial.project));
    await get('nw-redo').click();assert.deepEqual((await snap()).project,allocated(first.project));await get('nw-redo').click();assert.deepEqual((await snap()).project,second.project);
    // Actual source keyboard edit invalidates clipboard;Undo restores it.
    await chooseEntity(source.id);await get('nw-tool-select').click();await get('nw-map').focus();await page.keyboard.press('w');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await page.keyboard.press('e');
    await get('nw-tool-groups').click();assert(await get('nw-paste').isDisabled());assert(await get('nw-paste-map').isDisabled());assert.match(await get('nw-clipboard-status').textContent(),/Copied source changed or missing/);
    await get('nw-undo').click();assert.deepEqual((await snap()).project,second.project);assert(await get('nw-paste').isEnabled());
    const save=await timed(async()=>{const pending=page.waitForEvent('download');await get('nw-save').click();const download=await pending;assert.equal(download.suggestedFilename(),'new-world.mappo.json');const path=await download.path();assert(path);return JSON.parse(await readFile(path,'utf8'));});assert.deepEqual(canonical(save.value.project),canonical(second.project));
    const beforeReopen=(await snap()).revision;
    await get('nw-open').setInputFiles({name:'clipboard-copies1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save.value))});await page.waitForFunction(revision=>window.Mappo.world.getSnapshot().revision>revision&&document.getElementById('nw-status').textContent==='Native archive opened',beforeReopen);
    assert.deepEqual(canonical((await snap()).project),canonical(second.project));await get('nw-tool-groups').click();assert(await get('nw-paste').isDisabled());assert(await get('nw-paste-map').isDisabled());assert.equal(await get('nw-clipboard-status').textContent(),'Clipboard empty');
    const result={version:1,viewport,placements,cancelReview:true,cancelStamp:true,twoCopyHistory:true,sourceChangeInvalidates:true,undoRestoresClipboard:true,saveReopen:true,replacementClears:true,saveMs:save.ms};
    console.log('ROYAL_COPY_CARAVAN_BROWSER '+JSON.stringify({browser:engine.name(),columns,...result}));
    await page.setViewportSize({width:1600,height:900});if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();await get('nw-tool-select').click();return result;
   };
   // Momentum10:32 accepted clipboard copies and all64 toolbar replays.
   // API reads observe actual UI actions;they never perform an edit here.
   const qualifyMomentum=async(input,columns)=>{
    const viewport=columns===1?{width:1920,height:1080}:{width:2560,height:720};await page.setViewportSize(viewport);
    const prior=(await snap()).revision;await get('nw-open').setInputFiles({name:'momentum1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(input.bytes)});
    await page.waitForFunction(revision=>window.Mappo.world.getSnapshot().revision>revision&&document.getElementById('nw-status').textContent==='Native archive opened',prior);
    await get('nw-tool-select').click();if(await get('nw-all-controls').getAttribute('aria-expanded')==='true')await get('nw-all-controls').click();
    await chooseKind('building');await chooseEntity(input.requests.copy.targetIds[0]);await get('nw-tool-groups').click();
    for(const id of ['nw-copy','nw-paste','nw-copy-dx','nw-copy-dy','nw-copy-mode'])assert(await get(id).isVisible());
    await get('nw-copy-mode').selectOption('copy');await get('nw-copy').click();
    const cohortStart=performance.now(),witness=await nwInstallSnapshotWitness(page);
    const initial=await witness.capture('state0',true),source=initial.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]),copyRows=[],replayRows=[];let previous=initial;
    const history=()=>page.evaluate(()=>window.Mappo.edit.history());assert.equal((await history()).undo,0);
    const offset=i=>{const tile=Math.floor(i/3);return {dx:input.requests.copy.dx+(i%3)*24+(tile%columns)*200,dy:Math.floor(tile/columns)*64};};
    const lastWork=async(stage,revision)=>{const a=await page.evaluate(()=>window.Mappo.edit.lastAttempt());assert.equal(a.stage,stage);assert.equal(a.success,true);assert.equal(a.baseRevision,revision);assert.equal(a.work.limit,stage==='review'?2000000:4000000);assert(a.work.spent<=a.work.limit);return a.work;};
    const ids=new Set([...initial.project.world.entities,...initial.project.world.relations].map(e=>e.id));
    for(let i=0;i<32;i++){
     const wanted=offset(i);await get('nw-copy-dx').fill(String(wanted.dx));await get('nw-copy-dy').fill(String(wanted.dy));
     const before=await witness.capture('before'),review=await timed(()=>get('nw-paste').click());assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.equal((await witness.unchanged('before')).exact,true);
     const reviewWork=await lastWork('review',before.revision),effects=await get('nw-effects').textContent(),expectedIds=[...new Set(effects.match(/e:[a-f0-9]{32}:[1-9][0-9]*/g)||[])];assert.equal(expectedIds.length,5,effects);
     await get('nw-map').focus();const apply=await timed(()=>page.keyboard.press('e')),after=await witness.capture('state'+(i+1),true),applyWork=await lastWork('apply',before.revision);assert.equal(after.revision,before.revision+1);
     const created=[...after.project.world.entities,...after.project.world.relations].filter(e=>!ids.has(e.id));assert.equal(created.length,5);assert.deepEqual(created.map(e=>e.id).sort(),expectedIds.sort());for(const e of created)ids.add(e.id);
     for(const kind of ['entities','relations']){const byId=new Map(after.project.world[kind].map(e=>[e.id,e]));for(const e of previous.project.world[kind])assert.deepEqual(byId.get(e.id),e);}
     previous=after;
     const building=created.find(e=>e.kind==='building');assert(building);assert.deepEqual(building.payload,source.payload);assert.deepEqual(building.geometry,{...source.geometry,transform:{...source.geometry.transform,x:source.geometry.transform.x+wanted.dx,y:source.geometry.transform.y+wanted.dy}});assert(after.project.world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===building.id));
     const retained=await history();assert.equal(retained.undo,i+1);assert.equal(retained.redo,0);assert.equal(retained.limit,32);assert.equal(retained.byteLimit,16777216);assert(retained.bytes<=retained.byteLimit);
     assert(await get('nw-paste').isEnabled());assert.match(await get('nw-clipboard-status').textContent(),/reusable/);
     copyRows.push({step:i+1,offset:wanted,reviewMs:review.ms,applyMs:apply.ms,reviewWork,applyWork,createdIds:created.map(e=>e.id),history:retained});
     if((i+1)%8===0)console.log('BROWSER_ENDURANCE_PROGRESS '+JSON.stringify({browser:engine.name(),columns,stage:'copy',completed:i+1,total:32}));
    }
    const final=await snap(),retained=await history();assert.equal(final.project.world.entities.filter(e=>e.kind==='building').length,1056);assertUnitedRoadNetwork(final.project);canonical(final.project);
    const next=offset(32);await get('nw-copy-dx').fill(String(next.dx));await get('nw-copy-dy').fill(String(next.dy));await get('nw-paste').click();assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());await get('nw-cancel').click();assert.deepEqual(await snap(),final);assert.deepEqual(await history(),retained);

    for(const direction of ['undo','redo'])for(let i=0;i<32;i++){
     const step=direction==='undo'?31-i:i+1;assert(await get('nw-'+direction).isEnabled());const action=await timed(()=>get('nw-'+direction).click());assert.equal((await witness.project('state'+step,'state32')).exact,true);
     const h=await history();assert.equal(h.undo,step);assert.equal(h.redo,32-step);assert.equal(h.bytes,retained.bytes);replayRows.push({direction,step,ms:action.ms,exact:true,history:h});
     if((i+1)%16===0)console.log('BROWSER_ENDURANCE_PROGRESS '+JSON.stringify({browser:engine.name(),columns,stage:direction,completed:i+1,total:32}));
    }
    assert(await get('nw-redo').isDisabled());assert.deepEqual((await snap()).project,final.project);
    const save=await timed(async()=>{const pending=page.waitForEvent('download');await get('nw-save').click();const download=await pending;assert.equal(download.suggestedFilename(),'new-world.mappo.json');const path=await download.path();assert(path);return JSON.parse(await readFile(path,'utf8'));});assert.deepEqual(canonical(save.value.project),canonical(final.project));
    const reopen=(await snap()).revision;await get('nw-open').setInputFiles({name:'momentum32.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save.value))});await page.waitForFunction(revision=>window.Mappo.world.getSnapshot().revision>revision&&document.getElementById('nw-status').textContent==='Native archive opened',reopen);
    assert.deepEqual(canonical((await snap()).project),canonical(final.project));const cleared=await history();assert.equal(cleared.undo,0);assert.equal(cleared.redo,0);assert.equal(cleared.bytes,0);assert.equal(await get('nw-clipboard-status').textContent(),'Clipboard empty');
    const summarize=values=>{const v=[...values].sort((a,b)=>a-b);return {samples:v.length,min:v[0],median:(v[(v.length-1)>>1]+v[v.length>>1])/2,max:v.at(-1)};};
    const timing={review:summarize(copyRows.map(r=>r.reviewMs)),apply:summarize(copyRows.map(r=>r.applyMs)),undo:summarize(replayRows.filter(r=>r.direction==='undo').map(r=>r.ms)),redo:summarize(replayRows.filter(r=>r.direction==='redo').map(r=>r.ms))};
    const result={version:1,input:'clipboard-controls',viewport,baseOffset:{dx:input.requests.copy.dx,dy:0},initialBuildings:1024,finalBuildings:1056,copies:32,copyRows,replayRows,timing,history:retained,cancelPreserves:true,allocationPreserved:true,sourcePreserved:true,exactReplay:true,saveReopen:true,replacementClears:true,saveMs:save.ms};
    const overhead={browser:engine.name(),columns,cohortMs:performance.now()-cohortStart,actionMs:copyRows.reduce((n,r)=>n+r.reviewMs+r.applyMs,0)+replayRows.reduce((n,r)=>n+r.ms,0),rows:witness.rows};
    await writeFile(new URL(engine.name()+'-overhead-'+columns+'.json',dir),JSON.stringify(overhead,null,2)+'\n');
    console.log('BROWSER_HARNESS_OVERHEAD '+JSON.stringify({...overhead,rows:undefined,calls:witness.rows.length,fullReturns:witness.rows.filter(r=>r.full).length,fullBytesReturned:witness.rows.filter(r=>r.full).reduce((n,r)=>n+r.snapshotBytes,0),compactBytesAvoided:witness.rows.filter(r=>!r.full).reduce((n,r)=>n+r.snapshotBytes,0),browserMs:witness.rows.reduce((n,r)=>n+r.browserMs,0),hostMs:witness.rows.reduce((n,r)=>n+r.hostMs,0),snapshotMs:witness.rows.reduce((n,r)=>n+r.snapshotMs,0),comparisonMs:witness.rows.reduce((n,r)=>n+r.compareMs,0),byteCountMs:witness.rows.reduce((n,r)=>n+r.byteCountMs,0),transferAndSchedulingMs:witness.rows.reduce((n,r)=>n+r.hostMs-r.browserMs,0),otherMs:overhead.cohortMs-overhead.actionMs-witness.rows.reduce((n,r)=>n+r.hostMs,0)}));
    console.log('ROYAL_MOMENTUM_BROWSER '+JSON.stringify({browser:engine.name(),columns,history:retained,timing,copies:32,exactReplay:true,saveReopen:true}));
    await page.setViewportSize({width:1600,height:900});if(await get('nw-all-controls').getAttribute('aria-expanded')!=='true')await get('nw-all-controls').click();await get('nw-tool-select').click();return result;
   };
   for(const columns of [1,4]){
    const input=unitedCityFixture(128,{columns,admission:'grid'}),times={},operations=[];
    const open=await timed(async()=>{
     const priorImport=(await snap()).revision;
     await get('nw-open').setInputFiles({name:'ratification1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(input.bytes)});
     await page.waitForFunction(revision=>window.Mappo.world.getSnapshot().revision>revision&&document.getElementById('nw-status').textContent==='Native archive opened',priorImport);
    });times.open=open.ms;
    const base=await snap();assert.equal(base.project.world.entities.filter(e=>e.kind==='building').length,1024);assert.deepEqual(canonical(base.project),canonical(input.document.project));
    const first=base.project.world.entities.find(e=>e.id===input.requests.move.targetId),offset={x:127%columns*200,y:Math.floor(127/columns)*64};
    const last=base.project.world.entities.find(e=>e.kind==='building'&&e.geometry.transform.x===first.geometry.transform.x+offset.x&&e.geometry.transform.y===first.geometry.transform.y+offset.y);assert(last);
    for(const target of [first,last]){
     await chooseKind('building');await chooseEntity(target.id);await click('nw-focus-selection');await get('nw-zoom-out').click();await get('nw-zoom-out').click();
     const frame=await captureCameraFrame(),point=nwFramePoint(frame,{x:target.geometry.transform.x+1,y:target.geometry.transform.y+1});
     assert(await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.id==='nw-map',point),'ratification building must be visible');
     await get('nw-clear').click();const picking=await timed(async()=>{await page.mouse.move(point.x,point.y);await page.waitForFunction(()=>document.getElementById('nw-hover').textContent.includes('Hover: building'));await page.mouse.click(point.x,point.y);});
     assert.equal(await get('nw-selected-id').textContent(),target.id);assert.deepEqual((await snap()).project,base.project);
     // Real visual drag: accepted geometry stays fixed through pointer samples.
     await get('nw-map').focus();await page.keyboard.down('q');await page.mouse.move(point.x,point.y);await page.mouse.down();
     const drag=await timed(async()=>{await page.mouse.move(point.x,point.y-frame.camera.zoom,{steps:6});await page.waitForFunction(()=>document.getElementById('nw-preview-label').textContent.startsWith('LIVE'));});
     assert.match(await get('nw-preview-label').textContent(),/unvalidated/);assert.deepEqual((await snap()).project,base.project);assert(await get('nw-apply').isDisabled());
     const release=await timed(async()=>{await page.mouse.up();await page.keyboard.up('q');assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());});
     assert.deepEqual((await snap()).project,base.project);await get('nw-cancel').click();assert.deepEqual((await snap()).project,base.project);
     operations.push({operation:'drag-cancel',target:target===first?'near':'far',pickingMs:picking.ms,visualDragMs:drag.ms,releaseReviewMs:release.ms,acceptedUnchanged:true});
    }
    // Pan and zoom are presentation-only; compare actual serialized camera.
    const cameraBefore=await captureCameraFrame(),r=cameraBefore.rect;
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down({button:'middle'});await page.mouse.move(r.x+r.width/2+30,r.y+r.height/2+20,{steps:4});await page.mouse.up({button:'middle'});
    const panned=await captureCameraFrame();assert(panned.camera.x!==cameraBefore.camera.x||panned.camera.y!==cameraBefore.camera.y);
    await get('nw-zoom-in').click();const cameraAfter=await captureCameraFrame();assert.notDeepEqual(cameraAfter.camera,cameraBefore.camera);assert.deepEqual((await snap()).project,base.project);
    // Numeric review + Cancel, then keyboard direct movement + E commit.
    await chooseKind('building');await chooseEntity(first.id);await expose('nw-dx');await get('nw-dx').fill('1');await get('nw-dy').fill('0');
    const numeric=await timed(()=>get('nw-preview').click());assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual((await snap()).project,base.project);await get('nw-cancel').click();operations.push({operation:'numeric-cancel',ms:numeric.ms,acceptedUnchanged:true});
    await get('nw-map').focus();const keyboard=await timed(()=>page.keyboard.press('w'));assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());
    const apply=await timed(()=>page.keyboard.press('e')),moved=await snap(),movedBuilding=moved.project.world.entities.find(e=>e.id===first.id);
    assert.equal(movedBuilding.geometry.transform.y,first.geometry.transform.y+1);assert.equal(movedBuilding.geometry.transform.x,first.geometry.transform.x);assertUnitedRoadNetwork(moved.project);canonical(moved.project);
    const undo=await timed(()=>get('nw-undo').click());assert.deepEqual((await snap()).project,base.project);
    const redo=await timed(()=>get('nw-redo').click());assert.deepEqual((await snap()).project,moved.project);await get('nw-undo').click();
    operations.push({operation:'keyboard-direct',reviewMs:keyboard.ms,applyMs:apply.ms,undoMs:undo.ms,redoMs:redo.ms,roundtrip:true});
    // Mounted public Review/Apply for the access-repair path, exact effects consent.
    const access=await page.evaluate(q=>{const a=window.Mappo,start=performance.now(),review=a.edit.preview({operation:'translate',...q}),reviewMs=performance.now()-start;const t=performance.now(),result=a.edit.apply(review.reviewId,review.effects.map(e=>e.id));return {reviewMs,applyMs:performance.now()-t,work:result.work,strategy:review.strategy};},input.requests.move);
    assert.equal(access.strategy,'access');const accessAfter=await snap();assertUnitedRoadNetwork(accessAfter.project);await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);await get('nw-redo').click();assert.deepEqual((await snap()).project,accessAfter.project);await get('nw-undo').click();assert.deepEqual((await snap()).project,base.project);operations.push({operation:'access',...access,roundtrip:true});
    // Copy Caravan now requires an accepted copy, not the historical refusal.
    // This public-API mounted witness complements later real clipboard placement.
    const beforeCopy=await snap();
    const copy=await page.evaluate(q=>{const start=performance.now(),r=window.Mappo.edit.preview(q);return {reviewMs:performance.now()-start,reviewId:r.reviewId,effects:r.effects};},input.requests.copy);
    assert.deepEqual(await snap(),beforeCopy);assert.equal(copy.effects.length,5);assert(copy.effects.every(e=>e.action==='create'));
    const appliedCopy=await page.evaluate(({reviewId,effects})=>{const start=performance.now(),r=window.Mappo.edit.apply(reviewId,effects.map(e=>e.id));return {applyMs:performance.now()-start,work:r.work};},copy);
    const copied=await snap(),oldIds=new Set([...beforeCopy.project.world.entities,...beforeCopy.project.world.relations].map(e=>e.id));assert(copy.effects.every(e=>!oldIds.has(e.id)));
    for(const kind of ['entities','relations'])for(const record of beforeCopy.project.world[kind])assert.deepEqual(copied.project.world[kind].find(e=>e.id===record.id),record);
    const copiedId=copy.effects.find(e=>e.kind==='building').id,copiedBuilding=copied.project.world.entities.find(e=>e.id===copiedId),sourceBuilding=beforeCopy.project.world.entities.find(e=>e.id===input.requests.copy.targetIds[0]);
    assert.deepEqual(copiedBuilding.payload,sourceBuilding.payload);assert.deepEqual(copiedBuilding.geometry,{...sourceBuilding.geometry,transform:{...sourceBuilding.geometry.transform,x:sourceBuilding.geometry.transform.x+input.requests.copy.dx,y:sourceBuilding.geometry.transform.y+input.requests.copy.dy}});
    assert(copied.project.world.relations.some(e=>e.kind==='access-binding'&&e.sourceId===copiedId));assertUnitedRoadNetwork(copied.project);canonical(copied.project);
    const copyUndo=await timed(()=>get('nw-undo').click());assert.deepEqual((await snap()).project,{...beforeCopy.project,world:{...beforeCopy.project.world,allocation:copied.project.world.allocation}});
    const copyRedo=await timed(()=>get('nw-redo').click());assert.deepEqual((await snap()).project,copied.project);await get('nw-undo').click();
    operations.push({operation:'copy',outcome:'complete-roundtrip',reviewMs:copy.reviewMs,...appliedCopy,undoMs:copyUndo.ms,redoMs:copyRedo.ms,roundtrip:true,consumedIds:true,freshIds:true,sourcePreserved:true,access:true});
    const beforeUnsupported=await snap(),history=await page.evaluate(()=>window.Mappo.edit.history());
    const unsupported=await page.evaluate(targetId=>{try{window.Mappo.edit.preview({operation:'replicate',targetIds:[targetId],mode:'copy',dx:1,dy:0});return null;}catch(e){return e.diagnostic;}},input.requests.split.targetId);
    assert.equal(unsupported?.code,'UNSUPPORTED_CAPABILITY');assert.deepEqual(await snap(),beforeUnsupported);assert.deepEqual(await page.evaluate(()=>window.Mappo.edit.history()),history);operations.push({operation:'unsupported-road-copy',code:unsupported.code,acceptedUnchanged:true});
    // Both splits use actual inspector controls; allocation remains consumed on Undo.
    for(const [kind,q] of [['road-split',input.requests.split],['connector-split',{targetId:input.bridges[0],distance:columns===1?32:52}]]){
     const before=await snap();await chooseKind('road');await chooseEntity(q.targetId);await expose('nw-road-split-distance');await get('nw-road-split-distance').fill(String(q.distance));
     const review=await timed(()=>get('nw-road-split').click());assert(await get('nw-apply').isEnabled(),await get('nw-status').textContent());assert.deepEqual(await snap(),before);
     const apply=await timed(()=>get('nw-apply').click()),after=await snap();assert.equal(after.project.world.entities.length,before.project.world.entities.length+2);assertUnitedRoadNetwork(after.project);canonical(after.project);
     const undo=await timed(()=>get('nw-undo').click()),undone=await snap();assert.deepEqual(undone.project,{...before.project,world:{...before.project.world,allocation:after.project.world.allocation}});
     const redo=await timed(()=>get('nw-redo').click());assert.deepEqual((await snap()).project,after.project);
     operations.push({operation:kind,reviewMs:review.ms,applyMs:apply.ms,undoMs:undo.ms,redoMs:redo.ms,roundtrip:true,consumedIds:true});
    }
    const accepted=await snap(),save=await timed(readCameraArchive);times.save=save.ms;assert.deepEqual(canonical(save.value.project),canonical(accepted.project));
    await get('nw-open').setInputFiles({name:'ratified1024.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(save.value))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');assert.deepEqual(canonical((await snap()).project),canonical(accepted.project));
    await page.screenshot({path:new URL(engine.name()+'-ratification1024-'+columns+'.png',dir).pathname});
    const clipboard=await qualifyClipboard(input,columns);
    const momentum=await qualifyMomentum(input,columns);
    const row={browser:engine.name(),columns,buildings:1024,initialEntities:4095,entityLimit:4608,panZoom:true,saveReopen:true,times,operations,clipboard,momentum};ratificationResults.push(row);console.log('ROYAL_RATIFICATION_BROWSER '+JSON.stringify(row));
   }
  }
  quickeningResults.push(...await qualifyQuickeningBrowser(browser,engine.name(),dir,{samples:3}));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  if(cohort!=='large')results.push({engine:engine.name(),offline:true,generation:true,render:true,saveOpen:true,invalidPreserved:true,inspection:true,panZoom:true,ultrawide:true,transformation:true,history:true,dragPreview:true,landLifecycle:true,adaptiveClearance:true,accessRepair:true,royalAuthority:true,engineReunification:true,roadLiberation:true,roadReassignment:true,roadClearance:true,roadReconstruction:true,reconstructedLifecycle:true,royalForeknowledge:true,roadDominion:true,publicApi:true,junctionLifecycle:true,roadSplit:true,livingCanvas:true,liveFeedback:true,livePerformance:true,royalEtiquette:true,repeatDragContinuity:true,keyboardApply:true,hoverSelection:true,overlapCycle:true,qDrag:true,shiftReserved:true,precisionMovement:true,multiSelection:true,boxSelection:true,groupEditGuard:true,groupNumericKeyboard:true,groupQDrag:true,groupRepeatedGrab:true,groupPublicApi:true,publicAtomicCommit:true,apiTournamentLifecycle:true,rotationControls:true,rotationPublicApi:true,largeCityRatification:true});
  await writeFile(new URL(engine.name()+'-camera-overhead.json',dir),JSON.stringify({scope:'actual mounted Save serialization retained;only returned camera projection compacted',rows:cameraOverhead},null,2)+'\n');
  console.log('BROWSER_CAMERA_OVERHEAD '+JSON.stringify({browser:engine.name(),lane,calls:cameraOverhead.length,originalArchiveBytes:cameraOverhead.reduce((n,r)=>n+r.archiveBytes,0),hostMs:cameraOverhead.reduce((n,r)=>n+r.hostMs,0),browserMs:cameraOverhead.reduce((n,r)=>n+r.browserMs,0)}));
  if(cohort==='core')delete results.at(-1).largeCityRatification;
 }catch(error){
  // Failure diagnostics are never qualification evidence. Preserve the
  // original failure even if screenshot/state collection also fails.
  const failure={version:1,browser:engine.name(),source:process.env.GITHUB_SHA||null,runId:process.env.GITHUB_RUN_ID||null,attempt:process.env.GITHUB_RUN_ATTEMPT||null,qualification:false,message:String(error?.message||error).slice(0,12000),stack:String(error?.stack||'').slice(0,16000),captureErrors:[]};
  if(page){
   try{failure.snapshot=await page.evaluate(()=>window.__nwSnapshotWitness?.failure()??null);}catch(capture){failure.captureErrors.push('snapshot: '+String(capture?.message||capture));}
   try{failure.ui=await page.evaluate(()=>{
    const text=id=>document.getElementById(id)?.textContent?.slice(0,1600)||'',value=id=>document.getElementById(id)?.value??null,map=document.getElementById('nw-map')?.getBoundingClientRect();
    return {url:location.href,viewport:{width:innerWidth,height:innerHeight},activeElement:document.activeElement?.id||'',bodyClasses:document.body.className,status:text('nw-status'),counts:text('nw-counts'),selection:text('nw-selection-count'),selectedId:text('nw-selected-id'),review:text('nw-preview-label'),effects:text('nw-effects'),hover:text('nw-hover'),vertexMode:value('nw-vertex-mode'),workspaceSection:value('nw-workspace-section'),pivotMode:value('nw-pivot-mode'),zoom:text('nw-zoom'),map:map?{x:map.x,y:map.y,width:map.width,height:map.height}:null};
   });}catch(capture){failure.captureErrors.push('state: '+String(capture?.message||capture).slice(0,1000));}
   try{await page.screenshot({path:new URL(engine.name()+'-failure.png',dir).pathname});failure.screenshot=engine.name()+'-failure.png';}catch(capture){failure.captureErrors.push('screenshot: '+String(capture?.message||capture).slice(0,1000));}
  }
  try{await writeFile(new URL(engine.name()+'-failure.json',dir),JSON.stringify(failure,null,2)+'\n');}catch(capture){console.error('BROWSER_FAILURE_CAPTURE '+String(capture?.message||capture).slice(0,1000));}
  console.error('NATIVE_BROWSER_FAILURE '+JSON.stringify({browser:failure.browser,source:failure.source,qualification:false,message:failure.message,captureErrors:failure.captureErrors}));
  throw error;
 }finally{await browser.close();}
}
assert.equal(lcPerfResults.length,cohort==='large'?0:engines.length*8);
await writeFile(new URL('living-canvas-performance.json',dir),JSON.stringify({method:'24 animation-frame bursts of 4 pointer samples, actual redraw callback duration and spacing; headless shared-runner observations, not presentation FPS',trials:lcPerfResults},null,2)+'\n');
console.log('LIVING_CANVAS_PERFORMANCE '+JSON.stringify(lcPerfResults));
await writeFile(new URL('ratification-results.json',dir),JSON.stringify(ratificationResults,null,2)+'\n');
await writeFile(new URL('browser-results.json',dir),JSON.stringify(results,null,2)+'\n');
console.log('NATIVE_BROWSER '+JSON.stringify(results));

assert.equal(rotationQualification.length,cohort==='large'?0:engines.length);
const rotationOutcomes=trials=>trials.map(({preset,seed,group,angleDegrees,accepted,code,strategy,effects})=>({preset,seed,group,angleDegrees,accepted,code,strategy,effects}));
if(rotationQualification.length===2)assert.deepEqual(rotationOutcomes(rotationQualification[0].trials),rotationOutcomes(rotationQualification[1].trials),'rotation outcomes differ between browsers');
await writeFile(new URL('rotation-qualification.json',dir),JSON.stringify({version:1,worlds:[['small',42],['medium',2026],['large',42]],angles:[15,90,-135,180],totalTrials:rotationQualification.reduce((n,r)=>n+r.trials.length,0),browsers:rotationQualification},null,2)+'\n');
console.log('ROTATION_QUALIFICATION '+JSON.stringify(rotationQualification.map(({browser,trials})=>({browser,total:trials.length,accepted:trials.filter(t=>t.accepted).length,refused:trials.filter(t=>!t.accepted).length,groups:[...new Set(trials.map(t=>t.group))].map(group=>({group,total:trials.filter(t=>t.group===group).length,accepted:trials.filter(t=>t.group===group&&t.accepted).length}))}))));

assert.equal(quickeningResults.length,cohort==='core'?0:engines.length*6);
await writeFile(new URL('quickening-final.json',dir),JSON.stringify({version:1,source:process.env.GITHUB_SHA||null,scope:'three fresh-import matched sequences per browser/layout;reference pinned byte packing plus rebuilt options;not FPS or stable tails',results:quickeningResults},null,2)+'\n');

// RP-10 mounted cumulative journeys. No production runtime imports this file.
import assert from 'node:assert/strict';
import {cpus,totalmem,release} from 'node:os';
import {verifyRp10Intent} from './royal-palette-rp10-intent.mjs';
import {nwAppendBrushSample} from '../../src/native/preview-ground-paint.js';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyNativePreview} from './native-playable.mjs';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import {rp10Fixture,rp10Pack,rp10Bytes,rp10Hash,RP10_SCENES,RP10_SLOTS} from './royal-palette-rp10-fixture.mjs';
import {admitRoyalAssets} from './royal-assets-fixture.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwValidatePaletteState,nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {waters2kCanonicalProject} from './royal-waters-2k-browser.mjs';
import {createRp10MeasuredMirror} from './royal-palette-rp10-meter.mjs';
import {waters2kPaintProbe} from './royal-waters-2k-browser.mjs';
export const RP10_ACTIONS=Object.freeze(Array.from({length:30},(_,i)=>'A'+String(i+1).padStart(2,'0')));
export const RP10_LANES=Object.freeze(['chromium','firefox'].flatMap(engine=>RP10_SCENES.map(scene=>({lane:'palette-rp10-'+engine+'-'+scene,engine,scene}))));
export async function rp10ProducerIdentity(){return {producerSha256:rp10Hash(await Promise.all(['royal-palette-rp10-browser.mjs','royal-palette-rp10-fixture.mjs','royal-palette-rp10-meter.mjs','royal-palette-rp10-intent.mjs'].map(p=>readFile(new URL(p,import.meta.url),'utf8'))))};}
const resources=d=>{const es=d.project.world.entities,p=nwValidatePaletteState(d.palette,d.project).summary,physicalPixels=es.reduce((n,e)=>n+(e.payload.imagery?e.payload.imagery.width*e.payload.imagery.height:0),0);return {...p,physicalPixels,totalDecodedPixels:p.totalDecodedPixels+physicalPixels,combinedRecords:es.length+p.plannedRecords,relationships:d.project.world.relations.length,paintOperations:d.palette.paintLayers.reduce((n,l)=>n+l.operations.length,0),effectiveRecipes:d.palette.libraries.reduce((n,l)=>n+l.pack.recipes.length+(l.retained?.length??0),0)};};
const canonical=d=>({project:waters2kCanonicalProject(d.project),palette:d.palette??null});
const logical=d=>{const c=canonical(d);return {...c,project:{...c.project,world:{...c.project.world,allocation:null}}};};
export function verifyRp10Primary(r,m){
 assert.equal(r.version,1);assert.equal(r.kind,'royal-palette-rp10-primary');
 for(const k of ['source','sha256','engine','runId','attempt','scene','inputSha256','producerSha256'])assert.equal(r[k],m[k],k);assert.match(r.producerSha256,/^[a-f0-9]{64}$/);
 assert(RP10_SCENES.includes(r.scene));assert(['chromium','firefox'].includes(r.engine));assert.equal(r.offline,true);
 assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.deepEqual(r.proofs.map(x=>x.action),RP10_ACTIONS);
 assert.deepEqual(r.initialCamera,{x:r.scene==='village'?30:-1170,y:0,zoom:3},'Declared matrix starting camera');assert.equal(r.startBuildings,r.scene==='village'?13:2048);assert.equal(r.finalBuildings,r.startBuildings);
 assert.deepEqual(r.destinationProofs.map(p=>p.action),['D01','D02','D03','D04']);
 for(const p of [...r.proofs,...r.destinationProofs]){
  assert.equal(p.physicalExact,true);assert.equal(p.intentExact,true);assert.equal(p.nodeMirrorExact,true);assert.equal(p.workScope,'independent-node-mirror');assert.match(p.contentSha256,/^[a-f0-9]{64}$/);
  for(const [key,limit]of [['review',2000000],['apply',4000000],['independent',6000000]]){assert.equal(p[key].success,true);assert.equal(p[key].limit,limit);assert(Number.isSafeInteger(p[key].spent)&&p[key].spent>=0&&p[key].spent<=limit);}
  for(const key of ['historyBytes','archiveBytes'])assert(Number.isSafeInteger(p[key])&&p[key]>=0&&p[key]<=(key==='historyBytes'?16777216:20971520));
  for(const key of ['nodeReviewMs','nodeApplyMs','independentMs','hostMs'])assert(Number.isFinite(p[key])&&p[key]>=0);
 }
 for(const key of ['fullHistory','saveOpen','midpointAdmission','exportClosure','destinationHistory','destinationSaveOpen','cancel','referencedRemovalRefusal','liveLibraryRefusal'])assert.equal(r[key],true,key);
 assert.equal(r.panRoutes.length,4);for(const [i,p]of r.panRoutes.entries()){assert.equal(p.cold,i===0);assert.equal(p.registrationExact,true);assert(Number.isFinite(p.elapsedMs)&&p.elapsedMs>=0);}
 assert.equal(r.environment.headless,true);assert.equal(typeof r.environment.browserVersion,'string');
 for(const p of r.proofs){assert(p.resources.totalDecodedPixels<=65536);assert(p.resources.combinedRecords<=9216);assert(p.resources.relationships<=10240);assert(p.resources.paintOperations<=8);assert(p.resources.effectiveRecipes<=40);}
 assert.equal(r.undoActions,30);assert.equal(r.redoActions,30);assert.deepEqual(r.destinationActions,['D01','D02','D03','D04']);assert.equal(r.destinationUndo,4);assert.equal(r.destinationRedo,4);
 assert.deepEqual(r.interruptions,['Escape','lostpointercapture','pointercancel','blur']);
 for(const samples of [r.brushSamples,r.cameraSamples]){assert.equal(samples.length,5);for(const p of samples){assert.equal(p.trusted,true);assert(Number.isFinite(p.eventToCanvasMs)&&p.eventToCanvasMs>=0);assert(Number.isFinite(p.eventToFrameOpportunityMs)&&p.eventToFrameOpportunityMs>=p.eventToCanvasMs);}}
 assert(Number.isFinite(r.elapsedMs)&&r.elapsedMs>0&&r.elapsedMs<=900000,'Journey exceeds unchanged15-minute deadline');return true;
}

export async function qualifyRp10Primary(browser,engine,scene,directory='artifacts/native-preview'){
 const manifest=await verifyNativePreview(directory),input=rp10Fixture(scene),started=performance.now();
 const producer=await rp10ProducerIdentity(),r={version:1,kind:'royal-palette-rp10-primary',...manifest,...producer,engine,scene,inputSha256:input.inputSha256,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,offline:true,errors:[],network:[],environment:{browserVersion:browser.version(),headless:true,node:process.version,platform:process.platform,release:release(),architecture:process.arch,cpuModel:cpus()[0]?.model??null,logicalCpus:cpus().length,totalMemoryBytes:totalmem(),dpr:1,viewport:[1800,1100]},proofs:[],destinationActions:[]};
 let page=await browser.newPage({viewport:{width:1800,height:1100},deviceScaleFactor:1,offline:true,acceptDownloads:true});
 await page.addInitScript(waters2kPaintProbe);r.brushSamples=[];r.cameraSamples=[];r.interruptions=[];
 await page.addInitScript(()=>document.addEventListener('pointerdown',e=>{if(e.target.id==='nw-map')window.__rp10Pointer={id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted};},true));
 const hook=()=>{page.setDefaultTimeout(15000);page.on('pageerror',e=>r.errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});};hook();
 const control=id=>page.locator('#nw-'+id),style=id=>control('style-'+id),palette=id=>control('palette-'+id),paint=id=>control('paint-'+id);
 const archive=async()=>JSON.parse(await page.evaluate(()=>Mappo.world.exportArchive())),history=()=>page.evaluate(()=>Mappo.edit.history());
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const load=async d=>{await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');await control('open').setInputFiles({name:'rp10.json',mimeType:'application/json',buffer:Buffer.from(d instanceof Uint8Array?d:rp10Bytes(d))});await status('Native archive opened');};
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>control('map').boundingBox());
 const point=([x,y])=>({x:x+input.offset.x,y:y+input.offset.y});
 let lastTrace,lastBrush;
 const unproject=({camera:c,rect:r},p)=>({x:(c.x+(p.x-r.x-r.width/2)/c.zoom)||0,y:(c.y-(p.y-r.y-r.height/2)/c.zoom)||0});
 const trace=async points=>{const captured=await frame();lastTrace=[];for(const p of points){const q=nwFramePoint(captured,point(p));assert.equal(await page.evaluate(q=>document.elementFromPoint(q.x,q.y)?.id,q),'nw-map');await page.mouse.click(q.x,q.y);const delivered=await page.evaluate(()=>window.__rp10Pointer);assert.equal(delivered.trusted,true);lastTrace.push(unproject(captured,delivered));}};
 const download=async button=>{const [file]=await Promise.all([page.waitForEvent('download'),button.click()]);return readFile(await file.path());};
 const openPack=async key=>{await style('open').click();if(key)await style('installed').selectOption(key);};
 const uploadPack=async(pack,mode='separate',key=null)=>{await openPack(key);await style('mode').selectOption(mode);await style('file').setInputFiles({name:'rp10-pack.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});await page.waitForFunction(()=>!document.getElementById('nw-style-preview').disabled);await style('preview').click();};
 const reviewPack=()=>style('review').click();
 const select=async(kind,id)=>{const probe={road:[20,0],bridgeSpan:[60,240],waterBody:[85,248]}[kind];assert(probe,'Missing declared map probe');await control('tool-select').click();assert.equal(await control('kind').inputValue(),'auto');let captured=await frame(),q=nwFramePoint(captured,point(probe));for(let i=0;i<8&&(q.x<captured.rect.x+16||q.x>captured.rect.x+captured.rect.width-16||q.y<captured.rect.y+16||q.y>captured.rect.y+captured.rect.height-16);i++){await control('zoom-out').click();captured=await frame();q=nwFramePoint(captured,point(probe));}assert.equal(await page.evaluate(q=>document.elementFromPoint(q.x,q.y)?.id,q),'nw-map');await page.mouse.click(q.x,q.y);for(let i=0;i<8&&(await control('selected-id').textContent())!==id;i++){const current=await frame(),target=nwFramePoint(current,point(probe));await page.mouse.move(target.x,target.y);await page.keyboard.press('c');}assert.equal(await control('selected-id').textContent(),id,kind+' actual map selection');};
 const openPalette=async(scope,slot,target=null)=>{await palette('open').click();await palette('scope').selectOption(scope);if(scope==='region')await palette('region').selectOption(target);await palette('slot').selectOption(slot);};
 const choose=async(scope,slot,key,recipe,target=null)=>{await openPalette(scope,slot,target);await palette('collection').selectOption(key+'/'+recipe);};
 const reviewPalette=()=>palette('review').click();
 const openPaint=async(layer=null,operation=null)=>{await paint('open').click();if(layer!==null)await paint('layer').selectOption(layer);if(operation!==null)await paint('fill').selectOption(operation);};
 const polygon=async(kind,points)=>{await paint(kind).click();await trace(points);await paint('draft-review').click();};
 const sample=async()=>{await page.waitForFunction(()=>window.__waters2kPaint.current?.done===true);return page.evaluate(()=>{const q=window.__waters2kPaint.current;return {trusted:q.trusted,eventToCanvasMs:q.canvasAt-q.eventAt,eventToFrameOpportunityMs:q.frameAt-q.eventAt};});};
 const stroke=async(kind,points)=>{await paint(kind).click();const captured=await frame(),radius=Number(await paint('size').inputValue())/2,positions=points.map(p=>nwFramePoint(captured,point(p)));await page.evaluate(()=>{window.__rp10Stroke=[];window.__rp10Record=e=>{if(e.target.id==='nw-map'&&(e.type==='pointerdown'||e.buttons===1))for(const p of [...(e.getCoalescedEvents?.()??[]),e])window.__rp10Stroke.push({x:p.clientX,y:p.clientY,trusted:e.isTrusted});};document.addEventListener('pointerdown',window.__rp10Record,true);document.addEventListener('pointermove',window.__rp10Record,true);});await page.mouse.move(positions[0].x,positions[0].y);await page.mouse.down();for(let i=1;i<positions.length;i++){const a=positions[i-1],b=positions[i];for(let k=1;k<=5;k++){const measure=r.brushSamples.length<5;if(measure)await page.evaluate(()=>window.__waters2kPaint.arm('pointermove','nw-map'));await page.mouse.move(a.x+(b.x-a.x)*k/5,a.y+(b.y-a.y)*k/5);if(measure)r.brushSamples.push(await sample());}}await page.mouse.up();const delivered=await page.evaluate(()=>{document.removeEventListener('pointerdown',window.__rp10Record,true);document.removeEventListener('pointermove',window.__rp10Record,true);return window.__rp10Stroke;});lastBrush={points:[],radius};assert(delivered.length);for(const p of delivered){assert.equal(p.trusted,true);nwAppendBrushSample(lastBrush.points,unproject(captured,p),radius);}await status('Review city style, then Apply or Cancel');};
 const measured=await createRp10MeasuredMirror();let lastAccepted=null,mirror=measured.h,base,sourceProject,keys={},polygonLayer,polygonKey,brushLayer;
 r.mirrorInventorySha256=measured.inventorySha256;r.meterObserver=measured.observer;
 const action=async(id,prepare,verify)=>{
  const before=lastAccepted??await archive(),n=(await history()).undo,t=performance.now();await prepare();
  assert(await control('apply').isEnabled(),id+': '+await control('status').textContent());
  assert.deepEqual(canonical(await archive()),canonical(before),'Review mutated accepted state');
  await control('apply').click();await status('City style applied');
  const after=await archive();assert.equal((await history()).undo,n+1,id+' history');
  assert.deepEqual(waters2kCanonicalProject(after.project),sourceProject,id+' physical mutation');
  await verify?.(after.palette,before.palette);try{verifyRp10Intent(id,before.palette??null,after.palette,{keys,targets:input.targets,project:before.project,polygonLayer,polygonKey,brushLayer,lastTrace,lastBrush});}catch(error){await writeFile(resolve(directory,'rp10-intent-failure.json'),JSON.stringify({id,before:before.palette,after:after.palette,lastTrace,lastBrush},null,2));throw error;}const request=JSON.stringify(after.palette),review=measured.measure(()=>mirror.previewPalette(request,mirror.view()),2000000),apply=measured.measure(()=>mirror.applyPalette(review.value),4000000),nodeReviewMs=review.elapsedMs,nodeApplyMs=apply.elapsedMs;
  assert.deepEqual(canonical(mirror.view().document),canonical(after),'Node replay differs');
  const t2=performance.now(),admitted=admitRoyalAssets(rp10Bytes(after)),independentMs=performance.now()-t2;
  assert.deepEqual(canonical(admitted.document),canonical(after));
  r.proofs.push({action:id,review:review.work,apply:apply.work,workScope:'independent-node-mirror',independent:admitted.work,nodeReviewMs,nodeApplyMs,independentMs,hostMs:performance.now()-t,contentSha256:rp10Hash(canonical(after)),physicalExact:true,nodeMirrorExact:true,intentExact:true,resources:resources(after),historyBytes:(await history()).bytes,archiveBytes:rp10Bytes(after).length});
  lastAccepted=after;await writeFile(resolve(directory,'rp10-progress-'+engine+'-'+scene+'.json'),JSON.stringify(r,null,2)+'\n');console.log('RP10_STEP '+engine+' '+scene+' '+id+' '+Math.round(performance.now()-t)+'ms');return after.palette;
 };
 const cancel=async prepare=>{const before=await archive(),h=await history();await prepare();await control('cancel').click();assert.deepEqual(canonical(await archive()),canonical(before));assert.deepEqual(await history(),h);};
 try{
  await load(input.document);await control('all-controls').click();await control('geometry-snap').selectOption('off');await control('all-controls').click();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  // Settings panels request Fit city. Adopt the frozen input after setup so
  // qualification starts at its declared camera, rather than an accidental overview.
  await control('open').setInputFiles({name:'rp10-start.json',mimeType:'application/json',buffer:Buffer.from(rp10Bytes(input.document))});await status('Native archive opened');await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));r.initialCamera=(await frame()).camera;assert.deepEqual(r.initialCamera,input.document.workspace.view.camera);
  base=await archive();sourceProject=waters2kCanonicalProject(base.project);mirror.open(rp10Bytes(base));r.startBuildings=base.project.world.entities.filter(e=>e.kind==='building').length;
  const A=rp10Pack('A'),B=rp10Pack('B');
  await action('A01',async()=>{await uploadPack(A);await reviewPack();},s=>{assert.equal(s.libraries.length,1);assert.deepEqual(s.libraries[0].pack,A);keys.A=s.libraries[0].key;});
  await action('A02',async()=>{await uploadPack(B);await reviewPack();},s=>{assert.equal(s.libraries.length,2);assert.deepEqual(s.libraries[1].pack,B);keys.B=s.libraries[1].key;assert.notEqual(keys.A,keys.B);});
  const whole=async()=>{await openPack(keys.A);await style('apply-pack').click();assert(await style('review-pack-defaults').isDisabled());for(const [slot,recipe]of [['ground.fill','ground.fill'],['road.surface','road.surface']])await page.locator('[data-pack-default-slot="'+slot+'"]').selectOption(recipe);await style('review-pack-defaults').click();};
  await cancel(whole);r.cancel=true;
  await action('A03',whole,s=>assert.equal(s.city.length,16));
  await action('A04',async()=>{await openPalette('city','ground.fill');await palette('opacity').fill('65');await reviewPalette();},s=>assert.equal(s.libraries.find(l=>l.key===keys.A).overrides[0].opacity,.65));
  const binding=(s,id,slot)=>s.regions.find(x=>x.regionId===id)?.bindings.find(b=>b.slot===slot);
  await action('A05',async()=>{await choose('region','ground.fill',keys.A,'regional-ground',input.targets.west);await reviewPalette();},s=>assert.deepEqual(binding(s,input.targets.west,'ground.fill'),{slot:'ground.fill',libraryKey:keys.A,recipeKey:'regional-ground'}));
  await action('A06',async()=>{await choose('region','ground.fill',keys.B,'ground.fill',input.targets.east);await reviewPalette();},s=>assert.equal(binding(s,input.targets.east,'ground.fill').libraryKey,keys.B));
  await action('A07',async()=>{await openPalette('region','ground.fill',input.targets.west);await palette('higher').click();},s=>assert.equal(s.regions.at(-1).regionId,input.targets.west));
  await action('A08',async()=>{await choose('region','road.surface',keys.A,'alternate-road',input.targets.west);await reviewPalette();},s=>assert.equal(binding(s,input.targets.west,'road.surface').recipeKey,'alternate-road'));
  await action('A09',async()=>{await choose('region','water.lake.fill',keys.B,'water.lake.fill',input.targets.east);await reviewPalette();},s=>assert.equal(binding(s,input.targets.east,'water.lake.fill').libraryKey,keys.B));
  const objectRoad=async()=>{await select('road',input.targets.road);await choose('object','road.surface',keys.B,'road.surface');await reviewPalette();};
  await action('A10',objectRoad,s=>assert.equal(s.objects.find(x=>x.targetId===input.targets.road).bindings[0].libraryKey,keys.B));
  await action('A11',async()=>{await openPalette('object','road.surface');await palette('reset').click();},s=>assert(!s.objects.some(x=>x.targetId===input.targets.road)));
  await action('A12',objectRoad);
  const outer=[[-65,-35],[-10,-35],[-10,35],[-30,35],[-30,10],[-65,10]],hole=[[-55,-20],[-45,-20],[-45,-10],[-55,-10]],part=[[-85,15],[-75,15],[-75,25],[-85,25]];
  const draw=async()=>{await openPaint();await paint('material').selectOption(keys.A+'/ground.fill');await polygon('draw',outer);};
  await cancel(draw);
  await action('A13',draw,s=>{polygonLayer=s.paintLayers[0].key;polygonKey=s.paintLayers[0].operations[0].key;assert.equal(s.paintLayers[0].operations[0].shape.polygons[0].outer.length,6);});
  await action('A14',async()=>{await openPaint(polygonLayer,polygonKey);await polygon('hole',hole);},s=>assert.equal(s.paintLayers[0].operations[0].shape.polygons[0].holes.length,1));
  await action('A15',async()=>{await openPaint(polygonLayer,polygonKey);await polygon('part-add',part);},s=>assert.equal(s.paintLayers[0].operations[0].shape.polygons.length,2));
  const midpoint=await download(control('save'));admitRoyalAssets(midpoint);r.midpointAdmission=true;
  await action('A16',async()=>{await openPaint(polygonLayer,polygonKey);await paint('dx').fill('2');await paint('dy').fill('0');await paint('move').click();});
  await action('A17',async()=>{await openPaint(polygonLayer,polygonKey);await paint('material').selectOption(keys.B+'/ground.fill');await paint('restyle').click();});
  for(const type of ['Escape','lostpointercapture','pointercancel','blur']){
   const before=canonical(await archive()),h=await history();await openPaint('');await paint('material').selectOption(keys.A+'/regional-ground');await paint('brush').click();const p=nwFramePoint(await frame(),point([-60,-25]));await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+8,p.y+2);
   if(type==='Escape')await page.keyboard.press('Escape');else await page.evaluate(type=>{if(type==='blur')window.dispatchEvent(new Event('blur'));else document.getElementById('nw-map').dispatchEvent(new PointerEvent(type,{pointerId:window.__rp10Pointer.id,bubbles:true}));},type);
   await page.mouse.up();assert.deepEqual(canonical(await archive()),before);assert.deepEqual(await history(),h);r.interruptions.push(type);
  }
  await action('A18',async()=>{await openPaint('');await paint('name').fill('RP10 brush');await paint('material').selectOption(keys.A+'/regional-ground');await paint('size').fill('6');await stroke('brush',[[-60,-25],[-30,-25],[10,-25]]);},s=>{brushLayer=s.paintLayers[1].key;assert.equal(s.paintLayers[1].operations.length,1);});
  await action('A19',async()=>{await openPaint(brushLayer);await paint('material').selectOption(keys.A+'/regional-ground');await paint('size').fill('6');await stroke('brush',[[60,-35],[60,35]]);},s=>assert.equal(s.paintLayers[1].operations.length,2));
  await action('A20',async()=>{await openPaint(brushLayer);await paint('size').fill('5');await stroke('eraser',[[-30,-30],[-30,-20]]);},s=>assert.equal(s.paintLayers[1].operations.at(-1).mode,'erase'));
  await action('A21',async()=>{await openPaint(brushLayer);await paint('material').selectOption(keys.B+'/ground.fill');await stroke('brush',[[-30,-25]]);},s=>assert.equal(s.paintLayers[1].operations.at(-1).mode,'paint'));
  await action('A22',async()=>{await openPaint(brushLayer);await paint('lower').click();},s=>assert.equal(s.paintLayers[0].key,brushLayer));
  await action('A23',async()=>{await select('road',input.targets.road);await openPalette('object','road.surface');await palette('opacity').fill('70');await palette('width').fill('5');await reviewPalette();},s=>assert.equal(s.libraries.find(l=>l.key===keys.B).overrides[0].opacity,.7));
  const update=async revision=>{await uploadPack(rp10Pack('A',revision),'update',keys.A);};
  await cancel(async()=>{await update(2);await reviewPack();});
  await action('A24',async()=>{await update(2);assert.equal(await page.locator('[data-update-key="ground.fill"]').inputValue(),'keep');await reviewPack();},s=>{assert.equal(s.libraries.find(l=>l.key===keys.A).pack.revision,2);assert.equal(s.libraries.find(l=>l.key===keys.A).overrides[0].opacity,.65);});
  await action('A25',async()=>{await update(3);await page.locator('[data-update-key="ground.fill"]').selectOption('incoming');await reviewPack();},s=>assert(!s.libraries.find(l=>l.key===keys.A).overrides?.some(x=>x.key==='ground.fill')));
  await action('A26',async()=>{await update(4);await page.locator('[data-update-key="ground.fill"]').selectOption('incoming');assert(await style('review').isDisabled());r.referencedRemovalRefusal=true;await page.locator('[data-update-key="ground.fill"]').selectOption('keep');await reviewPack();},s=>assert(s.libraries.find(l=>l.key===keys.A).retained.some(x=>x.key==='ground.fill')));
  await action('A27',async()=>{await select('bridgeSpan',input.targets.stone);await choose('object','bridge.stone.deck',keys.B,'bridge.stone.deck');await reviewPalette();});
  await action('A28',async()=>{await select('waterBody',input.targets.lake);await choose('object','water.lake.fill',keys.A,'water.lake.fill');await palette('opacity').fill('40');await reviewPalette();});
  await action('A29',async()=>{await openPaint(polygonLayer,polygonKey);await polygon('redraw',[[-65,-35],[-15,-35],[-15,10],[-65,10]]);},s=>assert.equal(s.paintLayers.find(x=>x.key===polygonLayer).operations[0].shape.polygons.length,1));
  await action('A30',async()=>{await openPaint(polygonLayer,polygonKey);await paint('remove').click();},s=>assert(!s.paintLayers.some(x=>x.key===polygonLayer)));
  r.panRoutes=[];for(let i=0;i<4;i++){const captured=await frame(),rect=captured.rect,x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2),t=performance.now();await control('zoom-out').hover();const image=await control('map').evaluate(c=>c.toDataURL('image/png'));for(const [a,b]of [[x,x+42],[x+42,x]]){await page.mouse.move(a,y);await page.mouse.down({button:'middle'});await page.mouse.move(b,y);await page.mouse.up({button:'middle'});}await control('zoom-out').click();await control('zoom-in').click();await control('zoom-out').hover();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));const restored=await frame(),expectedCamera={...captured.camera};for(const dx of [42,-42])expectedCamera.x-=dx/expectedCamera.zoom;expectedCamera.zoom*=.8;expectedCamera.zoom*=1.25;assert.deepEqual(restored.camera,expectedCamera,'Pan/zoom follows delivered integer-pixel drags and declared zoom factors');assert.equal(await control('map').evaluate(c=>c.toDataURL('image/png')),image,'Pan/zoom registration');r.panRoutes.push({cold:i===0,elapsedMs:performance.now()-t,registrationExact:true});}
  for(let i=0;i<5;i++){await page.evaluate(()=>window.__waters2kPaint.arm('click','nw-zoom-in'));await control('zoom-in').click();r.cameraSamples.push(await sample());await control('zoom-out').click();}
  const final=await archive();await control('map').focus();for(let i=0;i<30;i++)await page.keyboard.press('Control+z');assert.equal((await history()).undo,0);assert.deepEqual(logical(await archive()),logical(base));r.undoActions=30;
  for(let i=0;i<30;i++)await page.keyboard.press('Control+Shift+z');assert.equal((await history()).undo,30);assert.deepEqual(canonical(await archive()),canonical(final));r.redoActions=30;r.fullHistory=true;
  const saved=await download(control('save')),admitted=admitRoyalAssets(saved);assert.deepEqual(canonical(admitted.document),canonical(final));
  await page.close();page=await browser.newPage({viewport:{width:1800,height:1100},offline:true,acceptDownloads:true});hook();await load(saved);assert.deepEqual(canonical(await archive()),canonical(final));r.saveOpen=true;
  await openPack(keys.A);assert(await style('remove').isDisabled());r.liveLibraryRefusal=true;await style('recipe').selectOption('ground.fill');const selected=JSON.parse(await download(style('export-recipe'))),collection=JSON.parse(await download(style('export-all')));
  assert.equal(selected.recipes.length,1);assert.equal(collection.packs.length,final.palette.libraries.length);assert(collection.packs.some(p=>p.lineage===A.lineage));assert(collection.packs.some(p=>p.lineage===B.lineage));r.exportedCollections=collection.packs.length;assert(!Object.hasOwn(collection,'project'));assert(!JSON.stringify(collection).includes(final.project.world.id));assert(!JSON.stringify(collection).includes(final.documentId));r.exportClosure=true;await style('cancel').click();
  let destination=structuredClone(rp10Fixture().document);destination.documentId='d:'+'d'.repeat(32);destination.project.world.id='w:'+'e'.repeat(32);
  const destinationSetup=nwCreateEditorHost();destinationSetup.open(rp10Bytes(destination));const preexistingPack={...rp10Pack('B'),lineage:'c'.repeat(32)},preexisting=nwPaletteInstall(null,[preexistingPack],['preexisting'],destination.project),preexistingReview=destinationSetup.previewPalette(JSON.stringify(preexisting),destinationSetup.view());destinationSetup.applyPalette(preexistingReview);destination=JSON.parse(new TextDecoder().decode(destinationSetup.save()));
  await load(destination);const destinationBase=await archive(),destinationProject=waters2kCanonicalProject(destinationBase.project);
  const dm=await createRp10MeasuredMirror();dm.h.open(rp10Bytes(destinationBase));r.destinationProofs=[];
  const destinationAction=async(id,prepare)=>{const t=performance.now(),prior=await archive();await prepare();assert.deepEqual(canonical(await archive()),canonical(prior),'Destination Review mutated accepted state');assert(await control('apply').isEnabled());await control('apply').click();await status('City style applied');const actual=await archive();assert.deepEqual(waters2kCanonicalProject(actual.project),destinationProject);let expected;if(id==='D01'||id==='D03'){const added=actual.palette.libraries.filter(l=>!prior.palette.libraries.some(p=>p.key===l.key));assert.equal(added.length,collection.packs.length);expected=nwPaletteInstall(prior.palette,collection.packs,added.map(l=>l.key),prior.project);}else if(id==='D02')expected=nwPackCityDefaults(prior.palette,imported,RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;else{expected=structuredClone(prior.palette);const l=expected.libraries.find(l=>l.key===imported),recipe=structuredClone(l.pack.recipes.find(r=>r.key==='ground.fill'));recipe.opacity=.55;l.overrides=[...(l.overrides??[]).filter(r=>r.key!==recipe.key),recipe];}assert.deepEqual(actual.palette,JSON.parse(JSON.stringify(expected)),id+' destination intent');const review=dm.measure(()=>dm.h.previewPalette(JSON.stringify(actual.palette),dm.h.view()),2000000),apply=dm.measure(()=>dm.h.applyPalette(review.value),4000000);assert.deepEqual(canonical(dm.h.view().document),canonical(actual));const t0=performance.now(),admitted=admitRoyalAssets(rp10Bytes(actual));r.destinationActions.push(id);r.destinationProofs.push({action:id,review:review.work,apply:apply.work,independent:admitted.work,workScope:'independent-node-mirror',nodeReviewMs:review.elapsedMs,nodeApplyMs:apply.elapsedMs,independentMs:performance.now()-t0,hostMs:performance.now()-t,physicalExact:true,nodeMirrorExact:true,intentExact:true,historyBytes:(await history()).bytes,archiveBytes:rp10Bytes(actual).length,contentSha256:rp10Hash(canonical(actual))});};
  await destinationAction('D01',async()=>{await uploadPack(collection);await reviewPack();});
  const imported=(await archive()).palette.libraries.find(l=>l.pack.lineage===collection.packs[0].lineage).key;
  await destinationAction('D02',async()=>{await openPack(imported);await style('apply-pack').click();for(const slot of RP10_SLOTS)await page.locator('[data-pack-default-slot="'+slot+'"]').selectOption(slot);await style('review-pack-defaults').click();});
  await destinationAction('D03',async()=>{await uploadPack(collection);await reviewPack();});
  const beforeLocal=(await archive()).palette;
  await destinationAction('D04',async()=>{await openPalette('city','ground.fill');await palette('opacity').fill('55');await reviewPalette();});
  const destinationFinal=await archive();assert.equal(destinationFinal.palette.libraries.length,1+2*collection.packs.length);assert.deepEqual(destinationFinal.palette.libraries.filter(l=>l.key!==imported),beforeLocal.libraries.filter(l=>l.key!==imported));assert.deepEqual(destinationFinal.palette.libraries.find(l=>l.key==='preexisting').pack,preexistingPack);
  for(let i=0;i<4;i++)await control('undo').click();assert.deepEqual(logical(await archive()),logical(destinationBase));r.destinationUndo=4;
  for(let i=0;i<4;i++)await control('redo').click();assert.deepEqual(canonical(await archive()),canonical(destinationFinal));r.destinationRedo=4;r.destinationHistory=true;
  const destinationSaved=await download(control('save'));admitRoyalAssets(destinationSaved);await load(destinationSaved);assert.deepEqual(canonical(await archive()),canonical(destinationFinal));r.destinationSaveOpen=true;
  r.finalBuildings=final.project.world.entities.filter(e=>e.kind==='building').length;r.elapsedMs=performance.now()-started;
  verifyRp10Primary(r,{...manifest,...producer,engine,scene,inputSha256:input.inputSha256,runId:r.runId,attempt:r.attempt});
  await writeFile(resolve(directory,'royal-palette-rp10-'+engine+'-'+scene+'.json'),JSON.stringify(r,null,2)+'\n');return r;
 }catch(e){await writeFile(resolve(directory,'royal-palette-rp10-'+engine+'-'+scene+'-failed.json'),JSON.stringify({...r,message:e.message,stack:e.stack},null,2));await page.screenshot({path:resolve(directory,'royal-palette-rp10-'+engine+'-'+scene+'-failed.png')}).catch(()=>{});throw e;}finally{await page.close();}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const engine=process.argv[2]??'chromium',scene=process.argv[3]??'village',types=await import('playwright'),browser=await types[engine].launch({headless:true,...(process.env.RP10_CHROMIUM_PATH&&engine==='chromium'?{executablePath:process.env.RP10_CHROMIUM_PATH,args:['--no-sandbox']}: {})});try{await qualifyRp10Primary(browser,engine,scene);}finally{await browser.close();}}

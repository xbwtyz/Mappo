import {openReplacingCity} from './native-replacement-actions.mjs';
import {nwReadMountedArchive,nwCaptureCameraFrame,nwFramePoint} from './native-browser-helpers.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {paletteBrowserInput,paletteBrowserIdentity,paletteTapestryInput,paletteTapestryIdentity} from './royal-palette-fixture.mjs';
import {verifyNativePreview} from './native-playable.mjs';
export {paletteBrowserIdentity} from './royal-palette-fixture.mjs';
export const PALETTE_READS=Object.freeze(['pack','state','style','override','junction']);
export function verifyPaletteReceipt(r,m){
 assert.equal(r.version,1);assert.equal(r.kind,'royal-palette-rp01');for(const k of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(r[k],m[k]);assert(['chromium','firefox'].includes(r.engine));assert.equal(r.offline,true);assert.deepEqual(r.errors,[]);assert.deepEqual(r.network,[]);assert.deepEqual(r.proofs.map(p=>p.label),PALETTE_READS);for(const p of r.proofs){assert.equal(p.work.success,true);assert.equal(p.work.limit,p.label==='pack'?2000000:6000000);assert(Number.isSafeInteger(p.work.spent)&&p.work.spent>0&&p.work.spent<=p.work.limit);}for(const f of ['contract','immutable','readOnly','noInstalledPalette','invalidAtomic','actualJunction','noApplyAuthority','localOverrides'])assert.equal(r[f],true,f);assert.equal(r.acceptedEdits,0);assert(Number.isFinite(r.elapsedMs)&&r.elapsedMs>0);return true;
}
export async function qualifyPaletteBrowser(browser,engine,directory='artifacts/native-preview'){
 const manifest=await verifyNativePreview(directory),input=await paletteBrowserInput(),identity=await paletteBrowserIdentity(),page=await browser.newPage({viewport:{width:1600,height:1000},offline:true}),start=performance.now(),r={version:1,kind:'royal-palette-rp01',...manifest,...identity,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null,offline:true,errors:[],network:[],proofs:[],acceptedEdits:0};page.on('pageerror',e=>r.errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))r.network.push(q.url());});
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await page.locator('#nw-open').setInputFiles({name:'palette-foundation.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input.document))});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  const result=await page.evaluate(input=>{const a=window.Mappo,before=JSON.stringify(a.world.getSnapshot()),history=JSON.stringify(a.edit.history()),work=JSON.stringify(a.edit.lastAttempt()),contract=a.world.getPaletteContract();if(a.apiVersion!=='0.72.0'||contract.slots.length!==16||!Object.isFrozen(contract.precedence))throw Error('wrong/flexible contract');const out={contract:true,proofs:[],immutable:true};
   const invoke=(label,name,request)=>{const x=a.world[name](request);if(!Object.isFrozen(x)||x.inspectionOnly!==true)throw Error('mutable/non-inspection result');out.proofs.push({label,work:x.work});return x;};
   const pack=invoke('pack','inspectStylePack',{text:JSON.stringify(input.pack)});if(pack.resources!==1||pack.recipes!==2||pack.decodedPixels!==1)throw Error('wrong pack summary');const state=invoke('state','inspectPaletteState',{text:JSON.stringify(input.state)});if(state.plannedRecords!==5)throw Error('wrong capacity summary');const style=invoke('style','resolvePaletteStyle',{text:JSON.stringify(input.state),slot:'ground.fill',point:{x:0,y:0},targetId:null});if(style.recipe.key!=='ground'||style.source.scope!=='city')throw Error('wrong inheritance');
   const local=structuredClone(input.state);local.libraries[0].overrides=[{...structuredClone(local.libraries[0].pack.recipes[0]),opacity:.4}];const customized=invoke('override','resolvePaletteStyle',{text:JSON.stringify(local),slot:'ground.fill',point:{x:0,y:0},targetId:null});if(customized.recipe.opacity!==.4||local.libraries[0].pack.recipes[0].opacity!==1)throw Error('lost local/base separation');out.localOverrides=true;
   const entities=a.world.getSnapshot().project.world.entities,junction=entities.find(e=>e.kind==='junction'),roads=entities.filter(e=>e.kind==='road'&&(e.payload.startId===junction.id||e.payload.endId===junction.id)).sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0),j=invoke('junction','resolvePaletteJunction',{text:JSON.stringify(input.state),junctionId:junction.id});if(j.source.incidentRoadId!==roads[0].id||j.recipe.key!=='road')throw Error('wrong physical incident road');out.actualJunction=true;
   for(const mutate of [p=>p.requiredDomains.push('mappo.future/1'),p=>p.recipes[0].material.resourceKey='missing',p=>p.resources[0].imagery.rgba=['bad'],p=>p.execute='alert(1)']){const p=structuredClone(input.pack);mutate(p);let refused=false;try{a.world.inspectStylePack({text:JSON.stringify(p)});}catch(e){refused=!!e.diagnostic||/Palette|archive/.test(e.message);}if(!refused)throw Error('invalid pack accepted');if(JSON.stringify(a.world.getSnapshot())!==before)throw Error('invalid pack changed accepted city');}out.invalidAtomic=true;
   if(a.edit.installStylePack!==undefined||a.world.installStylePack!==undefined)throw Error('premature install authority');out.noApplyAuthority=true;out.readOnly=JSON.stringify(a.world.getSnapshot())===before&&JSON.stringify(a.edit.history())===history&&JSON.stringify(a.edit.lastAttempt())===work;out.noInstalledPalette=!a.world.getSnapshot().project.world.entities.some(e=>/palette|style|paint/i.test(e.kind));return out;
  },input);Object.assign(r,result);r.elapsedMs=performance.now()-start;verifyPaletteReceipt(r,{...manifest,...identity,engine,runId:r.runId,attempt:r.attempt});await writeFile(resolve(directory,'royal-palette-'+engine+'.json'),JSON.stringify(r,null,2)+'\n');console.log('ROYAL_PALETTE_FOUNDATION '+JSON.stringify({engine,reads:r.proofs.length,acceptedEdits:0,elapsedMs:r.elapsedMs}));return r;
 }finally{await page.close();}
}

export function verifyPaletteDeskReceipt(receipt,expected){
 assert.equal(receipt.version,1);
 assert.equal(receipt.kind,'royal-palette-rp02');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert.deepEqual(receipt.acceptedEdits,['solid','texture','border','reset']);
 assert.equal(receipt.reopened,true);
 assert.deepEqual(receipt.errors,[]);
 assert.deepEqual(receipt.network,[]);
}

export async function qualifyPaletteDesk(browser,engine,directory='artifacts/native-preview'){
 const {document}=await paletteBrowserInput(),identity=await paletteBrowserIdentity(),manifest=await verifyNativePreview(directory);
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 const errors=[],network=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',request=>{if(/^https?:/.test(request.url()))network.push(request.url());});
 const field=suffix=>page.locator('#nw-palette-'+suffix);
 const control=id=>page.locator('#nw-'+id);
 const payload=(name,buffer)=>({name,mimeType:'application/json',buffer});
 const world=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette??null);
 const pixel=()=>page.locator('#nw-map').evaluate(canvas=>[...canvas.getContext('2d').getImageData(5,5,1,1).data]);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const review=async()=>{
  await field('review').click();
  await status('Review city style, then Apply or Cancel');
 };
 const apply=async()=>{
  await control('apply').click();
  await status('City style applied');
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await status('Native city generated');
  await openReplacingCity(control('open'),payload('desk-fixture.mappo.json',Buffer.from(JSON.stringify(document))));
  await status('Native archive opened');
  const before=await world(),basePixel=await pixel();
  await field('open').click();
  await field('name').fill('Moss');
  await field('color').fill('#225533');
  await review();
  assert.deepEqual(await world(),before);
  assert.equal(await palette(),null);
  assert.deepEqual(await pixel(),[34,85,51,255]);
  await control('cancel').click();
  assert.deepEqual(await world(),before);
  assert.equal(await palette(),null);
  assert.deepEqual(await pixel(),basePixel);

  await field('open').click();
  await field('name').fill('Moss');
  await field('color').fill('#225533');
  await review();
  await apply();
  const solid=await palette();
  assert.equal(solid.libraries[0].pack.recipes[0].material.color,'#225533ff');
  assert.deepEqual((await world()).project,before.project);

  await field('open').click();
  await field('material').selectOption('image');
  const png=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=2;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#885522';ctx.fillRect(0,0,2,2);
   return canvas.toDataURL().split(',')[1];
  });
  await field('file').setInputFiles({name:'texture.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(()=>document.getElementById('nw-palette-status').textContent==='texture.png');
  await field('width').fill('0');
  assert(await field('review').isDisabled());
  await field('width').fill('6');await field('height').fill('9');
  await field('rotation').fill('18');await field('opacity').fill('60');
  await review();await apply();
  const texture=await palette(),recipe=texture.libraries[0].pack.recipes[0];
  assert.equal(texture.libraries.length,1);
  assert.deepEqual(recipe.material.size,{x:6,y:9});
  assert.equal(recipe.material.rotationDegrees,18);
  assert.equal(recipe.opacity,.6);
  assert.notDeepEqual(await pixel(),basePixel);

  await field('open').click();
  await field('slot').selectOption('road.edge');
  await field('name').fill('Stone verge');await field('edge-width').fill('2');await field('edge-side').selectOption('outside');
  await review();await apply();
  const styled=await palette();
  assert.deepEqual(styled.libraries[1].pack.recipes[0].edge,{width:2,side:'outside'});
  await field('open').click();await field('slot').selectOption('ground.fill');
  await field('reset').click();await apply();
  const reset=await palette();
  assert(!reset.city.some(row=>row.slot==='ground.fill'));
  assert.equal(reset.libraries.length,2);
  assert.deepEqual(await pixel(),basePixel);
  await control('undo').click();assert.deepEqual(await palette(),styled);
  await control('redo').click();assert.deepEqual(await palette(),reset);
  await control('undo').click();assert.deepEqual(await palette(),styled);

  const download=page.waitForEvent('download');
  await control('save').click();
  const archive=await (await download).path();
  await openReplacingCity(control('open'),archive);
  await status('Native archive opened');
  assert.deepEqual(await palette(),styled);
  assert.deepEqual((await world()).project,before.project);
  assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),0);
  assert.notDeepEqual(await pixel(),basePixel);
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  const expected={...identity,...manifest,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
  const receipt={version:1,kind:'royal-palette-rp02',...expected,acceptedEdits:['solid','texture','border','reset'],reopened:true,errors,network};
  verifyPaletteDeskReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-palette-desk-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_PALETTE_DESK '+JSON.stringify({engine,acceptedEdits:4,reopened:true}));
 }finally{await page.close();}
}

const TAPESTRY_ACTIONS=['city-road','west-road','east-road','west-water','priority','shared-object','local-object','clear-object'];
export {paletteTapestryIdentity} from './royal-palette-fixture.mjs';
export function verifyPaletteTapestryReceipt(receipt,expected){
 assert.equal(receipt.version,1);
 assert.equal(receipt.kind,'royal-palette-rp03');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert.deepEqual(receipt.acceptedEdits,TAPESTRY_ACTIONS);
 for(const key of ['cancel','roadAndWaterMasks','localCustomization','inheritance','history','reopened','physicalExact'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyPaletteTapestry(browser,engine,directory='artifacts/native-preview'){
 const {document,west,east,road}=paletteTapestryInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...paletteTapestryIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp03',...expected,acceptedEdits:[],errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',e=>receipt.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const field=suffix=>page.locator('#nw-palette-'+suffix),control=id=>page.locator('#nw-'+id);
 const snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const open=async(scope,slot,target)=>{
  await field('open').click();await field('scope').selectOption(scope);
  if(target)await field('region').selectOption(target);
  await field('slot').selectOption(slot);
 };
 const style=async(name,color)=>{
  await field('collection').selectOption('');await field('name').fill(name);await field('color').fill(color);
  await field('review').click();await status('Review city style, then Apply or Cancel');
 };
 const apply=async label=>{
  await control('apply').click();await status('City style applied');receipt.acceptedEdits.push(label);
 };
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>control('map').boundingBox());
 const pixels=async points=>{
  const captured=await frame();
  const local=points.map(([x,y])=>{const point=nwFramePoint(captured,{x,y});return [point.x-captured.rect.x,point.y-captured.rect.y];});
  return control('map').evaluate((canvas,points)=>points.map(([x,y])=>{
   const rect=canvas.getBoundingClientRect(),ctx=canvas.getContext('2d');
   return [...ctx.getImageData(Math.round(x*canvas.width/rect.width),Math.round(y*canvas.height/rect.height),1,1).data];
  }),local);
 };
 const clickMap=async(x,y)=>{const point=nwFramePoint(await frame(),{x,y});await page.mouse.click(point.x,point.y);};
 const colors={city:[68,68,68,255],west:[170,34,34,255],east:[34,170,34,255],water:[68,68,170,255],lake:[142,200,223,255],local:[221,136,34,255]};
 const roadPoints=[[-39,1],[-20,1],[4,1],[20,1],[39,1]];
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);
  await status('Native city generated');
  // Retain exact pre-Canvas water/road pixels; RCV-04/05 own separate default-detail witnesses.
  await control('all-controls').click();if(!await control('administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await control('water-detail').uncheck();await control('road-detail').uncheck();
  await openReplacingCity(control('open'),{name:'districts.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await status('Native archive opened');
  const baseline=await snapshot();
  await open('city','road.surface');await style('City road','#444444');await apply('city-road');
  await open('region','road.surface',west);await style('West road','#aa2222');
  assert.deepEqual(await pixels(roadPoints),[colors.city,colors.west,colors.west,colors.city,colors.city]);
  await control('cancel').click();
  assert.equal((await palette()).regions.length,0);
  assert.deepEqual(await pixels(roadPoints),Array(5).fill(colors.city));receipt.cancel=true;
  await open('region','road.surface',west);await style('West road','#aa2222');await apply('west-road');
  await open('region','road.surface',east);await style('East road','#22aa22');await apply('east-road');
  await open('region','water.lake.fill',west);await style('West lake','#4444aa');await apply('west-water');
  assert.deepEqual(await pixels(roadPoints),[colors.city,colors.west,colors.east,colors.east,colors.city]);
  assert.deepEqual(await pixels([[-35,16],[-20,16],[0,16],[20,16]]),[colors.lake,colors.water,colors.water,colors.lake]);
  receipt.roadAndWaterMasks=true;
  await open('region','road.surface',west);await field('higher').click();await apply('priority');
  assert.deepEqual(await pixels(roadPoints),[colors.city,colors.west,colors.west,colors.east,colors.city]);

  await clickMap(38,0);
  await open('object','road.surface');
  await field('collection').selectOption({label:'West road'});await field('review').click();await apply('shared-object');
  await open('object','road.surface');
  await field('name').fill('Custom road');await field('color').fill('#dd8822');await field('review').click();await apply('local-object');
  await clickMap(0,-28);
  assert.deepEqual(await pixels(roadPoints),Array(5).fill(colors.local));
  await clickMap(38,0);
  const customized=await palette();
  const westBinding=customized.regions.find(row=>row.regionId===west).bindings.find(row=>row.slot==='road.surface');
  assert.equal(customized.libraries.find(row=>row.key===westBinding.libraryKey).pack.recipes[0].material.color,'#aa2222ff');
  receipt.localCustomization=true;

  await open('object','road.surface');
  await page.getByText('Inspect inheritance at a map point',{exact:true}).click();
  await field('probe-x').fill('0');await field('probe-y').fill('0');await field('probe').click();
  assert.match(await field('inheritance').textContent(),/road .*Custom road/i);
  await field('reset').click();await apply('clear-object');
  const cleared=await palette();
  assert.deepEqual(cleared.objects,[]);
  await clickMap(0,-28);
  assert.deepEqual(await pixels(roadPoints),[colors.city,colors.west,colors.west,colors.east,colors.city]);
  await clickMap(38,0);
  await open('object','road.surface');
  await page.getByText('Inspect inheritance at a map point',{exact:true}).click();
  await field('probe-x').fill('0');await field('probe-y').fill('0');await field('probe').click();
  assert.match(await field('inheritance').textContent(),/region .*West road/i);receipt.inheritance=true;
  await field('cancel').click();
  await control('undo').click();assert.deepEqual(await palette(),customized);
  await control('redo').click();assert.deepEqual(await palette(),cleared);receipt.history=true;
  const download=page.waitForEvent('download');await control('save').click();
  await openReplacingCity(control('open'),await (await download).path());await status('Native archive opened');
  assert.deepEqual(await palette(),cleared);receipt.reopened=true;
  const physical=(await snapshot()).project;
  assert.deepEqual(physical,baseline.project);
  assert(physical.world.entities.some(entity=>entity.id===road));receipt.physicalExact=true;
  verifyPaletteTapestryReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-palette-tapestry-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_PALETTE_TAPESTRY '+JSON.stringify({engine,acceptedEdits:receipt.acceptedEdits.length,reopened:true}));
 }finally{await page.close();}
}

const PAINTED_GROUND_EDITS=['concave','hole','separate-part','overlay','reorder','move','restyle','redraw','remove','palette-preserves-fill'];
export function verifyPaintedGroundReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp04');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert.deepEqual(receipt.acceptedEdits,PAINTED_GROUND_EDITS);
 for(const key of ['cancel','invalidAtomic','mapMasks','physicalExact','reopened','history'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyPaintedGround(browser,engine,directory='artifacts/native-preview'){
 const {document}=paletteTapestryInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...paletteTapestryIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp04',...expected,acceptedEdits:[],errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',e=>receipt.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const control=id=>page.locator('#nw-'+id),field=name=>control('paint-'+name);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette??null);
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>control('map').boundingBox());
 const trace=async(points,frame)=>{
  for(const [x,y] of points){const p=nwFramePoint(frame,{x,y});await page.mouse.click(p.x,p.y);}
 };
 const start=async(button='draw')=>{
  const camera=await frame();await field(button).click();return camera;
 };
 const review=async()=>{await field('draft-review').click();await status('Review city style, then Apply or Cancel');};
 const apply=async label=>{
  await control('apply').click();await status('City style applied');receipt.acceptedEdits.push(label);
 };
 const pixel=async(x,y)=>{
  const camera=await frame(),point=nwFramePoint(camera,{x,y}),relative=[point.x-camera.rect.x,point.y-camera.rect.y];
  return control('map').evaluate((canvas,[x,y])=>{
   const rect=canvas.getBoundingClientRect();
   return [...canvas.getContext('2d').getImageData(Math.round(x*canvas.width/rect.width),Math.round(y*canvas.height/rect.height),1,1).data];
  },relative);
 };
 const stateFixture={name:'districts.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))};
 const outer=[[-26,-12],[20,-12],[20,25],[2,25],[2,10],[-26,10]];
 const hole=[[-18,3],[-11,3],[-11,8],[-18,8]];
 const green=[51,119,68,255],gold=[187,153,51,255];
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');
  // Retain exact pre-Canvas water/road pixels; RCV-04/05 own separate default-detail witnesses.
  await control('all-controls').click();if(!await control('administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await control('water-detail').uncheck();await control('road-detail').uncheck();
  await openReplacingCity(control('open'),stateFixture);await status('Native archive opened');
  const baseline=await snapshot(),outside=await pixel(-15,5);
  await field('open').click();await field('color').fill('#337744');
  await trace(outer,await start());await review();
  assert.equal(await palette(),null);assert.deepEqual(await pixel(-15,5),green);
  await control('cancel').click();assert.equal(await palette(),null);assert.deepEqual(await pixel(-15,5),outside);receipt.cancel=true;

  await field('open').click();await field('color').fill('#337744');
  await trace(outer,await start());await review();await apply('concave');
  let [ground]= (await palette()).paintLayers;
  await field('open').click();
  await trace(hole,await start('hole'));await review();await apply('hole');
  assert.deepEqual(await pixel(-15,5),outside);
  assert.deepEqual(await pixel(-9,5),green);
  assert.deepEqual(await pixel(12,16),[142,200,223,255]); // lake remains visually above paint
  assert.deepEqual(await pixel(-12,0),[248,244,233,255]); // road remains above paint
  receipt.mapMasks=true;
  await field('open').click();
  await trace([[-41,-12],[-34,-12],[-34,-5],[-41,-5]],await start('part-add'));await review();await apply('separate-part');
  assert.equal((await palette()).paintLayers[0].operations[0].shape.polygons.length,2);

  await field('open').click();
  await trace([[-25,-21],[-17,-21],[-17,-17],[-25,-17]],await start('hole'));
  const beforeInvalid=await palette();
  await field('draft-review').click();
  await page.waitForFunction(()=>document.getElementById('nw-status').dataset.error==='true');
  assert.deepEqual(await palette(),beforeInvalid);
  await field('draft-cancel').click();receipt.invalidAtomic=true;

  await field('open').click();await field('layer').selectOption('');await field('name').fill('Gold');
  await field('material').selectOption('');await field('color').fill('#bb9933');
  await trace([[-22,-10],[-5,-10],[-5,-4],[-22,-4]],await start());await review();await apply('overlay');
  assert.deepEqual(await pixel(-12,-7),gold);
  await field('open').click();await field('lower').click();await apply('reorder');
  assert.deepEqual(await pixel(-12,-7),green);
  await field('open').click();await field('layer').selectOption(ground.key);
  await field('fill').selectOption(ground.operations[0].key);
  await field('dx').fill('4');await field('move').click();await apply('move');
  const moved=(await palette()).paintLayers[1].operations[0];
  assert.equal(moved.shape.polygons.length,2);
  assert(Math.min(...moved.shape.polygons[0].outer.map(p=>p.x))>-23);

  await field('open').click();await field('material').selectOption('');await field('color').fill('#7766aa');
  await field('restyle').click();await apply('restyle');
  await field('open').click();
  await trace([[-26,-12],[-4,-12],[-4,-4],[-26,-4]],await start('redraw'));await review();await apply('redraw');
  const redrawn=await palette();
  assert.equal(redrawn.paintLayers[1].operations[0].shape.polygons.length,1);
  await field('open').click();await field('remove').click();await apply('remove');
  const removed=await palette();assert.equal(removed.paintLayers.length,1);
  await control('undo').click();assert.deepEqual(await palette(),redrawn);
  await control('redo').click();assert.deepEqual(await palette(),removed);receipt.history=true;
  await control('palette-open').click();await control('palette-slot').selectOption('ground.fill');
  await control('palette-name').fill('City ground');await control('palette-review').click();await apply('palette-preserves-fill');
  const final=await palette();assert.deepEqual(final.paintLayers,removed.paintLayers);
  const download=page.waitForEvent('download');await control('save').click();
  await openReplacingCity(control('open'),await (await download).path());await status('Native archive opened');
  assert.deepEqual(await palette(),final);receipt.reopened=true;
  assert.deepEqual((await snapshot()).project,baseline.project);receipt.physicalExact=true;
  verifyPaintedGroundReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-painted-ground-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_PAINTED_GROUND '+JSON.stringify({engine,acceptedEdits:receipt.acceptedEdits.length,reopened:true}));
 }finally{await page.close();}
}

const LIVING_BRUSH_EDITS=['underlay','trail','crossing','erase','repaint','palette-preservation'];
export function verifyLivingBrushReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp05');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert.deepEqual(receipt.acceptedEdits,LIVING_BRUSH_EDITS);
 for(const key of ['livePreview','cancel','pointerLoss','blur','staleSession','eraseIsolation','physicalExact','reopened','history'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyLivingBrush(browser,engine,directory='artifacts/native-preview'){
 const {document}=paletteTapestryInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...paletteTapestryIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp05',...expected,acceptedEdits:[],errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',e=>receipt.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const control=id=>page.locator('#nw-'+id),field=name=>control('paint-'+name);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette??null);
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>control('map').boundingBox());
 const history=()=>page.evaluate(()=>Mappo.edit.history());
 const review=()=>status('Review city style, then Apply or Cancel');
 const apply=async label=>{
  const before=await history();
  await control('apply').click();await status('City style applied');
  const after=await history();
  assert.equal(after.undo,before.undo+1);
  receipt.acceptedEdits.push(label);
 };
 const stroke=async(button,points,{hold=false}={})=>{
  const camera=await frame(),path=points.map(([x,y])=>nwFramePoint(camera,{x,y}));
  await field(button).click();
  await page.mouse.move(path[0].x,path[0].y);
  await page.waitForFunction(()=>document.getElementById('nw-live-feedback').textContent.includes('m diameter'));
  await page.mouse.down();
  for(const p of path.slice(1))await page.mouse.move(p.x,p.y,{steps:5});
  if(!hold){await page.mouse.up();await review();}
 };
 const pixel=async(x,y)=>{
  const camera=await frame(),point=nwFramePoint(camera,{x,y}),relative=[point.x-camera.rect.x,point.y-camera.rect.y];
  return control('map').evaluate((canvas,[x,y])=>{
   const rect=canvas.getBoundingClientRect();
   return [...canvas.getContext('2d').getImageData(Math.round(x*canvas.width/rect.width),Math.round(y*canvas.height/rect.height),1,1).data];
  },relative);
 };
 const under=[51,119,68,255],top=[187,153,51,255],purple=[115,78,160,255];
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');
  // Retain exact pre-Canvas water/road pixels; RCV-04/05 own separate default-detail witnesses.
  await control('all-controls').click();if(!await control('administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await control('water-detail').uncheck();await control('road-detail').uncheck();
  await openReplacingCity(control('open'),{name:'brush-scene.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await status('Native archive opened');const baseline=await snapshot();

  await field('open').click();await field('name').fill('Undercoat');await field('color').fill('#337744');await field('size').fill('12');
  await stroke('brush',[[-30,-8],[24,-8]]);await apply('underlay');
  assert.deepEqual(await pixel(-6,-8),under);

  await field('open').click();await field('layer').selectOption('');
  await field('name').fill('Brushwork');await field('material').selectOption('');await field('color').fill('#bb9933');await field('size').fill('6');
  const before=await palette();
  await stroke('brush',[[-24,-8],[-14,-7],[-4,-8],[18,-8]],{hold:true});
  assert.deepEqual(await palette(),before);
  await page.waitForFunction(()=>Number(document.getElementById('nw-live-feedback').textContent.match(/(\d+) points/)?.[1])>=2);receipt.livePreview=true;
  await page.keyboard.press('Escape');await page.mouse.up();
  assert.deepEqual(await palette(),before);assert.equal(await history().then(h=>h.undo),1);
  receipt.cancel=true;

  await field('open').click();
  await control('map').evaluate(canvas=>canvas.addEventListener('pointerdown',event=>{canvas.dataset.testPointer=event.pointerId;},{once:true}));
  await stroke('brush',[[-24,-8],[18,-8]],{hold:true});
  await control('map').evaluate(canvas=>canvas.dispatchEvent(new PointerEvent('lostpointercapture',{pointerId:Number(canvas.dataset.testPointer),bubbles:true})));
  await status('Brush stroke canceled');await page.mouse.up();assert.deepEqual(await palette(),before);receipt.pointerLoss=true;

  await field('open').click();
  await stroke('brush',[[-24,-8],[18,-8]],{hold:true});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await status('Brush stroke canceled');await page.mouse.up();assert.deepEqual(await palette(),before);receipt.blur=true;

  await field('open').click();
  await stroke('brush',[[-24,-8],[-14,-7],[-4,-8],[18,-8]]);
  await apply('trail');
  assert.deepEqual(await pixel(-6,-8),top);
  assert((await palette()).paintLayers[1].operations[0].shape.points.length>=3);

  await field('open').click();await field('fill').selectOption((await palette()).paintLayers[1].operations[0].key);
  await stroke('brush',[[12,-10],[12,19]]);await apply('crossing');
  assert.deepEqual(await pixel(12,0),[248,244,233,255]);
  assert.deepEqual(await pixel(12,16),[142,200,223,255]);

  await field('open').click();await field('size').fill('5');
  await stroke('eraser',[[-6,-11],[-6,-5]]);await apply('erase');
  const erased=await palette(),mask=erased.paintLayers[1].operations.at(-1);
  assert.equal(mask.mode,'erase');assert.equal(mask.binding,null);assert.equal(mask.shape.radius,2.5);
  assert.deepEqual(await pixel(-6,-8),under);
  assert.deepEqual(await pixel(7,-8),top);
  receipt.eraseIsolation=true;

  await field('open').click();await field('material').selectOption('');await field('color').fill('#734ea0');await field('size').fill('3');
  await stroke('brush',[[-6,-8]]);await apply('repaint');
  const repainted=await palette();
  assert.equal(repainted.paintLayers[1].operations.at(-1).shape.points.length,1);
  assert.deepEqual(await pixel(-6,-8),purple);
  await control('undo').click();assert.deepEqual(await palette(),erased);assert.deepEqual(await pixel(-6,-8),under);
  await control('redo').click();assert.deepEqual(await palette(),repainted);assert.deepEqual(await pixel(-6,-8),purple);receipt.history=true;

  await control('palette-open').click();await control('palette-slot').selectOption('ground.fill');
  await control('palette-name').fill('City ground');await control('palette-review').click();await apply('palette-preservation');
  const savedPalette=await palette();assert.deepEqual(savedPalette.paintLayers,repainted.paintLayers);
  const download=page.waitForEvent('download');await control('save').click();
  await field('open').click();await field('brush').click();
  await openReplacingCity(control('open'),await (await download).path());await status('Native archive opened');
  assert(await field('drawing').isHidden());receipt.staleSession=true;
  assert.deepEqual(await palette(),savedPalette);assert.deepEqual(await pixel(-6,-8),purple);receipt.reopened=true;
  assert.deepEqual((await snapshot()).project,baseline.project);receipt.physicalExact=true;
  verifyLivingBrushReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-living-brush-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_LIVING_BRUSH '+JSON.stringify({engine,acceptedEdits:receipt.acceptedEdits.length,reopened:true}));
 }finally{await page.close();}
}

export {dressedHighwaysIdentity} from './royal-palette-fixture.mjs';
export function verifyDressedHighwaysReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp06');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 for(const key of ['surface','edges','junction','tJunction','anchoring','cancel','history','reopened','physicalExact','bridge'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyDressedHighways(browser,engine,directory='artifacts/native-preview'){
 const {dressedHighwaysInput,dressedHighwaysIdentity}=await import('./royal-palette-fixture.mjs');
 const {document,center,south}=dressedHighwaysInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...dressedHighwaysIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp06',...expected,errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',e=>receipt.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const get=id=>page.locator('#nw-'+id),field=id=>get('palette-'+id);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette);
 const snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot().project);
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>get('map').boundingBox());
 const pixel=async(x,y)=>{
  const camera=await frame(),p=nwFramePoint(camera,{x,y});
  return get('map').evaluate((canvas,[x,y])=>{
   const r=canvas.getBoundingClientRect();
   return [...canvas.getContext('2d').getImageData(Math.round(x*canvas.width/r.width),Math.round(y*canvas.height/r.height),1,1).data];
  },[p.x-camera.rect.x,p.y-camera.rect.y]);
 };
 const open=async slot=>{await field('open').click();await field('slot').selectOption(slot);};
 const commit=async()=>{await field('review').click();await get('apply').click();await status('City style applied');};
 const load=async document=>{
  await openReplacingCity(get('open'),{name:'highways.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await status('Native archive opened');
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');
  await load(document);const before=await snapshot();
  await open('road.surface');await field('name').fill('Directional paving');await field('material').selectOption('image');
  const png=await page.evaluate(()=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=8;
   const c=canvas.getContext('2d');c.fillStyle='#cc4422';c.fillRect(0,0,4,8);c.fillStyle='#2255cc';c.fillRect(4,0,4,8);
   return canvas.toDataURL().split(',')[1];
  });
  await field('file').setInputFiles({name:'bands.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(()=>document.getElementById('nw-palette-status').textContent==='bands.png');
  await field('width').fill('8');await field('height').fill('8');await field('anchor').selectOption('surface');
  await commit();
  assert.deepEqual(await pixel(-37,-30),[204,68,34,255]);
  assert.deepEqual(await pixel(-33,-30),[34,85,204,255]);
  assert.deepEqual(await pixel(-10,-18),[204,68,34,255]);
  assert.deepEqual(await pixel(-10,-14),[34,85,204,255]);
  receipt.surface=true;

  await open('road.edge');await field('name').fill('Gold verge');await field('color').fill('#ddaa33');
  await field('edge-width').fill('1');await field('edge-side').selectOption('outside');
  await field('review').click();
  assert.deepEqual(await pixel(-22,-27.5),[221,170,51,255]);
  const prior=await palette();await get('cancel').click();assert.deepEqual(await palette(),prior);receipt.cancel=true;
  await open('road.edge');await field('name').fill('Gold verge');await field('color').fill('#ddaa33');
  await field('edge-width').fill('1');await field('edge-side').selectOption('outside');await commit();
  assert.deepEqual(await pixel(-22,-27.5),[221,170,51,255]);
  assert.notDeepEqual(await pixel(-22,-30),[221,170,51,255]);receipt.edges=true;

  await open('junction.surface');await field('name').fill('Junction stone');await field('color').fill('#9955aa');await commit();
  assert.deepEqual(await pixel(5,-50),[153,85,170,255]);
  const saved=await palette();
  const resolved=await page.evaluate(({id,text})=>Mappo.world.resolvePaletteJunction({text,junctionId:id}),{id:center,text:JSON.stringify(saved)});
  assert.equal(resolved.recipe.name,'Junction stone');receipt.junction=true;
  await get('undo').click();await get('redo').click();assert.deepEqual(await palette(),saved);receipt.history=true;
  assert.deepEqual(await snapshot(),before);receipt.physicalExact=true;
  const download=page.waitForEvent('download');await get('save').click();
  await openReplacingCity(get('open'),await (await download).path());await status('Native archive opened');
  assert.deepEqual(await palette(),saved);assert.deepEqual(await pixel(-10,-18),[204,68,34,255]);receipt.reopened=true;

  await get('zoom-in').click();await get('zoom-in').click();
  assert.deepEqual(await pixel(-10,-18),[204,68,34,255]);receipt.anchoring=true;
  const tee=structuredClone(document);
  tee.project.world.entities=tee.project.world.entities.filter(entity=>entity.id!==south);
  tee.palette=saved;tee.requiredDomains.push('mappo.palette-city/1');
  await load(tee);
  assert.deepEqual(await pixel(5,-50),[153,85,170,255]);receipt.tJunction=true;

  const {automaticBridgesInputs}=await import('./royal-automatic-bridges-browser.mjs');
  const chain=automaticBridgesInputs().chainDocument;
  await load(chain);const bridgeBefore=await snapshot();
  await open('bridge.iron.deck');await field('name').fill('Bridge deck');await field('color').fill('#aadd44');await commit();
  assert.deepEqual(await pixel(50,0),[170,221,68,255]);
  assert.deepEqual(await pixel(75,0),[170,221,68,255]);
  await open('bridge.iron.edge');await field('name').fill('Bridge rail');await field('color').fill('#bb7722');
  await field('edge-width').fill('1');await field('edge-side').selectOption('inside');await commit();
  assert.deepEqual(await pixel(50,3.5),[187,119,34,255]);
  assert.deepEqual(await snapshot(),bridgeBefore);receipt.bridge=true;
  verifyDressedHighwaysReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-dressed-highways-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_DRESSED_HIGHWAYS '+JSON.stringify({engine,reopened:true}));
 }finally{await page.close();}
}

export {paintedWatersIdentity} from './royal-palette-fixture.mjs';
export function verifyPaintedWatersReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp07');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 for(const key of ['fills','opacity','landSide','waterSide','islands','overlap','cancel','bankEdit','regional','texture','crossing','history','reopened','physicalExact'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyPaintedWaters(browser,engine,directory='artifacts/native-preview'){
 const {paintedWatersInput,paintedWatersIdentity}=await import('./royal-palette-fixture.mjs');
 const {document,lake}=paintedWatersInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...paintedWatersIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp07',...expected,errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',e=>receipt.errors.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const get=id=>page.locator('#nw-'+id),field=id=>get('palette-'+id);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette);
 const snapshot=()=>page.evaluate(()=>{
  const p=Mappo.world.getSnapshot().project,w=p.world;
  const ordered=rows=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {...p,world:{...w,entities:ordered(w.entities),relations:ordered(w.relations)}};
 });
 const frame=()=>nwCaptureCameraFrame(()=>page.evaluate(nwReadMountedArchive,{cameraOnly:true}),()=>get('map').boundingBox());
 const pixel=async(x,y)=>{
  const camera=await frame(),p=nwFramePoint(camera,{x,y});
  return get('map').evaluate((canvas,[x,y])=>{
   const r=canvas.getBoundingClientRect();
   return [...canvas.getContext('2d').getImageData(Math.round(x*canvas.width/r.width),Math.round(y*canvas.height/r.height),1,1).data];
  },[p.x-camera.rect.x,p.y-camera.rect.y]);
 };
 const open=async slot=>{await field('open').click();await field('slot').selectOption(slot);};
 const commit=async()=>{await field('review').click();await get('apply').click();await status('City style applied');};
 const blue=[34,102,136,255],gold=[221,170,51,255],green=[51,119,68,255];
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');
  // Retain the original deck-over-shore compositor pixels; RCV-05 covers detailed decks.
  await get('all-controls').click();if(!await get('administration').evaluate(e=>e.open))await page.locator('#nw-administration > summary').click();await get('road-detail').uncheck();
  // A separate water-free control preserves the exact world, camera and ground seed.
  // Procedural ground varies by coordinate: a nearby dry pixel is not an oracle.
  const groundDocument=structuredClone(document);groundDocument.project.world.entities=groundDocument.project.world.entities.filter(entity=>entity.kind!=='waterBody');
  await openReplacingCity(get('open'),{name:'water-free-control.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(groundDocument))});await status('Native archive opened');
  const exposedGround={fill:await pixel(-35,16),land:await pixel(-41,16),islandSide:await pixel(-24,22)};
  await openReplacingCity(get('open'),{name:'water-palette.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await status('Native archive opened');
  const before=await snapshot(),island=await pixel(-21,22);
  for(const [slot,color,name] of [['water.lake.fill','#226688','Lake'],['water.river.fill','#337744','River'],['water.ocean.fill','#6655aa','Ocean']]){
   await open(slot);await field('name').fill(name);await field('color').fill(color);await commit();
  }
  assert.deepEqual(await pixel(-35,16),blue);
  assert.deepEqual(await pixel(-25,-22),green);
  assert.deepEqual(await pixel(25,-20),[102,85,170,255]);receipt.fills=true;

  await open('water.lake.fill');await field('opacity').fill('0');await field('review').click();
  assert.deepEqual(await pixel(-35,16),exposedGround.fill);
  await get('cancel').click();assert.deepEqual(await pixel(-35,16),blue);receipt.opacity=true;receipt.cancel=true;
  await open('water.shore');await field('name').fill('Sand banks');await field('color').fill('#ddaa33');
  await field('edge-width').fill('2');await field('edge-side').selectOption('land');await commit();
  assert.deepEqual(await pixel(-41,16),gold);assert.deepEqual(await pixel(-39,16),blue);receipt.landSide=true;
  assert.deepEqual(await pixel(-24,22),gold);assert.deepEqual(await pixel(-21,22),island);receipt.islands=true;
  assert.deepEqual(await pixel(11,20),blue);assert.deepEqual(await pixel(13,20),blue);receipt.overlap=true;
  const landStyle=await palette();
  await open('water.shore');await field('edge-side').selectOption('water');await commit();
  assert.deepEqual(await pixel(-41,16),exposedGround.land);assert.deepEqual(await pixel(-39,16),gold);
  assert.deepEqual(await pixel(-26,22),gold);assert.deepEqual(await pixel(-24,22),exposedGround.islandSide);receipt.waterSide=true;
  const waterStyle=await palette();
  assert.deepEqual(await snapshot(),before);receipt.physicalExact=true;
  await get('undo').click();assert.deepEqual(await palette(),landStyle);
  await get('redo').click();assert.deepEqual(await palette(),waterStyle);receipt.history=true;

  await open('water.shore');await field('scope').selectOption('region');
  await field('collection').selectOption('');await field('name').fill('Hidden regional shore');
  await field('edge-width').fill('4');await field('edge-side').selectOption('land');await field('opacity').fill('0');await commit();
  assert.deepEqual(await pixel(-29,11),blue);
  assert.deepEqual(await pixel(-39,11),gold);
  await get('undo').click();assert.deepEqual(await palette(),waterStyle);receipt.regional=true;

  // A physical bank edit must move its visual shore without changing the palette.
  const camera=await frame(),point=nwFramePoint(camera,{x:-34,y:28});
  await page.mouse.click(point.x,point.y);
  assert.equal(await get('entity').inputValue(),lake);
  await get('water-toggle').click();await get('water-reshape').click();
  const drawing=await frame();
  for(const [x,y] of [[-44,10],[12,10],[12,35],[-44,35]]){
   const p=nwFramePoint(drawing,{x,y});await page.mouse.click(p.x,p.y);
  }
  await get('map').focus();await page.keyboard.press('e');
  assert(await get('apply').isEnabled(),await get('status').textContent());
  await page.keyboard.press('e');
  assert.deepEqual(await palette(),waterStyle);
  const changed=await snapshot();
  assert.notDeepEqual(changed,before);
  assert.deepEqual(changed.world.entities.find(entity=>entity.id===lake).geometry.polygons[0].holes,
   before.world.entities.find(entity=>entity.id===lake).geometry.polygons[0].holes);
  await get('map').focus();await page.keyboard.press('Escape');
  // Move the pointer away from selection/hover guides before reading material.
  const empty=nwFramePoint(await frame(),{x:0,y:-36});await page.mouse.move(empty.x,empty.y);
  assert.deepEqual(await pixel(-43,16),gold);receipt.bankEdit=true;
  const download=page.waitForEvent('download');await get('save').click();
  await openReplacingCity(get('open'),await (await download).path());await status('Native archive opened');
  assert.deepEqual(await palette(),waterStyle);assert.deepEqual(await snapshot(),changed);
  assert.deepEqual(await pixel(-43,16),gold);receipt.reopened=true;
  await open('water.shore');await field('scope').selectOption('city');
  await field('slot').selectOption('water.shore');await field('material').selectOption('image');
  const png=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=c.height=8;const ctx=c.getContext('2d');
   ctx.fillStyle='#cc4422';ctx.fillRect(0,0,4,8);ctx.fillStyle='#2255cc';ctx.fillRect(4,0,4,8);
   return c.toDataURL().split(',')[1];
  });
  await field('file').setInputFiles({name:'shore.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
  await page.waitForFunction(()=>document.getElementById('nw-palette-status').textContent==='shore.png');
  await field('anchor').selectOption('surface');await field('width').fill('8');await field('height').fill('8');
  await commit();
  assert.deepEqual(await pixel(15,-29),[204,68,34,255]);assert.deepEqual(await pixel(19,-29),[34,85,204,255]);
  receipt.texture=true;
  const {automaticBridgesInputs}=await import('./royal-automatic-bridges-browser.mjs');
  const chain=automaticBridgesInputs().chainDocument;
  await openReplacingCity(get('open'),{name:'shore-crossing.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(chain))});
  await status('Native archive opened');const chainBefore=await snapshot();
  await open('water.shore');await field('name').fill('Bridge bank');await field('color').fill('#ddaa33');
  await field('edge-width').fill('3');await field('edge-side').selectOption('water');await commit();
  // The accepted iron deck remains above shoreline appearance.
  assert.deepEqual(await pixel(50,0),[141,164,174,255]);
  assert.deepEqual(await snapshot(),chainBefore);receipt.crossing=true;
  verifyPaintedWatersReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-painted-waters-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_PAINTED_WATERS '+JSON.stringify({engine,reopened:true}));
 }finally{await page.close();}
}

export function verifyStyleExchangeReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp08');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 for(const key of ['separate','cancel','localCustomization','update','reset','explicitIncoming','retainedRemoval','exportClosure','crossCity','invalidAtomic','staleFile','reopened','physicalExact'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
}
export async function qualifyStyleExchange(browser,engine,directory='artifacts/native-preview'){
 const input=await paletteBrowserInput(),identity=await paletteBrowserIdentity(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...identity,engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp08',...expected,errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',error=>receipt.errors.push(error.message));
 page.on('request',request=>{if(/^https?:/.test(request.url()))receipt.network.push(request.url());});
 const get=id=>page.locator('#nw-'+id),exchange=id=>get('style-'+id),desk=id=>get('palette-'+id);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const palette=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()).palette??null);
 const snapshot=()=>page.evaluate(()=>Mappo.world.getSnapshot());
 const upload=async pack=>{
  await exchange('file').setInputFiles({name:'styles.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(pack))});
  await page.waitForFunction(()=>!document.getElementById('nw-style-preview').disabled);
 };
 const apply=async()=>{await get('apply').click();await status('City style applied');};
 const install=async()=>{
  await exchange('open').click();await upload(input.pack);await exchange('preview').click();
  await exchange('review').click();await apply();
 };
 const update=async pack=>{
  await exchange('open').click();await exchange('mode').selectOption('update');await upload(pack);await exchange('preview').click();
 };
 const downloadText=async control=>{
  const pending=page.waitForEvent('download');await control.click();
  const {readFile}=await import('node:fs/promises');
  return readFile(await (await pending).path(),'utf8');
 };
 const load=async document=>{
  await openReplacingCity(get('open'),{name:'destination.mappo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(document))});
  await status('Native archive opened');
 };
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');
  await load(input.document);const before=await snapshot();
  await exchange('open').click();await upload(input.pack);await exchange('preview').click();
  await exchange('review').click();
  assert.equal(await palette(),null);await get('cancel').click();assert.equal(await palette(),null);receipt.cancel=true;
  await install();await install();
  const libraries=(await palette()).libraries,first=libraries[0].key,second=libraries[1].key;
  assert.notEqual(first,second);assert.deepEqual(libraries[0].pack,libraries[1].pack);receipt.separate=true;

  await desk('open').click();await desk('slot').selectOption('ground.fill');await desk('collection').selectOption(first+'/ground');
  await desk('review').click();await apply();
  await desk('open').click();await desk('opacity').fill('40');await desk('review').click();await apply();
  const local=await palette();
  assert.equal(local.libraries[0].pack.recipes[0].opacity,1);
  assert.equal(local.libraries[0].overrides[0].opacity,.4);receipt.localCustomization=true;

  const incoming=structuredClone(input.pack);incoming.revision=2;incoming.resources[0].imagery.rgba=['AAD//w=='];
  await update(incoming);
  assert(await page.locator('[data-update-key="ground"]').isVisible());
  assert.equal(await page.locator('[data-update-key="ground"]').inputValue(),'keep');
  await exchange('review').click();await apply();
  const updated=await palette(),updatedLibrary=updated.libraries[0];
  assert.equal(updatedLibrary.pack.revision,2);
  assert.equal(updatedLibrary.pack.resources[0].imagery.rgba[0],'AAD//w==');
  assert.equal(updatedLibrary.resources[0].imagery.rgba[0],'/wAA/w==');
  assert.equal(updatedLibrary.overrides[0].opacity,.4);
  assert.deepEqual(updated.libraries[1],local.libraries[1]);receipt.update=true;

  await exchange('open').click();await exchange('recipe').selectOption('ground');await exchange('reset').click();await apply();
  assert.deepEqual((await palette()).libraries[0].overrides,[]);
  await get('undo').click();assert.deepEqual(await palette(),updated);receipt.reset=true;
  const incoming3={...incoming,revision:3};
  await update(incoming3);await page.locator('[data-update-key="ground"]').selectOption('incoming');
  await exchange('review').click();await apply();
  assert.equal((await palette()).libraries[0].overrides,undefined);receipt.explicitIncoming=true;

  const removed={...incoming,revision:4,recipes:[incoming.recipes[1]],resources:[],requiredDomains:['mappo.palette/1']};
  await update(removed);
  await page.locator('[data-update-key="ground"]').selectOption('incoming');
  await page.waitForFunction(()=>document.getElementById('nw-style-status').textContent.includes('binding'));
  assert(await exchange('review').isDisabled());
  await page.locator('[data-update-key="ground"]').selectOption('keep');
  await exchange('review').click();await apply();
  const retained=await palette();
  assert.equal(retained.libraries[0].retained[0].key,'ground');
  assert.equal(retained.city[0].libraryKey,first);receipt.retainedRemoval=true;

  await exchange('open').click();await exchange('recipe').selectOption('ground');
  const selected=JSON.parse(await downloadText(exchange('export-recipe')));
  assert.equal(selected.recipes.length,1);assert.equal(selected.resources.length,1);
  assert.equal(selected.resources[0].imagery.rgba[0],'AAD//w==');
  assert(!JSON.stringify(selected).includes(input.document.project.world.id));
  const collection=JSON.parse(await downloadText(exchange('export-all')));
  assert.equal(collection.packs.length,2);
  assert(!Object.hasOwn(collection,'project'));receipt.exportClosure=true;
  assert(await exchange('remove').isDisabled());
  await exchange('installed').selectOption(second);await exchange('remove').click();await apply();
  assert.equal((await palette()).libraries.length,1);
  await get('undo').click();assert.deepEqual(await palette(),retained);
  assert.deepEqual((await snapshot()).project,before.project);receipt.physicalExact=true;

  const destination=structuredClone(input.document);destination.project.world.name='Destination city';
  destination.project.world.id='w:'+'d'.repeat(32);destination.documentId='d:'+'e'.repeat(32);
  await load(destination);
  await exchange('open').click();await upload(collection);await exchange('preview').click();await exchange('review').click();await apply();
  const imported=await palette();
  assert.equal(imported.libraries.length,2);
  assert(imported.libraries.every(row=>row.key!==first&&row.key!==second));
  assert.deepEqual(imported.city,[]);
  assert.equal((await snapshot()).project.world.id,destination.project.world.id);receipt.crossCity=true;
  const importedCopy=structuredClone(imported);
  await exchange('open').click();
  await exchange('file').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"format":"mappo-style-pack","script":"run"}')});
  await page.waitForFunction(()=>document.getElementById('nw-style-status').textContent.length>0);
  assert(await exchange('review').isDisabled());assert.deepEqual(await palette(),importedCopy);receipt.invalidAtomic=true;
  await exchange('cancel').click();

  // Hold the ordinary File read across a real city replacement.
  await exchange('open').click();
  await page.evaluate(()=>{
   const original=File.prototype.arrayBuffer;
   window.__styleReadOriginal=original;
   File.prototype.arrayBuffer=function(){return new Promise(resolve=>{window.__releaseStyleRead=()=>original.call(this).then(resolve);});};
  });
  await exchange('file').setInputFiles({name:'delayed.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input.pack))});
  await page.waitForFunction(()=>typeof window.__releaseStyleRead==='function');
  await page.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(destination));
  await page.evaluate(async()=>{
   File.prototype.arrayBuffer=window.__styleReadOriginal;await window.__releaseStyleRead();
   delete window.__styleReadOriginal;delete window.__releaseStyleRead;
  });
  assert(await exchange('review').isDisabled());assert.equal(await palette(),null);receipt.staleFile=true;
  await exchange('cancel').click();
  await load(destination);
  await exchange('open').click();await upload(collection);await exchange('preview').click();await exchange('review').click();await apply();
  const saved=await palette(),download=page.waitForEvent('download');
  await get('save').click();await openReplacingCity(get('open'),await (await download).path());await status('Native archive opened');
  assert.deepEqual(await palette(),saved);receipt.reopened=true;
  verifyStyleExchangeReceipt(receipt,expected);
  await writeFile(resolve(directory,'royal-style-exchange-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_STYLE_EXCHANGE '+JSON.stringify({engine,reopened:true}));
 }finally{await page.close();}
}

export {creatorBrowserIdentity} from './royal-palette-fixture.mjs';
export function verifyCreatorReceipt(receipt,expected){
 assert.equal(receipt.version,1);assert.equal(receipt.kind,'royal-palette-rp09');
 for(const key of ['source','sha256','engine','runId','attempt','inputSha256'])assert.equal(receipt[key],expected[key],key);
 assert(['chromium','firefox'].includes(receipt.engine));
 assert.deepEqual(receipt.slots,['ground.fill','road.surface','road.edge','path.surface','path.edge','junction.surface','water.river.fill','water.lake.fill','water.ocean.fill','water.shore','bridge.wood.deck','bridge.wood.edge','bridge.stone.deck','bridge.stone.edge','bridge.iron.deck','bridge.iron.edge']);
 for(const key of ['handbook','templates','starter','documentedScale','noCode','authorship','exportImport','invalidAtomic','history','reopened','physicalExact','packDefaults','packDefaultsCancel','packDefaultsScopes','packDefaultsChoice','packDefaultsStale'])assert.equal(receipt[key],true,key);
 assert.deepEqual(receipt.errors,[]);assert.deepEqual(receipt.network,[]);
 return true;
}
export async function qualifyCreatorHandbook(browser,engine,directory='artifacts/native-preview'){
 const {creatorBrowserInput,creatorBrowserIdentity}=await import('./royal-palette-fixture.mjs');
 const {readFile}=await import('node:fs/promises');
 const {nwDecodePalettePackText}=await import('../../src/native/engine/world-archive.js');
 const input=await creatorBrowserInput(),manifest=await verifyNativePreview(directory);
 const expected={...manifest,...await creatorBrowserIdentity(),engine,runId:process.env.GITHUB_RUN_ID??null,attempt:process.env.GITHUB_RUN_ATTEMPT??null};
 const receipt={version:1,kind:'royal-palette-rp09',...expected,slots:[],errors:[],network:[]};
 const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true,acceptDownloads:true});
 page.on('pageerror',error=>receipt.errors.push(error.message));page.on('request',r=>{if(/^https?:/.test(r.url()))receipt.network.push(r.url());});
 const get=id=>page.locator('#nw-'+id),style=id=>get('style-'+id),desk=id=>get('palette-'+id);
 const status=text=>page.waitForFunction(value=>document.getElementById('nw-status').textContent===value,text);
 const archive=()=>page.evaluate(()=>JSON.parse(Mappo.world.exportArchive()));
 const payload=value=>({name:'creator.json',mimeType:'application/json',buffer:Buffer.from(typeof value==='string'?value:JSON.stringify(value))});
 const load=async()=>{await openReplacingCity(get('open'),payload(input.document));await status('Native archive opened');};
 const apply=async()=>{await get('apply').click();await status('City style applied');};
 const upload=async value=>{await style('file').setInputFiles(payload(value));await page.waitForFunction(()=>!document.getElementById('nw-style-preview').disabled);};
 const download=async control=>{const event=page.waitForEvent('download');await control.click();return await (await event).path();};
 try{
  await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await status('Native city generated');await load();
  const before=await archive();
  await style('open').click();await style('handbook').locator('summary').click();
  assert(await style('handbook').getAttribute('open')!==null);
  assert((await style('handbook').innerText()).includes('tight bends'));
  assert((await style('surfaces').locator('tr').count())===17);
  const guide=await readFile(await download(style('download-guide')),'utf8');assert(guide.includes('U — along road')&&guide.includes('512 × 64 px'));
  const handbook=await readFile(await download(style('download-handbook')),'utf8');assert(handbook.includes('AI artist')&&handbook.includes('4,194,304'));receipt.handbook=true;
  const tile=await download(style('surface-template')),edge=await download(style('edge-template'));
  const tileBytes=await readFile(tile),edgeBytes=await readFile(edge);
  assert.equal(tileBytes.readUInt32BE(16),512);assert.equal(tileBytes.readUInt32BE(20),512);
  assert.equal(edgeBytes.readUInt32BE(16),512);assert.equal(edgeBytes.readUInt32BE(20),64);receipt.templates=true;
  const starter=nwDecodePalettePackText(await readFile(await download(style('starter')),'utf8')).pack;
  assert.equal(starter.recipes.length,16);assert.equal(starter.resources.length,1);receipt.starter=true;
  // Validate public examples before any installation. They are not generated from runtime slots.
  await upload(input.collection);assert((await style('status').innerText()).includes('Valid style file: 16 recipes, 16 images'));
  await style('preview').click();await style('review').click();await apply();
  const installed=(await archive()).palette;assert.equal(installed.libraries.length,16);assert.deepEqual(installed.city,[]);
  for(const pack of input.collection.packs){
   const example=pack.recipes[0],library=installed.libraries.find(row=>row.pack.lineage===pack.lineage);
   await desk('open').click();await desk('slot').selectOption(example.slot);await desk('collection').selectOption(library.key+'/example');
   assert.equal(await desk('width').inputValue(),String(example.material.size.x));assert.equal(await desk('height').inputValue(),String(example.material.size.y));
   assert.equal(await desk('anchor').inputValue(),example.material.anchor);
   if(example.edge){assert.equal(await desk('edge-width').inputValue(),String(example.edge.width));assert.equal(await desk('edge-side').inputValue(),example.edge.side);}
   await desk('review').click();await apply();receipt.slots.push(example.slot);
  }
  const styled=await archive();
  assert.equal(styled.palette.city.length,16);assert.deepEqual(styled.project,before.project);receipt.documentedScale=true;
  await get('undo').click();assert.equal((await archive()).palette.city.length,15);
  await get('redo').click();assert.deepEqual((await archive()).palette,styled.palette);receipt.history=true;
  // The documented no-code path starts from a downloaded clean PNG, not injected rgba records.
  await desk('open').click();await desk('slot').selectOption('ground.fill');await desk('collection').selectOption('');
  await desk('name').fill('My checker ground');await desk('material').selectOption('image');
  await desk('file').setInputFiles({name:'surface-template.png',mimeType:'image/png',buffer:tileBytes});
  await page.waitForFunction(()=>document.getElementById('nw-palette-status').textContent==='surface-template.png');
  await desk('width').fill('4');await desk('height').fill('4');await desk('review').click();await apply();
  const authored=(await archive()).palette,l=authored.libraries.at(-1);
  assert.equal(l.pack.resources[0].imagery.width,512);assert.equal(l.pack.resources[0].imagery.height,512);receipt.noCode=true;
  await style('open').click();await style('installed').selectOption(l.key);await style('export-info').locator('summary').click();
  await style('export-name').fill('My creator family');await style('author').fill('Creator Example');await style('description').fill('Original diagnostic pattern');await style('license').fill('CC0-1.0');await style('new-family').check();
  const exported=nwDecodePalettePackText(await readFile(await download(style('export')),'utf8')).pack;
  assert.equal(exported.name,'My creator family');assert.deepEqual(exported.metadata,{author:'Creator Example',description:'Original diagnostic pattern',license:'CC0-1.0'});
  assert.notEqual(exported.lineage,l.pack.lineage);assert.deepEqual(exported.recipes,l.pack.recipes);assert.deepEqual(exported.resources,l.pack.resources);
  assert.deepEqual((await archive()).palette,authored);receipt.authorship=true;
  await style('cancel').click();await load();
  await style('open').click();await upload(exported);await style('preview').click();await style('review').click();await apply();
  const imported=(await archive()).palette.libraries[0];assert.deepEqual(imported.pack,exported);
  await desk('open').click();await desk('slot').selectOption('ground.fill');await desk('collection').selectOption(imported.key+'/'+exported.recipes[0].key);
  await desk('review').click();await apply();receipt.exportImport=true;
  const accepted=await archive();await style('open').click();
  const bad=structuredClone(exported);bad.recipes[0].material.resourceKey='absent';
  await style('file').setInputFiles(payload(bad));
  await page.waitForFunction(()=>document.getElementById('nw-style-status').textContent.includes('Keep every referenced image'));
  assert(await style('preview').isDisabled());assert(await style('review').isDisabled());
  assert.deepEqual((await archive()).palette,accepted.palette);assert.deepEqual((await archive()).project,accepted.project);receipt.invalidAtomic=true;await style('cancel').click();
  const saved=await download(get('save'));await openReplacingCity(get('open'),saved);await status('Native archive opened');
  assert.deepEqual((await archive()).palette,accepted.palette);assert.deepEqual((await archive()).project,before.project);
  receipt.reopened=true;receipt.physicalExact=true;
  // Whole-pack city defaults use actual controls and one normal history entry.
  await openReplacingCity(get('open'),payload(input.defaultsDocument));await status('Native archive opened');
  await style('open').click();await upload(input.defaultsPack);await style('preview').click();await style('review').click();await apply();
  const baselineDefaults=(await archive()).palette,installedKey=baselineDefaults.libraries.at(-1).key;
  const openDefaults=async()=>{await style('open').click();await style('installed').selectOption(installedKey);await style('apply-pack').click();};
  await openDefaults();
  assert(await style('review-pack-defaults').isDisabled());
  await page.locator('[data-pack-default-slot="road.surface"]').selectOption('road.surface');
  assert.equal(await style('review-pack-defaults').isDisabled(),false);receipt.packDefaultsChoice=true;
  const undoCount=await page.evaluate(()=>Mappo.edit.history().undo);
  await style('review-pack-defaults').click();assert.deepEqual((await archive()).palette,baselineDefaults);
  await get('cancel').click();assert.deepEqual((await archive()).palette,baselineDefaults);assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),undoCount);receipt.packDefaultsCancel=true;
  await openDefaults();await page.locator('[data-pack-default-slot="road.surface"]').selectOption('road.surface');
  await style('review-pack-defaults').click();await apply();
  const defaults=(await archive()).palette;
  assert.equal(defaults.city.length,16);assert(defaults.city.every(binding=>binding.libraryKey===installedKey));
  assert.deepEqual(defaults.regions,baselineDefaults.regions);assert.deepEqual(defaults.objects,baselineDefaults.objects);assert.deepEqual(defaults.paintLayers,baselineDefaults.paintLayers);assert.deepEqual(defaults.libraries,baselineDefaults.libraries);receipt.packDefaultsScopes=true;
  assert.equal(await page.evaluate(()=>Mappo.edit.history().undo),undoCount+1);
  await get('undo').click();assert.deepEqual((await archive()).palette,baselineDefaults);await get('redo').click();assert.deepEqual((await archive()).palette,defaults);
  const defaultsSave=await download(get('save'));await openReplacingCity(get('open'),defaultsSave);await status('Native archive opened');assert.deepEqual((await archive()).palette,defaults);
  assert.deepEqual((await archive()).project,input.defaultsDocument.project);receipt.packDefaults=true;
  await openDefaults();assert(await style('review-pack-defaults').isDisabled());
  await page.locator('[data-pack-default-slot="road.surface"]').selectOption('alternative-road');
  await page.evaluate(text=>Mappo.world.importArchive({text,replace:true}),JSON.stringify(input.defaultsDocument));
  await style('review-pack-defaults').click();
  assert((await style('status').innerText()).includes('Reopen Style Packs'));assert.deepEqual((await archive()).palette,input.defaultsDocument.palette);receipt.packDefaultsStale=true;
  await style('cancel').click();
  verifyCreatorReceipt(receipt,expected);await writeFile(resolve(directory,'royal-creator-handbook-'+engine+'.json'),JSON.stringify(receipt,null,2)+'\n');
  console.log('ROYAL_CREATOR_HANDBOOK '+JSON.stringify({engine,surfaces:receipt.slots.length,noCode:true,reopened:true}));return receipt;
 }finally{await page.close();}
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateWorkbenchTools} from '../src/native/preview-tools.js';
import {nwWorkbenchFit} from '../src/native/preview-workbench.js';
import {nwFitCamera,nwWorldToScreen} from '../src/native/preview-renderer.js';

test('workbench preserves active tool while a proposal or gesture is busy',()=>{
 const tools=nwCreateWorkbenchTools();assert.equal(tools.current(),'select');
 assert(tools.choose('road-create'));assert.equal(tools.current(),'road-create');
 assert.equal(tools.choose('select',true),false);assert.equal(tools.current(),'road-create');
 assert(tools.choose('road-create',true));assert(tools.choose('select',false));
 assert.throws(()=>tools.choose('weld'),/Unsupported/);assert.equal(tools.current(),'select');
});
test('workbench fit centers geometry in unobscured screen space without changing bounds',()=>{
 const bounds={minX:0,minY:-20,maxX:96,maxY:64},before=structuredClone(bounds);
 for(const viewport of [{width:1280,height:580},{width:2560,height:580}]){
  const safe={x:viewport.width>1900?336:16,y:12,width:viewport.width>1900?1500:900,height:430};
  const camera=nwWorkbenchFit(bounds,safe,viewport,nwFitCamera);
  const center=nwWorldToScreen({x:48,y:22},camera,viewport.width,viewport.height);
  assert(Math.abs(center.x-(safe.x+safe.width/2))<1e-9);
  assert(Math.abs(center.y-(safe.y+safe.height/2))<1e-9);
  for(const point of [{x:0,y:-20},{x:96,y:64}]){
   const p=nwWorldToScreen(point,camera,viewport.width,viewport.height);
   assert(p.x>=safe.x&&p.x<=safe.x+safe.width);assert(p.y>=safe.y&&p.y<=safe.y+safe.height);
  }
 }
 assert.deepEqual(bounds,before);
});
test('workbench camera offset remains within archive coordinate limits',()=>{
 const camera=nwWorkbenchFit({}, {x:0,y:0,width:100,height:100},{width:10000,height:10000},()=>({x:100000,y:-100000,zoom:.001}));
 assert.equal(camera.x,100000);assert.equal(camera.y,-100000);
});

test('unified editor has no separate transformation modes',()=>{
 const tools=nwCreateWorkbenchTools();
 for(const tool of ['move','rotate','scale'])assert.throws(()=>tools.choose(tool),/Unsupported/);
 assert.equal(tools.current(),'select');assert(tools.choose('select',true));
 for(const tool of ['vertices','road-shape','measure']){assert(tools.choose(tool));assert.equal(tools.choose(tool),true);assert(tools.choose('select'));}
});

test('RCV-02 presentation borrows immutable accepted inputs and invalidates on revision style plan and draft changes',async()=>{
 const {nwCreatePresentation,nwComposePresentation}=await import('../src/native/preview-scene.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const view=nwCreateEditorHost({entropy:(()=>{let n=0;return()=>String(++n).padStart(32,'0');})()}).generate({preset:'small',seed:42,name:'Canvas'}),p=nwCreatePresentation();
 const input={plan:view.plan,entities:view.document.project.world.entities,revision:view.revision},scene=p.scene(input),before=JSON.stringify(view);
 assert(Object.isFrozen(scene));assert.equal(scene.plan,view.plan);assert.equal(p.scene(input),scene);
 for(const change of [{revision:view.revision+1},{palette:{}},{plan:{...view.plan}},{draft:true},{entities:[...input.entities]}])assert.notEqual(p.scene({...input,...change}),scene);
 const frame=nwComposePresentation(scene,{camera:{x:0,y:0,zoom:3},width:1280,height:720});assert(Object.isFrozen(frame));assert(Object.isFrozen(frame.view.camera));assert.equal(frame.view.mode,'artistic');assert.equal(frame.view.time,null);
 assert.throws(()=>nwComposePresentation(scene,{camera:{x:0,y:0,zoom:0},width:1280,height:720}));assert.throws(()=>nwComposePresentation(scene,{camera:{x:0,y:0,zoom:3},width:1280,height:720,mode:'gpu'}));assert.throws(()=>nwComposePresentation(scene,{camera:{x:0,y:0,zoom:3},width:1280,height:720,time:1}));assert.throws(()=>p.scene({...input,revision:-1}));
 assert.equal(JSON.stringify(view),before);
});
test('RCV-02 artistic adapter preserves the complete original draw stream and overlay arguments',async()=>{
 const {nwCreatePresentation,nwComposePresentation,nwRenderPresentation}=await import('../src/native/preview-scene.js');
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');const {nwDrawNative,nwFitCamera}=await import('../src/native/engine/preview-renderer.js');
 const v=nwCreateEditorHost().generate({preset:'small',seed:42,name:'Parity'}),camera=nwFitCamera(v.plan.bounds,1280,720),selected=[v.plan.areas[0].id],hover=v.plan.roads[0].id,marquee={start:{x:0,y:0},end:{x:100,y:100}};
 const trace=()=>{const calls=[],ctx=new Proxy({miterLimit:10},{get:(o,k)=>k in o?o[k]:(...args)=>{calls.push([k,...args]);},set:(o,k,value)=>{o[k]=value;calls.push(['set',k,value]);return true;}});return {calls,ctx};},a=trace(),b=trace();
 nwDrawNative(a.ctx,v.plan,camera,1280,720,selected,null,hover,marquee,null,v.document.project.world.entities);
 const scene=nwCreatePresentation().scene({plan:v.plan,entities:v.document.project.world.entities,revision:v.revision});nwRenderPresentation(b.ctx,nwComposePresentation(scene,{camera,width:1280,height:720,groundDetail:false,waterDetail:false,architecture:{roofDetail:false}}),{selected,hover,marquee});assert.deepEqual(b.calls,a.calls);
});
test('RCV-02 physical inspection suppresses accepted and live artwork without mutating geometry palette or resources',async()=>{
 const {nwCreatePresentation,nwComposePresentation,nwRenderPresentation}=await import('../src/native/preview-scene.js');const {rp10RenderFixture}=await import('../scripts/development/royal-palette-rp10-render-parity.mjs');const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 const f=rp10RenderFixture('styled'),h=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(f.document)));const v=h.view(),before=new TextDecoder().decode(h.save()),calls=[],ctx=new Proxy({miterLimit:10},{get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args]),set:(o,k,value)=>(o[k]=value,true)});
 const scene=nwCreatePresentation().scene({plan:v.plan,palette:v.document.palette,entities:v.document.project.world.entities,revision:v.revision}),frame=nwComposePresentation(scene,{camera:{x:30,y:0,zoom:3},width:1280,height:720,mode:'physical'}),image=v.plan.areas.find(a=>a.imagery);assert(image);
 nwRenderPresentation(ctx,frame,{live:{areas:[image],roads:[],paths:[],junctions:[]}});assert(!calls.some(c=>['drawImage','createPattern','putImageData'].includes(c[0])));assert(calls.some(c=>c[0]==='fill'));assert.equal(new TextDecoder().decode(h.save()),before);assert.equal(scene.plan,v.plan);
});
test('RCV-02 hybrid outlines preserve picking authority and session display choices never enter archives or history',async()=>{
 const {nwCreatePresentation,nwComposePresentation,nwRenderPresentation}=await import('../src/native/preview-scene.js');const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');const {nwPickNativeCandidates}=await import('../src/native/preview-inspection.js');
 const h=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'}),v=h.generate({preset:'small',seed:42,name:'Inspection'}),p=nwCreatePresentation(),scene=p.scene({plan:v.plan,entities:v.document.project.world.entities,revision:v.revision}),camera={x:30,y:0,zoom:3},before=new TextDecoder().decode(h.save()),history=h.history(),hits=nwPickNativeCandidates(v.plan,{x:5,y:5},camera);
 const calls=[],ctx=new Proxy({miterLimit:10},{get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args]),set:(o,k,value)=>(o[k]=value,true)});
 for(const mode of ['artistic','hybrid','physical','artistic']){nwRenderPresentation(ctx,nwComposePresentation(scene,{camera,width:1280,height:720,mode}));assert.deepEqual(nwPickNativeCandidates(v.plan,{x:5,y:5},camera),hits);assert.equal(new TextDecoder().decode(h.save()),before);assert.deepEqual(h.history(),history);}
 assert(calls.some(c=>c[0]==='setLineDash'&&JSON.stringify(c[1])==='[4,3]'));
});
test('RCV-02 worker receipts reject missing modes mutated physical evidence stale identities and foreign artwork proofs',async()=>{
 const {verifyRcv02WorkflowWitness}=await import('../scripts/development/royal-canvas-rcv02-evidence.mjs');
 const expected={source:'a'.repeat(40),sha256:'b'.repeat(64),bytes:100,runId:'1',attempt:'1',engine:'chromium',producerSha256:'c'.repeat(64),inputSha256:'d'.repeat(64)},r={version:1,kind:'royal-canvas-rcv02-worker',...expected,witness:{kind:'RCV-02 mounted local witness',engine:'chromium',fixtureSha256:expected.inputSha256,errors:[],network:[],modes:['artistic','hybrid','physical','artistic'].map((mode,i)=>({mode,sha256:(i===3?'1':String(i+1)).repeat(64),physicalExact:true,pickingExact:true,historyExact:true,cameraExact:true})),paletteReviewCancelApplyUndoRedo:true,physicalGestureUndoRedo:true,saveOpenExact:true,sessionOnly:true,compactControl:true,sharedProfile:true}};
 assert(verifyRcv02WorkflowWitness(r,expected));for(const mutate of [r=>r.witness.modes.pop(),r=>r.witness.modes[1].physicalExact=false,r=>r.source='f'.repeat(40),r=>r.attempt='2',r=>r.witness.network.push('https://unexpected.invalid'),r=>r.witness.modes[2].sha256=r.witness.modes[0].sha256,r=>r.producerSha256='f'.repeat(64),r=>r.witness.physicalGestureUndoRedo=false,r=>r.witness.compactControl=false,r=>r.witness.sharedProfile=false]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyRcv02WorkflowWitness(bad,expected));}
});
test('RCV-03 ground noise is deterministic periodic bounded and has no camera-dependent seed',async()=>{
 const {nwGroundSeed,nwGroundPixel,NW_GROUND_TILE_PIXELS}=await import('../src/native/preview-ground.js');const seed=nwGroundSeed('w:'+'a'.repeat(32));assert.equal(seed,nwGroundSeed('w:'+'a'.repeat(32)));assert.notEqual(seed,nwGroundSeed('w:'+'b'.repeat(32)));
 const variants=new Set();for(const kind of ['ground','settlement','region','parcel'])for(let y=0;y<128;y+=7)for(let x=0;x<128;x+=9){const p=nwGroundPixel(seed,kind,x,y);assert.deepEqual(p,nwGroundPixel(seed,kind,x+NW_GROUND_TILE_PIXELS,y-NW_GROUND_TILE_PIXELS));assert(p.every(Number.isInteger));assert(p.every(n=>n>=0&&n<=255));assert.equal(p[3],255);variants.add(p.join(','));}assert(variants.size>30);assert.throws(()=>nwGroundPixel(seed,'water',0,0));assert.throws(()=>nwGroundPixel(seed,'ground',NaN,0));
});
test('RCV-03 derived ground textures have an eight-entry bounded cache and preserve world-aligned pattern transforms',async()=>{
 const {nwDrawGroundSurface,nwGroundCacheInfo}=await import('../src/native/preview-ground.js');const transforms=[],patterns=[],doc={createElement(){return {getContext(){return {createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){}};}};}},ctx={canvas:{ownerDocument:doc},createPattern(){const p={setTransform(m){transforms.push(m);}};patterns.push(p);return p;},fillRect(){}};
 const v={camera:{x:10,y:20,zoom:3},width:1280,height:720};assert(nwDrawGroundSurface(ctx,{kind:'ground'},v,'w:a'));assert(nwDrawGroundSurface(ctx,{kind:'ground'},v,'w:a'));assert.equal(patterns.length,1);assert.deepEqual(transforms[0],{a:1.5,b:0,c:0,d:-1.5,e:610,f:420});assert.equal(transforms[0].e+10*v.camera.zoom,640);for(let i=0;i<12;i++)nwDrawGroundSurface(ctx,{kind:'ground'},v,'w:'+i);assert.deepEqual(nwGroundCacheInfo(ctx),{entries:8,rgbaBytes:524288,entryLimit:8});assert.equal(nwDrawGroundSurface({}, {kind:'ground'},v,'w:a'),false);
});
test('RCV-03 terrain pass is clipped even-odd before paint and water and cannot mutate accepted world or material data',async()=>{
 const {nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{nwDrawNative,nwFitCamera}=await import('../src/native/engine/preview-renderer.js');const h=nwCreateEditorHost({now:()=> '2026-12-10T00:00:00.000Z'}),v=h.generate({preset:'small',seed:42,name:'Terrain'}),before=JSON.stringify(v),calls=[],ctx=new Proxy({miterLimit:10},{get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args]),set:(o,k,val)=>(o[k]=val,true)}),camera=nwFitCamera(v.plan.bounds,1280,720),surfaces=[];
 nwDrawNative(ctx,v.plan,camera,1280,720,null,null,null,null,null,v.document.project.world.entities,(target,surface)=>{surfaces.push(surface.kind);if(surface.polygons)assert.deepEqual(calls.at(-1),['clip','evenodd']);return false;});assert.equal(surfaces[0],'ground');assert(surfaces.includes('region'));assert(surfaces.includes('parcel'));assert.equal(JSON.stringify(v),before);
});
test('RCV-03 receipts fail closed on missing terrain masks opacity anchors resource caps and foreign source proofs',async()=>{
 const {verifyRcv03Ground}=await import('../scripts/development/royal-canvas-rcv03.mjs');const expected={source:'a'.repeat(40),sha256:'b'.repeat(64),bytes:10,engine:'chromium',runId:'1',attempt:'1',inputSha256:'c'.repeat(64),producerSha256:'d'.repeat(64)},r={version:1,kind:'royal-canvas-rcv03-ground',...expected,probeSha256:'e'.repeat(64),toggleAtomic:true,worldAnchors:true,zoomReturn:true,opaquePaint:true,eraseExact:true,holesAndConcavity:true,waterAndRoadExact:true,importedOpacityExact:true,physicalModeExact:true,inputExact:true,saveOpen:true,cache:{entries:3,rgbaBytes:196608},beforeSha256:'f'.repeat(64),afterSha256:'1'.repeat(64),errors:[],network:[]};assert(verifyRcv03Ground(r,expected));
 for(const mutate of [r=>delete r.holesAndConcavity,r=>r.worldAnchors=false,r=>r.importedOpacityExact=false,r=>r.eraseExact=false,r=>r.waterAndRoadExact=false,r=>r.cache.entries=9,r=>r.cache.rgbaBytes=524289,r=>r.cache.rgbaBytes=0,r=>r.producerSha256='0'.repeat(64),r=>r.source='f'.repeat(40),r=>r.attempt='2',r=>r.afterSha256=r.beforeSha256,r=>r.network.push('https://unexpected.invalid')]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyRcv03Ground(bad,expected));}
});
test('RCV-04 static water is periodic world-seeded and distinguishes lake river and ocean without accepting data',async()=>{
 const {nwWaterPixel}=await import('../src/native/preview-water.js'),{nwGroundSeed}=await import('../src/native/preview-ground.js'),seed=nwGroundSeed('water-world');
 for(const kind of ['lake','river','ocean'])for(let x=-17;x<128;x+=13)for(let y=-23;y<128;y+=11){const p=nwWaterPixel(seed,kind,x,y);assert.deepEqual(p,nwWaterPixel(seed,kind,x+128,y-128));assert.equal(p[3],255);assert(p.every(v=>Number.isInteger(v)&&v>=0&&v<=255));}
 assert.notDeepEqual(nwWaterPixel(seed,'lake',2,3),nwWaterPixel(seed,'ocean',2,3));assert.throws(()=>nwWaterPixel(seed,'bogus',0,0));assert.throws(()=>nwWaterPixel(seed,'lake',NaN,0));
});
test('RCV-04 fixtures independently admit overlapping holed multipart and explicit regional water without changing source inputs',async()=>{
 const {rcv04Fixture}=await import('../scripts/development/royal-canvas-rcv04.mjs'),{admitRoyalAssets}=await import('../scripts/development/royal-assets-fixture.mjs');const a=rcv04Fixture(),b=rcv04Fixture();assert.equal(a.inputSha256,b.inputSha256);assert.deepEqual(a.documents,b.documents);for(const d of Object.values(a.documents))admitRoyalAssets(new TextEncoder().encode(JSON.stringify(d)));assert(a.documents.plain.project.world.entities.some(e=>e.kind==='waterBody'&&e.geometry.polygons.length===2));assert(a.documents.plain.project.world.entities.some(e=>e.kind==='waterBody'&&e.geometry.polygons.some(p=>p.holes.length)));assert(!a.documents.dry.project.world.entities.some(e=>e.kind==='waterBody'));
});
test('RCV-04 required receipts reject absent union masks crossings regional opacity cache bounds and stale run identities',async()=>{
 const {verifyRcv04Water}=await import('../scripts/development/royal-canvas-rcv04.mjs'),expected={source:'a'.repeat(40),sha256:'b'.repeat(64),bytes:10,engine:'chromium',runId:'1',attempt:'1',inputSha256:'c'.repeat(64),producerSha256:'d'.repeat(64)},flags=['toggleAtomic','worldAnchors','zoomReturn','highDpr','holes','multipart','boundedBanks','unionExact','regionalOpacityExact','crossingsExact','physicalModeExact','inputExact','saveOpen'],r={version:1,kind:'royal-canvas-rcv04-water',...expected,...Object.fromEntries(flags.map(k=>[k,true])),probeSha256:'e'.repeat(64),beforeSha256:'f'.repeat(64),afterSha256:'1'.repeat(64),cache:{entries:8,tileBytes:524288,entryLimit:8,viewportBytes:3145728},timings:{technicalMs:1,coldDetailMs:4,warmTechnical:[1,2,3],warmDetail:[3,4,5]},errors:[],network:[]};assert(verifyRcv04Water(r,expected));
 for(const mutate of [...flags.map(k=>x=>delete x[k]),x=>x.source='0'.repeat(40),x=>x.attempt='2',x=>x.runId='2',x=>x.producerSha256='0'.repeat(64),x=>x.inputSha256='0'.repeat(64),x=>x.cache.entries=9,x=>x.cache.tileBytes++,x=>x.cache.viewportBytes++,x=>x.timings.warmDetail.pop(),x=>x.afterSha256=x.beforeSha256,x=>x.network.push('https://unexpected.invalid')]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyRcv04Water(bad,expected));}
});
test('RCV-06 derives rotated rectangular roofs and flat complex fallbacks without altering physical footprints',async()=>{
 const {rcv06Fixture}=await import('../scripts/development/royal-canvas-rcv06.mjs'),{nwCreateEditorHost}=await import('../src/native/engine/preview-host.js'),{nwRoofGeometry}=await import('../src/native/preview-architecture.js');const d=rcv06Fixture().documents.plain,h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(d)));const v=h.view(),before=JSON.stringify(v.document),g=v.plan.areas.map(nwRoofGeometry);assert.equal(g.filter(x=>x.supported).length,3);assert.equal(g.filter(x=>!x.supported).length,2);assert(Math.abs(g[1].angle-.4)<1e-8);assert.equal(g[1].gabled.length,2);assert.equal(g[1].hipped.length,4);assert.equal(nwRoofGeometry(v.plan.areas[1]),g[1]);assert.equal(JSON.stringify(v.document),before);
});
test('RCV-06 display options are bounded session values and reject unsupported light profiles heights and materials',async()=>{
 const {nwRoofOptions}=await import('../src/native/preview-architecture.js');assert(Object.isFrozen(nwRoofOptions()));for(const roofProfile of ['auto','flat','gabled','hipped'])assert.equal(nwRoofOptions({roofProfile}).roofProfile,roofProfile);for(const o of [{roofHeight:-1},{roofHeight:31},{roofHeight:NaN},{lightAngle:361},{lightIntensity:2},{lightColor:'javascript:bad'},{roofMaterial:'script'},{roofProfile:'execute'},{roofShadows:'yes'},{roofDetail:1}])assert.throws(()=>nwRoofOptions(o));
});
test('RCV-06 mandatory roof receipts reject missing clipping image precedence history lighting and stale identities',async()=>{
 const {verifyRcv06Roof}=await import('../scripts/development/royal-canvas-rcv06.mjs'),e={source:'a'.repeat(40),sha256:'b'.repeat(64),bytes:10,engine:'chromium',runId:'1',attempt:'1',inputSha256:'c'.repeat(64),producerSha256:'d'.repeat(64)},flags=['toggleAtomic','profiles','rotated','fallback','holes','imagePrecedence','lighting','shadows','worldAnchors','highDpr','physicalModeExact','pickingExact','history','saveOpen','inputExact'],r={version:1,kind:'royal-canvas-rcv06-roof',...e,...Object.fromEntries(flags.map(k=>[k,true])),probeSha256:'e'.repeat(64),beforeSha256:'f'.repeat(64),afterSha256:'1'.repeat(64),timings:{warmTechnical:[1,2,3],warmDetail:[3,4,5]},errors:[],network:[]};assert(verifyRcv06Roof(r,e));for(const mutate of [...flags.map(k=>x=>delete x[k]),x=>x.source='0'.repeat(40),x=>x.runId='2',x=>x.attempt='2',x=>x.producerSha256='0'.repeat(64),x=>x.afterSha256=x.beforeSha256,x=>x.timings.warmDetail.pop(),x=>x.network.push('https://unexpected.invalid')]){const b=structuredClone(r);mutate(b);assert.throws(()=>verifyRcv06Roof(b,e));}
});

test('RCV-07 mandatory scatter receipts reject missing gestures ceilings limits and foreign identities',async()=>{
 const {verifyRcv07Scatter}=await import('../scripts/development/royal-canvas-rcv07.mjs'),e={source:'a'.repeat(40),sha256:'b'.repeat(64),bytes:10,engine:'chromium',runId:'1',attempt:'1',inputSha256:'c'.repeat(64),producerSha256:'d'.repeat(64)},flags=['paintPreview','polygonErase','polygonWinding','livePolygonPreview','finishKey','pendingAreas','cancelClearsAreas','customExclusion','suppressionReplay','atomicConversion','physicalExact','pickingExact','oneEditMode','cancelAndInvalidAtomic','oneFileSaveOpen','oldReaderRefusal'],r={version:1,kind:'royal-canvas-rcv07-scatter',...e,offline:true,flags:Object.fromEntries(flags.map(k=>[k,true])),render:{worldAnchors:true,highDpr:true,physicalModeExact:true,stampAppearance:true,illustratedStamp:true,northUpPines:true,ceilingInstances:8192,ceilingReview:{limit:2000000,success:true,spent:1},ceilingApply:{limit:4000000,success:true,spent:1},ceilingDrawMs:1},probeSha256:'e'.repeat(64),beforeSha256:'f'.repeat(64),afterSha256:'1'.repeat(64),legacySha256:'d0582057c873e3ad072adaf2470bc279a62e05fce739e6c674ec4734c23b3bc4',history:{limit:32,byteLimit:16777216},counts:{paintedInstances:5,savedInstances:4,sourceRecords:1},elapsedMs:1,errors:[],network:[]};assert(verifyRcv07Scatter(r,e));for(const mutate of [...flags.map(k=>x=>delete x.flags[k]),x=>x.source='0'.repeat(40),x=>x.runId='2',x=>x.attempt='2',x=>x.producerSha256='0'.repeat(64),x=>x.render.ceilingInstances=8191,x=>x.render.ceilingReview.limit=4000000,x=>x.render.ceilingApply.spent=4000001,x=>x.render.highDpr=false,x=>x.render.northUpPines=false,x=>x.afterSha256=x.beforeSha256,x=>x.history.limit=33,x=>x.elapsedMs=900001,x=>x.network.push('https://unexpected.invalid')]){const bad=structuredClone(r);mutate(bad);assert.throws(()=>verifyRcv07Scatter(bad,e));}
});


test('RCV-07 drawn polygons accept either winding while retaining strict geometry refusal and caller coordinates',async()=>{
 const {nwScatterPolygonShape}=await import('../src/native/preview-scatter-editor.js'),{nwValidatePaletteShape}=await import('../src/native/engine/world-palette.js'),{nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js'),ring=[{x:250.145,y:7.586},{x:284.327,y:.054},{x:252.678,y:-7.483},{x:233.143,y:-1.134},{x:229.847,y:11.32}],before=structuredClone(ring);assert.throws(()=>nwValidatePaletteShape({kind:'polygon',polygons:[{outer:ring,holes:[]}]},nwCreateStructureMeter()));const clockwise=nwScatterPolygonShape(ring),counterclockwise=nwScatterPolygonShape([...ring].reverse());assert.deepEqual(clockwise,counterclockwise);assert.deepEqual(ring,before);assert.deepEqual(clockwise.polygons[0].outer,[...ring].reverse());assert(nwValidatePaletteShape(clockwise,nwCreateStructureMeter()));for(const points of [[{x:0,y:0},{x:2,y:2},{x:0,y:2},{x:2,y:0}],[{x:0,y:0},{x:1,y:0},{x:2,y:0}],[{x:0,y:0},{x:100001,y:0},{x:0,y:10}],Array.from({length:129},(_,i)=>({x:Math.cos(i*2*Math.PI/129)*10,y:Math.sin(i*2*Math.PI/129)*10}))])assert.throws(()=>nwScatterPolygonShape(points));
});

test('RCV-07 pending mask overlays retain world coordinates and pine drawing stays north without altering other variants',async()=>{
 const {nwDrawScatterMask}=await import('../src/native/preview-scatter-editor.js'),{nwScatterDrawRotation}=await import('../src/native/preview-scatter.js'),calls=[],ctx=new Proxy({},{get:(_,k)=>(...args)=>calls.push([k,...args]),set:(_,k,v)=>(calls.push([k,v]),true)}),shape={kind:'polygon',polygons:[{outer:[{x:10,y:20},{x:20,y:20},{x:10,y:30}],holes:[]}]},before=structuredClone(shape);nwDrawScatterMask(ctx,shape,'paint',{camera:{x:10,y:20,zoom:2},width:100,height:80});assert(calls.some(c=>c[0]==='fill'&&c[1]==='evenodd'));assert(calls.some(c=>c[0]==='moveTo'&&c[1]===50&&c[2]===40));assert(calls.some(c=>c[0]==='lineTo'&&c[1]===70&&c[2]===40));assert.deepEqual(shape,before);calls.length=0;nwDrawScatterMask(ctx,{kind:'stroke',points:[{x:10,y:20}],radius:10},'exclude',{camera:{x:10,y:20,zoom:2},width:100,height:80});assert(calls.some(c=>c[0]==='arc'&&c[3]===20));for(const rotationDegrees of [0,45,180,359])assert.equal(nwScatterDrawRotation({appearance:{kind:'builtin',key:'pine'},rotationDegrees}),0);for(const key of ['oak','shrub','rock'])assert.equal(nwScatterDrawRotation({appearance:{kind:'builtin',key},rotationDegrees:90}),-Math.PI/2);assert.equal(nwScatterDrawRotation({appearance:{kind:'stamp',definitionId:'pine-named-stamp'},rotationDegrees:90}),-Math.PI/2);
});

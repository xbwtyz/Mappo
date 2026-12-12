import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nwValidatePalettePack,nwValidatePaletteState,nwResolvePaletteStyle,nwResolvePaletteJunction,NW_PALETTE_SLOTS,NW_PALETTE_CONTRACT} from '../src/native/engine/world-palette.js';
import {nwDecodePalettePackText,nwEncodePalettePack,nwDecodePaletteStateText,nwEncodePaletteState,nwDecodeNativeDocument} from '../src/native/engine/world-archive.js';
import {nwCreateStructureMeter,NW_LIMITS,NW_IMAGE_LIMITS} from '../src/native/engine/world-structure.js';
import {nwCreatePublicApi} from '../src/native/public-api.js';
import {nwCreateEditorHost} from '../src/native/engine/preview-host.js';
import {royalAssetsFixture,admitRoyalAssets} from '../scripts/development/royal-assets-fixture.mjs';
const id=n=>'e:'+'b'.repeat(32)+':'+n;
const color=(key='grass',slot='ground.fill',value='#227733ff')=>({key,name:key,slot,material:{kind:'solid',color:value},opacity:1,edge:slot.endsWith('.edge')||slot==='water.shore'?{width:1,side:'center'}:null});
const image=()=>({format:'rgba8',width:1,height:1,rgba:['/wAA/w==']});
const pack=()=>({format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1'],lineage:'1'.repeat(32),revision:1,name:'Example',metadata:{author:'',description:'',license:''},recipes:[color()],resources:[]});
const ref=(recipeKey='grass',slot='ground.fill')=>({slot,libraryKey:'main',recipeKey});
function context(){const d=royalAssetsFixture(),w=d.project.world;w.entities=[];w.allocation.namespaces[0].highWater=8;
 const area=(n,x,y,size,holes=[])=>({id:id(n),kind:'region',origin:'authored',geometry:{kind:'area',z:0,polygons:[{outer:[{x,y},{x:x+size,y},{x:x+size,y:y+size},{x,y:y+size}],holes}]},payload:{role:'conceptual'}});
 w.entities.push(area(1,0,0,20),area(2,5,5,20,[[{x:7,y:7},{x:7,y:9},{x:9,y:9},{x:9,y:7}]]));
 w.entities.push(...[[3,-20,40],[4,0,40],[5,20,40]].map(([n,x,y])=>({id:id(n),kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y,z:0}},payload:{}})));
 w.entities.push(...[[6,3,4],[7,4,5]].map(([n,a,b])=>({id:id(n),kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:id(a),endId:id(b),width:4,class:'ordinary',rights:'public'}})));return d;
}
function state(){return {format:'mappo-palette-state',formatVersion:1,requiredDomains:['mappo.palette/1'],libraries:[{key:'main',pack:pack()}],city:[ref()],regions:[],objects:[],paintLayers:[]};}
function source(){const h=nwCreateEditorHost({now:()=>'2026-12-09T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(context())));return h;}
function apiFixture(){const h=source(),integration=nwCreatePublicApi({view:()=>h.view(),getHistory:()=>h.history(),getWork:()=>h.attemptWork(),requestSave:()=>h.save(),requestReview:()=>{throw Error('inspection cannot request edits');},isReviewCurrent:()=>false});return {h,api:integration.api};}
const code=name=>e=>e.diagnostic?.code===name;
test('RP-01 closed solid pack round trips canonically without mutating caller data',()=>{const p=pack(),before=structuredClone(p),r=nwValidatePalettePack(p),text=nwEncodePalettePack(p);assert.deepEqual(p,before);assert(!Object.isFrozen(p));assert(Object.isFrozen(r.pack.recipes[0].material));assert.deepEqual(r.summary,{lineage:'1'.repeat(32),revision:1,name:'Example',recipes:1,resources:0,decodedPixels:0,plannedRecords:2});assert.equal(nwEncodePalettePack(nwDecodePalettePackText(text).pack),text);assert.equal(r.inspectionOnly,true);});
test('RP-01 every surface slot has bounded applicable material and edge grammar',()=>{for(const s of NW_PALETTE_SLOTS){const p=pack();p.recipes=[color('one',s)];assert(nwValidatePalettePack(p));p.recipes[0].edge=p.recipes[0].edge?null:{width:1,side:'center'};assert.throws(()=>nwValidatePalettePack(p));}assert.equal(NW_PALETTE_SLOTS.length,16);assert(Object.isFrozen(NW_PALETTE_CONTRACT.layers));});
test('RP-01 shared raster references preserve exact bytes and enforce closed domains and closure',()=>{const p=pack();p.resources=[{key:'red',imagery:image()}];p.recipes[0].material={kind:'image',resourceKey:'red',size:{x:2,y:3},offset:{x:0,y:0},rotationDegrees:0,anchor:'world'};p.recipes.push({...structuredClone(p.recipes[0]),key:'copy'});p.requiredDomains.push('mappo.imagery/1','mappo.shared-imagery/1');const r=nwDecodePalettePackText(nwEncodePalettePack(p));assert.equal(r.summary.decodedPixels,1);assert.deepEqual(r.pack.resources[0].imagery,image());for(const mutate of [q=>q.resources.push({key:'orphan',imagery:image()}),q=>q.recipes[0].material.resourceKey='missing',q=>q.requiredDomains.reverse(),q=>q.resources[0].imagery.rgba=['bad']]){const q=structuredClone(p);mutate(q);assert.throws(()=>nwValidatePalettePack(q));}});
test('RP-01 pack parser rejects duplicate escaped unsafe fields unsupported features and corrupt UTF data',()=>{const t=nwEncodePalettePack(pack());for(const bad of [t.replace('"name":','"name":"shadow","na\\u006de":'),t.replace('"metadata":{','"metadata":{"__proto__":{},'),t+'x',t.replace('mappo.palette/1','mappo.palette/2'),t.replace('mappo-style-pack','mappo-asset-pack'),t.replace('"Example"','"\\ud800"')])assert.throws(()=>nwDecodePalettePackText(bad));assert.throws(()=>nwDecodePalettePackText(' '.repeat(20971521)),code('RESOURCE_EXHAUSTED'));});
test('RP-01 accessors prototypes symbols sparse arrays and executable fields never execute during validation',()=>{let reads=0;const p=pack();Object.defineProperty(p,'name',{enumerable:true,get(){reads++;return 'bad';}});assert.throws(()=>nwValidatePalettePack(p));assert.equal(reads,0);for(const mutate of [q=>q.script='alert(1)',q=>q.recipes[0].material.url='https://x',q=>Object.setPrototypeOf(q,{foreign:true}),q=>q[Symbol('hidden')]=1,q=>delete q.recipes[0],q=>q.metadata.constructor='bad']){const q=pack();mutate(q);assert.throws(()=>nwValidatePalettePack(q));}});
test('RP-01 canonical numbers colours sizes anchors lineage revisions and logical keys reject ambiguous values',()=>{for(const mutate of [p=>p.revision=0,p=>p.revision=1.2,p=>p.lineage='remote-url',p=>p.recipes[0].opacity=-0,p=>p.recipes[0].opacity=NaN,p=>p.recipes[0].opacity=1.01,p=>p.recipes[0].key='__proto__',p=>p.recipes[0].material.color='red',p=>p.recipes[0].material.color='#ABCDEFff',p=>p.recipes.push(structuredClone(p.recipes[0]))]){const p=pack();mutate(p);assert.throws(()=>nwValidatePalettePack(p));}});
test('RP-01 region precedence is explicit ordered slot inheritance with included boundaries and physical holes',()=>{const s=state(),p=context().project;s.libraries[0].pack.recipes.push(color('one','ground.fill','#111111ff'),color('two','ground.fill','#222222ff'));s.regions=[{regionId:id(1),bindings:[ref('one')]},{regionId:id(2),bindings:[ref('two')]}];const query=point=>nwResolvePaletteStyle(s,p,{slot:'ground.fill',point,targetId:null});assert.equal(query({x:6,y:6}).recipe.key,'two');assert.equal(query({x:8,y:8}).recipe.key,'one');assert.equal(query({x:5,y:5}).recipe.key,'two');assert.equal(query({x:-1,y:-1}).source.scope,'city');s.regions.reverse();assert.equal(query({x:6,y:6}).recipe.key,'one');});
test('RP-01 object overrides win only their compatible slots and clearing them resumes inheritance',()=>{const s=state(),p=context().project;s.libraries[0].pack.recipes.push(color('city-road','road.surface'),color('object-road','road.surface'));s.city.push(ref('city-road','road.surface'));s.objects=[{targetId:id(6),bindings:[ref('object-road','road.surface')]}];const q={slot:'road.surface',point:{x:0,y:40},targetId:id(6)};assert.equal(nwResolvePaletteStyle(s,p,q).source.scope,'object');s.objects=[];assert.equal(nwResolvePaletteStyle(s,p,q).source.scope,'city');assert.equal(nwResolvePaletteStyle(s,p,{...q,slot:'path.surface',targetId:null}).recipe,null);});
test('RP-01 junction fallback derives actual incident roads and stable identities never caller ordering',()=>{const s=state(),p=context().project;s.libraries[0].pack.recipes=[color('road','road.surface'),color('junction','junction.surface')];s.city=[];s.objects=[{targetId:id(7),bindings:[ref('road','road.surface')]},{targetId:id(6),bindings:[ref('road','road.surface')]}];const r=nwResolvePaletteJunction(s,p,{junctionId:id(4)});assert.equal(r.source.incidentRoadId,id(6));p.world.entities.reverse();assert.equal(nwResolvePaletteJunction(s,p,{junctionId:id(4)}).source.incidentRoadId,id(6));s.objects.push({targetId:id(4),bindings:[ref('junction','junction.surface')]});assert.equal(nwResolvePaletteJunction(s,p,{junctionId:id(4)}).recipe.key,'junction');});
test('RP-01 contextual bindings refuse missing targets regions wrong slots duplicate layers and references',()=>{for(const mutate of [s=>s.regions.push({regionId:id(6),bindings:[]}),s=>s.regions.push({regionId:'missing',bindings:[]}),s=>s.city.push(ref()),s=>s.city[0].recipeKey='missing',s=>s.objects.push({targetId:id(6),bindings:[ref()]}),s=>s.libraries.push(structuredClone(s.libraries[0])),s=>s.regions.push({regionId:id(1),bindings:[]},{regionId:id(1),bindings:[]})]){const s=state();mutate(s);assert.throws(()=>nwValidatePaletteState(s,context().project));}});
function painted(){const s=state();s.requiredDomains.push('mappo.palette-paint/1');s.paintLayers=[{key:'base',name:'Ground',operations:[{key:'stroke',mode:'paint',shape:{kind:'stroke',points:[{x:0,y:0},{x:4,y:4}],radius:2},binding:ref()},{key:'erase',mode:'erase',shape:{kind:'polygon',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}]},binding:null}]}];return s;}
test('RP-01 polygon and stroke paint masks preserve layer operation order and exact portable source',()=>{const s=painted(),p=context().project,before=structuredClone(p),t=nwEncodePaletteState(s,p),r=nwDecodePaletteStateText(t,p);assert.deepEqual(r.state,s);assert.deepEqual(p,before);assert.equal(nwEncodePaletteState(r.state,p),t);assert.deepEqual(r.state.paintLayers[0].operations.map(o=>o.mode),['paint','erase']);assert(Object.isFrozen(r.state.paintLayers[0].operations));});
test('RP-01 invalid paint geometry brush extents eraser bindings and duplicate operations refuse atomically',()=>{for(const mutate of [s=>s.requiredDomains.pop(),s=>s.paintLayers[0].operations[0].shape.radius=0,s=>s.paintLayers[0].operations[0].shape.points[0].x=100000,s=>s.paintLayers[0].operations[0].shape.points.push({x:4,y:4}),s=>s.paintLayers[0].operations[1].binding=ref(),s=>s.paintLayers[0].operations[1].shape.polygons[0].outer=[{x:0,y:0},{x:4,y:4},{x:4,y:0},{x:0,y:4}],s=>s.paintLayers[0].operations.push(structuredClone(s.paintLayers[0].operations[0]))]){const s=painted(),p=context().project,before=structuredClone(p);mutate(s);assert.throws(()=>nwValidatePaletteState(s,p));assert.deepEqual(p,before);}});
test('RP-01 existing world and planned libraries bindings layers and operations share unchanged record capacity',()=>{const p=context().project,s=state();let n=9;while(p.world.entities.length<9215)p.world.entities.push({id:id(n++),kind:'imageResource',origin:'authored',geometry:{kind:'resource'},payload:{imagery:image()}});p.world.allocation.namespaces[0].highWater=n;const before=JSON.stringify(p);assert.throws(()=>nwValidatePaletteState(s,p),code('RESOURCE_EXHAUSTED'));assert.equal(JSON.stringify(p),before);assert.equal(NW_LIMITS.entities,9216);assert.equal(NW_LIMITS.relations,10240);});
test('RP-01 read inspection rejects exhausted or forged work meters without changing data',()=>{const p=pack(),b=structuredClone(p);assert.throws(()=>nwValidatePalettePack(p,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));assert.throws(()=>nwValidatePalettePack(p,{spend(){},snapshot(){return {spent:0};}}));assert.throws(()=>nwDecodePalettePackText(nwEncodePalettePack(p),{spend(){}}));assert.deepEqual(p,b);assert.equal(NW_IMAGE_LIMITS.worldPixels,4194304);});
test('RP-01 API exposes frozen contract metered summaries and no city edit or install authority',()=>{const {h,api}=apiFixture(),before=h.view(),history=h.history(),q={text:nwEncodePalettePack(pack())},r=api.world.inspectStylePack(q);assert.equal(api.apiVersion,'0.72.0');assert.equal(r.inspectionOnly,true);assert.equal(r.work.limit,2000000);assert(Object.isFrozen(r));assert.equal(api.world.getPaletteContract().slots.length,16);assert.equal(api.edit.installStylePack,undefined);assert.equal(api.world.installStylePack,undefined);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.throws(()=>api.world.inspectStylePack({...q,apply:true}));});
test('RP-01 public context resolution and inspection leave accepted city history save and active work unchanged',()=>{const {h,api}=apiFixture(),before=h.view(),history=h.history(),work=h.attemptWork(),saved=h.save(),text=nwEncodePaletteState(state(),before.document.project);assert.equal(api.world.inspectPaletteState({text}).plannedRecords,3);const r=api.world.resolvePaletteStyle({text,slot:'ground.fill',point:{x:0,y:0},targetId:null});assert.equal(r.source.scope,'city');assert.equal(r.inspectionOnly,true);assert.equal(r.work.limit,6000000);assert.equal(api.world.resolvePaletteJunction({text,junctionId:id(4)}).binding,null);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.deepEqual(h.attemptWork(),work);assert.deepEqual(h.save(),saved);});
test('RP-01 detached formats cannot be smuggled into city saves or old asset pack readers',async()=>{const p=pack(),d=context();d.formatVersion=2;d.requiredDomains=['mappo.palette/1'];assert.throws(()=>nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify(d))),code('UNSUPPORTED_CAPABILITY'));const {nwDecodeAssetPackText}=await import('../src/native/engine/world-archive.js');assert.throws(()=>nwDecodeAssetPackText(JSON.stringify(p)));const {h,api}=apiFixture(),b=h.view();assert.throws(()=>api.world.inspectStylePack({text:'{"format":"mappo-project"}'}));assert.equal(h.view(),b);});
test('RP-01 versioned manifest exposes exactly the actual local API with closed new requests',async()=>{const {api}=apiFixture(),m=JSON.parse(await readFile(new URL('../docs/api/0.72.0/manifest.json',import.meta.url))),{nwManifestAccepts}=await import('./native-public-api-support.mjs');const actual=['world','edit','events'].flatMap(g=>Object.keys(api[g]).map(k=>g+'.'+k));assert.deepEqual(Object.keys(m.methods).sort(),actual.sort());assert.deepEqual([...m.capabilities].sort(),[...api.capabilities].sort());const stateText=nwEncodePaletteState(state(),context().project),outputs={PaletteContract:api.world.getPaletteContract(),PalettePackInspection:api.world.inspectStylePack({text:nwEncodePalettePack(pack())}),PaletteStateInspection:api.world.inspectPaletteState({text:stateText}),PaletteResolution:api.world.resolvePaletteStyle({text:stateText,slot:'ground.fill',point:{x:0,y:0},targetId:null})};for(const [type,value]of Object.entries(outputs))assert.deepEqual(Object.keys(m.responses[type].fields).sort(),Object.keys(value).sort());for(const name of ['inspectStylePack','inspectPaletteState','resolvePaletteStyle','resolvePaletteJunction']){const schema=m.methods['world.'+name].parameters[0].schema;assert.equal(schema.additionalProperties,false);assert(!nwManifestAccepts(schema,{text:'x',execute:true}));}});
test('RP-01 existing decoded city pixels and new libraries use one shared image allowance',async()=>{const {nwImageryFromPixels}=await import('../src/native/preview-imagery.js'),large=nwImageryFromPixels(1024,1024,new Uint8Array(4194304).fill(127)),p=context().project,s=state();for(let i=9;i<=12;i++)p.world.entities.push({id:id(i),kind:'imageResource',origin:'authored',geometry:{kind:'resource'},payload:{imagery:large}});p.world.allocation.namespaces[0].highWater=12;const pk=s.libraries[0].pack;pk.resources=[{key:'red',imagery:image()}];pk.recipes[0].material={kind:'image',resourceKey:'red',size:{x:1,y:1},offset:{x:0,y:0},rotationDegrees:0,anchor:'world'};pk.requiredDomains.push('mappo.imagery/1','mappo.shared-imagery/1');s.requiredDomains.push('mappo.imagery/1','mappo.shared-imagery/1');assert.throws(()=>nwValidatePaletteState(s,p),e=>code('RESOURCE_EXHAUSTED')(e)&&e.message.includes('combined decoded'));});
test('RP-01 inspection resolves detached material data in a real 2048 building context within unchanged preparation work',async()=>{const {functionalAssets2kInput}=await import('../scripts/development/royal-functional-assets-2k.mjs'),p=functionalAssets2kInput('connected').document.project,s=state(),m=nwCreateStructureMeter();const r=nwResolvePaletteStyle(s,p,{slot:'ground.fill',point:{x:0,y:0},targetId:null},m);assert.equal(r.recipe.key,'grass');assert(m.snapshot().spent<=6000000);assert.equal(p.world.entities.filter(e=>e.kind==='building').length,2048);});
test('RP-01 same-run receipts reject missing reads foreign identities changed budgets mutations or premature editing credit',async()=>{const {verifyPaletteReceipt,PALETTE_READS,paletteBrowserIdentity}=await import('../scripts/development/royal-palette-browser.mjs'),m={source:'a'.repeat(40),sha256:'b'.repeat(64),engine:'firefox',runId:'123',attempt:'1',...await paletteBrowserIdentity()},r={version:1,kind:'royal-palette-rp01',...m,offline:true,errors:[],network:[],proofs:PALETTE_READS.map(label=>({label,work:{success:true,spent:1,limit:label==='pack'?2000000:6000000}})),acceptedEdits:0,elapsedMs:1};for(const k of ['contract','immutable','readOnly','noInstalledPalette','invalidAtomic','actualJunction','noApplyAuthority','localOverrides'])r[k]=true;assert(verifyPaletteReceipt(r,m));assert.deepEqual(await paletteBrowserIdentity(),await paletteBrowserIdentity());for(const mutate of [x=>x.source='c'.repeat(40),x=>x.sha256='c'.repeat(64),x=>x.attempt='2',x=>x.inputSha256='c'.repeat(64),x=>x.proofs.pop(),x=>x.proofs.reverse(),x=>x.proofs[0].work.limit=6000000,x=>x.proofs[1].work.spent=6000001,x=>x.readOnly=false,x=>x.noApplyAuthority=false,x=>x.localOverrides=false,x=>x.acceptedEdits=1,x=>x.network.push('https://example.com')]){const q=structuredClone(r);mutate(q);assert.throws(()=>verifyPaletteReceipt(q,m));}});
test('RP-01 local recipe overrides preserve immutable installed base and clearing restores inherited base values',()=>{const s=state(),p=context().project,base=structuredClone(s.libraries[0].pack),override={...color(),opacity:.35};s.libraries[0].overrides=[override];const q={slot:'ground.fill',point:{x:0,y:0},targetId:null};assert.equal(nwResolvePaletteStyle(s,p,q).recipe.opacity,.35);assert.deepEqual(s.libraries[0].pack,base);assert.equal(nwValidatePaletteState(s,p).summary.plannedRecords,4);const t=nwEncodePaletteState(s,p);assert.deepEqual(nwDecodePaletteStateText(t,p).state,s);for(const mutate of [x=>x.libraries[0].overrides.push(override),x=>x.libraries[0].overrides[0]={...override,key:'missing'},x=>x.libraries[0].overrides[0]=color('grass','road.surface')]){const x=structuredClone(s);mutate(x);assert.throws(()=>nwValidatePaletteState(x,p));}s.libraries[0].overrides=[];assert.equal(nwResolvePaletteStyle(s,p,q).recipe.opacity,1);});

test('RP-01 standalone HTML foundation compiles without concatenated module identifier collisions',async()=>{const {buildPlayable}=await import('../scripts/development/native-playable.mjs'),html=await buildPlayable(),script=html.match(/<script>([\s\S]*)<\/script>/)[1];assert.doesNotThrow(()=>new Function(script));});

test('RP-02 city recipes review atomically and share chronological history with physical edits',()=>{
 const host=source(),base=host.view(),before=host.save(),text=JSON.stringify(state());
 const review=host.previewPalette(text,base);
 assert.equal(host.view(),base);
 assert.deepEqual(host.save(),before);
 host.cancelMove();
 assert.throws(()=>host.applyPalette(review),code('STALE_REVIEW'));
 const styled=host.applyPalette(host.previewPalette(text,base));
 assert.equal(styled.document.project,base.document.project);
 assert.equal(styled.document.palette.city[0].recipeKey,'grass');
 const road=host.previewRoad({operation:'road-width',targetId:id(6),width:6});
 const edited=host.applyMove(road,road.effects.map(row=>row.id));
 assert.equal(edited.document.palette,styled.document.palette);
 assert.equal(host.undo().document.palette,styled.document.palette);
 assert.deepEqual(host.undo().document.project,base.document.project);
 assert.deepEqual(host.save(),before);
 host.redo();host.redo();
 const saved=host.save(),reopened=source();
 assert.deepEqual(reopened.open(saved).document.palette,edited.document.palette);
 assert.deepEqual(reopened.save(),saved);
});

test('RP-02 archives require the city palette feature and refuse future scopes without adoption',()=>{
 const host=source(),base=host.view(),text=JSON.stringify(state());
 const before=host.save();
 assert.throws(()=>host.previewPalette(JSON.stringify(painted()),base),code('UNSUPPORTED_CAPABILITY'));
 assert.throws(()=>host.previewPalette(text.replace('"grass","slot"','"absent","slot"'),{...base}),code('STALE_REVIEW'));
 assert.deepEqual(host.save(),before);
 const document=host.applyPalette(host.previewPalette(text,base)).document;
 for(const bad of [{...document,requiredDomains:['mappo.palette/1']},{...document,palette:painted()}]){
  assert.throws(()=>host.open(new TextEncoder().encode(JSON.stringify(bad))),code('UNSUPPORTED_CAPABILITY'));
  assert.equal(host.view().document,document);
 }
 const cleared=structuredClone(document.palette);cleared.city=[];
 host.applyPalette(host.previewPalette(JSON.stringify(cleared),host.view()));
 assert.equal(host.view().document.palette.libraries.length,1);
 assert.equal(host.view().document.palette.city.length,0);
});

test('RP-02 a styled actual 2048-building city still supports physical Apply and history',async()=>{
 const {functionalAssets2kInput}=await import('../scripts/development/royal-functional-assets-2k.mjs');
 const {document}=functionalAssets2kInput('connected'),host=nwCreateEditorHost();
 const base=host.open(new TextEncoder().encode(JSON.stringify(document)));
 const styled=host.applyPalette(host.previewPalette(JSON.stringify(state()),base));
 const road=document.project.world.entities.find(e=>e.kind==='road');
 const request=host.previewRoad({operation:'road-width',targetId:road.id,width:road.payload.width+.1});
 const moved=host.applyMove(request,request.effects.map(effect=>effect.id));
 assert.deepEqual(host.undo().document.project,styled.document.project);
 assert.deepEqual(host.redo().document.project,moved.document.project);
 assert.deepEqual(host.open(host.save()).document.palette,styled.document.palette);
});

test('RP-03 scoped binding and priority changes preserve exact physical state and portable history',async()=>{
 const {paletteTapestryInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {document,west,east,road,lake}=paletteTapestryInput(),host=nwCreateEditorHost(),encoder=new TextEncoder();
 const base=host.open(encoder.encode(JSON.stringify(document))),palette=state(),recipes=palette.libraries[0].pack.recipes;
 for(const [key,slot] of [['city','road.surface'],['west','road.surface'],['east','road.surface'],['unique','road.surface'],['water','water.lake.fill']])recipes.push(color(key,slot));
 palette.city.push(ref('city','road.surface'));
 palette.regions=[{regionId:west,bindings:[ref('west','road.surface'),ref('water','water.lake.fill')]},{regionId:east,bindings:[ref('east','road.surface')]}];
 const commit=()=>host.applyPalette(host.previewPalette(JSON.stringify(palette),host.view()));
 const resolve=(slot,x,targetId,y=0)=>nwResolvePaletteStyle(host.view().document.palette,base.document.project,{slot,point:{x,y},targetId}).recipe?.key;
 const regional=commit();
 assert.equal(resolve('road.surface',-40,road),'city');
 assert.equal(resolve('road.surface',-20,road),'west');
 assert.equal(resolve('road.surface',0,road),'east');
 assert.equal(resolve('water.lake.fill',0,lake,17),'water');
 assert.equal(resolve('water.lake.fill',20,lake,17),undefined);
 palette.regions.reverse();commit();
 assert.equal(resolve('road.surface',0,road),'west');
 palette.objects=[{targetId:road,bindings:[ref('unique','road.surface')]}];commit();
 assert.equal(resolve('road.surface',-40,road),'unique');
 palette.objects=[];commit();
 assert.equal(resolve('road.surface',-40,road),'city');
 host.undo();assert.equal(resolve('road.surface',0,road),'unique');
 host.redo();assert.equal(resolve('road.surface',0,road),'west');
 const styled=host.view().document,saved=host.save();
 assert.equal(styled.project,base.document.project);
 assert(styled.requiredDomains.includes('mappo.palette-scopes/1'));
 const tooOld={...styled,requiredDomains:styled.requiredDomains.filter(domain=>domain!=='mappo.palette-scopes/1')};
 assert.throws(()=>host.open(encoder.encode(JSON.stringify(tooOld))),code('UNSUPPORTED_CAPABILITY'));
 assert.equal(host.view().document,styled);
 assert.deepEqual(host.open(saved).document.palette,styled.palette);
 assert.equal(regional.document.palette.regions[0].regionId,west);
});

test('RP-03 retiring a bound object refuses atomically until its style is cleared',async()=>{
 const {paletteTapestryInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {document,road}=paletteTapestryInput(),host=nwCreateEditorHost();
 const base=host.open(new TextEncoder().encode(JSON.stringify(document))),palette=state();
 palette.libraries[0].pack.recipes.push(color('road','road.surface'));
 palette.objects=[{targetId:road,bindings:[ref('road','road.surface')]}];
 const styled=host.applyPalette(host.previewPalette(JSON.stringify(palette),base));
 const retire=()=>host.previewRoad({operation:'road-retire',targetId:road});
 let review=retire();
 assert.throws(()=>host.applyMove(review,review.effects.map(row=>row.id)),code('INVALID_INPUT'));
 assert.equal(host.view(),styled);
 palette.objects=[];
 host.applyPalette(host.previewPalette(JSON.stringify(palette),styled));
 review=retire();host.applyMove(review,review.effects.map(row=>row.id));
 assert(!host.view().document.project.world.entities.some(entity=>entity.id===road));
});

test('RP-04 decorative polygons admit overlap and preserve exact fill order, physical state and archives',async()=>{
 const {paletteTapestryInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {nwTranslatePaintPolygons}=await import('../src/native/preview-ground-paint.js');
 const {document}=paletteTapestryInput(),host=nwCreateEditorHost(),encoder=new TextEncoder();
 const base=host.open(encoder.encode(JSON.stringify(document))),palette=state();
 const outer=[{x:-22,y:-8},{x:20,y:-8},{x:20,y:24},{x:0,y:24},{x:0,y:17},{x:-22,y:17}];
 const hole=[{x:-12,y:5},{x:-12,y:9},{x:-7,y:9},{x:-7,y:5}];
 const operation={key:'fill',mode:'paint',binding:ref(),shape:{kind:'polygon',polygons:[{outer,holes:[hole]}]}};
 palette.requiredDomains.push('mappo.palette-paint/1');
 palette.paintLayers=[{key:'low',name:'Meadow',operations:[operation]},
  {key:'high',name:'Overlay',operations:[{...operation,key:'overlay',shape:{kind:'polygon',polygons:nwTranslatePaintPolygons(operation.shape.polygons,4,2)}}]}];
 const review=host.previewPalette(JSON.stringify(palette),base);
 assert.equal(host.view(),base);
 host.cancelMove();
 assert.throws(()=>host.applyPalette(review),code('STALE_REVIEW'));
 const styled=host.applyPalette(host.previewPalette(JSON.stringify(palette),base));
 assert.equal(styled.document.project,base.document.project);
 const canonical=host.save();
 const old={...styled.document,requiredDomains:styled.document.requiredDomains.filter(v=>v!=='mappo.palette-paint/1')};
 assert.throws(()=>host.open(encoder.encode(JSON.stringify(old))),code('UNSUPPORTED_CAPABILITY'));
 const broken=structuredClone(palette);broken.paintLayers[0].operations[0].shape.polygons[0].holes[0][0].x=-99;
 assert.throws(()=>host.previewPalette(JSON.stringify(broken),styled));
 assert.equal(host.view(),styled);
 assert.equal(host.undo().document.palette,undefined);
 assert.equal(host.redo().document.palette,styled.document.palette);
 assert.deepEqual(host.open(canonical).document.palette.paintLayers.map(row=>row.key),['low','high']);
 assert.deepEqual(host.view().document.project,base.document.project);
});

test('RP-05 brush samples preserve coverage and reject overflow without dropping a point',async()=>{
 const {nwAppendBrushSample}=await import('../src/native/preview-ground-paint.js');
 const points=[];
 for(let x=0;x<256;x++)nwAppendBrushSample(points,{x,y:0},2);
 assert.deepEqual(points,[{x:0,y:0},{x:255,y:0}]);
 nwAppendBrushSample(points,{x:254,y:0},2);
 assert.equal(points.length,3,'backtracking is retained');
 const zigzag=[];
 for(let x=0;x<NW_LIMITS.path;x++)nwAppendBrushSample(zigzag,{x,y:x%2},1);
 const before=structuredClone(zigzag);
 assert.throws(()=>nwAppendBrushSample(zigzag,{x:NW_LIMITS.path,y:0},1),code('RESOURCE_EXHAUSTED'));
 assert.deepEqual(zigzag,before);
 assert.throws(()=>nwAppendBrushSample(points,{x:NW_LIMITS.coordinate,y:0},1),code('INVALID_INPUT'));
});

test('RP-05 polygon, brush and erase retain order through atomic history and portable admission',()=>{
 const host=source(),base=host.view(),encoder=new TextEncoder(),palette=painted();
 const layer=palette.paintLayers[0],erase=layer.operations[1];
 layer.operations[0].shape=erase.shape;
 erase.shape={kind:'stroke',points:[{x:2,y:2},{x:8,y:2}],radius:2};
 const dab={key:'dab',mode:'paint',binding:ref(),shape:{kind:'stroke',points:[{x:2,y:2}],radius:1}};
 layer.operations.push(dab);
 const review=host.previewPalette(JSON.stringify(palette),base);
 assert.equal(host.view(),base);
 const styled=host.applyPalette(review);
 assert.equal(styled.document.project,base.document.project);
 assert(styled.document.requiredDomains.includes('mappo.palette-brush/1'));
 assert.equal(host.history().undo,1);
 assert.equal(host.undo().document.palette,undefined);
 assert.equal(host.redo().document.palette,styled.document.palette);
 const retained=host.view(),saved=host.save(),older={...styled.document,requiredDomains:styled.document.requiredDomains.filter(domain=>domain!=='mappo.palette-brush/1')};
 assert.throws(()=>host.open(encoder.encode(JSON.stringify(older))),code('UNSUPPORTED_CAPABILITY'));
 assert.equal(host.view(),retained);
 assert.deepEqual(host.open(saved).document.palette.paintLayers[0].operations.map(o=>[o.key,o.mode,o.shape.kind]),
  [['stroke','paint','polygon'],['erase','erase','stroke'],['dab','paint','stroke']]);
});

test('RP-06 road texture frames keep cumulative metre phase through bends and reversed carriers',async()=>{
 const {nwRoadTextureFrames}=await import('../src/native/engine/preview-renderer.js');
 const points=[{x:0,y:0},{x:8,y:0},{x:8,y:6}];
 const frames=nwRoadTextureFrames(points,3);
 assert.deepEqual(frames.map(row=>[row.distance,row.length,row.angle]),[[3,8,0],[11,6,Math.PI/2]]);
 assert.deepEqual(nwRoadTextureFrames([...points].reverse()).map(row=>[row.distance,row.length,row.angle]),[[0,6,-Math.PI/2],[6,8,Math.PI]]);
 assert.deepEqual(nwRoadTextureFrames([points[0],points[0],points[1]]).map(row=>row.distance),[0]);
});

test('RP-06 mixed junction styles follow physical incident IDs and explicit overrides remain inspectable',async()=>{
 const {dressedHighwaysInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {document,center,west,east}=dressedHighwaysInput(),palette=state();
 palette.libraries[0].pack.recipes.push(color('west','road.surface'),color('east','road.surface'),color('override','junction.surface'));
 palette.city=[];
 palette.objects=[{targetId:east,bindings:[ref('east','road.surface')]},{targetId:west,bindings:[ref('west','road.surface')]}];
 assert.equal(nwResolvePaletteJunction(palette,document.project,{junctionId:center}).recipe.key,'west');
 document.project.world.entities.reverse();
 assert.equal(nwResolvePaletteJunction(palette,document.project,{junctionId:center}).recipe.key,'west');
 palette.objects.push({targetId:center,bindings:[ref('override','junction.surface')]});
 assert.equal(nwResolvePaletteJunction(palette,document.project,{junctionId:center}).recipe.key,'override');
});

test('RP-07 shoreline paths preserve ordered outer rings, island rings and independent material state',async()=>{
 const {nwWaterShorePaths}=await import('../src/native/engine/preview-renderer.js');
 const {paintedWatersInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {document,lake}=paintedWatersInput(),host=nwCreateEditorHost();
 const base=host.open(new TextEncoder().encode(JSON.stringify(document))),palette=state();
 palette.libraries[0].pack.recipes.push(color('shore','water.shore'),color('lake','water.lake.fill'));
 palette.libraries[0].pack.recipes.at(-2).edge={width:2,side:'land'};
 palette.city.push(ref('shore','water.shore'),ref('lake','water.lake.fill'));
 const body=document.project.world.entities.find(entity=>entity.id===lake),before=structuredClone(body.geometry.polygons);
 const paths=nwWaterShorePaths(body.geometry.polygons);
 assert.deepEqual(paths.map(path=>[path.part,path.ring]),[[0,0],[0,1]]);
 assert.deepEqual(paths[0].points,[...before[0].outer,before[0].outer[0]]);
 assert.deepEqual(paths[1].points,[...before[0].holes[0],before[0].holes[0][0]]);
 const styled=host.applyPalette(host.previewPalette(JSON.stringify(palette),base));
 assert.equal(styled.document.project,base.document.project);
 host.undo();host.redo();
 assert.deepEqual(host.open(host.save()).document.palette,styled.document.palette);
 assert.deepEqual(body.geometry.polygons,before);
});

test('RP-08 repeated style installs use fresh identities and removal preserves referenced collections',async()=>{
 const {nwPaletteInstall,nwPaletteRemoveLibrary}=await import('../src/native/engine/world-palette.js');
 const host=source(),base=host.view(),one=nwPaletteInstall(null,[pack()],['first'],base.document.project);
 const installed=host.applyPalette(host.previewPalette(JSON.stringify(one),base));
 const second=nwPaletteInstall(installed.document.palette,[pack()],['second'],base.document.project);
 assert.deepEqual(second.libraries[0],one.libraries[0]);
 assert.equal(second.libraries.length,2);
 assert.throws(()=>nwPaletteInstall(second,[pack()],['first'],base.document.project));
 const bound={...second,city:[{slot:'ground.fill',libraryKey:'first',recipeKey:'grass'}]};
 assert.throws(()=>nwPaletteRemoveLibrary(bound,'first',base.document.project));
 const removed=nwPaletteRemoveLibrary(bound,'second',base.document.project);
 assert.equal(removed.libraries.length,1);assert.deepEqual(removed.city,bound.city);
 assert.equal(host.view(),installed);
});

test('RP-08 update previews retain local choices and referenced removals with exact history',async()=>{
 const {nwPaletteInstall,nwPaletteUpdate}=await import('../src/native/engine/world-palette.js');
 const host=source(),base=host.view(),initial=nwPaletteInstall(null,[pack()],['main'],base.document.project);
 const customized=structuredClone(initial);
 customized.city=[ref()];
 customized.libraries[0].overrides=[{...color(),opacity:.4}];
 const styled=host.applyPalette(host.previewPalette(JSON.stringify(customized),base));
 const incoming=pack();incoming.revision=2;incoming.recipes[0].material.color='#cc8822ff';
 let proposal=nwPaletteUpdate(customized,'main',incoming,[],base.document.project);
 assert.equal(proposal.rows[0].conflict,true);
 assert.equal(proposal.state.libraries[0].pack.recipes[0].material.color,'#cc8822ff');
 assert.equal(proposal.state.libraries[0].overrides[0].opacity,.4);
 assert.equal(proposal.state.libraries[0].overrides[0].material.color,'#227733ff');
 const review=host.previewPalette(JSON.stringify(proposal.state),styled);host.cancelMove();
 assert.throws(()=>host.applyPalette(review),code('STALE_REVIEW'));assert.equal(host.view(),styled);
 host.applyPalette(host.previewPalette(JSON.stringify(proposal.state),styled));
 assert.equal(host.undo().document.palette,styled.document.palette);host.redo();
 const removal={...incoming,revision:3,recipes:[color('new','road.surface')]};
 proposal=nwPaletteUpdate(host.view().document.palette,'main',removal,[],base.document.project);
 assert.equal(proposal.state.libraries[0].retained[0].key,'grass');
 assert.equal(proposal.state.libraries[0].pack.recipes[0].key,'new');
 assert.throws(()=>nwPaletteUpdate(host.view().document.palette,'main',removal,[{key:'grass',decision:'incoming'}],base.document.project));
 const before=host.view();
 host.applyPalette(host.previewPalette(JSON.stringify(proposal.state),before));
 const saved=host.save();assert.deepEqual(host.open(saved).document.palette,proposal.state);
 const accepted=nwPaletteUpdate(customized,'main',incoming,[{key:'grass',decision:'incoming'}],base.document.project);
 assert.equal(accepted.state.libraries[0].overrides,undefined);
 assert.deepEqual(accepted.state.libraries[0].pack,incoming);
});

test('RP-08 image updates retain the installed base and local pixels through export and re-admission',async()=>{
 const {paletteBrowserInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {nwPaletteInstall,nwPaletteUpdate,nwPaletteExportLibrary}=await import('../src/native/engine/world-palette.js');
 const {pack:incomingPack}=await paletteBrowserInput(),host=source(),base=host.view();
 let installed=structuredClone(nwPaletteInstall(null,[incomingPack],['main'],base.document.project));
 installed.city=[{slot:'ground.fill',libraryKey:'main',recipeKey:'ground'}];
 installed.libraries[0].overrides=[{...installed.libraries[0].pack.recipes[0],opacity:.4}];
 const incoming=structuredClone(incomingPack);incoming.revision=2;incoming.resources[0].imagery.rgba=['AAD//w=='];
 const merged=nwPaletteUpdate(installed,'main',incoming,[],base.document.project).state;
 const library=merged.libraries[0],exported=nwPaletteExportLibrary(library,'ground');
 assert.equal(library.pack.resources[0].imagery.rgba[0],'AAD//w==');
 assert.equal(library.resources[0].imagery.rgba[0],'/wAA/w==');
 assert.equal(exported.resources.length,1);
 assert.equal(exported.resources[0].imagery.rgba[0],'/wAA/w==');
 assert.equal(exported.recipes.length,1);assert.equal(exported.recipes[0].opacity,.4);
 assert(!JSON.stringify(exported).includes(base.document.project.world.id));
 const accepted=host.applyPalette(host.previewPalette(JSON.stringify(merged),base));
 assert(accepted.document.requiredDomains.includes('mappo.palette-updates/1'));
 const tooOld={...accepted.document,requiredDomains:accepted.document.requiredDomains.filter(domain=>domain!=='mappo.palette-updates/1')};
 assert.throws(()=>host.open(new TextEncoder().encode(JSON.stringify(tooOld))),code('UNSUPPORTED_CAPABILITY'));
 assert.equal(host.view(),accepted);
 const again={...incoming,revision:3};
 const second=nwPaletteUpdate(merged,'main',again,[],base.document.project).state;
 assert.equal(nwPaletteExportLibrary(second.libraries[0],'ground').resources[0].imagery.rgba[0],'/wAA/w==');
});

test('RP-08 portable collections validate closure and reject foreign lineage revisions and executable fields',async()=>{
 const {nwPaletteInstall,nwPaletteUpdate}=await import('../src/native/engine/world-palette.js');
 const {nwEncodeStyleCollection,nwDecodeStyleCollection}=await import('../src/native/engine/world-archive.js');
 const collection={format:'mappo-style-collection',formatVersion:1,requiredDomains:['mappo.style-collection/1'],packs:[pack(),pack()]};
 const text=nwEncodeStyleCollection(collection);
 assert.deepEqual(nwDecodeStyleCollection(text),collection);
 for(const bad of [text.replace('"formatVersion":1','"formatVersion":2'),text.replace('"packs":','"script":"run","packs":'),text.replace('mappo.style-collection/1','mappo.style-collection/2')])assert.throws(()=>nwDecodeStyleCollection(bad));
 const host=source(),base=host.view(),installed=nwPaletteInstall(null,[pack()],['main'],base.document.project);
 for(const incoming of [{...pack(),lineage:'2'.repeat(32),revision:2},pack(),{...pack(),revision:2,recipes:[color('grass','road.surface')]}]){
  assert.throws(()=>nwPaletteUpdate(installed,'main',incoming,[],base.document.project));
  assert.equal(host.view(),base);
 }
});

test('RP-09 independent public examples cover every surface at documented metre scale and survive city recovery',async()=>{
 const {creatorBrowserInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {nwDecodeStyleCollection,nwEncodeStyleCollection}=await import('../src/native/engine/world-archive.js');
 const {nwPaletteInstall}=await import('../src/native/engine/world-palette.js');
 const {document,collection}=await creatorBrowserInput(),checked=nwDecodeStyleCollection(nwEncodeStyleCollection(collection));
 assert.deepEqual(checked,collection);assert.deepEqual(checked.packs.map(pack=>pack.recipes[0].slot),NW_PALETTE_SLOTS);
 const host=source();const before=host.view();let state=structuredClone(nwPaletteInstall(null,checked.packs,checked.packs.map((_,i)=>'example-'+i),before.document.project));
 for(const [i,pack] of checked.packs.entries()){
  const recipe=pack.recipes[0],edge=recipe.slot.endsWith('.edge')||recipe.slot==='water.shore';
  assert.deepEqual(recipe.material.size,{x:4,y:edge?.5:4});assert.equal(recipe.material.anchor,recipe.slot==='ground.fill'||recipe.slot==='junction.surface'||recipe.slot.endsWith('.fill')?'world':'surface');
  assert.deepEqual(recipe.edge,edge?{width:.5,side:recipe.slot==='water.shore'?'land':'outside'}:null);
  state.city.push({slot:recipe.slot,libraryKey:'example-'+i,recipeKey:'example'});
 }
 host.applyPalette(host.previewPalette(JSON.stringify(state),before));const saved=host.save();assert.deepEqual(host.open(saved).document.palette,state);assert.deepEqual(host.view().document.project,before.document.project);
 assert.equal(document.palette,undefined);
});

test('RP-09 offline starter and handbook agree with public samples without granting world authority',async()=>{
 const {nwCreatorStarterPack,nwCreatorHandbookText,NW_CREATOR_SURFACES,nwCreatorTileGuide}=await import('../src/native/preview-creator-handbook.js');
 const pack=nwCreatorStarterPack();assert.equal(nwValidatePalettePack(pack).summary.recipes,16);
 assert.deepEqual(pack.recipes.map(recipe=>recipe.slot),NW_PALETTE_SLOTS);
 assert.deepEqual(NW_CREATOR_SURFACES.map(row=>row[0]),NW_PALETTE_SLOTS);
 const text=nwCreatorHandbookText();for(const token of ['2 MiB','2048','1,048,576','4,194,304','9,216','20 MiB','tight bends','AI artist'])assert(text.includes(token),token);
 assert(nwCreatorTileGuide().includes('512 × 64 px'));assert(!Object.hasOwn(pack,'project'));
 const host=source(),before=host.view();nwValidatePalettePack(pack);assert.equal(host.view(),before);
});

test('RP-09 invalid pack diagnostics preserve refusal and give actionable authoring guidance',async()=>{
 const {nwCreatorDiagnostic,nwCreatorStarterPack}=await import('../src/native/preview-creator-handbook.js');
 const cases=[['Keep every referenced image',p=>p.recipes[0].material.resourceKey='absent'],['domain',p=>p.requiredDomains=['mappo.palette/1']],['positive repeat metres',p=>p.recipes[0].material.size.x=0],['Reduce image dimensions',p=>p.resources[0].imagery.width=3000],['logical keys',p=>p.lineage='bad'],['closed',p=>p.script='run']];
 for(const [expected,mutate] of cases){const pack=nwCreatorStarterPack();mutate(pack);let failure;try{nwValidatePalettePack(pack);}catch(error){failure=error;}assert(failure);const text=nwCreatorDiagnostic(failure);assert(text.toLowerCase().includes(expected.toLowerCase())||expected==='closed'&&text.includes('required fields'),text);}
 const {nwPaletteParseText}=await import('../src/native/engine/world-archive.js');
 assert.throws(()=>nwPaletteParseText('{"format":1,"format":2}'));
});

test('RP-09 creator receipts reject missing surfaces flags wrong builds and foreign attempts',async()=>{
 const {verifyCreatorReceipt}=await import('../scripts/development/royal-palette-browser.mjs');
 const expected={source:'a'.repeat(40),sha256:'b'.repeat(64),engine:'firefox',runId:'42',attempt:'1',inputSha256:'c'.repeat(64)},receipt={version:1,kind:'royal-palette-rp09',...expected,slots:[...NW_PALETTE_SLOTS],errors:[],network:[]};
 for(const key of ['handbook','templates','starter','documentedScale','noCode','authorship','exportImport','invalidAtomic','history','reopened','physicalExact','packDefaults','packDefaultsCancel','packDefaultsScopes','packDefaultsChoice','packDefaultsStale'])receipt[key]=true;
 assert.equal(verifyCreatorReceipt(receipt,expected),true);
 for(const mutate of [r=>r.slots.pop(),r=>r.slots.reverse(),r=>r.authorship=false,r=>delete r.templates,r=>r.packDefaultsScopes=false,r=>r.sha256='0'.repeat(64),r=>r.attempt='2',r=>r.network.push('https://invalid.example'),r=>r.errors.push('failure')]){const bad=structuredClone(receipt);mutate(bad);assert.throws(()=>verifyCreatorReceipt(bad,expected));}
});

test('Whole-pack defaults bind every chosen slot once and preserve scoped styles paint and library pixels',async()=>{
 const {nwPackCityDefaults}=await import('../src/native/preview-style-exchange.js');
 const {nwPaletteInstall}=await import('../src/native/engine/world-palette.js');
 const {creatorBrowserInput}=await import('../scripts/development/royal-palette-fixture.mjs');
 const {defaultsDocument,defaultsPack}=await creatorBrowserInput(),host=source();host.open(new TextEncoder().encode(JSON.stringify(defaultsDocument)));
 const installed=nwPaletteInstall(host.view().document.palette,[defaultsPack],['whole'],host.view().document.project);
 host.applyPalette(host.previewPalette(JSON.stringify(installed),host.view()));
 const before=host.view(),choices=NW_PALETTE_SLOTS.map(slot=>({slot,recipeKey:slot})),result=nwPackCityDefaults(before.document.palette,'whole',choices);
 assert.equal(result.assignments.length,16);assert.equal(before.document.palette.city.length,2);
 for(const key of ['libraries','regions','objects','paintLayers'])assert.equal(result.state[key],before.document.palette[key]);
 const undo=host.history().undo;host.applyPalette(host.previewPalette(JSON.stringify(result.state),before));const accepted=host.view();assert.equal(host.history().undo,undo+1);
 host.undo();assert.deepEqual(host.view().document.palette,before.document.palette);host.redo();assert.deepEqual(host.view().document.palette,accepted.document.palette);
 assert.deepEqual(host.open(host.save()).document.palette,accepted.document.palette);
});

test('Whole-pack defaults preserve missing surfaces and explicit keep choices and reuse effective local recipes',async()=>{
 const {nwPackCityDefaults}=await import('../src/native/preview-style-exchange.js');
 const p=pack(),local={...p.recipes[0],opacity:.4},state={libraries:[{key:'main',pack:p,overrides:[local]}],city:[{slot:'road.surface',libraryKey:'other',recipeKey:'other'}],regions:[],objects:[],paintLayers:[]};
 const kept=nwPackCityDefaults(state,'main',[{slot:'ground.fill',recipeKey:null}]);assert.equal(kept.state,state);assert.equal(kept.assignments.length,0);
 const result=nwPackCityDefaults(state,'main',[{slot:'ground.fill',recipeKey:'grass'}]);assert.deepEqual(result.state.city[1],state.city[0]);assert.equal(result.state.libraries,state.libraries);assert.equal(result.state.libraries[0].overrides[0],local);
 assert.equal(nwPackCityDefaults(result.state,'main',[{slot:'ground.fill',recipeKey:'grass'}]).state,result.state);
});

test('Whole-pack defaults reject missing ambiguous duplicate foreign and wrong-slot choices without mutation',async()=>{
 const {nwPackCityDefaults}=await import('../src/native/preview-style-exchange.js');
 const state={libraries:[{key:'main',pack:{...pack(),recipes:[color(),color('other')]}}],city:[],regions:[],objects:[],paintLayers:[]};
 const before=JSON.stringify(state);
 for(const choices of [[],[{slot:'ground.fill',recipeKey:''}],[{slot:'ground.fill',recipeKey:'missing'}],[{slot:'road.surface',recipeKey:'grass'}],[{slot:'ground.fill',recipeKey:'grass',extra:1}],[{slot:'ground.fill',recipeKey:'grass'},{slot:'ground.fill',recipeKey:'other'}]]){
  assert.throws(()=>nwPackCityDefaults(state,'main',choices));assert.equal(JSON.stringify(state),before);
 }
 assert.throws(()=>nwPackCityDefaults(state,'foreign',[{slot:'ground.fill',recipeKey:'grass'}]));
 assert.equal(nwPackCityDefaults(state,'main',[{slot:'ground.fill',recipeKey:'other'}]).state.city[0].recipeKey,'other');
});

test('RCV-07 pinned unsigned streams preserve normative golden vectors and negative cell coordinates',async()=>{
 const {nwScatterStream}=await import('../src/native/engine/world-scatter.js'),text=await readFile(new URL('../docs/plans/0.4x/royal-canvas-rcv07-format-proposal.md',import.meta.url),'utf8'),vectors=JSON.parse([...text.matchAll(/```json\n([\s\S]*?)\n```/g)].at(-1)[1]),salts=[0x243f6a88,0x85a308d3,0x13198a2e,0x03707344,0xa4093822,0x299f31d0,0x082efa98];for(const row of vectors)assert.deepEqual(salts.map(s=>nwScatterStream(...row.args,s)),row.outputs);
});
test('RCV-07 closed scatter grammar refuses unknown accessor malformed ranges and combined source allowances',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwValidateScatterState}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture();assert(nwValidateScatterState(f.state,f.base.project));for(const mutate of [s=>s.script='bad',s=>s.formatVersion=2,s=>s.requiredDomains=[],s=>s.sources[0].algorithm='random',s=>s.sources.push(s.sources[0]),s=>s.sources[0].density=NaN,s=>s.sources[0].cellMetres=1,s=>s.sources[0].variants[0].appearance.key='execute',s=>s.sources[0].variants[0].weight=0,s=>s.sources[0].variants[0].scale.max=5,s=>s.sources[0].variants[0].scale.min=3,s=>s.sources[0].suppressed=['wrong:42:0:0'],s=>s.sources[0].suppressed=['forest-west:42:-0:0'],s=>s.sources[0].exclusions.custom=[{kind:'stroke',points:[{x:100000,y:0}],radius:1}],s=>s.sources[0].operations[0].shape.polygons[0].outer[1]=s.sources[0].operations[0].shape.polygons[0].outer[0]]){const s=structuredClone(f.state);mutate(s);assert.throws(()=>nwValidateScatterState(s,f.base.project));}let called=0;const s=structuredClone(f.state);Object.defineProperty(s.sources[0],'density',{enumerable:true,get(){called++;return .5;}});assert.throws(()=>nwValidateScatterState(s,f.base.project));assert.equal(called,0);
});
test('RCV-07 source edits persist in one envelope3 save with Schema12 Palette1 and exact current-schema compatibility',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture(),h=nwCreateEditorHost(),enc=d=>new TextEncoder().encode(JSON.stringify(d));h.open(enc(f.base));const before=h.view(),r=h.previewScatter({text:JSON.stringify(f.state),expectedRevision:before.revision});assert.equal(h.view(),before);assert.equal(r.effects.length,0);h.applyMove(r,[]);assert.equal(h.view().document.project,before.document.project);assert.equal(h.view().document.formatVersion,3);const instances=nwEvaluateScatter(h.view().document.scatter,h.view().document.project).instances,save=h.save(),plain=JSON.parse(new TextDecoder().decode(save));assert.equal(plain.project.schemaVersion,12);assert(plain.requiredDomains.includes('mappo.canvas-scatter/1'));h.undo();assert.equal(h.view().document.scatter,undefined);h.redo();h.open(save);assert.deepEqual(nwEvaluateScatter(h.view().document.scatter,h.view().document.project).instances,instances);const accepted=h.view();for(const mutate of [d=>d.formatVersion=2,d=>d.requiredDomains=d.requiredDomains.filter(x=>x!=='mappo.canvas-scatter/1'),d=>d.scatter.formatVersion=2]){const bad=structuredClone(plain);mutate(bad);assert.throws(()=>h.open(enc(bad)));assert.equal(h.view(),accepted);}const empty={...structuredClone(f.state),sources:[]};const remove=h.previewScatter({text:JSON.stringify(empty),expectedRevision:h.view().revision});h.applyMove(remove,[]);assert.equal(h.view().document.scatter,undefined);assert.equal(h.view().document.formatVersion,2);h.open(enc(f.base));assert.equal(h.view().document.formatVersion,2);
});
test('RCV-07 placement preserves holes clearances protected areas spacing and unrelated source edits',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture(),rows=nwEvaluateScatter(f.state,f.base.project).instances;assert(rows.length>30);assert(new Set(rows.map(i=>i.variantKey)).size>=3);for(const i of rows){assert(!(i.x>75-i.radius&&i.x<95+i.radius&&i.y>15-i.radius&&i.y<35+i.radius));assert(!(i.x>15-i.radius-.5&&i.x<65+i.radius+.5&&i.y>25-i.radius-.5&&i.y<55+i.radius+.5));assert(!(i.x>100-i.radius&&i.x<125+i.radius&&i.y>45-i.radius&&i.y<80+i.radius));assert(Math.abs(i.y+20)>=i.radius+4);assert(Math.hypot(i.x-110,i.y-10)>i.radius+8);}for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++)assert(Math.hypot(rows[a].x-rows[b].x,rows[a].y-rows[b].y)>=rows[a].radius+rows[b].radius+f.state.sources[0].minSpacingMetres);const next=structuredClone(f.state);next.sources[0].name='Renamed grove';assert.deepEqual(nwEvaluateScatter(next,f.base.project).instances,rows);const added=structuredClone(next.sources[0]);added.key='another';added.operations=[];next.sources.push(added);assert.deepEqual(nwEvaluateScatter(next,f.base.project).instances,rows);
});
test('RCV-07 ordered erase suppression replay and clearing retain stable unrelated instance identities',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture(),rows=nwEvaluateScatter(f.state,f.base.project).instances,target=rows[0],s=structuredClone(f.state);s.sources[0].suppressed=[target.id];assert.deepEqual(nwEvaluateScatter(s,f.base.project).instances,rows.filter(i=>i.id!==target.id));s.sources[0].density=0;assert.equal(nwEvaluateScatter(s,f.base.project).instances.length,0);s.sources[0].density=f.state.sources[0].density;assert(!nwEvaluateScatter(s,f.base.project).instances.some(i=>i.id===target.id));s.sources[0].suppressed=[];assert.deepEqual(nwEvaluateScatter(s,f.base.project).instances,rows);s.sources[0].operations.push({key:'erase',mode:'erase',shape:{kind:'stroke',points:[{x:target.x,y:target.y}],radius:target.radius+.5}});assert(!nwEvaluateScatter(s,f.base.project).instances.some(i=>i.id===target.id));
});
test('RCV-07 atomic stamp conversion preserves normal physical refusal consent and one-entry history',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture(),h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(f.base)));let r=h.previewScatter({text:JSON.stringify(f.state),expectedRevision:h.view().revision});h.applyMove(r,[]);const before=h.view(),rows=nwEvaluateScatter(before.document.scatter,before.document.project).instances;let positive=null,blocked=false;for(const i of rows){try{const x=h.previewScatterConversion({sourceKey:i.sourceKey,instanceId:i.id,definitionId:f.definitionId,expectedRevision:h.view().revision});positive??=i;h.cancelMove();}catch(e){assert.equal(h.view(),before);if(['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_DENIED'].includes(e.diagnostic?.code))blocked=true;}if(positive&&blocked)break;}assert(positive);assert(blocked,'Normal physical placement must refuse an overlapping footprint');const guardedDoc=structuredClone(before.document);guardedDoc.project.world.policies.rules.push({targetId:f.definitionId,actor:'manual',action:'create',decision:'deny'});const guarded=nwCreateEditorHost();guarded.open(new TextEncoder().encode(JSON.stringify(guardedDoc)));const guardedBase=guarded.view(),guardedHistory=guarded.history();assert.throws(()=>guarded.previewScatterConversion({sourceKey:positive.sourceKey,instanceId:positive.id,definitionId:f.definitionId,expectedRevision:guardedBase.revision}),code('AUTHORITY_RESTRICTION'));assert.equal(guarded.view(),guardedBase);assert.deepEqual(guarded.history(),guardedHistory);const denied=h.previewScatterConversion({sourceKey:positive.sourceKey,instanceId:positive.id,definitionId:f.definitionId,expectedRevision:h.view().revision});assert(denied.effects.length);assert.throws(()=>h.applyMove(denied,[]));assert.equal(h.view(),before);r=h.previewScatterConversion({sourceKey:positive.sourceKey,instanceId:positive.id,definitionId:f.definitionId,expectedRevision:h.view().revision});assert.equal(h.view(),before);const oldHistory=h.history();h.applyMove(r,r.effects.map(e=>e.id));const after=h.view();assert.equal(after.document.project.world.entities.length,before.document.project.world.entities.length+1);assert(after.document.scatter.sources[0].suppressed.includes(positive.id));assert.equal(h.history().undo,oldHistory.undo+1);h.undo();assert.equal(h.view().document.project.world.entities.length,before.document.project.world.entities.length);assert(!h.view().document.scatter.sources[0].suppressed.includes(positive.id));h.redo();assert.equal(h.view().document.project.world.entities.length,after.document.project.world.entities.length);assert(h.view().document.scatter.sources[0].suppressed.includes(positive.id));h.open(h.save());assert(h.view().document.scatter.sources[0].suppressed.includes(positive.id));
});
test('RCV-07 rejected stale malformed over-work and missing stamp edits preserve accepted state and history',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),{nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js'),f=rcv07Fixture(),h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(f.base)));const before=h.view(),history=h.history();assert.throws(()=>h.previewScatter({text:'{}',expectedRevision:before.revision}));assert.throws(()=>h.previewScatter({text:JSON.stringify(f.state),expectedRevision:before.revision+1}));assert.throws(()=>nwEvaluateScatter(f.state,before.document.project,nwCreateStructureMeter(100)));assert.equal(h.view(),before);assert.deepEqual(h.history(),history);const r=h.previewScatter({text:JSON.stringify(f.state),expectedRevision:before.revision});h.cancelMove();assert.throws(()=>h.applyMove(r,[]));assert.equal(h.view(),before);assert.throws(()=>h.previewScatterConversion({sourceKey:'forest-west',instanceId:'absent',definitionId:'missing',expectedRevision:before.revision}));assert.equal(h.view(),before);
});
test('RCV-07 proposed derived ceilings admit8192 instances inside Review work and refuse8193 atomically',async()=>{
 const {rcv07Fixture,rcv07CeilingState}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js'),{nwCreateStructureMeter}=await import('../src/native/engine/world-structure.js'),f=rcv07Fixture(),project=structuredClone(f.base.project);project.world.entities=[];project.world.relations=[];project.world.policies.locks=[];const m=nwCreateStructureMeter(2000000),s=rcv07CeilingState(),r=nwEvaluateScatter(s,project,m);assert.equal(r.instances.length,8192);assert(m.snapshot().spent<2000000);const extra=structuredClone(s.sources[0]);extra.key='extra';extra.operations[0].shape.polygons[0].outer=[{x:3000,y:0},{x:3004,y:0},{x:3004,y:4},{x:3000,y:4}];s.sources.push(extra);assert.throws(()=>nwEvaluateScatter(s,project),code('RESOURCE_EXHAUSTED'));
});
test('RCV-07 valid64 sources4096 suppressions and8 variants respect exact new boundaries',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),{nwValidateScatterState}=await import('../src/native/engine/world-scatter.js'),f=rcv07Fixture(),s=structuredClone(f.state),original=s.sources[0];s.sources=Array.from({length:64},(_,i)=>({...structuredClone(original),key:'s'+i,density:0,operations:[]}));assert.equal(nwValidateScatterState(s,f.base.project).sources,64);s.sources.push({...structuredClone(original),key:'overflow'});assert.throws(()=>nwValidateScatterState(s,f.base.project),code('RESOURCE_EXHAUSTED'));s.sources=[structuredClone(original)];s.sources[0].variants=Array.from({length:8},(_,i)=>({...structuredClone(original.variants[0]),key:'v'+i}));s.sources[0].suppressed=Array.from({length:4096},(_,i)=>'forest-west:42:'+i+':0');assert.equal(nwValidateScatterState(s,f.base.project).suppressed,4096);s.sources[0].suppressed.push('forest-west:42:4096:0');assert.throws(()=>nwValidateScatterState(s,f.base.project),code('RESOURCE_EXHAUSTED'));s.sources[0].suppressed=[];s.sources[0].variants.push({...structuredClone(original.variants[0]),key:'overflow'});assert.throws(()=>nwValidateScatterState(s,f.base.project),code('RESOURCE_EXHAUSTED'));
});
test('RCV-07 scatter metadata shares the unchanged9216 record budget and preserves accepted state on refusal',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),f=rcv07Fixture(),d=structuredClone(f.base),template=d.project.world.entities.find(e=>e.id===f.definitionId),ns=d.project.world.allocation.namespaces[0];d.project.world.entities=Array.from({length:9210},(_,i)=>({id:'e:'+ns.namespace+':'+(i+1),kind:'imageResource',origin:'authored',geometry:{kind:'resource'},payload:{imagery:image()}}));ns.highWater=9210;d.requiredDomains.push('mappo.imagery/1','mappo.shared-imagery/1');d.project.world.relations=[];d.project.world.policies.locks=[];const h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(d)));const base=h.view(),history=h.history();assert.throws(()=>h.previewScatter({text:JSON.stringify(f.state),expectedRevision:base.revision}),code('RESOURCE_EXHAUSTED'));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
});
test('RCV-07 stamp variants retain reference closure across ordinary edits and palette history',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),f=rcv07Fixture(),h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(f.base)));const s=structuredClone(f.state);s.sources[0].variants=[{...s.sources[0].variants[0],appearance:{kind:'stamp',definitionId:f.definitionId}}];let r=h.previewScatter({text:JSON.stringify(s),expectedRevision:h.view().revision});h.applyMove(r,[]);const before=h.view();assert.throws(()=>h.previewLand({operation:'asset-retire-definition',targetId:f.definitionId}));assert.equal(h.view(),before);const move=h.previewMove({targetId:f.base.project.world.entities[0].id,dx:-1,dy:0});h.applyMove(move,move.effects.map(e=>e.id));assert.deepEqual(h.view().document.scatter,s);h.undo();assert.deepEqual(h.view().document.scatter,s);h.redo();assert.deepEqual(h.view().document.scatter,s);const base=h.view(),palette=h.previewPalette(JSON.stringify(state()),base);h.applyPalette(palette);assert.equal(h.view().document.formatVersion,3);assert.deepEqual(h.view().document.scatter,s);h.undo();assert.deepEqual(h.view().document.scatter,s);h.open(h.save());assert.deepEqual(h.view().document.scatter,s);
});
test('RCV-07 source inspection and edit requests are read-only or use existing public review consent',async()=>{
 const {rcv07Fixture}=await import('../scripts/development/royal-canvas-rcv07.mjs'),f=rcv07Fixture(),h=nwCreateEditorHost();h.open(new TextEncoder().encode(JSON.stringify(f.base)));const integration=nwCreatePublicApi({view:()=>h.view(),getHistory:()=>h.history(),getWork:()=>h.attemptWork(),requestSave:()=>h.save(),requestReview:q=>{const {operation,...fields}=q;return operation==='scatter-edit'?h.previewScatter(fields):h.previewScatterConversion(fields);},isReviewCurrent:r=>h.isReviewCurrent(r),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:d=>h[d]()}),api=integration.api,before=h.view();assert.equal(api.apiVersion,'0.72.0');assert.equal(api.world.getScatterContract().portableFormat,3);assert(Object.isFrozen(api.world.getScatterContract().limits));assert.throws(()=>api.edit.previewScatter({text:JSON.stringify(f.state),expectedRevision:before.revision,extra:true}));const r=api.edit.previewScatter({text:JSON.stringify(f.state),expectedRevision:before.revision});assert.equal(h.view(),before);assert.equal(r.scatter.operation,'edit');api.edit.apply(r.reviewId,[]);const accepted=h.view(),history=h.history(),inspection=api.world.inspectScatter({sourceKey:'forest-west'});assert(inspection.instances.length>0);assert(Object.isFrozen(inspection.instances));assert.equal(inspection.physical,false);assert.equal(h.view(),accepted);assert.deepEqual(h.history(),history);assert.throws(()=>api.world.inspectScatter({sourceKey:'forest-west',extra:true}));assert.throws(()=>api.edit.previewScatterConversion({sourceKey:'forest-west',instanceId:'missing',definitionId:f.definitionId,expectedRevision:accepted.revision}));assert.equal(h.view(),accepted);
});

// RS-05. Saved by b6be529 before introducing versioned placement. RS-12 must
// preserve the frame conventions and the legacy vectors through extraction.
const rs05File=name=>readFile(new URL('./fixtures/royal-stewardship/rs05-'+name+'.json',import.meta.url));
test('RS-05 projected targets use signed axes and bound asymmetric overhang about the stamp pivot',async()=>{
 const {nwProjectImageFrame,nwImageFramePoint,nwValidateImagePlacement}=await import('../src/native/engine/world-structure.js');
 const {nwScatterStampRadius,nwScatterStampBounds}=await import('../src/native/engine/world-scatter.js');
 const {project}=JSON.parse(await rs05File('original')),entities=new Map(project.world.entities.map(e=>[e.id,e]));
 const def=project.world.entities.find(e=>e.kind==='assetDefinition'),p=def.payload.imagePlacement;
 const {mesh,radius,legacy}=nwScatterStampBounds(def,entities,nwCreateStructureMeter());
 const close=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' differs from '+b);
 close(radius,Math.sqrt(168.25));close(legacy,Math.sqrt(78.25));
 for(const [index,x,y] of [[0,-6,-.5],[8,6,-.5],[72,-6,11.5],[80,6,11.5]]){
  const q=nwProjectImageFrame(p,mesh.targets[index]);close(q.x,x);close(q.y,y);
 }
 for(const [ux,uy,vx,vy,x,y] of [[0,12,-12,0,3,5.5],[-12,0,0,12,-3,-.5],[12,-4,3,8,2.25,-.5],[100000,0,0,-100000,25000,25002.5]]){
  const frame={...p,ux,uy,vx,vy};nwValidateImagePlacement(frame);
  const v=nwProjectImageFrame(frame,{x:.25,y:-.25});close(v.x,x);close(v.y,y);
  const uv=nwImageFramePoint(frame,{x,y});close(uv.x,.25);close(uv.y,-.25);
 }
 assert.throws(()=>nwValidateImagePlacement({...p,vx:1,vy:0}),/nondegenerate/);
 delete p.warp;close(nwScatterStampRadius(def,entities,nwCreateStructureMeter()),Math.sqrt(108.25));
});
test('RS-05 pre-change saves retain exact IDs, positions, spacing, exclusions and suppression in a mixed city',async()=>{
 const {nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js');
 const {nwScatterPick}=await import('../src/native/preview-scatter.js');
 const {createHash}=await import('node:crypto');
 for(const name of ['original','masked']){
  const bytes=await rs05File(name),d=JSON.parse(bytes),h=nwCreateEditorHost({now:()=>d.savedAt});
  h.open(new Uint8Array(bytes));assert.deepEqual(Buffer.from(h.save()),bytes);
  const rows=()=>nwEvaluateScatter(h.view().document.scatter,h.view().document.project).instances;
  const original=rows(),first=original[0],old=d.scatter.sources[0];
  assert.equal(original.length,12);
  assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'),'44cc413abd9d24aaffaf6c01ea270f8e07e7a3d8ee50f56db66415eccfd723c5');
  assert.equal(nwScatterPick(original,d.project,old.key,{x:first.x,y:first.y+10}).id,first.id);
  const review=()=>h.previewScatter({text:JSON.stringify(d.scatter),expectedRevision:h.view().revision});
  const before=h.view();old.algorithm='grid-jitter-2';assert.throws(review,/cannot change/);assert.equal(h.view(),before);
  old.algorithm='grid-jitter-1';old.name='Retained grove';old.suppressed=[first.id];
  const added={...structuredClone(old),key:'new-source',suppressed:[]};
  d.scatter.sources.push(added);
  h.applyMove(review(),[]);
  const accepted=h.view().document.scatter.sources;
  assert.deepEqual(accepted[0],old);assert.equal(accepted[1].algorithm,'grid-jitter-2');
  const mixed=rows();
  assert.deepEqual(mixed.filter(i=>i.sourceKey===old.key),original.slice(1));
  assert(mixed.some(i=>i.sourceKey===added.key&&i.radius===12.972));
  h.undo();assert.deepEqual(rows(),original);h.redo();assert.deepEqual(rows(),mixed);
  h.open(h.save());assert.deepEqual(rows(),mixed);assert.deepEqual(h.view().document.scatter.sources[0],old);
  const unknown=structuredClone(h.view().document);unknown.scatter.sources[0].algorithm='grid-jitter-99';
  assert.throws(()=>h.open(new TextEncoder().encode(JSON.stringify(unknown))),/unsupported algorithm/);
  assert.deepEqual(rows(),mixed);
 }
});
test('RS-05 fresh masks exclude a real surviving stamp after rotation, save, undo and redo',async()=>{
 const {nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js');
 const {nwCreateScatterSource}=await import('../src/native/preview-scatter-editor.js');
 const {scatter,...d}=JSON.parse(await rs05File('original'));
 d.formatVersion=2;d.requiredDomains.pop();
 const s=scatter.sources[0],h=nwCreateEditorHost();s.algorithm=nwCreateScatterSource('new').algorithm;
 assert.equal(s.algorithm,'grid-jitter-2');
 h.open(new TextEncoder().encode(JSON.stringify(d)));
 const rows=()=>nwEvaluateScatter(h.view().document.scatter,h.view().document.project).instances;
 const edit=()=>h.applyMove(h.previewScatter({text:JSON.stringify(scatter),expectedRevision:h.view().revision}),[]);
 s.variants[0].rotationDegrees={min:90,max:90};edit();
 const fresh=rows();
 assert.deepEqual(fresh.map(i=>i.id),['-2:1','-1:2','2:0','3:3'].map(cell=>'forest-west:42:'+cell));
 for(const a of fresh)for(const b of fresh)if(a!==b)assert(Math.hypot(a.x-b.x,a.y-b.y)>=2*12.972+s.minSpacingMetres);
 const target=fresh[0],point={x:target.x-10,y:target.y};
 s.exclusions.custom.push({kind:'stroke',points:[point],radius:.5});edit();
 const masked=rows();assert(!masked.some(i=>i.id===target.id));assert(masked.length>0);
 assert(masked.every(i=>Math.hypot(i.x-point.x,i.y-point.y)>Math.sqrt(168.25)+.5));
 h.undo();assert.deepEqual(rows(),fresh);h.redo();assert.deepEqual(rows(),masked);
 h.open(h.save());assert.deepEqual(rows(),masked);
});
test('RS-05 mixed sources test illustrated building obstacles with their own placement rules',async()=>{
 const {nwEvaluateScatter}=await import('../src/native/engine/world-scatter.js');
 const {scatter,project}=JSON.parse(await rs05File('original')),es=project.world.entities;
 const def=es.find(e=>e.kind==='assetDefinition'),building=es.find(e=>e.kind==='building');
 building.geometry.polygons=structuredClone(def.geometry.polygons);
 building.geometry.transform={x:-60.4,y:8.359,z:0,rotation:0};
 building.payload.imagePlacement=structuredClone(def.payload.imagePlacement);
 building.payload.imageResourceId=def.payload.imageResourceId;
 const s=scatter.sources[0];
 s.exclusions.buildingClearanceMetres=0;
 s.variants[0].appearance={kind:'builtin',key:'shrub'};
 s.variants[0].scale={min:.25,max:.25};
 const present=()=>nwEvaluateScatter(scatter,project).instances.some(i=>i.id==='forest-west:42:-3:0');
 // The same shrub is outside the 8.846 m placement circle and inside the
 // actual overhang, ten metres north of the building pivot.
 assert(present());
 const other={...structuredClone(s),key:'other',algorithm:'grid-jitter-2'};
 scatter.sources.push(other);assert(present());
 s.algorithm='grid-jitter-2';other.algorithm='grid-jitter-1';assert(!present());
 scatter.sources.pop();assert(!present());
});

test('RS-06 current Creator handbook and API examples match structural and visual limits',async()=>{
 const {readFile}=await import('node:fs/promises');
 const {NW_LIMITS,NW_IMAGE_LIMITS}=await import('../src/native/engine/world-structure.js');
 const {NW_CANVAS_LIMITS}=await import('../src/native/engine/world-canvas.js');
 const {NW_PUBLIC_API_VERSION}=await import('../src/native/version.js');
 const {nwCreatorHandbookText}=await import('../src/native/preview-creator-handbook.js');
 const read=name=>readFile(new URL('../docs/api/'+NW_PUBLIC_API_VERSION+'/'+name,import.meta.url),'utf8');
 const {limits}=JSON.parse(await read('manifest.json')),guide=await read('reference.md'),book=nwCreatorHandbookText();
 for(const key of ['entities','relations'])assert.equal(limits[key],NW_LIMITS[key]);
 for(const key of ['archiveBytes','historyBytes','historyEntries','reviewWork','applyWork','relations'])assert.equal(limits[key],NW_CANVAS_LIMITS[key]);
 assert.equal(limits.entities,NW_CANVAS_LIMITS.combinedRecords);
 for(const text of [book,guide]){
  for(const n of [limits.entities,limits.relations,limits.reviewWork,limits.applyWork])assert(text.includes(n.toLocaleString('en-US')),String(n));
  assert.doesNotMatch(text,/4,?608/);
 }
 const table=guide.split('## Resource ceilings\n')[1].split('\n\n').find(block=>block.trim().startsWith('- '));
 const entries=[...table.matchAll(/^- `(\w+)`: ([\d,]+)/gm)].map(([,k,v])=>[k,Number(v.replaceAll(',',''))]);
 const expected=Object.entries(limits).filter(([,v])=>typeof v==='number');
 assert.equal(entries.length,expected.length);assert.deepEqual(Object.fromEntries(entries),Object.fromEntries(expected));
 assert(book.includes('API '+NW_PUBLIC_API_VERSION));
 for(const n of [NW_IMAGE_LIMITS.pixels,NW_IMAGE_LIMITS.worldPixels])assert(book.includes(n.toLocaleString('en-US')));
 assert(book.includes(NW_IMAGE_LIMITS.dimension+' px'));assert(book.includes(NW_IMAGE_LIMITS.inputBytes/1048576+' MiB'));
 for(const op of ['replicate','group-retire'])assert(guide.split('\n').find(line=>line.startsWith('| `'+op+'`')).includes(limits.entities.toLocaleString('en-US')));
});

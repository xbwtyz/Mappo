// RP-10 synthetic qualification fixtures. Never imported by the application.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {royalAssetsFixture,admitRoyalAssets} from './royal-assets-fixture.mjs';
import {bridgeMatrixFixture} from './royal-bridge-lifecycle-matrix.mjs';
import {functionalAssets2kInput} from './royal-functional-assets-2k.mjs';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwPaletteStateDomains} from '../../src/native/engine/world-palette.js';
import {nwDecodePalettePackText} from '../../src/native/engine/world-archive.js';
export const RP10_SCENES=Object.freeze(['village','connected','sparse','irregular']);
export const rp10Hash=x=>createHash('sha256').update(typeof x==='string'||x instanceof Uint8Array?x:JSON.stringify(x)).digest('hex');
export const rp10Bytes=x=>new TextEncoder().encode(JSON.stringify(x));
export function rp10Raster(width,height,variant=0){
 const bytes=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;bytes[i]=(x*17+variant*71)%256;bytes[i+1]=(y*23+variant*29)%256;bytes[i+2]=((x>>2)^(y>>2))%2?230:40;bytes[i+3]=x%7?255:160;}
 const text=bytes.toString('base64');return {format:'rgba8',width,height,rgba:text.match(/.{1,4092}/g)};
}
export const RP10_SLOTS=Object.freeze(['ground.fill','road.surface','road.edge','path.surface','path.edge','junction.surface','water.river.fill','water.lake.fill','water.ocean.fill','water.shore','bridge.wood.deck','bridge.wood.edge','bridge.stone.deck','bridge.stone.edge','bridge.iron.deck','bridge.iron.edge']);
export function rp10Pack(which='A',revision=1){
 const slots=which==='A'?RP10_SLOTS:['ground.fill','road.surface','water.lake.fill','bridge.stone.deck'];
 const recipes=slots.map((slot,i)=>({key:slot,name:slot,slot,material:{kind:'image',resourceKey:'r'+i%2,size:{x:slot.endsWith('.edge')||slot==='water.shore'?4:8,y:slot.endsWith('.edge')||slot==='water.shore'?.5:8},offset:{x:0,y:0},rotationDegrees:0,anchor:slot==='junction.surface'?'object':slot==='ground.fill'||slot.startsWith('water.')&&slot!=='water.shore'?'world':'surface'},opacity:1,edge:slot.endsWith('.edge')||slot==='water.shore'?{width:.5,side:'center'}:null}));
 if(which==='A')recipes.push({...structuredClone(recipes[1]),key:'alternate-road',name:'Alternate road'},{...structuredClone(recipes[0]),key:'regional-ground',name:'Regional ground'});
 if(revision===4)recipes.splice(recipes.findIndex(r=>r.key==='ground.fill'),1);
 const pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1'],lineage:(which==='A'?'a':'b').repeat(32),revision,name:'The Open Atlas',metadata:{author:'MappoStudio qualification',description:'Original deterministic diagnostic patterns',license:'CC0-1.0'},recipes,resources:[0,1].map(i=>({key:'r'+i,imagery:rp10Raster(which==='A'?64:32,which==='A'?64:32,i+revision*2+(which==='B'?10:0))}))};
 nwDecodePalettePackText(JSON.stringify(pack));return pack;
}
function appendTranslated(destination,source,dx,dy,{buildings=true}={}){
 const w=destination.project.world,a=w.allocation.namespaces[0],mapping=new Map();
 const rows=source.project.world.entities.filter(e=>buildings||e.kind!=='building');
 for(const row of rows)mapping.set(row.id,'e:'+a.namespace+':'+(++a.highWater));
 for(const row of source.project.world.relations)mapping.set(row.id,'e:'+a.namespace+':'+(++a.highWater));
 const rewrite=value=>typeof value==='string'?mapping.get(value)??value:Array.isArray(value)?value.map(rewrite):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).map(([k,v])=>[k,rewrite(v)])):value;
 const point=p=>({...p,x:p.x+dx,y:p.y+dy});
 for(const row of rows){const e=rewrite(row),g=e.geometry;
  if(g.kind==='point')g.position=point(g.position);
  else if(g.kind==='area')g.polygons=g.polygons.map(p=>({outer:p.outer.map(point),holes:p.holes.map(r=>r.map(point))}));
  else if(g.kind==='localArea'&&e.kind!=='assetDefinition'){g.transform.x+=dx;g.transform.y+=dy;}
  else if(g.kind==='path')g.interior=g.interior.map(point);
  else if(g.kind==='freePath')g.points=g.points.map(point);
  w.entities.push(e);
 }
 w.relations.push(...source.project.world.relations.map(rewrite));return mapping;
}
function gallery(){
 const document=royalAssetsFixture(),w=document.project.world;w.entities=[];w.allocation.namespaces[0].highWater=0;
 document.formatVersion=2;document.requiredDomains=['mappo.waters/1','mappo.bridges/1','mappo.bridge-appearance/1'];
 const targets={};
 for(const [i,appearance]of ['wood','stone','iron'].entries()){
  const f=bridgeMatrixFixture({legs:1,reverse:false,angle:0,width:4});
  f.document.project.world.entities.find(e=>e.id===f.ids.bridge).payload.appearance=appearance;
  f.document.project.world.entities.find(e=>e.id===f.ids.water).payload.waterKind=['river','lake','ocean'][i];
  const map=appendTranslated(document,f.document,0,i*240);
  targets[appearance]=map.get(f.ids.bridge);if(i===0){targets.road=map.get(f.ids.roads[0]);targets.artwork=map.get(f.ids.decoration);targets.path=map.get(f.document.project.world.entities.find(e=>e.kind==='accessPath').id);}
  if(i===1)targets.lake=map.get(f.ids.water);
 }
 const add=(kind,geometry,payload)=>{const id='e:'+w.allocation.namespaces[0].namespace+':'+(++w.allocation.namespaces[0].highWater);w.entities.push({id,kind,origin:'authored',geometry,payload});return id;};
 const rect=(x,y,b,c)=>[{x,y},{x:b,y},{x:b,y:c},{x,y:c}];
 for(let i=3;i<13;i++)add('building',{kind:'localArea',polygons:[{outer:rect(0,0,4,4),holes:[]}],transform:{x:-200-i*10,y:100,z:0,rotation:0}},{functionalClass:'decorative',height:3,ports:[]});
 const image=w.entities.find(e=>e.id===targets.artwork);image.geometry.polygons[0].holes=[rect(.5,.5,1.5,1.5).reverse()];
 // Overlap and island belong to the lake, away from its road crossing.
 const lake=w.entities.find(e=>e.id===targets.lake);lake.geometry.polygons[0].holes=[rect(40,244,45,248).reverse()];
 add('waterBody',{kind:'area',z:0,polygons:[{outer:rect(50,242,80,252),holes:[]}]},{waterKind:'lake',name:'Overlap lake'});
 targets.west=add('region',{kind:'area',z:0,polygons:[{outer:rect(-100,-100,70,600),holes:[]}]},{role:'conceptual'});
 targets.east=add('region',{kind:'area',z:0,polygons:[{outer:rect(40,-100,180,600),holes:[]}]},{role:'conceptual'});
 const junction=(x,y)=>add('junction',{kind:'point',position:{x,y,z:0}},{});
 const center=junction(-80,-100),ends=[[-140,-100],[-20,-100],[-80,-40],[-80,-160]].map(([x,y])=>junction(x,y));
 for(const endId of ends)add('road',{kind:'path',interior:[]},{startId:center,endId,width:4,class:'ordinary',rights:'public'});
 const t=junction(-140,-160),tEnds=[junction(-180,-160),junction(-100,-160),junction(-140,-200)];for(const endId of tEnds)add('road',{kind:'path',interior:[]},{startId:t,endId,width:4,class:'ordinary',rights:'public'});
 const bendStart=junction(140,-100),bendEnd=junction(180,-40);
 add('road',{kind:'path',interior:[{x:180,y:-100,z:0}]},{startId:bendStart,endId:bendEnd,width:6,class:'ordinary',rights:'public'});
 const link=(startId,endId,interior=[])=>add('road',{kind:'path',interior},{startId,endId,width:4,class:'ordinary',rights:'public'});
 const spine=[0,240,480].map(y=>junction(200,y));targets.spine=spine[0];
 for(let i=0;i<3;i++){const end=w.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===120&&e.geometry.position.y===240*i);link(end.id,spine[i]);if(i)link(spine[i-1],spine[i]);}
 link(ends[3],tEnds[1]);link(ends[1],bendStart);link(bendEnd,spine[0],[{x:200,y:-40,z:0}]);
 document.workspace={schemaVersion:2,view:{camera:{x:30,y:0,zoom:3},fitOnLoad:false}};
 const h=nwCreateEditorHost({now:()=>'2026-12-09T00:00:00.000Z'});h.open(rp10Bytes(document));
 for(const q of [{operation:'building-image-attach',targetId:targets.artwork,imagery:rp10Raster(32,16)},{operation:'asset-capture',targetId:targets.artwork,name:'RP-10 illustrated courtyard'}]){const r=h.previewLand(q);h.applyMove(r,r.effects.map(e=>e.id));}
 return {document:JSON.parse(new TextDecoder().decode(h.save())),targets};
}
export function rp10Fixture(scene='village'){
 assert(RP10_SCENES.includes(scene));const g=gallery();let document=g.document,targets=g.targets,offset={x:0,y:0};
 if(scene!=='village'){
  document=structuredClone(functionalAssets2kInput(scene).document);offset={x:-1200,y:0};
  const map=appendTranslated(document,g.document,offset.x,offset.y,{buildings:false});
  targets=Object.fromEntries(Object.entries(g.targets).filter(([k])=>k!=='artwork').map(([k,v])=>[k,map.get(v)]));
  targets.artwork=document.project.world.entities.find(e=>e.kind==='building').id;
  const main=document.project.world.entities.find(e=>e.kind==='junction'&&e.geometry.position.x===0&&e.geometry.position.y===0),a=document.project.world.allocation.namespaces[0];
  document.project.world.entities.push({id:'e:'+a.namespace+':'+(++a.highWater),kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:targets.spine,endId:main.id,width:4,class:'ordinary',rights:'public'}});
  const art=g.document.project.world.entities.find(e=>e.id===g.targets.artwork),target=document.project.world.entities.find(e=>e.id===targets.artwork);
  target.payload.imageResourceId=map.get(art.payload.imageResourceId);if(art.payload.imagePlacement)target.payload.imagePlacement=structuredClone(art.payload.imagePlacement);
  document.formatVersion=2;document.requiredDomains=[...g.document.requiredDomains];
  document.workspace={schemaVersion:2,view:{camera:{x:30+offset.x,y:0,zoom:3},fitOnLoad:false}};
 }
 const before=admitRoyalAssets(rp10Bytes(document));
 const counts={buildings:document.project.world.entities.filter(e=>e.kind==='building').length,entities:document.project.world.entities.length,relations:document.project.world.relations.length};
 assert.equal(counts.buildings,scene==='village'?13:2048);
 return {document,targets,offset,counts,admission:before.work,inputSha256:rp10Hash(document)};
}
export function rp10PressurePack(pixels=3407872){
 const pack=rp10Pack();pack.recipes=[];pack.resources=[];let remaining=pixels,i=0;
 while(remaining>0){const width=Math.min(1024,remaining),height=Math.min(1024,Math.floor(remaining/width)),size=width*height,key='p'+i++;
  pack.resources.push({key,imagery:rp10Raster(width,height,i)});pack.recipes.push({key,name:key,slot:'ground.fill',material:{kind:'image',resourceKey:key,size:{x:8,y:8},offset:{x:0,y:0},rotationDegrees:0,anchor:'world'},opacity:1,edge:null});remaining-=size;
 }
 return pack;
}
export function rp10PressureDocument({pixels=3407872,records=0}={}){
 const {document}=rp10Fixture();const pack=rp10PressurePack(pixels);
 for(let i=pack.recipes.length;i<records;i++)pack.recipes.push({key:'solid'+i,name:'Solid '+i,slot:'ground.fill',material:{kind:'solid',color:'#337744ff'},opacity:1,edge:null});
 document.palette={format:'mappo-palette-state',formatVersion:1,requiredDomains:nwPaletteStateDomains([{key:'pressure',pack}],[]),libraries:[{key:'pressure',pack}],city:[{slot:'ground.fill',libraryKey:'pressure',recipeKey:pack.recipes[0].key}],regions:[],objects:[],paintLayers:[]};
 document.requiredDomains.push('mappo.palette-city/1');return document;
}
export function rp10AdmissionPreflight(){
 const rows=[];for(const scene of RP10_SCENES){const f=rp10Fixture(scene);rows.push({scene,inputSha256:f.inputSha256,counts:f.counts,work:f.admission,bytes:rp10Bytes(f.document).length});}
 for(const [profile,options]of [['P1',{pixels:3407872}],['P2',{pixels:3650000}],['P3',{pixels:1,records:8400}]]){
  const document=rp10PressureDocument(options),bytes=rp10Bytes(document),meterStart=performance.now();
  try{const result=admitRoyalAssets(bytes);const h=nwCreateEditorHost();h.open(bytes);rows.push({profile,status:'admitted',inputSha256:rp10Hash(bytes),bytes:bytes.length,work:result.work,openMs:performance.now()-meterStart});}
  catch(e){rows.push({profile,status:'refused',inputSha256:rp10Hash(bytes),bytes:bytes.length,diagnostic:e.diagnostic??null,message:e.message});}
 }
 return rows;
}

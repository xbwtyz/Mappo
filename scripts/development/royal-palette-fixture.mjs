import {createHash} from 'node:crypto';
import {functionalAssetsFixture,royalAssetsFixture} from './royal-assets-fixture.mjs';
export async function paletteBrowserInput(){
 const document=await functionalAssetsFixture(),pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1'],lineage:'1'.repeat(32),revision:1,name:'Palette foundation fixture',metadata:{author:'MappoStudio tests',description:'Original synthetic red pixel',license:'Test fixture'},recipes:[{key:'ground',name:'Ground',slot:'ground.fill',material:{kind:'image',resourceKey:'red',size:{x:2,y:2},offset:{x:0,y:0},rotationDegrees:0,anchor:'world'},opacity:1,edge:null},{key:'road',name:'Road',slot:'road.surface',material:{kind:'solid',color:'#888888ff'},opacity:1,edge:null}],resources:[{key:'red',imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']}}]},state={format:'mappo-palette-state',formatVersion:1,requiredDomains:pack.requiredDomains,libraries:[{key:'example',pack}],city:[{slot:'ground.fill',libraryKey:'example',recipeKey:'ground'},{slot:'road.surface',libraryKey:'example',recipeKey:'road'}],regions:[],objects:[],paintLayers:[]};
 document.savedAt=document.createdAt;return {document,pack,state};
}
export async function paletteBrowserIdentity(){return {inputSha256:createHash('sha256').update(JSON.stringify(await paletteBrowserInput())).digest('hex')};}

export function paletteTapestryInput(){
 const document=royalAssetsFixture(),world=document.project.world;
 world.entities=[];
 const ns=world.allocation.namespaces[0];ns.highWater=0;
 const add=(kind,geometry,payload)=>{
  const entity={id:'e:'+ns.namespace+':'+(++ns.highWater),kind,origin:'authored',geometry,payload};
  world.entities.push(entity);
  return entity.id;
 };
 const area=(x0,y0,x1,y1)=>({kind:'area',z:0,polygons:[{outer:[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}],holes:[]}]});
 const west=add('region',area(-30,-15,8,26),{role:'conceptual'});
 const east=add('region',area(-8,-15,30,26),{role:'conceptual'});
 const startId=add('junction',{kind:'point',position:{x:-46,y:0,z:0}},{});
 const endId=add('junction',{kind:'point',position:{x:46,y:0,z:0}},{});
 const road=add('road',{kind:'path',interior:[]},{startId,endId,width:4,class:'ordinary',rights:'public'});
 const lake=add('waterBody',area(-40,12,40,22),{waterKind:'lake',name:'District lake'});
 document.formatVersion=2;document.requiredDomains=['mappo.waters/1'];
 document.workspace={schemaVersion:2,view:{camera:{x:0,y:6,zoom:8},fitOnLoad:false}};
 return {document,west,east,road,lake};
}
export function paletteTapestryIdentity(){
 return {inputSha256:createHash('sha256').update(JSON.stringify(paletteTapestryInput())).digest('hex')};
}

export function dressedHighwaysInput(){
 const {document}=paletteTapestryInput(),world=document.project.world,allocation=world.allocation.namespaces[0];
 const add=(kind,geometry,payload)=>{
  const entity={id:'e:'+allocation.namespace+':'+(++allocation.highWater),kind,origin:'authored',geometry,payload};
  world.entities.push(entity);return entity.id;
 };
 const junction=(x,y)=>add('junction',{kind:'point',position:{x,y,z:0}},{});
 const road=(startId,endId,interior=[])=>add('road',{kind:'path',interior:interior.map(([x,y])=>({x,y,z:0}))},{startId,endId,width:4,class:'ordinary',rights:'public'});
 const bend=road(junction(-40,-30),junction(-10,-5),[[-10,-30]]);
 const center=junction(5,-50),west=road(junction(-30,-50),center),east=road(center,junction(40,-50)),north=road(center,junction(5,-35)),south=road(center,junction(5,-70));
 document.workspace.view.camera={x:0,y:-18,zoom:5};
 return {document,bend,center,west,east,north,south};
}
export function dressedHighwaysIdentity(){
 return {inputSha256:createHash('sha256').update(JSON.stringify(dressedHighwaysInput())).digest('hex')};
}

export function paintedWatersInput(){
 const {document}=paletteTapestryInput(),world=document.project.world,allocation=world.allocation.namespaces[0];
 world.entities=world.entities.filter(entity=>entity.kind!=='waterBody');
 const add=(kind,geometry,payload)=>{
  const entity={id:'e:'+allocation.namespace+':'+(++allocation.highWater),kind,origin:'authored',geometry,payload};
  world.entities.push(entity);return entity.id;
 };
 const rectangle=(a,b,c,d)=>[{x:a,y:b},{x:c,y:b},{x:c,y:d},{x:a,y:d}];
 const water=(kind,outer,holes=[])=>add('waterBody',{kind:'area',z:0,polygons:[{outer,holes}]},{waterKind:kind,name:kind});
 const lake=water('lake',rectangle(-40,10,12,35),[rectangle(-25,18,-17,26).reverse()]);
 const neighbor=water('lake',rectangle(0,12,32,33));
 const river=water('river',rectangle(-42,-28,-5,-17));
 const ocean=water('ocean',rectangle(12,-30,40,-10));
 document.workspace.view.camera={x:0,y:3,zoom:6};
 return {document,lake,neighbor,river,ocean};
}
export function paintedWatersIdentity(){
 return {inputSha256:createHash('sha256').update(JSON.stringify(paintedWatersInput())).digest('hex')};
}

// Public examples are authored independently of the runtime starter catalogue.
export async function creatorBrowserInput(){
 const {readFile}=await import('node:fs/promises');
 const collection=JSON.parse(await readFile(new URL('../../docs/reference/palette/1/creator/surface-examples.mappo-styles.json',import.meta.url),'utf8'));
 const scoped=paletteTapestryInput(),defaultsDocument=scoped.document;
 const oldRecipe=(key,slot,color)=>({key,name:key,slot,material:{kind:'solid',color},opacity:1,edge:null});
 const oldPack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1'],lineage:'d'.repeat(32),revision:1,name:'Existing custom styles',metadata:{author:'Fixture',description:'Retained city and scoped styles',license:'Test fixture'},recipes:[oldRecipe('ground','ground.fill','#b4aa88ff'),oldRecipe('road','road.surface','#999999ff'),oldRecipe('region','ground.fill','#883333ff'),oldRecipe('object','road.surface','#334488ff')],resources:[]};
 defaultsDocument.palette={format:'mappo-palette-state',formatVersion:1,requiredDomains:['mappo.palette/1'],libraries:[{key:'original',pack:oldPack}],city:[{slot:'ground.fill',libraryKey:'original',recipeKey:'ground'},{slot:'road.surface',libraryKey:'original',recipeKey:'road'}],regions:[{regionId:scoped.west,bindings:[{slot:'ground.fill',libraryKey:'original',recipeKey:'region'}]}],objects:[{targetId:scoped.road,bindings:[{slot:'road.surface',libraryKey:'original',recipeKey:'object'}]}],paintLayers:[]};
 defaultsDocument.palette.paintLayers=[{key:'keep-paint',name:'Retained paint',operations:[{key:'keep-op',mode:'paint',shape:{kind:'polygon',polygons:[{outer:[{x:-5,y:-5},{x:5,y:-5},{x:5,y:5},{x:-5,y:5}],holes:[]}]},binding:{slot:'ground.fill',libraryKey:'original',recipeKey:'ground'}}]}];
 defaultsDocument.palette.requiredDomains.push('mappo.palette-paint/1');
 defaultsDocument.requiredDomains.push('mappo.palette-city/1','mappo.palette-scopes/1','mappo.palette-paint/1');
 const defaultsPack={...structuredClone(collection.packs[0]),lineage:'e'.repeat(32),name:'Whole-pack fixture',recipes:[],resources:[]};
 for(const pack of collection.packs){const recipe=structuredClone(pack.recipes[0]),resource=structuredClone(pack.resources[0]);recipe.key=recipe.slot;recipe.material.resourceKey=recipe.slot;resource.key=recipe.slot;defaultsPack.recipes.push(recipe);defaultsPack.resources.push(resource);}
 defaultsPack.recipes.push(oldRecipe('alternative-road','road.surface','#225522ff'));
 return {document:(await paletteBrowserInput()).document,collection,defaultsDocument,defaultsPack};
}
export async function creatorBrowserIdentity(){return {inputSha256:createHash('sha256').update(JSON.stringify(await creatorBrowserInput())).digest('hex')};}

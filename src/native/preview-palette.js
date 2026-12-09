import {nwDrawPaletteMaterial} from './engine/preview-renderer.js';
import { NW_PALETTE_SLOTS } from './engine/world-palette.js';
import { NW_IMAGE_LIMITS } from './engine/world-structure.js';
import { nwImageFileInfo,nwImageryFromPixels } from './preview-imagery.js';
import { NwDiagnosticError } from './world-diagnostic.js';

const NW_PALETTE_BASE='#e6e5d8';
const NW_STYLE_DOMAIN='mappo.palette/1';
const NW_STYLE_IMAGE_DOMAINS=['mappo.imagery/1','mappo.shared-imagery/1'];
const nwDeskSlotLabel=slot=>slot.split('.').join(' ');
function nwDeskSameRecipe(style,source){
 const a=style.recipe,b=source.recipe,x=a.material,y=b.material;
 if(a.name!==b.name||a.opacity!==b.opacity||a.edge?.width!==b.edge?.width||a.edge?.side!==b.edge?.side||x.kind!==y.kind)return false;
 if(x.kind==='solid')return x.color===y.color;
 return style.image===source.library.pack.resources.find(row=>row.key===y.resourceKey)?.imagery&&
  x.size.x===y.size.x&&x.size.y===y.size.y&&x.offset.x===y.offset.x&&x.offset.y===y.offset.y&&
  x.anchor===y.anchor&&x.rotationDegrees===y.rotationDegrees;
}

export function nwMountPaletteDesk({doc,view,busy,identity,review,onError}){
 const make=(tag,text,id)=>{const element=doc.createElement(tag);if(text)element.textContent=text;if(id)element.id='nw-palette-'+id;return element;};
 const button=(text,id)=>{const node=make('button',text,id);node.type='button';return node;};
 const launch=button('Palette','open'),desk=make('dialog',null,'desk'),heading=make('h2','The Artist’s Desk','title');
 desk.setAttribute('aria-labelledby',heading.id);
 desk.style.cssText='width:min(440px,90vw);max-height:85vh;border:1px solid #7e9078;border-radius:8px;background:#faf9f3;color:#303b32';
 doc.getElementById('nw-undo').before(launch);
 doc.body.append(desk);
 const fields=make('fieldset'),message=make('p',null,'status'),swatch=make('canvas',null,'swatch');
 message.setAttribute('role','status');
 swatch.width=380;swatch.height=96;swatch.style.maxWidth='100%';swatch.setAttribute('aria-label','Material preview');swatch.setAttribute('role','img');
 function field(parent,label,id,type){
  const row=make('label',label),input=make(type==='select'?'select':'input',null,id);
  row.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;margin:5px 0';
  if(type!=='select')input.type=type;
  row.append(input);parent.append(row);
  return input;
 }
 function options(select,rows,value){
  select.replaceChildren(...rows.map(([key,label])=>{const option=make('option',label);option.value=key;return option;}));
  select.value=value;
 }
 function number(parent,label,id,min,max,step='any'){
  const input=field(parent,label,id,'number');input.min=min;input.max=max;input.step=step;input.required=true;return input;
 }
 const scope=make('p','City defaults'),surfaceHelp=make('p',null,'surface-help');
 const slot=field(fields,'Surface','slot','select'),collection=field(fields,'Style','collection','select');
 const name=field(fields,'Style name','name','text');name.maxLength=256;
 const material=field(fields,'Material','material','select'),color=field(fields,'Color','color','color');
 options(slot,NW_PALETTE_SLOTS.map(key=>[key,nwDeskSlotLabel(key)]),'ground.fill');
 options(material,[['solid','Solid color'],['image','Repeating texture']],'solid');
 const opacity=number(fields,'Opacity (%)','opacity',0,100);
 const texture=make('fieldset'),textureTitle=make('legend','Texture');texture.append(textureTitle);fields.append(texture);
 const file=field(texture,'Texture file','file','file');file.accept='image/png,image/jpeg,image/webp';
 const width=number(texture,'Tile width (m)','width',0.000001,100000),height=number(texture,'Tile height (m)','height',0.000001,100000);
 const rotation=number(texture,'Rotation (°)','rotation',-180,180);
 const edge=make('fieldset'),edgeTitle=make('legend','Border');edge.append(edgeTitle);fields.append(edge);
 const edgeWidth=number(edge,'Width (m)','edge-width',0.000001,100000),edgeSide=field(edge,'Side','edge-side','select');
 const save=button('Review city default','review'),reset=button('Review reset to built-in','reset'),cancel=button('Cancel','cancel');
 desk.append(heading,scope,fields,swatch,surfaceHelp,message,save,reset,cancel);

 let base=null,source=null,image=null,alpha='ff',serial=0;
 const ctx=swatch.getContext('2d');
 const activeSlot=()=>slot.value;
 const edgeSlot=()=>activeSlot().endsWith('.edge')||activeSlot()==='water.shore';
 const libraries=()=>base.document.palette?.libraries??[];
 const currentBinding=()=>base.document.palette?.city.find(row=>row.slot===activeSlot());
 function load(){
  serial++;
  const current=currentBinding();
  const entries=libraries().flatMap(library=>library.pack.recipes.filter(recipe=>recipe.slot===activeSlot()).map(recipe=>[library.key+'/'+recipe.key,recipe.name]));
  const key=current?current.libraryKey+'/'+current.recipeKey:'';
  options(collection,[['','New style'],...entries],key);
  loadRecipe();
 }
 function loadRecipe(){
  serial++;
  const [libraryKey,recipeKey]=collection.value.split('/');
  const library=libraries().find(row=>row.key===libraryKey);
  const recipe=library&&(library.overrides?.find(row=>row.key===recipeKey)??library.pack.recipes.find(row=>row.key===recipeKey));
  source=recipe?{library,recipe}:null;
  name.value=recipe?.name??'';
  material.value=recipe?.material.kind??'solid';
  color.value=recipe?.material.color?.slice(0,7)??NW_PALETTE_BASE;
  alpha=recipe?.material.color?.slice(7)??'ff';
  opacity.value=String((recipe?.opacity??1)*100);
  image=library?.pack.resources.find(row=>row.key===recipe?.material.resourceKey)?.imagery??null;
  file.value='';
  width.value=String(recipe?.material.size?.x??8);height.value=String(recipe?.material.size?.y??8);
  rotation.value=String(recipe?.material.rotationDegrees??0);
  edgeWidth.value=String(recipe?.edge?.width??1);
  const sides=activeSlot()==='water.shore'?['land','water','center']:['inside','outside','center'];
  options(edgeSide,sides.map(side=>[side,side]),recipe?.edge?.side??sides[0]);
  message.textContent='';
  draw();
 }
 function read(){
  const textured=material.value==='image';
  const recipe={
   key:source?.recipe.key??'material',name:name.value.trim(),slot:activeSlot(),opacity:opacity.valueAsNumber/100,
   material:textured?{kind:'image',resourceKey:source?.recipe.material.resourceKey??'texture',size:{x:width.valueAsNumber,y:height.valueAsNumber},offset:source?.recipe.material.offset??{x:0,y:0},rotationDegrees:rotation.valueAsNumber,anchor:source?.recipe.material.anchor??'world'}:{kind:'solid',color:color.value+alpha},
   edge:edgeSlot()?{width:edgeWidth.valueAsNumber,side:edgeSide.value}:null
  };
  return {recipe,image:textured?image:null};
 }
 function draw(){
  texture.hidden=material.value!=='image';edge.hidden=!edgeSlot();color.parentElement.hidden=!texture.hidden;
  color.parentElement.style.display=texture.hidden?'flex':'none';
  reset.disabled=!currentBinding();
  surfaceHelp.textContent=activeSlot()==='ground.fill'?'Review shows this material on the map.':'Preview this surface here. Applied defaults are saved for later map rendering.';
  const style=read();
  const fieldsValid=[opacity,...(texture.hidden?[]:[width,height,rotation]),...(edge.hidden?[]:[edgeWidth])].every(input=>input.checkValidity());
  save.disabled=!fieldsValid||!style.recipe.name||!texture.hidden&&!image;
  ctx.fillStyle=NW_PALETTE_BASE;ctx.fillRect(0,0,swatch.width,swatch.height);
  if(!fieldsValid||!texture.hidden&&!image)return;
  const border=style.recipe.edge;
  if(border){
   const boundary=swatch.height/2,thickness=Math.min(swatch.height/2,border.width*6);
   ctx.fillStyle='#c4ccb2';ctx.fillRect(0,boundary,swatch.width,boundary);
   const onFarSide=['outside','water'].includes(border.side);
   nwDrawPaletteMaterial(ctx,style,0,onFarSide?boundary:border.side==='center'?boundary-thickness/2:boundary-thickness,swatch.width,thickness,{x:0,y:0},6);
  }else nwDrawPaletteMaterial(ctx,style,0,0,swatch.width,swatch.height,{x:0,y:0},6);
 }
 function submit(resetDefault){
  if(!base||base!==view()||busy())throw new NwDiagnosticError('STALE_REVIEW','City or review changed while editing the palette');
  let nextLibraries=libraries(),city=(base.document.palette?.city??[]).filter(row=>row.slot!==activeSlot());
  if(!resetDefault){
   const style=read(),{recipe}=style;
   const prior=source?.recipe;
   if(prior&&source.library.pack.recipes.length===1&&!source.library.overrides?.length){
    const key=source.library.key,pack=source.library.pack;
    const requiredDomains=[NW_STYLE_DOMAIN,...(style.image?NW_STYLE_IMAGE_DOMAINS:[])];
    const replacement={...source.library,pack:{...pack,name:recipe.name,requiredDomains,recipes:[recipe],
     resources:style.image?[{key:recipe.material.resourceKey,imagery:style.image}]:[]}};
    nextLibraries=nextLibraries.map(library=>library.key===key?replacement:library);
    city=[...city,{slot:recipe.slot,libraryKey:key,recipeKey:recipe.key}];
   }else if(prior&&nwDeskSameRecipe(style,source)){
    city=[...city,{slot:recipe.slot,libraryKey:source.library.key,recipeKey:prior.key}];
   }else{
    const lineage=identity(),key='style-'+lineage;
    const domains=[NW_STYLE_DOMAIN,...(style.image?NW_STYLE_IMAGE_DOMAINS:[])];
    const pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:domains,lineage,revision:1,name:recipe.name,
     metadata:{author:'',description:'',license:''},recipes:[recipe],
     resources:style.image?[{key:recipe.material.resourceKey,imagery:style.image}]:[]};
    nextLibraries=[...nextLibraries,{key,pack}];
    city=[...city,{slot:recipe.slot,libraryKey:key,recipeKey:recipe.key}];
   }
  }
  city.sort((a,b)=>NW_PALETTE_SLOTS.indexOf(a.slot)-NW_PALETTE_SLOTS.indexOf(b.slot));
  const requiredDomains=[NW_STYLE_DOMAIN,...(nextLibraries.some(row=>row.pack.resources.length)?NW_STYLE_IMAGE_DOMAINS:[])];
  const next={format:'mappo-palette-state',formatVersion:1,requiredDomains,libraries:nextLibraries,city,regions:[],objects:[],paintLayers:[]};
  review(JSON.stringify(next),base,activeSlot());
  desk.close();
 }
 function guarded(run){try{run();}catch(error){message.textContent=error.message;onError(error);}}
 launch.addEventListener('click',()=>guarded(()=>{
  if(busy())throw new NwDiagnosticError('STALE_REVIEW','Apply or cancel the current edit first');
  base=view();if(!base)return;
  load();desk.showModal();
 }));
 slot.addEventListener('change',load);
 collection.addEventListener('change',loadRecipe);
 fields.addEventListener('input',draw);
 file.addEventListener('change',async()=>{
  const selected=file.files[0],request=++serial;
  if(!selected)return;
  image=null;draw();
  let bitmap;
  try{
   if(selected.size>NW_IMAGE_LIMITS.inputBytes)throw new Error('Texture files can be at most 2 MiB.');
   const bytes=new Uint8Array(await selected.arrayBuffer()),header=nwImageFileInfo(bytes);
   bitmap=await createImageBitmap(new Blob([bytes],{type:header.mime}));
   if(request!==serial||!desk.open||base!==view())return;
   if(bitmap.width*bitmap.height!==header.width*header.height||Math.max(bitmap.width,bitmap.height)>NW_IMAGE_LIMITS.dimension)throw new Error('Texture dimensions disagree with the header.');
   const decoded=doc.createElement('canvas');decoded.width=bitmap.width;decoded.height=bitmap.height;
   const context=decoded.getContext('2d');context.drawImage(bitmap,0,0);
   image=nwImageryFromPixels(bitmap.width,bitmap.height,context.getImageData(0,0,bitmap.width,bitmap.height).data);
   message.textContent=selected.name;draw();
  }catch(error){if(request===serial&&desk.open)message.textContent=error.message;}
  finally{bitmap?.close();}
 });
 save.addEventListener('click',()=>guarded(()=>submit(false)));
 reset.addEventListener('click',()=>guarded(()=>submit(true)));
 cancel.addEventListener('click',()=>desk.close());
 desk.addEventListener('close',()=>{serial++;base=null;source=null;image=null;file.value='';});
 return {get open(){return desk.open;}};
}

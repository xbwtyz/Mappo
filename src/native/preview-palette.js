import {nwDrawPaletteMaterial} from './engine/preview-renderer.js';
import { NW_PALETTE_SLOTS,nwPaletteFitsSlot,nwPaletteLibraryRecipes,nwPaletteResource,nwPaletteStateDomains } from './engine/world-palette.js';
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
 return style.image===nwPaletteResource(source.library,y.resourceKey)?.imagery&&
  x.size.x===y.size.x&&x.size.y===y.size.y&&x.offset.x===y.offset.x&&x.offset.y===y.offset.y&&
  x.anchor===y.anchor&&x.rotationDegrees===y.rotationDegrees;
}

export function nwMountPaletteDesk({doc,view,busy,identity,selection,resolveStyle,review,onError}){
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
 const scope=field(fields,'Scope','scope','select'),target=field(fields,'Region','region','select');
 const order=make('p',null,'order'),higher=button('Review higher priority','higher'),lower=button('Review lower priority','lower');
 const priority=make('div');priority.append(order,lower,higher);fields.append(priority);
 const surfaceHelp=make('p',null,'surface-help'),inheritance=make('p',null,'inheritance');
 inheritance.setAttribute('aria-live','polite');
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
 const anchor=field(texture,'Texture anchoring','anchor','select');
 const offsetX=number(texture,'Along / X offset (m)','offset-x',-100000,100000),offsetY=number(texture,'Across / Y offset (m)','offset-y',-100000,100000);
 const edge=make('fieldset'),edgeTitle=make('legend','Border');edge.append(edgeTitle);fields.append(edge);
 const edgeWidth=number(edge,'Width (m)','edge-width',0.000001,100000),edgeSide=field(edge,'Side','edge-side','select');
 const save=button('Review city default','review'),reset=button('Review reset to built-in','reset'),cancel=button('Cancel','cancel');
 const probe=make('details'),probeTitle=make('summary','Inspect inheritance at a map point');
 const probeX=number(probe,'World X (m)','probe-x',-100000,100000),probeY=number(probe,'World Y (m)','probe-y',-100000,100000),inspect=button('Inspect style','probe');
 probe.prepend(probeTitle);probe.append(inspect,inheritance);
 const sourceLabel=make('p',null,'source');
 desk.append(heading,fields,sourceLabel,swatch,surfaceHelp,probe,message,save,reset,cancel);

 let base=null,selected=null,source=null,image=null,alpha='ff',serial=0;
 const ctx=swatch.getContext('2d');
 const activeSlot=()=>slot.value;
 const edgeSlot=()=>activeSlot().endsWith('.edge')||activeSlot()==='water.shore';
 const libraries=()=>base.document.palette?.libraries??[];
 const regionLayers=()=>base.document.palette?.regions??[];
 const objectRows=()=>base.document.palette?.objects??[];
 const titleFor=entity=>entity.payload.name||entity.kind+' '+entity.id.split(':').at(-1);
 const targetId=()=>scope.value==='region'?target.value:selected?.id;
 const scopedRows=()=>scope.value==='region'?regionLayers():objectRows();
 const targetKey=()=>scope.value==='region'?'regionId':'targetId';
 const bindings=()=>scope.value==='city'?base.document.palette?.city??[]:scopedRows().find(row=>row[targetKey()]===targetId())?.bindings??[];
 const currentBinding=()=>bindings().find(row=>row.slot===activeSlot());
 function scopeLabel(){
  if(scope.value==='city')return 'City default';
  if(scope.value==='object')return titleFor(selected);
  return target.selectedOptions[0]?.textContent??'Region';
 }
 function loadScope(){
  const preferred=activeSlot();
  const slots=scope.value==='object'?NW_PALETTE_SLOTS.filter(key=>nwPaletteFitsSlot(selected,key)):NW_PALETTE_SLOTS;
  options(slot,slots.map(key=>[key,nwDeskSlotLabel(key)]),slots.includes(preferred)?preferred:slots[0]);
  target.parentElement.hidden=scope.value!=='region';
  target.parentElement.style.display=scope.value==='region'?'flex':'none';
  priority.hidden=scope.value!=='region';
  load();
 }
 function load(){
  serial++;
  const current=currentBinding();
  const entries=libraries().flatMap(library=>nwPaletteLibraryRecipes(library).filter(recipe=>recipe.slot===activeSlot()).map(recipe=>[library.key+'/'+recipe.key,recipe.name]));
  const key=current?current.libraryKey+'/'+current.recipeKey:'';
  options(collection,[['','New style'],...entries],key);
  loadRecipe();
 }
 function loadRecipe(){
  serial++;
  const [libraryKey,recipeKey]=collection.value.split('/');
  const library=libraries().find(row=>row.key===libraryKey);
  const recipe=library&&nwPaletteLibraryRecipes(library).find(row=>row.key===recipeKey);
  source=recipe?{library,recipe}:null;
  name.value=recipe?.name??'';
  material.value=recipe?.material.kind??'solid';
  color.value=recipe?.material.color?.slice(0,7)??NW_PALETTE_BASE;
  alpha=recipe?.material.color?.slice(7)??'ff';
  opacity.value=String((recipe?.opacity??1)*100);
  image=library?nwPaletteResource(library,recipe?.material.resourceKey)?.imagery??null:null;
  file.value='';
  width.value=String(recipe?.material.size?.x??8);height.value=String(recipe?.material.size?.y??8);
  rotation.value=String(recipe?.material.rotationDegrees??0);
  offsetX.value=String(recipe?.material.offset?.x??0);offsetY.value=String(recipe?.material.offset?.y??0);
  const anchors=activeSlot()==='ground.fill'||activeSlot().startsWith('water.')&&activeSlot()!=='water.shore'?['world']:activeSlot()==='junction.surface'?['world','object']:['world','surface'];
  options(anchor,anchors.map(value=>[value,value==='surface'?(activeSlot()==='water.shore'?'Follow shoreline':'Follow road / carrier'):value==='object'?'Junction origin':'World grid']),recipe?.material.anchor??'world');
  edgeWidth.value=String(recipe?.edge?.width??1);
  const sides=activeSlot()==='water.shore'?['land','water','center']:['inside','outside','center'];
  options(edgeSide,sides.map(side=>[side,side]),recipe?.edge?.side??sides[0]);
  message.textContent='';inheritance.textContent='';
  draw();
 }
 function read(){
  const textured=material.value==='image';
  const recipe={
   key:source?.recipe.key??'material',name:name.value.trim(),slot:activeSlot(),opacity:opacity.valueAsNumber/100,
   material:textured?{kind:'image',resourceKey:source?.recipe.material.resourceKey??'texture',size:{x:width.valueAsNumber,y:height.valueAsNumber},offset:{x:offsetX.valueAsNumber,y:offsetY.valueAsNumber},rotationDegrees:rotation.valueAsNumber,anchor:anchor.value}:{kind:'solid',color:color.value+alpha},
   edge:edgeSlot()?{width:edgeWidth.valueAsNumber,side:edgeSide.value}:null
  };
  return {recipe,image:textured?image:null};
 }
 function draw(){
  texture.hidden=material.value!=='image';edge.hidden=!edgeSlot();color.parentElement.hidden=!texture.hidden;
  color.parentElement.style.display=texture.hidden?'flex':'none';
  const current=currentBinding();
  reset.textContent=scope.value==='city'?'Review reset to built-in':'Review clear override';
  save.textContent=scope.value==='city'?'Review city default':'Review '+scope.value+' override';
  reset.disabled=!current;
  const layer=regionLayers().findIndex(row=>row.regionId===targetId());
  const labels=new Map([...target.options].map(option=>[option.value,option.textContent]));
  order.textContent=regionLayers().length?'Priority (low to high) · '+regionLayers().map(row=>labels.get(row.regionId)).join(' → '):'No regional overrides';
  lower.disabled=layer<=0;higher.disabled=layer<0||layer>=regionLayers().length-1;
  sourceLabel.textContent=current?'Explicit style for '+scopeLabel():scope.value==='city'?'Using the built-in style':'Inheriting by location and surface';
  surfaceHelp.textContent=activeSlot()==='water.shore'?'Width is in metres. Land and water choose the side of the physical shore.':'Review shows this material on the map.';
  const style=read();
  const fieldsValid=[opacity,...(texture.hidden?[]:[width,height,rotation,offsetX,offsetY]),...(edge.hidden?[]:[edgeWidth])].every(input=>input.checkValidity());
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
 function validateBase(){
  if(!base||base!==view()||busy())throw new NwDiagnosticError('STALE_REVIEW','City or review changed while editing the palette');
 }
 function publish(nextLibraries,city,regions,objects,description){
  const paintLayers=base.document.palette?.paintLayers??[];
  const requiredDomains=nwPaletteStateDomains(nextLibraries,paintLayers);
  const next={format:'mappo-palette-state',formatVersion:1,requiredDomains,libraries:nextLibraries,city,regions,objects,paintLayers};
  review(JSON.stringify(next),base,description);
  desk.close();
 }
 function submit(resetDefault){
  validateBase();
  let nextLibraries=libraries(),nextBindings=bindings().filter(row=>row.slot!==activeSlot());
  if(!resetDefault){
   const style=read(),{recipe}=style,prior=source?.recipe,current=currentBinding();
   const matches=b=>b.libraryKey===source.library.key&&b.recipeKey===prior.key;
   const allBindings=[...(base.document.palette?.city??[]),...regionLayers().flatMap(row=>row.bindings),...objectRows().flatMap(row=>row.bindings),...(base.document.palette?.paintLayers??[]).flatMap(layer=>layer.operations.map(operation=>operation.binding).filter(Boolean))];
   let key=source?.library.key;
   if(prior&&nwDeskSameRecipe(style,source)){
    // Reuse an unchanged style from the collection.
   }else if(prior&&current&&matches(current)&&allBindings.filter(matches).length===1&&!source.library.installed&&source.library.pack.recipes.length===1&&!source.library.overrides?.length&&!source.library.retained?.length){
    const requiredDomains=[NW_STYLE_DOMAIN,...(style.image?NW_STYLE_IMAGE_DOMAINS:[])];
    const replacement={...source.library,pack:{...source.library.pack,name:recipe.name,requiredDomains,recipes:[recipe],
     resources:style.image?[{key:recipe.material.resourceKey,imagery:style.image}]:[]}};
    nextLibraries=nextLibraries.map(library=>library.key===key?replacement:library);
   }else if(prior&&current&&matches(current)&&allBindings.filter(matches).length===1){
    const key=source.library.key,baseRecipe=source.library.pack.recipes.find(row=>row.key===prior.key);
    const resources=[...(source.library.resources??[])];
    let localRecipe=recipe;
    if(style.image&&style.image!==nwPaletteResource(source.library,recipe.material.resourceKey)?.imagery){
     let resourceKey='local-image-'+identity();
     resources.push({key:resourceKey,imagery:style.image});
     localRecipe={...recipe,material:{...recipe.material,resourceKey}};
    }
    const replacement={...source.library,...(resources.length?{resources}:{})};
    if(baseRecipe)replacement.overrides=[...(source.library.overrides??[]).filter(row=>row.key!==recipe.key),localRecipe];
    else replacement.retained=[...(source.library.retained??[]).filter(row=>row.key!==recipe.key),localRecipe];
    nextLibraries=nextLibraries.map(library=>library.key===key?replacement:library);
   }else{
    const lineage=identity();key='style-'+lineage;
    const requiredDomains=[NW_STYLE_DOMAIN,...(style.image?NW_STYLE_IMAGE_DOMAINS:[])];
    const pack={format:'mappo-style-pack',formatVersion:1,requiredDomains,lineage,revision:1,name:recipe.name,
     metadata:{author:'',description:'',license:''},recipes:[recipe],
     resources:style.image?[{key:recipe.material.resourceKey,imagery:style.image}]:[]};
    nextLibraries=[...nextLibraries,{key,pack}];
   }
   nextBindings=[...nextBindings,{slot:recipe.slot,libraryKey:key,recipeKey:recipe.key}];
  }
  nextBindings.sort((a,b)=>NW_PALETTE_SLOTS.indexOf(a.slot)-NW_PALETTE_SLOTS.indexOf(b.slot));
  let city=base.document.palette?.city??[],regions=regionLayers(),objects=objectRows();
  if(scope.value==='city')city=nextBindings;
  else{
   const key=targetKey(),id=targetId(),rows=[...scopedRows()],index=rows.findIndex(row=>row[key]===id);
   if(index>=0)rows.splice(index,1,...(nextBindings.length?[{[key]:id,bindings:nextBindings}]:[]));
   else if(nextBindings.length)rows.push({[key]:id,bindings:nextBindings});
   if(scope.value==='region')regions=rows;else objects=rows;
  }
  publish(nextLibraries,city,regions,objects,scopeLabel()+' · '+nwDeskSlotLabel(activeSlot()));
 }
 function reorder(step){
  validateBase();
  const rows=[...regionLayers()],index=rows.findIndex(row=>row.regionId===targetId()),to=index+step;
  if(index<0||to<0||to>=rows.length)return;
  [rows[index],rows[to]]=[rows[to],rows[index]];
  publish(libraries(),base.document.palette.city,rows,objectRows(),'Regional priority · '+scopeLabel());
 }
 function guarded(run){try{run();}catch(error){message.textContent=error.message;onError(error);}}
 launch.addEventListener('click',()=>guarded(()=>{
  if(busy())throw new NwDiagnosticError('STALE_REVIEW','Apply or cancel the current edit first');
  base=view();if(!base)return;
  const entities=base.document.project.world.entities,regions=entities.filter(entity=>entity.kind==='region');
  selected=entities.find(entity=>entity.id===selection());
  const canStyle=selected&&NW_PALETTE_SLOTS.some(key=>nwPaletteFitsSlot(selected,key));
  options(scope,[['city','City defaults'],...(regions.length?[['region','Region']]:[]),...(canStyle?[['object','Selected '+titleFor(selected)]]:[])],
   canStyle?'object':selected?.kind==='region'?'region':'city');
  options(target,regions.map(entity=>[entity.id,titleFor(entity)]),selected?.kind==='region'?selected.id:regions[0]?.id);
  const point=selected?.geometry.position??base.plan.areas.find(area=>area.id===selected?.id)?.polygons[0]?.outer[0]??base.plan.roads.find(road=>road.id===selected?.id)?.points[0];
  probeX.value=String(point?.x??0);probeY.value=String(point?.y??0);probe.open=false;
  loadScope();desk.showModal();
 }));
 scope.addEventListener('change',loadScope);
 target.addEventListener('change',load);
 slot.addEventListener('change',load);
 higher.addEventListener('click',()=>guarded(()=>reorder(1)));
 lower.addEventListener('click',()=>guarded(()=>reorder(-1)));
 inspect.addEventListener('click',()=>guarded(()=>{
  validateBase();
  if(!probeX.checkValidity()||!probeY.checkValidity())throw new NwDiagnosticError('INVALID_INPUT','Enter valid world coordinates');
  const palette=base.document.palette;
  const result=palette?resolveStyle({text:JSON.stringify(palette),slot:activeSlot(),point:{x:probeX.valueAsNumber,y:probeY.valueAsNumber},targetId:scope.value==='object'?selected.id:null}):null;
  const resolved=result?.source;
  const via=resolved?.scope==='region'?[...target.options].find(option=>option.value===resolved.regionId)?.textContent:resolved?.scope==='object'?titleFor(selected):resolved?.scope==='city'?'City default':'Built-in style';
  inheritance.textContent=result?.recipe?via+' · '+result.recipe.name:via;
 }));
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

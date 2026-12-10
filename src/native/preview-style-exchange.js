import {NW_CREATOR_GUIDE,NW_CREATOR_SURFACES,nwCreatorStarterPack,nwCreatorHandbookText,nwCreatorTileGuide,nwCreatorDiagnostic} from './preview-creator-handbook.js';
import {nwPaletteParseText,nwEncodePalettePack,nwEncodeStyleCollection,NW_ARCHIVE_LIMITS} from './engine/world-archive.js';
import {NW_PALETTE_SLOTS,nwValidatePalettePack,nwValidateStyleCollection,nwPaletteInstall,nwPaletteUpdate,nwPaletteRemoveLibrary,nwPaletteReferenceCount,nwPaletteExportLibrary,nwPaletteLibraryRecipes,nwPaletteResource} from './engine/world-palette.js';
import {nwDrawPaletteMaterial} from './engine/preview-renderer.js';
import {NwDiagnosticError} from './world-diagnostic.js';

// Construct bindings only; the existing host validates/reviews the full candidate.
export function nwPackCityDefaults(palette,libraryKey,choices){
 const fail=message=>{throw new NwDiagnosticError('INVALID_INPUT',message);};
 const library=palette?.libraries?.find(row=>row.key===libraryKey);
 if(!library||!Array.isArray(choices))fail('Choose an installed style collection');
 const recipes=nwPaletteLibraryRecipes(library),slots=new Map();
 for(const recipe of recipes){const rows=slots.get(recipe.slot)??[];rows.push(recipe);slots.set(recipe.slot,rows);}
 if(choices.length!==slots.size)fail('Choose a recipe or keep the current default for each listed surface');
 const selected=new Map();
 for(const choice of choices){
  if(!choice||Object.keys(choice).length!==2||!Object.hasOwn(choice,'slot')||!Object.hasOwn(choice,'recipeKey')||!slots.has(choice.slot)||selected.has(choice.slot))fail('Invalid or duplicate pack surface choice');
  if(choice.recipeKey!==null&&!slots.get(choice.slot).some(recipe=>recipe.key===choice.recipeKey))fail('Choose a matching recipe for '+choice.slot);
  selected.set(choice.slot,choice.recipeKey);
 }
 const city=new Map(palette.city.map(binding=>[binding.slot,binding])),assignments=[];
 for(const slot of NW_PALETTE_SLOTS){
  const recipeKey=selected.get(slot);if(recipeKey===undefined||recipeKey===null)continue;
  const before=city.get(slot)??null,after={slot,libraryKey,recipeKey};
  if(before?.libraryKey===libraryKey&&before.recipeKey===recipeKey)continue;
  city.set(slot,after);assignments.push({slot,before,after});
 }
 return {state:assignments.length?{...palette,city:NW_PALETTE_SLOTS.filter(slot=>city.has(slot)).map(slot=>city.get(slot))}:palette,assignments};
}

export function nwMountStyleExchange({doc,view,busy,identity,review,onError}){
 const make=(tag,text,id)=>{
  const node=doc.createElement(tag);if(text)node.textContent=text;if(id)node.id='nw-style-'+id;return node;
 };
 const dialog=make('dialog',null,'exchange'),title=make('h2','Style Packs','title');
 dialog.setAttribute('aria-labelledby',title.id);
 dialog.style.cssText='width:min(780px,90vw);max-height:85vh;border:1px solid #7e9078;border-radius:8px;background:#faf9f3;color:#303b32';
 doc.body.append(dialog);dialog.append(title);
 function field(label,id,type='select'){
  const row=make('label',label),node=make(type==='select'?'select':'input',null,id);
  row.style.cssText='display:block;margin:8px 0';
  if(type!=='select')node.type=type;
  row.append(node);dialog.append(row);return node;
 }
 function button(label,id,action){
  const node=make('button',label,id);node.type='button';
  node.addEventListener('click',()=>guarded(action));dialog.append(node);return node;
 }
 function options(select,rows,value){
  select.replaceChildren(...rows.map(([key,name])=>{const option=make('option',name);option.value=key;return option;}));
  if(rows.some(([key])=>key===value))select.value=value;
 }
 const installed=field('Installed collection','installed'),recipe=field('Recipe for selected export or reset','recipe');
 const revision=field('Export revision for selected collection','revision','number');revision.min='1';revision.step='1';
 const exportInfo=make('details',null,'export-info');exportInfo.append(make('summary','Selected export name and authorship'));
 const exportName=field('Pack name','export-name','text'),author=field('Author','author','text'),description=field('Description','description','text'),license=field('License','license','text'),newFamily=field('Export as a new pack family','new-family','checkbox');
 exportName.maxLength=256;for(const node of [author,description,license])node.maxLength=1024;
 for(const node of [exportName,author,description,license,newFamily])exportInfo.append(node.parentElement);
 dialog.append(exportInfo);
 const exportPack=button('Export collection','export',()=>downloadPack(false));
 const exportRecipe=button('Export selected recipe','export-recipe',()=>downloadPack(true));
 const exportAll=button('Export all collections','export-all',()=>{
  validateBase();
  const collection={format:'mappo-style-collection',formatVersion:1,requiredDomains:['mappo.style-collection/1'],packs:libraries().map(library=>nwPaletteExportLibrary(library))};
  download(nwEncodeStyleCollection(collection),'MappoStudio-Styles.mappo-styles.json');
 });
 const remove=button('Review collection removal','remove',()=>{
  validateBase();
  const state=nwPaletteRemoveLibrary(base.document.palette,installed.value,base.document.project);
  submit(state,'Remove style collection');
 });
 const reset=button('Review reset local customization','reset',()=>{
  validateBase();
  const library=current(),overrides=(library.overrides??[]).filter(row=>row.key!==recipe.value);
  const replacement={...library,overrides};
  submit({...base.document.palette,libraries:libraries().map(row=>row.key===library.key?replacement:row)},'Reset local style to installed revision');
 });
 const usage=make('p',null,'usage');dialog.append(usage);
 const applyPack=button('Apply pack to city defaults','apply-pack',showPackDefaults);
 const packChanges=make('section',null,'pack-defaults');packChanges.hidden=true;dialog.append(packChanges);

 const mode=field('Import action','mode');
 options(mode,[['separate','Import as separate collections'],['update','Update selected installed collection']],'separate');
 const file=field('Style pack or collection file','file','file');file.accept='.json,application/json';
 const incomingInfo=make('p',null,'incoming'),changes=make('div',null,'changes'),message=make('p',null,'status');
 message.setAttribute('role','status');dialog.append(incomingInfo,changes,message);
 const preview=button('Preview import or update','preview',previewChanges);
 const commit=button('Review import or update','review',()=>{
  validateBase();
  if(!pending)throw new NwDiagnosticError('INVALID_INPUT','Choose and preview a style file first');
  if(mode.value==='update'){
   const result=buildUpdate();submit(result.state,'Update style collection · '+result.rows.filter(row=>row.change!=='unchanged').length+' changed entries');
  }else submit(nwPaletteInstall(base.document.palette,pending,keys,base.document.project),'Install '+pending.length+' separate style collection(s)');
 });
 button('Cancel','cancel',()=>dialog.close());

 let base=null,pending=null,keys=[],serial=0,choices=[];
 const libraries=()=>base?.document.palette?.libraries??[];
 const current=()=>libraries().find(row=>row.key===installed.value);
 function guarded(action){try{action();}catch(error){message.textContent=nwCreatorDiagnostic(error);onError(error);}}
 function validateBase(){
  if(!dialog.open||base!==view()||busy())throw new NwDiagnosticError('STALE_REVIEW','City or review changed. Reopen Style Packs.');
 }
 function submit(state,description){
  review(state===null?null:JSON.stringify(state),base,description);dialog.close();
 }
 function download(text,name,type='application/json'){
  const url=URL.createObjectURL(new Blob([text],{type})),anchor=make('a');
  anchor.href=url;anchor.download=name;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function downloadPack(selected){
  validateBase();
  if(!revision.checkValidity()||!Number.isSafeInteger(revision.valueAsNumber))throw new NwDiagnosticError('INVALID_INPUT','Enter a positive integer export revision');
  const pack=nwPaletteExportLibrary(current(),selected?recipe.value:null);
  download(nwEncodePalettePack({...pack,name:exportName.value,metadata:{author:author.value,description:description.value,license:license.value},lineage:newFamily.checked?identity():pack.lineage,revision:revision.valueAsNumber}),'MappoStudio-Style.mappo-style.json');
 }
 function refreshCollection(){
  const library=current(),recipes=library?nwPaletteLibraryRecipes(library):[];
  options(recipe,recipes.map(row=>[row.key,row.name]));
  revision.value=String(library?.pack.revision??1);
  exportName.value=library?.pack.name??'';author.value=library?.pack.metadata.author??'';description.value=library?.pack.metadata.description??'';license.value=library?.pack.metadata.license??'';newFamily.checked=false;
  for(const node of [exportPack,exportRecipe,remove,reset,recipe,revision,exportName,author,description,license,newFamily])node.disabled=!library;
  exportAll.disabled=!libraries().length;
  const references=library?nwPaletteReferenceCount(base.document.palette,library.key):0;
  usage.textContent=library?library.pack.name+' · installed revision '+library.pack.revision+' · '+references+' bindings · '+(library.resources?.length??0)+' retained local images':'No installed style collections';
  remove.disabled=!library||references>0;
  reset.disabled=!library?.overrides?.some(row=>row.key===recipe.value);
  choices=[];changes.replaceChildren();commit.disabled=true;packChanges.replaceChildren();packChanges.hidden=true;applyPack.disabled=!library;
 }
 function showPackDefaults(){
  validateBase();
  const library=current();if(!library)throw new NwDiagnosticError('INVALID_INPUT','Choose an installed style collection');
  packChanges.replaceChildren();packChanges.hidden=false;
  packChanges.append(make('h3','City defaults from '+library.pack.name),make('p','Listed surfaces replace city defaults only. Missing surfaces, regional and object overrides, and ground paint retain their existing settings. Choose explicitly when a pack offers multiple recipes.'));
  const selections=[];
  for(const slot of NW_PALETTE_SLOTS){
   const candidates=nwPaletteLibraryRecipes(library).filter(recipe=>recipe.slot===slot);if(!candidates.length)continue;
   const before=base.document.palette.city.find(binding=>binding.slot===slot),owner=libraries().find(row=>row.key===before?.libraryKey),prior=owner?nwPaletteLibraryRecipes(owner).find(recipe=>recipe.key===before.recipeKey):null;
   const row=make('label',slot+' · current: '+(prior?.name??'Built-in')+' → '),select=make('select');select.dataset.packDefaultSlot=slot;
   const rows=[...(candidates.length>1?[['','Choose a recipe']]:[]),['__keep__','Keep current default'],...candidates.map(recipe=>[recipe.key,recipe.name])];
   options(select,rows,candidates.length===1?candidates[0].key:before?.libraryKey===library.key?before.recipeKey:'');
   row.style.cssText='display:block;margin:8px 0';row.append(select);packChanges.append(row);selections.push({slot,select});
  }
  const summary=make('p',null,'pack-defaults-summary'),reviewPack=make('button','Review city defaults','review-pack-defaults');reviewPack.type='button';packChanges.append(summary,reviewPack);
  const proposal=()=>nwPackCityDefaults(base.document.palette,library.key,selections.map(({slot,select})=>({slot,recipeKey:select.value==='__keep__'?null:select.value})));
  function refresh(){
   try{const result=proposal();reviewPack.disabled=!result.assignments.length;summary.textContent=result.assignments.length+' city default(s) will change in one undoable action.';}
   catch(error){reviewPack.disabled=true;summary.textContent=error.message;}
  }
  for(const {select} of selections)select.addEventListener('change',refresh);
  reviewPack.addEventListener('click',()=>guarded(()=>{
   validateBase();const result=proposal();if(!result.assignments.length)throw new NwDiagnosticError('INVALID_INPUT','These city defaults are already applied');
   submit(result.state,'Apply pack to '+result.assignments.length+' city defaults · '+result.assignments.map(row=>row.slot).join(', '));
  }));
  refresh();
 }
 function buildUpdate(){
  if(pending?.length!==1)throw new NwDiagnosticError('INVALID_INPUT','An update requires exactly one incoming pack');
  if(!current())throw new NwDiagnosticError('INVALID_INPUT','Choose an installed collection to update');
  return nwPaletteUpdate(base.document.palette,installed.value,pending[0],choices,base.document.project);
 }
 function recipeSummary(row){
  if(!row)return 'Removed';
  const material=row.material.kind==='solid'?row.material.color:row.material.size.x+' × '+row.material.size.y+' m image';
  return row.name+' · '+material+' · '+Math.round(row.opacity*100)+'% opacity';
 }
 function swatch(library,row){
  const canvas=make('canvas');canvas.width=120;canvas.height=48;canvas.style.cssText='width:120px;max-width:100%;background:#e6e5d8';
  if(row){
   const ctx=canvas.getContext('2d');
   nwDrawPaletteMaterial(ctx,{recipe:row,image:nwPaletteResource(library,row.material.resourceKey)?.imagery},0,0,120,48,{x:0,y:0},8);
  }
  return canvas;
 }
 function previewChanges(){
  commit.disabled=true;
  validateBase();
  if(!pending)throw new NwDiagnosticError('INVALID_INPUT','Choose a style file first');
  const proposed=mode.value==='update'?buildUpdate():null;
  changes.replaceChildren();
  if(mode.value==='separate'){
   const next=nwPaletteInstall(base.document.palette,pending,keys,base.document.project);
   changes.append(make('p','Install '+pending.length+' collection(s), adding '+(next.libraries.length-libraries().length)+' local identities. Existing bindings keep their styles.'));
  }else{
   const result=proposed,library=current();
   for(const row of result.rows){
    const panel=make('section');panel.style.cssText='border-top:1px solid #b7c4b5;padding:10px 0';
    panel.append(make('strong',row.key+' · '+row.change+' · '+row.references+' binding(s)'+(row.conflict?' · local conflict':'')));
    const versions=make('div');versions.style.cssText='display:flex;gap:12px;flex-wrap:wrap';
    for(const [label,value,owner] of [['Previous base',row.base,{pack:library.pack}],['Local',row.local,library],['Incoming',row.incoming,{pack:pending[0]}]]){
     const section=make('div');section.style.cssText='flex:1;min-width:160px';
     section.append(make('p',label),swatch(owner,value),make('p',recipeSummary(value)));versions.append(section);
    }
    panel.append(versions);
    if(row.local&&(row.customized||!row.incoming&&row.references)){
     const label=make('label','Update choice '),select=make('select');
     select.dataset.updateKey=row.key;
     options(select,[['keep','Keep local customization'],['incoming','Accept incoming version']],choices.find(choice=>choice.key===row.key)?.decision??'keep');
     select.addEventListener('change',()=>{
      choices=[...choices.filter(choice=>choice.key!==row.key),{key:row.key,decision:select.value}];
      guarded(previewChanges);
     });
     label.append(select);panel.append(label);
    }
    if(row.keptLocal)panel.append(make('p',row.incoming?'Local customization will be retained.':'Referenced or customized recipe will remain as a local entry.'));
    changes.append(panel);
   }
  }
  commit.disabled=false;
  message.textContent='Preview ready. Review opens the normal Apply / Cancel step.';
 }
 const launch=make('button','Style Packs','open');launch.type='button';
 doc.getElementById('nw-palette-open').after(launch);
 launch.addEventListener('click',()=>guarded(()=>{
  if(busy())throw new NwDiagnosticError('STALE_REVIEW','Apply or cancel the current edit first');
  base=view();if(!base)return;
  serial++;pending=null;keys=[];file.value='';mode.value='separate';incomingInfo.textContent='';message.textContent='';
  options(installed,libraries().map(library=>[library.key,library.pack.name+' · revision '+library.pack.revision]));
  refreshCollection();preview.disabled=true;dialog.showModal();
 }));
 installed.addEventListener('change',refreshCollection);
 recipe.addEventListener('change',()=>{reset.disabled=!current()?.overrides?.some(row=>row.key===recipe.value);});
 mode.addEventListener('change',()=>{choices=[];changes.replaceChildren();commit.disabled=true;packChanges.replaceChildren();packChanges.hidden=true;});
 file.addEventListener('change',async()=>{
  const selected=file.files[0],request=++serial;
  pending=null;keys=[];commit.disabled=true;preview.disabled=true;changes.replaceChildren();
  if(!selected)return;
  try{
   validateBase();
   if(selected.size>NW_ARCHIVE_LIMITS.bytes)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Style file exceeds the 20 MiB archive allowance');
   const bytes=new Uint8Array(await selected.arrayBuffer()),text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
   if(request!==serial||base!==view()||!dialog.open)return;
   const value=nwPaletteParseText(text);
   const packs=value.format==='mappo-style-pack'?[nwValidatePalettePack(value).pack]:nwValidateStyleCollection(value).packs;
   validateBase();
   pending=packs;keys=packs.map(()=> 'pack-'+identity());choices=[];
   incomingInfo.textContent=packs.map(pack=>pack.name+' · revision '+pack.revision+' · '+pack.recipes.length+' recipes').join(' / ');
   preview.disabled=false;message.textContent='Valid style file: '+packs.reduce((n,pack)=>n+pack.recipes.length,0)+' recipes, '+packs.reduce((n,pack)=>n+pack.resources.length,0)+' images. Preview checks this city’s remaining capacity before Review / Apply.';
  }catch(error){
   if(request===serial&&dialog.open){message.textContent=nwCreatorDiagnostic(error);onError(error);}
  }
 });
 const handbook=make('details',null,'handbook'),summary=make('summary','The Creator’s Handbook');
 handbook.append(summary);
 for(const [title,body] of NW_CREATOR_GUIDE){const section=make('section');section.append(make('h3',title),make('p',body));handbook.append(section);}
 const table=make('table',null,'surfaces'),caption=make('caption','Starter settings — all sixteen surfaces');table.append(caption);
 const head=make('tr');for(const text of ['Surface','Repeat (m)','Anchor','Edge side']){const th=make('th',text);th.scope='col';head.append(th);}table.append(head);
 for(const [slot,,x,y,anchor,side] of NW_CREATOR_SURFACES){const row=make('tr');for(const value of [slot,x+' × '+y,anchor,side??'none'])row.append(make('td',value));table.append(row);}
 handbook.append(table);
 function handbookButton(label,id,action){const node=button(label,id,action);handbook.append(node);}
 handbookButton('Download starter styles','starter',()=>download(nwEncodePalettePack(nwCreatorStarterPack()),'MappoStudio-Creator-Starters.mappo-style.json'));
 handbookButton('Download handbook','download-handbook',()=>download(nwCreatorHandbookText(),'MappoStudio-Creator-Handbook.md','text/markdown'));
 handbookButton('Download labeled guide','download-guide',()=>download(nwCreatorTileGuide(),'MappoStudio-Surface-Guide.svg','image/svg+xml'));
 function template(strip){
  const canvas=make('canvas');canvas.width=512;canvas.height=strip?64:512;
  const ctx=canvas.getContext('2d');
  for(let y=0;y<canvas.height;y+=32)for(let x=0;x<512;x+=32){ctx.fillStyle=(x/32+y/32)%2?'#cccccc':'#999999';ctx.fillRect(x,y,32,32);}
  const link=make('a');link.download=strip?'MappoStudio-Edge-Template.png':'MappoStudio-Surface-Template.png';link.href=canvas.toDataURL('image/png');link.click();
 }
 handbookButton('Download surface template','surface-template',()=>template(false));
 handbookButton('Download edge template','edge-template',()=>template(true));
 dialog.append(handbook);
 dialog.addEventListener('close',()=>{serial++;pending=null;keys=[];choices=[];base=null;});
 return {get open(){return dialog.open;}};
}

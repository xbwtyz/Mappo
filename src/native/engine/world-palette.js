// RP-01 detached contracts. No accepted-world publisher or rendering authority.
import {NW_LIMITS,NW_IMAGE_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter,nwValidateImagery} from './world-structure.js';
import {nwValidateRelationships,nwWithResearchRelationshipGrid} from './world-relationships.js';
import {nwValidateAreaShape,nwGeometryPointLocation,nwCreateGeometryIndexContext,nwOpenGeometryReview,nwResetGeometryIndexContext} from './world-geometry.js';
import {NwDiagnosticError} from './world-diagnostic.js';
export const NW_PALETTE_SLOTS=Object.freeze(['ground.fill','road.surface','road.edge','path.surface','path.edge','junction.surface','water.river.fill','water.lake.fill','water.ocean.fill','water.shore','bridge.wood.deck','bridge.wood.edge','bridge.stone.deck','bridge.stone.edge','bridge.iron.deck','bridge.iron.edge']);
export const NW_PALETTE_CONTRACT=Object.freeze({version:1,packFormat:'mappo-style-pack',stateFormat:'mappo-palette-state',formatVersion:1,slots:NW_PALETTE_SLOTS,units:'m',regionOrder:'lowest-to-highest; boundary included; last matching defined slot wins',precedence:Object.freeze(['object','region','city','builtin']),junction:'explicit junction binding; otherwise lexicographically smallest incident road ID with an explicit resolved road.surface; otherwise builtin',paint:'ordered per-layer paint/erase; erase subtracts only preceding paint in that layer',authority:'inspection only; no installation, city styling, edit permission or acceptance receipt',layers:Object.freeze(['ground','regional-ground','ground-paint','water-and-shores','roads-and-paths','bridges','building-artwork','editor-overlays'])});
function nwPaletteFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Palette foundation: '+message,{},'palette');}
function nwPaletteMeter(m){if(!nwIsNativeWorkMeter(m))nwPaletteFail('native work meter required');return m;}
function nwPaletteRecord(x,required,optional,m,label){
 m.spend(1+required.length+optional.length);
 if(!x||typeof x!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(x)))nwPaletteFail(label+' record');
 const keys=Reflect.ownKeys(x);if(keys.length<required.length||keys.length>required.length+optional.length)nwPaletteFail(label+' fields');
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(x,k);if(typeof k!=='string'||![...required,...optional].includes(k)||!d?.enumerable||!Object.hasOwn(d,'value'))nwPaletteFail(label+' closed data fields');}
 for(const k of required)if(!Object.hasOwn(x,k))nwPaletteFail(label+' missing '+k);return x;
}
function nwPaletteArray(x,max,m,label,min=0){
 m.spend();if(!Array.isArray(x)||Object.getPrototypeOf(x)!==Array.prototype||x.length<min||x.length>max)nwPaletteFail(label+' length');
 m.spend(1+x.length);if(Reflect.ownKeys(x).length!==x.length+1)nwPaletteFail(label+' extra fields');
 for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))nwPaletteFail(label+' sparse/accessor');}return x;
}
function nwPaletteText(x,max,label,empty=false){if(typeof x!=='string'||x.length>max||!empty&&!x.trim()||/[\uD800-\uDFFF]/u.test(x))nwPaletteFail(label);return x;}
function nwPaletteKey(x){nwPaletteText(x,128,'logical key');if(!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(x)||['__proto__','constructor','prototype'].includes(x))nwPaletteFail('unsafe logical key');return x;}
function nwPaletteNumber(x,min,max,label,positive=false){if(typeof x!=='number'||!Number.isFinite(x)||Object.is(x,-0)||x<min||x>max||positive&&x===0)nwPaletteFail(label);return x;}
function nwPaletteInteger(x,min,max,label){nwPaletteNumber(x,min,max,label);if(!Number.isSafeInteger(x))nwPaletteFail(label);return x;}
function nwPaletteChoice(x,values,label){if(!values.includes(x))nwPaletteFail(label);return x;}
function nwPalettePoint(p,m){nwPaletteRecord(p,['x','y'],[],m,'point');nwPaletteNumber(p.x,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'x');nwPaletteNumber(p.y,-NW_LIMITS.coordinate,NW_LIMITS.coordinate,'y');}
function nwPaletteSlot(x){return nwPaletteChoice(x,NW_PALETTE_SLOTS,'unsupported surface slot');}
function nwPaletteDomains(actual,expected,m){nwPaletteArray(actual,4,m,'requiredDomains');if(actual.length!==expected.length||actual.some((x,i)=>x!==expected[i]))nwPaletteFail('unsupported/mismatched required domains','UNSUPPORTED_CAPABILITY');}
function nwPaletteClone(x,m){if(x&&typeof x==='object'){m.spend();if(Array.isArray(x))return Object.freeze(x.map(v=>nwPaletteClone(v,m)));return Object.freeze(Object.fromEntries(Object.keys(x).map(k=>{m.spend();return [k,nwPaletteClone(x[k],m)];})));}return x;}
function nwPaletteEdgeSlot(s){return s.endsWith('.edge')||s==='water.shore';}
function nwPaletteValidateRecipe(r,resources,used,m){
  nwPaletteRecord(r,['key','name','slot','material','opacity','edge'],[],m,'recipe');nwPaletteKey(r.key);nwPaletteText(r.name,256,'recipe name');nwPaletteSlot(r.slot);nwPaletteNumber(r.opacity,0,1,'opacity');
  const kind=Object.getOwnPropertyDescriptor(r.material??{},'kind')?.value;
  if(kind==='solid'){nwPaletteRecord(r.material,['kind','color'],[],m,'solid material');if(typeof r.material.color!=='string'||!/^#[a-f0-9]{8}$/.test(r.material.color))nwPaletteFail('canonical #rrggbbaa colour required');}
  else if(kind==='image'){
   nwPaletteRecord(r.material,['kind','resourceKey','size','offset','rotationDegrees','anchor'],[],m,'image material');nwPaletteKey(r.material.resourceKey);if(!resources.has(r.material.resourceKey))nwPaletteFail('missing image resource');used.add(r.material.resourceKey);
   nwPaletteRecord(r.material.size,['x','y'],[],m,'tile size');for(const n of [r.material.size.x,r.material.size.y])nwPaletteNumber(n,0,NW_LIMITS.coordinate,'tile metres',true);nwPalettePoint(r.material.offset,m);nwPaletteNumber(r.material.rotationDegrees,-180,180,'rotation');nwPaletteChoice(r.material.anchor,['world','surface','object'],'texture anchor');
   const allowed=r.slot==='ground.fill'||r.slot.startsWith('water.')&&r.slot!=='water.shore'?['world']:r.slot==='junction.surface'?['world','object']:['world','surface'];if(!allowed.includes(r.material.anchor))nwPaletteFail('unsupported slot/anchor combination');
  }else nwPaletteFail('unsupported material kind','UNSUPPORTED_CAPABILITY');
  if(nwPaletteEdgeSlot(r.slot)){nwPaletteRecord(r.edge,['width','side'],[],m,'edge');nwPaletteNumber(r.edge.width,0,NW_LIMITS.coordinate,'visual edge width',true);nwPaletteChoice(r.edge.side,r.slot==='water.shore'?['land','water','center']:['inside','outside','center'],'edge side');}
  else if(r.edge!==null)nwPaletteFail('fill recipe cannot have edge settings');
}
function nwPaletteValidatePack(pack,m){
 nwPaletteRecord(pack,['format','formatVersion','requiredDomains','lineage','revision','name','metadata','recipes','resources'],[],m,'style pack');
 if(pack.format!=='mappo-style-pack'||pack.formatVersion!==1)nwPaletteFail('unsupported style pack format','UNSUPPORTED_CAPABILITY');
 if(typeof pack.lineage!=='string'||!/^[a-f0-9]{32}$/.test(pack.lineage))nwPaletteFail('lineage');nwPaletteInteger(pack.revision,1,Number.MAX_SAFE_INTEGER,'revision');nwPaletteText(pack.name,256,'pack name');
 nwPaletteRecord(pack.metadata,['author','description','license'],[],m,'metadata');for(const k of ['author','description','license'])nwPaletteText(pack.metadata[k],1024,k,true);
 const resources=new Map(),recipes=new Map(),used=new Set();let pixels=0;
 for(const r of nwPaletteArray(pack.resources,NW_LIMITS.entities,m,'resources')){nwPaletteRecord(r,['key','imagery'],[],m,'resource');nwPaletteKey(r.key);if(resources.has(r.key))nwPaletteFail('duplicate resource key');nwValidateImagery(r.imagery,m);pixels+=r.imagery.width*r.imagery.height;if(pixels>NW_IMAGE_LIMITS.worldPixels)nwPaletteFail('decoded pixel allowance exhausted','RESOURCE_EXHAUSTED');resources.set(r.key,r);}
 for(const r of nwPaletteArray(pack.recipes,NW_LIMITS.entities,m,'recipes',1)){
  nwPaletteValidateRecipe(r,resources,used,m);if(recipes.has(r.key))nwPaletteFail('duplicate recipe key');recipes.set(r.key,r);
 }
 if(used.size!==resources.size)nwPaletteFail('unreferenced pack image resource');if(1+recipes.size+resources.size>NW_LIMITS.entities)nwPaletteFail('pack record allowance exhausted','RESOURCE_EXHAUSTED');
 nwPaletteDomains(pack.requiredDomains,['mappo.palette/1',...(resources.size?['mappo.imagery/1','mappo.shared-imagery/1']:[])],m);return {pack,recipes,resources,pixels,records:1+recipes.size+resources.size};
}
export function nwValidatePalettePack(pack,m=nwCreateStructureMeter(2000000)){nwPaletteMeter(m);const v=nwPaletteValidatePack(pack,m);return Object.freeze({pack:nwPaletteClone(pack,m),summary:Object.freeze({lineage:pack.lineage,revision:pack.revision,name:pack.name,recipes:v.recipes.size,resources:v.resources.size,decodedPixels:v.pixels,plannedRecords:v.records}),inspectionOnly:true});}
export function nwPaletteFitsSlot(e,s){if(e.kind==='road')return s.startsWith('road.');if(e.kind==='accessPath')return s.startsWith('path.');if(e.kind==='junction')return s==='junction.surface';if(e.kind==='waterBody')return s==='water.shore'||s==='water.'+e.payload.waterKind+'.fill';if(e.kind==='bridgeSpan')return s.startsWith('bridge.'+(e.payload.appearance??'wood')+'.');return false;}
function nwPaletteBindings(rows,libraries,m,allowed=null){const out=new Map();for(const r of nwPaletteArray(rows,NW_PALETTE_SLOTS.length,m,'bindings')){nwPaletteRecord(r,['slot','libraryKey','recipeKey'],[],m,'binding');nwPaletteSlot(r.slot);nwPaletteKey(r.libraryKey);nwPaletteKey(r.recipeKey);if(out.has(r.slot)||allowed&&!allowed(r.slot))nwPaletteFail('duplicate/inapplicable binding slot');const recipe=libraries.get(r.libraryKey)?.recipes.get(r.recipeKey);if(!recipe||recipe.slot!==r.slot)nwPaletteFail('missing or wrong-slot recipe binding');out.set(r.slot,r);}return out;}
function nwPaletteShape(x,m){
 const kind=Object.getOwnPropertyDescriptor(x??{},'kind')?.value;
 if(kind==='polygon'){
  nwPaletteRecord(x,['kind','polygons'],[],m,'polygon mask');for(const p of nwPaletteArray(x.polygons,NW_LIMITS.polygons,m,'polygons',1)){nwPaletteRecord(p,['outer','holes'],[],m,'polygon');const rings=[p.outer,...nwPaletteArray(p.holes,NW_LIMITS.rings-1,m,'holes')];for(const r of rings)for(const v of nwPaletteArray(r,NW_LIMITS.vertices,m,'ring',3))nwPalettePoint(v,m);}
  nwValidateAreaShape({geometry:{kind:'area',z:0,polygons:x.polygons}},m);
 }else if(kind==='stroke'){
  nwPaletteRecord(x,['kind','points','radius'],[],m,'stroke mask');nwPaletteNumber(x.radius,0,NW_LIMITS.coordinate,'brush radius',true);const points=nwPaletteArray(x.points,NW_LIMITS.path,m,'stroke points',1);let prior=null;for(const p of points){nwPalettePoint(p,m);if(Math.abs(p.x)+x.radius>NW_LIMITS.coordinate||Math.abs(p.y)+x.radius>NW_LIMITS.coordinate)nwPaletteFail('stroke extent exceeds coordinate envelope');if(prior&&p.x===prior.x&&p.y===prior.y)nwPaletteFail('duplicate consecutive stroke point');prior=p;}
 }else nwPaletteFail('unsupported paint shape','UNSUPPORTED_CAPABILITY');
}
function nwPaletteValidateLibrary(l,m){
 nwPaletteRecord(l,['key','pack'],['overrides','retained','resources','installed'],m,'library');
 nwPaletteKey(l.key);
 if(Object.hasOwn(l,'installed')&&l.installed!==true)nwPaletteFail('installed marker must be true');
 const p=nwPaletteValidatePack(l.pack,m),resources=p.resources,recipes=p.recipes;
 for(const resource of nwPaletteArray(l.resources??[],NW_LIMITS.entities,m,'local resources')){
  nwPaletteRecord(resource,['key','imagery'],[],m,'local resource');nwPaletteKey(resource.key);
  if(resources.has(resource.key))nwPaletteFail('local resource key collides with base');
  nwValidateImagery(resource.imagery,m);resources.set(resource.key,resource);
  p.pixels+=resource.imagery.width*resource.imagery.height;p.records++;
 }
 for(const recipe of nwPaletteArray(l.retained??[],NW_LIMITS.entities,m,'retained recipes')){
  nwPaletteValidateRecipe(recipe,resources,new Set(),m);
  if(recipes.has(recipe.key))nwPaletteFail('retained recipe collides with base');
  recipes.set(recipe.key,recipe);p.records++;
 }
 const overridden=new Set();
 for(const recipe of nwPaletteArray(l.overrides??[],NW_LIMITS.entities,m,'local recipe overrides')){
  nwPaletteValidateRecipe(recipe,resources,new Set(),m);
  if(overridden.has(recipe.key)||!recipes.has(recipe.key)||recipes.get(recipe.key).slot!==recipe.slot)nwPaletteFail('duplicate/missing/wrong-slot local override');
  overridden.add(recipe.key);recipes.set(recipe.key,recipe);p.records++;
 }
 return p;
}
function nwPaletteValidateState(state,project,m,physicalValidated=false){
 nwPaletteRecord(state,['format','formatVersion','requiredDomains','libraries','city','regions','objects','paintLayers'],[],m,'palette state');if(state.format!=='mappo-palette-state'||state.formatVersion!==1)nwPaletteFail('unsupported palette state','UNSUPPORTED_CAPABILITY');
 // A detached palette never authenticates, modifies or admits its physical context.
 if(!physicalValidated){
  const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
  try{nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(project,m));}finally{scope.close();nwResetGeometryIndexContext(token);}
 }
 const es=new Map(project.world.entities.map(e=>[e.id,e])),libraries=new Map(),regions=[],objects=new Map();let records=0,pixels=0;
 for(const e of project.world.entities){m.spend();if(e.payload.imagery)pixels+=e.payload.imagery.width*e.payload.imagery.height;}
 for(const l of nwPaletteArray(state.libraries,NW_LIMITS.entities,m,'libraries')){
  const checked=nwPaletteValidateLibrary(l,m);
  if(libraries.has(l.key))nwPaletteFail('duplicate library key');
  records+=checked.records;pixels+=checked.pixels;libraries.set(l.key,checked);
 }
 const city=nwPaletteBindings(state.city,libraries,m);if(city.size)records++;
 const seen=new Set();for(const r of nwPaletteArray(state.regions,NW_LIMITS.entities,m,'regional layers')){nwPaletteRecord(r,['regionId','bindings'],[],m,'regional style');if(typeof r.regionId!=='string'||seen.has(r.regionId)||es.get(r.regionId)?.kind!=='region')nwPaletteFail('missing/duplicate region');seen.add(r.regionId);records++;regions.push({row:r,bindings:nwPaletteBindings(r.bindings,libraries,m)});}
 for(const r of nwPaletteArray(state.objects,NW_LIMITS.entities,m,'object styles')){nwPaletteRecord(r,['targetId','bindings'],[],m,'object style');if(typeof r.targetId!=='string'||objects.has(r.targetId)||!es.has(r.targetId))nwPaletteFail('missing/duplicate object target');const e=es.get(r.targetId);const b=nwPaletteBindings(r.bindings,libraries,m,s=>nwPaletteFitsSlot(e,s));if(!b.size)nwPaletteFail('object style requires an applicable binding');objects.set(r.targetId,b);records++;}
 const layerKeys=new Set(),operationKeys=new Set();for(const l of nwPaletteArray(state.paintLayers,NW_LIMITS.entities,m,'paint layers')){nwPaletteRecord(l,['key','name','operations'],[],m,'paint layer');nwPaletteKey(l.key);nwPaletteText(l.name,256,'paint layer name');if(layerKeys.has(l.key))nwPaletteFail('duplicate paint layer');layerKeys.add(l.key);records++;for(const o of nwPaletteArray(l.operations,NW_LIMITS.entities,m,'paint operations')){nwPaletteRecord(o,['key','mode','shape','binding'],[],m,'paint operation');nwPaletteKey(o.key);if(operationKeys.has(o.key))nwPaletteFail('duplicate paint operation');operationKeys.add(o.key);nwPaletteChoice(o.mode,['paint','erase'],'paint mode');nwPaletteShape(o.shape,m);if(o.mode==='erase'){if(o.binding!==null)nwPaletteFail('eraser cannot bind a material');}else{const b=nwPaletteBindings([o.binding],libraries,m,s=>s==='ground.fill');if(b.size!==1)nwPaletteFail('paint ground binding required');}records++;}}
 if(records>NW_LIMITS.entities-project.world.entities.length)nwPaletteFail('combined entity allowance exhausted','RESOURCE_EXHAUSTED');if(pixels>NW_IMAGE_LIMITS.worldPixels)nwPaletteFail('combined decoded pixel allowance exhausted','RESOURCE_EXHAUSTED');
 const hasImages=[...libraries.values()].some(v=>v.resources.size);nwPaletteDomains(state.requiredDomains,['mappo.palette/1',...(hasImages?['mappo.imagery/1','mappo.shared-imagery/1']:[]),...(state.paintLayers.length?['mappo.palette-paint/1']:[])],m);
 return {state,project,es,libraries,city,regions,objects,records,pixels};
}
export function nwValidatePaletteState(state,project,m=nwCreateStructureMeter()){nwPaletteMeter(m);const v=nwPaletteValidateState(state,project,m);return Object.freeze({state:nwPaletteClone(state,m),summary:Object.freeze({libraries:v.libraries.size,regionalLayers:v.regions.length,objectOverrides:v.objects.size,paintLayers:state.paintLayers.length,plannedRecords:v.records,totalDecodedPixels:v.pixels}),inspectionOnly:true});}
function nwPaletteResolve(v,s,p,targetId,m){
 let binding=null,source={scope:'builtin'};if(v.city.has(s)){binding=v.city.get(s);source={scope:'city'};}
 for(const layer of v.regions){m.spend();if(layer.bindings.has(s)&&nwGeometryPointLocation(p,v.es.get(layer.row.regionId).geometry.polygons,m)!=='outside'){binding=layer.bindings.get(s);source={scope:'region',regionId:layer.row.regionId};}}
 if(targetId!==null&&v.objects.get(targetId)?.has(s)){binding=v.objects.get(targetId).get(s);source={scope:'object',targetId};}
 if(binding){const recipe=v.libraries.get(binding.libraryKey).recipes.get(binding.recipeKey);return {source,binding,recipe};}
 return {source,binding:null,recipe:null}; // null explicitly requests the retained built-in renderer, not an invented style.
}
export function nwResolvePaletteStyle(state,project,query,m=nwCreateStructureMeter()){
 nwPaletteMeter(m);nwPaletteRecord(query,['slot','point','targetId'],[],m,'style query');nwPaletteSlot(query.slot);nwPalettePoint(query.point,m);const v=nwPaletteValidateState(state,project,m);if(query.targetId!==null&&(typeof query.targetId!=='string'||!v.es.has(query.targetId)||!nwPaletteFitsSlot(v.es.get(query.targetId),query.slot)))nwPaletteFail('inapplicable query target');return nwPaletteClone({...nwPaletteResolve(v,query.slot,query.point,query.targetId,m),inspectionOnly:true},m);
}
export function nwResolvePaletteJunction(state,project,query,m=nwCreateStructureMeter()){
 nwPaletteMeter(m);nwPaletteRecord(query,['junctionId'],[],m,'junction query');const v=nwPaletteValidateState(state,project,m),e=v.es.get(query.junctionId);if(e?.kind!=='junction')nwPaletteFail('junction target required');const p={x:e.geometry.position.x,y:e.geometry.position.y},own=nwPaletteResolve(v,'junction.surface',p,e.id,m);if(own.binding)return nwPaletteClone({...own,inspectionOnly:true},m);
 const roads=[];for(const r of project.world.entities){m.spend();if(r.kind==='road'&&(r.payload.startId===e.id||r.payload.endId===e.id))roads.push(r);}roads.sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});for(const road of roads){const r=nwPaletteResolve(v,'road.surface',p,road.id,m);if(r.binding)return nwPaletteClone({...r,source:{...r.source,junctionId:e.id,incidentRoadId:road.id},inspectionOnly:true},m);}return nwPaletteClone({...own,inspectionOnly:true},m);
}

export function nwCreatePaletteReadMeter(limit=6000000){return nwCreateStructureMeter(limit);}

// The portable envelope runs the physical law before calling this gate.
export function nwValidateCityPalette(state,project,m){
 nwPaletteValidateState(state,project,m,true);
 if(!state.libraries.length)nwPaletteFail('accepted Palette requires a style collection','UNSUPPORTED_CAPABILITY');
 for(const layer of state.paintLayers){
  m.spend();
  if(!layer.operations.length)nwPaletteFail('paint layer requires a paint operation');
  for(const operation of layer.operations){
   m.spend();
   if(operation.mode==='erase'&&operation.shape.kind!=='stroke'){
    nwPaletteFail('city erasing requires a brush stroke','UNSUPPORTED_CAPABILITY');
   }
  }
 }
}

export function nwHasPaletteScopes(state){return !!(state?.regions?.length||state?.objects?.length);}

export function nwHasPalettePaint(state){return !!state?.paintLayers?.length;}

export function nwHasPaletteBrush(state,m){
 if(!Array.isArray(state?.paintLayers))return false;
 for(const layer of state.paintLayers){
  m.spend();
  if(!Array.isArray(layer?.operations))continue;
  for(const operation of layer.operations){
   m.spend();
   if(operation?.shape?.kind==='stroke'||operation?.mode==='erase')return true;
  }
 }
 return false;
}

export function nwPaletteLibraryRecipes(library){
 const recipes=new Map(library.pack.recipes.map(recipe=>[recipe.key,recipe]));
 for(const recipe of library.retained??[])recipes.set(recipe.key,recipe);
 for(const recipe of library.overrides??[])recipes.set(recipe.key,recipe);
 return [...recipes.values()];
}
export function nwPaletteResource(library,key){
 return library.resources?.find(resource=>resource.key===key)??library.pack.resources.find(resource=>resource.key===key);
}
function nwPaletteEqual(a,b,m){
 m.spend();
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object'){
  if(typeof a==='string')m.spend(1+Math.ceil(a.length/64));
  if(typeof b==='string')m.spend(1+Math.ceil(b.length/64));
  return Object.is(a,b);
 }
 const keys=Object.keys(a);m.spend(1+keys.length+Object.keys(b).length);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&nwPaletteEqual(a[key],b[key],m));
}
function nwPaletteRecipeValue(library,recipe){
 return recipe?{recipe,image:recipe.material.kind==='image'?nwPaletteResource(library,recipe.material.resourceKey)?.imagery:null}:null;
}
export function nwPaletteReferenceCount(state,libraryKey,recipeKey=null,m=nwCreateStructureMeter()){
 let count=0;
 const visit=binding=>{m.spend();if(binding?.libraryKey===libraryKey&&(recipeKey===null||binding.recipeKey===recipeKey))count++;};
 for(const binding of state.city)visit(binding);
 for(const row of [...state.regions,...state.objects])for(const binding of row.bindings)visit(binding);
 for(const layer of state.paintLayers)for(const operation of layer.operations)visit(operation.binding);
 return count;
}
export function nwPaletteStateDomains(libraries,paintLayers){
 return ['mappo.palette/1',...(libraries.some(library=>library.pack.resources.length||library.resources?.length)?['mappo.imagery/1','mappo.shared-imagery/1']:[]),...(paintLayers.length?['mappo.palette-paint/1']:[])];
}
export function nwHasPaletteUpdates(state,m){
 for(const library of state?.libraries??[]){
  m.spend();
  if(Object.hasOwn(library,'resources')||Object.hasOwn(library,'retained')||Object.hasOwn(library,'installed'))return true;
 }
 return false;
}
function nwPaletteInstalled(state,packs,keys,project,m,physicalKnown){
 nwPaletteArray(packs,NW_LIMITS.entities,m,'installed packs',1);
 nwPaletteArray(keys,NW_LIMITS.entities,m,'local collection keys',1);
 if(packs.length!==keys.length)nwPaletteFail('one fresh key per pack is required');
 const existing=new Set(state?.libraries.map(library=>library.key)??[]);
 const additions=packs.map((pack,index)=>{
  const key=nwPaletteKey(keys[index]);
  if(existing.has(key))nwPaletteFail('fresh local collection identity required');
  existing.add(key);nwPaletteValidatePack(pack,m);return {key,pack,installed:true};
 });
 const prior=state??{format:'mappo-palette-state',formatVersion:1,city:[],regions:[],objects:[],paintLayers:[],libraries:[]};
 const libraries=[...prior.libraries,...additions],next={...prior,libraries,requiredDomains:nwPaletteStateDomains(libraries,prior.paintLayers)};
 if(physicalKnown){nwPaletteValidateState(next,project,m,true);return nwPaletteClone(next,m);}
 return nwValidatePaletteState(next,project,m).state;
}
export function nwPaletteInstall(state,packs,keys,project,m=nwCreateStructureMeter()){return nwPaletteInstalled(state,packs,keys,project,m,false);}
// Visual candidate construction against an unchanged admitted project. This
// validates every Palette record/reference; host Apply still proves full law.
export function nwPaletteInstallVisual(state,packs,keys,project,m){return nwPaletteInstalled(state,packs,keys,project,m,true);}
export function nwPaletteExportLibrary(library,recipeKey=null,m=nwCreateStructureMeter()){
 const checked=nwPaletteValidateLibrary(library,m);
 const recipes=[...checked.recipes.values()].filter(recipe=>recipeKey===null||recipe.key===recipeKey);
 if(!recipes.length)nwPaletteFail('select an existing recipe for export');
 const keys=new Set(recipes.filter(recipe=>recipe.material.kind==='image').map(recipe=>recipe.material.resourceKey));
 const resources=[...checked.resources.values()].filter(resource=>keys.has(resource.key));
 const pack={...library.pack,recipes,resources,requiredDomains:['mappo.palette/1',...(resources.length?['mappo.imagery/1','mappo.shared-imagery/1']:[])]};
 return nwValidatePalettePack(pack,m).pack;
}
export function nwValidateStyleCollection(value,m=nwCreateStructureMeter()){
 nwPaletteRecord(value,['format','formatVersion','requiredDomains','packs'],[],m,'style collection');
 if(value.format!=='mappo-style-collection'||value.formatVersion!==1)nwPaletteFail('unsupported style collection','UNSUPPORTED_CAPABILITY');
 nwPaletteDomains(value.requiredDomains,['mappo.style-collection/1'],m);
 let records=0,pixels=0;
 for(const pack of nwPaletteArray(value.packs,NW_LIMITS.entities,m,'collection packs',1)){
  const checked=nwPaletteValidatePack(pack,m);records+=checked.records;pixels+=checked.pixels;
 }
 if(records>NW_LIMITS.entities||pixels>NW_IMAGE_LIMITS.worldPixels)nwPaletteFail('style collection allowance exhausted','RESOURCE_EXHAUSTED');
 return nwPaletteClone(value,m);
}
// Candidate staging only. No physical admission or acceptance authority.
function nwPaletteUpdateReferenceIndex(state,m){const refs=new Map(),visit=b=>{m.spend();if(b){const k=JSON.stringify([b.libraryKey,b.recipeKey]);refs.set(k,(refs.get(k)??0)+1);}};for(const b of state.city)visit(b);for(const r of [...state.regions,...state.objects])for(const b of r.bindings)visit(b);for(const l of state.paintLayers)for(const o of l.operations)visit(o.binding);return refs;}
export function nwPaletteUpdateRows(state,libraryKey,incoming,m=nwCreateStructureMeter(),referenceIndex=null){nwPaletteMeter(m);nwPaletteValidatePack(incoming,m);const l=state?.libraries.find(l=>l.key===libraryKey);if(!l)nwPaletteFail('choose an installed collection');if(incoming.lineage!==l.pack.lineage||incoming.revision<=l.pack.revision)nwPaletteFail('update requires matching lineage and a newer revision');const refs=referenceIndex??nwPaletteUpdateReferenceIndex(state,m),B=new Map(l.pack.recipes.map(r=>[r.key,r])),C=new Map(nwPaletteLibraryRecipes(l).map(r=>[r.key,r])),N=new Map(incoming.recipes.map(r=>[r.key,r]));return [...new Set([...C.keys(),...N.keys()])].sort().map(key=>{m.spend();const base=B.get(key),local=C.get(key),next=N.get(key),references=refs.get(JSON.stringify([libraryKey,key]))??0,customized=!!local&&(l.installed!==true||!base||!nwPaletteEqual(nwPaletteRecipeValue(l,base),nwPaletteRecipeValue(l,local),m)),changed=!nwPaletteEqual(nwPaletteRecipeValue(l,base),nwPaletteRecipeValue({pack:incoming},next),m);return {key,base:base??null,local:local??null,incoming:next??null,references,customized,conflict:customized&&changed,change:!base&&next?'added':!next?'removed':changed?'changed':'unchanged',defaultDecision:local&&(customized||!next&&references)?'keep':'incoming'};});}
export function nwPaletteDescribeUpdates(state,packs,m=nwCreateStructureMeter()){nwPaletteMeter(m);if(!state)return packs.map(p=>({key:p.key,targets:[]}));const refs=nwPaletteUpdateReferenceIndex(state,m);return packs.map(p=>({key:p.key,targets:state.libraries.filter(l=>{m.spend();return l.installed===true&&l.pack.lineage===p.pack.lineage&&l.pack.revision<p.pack.revision;}).map(l=>({libraryKey:l.key,name:l.pack.name,fromRevision:l.pack.revision,rows:nwPaletteUpdateRows(state,l.key,p.pack,m,refs)}))}));}
export function nwPaletteStageUpdates(state,updates,project,m=nwCreateStructureMeter()){nwPaletteMeter(m);if(!updates.length)return {state,rows:[]};nwPaletteValidateState(state,project,m,true);const refs=nwPaletteUpdateReferenceIndex(state,m),seen=new Set(),rows=[];let next=state;for(const u of nwPaletteArray(updates,4,m,'selected updates')){nwPaletteRecord(u,['libraryKey','pack','choices'],[],m,'selected update');if(seen.has(u.libraryKey))nwPaletteFail('duplicate update target');seen.add(u.libraryKey);const p=nwPaletteUpdateCore(next,u.libraryKey,u.pack,u.choices,project,m,refs,true);next=p.state;rows.push({libraryKey:u.libraryKey,rows:p.rows});}return {state:next,rows};}
export function nwPaletteUpdate(state,libraryKey,incoming,choices,project,m=nwCreateStructureMeter()){return nwPaletteUpdateCore(state,libraryKey,incoming,choices,project,m);}
function nwPaletteUpdateCore(state,libraryKey,incoming,choices,project,m,referenceIndex=null,staged=false){
 // Validate the existing context and incoming bytes independently before merging.
 if(!staged)nwPaletteValidateState(state,project,m);
 nwPaletteValidatePack(incoming,m);
 nwPaletteArray(choices,NW_LIMITS.entities,m,'update choices');
 const library=state.libraries.find(row=>row.key===libraryKey);
 if(!library)nwPaletteFail('choose an installed collection');
 if(incoming.lineage!==library.pack.lineage||incoming.revision<=library.pack.revision)nwPaletteFail('update requires matching lineage and a newer revision');
 const decisions=new Map();
 for(const choice of choices){
  nwPaletteRecord(choice,['key','decision'],[],m,'update choice');nwPaletteKey(choice.key);
  nwPaletteChoice(choice.decision,['keep','incoming'],'update decision');
  if(decisions.has(choice.key))nwPaletteFail('duplicate update choice');
  decisions.set(choice.key,choice.decision);
 }
 const base=new Map(library.pack.recipes.map(recipe=>[recipe.key,recipe]));
 const local=new Map(nwPaletteLibraryRecipes(library).map(recipe=>[recipe.key,recipe]));
 const nextBase=new Map(incoming.recipes.map(recipe=>[recipe.key,recipe]));
 for(const key of decisions.keys())if(!local.has(key)&&!nextBase.has(key))nwPaletteFail('unknown update choice');
 const resources=[],retained=[],overrides=[],rows=[];
 const retainedImages=new Map();
 function retainImage(recipe){
  if(recipe.material.kind!=='image')return recipe;
  const image=nwPaletteResource(library,recipe.material.resourceKey)?.imagery;
  const incomingImage=incoming.resources.find(row=>row.key===recipe.material.resourceKey)?.imagery;
  if(incomingImage&&nwPaletteEqual(image,incomingImage,m))return recipe;
  let key=retainedImages.get(recipe.material.resourceKey);
  if(!key){
   let index=resources.length+1;key='local-image-'+index;
   const occupied=new Set([...incoming.resources,...resources].map(row=>row.key));
   while(occupied.has(key)){m.spend();key='local-image-'+(++index);}
   retainedImages.set(recipe.material.resourceKey,key);resources.push({key,imagery:image});
  }
  return {...recipe,material:{...recipe.material,resourceKey:key}};
 }
 for(const key of new Set([...local.keys(),...nextBase.keys()])){
  m.spend();
  const old=base.get(key),mine=local.get(key),next=nextBase.get(key),references=referenceIndex?.get(JSON.stringify([libraryKey,key]))??(referenceIndex?0:nwPaletteReferenceCount(state,libraryKey,key,m));
  if(mine&&next&&mine.slot!==next.slot)nwPaletteFail('entry slot changed. Use a separate collection import');
  const customized=!!mine&&(library.installed!==true||!old||!nwPaletteEqual(nwPaletteRecipeValue(library,old),nwPaletteRecipeValue(library,mine),m));
  const changed=!nwPaletteEqual(nwPaletteRecipeValue(library,old),nwPaletteRecipeValue({pack:incoming},next),m);
  const decision=decisions.get(key)??'keep';
  const keep=!!mine&&decision==='keep'&&(customized||!next&&references>0);
  if(!next&&references&&!keep)nwPaletteFail('remove or replace every binding before accepting deletion of '+key);
  if(keep){
   const recipe=retainImage(mine);
   if(next)overrides.push(recipe);else retained.push(recipe);
  }
  rows.push({key,change:!old&&next?'added':!next?'removed':changed?'changed':'unchanged',references,customized,
   conflict:customized&&changed,keptLocal:keep,base:old??null,local:mine??null,incoming:next??null});
 }
 // Resources belong to the installed local collection until an explicit
 // collection removal. Retain unused local pixels under fresh noncolliding keys.
 for(const resource of library.resources??[]){
  m.spend();
  if(retainedImages.has(resource.key))continue;
  let index=resources.length+1,key='local-image-'+index;
  const occupied=new Set([...incoming.resources,...resources].map(row=>row.key));
  while(occupied.has(key)){m.spend();key='local-image-'+(++index);}
  resources.push({key,imagery:resource.imagery});
 }
 const replacement={key:library.key,pack:incoming,installed:true,...(overrides.length?{overrides}:{}),
  ...(retained.length?{retained}:{}),...(resources.length?{resources}:{})};
 const libraries=state.libraries.map(row=>row.key===libraryKey?replacement:row);
 const next={...state,libraries,requiredDomains:nwPaletteStateDomains(libraries,state.paintLayers)};
 return {state:staged?next:nwValidatePaletteState(next,project,m).state,rows:nwPaletteClone(rows,m)};
}
export function nwPaletteRemoveLibrary(state,key,project,m=nwCreateStructureMeter()){
 nwPaletteValidateState(state,project,m);
 if(!state.libraries.some(library=>library.key===key))nwPaletteFail('choose an installed collection');
 if(nwPaletteReferenceCount(state,key,null,m))nwPaletteFail('collection is still referenced; clear or replace its bindings first');
 const libraries=state.libraries.filter(library=>library.key!==key);
 if(!libraries.length)return null;
 return nwValidatePaletteState({...state,libraries,requiredDomains:nwPaletteStateDomains(libraries,state.paintLayers)},project,m).state;
}
// Reuse the exact existing closed mask grammar for independently versioned scatter.
export function nwValidatePaletteShape(shape,m){nwPaletteMeter(m);nwPaletteShape(shape,m);return shape;}

// Appearance-only census: caller owns physical validation and the shared meter.
// This grants no project admission or edit authority.
export function nwPaletteAppearanceRecordCount(state,project,m){nwPaletteMeter(m);return nwPaletteValidateState(state,project,m,true).records;}

export function nwPaletteAppearanceUsage(state,project,m){nwPaletteMeter(m);const v=nwPaletteValidateState(state,project,m,true);return {records:v.records,pixels:v.pixels};}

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
function nwPaletteValidateState(state,project,m,physicalValidated=false){
 nwPaletteRecord(state,['format','formatVersion','requiredDomains','libraries','city','regions','objects','paintLayers'],[],m,'palette state');if(state.format!=='mappo-palette-state'||state.formatVersion!==1)nwPaletteFail('unsupported palette state','UNSUPPORTED_CAPABILITY');
 // A detached palette never authenticates, modifies or admits its physical context.
 if(!physicalValidated){
  const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
  try{nwWithResearchRelationshipGrid(m,()=>nwValidateRelationships(project,m));}finally{scope.close();nwResetGeometryIndexContext(token);}
 }
 const es=new Map(project.world.entities.map(e=>[e.id,e])),libraries=new Map(),regions=[],objects=new Map();let records=0,pixels=0;
 for(const e of project.world.entities){m.spend();if(e.payload.imagery)pixels+=e.payload.imagery.width*e.payload.imagery.height;}
 for(const l of nwPaletteArray(state.libraries,NW_LIMITS.entities,m,'libraries')){nwPaletteRecord(l,['key','pack'],['overrides'],m,'library');nwPaletteKey(l.key);if(libraries.has(l.key))nwPaletteFail('duplicate library key');const p=nwPaletteValidatePack(l.pack,m);const overrides=new Set();if(Object.hasOwn(l,'overrides'))for(const r of nwPaletteArray(l.overrides,NW_LIMITS.entities,m,'local recipe overrides')){nwPaletteValidateRecipe(r,p.resources,new Set(),m);if(overrides.has(r.key)||!p.recipes.has(r.key)||p.recipes.get(r.key).slot!==r.slot)nwPaletteFail('duplicate/missing/wrong-slot local override');overrides.add(r.key);p.recipes.set(r.key,r);}records+=p.records+overrides.size;pixels+=p.pixels;libraries.set(l.key,p);}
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

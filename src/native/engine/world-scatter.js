import {nwBridgeDecks} from './world-water.js';
import {nwBuildImageWarpMesh} from './preview-renderer.js';
import {NW_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter,nwResolveImagery,nwImagePlacement,nwProjectImageFrame} from './world-structure.js';
import {nwGeometryPointLocation,nwGeometryWorldPolygons,nwRoadCentreline} from './world-geometry.js';
import {nwValidatePaletteShape,nwPaletteAppearanceRecordCount} from './world-palette.js';
import {NwDiagnosticError} from './world-diagnostic.js';
export const NW_SCATTER_CURRENT='grid-jitter-2';
export const NW_SCATTER_DOMAIN='mappo.canvas-scatter/1';
export const NW_SCATTER_LIMITS=Object.freeze({sources:64,operations:512,variants:8,custom:128,suppressed:4096,candidates:131072,sourceInstances:4096,instances:8192});
export const NW_SCATTER_CONTRACT=Object.freeze({format:'mappo-scatter-state',formatVersion:1,portableFormat:3,domain:NW_SCATTER_DOMAIN,algorithm:'grid-jitter-1',limits:NW_SCATTER_LIMITS,physical:false,units:'m',builtins:Object.freeze(['oak','pine','shrub','rock'])});
const NW_SCATTER_RADII={oak:2.5,pine:2,shrub:.8,rock:1},NW_SCATTER_SALTS=[0x243f6a88,0x85a308d3,0x13198a2e,0x03707344,0xa4093822,0x299f31d0,0x082efa98];
function nwScatterFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Scatter: '+message,{},'scatter');}
function nwScatterRecord(x,keys,m){m.spend(1+keys.length);if(!x||typeof x!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(x))||Reflect.ownKeys(x).length!==keys.length)nwScatterFail('record keys');for(const k of Reflect.ownKeys(x)){if(!keys.includes(k))nwScatterFail('unknown key');const d=Object.getOwnPropertyDescriptor(x,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))nwScatterFail('accessor');}}
function nwScatterArray(x,max,m){m.spend();if(!Array.isArray(x)||Object.getPrototypeOf(x)!==Array.prototype||x.length>max)nwScatterFail('array allowance','RESOURCE_EXHAUSTED');for(let i=0;i<x.length;i++){const d=Object.getOwnPropertyDescriptor(x,String(i));if(!d?.enumerable||!Object.hasOwn(d,'value'))nwScatterFail('array accessor/hole');}if(Reflect.ownKeys(x).length!==x.length+1)nwScatterFail('array keys');return x;}
function nwScatterNumber(x,min,max,integer=false){if(!Number.isFinite(x)||Object.is(x,-0)||x<min||x>max||integer&&!Number.isSafeInteger(x))nwScatterFail('number range');}
function nwScatterKey(x){if(typeof x!=='string'||!/[A-Za-z0-9]/.test(x[0]??'')||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(x))nwScatterFail('key');}
function nwScatterName(x){if(typeof x!=='string'||!x.trim()||x.length>256||!x.isWellFormed())nwScatterFail('name');}
function nwScatterRange(x,min,max,m){nwScatterRecord(x,['min','max'],m);nwScatterNumber(x.min,min,max);nwScatterNumber(x.max,x.min,max);}
export function nwScatterStream(key,seed,ix,iy,salt){let s=(2166136261^seed)>>>0;for(let i=0;i<key.length;i++)s=Math.imul(s^key.charCodeAt(i),16777619)>>>0;let n=s^Math.imul(ix,374761393)^Math.imul(iy,668265263)^salt;n=Math.imul(n^(n>>>13),1274126177);return(n^(n>>>16))>>>0;}
export function nwValidateScatterState(state,project,m=nwCreateStructureMeter(),palette=null){
 if(!nwIsNativeWorkMeter(m))nwScatterFail('native meter required');nwScatterRecord(state,['format','formatVersion','requiredDomains','sources'],m);
 if(state.format!=='mappo-scatter-state'||state.formatVersion!==1)nwScatterFail('unsupported format','UNSUPPORTED_CAPABILITY');nwScatterArray(state.requiredDomains,1,m);if(state.requiredDomains.length!==1||state.requiredDomains[0]!==NW_SCATTER_DOMAIN)nwScatterFail('unsupported domain','UNSUPPORTED_CAPABILITY');
 const entities=new Map(project.world.entities.map(e=>{m.spend();return[e.id,e];})),keys=new Set();let records=1,operations=0,custom=0,suppressed=0;
 for(const s of nwScatterArray(state.sources,64,m)){
  nwScatterRecord(s,['key','name','algorithm','seed','cellMetres','density','minSpacingMetres','operations','variants','exclusions','suppressed'],m);nwScatterKey(s.key);nwScatterName(s.name);if(keys.has(s.key))nwScatterFail('duplicate source');keys.add(s.key);if(s.algorithm!=='grid-jitter-1'&&s.algorithm!==NW_SCATTER_CURRENT)nwScatterFail('unsupported algorithm','UNSUPPORTED_CAPABILITY');nwScatterNumber(s.seed,0,0xffffffff,true);nwScatterNumber(s.cellMetres,2,100);nwScatterNumber(s.density,0,1);nwScatterNumber(s.minSpacingMetres,0,32);records++;
  const opKeys=new Set();for(const o of nwScatterArray(s.operations,512,m)){nwScatterRecord(o,['key','mode','shape'],m);nwScatterKey(o.key);if(opKeys.has(o.key))nwScatterFail('duplicate operation');opKeys.add(o.key);if(!['paint','erase'].includes(o.mode))nwScatterFail('paint mode');nwValidatePaletteShape(o.shape,m);operations++;records++;}
  const variantKeys=new Set();for(const v of nwScatterArray(s.variants,8,m)){nwScatterRecord(v,['key','weight','appearance','scale','rotationDegrees'],m);nwScatterKey(v.key);if(variantKeys.has(v.key))nwScatterFail('duplicate variant');variantKeys.add(v.key);nwScatterNumber(v.weight,1,100,true);nwScatterRange(v.scale,.25,4,m);nwScatterRange(v.rotationDegrees,0,360,m);const a=v.appearance,k=Object.getOwnPropertyDescriptor(a??{},'kind')?.value;nwScatterRecord(a,k==='builtin'?['kind','key']:['kind','definitionId'],m);if(k==='builtin'){if(!Object.hasOwn(NW_SCATTER_RADII,a.key))nwScatterFail('unknown builtin','UNSUPPORTED_CAPABILITY');}else if(k==='stamp'){const e=entities.get(a.definitionId);if(e?.kind!=='assetDefinition'||e.payload.assetKind!=='decorative-building')nwScatterFail('missing/decorative stamp required','UNSUPPORTED_CAPABILITY');}else nwScatterFail('unsupported appearance','UNSUPPORTED_CAPABILITY');records++;}
  if(!s.variants.length)nwScatterFail('variant required');const e=s.exclusions;nwScatterRecord(e,['buildingClearanceMetres','roadClearanceMetres','pathClearanceMetres','waterClearanceMetres','protectedAreas','custom'],m);for(const k of ['buildingClearanceMetres','roadClearanceMetres','pathClearanceMetres','waterClearanceMetres'])nwScatterNumber(e[k],0,32);if(typeof e.protectedAreas!=='boolean')nwScatterFail('protection flag');for(const shape of nwScatterArray(e.custom,128,m)){nwValidatePaletteShape(shape,m);custom++;records++;}
  const ids=new Set();for(const id of nwScatterArray(s.suppressed,4096,m)){m.spend();if(typeof id!=='string'||id.length>128||!id.startsWith(s.key+':'+s.seed+':')||!/^.+:[0-9]+:(?:0|-?[1-9][0-9]*):(?:0|-?[1-9][0-9]*)$/.test(id)||ids.has(id))nwScatterFail('suppression identity');const parts=id.split(':');for(const t of parts.slice(-2))nwScatterNumber(Number(t),-50000,50000,true);ids.add(id);suppressed++;records++;}
 }
 if(operations>512||custom>128||suppressed>4096)nwScatterFail('combined source allowance','RESOURCE_EXHAUSTED');const paletteRecords=palette?nwPaletteAppearanceRecordCount(palette,project,m):0;if(project.world.entities.length+paletteRecords+records>NW_LIMITS.entities)nwScatterFail('combined appearance record allowance','RESOURCE_EXHAUSTED');return {records,operations,custom,suppressed,sources:state.sources.length};
}
function nwScatterDistance(p,a,b,m){m.spend();const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/d)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy);}
function nwScatterShapeBounds(shape,m){let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;const radius=shape.kind==='stroke'?shape.radius:0;for(const p of shape.kind==='stroke'?shape.points:shape.polygons.flatMap(p=>[...p.outer,...p.holes.flat()])){m.spend();x0=Math.min(x0,p.x-radius);y0=Math.min(y0,p.y-radius);x1=Math.max(x1,p.x+radius);y1=Math.max(y1,p.y+radius);}return{x0,y0,x1,y1};}
function nwScatterShapeCircle(shape,p,r,inside,m){
 if(shape.kind==='stroke'){let d=Infinity;const points=shape.points;if(points.length===1){m.spend();d=Math.hypot(p.x-points[0].x,p.y-points[0].y);}else for(let i=1;i<points.length;i++)d=Math.min(d,nwScatterDistance(p,points[i-1],points[i],m));return inside?d+r<=shape.radius:d<=r+shape.radius;}
 for(const poly of shape.polygons){const loc=nwGeometryPointLocation(p,[poly],m);let d=Infinity;for(const ring of [poly.outer,...poly.holes])for(let i=0;i<ring.length;i++)d=Math.min(d,nwScatterDistance(p,ring[i],ring[(i+1)%ring.length],m));if(inside?loc==='inside'&&d>=r:loc!=='outside'||d<=r)return true;}return false;
}
// Both distances are measured about the instance pivot before uniform scale
// and rotation. Keep the reflected V calculation exclusively for v1 placement.
export function nwScatterStampBounds(definition,entities,m){
 let radius=0;
 for(const poly of definition.geometry.polygons)for(const v of poly.outer){
  m.spend();radius=Math.max(radius,Math.hypot(v.x,v.y));
 }
 let legacy=radius,mesh=null;
 const image=nwResolveImagery(definition,entities,m);
 if(image){
  const p=nwImagePlacement(definition,m,image);
  if(p.warp)mesh=nwBuildImageWarpMesh(p,definition.geometry.polygons,m);
  const points=mesh?.targets??[{x:-.5,y:-.5},{x:.5,y:-.5},{x:.5,y:.5},{x:-.5,y:.5}];
  for(const v of points){
   m.spend();
   const local=nwProjectImageFrame(p,v);
   radius=Math.max(radius,Math.hypot(local.x,local.y));
   if(mesh)legacy=Math.max(legacy,Math.hypot(p.x+p.ux*v.x-p.vx*v.y,p.y+p.uy*v.x-p.vy*v.y));
  }
 }
 return {radius,legacy:mesh?legacy:radius,mesh};
}
export function nwScatterStampRadius(definition,entities,m){
 return nwScatterStampBounds(definition,entities,m).radius;
}
export function nwEvaluateScatter(state,project,m=nwCreateStructureMeter(),palette=null){
 const summary=nwValidateScatterState(state,project,m,palette),entities=new Map(project.world.entities.map(e=>[e.id,e])),obstacles=[],grid=new Map(),wide=[],CELL=64;let candidates=0;const instances=[];
 const protectedIds=new Set();for(const l of project.world.policies.locks){m.spend();protectedIds.add(l.targetId);}for(const r of project.world.policies.rules){m.spend();if(r.decision==='deny')protectedIds.add(r.targetId);}
 for(const r of project.world.relations){m.spend();if(protectedIds.has(r.id)){protectedIds.add(r.sourceId);protectedIds.add(r.targetId);}}
 const usesLegacy=state.sources.some(s=>s.algorithm==='grid-jitter-1'),usesCurrent=state.sources.some(s=>s.algorithm===NW_SCATTER_CURRENT);
 function addObstacle(shape,kind,protectedFlag,radii=null){const row={shape,kind,radii,protected:protectedFlag,bounds:nwScatterShapeBounds(shape,m)};obstacles.push(row);const b=row.bounds,x0=Math.floor(b.x0/CELL),x1=Math.floor(b.x1/CELL),y0=Math.floor(b.y0/CELL),y1=Math.floor(b.y1/CELL);if((x1-x0+1)*(y1-y0+1)>4096){wide.push(row);return;}for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){m.spend();const k=x+':'+y;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(row);}}
 for(const e of project.world.entities){m.spend();let shape,kind=e.kind;if(kind==='bridgeSpan'){for(const deck of nwBridgeDecks(e,entities,m))addObstacle({kind:'stroke',points:deck.points,radius:deck.width/2},'road',protectedIds.has(e.id));continue;}
  if(['building','waterBody','region','settlement','parcel'].includes(kind)){shape={kind:'polygon',polygons:nwGeometryWorldPolygons(e,m)};if(!['building','waterBody'].includes(kind)&&!protectedIds.has(e.id))continue;}else if(['road','accessPath'].includes(kind)){shape={kind:'stroke',points:kind==='road'?nwRoadCentreline(e,entities):e.geometry.points,radius:e.payload.width/2};}else continue;addObstacle(shape,kind,protectedIds.has(e.id));
  if(kind==='building'&&nwResolveImagery(e,entities,m)){
   // Index the union for mixed cities, then test the source-specific circle.
   const bounds=nwScatterStampBounds(e,entities,m),p=e.geometry.transform;
   const radius=usesCurrent?Math.max(bounds.radius,usesLegacy?bounds.legacy:0):bounds.legacy;
   addObstacle({kind:'stroke',points:[{x:p.x,y:p.y}],radius},'building',protectedIds.has(e.id),{legacy:bounds.legacy,radius:bounds.radius});
  }
 }

 const round=x=>Math.round(x*1000)/1000||0;
 for(const s of state.sources){
  const extent=s.algorithm===NW_SCATTER_CURRENT?'radius':'legacy';
  const variants=[...s.variants].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0),radii=variants.map(v=>v.appearance.kind==='builtin'?NW_SCATTER_RADII[v.appearance.key]:nwScatterStampBounds(entities.get(v.appearance.definitionId),entities,m)[extent]),maxRadius=Math.max(...variants.map((v,i)=>radii[i]*v.scale.max)),bounds={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};for(const o of s.operations)if(o.mode==='paint'){const b=nwScatterShapeBounds(o.shape,m);for(const k of ['x0','y0'])bounds[k]=Math.min(bounds[k],b[k]);for(const k of ['x1','y1'])bounds[k]=Math.max(bounds[k],b[k]);}if(!Number.isFinite(bounds.x0))continue;
  const x0=Math.floor(bounds.x0/s.cellMetres),x1=Math.floor(bounds.x1/s.cellMetres),y0=Math.floor(bounds.y0/s.cellMetres),y1=Math.floor(bounds.y1/s.cellMetres),count=(x1-x0+1)*(y1-y0+1);if(count>131072)nwScatterFail('candidate cell allowance','RESOURCE_EXHAUSTED');const cache=new Map(),totalWeight=variants.reduce((n,v)=>n+v.weight,0),suppressed=new Set(s.suppressed),range=Math.ceil((2*maxRadius+s.minSpacingMetres)/s.cellMetres)+1;let sourceCount=0;
  function candidate(ix,iy){const k=ix+':'+iy;if(cache.has(k))return cache.get(k);if(++candidates>131072)nwScatterFail('combined candidate allowance','RESOURCE_EXHAUSTED');m.spend(12+7*s.key.length);let row=null;cache.set(k,null);if(ix<x0||ix>x1||iy<y0||iy>y1)return null;const random=i=>nwScatterStream(s.key,s.seed,ix,iy,NW_SCATTER_SALTS[i])/4294967296;if(random(0)>=s.density)return null;let weight=random(3)*totalWeight,index=0;for(;index<variants.length-1;index++){m.spend();if(weight<variants[index].weight)break;weight-=variants[index].weight;}const v=variants[index],scale=round(v.scale.min+(v.scale.max-v.scale.min)*random(4)),r=Math.ceil(radii[index]*scale*1000)/1000,p={x:round((ix+.2+.6*random(1))*s.cellMetres),y:round((iy+.2+.6*random(2))*s.cellMetres)};if(Math.abs(p.x)+r>NW_LIMITS.coordinate||Math.abs(p.y)+r>NW_LIMITS.coordinate)return null;
   let covered=false;for(const o of s.operations){m.spend();if(o.mode==='paint'&&nwScatterShapeCircle(o.shape,p,r,true,m))covered=true;else if(o.mode==='erase'&&nwScatterShapeCircle(o.shape,p,r,false,m))covered=false;}if(!covered||s.exclusions.custom.some(shape=>nwScatterShapeCircle(shape,p,r,false,m)))return null;
   const near=new Set(wide),pad=r+32;for(let x=Math.floor((p.x-pad)/CELL);x<=Math.floor((p.x+pad)/CELL);x++)for(let y=Math.floor((p.y-pad)/CELL);y<=Math.floor((p.y+pad)/CELL);y++){m.spend();for(const o of grid.get(x+':'+y)??[])near.add(o);}for(const o of near){m.spend();const extra=o.kind==='building'?s.exclusions.buildingClearanceMetres:o.kind==='road'?s.exclusions.roadClearanceMetres:o.kind==='accessPath'?s.exclusions.pathClearanceMetres:o.kind==='waterBody'?s.exclusions.waterClearanceMetres:s.exclusions.protectedAreas&&o.protected?0:null;if(extra!==null&&nwScatterShapeCircle(o.radii?{...o.shape,radius:o.radii[extent]}:o.shape,p,r+extra,false,m))return null;}
   row={id:s.key+':'+s.seed+':'+ix+':'+iy,sourceKey:s.key,x:p.x,y:p.y,radius:r,scale,rotationDegrees:round(v.rotationDegrees.min+(v.rotationDegrees.max-v.rotationDegrees.min)*random(5)),variantKey:v.key,appearance:v.appearance.kind==='builtin'?{kind:'builtin',key:v.appearance.key}:{kind:'stamp',definitionId:v.appearance.definitionId},priority:nwScatterStream(s.key,s.seed,ix,iy,NW_SCATTER_SALTS[6]),cellX:ix,cellY:iy};cache.set(k,row);return row;
  }
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++){const c=candidate(x,y);if(!c)continue;let keep=true;for(let dx=-range;dx<=range&&keep;dx++)for(let dy=-range;dy<=range;dy++){m.spend();if(dx===0&&dy===0)continue;const n=candidate(x+dx,y+dy);if(!n)continue;if(Math.hypot(c.x-n.x,c.y-n.y)<c.radius+n.radius+s.minSpacingMetres&&(n.priority<c.priority||n.priority===c.priority&&(n.cellX<c.cellX||n.cellX===c.cellX&&n.cellY<c.cellY))){keep=false;break;}}if(!keep||suppressed.has(c.id))continue;if(++sourceCount>4096||instances.length>=8192)nwScatterFail('derived instance allowance','RESOURCE_EXHAUSTED');instances.push(c);}
 }
 return {instances,summary:{...summary,candidates,instances:instances.length},work:m.snapshot()};
}
export function nwScatterValidateRequest(q,conversion,m){nwScatterRecord(q,conversion?['sourceKey','instanceId','definitionId','expectedRevision']:['text','expectedRevision'],m);nwScatterNumber(q.expectedRevision,0,Number.MAX_SAFE_INTEGER,true);if(conversion){nwScatterKey(q.sourceKey);if(typeof q.instanceId!=='string'||typeof q.definitionId!=='string')nwScatterFail('conversion identity');}else if(typeof q.text!=='string')nwScatterFail('state JSON text required');return q;}

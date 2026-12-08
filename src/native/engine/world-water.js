// Royal Waters: active F physical laws and bounded river-bank construction.
import {NW_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter} from './world-structure.js';
import {NW_ARCHIVE_LIMITS} from './world-archive.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwAccelerationExactNumber,nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwSegmentRelation,nwRoadCentreline,nwRoadSegmentLength,nwConstructRoadSplitPoint,nwValidateAreaShape,NW_GEOMETRY_LIMITS} from './world-geometry.js';
const NW_WATER_BAD_KEYS=new Set(['__proto__','constructor','prototype']);
function nwWaterDataFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Water data: '+message,{},'waters');}
function nwWaterUnicode(s){
 for(let i=0;i<s.length;i++){
  const c=s.charCodeAt(i);
  if(c>=0xd800&&c<=0xdbff){const n=s.charCodeAt(++i);if(!(n>=0xdc00&&n<=0xdfff))nwWaterDataFail('unpaired surrogate');}
  else if(c>=0xdc00&&c<=0xdfff)nwWaterDataFail('unpaired surrogate');
 }
 return s;
}
export function nwOwnWaterData(value,m){
 if(!nwIsNativeWorkMeter(m))nwWaterDataFail('native meter required');
 let count=0,size=0;const seen=new Set(),encoder=new TextEncoder();
 const charge=(value)=>{const bytes=encoder.encode(value).length;m.spend(Math.max(1,Math.ceil(bytes/64)));size+=bytes;if(size>NW_ARCHIVE_LIMITS.bytes)nwWaterDataFail('file byte limit','RESOURCE_EXHAUSTED');};
 function copy(v,depth){
  m.spend();if(++count>NW_ARCHIVE_LIMITS.values||depth>NW_ARCHIVE_LIMITS.depth)nwWaterDataFail('output depth or value limit','RESOURCE_EXHAUSTED');
  if(v===null||typeof v==='boolean'){charge(JSON.stringify(v));return v;}
  if(typeof v==='number'){if(!Number.isFinite(v)||Object.is(v,-0))nwWaterDataFail('invalid number');charge(JSON.stringify(v));return v;}
  if(typeof v==='string'){nwWaterUnicode(v);if(v.length>NW_ARCHIVE_LIMITS.token||JSON.stringify(v).length>NW_ARCHIVE_LIMITS.token)nwWaterDataFail('string token limit','RESOURCE_EXHAUSTED');charge(JSON.stringify(v));return v;}
  if(!v||typeof v!=='object'||!(Array.isArray(v)?Object.getPrototypeOf(v)===Array.prototype:[Object.prototype,null].includes(Object.getPrototypeOf(v))))nwWaterDataFail('plain data required');
  if(seen.has(v))nwWaterDataFail('cyclic data');seen.add(v);
  const array=Array.isArray(v),keys=Reflect.ownKeys(v),out=array?[]:{};charge(array?'[]':'{}');
  if(array&&(keys.length!==v.length+1||keys.some(k=>k!=='length'&&(typeof k!=='string'||! /^(0|[1-9][0-9]*)$/.test(k)||Number(k)>=v.length))))nwWaterDataFail('dense array required');
  const names=array?keys.filter(k=>k!=='length'):keys;
  if(!array)names.sort((a,b)=>{m.spend();if(typeof a!=='string'||typeof b!=='string')nwWaterDataFail('string keys required');return a<b?-1:a>b?1:0;});
  for(const [index,key] of names.entries()){m.spend();if(index)charge(',');if(!array&&typeof key==='string')charge(JSON.stringify(key)+':');if(typeof key!=='string'||NW_WATER_BAD_KEYS.has(key))nwWaterDataFail('unsafe key');nwWaterUnicode(key);if(JSON.stringify(key).length>NW_ARCHIVE_LIMITS.token)nwWaterDataFail('key token limit');const d=Object.getOwnPropertyDescriptor(v,key);if(!d||!d.enumerable||!Object.hasOwn(d,'value'))nwWaterDataFail('accessor or hidden property');out[key]=copy(d.value,depth+1);}
  seen.delete(v);return out;
 }
 return copy(value,0);
}
const nwWaterExact=nwAccelerationExactNumber;
function nwWaterFail(message,ids=[]){throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Royal Waters: '+message,{affectedRecordIds:ids.slice(0,32)},'waters');}
function nwWaterNear(p,a,b,r,m){
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);const px=nwWaterExact(p.x)-nwWaterExact(a.x),py=nwWaterExact(p.y)-nwWaterExact(a.y),vx=nwWaterExact(b.x)-nwWaterExact(a.x),vy=nwWaterExact(b.y)-nwWaterExact(a.y),rr=nwWaterExact(r)**2n,len=vx*vx+vy*vy,dot=px*vx+py*vy;
 if(!len||dot<=0n)return px*px+py*py<rr;
 if(dot>=len){const x=nwWaterExact(p.x)-nwWaterExact(b.x),y=nwWaterExact(p.y)-nwWaterExact(b.y);return x*x+y*y<rr;}
 const cross=vx*py-vy*px;return cross*cross<rr*len;
}
function nwWaterSegmentsNear(a,b,c,d,r,m){if(a.x===b.x&&a.y===b.y)return nwWaterNear(a,c,d,r,m);return nwSegmentRelation(a,b,c,d,m)!=='disjoint'||nwWaterNear(a,c,d,r,m)||nwWaterNear(b,c,d,r,m)||nwWaterNear(c,a,b,r,m)||nwWaterNear(d,a,b,r,m);}
// Existing road physical envelope: swept discs, round caps and joins.
// Strict comparison distinguishes zero-area tangency from wet overlap.
export function nwWaterCorridorOverlaps(points,radius,polygons,m){
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i];
  if(nwGeometryPointLocation(a,polygons,m)!=='outside'||nwGeometryPointLocation(b,polygons,m)!=='outside')return true;
  for(const p of polygons)for(const ring of [p.outer,...p.holes])for(let j=0;j<ring.length;j++)if(nwWaterSegmentsNear(a,b,ring[j],ring[(j+1)%ring.length],radius,m))return true;
 }return false;
}
function nwWaterStation(points,d,m){
 if(d===0)return points[0];let remaining=d;
 for(let i=1;i<points.length;i++){m.spend();const a=points[i-1],b=points[i],length=nwRoadSegmentLength(a,b);if(remaining===length)return b;if(remaining<length){const result=nwConstructRoadSplitPoint(a,b,remaining,m);if(!result)nwWaterFail('nwWaterStation not representable');return result.p;}remaining-=length;}
 nwWaterFail('nwWaterStation outside carrier');
}
function nwWaterLength(points,m){let n=0;for(let i=1;i<points.length;i++){m.spend();n+=nwRoadSegmentLength(points[i-1],points[i]);}return n;}
function nwWaterSlice(points,from,to,m){
 const lo=Math.min(from,to),hi=Math.max(from,to),result=[nwWaterStation(points,lo,m)];let distance=0;
 for(let i=1;i<points.length;i++){m.spend();distance+=nwRoadSegmentLength(points[i-1],points[i]);if(distance>lo&&distance<hi)result.push(points[i]);}
 result.push(nwWaterStation(points,hi,m));return from<to?result:result.reverse();
}
export function nwWaterLocation(point,bodies,m){let contact=false;for(const body of bodies){m.spend();const loc=nwGeometryPointLocation(point,body.geometry.polygons,m);if(loc==='inside')return 'wet';if(loc==='boundary')contact=true;}return contact?'shoreline':'dry';}
export function nwValidateWaterPhysical(project,m){
 if(!nwIsNativeWorkMeter(m))nwWaterFail('native work meter required');
 const es=new Map(),waters=[],bridges=[],carriers=new Map(),buildings=[],junctionRadii=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody')waters.push(e);else if(e.kind==='bridgeSpan')bridges.push(e);else if(e.kind==='building')buildings.push(e);}
 for(const e of es.values()){m.spend();if(e.kind==='road'||e.kind==='accessPath'){const points=e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;carriers.set(e.id,{entity:e,points,length:nwWaterLength(points,m),coverage:[]});if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();junctionRadii.set(id,Math.max(junctionRadii.get(id)??0,e.payload.width/2));}}}
 for(const body of waters){
  for(const building of buildings){m.spend();const loc=nwClassifyOccupiedArea(nwGeometryWorldPolygons(building,m),body.geometry.polygons,m);if(loc==='contained'||loc==='partial-overlap')nwWaterFail('building overlaps water',[building.id,body.id]);}
  for(const e of es.values())if(e.kind==='junction'){
   // A junction footprint is the union of incident corridor endpoint discs.
   m.spend();const radius=junctionRadii.get(e.id)??0;
   const p=e.geometry.position;if(nwWaterLocation(p,[body],m)==='wet'||radius>0&&nwWaterCorridorOverlaps([p,p],radius,body.geometry.polygons,m))nwWaterFail('wet junction unsupported',[e.id,body.id]);
  }
 }
 for(const bridge of bridges){
  let prior=null;const width=bridge.payload.deckWidth;
  for(const interval of bridge.geometry.intervals){
   m.spend();const c=carriers.get(interval.carrierId);if(!c)nwWaterFail('missing or wrong-kind bridge carrier',[bridge.id,interval.carrierId]);
   const {fromDistance:from,toDistance:to}=interval;if(from>c.length||to>c.length)nwWaterFail('nwWaterStation outside carrier',[bridge.id,c.entity.id]);if(width<c.entity.payload.width)nwWaterFail('deck narrower than carrier',[bridge.id,c.entity.id]);
   const pts=nwWaterSlice(c.points,from,to,m),first=pts[0],last=pts.at(-1);
   if(prior){
    if(prior.point.x!==first.x||prior.point.y!==first.y)nwWaterFail('discontinuous bridge chain',[bridge.id]);
    // First foundation supports shared road junctions; mixed carrier-chain
    // connections need an explicit provider-port contract before activation.
    const endpoint=(e,d)=>e.kind==='road'?(d===0?e.payload.startId:d===carriers.get(e.id).length?e.payload.endId:null):null;
    const previous=endpoint(prior.carrier,prior.distance),next=endpoint(c.entity,from);
    if(!previous||previous!==next)nwWaterFail('bridge chain lacks an explicit shared junction',[bridge.id]);
   }
   // Each supported chain join is dry; wet junctions are deferred.
   for(const body of waters){m.spend();if(nwWaterCorridorOverlaps([first,first],width/2,body.geometry.polygons,m)||nwWaterCorridorOverlaps([last,last],width/2,body.geometry.polygons,m))nwWaterFail('wet bridge abutment or join',[bridge.id,body.id]);}
   for(const building of buildings){m.spend();if(nwWaterCorridorOverlaps(pts,width/2,nwGeometryWorldPolygons(building,m),m))nwWaterFail('bridge deck overlaps building',[bridge.id,building.id]);}
   c.coverage.push([Math.min(from,to),Math.max(from,to)]);prior={point:last,carrier:c.entity,distance:to};
  }
 }
 for(const c of carriers.values()){
  c.coverage.sort((a,b)=>{m.spend();return a[0]-b[0]||a[1]-b[1];});let start=0;const gaps=[];
  for(const [lo,hi]of c.coverage){m.spend();if(lo>start)gaps.push([start,lo]);start=Math.max(start,hi);}if(start<c.length)gaps.push([start,c.length]);
  for(const [from,to]of gaps){const pts=nwWaterSlice(c.points,from,to,m);for(const body of waters){m.spend();if(nwWaterCorridorOverlaps(pts,c.entity.payload.width/2,body.geometry.polygons,m))nwWaterFail('unbridged wet corridor',[c.entity.id,body.id]);}}
 }
 return Object.freeze({stage:'water-laws',validationOnly:true,waterBodies:waters.length,bridgeSpans:bridges.length,work:m.snapshot()});
}
function nwRiverBankFail(message){throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Royal river banks: '+message,{},'waters');}
export function nwConstructRiverBanks(route,width,m=nwCreateStructureMeter()){
 if(!nwIsNativeWorkMeter(m))nwRiverBankFail('native meter required');const points=nwOwnWaterData(route,m);
 if(!Array.isArray(points)||points.length<2||points.length>NW_LIMITS.path||2*points.length>NW_LIMITS.vertices)nwRiverBankFail('route exceeds existing path or bank vertex bounds');
 if(!Number.isFinite(width)||Object.is(width,-0)||width<.01||width>NW_LIMITS.coordinate)nwRiverBankFail('width range');
 for(const p of points){m.spend();if(!p||Object.keys(p).sort().join('|')!=='x|y'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)nwRiverBankFail('route coordinate');}
 const dirs=[];for(let i=1;i<points.length;i++){m.spend();const x=points[i].x-points[i-1].x,y=points[i].y-points[i-1].y,length=Math.hypot(x,y);if(length<.01)nwRiverBankFail('short route segment');dirs.push({x:x/length,y:y/length,length});}
 function bank(side){return points.map((p,i)=>{
  m.spend();const a=dirs[Math.max(0,i-1)],b=dirs[Math.min(i,dirs.length-1)],r=side*width/2;
  if(i===0||i===points.length-1)return {x:p.x-a.y*r,y:p.y+a.x*r};
  const cross=a.x*b.y-a.y*b.x,dot=a.x*b.x+a.y*b.y;
  if(cross===0){if(dot<=0)nwRiverBankFail('reversing route');return {x:p.x-a.y*r,y:p.y+a.x*r};}
  // Intersect the two offset support lines; finite miter joins and flat caps.
  const dx=(-b.y+a.y)*r,dy=(b.x-a.x)*r,t=(dx*b.y-dy*b.x)/cross;
  if(!Number.isFinite(t)||Math.abs(t)>Math.min(a.length,b.length))nwRiverBankFail('bend consumes adjacent segment; widen bend or reduce width');
  return {x:p.x-a.y*r+t*a.x,y:p.y+a.x*r+t*a.y};
 });}
 const clean=p=>({x:p.x===0?0:p.x,y:p.y===0?0:p.y}),geometry={kind:'area',z:0,polygons:[{outer:[...bank(-1),...bank(1).reverse()].map(clean),holes:[]}]};
 nwValidateAreaShape({geometry},m);return geometry;
}

// Royal Waters: active F physical laws and bounded river-bank construction.
import {NW_TRANSLATION_MAX} from './world-primitives.js';
import {nwValidateRoadAccessContact} from './world-relationships.js';
import {NW_LIMITS,nwCreateStructureMeter,nwIsNativeWorkMeter} from './world-structure.js';
import {NW_ARCHIVE_LIMITS} from './world-archive.js';
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwAccelerationExactNumber,nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwSegmentRelation,nwRoadCentreline,nwValidateRoadCorridorContact,nwRoadTerminalDegrees,nwRoadSegmentLength,nwConstructRoadSplitPoint,nwValidateAreaShape,NW_GEOMETRY_LIMITS} from './world-geometry.js';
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
// Conservative broad phase only. Widen binary64 bounds by eight rounding
// units before rejecting a pair; exact predicates still decide every contact.
// Valid polygon holes are inside their outer ring and cannot enlarge bounds.
function nwWaterBounds(points,m){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of points){m.spend();minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
 return {minX,minY,maxX,maxY};
}
function nwWaterBoxesMeet(a,b,r,m){
 m.spend();const pad=(Math.max(Math.abs(a.minX),Math.abs(a.minY),Math.abs(a.maxX),Math.abs(a.maxY),Math.abs(b.minX),Math.abs(b.minY),Math.abs(b.maxX),Math.abs(b.maxY))+Math.abs(r)+1)*Number.EPSILON*8;
 return a.maxX+r+pad>=b.minX&&b.maxX+r+pad>=a.minX&&a.maxY+r+pad>=b.minY&&b.maxY+r+pad>=a.minY;
}
function nwWaterAreasMayMeet(a,b,m){
 const boxes=b.map(p=>{m.spend();return nwWaterBounds(p.outer,m);});
 for(const p of a){m.spend();const box=nwWaterBounds(p.outer,m);for(const other of boxes)if(nwWaterBoxesMeet(box,other,0,m))return true;}return false;
}
// Existing road physical envelope: swept discs, round caps and joins.
// Strict comparison distinguishes zero-area tangency from wet overlap.
export function nwWaterCorridorOverlaps(points,radius,polygons,m){
 const boxes=polygons.map(p=>{m.spend();return nwWaterBounds(p.outer,m);});
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i],box=nwWaterBounds([a,b],m);
  for(let k=0;k<polygons.length;k++){
   m.spend();if(!nwWaterBoxesMeet(box,boxes[k],radius,m))continue;const p=polygons[k];
   if(nwGeometryPointLocation(a,[p],m)!=='outside'||nwGeometryPointLocation(b,[p],m)!=='outside')return true;
   for(const ring of [p.outer,...p.holes])for(let j=0;j<ring.length;j++)if(nwWaterSegmentsNear(a,b,ring[j],ring[(j+1)%ring.length],radius,m))return true;
  }
 }return false;
}
// Endpoint witnesses may be serialized by either browser's norm evaluation.
// Recognize exact independently computed terminal sums, never a distance band.
// Interior anchors remain untouched; the represented endpoint is always exact.
function nwWaterTerminal(points,d,m){
 let canonical=0,direct=0,scaled=0;
 for(let k=1;k<points.length;k++){m.spend(2);const x=points[k].x-points[k-1].x,y=points[k].y-points[k-1].y,h=Math.max(Math.abs(x),Math.abs(y));canonical+=nwRoadSegmentLength(points[k-1],points[k]);direct+=Math.sqrt(x*x+y*y);scaled+=h===0?0:h*Math.sqrt((x/h)**2+(y/h)**2);}
 return d===canonical||d===direct||d===scaled;
}
function nwWaterStation(points,d,m){
 if(d===0)return points[0];if(nwWaterTerminal(points,d,m))return points.at(-1);let prefix=0;
 // Use the same canonical cumulative sums as carrier length and slicing.
 // Repeated subtraction can put the exact terminal station beyond the last
 // segment after a translated bend. No tolerance, clamp or anchor rewrite.
 for(let i=1;i<points.length;i++){m.spend();const a=points[i-1],b=points[i],end=prefix+nwRoadSegmentLength(a,b);if(d===end)return b;if(d<end){const result=nwConstructRoadSplitPoint(a,b,d-prefix,m);if(!result)nwWaterFail('bridge station not representable');return result.p;}prefix=end;}
 nwWaterFail('bridge station outside carrier');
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
 for(const e of es.values()){m.spend();if(e.kind==='road'||e.kind==='accessPath'){const points=e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;carriers.set(e.id,{entity:e,points,length:nwWaterLength(points,m),bounds:nwWaterBounds(points,m),coverage:[]});if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();junctionRadii.set(id,Math.max(junctionRadii.get(id)??0,e.payload.width/2));}}}
 for(const body of waters){
  for(const building of buildings){m.spend();const polygons=nwGeometryWorldPolygons(building,m);if(!nwWaterAreasMayMeet(polygons,body.geometry.polygons,m))continue;const loc=nwClassifyOccupiedArea(polygons,body.geometry.polygons,m);if(loc==='contained'||loc==='partial-overlap')nwWaterFail('building overlaps water',[building.id,body.id]);}
  for(const e of es.values())if(e.kind==='junction'){
   // A junction footprint is the union of incident corridor endpoint discs.
   m.spend();const radius=junctionRadii.get(e.id)??0;
   const p=e.geometry.position;if(radius===0&&nwWaterLocation(p,[body],m)==='wet')nwWaterFail('wet junction requires an incident bridge-covered road',[e.id,body.id]);
  }
 }
 const waterBoxes=[];for(const body of waters)for(const p of body.geometry.polygons){m.spend();waterBoxes.push(nwWaterBounds(p.outer,m));}
 const approachDegrees=bridges.length?nwRoadTerminalDegrees(es,m):null;
 for(const bridge of bridges){
  let prior=null;const width=bridge.payload.deckWidth;if(width<NW_GEOMETRY_LIMITS.edge)nwWaterFail('deck width below numerical floor',[bridge.id]);
  const declared=new Set();for(const i of bridge.geometry.intervals){m.spend();if(declared.has(i.carrierId))nwWaterFail('bridge chain repeats a carrier',[bridge.id,i.carrierId]);declared.add(i.carrierId);}
  for(const interval of bridge.geometry.intervals){
   m.spend();const c=carriers.get(interval.carrierId);if(!c)nwWaterFail('missing or wrong-kind bridge carrier',[bridge.id,interval.carrierId]);
   const {fromDistance:from,toDistance:to}=interval;if(from>c.length&&!nwWaterTerminal(c.points,from,m)||to>c.length&&!nwWaterTerminal(c.points,to,m))nwWaterFail('bridge station outside carrier',[bridge.id,c.entity.id]);if(width<c.entity.payload.width)nwWaterFail('deck narrower than carrier',[bridge.id,c.entity.id]);
   const pts=nwWaterSlice(c.points,from,to,m),deckBounds=nwWaterBounds(pts,m),first=pts[0],last=pts.at(-1);
   if(prior){
    if(prior.point.x!==first.x||prior.point.y!==first.y)nwWaterFail('discontinuous bridge chain',[bridge.id]);
    // First foundation supports shared road junctions; mixed carrier-chain
    // connections need an explicit provider-port contract before activation.
    const endpoint=(e,d)=>e.kind==='road'?(d===0?e.payload.startId:d===carriers.get(e.id).length||nwWaterTerminal(carriers.get(e.id).points,d,m)?e.payload.endId:null):null;
    const previous=endpoint(prior.carrier,prior.distance),next=endpoint(c.entity,from);
    if(!previous||previous!==next)nwWaterFail('bridge chain lacks an explicit shared junction',[bridge.id]);
   }
   // A wet interval end is legal only at the actual carrier terminal.
   // Every incident road/path still proves its own complete wet coverage.
   for(const body of waters){m.spend();if(from!==0&&!nwWaterTerminal(c.points,from,m)&&nwWaterCorridorOverlaps([first,first],width/2,body.geometry.polygons,m)||to!==0&&!nwWaterTerminal(c.points,to,m)&&nwWaterCorridorOverlaps([last,last],width/2,body.geometry.polygons,m))nwWaterFail('wet bridge abutment inside carrier; extend to its endpoint or dry land',[bridge.id,c.entity.id,body.id]);}
   for(const building of buildings){m.spend();if(nwWaterCorridorOverlaps(pts,width/2,nwGeometryWorldPolygons(building,m),m))nwWaterFail('bridge deck overlaps building',[bridge.id,building.id]);}
   // A deck cannot borrow the carrier's narrower collision envelope. Exact
   // swept-corridor checks protect unrelated roads and pedestrian infrastructure.
   // Dry shared road junctions require the original exact contact proof.
   // A branch never borrows coverage over water from the crossing's deck.
   for(const other of carriers.values()){
    m.spend();if(declared.has(other.entity.id)||!nwWaterBoxesMeet(deckBounds,other.bounds,(width+other.entity.payload.width)/2,m))continue;let contact=false;
    for(let a=1;a<pts.length&&!contact;a++)for(let b=1;b<other.points.length;b++){m.spend();if(nwWaterSegmentsNear(pts[a-1],pts[a],other.points[b-1],other.points[b],(width+other.entity.payload.width)/2,m)){contact=true;break;}}
    if(!contact)continue;
    // A dry junction can connect the actual carrier route and a branch. Prove
    // the complete widened carrier against its neighbor with the original
    // exact road-contact law; coordinate coincidence or a nearby deck is not
    // a connection, and disconnected recontact/acute overlap still refuses.
    const shared=c.entity.kind==='road'&&other.entity.kind==='road'?[c.entity.payload.startId,c.entity.payload.endId].filter(id=>id===other.entity.payload.startId||id===other.entity.payload.endId):[];
    if(shared.length===1){nwValidateRoadCorridorContact({...c.entity,payload:{...c.entity.payload,width}},other.entity,es,m,approachDegrees);continue;}
    if(c.entity.kind==='road'&&other.entity.kind==='accessPath'&&width<=c.entity.payload.width){
     let terminal=null;for(const relation of project.world.relations){m.spend();if(relation.kind==='connection'&&relation.sourceId===other.entity.id&&relation.targetId===c.entity.id){terminal=relation;break;}}
     if(terminal){nwValidateRoadAccessContact(other.entity,c.entity,terminal,es,m);continue;}
    }
    nwWaterFail('bridge deck conflicts with unrelated carrier; declare only a supported continuous route',[bridge.id,other.entity.id]);
   }
   const coverageFrom=nwWaterTerminal(c.points,from,m)?c.length:from,coverageTo=nwWaterTerminal(c.points,to,m)?c.length:to;
   c.coverage.push([Math.min(coverageFrom,coverageTo),Math.max(coverageFrom,coverageTo)]);prior={point:last,carrier:c.entity,distance:to};
  }
 }
 for(const c of carriers.values()){
  if(!waterBoxes.some(box=>nwWaterBoxesMeet(c.bounds,box,c.entity.payload.width/2,m)))continue;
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

// RW-03 bridge commands share the original host's Review, consent, replay and history.
import {nwPlanAddresses} from './world-structure.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import {nwValidateRelationships} from './world-relationships.js';
import {nwStageBridgeRoad,nwStageAutomaticRoad,nwStageAutomaticRoadCrossroads,nwValidateBridgeRoad,nwReserveRoadEdit,nwBuildRoadEdit} from './world-road-edit.js';
import {nwStageBridgeWater} from './world-land.js';
const NW_BRIDGE_OPERATIONS=['bridge-create','bridge-reshape','bridge-retire','crossing-create','water-crossing','automatic-crossing','bridge-customize','water-translate','bridge-end-adjust','bridge-carrier-retire'];
export function nwIsBridgeIntent(q){return NW_BRIDGE_OPERATIONS.includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value);}
function nwBridgeFail(s,code='INVALID_INPUT',ids=[]){throw new NwDiagnosticError(code,'Royal Bridges: '+s,{affectedRecordIds:ids.slice(0,32)},'waters');}
function nwBridgeFields(q,keys){if(!q||Array.isArray(q)||Object.keys(q).sort().join('|')!==[...keys].sort().join('|'))nwBridgeFail('exact command fields required');}
const NW_BRIDGE_APPEARANCES=['wood','stone','iron'];
function nwBridgeDimensions(q){if(Object.hasOwn(q,'appearance')&&!NW_BRIDGE_APPEARANCES.includes(q.appearance))nwBridgeFail('unsupported bridge appearance');if(typeof q.name!=='string'||!q.name.trim()||q.name.length>256||!Number.isFinite(q.deckWidth)||q.deckWidth<.01||q.deckWidth>NW_LIMITS.coordinate)nwBridgeFail('name and positive bounded deck width required');}
function nwBridgeInterval(i){nwBridgeFields(i,['carrierId','fromDistance','toDistance']);if(typeof i.carrierId!=='string'||!i.carrierId||![i.fromDistance,i.toDistance].every(x=>Number.isFinite(x)&&x>=0&&x<=NW_LIMITS.coordinate*NW_LIMITS.path)||i.fromDistance===i.toDistance)nwBridgeFail('finite distinct metre stations and carrier required');return i;}
function nwBridgeNormalizeOwned(q,m){
 if(!q||typeof q!=='object'||Array.isArray(q))nwBridgeFail('plain bridge command required');
 if(q.operation==='water-translate'){nwBridgeFields(q,['operation','targetId','dx','dy']);if(typeof q.targetId!=='string'||!q.targetId||![q.dx,q.dy].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_TRANSLATION_MAX)||!q.dx&&!q.dy)nwBridgeFail('water identity and nonzero bounded movement required');return q;}
 if(q.operation==='automatic-crossing'){nwBridgeFields(q,['operation','edit']);if(!q.edit||!['road-draw','path-create','container-create','container-reshape'].includes(q.edit.operation))nwBridgeFail('supported road, path or water edit required');if(q.edit.operation==='path-create'){nwBridgeFields(q.edit,['operation','points','width']);nwBridgeNormalizeOwned({operation:'crossing-create',carrier:{kind:'accessPath',points:q.edit.points,width:q.edit.width},spans:[{fromDistance:0,toDistance:1,name:'Footbridge',deckWidth:q.edit.width}]},m);}return q;}
 if(q.operation==='bridge-customize'){const keys=Object.keys(q);nwBridgeFields(q,['operation','targetId',...['appearance','deckWidth','length'].filter(k=>Object.hasOwn(q,k))]);if(keys.length<3||typeof q.targetId!=='string'||!q.targetId)nwBridgeFail('bridge and at least one adjustment required');if(Object.hasOwn(q,'appearance')&&!NW_BRIDGE_APPEARANCES.includes(q.appearance))nwBridgeFail('unsupported bridge appearance');for(const k of ['deckWidth','length'])if(Object.hasOwn(q,k)&&(!Number.isFinite(q[k])||q[k]<.01||q[k]>(k==='length'?NW_LIMITS.coordinate*NW_LIMITS.path:NW_LIMITS.coordinate)))nwBridgeFail('positive bounded bridge dimensions required');return q;}
 if(q.operation==='bridge-end-adjust'){nwBridgeFields(q,['operation','targetId','intervalIndex','end','distance']);if(typeof q.targetId!=='string'||!q.targetId||!Number.isSafeInteger(q.intervalIndex)||q.intervalIndex<0||q.intervalIndex>=NW_LIMITS.path||!['start','end'].includes(q.end)||!Number.isFinite(q.distance)||q.distance<0||q.distance>NW_LIMITS.coordinate*NW_LIMITS.path)nwBridgeFail('bounded bridge section end required');return q;}
 if(q.operation==='bridge-carrier-retire'){nwBridgeFields(q,['operation','targetId']);if(typeof q.targetId!=='string'||!q.targetId)nwBridgeFail('carrier identity required');return q;}
 if(q.operation==='bridge-retire'){nwBridgeFields(q,['operation','targetId']);if(typeof q.targetId!=='string'||!q.targetId)nwBridgeFail('bridge identity required');return q;}
 if(q.operation==='bridge-create'||q.operation==='bridge-reshape'){
  nwBridgeFields(q,['operation',...(q.operation==='bridge-reshape'?['targetId']:[]),'intervals','name','deckWidth',...(Object.hasOwn(q,'appearance')?['appearance']:[])]);nwBridgeDimensions(q);
  if(q.operation==='bridge-reshape'&&(typeof q.targetId!=='string'||!q.targetId))nwBridgeFail('bridge identity required');
  if(!Array.isArray(q.intervals)||!q.intervals.length||q.intervals.length>NW_LIMITS.path)nwBridgeFail('bounded interval chain required');for(const i of q.intervals){m.spend();nwBridgeInterval(i);}return q;
 }
 if(q.operation==='crossing-create'){
  nwBridgeFields(q,['operation','carrier','spans']);const c=q.carrier;
  nwBridgeFields(c,['kind',c?.kind==='road'?'nodes':'points','width']);if(!['road','accessPath'].includes(c.kind)||!Number.isFinite(c.width)||c.width<.01||c.width>NW_LIMITS.coordinate)nwBridgeFail('road or pedestrian carrier with positive width required');
  const rows=c.kind==='road'?c.nodes:c.points;if(!Array.isArray(rows)||rows.length<2||rows.length>(c.kind==='road'?2:NW_LIMITS.path))nwBridgeFail('two road approaches or bounded pedestrian route required');
  for(const pt of rows){m.spend();if(c.kind==='road'&&Object.keys(pt).join('|')==='junctionId'){if(typeof pt.junctionId!=='string'||!pt.junctionId)nwBridgeFail('junction identity required');continue;}nwBridgeFields(pt,['x','y']);if(![pt.x,pt.y].every(x=>Number.isFinite(x)&&Math.abs(x)<=NW_LIMITS.coordinate))nwBridgeFail('bounded XY coordinates required');}
  if(!Array.isArray(q.spans)||!q.spans.length||q.spans.length>NW_LIMITS.path)nwBridgeFail('explicit bounded spans required');
  for(const s of q.spans){m.spend();nwBridgeFields(s,['fromDistance','toDistance','name','deckWidth']);nwBridgeDimensions(s);nwBridgeInterval({carrierId:'new',fromDistance:s.fromDistance,toDistance:s.toDistance});}return q;
 }
 if(q.operation==='water-crossing'){
  nwBridgeFields(q,['operation','water','bridges']);if(!Array.isArray(q.bridges)||!q.bridges.length||q.bridges.length>NW_LIMITS.path)nwBridgeFail('explicit bridge changes required');
  for(const b of q.bridges){m.spend();if(!['bridge-create','bridge-reshape'].includes(b?.operation))nwBridgeFail('only explicit bridge creation or adjustment supported');nwBridgeNormalizeOwned(b,m);}return q;
 }
 nwBridgeFail('unsupported command','UNSUPPORTED_CAPABILITY');
}
export function nwNormalizeBridgeIntent(q,m=nwCreateStructureMeter()){return nwBridgeNormalizeOwned(nwOwnWaterData(q,m),m);}
function nwBridgeEq(a,b,m){
 m.spend();if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)||Array.isArray(a)&&a.length!==b.length)return false;
 // Reconstructed proposals share unchanged immutable records with the accepted
 // base. Compare every changed field and ordered JSON key, without serializing
 // the complete unchanged city twice. No candidate-owned equality receipt.
 const x=Object.keys(a),y=Object.keys(b);m.spend(1+x.length+y.length);
 if(x.length!==y.length)return false;
 for(let k=0;k<x.length;k++){m.spend(1+Math.ceil((x[k].length+y[k].length)/32));if(x[k]!==y[k]||!nwBridgeEq(a[x[k]],b[y[k]],m))return false;}return true;
}
function nwBridgeRecord(id,i,prior=null,entities=null,m=null){
 const intervals=entities?i.intervals.map(a=>{m.spend();let previous=null;for(const p of prior?.geometry.intervals??[]){m.spend();if(p.carrierId===a.carrierId)previous=p;}const carrier=entities.get(a.carrierId),points=carrier.kind==='road'?nwRoadCentreline(carrier,entities):carrier.geometry.points;
  const portable=(d,key)=>{if(d===0||previous?.[key]===d||!nwWaterTerminal(points,d,m))return d;let sum=0;for(let k=1;k<points.length;k++){m.spend();const x=points[k].x-points[k-1].x,y=points[k].y-points[k-1].y;sum+=Math.sqrt(x*x+y*y);}return sum;};return {...a,fromDistance:portable(a.fromDistance,'fromDistance'),toDistance:portable(a.toDistance,'toDistance')};}):i.intervals;
 return {...(prior??{id,kind:'bridgeSpan',origin:'authored'}),geometry:{kind:'carrierIntervals',intervals},payload:{...(prior?.payload??{}),name:i.name,deckWidth:i.deckWidth,...(Object.hasOwn(i,'appearance')?{appearance:i.appearance}:{})}};
}
function nwBridgeScope(base,i,m,source=null,capture=null){
 const w=base.world,es=source?.entities??new Map();if(!source)for(const e of w.entities){m.spend();es.set(e.id,e);}const authority=source?.authority??nwCreateAuthority(w,m);
 if(capture)capture.entities=es;
 const prior=i.operation==='bridge-create'?null:es.get(i.targetId);
 if(i.operation!=='bridge-create'&&prior?.kind!=='bridgeSpan')nwBridgeFail('select a bridge');
 if(prior){nwRequireAuthority(authority,{id:prior.id,actor:'manual',action:i.operation==='bridge-retire'?'retire':'reshape'},{guard:true});if(i.operation==='bridge-retire')for(const r of [...w.policies.rules,...w.policies.locks]){m.spend();if(r.targetId===prior.id)nwBridgeFail('bridge policy retirement needs explicit reconciliation','AUTHORITY_RESTRICTION',[prior.id]);}}
 const ids=new Set([...(prior?.geometry.intervals??[]),...(i.intervals??[])].map(x=>x.carrierId));
 for(const id of ids){m.spend();if(!['road','accessPath'].includes(es.get(id)?.kind))nwBridgeFail('missing or wrong-kind bridge carrier','INVALID_INPUT',[id]);nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'},{guard:true});}
 if(!prior){const scopes=new Set();for(const e of w.entities){m.spend();if(['region','settlement'].includes(e.kind))scopes.add(e.id);}for(const r of w.policies.rules){m.spend();if(scopes.has(r.targetId)&&r.action==='create'&&r.decision==='deny')nwBridgeFail('creation scope permission unresolved','AUTHORITY_RESTRICTION',[r.targetId]);}for(const r of w.policies.locks){m.spend();if(scopes.has(r.targetId)&&r.aspect==='existence')nwBridgeFail('protected creation scope','AUTHORITY_RESTRICTION',[r.targetId]);}}
 return prior;
}
// Stages return detached records only. Every builder and verifier below validates
// the complete final city, using the same incoming meter without resetting it.
function nwBridgeStage(base,request,m,source=null){
 const i=nwNormalizeBridgeIntent(request,m),w=base.world;
 if(i.operation==='water-translate'){
  const water=w.entities.find(e=>{m.spend();return e.id===i.targetId;});if(water?.kind!=='waterBody')nwBridgeFail('select a river, lake or ocean');
  nwRequireAuthority(nwCreateAuthority(w,m),{id:water.id,actor:'manual',action:'translate'},{guard:true});
  const ring=points=>points.map(p=>{m.spend();return {x:p.x+i.dx||0,y:p.y+i.dy||0};}),polygons=water.geometry.polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};});
  const r=nwAutomaticBridgeStage(base,{operation:'automatic-crossing',edit:{operation:'container-reshape',targetId:water.id,polygons}},m);
  return {...r,intent:i,effects:r.effects.map(e=>{m.spend();return e.id===water.id?{...e,action:'translate'}:e;})};
 }
 if(i.operation==='automatic-crossing')return nwAutomaticBridgeStage(base,i,m);
 if(i.operation==='bridge-carrier-retire'){
  const carrier=w.entities.find(e=>{m.spend();return e.id===i.targetId;});if(!['road','accessPath'].includes(carrier?.kind))nwBridgeFail('select a road or free pedestrian carrier');
  let reservation=null;if(carrier.kind==='road')reservation=nwReserveRoadEdit(base,{operation:'road-retire',targetId:carrier.id},m);else{const authority=nwCreateAuthority(w,m);nwRequireAuthority(authority,{id:carrier.id,actor:'manual',action:'retire'},{guard:true});for(const r of w.relations){m.spend();if(r.sourceId===carrier.id||r.targetId===carrier.id)nwBridgeFail('served pedestrian carrier requires separate access reconciliation','RELATIONSHIP_CONFLICT',[carrier.id,r.id]);}for(const r of [...w.policies.rules,...w.policies.locks]){m.spend();if(r.targetId===carrier.id)nwBridgeFail('carrier retirement requires explicit policy reconciliation','AUTHORITY_RESTRICTION',[carrier.id]);}}
  const root={...base,world:{...w,entities:w.entities.filter(e=>{m.spend();return e.id!==carrier.id;})}},c=nwCompleteCarrierEdit(base,root,m);
  return {project:c.project,intent:i,effects:[{id:carrier.id,kind:carrier.kind,action:'retire',actor:'manual'},...c.effects],reservation:{root:reservation}};
 }
 if(i.operation==='bridge-end-adjust'){
  const e=w.entities.find(e=>{m.spend();return e.id===i.targetId;});if(e?.kind!=='bridgeSpan'||i.intervalIndex>=e.geometry.intervals.length)nwBridgeFail('select an existing bridge section');
  const prior=e.geometry.intervals,index=i.intervalIndex,a=prior[index],key=i.end==='start'?'fromDistance':'toDistance';if(i.distance===a[key])nwBridgeFail('no actual bridge end change');
  const intervals=prior.map((row,k)=>{m.spend();return k===index?{...row,[key]:i.distance}:row;}),internal=i.end==='start'?index>0:index<prior.length-1;
  if(!internal){const r=nwBridgeStage(base,{operation:'bridge-reshape',targetId:e.id,intervals,name:e.payload.name,deckWidth:e.payload.deckWidth},m);return {...r,intent:i};}
  // Only shorten one existing interval away from its explicit shared join.
  // Partition the existing route, never stretch a carrier or invent a crossing.
  const direction=Math.sign(a.toDistance-a.fromDistance);if(direction*(i.distance-a.fromDistance)<=0||direction*(a.toDistance-i.distance)<=0)nwBridgeFail('an internal end must shorten within its existing section','GEOMETRIC_CONFLICT',[e.id,a.carrierId]);
  for(const r of [...w.policies.rules,...w.policies.locks]){m.spend();if(r.targetId===e.id)nwBridgeFail('bridge separation requires explicit policy reconciliation','AUTHORITY_RESTRICTION',[e.id]);}
  for(const r of w.relations){m.spend();if(r.sourceId===e.id||r.targetId===e.id)nwBridgeFail('bridge separation requires explicit relationship reconciliation','AUTHORITY_RESTRICTION',[e.id,r.id]);}
  const cut=i.end==='start'?index:index+1,prefix=nwBridgeStage(base,{operation:'bridge-reshape',targetId:e.id,intervals:intervals.slice(0,cut),name:e.payload.name,deckWidth:e.payload.deckWidth},m),suffix=nwBridgeStage(prefix.project,{operation:'bridge-create',intervals:intervals.slice(cut),name:e.payload.name,deckWidth:e.payload.deckWidth,...(Object.hasOwn(e.payload,'appearance')?{appearance:e.payload.appearance}:{})},m),effect=suffix.effects[0];
  nwRequireAuthority(nwCreateAuthority(suffix.project.world,m),{...effect,actor:'automated'},{defaultAllowed:true,guard:true});
  const project={...suffix.project,world:{...suffix.project.world,entities:[...suffix.project.world.entities].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})}};
  return {project,intent:i,effects:[...prefix.effects,{...effect,actor:'automated'}],reservation:{steps:[prefix.reservation,suffix.reservation]}};
 }
 if(i.operation==='bridge-customize'){
  const e=w.entities.find(e=>{m.spend();return e.id===i.targetId;});if(e?.kind!=='bridgeSpan')nwBridgeFail('select a bridge');let intervals=e.geometry.intervals;
  if(Object.hasOwn(i,'length')){if(intervals.length!==1)nwBridgeFail('length control requires a single carrier span','UNSUPPORTED_CAPABILITY');const a=intervals[0];intervals=[{...a,toDistance:a.fromDistance+Math.sign(a.toDistance-a.fromDistance)*i.length}];}
  const r=nwBridgeStage(base,{operation:'bridge-reshape',targetId:e.id,intervals,name:e.payload.name,deckWidth:i.deckWidth??e.payload.deckWidth,...(Object.hasOwn(i,'appearance')?{appearance:i.appearance}:{})},m);return {...r,intent:i};
 }
 if(i.operation==='water-crossing'){
  const water=nwStageBridgeWater(base,i.water,m);let project=water.project;const effects=[...water.effects],steps=[water.reservation];
  for(const b of i.bridges){m.spend();const r=nwBridgeStage(project,b,m);project=r.project;effects.push(...r.effects);steps.push(r.reservation);}
  const seen=new Set();for(const e of effects){m.spend();if(seen.has(e.id))nwBridgeFail('each affected record must be declared once');seen.add(e.id);}return {project,intent:i,effects,reservation:{steps}};
 }
 if(i.operation==='crossing-create'){
  let project,effects,reservations=[],carrierId,created;
  if(i.carrier.kind==='road'){
   const r=nwStageBridgeRoad(base,{operation:'road-draw',nodes:i.carrier.nodes,width:i.carrier.width},m);project=r.project;effects=[...r.effects];reservations.push(r.reservation);created=r.created;carrierId=created.find(e=>e.kind==='road').id;
  }else{
   // Reuse bridge creation's conservative creation-scope guard on the new
   // carrier below; full native path and relationship laws run on the final city.
   const res=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,['path'],m);carrierId=res.addresses[0].id;
   const e={id:carrierId,kind:'accessPath',origin:'authored',geometry:{kind:'freePath',points:i.carrier.points.map(p=>{m.spend();return {...p,z:0};})},payload:{width:i.carrier.width,rights:'public'}};
   project={...base,world:{...w,entities:[...w.entities,e],allocation:res.allocation}};effects=[{id:carrierId,kind:'accessPath',action:'create',actor:'manual'}];reservations.push(res);
  }
  for(const s of i.spans){m.spend();const r=nwBridgeStage(project,{operation:'bridge-create',intervals:[{carrierId,fromDistance:s.fromDistance,toDistance:s.toDistance}],name:s.name,deckWidth:s.deckWidth},m);project=r.project;effects.push(...r.effects);reservations.push(r.reservation);}
  return {project,intent:i,effects,reservation:{steps:reservations},created};
 }
 const capture={},prior=nwBridgeScope(base,i,m,source,capture),create=i.operation==='bridge-create',retire=i.operation==='bridge-retire',res=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,create?['bridge']:[],m),id=create?res.addresses[0].id:prior.id,next=retire?null:nwBridgeRecord(id,i,prior,capture.entities,m);
 if(prior&&next&&nwBridgeEq(prior,next,m))nwBridgeFail('no actual bridge change');
 const entities=[];for(const e of w.entities){m.spend();if(e.id!==id)entities.push(e);else if(next)entities.push(next);}if(create)entities.push(next);
 return {project:{...base,world:{...w,entities,allocation:create?res.allocation:w.allocation}},intent:i,effects:[{id,kind:'bridgeSpan',action:create?'create':retire?'retire':'reshape',actor:'manual'}],reservation:res};
}
export function nwReserveBridge(base,i,m){return nwBridgeStage(base,i,m).reservation;}
export function nwBuildBridge(base,i,res,m){const r=nwBridgeStage(base,i,m);if(!nwBridgeEq(r.reservation,res,m))nwBridgeFail('reservation differs','INTERNAL_VERIFICATION_DEFECT');return {...r,evidence:r.created?nwValidateBridgeRoad(r.project,r.created,m):nwValidateRelationships(r.project,m)};}
export function nwVerifyBridgeDelta(base,after,i,res,reported,m){
 // Reconstruct from the actual accepted base and independently compare every
 // record, policy, relationship, allocation and reported effect. Validate the
 // actual supplied final city, rather than trusting construction evidence.
 const r=nwBridgeStage(base,i,m);if(!nwBridgeEq(r.reservation,res,m)||!nwBridgeEq(r.project,after,m)||!nwBridgeEq(r.effects,reported,m))nwBridgeFail('actual complete delta differs','INTERNAL_VERIFICATION_DEFECT');
 if(r.created)nwValidateBridgeRoad(after,r.created,m);else nwValidateRelationships(after,m);return r.effects;
}
export function nwBridgeDecks(entity,entities,m=nwCreateStructureMeter()){
 if(entity.kind!=='bridgeSpan')nwBridgeFail('bridge required');const out=[];
 for(const i of entity.geometry.intervals){m.spend();const c=entities.get(i.carrierId);if(!c)nwBridgeFail('missing bridge carrier');out.push({id:entity.id,appearance:entity.payload.appearance??'wood',points:nwWaterSlice(c.kind==='road'?nwRoadCentreline(c,entities):c.geometry.points,i.fromDistance,i.toDistance,m),width:entity.payload.deckWidth});}return out;
}

// Automatic authoring is a detached bounded constructor, never an admission
// exception. Broad boxes only propose stations; exact full-width predicates and
// complete independent final-city validation remain the acceptance authority.
function nwAutoBridgePoints(e,es){return e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;}
function nwAutoBridgeWet(points,width,waters,m){for(const b of waters){m.spend();if(nwWaterCorridorOverlaps(points,width/2,b.geometry.polygons,m))return true;}return false;}
function nwAutoBridgeExtent(points,width,waters,m,carrierId){
 const implicated=new Set([carrierId]);
 let distance=0,lo=Infinity,hi=-Infinity;const candidates=[0],length=nwWaterLength(points,m);
 for(let k=1;k<points.length;k++){
  m.spend();const a=points[k-1],b=points[k],len=nwRoadSegmentLength(a,b);candidates.push(distance,distance+len);
  for(const body of waters)for(const polygon of body.geometry.polygons){m.spend();if(!nwWaterCorridorOverlaps([a,b],width/2,[polygon],m))continue;
   implicated.add(body.id);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of polygon.outer){m.spend();minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}const r=width/2;let t0=0,t1=1;
   for(const [v,d,min,max] of [[a.x,b.x-a.x,minX-r,maxX+r],[a.y,b.y-a.y,minY-r,maxY+r]]){m.spend();if(d===0){if(v<min||v>max){t0=1;t1=0;break;}}else{const x=(min-v)/d,y=(max-v)/d;t0=Math.max(t0,Math.min(x,y));t1=Math.min(t1,Math.max(x,y));}}
   if(t0>t1)continue;const first=distance+t0*len,last=distance+t1*len;lo=Math.min(lo,first);hi=Math.max(hi,last);
   // A default approach allowance, not a legal shoreline setback. Existing
   // dimensional floor bounds construction; accepted tangency laws are unchanged.
   const margin=Math.max(width,NW_GEOMETRY_LIMITS.edge);candidates.push(Math.max(0,first-margin),Math.min(length,last+margin));
  }distance+=len;
 }
 if(!Number.isFinite(lo))return null;candidates.push(length);candidates.sort((a,b)=>{m.spend();return a-b;});let from=null,to=null;
 const dry=d=>{if(d===0||d===length)return true;const p=nwWaterStation(points,d,m);return !nwAutoBridgeWet([p,p],width,waters,m);};
 for(const d of candidates){m.spend();if(d<=lo&&dry(d))from=d;if(d>=hi&&to===null&&dry(d))to=d;}
 if(from===null||to===null||from>=to)nwBridgeFail('no supported dry bridge approaches across this water; reshape the shoreline or carrier','GEOMETRIC_CONFLICT',[...implicated]);return {fromDistance:from,toDistance:to};
}
function nwAutomaticBridgeStage(base,i,m){
 const q=i.edit;let root;
 if(q.operation==='road-draw'){
  root=nwStageAutomaticRoad(base,q,m);
  const es=new Map(root.project.world.entities.map(e=>{m.spend();return [e.id,e];})),waters=root.project.world.entities.filter(e=>{m.spend();return e.kind==='waterBody';});
  if(!root.created.some(e=>{m.spend();return e.kind==='road'&&nwAutoBridgeWet(nwAutoBridgePoints(e,es),e.payload.width,waters,m);})){const res=nwReserveRoadEdit(base,q,m),r=nwBuildRoadEdit(base,q,res,m);return {...r,intent:i,reservation:{root:res,steps:[]}};}
  root=nwStageAutomaticRoadCrossroads(root,m);
 }else if(q.operation==='path-create'){
  const res=nwPlanAddresses(base.world.allocation,base.world.allocation.namespaces[0].namespace,['path'],m),e={id:res.addresses[0].id,kind:'accessPath',origin:'authored',geometry:{kind:'freePath',points:q.points.map(p=>{m.spend();return {...p,z:0};})},payload:{width:q.width,rights:'public'}};
  root={project:{...base,world:{...base.world,entities:[...base.world.entities,e],allocation:res.allocation}},effects:[{id:e.id,kind:e.kind,action:'create',actor:'manual'}],reservation:res};
 }else root=nwStageBridgeWater(base,q,m);
 if(q.operation==='path-create'){const e=root.project.world.entities.at(-1);nwBridgeScope(root.project,{operation:'bridge-create',intervals:[{carrierId:e.id}]},m);}
 return nwCompleteAutomaticBridges(root,i,m,null,['container-create','container-reshape'].includes(q.operation)?base:null);
}
// Internal land composition: preserve the original container guards/reservation,
// then derive the same before-wet/after-dry companions used by water movement.
export function nwCompleteRetiredWater(base,root,m){
 if(root.intent.operation!=='container-retire'||!base.world.entities.some(e=>{m.spend();return e.id===root.intent.targetId&&e.kind==='waterBody';}))nwBridgeFail('water retirement required');
 const result=nwCompleteAutomaticBridges(root,root.intent,m,null,base);
 return {project:result.project,intent:root.intent,effects:result.effects};
}
function nwCompleteAutomaticBridges(root,i,m,onlyExistingRoads=null,waterBase=null,retirementBase=waterBase,retirementSource=null){
 let project=root.project;const effects=[...root.effects],steps=[],es=new Map(),waters=[],bridges=[];
 for(const e of project.world.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody')waters.push(e);if(e.kind==='bridgeSpan')bridges.push(e);}
 // Report original physical blockers before attempting to construct crossings.
 // These are preflight refusals, never substitutes for complete final validation.
 // Only a water edit can invalidate stationary building/isolated-junction
 // water admission. Road/path construction and carrier movement leave these
 // preflight facts alone; complete final-world admission still checks them.
 if(waterBase){
 const buildings=[],junctions=[],incident=new Set();for(const e of es.values()){m.spend();if(e.kind==='building')buildings.push(e);if(e.kind==='junction')junctions.push(e);if(e.kind==='road'){m.spend(2);incident.add(e.payload.startId);incident.add(e.payload.endId);}}
 for(const body of waters){for(const e of buildings){m.spend();const polygons=nwGeometryWorldPolygons(e,m);if(!nwWaterAreasMayMeet(polygons,body.geometry.polygons,m))continue;const loc=nwClassifyOccupiedArea(polygons,body.geometry.polygons,m);if(loc==='contained'||loc==='partial-overlap')nwWaterFail('building overlaps water',[e.id,body.id]);}for(const e of junctions){m.spend();if(!incident.has(e.id)&&nwWaterLocation(e.geometry.position,[body],m)==='wet')nwWaterFail('wet junction requires an incident bridge-covered road',[e.id,body.id]);}}
 }
 // A water edit may retire a crossing only when its previously wet deck and
 // every complete carrier are now dry. Unrelated dry authored decks survive.
 // Use normal retirement authority, reservation and complete-delta validation;
 // never hide a deck solely in rendering or remove its underlying road/path.
 const retired=new Set();
 if(retirementBase){
  const old=retirementSource?.entities??new Map(),oldWaters=retirementSource?.waters??[];if(!retirementSource)for(const e of retirementBase.world.entities){m.spend();old.set(e.id,e);if(e.kind==='waterBody')oldWaters.push(e);}
  let authority=null,retirementScope=null;
  for(const b of bridges){
   m.spend();const prior=old.get(b.id);if(!prior||onlyExistingRoads&&!b.geometry.intervals.some(a=>{m.spend();return onlyExistingRoads.has(a.carrierId);}))continue;let wasWet=false,isDry=true;
   for(const a of b.geometry.intervals){
    m.spend();const c=es.get(a.carrierId),points=nwAutoBridgePoints(c,es);
    // A shortened carrier may still need bounded station repair below. If
    // its entire actual route is dry even at deck width, every supported
    // remaining deck section is dry: retire without slicing invalid stations.
    // Otherwise defer to repair; never clamp or extrapolate an old interval.
    const end=Math.max(a.fromDistance,a.toDistance),length=nwWaterLength(points,m);
    if(end>length&&!nwWaterTerminal(points,end,m)){if(nwAutoBridgeWet(points,Math.max(c.payload.width,b.payload.deckWidth),waters,m))isDry=false;continue;}
    if(nwAutoBridgeWet(points,c.payload.width,waters,m)||nwAutoBridgeWet(nwWaterSlice(points,a.fromDistance,a.toDistance,m),b.payload.deckWidth,waters,m))isDry=false;
   }
   for(const a of prior.geometry.intervals){m.spend();const p=old.get(a.carrierId);if(p&&nwAutoBridgeWet(nwWaterSlice(nwAutoBridgePoints(p,old),a.fromDistance,a.toDistance,m),prior.payload.deckWidth,oldWaters,m))wasWet=true;}
   if(!wasWet||!isDry)continue;
   authority??=nwCreateAuthority(retirementBase.world,m);nwRequireAuthority(authority,{id:b.id,actor:'automated',action:'retire'},{defaultAllowed:true,guard:true});
   // Bridge-only removals do not alter surviving carrier/scope records or
   // policies. Reuse this invocation's exact source index for each guarded
   // retirement; final admission still rejects every dangling association.
   retirementScope??={entities:es,authority:nwCreateAuthority(project.world,m)};
   const r=nwBridgeStage(project,{operation:'bridge-retire',targetId:b.id},m,retirementScope);project=r.project;effects.push(...r.effects);steps.push(r.reservation);retired.add(b.id);
  }
 }
 const waterBoxes=[];for(const body of waters)for(const p of body.geometry.polygons){m.spend();waterBoxes.push(nwWaterBounds(p.outer,m));}
 // Resolve each existing declaration once on this invocation's world. This
 // replaces a city-wide carrier x bridge scan, not any coverage predicate.
 const byCarrier=new Map(),updatedIntervals=new Map();for(const b of bridges){m.spend();if(retired.has(b.id))continue;const seen=new Set();for(const a of b.geometry.intervals){m.spend();if(seen.has(a.carrierId))continue;seen.add(a.carrierId);const rows=byCarrier.get(a.carrierId)??[];rows.push(b);byCarrier.set(a.carrierId,rows);}}
 for(const carrier of es.values()){
  m.spend();if(!['road','accessPath'].includes(carrier.kind)||onlyExistingRoads&&!onlyExistingRoads.has(carrier.id))continue;const points=nwAutoBridgePoints(carrier,es),width=carrier.payload.width,related=byCarrier.get(carrier.id)??[];

  if(!related.length){const bounds=nwWaterBounds(points,m);if(!waterBoxes.some(box=>nwWaterBoxesMeet(bounds,box,width/2,m)))continue;}
  let needs=false;const coverage=[],length=nwWaterLength(points,m);
  for(const b of related)for(const a of b.geometry.intervals){m.spend();if(a.carrierId!==carrier.id)continue;const distances=[a.fromDistance,a.toDistance].map(d=>{m.spend();return nwWaterTerminal(points,d,m)?length:d;});if(distances[0]<=length&&distances[1]<=length)coverage.push([Math.min(...distances),Math.max(...distances)]);else needs=true;for(const d of distances){if(d>length){needs=true;continue;}const p=nwWaterStation(points,d,m);if(d!==0&&d!==length&&nwAutoBridgeWet([p,p],b.payload.deckWidth,waters,m))needs=true;}}
  coverage.sort((a,b)=>{m.spend();return a[0]-b[0];});let start=0;for(const [a,b]of coverage){m.spend();if(a>start&&nwAutoBridgeWet(nwWaterSlice(points,start,a,m),width,waters,m))needs=true;start=Math.max(start,b);}if(start<length&&nwAutoBridgeWet(nwWaterSlice(points,start,length,m),width,waters,m))needs=true;
  if(!needs)continue;if(related.length>1)nwBridgeFail('automatic repair with multiple decks on one carrier is unsupported','UNSUPPORTED_CAPABILITY',[carrier.id]);
  const prior=related[0],deckWidth=prior?.payload.deckWidth??width,extent=nwAutoBridgeExtent(points,deckWidth,waters,m,carrier.id);
  const intervals=prior?(updatedIntervals.get(prior.id)??prior.geometry.intervals):[],indices=[];for(let k=0;k<intervals.length;k++){m.spend();if(intervals[k].carrierId===carrier.id)indices.push(k);}if(indices.length>1)nwBridgeFail('automatic repair of a repeated carrier route is unsupported','UNSUPPORTED_CAPABILITY',[carrier.id,prior.id]);
  if(!extent){
   if(!prior)continue;const index=indices[0];
   // This whole carrier is dry even at deck width, but its old station no
   // longer fits. Trim only a terminal route section; never clamp its anchor,
   // divide a continuing chain, or discard a still-wet section. Final world
   // admission must independently prove the remaining bridge's dry abutment.
   if(intervals.length<2||index!==0&&index!==intervals.length-1)nwBridgeFail('shortened dry bridge section needs explicit route adjustment','UNSUPPORTED_CAPABILITY',[prior.id,carrier.id]);
   const nextIntervals=intervals.filter((a,k)=>{m.spend();return k!==index;}),request={operation:'bridge-reshape',targetId:prior.id,intervals:nextIntervals,name:prior.payload.name,deckWidth},r=nwBridgeStage(project,request,m);project=r.project;updatedIntervals.set(prior.id,nextIntervals);effects.push(...r.effects);steps.push(r.reservation);continue;
  }
  if(prior){const index=indices[0],a=intervals[index],lo=Math.min(a.fromDistance,a.toDistance),hi=Math.max(a.fromDistance,a.toDistance);
   // Keep continuing stations where they are in range and their full end
   // cap remains dry. Otherwise review a freshly constructed dry approach;
   // never clamp or percentage-rescale the stored span.
   for(const [key,d]of [['fromDistance',lo],['toDistance',hi]])if(d<=length){const p=nwWaterStation(points,d,m);if(!nwAutoBridgeWet([p,p],deckWidth,waters,m))extent[key]=key==='fromDistance'?Math.min(extent[key],d):Math.max(extent[key],d);}
   if(a.fromDistance>a.toDistance)[extent.fromDistance,extent.toDistance]=[extent.toDistance,extent.fromDistance];
   // Preserve the declared route and its exact internal joins. Only its outer
   // abutments may extend through the existing bounded placement constructor.
   if(index>0)extent.fromDistance=a.fromDistance;if(index<intervals.length-1)extent.toDistance=a.toDistance;}
  const nextIntervals=prior?intervals.map((a,k)=>{m.spend();return k===indices[0]?{carrierId:carrier.id,...extent}:a;}):[{carrierId:carrier.id,...extent}],request={operation:prior?'bridge-reshape':'bridge-create',...(prior?{targetId:prior.id}:{}),intervals:nextIntervals,name:prior?.payload.name??(carrier.kind==='road'?'Road bridge':'Footbridge'),deckWidth},r=nwBridgeStage(project,request,m);project=r.project;if(prior)updatedIntervals.set(prior.id,nextIntervals);effects.push(...r.effects);steps.push(r.reservation);
 }
 return {project,intent:i,effects:[...new Map(effects.map(e=>{m.spend();return [e.id,e];})).values()],reservation:{root:root.reservation,steps},created:root.created};
}

// Complete crossings only on actually changed roads. Newly wet corridors
// reserve bridge identities through the ordinary guarded bridge constructor.
export function nwRepairMovedRoadBridges(before,staged,m,translation=null){
 const old=new Map(),next=new Map();for(const e of before.world.entities){m.spend();old.set(e.id,e);}for(const e of staged.world.entities){m.spend();next.set(e.id,e);}
 return nwCompleteMovingBridgesIndexed(before,staged,m,translation,old,next);
}
// Invocation-local inventories, never caller-provided or reused across meters.
function nwCompleteMovingBridgesIndexed(before,staged,m,translation,old,next,remappedBridges=null){
 const roads=new Set(),oldWaters=[];
 const carrierPoints=(e,es)=>e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;
 for(const e of old.values()){
  m.spend();if(e.kind==='waterBody')oldWaters.push(e);if(!['road','accessPath'].includes(e.kind))continue;const n=next.get(e.id);
  // Unchanged accepted records retain the same actual geometry. A road also
  // depends on both junction records: their identity must match before skipping
  // any reconstruction, so moving a shared junction still changes its roads.
  if(e===n){m.spend();if(e.kind==='accessPath')continue;m.spend(2);if(old.get(e.payload.startId)===next.get(e.payload.startId)&&old.get(e.payload.endId)===next.get(e.payload.endId))continue;}
  if(n?.kind===e.kind&&(e.payload.width!==n.payload.width||!nwBridgeEq(carrierPoints(e,old),carrierPoints(n,next),m)))roads.add(e.id);
 }
 if(!roads.size)return {project:staged,effects:[]};
 let project=staged;const terminalLengths=new Map(),canonicalEffects=[];
 // Preserve exact terminal identities for translated carriers and explicit
 // shared joins. Moving a shared node can reshape a neighboring carrier.
 // Interior metre anchors and unjoined reshape ends remain unchanged.
 if(translation)for(const id of roads){
  m.spend();const a=carrierPoints(old.get(id),old),b=carrierPoints(next.get(id),next),translated=a.length===b.length&&a.every((p,k)=>{m.spend();return b[k].x===(p.x+translation.dx||0)&&b[k].y===(p.y+translation.dy||0);});
  const from=nwWaterLength(a,m),to=nwWaterLength(b,m);if(from!==to)terminalLengths.set(id,{from,to,translated,points:a});
 }
 const endpoint=(a,d)=>{m.spend();const r=old.get(a.carrierId),n=next.get(a.carrierId);if(r?.kind!=='road'||n?.kind!=='road')return null;const points=nwRoadCentreline(r,old),key=d===0?'startId':d===nwWaterLength(points,m)||nwWaterTerminal(points,d,m)?'endId':null;const id=key&&(translation?.endpointAliases?.[r.payload[key]]??r.payload[key]);return key&&id===n.payload[key]?id:null;};
 for(const e of old.values()){
  m.spend();if(e.kind!=='bridgeSpan'||!terminalLengths.size||remappedBridges?.has(e.id))continue;let changed=false;
  const joins=new Set(),prior=e.geometry.intervals;
  for(let k=1;k<prior.length;k++){m.spend();const id=endpoint(prior[k-1],prior[k-1].toDistance);if(id&&id===endpoint(prior[k],prior[k].fromDistance)){joins.add((k-1)+':to');joins.add(k+':from');}}
  const intervals=prior.map((a,k)=>{m.spend();const length=terminalLengths.get(a.carrierId);if(!length)return a;const fromDistance=(a.fromDistance===length.from||nwWaterTerminal(length.points,a.fromDistance,m))&&(length.translated||joins.has(k+':from'))?length.to:a.fromDistance,toDistance=(a.toDistance===length.from||nwWaterTerminal(length.points,a.toDistance,m))&&(length.translated||joins.has(k+':to'))?length.to:a.toDistance;if(fromDistance!==a.fromDistance||toDistance!==a.toDistance)changed=true;return {...a,fromDistance,toDistance};});
  if(changed){const r=nwBridgeStage(project,{operation:'bridge-reshape',targetId:e.id,intervals,name:e.payload.name,deckWidth:e.payload.deckWidth},m);project=r.project;canonicalEffects.push(...r.effects);}
 }
 const r=nwCompleteAutomaticBridges({project,effects:canonicalEffects,reservation:null},null,m,roads,null,before,{entities:old,waters:oldWaters}),authority=nwCreateAuthority(before.world,m);
 const completed=r.project===staged?next:new Map();if(r.project!==staged)for(const e of r.project.world.entities){m.spend();completed.set(e.id,e);}for(const e of old.values()){m.spend();const n=completed.get(e.id);if(e.kind==='bridgeSpan'&&n?.kind==='bridgeSpan'&&e.geometry.intervals.some(a=>roads.has(a.carrierId))&&!nwBridgeEq(nwBridgeDecks(e,old,m),nwBridgeDecks(n,completed,m),m))r.effects.push({id:e.id,kind:'bridgeSpan',action:'reshape'});}
 r.effects=[...new Map(r.effects.map(e=>{m.spend();return [e.id,e];})).values()];
 for(const e of r.effects){m.spend();if(e.kind!=='bridgeSpan'||!['reshape','create','retire'].includes(e.action))nwBridgeFail('movement bridge lifecycle unsupported','UNSUPPORTED_CAPABILITY',[e.id]);nwRequireAuthority(e.action==='create'?nwCreateAuthority(r.project.world,m):authority,{id:e.id,actor:'automated',action:e.action},{defaultAllowed:true,guard:true});}
 if(r.effects.some(e=>{m.spend();return e.action==='create';}))r.project={...r.project,world:{...r.project.world,entities:[...r.project.world.entities].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})}};
 return {project:r.project,effects:r.effects.map(e=>{m.spend();return {id:e.id,kind:e.kind,action:e.action};})};
}

// RW-04: derive bridge companions from an explicit, independently verified
// carrier edit. This is detached completion, never accepted-state repair.
export function nwCompleteCarrierEdit(base,root,m,remap=null){
 const old=new Map(),next=new Map(),effects=new Map();for(const e of base.world.entities){m.spend();old.set(e.id,e);}for(const e of root.world.entities){m.spend();next.set(e.id,e);}
 let project=root,authority=null;const length=(road,es)=>nwWaterLength(nwRoadCentreline(road,es),m);
 for(const bridge of old.values()){
  m.spend();if(bridge.kind!=='bridgeSpan')continue;let intervals=[],removed=[];
  for(const [index,a]of bridge.geometry.intervals.entries()){
   m.spend();if(remap?.kind==='split'&&a.carrierId===remap.roadId){
    const total=length(old.get(a.carrierId),old),head=length(next.get(a.carrierId),next),tail=length(next.get(remap.tailId),next),normalize=d=>nwWaterTerminal(nwRoadCentreline(old.get(a.carrierId),old),d,m)?total:d,lo=Math.min(normalize(a.fromDistance),normalize(a.toDistance)),hi=Math.max(normalize(a.fromDistance),normalize(a.toDistance)),parts=[];
    for(const f of [{id:a.carrierId,lo:0,hi:remap.cut,length:head},{id:remap.tailId,lo:remap.cut,hi:total,length:tail}]){m.spend();const left=Math.max(lo,f.lo),right=Math.min(hi,f.hi);if(left<right)parts.push({carrierId:f.id,fromDistance:left===f.lo?0:left-f.lo,toDistance:right===f.hi?f.length:right-f.lo});}
    if(a.fromDistance>a.toDistance){parts.reverse();for(const p of parts){m.spend();[p.fromDistance,p.toDistance]=[p.toDistance,p.fromDistance];}}intervals.push(...parts);
   }else if(remap?.kind==='merge'&&[remap.keepId,remap.dropId].includes(a.carrierId)){
    const drop=a.carrierId===remap.dropId,offset=drop?(remap.prepend?0:remap.keepLength):(remap.prepend?remap.dropLength:0),reverse=drop&&remap.reverseDrop,carrier=old.get(a.carrierId),points=nwRoadCentreline(carrier,old),merged=next.get(remap.keepId),map=d=>{const terminal=d===nwWaterLength(points,m)||nwWaterTerminal(points,d,m),endpoint=d===0?carrier.payload.startId:terminal?carrier.payload.endId:null;if(endpoint===merged.payload.startId)return 0;if(endpoint===merged.payload.endId)return length(merged,next);const station=terminal?nwWaterLength(points,m):d;return offset+(reverse?remap.dropLength-station:station);};intervals.push({...a,carrierId:remap.keepId,fromDistance:map(a.fromDistance),toDistance:map(a.toDistance)});
   }else if(!next.has(a.carrierId))removed.push(index);else intervals.push(a);
  }
  if(removed.length&&intervals.length){const kept=bridge.geometry.intervals.map((_,k)=>k).filter(k=>!removed.includes(k));if(kept.at(-1)-kept[0]+1!==kept.length)nwBridgeFail('retirement would divide this bridge route; separate sections first','UNSUPPORTED_CAPABILITY',[bridge.id]);}
  // A merged carrier occurs once in a bridge chain. Only an exactly
  // continuing pair can coalesce; never bridge a dry gap by inference.
  const compact=[];for(const a of intervals){m.spend();const previous=compact.at(-1);if(previous?.carrierId===a.carrierId){if(previous.toDistance!==a.fromDistance)nwBridgeFail('merged bridge intervals do not continue exactly','GEOMETRIC_CONFLICT',[bridge.id,a.carrierId]);previous.toDistance=a.toDistance;}else compact.push({...a});}intervals=compact;
  const deckWidth=bridge.payload.deckWidth;
  if(intervals.length&&nwBridgeEq(intervals,bridge.geometry.intervals,m)&&deckWidth===bridge.payload.deckWidth)continue;
  const action=intervals.length?'reshape':'retire';authority??=nwCreateAuthority(base.world,m);nwRequireAuthority(authority,{id:bridge.id,actor:'automated',action},{defaultAllowed:true,guard:true});
  const q=intervals.length?{operation:'bridge-reshape',targetId:bridge.id,intervals,name:bridge.payload.name,deckWidth}:{operation:'bridge-retire',targetId:bridge.id};nwNormalizeBridgeIntent(q,m);
  // Source guards refer to the actual original carriers, including a road
  // intentionally retired by merge. Destination guards use the staged roots.
  nwBridgeScope(base,intervals.length?{...q,intervals:bridge.geometry.intervals}:q,m,{entities:old,authority});const destination=nwCreateAuthority(project.world,m);for(const a of intervals){m.spend();for(const actor of ['manual','automated'])nwRequireAuthority(destination,{id:a.carrierId,actor,action:'reshape'},{defaultAllowed:true,guard:true});}
  const replacement=intervals.length?nwBridgeRecord(bridge.id,q,bridge,next,m):null;if(replacement)next.set(bridge.id,replacement);else next.delete(bridge.id);project={...project,world:{...project.world,entities:project.world.entities.filter(e=>{m.spend();return replacement||e.id!==bridge.id;}).map(e=>{m.spend();return e.id===bridge.id?replacement:e;})}};effects.set(bridge.id,{id:bridge.id,kind:'bridgeSpan',action,actor:'automated'});
 }
 // A split is an exact partition, not an automatic placement operation.
 // Its remapped intervals and full final-world law prove coverage. Retain
 // derived deck permission/effects even when an interior station's serialized
 // bytes stay unchanged but its represented point changes on the child.
 if(remap?.kind==='split'){
  for(const bridge of old.values()){
   m.spend();if(bridge.kind!=='bridgeSpan'||effects.has(bridge.id)||!bridge.geometry.intervals.some(a=>{m.spend();return a.carrierId===remap.roadId;}))continue;
   const current=next.get(bridge.id);if(!current||nwBridgeEq(nwBridgeDecks(bridge,old,m),nwBridgeDecks(current,next,m),m))continue;
   authority??=nwCreateAuthority(base.world,m);nwRequireAuthority(authority,{id:bridge.id,actor:'automated',action:'reshape'},{defaultAllowed:true,guard:true});nwBridgeScope(base,{operation:'bridge-reshape',targetId:bridge.id,intervals:bridge.geometry.intervals},m,{entities:old,authority});effects.set(bridge.id,{id:bridge.id,kind:'bridgeSpan',action:'reshape',actor:'automated'});
  }
  return {project,effects:[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})};
 }
 // Explicit merge/weld remaps already establish the continuing stations.
 // Do not reinterpret their old intervals against retired carrier identities.
 const remappedBridges=new Set();for(const id of effects.keys()){m.spend();remappedBridges.add(id);}
 const translation=remap?.kind==='weld'?{dx:0,dy:0,endpointAliases:{[remap.sourceId]:remap.targetId}}:{dx:0,dy:0},completion=nwCompleteMovingBridgesIndexed(base,project,m,translation,old,next,remappedBridges);project=completion.project;for(const e of completion.effects){m.spend();if(remap?.kind==='split'&&e.action!=='reshape')nwBridgeFail('split cannot reconstruct a crossing outside retained coverage','UNSUPPORTED_CAPABILITY',[e.id]);effects.set(e.id,{...e,actor:'automated'});}
 return {project,effects:[...effects.values()].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;})};
}

// Rotation/scale crossing construction has no admitted lifecycle contract yet.
// Refuse a touched bridged carrier rather than moving a protected deck implicitly.
export function nwRequireSupportedBridgeTransform(bridges,effects,m){
 if(!bridges.length)return;const ids=new Set();for(const e of effects){m.spend();ids.add(e.id);}for(const b of bridges){m.spend();for(const a of b.geometry.intervals){m.spend();if(ids.has(a.carrierId))nwBridgeFail('rotation or scaling of a bridged carrier is unsupported; use movement and bridge handles','UNSUPPORTED_CAPABILITY',[b.id,a.carrierId]);}}
}

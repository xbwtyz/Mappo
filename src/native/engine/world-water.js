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
 for(let i=1;i<points.length;i++){m.spend();const a=points[i-1],b=points[i],length=nwRoadSegmentLength(a,b);if(remaining===length)return b;if(remaining<length){const result=nwConstructRoadSplitPoint(a,b,remaining,m);if(!result)nwWaterFail('bridge station not representable');return result.p;}remaining-=length;}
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
  let prior=null;const width=bridge.payload.deckWidth;if(width<NW_GEOMETRY_LIMITS.edge)nwWaterFail('deck width below numerical floor',[bridge.id]);
  const declared=new Set();for(const i of bridge.geometry.intervals){m.spend();if(declared.has(i.carrierId))nwWaterFail('bridge chain repeats a carrier',[bridge.id,i.carrierId]);declared.add(i.carrierId);}
  for(const interval of bridge.geometry.intervals){
   m.spend();const c=carriers.get(interval.carrierId);if(!c)nwWaterFail('missing or wrong-kind bridge carrier',[bridge.id,interval.carrierId]);
   const {fromDistance:from,toDistance:to}=interval;if(from>c.length||to>c.length)nwWaterFail('bridge station outside carrier',[bridge.id,c.entity.id]);if(width<c.entity.payload.width)nwWaterFail('deck narrower than carrier',[bridge.id,c.entity.id]);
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
   // A deck cannot borrow the carrier's narrower collision envelope. Exact
   // swept-corridor checks protect unrelated roads and pedestrian infrastructure.
   // Branch joins outside the declared chain remain an explicit refusal.
   for(const other of carriers.values()){m.spend();if(declared.has(other.entity.id))continue;for(let a=1;a<pts.length;a++)for(let b=1;b<other.points.length;b++){m.spend();if(nwWaterSegmentsNear(pts[a-1],pts[a],other.points[b-1],other.points[b],(width+other.entity.payload.width)/2,m))nwWaterFail('bridge deck conflicts with unrelated carrier; declare only a supported continuous route',[bridge.id,other.entity.id]);}}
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

// RW-03 bridge commands share the original host's Review, consent, replay and history.
import {nwPlanAddresses} from './world-structure.js';
import {nwCreateAuthority,nwRequireAuthority} from './world-authority.js';
import {nwValidateRelationships} from './world-relationships.js';
import {nwStageBridgeRoad,nwValidateBridgeRoad} from './world-road-edit.js';
import {nwStageBridgeWater} from './world-land.js';
const NW_BRIDGE_OPERATIONS=['bridge-create','bridge-reshape','bridge-retire','crossing-create','water-crossing'];
export function nwIsBridgeIntent(q){return NW_BRIDGE_OPERATIONS.includes(Object.getOwnPropertyDescriptor(q??{},'operation')?.value);}
function nwBridgeFail(s,code='INVALID_INPUT',ids=[]){throw new NwDiagnosticError(code,'Royal Bridges: '+s,{affectedRecordIds:ids.slice(0,32)},'waters');}
function nwBridgeFields(q,keys){if(!q||Array.isArray(q)||Object.keys(q).sort().join('|')!==[...keys].sort().join('|'))nwBridgeFail('exact command fields required');}
function nwBridgeDimensions(q){if(typeof q.name!=='string'||!q.name.trim()||q.name.length>256||!Number.isFinite(q.deckWidth)||q.deckWidth<.01||q.deckWidth>NW_LIMITS.coordinate)nwBridgeFail('name and positive bounded deck width required');}
function nwBridgeInterval(i){nwBridgeFields(i,['carrierId','fromDistance','toDistance']);if(typeof i.carrierId!=='string'||!i.carrierId||![i.fromDistance,i.toDistance].every(x=>Number.isFinite(x)&&x>=0&&x<=NW_LIMITS.coordinate*NW_LIMITS.path)||i.fromDistance===i.toDistance)nwBridgeFail('finite distinct metre stations and carrier required');return i;}
function nwBridgeNormalizeOwned(q,m){
 if(!q||typeof q!=='object'||Array.isArray(q))nwBridgeFail('plain bridge command required');
 if(q.operation==='bridge-retire'){nwBridgeFields(q,['operation','targetId']);if(typeof q.targetId!=='string'||!q.targetId)nwBridgeFail('bridge identity required');return q;}
 if(q.operation==='bridge-create'||q.operation==='bridge-reshape'){
  nwBridgeFields(q,['operation',...(q.operation==='bridge-reshape'?['targetId']:[]),'intervals','name','deckWidth']);nwBridgeDimensions(q);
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
function nwBridgeEq(a,b,m){const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwBridgeRecord(id,i,prior=null){return {...(prior??{id,kind:'bridgeSpan',origin:'authored'}),geometry:{kind:'carrierIntervals',intervals:i.intervals},payload:{name:i.name,deckWidth:i.deckWidth}};}
function nwBridgeScope(base,i,m){
 const w=base.world,es=new Map();for(const e of w.entities){m.spend();es.set(e.id,e);}const authority=nwCreateAuthority(w,m);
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
function nwBridgeStage(base,request,m){
 const i=nwNormalizeBridgeIntent(request,m),w=base.world;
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
 const prior=nwBridgeScope(base,i,m),create=i.operation==='bridge-create',retire=i.operation==='bridge-retire',res=nwPlanAddresses(w.allocation,w.allocation.namespaces[0].namespace,create?['bridge']:[],m),id=create?res.addresses[0].id:prior.id,next=retire?null:nwBridgeRecord(id,i,prior);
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
 for(const i of entity.geometry.intervals){m.spend();const c=entities.get(i.carrierId);if(!c)nwBridgeFail('missing bridge carrier');out.push({id:entity.id,points:nwWaterSlice(c.kind==='road'?nwRoadCentreline(c,entities):c.geometry.points,i.fromDistance,i.toDistance,m),width:entity.payload.deckWidth});}return out;
}

// RW-01 read-only physical laws. No edits, entropy, authority or publisher.
import {nwAccelerationExactNumber,nwGeometryPointLocation,nwGeometryWorldPolygons,nwClassifyOccupiedArea,nwSegmentRelation,nwRoadCentreline,nwRoadSegmentLength,nwConstructRoadSplitPoint,NW_GEOMETRY_LIMITS} from '../engine/world-geometry.js';
import {nwIsNativeWorkMeter} from '../engine/world-structure.js';
import {NwDiagnosticError} from '../engine/world-diagnostic.js';
const exact=nwAccelerationExactNumber;
function fail(message,ids=[]){throw new NwDiagnosticError('GEOMETRIC_CONFLICT','Royal Waters: '+message,{affectedRecordIds:ids.slice(0,32)},'waters');}
function near(p,a,b,r,m){
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);const px=exact(p.x)-exact(a.x),py=exact(p.y)-exact(a.y),vx=exact(b.x)-exact(a.x),vy=exact(b.y)-exact(a.y),rr=exact(r)**2n,len=vx*vx+vy*vy,dot=px*vx+py*vy;
 if(!len||dot<=0n)return px*px+py*py<rr;
 if(dot>=len){const x=exact(p.x)-exact(b.x),y=exact(p.y)-exact(b.y);return x*x+y*y<rr;}
 const cross=vx*py-vy*px;return cross*cross<rr*len;
}
function segmentsNear(a,b,c,d,r,m){if(a.x===b.x&&a.y===b.y)return near(a,c,d,r,m);return nwSegmentRelation(a,b,c,d,m)!=='disjoint'||near(a,c,d,r,m)||near(b,c,d,r,m)||near(c,a,b,r,m)||near(d,a,b,r,m);}
// Existing road physical envelope: swept discs, round caps and joins.
// Strict comparison distinguishes zero-area tangency from wet overlap.
export function nwWaterCorridorOverlaps(points,radius,polygons,m){
 for(let i=1;i<points.length;i++){
  m.spend();const a=points[i-1],b=points[i];
  if(nwGeometryPointLocation(a,polygons,m)!=='outside'||nwGeometryPointLocation(b,polygons,m)!=='outside')return true;
  for(const p of polygons)for(const ring of [p.outer,...p.holes])for(let j=0;j<ring.length;j++)if(segmentsNear(a,b,ring[j],ring[(j+1)%ring.length],radius,m))return true;
 }return false;
}
function station(points,d,m){
 if(d===0)return points[0];let remaining=d;
 for(let i=1;i<points.length;i++){m.spend();const a=points[i-1],b=points[i],length=nwRoadSegmentLength(a,b);if(remaining===length)return b;if(remaining<length){const result=nwConstructRoadSplitPoint(a,b,remaining,m);if(!result)fail('station not representable');return result.p;}remaining-=length;}
 fail('station outside carrier');
}
function length(points,m){let n=0;for(let i=1;i<points.length;i++){m.spend();n+=nwRoadSegmentLength(points[i-1],points[i]);}return n;}
function slice(points,from,to,m){
 const lo=Math.min(from,to),hi=Math.max(from,to),result=[station(points,lo,m)];let distance=0;
 for(let i=1;i<points.length;i++){m.spend();distance+=nwRoadSegmentLength(points[i-1],points[i]);if(distance>lo&&distance<hi)result.push(points[i]);}
 result.push(station(points,hi,m));return from<to?result:result.reverse();
}
export function nwWaterLocation(point,bodies,m){let contact=false;for(const body of bodies){m.spend();const loc=nwGeometryPointLocation(point,body.geometry.polygons,m);if(loc==='inside')return 'wet';if(loc==='boundary')contact=true;}return contact?'shoreline':'dry';}
export function nwValidateWaterPhysical(project,m){
 if(!nwIsNativeWorkMeter(m))fail('native work meter required');
 const es=new Map(),waters=[],bridges=[],carriers=new Map(),buildings=[],junctionRadii=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody')waters.push(e);else if(e.kind==='bridgeSpan')bridges.push(e);else if(e.kind==='building')buildings.push(e);}
 for(const e of es.values()){m.spend();if(e.kind==='road'||e.kind==='accessPath'){const points=e.kind==='road'?nwRoadCentreline(e,es):e.geometry.points;carriers.set(e.id,{entity:e,points,length:length(points,m),coverage:[]});if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();junctionRadii.set(id,Math.max(junctionRadii.get(id)??0,e.payload.width/2));}}}
 for(const body of waters){
  for(const building of buildings){m.spend();const loc=nwClassifyOccupiedArea(nwGeometryWorldPolygons(building,m),body.geometry.polygons,m);if(loc==='contained'||loc==='partial-overlap')fail('building overlaps water',[building.id,body.id]);}
  for(const e of es.values())if(e.kind==='junction'){
   // A junction footprint is the union of incident corridor endpoint discs.
   m.spend();const radius=junctionRadii.get(e.id)??0;
   const p=e.geometry.position;if(radius===0&&nwWaterLocation(p,[body],m)==='wet')fail('wet junction requires an incident bridge-covered road',[e.id,body.id]);
  }
 }
 for(const bridge of bridges){
  let prior=null;const width=bridge.payload.deckWidth;
  for(const interval of bridge.geometry.intervals){
   m.spend();const c=carriers.get(interval.carrierId);if(!c)fail('missing or wrong-kind bridge carrier',[bridge.id,interval.carrierId]);
   const {fromDistance:from,toDistance:to}=interval;if(from>c.length||to>c.length)fail('station outside carrier',[bridge.id,c.entity.id]);if(width<c.entity.payload.width)fail('deck narrower than carrier',[bridge.id,c.entity.id]);
   const pts=slice(c.points,from,to,m),first=pts[0],last=pts.at(-1);
   if(prior){
    if(prior.point.x!==first.x||prior.point.y!==first.y)fail('discontinuous bridge chain',[bridge.id]);
    // First foundation supports shared road junctions; mixed carrier-chain
    // connections need an explicit provider-port contract before activation.
    const endpoint=(e,d)=>e.kind==='road'?(d===0?e.payload.startId:d===carriers.get(e.id).length?e.payload.endId:null):null;
    const previous=endpoint(prior.carrier,prior.distance),next=endpoint(c.entity,from);
    if(!previous||previous!==next)fail('bridge chain lacks an explicit shared junction',[bridge.id]);
   }
   // Wet ends require the actual carrier terminal; every arm proves coverage.
   for(const body of waters){m.spend();if(from!==0&&from!==c.length&&nwWaterCorridorOverlaps([first,first],width/2,body.geometry.polygons,m)||to!==0&&to!==c.length&&nwWaterCorridorOverlaps([last,last],width/2,body.geometry.polygons,m))fail('wet bridge abutment inside carrier',[bridge.id,body.id]);}
   for(const building of buildings){m.spend();if(nwWaterCorridorOverlaps(pts,width/2,nwGeometryWorldPolygons(building,m),m))fail('bridge deck overlaps building',[bridge.id,building.id]);}
   c.coverage.push([Math.min(from,to),Math.max(from,to)]);prior={point:last,carrier:c.entity,distance:to};
  }
 }
 for(const c of carriers.values()){
  c.coverage.sort((a,b)=>{m.spend();return a[0]-b[0]||a[1]-b[1];});let start=0;const gaps=[];
  for(const [lo,hi]of c.coverage){m.spend();if(lo>start)gaps.push([start,lo]);start=Math.max(start,hi);}if(start<c.length)gaps.push([start,c.length]);
  for(const [from,to]of gaps){const pts=slice(c.points,from,to,m);for(const body of waters){m.spend();if(nwWaterCorridorOverlaps(pts,c.entity.payload.width/2,body.geometry.polygons,m))fail('unbridged wet corridor',[c.entity.id,body.id]);}}
 }
 return Object.freeze({stage:'water-laws',validationOnly:true,waterBodies:waters.length,bridgeSpans:bridges.length,work:m.snapshot()});
}

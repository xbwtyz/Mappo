import {nwValidateWaterPhysical} from './world-water.js';
import {nwPreparationFrozenSeen} from './acceleration-clock.js';
import {accelerationClock} from './acceleration-clock.js';
import {nwLedgerMeasure} from './world-ledger.js';
import { nwPosePoint } from './world-pose.js';
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal } from './world-diagnostic.js';
// NW-01c B: native geometry and flat physical interaction stage.
// Structural validation is mandatory first. No mutation, legacy imports or
// accepted-world authority. Coordinates refer to represented binary64 values.
import { NW_LIMITS, nwCreateStructureMeter, nwValidateStructure } from './world-structure.js';
import { nwPureFact } from './world-facts.js';

export const NW_GEOMETRY_LIMITS=Object.freeze({edge:0.01,area:0.0001,exactSurcharge:8});
const nwGeoBits=new DataView(new ArrayBuffer(8));
function nwGeoFail(message,code='GEOMETRIC_CONFLICT',evidence={}){throw new NwDiagnosticError(code,('Native world geometry: '+message).slice(0,1000),evidence,'geometry');}
function nwGeoPoint(p){
 if(!p||typeof p.x!=='number'||typeof p.y!=='number'||!Number.isFinite(p.x)||!Number.isFinite(p.y)||
    Math.abs(p.x)>NW_LIMITS.coordinate||Math.abs(p.y)>NW_LIMITS.coordinate)nwGeoFail('coordinate outside envelope');
 return p;
}
function nwAccelerationDyadicOriginal(n){
 nwGeoBits.setFloat64(0,n,false);
 const bits=nwGeoBits.getBigUint64(0,false),exp=Number((bits>>52n)&2047n);
 const f=bits&((1n<<52n)-1n);
 const value=exp===0?f:((1n<<52n)|f)<<BigInt(exp-1);
 return (bits>>63n)===1n?-value:value;
}
function nwGeoVec(a,b){return [nwGeoDyadic(b.x)-nwGeoDyadic(a.x),nwGeoDyadic(b.y)-nwGeoDyadic(a.y)];}
function nwGeoCross(u,v){return u[0]*v[1]-u[1]*v[0];}
function nwGeoDot(u,v){return u[0]*v[0]+u[1]*v[1];}
function nwGeoSign(n){return n>0?1:n<0?-1:0;}
function nwGeoSame(a,b){return a.x===b.x&&a.y===b.y;}
function nwGeoOrient(a,b,c,m){
 m.spend();
 const x=b.x-a.x,y=b.y-a.y,u=c.x-a.x,v=c.y-a.y;
 const l=x*v,r=y*u,det=l-r,sum=Math.abs(l)+Math.abs(r);
 // Conservative roundoff filter. Tiny/uncertain determinants use exact
 // dyadic arithmetic, including subnormal inputs and exact zero.
 if(sum>1e-280&&Math.abs(det)>8*Number.EPSILON*sum)return nwGeoSign(det);
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 return nwGeoSign(nwGeoCross(nwGeoVec(a,b),nwGeoVec(a,c)));
}
export function nwOrientation(a,b,c,m=nwCreateStructureMeter()){
 return nwGeoOrient(nwGeoPoint(a),nwGeoPoint(b),nwGeoPoint(c),m);
}
function nwGeoOn(a,b,p){
 return p.x>=Math.min(a.x,b.x)&&p.x<=Math.max(a.x,b.x)&&p.y>=Math.min(a.y,b.y)&&p.y<=Math.max(a.y,b.y);
}
function nwGeoSegment(a,b,c,d,m){
 m.spend();
 if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||
    Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))return 'disjoint';
 const o1=nwGeoOrient(a,b,c,m),o2=nwGeoOrient(a,b,d,m),o3=nwGeoOrient(c,d,a,m),o4=nwGeoOrient(c,d,b,m);
 if(o1*o2<0&&o3*o4<0)return 'cross';
 if(o1===0&&o2===0&&o3===0&&o4===0){
  const axis=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'x':'y';
  const lo=Math.max(Math.min(a[axis],b[axis]),Math.min(c[axis],d[axis]));
  const hi=Math.min(Math.max(a[axis],b[axis]),Math.max(c[axis],d[axis]));
  return hi>lo?'overlap':hi===lo?'touch':'disjoint';
 }
 return (o1===0&&nwGeoOn(a,b,c))||(o2===0&&nwGeoOn(a,b,d))||
        (o3===0&&nwGeoOn(c,d,a))||(o4===0&&nwGeoOn(c,d,b))?'touch':'disjoint';
}
export function nwSegmentRelation(a,b,c,d,m=nwCreateStructureMeter()){
 for(const p of [a,b,c,d])nwGeoPoint(p);
 if(nwGeoSame(a,b)||nwGeoSame(c,d))nwGeoFail('degenerate segment');
 return nwGeoSegment(a,b,c,d,m);
}
function nwGeoLengthFloor(a,b,m){
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 const v=nwGeoVec(a,b),floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.edge);
 if(nwGeoDot(v,v)<floor*floor)nwGeoFail('edge below numerical floor');
}
function nwGeoArea2(r,m){
 // Translation to local origin is exact for the represented binary64 values.
 let twice=0n;
 for(let i=1;i<r.length-1;i++){
  m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
  twice+=nwGeoCross(nwGeoVec(r[0],r[i]),nwGeoVec(r[0],r[i+1]));
 }
 return twice;
}
function nwGeoCheckRing(r,sign,m){
 for(let i=0;i<r.length;i++){
  nwGeoPoint(r[i]);nwGeoLengthFloor(r[i],r[(i+1)%r.length],m);
 }
 const area=nwGeoArea2(r,m),floor=nwGeoDyadic(NW_GEOMETRY_LIMITS.area)<<1075n;
 if(sign===1?area<floor:area>-floor)nwGeoFail('ring winding or area floor');
 for(let i=0;i<r.length;i++)for(let j=i+1;j<r.length;j++){
  m.spend();
  const adjacent=j===i+1||(i===0&&j===r.length-1);
  const rel=adjacent?(j===i+1?nwTwoKAdjacent(r[i],r[j],r[(j+1)%r.length],m):nwTwoKAdjacent(r[j],r[0],r[1],m)):nwGeoSegment(r[i],r[(i+1)%r.length],r[j],r[(j+1)%r.length],m);
  if(adjacent?rel!=='touch':rel!=='disjoint')nwGeoFail('non-simple ring');
 }
}
function nwGeoInRing(p,r,m){
 let winding=0;
 for(let i=0;i<r.length;i++){
  m.spend();const a=r[i],b=r[(i+1)%r.length];
  if(p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y))continue;
  const o=nwGeoOrient(a,b,p,m);
  if(o===0&&nwGeoOn(a,b,p))return 'boundary';
  if(a.y<=p.y&&b.y>p.y&&o>0)winding++;
  if(a.y>p.y&&b.y<=p.y&&o<0)winding--;
 }
 return winding===0?'outside':'inside';
}
function nwGeoRingsMeet(a,b,m){
 for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
  m.spend();
  if(nwGeoSegment(a[i],a[(i+1)%a.length],b[j],b[(j+1)%b.length],m)!=='disjoint')return true;
 }
 return false;
}
function nwGeoRings(p){return [p.outer,...p.holes];}
function nwGeoInPolygon(point,p,m){
 const outer=nwGeoInRing(point,p.outer,m);
 if(outer!=='inside')return outer;
 for(const hole of p.holes){
  const loc=nwGeoInRing(point,hole,m);
  if(loc==='boundary')return 'boundary';
  if(loc==='inside')return 'outside';
 }
 return 'inside';
}
function nwAccelerationOriginalnwGeoPolygonsMeet(a,b,m){
 for(const r of nwGeoRings(a))for(const s of nwGeoRings(b))if(nwGeoRingsMeet(r,s,m))return true;
 return nwGeoInPolygon(a.outer[0],b,m)!=='outside'||nwGeoInPolygon(b.outer[0],a,m)!=='outside';
}
function nwAccelerationOriginalnwGeoCheckPolygons(ps,m){
 for(const p of ps){
  nwGeoCheckRing(p.outer,1,m);
  for(const h of p.holes){
   nwGeoCheckRing(h,-1,m);
   if(nwGeoInRing(h[0],p.outer,m)!=='inside'||nwGeoRingsMeet(h,p.outer,m))nwGeoFail('hole outside or touching outer ring');
  }
  for(let i=0;i<p.holes.length;i++)for(let j=i+1;j<p.holes.length;j++){
   m.spend();const a=p.holes[i],b=p.holes[j];
   if(nwGeoRingsMeet(a,b,m)||nwGeoInRing(a[0],b,m)!=='outside'||nwGeoInRing(b[0],a,m)!=='outside')nwGeoFail('holes overlap or touch');
  }
 }
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  m.spend();if(nwGeoPolygonsMeet(ps[i],ps[j],m))nwGeoFail('multipart overlap or touch');
 }
}
function nwGeoCheckCached(ps,m){
 m.spend();const origin=nwTwoKGeometryOrigins.get(ps);return nwPureFact(m,origin?'world-polygon-valid-v1':'polygon-valid-v1',[origin??ps],0,()=>{nwGeoCheckPolygons(ps,m);return true;});
}
function nwGeoPrepared(g,m){
 const ps=nwGeoTransformPolygons(g.polygons,g.transform,m);m.spend();nwTwoKGeometryOrigins.set(ps,g);return ps;
}
function nwAccelerationOriginalnwGeoTransformPolygons(ps,t,m){
 const ring=r=>r.map(p=>{
  m.spend();
  return nwGeoPoint(nwPosePoint(p,t));
 });
 return ps.map(p=>({outer:ring(p.outer),holes:p.holes.map(ring)}));
}
function nwAccelerationOriginalnwGeoCheckPath(points,m){
 for(let i=0;i<points.length-1;i++)nwGeoLengthFloor(points[i],points[i+1],m);
 for(let i=0;i<points.length-1;i++)for(let j=i+1;j<points.length-1;j++){
  m.spend();const rel=nwGeoSegment(points[i],points[i+1],points[j],points[j+1],m);
  if(j===i+1?rel!=='touch':rel!=='disjoint')nwGeoFail('non-simple path');
 }
}
function nwGeoBox(points,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of points){m.spend();b.minX=Math.min(b.minX,p.x);b.minY=Math.min(b.minY,p.y);b.maxX=Math.max(b.maxX,p.x);b.maxY=Math.max(b.maxY,p.y);}
 return b;
}
function nwGeoPolyBox(ps,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of ps){const q=nwGeoBox(p.outer,m);b.minX=Math.min(b.minX,q.minX);b.minY=Math.min(b.minY,q.minY);b.maxX=Math.max(b.maxX,q.maxX);b.maxY=Math.max(b.maxY,q.maxY);}
 return b;
}
function nwGeoBoxesMeet(a,b,pad=0){
 // Broad phase only: deliberately conservative rounding margin. Never
 // used to classify actual contact or grant a clearance exemption.
 const r=pad+1e-8;
 return a.maxX+r>=b.minX&&b.maxX+r>=a.minX&&a.maxY+r>=b.minY&&b.maxY+r>=a.minY;
}
// RC-3B: optional caller-owned, bounded runtime index context. Only cell
// membership and ordered record IDs survive; no validation receipts or geometry.
// Every validation prepares fresh boxes and reconciles membership before use.
// The exact box predicate still runs in the original canonical pair order.
const NW_GEO_INDEX_CONTEXTS=new WeakMap(),NW_GEO_REVIEW_METERS=new WeakMap();
// Root Review and explicitly scoped coordinator candidate construction.
// No implicit propagation through leases; independent Review proofs may
// explicitly open separate fresh contexts. Apply does not attach.
export function nwOpenGeometryReview(m,token,{proofEnabled=false,localBase=null}={}){
 if(!NW_GEO_INDEX_CONTEXTS.has(token)||NW_GEO_REVIEW_METERS.has(m))nwGeoFail('invalid internal review index scope','INVALID_INPUT');
 const counts={calls:0,completed:0,rebuilt:0,reused:0,updated:0,scan:0,coordinatorCalls:0,coordinatorCompleted:0,obstructionCalls:0,obstructionCompleted:0,obstructionFiltered:0,obstructionSetupWork:0};
 if(proofEnabled)Object.assign(counts,{proofScopes:0,proofCalls:0,proofCompleted:0,proofFiltered:0,proofReused:0});
 if(localBase)Object.assign(counts,{localCalls:0,localPairs:0,localUnchanged:0,localFallbacks:0});
 const scope={token,counts,proofEnabled,localBase};NW_GEO_REVIEW_METERS.set(m,scope);
 return Object.freeze({
  close(){if(NW_GEO_REVIEW_METERS.get(m)===scope)NW_GEO_REVIEW_METERS.delete(m);},
  proof(meter,eligible,run){return proofEnabled&&eligible?nwFreshGeometryProof(meter,counts,run,localBase):run();},
  stats(){return Object.freeze({...counts});}
 });
}
// Each independent proof creates and discards its own index. It retains the
// original meter/lease and never inherits the candidate index or approval.
function nwFreshGeometryProof(m,counts,run,localBase=null){
 const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token,{localBase});
 counts.proofScopes++;
 try{return run();}
 finally{
  scope.close();nwResetGeometryIndexContext(token);
  const stats=scope.stats();counts.proofCalls+=stats.calls;counts.proofCompleted+=stats.completed;counts.proofFiltered+=stats.obstructionFiltered;counts.proofReused+=stats.reused;
  if(localBase)for(const key of ['localCalls','localPairs','localUnchanged','localFallbacks'])counts[key]+=stats[key];
 }
}
export function nwWithCoordinatorProof(root,m,eligible,run){
 const parent=NW_GEO_REVIEW_METERS.get(root);
 return parent?.proofEnabled&&eligible?nwFreshGeometryProof(m,parent.counts,run):run();
}
// The coordinator borrows the existing review index only for the synchronous
// candidate builder. Both meters still charge the original bounded lease.
// Do not extend this to independent verification or unrelated sub-meters.
export function nwWithGeometryCandidate(root,m,build){
 const parent=NW_GEO_REVIEW_METERS.get(root);
 if(!parent)return build();
 if(root===m||NW_GEO_REVIEW_METERS.has(m))nwGeoFail('invalid internal candidate index scope','INVALID_INPUT');
 const scope={token:parent.token,counts:parent.counts,coordinator:true};
 NW_GEO_REVIEW_METERS.set(m,scope);
 try{return build();}
 finally{NW_GEO_REVIEW_METERS.delete(m);}
}
// Share the same explicit candidate scope; no new meter or budget. The
// default reference validator remains available even inside a scope.
export function nwReviewObstructionMode(m){
 return NW_GEO_REVIEW_METERS.has(m)?'bounds':'scan';
}
export function nwRecordReviewObstructions(m,counts){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(!scope)return;
 scope.counts.obstructionCompleted++;
 scope.counts.obstructionFiltered+=counts.filtered;
 scope.counts.obstructionSetupWork+=counts.setupWork;
}
export function nwBeginReviewObstructions(m){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(scope)scope.counts.obstructionCalls++;
}
export function nwValidateGeometryForReview(project,m){
 const scope=NW_GEO_REVIEW_METERS.get(m);
 if(!scope)return nwValidateGeometry(project,m);
 scope.counts.calls++;if(scope.coordinator)scope.counts.coordinatorCalls++;
 const evidence=nwValidateGeometry(project,m,{broadPhase:'adaptive',indexContext:scope.token,localBase:scope.localBase??null});
 if(scope.localBase){if(evidence.locality){scope.counts.localCalls++;scope.counts.localPairs+=evidence.locality.pairs;scope.counts.localUnchanged+=evidence.locality.unchanged;}else scope.counts.localFallbacks++;}
 scope.counts.completed++;if(scope.coordinator)scope.counts.coordinatorCompleted++;
 for(const mode of Object.values(evidence.indexLifecycle))scope.counts[mode]++;
 return evidence;
}
export function nwCreateGeometryIndexContext(){
 const token=Object.freeze({});NW_GEO_INDEX_CONTEXTS.set(token,null);return token;
}
export function nwResetGeometryIndexContext(token){
 if(!NW_GEO_INDEX_CONTEXTS.has(token))nwGeoFail('invalid internal index context','INVALID_INPUT');
 NW_GEO_INDEX_CONTEXTS.set(token,null);
}
const NW_GEO_GRID_SIZE=16,NW_GEO_GRID_QUERY_CAP=256,NW_GEO_GRID_MIN_ROWS=32,NW_GEO_GRID_ENTRY_CAP=32768;
// Research cell size is bound to an ephemeral transaction meter, not global state.
const NW_RESEARCH_GRID_SIZES=new WeakMap();
export function nwSetResearchGridSize(m,size){
 if(![8,32].includes(size)||NW_RESEARCH_GRID_SIZES.has(m))nwGeoFail('invalid research grid size','INVALID_INPUT');
 NW_RESEARCH_GRID_SIZES.set(m,size);return m;
}
export function nwInheritResearchGridSize(parent,child){
 const size=NW_RESEARCH_GRID_SIZES.get(parent);return size===undefined?child:nwSetResearchGridSize(child,size);
}
function nwGeoGridRange(b,pad=0,size=NW_GEO_GRID_SIZE){
 return [Math.floor((b.minX-pad)/size),Math.floor((b.maxX+pad)/size),Math.floor((b.minY-pad)/size),Math.floor((b.maxY+pad)/size)];
}
function nwGeoGridCells(r){return (r[1]-r[0]+1)*(r[3]-r[2]+1);}
function nwGeoGridEach(r,fn){for(let x=r[0];x<=r[1];x++)for(let y=r[2];y<=r[3];y++)fn(x+','+y);}

function nwAccelerationOriginalnwGeoGridBuild(rows,m,prior=null,retain=false){
 if(rows.length<NW_GEO_GRID_MIN_ROWS)return {index:null,mode:'scan'};
 const size=NW_RESEARCH_GRID_SIZES.get(m)??NW_GEO_GRID_SIZE;
 let entries=0,compatible=!!prior&&prior.size===size&&prior.ids?.length===rows.length&&!!prior.levels;
 const ranges=[],levels=[],changed=[],layers=new Set();
 for(let i=0;i<rows.length;i++){
  m.spend();const row=rows[i],box=row.box;
  if(![box.minX,box.maxX,box.minY,box.maxY].every(Number.isFinite)||box.minX>box.maxX||box.minY>box.maxY)return {index:null,mode:'scan'};
  let level=size,r=nwGeoGridRange(box,0,level),n=nwGeoGridCells(r);
  while(n>16){
   m.spend();level*=2;
   if(!Number.isSafeInteger(level))return {index:null,mode:'scan'};
   r=nwGeoGridRange(box,0,level);n=nwGeoGridCells(r);
  }
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1)return {index:null,mode:'scan'};
  entries+=n;if(entries>Math.min(NW_GEO_GRID_ENTRY_CAP,rows.length*16))return {index:null,mode:'scan'};
  ranges.push(r);levels.push(level);layers.add(level);
  if(compatible){
   m.spend();if(prior.ids[i]!==row.id)compatible=false;
   else if(level!==prior.levels[i]||r.some((v,j)=>v!==prior.ranges[i][j]))changed.push(i);
   if(changed.length>8)compatible=false;
  }
 }
 const layerSizes=[...layers].sort((a,b)=>{m.spend();return a-b;});
 function add(index,i,r,level){
  m.spend();nwGeoGridEach(r,key=>{m.spend();key=level+'|'+key;let bucket=index.buckets.get(key);if(!bucket){bucket=[];index.buckets.set(key,bucket);}bucket.push(i);});
 }
 function removeAt(bucket,i){
  const j=bucket.findIndex(v=>{m.spend();return v===i;});
  if(j<0)nwGeoFail('internal index membership mismatch','INTERNAL_VERIFICATION_DEFECT');
  m.spend(bucket.length-j);bucket.splice(j,1);
 }
 if(compatible){
  for(const i of changed){
   m.spend();const old=prior.ranges[i],level=prior.levels[i];
   nwGeoGridEach(old,key=>{m.spend();key=level+'|'+key;const bucket=prior.buckets.get(key);
    if(!bucket)nwGeoFail('internal index bucket missing','INTERNAL_VERIFICATION_DEFECT');
    removeAt(bucket,i);if(!bucket.length)prior.buckets.delete(key);
   });
  }
  for(const i of changed)add(prior,i,ranges[i],levels[i]);
  prior.ranges=ranges;prior.levels=levels;prior.layerSizes=layerSizes;
  return {index:prior,mode:changed.length?'updated':'reused'};
 }
 const index={size,buckets:new Map(),ranges,levels,layerSizes};
 for(let i=0;i<rows.length;i++)add(index,i,ranges[i],levels[i]);
 if(retain)index.ids=rows.map(row=>{m.spend();return row.id;});
 return {index,mode:'rebuilt'};
}
function nwGeoGridQuery(index,b,pad,min,m){
 if(!index)return null;
 const queries=[];let cells=0;
 for(const level of index.layerSizes){
  m.spend();const r=nwGeoGridRange(b,pad+1e-8+1e-7,level),n=nwGeoGridCells(r);
  if(!r.every(Number.isSafeInteger)||!Number.isSafeInteger(n)||n<1||(cells+=n)>NW_GEO_GRID_QUERY_CAP)return null;
  queries.push([level,r]);
 }
 const out=new Set(),visit=i=>{m.spend();if(i>=min)out.add(i);};
 for(const [level,r]of queries)nwGeoGridEach(r,key=>{m.spend();for(const i of index.buckets.get(level+'|'+key)||[])visit(i);});
 const ordered=[];for(const i of out){m.spend();ordered.push(i);}
 return ordered.sort((a,b)=>{m.spend();return a-b;});
}

// Cartography II: fresh detached candidate index, no cache or proof authority.
// Null build/query means the caller must retain the complete reference inventory.
export function nwBuildObstructionGrid(rows,m){return nwGeoGridBuild(rows,m).index;}
export function nwQueryObstructionGrid(index,box,pad,m){return nwGeoGridQuery(index,box,pad,0,m);}
function nwGeoPointNearSegment(p,a,b,r,m){
 m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
 const v=nwGeoVec(a,b),w=nwGeoVec(a,p),length=nwGeoDot(v,v),dot=nwGeoDot(v,w);
 const radius=nwGeoDyadic(r),r2=radius*radius;
 if(dot<=0n)return nwGeoDot(w,w)<=r2;
 if(dot>=length){const u=nwGeoVec(b,p);return nwGeoDot(u,u)<=r2;}
 const cross=nwGeoCross(v,w);return cross*cross<=r2*length;
}
function nwGeoSegmentsNear(a,b,c,d,r,m){
 if(nwGeoSegment(a,b,c,d,m)!=='disjoint')return true;
 return nwGeoPointNearSegment(a,c,d,r,m)||nwGeoPointNearSegment(b,c,d,r,m)||
        nwGeoPointNearSegment(c,a,b,r,m)||nwGeoPointNearSegment(d,a,b,r,m);
}
function nwAccelerationOriginalnwGeoRoadHitsPolygon(road,p,m){
 for(let i=0;i<road.points.length-1;i++){
  m.spend();const a=road.points[i],b=road.points[i+1];
  if(nwGeoInPolygon(a,p,m)!=='outside'||nwGeoInPolygon(b,p,m)!=='outside')return true;
  const box=nwGeoBox([a,b],m);
  for(const ring of nwGeoRings(p))for(let j=0;j<ring.length;j++){
   m.spend();const c=ring[j],d=ring[(j+1)%ring.length];
   if(nwGeoBoxesMeet(box,nwGeoBox([c,d],m),road.radius)&&nwGeoSegmentsNear(a,b,c,d,road.radius,m))return true;
  }
 }
 return false;
}
function nwGeoEndpointId(road,index){return index===0?road.startId:index===road.points.length-1?road.endId:null;}
function nwAccelerationOriginalnwGeoRoadsMeet(a,b,m){
 for(let i=0;i<a.points.length-1;i++)for(let j=0;j<b.points.length-1;j++){
  m.spend();
  const rel=nwGeoSegment(a.points[i],a.points[i+1],b.points[j],b.points[j+1],m);
  if(rel==='disjoint')continue;
  let shared=false;
  if(rel==='touch')for(const u of [i,i+1])for(const v of [j,j+1]){
   m.spend();const id=nwGeoEndpointId(a,u);
   if(id&&id===nwGeoEndpointId(b,v)&&nwGeoSame(a.points[u],b.points[v]))shared=true;
  }
  if(!shared)nwGeoFail('road intersection lacks compatible shared junction','GEOMETRIC_CONFLICT',{affectedRecordIds:[a.id,b.id]});
 }
}
// CW-1: conservative, pair-local physical corridor contract for width edits.
// Call only with distinct structurally/centreline-validated road records and
// their authoritative junction map. No accepted-state mutation or new geometry.
// A shared terminal grants contact only on the two incident segments and only
// if both far vertices have escaped the combined-radius neighbourhood. The
// near set along each straight segment is convex, contains the shared terminal,
// and ends before its far vertex: there is no disconnected recontact there.
// Every other segment pair must be strictly separated, including at equality.
// Short/acute/closely bent cases without this witness refuse conservatively.
// Derive road incidence from the actual candidate network once, not from
// caller-selected roads. A dead-end terminal is not an interior control
// or another junction at which a different corridor must be reconciled.
export function nwRoadTerminalDegrees(entities,m){
 const degrees=new Map();
 for(const e of entities.values()){
  m.spend();if(e.kind!=='road')continue;
  for(const id of [e.payload.startId,e.payload.endId]){m.spend();degrees.set(id,(degrees.get(id)||0)+1);}
 }
 return degrees;
}
// Short straight dead-end caps may legitimately lie in the junction's
// local contact disc. Both rays must open by at least 45 degrees;
// compare exact dyadic dot products without an angular epsilon. The
// other endpoint and all nonterminal segment pairs still require the
// ordinary separation witness. This does not exempt whole bent roads.
function nwGeoLocalDeadEndCap(road,far,junction,otherFar,radius,degrees,m){
 if(!degrees||road.points.length!==2||degrees.get(nwGeoEndpointId(road,far))!==1)return false;
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(junction,road.points[far]),v=nwGeoVec(junction,otherFar),r=nwGeoDyadic(radius);
 const uu=nwGeoDot(u,u),vv=nwGeoDot(v,v),dot=nwGeoDot(u,v);
 return uu<=r*r&&(dot<=0n||2n*dot*dot<=uu*vv);
}
// For an actual shared junction near an interior control, prove contact
// continuity in the product of the two directed polylines. Each segment
// pair's distance-sublevel set is convex. Adjacent cells are connected
// only where the shared vertex actually meets the other corridor, never
// just because their boxes or indices are adjacent. Every touching
// interior vertex must be in the local combined-radius disc, and far
// junctions retain the straight degree-one cap restriction.
function nwGeoLocalPolylineContact(a,b,radius,degrees,m){
 if(!degrees||a.points.length===2&&b.points.length===2)return false;
 const shared=[a.startId,a.endId].filter(id=>id===b.startId||id===b.endId);
 if(shared.length!==1)return false;
 const directed=r=>r.startId===shared[0]?r:{...r,startId:r.endId,endId:r.startId,points:[...r.points].reverse()};
 const aa=directed(a),bb=directed(b),ap=aa.points,bp=bb.points,junction=ap[0];
 if(!nwGeoSame(junction,bp[0]))return false;
 const r=nwGeoDyadic(radius),r2=r*r,local=p=>{m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);const u=nwGeoVec(junction,p);return nwGeoDot(u,u)<=r2;};
 // Retain the existing 45-degree opening witness for this extension.
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(junction,ap[1]),v=nwGeoVec(junction,bp[1]),dot=nwGeoDot(u,v);
 if(dot>0n&&2n*dot*dot>nwGeoDot(u,u)*nwGeoDot(v,v))return false;
 const vertexAllowed=(road,k,otherFar)=>{
  if(k===0)return true;
  if(k===road.points.length-1)return nwGeoLocalDeadEndCap(road,k,junction,otherFar,radius,degrees,m);
  return local(road.points[k]);
 };
 const cells=new Map(),key=(i,j)=>i*bp.length+j;
 for(let i=0;i<ap.length-1;i++)for(let j=0;j<bp.length-1;j++){
  m.spend();
  if(!nwGeoBoxesMeet(nwGeoBox([ap[i],ap[i+1]],m),nwGeoBox([bp[j],bp[j+1]],m),radius))continue;
  const rel=nwGeoSegment(ap[i],ap[i+1],bp[j],bp[j+1],m);
  if(rel!=='disjoint'&&!(i===0&&j===0&&rel==='touch'))return false;
  const near=[nwGeoPointNearSegment(ap[i],bp[j],bp[j+1],radius,m),nwGeoPointNearSegment(ap[i+1],bp[j],bp[j+1],radius,m),nwGeoPointNearSegment(bp[j],ap[i],ap[i+1],radius,m),nwGeoPointNearSegment(bp[j+1],ap[i],ap[i+1],radius,m)];
  if(!near.some(Boolean)&&rel==='disjoint')continue;
  if(near[0]&&!vertexAllowed(aa,i,bp[1])||near[1]&&!vertexAllowed(aa,i+1,bp[1])||near[2]&&!vertexAllowed(bb,j,ap[1])||near[3]&&!vertexAllowed(bb,j+1,ap[1]))return false;
  cells.set(key(i,j),{i,j,near});
 }
 if(!cells.has(0))return false;
 const visited=new Set([0]),queue=[cells.get(0)];
 for(let k=0;k<queue.length;k++){
  m.spend();const {i,j,near}=queue[k];
  for(const [x,y,connected] of [[i-1,j,near[0]],[i+1,j,near[1]],[i,j-1,near[2]],[i,j+1,near[3]]]){
   m.spend();if(!connected||x<0||y<0||x>=ap.length-1||y>=bp.length-1)continue;
   const id=key(x,y);if(cells.has(id)&&!visited.has(id)){visited.add(id);queue.push(cells.get(id));}
  }
 }
 return visited.size===cells.size;
}
export function nwValidateRoadCorridorContact(a,b,entities,m=nwCreateStructureMeter(),degrees=null){
 const prepare=r=>{
  m.spend(r.geometry.interior.length+2);
  const points=nwRoadCentreline(r,entities),segments=[];
  for(let i=0;i<points.length-1;i++){
   m.spend();segments.push({i,box:nwGeoBox([points[i],points[i+1]],m)});
  }
  return {id:r.id,startId:r.payload.startId,endId:r.payload.endId,points,segments,box:nwGeoBox(points,m)};
 };
 const aa=prepare(a),bb=prepare(b),radius=(a.payload.width+b.payload.width)/2;
 const evidence={affectedRecordIds:[a.id,b.id]};
 if(!nwGeoBoxesMeet(aa.box,bb.box,radius))return;
 for(const sa of aa.segments)for(const sb of bb.segments){
  m.spend();if(!nwGeoBoxesMeet(sa.box,sb.box,radius))continue;
  const i=sa.i,j=sb.i,ap=aa.points,bp=bb.points;
  const rel=nwGeoSegment(ap[i],ap[i+1],bp[j],bp[j+1],m);
  if(rel==='touch'){
   let terminal=null;
   for(const u of [i,i+1])for(const v of [j,j+1]){
    m.spend();const id=nwGeoEndpointId(aa,u);
    if(id&&id===nwGeoEndpointId(bb,v)&&nwGeoSame(ap[u],bp[v]))terminal=[u,v];
   }
   if(terminal){
    const [u,v]=terminal,af=u===i?i+1:i,bf=v===j?j+1:j;
    if(nwGeoPointNearSegment(ap[af],bp[j],bp[j+1],radius,m)&&!nwGeoLocalDeadEndCap(aa,af,ap[u],bp[bf],radius,degrees,m)||
       nwGeoPointNearSegment(bp[bf],ap[i],ap[i+1],radius,m)&&!nwGeoLocalDeadEndCap(bb,bf,bp[v],ap[af],radius,degrees,m))
     {if(nwGeoLocalPolylineContact(aa,bb,radius,degrees,m))return;
      nwGeoFail('junction corridor contact reaches a non-shared vertex outside permitted local junction contact', 'GEOMETRIC_CONFLICT',evidence);}
    continue;
   }
  }
  if(rel!=='disjoint'||nwGeoSegmentsNear(ap[i],ap[i+1],bp[j],bp[j+1],radius,m)){
   if(nwGeoLocalPolylineContact(aa,bb,radius,degrees,m))return;
   nwGeoFail('road corridor contact outside permitted shared junction','GEOMETRIC_CONFLICT',evidence);
  }
 }
}
// Shared read-only road centreline assembly. Call on structurally validated
// records; junction positions remain the authoritative terminal coordinates.
export function nwRoadCentreline(road,entities){
 return [entities.get(road.payload.startId).geometry.position,...road.geometry.interior,entities.get(road.payload.endId).geometry.position];
}
// Segment distances use the same represented binary64 hypot arithmetic as
// the relationship validator. These helpers are for validated road geometry,
// not admission or a replacement for exact orientation/clearance predicates.
export function nwRoadSegmentLength(a,b){return Math.hypot(a.x-b.x,a.y-b.y);}
// Operation-local construction budget, not a global intersection tolerance.
// Exact dyadic projection and cross products prevent cancellation at large coordinates.
export const NW_ROAD_CONSTRUCTION_DEVIATION=1e-9;
export function nwBoundedStraightInterior(a,b,p,m=nwCreateStructureMeter()){
 for(const v of [a,b,p])nwGeoPoint(v);
 m.spend(2*NW_GEOMETRY_LIMITS.exactSurcharge);
 const u=nwGeoVec(a,b),v=nwGeoVec(a,p),length2=nwGeoDot(u,u),along=nwGeoDot(u,v);
 if(along<=0n||along>=length2)return false;
 const cross=nwGeoCross(u,v),bound=nwGeoDyadic(NW_ROAD_CONSTRUCTION_DEVIATION);
 return cross*cross<=bound*bound*length2;
}
export function nwConstructRoadSplitPoint(a,b,d,m=nwCreateStructureMeter()){
 const len=nwRoadSegmentLength(a,b);
 if(!Number.isFinite(d)||d<=0||d>=len)return null;
 const t=d/len,normalize=x=>x===0?0:x;
 const p={x:normalize(a.x+(b.x-a.x)*t),y:normalize(a.y+(b.y-a.y)*t),z:0};
 if(!nwBoundedStraightInterior(a,b,p,m))return null;
 const cut=nwRoadSegmentLength(a,p),tail=nwRoadSegmentLength(p,b),bound=NW_ROAD_CONSTRUCTION_DEVIATION;
 if(Math.abs(cut-d)>bound||Math.abs(tail-(len-d))>bound)return null;
 return {p,cut};
}
export function nwRoadSegmentMetrics(points,index,prefix=0){
 const a=points[index],b=points[index+1],length=nwRoadSegmentLength(a,b);
 return {a,b,index,length,prefix,end:prefix+length};
}
// Resolve distance along an ordered centreline, then offset to the requested
// side. Keep sequential subtraction (rather than distance-prefix) to retain
// existing binary64 behavior near bends. Charge once per visited segment;
// stop at the first matching segment, including ambiguous boundaries.
export function nwRoadLocateStation(points,distance,side,width,tolerance,m){
 let remaining=distance;
 for(let i=0;i<points.length-1;i++){
  m.spend();const a=points[i],b=points[i+1],len=nwRoadSegmentLength(a,b);
  if(remaining<=len){
   if(remaining<=tolerance||len-remaining<=tolerance)return 'ambiguous';
   const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,s=side==='left'?1:-1,r=width/2;
   return {point:{x:a.x+ux*remaining-uy*r*s,y:a.y+uy*remaining+ux*r*s},normal:{x:-uy*s,y:ux*s},segment:i,points};
  }
  remaining-=len;
 }
 return 'outside';
}
// Checks structure + geometry. Relationship meaning, route continuity,
// permissions and host transition authorization remain distinct stages.
// Optional research counters: actual outer pair visits and narrow-phase dispatches.
// Default callers retain the same evidence shape, work charges and exact predicates.
// Research-only induction from a host-owned, fully validated, recursively
// frozen accepted base. Full structure precedes this boundary. Distinct
// records are changed, regardless of reported effects. Pure decorative
// worlds have only building/building cross-record geometric law.
// Both full and local pair validation enforce the same mutation-tested guard.
function nwGeoRequireBuildingSeparation(a,b,p,q,m){
 if(nwGeoPolygonsMeet(p,q,m))nwGeoFail('building overlap or touch','GEOMETRIC_CONFLICT',{affectedRecordIds:[a.id,b.id]});
}
function nwGeoLocalBoundary(base,project,m){
 if(!base||!Object.isFrozen(base)||!Object.isFrozen(base.world)||!Object.isFrozen(base.world.entities)||base.world.id!==project.world.id||base.world.relations.length||project.world.relations.length)return null;
 const prior=new Map();
 for(const e of base.world.entities){
  m.spend();
  if(!Object.isFrozen(e)||e.kind!=='building'||e.payload.functionalClass!=='decorative'||e.geometry.kind!=='localArea')return null;
  prior.set(e.id,e);
 }
 const changed=[],unchanged=new Set();
 for(const [i,e] of project.world.entities.entries()){
  m.spend();
  if(e.kind!=='building'||e.payload.functionalClass!=='decorative'||e.geometry.kind!=='localArea')return null;
  if(prior.get(e.id)===e)unchanged.add(i);else changed.push(i);
 }
 // Optimization crossover only; no admission or selection restriction.
 if(changed.length*4>project.world.entities.length)return null;
 return {changed,unchanged};
}
function nwGeoLocalBuildings(project,boundary,structure,m,counts,indexContext){
 const {changed,unchanged}=boundary,es=project.world.entities,rows=[];
 let pairs=0;
 if(changed.length)for(const [i,e] of es.entries()){
  m.spend();const g=e.geometry;if(e.kind==='bridgeSpan')bridgePresent=true;
  try{
   const ps=nwGeoPrepared(g,m);
   if(!unchanged.has(i)){
    nwGeoCheckCached(g.polygons,m);nwGeoCheckCached(ps,m);
    if(e.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   }
   rows.push({id:e.id,polygons:ps,box:nwGeoPolyBox(ps,m)});
  }catch(error){
   const d=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&d.code==='GEOMETRIC_CONFLICT'&&!d.affectedRecordIds.length)throw new NwDiagnosticError(d.code,d.message,{affectedRecordIds:[e.id]},'geometry');
   throw error;
  }
 }
 // Every changed record against all unchanged and every later changed
 // record. No trusted effect list or spatial membership excludes a pair.
 for(const i of changed)for(let j=0;j<rows.length;j++){
  m.spend();if(i===j||j<i&&!unchanged.has(j))continue;
  pairs++;if(counts)counts.buildingBuilding++;
  const a=rows[Math.min(i,j)],b=rows[Math.max(i,j)];
  if(nwGeoBoxesMeet(a.box,b.box))for(const p of a.polygons)for(const q of b.polygons){
   m.spend();if(counts)counts.buildingBuildingNarrow++;
   nwGeoRequireBuildingSeparation(a,b,p,q,m);
  }
 }
 return Object.freeze({stage:'geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,roads:0,buildings:es.length,work:m.snapshot(),locality:Object.freeze({pairs,unchanged:unchanged.size,changed:changed.length}),...(counts?{pairTelemetry:Object.freeze(counts)}:{}),...(indexContext!==null?{indexLifecycle:Object.freeze({roads:'scan',buildings:'scan'})}:{})});
}
function nwAccelerationOriginalnwValidateGeometry(project,m=nwCreateStructureMeter(),{pairTelemetry=false,broadPhase='scan',indexContext=null,localBase=null}={}){
 return nwLedgerMeasure(m,'geometry',()=>{
 if(broadPhase!=='scan'&&broadPhase!=='adaptive')nwGeoFail('unsupported internal broad phase','INVALID_INPUT');
 // Detach the previous state before any validation or mutation. A refusal,
 // exhaustion or unexpected throw leaves an empty context, never partial state.
 let previous=null;
 if(indexContext!==null){
  if(broadPhase!=='adaptive'||!NW_GEO_INDEX_CONTEXTS.has(indexContext))nwGeoFail('invalid internal index context','INVALID_INPUT');
  previous=NW_GEO_INDEX_CONTEXTS.get(indexContext);NW_GEO_INDEX_CONTEXTS.set(indexContext,null);
 }
 const counts=pairTelemetry?{roadRoad:0,buildingBuilding:0,roadBuilding:0,roadRoadNarrow:0,buildingBuildingNarrow:0,roadBuildingNarrow:0}:null;
 const structure=nwValidateStructure(project,m),entities=new Map(),roads=[],buildings=[],waters=[];let bridgePresent=false;
 const boundary=localBase?nwGeoLocalBoundary(localBase,project,m):null;
 if(boundary)return nwGeoLocalBuildings(project,boundary,structure,m,counts,indexContext);
 for(const e of project.world.entities){m.spend();entities.set(e.id,e);}
 for(const e of entities.values()){
  m.spend();const g=e.geometry;if(e.kind==='bridgeSpan')bridgePresent=true;
  try{
  if(g.kind==='area'){nwGeoCheckCached(g.polygons,m);if(e.kind==='waterBody')waters.push(e);}
  else if(g.kind==='localArea'){
   const ps=nwTwoKPreparedShape(g,m);
   if(e.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   if(e.kind==='assetDefinition'&&e.payload.assetKind==='functional-building'){const port=e.payload.ports[0];let faces=0;for(const polygon of g.polygons)for(let k=0;k<polygon.outer.length;k++){m.spend();if(nwEntranceFacePosition(polygon.outer[k],polygon.outer[(k+1)%polygon.outer.length],port.point,m))faces++;}if(faces!==1)nwGeoFail('functional stamp entrance must lie inside one exterior edge','GEOMETRIC_CONFLICT',{affectedRecordIds:[e.id]});}
   if(e.kind!=='assetDefinition')buildings.push({id:e.id,polygons:ps,box:nwGeoPolyBox(ps,m)});
  }else if(g.kind==='path'||g.kind==='freePath'){
   if(e.payload.width<NW_GEOMETRY_LIMITS.edge)nwGeoFail('width below numerical floor');
   const points=g.kind==='path'?nwRoadCentreline(e,entities):g.points;
   nwGeoCheckPath(points,m);
   if(e.kind==='road')roads.push({id:e.id,startId:e.payload.startId,endId:e.payload.endId,points,radius:e.payload.width/2,box:nwGeoBox(points,m)});
  }
  }catch(error){
   const d=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&d.code==='GEOMETRIC_CONFLICT'&&!d.affectedRecordIds.length)throw new NwDiagnosticError(d.code,d.message,{affectedRecordIds:[e.id]},'geometry');
   throw error;
  }
 }
 const rState=broadPhase==='adaptive'?nwGeoGridBuild(roads,m,previous?.roads,indexContext!==null):{index:null,mode:'scan'};
 const bState=broadPhase==='adaptive'?nwGeoGridBuild(buildings,m,previous?.buildings,indexContext!==null):{index:null,mode:'scan'};
 const ri=rState.index,bi=bState.index;
 for(let i=0;i<roads.length;i++){
  const js=nwGeoGridQuery(ri,roads[i].box,0,i+1,m);
  for(let k=0,j=js?js[0]:i+1;js?k<js.length:j<roads.length;k++,j=js?js[k]:j+1){
   m.spend();if(counts)counts.roadRoad++;if(nwGeoBoxesMeet(roads[i].box,roads[j].box)){if(counts)counts.roadRoadNarrow++;nwGeoRoadsMeet(roads[i],roads[j],m);}
  }
 }
 for(let i=0;i<buildings.length;i++){
  const a=buildings[i],js=nwGeoGridQuery(bi,a.box,0,i+1,m);
  for(let k=0,j=js?js[0]:i+1;js?k<js.length:j<buildings.length;k++,j=js?js[k]:j+1){
   m.spend();if(counts)counts.buildingBuilding++;const b=buildings[j];
   if(nwGeoBoxesMeet(a.box,b.box))for(const p of a.polygons)for(const q of b.polygons){
    m.spend();if(counts)counts.buildingBuildingNarrow++;nwGeoRequireBuildingSeparation(a,b,p,q,m);
   }
  }
 }
 for(const road of roads){
  const js=nwGeoGridQuery(bi,road.box,road.radius,0,m);
  for(let k=0,j=js?js[0]:0;js?k<js.length:j<buildings.length;k++,j=js?js[k]:j+1){
   const building=buildings[j];
   m.spend();if(counts)counts.roadBuilding++;if(nwGeoBoxesMeet(road.box,building.box,road.radius))for(const p of building.polygons){
    m.spend();if(counts)counts.roadBuildingNarrow++;if(nwGeoRoadHitsPolygon(road,p,m))nwGeoFail('road intersects building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,building.id]});
   }
  }
 }
 if(waters.length||bridgePresent)nwValidateWaterPhysical(project,m);
 if(indexContext!==null)NW_GEO_INDEX_CONTEXTS.set(indexContext,{roads:ri,buildings:bi});
 return Object.freeze({stage:'geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,roads:roads.length,buildings:buildings.length,work:m.snapshot(),...(counts?{pairTelemetry:Object.freeze(counts)}:{}),...(indexContext!==null?{indexLifecycle:Object.freeze({roads:rState.mode,buildings:bState.mode})}:{})});
 });
}

// Detached Royal Guardians research. No host integration and no externally
// supplied validation receipt. A successful full baseline geometry check is
// required before the closure can validate a narrow staged change.
function nwAccelerationOriginalnwCreateResearchLocalGeometry(base,m=nwCreateStructureMeter()){
 const baseline=nwValidateGeometry(base,m,{broadPhase:'adaptive'});
 const seen=nwPreparationFrozenSeen(m),todo=[base];
 while(todo.length){
  const v=todo.pop();m.spend();
  if(!v||typeof v!=='object'||seen.has(v))continue;
  if(!Object.isFrozen(v))nwGeoFail('local geometry baseline must be deeply immutable','INVALID_INPUT');
  seen.add(v);
  for(const x of Object.values(v)){m.spend();todo.push(x);}
 }
 const w=base.world,es=new Map(),buildings=[],roads=[],ordinals=new Map();let waterPresent=false;
 for(const e of w.entities){m.spend();es.set(e.id,e);if(e.kind==='waterBody'||e.kind==='bridgeSpan')waterPresent=true;}
 for(const e of es.values()){
  m.spend();
  if(e.kind==='building'){
   const polygons=nwGeoPrepared(e.geometry,m);
   ordinals.set(e.id,buildings.length);buildings.push({id:e.id,polygons,box:nwGeoPolyBox(polygons,m)});
  }else if(e.kind==='road'){
   const points=nwRoadCentreline(e,es),radius=e.payload.width/2,box=nwGeoBox(points,m);
   const pad=radius+1e-7;
   roads.push({id:e.id,points,radius,box,indexBox:{minX:box.minX-pad,minY:box.minY-pad,maxX:box.maxX+pad,maxY:box.maxY+pad}});
  }
 }
 const buildingGrid=nwGeoGridBuild(buildings,m).index;
 const roadGrid=nwGeoGridBuild(roads.map(r=>{m.spend();return {id:r.id,box:r.indexBox};}),m).index;
 return Object.freeze({
  // No changes are written to the baseline, index, or accepted world.
  // Null is a deliberate unsupported-scope refusal, not successful proof.
  validate(project,q=nwCreateStructureMeter(),capture=null){
   if(waterPresent)return null;
   const n=project.world;
   if(project.schemaVersion!==base.schemaVersion||n.id!==w.id||n.name!==w.name||n.units!==w.units||n.coordinateSystem!==w.coordinateSystem||n.policies!==w.policies)return null;
   let building=null,path=null,changedConnection=null,copy=false,copyStructure=null;const bindings=[];
   if(n.entities.length===w.entities.length+2&&n.relations.length===w.relations.length+3){
    copyStructure=nwValidateStructure(project,q);copy=true;
    for(let i=0;i<w.entities.length;i++){q.spend();if(n.entities[i]!==w.entities[i])return null;}
    for(let i=0;i<w.relations.length;i++){q.spend();if(n.relations[i]!==w.relations[i])return null;}
    for(let i=w.entities.length;i<n.entities.length;i++){q.spend();const e=n.entities[i];if(e.kind==='building'&&e.payload.functionalClass==='access-required'&&e.geometry.kind==='localArea'&&!building)building=e;else if(e.kind==='accessPath'&&e.geometry.kind==='freePath'&&!path)path=e;else return null;}
    if(!building||!path)return null;
    for(let i=w.relations.length;i<n.relations.length;i++){q.spend();const r=n.relations[i];if(r.kind==='access-binding'&&r.sourceId===building.id&&r.targetId===path.id)bindings.push(r);}
    if(bindings.length!==1)return null;
   }else{
    if(n.allocation!==w.allocation||n.entities.length!==w.entities.length||n.relations.length!==w.relations.length)return null;
    for(let i=0;i<w.entities.length;i++){
     q.spend();const old=w.entities[i],next=n.entities[i];if(old===next)continue;
     if(old.id!==next.id||old.kind!==next.kind||old.origin!==next.origin||old.payload!==next.payload)return null;
     if(old.kind==='building'&&old.payload.functionalClass==='access-required'&&!building&&old.geometry.kind==='localArea'&&next.geometry.kind==='localArea'){
      if(old.geometry.polygons!==next.geometry.polygons||old.geometry.transform.rotation!==next.geometry.transform.rotation)return null;building=next;
     }else if(old.kind==='accessPath'&&!path&&old.geometry.kind==='freePath'&&next.geometry.kind==='freePath')path=next;else return null;
    }
    if(!building)return null;
    for(const r of w.relations){q.spend();if(r.kind==='access-binding'&&r.sourceId===building.id)bindings.push(r);}
    if(bindings.length!==1||es.get(bindings[0].targetId)?.kind!=='accessPath'||path&&path.id!==bindings[0].targetId)return null;
    for(let i=0;i<w.relations.length;i++){q.spend();const old=w.relations[i],next=n.relations[i];if(old!==next&&(old.id!==next.id||old.kind!=='connection'||next.kind!==old.kind||old.sourceId!==bindings[0].targetId||next.sourceId!==old.sourceId))return null;if(old!==next)changedConnection=next;}
   }
   // Full structural law still runs, including every entity, relation,
   // allocator and policy. Only unchanged GEOMETRY checks are inherited.
   const structure=copyStructure??nwValidateStructure(project,q);
   let polygons;
   try{
    polygons=nwTwoKPreparedShape(building.geometry,q);
    if(building.payload.height<NW_GEOMETRY_LIMITS.edge)nwGeoFail('height below numerical floor');
   }catch(error){
    const e=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&e.code==='GEOMETRIC_CONFLICT'&&!e.affectedRecordIds.length)throw new NwDiagnosticError(e.code,e.message,{affectedRecordIds:[building.id]},'geometry');throw error;
   }
   if(path)try{
    if(path.payload.width<NW_GEOMETRY_LIMITS.edge)nwGeoFail('width below numerical floor');
    nwGeoCheckPath(path.geometry.points,q);
   }catch(error){
    const e=nwGetDiagnostic(error);if(nwIsEngineRefusal(error,'geometry')&&e.code==='GEOMETRIC_CONFLICT'&&!e.affectedRecordIds.length)throw new NwDiagnosticError(e.code,e.message,{affectedRecordIds:[path.id]},'geometry');throw error;
   }
   const moved={id:building.id,polygons,box:nwGeoPolyBox(polygons,q)},ordinal=copy?buildings.length:ordinals.get(building.id);
   const bh=nwGeoGridQuery(buildingGrid,moved.box,0,0,q),rh=nwGeoGridQuery(roadGrid,moved.box,0,0,q);
   let buildingVisits=0,roadVisits=0;
   for(const i of bh??buildings.keys()){
    q.spend();if(i===ordinal)continue;buildingVisits++;
    const other=buildings[i];if(!nwGeoBoxesMeet(moved.box,other.box))continue;
    const [a,b]=i<ordinal?[other,moved]:[moved,other];
    for(const p of a.polygons)for(const r of b.polygons){q.spend();nwGeoRequireBuildingSeparation(a,b,p,r,q);}
   }
   for(const i of rh??roads.keys()){
    q.spend();roadVisits++;const road=roads[i];
    if(nwGeoBoxesMeet(road.box,moved.box,road.radius))for(const p of moved.polygons){
     q.spend();if(nwGeoRoadHitsPolygon(road,p,q))nwGeoFail('road intersects building footprint','GEOMETRIC_CONFLICT',{affectedRecordIds:[road.id,moved.id]});
    }
   }
   if(capture!==null){q.spend();capture({building,path,connection:changedConnection});}
   return Object.freeze({stage:'research-local-geometry',entityCount:structure.entityCount,relationCount:structure.relationCount,baselineEntities:baseline.entityCount,copy,buildingId:building.id,pathId:bindings[0].targetId,buildingVisits,roadVisits,fallbacks:Number(bh===null)+Number(rh===null),work:q.snapshot()});
  }
 });
}

// Native relationship-stage helpers. Call only on structurally validated records.
export function nwGeometryPointLocation(point,polygons,m){
 nwGeoPoint(point);
 let boundary=false;
 for(const p of polygons){m.spend();const loc=nwGeoInPolygon(point,p,m);
  if(loc==='inside')return loc;if(loc==='boundary')boundary=true;}
 return boundary?'boundary':'outside';
}
export function nwGeometryWorldPolygons(entity,m){
 return entity.geometry.kind==='localArea'?nwGeoPrepared(entity.geometry,m):entity.geometry.polygons;
}
export function nwGeometryPathHitsPolygons(points,radius,polygons,m){
 m.spend();return nwPureFact(m,'corridor-contact-v1',[points,nwTwoKGeometryOrigins.get(polygons)??polygons],radius,()=>{
  for(const p of polygons){m.spend();if(nwGeoRoadHitsPolygon({points,radius},p,m))return true;}
  return false;
 });
}
export function nwGeometrySegmentsNear(a,b,c,d,radius,m){
 return nwGeoSegmentsNear(a,b,c,d,radius,m);
}

// Exact occupied polygon contact, including boundaries; no bbox-only demolition.
export function nwGeometryPolygonsContact(a,b,m){
 if(!nwGeoBoxesMeet(nwGeoPolyBox(a,m),nwGeoPolyBox(b,m)))return false;
 for(const p of a)for(const q of b){m.spend();if(nwGeoPolygonsMeet(p,q,m))return true;}
 return false;
}

// Intrinsic area validation for detached staging; no world admission.
// Reuse the exact ring checks and projection used by full geometry validation.
export function nwValidateAreaShape(entity,m){
 if(!['area','localArea'].includes(entity.geometry.kind))nwGeoFail('area shape required');
 if(entity.geometry.kind==='localArea')nwTwoKPreparedShape(entity.geometry,m);else nwGeoCheckCached(entity.geometry.polygons,m);
}


// Entrance interpolation can round off an oblique local face by a few
// binary64 ulps. Only this named-face witness has a roundoff allowance;
// polygon topology and unrelated collision predicates remain exact.
export function nwEntranceFacePosition(a,b,p,m){
 m.spend();const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!(len>0))return null;
 const ux=dx/len,uy=dy/len,x=p.x-a.x,y=p.y-a.y;
 const along=x*ux+y*uy,perp=x*uy-y*ux;
 const roundoff=32*Number.EPSILON*Math.max(1,Math.abs(a.x),Math.abs(a.y),Math.abs(b.x),Math.abs(b.y),Math.abs(p.x),Math.abs(p.y));
 if(dx===0||dy===0){
  if(nwOrientation(a,b,p,m)!==0||p.x<Math.min(a.x,b.x)||p.x>Math.max(a.x,b.x)||p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y))return null;
 }else if(Math.abs(perp)>roundoff||along< -roundoff||along>len+roundoff)return null;
 const axis=Math.abs(dx)>=Math.abs(dy)?'x':'y';
 return {fraction:(p[axis]-a[axis])/(b[axis]-a[axis]),along,len,roundoff};
}


// RS-B correction: construct the representable interpolation of a strict
// interior split. A tiny interpolation rounding displacement is permitted
// only at construction; all downstream topology, width and collision
// checks operate on the actual represented points, not an idealized line.
export function nwInteriorSplitPoint(a,b,fraction,m){
 m.spend();
 if(!Number.isFinite(fraction)||fraction<=0||fraction>=1)return null;
 const p={x:a.x+(b.x-a.x)*fraction||0,y:a.y+(b.y-a.y)*fraction||0};
 const witness=nwEntranceFacePosition(a,b,p,m);
 if(!witness||witness.fraction<=0||witness.fraction>=1||witness.along<=0||witness.along>=witness.len)return null;
 return p;
}

// Detached access candidate geometry uses the exact full-world path law.
export function nwValidateCandidatePath(points,m){nwGeoCheckPath(points,m);}

// RL-2B read-only occupied-area classification, for accepted native polygons.
// No clipping or sampled floating-point midpoint: evaluate exact doubled
// dyadic midpoint coordinates on boundary pieces between contact vertices.
function nwCensusEdges(ps,m){
 const edges=[];for(const p of ps)for(const ring of nwGeoRings(p))for(let i=0;i<ring.length;i++){m.spend();edges.push([ring[i],ring[(i+1)%ring.length]]);}
 return edges;
}
function nwCensusMidpoint(a,b,edges,m){
 const x=nwGeoDyadic(a.x)+nwGeoDyadic(b.x),y=nwGeoDyadic(a.y)+nwGeoDyadic(b.y);
 let winding=0;
 for(const [c,d] of edges){
  m.spend(NW_GEOMETRY_LIMITS.exactSurcharge);
  const cx=2n*nwGeoDyadic(c.x),cy=2n*nwGeoDyadic(c.y),dx=2n*nwGeoDyadic(d.x),dy=2n*nwGeoDyadic(d.y);
  if(y<cy&&y<dy||y>cy&&y>dy)continue;
  const sign=nwGeoSign((dx-cx)*(y-cy)-(dy-cy)*(x-cx));
  if(!sign&&(x>=cx&&x<=dx||x>=dx&&x<=cx)){
   return nwGeoDot(nwGeoVec(a,b),nwGeoVec(c,d))>0n?'same':'opposite';
  }
  if(cy<=y&&dy>y&&sign>0)winding++;
  if(cy>y&&dy<=y&&sign<0)winding--;
 }
 return winding?'inside':'outside';
}
function nwCensusBoundary(a,b,m,visit){
 for(const [u,v] of a){
  m.spend();const cuts=[u,v],axis=u.x!==v.x?'x':'y',ascending=u[axis]<v[axis];
  for(const [c,d] of b){
   const relation=nwGeoSegment(u,v,c,d,m);
   if(relation==='cross')return true;
   if(relation==='disjoint')continue;
   visit('contact');
   for(const p of [c,d])if(nwGeoOn(u,v,p)&&nwGeoOrient(u,v,p,m)===0)cuts.push(p);
  }
  cuts.sort((p,q)=>{m.spend();return ascending?p[axis]-q[axis]:q[axis]-p[axis];});
  for(let i=1;i<cuts.length;i++){m.spend();if(!nwGeoSame(cuts[i-1],cuts[i]))visit(nwCensusMidpoint(cuts[i-1],cuts[i],b,m));}
 }
 return false;
}
export function nwClassifyOccupiedArea(subject,land,m=nwCreateStructureMeter()){
 if(!nwGeoBoxesMeet(nwGeoPolyBox(subject,m),nwGeoPolyBox(land,m)))return 'disjoint';
 const a=nwCensusEdges(subject,m),b=nwCensusEdges(land,m);let overlap=false,outside=false,contact=false;
 // All accepted outer and hole rings have occupied material to their left.
 // Proper crossings imply positive overlap and subject material outside.
 // Otherwise exact open edge pieces determine side; reverse pass detects
 // land holes or islands wholly enclosed by the subject.
 if(nwCensusBoundary(a,b,m,loc=>{
  if(loc==='contact')contact=true;
  else if(loc==='inside'||loc==='same')overlap=true;
  else if(loc==='outside'||loc==='opposite')outside=true;
 }))return 'partial-overlap';
 if(!overlap||!outside){
  if(nwCensusBoundary(b,a,m,loc=>{
   if(loc==='contact')contact=true;
   else if(loc==='inside'){overlap=true;outside=true;}
   else if(loc==='same')overlap=true;
  }))return 'partial-overlap';
 }
 return overlap?(outside?'partial-overlap':'contained'):contact?'boundary-contact':'disjoint';
}
export function nwLandCensus(project,containerId,revision){
 const budget=2000000,m=nwCreateStructureMeter(budget),es=new Map();
 for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 const target=es.get(containerId);
 if(!target||!['parcel','region','settlement'].includes(target.kind))nwGeoFail('census requires an accepted land container','INVALID_INPUT');
 const land=nwGeometryWorldPolygons(target,m),box=nwGeoPolyBox(land,m),buildings=[],roads=[];
 const counts={contained:0,partialOverlap:0,boundaryContact:0,disjoint:0,occupied:0,roadCenterlineContact:0,roadCorridorContact:0};
 for(const e of es.values()){
  m.spend();
  if(e.kind==='building'){
   const classification=nwClassifyOccupiedArea(nwGeometryWorldPolygons(e,m),land,m);
   buildings.push({id:e.id,classification});
   if(classification==='contained')counts.contained++;
   else if(classification==='partial-overlap')counts.partialOverlap++;
   else if(classification==='boundary-contact')counts.boundaryContact++;
   else counts.disjoint++;
  }else if(e.kind==='road'){
   const points=nwRoadCentreline(e,es),radius=e.payload.width/2;
   const near=nwGeoBoxesMeet(nwGeoBox(points,m),box,radius);
   const centerlineContact=near&&nwGeometryPathHitsPolygons(points,0,land,m);
   const corridorContact=centerlineContact||near&&nwGeometryPathHitsPolygons(points,radius,land,m);
   roads.push({id:e.id,centerlineContact,corridorContact});
   if(centerlineContact)counts.roadCenterlineContact++;
   if(corridorContact)counts.roadCorridorContact++;
  }
 }
 counts.occupied=counts.contained+counts.partialOverlap;
 const order=(a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;};
 buildings.sort(order);roads.sort(order);
 return {containerId,revision,buildings,roads,counts,work:{...m.snapshot(),budget}};
}


export function nwAccelerationGridBuild(rows,m,prior=null,retain=false){return nwGeoGridBuild(rows,m,prior,retain); }

export function nwValidateGeometry(...args){return nwAccelerationNumbers("geometry",()=>accelerationClock("full-geometry",args[1],()=>nwAccelerationOriginalnwValidateGeometry(...args)));}

function nwGeoCheckPolygons(...args){return accelerationClock("polygon-check",args[1],()=>nwAccelerationOriginalnwGeoCheckPolygons(...args));}

function nwGeoTransformPolygons(...args){return accelerationClock("world-transform",args[2],()=>nwAccelerationOriginalnwGeoTransformPolygons(...args));}

function nwGeoCheckPath(...args){return accelerationClock("path-check",args[1],()=>nwAccelerationOriginalnwGeoCheckPath(...args));}

function nwGeoGridBuild(...args){return accelerationClock("grid-build",args[1],()=>nwAccelerationOriginalnwGeoGridBuild(...args));}

function nwGeoRoadsMeet(...args){return accelerationClock("road-pair",args[2],()=>nwAccelerationOriginalnwGeoRoadsMeet(...args));}

function nwGeoRoadHitsPolygon(...args){return accelerationClock("road-building-pair",args[2],()=>nwAccelerationOriginalnwGeoRoadHitsPolygon(...args));}

function nwGeoPolygonsMeet(...args){return accelerationClock("building-pair",args[2],()=>nwAccelerationOriginalnwGeoPolygonsMeet(...args));}

const nwTwoKGeometryOrigins=new WeakMap();
export function nwTwoKPolygonsOrigin(ps){return nwTwoKGeometryOrigins.get(ps); }

function nwTwoKPreparedShape(g,m){let ps; nwPureFact(m,'local-world-shape-v1',[g],0,()=>{nwGeoCheckPolygons(g.polygons,m);ps=nwGeoPrepared(g,m);nwGeoCheckPolygons(ps,m);return true;});return ps??nwGeoPrepared(g,m); }

function nwTwoKAdjacent(a,b,c,m){m.spend();if(nwGeoOrient(a,b,c,m)!==0)return 'touch';return nwGeoOn(a,b,c)||nwGeoOn(b,c,a)?'overlap':'touch'; }

export function nwCreateResearchLocalGeometry(...args){return accelerationClock("preparation-geometry-guardian",args[1],()=>nwAccelerationOriginalnwCreateResearchLocalGeometry(...args));}

let accelerationNumbers=null,accelerationNumberRows=[],accelerationNumberDrops=0;
export function nwAccelerationNumbers(kind,run){const prior=accelerationNumbers,row={kind,calls:0,hits:0,misses:0,overflow:0,maxSize:0,capacity:2048},scope={row,cache:new Map()};accelerationNumbers=scope;try{return run();}finally{accelerationNumbers=prior;if(accelerationNumberRows.length<64)accelerationNumberRows.push({...row});else accelerationNumberDrops++;}}
function nwGeoDyadic(n){const s=accelerationNumbers;if(!s)return nwAccelerationDyadicOriginal(n);s.row.calls++;if(s.cache?.has(n)){s.row.hits++;return s.cache.get(n);}const value=nwAccelerationDyadicOriginal(n);s.row.misses++;if(s.cache){if(s.cache.size<s.row.capacity){s.cache.set(n,value);s.row.maxSize=Math.max(s.row.maxSize,s.cache.size);}else s.row.overflow++;}return value;}
export function nwAccelerationExactNumber(n){return nwGeoDyadic(n);}
export function nwAccelerationRing(r,sign,m){return nwGeoCheckRing(r,sign,m);}
export function nwAccelerationNumberStats(reset=false){const result={rows:accelerationNumberRows.map(r=>({...r})),dropped:accelerationNumberDrops,active:accelerationNumbers!==null};if(reset){accelerationNumberRows=[];accelerationNumberDrops=0;}return result;}

// Read-only bounded closure for tiny free dead ends at moving bridge junctions.
// Eligibility uses the existing exact local-cap witness, not a new length cap.
// Policy is checked separately on every resulting automated write.
export function nwBridgeJunctionFollowers(world,moved,selected,m=nwCreateStructureMeter(),entities=null){
 if(!moved.size)return [];
 const es=entities??new Map(world.entities.map(e=>{m.spend();return [e.id,e];})),carriers=new Set();
 for(const e of es.values()){m.spend();if(e.kind==='bridgeSpan')for(const a of e.geometry.intervals){m.spend();carriers.add(a.carrierId);}}
 if(!carriers.size)return [];
 const degrees=nwRoadTerminalDegrees(es,m),incident=new Map(),blocked=new Set(),result=[];
 for(const e of es.values()){m.spend();if(e.kind==='road')for(const id of [e.payload.startId,e.payload.endId]){m.spend();const rows=incident.get(id)||[];rows.push(e);incident.set(id,rows);}}
 for(const r of world.relations){m.spend();if(!['admin-owner','member-of'].includes(r.kind)){blocked.add(r.sourceId);blocked.add(r.targetId);}}
 for(const road of es.values()){
  m.spend();if(road.kind!=='road'||selected.has(road.id)||road.geometry.interior.length||road.payload.rights!=='public'||blocked.has(road.id))continue;
  const start=moved.has(road.payload.startId),end=moved.has(road.payload.endId);if(start===end)continue;
  const sharedId=start?road.payload.startId:road.payload.endId,junctionId=start?road.payload.endId:road.payload.startId;
  if(degrees.get(junctionId)!==1||blocked.has(junctionId))continue;
  const points=nwRoadCentreline(road,es),prepared={points,startId:road.payload.startId,endId:road.payload.endId};let eligible=false;
  for(const other of incident.get(sharedId)||[]){
   m.spend();if(other.id===road.id||!carriers.has(other.id))continue;
   const p=nwRoadCentreline(other,es),far=other.payload.startId===sharedId?p[1]:p.at(-2);
   if(nwGeoLocalDeadEndCap(prepared,start?1:0,es.get(sharedId).geometry.position,far,(road.payload.width+other.payload.width)/2,degrees,m))eligible=true;
  }
  if(eligible)result.push({roadId:road.id,junctionId,sharedId});
 }
 return result;
}

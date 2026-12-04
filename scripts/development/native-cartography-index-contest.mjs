// RC-2A research-only broad-phase prototypes. No runtime imports from this module.
// The full-scan oracle preserves the exact current outer predicate and pair order.
// Index results are candidates only, not geometric or authority approval.
import {nwGeometryWorldPolygons,nwRoadCentreline} from '../../src/native/world-geometry.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {performance} from 'node:perf_hooks';
import {nwRecoveryIndex,nwRecoveryEqual} from '../../src/native/world-access-inventory.js';

const EPS=1e-8,GUARD=1e-7,CELL_CAP=256;
export const RC_INDEX_OPTIONS=Object.freeze(['scan','sorted-x','grid-16','grid-48','grid-128']);
const round=n=>Math.round(n*1000)/1000;
function box(points,m){
 const b={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of points){m.spend();b.minX=Math.min(b.minX,p.x);b.minY=Math.min(b.minY,p.y);b.maxX=Math.max(b.maxX,p.x);b.maxY=Math.max(b.maxY,p.y);}
 return Object.freeze(b);
}
export function rcIndexRows(project,m=nwCreateStructureMeter()){
 const es=new Map();for(const e of project.world.entities){m.spend();es.set(e.id,e);}
 const roads=[],buildings=[];
 for(const e of es.values()){
  m.spend();if(e.kind==='road')roads.push(Object.freeze({id:e.id,box:box(nwRoadCentreline(e,es),m),radius:e.payload.width/2}));
  else if(e.kind==='building'){
   const ps=nwGeometryWorldPolygons(e,m);
   buildings.push(Object.freeze({id:e.id,box:box(ps.flatMap(p=>p.outer),m),radius:0,polygonCount:ps.length}));
  }
 }
 return Object.freeze({roads:Object.freeze(roads),buildings:Object.freeze(buildings)});
}
const meets=(a,b,pad)=>{const r=pad+EPS;return a.maxX+r>=b.minX&&b.maxX+r>=a.minX&&a.maxY+r>=b.minY&&b.maxY+r>=a.minY;};
function build(rows,kind,m,mutable=false){
 if(mutable){rows=rows.map(r=>{m.spend();return r;});}
 let entries=0,cells=0,overflow=0;
 if(kind==='scan')return {rows,query:()=>rows.map((_,i)=>i),stats:{entries:0,cells:0,overflow:0}};
 if(kind==='sorted-x'){
  const sorted=rows.map((_,i)=>{m.spend();return i;}).sort((a,b)=>{m.spend();return rows[a].box.minX-rows[b].box.minX||a-b;});
  return {rows,query:(q,pad,m,stats)=>{
   const out=[];for(const i of sorted){
    m.spend();stats.indexVisits++;const b=rows[i].box;
    if(b.minX>q.maxX+pad+EPS+GUARD)break;
    if(b.maxX+pad+EPS+GUARD>=q.minX)out.push(i);
   }return out;
  },stats:{entries:sorted.length,cells:0,overflow:0}};
 }
 const size=Number(kind.slice(5)),map=new Map(),large=[];
 if(![16,48,128].includes(size))throw Error('unknown index');
 const range=(b,pad=0)=>{const r=pad?pad+EPS+GUARD:0;return [Math.floor((b.minX-r)/size),Math.floor((b.maxX+r)/size),Math.floor((b.minY-r)/size),Math.floor((b.maxY+r)/size)];};
 const count=([x0,x1,y0,y1])=>(x1-x0+1)*(y1-y0+1);
 const each=(r,fn)=>{for(let x=r[0];x<=r[1];x++)for(let y=r[2];y<=r[3];y++)fn(x+','+y);};
 for(let i=0;i<rows.length;i++){
  m.spend();const r=range(rows[i].box);
  if(count(r)>CELL_CAP){large.push(i);overflow++;entries++;continue;}
  each(r,key=>{m.spend();let a=map.get(key);if(!a){a=[];map.set(key,a);cells++;}a.push(i);entries++;});
 }
 function replaceRows(next,m){
  if(!mutable||next.length!==rows.length)throw Error('fixed-inventory update required');
  let changed=0;
  // Research proof only: scan IDs and boxes to discover changes. No claim
  // that this is already dependency-driven, or safe for inserted/retired IDs.
  for(let i=0;i<rows.length;i++){
   m.spend();const prior=rows[i],row=next[i];
   if(prior.id!==row.id)throw Error('fixed-inventory update identity differs');
   if(prior.radius===row.radius&&prior.polygonCount===row.polygonCount&&['minX','minY','maxX','maxY'].every(k=>prior.box[k]===row.box[k]))continue;
   changed++;const old=range(prior.box),fresh=range(row.box);
   if(count(old)>CELL_CAP){
    const j=large.findIndex(v=>{m.spend();return v===i;});if(j<0)throw Error('missing overflow record');
    m.spend(large.length-j);large.splice(j,1);entries--;overflow--;
   }else each(old,key=>{m.spend();const a=map.get(key);if(!a)throw Error('missing old bucket');const j=a.findIndex(v=>{m.spend();return v===i;});if(j<0)throw Error('missing old entry');m.spend(a.length-j);a.splice(j,1);entries--;if(!a.length){map.delete(key);cells--;}});
   if(count(fresh)>CELL_CAP){m.spend();large.push(i);overflow++;entries++;}
   else each(fresh,key=>{m.spend();let a=map.get(key);if(!a){a=[];map.set(key,a);cells++;}a.push(i);entries++;});
   rows[i]=row;
  }
  return changed;
 }
 return {rows,replaceRows,query:(q,pad,m,stats)=>{
  // Add a conservative rounding guard on query only; final box test is
  // precisely the original predicate. Overflow records are never omitted.
  const r=range(q,pad+EPS+GUARD);
  if(count(r)>CELL_CAP){
   stats.fallbackQueries++;const out=[];for(let i=0;i<rows.length;i++){m.spend();stats.indexVisits++;out.push(i);}return out;
  }
  const out=new Set();
  for(const i of large){m.spend();stats.indexVisits++;out.add(i);}
  each(r,key=>{m.spend();stats.cellVisits++;for(const i of map.get(key)||[]){m.spend();stats.indexVisits++;out.add(i);}});
  return [...out];
 },get stats(){return {entries,cells,overflow};}};
}
export function rcContest(rows,kind,repeats=3,previous=null){
 if(!RC_INDEX_OPTIONS.includes(kind)||!Number.isInteger(repeats)||repeats<1||repeats>4)throw Error('unsupported contest');
 if(previous&&!kind.startsWith('grid-'))throw Error('updates only for detached grid');
 const buildMeter=nwCreateStructureMeter(),t0=performance.now(),ri=build((previous||rows).roads,kind,buildMeter,!!previous),bi=build((previous||rows).buildings,kind,buildMeter,!!previous),buildMs=round(performance.now()-t0);
 let update=null;
 if(previous){
  const m=nwCreateStructureMeter(),start=performance.now(),changed=ri.replaceRows(rows.roads,m)+bi.replaceRows(rows.buildings,m);
  update={changed,work:m.snapshot().spent,ms:round(performance.now()-start)};
 }
 const samples=[];let result=null;
 for(let repeat=0;repeat<repeats;repeat++){
  const m=nwCreateStructureMeter(),stats={pairVisits:0,indexVisits:0,cellVisits:0,fallbackQueries:0,narrow:{roadRoad:0,buildingBuilding:0,roadBuilding:0}},pairs=[],t=performance.now();
  function scan(left,index,same,key,pad){
   for(let i=0;i<left.length;i++){
    m.spend();const a=left[i],r=pad?a.radius:0;
    // Baseline uses original nested loop bounds and no materialized
    // candidate list. Indexed queries produce canonical right indices.
    let js=null;
    if(kind!=='scan'){
     js=index.query(a.box,r,m,stats).filter(j=>{m.spend();return !same||j>i;}).sort((u,v)=>{m.spend();return u-v;});
    }
    const visit=j=>{
     m.spend();stats.pairVisits++;const b=index.rows[j];
     if(meets(a.box,b.box,r)){
      pairs.push([key,a.id,b.id]);stats.narrow[key]+=key==='buildingBuilding'?(a.polygonCount||1)*(b.polygonCount||1):key==='roadBuilding'?(b.polygonCount||1):1;
     }
    };
    if(js){for(const j of js)visit(j);}else for(let j=same?i+1:0;j<index.rows.length;j++)visit(j);
   }
  }
  scan(rows.roads,ri,true,'roadRoad',false);
  scan(rows.buildings,bi,true,'buildingBuilding',false);
  scan(rows.roads,bi,false,'roadBuilding',true);
  const sample={...stats,queryWork:m.snapshot().spent,queryMs:round(performance.now()-t)};
  if(result&&JSON.stringify(result.pairs)!==JSON.stringify(pairs))throw Error('nondeterministic candidate order');
  result={pairs,stats};samples.push(sample);
 }
 return {kind,pairs:result.pairs,buildWork:buildMeter.snapshot().spent,buildMs,...(update?{update}:{}),storage:{entries:ri.stats.entries+bi.stats.entries,cells:ri.stats.cells+bi.stats.cells,overflow:ri.stats.overflow+bi.stats.overflow},samples};
}


// RC-4A detached access dependency census. No runtime imports from this
// research module. Full inventory is still authoritative. This intentionally
// includes old and new obstacle envelopes, not just the destination.
// It is a conservative candidate set, not proof of unaffected relationships.
export function rcAccessDependencyProbe(base,staged,m=nwCreateStructureMeter()){
 const before=nwRecoveryIndex(base,m),after=nwRecoveryIndex(staged,m);
 const targets=new Set(),byProvider=new Map(),routes=[],all=new Set();
 const padded=(b,r)=>({minX:b.minX-r,minY:b.minY-r,maxX:b.maxX+r,maxY:b.maxY+r});
 const boxes=(e,es)=>{
  if(e.kind==='building')return box(nwGeometryWorldPolygons(e,m).flatMap(p=>p.outer),m);
  if(e.kind==='road')return padded(box(nwRoadCentreline(e,es),m),e.payload.width/2);
  return null;
 };
 function link(provider,target){m.spend();let list=byProvider.get(provider);if(!list){list=new Set();byProvider.set(provider,list);}list.add(target);}
 for(const [id,binding] of before.bindings){
  m.spend();if(!after.es.has(id))continue;
  all.add(id);const path=before.es.get(binding.targetId);
  link(binding.targetId,id);
  for(const c of before.connections.get(binding.targetId)||[])link(c.targetId,id);
  if(path?.kind==='accessPath')routes.push({id,box:padded(box(path.geometry.points,m),path.payload.width/2)});
 }
 // Policy and relationship changes are out of scope for this proof;
 // conservative full candidate fallback, not a claim of validated authority.
 let fallback=null;
 if(!nwRecoveryEqual(base.world.policies,staged.world.policies,m))fallback='policy-change';
 else if(!nwRecoveryEqual(base.world.relations,staged.world.relations,m))fallback='relationship-change';
 const obstacles=[],ids=new Set([...before.es.keys(),...after.es.keys()]);let changed=0;
 if(!fallback)for(const id of ids){
  m.spend();const a=before.es.get(id),b=after.es.get(id),kind=(b||a).kind;
  if(a&&b&&a.kind!==b.kind){fallback='kind-change';break;}
  if(kind==='road'){
   // Junction motion can alter a road without changing the road record.
   if(a&&b&&nwRecoveryEqual(a,b,m)&&nwRecoveryEqual(nwRoadCentreline(a,before.es),nwRoadCentreline(b,after.es),m))continue;
  }else if(nwRecoveryEqual(a,b,m))continue;
  changed++;
  if(kind==='settlement'||kind==='region'){fallback='scope-change';break;}
  if(all.has(id))targets.add(id);
  for(const target of byProvider.get(id)||[]){m.spend();targets.add(target);}
  if(kind==='building'||kind==='road'){
   for(const [e,es] of [[a,before.es],[b,after.es]])if(e)obstacles.push({id,box:boxes(e,es)});
  }
 }
 let boxVisits=0;
 if(!fallback)for(const obstacle of obstacles)for(const route of routes){
  m.spend();boxVisits++;
  // The original access path/obstacle exact tests remain the oracle.
  // Extra candidates (including old footprints) are deliberately allowed.
  if(meets(obstacle.box,route.box,1e-7))targets.add(route.id);
 }
 const candidateIds=[...(fallback?all:targets)].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;});
 return {candidateIds,fallback,bindings:all.size,changed,obstacleEnvelopes:obstacles.length,boxVisits,work:m.snapshot().spent};
}

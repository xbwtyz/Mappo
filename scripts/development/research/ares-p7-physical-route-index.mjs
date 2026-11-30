import {utf8Size} from '../../../src/data/project-format.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {buildingExteriorRingsS10} from '../../../src/core/building-geometry-adapter-s10.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';

// Search preparation only. The original route resolver still performs every
// narrow-phase test; independent city verification always receives the full city.
export const P7_ROUTE_INDEX_LIMITS=Object.freeze({records:20000,chars:8000000});
const meets=(a,b)=>a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY;
function bounds(points,b){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of points){b.spend();if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return null;minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
 return minX===Infinity?null:{minX,minY,maxX,maxY};
}
function roofs(h){const roots=h.geometry?.regions?.filter(r=>r.parentId===null);return roots?.length>1?roots.map(r=>r.ring):buildingExteriorRingsS10(h);}
function freeze(value,b){b.spend();if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child,b);Object.freeze(value);}return value;}
function tree(rows,b){
 if(!rows.length)return null;
 b.spend(rows.length);
 const box={minX:Math.min(...rows.map(r=>r.box.minX)),minY:Math.min(...rows.map(r=>r.box.minY)),maxX:Math.max(...rows.map(r=>r.box.maxX)),maxY:Math.max(...rows.map(r=>r.box.maxY))};
 if(rows.length<=8)return {box,rows};
 const axis=box.maxX-box.minX>=box.maxY-box.minY?'minX':'minY';
 b.spend(Math.max(1,rows.length*Math.ceil(Math.log2(rows.length+1))));
 const sorted=[...rows].sort((a,z)=>a.box[axis]-z.box[axis]||a.order-z.order),mid=Math.floor(sorted.length/2);
 return {box,left:tree(sorted.slice(0,mid),b),right:tree(sorted.slice(mid),b)};
}
export function createP7PhysicalRouteIndex(city,b){
 const start=b.snapshot().work;let snapshot=null,buildings=null,properties=null,roadIndex=null,nodeIndex=null,queries=0,fallbacks=0,visitedNodes=0,testedRecords=0,returnedRecords=0,queryWork=0,snapshotChars=0;
 let fallbackAll=false;
 const profile=()=>Object.freeze({aborted:0,queries,fallbacks,visitedNodes,testedRecords,returnedRecords,buildWork:buildEnd-start,queryWork,records:city.buildings.length+city.properties.length,indexedRecords:snapshot&&!fallbackAll?city.buildings.length+city.properties.length:0,snapshotChars});
 // Courtyard links are global dependencies. Preserve the full-city resolver
 // for these and unsupported inputs instead of pruning an uncertain relation.
 b.spend(Math.max(1,city.buildings.length));
 if(city.buildings.length+city.properties.length>P7_ROUTE_INDEX_LIMITS.records||city.buildings.some(h=>h.geometry?.courtyardAccess))fallbackAll=true;
 if(!fallbackAll){
  try{
   const raw={...city,buildings:city.buildings.map(h=>({...h,...(Array.isArray(h.footprint)?{footprint:h.footprint}:{})}))};
   const encoded=aresReplayJson(raw,b);b.spend(Math.max(1,Math.ceil(utf8Size(encoded)/64)));snapshotChars=encoded.length;
   if(snapshotChars>P7_ROUTE_INDEX_LIMITS.chars){fallbackAll=true;snapshotChars=0;}
   else{
    snapshot=freeze(JSON.parse(encoded),b);
    const index=rows=>{const m=new Map();for(const r of rows){b.spend();if(m.has(r.id))throw Error('Ambiguous spatial source identity');m.set(r.id,r);}return m;};
    roadIndex=index(snapshot.roads);nodeIndex=index(snapshot.nodes);
    const buildingRows=snapshot.buildings.map((record,order)=>({record,order,box:bounds(roofs(record).flat(),b)}));
    const propertyRows=snapshot.properties.map((record,order)=>({record,order,box:bounds(record.boundary,b)}));
    if([...buildingRows,...propertyRows].some(r=>!r.box))fallbackAll=true;
    else{buildings=tree(buildingRows,b);properties=tree(propertyRows,b);}
   }
  }catch(e){if(e instanceof LareBudgetExceeded)throw e;fallbackAll=true;}
 }
 const buildEnd=b.snapshot().work;
 function query(node,box,out){
  if(!node)return;b.spend();visitedNodes++;
  if(!meets(node.box,box))return;
  if(node.rows){for(const row of node.rows){b.spend();testedRecords++;if(meets(row.box,box))out.push(row);}return;}
  query(node.left,box,out);query(node.right,box,out);
 }
 return Object.freeze({
  view(candidate){
   queries++;const before=b.snapshot().work;
   try{
    if(fallbackAll){fallbacks++;return city;}
    b.spend(3);const road=roadIndex.get(candidate.frontageRoadId),a=nodeIndex.get(road?.a),z=nodeIndex.get(road?.b);
    if(!a||!z){fallbacks++;return snapshot;}
    // Every retained segment endpoint, repair door and same-frontage street
    // sample lies in this envelope. Include all roots and the complete old
    // access path; do not assume the retained path is a straight segment.
    const points=[a,z,...roofs(candidate).flat(),...(candidate.accessPath??[]),...(candidate.entrance?[candidate.entrance]:[])];
    const box=bounds(points,b);if(!box){fallbacks++;return snapshot;}
    const pad=1e-6;box.minX-=pad;box.minY-=pad;box.maxX+=pad;box.maxY+=pad;
    const selected=[] ,owners=[];query(buildings,box,selected);query(properties,box,owners);
    for(const rows of [selected,owners]){
     b.spend(Math.max(1,rows.length*Math.ceil(Math.log2(rows.length+1))));rows.sort((a,z)=>a.order-z.order);
    }
    returnedRecords+=selected.length+owners.length;
    return Object.freeze({...snapshot,buildings:Object.freeze(selected.map(r=>r.record)),properties:Object.freeze(owners.map(r=>r.record))});
   }finally{queryWork+=b.snapshot().work-before;}
  },
  snapshot:profile
 });
}

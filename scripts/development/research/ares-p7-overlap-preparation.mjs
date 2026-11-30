import {triangulateRoadFace} from '../../../src/core/road-face-geometry.js';
import {boundsOf,polygonSignedArea} from '../../../src/core/geometry.js';
import {clipToConvexPolygon} from '../../../src/core/placement.js';
// Pure preparation only: exact triangulation, never an overlap/ownership or
// acceptance verdict. Keep the original triangle order and arithmetic below.
export const P7_OVERLAP_PREPARATION_LIMITS=Object.freeze({entries:2048,keyChars:2000000,points:65536,ring:1024});
// Optional smaller caps make boundary cases testable without enormous fixtures.
export function createP7OverlapPreparation(overrides={}){
 const limits={...P7_OVERLAP_PREPARATION_LIMITS,...overrides};
 for(const [k,v] of Object.entries(limits)){
  if(!Object.hasOwn(P7_OVERLAP_PREPARATION_LIMITS,k)||!Number.isSafeInteger(v)||v<1||v>P7_OVERLAP_PREPARATION_LIMITS[k])throw Error('Invalid overlap preparation limit: '+k);
 }
 const cache=new Map();let keyChars=0,points=0,hits=0,misses=0,bypasses=0,lookupWork=0,storageWork=0,grossWorkAvoided=0;
 function prepare(ring,b){
  const start=b.snapshot().work;let key=null;
  try{
   b.spend();
   // Tiny polygons are cheaper to triangulate than to audit/key/retain.
   if(Array.isArray(ring)&&Object.getPrototypeOf(ring)===Array.prototype&&
      !Object.hasOwn(ring,'map')&&!Object.hasOwn(ring,'constructor')&&
      ring.length>8&&ring.length<=limits.ring){
    const parts=[];let safe=true;
    for(let i=0;i<ring.length;i++){
     b.spend(3);const d=Object.getOwnPropertyDescriptor(ring,String(i));
     if(!d||!Object.hasOwn(d,'value')||!d.value||typeof d.value!=='object'){safe=false;break;}
     const x=Object.getOwnPropertyDescriptor(d.value,'x'),y=Object.getOwnPropertyDescriptor(d.value,'y');
     if(!x||!y||!Object.hasOwn(x,'value')||!Object.hasOwn(y,'value')||!Number.isFinite(x.value)||!Number.isFinite(y.value)){safe=false;break;}
     parts.push(Object.is(x.value,-0)?'-0':String(x.value),Object.is(y.value,-0)?'-0':String(y.value));
    }
    if(safe){key=parts.join('|');b.spend(Math.max(1,Math.ceil(key.length/64)));}
   }
  }finally{lookupWork+=b.snapshot().work-start;}
  if(key!==null){const saved=cache.get(key);if(saved){hits++;grossWorkAvoided+=saved.work;return saved;}}
  if(key===null)bypasses++;else misses++;
  const before=b.snapshot().work,triangles=triangulateRoadFace(ring,n=>b.spend(n??1)),boxes=triangles.map(boundsOf),work=b.snapshot().work-before;
  const result={triangles,boxes,work},count=triangles.length*3;
  if(key!==null&&cache.size<limits.entries&&keyChars+key.length<=limits.keyChars&&points+count<=limits.points){
   // Charge retained coordinates, boxes and key before inserting anything.
   const cost=count*3+boxes.length*5+Math.max(1,Math.ceil(key.length/64));b.spend(cost);storageWork+=cost;
   for(const t of triangles){for(const p of t)Object.freeze(p);Object.freeze(t);}for(const box of boxes)Object.freeze(box);
   Object.freeze(triangles);Object.freeze(boxes);Object.freeze(result);
   cache.set(key,result);keyChars+=key.length;points+=count;
  }
  return result;
 }
 return Object.freeze({
  overlap(a,z,b){
   const ta=prepare(a,b),tb=prepare(z,b);let area=0;
   for(const triangle of ta.triangles){
    const bounds=boundsOf(triangle);
    for(let i=0;i<tb.triangles.length;i++){
     b.spend();const box=tb.boxes[i];
     if(bounds.maxX<=box.minX||bounds.minX>=box.maxX||bounds.maxY<=box.minY||bounds.minY>=box.maxY)continue;
     const overlap=clipToConvexPolygon(triangle,tb.triangles[i]);
     if(overlap.length>=3)area+=Math.abs(polygonSignedArea(overlap));
    }
   }
   return area;
  },
  snapshot:()=>Object.freeze({hits,misses,bypasses,entries:cache.size,keyChars,points,lookupWork,storageWork,grossWorkAvoided})
 });
}

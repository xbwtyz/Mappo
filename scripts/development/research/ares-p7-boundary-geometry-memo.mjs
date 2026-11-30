// Pure outline-predicate reuse during detached preparation. Nothing here is
// stored-city verification or a source/protection/permission decision.
export const P7_BOUNDARY_MEMO_LIMITS=Object.freeze({entries:8192,chars:2000000,rings:256,functions:16});
const coordinates=p=>{
 if(!p||typeof p!=='object')return null;
 const x=Object.getOwnPropertyDescriptor(p,'x'),y=Object.getOwnPropertyDescriptor(p,'y');
 return x&&y&&Object.hasOwn(x,'value')&&Object.hasOwn(y,'value')&&Number.isFinite(x.value)&&Number.isFinite(y.value)?[x.value,y.value]:null;
};
const number=n=>Object.is(n,-0)?'-0':String(n);
export function createP7BoundaryGeometryMemo(){
 const rings=new WeakMap(),functions=new WeakMap(),cache=new Map();
 let ringCount=0,functionCount=0,keyChars=0,hits=0,misses=0,bypasses=0,lookupWork=0,storageWork=0,grossWorkAvoided=0;
 return Object.freeze({
  check(fn,a,z,ring,b){
   let key=null;const start=b.snapshot().work;
   try{
    b.spend();const ac=coordinates(a),zc=coordinates(z);
    if(ac&&zc&&Array.isArray(ring)&&ring.length>=3&&Object.isFrozen(ring)){
     let id=rings.get(ring);
     if(!id&&ringCount<P7_BOUNDARY_MEMO_LIMITS.rings){
      b.spend(ring.length);let immutable=Object.getPrototypeOf(ring)===Array.prototype&&Object.getOwnPropertyNames(ring).length===ring.length+1;
      for(let i=0;i<ring.length&&immutable;i++){b.spend(3);const p=Object.getOwnPropertyDescriptor(ring,String(i));if(!p||!Object.hasOwn(p,'value')||!Object.isFrozen(p.value)||!coordinates(p.value))immutable=false;}
      if(immutable){id=++ringCount;rings.set(ring,id);}
     }
     let f=functions.get(fn);
     if(id&&!f&&functionCount<P7_BOUNDARY_MEMO_LIMITS.functions){f=++functionCount;functions.set(fn,f);}
     if(id&&f){
      key=f+'|'+id+'|'+[...ac,...zc].map(number).join('|');b.spend(6+Math.max(1,Math.ceil(key.length/64)));
     }
    }
   }finally{lookupWork+=b.snapshot().work-start;}
   if(key===null){bypasses++;return fn(a,z,ring,b);}
   const saved=cache.get(key);
   if(saved){hits++;grossWorkAvoided+=saved.work;return saved.result;}
   misses++;const before=b.snapshot(),result=fn(a,z,ring,b),after=b.snapshot();
   // Only completed Boolean geometry predicates without search expansion are
   // reusable. Never cache exhaustion or an incomplete/authority-bearing result.
   if(typeof result==='boolean'&&before.expansions===after.expansions&&cache.size<P7_BOUNDARY_MEMO_LIMITS.entries&&keyChars+key.length<=P7_BOUNDARY_MEMO_LIMITS.chars){
    const cost=Math.max(1,Math.ceil(key.length/64));b.spend(cost);storageWork+=cost;cache.set(key,{result,work:after.work-before.work});keyChars+=key.length;
   }
   return result;
  },
  snapshot:()=>Object.freeze({hits,misses,bypasses,lookupWork,storageWork,grossWorkAvoided,entries:cache.size,keyChars,rings:ringCount,functions:functionCount})
 });
}

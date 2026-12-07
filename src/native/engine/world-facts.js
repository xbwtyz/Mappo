import { NwDiagnosticError } from './world-diagnostic.js';
// NW-09: bounded runtime-only pure geometry facts. Never store validation
// receipts, effective authority, candidate worlds or search results.
const NW_FACTS_CONTEXT=new WeakMap();
const NW_FACT_LIMIT=8192,NW_FACT_BYTES=2*1024*1024;
export function nwCreateFactCache(){
 const trusted=new WeakSet(),ids=new WeakMap(),entries=new Map();
 let serial=0,bytes=0,hits=0,misses=0,evictions=0,avoided=0,overhead=0;
 function charge(m,n=1){m.spend(n);overhead+=n;}
 // Host calls only for deep-frozen accepted/staged native geometry.
 // Verify every reachable object is frozen; never trust shallow freezing.
 function register(v,m){
  charge(m);
  if(!v||typeof v!=='object'||trusted.has(v))return;
  if(!Object.isFrozen(v))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native facts: immutable geometry required',{},'facts');
  for(const x of Object.values(v))register(x,m);
  trusted.add(v);
 }
 function registerWorld(project,m){
  for(const e of project.world.entities){charge(m);register(e.geometry,m);if(e.kind==='building')register(e.payload,m);}
 }
 function own(value,m){
  let size=0;
  function visit(v){
   charge(m);size+=32;
   if(v&&typeof v==='object'){
    for(const [key,x] of Object.entries(v)){size+=key.length*2;visit(x);}
    Object.freeze(v);trusted.add(v);
   }else if(typeof v==='string')size+=2*v.length;
  }
  visit(value);return size;
 }
 function fact(m,kind,keys,scalar,compute){
  // Unchanged accepted object identity is exact, not a hash of a mutable
  // candidate. New/changed geometry is computed on the reference path.
  if(!keys.every(k=>k&&typeof k==='object'&&trusted.has(k)))return compute();
  charge(m,1+keys.length);
  const key=kind+'|'+keys.map(k=>{if(!ids.has(k))ids.set(k,++serial);return ids.get(k);}).join('|')+'|'+scalar;
  const prior=entries.get(key);
  if(prior){hits++;avoided+=prior.work;return prior.value;}
  misses++;const start=m.snapshot().spent,value=compute(),work=m.snapshot().spent-start;
  // Tiny predicates cost less than retaining a fact; do not cache them.
  // Retain cheap transformed footprints too: downstream exact pair facts
  // need a stable immutable polygon identity to reuse expensive checks.
  if(work<=8&&kind!=='world-polygons-v1')return value;
  const size=own(value,m)+key.length*2+96;
  if(size>NW_FACT_BYTES)return value;
  while(entries.size>=NW_FACT_LIMIT||bytes+size>NW_FACT_BYTES){
   charge(m);const oldest=entries.keys().next().value;bytes-=entries.get(oldest).size;entries.delete(oldest);evictions++;
  }
  charge(m);entries.set(key,{value,size,work});bytes+=size;return value;
 }
 return Object.freeze({registerWorld,fact,stats(){return Object.freeze({entries:entries.size,estimatedBytes:bytes,hits,misses,evictions,avoidedWork:avoided,overheadWork:overhead,maxEntries:NW_FACT_LIMIT,maxEstimatedBytes:NW_FACT_BYTES});}});
}
export function nwAttachFacts(m,cache){if(cache)NW_FACTS_CONTEXT.set(m,cache);return m;}
export function nwInheritFacts(parent,child){return nwAttachFacts(child,NW_FACTS_CONTEXT.get(parent));}
export function nwPureFact(m,kind,keys,scalar,compute){
 const cache=NW_FACTS_CONTEXT.get(m);
 return cache?cache.fact(m,kind,keys,scalar,compute):compute();
}

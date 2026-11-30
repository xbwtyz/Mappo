import {validateBoundary} from '../../../src/core/boundary.js';
import {classifyRoad} from '../../../src/core/road-graph.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {freshBoundaryReplayEnabled} from './ares-p7-operation-session-state.mjs';
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
const edge=(a,z)=>a<z?a+'|'+z:z+'|'+a;
const conflict=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
export const P7_RETAINED_REPLAY_LIMITS=Object.freeze({entries:8,records:40000});
const sessions=new WeakMap();
const sameSet=(set,values)=>set.size===values.length&&values.every(x=>set.has(x));
const copy=r=>({...r});
const frozenCopy=r=>Object.freeze({...r});
const fields=['removed','reclass','retired','off','knownFields','ringEdges'];
function session(root){let s=sessions.get(root);if(!s){s={rows:new Map(),records:0,hits:0,misses:0,lookupWork:0,storageWork:0,grossWorkAvoided:0};sessions.set(root,s);}return s;}
export function retainedReplayStats(root){
 const s=sessions.get(root);
 return Object.freeze({entries:s?.rows.size??0,records:s?.records??0,hits:s?.hits??0,misses:s?.misses??0,lookupWork:s?.lookupWork??0,storageWork:s?.storageWork??0,grossWorkAvoided:s?.grossWorkAvoided??0});
}
function replay({city,prior,proposal,b,selected,moved,protectedAnchors,originalRoads,originalNodes,translated,outlineFits,outlineOnRing,buildGraph}){
 const ring=proposal.outline;charge(b,ring.length*ring.length*8);validateBoundary(ring);
    if(!city.survey.boundary.every((p,i)=>outlineFits(p,city.survey.boundary[(i+1)%city.survey.boundary.length],ring,b)))throw Error('Old domain lost.');
    const removed=new Set(prior.removed),reclass=new Set(prior.reclassified),retired=new Set(prior.retired),off=new Set(proposal.perimeterRoadsOffNewOutline);
    const knownFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
    for(const rid of [...removed,...reclass]){
     b.spend();const r=originalRoads.get(rid);
     if(!r||!off.has(rid)||selected.has(rid)||classifyRoad(r).reasons.join('|')!=='boundary'||Object.keys(r).some(k=>!knownFields.has(k))||removed.has(rid)&&reclass.has(rid))throw Error('Unsafe archived perimeter record.');
    }
    if(removed.size+reclass.size!==off.size)throw Error('Incomplete perimeter inventory.');
    for(const nid of retired){
     b.spend();if(!originalNodes.has(nid)||moved.has(nid)||protectedAnchors.has(nid)||Object.keys(originalNodes.get(nid)).some(k=>!['id','x','y'].includes(k)))throw Error('Unsafe retired node.');
     charge(b,city.roads.length);
     if(city.roads.some(r=>(r.a===nid||r.b===nid)&&!removed.has(r.id)))throw Error('Retired node still referenced.');
    }
    const nodes=[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes],index=new Map(nodes.map(n=>[n.id,n]));
    if(index.size!==nodes.length||prior.addedNodes.some(n=>originalNodes.has(n.id)))throw Error('Temporary node collision.');
    // Reproduce the exact old construction ordering.
    let roads=[...city.roads.filter(r=>!off.has(r.id)),...prior.addedRoads,...proposal.perimeterRoadsOffNewOutline.slice().sort(cmp).filter(id=>reclass.has(id)).map(id=>{const {boundary,...r}=originalRoads.get(id);return r;})];
    if(new Set(roads.map(r=>r.id)).size!==roads.length||prior.addedRoads.some(r=>originalRoads.has(r.id)||!r.boundary))throw Error('Temporary road collision.');
    const ringEdges=new Set(prior.cycle.map((id,i)=>edge(id,prior.cycle[(i+1)%prior.cycle.length])));
    if(roads.filter(r=>r.boundary).length!==ringEdges.size||roads.some(r=>r.boundary&&(!ringEdges.has(edge(r.a,r.b))||!outlineOnRing(index.get(r.a),index.get(r.b),ring,b))))throw Error('Perimeter ring mismatch.');
    if(roads.some(r=>!outlineFits(index.get(r.a),index.get(r.b),ring,b)))throw Error('Archived road containment mismatch.');
    let g=buildGraph({nodes,roads},b);
    if(g.issues.filter(conflict).length!==prior.conflicts||g.components.length!==prior.components||!equal([...new Set(g.issues.map(i=>i.code))].sort(cmp),prior.issues))throw Error('Archived retention graph mismatch.');
    if(prior.verifiedGraph&&!g.valid)throw Error('Prior verified graph lost.');
 return {ring,removed,reclass,retired,off,knownFields,nodes,index,roads,ringEdges,g};
}
// Reuse only completed same-operation immutable source and upstream result
// objects. Distinct working collections remain local to each stage. No final
// verifier or independent graph oracle uses this preparation helper.
export function prepareP7RetainedReplay(args){
 const {root,input,city,prior,proposal,b,selected,moved,protectedAnchors,translated}=args;
 if(!freshBoundaryReplayEnabled(root)||!Object.isFrozen(input)||!Object.isFrozen(city)||
    input.project?.city!==city||!Object.isFrozen(prior)||!Object.isFrozen(proposal))return replay(args);
 const s=session(root),lookupStart=b.snapshot().work;let saved;
 try{
  b.spend();saved=s.rows.get(prior);
  if(saved){
   charge(b,selected.size+moved.size+protectedAnchors.size+translated.length);
   if(saved.input!==input||saved.proposal!==proposal||
      !sameSet(selected,saved.selected)||!sameSet(moved,saved.moved)||!sameSet(protectedAnchors,saved.protectedAnchors)||
      translated.length!==saved.translated.length||!translated.every((n,i)=>n.id===saved.translated[i].id&&Object.is(n.x,saved.translated[i].x)&&Object.is(n.y,saved.translated[i].y)))saved=null;
  }
 }finally{s.lookupWork+=b.snapshot().work-lookupStart;}
 if(saved){
  const start=b.snapshot().work;
  try{
   charge(b,3*(saved.nodes.length+saved.roads.length)+fields.reduce((n,k)=>n+saved[k].length,0));
   const nodes=saved.nodes.map(copy),roads=saved.roads.map(copy),index=new Map(nodes.map(n=>[n.id,n]));
   s.hits++;s.grossWorkAvoided+=saved.work;
   return {ring:proposal.outline,...Object.fromEntries(fields.map(k=>[k,new Set(saved[k])])),nodes,index,roads,g:saved.g};
  }finally{s.lookupWork+=b.snapshot().work-start;}
 }
 s.misses++;const start=b.snapshot().work,result=replay(args),work=b.snapshot().work-start;
 const count=result.nodes.length+result.roads.length+translated.length;
 if(!s.rows.has(prior)&&s.rows.size<P7_RETAINED_REPLAY_LIMITS.entries&&s.records+count<=P7_RETAINED_REPLAY_LIMITS.records&&Object.isFrozen(result.g)&&!result.g.issues.some(i=>i.code==='graph-work-limit')){
  const storage=3*count+selected.size+moved.size+protectedAnchors.size+fields.reduce((n,k)=>n+result[k].size,0);
  if(b.snapshot().remainingWork>=storage){
   b.spend(storage);s.storageWork+=storage;
   s.rows.set(prior,Object.freeze({input,proposal,selected:Object.freeze([...selected]),moved:Object.freeze([...moved]),protectedAnchors:Object.freeze([...protectedAnchors]),translated:Object.freeze(translated.map(n=>Object.freeze({id:n.id,x:n.x,y:n.y}))),nodes:Object.freeze(result.nodes.map(frozenCopy)),roads:Object.freeze(result.roads.map(frozenCopy)),...Object.fromEntries(fields.map(k=>[k,Object.freeze([...result[k]])])),g:result.g,work}));
   s.records+=count;
  }
 }
 return result;
}

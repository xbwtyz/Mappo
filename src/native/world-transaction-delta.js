// Independent effect inventory for the first translation-only capability.
// No reliance on the generator's proposed write list; derive actual record
// and intrinsic road endpoint changes against the exact accepted base.
import { nwCreateStructureMeter,nwAssertMonotoneAllocation } from './world-structure.js';
function nwDeltaFail(message){throw Error('Native transaction delta: '+message);}
function nwDeltaEqual(a,b,m){
 if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);
 m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;
}
export function nwVerifyTranslationDelta(before,after,intent,reported,m=nwCreateStructureMeter()){
 const a=before.world,b=after.world;
 if(before.schemaVersion!==after.schemaVersion||a.id!==b.id||a.name!==b.name||a.units!==b.units||a.coordinateSystem!==b.coordinateSystem)nwDeltaFail('world metadata changed');
 nwAssertMonotoneAllocation(a.allocation,b.allocation,m);
 if(!nwDeltaEqual(a.allocation,b.allocation,m)||!nwDeltaEqual(a.policies,b.policies,m))nwDeltaFail('allocation or policy changed');
 if(a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)nwDeltaFail('unexpected lifecycle changes');
 const old=new Map(),next=new Map(),effects=new Map(),junctions=new Set();
 for(const e of a.entities){m.spend();old.set(e.id,e);}
 for(const e of b.entities){m.spend();if(next.has(e.id)||!old.has(e.id))nwDeltaFail('entity identity changed');next.set(e.id,e);}
 const target=old.get(intent.targetId);
 if(!target||!['parcel','building','road','junction'].includes(target.kind))nwDeltaFail('invalid intent target');
 for(const e of a.entities){
  m.spend();const n=next.get(e.id);
  if(e.kind!==n.kind||e.origin!==n.origin||!nwDeltaEqual(e.payload,n.payload,m))nwDeltaFail('unexpected entity payload change');
  if(!nwDeltaEqual(e.geometry,n.geometry,m)){
   if(e.kind==='junction')junctions.add(e.id);
   if(e.id!==target.id&&!['junction','accessPath'].includes(e.kind))nwDeltaFail('unexpected companion geometry');
   if(e.id!==target.id&&e.kind==='junction'&&(target.kind!=='road'||![target.payload.startId,target.payload.endId].includes(e.id)))nwDeltaFail('unrelated junction change');
   if(e.id!==target.id&&e.kind==='accessPath'&&(target.kind!=='building'||!a.relations.some(r=>r.kind==='access-binding'&&r.sourceId===target.id&&r.targetId===e.id)))nwDeltaFail('unrelated access path change');
   effects.set(e.id,{id:e.id,kind:e.kind,action:e.kind==='accessPath'?'reshape':'translate'});
  }
 }
 for(const e of a.entities){
  m.spend();if(e.kind==='road'&&(junctions.has(e.payload.startId)||junctions.has(e.payload.endId)))effects.set(e.id,{id:e.id,kind:e.kind,action:e.id===target.id?'translate':'reshape'});
 }
 const oldRelations=new Map(a.relations.map(r=>[r.id,r])),seen=new Set();
 for(const e of b.relations){
  m.spend();const prior=oldRelations.get(e.id);
  if(!prior||seen.has(e.id)||prior.kind!==e.kind||prior.sourceId!==e.sourceId||prior.targetId!==e.targetId)nwDeltaFail('relation identity changed');
  seen.add(e.id);
  if(!nwDeltaEqual(prior.payload,e.payload,m)){
   if(e.kind!=='connection'||!effects.has(e.targetId)||old.get(e.targetId)?.kind!=='road')nwDeltaFail('unexpected relationship change');
   const x=prior.payload,y=e.payload;
   if(!nwDeltaEqual({...x,targetPort:{...x.targetPort,distance:0}},{...y,targetPort:{...y.targetPort,distance:0}},m))nwDeltaFail('unexpected station semantics');
   effects.set(e.id,{id:e.id,kind:e.kind,action:'rebind'});
  }
 }
 if(!effects.has(intent.targetId))nwDeltaFail('no actual target movement');
 const actual=[...effects.values()].sort((x,y)=>x.id<y.id?-1:x.id>y.id?1:0);
 if(!nwDeltaEqual(actual,reported,m))nwDeltaFail('reported effect inventory differs');
 return actual;
}

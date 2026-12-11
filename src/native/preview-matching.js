import {nwResolveMatching,nwMatchingContext} from './engine/world-matching.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {nwArtworkPlan} from './preview-artwork.js';
const plans=new WeakMap();
// Accepted/detached immutable identities own derived data, never the city save.
export function nwMatchingPlan(plan,project,artwork,matching){
 if(!matching||!project)return nwArtworkPlan(plan,project,artwork);let cache=plans.get(matching);if(!cache){cache=new WeakMap();plans.set(matching,cache);}const prior=cache.get(plan);if(prior?.project===project&&prior.artwork===artwork)return prior.plan;
 const m=nwCreateStructureMeter(),resolved=nwResolveMatching(matching,project,artwork,m),context=nwMatchingContext(matching,project,artwork,m),objects=[...(artwork?.objects??[]),...resolved.rows.filter(r=>r.source==='automatic-rule').map(r=>({targetId:r.targetId,entryKey:r.entryKey,quarterTurn:r.quarterTurn}))],derived=Object.freeze({...artwork,objects:Object.freeze(objects)}),visual=nwArtworkPlan(plan,project,derived),es=new Map(project.world.entities.map(e=>[e.id,e])),result=Object.freeze({...visual,areas:Object.freeze(visual.areas.map(a=>a.kind==='building'?Object.freeze({...a,matchingContext:context,matchingEntity:es.get(a.id)}):a))});cache.set(plan,{project,artwork,plan:result});return result;
}

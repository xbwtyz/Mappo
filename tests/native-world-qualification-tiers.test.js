import test from 'node:test';
import assert from 'node:assert/strict';
import {successorRequestedTier} from '../scripts/development/native-successor-regression.mjs';
export const WORLD_KEYS=Object.freeze(['small:42','small:2026','medium:42','medium:2026','large:42','large:2026']);
const SCOUT=Object.freeze([['longitudinal',0.1],['perpendicular',1],['diagonal',12],['perpendicular',48]].map(Object.freeze));
const GRAND=Object.freeze(['longitudinal','perpendicular','diagonal'].flatMap(direction=>[0.1,1,12,48].map(distance=>Object.freeze([direction,distance]))));
export function qualificationTier(){
 const tier=process.env.MAPPO_NATIVE_QUALIFICATION_TIER||'grand';
 if(!['scout','vanguard','grand'].includes(tier))throw Error('Invalid native qualification tier');
 return tier;
}
export function qualificationWorlds(tier){
 if(tier==='scout')return ['small:42'];
 if(tier==='vanguard')return ['small:42','large:42'];
 if(tier==='grand')return [...WORLD_KEYS];
 throw Error('Invalid native qualification tier');
}
export function qualificationVectors(tier,preset,seed){
 if(!qualificationWorlds(tier).includes(preset+':'+seed))return [];
 return tier==='scout'?SCOUT:GRAND;
}
// Always register these small checks in every importing test file. They
// establish the exact nested cohort and verify no full-gate narrowing.
test('native displacement tiers have fixed nested complete denominators',()=>{
 const counts={scout:[16,12,28],vanguard:[96,24,120],grand:[288,72,360]};
 const sets={};
 for(const tier of Object.keys(counts)){
  const keys=new Set();
  for(const world of WORLD_KEYS){
   const [preset,seed]=world.split(':');
   for(const [direction,distance] of qualificationVectors(tier,preset,Number(seed)))for(const kind of ['road','junction','building','parcel'])keys.add([world,kind,direction,distance].join('|'));
  }
  const v1=qualificationWorlds(tier).length*12;
  assert.deepEqual([keys.size,v1,keys.size+v1],counts[tier]);sets[tier]=keys;
 }
 for(const key of sets.scout)assert(sets.vanguard.has(key));
 for(const key of sets.vanguard)assert(sets.grand.has(key));
 // Exercise the actual native-only hosted selector, not the retired legacy
 // fallback. The corpus denominators and nesting above are unchanged.
 assert.equal(successorRequestedTier('ordinary native development'),'scout');
 assert.equal(successorRequestedTier('[native-successor-scout]'),'scout');
 assert.equal(successorRequestedTier('[native-successor-full]'),'grand');
 for(const invalid of ['[native-successor-scout] [native-successor-full]','[native-successor-full] [native-successor-full]','[native-successor-other]'])assert.throws(()=>successorRequestedTier(invalid),/successor request/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {freshStageBudget,freshBoundaryRecipes} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from '../scripts/development/research/ares-p7-boundary-retention.mjs';
const limits={work:64000000,stateExpansions:262144};
const root=()=>freshStageBudget(limits,null,{exactIntentPreparation:true});
const comparable=r=>{const {stats,prefixReused,trials,...rest}=r;return {...rest,trials:trials.map(({stats,prefixReused,...t})=>t)};};
test('Completed same-operation perimeter preparation is reused with full retention result parity',async()=>{
 let reused=0,baselineWork=0,candidateWork=0;
 // Deterministically inspect the first three recipes of each morphology;
 // no benchmark identities or expected winners enter the solver.
 const recipes=freshBoundaryRecipes().filter(r=>/-0[123]$/.test(r.id));
 for(const {id} of recipes){
  const a=await measurePerimeterRetention(id,{research:true,parent:root(),reusePerimeterPrefix:false});
  const z=await measurePerimeterRetention(id,{research:true,parent:root()});
  assert.deepEqual(comparable(z),comparable(a),id);
  assert.equal(a.prefixReused,0);
  reused+=z.prefixReused??0;baselineWork+=a.stats?.work??0;candidateWork+=z.stats?.work??0;
  if(reused>=2)break;
 }
 assert.ok(reused>=1,'Expected at least one completed prefix');
 assert.ok(candidateWork<baselineWork,'Reuse must reduce actual charged work');
});
test('Permission and option validation remain explicit',async()=>{
 const id=freshBoundaryRecipes()[0].id;
 assert.equal((await measurePerimeterRetention(id,{parent:root()})).status,'permission-refused');
 await assert.rejects(measurePerimeterRetention(id,{research:true,parent:root(),reusePerimeterPrefix:'yes'}),/Invalid perimeter prefix/);
});

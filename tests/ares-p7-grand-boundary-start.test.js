import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBoundaryRecipes,materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryReclaim} from '../scripts/development/research/ares-p7-boundary-reclaim.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
const limits={work:64000000,stateExpansions:262144};
test('Grand Tournament input inventory is fixed and distinct from historical seeds',()=>{
 const rows=freshBoundaryRecipes();
 assert.equal(rows.length,100);assert.equal(new Set(rows.map(r=>r.options.seed)).size,100);
 assert.equal(new Set(rows.map(r=>r.id)).size,100);
 for(const m of ['radial','organic','planned','linear'])assert.equal(rows.filter(r=>r.options.morphology===m).length,25);
 assert.ok(rows.every(r=>r.options.seed.startsWith('ares-grand-tournament-v1-')&&Math.abs(r.offset.x)<=100&&Math.abs(r.offset.y)<=100));
 assert.throws(()=>materializeFreshBoundaryCase('p7:fresh:unknown'));
});
test('Grand Tournament early boundary stages regenerate actual cases and share the root budget',{timeout:240000},async()=>{
 let measured=0;
 for(const m of ['radial','organic','planned','linear']){
  const id='p7:fresh:p6-'+m+'-01',source=materializeFreshBoundaryCase(id);
  const again=materializeFreshBoundaryCase(id);
  assert.equal(source.source,again.source);assert.deepEqual(source.context?.operation,again.context?.operation);
  assert.equal((await measureBoundaryReclaim(id)).status,'permission-refused');
  const parent=createLareBudget(limits,{ceiling:limits});
  const result=await measureBoundaryReclaim(id,{research:true,parent});
  assert.equal(result.source,source.source);assert.equal(result.authority,'none');assert.equal(result.delta,null);
  if(result.stats){assert.deepEqual(result.stats,parent.snapshot());assert.ok(result.stats.work<=limits.work&&result.stats.expansions<=limits.stateExpansions);}
  if(result.status==='measured'){measured++;assert.ok(result.prior);assert.equal(result.previous.length,2);assert.equal(result.proposals.length,2);}
  else assert.ok(['selection-unavailable','budget-refused','protected-change-held','unsupported-landscape'].includes(result.status));
  console.log('P7_GRAND_BOUNDARY_START '+JSON.stringify({id,source:result.source,status:result.status,reason:result.reason,prior:result.prior,proposals:result.proposals?.map(p=>({strategy:p.strategy,status:p.status,reason:p.reason})),stats:result.stats}));
 }
 assert.ok(measured>0,'At least one real fresh case must traverse the reclaim stage');
});

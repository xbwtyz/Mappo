import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {measureBoundaryExpansion,envelope,localOutwardExtension} from './ares-p7-boundary-expansion.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
export function registerBoundaryExpansion(m){
 const rows=boundaryCorpus(m);
 if(m==='radial')test('Outward expansion preserves old domain and rejects unauthorized research',async()=>{
  const b=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
  const ring=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}],p={x:250,y:100};
  const local=localOutwardExtension(ring,p,b),hull=envelope([...ring,p],b);
  for(const q of [local,hull]){
   assert.ok(q);assert.ok(Math.abs(polygonSignedArea(q))>40000);
   assert.ok(ring.every((v,i)=>fixedOutlineSegment(v,ring[(i+1)%ring.length],q,b)));
   assert.ok(fixedOutlineSegment({x:100,y:100},p,q,b));
  }
  assert.equal((await measureBoundaryExpansion(rows[0].id)).status,'permission-refused');
  await assert.rejects(measureBoundaryExpansion('arbitrary',{research:true}),/Frozen/);
 });
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC03A expansion feasibility '+id,{timeout:240000},async()=>{
  const r=await measureBoundaryExpansion(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','protected-change-held','unsupported-landscape'].includes(r.status));
  if(r.status==='measured'){
   assert.deepEqual(r.exact.protectedChanges,[]);assert.deepEqual(r.proposals.map(p=>p.strategy),['local-outward','convex-envelope']);
   for(const p of r.proposals){
    assert.ok(p.stats.work<=4000000&&p.stats.expansions<=16384);
    assert.equal(p.conflicts,r.exact.conflicts);assert.equal(p.graphValid,r.exact.graphValid);
    if(p.status==='outline-feasible-only'){assert.ok(p.oldOutlineContained);assert.deepEqual(p.remainingEscape,[]);assert.ok(p.addedAreaRatio>=-1e-8);assert.ok(p.outline.length>=3);}
    else assert.ok(p.reason);
   }
  }
  console.log('P7_BOUNDARY_EXPANSION '+JSON.stringify(r));
 });
}

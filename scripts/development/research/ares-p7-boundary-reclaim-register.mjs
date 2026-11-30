import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus,fixedOutlineSegment} from './ares-p7-boundary-fixed.mjs';
import {measureBoundaryReclaim,reclaimOutlineArcs} from './ares-p7-boundary-reclaim.mjs';
import {envelope} from './ares-p7-boundary-expansion.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
export function registerBoundaryReclaim(m){
 const rows=boundaryCorpus(m);
 if(m==='radial')test('Outward expansion preserves old domain and rejects unauthorized research',async()=>{
  const b=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
  const ring=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:130,y:200},{x:130,y:100},{x:70,y:100},{x:70,y:200},{x:0,y:200}],p={x:250,y:60};
  const hull=envelope([...ring,p],b),report={available:0,attempted:0,accepted:0,invalid:0,areaHeld:0,domainHeld:0,roadHeld:0,last:hull};
  const q=reclaimOutlineArcs(ring,hull,[[{x:150,y:60},p]],b,report);
  assert.ok(report.accepted>0);
  assert.ok(Math.abs(polygonSignedArea(q))<Math.abs(polygonSignedArea(hull)));
  assert.ok(ring.every((v,i)=>fixedOutlineSegment(v,ring[(i+1)%ring.length],q,b)));
  assert.ok(fixedOutlineSegment({x:150,y:60},p,q,b));
  const held={available:0,attempted:0,accepted:0,invalid:0,areaHeld:0,domainHeld:0,roadHeld:0,last:hull};
  const blocked=reclaimOutlineArcs(ring,hull,[[{x:50,y:150},{x:150,y:150}]],b,held);
  assert.ok(held.roadHeld>0);assert.ok(fixedOutlineSegment({x:50,y:150},{x:150,y:150},blocked,b));
  assert.equal((await measureBoundaryReclaim(rows[0].id)).status,'permission-refused');
  await assert.rejects(measureBoundaryReclaim('arbitrary',{research:true}),/Frozen/);
 });
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC03B surgical outline reclaim '+id,{timeout:240000},async()=>{
  const r=await measureBoundaryReclaim(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','protected-change-held','unsupported-landscape'].includes(r.status));
  if(r.status==='measured'){
   assert.deepEqual(r.exact.protectedChanges,[]);assert.deepEqual(r.proposals.map(p=>p.strategy),['reclaimed-envelope','padded-reclaimed-envelope']);
   for(const p of r.proposals){
    assert.ok(p.stats.work<=4000000&&p.stats.expansions<=16384);
    assert.ok(p.reclaim.accepted<=p.reclaim.attempted&&p.reclaim.attempted<=24);assert.equal(p.conflicts,r.exact.conflicts);assert.equal(p.graphValid,r.exact.graphValid);
    if(p.status==='outline-feasible-only'){assert.ok(p.oldOutlineContained);assert.deepEqual(p.remainingEscape,[]);assert.ok(p.addedAreaRatio>=-1e-8);assert.ok(p.outline.length>=3);assert.ok(p.areaAfter<=p.baseArea+1e-6);}
    else assert.ok(p.reason);
   }
  }
  console.log('P7_BOUNDARY_RECLAIM '+JSON.stringify(r));
 });
}

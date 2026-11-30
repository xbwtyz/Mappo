import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus,measureFixedBoundary,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
export function registerFixedBoundary(m){
 const rows=boundaryCorpus(m),expected={radial:8,organic:15,planned:14,linear:19}[m];
 assert.equal(rows.length,expected);
 if(m==='radial'){
  test('Boundary fixed perimeter negative controls and concave segment containment',async()=>{
   const b=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
   const outline=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:7,y:10},{x:7,y:3},{x:3,y:3},{x:3,y:10},{x:0,y:10}];
   assert.equal(fixedOutlineSegment({x:1,y:8},{x:9,y:8},outline,b),false);
   assert.equal(fixedOutlineSegment({x:1,y:1},{x:9,y:1},outline,b),true);
   assert.equal(fixedOutlineSegment({x:1,y:1},{x:-1,y:1},outline,b),false);
   const city={survey:{boundary:outline},nodes:[{id:'a',x:0,y:0},{id:'b',x:10,y:0},{id:'c',x:2,y:2}],roads:[{id:'p',a:'a',b:'b',kind:'secondary',boundary:true},{id:'i',a:'a',b:'c',kind:'secondary'}]};
   assert.deepEqual(perimeterViolations(city,structuredClone(city),b),[]);
   const mutated=structuredClone(city);mutated.nodes[0].x=1;mutated.roads.shift();mutated.survey.boundary[0].x=1;
   assert.deepEqual(new Set(perimeterViolations(city,mutated,b).map(x=>x.code)),new Set(['outline-changed','protected-road-changed','protected-anchor-changed']));
   const rewired=structuredClone(city);rewired.roads[0].b='c';assert.ok(perimeterViolations(city,rewired,b).some(x=>x.code==='protected-road-changed'));
   assert.equal((await measureFixedBoundary(rows[0].id)).status,'permission-refused');
   await assert.rejects(measureFixedBoundary('arbitrary',{research:true}),/Frozen/);
  });
 }
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC01 fixed boundary '+id,{timeout:240000},async()=>{
  const r=await measureFixedBoundary(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured'){
   assert.ok(r.exact&&r.geometry);assert.ok(r.geometry.maxTestedFraction>=0&&r.geometry.maxTestedFraction<=1);
   assert.equal(r.geometry.sampled.length,16);
   for(const t of r.trials){
    assert.ok(t.fraction>0&&t.fraction<=1);
    assert.equal(t.exactIntent,t.fraction===1);
    assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
    if(t.verifiedGraph){assert.equal(t.conflicts,0);assert.deepEqual(t.issues,[]);assert.deepEqual(t.perimeter,[]);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
    else assert.ok(t.reason);
   }
  }
  console.log('P7_BOUNDARY_FIXED '+JSON.stringify(r));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {observeP6ParcelConflicts} from './ares-p6-parcel-conflicts.mjs';
import {observeP6CooperativeParcels} from './ares-p6-cooperative-parcels.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerOptimizedFrontage(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-combined-frontage-46233016301-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'c3918c6baea43b7eaecc8ae40c4c61f8a40c1942');assert.equal(ev.completenessJob,141253152974);assert.equal(ev.rows.length,expectedCases);
 const done=new Set();test.after(()=>assert.equal(done.size,expectedCases));
 if(m==='radial')test('Existing cooperative selection accepts joint rearrangement without retiring fixed owners',()=>{
  const ring=x=>[{x,y:0},{x:x+10,y:0},{x:x+10,y:10},{x,y:10}];
  const source={properties:[{id:'terminal',boundary:ring(0)},{id:'ordinary',boundary:ring(10)},{id:'held',boundary:ring(30)}]};
  const option=(x,family)=>({key:'face',boundary:ring(x),family,authority:'none'});
  const reshapes={status:'parcel-reshape-observed',authority:'none',rows:[{id:'terminal',options:[option(10,'terminal-affine')]},{id:'ordinary',options:[option(20,'positive-affine')]}]};
  const b=createLareBudget(),conflicts=observeP6ParcelConflicts(source,reshapes,b),chosen=observeP6CooperativeParcels(reshapes,conflicts,b);
  assert.equal(chosen.selection,'compatible-candidate-bearing-subset');assert.equal(chosen.selected.length,2);
  reshapes.rows[1].options=[option(30,'positive-affine')];
  const c=observeP6ParcelConflicts(source,reshapes,b);
  assert.equal(observeP6CooperativeParcels(reshapes,c,b).selected.length,0);
 });
 for(const id of ids)test('Optimized combined frontage '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true}),old=ev.rows.find(x=>x.id===id);
  assert.ok(old);assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  for(const t of r.trials){
   const prior=old.trials.find(x=>x.projection===t.projection&&x.strategy===t.strategy&&x.axis===t.axis);
   assert.ok(prior);if(t.physicalFingerprint)assert.equal(t.physicalFingerprint,prior.physicalFingerprint);assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.terminalAdaptation?.status==='terminal-parcel-adaptation-observed'){
    assert.equal(t.arrangementFingerprint,prior.arrangementFingerprint);assert.deepEqual(t.terminalAdaptation.counts,prior.adaptationCounts);
    const f=t.combinedFrontage;assert.ok(f);assert.equal(f.authority,'none');assert.equal(f.landVerified,false);
    if(f.status==='local-witnesses-observed'){
     const c=f.counts;
     assert.ok(f.transformMemo&&f.transformMemo.hits>=0);
     assert.equal(c.fixedOccupancyReused+c.fixedOccupancyRechecked,f.selected.filter(s=>s.kind==='ordinary').length);
     if(prior.combinedFrontage?.status==='local-witnesses-observed'){
      assert.deepEqual(f.selected,prior.combinedFrontage.selected);
      assert.deepEqual(f.qualifiedLocalOwners,prior.combinedFrontage.qualifiedLocalOwners);
      assert.deepEqual(f.terminalLocalOwners,prior.combinedFrontage.terminalLocalOwners);
      assert.equal(c.baselineTerminalRechecked,prior.combinedFrontage.counts.baselineTerminalRechecked);
      assert.equal(c.baselineTerminalRefused,prior.combinedFrontage.counts.baselineTerminalRefused);
     }
    assert.equal(c.localOwners,c.terminalLocal+c.ordinaryLocal);assert.equal(c.baselineTerminalRechecks,c.baselineTerminalRechecked+c.baselineTerminalRefused);
     assert.ok(c.terminalLocal<=c.terminalSelected&&c.terminalSelected<=c.terminalProposalOwners);
     assert.equal(new Set(f.qualifiedLocalOwners).size,c.localOwners);assert.equal(f.terminalLocalOwners.length,c.terminalLocal);
     for(const id of f.terminalLocalOwners){assert.ok(f.qualifiedLocalOwners.includes(id));assert.ok(t.terminalAdaptation.rows.some(x=>x.id===id&&x.options.length));}
    }else assert.ok(f.reason);
   }
  }
  done.add(id);console.log('P7_OPTIMIZED_FRONTAGE '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,adaptationCounts:t.terminalAdaptation?.counts,combinedFrontage:t.combinedFrontage}))}));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {auditUnifiedDualGraph} from './ares-p7-border-broadening-unification.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerUnification(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);assert.equal(new Set(ids).size,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-historical-envelope-46227844590-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'b1dad3252885daddc373a91ff88b484c2cf42756');
 assert.equal(ev.rows.length,expectedCases);
 const completed=new Set();test.after(()=>assert.equal(completed.size,expectedCases));
 if(m==='radial')test('Independent dual graph exact-subset and virtual closure controls',()=>{
  const nodes=[{id:'a',x:0,y:0},{id:'b',x:10,y:0},{id:'c',x:10,y:10},{id:'d',x:0,y:10}];
  const roads=[{id:'ab',a:'a',b:'b',kind:'lane'},{id:'bc',a:'b',b:'c',kind:'lane'},{id:'cd',a:'c',b:'d',kind:'lane'},{id:'da',a:'d',b:'a',kind:'lane'}];
  const physical={nodes,roads:roads.slice(0,3)},arr={nodes,roads,ring:nodes,virtualIds:['da']};
  const extraction={valid:true,faces:[{key:'p',kind:'plaza',vertices:nodes.map(n=>n.id),polygon:nodes,roadIds:roads.map(r=>r.id),area:100}]},g={valid:true,components:[nodes]};
  assert.equal(auditUnifiedDualGraph(physical,arr,extraction,new Set(['da']),g,createLareBudget()).valid,true);
  assert.equal(auditUnifiedDualGraph(physical,{...arr,roads:roads.map(r=>r.id==='ab'?{...r,kind:'primary'}:r)},extraction,new Set(['da']),g,createLareBudget()).valid,false);
  assert.equal(auditUnifiedDualGraph(physical,arr,{...extraction,faces:[{...extraction.faces[0],roadIds:['bc','ab','cd','da']}]},new Set(['da']),g,createLareBudget()).valid,false);
  assert.equal(auditUnifiedDualGraph(physical,arr,extraction,new Set(['xx']),g,createLareBudget()).valid,false);
 });
 for(const id of ids)test('Unification '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true});
  const prior=ev.rows.find(x=>x.id===id);assert.ok(prior);assert.equal(r.source,prior.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  const eligible=prior.trials.flatMap(t=>t.projections.filter(p=>p.status==='graph-and-envelope-only').map(p=>({strategy:t.strategy,mode:p.mode,fingerprint:p.fingerprint})));
  if(r.status==='measured')assert.equal(r.trials.length,2*eligible.length);
  for(const t of r.trials){
   assert.ok(eligible.some(p=>p.strategy===t.strategy&&p.mode===t.projection&&p.fingerprint===t.physicalFingerprint));
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='arrangement-and-lineage-only'){
    assert.ok(t.unified);assert.equal(t.unified.landVerified,false);assert.equal(t.unified.authority,'none');
    assert.ok(['land-refused','budget-refused','complete-detached-land-witness'].includes(t.unified.status));
    if(t.unified.status==='complete-detached-land-witness')assert.ok(t.unified.dualVerified);
    if(t.unified.reason==='missing-physical-frontage')assert.equal(t.urbanRenewal,undefined);
    if(t.urbanRenewal?.completeCandidate){assert.equal(t.urbanRenewal.completeCandidate.landVerified,false);assert.equal(t.urbanRenewal.completeCandidate.authority,'none');}
   }else assert.ok(t.reason);
  }
  completed.add(id);
  console.log('P7_UNIFICATION '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,axis:t.axis,projection:t.projection,status:t.status,reason:t.reason,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,stats:t.stats,unified:t.unified,urbanRenewal:t.urbanRenewal&&{status:t.urbanRenewal.status,reason:t.urbanRenewal.reason,counts:t.urbanRenewal.counts,activeStage:t.urbanRenewal.activeStage,completeCandidate:t.urbanRenewal.completeCandidate}}))}));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {urbanPhysicalEdges,urbanParcelClear,urbanRouteClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerUrbanRenewal(m,{expectedCases,expectedHistorical}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);assert.equal(new Set(ids).size,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-new-lands-46228398211-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'b3474019e154b75f610f9d764fa4df94107c8369');assert.equal(ev.runId,46228398211);assert.equal(ev.completenessJob,141238825641);
 assert.equal(ev.rows.length,expectedCases);
 const completed=new Map();
 test.after(()=>{assert.equal(completed.size,expectedCases);assert.equal(ev.rows.filter(r=>r.trials.length).length,expectedHistorical);});
 if(m==='radial')test('Urban Renewal physical access and virtual-edge controls',()=>{
  const b=createLareBudget();
  const physical={nodes:[{id:'a',x:0,y:0},{id:'b',x:100,y:0},{id:'c',x:50,y:20},{id:'d',x:50,y:80}],roads:[{id:'real',a:'a',b:'b',kind:'lane'},{id:'terminal',a:'c',b:'d',kind:'lane'}]};
  const {edges}=urbanPhysicalEdges(physical,new Set(['virtual']),b);
  assert.throws(()=>urbanPhysicalEdges(physical,new Set(['real']),b),/Virtual/);
  assert.equal(urbanRouteClear({frontageRoadId:'virtual',accessPath:[{x:10,y:20},{x:10,y:0}]},edges,b),false);
  assert.equal(urbanRouteClear({frontageRoadId:'real',accessPath:[{x:10,y:20},{x:10,y:0}]},edges,b),true);
  assert.equal(urbanRouteClear({frontageRoadId:'real',accessPath:[{x:70,y:50},{x:20,y:0}]},edges,b),false);
  assert.equal(urbanParcelClear([{x:40,y:30},{x:60,y:30},{x:60,y:60},{x:40,y:60}],edges,b),false);
 });
 for(const id of ids)test('Urban Renewal '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,urbanRenewal:true}),prior=ev.rows.find(x=>x.id===id);
  assert.ok(prior);assert.equal(r.source,prior.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured')assert.equal(r.trials.length,prior.trials.length);
  for(const t of r.trials){
   const old=prior.trials.find(x=>x.strategy===t.strategy&&x.axis===t.axis);assert.ok(old);
   assert.equal(t.physicalFingerprint,old.physicalFingerprint);
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='arrangement-and-lineage-only'){
    assert.equal(old.status,t.status);assert.equal(old.arrangementFingerprint,t.arrangementFingerprint);
    const u=t.urbanRenewal;assert.ok(u);assert.equal(u.authority,'none');assert.equal(u.landVerified,false);
    assert.ok(['local-witnesses-observed','refused','budget-refused'].includes(u.status));
    assert.equal(new Set(u.scope).size,u.scope.length);
    if(u.status==='local-witnesses-observed'){
     assert.equal(u.counts.affected+u.counts.context,u.counts.properties);
     assert.equal(u.counts.sameFrontageScope+u.counts.missingFrontage+u.counts.unmapped,u.counts.affected);
     assert.ok(u.counts.localOwners<=u.counts.selected);
     assert.ok(u.selected.every(s=>u.scope.includes(s.id)&&!u.missingFrontage.includes(s.id)));
     assert.ok(u.alternateFrontageInventory.every(x=>x.physicalRoadIds.every(k=>!k.startsWith('BB-VIRTUAL-'))));
    }else assert.ok(u.reason);
   }else assert.ok(t.reason);
  }
  completed.set(id,r);
  console.log('P7_URBAN_RENEWAL '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,axis:t.axis,status:t.status,reason:t.reason,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,stats:t.stats,urbanRenewal:t.urbanRenewal}))}));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {terminalFrontageGeometry} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerTerminalFrontage(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-frontage-continuity-46230584084-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'2d9a9d2a90ce3012da928bd4341897c3036bc58b');assert.equal(ev.completenessJob,141245531289);assert.equal(ev.rows.length,expectedCases);
 const done=new Set();test.after(()=>assert.equal(done.size,expectedCases));
 if(m==='radial')test('Terminal frontage supports both physical sides but refuses invalid span, clearance and protected roads',()=>{
  const p=(x,y)=>({x,y}),a=p(0,0),z=p(100,0),road={id:'real',kind:'lane'},face={polygon:[p(-50,-60),p(150,-60),p(150,60),p(-50,60)]};
  const left={boundary:[p(20,20),p(40,20),p(40,35),p(20,35)]},right={boundary:[p(40,-20),p(20,-20),p(20,-35),p(40,-35)]};
  const check=(o,r=road,f=face)=>terminalFrontageGeometry(o,r,a,z,f,createLareBudget());
  assert.equal(check(left).valid,true);assert.equal(check(right).valid,true);
  assert.equal(check({boundary:[p(90,20),p(110,20),p(110,35),p(90,35)]}).valid,false);
  assert.equal(check({boundary:[p(20,.01),p(40,.01),p(40,15),p(20,15)]}).valid,false);
  assert.equal(check(left,{...road,plaza:true}).valid,false);
  assert.equal(check(left,road,{polygon:[p(-5,5),p(105,5),p(105,60),p(-5,60)]}).valid,false);
 });
 for(const id of ids)test('Legal terminal frontage '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true}),old=ev.rows.find(x=>x.id===id);
  assert.ok(old);assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  if(r.status==='measured')assert.equal(r.trials.length,old.trials.length);
  for(const t of r.trials){
   const prior=old.trials.find(x=>x.projection===t.projection&&x.strategy===t.strategy&&x.axis===t.axis);
   assert.ok(prior);assert.equal(t.physicalFingerprint,prior.physicalFingerprint);assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='arrangement-and-lineage-only'){
    assert.equal(t.arrangementFingerprint,prior.arrangementFingerprint);
    const f=t.terminalFrontage;assert.ok(f);assert.equal(f.authority,'none');assert.equal(f.landVerified,false);
    assert.ok(['terminal-frontage-observed','budget-refused','refused'].includes(f.status));
    if(f.status==='terminal-frontage-observed'){
     const c=f.counts;
     if(prior.frontageContinuity?.status==='frontage-census-observed'){
      assert.equal(c.terminalReferences,prior.frontageContinuity.counts.terminalReferences);assert.equal(c.absentReferences,prior.frontageContinuity.counts.absentReferences);
      assert.equal(c.terminalOwners,prior.frontageContinuity.counts.terminalOwners+prior.frontageContinuity.counts.mixedOwners);
     }
     assert.equal(c.terminalOwners,c.remainingTerminalOwners+c.retainedOwners+c.repairedRouteOwners);
     assert.ok(c.geometryQualified>=c.retainedOwners+c.repairedRouteOwners);
     assert.ok(f.rows.every(r=>!r.roadId.startsWith('BB-VIRTUAL-')));
    }else assert.ok(f.reason);
   }else assert.ok(t.reason);
  }
  done.add(id);console.log('P7_TERMINAL_FRONTAGE '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,terminalFrontage:t.terminalFrontage}))}));
 });
}

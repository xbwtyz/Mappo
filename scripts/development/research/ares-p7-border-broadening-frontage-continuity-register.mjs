import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {frontageReferenceState} from './ares-p7-border-broadening-frontage-continuity.mjs';
export function registerFrontageContinuity(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-unification-46230178522-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'293a77e3e78eebb279d6c242206e436090f854f5');assert.equal(ev.runId,46230178522);assert.equal(ev.completenessJob,141244332089);assert.equal(ev.rows.length,expectedCases);
 const done=new Set();test.after(()=>assert.equal(done.size,expectedCases));
 if(m==='radial')test('Frontage states distinguish absent, terminal, virtual and real streets',()=>{
  const roads=new Map([['real',{}],['terminal',{}]]),terminal=new Set(['terminal']),virtual=new Set(['virtual']);
  assert.equal(frontageReferenceState('real',roads,terminal,virtual),'physical-road');
  assert.equal(frontageReferenceState('terminal',roads,terminal,virtual),'terminal-road');
  assert.equal(frontageReferenceState('virtual',roads,terminal,virtual),'virtual-reference');
  assert.equal(frontageReferenceState('absent',roads,terminal,virtual),'absent-road');
 });
 for(const id of ids)test('Frontage Continuity '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true,frontageContinuity:true}),old=ev.rows.find(x=>x.id===id);
  assert.ok(old);assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  if(r.status==='measured')assert.equal(r.trials.length,old.trials.length);
  for(const t of r.trials){
   const prior=old.trials.find(x=>x.projection===t.projection&&x.strategy===t.strategy&&x.axis===t.axis);
   assert.ok(prior);assert.equal(t.physicalFingerprint,prior.physicalFingerprint);assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.status==='arrangement-and-lineage-only'){
    assert.equal(t.arrangementFingerprint,prior.arrangementFingerprint);
    const f=t.frontageContinuity;assert.ok(f);assert.equal(f.authority,'none');assert.equal(f.landVerified,false);assert.equal(f.permission,false);
    assert.ok(['frontage-census-observed','budget-refused','refused'].includes(f.status));
    if(f.status==='frontage-census-observed'){
     const c=f.counts;
     assert.equal(c.absentReferences+c.terminalReferences+c.virtualReferences,prior.unified.blockers['missing-physical-frontage']??0);
     assert.equal(c.virtualReferences,0);
     assert.equal(c.referenceBlockedOwners,c.absentOwners+c.terminalOwners+c.mixedOwners);
     assert.equal(c.properties,c.referenceBlockedOwners+c.ownerFaceMismatch+c.ownerClearanceMismatch+c.unchangedOwners+c.unknownOwners);
     assert.ok(f.rows.every(r=>r.permission==='not-granted'&&r.options.every(id=>!id.startsWith('BB-VIRTUAL-'))));
     assert.ok(c.replacementAlignedOwners<=c.replacementWidthOwners);
    }else assert.ok(f.reason);
   }else assert.ok(t.reason);
  }
  done.add(id);console.log('P7_FRONTAGE_CONTINUITY '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,frontageContinuity:t.frontageContinuity}))}));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {terminalParcelOverlap} from './ares-p7-border-broadening-terminal-building-adaptation.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerTerminalBuildingAdaptation(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-terminal-adaptation-46231965201-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'50b00c0eb74eb76a0b04d7d69795962b6e30b2f4');assert.equal(ev.completenessJob,141249840319);assert.equal(ev.rows.length,expectedCases);
 const done=new Set();test.after(()=>assert.equal(done.size,expectedCases));
 if(m==='radial')test('Terminal parcel interior overlap blocks competing proposals but allows shared edges',()=>{
  const r=(x,y)=>({ring:[{x,y},{x:x+10,y},{x:x+10,y:y+10},{x,y:y+10}],box:[x,y,x+10,y+10]});
  assert.equal(terminalParcelOverlap(r(0,0),r(5,5),createLareBudget()),true);
  assert.equal(terminalParcelOverlap(r(0,0),r(10,0),createLareBudget()),false);
  assert.equal(terminalParcelOverlap(r(0,0),r(20,0),createLareBudget()),false);
 });
 for(const id of ids)test('Terminal building adaptation '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,terminalBuildingAdaptation:true}),old=ev.rows.find(x=>x.id===id);
  assert.ok(old);assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  for(const t of r.trials){
   const prior=old.trials.find(x=>x.projection===t.projection&&x.strategy===t.strategy&&x.axis===t.axis);
   assert.ok(prior);if(t.physicalFingerprint)assert.equal(t.physicalFingerprint,prior.physicalFingerprint);assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.terminalAdaptation?.status==='terminal-parcel-adaptation-observed'){
    assert.equal(t.arrangementFingerprint,prior.arrangementFingerprint);assert.deepEqual(t.terminalAdaptation.counts,prior.terminalAdaptation.counts);
    const f=t.terminalBuildingAdaptation;assert.ok(f);assert.equal(f.authority,'none');assert.equal(f.landVerified,false);
    if(f.status==='terminal-building-adaptation-observed'){
     const c=f.counts;assert.equal(c.candidateOwners,t.terminalAdaptation.counts.fixedGeometry+t.terminalAdaptation.counts.conditionalGeometry);
     assert.equal(c.selectedFixed+c.selectedRigid,c.localFixed+c.localRigid+c.routeRefused);
     assert.ok(c.selectedFixed<=c.fixedOccupancy&&c.selectedRigid<=c.rigidPlacement);
     assert.equal(f.rows.length,c.candidateOwners);
     for(const row of f.rows){const p=t.terminalAdaptation.rows.find(x=>x.id===row.id);assert.ok(p);assert.equal(row.roadId,p.roadId);assert.ok(!row.roadId.startsWith('BB-VIRTUAL-'));}
    }else assert.ok(f.reason);
   }
  }
  done.add(id);console.log('P7_TERMINAL_BUILDING_ADAPTATION '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,adaptationStatus:t.terminalAdaptation?.status,adaptationCounts:t.terminalAdaptation?.counts,terminalBuildingAdaptation:t.terminalBuildingAdaptation}))}));
 });
}

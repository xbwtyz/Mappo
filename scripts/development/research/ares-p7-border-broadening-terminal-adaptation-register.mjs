import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureNewLands} from './ares-p7-border-broadening-new-lands.mjs';
import {terminalParcelMaps} from './ares-p7-border-broadening-terminal-adaptation.mjs';
import {terminalFrontageGeometry} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerTerminalAdaptation(m,{expectedCases}){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,expectedCases);
 const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-terminal-frontage-46231069541-'+m+'.json',import.meta.url),'utf8'));
 assert.equal(ev.source,'66555ee288ec5f5012551f3f7b9a22170c503615');assert.equal(ev.completenessJob,141247112499);assert.equal(ev.rows.length,expectedCases);
 const done=new Set();test.after(()=>assert.equal(done.size,expectedCases));
 if(m==='radial')test('Terminal adaptation realigns both sides with positive affine maps and refuses insufficient frontage',()=>{
  const p=(x,y)=>({x,y}),a=p(0,0),z=p(100,0),road={id:'real',kind:'lane'},face={polygon:[p(-50,-60),p(150,-60),p(150,60),p(-50,60)]};
  for(const ring of [[p(90,20),p(110,22),p(110,37),p(90,35)],[p(110,-22),p(90,-20),p(90,-35),p(110,-37)]]){
   assert.equal(terminalFrontageGeometry({boundary:ring},road,a,z,face,createLareBudget()).valid,false);
   assert.ok([...terminalParcelMaps(ring,a,z,road.kind)].some(map=>terminalFrontageGeometry({boundary:ring.map(map)},road,a,z,face,createLareBudget()).valid));
   assert.equal([...terminalParcelMaps(ring,a,p(2,0),road.kind)].length,0);
  }
 });
 for(const id of ids)test('Terminal adaptation '+id,{timeout:240000},async()=>{
  const r=await measureNewLands(id,{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true}),old=ev.rows.find(x=>x.id===id);
  assert.ok(old);assert.equal(r.source,old.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  for(const t of r.trials){
   const prior=old.trials.find(x=>x.projection===t.projection&&x.strategy===t.strategy&&x.axis===t.axis);
   assert.ok(prior);if(t.physicalFingerprint)assert.equal(t.physicalFingerprint,prior.physicalFingerprint);assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.terminalFrontage?.status==='terminal-frontage-observed'){
    assert.equal(t.arrangementFingerprint,prior.arrangementFingerprint);assert.deepEqual(t.terminalFrontage.counts,prior.terminalFrontage.counts);
    const f=t.terminalAdaptation;assert.ok(f);assert.equal(f.authority,'none');assert.equal(f.landVerified,false);
    if(f.status==='terminal-parcel-adaptation-observed'){
     const c=f.counts;assert.equal(c.targeted,c.held+c.fixedGeometry+c.conditionalGeometry+c.unresolved);
     assert.equal(f.rows.length,c.targeted);assert.equal(new Set(f.rows.map(x=>x.id)).size,c.targeted);
     for(const row of f.rows){assert.ok(t.terminalFrontage.rows.some(x=>x.id===row.id&&x.roadId===row.roadId&&x.reason===row.reason));assert.ok(row.options.every(q=>q.frontageRoadId===row.roadId&&q.authority==='none'&&!q.frontageRoadId.startsWith('BB-VIRTUAL-')));}
    }else assert.ok(f.reason);
   }
  }
  done.add(id);console.log('P7_TERMINAL_ADAPTATION '+JSON.stringify({id:r.id,source:r.source,control:r.control,status:r.status,reason:r.reason,authority:r.authority,delta:r.delta,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,projection:t.projection,axis:t.axis,status:t.status,reason:t.reason,stats:t.stats,physicalFingerprint:t.physicalFingerprint,arrangementFingerprint:t.arrangementFingerprint,baselineStatus:t.terminalFrontage?.status,baselineCounts:t.terminalFrontage?.counts,terminalAdaptation:t.terminalAdaptation}))}));
 });
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureBoundaryAnchorRelaxation,looseyGooseyModes} from './ares-p7-boundary-anchor-relax.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
export function registerLooseyGoosey(m){
 const archive=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-anchor-relax-46222381063-'+m+'.json',import.meta.url),'utf8'));
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.deepEqual(archive.rows.map(r=>r.id).sort(),ids.slice().sort());
 if(m==='radial')test('BC03J permission gate',async()=>{
  assert.equal((await measureBoundaryAnchorRelaxation(ids[0],{research:true,relaxBoundaryAnchors:true,looseyGooseyMode:'combined'})).status,'permission-refused');
  assert.equal((await measureBoundaryAnchorRelaxation(ids[0],{research:true,relaxBoundaryAnchors:true,looseyGooseyMode:'unknown',relaxAdditionalProtections:true})).status,'permission-refused');
  assert.equal((await measureBoundaryAnchorRelaxation(ids[0],{relaxBoundaryAnchors:true,looseyGooseyMode:'combined',relaxAdditionalProtections:true})).status,'permission-refused');
 });
 for(const id of ids)test('BC03J permission comparison '+id,{timeout:240000},async()=>{
  const baseline=archive.rows.find(r=>r.id===id),{project,context}=materializeP7TournamentCase(id);
  const originals=new Map(project.city.roads.map(r=>[r.id,r])),selected=new Set(context.operation.editedRefs.map(r=>r.id));
  const results=[];
  for(const mode of looseyGooseyModes){
   const r=await measureBoundaryAnchorRelaxation(id,{research:true,relaxBoundaryAnchors:true,looseyGooseyMode:mode,relaxAdditionalProtections:true});
   assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.source,baseline.source);
   assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
   for(const t of r.trials){
    const prev=baseline.trials.find(x=>x.strategy===t.strategy);assert.ok(prev);
    assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
    assert.ok(t.additionalRemoved.length<=16&&t.additionalLinks.length<=8&&t.screen.graphTrials<=24);
    if(Number.isFinite(t.conflicts)){
     assert.equal(t.baselineConflicts,prev.conflicts);assert.equal(t.baselineVerified,prev.verifiedGraph);
     assert.ok(t.conflicts<=prev.conflicts);assert.equal(t.components,1);assert.equal(t.perimeterConflicts,0);
     if(prev.verifiedGraph){assert.equal(t.verifiedGraph,true);assert.equal(t.fingerprint,prev.fingerprint);}
    }else assert.ok(t.reason);
    for(const rid of t.removedInterior){const road=originals.get(rid);assert.ok(road&&!selected.has(rid)&&!classifyRoad(road).protected);if(road.kind==='primary')assert.ok(mode==='major'||mode==='combined');}
    for(const rid of t.removedConnectors??[]){assert.ok(mode==='replacement'||mode==='combined');assert.ok(!originals.has(rid)&&[...t.links,...t.repairLinks,...t.additionalLinks].some(x=>x.id===rid&&!x.boundary));}
    for(const ref of t.deferredRefs)assert.ok(ref.known&&t.removedInterior.includes(ref.road));
    if(t.verifiedGraph){assert.equal(t.conflicts,0);assert.deepEqual(t.issues,[]);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   }
   results.push({mode,status:r.status,reason:r.reason,stats:r.stats,trials:r.trials.map(t=>({strategy:t.strategy,status:t.status,reason:t.reason,baselineConflicts:t.baselineConflicts,baselineVerified:t.baselineVerified,conflicts:t.conflicts,components:t.components,perimeterConflicts:t.perimeterConflicts,issues:t.issues,extraEligible:t.extraEligible,extraHeld:t.extraHeld,extraRemoved:t.extraRemoved,removedConnectors:t.removedConnectors,removedInterior:t.removedInterior,additionalRemoved:t.additionalRemoved,additionalLinks:t.additionalLinks,residual:t.residual,verifiedGraph:t.verifiedGraph,fingerprint:t.fingerprint??null,screen:t.screen,stats:t.stats}))});
  }
  console.log('P7_LOOSEY_GOOSEY '+JSON.stringify({id,control:baseline.control,source:baseline.source,baseline:baseline.trials.map(t=>({strategy:t.strategy,verifiedGraph:t.verifiedGraph,conflicts:t.conflicts,fingerprint:t.fingerprint??null})),results}));
 });
}

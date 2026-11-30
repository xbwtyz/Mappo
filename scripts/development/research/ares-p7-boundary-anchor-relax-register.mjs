import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureBoundaryAnchorRelaxation} from './ares-p7-boundary-anchor-relax.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
export function registerBoundaryAnchorRelaxation(m){
 const rows=boundaryCorpus(m);
 if(m==='radial')test('Boundary interior permission and frozen source',async()=>{
  assert.equal((await measureBoundaryAnchorRelaxation(rows[0].id)).status,'permission-refused');
  assert.equal((await measureBoundaryAnchorRelaxation(rows[0].id,{research:true})).status,'permission-refused');
  await assert.rejects(measureBoundaryAnchorRelaxation('arbitrary',{research:true,relaxBoundaryAnchors:true}),/Frozen/);
 });
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC03I boundary-anchor relaxation '+id,{timeout:240000},async()=>{
  const r=await measureBoundaryAnchorRelaxation(id,{research:true,relaxBoundaryAnchors:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','protected-movement-held','unsupported-landscape'].includes(r.status));
  const {project,context}=materializeP7TournamentCase(id),original=new Map(project.city.roads.map(r=>[r.id,r])),selected=new Set(context.operation.editedRefs.map(r=>r.id));
  const anchors=new Set(project.city.roads.filter(r=>classifyRoad(r).protected).flatMap(r=>[r.a,r.b]));
  for(const t of r.trials){
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   assert.ok(t.additionalRemoved.length<=16&&t.removedInterior.length<=32&&t.screen.graphTrials<=24&&t.repairLinks.length<=8&&t.additionalLinks.length<=8&&t.screen.repairTrials<=t.screen.graphTrials);
   const hard=new Set([...(project.city.plaza?.vertices??[]),...project.city.roads.filter(r=>classifyRoad(r).reasons.some(x=>x!=='boundary')).flatMap(r=>[r.a,r.b])]);
   for(const r of t.additionalLinks){assert.ok(!original.has(r.id)&&!r.boundary&&!hard.has(r.a)&&!hard.has(r.b));assert.notEqual(r.a,r.b);}
   assert.ok(t.seedRemoved.every(id=>t.removedInterior.includes(id)));
   for(const r of t.repairLinks){assert.ok(!original.has(r.id)&&!r.boundary&&!anchors.has(r.a)&&!anchors.has(r.b));assert.notEqual(r.a,r.b);}
   assert.equal(new Set(t.removedInterior).size,t.removedInterior.length);
   for(const id of t.removedInterior){const r=original.get(id);assert.ok(r&&!selected.has(id)&&!classifyRoad(r).protected&&r.kind!=='primary'&&!hard.has(r.a)&&!hard.has(r.b));}
   for(const ref of t.deferredRefs)assert.ok(t.removedInterior.includes(ref.road)&&ref.known);
   if(Number.isFinite(t.conflicts)){assert.ok(t.conflicts<=t.priorConflicts);assert.equal(t.components,1);assert.equal(t.perimeterConflicts,0);assert.equal(t.residual.length,t.conflicts);assert.equal(t.census.length,t.priorConflicts);for(const i of t.census){assert.ok(i.roads.length>=2);for(const r of i.roads){assert.notEqual(r.category,'unclassified');assert.equal(r.selected,selected.has(r.id));if(r.category==='boundary-anchor-only')assert.ok(r.anchors.flatMap(a=>a.reasons).every(x=>x==='boundary'));}}}
   if(t.verifiedGraph){assert.equal(t.conflicts,0);assert.deepEqual(t.issues,[]);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   else assert.ok(t.reason);
  }
  console.log('P7_BOUNDARY_ANCHOR_RELAX '+JSON.stringify(r));
 });
}

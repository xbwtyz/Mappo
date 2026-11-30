import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measurePerimeterReconnect} from './ares-p7-boundary-reconnect.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
export function registerPerimeterReconnect(m){
 const rows=boundaryCorpus(m);
 if(m==='radial')test('Boundary connector permission and frozen source',async()=>{
  assert.equal((await measurePerimeterReconnect(rows[0].id)).status,'permission-refused');
  await assert.rejects(measurePerimeterReconnect('arbitrary',{research:true}),/Frozen/);
 });
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC03E connector repair '+id,{timeout:240000},async()=>{
  const r=await measurePerimeterReconnect(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','protected-movement-held','unsupported-landscape'].includes(r.status));
  const {project}=materializeP7TournamentCase(id),original=new Set(project.city.roads.map(r=>r.id));
  for(const t of r.trials){
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   assert.ok(t.links.length<=12&&t.screen.graphTrials<=24&&t.screen.pairTrials<=t.screen.graphTrials);
   assert.equal(new Set(t.links.map(r=>r.id)).size,t.links.length);
   for(const r of t.links){assert.ok(!original.has(r.id)&&!r.boundary);assert.notEqual(r.a,r.b);}
   if(Number.isFinite(t.conflicts)){assert.ok(t.conflicts<=t.priorConflicts&&t.components<=t.priorComponents);assert.equal(t.perimeterConflicts,0);}
   if(t.verifiedGraph){assert.equal(t.conflicts,0);assert.equal(t.components,1);assert.deepEqual(t.issues,[]);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   else assert.ok(t.reason);
  }
  console.log('P7_BOUNDARY_RECONNECT '+JSON.stringify(r));
 });
}

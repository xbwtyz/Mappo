import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {buildPerimeterRing} from './ares-p7-boundary-perimeter.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
export function registerPerimeterRetention(m){
 const rows=boundaryCorpus(m);
 if(m==='radial')test('Perimeter ring preserves old edges and inserts missing corners',async()=>{
  const b=createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
  const ring=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}],nodes=[{id:'a',x:0,y:0},{id:'b',x:200,y:0},{id:'c',x:100,y:200}],roads=[{id:'r',a:'a',b:'b',kind:'secondary',boundary:true}];
  const q=buildPerimeterRing(nodes,roads,ring,b);
  assert.equal(q.reason,undefined);assert.equal(q.cycle.length,5);assert.equal(q.addedNodes.length,2);assert.equal(q.addedRoads.length,4);assert.deepEqual(q.roads[0],roads[0]);
  const nonboundary=buildPerimeterRing(nodes,[{...roads[0],boundary:false}],ring,b);assert.equal(nonboundary.reason,'existing-nonboundary-edge-on-ring');
  assert.equal((await measurePerimeterRetention(rows[0].id)).status,'permission-refused');
  await assert.rejects(measurePerimeterRetention('arbitrary',{research:true}),/Frozen/);
 });
 const ids=rows.map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 for(const id of ids)test('BC03D former perimeter retention '+id,{timeout:240000},async()=>{
  const r=await measurePerimeterRetention(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','protected-movement-held','unsupported-landscape'].includes(r.status));
  const {project,context}=materializeP7TournamentCase(id),roads=new Map(project.city.roads.map(r=>[r.id,r])),selected=new Set(context.operation.editedRefs.map(r=>r.id)),nodes=new Set(project.city.nodes.map(n=>n.id));
  for(const t of r.trials){
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   for(const id of t.removed){assert.ok(!selected.has(id)&&roads.get(id).boundary);assert.deepEqual(classifyRoad(roads.get(id)).reasons,['boundary']);}
   for(const id of t.reclassified){assert.ok(!selected.has(id)&&roads.get(id).boundary&&!t.removed.includes(id));assert.deepEqual(classifyRoad(roads.get(id)).reasons,['boundary']);}
   for(const id of t.retired){assert.ok(nodes.has(id));assert.ok(project.city.roads.filter(r=>r.a===id||r.b===id).every(r=>t.removed.includes(r.id)&&!selected.has(r.id)));}
   for(const ref of t.heldNodeRefs)assert.ok(!t.retired.includes(ref.node));
   for(const n of t.addedNodes)assert.ok(!nodes.has(n.id));
   for(const e of t.addedRoads)assert.ok(e.boundary&&!roads.has(e.id));
   if(t.verifiedGraph){assert.equal(t.conflicts,0);assert.equal(t.perimeterConflicts,0);assert.deepEqual(t.issues,[]);assert.equal(t.components,1);assert.equal(t.unknownRefs.length,0);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   else assert.ok(t.reason);
  }
  console.log('P7_BOUNDARY_RETENTION '+JSON.stringify(r));
 });
}

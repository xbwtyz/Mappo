import test from 'node:test';
import assert from 'node:assert/strict';
import {boundaryCorpus} from './ares-p7-boundary-fixed.mjs';
import {measureBorderBroadening,projectPhysicalGraph} from './ares-p7-border-broadening.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {classifyRoad,buildRoadGraph} from '../../../src/core/road-graph.js';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
export function registerBorderBroadening(m){
 const ids=boundaryCorpus(m).map(r=>r.id);if(m==='radial')ids.push('p7:strict:p6-radial-16');
 assert.equal(ids.length,{radial:9,organic:15,planned:14,linear:19}[m]);
 if(m==='radial')test('BB01 detached permission and physical connectivity controls',async()=>{
  assert.equal((await measureBorderBroadening(ids[0])).status,'permission-refused');
  await assert.rejects(measureBorderBroadening('arbitrary',{research:true}),/Frozen/);
  const nodes=[{id:'a',x:0,y:0},{id:'b',x:1,y:0},{id:'c',x:2,y:0},{id:'d',x:3,y:0},{id:'v',x:4,y:0}];
  const roads=[{id:'ab',a:'a',b:'b',kind:'secondary'},{id:'cd',a:'c',b:'d',kind:'secondary'}];
  const virtual={id:'bc',a:'b',b:'c',kind:'secondary',boundary:true};
  const b=createLareBudget();
  assert.equal(buildRoadGraph(projectPhysicalGraph(nodes,[...roads,virtual],b)).components.length,1);
  const physical=projectPhysicalGraph(nodes,roads,b);
  assert.equal(physical.nodes.length,4);
  assert.equal(buildRoadGraph(physical).components.length,2);
 });
 for(const id of ids)test('BB01 boundary arrangement versus physical graph '+id,{timeout:240000},async()=>{
  const r=await measureBorderBroadening(id,{research:true});
  assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);
  assert.ok(r.candidateStats.work<=4000000&&r.candidateStats.expansions<=16384);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured'){
   const {project,context}=materializeP7TournamentCase(id),city=project.city,selected=new Set(context.operation.editedRefs.map(x=>x.id)),virt=new Set(r.virtualIds),phys=new Set(r.retainedPhysicalIds);
   assert.equal(virt.size+phys.size,city.roads.length);
   for(const road of city.roads){assert.notEqual(virt.has(road.id),phys.has(road.id));if(virt.has(road.id)){assert.equal(classifyRoad(road).reasons.join('|'),'boundary');assert.ok(!selected.has(road.id));}}
   assert.equal(r.arrangement.roads,city.roads.length);assert.equal(r.physicalBefore.roads,phys.size);assert.equal(r.physicalAfter.roads,phys.size);
   assert.ok(r.exactIntent);assert.ok(r.outsidePhysicalIds.every(id=>phys.has(id)));
   if(r.graphOnly){assert.equal(r.physicalAfter.components,1);assert.ok(r.physicalAfter.valid);assert.equal(r.collisions,0);}
  }
  console.log('P7_BORDER_BROADENING '+JSON.stringify(r));
 });
}

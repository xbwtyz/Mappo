import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {buildP6BudgetedRoadGraph} from '../scripts/development/research/ares-p6-budgeted-graph.mjs';
import {reconstructConflictRegion,regionalRetirableJunctions} from '../scripts/development/research/ares-p7-boundary-anchor-relax.mjs';
const budget=()=>createLareBudget({work:4000000,stateExpansions:16384});
const fixture=()=>{
 const nodes=[{id:'a',x:0,y:0},{id:'b',x:100,y:0},{id:'c',x:100,y:100},{id:'d',x:0,y:100}];
 const roads=[{id:'ab',a:'a',b:'b',kind:'secondary',boundary:true},{id:'bc',a:'b',b:'c',kind:'secondary',boundary:true},{id:'cd',a:'c',b:'d',kind:'secondary',boundary:true},{id:'da',a:'d',b:'a',kind:'secondary',boundary:true},{id:'ac',a:'a',b:'c',kind:'secondary'},{id:'bd',a:'b',b:'d',kind:'secondary'}];
 return {nodes,roads,graph:buildP6BudgetedRoadGraph({nodes,roads},budget()),eligible:new Set(['ac','bd']),heldNodes:new Set(),ring:nodes.map(({x,y})=>({x,y})),originalIds:roads.map(r=>r.id)};
};
test('Regional clearance can remove all conflicting eligible roads in one detached step',()=>{
 const f=fixture(),before=JSON.stringify(f.roads);assert.equal(f.graph.valid,false);
 const r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only',JSON.stringify(r.reason));
 assert.deepEqual(r.removed,['ac','bd']);assert.equal(r.graph.valid,true);
 assert.deepEqual(r.roads,f.roads.slice(0,4));assert.equal(JSON.stringify(f.roads),before);
});
test('Regional clearance refuses when neither road is eligible',()=>{
 const f=fixture();f.eligible.clear();const r=reconstructConflictRegion(f,budget());
 assert.equal(r.reason,'protected-residual-conflict');assert.equal(r.graphTrials,0);assert.deepEqual(r.links,[]);
});
test('Regional clearance keeps the selected conflicting road when only its obstruction is eligible',()=>{
 const f=fixture();f.eligible=new Set(['bd']);const r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only');assert.deepEqual(r.removed,['bd']);assert.ok(r.roads.some(q=>q.id==='ac'));
});

test('Cleared ordinary orphan junction may be retired without forcing a replacement street',()=>{
 const f=fixture(),e={id:'e',x:25,y:75};
 f.nodes.push(e);f.roads=f.roads.filter(r=>r.id!=='bd').concat({id:'be',a:'b',b:'e',kind:'secondary'});
 f.graph=buildP6BudgetedRoadGraph({nodes:f.nodes,roads:f.roads},budget());
 f.eligible=new Set(['be']);f.retirableNodes=new Set(['e']);f.originalIds=f.roads.map(r=>r.id);
 const before=JSON.stringify(f.nodes),r=reconstructConflictRegion(f,budget());
 assert.equal(r.status,'reconstructed-graph-only',r.reason);
 assert.deepEqual(r.retiredNodes,['e']);assert.deepEqual(r.removed,['be']);assert.equal(r.graph.valid,true);
 assert.ok(!r.nodes.some(n=>n.id==='e'));assert.equal(JSON.stringify(f.nodes),before);
});
test('Source junction eligibility holds protected, custom and externally referenced identities',()=>{
 const p={city:{nodes:[{id:'N-0001',x:0,y:0},{id:'N-0002',x:1,y:0},{id:'N-0003',x:2,y:0,name:'custom'},{id:'N-0004',x:3,y:0}],roads:[{id:'RD-0001',a:'N-0001',b:'N-0002'}],blocks:[{id:'BLK-0001',vertices:['N-0001','N-0002','N-0003']}],properties:[{id:'PROP-00001',customRef:'N-0004'}]}};
 const ids=new Set(['N-0001','N-0002','N-0003','N-0004']);
 const allowed=regionalRetirableJunctions(p,ids,new Set(['N-0002']),budget());
 assert.deepEqual([...allowed],['N-0001']);
 p.extensions={'N-0001':'opaque-key'};
 assert.equal(regionalRetirableJunctions(p,new Set(['N-0001']),new Set(),budget()).size,0);
});

import {planDependentRetirement,prepareDependentRetirement,regionalDemolitionBlocks} from '../scripts/development/research/ares-p7-dependent-retirement.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {classifyRoad} from '../src/core/road-graph.js';
test('RR-2 clears optional generated neighbors only along verified removed block edges',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-organic-01');
 const before=JSON.stringify(project);
 const limits={work:64000000,stateExpansions:262144};
 const fresh=()=>createLareBudget(limits,{ceiling:limits});
 let found;
 for(const road of project.city.roads){
  if(classifyRoad(road).protected)continue;
  const physical={roads:project.city.roads.filter(r=>r.id!==road.id)};
  const region=regionalDemolitionBlocks(project.city,physical,[road.id],fresh());
  if(!region.size||!project.city.properties.some(p=>region.has(p.blockId)&&p.frontageRoadId!==road.id))continue;
  const plan=planDependentRetirement(project,physical,[road.id],fresh(),{approved:true,regionalClearance:true});
  const optional=plan.groups.find(g=>g.regionalBlockId);
  if(plan.status==='retirement-planned'&&optional){found={road,physical,region,plan,optional};break;}
 }
 assert.ok(found,'positive generated regional clearance control required');
 const {road,physical,region,plan,optional}=found;
 assert.equal(planDependentRetirement(project,physical,[road.id],fresh(),{regionalClearance:true}).status,'permission-refused');
 assert.equal(regionalDemolitionBlocks(project.city,{roads:project.city.roads},[road.id],fresh()).size,0);
 assert.ok(plan.groups.filter(g=>g.regionalBlockId).every(g=>region.has(g.regionalBlockId)));
 const reduced=prepareDependentRetirement(project,physical,[road.id],fresh(),{approved:true,regionalClearance:true});
 assert.equal(reduced.plan.status,'retirement-verified-on-source');
 for(const g of plan.groups)for(const r of g.refs)assert.ok(!reduced.city[r.collection].some(q=>q.id===r.id));
 const custom=JSON.parse(before);custom.city.properties.find(p=>p.id===optional.propertyId).customName='Protected neighbor';
 const held=planDependentRetirement(custom,physical,[road.id],fresh(),{approved:true,regionalClearance:true});
 assert.ok(held.held.some(g=>g.id===optional.propertyId));
 assert.ok(!held.groups.some(g=>g.propertyId===optional.propertyId));
 const referenced={...project,customReference:optional.refs.at(-1).id};
 const heldRef=planDependentRetirement(referenced,physical,[road.id],fresh(),{approved:true,regionalClearance:true});
 assert.ok(heldRef.held.some(g=>g.id===optional.propertyId));
 assert.equal(JSON.stringify(project),before);
});

import {createP7EarlyReconstructionBudget} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
test('D-03/D-04 early rebuild competes only after actual owner failure and shares a bounded fallback budget',()=>{
 const b=budget(),failure={status:'land-refused',adaptationFailures:[{id:'generated-owner',reason:'property-face-or-frontage'}]};
 assert.equal(createP7EarlyReconstructionBudget(b,null,16000000),null);
 assert.equal(createP7EarlyReconstructionBudget(b,{...failure,status:'complete-detached-land-witness'},16000000),null);
 assert.equal(createP7EarlyReconstructionBudget(b,{...failure,adaptationFailures:[]},16000000),null);
 b.spend(1000000);
 assert.equal(createP7EarlyReconstructionBudget(b,failure,8000000),null);
 assert.equal(createP7EarlyReconstructionBudget(b,failure,4000000),null);
 assert.equal(createP7EarlyReconstructionBudget(b,failure),null);
 const early=createP7EarlyReconstructionBudget(b,failure,16000000);
 assert.equal(early.snapshot().remainingWork,1500000);
 assert.equal(early.snapshot().remainingExpansions,8192);
 early.spend(1500000);
 assert.throws(()=>early.spend(),LareBudgetExceeded);
 assert.equal(b.snapshot().remainingWork,1500000);
 assert.equal(createP7EarlyReconstructionBudget(b,failure,16000000),null);
});

import {expandP7DemolitionRegion} from '../scripts/development/research/ares-p7-dependent-retirement.mjs';
test('D-05 expansion is a single adjacency hop through actual changed source junctions only',()=>{
 const nodes=Array.from({length:10},(_,i)=>({id:String(i),x:i%5,y:Math.floor(i/5)}));
 const city={nodes,blocks:[{id:'A',vertices:['0','1','6','5']},{id:'B',vertices:['1','2','7','6']},{id:'C',vertices:['2','3','8','7']},{id:'D',vertices:['3','4','9','8']}]};
 const physical={nodes:nodes.map(n=>['2','3','4'].includes(n.id)?{...n,y:n.y+.1}:n)};
 const seed=new Set(['A']),before=JSON.stringify(city);
 assert.deepEqual([...expandP7DemolitionRegion(city,physical,seed,budget())],['A','B']);
 assert.deepEqual([...expandP7DemolitionRegion(city,{nodes},seed,budget())],['A']);
 assert.deepEqual([...expandP7DemolitionRegion(city,physical,new Set(),budget())],[]);
 assert.deepEqual([...seed],['A']);assert.equal(JSON.stringify(city),before);
 const wide={nodes,blocks:[city.blocks[0],...Array.from({length:5},(_,i)=>({...city.blocks[1],id:'B'+i}))]};
 assert.deepEqual([...expandP7DemolitionRegion(wide,physical,seed,budget())],['A']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createIdentityAllocationState} from '../src/core/identity-allocation.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {prepareP7StructuralTransport} from '../scripts/development/research/ares-p7-structural-transport.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const budget=()=>createLareBudget({work:4000000,stateExpansions:16384});
function fixture(){
 const ring=[{x:0,y:0},{x:200,y:0},{x:200,y:200},{x:0,y:200}];
 const nodes=ring.map((p,i)=>({id:'n'+i,...p}));
 const roads=[{id:'r0',a:'n0',b:'n1',kind:'secondary'},{id:'r1',a:'n1',b:'n2',kind:'secondary'},{id:'r2',a:'n2',b:'n3',kind:'secondary'},{id:'r3',a:'n3',b:'n0',kind:'secondary'},{id:'retired',a:'n0',b:'n2',kind:'lane'}];
 const project={id:'fixture',schemaVersion:11,identityAllocation:createIdentityAllocationState(),city:{nodes,roads,blocks:[],properties:[],plots:[],buildings:[],survey:{boundary:ring},plaza:{vertices:[]}}};
 const operation={projectId:'fixture',revision:1,editedRefs:[{id:'r1'}],geometry:{offset:{x:20,y:0}}};
 const physical={nodes:nodes.map(n=>['n1','n2'].includes(n.id)?{...n,x:n.x+20}:{...n}),roads:roads.filter(r=>r.id!=='retired').map(r=>({...r}))};
 physical.nodes.push({id:'new-node',x:100,y:100});
 physical.roads.push({id:'new-road',a:'n0',b:'new-node',kind:'lane'});
 const witness={physicalFingerprint:sha(physical),outline:[ring[0],{x:240,y:0},{x:240,y:200},ring[3]],retiredRoads:['retired'],retiredNodes:[],reclassified:[]};
 return {project,operation,physical,witness};
}
test('Structural transport carries exact graph, boundary, allocations and retirement without accepting land',()=>{
 const f=fixture(),before=sha(f.project),r=prepareP7StructuralTransport(f.project,f.operation,f.physical,f.witness,budget());
 assert.equal(r.status,'structural-transport-prepared');assert.equal(r.authority,'none');assert.equal(r.landVerified,false);
 assert.deepEqual(r.retired,{roads:['retired'],nodes:[]});
 assert.deepEqual(r.survey.boundary,f.witness.outline);
 assert.equal(r.rekey.length,2);assert.equal(r.requests.length,2);
 assert.ok(r.nodes.some(n=>n.id.startsWith('N-IDA-')));
 const newRoad=r.roads.find(n=>n.id.startsWith('RD-IDA-'));
 assert.ok(r.nodes.some(n=>n.id===newRoad.b));
 assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.receipt));assert.equal(sha(f.project),before);
 assert.ok(!Object.isFrozen(f.project.city.roads[0]));
 assert.deepEqual(r,prepareP7StructuralTransport(f.project,f.operation,f.physical,f.witness,budget()));
});
test('Structural transport refuses changed witness, retirement, selected movement and shrinking boundary',()=>{
 for(const [mutate,expected] of [
  [f=>{f.physical.roads.pop();},/Structural physical witness mismatch/],
  [f=>{f.witness.retiredRoads=[];},/Structural retirement membership mismatch/],
  [f=>{f.physical.nodes[1].x++;f.witness.physicalFingerprint=sha(f.physical);},/Structural survivor junction changed/],
  [f=>{f.witness.outline=f.witness.outline.map(p=>({...p,x:p.x/2}));},/Structural boundary loses existing land/],
  [f=>{f.project.city.roads.at(-1).plaza=true;},/Protected structural road retirement/],
  [f=>{f.operation.editedRefs.push({id:'retired'});},/Protected structural road retirement/]
 ]){
  const f=fixture(),b=budget();mutate(f);
  const before=sha(f.project);
  assert.throws(()=>prepareP7StructuralTransport(f.project,f.operation,f.physical,f.witness,b),expected);
  assert.equal(sha(f.project),before);
 }
 const f=fixture(),b=createLareBudget({work:1,stateExpansions:1});
 assert.throws(()=>prepareP7StructuralTransport(f.project,f.operation,f.physical,f.witness,b),{code:'lare-work-limit'});
});
test('Fresh physical demolition replay connects structural transport to existing land pipeline',{timeout:240000},async()=>{
 const r=await measureNewLands('p7:fresh:p6-linear-01',{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true});
 assert.equal(r.authority,'none');assert.equal(r.delta,null);
 const trials=r.trials.filter(t=>t.structuralTransport);
 assert.ok(trials.length>0,'Expected an exact fresh physical structural transport');
 for(const t of trials){
  const s=t.structuralTransport;assert.equal(t.projection,'physical-perimeter');assert.equal(t.virtualEdges,0);
  assert.equal(s.sourceFingerprint,t.physicalFingerprint);assert.equal(s.landVerified,false);
  assert.deepEqual([...s.retired.roads].sort(),[...t.roadDemolition.retired].sort());
  assert.deepEqual(s.survey.boundary,t.outline);assert.ok(Object.isFrozen(s));
 }
});

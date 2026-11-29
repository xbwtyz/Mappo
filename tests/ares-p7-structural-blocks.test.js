import test from 'node:test';
import assert from 'node:assert/strict';
import {createIdentityAllocationState} from '../src/core/identity-allocation.js';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {stampRoadGenerated} from '../src/core/road-provenance.js';
import {reconstructP7Blocks,reassignP7Land,resolveGeneratedBlockMetadata} from '../scripts/development/research/ares-p7-structural-blocks.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
import {materializeFreshBoundaryCase,isFreshGeneratedClassification} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
const budget=()=>createLareBudget({work:4000000,stateExpansions:16384});
function fixture(){
 const nodes=['a','b','c','d'].map(id=>({id})),roads=[['a','b'],['b','c'],['c','d'],['d','a']].map(([a,b],i)=>({id:'r'+i,a,b}));
 const blocks=[{id:'left',vertices:['a','b','c'],area:50,ring:0,sector:0,usage:'unassigned'},{id:'right',vertices:['a','c','d'],area:50,ring:1,sector:1,usage:'unassigned'}];
 const state=createIdentityAllocationState(),city={nodes,roads,blocks,properties:[],plots:[],buildings:[]};
 const project={id:'p',city,identityAllocation:state};
 const transport={status:'structural-transport-prepared',nodes,roads,rekey:[],identityAllocation:state,binding:{projectId:'p',revision:1,namespace:'a'.repeat(32)}};
 const extraction={valid:true,faces:[{kind:'block',key:'merged',vertices:['a','b','c','d'],area:100}]};
 const ancestry={valid:true,faces:[{key:'merged',area:100,predecessors:[{id:'left'},{id:'right'}],identityCandidate:null}]};
 return {project,transport,extraction,ancestry};
}
const build=f=>reconstructP7Blocks(f.project,f.transport,f.extraction,f.ancestry,budget());
test('Merged block receives exact reserved identity and retirement census',()=>{
 const f=fixture(),r=build(f);assert.equal(r.status,'blocks-reconstructed');assert.equal(r.blocks.length,1);assert.match(r.blocks[0].id,/^BLK-IDA-/);
 assert.deepEqual(r.retired,['left','right']);assert.deepEqual(r.blocks[0].vertices,['a','b','c','d']);
 assert.equal(r.identityAllocation.namespaces['a'.repeat(32)].block,1);assert.equal(r.landVerified,false);assert.ok(Object.isFrozen(r));
});
test('Block reconstruction holds opaque metadata, ambiguous usage and nonphysical boundaries',()=>{
 for(const [mutate,reason] of [[f=>f.project.city.blocks[0].custom='x','opaque-structural-block'],[f=>f.project.city.blocks[0].usage='residential','ambiguous-block-metadata'],[f=>f.transport.roads.pop(),'nonphysical-block-edge']]){
  const f=fixture();mutate(f);assert.equal(build(f).reason,reason);
 }
});
test('Reassignment requires complete ownership and preserves land identities; protected records held',()=>{
 const r=build(fixture()),p={id:'p1',blockId:'left',plotIds:[],buildingIds:[]},land={properties:[p],plots:[],buildings:[]};
 const witness={status:'complete-detached-land-witness',faceOwnership:[{id:'p1',key:'merged'}]};
 assert.equal(reassignP7Land(r,land,{...witness,status:'land-refused'},budget()).reason,'incomplete-land-witness');
 assert.equal(reassignP7Land(r,land,witness,budget()).reason,'protected-property-reassignment');
 stampRoadGenerated(p,[]);
 const x=reassignP7Land(r,land,witness,budget());
 assert.equal(x.status,'land-reassigned');assert.equal(x.properties[0].id,p.id);assert.equal(x.properties[0].blockId,r.blocks[0].id);assert.equal(p.blockId,'left');
 assert.equal(reassignP7Land(r,land,{...witness,faceOwnership:[]},budget()).reason,'incomplete-property-assignment');
});
test('Fresh physical replay invokes block reconstruction and land handoff',{timeout:240000},async()=>{
 const r=await measureNewLands('p7:fresh:p6-linear-01',{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true});
 const trials=r.trials.filter(t=>t.structuralBlocks);
 assert.ok(trials.length>0);for(const t of trials){assert.ok(['blocks-reconstructed','structural-refused'].includes(t.structuralBlocks.status));assert.equal(t.structuralBlocks.authority,'none');assert.equal(t.structuralBlocks.landVerified,false);}
 assert.equal(r.delta,null);
});

test('Generated classifications use accumulated predecessor area and deterministic adjacent expansion',()=>{
 const f=fixture(),city=f.project.city;
 city.blocks[0].districtId='d1';city.blocks[0].usage='residential';
 city.blocks[1].districtId='d2';city.blocks[1].usage='commercial';
 const rows=[{key:'merge',vertices:['a','b','c','d'],predecessors:[{id:'left',overlap:20},{id:'right',overlap:80}]},{key:'new',vertices:['b','a','e'],predecessors:[]}];
 const r=resolveGeneratedBlockMetadata(rows,city,budget());
 assert.equal(r.get('merge').districtId,'d2');assert.equal(r.get('merge').usage,'commercial');assert.deepEqual(r.get('new'),r.get('merge'));
 assert.deepEqual(resolveGeneratedBlockMetadata([...rows].reverse(),city,budget()).get('merge'),r.get('merge'));
 assert.equal(resolveGeneratedBlockMetadata([...rows,{key:'isolated',vertices:['x','y','z'],predecessors:[]}],city,budget()),null);
 assert.equal(reconstructP7Blocks(f.project,f.transport,f.extraction,f.ancestry,budget(),{generatedRedistricting:true}).reason,'unverified-generated-classification');
});
test('Only exact untouched fresh tournament objects can authorize redistricting',()=>{
 const {project}=materializeFreshBoundaryCase('p7:fresh:p6-linear-01');
 assert.equal(isFreshGeneratedClassification(project,budget()),true);
 assert.equal(isFreshGeneratedClassification(structuredClone(project),budget()),false);
 project.city.blocks[0].usage='custom-test';assert.equal(isFreshGeneratedClassification(project,budget()),false);
});
test('Fresh structural rematch attempts classification under unchanged shared ceilings',{timeout:240000},async()=>{
 const r=await measureNewLands('p7:fresh:p6-linear-01',{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true,structuralVerification:true,generatedRedistricting:true});
 const trials=r.trials.filter(t=>t.structuralBlocks);
 assert.ok(trials.length);assert.ok(trials.some(t=>t.structuralBlocks.status==='blocks-reconstructed'&&t.structuralBlocks.generatedRedistricting===true));
 for(const t of trials){assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);assert.notEqual(t.structuralBlocks.reason,'ambiguous-block-metadata');}
 assert.equal(r.delta,null);assert.equal(r.authority,'none');
});

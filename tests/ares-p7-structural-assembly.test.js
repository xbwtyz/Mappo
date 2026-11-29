import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {assembleP7StructuralCity} from '../scripts/development/research/ares-p7-structural-assembly.mjs';
import {measureNewLands} from '../scripts/development/research/ares-p7-border-broadening-new-lands.mjs';
const budget=()=>createLareBudget({work:4000000,stateExpansions:16384});
function fixture(){
 const old={id:'old',area:100,districtId:'d'},next={id:'new',area:120,districtId:'d'};
 const p={id:'p',blockId:'old',districtId:'d',area:20},q={id:'q',propertyId:'p',blockId:'old'},h={id:'h',propertyId:'p',blockId:'old',districtId:'d'};
 const removed={id:'retired-p',blockId:'old',area:10};
 const project={schemaVersion:11,options:{boundary:[],seed:'unchanged'},city:{blocks:[old],nodes:[{id:'n'}],roads:[{id:'old-r'}],survey:{boundary:[]},plaza:{id:'plaza'},properties:[p,removed],plots:[q],buildings:[h],districts:[{id:'d',name:'District',blockIds:['old']}],districtState:{status:'assigned'},openSpaces:[{id:'OPEN-old',blockId:'old',kind:'yards-and-gaps',area:70}]}};
 const transport={status:'structural-transport-prepared',nodes:[{id:'n'}],roads:[{id:'new-r'}],survey:{boundary:[{x:0,y:0},{x:10,y:0},{x:0,y:10}]},retired:{nodes:[],roads:['old-r']}};
 const blocks={status:'blocks-reconstructed',blocks:[next],retired:['old'],identityAllocation:{version:1,namespaces:{}}};
 const land={status:'land-reassigned',properties:[{...p,blockId:'new'}],plots:[{...q,blockId:'new'}],buildings:[{...h,blockId:'new'}]};
 const plans=[{status:'retirement-verified-on-source',blocked:[],retired:[{collection:'properties',id:'retired-p'}]}];
 return {project,transport,blocks,land,plans};
}
const assemble=f=>assembleP7StructuralCity(f.project,f.transport,f.blocks,f.land,f.plans,budget());
test('Structural assembly composes exact retirement, district membership and derived open space',()=>{
 const f=fixture(),source=JSON.stringify(f.project),r=assemble(f);assert.equal(r.status,'structural-city-assembled');assert.equal(r.authority,'none');assert.equal(r.landVerified,false);
 assert.deepEqual(r.retired.properties,['retired-p']);assert.deepEqual(r.candidate.city.districts[0].blockIds,['new']);
 assert.deepEqual(r.candidate.city.openSpaces,[{id:'OPEN-new',blockId:'new',kind:'yards-and-gaps',area:100}]);
 assert.equal(r.candidate.city.properties[0].id,'p');assert.deepEqual(r.candidate.options.boundary,r.candidate.city.survey.boundary);assert.equal(r.candidate.options.seed,'unchanged');assert.deepEqual(f.project.options.boundary,[]);assert.equal(JSON.stringify(f.project),source);assert.ok(Object.isFrozen(r.candidate));
});
test('Structural assembly refuses missing retirement, opaque references, custom open space and district mismatch',()=>{
 for(const [mutate,reason] of [
  [f=>f.plans.length=0,'land-retirement-census-mismatch'],
  [f=>f.project.extensions={reference:'old-r'},'unresolved-retirement-reference'],
  [f=>f.project.city.openSpaces[0].customName='garden','custom-or-ambiguous-open-space'],
  [f=>f.land.properties[0].districtId='other','district-land-membership-mismatch'],
  [f=>f.plans.push(f.plans[0]),'duplicate-or-invalid-land-retirement']
 ]){const f=fixture();mutate(f);assert.equal(assemble(f).reason,reason);}
});
test('Fresh physical portfolio reaches unified assembly gate without claiming incomplete recovery',{timeout:240000},async()=>{
 const r=await measureNewLands('p7:fresh:p6-linear-01',{research:true,unification:true,terminalFrontage:true,terminalAdaptation:true,combinedFrontage:true,optimizedFrontage:true,wholeLand:true,dependentDemolition:true,adaptationDemolition:true,repairWholeRoutes:true,schema11Screen:true,physicalDemolitionBridge:true,structuralTransport:true,structuralBlocks:true,structuralAssembly:true});
 const trials=r.trials.filter(t=>t.structuralAssembly);assert.ok(trials.length>0);
 for(const t of trials){assert.equal(t.structuralAssembly.authority,'none');assert.equal(t.structuralAssembly.landVerified,false);if(t.structuralAssembly.status!=='structural-city-assembled')assert.equal(t.structuralAssembly.candidate,null);}
 assert.equal(r.delta,null);
});

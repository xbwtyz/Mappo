import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {createProject} from '../src/core/city-model.js';
import {prepareP7RegionalRegeneration,verifyP7RegionalRegeneration} from '../scripts/development/research/ares-p7-regional-regeneration.mjs';
const budget=()=>createLareBudget({work:64000000,stateExpansions:262144},{ceiling:{work:64000000,stateExpansions:262144}});
test('RR-3 is explicitly gated and cannot generate without a verified clearance region',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'}),before=JSON.stringify(p);
 const transport={status:'structural-transport-prepared'},blocks={status:'blocks-reconstructed'};
 assert.equal(prepareP7RegionalRegeneration(p,transport,blocks,p.city,[],budget()).reason,'regeneration-permission-or-input');
 assert.equal(prepareP7RegionalRegeneration(p,transport,blocks,p.city,[],budget(),{approved:true}).reason,'no-cleared-region');
 assert.equal(JSON.stringify(p),before);
});
test('RR-3 verifier refuses missing receipt and unverified clearance',()=>{
 const p=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 assert.equal(verifyP7RegionalRegeneration(p,{}, {},{},p,[],p.identityAllocation,budget()),false);
 assert.equal(verifyP7RegionalRegeneration(p,{}, {},{regeneration:{}},p,[{status:'retirement-planned'}],p.identityAllocation,budget()),false);
});

test('Detached vacant-block generator reserves fresh complete property groups and proves their actual access',()=>{
 const project=createProject({seed:'rr3-unit',size:'small',morphology:'planned'});
 const nodes=[{id:'N-0001',x:0,y:0},{id:'N-0002',x:100,y:0},{id:'N-0003',x:100,y:100},{id:'N-0004',x:0,y:100}];
 const roads=nodes.map((n,i)=>({id:'RD-000'+(i+1),a:n.id,b:nodes[(i+1)%4].id,kind:'secondary',boundary:true}));
 const block={id:'BLK-0001',vertices:nodes.map(n=>n.id),area:10000,ring:0,sector:0,usage:'residential'};
 project.city={...project.city,nodes,roads,blocks:[block],properties:[{id:'PROP-00001',blockId:block.id}],plots:[],buildings:[]};
 const before=JSON.stringify(project);
 const reduced={...project.city,properties:[]};
 const transport={status:'structural-transport-prepared',nodes,roads,binding:{projectId:project.id??'rr3-unit',revision:0,namespace:'0123456789abcdef0123456789abcdef'}};
 const blocks={status:'blocks-reconstructed',blocks:[block],assignments:[{key:'unit-face',blockId:block.id,predecessors:[block.id]}],identityAllocation:project.identityAllocation};
 // Synthetic cleared-source ledger exercises only the land generator and
 // receipt/domain proof; it is not a road-retirement or stored-city certificate.
 const plans=[{status:'retirement-verified-on-source',blocked:[],regionalClearance:true,regionalBlocks:[block.id],retired:[{collection:'properties',id:'PROP-00001'}]}];
 const land=prepareP7RegionalRegeneration(project,transport,blocks,reduced,plans,budget(),{approved:true});
 assert.equal(land.status,'land-reassigned',land.reason);
 assert.ok(land.properties.length&&land.plots.length&&land.buildings.length);
 assert.ok(land.properties.every(p=>p.id!=='PROP-00001'&&p.blockId===block.id));
 const candidate={...project,identityAllocation:land.regeneration.identityAllocation,city:{...project.city,properties:land.properties,plots:land.plots,buildings:land.buildings}};
 assert.equal(verifyP7RegionalRegeneration(project,transport,blocks,land,candidate,plans,project.identityAllocation,budget()),true);
 const forged={...land,regeneration:{...land.regeneration,blocks:['BLK-OTHER']}};
 assert.equal(verifyP7RegionalRegeneration(project,transport,blocks,forged,candidate,plans,project.identityAllocation,budget()),false);
 assert.equal(JSON.stringify(project),before);
});

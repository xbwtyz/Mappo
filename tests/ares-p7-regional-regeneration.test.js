import test from 'node:test';
import assert from 'node:assert/strict';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
import {createProject} from '../src/core/city-model.js';
import {stampRoadGenerated} from '../src/core/road-provenance.js';
import {classifyLareProperty,classifyLareBuilding} from '../src/core/reconciliation-policy.js';
import {prepareP7RegionalRegeneration,verifyP7RegionalRegeneration,findP7StrandedProperties,fitsP7Replacement,repairP7SurvivorAccess,createP7StreetClearance,createP7AccessReservation} from '../scripts/development/research/ares-p7-regional-regeneration.mjs';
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
 // A generated house with an invalid stored path must be repairable without
 // moving its walls. The same record without its provenance is not editable.
 const city=JSON.parse(JSON.stringify(candidate.city));
 const h=city.buildings.find(h=>{const p=city.properties.find(p=>p.id===h.propertyId);return classifyLareBuilding(h,classifyLareProperty(p,city.plots.filter(q=>q.propertyId===p.id))).mode==='rigid';});
 assert.ok(h,'generated fixture must include an ordinary eligible building');
 h.accessPath=[h.entrance,{x:-1000,y:-1000}];stampRoadGenerated(h);
 const repaired=repairP7SurvivorAccess(city,budget());
 const after=repaired.buildings.find(q=>q.id===h.id);
 assert.equal(repaired.failed.length,0);assert.ok(repaired.repaired>0);
 assert.deepEqual(after.geometry,h.geometry);assert.equal(after.frontageRoadId,h.frontageRoadId);
 assert.notDeepEqual(after.accessPath,h.accessPath);
 const untrusted={...h};delete untrusted.roadProvenance;
 const protectedCity={...city,buildings:city.buildings.map(q=>q.id===h.id?untrusted:q)};
 const held=repairP7SurvivorAccess(protectedCity,budget());
 assert.ok(held.failed.includes(h.propertyId));assert.deepEqual(held.buildings.find(q=>q.id===h.id),untrusted);
 assert.equal(JSON.stringify(project),before);
});

test('RR-3B identifies no-fit owners without granting ambiguous demolition',()=>{
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const faces=[{key:'left',predecessors:['old'],polygon:rect(0,0,50,100)},{key:'right',predecessors:['old'],polygon:rect(50,0,50,100)}];
 const rows=[{id:'fits',blockId:'old',boundary:rect(5,5,10,10)},{id:'stranded',blockId:'old',boundary:rect(40,10,20,20)},{id:'outside',blockId:'old',boundary:rect(101,10,10,10)}];
 assert.deepEqual(findP7StrandedProperties(rows,faces,budget()),{ownership:[{id:'fits',key:'left'}],stranded:['stranded','outside'],ambiguous:[]});
 assert.deepEqual(findP7StrandedProperties([rows[0]],[...faces,{...faces[0],key:'duplicate'}],budget()).ambiguous,['fits']);
});
test('RR-3B mixed block admits only disjoint replacement parcels',()=>{
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const occupied=[{blockId:'b',boundary:rect(0,0,20,20)}];
 assert.equal(fitsP7Replacement({blockId:'b',boundary:rect(10,10,20,20)},occupied,budget()),false);
 assert.equal(fitsP7Replacement({blockId:'b',boundary:rect(20,0,20,20)},occupied,budget()),true);
 assert.equal(fitsP7Replacement({blockId:'b',boundary:rect(25,25,20,20)},occupied,budget()),true);
});

test('RR-3D storage-equivalent setbacks reject boundary and dead-end encroachment before regeneration',()=>{
 const nodes=[{id:'a',x:0,y:0},{id:'b',x:100,y:0},{id:'c',x:100,y:100},{id:'d',x:0,y:100},{id:'tip',x:50,y:50}];
 const roads=[...nodes.slice(0,4).map((n,i)=>({id:'r'+i,a:n.id,b:nodes[(i+1)%4].id,kind:'secondary'})),{id:'dead',a:'a',b:'tip',kind:'secondary'}];
 const street=createP7StreetClearance({nodes,roads,blocks:[{id:'b',vertices:['a','b','c','d']}]},budget());
 const rect=(x,y,w,h)=>({blockId:'b',boundary:[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}]});
 assert.equal(street.check(rect(70,30,10,10)),true);
 assert.equal(street.check(rect(0,50,3,10)),false);
 assert.equal(street.check(rect(45,45,10,10)),false);
 assert.ok(street.terminalIds.has('dead'));
});
test('RR-3D protects repaired survivor access from replacement parcel interiors',()=>{
 const reserve=createP7AccessReservation([{accessPath:[{x:0,y:0},{x:50,y:0}]}],budget());
 const rect=(x,y,w,h)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 assert.equal(reserve(rect(20,-5,10,10)),false);
 assert.equal(reserve(rect(20,0,10,10)),true);
 assert.equal(reserve(rect(20,10,10,10)),true);
});

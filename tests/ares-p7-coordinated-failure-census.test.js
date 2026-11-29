import test from 'node:test';
import assert from 'node:assert/strict';
import {collectUnselectedFrontageFailures} from '../scripts/development/research/ares-p7-border-broadening-unification.mjs';
import {createLareBudget} from '../src/core/reconciliation-budget.js';
const limits={work:1000000,stateExpansions:100};
const budget=()=>createLareBudget(limits,{ceiling:limits});
const point=(x,y)=>({x,y});
const square=(x,y,w)=>[point(x,y),point(x+w,y),point(x+w,y+w),point(x,y+w)];
function fixture(){
 const nodes=[{id:'a',...point(0,0)},{id:'b',...point(100,0)},{id:'c',...point(100,100)},{id:'d',...point(0,100)},{id:'e',...point(200,0)},{id:'f',...point(200,100)}];
 const roads=[['ab','a','b'],['bc','b','c'],['cd','c','d'],['da','d','a'],['be','b','e'],['ef','e','f'],['fc','f','c']].map(([id,a,b])=>({id,a,b,kind:'local'}));
 const physical={nodes,roads},arr={...physical,virtualIds:[],ring:[point(0,0),point(200,0),point(200,100),point(0,100)]};
 const extraction={valid:true,faces:[{kind:'block',key:'block',vertices:['a','b','c','d'],roadIds:['ab','bc','cd','da'],polygon:square(0,0,100),area:10000},{kind:'plaza',key:'plaza',vertices:['b','e','f','c'],roadIds:['be','ef','fc','bc'],polygon:square(100,0,100),area:10000}]};
 const ancestry={valid:true,faces:[{key:'block',predecessors:[{id:'old'}]}]},g={valid:true,components:[{}],terminalRoadIds:[]},virtual=new Set();
 const property=(id,boundary,frontageRoadId='ab')=>({id,boundary,area:100,blockId:'old',frontageRoadId});
 const city={properties:[property('outside',square(110,20,10)),property('selected',square(110,20,10)),property('excluded',square(110,20,10)),property('missing',square(110,20,10),'missing'),property('clear',square(35,35,10)),property('road',square(0,0,10))]};
 return {city,physical,arr,extraction,ancestry,virtual,g};
}
test('coordinated census observes only actual unchanged geometry with physical frontage',()=>{
 const {city,physical,arr,extraction,ancestry,virtual,g}=fixture();
 const result=collectUnselectedFrontageFailures(city,physical,arr,extraction,ancestry,virtual,g,budget(),{selectedIds:new Set(['selected']),excludedIds:new Set(['excluded'])});
 assert.deepEqual(result,[{id:'outside',reason:'property-face-or-frontage'},{id:'road',reason:'property-road-clearance'}]);
});
test('coordinated census cannot report from unqualified lineage or graph',()=>{
 const {city,physical,arr,extraction,ancestry,virtual,g}=fixture(),opts={selectedIds:new Set(),excludedIds:new Set()};
 assert.deepEqual(collectUnselectedFrontageFailures(city,physical,arr,extraction,{...ancestry,valid:false},virtual,g,budget(),opts),[]);
 assert.deepEqual(collectUnselectedFrontageFailures(city,physical,arr,extraction,ancestry,virtual,{...g,valid:false},budget(),opts),[]);
});

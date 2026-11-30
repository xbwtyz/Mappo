import test from 'node:test';
import assert from 'node:assert/strict';
import {riFreeze} from '../src/core/road-impact-model.js';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {materializeFreshBoundaryCase,freshStageBudget,freshInputStats,isFreshGeneratedClassification} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createP7SourceReferenceMemo,visitP7SourceReferences,P7_REFERENCE_LIMITS} from '../scripts/development/research/ares-p7-source-references.mjs';
const limits={work:64000000,stateExpansions:262144};
const budget=(work=64000000)=>createLareBudget({work,stateExpansions:262144},{ceiling:limits});
test('A session reuses only its immutable generated source; new sessions and recipes remain distinct',()=>{
 const id='p7:fresh:p6-linear-01',plain=materializeFreshBoundaryCase(id),root=freshStageBudget(limits);
 const first=materializeFreshBoundaryCase(id,root),second=materializeFreshBoundaryCase(id,root);
 assert.equal(first,second);assert.equal(first.source,plain.source);assert.deepEqual(first.project,plain.project);assert.deepEqual(first.context,plain.context);
 assert.ok(Object.isFrozen(first.project)&&Object.isFrozen(first.project.city)&&Object.isFrozen(first.project.city.roads[0]));
 assert.throws(()=>{first.project.city.nodes[0].x++;},TypeError);
 assert.equal(isFreshGeneratedClassification(first.project,budget()),true);
 assert.equal(freshInputStats(root).materializations,1);assert.equal(freshInputStats(root).hits,1);
 const other=materializeFreshBoundaryCase(id,freshStageBudget(limits));assert.notEqual(other.project,first.project);assert.equal(other.source,first.source);
 const different=materializeFreshBoundaryCase('p7:fresh:p6-linear-02',root);assert.notEqual(different.source,first.source);
 assert.equal(materializeFreshBoundaryCase(id,root),first);
 assert.throws(()=>materializeFreshBoundaryCase('p7:fresh:unknown',root),/Unknown Grand Tournament/);
});
const fixture=()=>({nodes:[{id:'N1',x:0,y:0},{id:'N2',x:10,y:0}],roads:[{id:'R1',a:'N1',b:'N2',kind:'lane'}],blocks:[{id:'B1',vertices:['N1','N2']}],properties:[{id:'P1',frontageRoadId:'R1',unknown:{nested:['N1','R1']}}],extension:{reference:'R1',node:'N2'},labels:['R1','N1']});
function collect(city,ids,memo,b){
 const out=[];
 function scan(value,collection,owner,path){
  b.spend();
  if(typeof value==='string'&&ids.has(value))out.push({value,collection,owner,path});
  else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
 }
 visitP7SourceReferences(city,ids,b,memo,scan);return out;
}
test('Indexed references preserve complete original traversal order, unknown fields and ownership paths',()=>{
 const source=riFreeze(fixture()),memo=createP7SourceReferenceMemo();
 for(const ids of [new Set(['R1','N2']),new Set(['N2','R1']),new Set(['N1']),new Set(['absent']),new Set()]){
  assert.deepEqual(collect(source,ids,memo,budget()),collect(source,ids,null,budget()));
 }
 assert.equal(memo.snapshot().builds,1);assert.ok(memo.snapshot().hits>=3);
 const refs=collect(source,new Set(['R1']),memo,budget());
 assert.ok(refs.some(r=>r.collection==='properties'&&r.path==='unknown.nested.1'));
 assert.ok(refs.some(r=>r.collection==='extension'&&r.path==='reference'));
 assert.ok(refs.some(r=>r.collection==='labels'&&r.owner==='0'&&r.path===''));
 assert.ok(memo.snapshot().work>0);
});
test('Mutable descendants and different source identities fall back without stale or partial references',()=>{
 const ids=new Set(['R1']),source=fixture(),memo=createP7SourceReferenceMemo();
 assert.deepEqual(collect(source,ids,memo,budget()),collect(source,ids,null,budget()));
 source.extension.reference='R2';assert.deepEqual(collect(source,ids,memo,budget()),collect(source,ids,null,budget()));
 const shallow=Object.freeze(fixture());assert.equal(createP7SourceReferenceMemo().query(shallow,ids,budget()),null);
 const bound=createP7SourceReferenceMemo(),frozen=riFreeze(fixture());collect(frozen,ids,bound,budget());
 const changed=riFreeze({...fixture(),extension:{reference:'R2'}});assert.deepEqual(collect(changed,ids,bound,budget()),collect(changed,ids,null,budget()));
 assert.ok(bound.snapshot().fallbacks>0);
});
test('Oversized inventories fall back and interrupted indexing never populates a partial cache',()=>{
 const ids=new Set(['R1']),memo=createP7SourceReferenceMemo(),source=riFreeze(fixture());
 assert.throws(()=>memo.query(source,ids,budget(2)),LareBudgetExceeded);
 assert.equal(memo.snapshot().records,0);
 assert.deepEqual(collect(source,ids,memo,budget()),collect(source,ids,null,budget()));
 const huge=riFreeze({metadata:'x'.repeat(P7_REFERENCE_LIMITS.chars+1)}),large=createP7SourceReferenceMemo();
 assert.equal(large.query(huge,new Set(['x']),budget()),null);assert.equal(large.snapshot().records,0);
 assert.equal(large.snapshot().fallbacks,1);
 const many=riFreeze({rows:Array(P7_REFERENCE_LIMITS.records+1).fill('R1')}),limited=createP7SourceReferenceMemo();
 assert.equal(limited.query(many,ids,budget()),null);assert.equal(limited.snapshot().records,0);
 assert.equal(limited.snapshot().completedBuilds,0);
});

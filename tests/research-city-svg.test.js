import test from 'node:test';
import assert from 'node:assert/strict';
import {renderResearchCitySvg} from '../scripts/development/research/visualization/city-svg.mjs';
import {buildRoadGraph} from '../src/core/road-graph.js';
import {materializeP7TournamentCase} from '../scripts/development/research/ares-p7-tournament-lock.mjs';
const city={nodes:[{id:'a',x:0,y:0},{id:'b',x:20,y:20},{id:'c',x:0,y:20},{id:'d',x:20,y:0}],roads:[{id:'r1',a:'a',b:'b',kind:'secondary'},{id:'r2',a:'c',b:'d',kind:'lane'}],survey:{boundary:[{x:-5,y:-5},{x:25,y:-5},{x:25,y:25},{x:-5,y:25}]}};
test('RC01 deterministic actual geometry, aspect-preserving viewport and no mutation',()=>{
 const original=JSON.stringify(city),r=renderResearchCitySvg(city),q=renderResearchCitySvg({...city,nodes:[...city.nodes].reverse(),roads:[...city.roads].reverse()});
 assert.equal(r.svg,q.svg);assert.equal(JSON.stringify(city),original);assert.equal(r.summary.nodes,4);assert.equal(r.summary.roads,2);
 assert.ok(r.viewport.scale>0);assert.match(r.svg,/data-layer="boundary"/);
 const line=r.svg.match(/data-road-id="r1" x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/);
 assert.ok(line);assert.ok(Math.abs(Number(line[3])-Number(line[1])-20*r.viewport.scale)<0.0002);assert.ok(Math.abs(Number(line[4])-Number(line[2])-20*r.viewport.scale)<0.0002);
});
test('RC02 highlights actual validator road IDs and reports unlocated diagnostics',()=>{
 const graph=buildRoadGraph(city),r=renderResearchCitySvg(city,{issues:graph.issues,title:'<test> & "safe"'});
 assert.ok(graph.issues.some(i=>i.code==='unnormalized-crossing'));assert.deepEqual(r.summary.highlightedRoadIds,['r1','r2']);
 assert.equal(r.summary.issues,graph.issues.length);assert.match(r.svg,/data-layer="road-issue" data-road-id="r1"/);
 assert.ok(r.summary.unlocatedIssueCount>=0);assert.match(r.svg,/&lt;test&gt; &amp; &quot;safe&quot;/);assert.doesNotMatch(r.svg,/<test>/);
 const u=renderResearchCitySvg(city,{issues:[{code:'missing',roadIds:['absent'],nodeIds:[]},{code:'junction',roadIds:[],nodeIds:['a']}]});
 assert.equal(u.summary.unlocatedIssueCount,1);assert.deepEqual(u.summary.highlightedNodeIds,['a']);assert.match(u.svg,/data-layer="junction-issue"/);
});
test('RC01 rejects malformed input and viewport',()=>{
 assert.throws(()=>renderResearchCitySvg({...city,nodes:[...city.nodes,city.nodes[0]]}),/duplicate/);
 assert.throws(()=>renderResearchCitySvg({...city,roads:[{...city.roads[0],a:'missing'}]}),/endpoints/);
 assert.throws(()=>renderResearchCitySvg(city,{width:20}),/viewport/);
 assert.throws(()=>renderResearchCitySvg(city,{issues:[{code:'bad'}]}),/Malformed/);
});
test('RC02 renders a real frozen Roadkill requested movement and actual graph issues',()=>{
 const {project,context}=materializeP7TournamentCase('p7:strict:p6-radial-01');
 const selected=new Set(context.operation.editedRefs.map(x=>x.id)),moved=new Set();
 for(const r of project.city.roads)if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}
 const offset=context.operation.geometry.offset;
 const translated={...project.city,nodes:project.city.nodes.map(n=>moved.has(n.id)?{...n,x:n.x+offset.x,y:n.y+offset.y}:{...n})};
 const graph=buildRoadGraph(translated),r=renderResearchCitySvg(translated,{issues:graph.issues});
 assert.equal(graph.valid,false);assert.ok(graph.issues.some(i=>i.code==='unnormalized-crossing'));
 const expected=[...new Set(graph.issues.flatMap(i=>i.roadIds))].sort();
 assert.deepEqual(r.summary.highlightedRoadIds,expected);assert.equal(r.summary.issues,graph.issues.length);assert.equal(r.summary.roads,project.city.roads.length);
 assert.ok(r.svg.includes('data-layer="road-issue"'));assert.ok(r.svg.includes('data-layer="boundary"'));
});

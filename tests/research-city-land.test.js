import test from 'node:test';
import assert from 'node:assert/strict';
import {renderResearchCitySvg,researchLandGeometry} from '../scripts/development/research/visualization/city-svg.mjs';
import {replayRoadkillComparison} from '../scripts/development/research/visualization/roadkill-replay.mjs';
const ring=(x,y,s)=>[{x,y},{x:x+s,y},{x:x+s,y:y+s},{x,y:y+s}];
const graph={nodes:[{id:'a',x:0,y:0},{id:'b',x:20,y:20}],roads:[{id:'r',a:'a',b:'b',kind:'secondary'}]};
const land={properties:[{id:'p',boundary:ring(1,1,15)}],plots:[{id:'q',boundary:ring(2,2,12)}],buildings:[{id:'b1',footprint:ring(3,3,10),holes:[ring(5,5,3)]},{id:'b2',geometry:{regions:[{kind:'solid',ring:ring(17,17,5)},{kind:'void',ring:ring(18,18,3)},{kind:'solid',ring:ring(19,19,1)}]}}]};
test('RC05 exact land rings, even-odd holes and nested islands, no mutation',()=>{
 const before=JSON.stringify(land),layers=researchLandGeometry(land);
 assert.equal(layers.buildings[0].rings.length,2);assert.equal(layers.buildings[1].rings.length,3);
 const r=renderResearchCitySvg(graph,{land,landStatus:'original'});
 assert.deepEqual(r.summary.land,{status:'original',properties:1,plots:1,buildings:2});
 assert.equal(r.viewport.maxX,22);
 assert.match(r.svg,/data-layer="buildings" data-land-status="original"/);
 const path=r.svg.match(/data-land-id="b2" d="([^"]+)"/);assert.ok(path);assert.equal((path[1].match(/M/g)||[]).length,3);
 assert.match(r.svg,/fill-rule="evenodd"/);assert.equal(JSON.stringify(land),before);
});
test('RC05 explicit ghost context and land validation',()=>{
 const r=renderResearchCitySvg(graph,{land,landStatus:'original-context-only'});
 assert.match(r.svg,/ORIGINAL CONTEXT ONLY/);assert.match(r.svg,/data-land-status="original-context-only" opacity="0.48"/);
 assert.throws(()=>renderResearchCitySvg(graph,{land}),/land status/);
 assert.throws(()=>renderResearchCitySvg(graph,{land,landStatus:'reconciled'}),/land status/);
 assert.throws(()=>researchLandGeometry({...land,plots:[{id:'q',boundary:[]}]}),/land ring/);
 assert.throws(()=>renderResearchCitySvg(graph,{land,landStatus:'original',bounds:{minX:0,minY:0,maxX:20,maxY:20}}),/exclude/);
});
test('RC05 frozen Roadkill source land is identical across panels but never claimed reconciled',()=>{
 const r=replayRoadkillComparison('p7:strict:p6-radial-01');
 const base=r.panels[0];assert.equal(base.summary.land.status,'original');
 assert.ok(base.summary.land.properties>0&&base.summary.land.plots>0&&base.summary.land.buildings>0);
 for(const p of r.panels.slice(1)){
  assert.deepEqual(p.viewport,base.viewport);
  assert.deepEqual(p.summary.land,{...base.summary.land,status:'original-context-only'});
  assert.match(p.svg,/ORIGINAL CONTEXT ONLY/);
 }
 const plain=replayRoadkillComparison(r.id,{includeLand:false});
 for(let i=0;i<plain.panels.length;i++){assert.equal(plain.panels[i].summary.land,null);assert.deepEqual(plain.panels[i].stats,r.panels[i].stats);}
});

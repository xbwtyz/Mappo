import test from 'node:test';
import assert from 'node:assert/strict';
import {replayRoadkillComparison} from '../scripts/development/research/visualization/roadkill-replay.mjs';
import {renderResearchCitySvg} from '../scripts/development/research/visualization/city-svg.mjs';
test('RC03 exact archived radial comparison reproduces counts and uses identical viewport',()=>{
 const r=replayRoadkillComparison('p7:strict:p6-radial-01');
 assert.equal(r.authority,'none');assert.equal(r.evidence.runId,46209538230);
 assert.deepEqual(r.panels.map(p=>p.key),['original','requested','attempt']);
 assert.equal(r.panels[0].stats.valid,true);assert.equal(r.panels[1].stats.conflicts,43);
 assert.equal(r.panels[2].stats.conflicts,Math.min(...[r.panels[1].stats.conflicts,r.panels[2].stats.conflicts]));
 assert.equal(r.attemptStatus,'refused');assert.equal(r.panels[2].stats.valid,false);
 assert.ok(r.removedRoadIds.length>=2&&r.removedRoadIds.length<=3);
 for(const p of r.panels){assert.deepEqual(p.viewport,r.panels[0].viewport);assert.deepEqual(p.summary.selectedRoadIds,r.selectedRoadIds);assert.ok(p.summary.protectedRoadIds.length>0);}
 assert.equal(r.panels[2].summary.roads,r.panels[0].summary.roads-r.removedRoadIds.length);
 assert.deepEqual(r.panels[2].summary.removedRoadIds,r.removedRoadIds);
 for(const id of r.removedRoadIds){assert.ok(r.panels[2].svg.includes('data-layer="removed-road" data-road-id="'+id+'"'));assert.ok(!r.panels[2].svg.includes('data-layer="road" data-road-id="'+id+'"'));}
 assert.match(r.panels[2].svg,/stroke-dasharray="7 5"/);
 assert.deepEqual(replayRoadkillComparison(r.id),r);
});
test('RC03 no candidate case remains explicit rather than fabricated recovery',()=>{
 const r=replayRoadkillComparison('p7:strict:p6-organic-08');
 assert.equal(r.evidence.baselineArchived,false);assert.equal(r.attemptStatus,'no-recorded-attempt');assert.equal(r.panels.length,2);assert.deepEqual(r.removedRoadIds,[]);
});
test('RC03 refuses unknown or out-of-corpus case',()=>{
 assert.throws(()=>replayRoadkillComparison('arbitrary'),/Frozen/);
 assert.throws(()=>replayRoadkillComparison('p7:strict:p6-radial-99'),/outside/);
});
test('RC04 overlay and bounds reject misleading references',()=>{
 const city={nodes:[{id:'a',x:0,y:0},{id:'b',x:20,y:20}],roads:[{id:'r',a:'a',b:'b',kind:'secondary'}]};
 assert.throws(()=>renderResearchCitySvg(city,{bounds:{minX:1,minY:0,maxX:20,maxY:20}}),/exclude/);
 assert.throws(()=>renderResearchCitySvg(city,{selectedRoadIds:['missing']}),/overlay/);
 assert.throws(()=>renderResearchCitySvg(city,{removedRoads:city.roads}),/removed/);
});

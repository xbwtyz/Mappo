import test from 'node:test';
import assert from 'node:assert/strict';
import {fullRoadkillAtlasIds} from '../scripts/development/research/visualization/export-roadkill-atlas.mjs';
import {replayRoadkillComparison,readRoadkillAtlasEvidence} from '../scripts/development/research/visualization/roadkill-replay.mjs';
test('Scorched Streets atlas replays exact archived attempts across all 28 cases',()=>{
 const ids=fullRoadkillAtlasIds('clearance');assert.deepEqual([...ids].sort(),fullRoadkillAtlasIds().sort());let requested=0,attempt=0,panels=0;
 for(const id of ids){
  const r=replayRoadkillComparison(id,{campaign:'clearance'});
  assert.equal(r.evidence.runId,46214093291);assert.equal(r.authority,'none');panels+=r.panels.length;
  if(r.panels.length===3){requested+=r.panels[1].stats.conflicts;attempt+=r.panels[2].stats.conflicts;assert.ok(r.attemptStrategy);}
  else assert.equal(id,'p7:strict:p6-organic-08');
 }
 assert.equal(panels,83);assert.equal(requested,671);assert.equal(attempt,135);
 assert.throws(()=>readRoadkillAtlasEvidence('radial','unapproved'),/Unknown/);
});

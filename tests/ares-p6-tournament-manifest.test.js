import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {P6_TOURNAMENT as m} from '../scripts/development/research/ares-p6-tournament-register.mjs';
test('P6 fresh holdout manifest has 100 unique immutable slots paired across policy arms',()=>{
 const old=JSON.parse(readFileSync(new URL('./fixtures/ares-p5-tournament-v1.json',import.meta.url),'utf8'));
 assert.equal(m.rows.length,100);assert.equal(new Set(m.rows.map(r=>r.id)).size,100);assert.equal(new Set(m.rows.map(r=>r.options.seed)).size,100);
 assert.deepEqual(m.arms,['strict','explicit-alternative-frontage']);
 for(const kind of m.morphologies)assert.equal(m.rows.filter(r=>r.options.morphology===kind).length,25);
 const oldSeeds=new Set(old.rows.map(r=>r.options.seed));
 for(let i=0;i<100;i++){
  const row=m.rows[i],prior=old.rows[i];
  assert.ok(!oldSeeds.has(row.options.seed));assert.deepEqual(row.offset,prior.offset);assert.equal(row.preferredGroup,prior.preferredGroup);
  assert.deepEqual({...row.options,seed:prior.options.seed},prior.options);
  assert.ok(Math.abs(row.offset.x)<=100&&Math.abs(row.offset.y)<=100&&(row.offset.x!==0||row.offset.y!==0));
  assert.ok(Object.isFrozen(row.options));
 }
});

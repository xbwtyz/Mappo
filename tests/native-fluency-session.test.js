import test from 'node:test';
import assert from 'node:assert/strict';
import {nwPackFluentHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage} from '../src/native/engine/world-history-bytes.js';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {fluencyPair,fluencySession} from '../scripts/development/royal-fluency.mjs';

test('Fluency forty-edit 2K session completes and exactly replays retained history under original caps',async()=>{
 const r=await fluencySession();assert.equal(r.status,'passed');assert.equal(r.rows.length,40);assert.equal(r.blocked.length,0);assert.equal(r.retained,32);assert(r.retained<=32);assert.equal(r.replays.length,2*r.retained);for(const x of r.rows){assert.equal(x.work.apply.limit,4000000);assert(x.work.apply.spent<=4000000);assert.equal(x.history.byteLimit,16777216);assert(x.history.bytes<=16777216);}for(const x of r.replays){assert.equal(x.work.limit,4000000);assert.equal(x.work.success,true);}
});

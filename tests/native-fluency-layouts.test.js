import test from 'node:test';
import assert from 'node:assert/strict';
import {nwPackFluentHistoryBytes,nwUnpackHistoryBytes,nwHistoryStorage} from '../src/native/engine/world-history-bytes.js';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {fluencyPair,fluencySession} from '../scripts/development/royal-fluency.mjs';

test('Fluency preserves all twenty-four compact stretched sparse and complex 2K lifecycle witnesses',async()=>{
 const {measureCoronationLayout,CORONATION_LAYOUTS}=await import('../scripts/development/royal-coronation.mjs'),{nwCreateEditorHost}=await import('../src/native/engine/preview-host.js');
 for(const layout of CORONATION_LAYOUTS){const r=await measureCoronationLayout(layout,{runtime:{create:nwCreateEditorHost}});assert.equal(r.status,'passed',layout);assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed');assert.equal(x.work.apply.limit,4000000);assert(x.work.apply.spent<=4000000);}}
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
test('Maintained F satisfies the existing geometry,relationship,structure,access and archive laws',()=>{
 const files=['geometry','relationships','structure','access','archive'].map(name=>'tests/native-world-'+name+'.test.js');
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const r=spawnSync(process.execPath,['--import','./scripts/development/native-current-tests.mjs','--test','--test-concurrency=2',...files],{cwd:new URL('../',import.meta.url),env,encoding:'utf8',maxBuffer:8*1024*1024,timeout:600000});
 assert.equal(r.error,undefined);assert.equal(r.signal,null);assert.equal(r.status,0,r.stdout+'\n'+r.stderr);
 // The original 59 laws plus the RS-06 unique-membership and archive-size controls.
 assert.match(r.stdout,/^(?:#|ℹ) tests 61\r?$/m);
 assert.match(r.stdout,/^(?:#|ℹ) pass 61\r?$/m);
 assert.match(r.stdout,/^(?:#|ℹ) fail 0\r?$/m);
 assert.match(r.stdout,/^(?:#|ℹ) skipped 0\r?$/m);
});

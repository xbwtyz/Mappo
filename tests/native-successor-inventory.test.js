import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {SUCCESSOR_NATIVE,SUCCESSOR_SHARED,classifySuccessorInventory,inspectSuccessorInventory,LEGACY_ANCHOR} from '../scripts/development/native-successor-inventory.mjs';
import {NATIVE_SMOKE_TESTS} from '../scripts/ci-focused.mjs';
const row=(path,sha='a'.repeat(40))=>({path,sha,mode:'100644'});
const legacy='tests/old-engine.test.js';
const active=[...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED].map(p=>row(p));
const current=[...active,row(legacy)],archive=[row(legacy),row('tests/ci-focused.test.js','b'.repeat(40))];
test('successor inventory separates explicit active tests from exact historical blobs',()=>{
 const result=classifySuccessorInventory(current,archive);
 assert.deepEqual(result.native,SUCCESSOR_NATIVE);
 assert.deepEqual(result.shared,SUCCESSOR_SHARED);
 assert.deepEqual(result.historical,[legacy]);
 assert(Object.isFrozen(SUCCESSOR_NATIVE)&&Object.isFrozen(SUCCESSOR_SHARED));
 assert(NATIVE_SMOKE_TESTS.every(p=>result.native.includes(p)));
 assert(result.shared.includes('tests/schema-12-nw01-calibration.test.js'));
 assert.equal(new Set([...result.native,...result.shared,...result.historical]).size,current.length);
});
test('successor rejects missing, unknown, changed and duplicate test identities',()=>{
 for(const p of [...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED])assert.throws(()=>classifySuccessorInventory(current.filter(r=>r.path!==p),archive),/Missing active/);
 assert.throws(()=>classifySuccessorInventory(current.filter(r=>r.path!==legacy),archive),/Missing legacy/);
 for(const p of ['tests/native-unreviewed.test.js','tests/other-new.test.js'])assert.throws(()=>classifySuccessorInventory([...current,row(p)],archive),/Unclassified/);
 assert.throws(()=>classifySuccessorInventory([...active,row(legacy,'c'.repeat(40))],archive),/changed legacy/);
 assert.throws(()=>classifySuccessorInventory([...current,current[0]],archive),/duplicate/);
 assert.throws(()=>classifySuccessorInventory(current,[...archive,archive[0]]),/duplicate/);
 assert.throws(()=>classifySuccessorInventory([...active,{...row(legacy),mode:'120000'}],archive),/Invalid/);
 assert.throws(()=>classifySuccessorInventory([...active,row(legacy,'bad')],archive),/Invalid/);
});
test('exact tracked checkout accounts for all current and archived Node tests',()=>{
 // Full draft PR CI can check out the head while GITHUB_SHA names its merge ref.
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const r=inspectSuccessorInventory(process.cwd(),head);
 assert.equal(r.head,head);
 assert.equal(r.legacyAnchor,LEGACY_ANCHOR);
 assert.deepEqual(r.native,SUCCESSOR_NATIVE);
 assert.deepEqual(r.shared,SUCCESSOR_SHARED);
 assert(r.historical.length>0);
 assert.throws(()=>inspectSuccessorInventory(process.cwd(),'0'.repeat(40)),/checkout differs/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {SUCCESSOR_NATIVE,SUCCESSOR_SHARED,classifySuccessorInventory,inspectSuccessorInventory,LEGACY_ANCHOR} from '../scripts/development/native-successor-inventory.mjs';
const row=(path,sha='a'.repeat(40))=>({path,sha,mode:'100644'});
const active=[...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED].map(p=>row(p));
const legacy='tests/old-engine.test.js',archive=[row(legacy)];
test('native cutover retains every active test and archives legacy inventory',()=>{
 const result=classifySuccessorInventory(active,archive);
 assert.deepEqual(result.native,SUCCESSOR_NATIVE);
 assert.deepEqual(result.shared,SUCCESSOR_SHARED);
 assert.deepEqual(result.historical,[legacy]);
 assert(Object.isFrozen(SUCCESSOR_NATIVE)&&Object.isFrozen(SUCCESSOR_SHARED));
 assert.equal(new Set([...result.native,...result.shared]).size,active.length);
});
test('active inventory rejects missing, unknown, duplicate and nonblob tests',()=>{
 for(const p of [...SUCCESSOR_NATIVE,...SUCCESSOR_SHARED])assert.throws(()=>classifySuccessorInventory(active.filter(r=>r.path!==p),archive),/Missing active/);
 for(const p of ['tests/native-unreviewed.test.js',legacy])assert.throws(()=>classifySuccessorInventory([...active,row(p)],archive),/Unclassified/);
 assert.throws(()=>classifySuccessorInventory([...active,active[0]],archive),/duplicate/);
 assert.throws(()=>classifySuccessorInventory(active,[...archive,archive[0]]),/duplicate/);
 assert.throws(()=>classifySuccessorInventory([...active,{...row(legacy),mode:'120000'}],archive),/Invalid/);
});
test('exact checkout accounts for all native tests and archived history',()=>{
 const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const r=inspectSuccessorInventory(process.cwd(),head);
 assert.equal(r.head,head);assert.equal(r.legacyAnchor,LEGACY_ANCHOR);
 assert.deepEqual(r.native,SUCCESSOR_NATIVE);assert.deepEqual(r.shared,SUCCESSOR_SHARED);
 assert(r.historical.length>0);
 assert.throws(()=>inspectSuccessorInventory(process.cwd(),'0'.repeat(40)),/checkout differs/);
});

test('public API split retains every original registration once and support registers no tests',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../docs/development/metrics/native-public-api-split-manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.originalTopLevelCalls,187);assert.equal(manifest.calls.length,187);assert.equal(new Set(manifest.calls.map(r=>r.title)).size,187);
 const found=new Map();for(const file of Object.keys(manifest.files)){
  assert(SUCCESSOR_NATIVE.includes(file));const source=readFileSync(new URL('../'+file,import.meta.url),'utf8');
  for(const m of source.matchAll(/^test\('((?:\\.|[^'])*)'/gm)){const title=m[1].replaceAll("\\'","'");found.set(title,(found.get(title)||0)+1);}
 }
 for(const row of manifest.calls)assert.equal(found.get(row.title),1,'Missing or duplicate original test: '+row.title);
 const support=readFileSync(new URL('../'+manifest.sharedSupport,import.meta.url),'utf8');assert.doesNotMatch(support,/^test\(/m);

});

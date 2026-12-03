import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativePreviewTier,nativePreviewMode,verifyScoutWitnesses,SCOUT_WITNESSES} from '../scripts/development/native-browser-tiers.mjs';
test('Swift Preview defaults to Scout; explicit tiers are distinct and invalid markers fail closed',()=>{
 assert.equal(nativePreviewTier('[native-foundation]'),'scout');
 for(const t of ['forge','scout','vanguard','grand'])assert.equal(nativePreviewTier('[native-preview-'+t+']'),t);
 assert.equal(nativePreviewMode('forge'),'build-only');
 assert.equal(nativePreviewMode('scout'),'scout');
 assert.equal(nativePreviewMode('vanguard'),'full-browser');
 assert.equal(nativePreviewMode('grand'),'full-browser');
 for(const msg of ['[native-preview-other]','[native-preview-forge] [native-preview-scout]','[native-preview-grand] [native-preview-grand]'])assert.throws(()=>nativePreviewTier(msg),/Invalid or ambiguous/);
 assert.throws(()=>nativePreviewMode('other'));
});
test('Scout evidence requires both actual browser identities and every explicit witness',()=>{
 const rows=['chromium','firefox'].map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))}));
 assert(verifyScoutWitnesses(rows));
 for(const mutate of [r=>r.pop(),r=>r[0].engine='firefox',r=>delete r[0].archive,r=>r[1].review=false,r=>r[1].extra=true]){
  const bad=structuredClone(rows);mutate(bad);assert.throws(()=>verifyScoutWitnesses(bad));
 }
});
test('Preview trigger distinguishes runtime and browser inputs from generic Node tests',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 assert(!workflow.includes("'tests/native-*.test.js'"));
 for(const path of ['src/native/**','scripts/development/native-browser-helpers.mjs','scripts/development/native-browser-scout.mjs','scripts/development/native-browser-tiers.mjs','docs/api/**/manifest.json'])assert(workflow.includes(path));
 assert(workflow.includes('node scripts/development/native-browser-qa.mjs'));
 assert(workflow.includes('node scripts/development/native-browser-scout.mjs'));
 assert(workflow.includes("needs.route.outputs.mode != 'build-only'"));
});

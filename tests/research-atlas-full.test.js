import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fullRoadkillAtlasIds} from '../scripts/development/research/visualization/export-roadkill-atlas.mjs';
test('RC08 exact frozen full atlas inventory',()=>{
 const ids=fullRoadkillAtlasIds();
 assert.equal(ids.length,28);assert.equal(new Set(ids).size,28);
 for(const [m,count] of Object.entries({radial:16,organic:5,planned:4,linear:3}))assert.equal(ids.filter(id=>id.includes('-'+m+'-')).length,count);
 assert.ok(ids.includes('p7:strict:p6-organic-08'));
});
test('RC08 full browser QA stays opt-in and uses exact matching browser image',()=>{
 const w=readFileSync(new URL('../.github/workflows/research-visuals.yml',import.meta.url),'utf8');
 assert.match(w,/ATLAS_FULL:.*\[research-visuals-full\]/);
 assert.match(w,/verify-atlas\.mjs/);
 assert.match(w,/browser:\s+needs: atlas\s+if: contains\(github\.event\.head_commit\.message, '\[research-visuals-full\]'\)/);
 assert.match(w,/playwright:v1\.56\.1-noble/);
 assert.match(w,/playwright@1\.56\.1/);
 assert.match(w,/atlas-browser-qa\.mjs/);
});

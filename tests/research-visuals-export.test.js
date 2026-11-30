import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {exportRoadkillAtlas,PILOT_CASES,assertAtlasPng} from '../scripts/development/research/visualization/export-roadkill-atlas.mjs';
test('RC06 SVG-only export binds actual geometry, file checksums and case inventory',()=>{
 const temp=mkdtempSync(join(tmpdir(),'mappo-atlas-')),out=join(temp,'atlas'),source='a'.repeat(40);
 try{
  const r=exportRoadkillAtlas(out,{source,ids:[PILOT_CASES[0]],png:false});
  assert.equal(r.caseCount,1);assert.equal(r.panelCount,3);assert.equal(r.rendererSource,source);assert.equal(r.mode,'svg-only');
  assert.deepEqual(JSON.parse(readFileSync(join(out,'manifest.json'),'utf8')),r);
  assert.equal(readdirSync(out).length,6);
  const html=readFileSync(join(out,r.report.file));assert.equal(html.length,r.report.bytes);assert.equal(createHash('sha256').update(html).digest('hex'),r.report.sha256);assert.match(html.toString(),/id="case-0"/);
  for(const p of r.cases[0].panels){
   const entry=p.images[0],bytes=readFileSync(join(out,entry.file));
   assert.equal(bytes.length,entry.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
   assert.match(bytes.toString(),/<svg/);
  }
  assert.throws(()=>exportRoadkillAtlas(out,{source,ids:[PILOT_CASES[0]],png:false}),/EEXIST/);
  assert.throws(()=>exportRoadkillAtlas(join(temp,'bad'),{source,ids:['bad'],png:false}),/Invalid/);
 }finally{rmSync(temp,{recursive:true,force:true});}
});
test('RC06 PNG header and dimension validation rejects corrupt metadata',()=>{
 const b=Buffer.alloc(33);Buffer.from('89504e470d0a1a0a','hex').copy(b);b.writeUInt32BE(13,8);b.write('IHDR',12);b.writeUInt32BE(1000,16);b.writeUInt32BE(800,20);
 assert.doesNotThrow(()=>assertAtlasPng(b,1000,800));assert.throws(()=>assertAtlasPng(b,800,800),/Invalid PNG/);assert.throws(()=>assertAtlasPng(Buffer.from('not PNG'),1000,800),/Invalid PNG/);
});
test('RC06 workflow is opt-in, isolated and source-bound',()=>{
 const w=readFileSync(new URL('../.github/workflows/research-visuals.yml',import.meta.url),'utf8');
 assert.match(w,/if: contains\(github\.event\.head_commit\.message, '\[research-visuals\]'\)/);
 assert.match(w,/contents: read/);assert.match(w,/persist-credentials: false/);assert.match(w,/EXPECTED_SOURCE: \$\{\{ github\.sha \}\}/);
 assert.match(w,/actions\/upload-artifact@v4/);assert.match(w,/if-no-files-found: error/);assert.doesNotMatch(w,/pull_request_target/);
});

// CI selection contract: a changed visualization suite selects all visualization
// siblings plus infrastructure checks; unknown workflows remain conservative.

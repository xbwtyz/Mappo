// Independent on-disk inventory and checksum verification, outside renderer timings.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {assertAtlasPng,fullRoadkillAtlasIds} from './export-roadkill-atlas.mjs';
import {ROADKILL_ATLAS_CAMPAIGNS} from './roadkill-replay.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
export function verifyFullAtlas(out,source,campaign='groups'){
 const m=JSON.parse(readFileSync(join(out,'manifest.json'),'utf8'));
 const spec=ROADKILL_ATLAS_CAMPAIGNS[campaign];assert.ok(Object.hasOwn(ROADKILL_ATLAS_CAMPAIGNS,campaign));
 assert.equal(m.rendererSource,source);assert.equal(m.campaign,campaign);assert.equal(m.researchRun,spec.runId);assert.equal(m.mode,'svg-and-png');
 assert.equal(m.caseCount,28);assert.equal(m.panelCount,83);assert.deepEqual(m.cases.map(r=>r.id),fullRoadkillAtlasIds(campaign));
 const names=new Set(['manifest.json','README.txt']);
 function check(entry){
  assert.match(entry.file,/^[a-z0-9-]+\.(svg|png|html)$/);assert.ok(!names.has(entry.file));names.add(entry.file);
  const bytes=readFileSync(join(out,entry.file));assert.equal(bytes.length,entry.bytes);assert.equal(hash(bytes),entry.sha256);return bytes;
 }
 const html=check(m.report).toString('utf8');assert.equal(m.report.file,'atlas.html');
 let panels=0,images=0,requested=0,attempt=0,measured=0,noAttempt=0;
 for(const c of m.cases){
  assert.equal(c.authority,'none');assert.equal(c.evidence.runId,spec.runId);assert.equal(c.evidence.source,spec.source);
  assert.deepEqual(c.panels.map(p=>p.key),c.attemptStatus==='no-recorded-attempt'?['original','requested']:['original','requested','attempt']);
  assert.equal(c.panels[0].stats.valid,true);
  if(c.panels.length===3){measured++;requested+=c.panels[1].stats.conflicts;attempt+=c.panels[2].stats.conflicts;}else{noAttempt++;assert.equal(c.evidence.baselineArchived,false);}
  for(const p of c.panels){
   panels++;assert.deepEqual(p.viewport,c.panels[0].viewport);assert.equal(p.images.length,2);
   for(const image of p.images){
    images++;const bytes=check(image);
    if(image.file.endsWith('.png'))assertAtlasPng(bytes,m.width,m.height);
    else {assert.ok(image.file.endsWith('.svg'));assert.ok(html.includes(bytes.toString('utf8')));}
   }
  }
 }
 assert.equal(panels,83);assert.equal(images,166);assert.equal(measured,27);assert.equal(noAttempt,1);
 assert.equal(requested,671);assert.equal(attempt,spec.total);
 assert.deepEqual(readdirSync(out).sort(),[...names].sort());
 return {source,campaign,researchRun:spec.runId,caseCount:28,panelCount:panels,imageCount:images,measured,requested,attempt,noAttempt,files:names.size,reportBytes:m.report.bytes};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==3)throw Error('Usage: node verify-atlas.mjs DIRECTORY');
 console.log('RC_ATLAS_VERIFIED '+JSON.stringify(verifyFullAtlas(process.argv[2],process.env.EXPECTED_SOURCE,process.env.ATLAS_CAMPAIGN||'groups')));
}

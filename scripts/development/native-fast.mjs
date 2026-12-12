import {prepareFastFeatures,verifyFastFeatures} from './native-fast-features.mjs';
// Fast draft checks with exact reconstructed plans. Cannot replace full acceptance.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,appendFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {inspectPushRoute} from './native-push-routing.mjs';
import {verifyNativePreview,writeNativePreview} from './native-playable.mjs';
import {verifyScoutWitnesses} from './native-browser-tiers.mjs';
import {verifyRotationWitnesses} from './native-browser-rotation.mjs';
const json=p=>JSON.parse(readFileSync(p,'utf8')),same=(a,b)=>isDeepStrictEqual(a,b),quote=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function verifyFastTestEvents(plan,rows){
 assert.equal(plan.mode,'fast');assert.equal(plan.qualification,false);const wanted=new Set(plan.selections.flatMap(s=>s.titles.map(t=>s.file+'\0'+t))),passed=new Set();for(const row of rows){assert(['test:pass','test:fail'].includes(row.event));assert.equal(typeof row.skip,'boolean');assert.equal(typeof row.todo,'boolean');assert.notEqual(row.event,'test:fail','Fast test failed');const file=row.file?relative(process.cwd(),resolve(row.file)).split('\\').join('/'):null,key=file+'\0'+row.name;assert(plan.selections.some(s=>s.file===file),'Foreign fast test file');if(row.nesting>0)assert(!row.skip&&!row.todo);if(wanted.has(key)){assert(!row.skip&&!row.todo);assert(!passed.has(key),'Duplicate selected test');passed.add(key);}else if(row.nesting===0&&file&&plan.selections.some(s=>s.file===file)&&row.name!==file&&row.name!==resolve(file))assert(row.skip,'Unplanned top-level test executed');}assert.deepEqual([...passed].sort(),[...wanted].sort(),'Missing selected fast cases');return passed.size;
}
export function verifyFastEvidence(plan,node,browser,manifest,checks){
 assert.equal(plan.mode,'fast');assert.equal(plan.qualification,false);assert.equal(node.version,1);assert.equal(node.kind,'native-fast-checks');assert.equal(node.qualification,false);for(const k of ['source','runId','attempt'])assert.equal(node[k],plan[k]);assert.deepEqual(node.plan,plan);assert.deepEqual(node.manifest,manifest);assert.equal(node.passed,verifyFastTestEvents(plan,node.events));assert.equal(manifest.source,plan.source);
 if(plan.browser){assert(browser);for(const k of ['source','runId','attempt'])assert.equal(browser[k],plan[k]);assert.deepEqual(browser.manifest,manifest);verifyFastFeatures(plan,browser,manifest,checks);verifyScoutWitnesses(browser.results);verifyRotationWitnesses(browser.representativeRotation,'scout');}else assert.equal(browser,null);
 return {version:1,kind:'native-fast-change-checks',source:plan.source,runId:plan.runId,attempt:plan.attempt,qualification:false,fullExperimentalCorpus:false,legacyGateCredit:false,passed:node.passed,files:plan.selections.length,browser:plan.browser,browserScope:plan.browserScope,manifest};
}
async function cli(mode,args){const plan=inspectPushRoute();if(mode==='plan'){assert.equal(args.length,1);writeFileSync(args[0],JSON.stringify(plan,null,2)+'\n');if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'mode='+plan.mode+'\nbrowser='+plan.browser+'\n');console.log('NATIVE_PUSH_ROUTE '+JSON.stringify(plan));return;}assert.equal(plan.mode,'fast');const saved=json(args[0]);assert(same(saved,plan),'Route differs from exact checkout/push/run');
 if(mode==='browser'){
  assert.equal(args.length,1);
  const {runFastBrowser}=await import('./native-fast-browser.mjs');
  return runFastBrowser(plan);
 }
 if(mode==='run'){assert.equal(args.length,2);const manifest=await writeNativePreview(),events=[],testEnv={...process.env};delete testEnv.NODE_TEST_CONTEXT;for(const s of plan.selections){assert.equal(createHash('sha256').update(readFileSync(s.file)).digest('hex'),s.sha256,'Fast source changed before execution');const pattern='^(?:'+s.titles.map(quote).join('|')+')$',r=spawnSync(process.execPath,['--test','--test-reporter=./scripts/development/native-fast-reporter.mjs','--test-name-pattern='+pattern,s.file],{env:testEnv,encoding:'utf8',maxBuffer:8*1024*1024});assert(!r.error,r.error?.message);assert.equal(r.status,0,r.stderr||r.stdout);assert.equal(createHash('sha256').update(readFileSync(s.file)).digest('hex'),s.sha256,'Fast source changed during execution');events.push(...r.stdout.trim().split('\n').filter(Boolean).map(JSON.parse));}const passed=verifyFastTestEvents(plan,events);await verifyNativePreview();writeFileSync(args[1],JSON.stringify({version:1,kind:'native-fast-checks',qualification:false,source:plan.source,runId:plan.runId,attempt:plan.attempt,plan,manifest,passed,events},null,2)+'\n');console.log('NATIVE_FAST_NODE '+JSON.stringify({source:plan.source,files:plan.selections.length,passed,qualification:false}));return;}
 if(mode==='verify'){assert.equal(args.length,4);const manifest=await verifyNativePreview(),receipt=verifyFastEvidence(plan,json(args[1]),args[2]==='none'?null:json(args[2]),manifest,plan.browser?await prepareFastFeatures(plan):null);writeFileSync(args[3],JSON.stringify(receipt,null,2)+'\n');console.log('NATIVE_FAST_COMPLETE '+JSON.stringify(receipt));return;}throw Error('Unknown fast command');}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)await cli(process.argv[2],process.argv.slice(3));

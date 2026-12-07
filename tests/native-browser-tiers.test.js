import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nativePreviewTier,nativePreviewMode,nativePreviewRoute,verifyScoutWitnesses,SCOUT_WITNESSES} from '../scripts/development/native-browser-tiers.mjs';
import {rotationWorlds,rotationCases,verifyRotationWitnesses} from '../scripts/development/native-browser-rotation.mjs';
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


test('Vanguard rotation is explicit and never silently substitutes for full browser coverage',()=>{
 assert.deepEqual(nativePreviewRoute('[native-preview-vanguard] [native-browser-rotation]'),{tier:'vanguard',category:'rotation',mode:'vanguard-rotation'});
 assert.equal(nativePreviewRoute('[native-preview-vanguard]').mode,'full-browser');
 assert.equal(nativePreviewRoute('[native-preview-grand]').mode,'full-browser');
 for(const message of ['[native-browser-rotation]','[native-preview-grand] [native-browser-rotation]','[native-preview-vanguard] [native-browser-unknown]','[native-preview-vanguard] [native-browser-rotation] [native-browser-rotation]'])
  assert.throws(()=>nativePreviewRoute(message),/category/);
 assert.throws(()=>rotationWorlds('scout'));
 assert.deepEqual(rotationWorlds('grand'),[['small',42],['medium',2026],['large',42]]);
 assert.deepEqual(rotationWorlds('vanguard'),[['small',42]]);
 for(const scope of ['grand','vanguard']){
  const trials=rotationWorlds(scope).flatMap(([preset,seed])=>['parcels','first-building','last-building','building-provider','roads','junctions'].flatMap(group=>[15,90,-135,180].map(angleDegrees=>({preset,seed,group,angleDegrees,accepted:true,strategy:'direct',effects:[]}))));
  const results=['chromium','firefox'].map(browser=>({browser,trials:structuredClone(trials)}));
  assert.equal(verifyRotationWitnesses(results,scope),scope==='grand'?144:48);
  for(const mutate of [r=>r[0].trials.pop(),r=>r[0].trials[0].angleDegrees=10,r=>r[1].trials[0].accepted=false,r=>r[1].browser='chromium']){
   const bad=structuredClone(results);mutate(bad);assert.throws(()=>verifyRotationWitnesses(bad,scope));
  }
 }
 const full=readFileSync(new URL('../scripts/development/native-browser-qa.mjs',import.meta.url),'utf8');
 assert(full.includes("qualifyRotationApi(page,engine.name(),'grand')"));
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 assert(workflow.includes('native-browser-rotation.mjs'));
 assert(workflow.includes("needs.route.outputs.mode == 'vanguard-rotation'"));
});


test('Scout rotation is exactly the previously mandatory accepted building witness, not a tournament',()=>{
 const cases=rotationCases('scout');
 assert.deepEqual(cases,[{preset:'small',seed:42,group:'first-building',angleDegrees:90}]);
 assert.equal(rotationCases('vanguard').length,24);assert.equal(rotationCases('grand').length,72);
 const results=['chromium','firefox'].map(browser=>({browser,trials:cases.map(c=>({...c,accepted:true,strategy:'direct',effects:[]}))}));
 assert.equal(verifyRotationWitnesses(results,'scout'),2);
 for(const row of results)row.trials[0].accepted=false;
 assert.throws(()=>verifyRotationWitnesses(results,'scout'),/must succeed/);
 assert(SCOUT_WITNESSES.includes('rotation'));
 const script=readFileSync(new URL('../scripts/development/native-browser-scout.mjs',import.meta.url),'utf8');
 assert(script.includes("verifyRotationWitnesses(representative,'scout')"));
});


test('Royal Guard test-only Playwright graph is locked, scriptless and separated from runtime',()=>{
 const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
 const pkg=read('scripts/development/native-browser-deps/package.json'),lock=read('scripts/development/native-browser-deps/package-lock.json'),root=read('package.json');
 assert.deepEqual(pkg.devDependencies,{playwright:'1.56.1'});
 assert.equal(pkg.private,true);assert.equal(pkg.dependencies,undefined);
 assert.deepEqual(root.dependencies??{},{});assert.equal(root.devDependencies?.playwright,undefined);
 assert.equal(lock.lockfileVersion,3);assert.deepEqual(lock.packages[''].devDependencies,pkg.devDependencies);
 assert.deepEqual(Object.keys(lock.packages).sort(),['','node_modules/fsevents','node_modules/playwright','node_modules/playwright-core']);
 const hashes={"playwright":"sha512-aFi5B0WovBHTEvpM3DzXTUaeN6eN0qWnTkKx4NQaH4Wvcmc153PdaY2UBdSYKaGYw+UyWXSVyxDUg5DoPEttjw==","playwright-core":"sha512-hutraynyn31F+Bifme+Ps9Vq59hKuUCz7H1kDOcBs+2oGguKkWTU50bBWrtz34OUWmIwpBTWDxaRPXrIXkgvmQ==","fsevents":"sha512-xiqMQR4xAeHTuB9uWm+fFRcIOgKBMiOBP+eXiyT7jsgVCq1bkVygt00oASowB7EdtpOHaaPgKt812P9ab+DDKA=="};
 for(const [name,integrity] of Object.entries(hashes)){
  const row=lock.packages['node_modules/'+name],version=name==='fsevents'?'2.3.2':'1.56.1';
  assert.equal(row.version,version);assert.equal(row.integrity,integrity);assert.equal(row.dev,true);
  assert.equal(row.resolved,'https://registry.npmjs.org/'+name+'/-/'+name+'-'+version+'.tgz');
 }
 assert.deepEqual(lock.packages['node_modules/playwright'].dependencies,{'playwright-core':'1.56.1'});
 assert.deepEqual(lock.packages['node_modules/playwright'].optionalDependencies,{fsevents:'2.3.2'});
 assert.equal(lock.packages['node_modules/fsevents'].optional,true);
 assert.deepEqual(lock.packages['node_modules/fsevents'].os,['darwin']);
 for(const name of ['native-preview.yml','native-successor.yml']){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert(workflow.includes('npm ci --prefix scripts/development/native-browser-deps --include=dev --omit=optional --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org/'));
  assert(workflow.includes('ln -s native-browser-deps/node_modules scripts/development/node_modules'));
  assert(workflow.includes('git -c safe.directory="$GITHUB_WORKSPACE" diff --exit-code HEAD -- scripts/development/native-browser-deps/package.json scripts/development/native-browser-deps/package-lock.json'));
  assert(!workflow.includes('git diff --exit-code -- scripts/development/native-browser-deps/package.json'));
  assert(!workflow.includes('npm install --no-save --no-package-lock playwright'));
 }
 const workflow=readFileSync(new URL('../.github/workflows/native-preview.yml',import.meta.url),'utf8');
 for(const path of ['scripts/development/native-browser-deps/package.json','scripts/development/native-browser-deps/package-lock.json'])assert(workflow.includes(path));
});

test('Push routing reads complete Git rename and deletion ranges and rejects malformed paths',async()=>{
 const {parseChangedPaths}=await import('../scripts/development/native-push-routing.mjs');assert.deepEqual(parseChangedPaths('M\0src/native/world-geometry.js\0R100\0old.js\0new.js\0D\0gone.js\0'),['gone.js','new.js','old.js','src/native/world-geometry.js']);for(const bad of ['M\0../secret\0','M\0/absolute\0','Q\0x\0','R100\0old\0','M\0x'])assert.throws(()=>parseChangedPaths(bad));
});

test('Ordinary push routing selects reviewed relevant cohorts and reserves browsers for runtime changes',async()=>{
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs'),{readFileSync}=await import('node:fs'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),catalog=JSON.parse(readFileSync(root+'scripts/development/native-fast-catalog.json')),base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary repair',catalog,read:p=>readFileSync(root+p,'utf8')},docs=derivePushRoute({...base,paths:['docs/plans/note.md']}),ui=derivePushRoute({...base,paths:['src/native/preview-handles.js']}),geometry=derivePushRoute({...base,paths:['src/native/world-geometry.js']});assert.equal(docs.mode,'fast');assert.equal(docs.browser,false);assert.equal(docs.selections.length,catalog.baseline.length);assert.equal(ui.mode,'fast');assert.equal(ui.browser,true);assert(ui.selections.some(s=>s.file==='tests/native-preview-handles.test.js'));assert.equal(geometry.mode,'fast');assert(geometry.selections.some(s=>s.file==='tests/native-world-geometry.test.js'));assert(geometry.selections.every(s=>!s.titles.some(t=>t.startsWith('Inactive native F '))));assert.equal(geometry.qualification,false);assert.equal(geometry.currentProfiles,false);
});

test('Completed batches activation release and unclassified pushes retain complete qualification',async()=>{
 const {derivePushRoute,BATCH_MARKERS}=await import('../scripts/development/native-push-routing.mjs'),{readFileSync}=await import('node:fs'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),catalog=JSON.parse(readFileSync(root+'scripts/development/native-fast-catalog.json')),base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary',catalog,read:p=>readFileSync(root+p,'utf8'),paths:['docs/note.md']};for(const marker of [...BATCH_MARKERS,'[native-inactive-f]','[native-successor-scout]']){const r=derivePushRoute({...base,message:marker});assert.equal(r.mode,'complete');assert.equal(r.currentProfiles,true);}assert.equal(derivePushRoute({...base,message:'[native-successor-full]'}).currentProfiles,false);for(const message of ['[native-successor-grand]','[native-successor-full] [native-successor-scout]','[native-inactive-unknown]'])assert.throws(()=>derivePushRoute({...base,message}));
 for(const paths of [['mystery.txt'],['.github/workflows/native-fast.yml'],['src/native/preview-host.js'],['src/native/world-primitives.js'],['src/native/world-archive.js'],['src/native/inactive-f/profile.js'],['docs/api/0.43.0/manifest.json'],['package.json'],['tests/unknown.test.js']])assert.equal(derivePushRoute({...base,paths}).mode,'complete');assert.equal(derivePushRoute({...base,rangeComplete:false}).mode,'complete');assert.equal(derivePushRoute({...base,before:'0'.repeat(40)}).mode,'complete');const changed=base.read;assert.equal(derivePushRoute({...base,read:p=>changed(p)+(p===catalog.baseline[0]?"\ntest('unclassified case',()=>{});\n":'')}).mode,'complete');
});

test('Fast evidence requires every selected case and cannot claim complete qualification',async()=>{
 const {verifyFastTestEvents,verifyFastEvidence}=await import('../scripts/development/native-fast.mjs'),{resolve}=await import('node:path'),p={mode:'fast',qualification:false,source:'a'.repeat(40),runId:'42',attempt:'1',browser:false,selections:[{file:'tests/native-browser-tiers.test.js',titles:['selected']}]},events=[{event:'test:pass',file:resolve('tests/native-browser-tiers.test.js'),name:'selected',nesting:0,skip:false,todo:false}],manifest={source:p.source},node={version:1,kind:'native-fast-checks',qualification:false,source:p.source,runId:p.runId,attempt:p.attempt,plan:p,manifest,passed:1,events};assert.equal(verifyFastTestEvents(p,events),1);const receipt=verifyFastEvidence(p,node,null,manifest);assert.equal(receipt.kind,'native-fast-change-checks');assert.equal(receipt.qualification,false);assert.equal(receipt.fullExperimentalCorpus,false);assert.equal(receipt.legacyGateCredit,false);for(const mutate of [x=>x.pop(),x=>x.push(x[0]),x=>x[0].skip=true,x=>x[0].todo=true,x=>x[0].event='test:fail',x=>x[0].name='unknown']){const bad=structuredClone(events);mutate(bad);assert.throws(()=>verifyFastTestEvents(p,bad));}assert.throws(()=>verifyFastEvidence({...p,browser:true},node,null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,qualification:true},null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,source:'b'.repeat(40)},null,manifest));
});

test('Fast workflow is separate and pinned while complete suites remain explicitly gated and unchanged',async()=>{
 const {readFileSync}=await import('node:fs'),fast=readFileSync(new URL('../.github/workflows/native-fast.yml',import.meta.url),'utf8'),full=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8'),{workflowFindings}=await import('../scripts/development/native-security-sentinel.mjs');assert.deepEqual(workflowFindings(fast),[]);assert.equal([...fast.matchAll(/node-version: '22\.23\.5'/g)].length,4);assert.equal([...fast.matchAll(/^\s*image:/gm)].length,1);assert(fast.includes('Fast change checks complete (not qualification)'));assert(fast.includes('native-fast.mjs verify'));assert(full.includes("if: needs.plan.outputs.qualification == 'complete'"));assert(full.includes('native-successor-regression.mjs combined'));assert(full.includes('max-parallel: 16'));assert(full.includes('max-parallel: 4'));assert.equal([...full.matchAll(/node-version: '22\.23\.5'/g)].length,4);assert.equal([...full.matchAll(/^\s*image:/gm)].length,1);for(const file of ['native-inactive-browser-worker.mjs','native-inactive-two-k.mjs','native-inactive-f.mjs','royal-budget-f.mjs'])assert(readFileSync(new URL('../scripts/development/'+file,import.meta.url),'utf8').includes('currentProfilesRequested'));
});

test('Exact isolated push protocol produces and independently verifies fast evidence while deferring qualification cases',async()=>{
 const {mkdtemp,readFile,writeFile,rm,mkdir}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url'),{execFileSync,spawnSync}=await import('node:child_process'),root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(join(tmpdir(),'native-fast-push-protocol-')),git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();try{execFileSync('git',['clone','--shared','--quiet',root,dir],{encoding:'utf8'});for(const file of ['native-push-routing.mjs','native-fast.mjs','native-fast-reporter.mjs'])await writeFile(join(dir,'scripts/development',file),await readFile(join(root,'scripts/development',file)));await writeFile(join(dir,'tests/fast-fixture.test.js'),"import test from 'node:test';import assert from 'node:assert/strict';\ntest('selected success',()=>assert.equal(1,1));\ntest('deferred qualification',()=>assert.fail('must not execute on fast push'));\n");const catalog={version:1,baseline:['tests/fast-fixture.test.js'],suites:[{file:'tests/fast-fixture.test.js',fast:['selected success'],deferred:['deferred qualification']}]};await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','fixture baseline');const before=git('rev-parse','HEAD');await mkdir(join(dir,'docs/fast-protocol'),{recursive:true});await writeFile(join(dir,'docs/fast-protocol/note.md'),'documentation');git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','ordinary documentation push');const source=git('rev-parse','HEAD'),event={before,after:source,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{id:source,message:'ordinary documentation push'}};await writeFile(join(dir,'event.json'),JSON.stringify(event));const env={...process.env,GITHUB_EVENT_NAME:'push',GITHUB_EVENT_PATH:join(dir,'event.json'),GITHUB_REF_NAME:'feature/new-world-native-foundation',GITHUB_SHA:source,GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'1'};delete env.GITHUB_OUTPUT;const run=args=>{const r=spawnSync(process.execPath,['scripts/development/native-fast.mjs',...args],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr||r.stdout);return r;};run(['plan','plan.json']);const plan=JSON.parse(await readFile(join(dir,'plan.json')));assert.equal(plan.mode,'fast');run(['run','plan.json','node.json']);run(['verify','plan.json','node.json','none','evidence.json']);const e=JSON.parse(await readFile(join(dir,'evidence.json')));assert.equal(e.passed,1);assert.equal(e.qualification,false);assert.equal(e.kind,'native-fast-change-checks');await writeFile(join(dir,'plan.json'),JSON.stringify({...plan,paths:[]}));const bad=spawnSync(process.execPath,['scripts/development/native-fast.mjs','run','plan.json','bad.json'],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.notEqual(bad.status,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});

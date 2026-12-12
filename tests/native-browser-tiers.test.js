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
 const water=derivePushRoute({...base,paths:['src/native/preview-water.js']});assert.equal(water.mode,'fast');assert.equal(water.browser,true);assert.equal(water.qualification,false);assert(water.selections.find(s=>s.file==='tests/native-workbench.test.js').titles.filter(t=>t.startsWith('RCV-04 ')).length===3);
 const {execFileSync}=await import('node:child_process'),prior=p=>execFileSync('git',['show','7a1e11a1baef67f903a5b2972a0daed9e652596a:'+p],{encoding:'utf8'}),stampBase={...base,catalog:JSON.parse(execFileSync('git',['show','79620c49213858a3987ed9b2617910423ebb6e27:scripts/development/native-fast-catalog.json'],{encoding:'utf8'})),read:p=>execFileSync('git',['show','79620c49213858a3987ed9b2617910423ebb6e27:'+p],{encoding:'utf8'})},paths=['src/native/preview-assets.js','scripts/development/native-fast-catalog.json','scripts/development/native-push-routing.mjs','scripts/development/royal-assets-browser.mjs','tests/native-current-engine.test.js','tests/native-browser-tiers.test.js','docs/api/0.51.0/quickstart.md'],stamp=derivePushRoute({...stampBase,paths,readBefore:prior});assert.equal(stamp.mode,'fast');assert.equal(stamp.qualification,false);assert.equal(stamp.browser,true);for(const file of ['tests/native-assets.test.js','tests/native-current-engine.test.js'])assert(stamp.selections.some(r=>r.file===file));for(const extra of ['src/native/engine/world-land.js','src/native/public-api.js','.github/workflows/native-fast.yml','docs/api/0.51.0/manifest.json','scripts/development/native-node-weights-20261207.json'])assert.equal(derivePushRoute({...stampBase,paths:[...paths,extra],readBefore:prior}).mode,'complete');assert.equal(derivePushRoute({...stampBase,paths,readBefore:prior,message:'[native-batch]'}).mode,'complete');assert.equal(derivePushRoute({...stampBase,paths,readBefore:p=>p==='scripts/development/native-push-routing.mjs'?stampBase.read(p):prior(p)}).mode,'complete');const missing=structuredClone(stampBase.catalog);missing.suites[0].fast.pop();assert.equal(derivePushRoute({...stampBase,paths,catalog:missing,readBefore:prior}).mode,'complete');

});

test('Completed batches activation release and unclassified pushes retain complete qualification',async()=>{
 const {derivePushRoute,BATCH_MARKERS}=await import('../scripts/development/native-push-routing.mjs'),{readFileSync}=await import('node:fs'),{fileURLToPath}=await import('node:url'),root=fileURLToPath(new URL('../',import.meta.url)),catalog=JSON.parse(readFileSync(root+'scripts/development/native-fast-catalog.json')),base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'ordinary',catalog,read:p=>readFileSync(root+p,'utf8'),paths:['docs/note.md']};for(const marker of [...BATCH_MARKERS,'[native-inactive-f]','[native-successor-scout]']){const r=derivePushRoute({...base,message:marker});assert.equal(r.mode,'complete');assert.equal(r.currentProfiles,true);}assert.equal(derivePushRoute({...base,message:'[native-successor-full]'}).currentProfiles,false);for(const message of ['[native-successor-grand]','[native-successor-full] [native-successor-scout]','[native-inactive-unknown]'])assert.throws(()=>derivePushRoute({...base,message}));
 for(const paths of [['mystery.txt'],['.github/workflows/native-fast.yml'],['src/native/preview-host.js'],['src/native/world-primitives.js'],['src/native/world-archive.js'],['src/native/engine/profile.js'],['docs/api/0.45.0/manifest.json'],['package.json'],['tests/unknown.test.js']])assert.equal(derivePushRoute({...base,paths}).mode,'complete');assert.equal(derivePushRoute({...base,rangeComplete:false}).mode,'complete');assert.equal(derivePushRoute({...base,before:'0'.repeat(40)}).mode,'complete');const changed=base.read;assert.equal(derivePushRoute({...base,read:p=>changed(p)+(p===catalog.baseline[0]?"\ntest('unclassified case',()=>{});\n":'')}).mode,'complete');
});

test('Fast evidence requires every selected case and cannot claim complete qualification',async()=>{
 const {verifyFastTestEvents,verifyFastEvidence}=await import('../scripts/development/native-fast.mjs'),{resolve}=await import('node:path'),p={mode:'fast',qualification:false,source:'a'.repeat(40),runId:'42',attempt:'1',browser:false,selections:[{file:'tests/native-browser-tiers.test.js',titles:['selected']}]},events=[{event:'test:pass',file:resolve('tests/native-browser-tiers.test.js'),name:'selected',nesting:0,skip:false,todo:false}],manifest={source:p.source},node={version:1,kind:'native-fast-checks',qualification:false,source:p.source,runId:p.runId,attempt:p.attempt,plan:p,manifest,passed:1,events};assert.equal(verifyFastTestEvents(p,events),1);const receipt=verifyFastEvidence(p,node,null,manifest);assert.equal(receipt.kind,'native-fast-change-checks');assert.equal(receipt.qualification,false);assert.equal(receipt.fullExperimentalCorpus,false);assert.equal(receipt.legacyGateCredit,false);for(const mutate of [x=>x.pop(),x=>x.push(x[0]),x=>x[0].skip=true,x=>x[0].todo=true,x=>x[0].event='test:fail',x=>x[0].name='unknown']){const bad=structuredClone(events);mutate(bad);assert.throws(()=>verifyFastTestEvents(p,bad));}assert.throws(()=>verifyFastEvidence({...p,browser:true},node,null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,qualification:true},null,manifest));assert.throws(()=>verifyFastEvidence(p,{...node,source:'b'.repeat(40)},null,manifest));
});

test('Fast workflow is separate and pinned while complete suites remain explicitly gated and unchanged',async()=>{
 const {readFileSync}=await import('node:fs'),fast=readFileSync(new URL('../.github/workflows/native-fast.yml',import.meta.url),'utf8'),full=readFileSync(new URL('../.github/workflows/native-successor.yml',import.meta.url),'utf8'),{workflowFindings}=await import('../scripts/development/native-security-sentinel.mjs');assert.deepEqual(workflowFindings(fast),[]);assert.equal([...fast.matchAll(/node-version: '22\.23\.5'/g)].length,4);assert.equal([...fast.matchAll(/^\s*image:/gm)].length,1);assert(fast.includes('Fast change checks complete (not qualification)'));assert(fast.includes('native-fast.mjs verify'));assert(full.includes("if: needs.plan.outputs.qualification == 'complete'"));assert(full.includes('native-successor-regression.mjs combined'));assert(full.includes('max-parallel: 16'));assert(full.includes('max-parallel: 23'));assert.equal([...full.matchAll(/node-version: '22\.23\.5'/g)].length,4);assert.equal([...full.matchAll(/^\s*image:/gm)].length,1);for(const file of ['native-inactive-browser-worker.mjs','native-inactive-two-k.mjs','native-inactive-f.mjs','royal-budget-f.mjs'])assert(readFileSync(new URL('../scripts/development/'+file,import.meta.url),'utf8').includes('currentProfilesRequested'));
});

test('Exact isolated push protocol produces and independently verifies fast evidence while deferring qualification cases',async()=>{
 const {mkdtemp,readFile,writeFile,rm,mkdir}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path'),{fileURLToPath}=await import('node:url'),{execFileSync,spawnSync}=await import('node:child_process'),root=fileURLToPath(new URL('../',import.meta.url)),dir=await mkdtemp(join(tmpdir(),'native-fast-push-protocol-')),git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();try{execFileSync('git',['clone','--shared','--quiet',root,dir],{encoding:'utf8'});for(const file of ['native-push-routing.mjs','native-fast.mjs','native-fast-reporter.mjs'])await writeFile(join(dir,'scripts/development',file),await readFile(join(root,'scripts/development',file)));await writeFile(join(dir,'tests/fast-fixture.test.js'),"import test from 'node:test';import assert from 'node:assert/strict';\ntest('selected success',()=>assert.equal(1,1));\ntest('deferred qualification',()=>assert.fail('must not execute on fast push'));\n");const catalog={version:1,baseline:['tests/fast-fixture.test.js'],suites:[{file:'tests/fast-fixture.test.js',fast:['selected success'],deferred:['deferred qualification']}]};await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','fixture baseline');const before=git('rev-parse','HEAD');await mkdir(join(dir,'docs/fast-protocol'),{recursive:true});await writeFile(join(dir,'docs/fast-protocol/note.md'),'documentation');git('add','.');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','ordinary documentation push');const source=git('rev-parse','HEAD'),event={before,after:source,ref:'refs/heads/feature/new-world-native-foundation',head_commit:{id:source,message:'ordinary documentation push'}};await writeFile(join(dir,'event.json'),JSON.stringify(event));const env={...process.env,GITHUB_EVENT_NAME:'push',GITHUB_EVENT_PATH:join(dir,'event.json'),GITHUB_REF_NAME:'feature/new-world-native-foundation',GITHUB_SHA:source,GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'1'};delete env.GITHUB_OUTPUT;const run=args=>{const r=spawnSync(process.execPath,['scripts/development/native-fast.mjs',...args],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.equal(r.error,undefined);assert.equal(r.status,0,r.stderr||r.stdout);return r;};run(['plan','plan.json']);const plan=JSON.parse(await readFile(join(dir,'plan.json')));assert.equal(plan.mode,'fast');run(['run','plan.json','node.json']);run(['verify','plan.json','node.json','none','evidence.json']);const e=JSON.parse(await readFile(join(dir,'evidence.json')));assert.equal(e.passed,1);assert.equal(e.qualification,false);assert.equal(e.kind,'native-fast-change-checks');await writeFile(join(dir,'plan.json'),JSON.stringify({...plan,paths:[]}));const bad=spawnSync(process.execPath,['scripts/development/native-fast.mjs','run','plan.json','bad.json'],{cwd:dir,env,encoding:'utf8',timeout:30000});assert.notEqual(bad.status,0);
 // Exercise immutable before-file comparison through the real CLI, not just
 // the pure classifier. Retained deferred qualification must stay deferred.
 await writeFile(join(dir,'tests/fast-fixture.test.js'),(await readFile(join(dir,'tests/fast-fixture.test.js'),'utf8'))+"test('new appended success',()=>assert.equal(2,2));\n");catalog.suites[0].fast.push('new appended success');await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));git('add','tests/fast-fixture.test.js','scripts/development/native-fast-catalog.json');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','routine appended test');const next=git('rev-parse','HEAD');env.GITHUB_SHA=next;await writeFile(join(dir,'event.json'),JSON.stringify({before:source,after:next,ref:event.ref,head_commit:{id:next,message:'routine appended test'}}));run(['plan','append-plan.json']);const appended=JSON.parse(await readFile(join(dir,'append-plan.json')));assert.equal(appended.mode,'fast');assert.deepEqual(appended.selections[0].titles,['selected success','new appended success']);run(['run','append-plan.json','append-node.json']);run(['verify','append-plan.json','append-node.json','none','append-evidence.json']);assert.equal(JSON.parse(await readFile(join(dir,'append-evidence.json'))).passed,2);
 const addedFile='tests/native-routine-protocol.test.js';await writeFile(join(dir,addedFile),"import test from 'node:test';\ntest('new file positive',()=>{});\n");catalog.suites.push({file:addedFile,fast:['new file positive'],deferred:[]});await writeFile(join(dir,'scripts/development/native-fast-catalog.json'),JSON.stringify(catalog));const inventoryFile='scripts/development/native-successor-inventory.mjs',inventoryText=await readFile(join(dir,inventoryFile),'utf8'),inventoryMatch=inventoryText.match(/export const SUCCESSOR_NATIVE=Object\.freeze\(\[([\s\S]*?)\]\);/);assert(inventoryMatch);await writeFile(join(dir,inventoryFile),inventoryText.replace(inventoryMatch[1],inventoryMatch[1]+"  '"+addedFile+"',\n"));const weightsFile='scripts/development/native-node-weights-20261207.json',weights=JSON.parse(await readFile(join(dir,weightsFile),'utf8')),{proposeBalanced}=await import('../scripts/ci-node-timing.mjs');weights.files.push({file:addedFile,ms:1000,tests:1,basis:'conservative estimate'});weights.proposal=proposeBalanced(weights.files,2);await writeFile(join(dir,weightsFile),JSON.stringify(weights));git('add',addedFile,inventoryFile,weightsFile,'scripts/development/native-fast-catalog.json');git('-c','user.name=Fast test','-c','user.email=fast-test@example.invalid','commit','-qm','routine new registered test');const finalSource=git('rev-parse','HEAD');env.GITHUB_SHA=finalSource;await writeFile(join(dir,'event.json'),JSON.stringify({before:next,after:finalSource,ref:event.ref,head_commit:{id:finalSource,message:'routine new registered test'}}));run(['plan','addition-plan.json']);const addition=JSON.parse(await readFile(join(dir,'addition-plan.json')));assert.equal(addition.mode,'fast');assert(addition.selections.some(s=>s.file===addedFile));run(['run','addition-plan.json','addition-node.json']);run(['verify','addition-plan.json','addition-node.json','none','addition-evidence.json']);assert.equal(JSON.parse(await readFile(join(dir,'addition-evidence.json'))).passed,3);
 }finally{await rm(dir,{recursive:true,force:true});}
});

async function routineAdditionFixture(){
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs'),{proposeBalanced}=await import('../scripts/ci-node-timing.mjs');
 const catalogPath='scripts/development/native-fast-catalog.json',inventoryPath='scripts/development/native-successor-inventory.mjs',weightPath='scripts/development/native-node-weights-20261207.json',file='tests/native-routine-added.test.js',first='tests/native-fixture.test.js',second='tests/native-fixture-two.test.js',src=title=>"import test from 'node:test';\ntest('"+title+"',()=>{});\n";
 const catalog={version:1,baseline:[first],suites:[{file:first,fast:['existing'],deferred:[]},{file:second,fast:['second'],deferred:[]}]},weights={version:1,source:'b'.repeat(40),runId:'7',attempt:'1',shards:16,files:[{file:first,ms:10,tests:1,basis:'retained measured'},{file:second,ms:20,tests:1,basis:'retained measured'}]};weights.proposal=proposeBalanced(weights.files,2);
 const old={[catalogPath]:JSON.stringify(catalog),[inventoryPath]:"export const SUCCESSOR_NATIVE=Object.freeze([\n  '"+first+"',\n  '"+second+"',\n]);\n",[weightPath]:JSON.stringify(weights),[first]:src('existing'),[second]:src('second')},next={...old,[file]:src('new positive')};
 const current=structuredClone(catalog);current.suites.push({file,fast:['new positive'],deferred:[]});next[catalogPath]=JSON.stringify(current);next[inventoryPath]=old[inventoryPath].replace(']);',"  '"+file+"',\n]);");const fresh=structuredClone(weights);fresh.files.push({file,ms:100,tests:1,basis:'conservative estimate, not hosted measurement'});fresh.proposal=proposeBalanced(fresh.files,2);next[weightPath]=JSON.stringify(fresh);
 const base={source:'a'.repeat(40),before:'b'.repeat(40),runId:'42',attempt:'1',message:'routine addition',paths:[file,catalogPath,inventoryPath,weightPath],addedPaths:[file]},run=(files=next,overrides={})=>derivePushRoute({...base,catalog:JSON.parse(files[catalogPath]),read:p=>{assert(Object.hasOwn(files,p),p);return files[p];},readBefore:p=>{assert(Object.hasOwn(old,p),p);return old[p];},...overrides});return {run,old,next,base,file,first,catalogPath,inventoryPath,weightPath,proposeBalanced};
}
test('Routine test additions execute every new case and preserve exact retained inventory and timing metadata',async()=>{
 const f=await routineAdditionFixture(),r=f.run();assert.equal(r.mode,'fast');assert.equal(r.browser,false);assert.equal(r.qualification,false);assert.equal(r.currentProfiles,false);assert.deepEqual(r.selections.find(s=>s.file===f.file).titles,['new positive']);assert(r.selections.some(s=>s.file===f.first));
 for(const path of ['src/native/engine/world-archive.js','.github/workflows/native-successor.yml','scripts/development/unknown.mjs','package.json','src/native/waters/water-document.js'])assert.equal(f.run(f.next,{paths:[...f.base.paths,path]}).mode,'complete');
});
test('Routine test addition proof rejects removals, altered measurements, malformed proposals and unregistered coverage',async()=>{
 const f=await routineAdditionFixture();
 const mutations=[x=>{x[f.inventoryPath]+='// unrelated control change';},x=>{const w=JSON.parse(x[f.weightPath]);w.files[0].ms++;w.proposal=f.proposeBalanced(w.files,2);x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.shards=40;x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.proposal[0].ms++;x[f.weightPath]=JSON.stringify(w);},x=>{const w=JSON.parse(x[f.weightPath]);w.files.at(-1).tests=0;x[f.weightPath]=JSON.stringify(w);},x=>{const c=JSON.parse(x[f.catalogPath]);c.suites.pop();x[f.catalogPath]=JSON.stringify(c);},x=>{const c=JSON.parse(x[f.catalogPath]);c.suites[0].fast=[];c.suites[0].deferred=['existing'];x[f.catalogPath]=JSON.stringify(c);},x=>{x[f.file]+="test('unregistered',()=>{});\n";}];
 for(const mutate of mutations){const x={...f.next};mutate(x);assert.equal(f.run(x).mode,'complete');}
 assert.equal(f.run(f.next,{addedPaths:[]}).mode,'complete');assert.equal(f.run(f.next,{readBefore:null}).mode,'complete');assert.equal(f.run(f.next,{rangeComplete:false}).mode,'complete');assert.equal(f.run(f.next,{paths:f.base.paths.filter(p=>p!==f.weightPath)}).mode,'complete');
});
test('Appended cases stay focused only when old test bytes and explicit fast registrations are retained',async()=>{
 const f=await routineAdditionFixture(),files={...f.old};files[f.first]+="test('appended',()=>{});\n";const c=JSON.parse(files[f.catalogPath]);c.suites[0].fast.push('appended');files[f.catalogPath]=JSON.stringify(c);const options={paths:[f.first,f.catalogPath],addedPaths:[]};const r=f.run(files,options);assert.equal(r.mode,'fast');assert.deepEqual(r.selections.find(s=>s.file===f.first).titles,['existing','appended']);files[f.first]=files[f.first].replace("'existing'","'weakened'");assert.equal(f.run(files,options).mode,'complete');
});
test('Completed campaigns always escalate even for proven additive test-only pushes',async()=>{
 const f=await routineAdditionFixture();for(const message of ['[native-batch]','[native-activation]','[native-release]','[native-successor-full]'])assert.equal(f.run(f.next,{message}).mode,'complete');
});
test('Mounted Scout and full browser harnesses use the current published API contract and retain version rejection',()=>{
 const index=readFileSync(new URL('../docs/api/README.md',import.meta.url),'utf8'),version=index.match(/API (\d+\.\d+\.\d+)/)[1],manifest=JSON.parse(readFileSync(new URL('../docs/api/'+version+'/manifest.json',import.meta.url),'utf8'));
 assert.equal(manifest.apiVersion,version);const path="../../docs/api/"+version+"/manifest.json";
 const scout=readFileSync(new URL('../scripts/development/native-browser-scout.mjs',import.meta.url),'utf8'),full=readFileSync(new URL('../scripts/development/native-browser-qa.mjs',import.meta.url),'utf8');
 for(const [name,source]of [['Scout',scout],['full',full]])assert(source.includes("new URL('"+path+"',import.meta.url)"),name+' must load the published independent contract');
 assert(scout.includes('apiVersion:apiContract.apiVersion'));assert(scout.includes('assert.deepEqual(surface,'));assert(full.includes("a.apiVersion!=='"+version+"'"));
 const current={apiVersion:manifest.apiVersion,schemaVersion:manifest.schemaVersion,diagnosticVersion:manifest.diagnosticVersion,frozen:true,methods:true,capabilities:true};assert.throws(()=>assert.deepEqual({...current,apiVersion:'0.0.0'},current));
});

test('Royal Express measures browser work without hiding failures or mixing attempts',async()=>{
 const {browserClock,timingSummary}=await import('../scripts/development/royal-express-timing.mjs');
 const manifest={source:'a'.repeat(40),sha256:'b'.repeat(64)},env={GITHUB_RUN_ID:'55',GITHUB_RUN_ATTEMPT:'2'};
 const identity={...manifest,runId:'55',attempt:'2'};
 let ms=0;
 const clock=browserClock('law',manifest,env,()=>ms);
 ms+=4;
 assert.equal(await clock.measure('case','chromium',async()=>{ms+=6;return 42;}),42);
 await clock.measure('case','firefox',()=>{ms+=12;});
 ms+=3;
 const row=clock.report(true),lanes=Array.from({length:23},(_,i)=>'lane-'+i);
 const rows=lanes.map(lane=>({...row,lane}));
 const summary=timingSummary(rows,lanes,identity);
 assert.equal(summary.length,23);
 assert.equal(summary[0].otherMs,7);
 assert.deepEqual(summary[0].largest,{name:'case',engine:'firefox',durationMs:12,offsetMs:10,passed:true});
 const check=changed=>timingSummary([changed],['law'],identity);
 for(const override of [{attempt:'1'},{source:'c'.repeat(40)},{runId:'66'},{sha256:null},{groups:[]},{passed:false},{durationMs:21}])
  assert.throws(()=>check({...row,...override}));
 for(const override of [{durationMs:-1},{offsetMs:9},{engine:'chromium'},{engine:'unknown'},{name:null},{passed:false}])
  assert.throws(()=>check({...row,groups:[row.groups[0],{...row.groups[1],...override}]}));
 assert.throws(()=>timingSummary(rows.slice(1),lanes,identity));
 assert.throws(()=>timingSummary([row,row],['law','law'],identity));
 const error=new Error('original failure');
 await assert.rejects(clock.measure('negative','both',async()=>{ms++;throw error;}),e=>e===error);
 assert.equal(clock.report(false).groups.at(-1).passed,false);
 assert.throws(()=>check(clock.report(true)));
});

test('Royal Express keeps every browser group and rejects missing duplicate or misplaced evidence',async()=>{
 const {canvasAssignments,canvasLane,canvasTimingName,scheduledReceipts,verifyScheduledFiles}=await import('../scripts/development/royal-express-schedule.mjs');
 const {currentBrowserLanes}=await import('../scripts/development/native-current-evidence.mjs');
 const {IMAGERY_2K_LANES:imagery}=await import('../scripts/development/royal-imagery-browser.mjs');
 const lanes=currentBrowserLanes(),tasks=scheduledReceipts(imagery);
 const rows=readFileSync(new URL('../docs/development/metrics/royal-express-re02.csv',import.meta.url),'utf8')
  .trim().split('\n').slice(1).map(line=>line.split(','));
 assert.equal(rows.length,177);
 assert.equal(rows.filter(r=>r[0]!==r[5]).length,41);
 for(const col of [0,5]){
  assert.deepEqual([...new Set(rows.map(r=>r[col]))].sort(),[...lanes].sort());
  assert.equal(new Set(rows.map(r=>[r[col],r[1],r[2]].join('/'))).size,177);
 }
 assert.equal(canvasAssignments().length,74);
 assert.equal(imagery.length,6);
 assert.equal(new Set(imagery.map(t=>t.lane)).size,6);
 for(const t of imagery)assert.match(t.lane,/^palette-rp10-(chromium|firefox)-(village|connected|sparse|irregular)$/);
 // Compare the new producers with the frozen RE-01 inventory, including
 // the imagery session whose engine differs from its receiving worker.
 const reference=rows.filter(r=>r[3]).map(([,engine,group,file,,lane])=>({engine,group,file,lane}));
 assert.equal(reference.length,80);
 // Keep the RE-02 ledger frozen. Exactly four supplement locations change.
 for(const [engine,id,from,to] of [
  ['firefox','08d','irregular','supplement'],['firefox','08e','connected','sparse'],
  ['firefox','09b2','supplement','sparse'],['chromium','09b2','supplement','sparse']
 ]){
  const row=reference.find(r=>r.file==='royal-canvas-rcv'+id+'-'+engine+'-supplement.json');
  const prefix='palette-rp10-'+engine+'-';
  assert.equal(row.lane,prefix+from);
  row.lane=prefix+to;
 }
 const updated=rows.map(r=>{
  const task=tasks.find(t=>t.file===r[3]);
  const name=task?.id?canvasTimingName(task):r[2];
  assert.equal(name,r[2]+(r[3].endsWith('-supplement.json')?'-supplement':''));
  return [task?.lane??r[5],r[1],name].join('/');
 });
 assert.equal(new Set(updated).size,177);
 for(const t of tasks){
  const group=t.layout?'qualifyImagery2kBrowser':t.id==='05'?'rcv05RoadWitness':'qualifyRcv'+t.id;
  assert.deepEqual(reference.find(r=>r.file===t.file),{engine:t.engine,group,file:t.file,lane:t.lane});
  if(t.id)assert(t.lane.includes(t.engine));
 }
 verifyScheduledFiles(reference,imagery);
 for(const t of reference){
  const rest=reference.filter(r=>r!==t);
  assert.throws(()=>verifyScheduledFiles(rest,imagery));
  assert.throws(()=>verifyScheduledFiles([...reference,t],imagery));
  assert.throws(()=>verifyScheduledFiles([...rest,{...t,lane:'scout'}],imagery));
 }
 assert.throws(()=>canvasLane('09b1','unknown','law'));
 assert.throws(()=>canvasLane('09b1','firefox','unknown'));
 assert.throws(()=>canvasLane('05','firefox','supplement'));
});

test('Swift Messenger scopes reviewed browser changes and preserves broad and completed checks',async()=>{
 const {derivePushRoute}=await import('../scripts/development/native-push-routing.mjs');
 const {fastBrowserScope}=await import('../scripts/development/native-fast-scope.mjs');
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const catalog=JSON.parse(read('scripts/development/native-fast-catalog.json'));
 const route=(paths,message='ordinary')=>derivePushRoute({source:'a'.repeat(40),before:'b'.repeat(40),
  runId:'12',attempt:'1',message,paths,read,catalog});
 const ui=id=>'src/native/preview-'+id+'.js';
 const paths=['docs/note.md',ui('water'),ui('preferences'),ui('tools'),ui('palette')];
 const p=route(paths);
 assert.equal(p.mode,'fast');
 assert.equal(p.browser,true);
 assert.equal(p.qualification,false);
 assert.deepEqual(p.browserScope,{mode:'focused',profiles:['controls','palette','water']});
 assert.deepEqual(route([...paths].reverse()).browserScope,p.browserScope);
 assert.deepEqual(route([ui('theme-update-editor')]).browserScope.profiles,['09c3a']);
 assert.deepEqual(route([ui('assets')]).browserScope.profiles,['stamps']);
 for(const extra of [ui('app'),ui('assets'),'src/native/world-geometry.js']){
  assert.deepEqual(route([...paths,extra]).browserScope,{mode:'scout',profiles:[]});
 }
 assert.equal(route(['docs/note.md']).browserScope,null);
 assert.equal(route([ui('unknown')]).mode,'complete');
 assert.equal(route([...paths,'src/native/engine/preview-host.js']).mode,'complete');
 assert.equal(route([...paths,'.github/workflows/native-fast.yml']).mode,'complete');
 for(const marker of ['[native-batch]','[native-activation]','[native-release]','[native-successor-full]'])
  assert.equal(route(paths,marker).mode,'complete');
 const workflow=read('.github/workflows/native-fast.yml');
 assert(workflow.includes('native-fast.mjs browser fast-route/native-fast-plan.json'));
 assert(!workflow.includes('run: node scripts/development/native-browser-scout.mjs'));
 assert(read('scripts/development/native-fast-browser.mjs').includes("new URL('../../docs/api/0.72.0/manifest.json',import.meta.url)"));
 assert.equal(fastBrowserScope(['tests/one.test.js']),null);
});

test('Swift Messenger rejects incomplete cross-run or substituted offline evidence',async()=>{
 const {prepareFastFeatures}=await import('../scripts/development/native-fast-features.mjs');
 const {verifyFastEvidence}=await import('../scripts/development/native-fast.mjs');
 const {resolve}=await import('node:path');
 const file='tests/native-browser-tiers.test.js',source='a'.repeat(40),manifest={source,sha256:'b'.repeat(64)};
 const identity={source,runId:'42',attempt:'1'},plan={...identity,mode:'fast',qualification:false,browser:true,
  paths:['src/native/preview-preferences.js'],browserScope:{mode:'focused',profiles:['controls']},
  selections:[{file,titles:['selected']}]};
 const node={...identity,version:1,kind:'native-fast-checks',qualification:false,manifest,plan,passed:1,
  events:[{event:'test:pass',file:resolve(file),name:'selected',nesting:0,skip:false,todo:false}]};
 const engines=['chromium','firefox'],browser={...identity,version:1,mode:'focused',tier:'fast',qualification:false,
  paths:plan.paths,manifest,results:engines.map(engine=>({engine,...Object.fromEntries(SCOUT_WITNESSES.map(k=>[k,true]))})),
  representativeRotation:engines.map(browser=>({browser,trials:rotationCases('scout').map(t=>({...t,accepted:true}))})),
  features:engines.map(engine=>({engine,profile:'controls',receipt:{selection:true,staleRejected:true,shortcut:true,rebound:true}}))};
 const checks=await prepareFastFeatures(plan);
 const verify=b=>verifyFastEvidence(plan,node,b,manifest,checks);
 assert.equal(verify(browser).qualification,false);
 for(const mutate of [b=>b.features.pop(),b=>b.features.reverse(),b=>b.features.push(b.features[0]),
  b=>b.features[0].receipt.rebound=false,b=>b.features[1].profile='water',b=>b.results[0].offline=false,
  b=>b.results.pop(),b=>b.representativeRotation[0].trials[0].accepted=false,b=>b.qualification=true,
  b=>b.mode='scout',b=>b.source='c'.repeat(40),b=>b.runId='99',b=>b.attempt='2',
  b=>b.manifest.sha256='0'.repeat(64),b=>b.paths=[]]){
  const changed=structuredClone(browser);
  mutate(changed);
  assert.throws(()=>verify(changed));
 }
 await assert.rejects(prepareFastFeatures({...plan,paths:['src/native/preview-app.js']}));
 const broad={...plan,paths:['src/native/preview-app.js'],browserScope:{mode:'scout',profiles:[]}};
 assert.throws(()=>verifyFastEvidence(broad,{...node,plan:broad},browser,manifest,new Map()));
});

test('Swift Messenger reports portable test paths without accepting a foreign file of the same name',async()=>{
 const {default:report}=await import('../scripts/development/native-fast-reporter.mjs');
 const {verifyFastTestEvents}=await import('../scripts/development/native-fast.mjs');
 const {resolve}=await import('node:path');
 const file='tests/native-browser-tiers.test.js',plan={mode:'fast',qualification:false,selections:[{file,titles:['selected']}]};
 const rows=[];
 for await(const line of report([resolve(file),resolve('../elsewhere',file)].map(path=>({
  type:'test:pass',data:{file:path,name:'selected'}
 }))))rows.push(JSON.parse(line));
 assert.equal(rows[0].file,file);
 assert.equal(verifyFastTestEvents(plan,[rows[0]]),1);
 assert.throws(()=>verifyFastTestEvents(plan,[rows[1]]),/Foreign fast test file/);
});

test('Frugal Steward requires references to finish successfully and rejects missing or failed workers',async()=>{
 const {Worker}=await import('node:worker_threads');
 const {referenceResult,buildCurrentReference}=await import('../scripts/development/native-current-references.mjs');
 const run=source=>referenceResult(new Worker(source,{eval:true}),'test');
 assert.deepEqual(await run("require('node:worker_threads').parentPort.postMessage({hash:'expected'});"),{hash:'expected'});
 await assert.rejects(run('process.exit(0);'),/without a result/);
 await assert.rejects(run("require('node:worker_threads').parentPort.postMessage({hash:'expected'});process.exit(1);"),/without a result/);
 await assert.rejects(run("throw Error('reference failed');"),/reference failed/);
 await assert.rejects(buildCurrentReference('unknown'),/Unknown reference task/);
 const worker=new Worker(new URL('../scripts/development/native-current-references.mjs',import.meta.url),{workerData:{kind:'native-current-reference-v1',task:'unknown'}});
 await assert.rejects(referenceResult(worker,'unknown'),/Unknown reference task/);
});

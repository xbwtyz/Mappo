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

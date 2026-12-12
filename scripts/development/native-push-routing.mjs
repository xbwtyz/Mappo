import {fastBrowserScope} from './native-fast-scope.mjs';
// Draft scheduling only. Fast evidence never earns native qualification credit.
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,posix} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {validateBalancedManifest} from '../ci-node-timing.mjs';
export const BATCH_MARKERS=Object.freeze(['[native-batch]','[native-activation]','[native-release]']);
const legacy=['[native-successor-scout]','[native-successor-full]','[native-inactive-two-k]','[royal-coronation]','[royal-budget-f]','[native-inactive-f]'];
const hash=s=>createHash('sha256').update(s).digest('hex');
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/.test(s)&&!/^0+$/.test(s);
const safe=p=>typeof p==='string'&&p.length>0&&!p.startsWith('/')&&!p.includes('\\')&&!p.split('/').some(s=>s==='..'||s==='.'||!s);
export function completeQualificationRequested(message){assert.equal(typeof message,'string');const allowed=[...BATCH_MARKERS,...legacy],requests=[...message.matchAll(/\[(?:native-(?:batch|activation|release|successor|inactive)[^\]]*|royal-(?:coronation|budget-f)[^\]]*)\]/g)].map(m=>m[0]);assert(requests.every(m=>allowed.includes(m)),'Unknown qualification marker');assert(requests.filter(m=>m.startsWith('[native-successor-')).length<=1,'Ambiguous successor request');return requests.length>0;}
export function completeCurrentProfiles(message){assert.equal(typeof message,'string');return BATCH_MARKERS.some(m=>message.includes(m));}
export function parseChangedPaths(text){
 const fields=text.split('\0');assert.equal(fields.pop(),'');const paths=[];for(let i=0;i<fields.length;){const status=fields[i++];assert(/^(?:[AMDT]|[RC]\d+)$/.test(status),'Unknown Git change status');const count=/^[RC]/.test(status)?2:1;for(let k=0;k<count;k++){const p=fields[i++];assert(safe(p),'Unsafe changed path');paths.push(p);}}return [...new Set(paths)].sort();
}
export function registeredTitles(source){
 const rows=[...source.matchAll(/^test\('((?:\\.|[^'])*)'/gm)];assert.equal(rows.length,[...source.matchAll(/^test\(/gm)].length,'Unclassified test registration');return rows.map(m=>m[1].replaceAll("\\'","'"));
}
function dependencies(file,read,seen=new Set()){
 if(seen.has(file))return seen;seen.add(file);const source=read(file);const imports=[...source.matchAll(/(?:^|(?<=;))\s*import\s*(?:[^;]+?\bfrom\s*)?['"]([^'"]+)['"]\s*;?/gm)];assert.equal(imports.length,[...source.matchAll(/(?:^|(?<=;))\s*import\b/gm)].length,'Unsupported static dependency');for(const m of imports){if(!m[1].startsWith('.'))continue;const p=posix.normalize(posix.join(posix.dirname(file),m[1]));assert(safe(p));dependencies(p,read,seen);}return seen;
}
const ROUTINE_METADATA=Object.freeze(['scripts/development/native-fast-catalog.json','scripts/development/native-successor-inventory.mjs','scripts/development/native-node-weights-20261207.json']);
// Explicit additive registrations only. Never a blanket scripts/test exemption.
// Compare immutable before blobs, not a user-supplied claim in a marker.
function routineTestAddition({paths,addedPaths,read,readBefore,catalog}){
 if(typeof readBefore!=='function'||!paths.includes(ROUTINE_METADATA[0]))return null;
 try{
  const prior=JSON.parse(readBefore(ROUTINE_METADATA[0])),oldByFile=new Map(prior.suites.map(s=>[s.file,s])),current=new Map(catalog.suites.map(s=>[s.file,s]));
  assert.equal(oldByFile.size,prior.suites.length);assert.equal(current.size,catalog.suites.length);
  const {suites:oldSuites,...oldMeta}=prior,{suites:newSuites,...newMeta}=catalog;assert.deepEqual(newMeta,oldMeta);
  const additions=new Map(),newFiles=[];
  for(const entry of catalog.suites){
   const old=oldByFile.get(entry.file),source=read(entry.file),titles=registeredTitles(source);assert.equal(new Set(titles).size,titles.length);
   if(!old){
    assert(/^tests\/native-[a-z0-9-]+\.test\.js$/.test(entry.file));
    assert(addedPaths.includes(entry.file)&&paths.includes(entry.file));assert(titles.length);assert.deepEqual(entry,{file:entry.file,fast:titles,deferred:[]});
    additions.set(entry.file,titles);newFiles.push(entry.file);
   }else if(!isDeepStrictEqual(entry,old)){
    assert(paths.includes(entry.file)&&!addedPaths.includes(entry.file));const before=readBefore(entry.file);assert(source.startsWith(before),'Existing test bytes changed');assert(source.slice(before.length).trimStart().startsWith("test('"));
    const oldTitles=registeredTitles(before),extra=titles.slice(oldTitles.length);assert(extra.length);assert.deepEqual(titles.slice(0,oldTitles.length),oldTitles);assert.deepEqual(entry,{...old,fast:[...old.fast,...extra]});additions.set(entry.file,extra);
   }
  }
  for(const old of prior.suites)assert(current.has(old.file),'Removed catalog suite');assert(additions.size);
  const permitted=new Set([ROUTINE_METADATA[0]]);
  if(newFiles.length){
   for(const path of ROUTINE_METADATA.slice(1))assert(paths.includes(path),'Missing full registration metadata');
   const path=ROUTINE_METADATA[1],old=readBefore(path),next=read(path),match=next.match(/export const SUCCESSOR_NATIVE=Object\.freeze\(\[([\s\S]*?)\]\);/);assert(match);
   let body=match[1];for(const file of newFiles){const line="  '"+file+"',\n";assert.equal(body.split(line).length,2);body=body.replace(line,'');}
   assert.equal(next.replace(match[1],body),old,'Inventory changed beyond new registrations');permitted.add(path);
   const weightPath=ROUTINE_METADATA[2],previous=JSON.parse(readBefore(weightPath)),weights=JSON.parse(read(weightPath)),oldRows=new Map(previous.files.map(r=>[r.file,r])),rows=new Map(weights.files.map(r=>[r.file,r]));assert.equal(rows.size,weights.files.length);
   const {files:pf,proposal:pp,...pm}=previous,{files:wf,proposal:wp,...wm}=weights;assert.deepEqual(wm,pm);
   for(const row of previous.files)assert.deepEqual(rows.get(row.file),row,'Existing timing row changed');
   assert.deepEqual(weights.files.filter(r=>!oldRows.has(r.file)).map(r=>r.file).sort(),[...newFiles].sort());
   for(const file of newFiles){const r=rows.get(file);assert.deepEqual(Object.keys(r).sort(),['basis','file','ms','tests']);assert(r.ms>0&&Number.isFinite(r.ms));assert.equal(r.tests,additions.get(file).length);assert(typeof r.basis==='string'&&/estimate/i.test(r.basis));}
   validateBalancedManifest(weights,weights.files.map(r=>r.file));permitted.add(weightPath);
  }
  // A case-only addition cannot sneak unrelated inventory/weight edits in.
  for(const p of paths){if(ROUTINE_METADATA.includes(p))assert(permitted.has(p));if(p.startsWith('tests/'))assert(additions.has(p),'Changed existing test outside additive registration');}
  return {permitted,files:[...additions.keys()]};
 }catch{return null;}
}
// Reviewed UI/evidence routing: no engine, API grammar or workflow exceptions.
function routineStampUiUpdate({paths,read,readBefore,catalog}){
 if(typeof readBefore!=='function'||!paths.includes('src/native/preview-assets.js'))return null;
 const catalogPath='scripts/development/native-fast-catalog.json',router='scripts/development/native-push-routing.mjs',producer='scripts/development/royal-assets-browser.mjs',files=['tests/native-assets.test.js','tests/native-current-engine.test.js'];
 const permitted=new Set([catalogPath,producer,'docs/api/0.51.0/quickstart.md','docs/api/0.51.0/reference.md']);
 try{
  if(paths.includes(router)){assert.equal(hash(readBefore(router)),'1da12a2fda454588665cff5828ae4a4a11172587db787578098cd227c2e20f02');permitted.add(router);}
  for(const p of paths)assert(permitted.has(p)||p==='src/native/preview-assets.js'||files.includes(p)||p==='tests/native-browser-tiers.test.js'||p.startsWith('docs/')&&!p.startsWith('docs/api/'));
  const prior=JSON.parse(readBefore(catalogPath)),{uiModules:oldUi,suites:oldSuites,...oldMeta}=prior,{uiModules:newUi,suites:newSuites,...newMeta}=catalog;assert.deepEqual(newMeta,oldMeta);assert.deepEqual([...new Set(newUi)].sort(),[...new Set([...oldUi,'src/native/preview-assets.js'])].sort());assert.equal(new Set(newUi).size,newUi.length);
  const byFile=new Map(newSuites.map(r=>[r.file,r]));assert.equal(byFile.size,newSuites.length);for(const row of oldSuites)assert.deepEqual(byFile.get(row.file),row);
  for(const row of newSuites.filter(r=>!oldSuites.some(o=>o.file===r.file))){assert(files.includes(row.file));assert.deepEqual(registeredTitles(read(row.file)),registeredTitles(readBefore(row.file)));assert.deepEqual([...row.fast,...row.deferred].sort(),registeredTitles(read(row.file)).sort());}
  for(const file of files)assert(byFile.has(file));return {permitted,files,kind:'stamp-ui'};
 }catch{return null;}
}
export function derivePushRoute({source,before,runId,attempt,message,paths,rangeComplete=true,catalog,read,readBefore=null,addedPaths=[]}){
 assert(sha(source));assert(typeof runId==='string'&&/^[1-9]\d*$/.test(runId));assert(typeof attempt==='string'&&/^[1-9]\d*$/.test(attempt));assert.equal(typeof message,'string');assert(Array.isArray(paths)&&paths.every(safe));assert.equal(typeof read,'function');assert.equal(catalog.version,1);const changed=[...new Set(paths)].sort(),base={version:1,kind:'native-push-route',source,before,runId,attempt,paths:changed,qualification:false},complete=reason=>({...base,mode:'complete',currentProfiles:!message.includes('[native-successor-full]'),reason,browser:false,selections:[]});
 if(completeQualificationRequested(message))return complete('explicit completed-batch or qualification request');
 if(!rangeComplete||!sha(before))return complete('missing or non-ancestral push comparison');
 const routine=routineTestAddition({paths:changed,addedPaths,read,readBefore,catalog})??routineStampUiUpdate({paths:changed,read,readBefore,catalog});
 const suites=[];try{for(const entry of catalog.suites){assert(safe(entry.file));const src=read(entry.file),actual=registeredTitles(src),accounted=[...entry.fast,...entry.deferred];assert.equal(new Set(accounted).size,accounted.length);assert.deepEqual([...actual].sort(),[...accounted].sort(),'Catalog does not account for every registration');suites.push({...entry,dependencies:dependencies(entry.file,read),sha256:hash(src)});}}catch{return complete('unknown test registration or dependency');}
 const byFile=new Map(suites.map(s=>[s.file,s])),selected=new Set([...catalog.baseline,...(routine?.files??[])]),runtime=[];
 for(const p of changed){
  if(routine?.permitted.has(p))continue;
  if(p.startsWith('docs/api/')||p==='AGENTS.md'||p==='package.json'||p==='package-lock.json'||p.startsWith('.github/')||p.startsWith('scripts/')||p.startsWith('src/native/inactive-')||p.startsWith('src/native/engine/')||/^src\/native\/(?:preview-host|world-primitives|world-structure|world-archive|world-authority|public-api|version|package)\./.test(p))return complete('sensitive integration, contract, release or CI change: '+p);
  if(p.startsWith('docs/')||/^(?:README|CHANGELOG|LICENSE)(?:\.[^/]*)?$/.test(p))continue;
  if(p.startsWith('tests/')){if(!byFile.has(p))return complete('changed test outside reviewed fast catalog: '+p);selected.add(p);continue;}
  if(/^src\/native\/[a-z0-9-]+\.js$/.test(p)){
   if(p.includes('/preview-')&&!catalog.uiModules?.includes(p))return complete('unclassified UI module: '+p);
   const relevant=suites.filter(s=>s.dependencies.has(p));if(p.includes('/preview-'))for(const s of suites.filter(s=>/^tests\/native-(?:preview|editor|workbench)/.test(s.file)))selected.add(s.file);
   if(!relevant.length&&!p.includes('/preview-'))return complete('runtime dependency without fast coverage: '+p);for(const s of relevant)selected.add(s.file);runtime.push(p);continue;
  }
  return complete('unclassified changed path: '+p);
 }
 assert([...selected].every(p=>byFile.has(p)));const selections=[...selected].sort().map(file=>{const s=byFile.get(file);return {file,sha256:s.sha256,titles:s.fast};});assert(selections.length&&selections.every(s=>s.titles.length));return {...base,mode:'fast',currentProfiles:false,reason:routine?.kind==='stamp-ui'?'reviewed stamp UI and exact evidence cohorts':routine?'additive registered tests with unchanged retained cases and scheduling evidence':'reviewed change-relevant unit cohorts',browser:runtime.length>0,browserScope:fastBrowserScope(runtime),selections,catalogSha256:hash(JSON.stringify(catalog)),qualification:false};
}
export function inspectPushRoute(env=process.env,root=process.cwd()){
 assert.equal(env.GITHUB_EVENT_NAME,'push');assert.equal(env.GITHUB_REF_NAME,'feature/new-world-native-foundation');const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8')),git=args=>execFileSync('git',['-c','safe.directory='+resolve(root),...args],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();assert.equal(event.after,env.GITHUB_SHA);assert.equal(event.ref,'refs/heads/feature/new-world-native-foundation');assert.equal(git(['rev-parse','HEAD']),env.GITHUB_SHA);assert.equal(event.head_commit.id,env.GITHUB_SHA);const message=git(['show','-s','--format=%B','HEAD']);assert.equal(message.trim(),event.head_commit.message.trim());let rangeComplete=sha(event.before),paths=[];
 if(rangeComplete)try{git(['merge-base','--is-ancestor',event.before,env.GITHUB_SHA]);paths=parseChangedPaths(execFileSync('git',['-c','safe.directory='+resolve(root),'diff','--name-status','-z','--find-renames',event.before,env.GITHUB_SHA],{cwd:root,encoding:'utf8'}));}catch{rangeComplete=false;}
 const read=p=>{assert(safe(p));assert(realpathSync(resolve(root,p)).startsWith(realpathSync(root)+'/'),'Escaped route dependency');assert(lstatSync(resolve(root,p)).isFile(),'Non-file route dependency');return readFileSync(resolve(root,p),'utf8');},catalog=JSON.parse(read('scripts/development/native-fast-catalog.json'));const readBefore=p=>{assert(safe(p));const row=git(['ls-tree',event.before,'--',p]);assert(/^100644 blob [a-f0-9]{40}\t/.test(row),'Before metadata is not a regular tracked blob');return execFileSync('git',['-c','safe.directory='+resolve(root),'show',event.before+':'+p],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']});};let addedPaths=[];if(rangeComplete)try{addedPaths=git(['diff','--name-only','--diff-filter=A','-z',event.before,env.GITHUB_SHA]).split('\0').filter(Boolean);}catch{rangeComplete=false;}return derivePushRoute({source:env.GITHUB_SHA,before:event.before,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,message,paths,rangeComplete,catalog,read,readBefore,addedPaths});
}

export function currentProfilesRequested(env=process.env){return inspectPushRoute(env).currentProfiles===true;}

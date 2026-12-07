// Draft scheduling only. Fast evidence never earns native qualification credit.
import assert from 'node:assert/strict';
import {readFileSync,lstatSync,realpathSync} from 'node:fs';
import {resolve,dirname,posix} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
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
export function derivePushRoute({source,before,runId,attempt,message,paths,rangeComplete=true,catalog,read}){
 assert(sha(source));assert(typeof runId==='string'&&/^[1-9]\d*$/.test(runId));assert(typeof attempt==='string'&&/^[1-9]\d*$/.test(attempt));assert.equal(typeof message,'string');assert(Array.isArray(paths)&&paths.every(safe));assert.equal(typeof read,'function');assert.equal(catalog.version,1);const changed=[...new Set(paths)].sort(),base={version:1,kind:'native-push-route',source,before,runId,attempt,paths:changed,qualification:false},complete=reason=>({...base,mode:'complete',currentProfiles:!message.includes('[native-successor-full]'),reason,browser:false,selections:[]});
 if(completeQualificationRequested(message))return complete('explicit completed-batch or qualification request');
 if(!rangeComplete||!sha(before))return complete('missing or non-ancestral push comparison');
 const suites=[];try{for(const entry of catalog.suites){assert(safe(entry.file));const src=read(entry.file),actual=registeredTitles(src),accounted=[...entry.fast,...entry.deferred];assert.equal(new Set(accounted).size,accounted.length);assert.deepEqual([...actual].sort(),[...accounted].sort(),'Catalog does not account for every registration');suites.push({...entry,dependencies:dependencies(entry.file,read),sha256:hash(src)});}}catch{return complete('unknown test registration or dependency');}
 const byFile=new Map(suites.map(s=>[s.file,s])),selected=new Set(catalog.baseline),runtime=[];
 for(const p of changed){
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
 assert([...selected].every(p=>byFile.has(p)));const selections=[...selected].sort().map(file=>{const s=byFile.get(file);return {file,sha256:s.sha256,titles:s.fast};});assert(selections.length&&selections.every(s=>s.titles.length));return {...base,mode:'fast',currentProfiles:false,reason:'reviewed change-relevant unit cohorts',browser:runtime.length>0,selections,catalogSha256:hash(JSON.stringify(catalog)),qualification:false};
}
export function inspectPushRoute(env=process.env,root=process.cwd()){
 assert.equal(env.GITHUB_EVENT_NAME,'push');assert.equal(env.GITHUB_REF_NAME,'feature/new-world-native-foundation');const event=JSON.parse(readFileSync(env.GITHUB_EVENT_PATH,'utf8')),git=args=>execFileSync('git',['-c','safe.directory='+resolve(root),...args],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();assert.equal(event.after,env.GITHUB_SHA);assert.equal(event.ref,'refs/heads/feature/new-world-native-foundation');assert.equal(git(['rev-parse','HEAD']),env.GITHUB_SHA);assert.equal(event.head_commit.id,env.GITHUB_SHA);const message=git(['show','-s','--format=%B','HEAD']);assert.equal(message.trim(),event.head_commit.message.trim());let rangeComplete=sha(event.before),paths=[];
 if(rangeComplete)try{git(['merge-base','--is-ancestor',event.before,env.GITHUB_SHA]);paths=parseChangedPaths(execFileSync('git',['-c','safe.directory='+resolve(root),'diff','--name-status','-z','--find-renames',event.before,env.GITHUB_SHA],{cwd:root,encoding:'utf8'}));}catch{rangeComplete=false;}
 const read=p=>{assert(safe(p));assert(realpathSync(resolve(root,p)).startsWith(realpathSync(root)+'/'),'Escaped route dependency');assert(lstatSync(resolve(root,p)).isFile(),'Non-file route dependency');return readFileSync(resolve(root,p),'utf8');},catalog=JSON.parse(read('scripts/development/native-fast-catalog.json'));return derivePushRoute({source:env.GITHUB_SHA,before:event.before,runId:env.GITHUB_RUN_ID,attempt:env.GITHUB_RUN_ATTEMPT,message,paths,rangeComplete,catalog,read});
}

export function currentProfilesRequested(env=process.env){return inspectPushRoute(env).currentProfiles===true;}

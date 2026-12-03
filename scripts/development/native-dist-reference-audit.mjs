// HK-05B1: read-only exact-tree literal reference inventory, not deletion authority.
import {spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {LEGACY_ANCHOR,LEGACY_TREE} from './native-successor-inventory.mjs';

export const CENSUS_SOURCE='c919bb585125e1cbeed28783fabeb0ab2c0dac4b';
const protectedNames=new Set(['mappo-0.3.0.html','mappo-0.1-dev.3e6.html']);
export function git(args,{allowNoMatch=false}={}){
 const p=spawnSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024,timeout:90000});
 if(p.error||!(p.status===0||(allowNoMatch&&p.status===1)))throw Error('Reference audit git command failed: '+args[0]);
 return p.stdout;
}
function entries(ref){
 return git(['ls-tree','-r','-l','-z',ref,'--','dist']).split('\0').filter(Boolean).map(row=>{
  const m=/^100644 blob ([a-f0-9]{40}) +(\d+)\tdist\/(mappo-[a-z0-9.-]+\.html)$/.exec(row);
  if(!m)throw Error('Unclassified historical distribution');
  return {name:m[3],sha:m[1],bytes:Number(m[2]),protected:protectedNames.has(m[3])};
 });
}
export function literalNames(text,names){
 const lower=text.toLowerCase();
 return names.filter(n=>lower.includes(n.toLowerCase()));
}
export function referenceClass(path){
 if(path==='index.html'||path.startsWith('dist/'))return 'generated';
 if(path.endsWith('.md')||path.startsWith('docs/'))return 'documentation-or-evidence';
 return 'potential-active-consumer';
}
export function grep(ref,args,paths=[]){
 const prefix=ref+':';
 return git(['grep','-I','-l','-z',...args,ref,'--',...paths],{allowNoMatch:true}).split('\0').filter(Boolean).map(p=>{
  if(!p.startsWith(prefix))throw Error('Unexpected git grep path identity');
  return p.slice(prefix.length);
 }).sort();
}
export function auditDistReferences(ref=CENSUS_SOURCE){
 if(!/^[a-f0-9]{40}$/.test(ref)||git(['rev-parse',ref+'^{commit}']).trim()!==ref)throw Error('Require exact commit');
 if(git(['rev-parse',LEGACY_ANCHOR+'^{tree}']).trim()!==LEGACY_TREE)throw Error('Archive tree identity mismatch');
 const rows=entries(ref),archive=new Map(entries(LEGACY_ANCHOR).map(x=>[x.name,x]));
 if(rows.length!==130||rows.filter(x=>x.protected).length!==2||rows.some(x=>archive.get(x.name)?.sha!==x.sha))throw Error('Distribution census mismatch');
 const names=rows.map(x=>x.name);
 const refs=new Map(names.map(n=>[n,[]]));
 const tmp=mkdtempSync(join(tmpdir(),'mappo-dist-audit-'));
 try{
  const patterns=join(tmp,'names.txt');writeFileSync(patterns,names.join('\n')+'\n');
  // Include generated outputs as a distinct class, and all tracked text, not just known consumers.
  const matches=grep(ref,['-i','-F','-f',patterns]);
  for(const path of matches){
   const found=literalNames(git(['show',ref+':'+path]),names);
   if(!found.length)throw Error('Unreconciled literal grep result');
   for(const name of found)refs.get(name).push({path,kind:referenceClass(path)});
  }
  // Dynamic/glob references are separate leads; literal absence does not establish safety.
  const generic=grep(ref,['-i','-E','dist[/\\\\]|mappo-.*html|APP_VERSION|BUILD_RETENTION_POLICY'],['scripts','tests','src','.github','package.json','AGENTS.md','README.md','index.template.html']);
  return {source:ref,archive:LEGACY_ANCHOR,matchedTextPaths:matches.length,generic,rows:rows.map(r=>({...r,references:refs.get(r.name)}))};
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
export function emitAudit(report){
 console.log('DIST_AUDIT_SUMMARY '+JSON.stringify({source:report.source,archive:report.archive,matchedTextPaths:report.matchedTextPaths,genericCount:report.generic.length,rows:report.rows.length,candidates:report.rows.filter(r=>!r.protected).length}));
 for(const path of report.generic)console.log('DIST_AUDIT_GENERIC '+JSON.stringify(path));
 for(const row of report.rows)console.log('DIST_AUDIT_ROW '+JSON.stringify(row));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)emitAudit(auditDistReferences(process.argv[2]??CENSUS_SOURCE));

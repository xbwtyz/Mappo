// HK-05B2: exact archival identity and literal reference leads, not retirement authority.
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {git,grep,literalNames} from './native-dist-reference-audit.mjs';
import {LEGACY_ANCHOR,LEGACY_TREE} from './native-successor-inventory.mjs';
export const RESEARCH_SOURCE='19fbf21aeb1087d37fb2cec1db2a918be57fa2f5';
function entries(ref){
 return git(['ls-tree','-r','-l','-z',ref,'--','docs/research']).split('\0').filter(Boolean).map(line=>{
  const m=/^100644 blob ([a-f0-9]{40}) +(\d+)\t(docs\/research\/(?:evidence\/[a-z0-9.-]+\.json|drafts\/[a-z0-9.-]+\.patch))$/.exec(line);
  if(!m)throw Error('Unknown research path');
  return {path:m[3],name:m[3].split('/').at(-1),sha:m[1],bytes:Number(m[2])};
 });
}
export function researchReferenceClass(path){
 if(path.startsWith('docs/research/'))return 'research-internal';
 if(path==='index.html'||path.startsWith('dist/'))return 'generated';
 if(path.endsWith('.md')||path.startsWith('docs/'))return 'documentation';
 return 'potential-active-consumer';
}
export function researchDisposition(refs){
 return ['potential-active-consumer','documentation','research-internal','generated'].find(k=>refs.some(r=>r.kind===k))??'no-literal-reference';
}
export function auditResearchReferences(ref=RESEARCH_SOURCE){
 if(!/^[a-f0-9]{40}$/.test(ref)||git(['rev-parse',ref+'^{commit}']).trim()!==ref)throw Error('Require exact commit');
 if(git(['rev-parse',LEGACY_ANCHOR+'^{tree}']).trim()!==LEGACY_TREE)throw Error('Archive identity mismatch');
 const rows=entries(ref),old=new Map(entries(LEGACY_ANCHOR).map(x=>[x.path,x]));
 const names=rows.map(x=>x.name);
 if(rows.length!==920||rows.filter(x=>x.path.endsWith('.json')).length!==919||new Set(names).size!==rows.length||rows.some(x=>old.get(x.path)?.sha!==x.sha))throw Error('Research census mismatch');
 const byName=new Map(rows.map(r=>[r.name,{...r,references:[]}]));
 const tmp=mkdtempSync(join(tmpdir(),'mappo-research-audit-'));
 try{
  const file=join(tmp,'patterns.txt');writeFileSync(file,names.join('\n')+'\n');
  const matches=grep(ref,['-i','-F','-f',file]);
  for(const path of matches){
   const found=literalNames(git(['show',ref+':'+path]),names);
   if(!found.length)throw Error('Unreconciled research match');
   for(const name of found){const row=byName.get(name);if(path!==row.path)row.references.push({path,kind:researchReferenceClass(path)});}
  }
  const generic=grep(ref,['-i','-E','docs[/\\\\]research|research[/\\\\](evidence|drafts)|evidencePath|validateArchiveEvidence'],['scripts','tests','src','.github','package.json','AGENTS.md','README.md','index.template.html']);
  const result=[...byName.values()].map(r=>({...r,disposition:researchDisposition(r.references)}));
  const groups={};
  for(const row of result){const g=groups[row.disposition]??={count:0,bytes:0};g.count++;g.bytes+=row.bytes;}
  return {source:ref,archive:LEGACY_ANCHOR,matchedTextPaths:matches.length,generic,groups,rows:result};
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
export function emitResearchAudit(r){
 console.log('RESEARCH_AUDIT_SUMMARY '+JSON.stringify({source:r.source,archive:r.archive,rows:r.rows.length,matchedTextPaths:r.matchedTextPaths,genericCount:r.generic.length,groups:r.groups}));
 for(const path of r.generic)console.log('RESEARCH_AUDIT_GENERIC '+JSON.stringify(path));
 for(const row of r.rows)console.log('RESEARCH_AUDIT_ROW '+JSON.stringify(row));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)emitResearchAudit(auditResearchReferences(process.argv[2]??RESEARCH_SOURCE));

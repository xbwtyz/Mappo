// RG-06: bounded draft security checks, not a complete vulnerability audit.
import {execFileSync,spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {LEGACY_ANCHOR} from './native-successor-inventory.mjs';

const patterns=[
 ['github-token',/\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{60,255})\b/],
 ['aws-access-key',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
 ['private-key',/-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
 ['stripe-live-secret',/\b(?:sk|rk)_live_[A-Za-z0-9]{20,}\b/],
 ['openai-project-key',/\bsk-proj-[A-Za-z0-9_-]{40,}/],
 ['slack-token',/\bxox[baprs]-[A-Za-z0-9-]{20,}/],
 ['resend-key',/\bre_[A-Za-z0-9]{8}_[A-Za-z0-9]{20,}\b/]
];
export function credentialKinds(text){
 if(typeof text!=='string')throw Error('Invalid secret scan input');
 return patterns.filter(([,re])=>re.test(text)).map(([kind])=>kind);
}
export function workflowFindings(text){
 const findings=[];
 const actions=[...text.matchAll(/^\s*(?:-\s*)?uses:\s*([^\s#]+)/gm)].map(m=>m[1]);
 if(!actions.length||actions.some(a=>!/^actions\/(?:checkout|setup-node|upload-artifact|download-artifact)@[a-f0-9]{40}$/.test(a)))findings.push('unapproved-action-reference');
 if([...text.matchAll(/^\s*image:\s*(\S+)/gm)].some(m=>!/@sha256:[a-f0-9]{64}$/.test(m[1])))findings.push('mutable-image');
 if(/^\s*pull_request_target\s*:/m.test(text))findings.push('privileged-pr-trigger');
 // Horizontal whitespace only: a block mapping starts on the next line.
 const permissions=[...text.matchAll(/^[ \t]*permissions:[ \t]*([^\r\n]*)/gm)];
 if(!permissions.length||permissions.some(m=>m[1].trim()!=='')||/^\s*[\w-]+:\s*(?:write|write-all)\s*(?:#.*)?$/m.test(text))findings.push('non-readonly-permissions');
 if(actions.filter(a=>a.startsWith('actions/checkout@')).length!==[...text.matchAll(/^\s*persist-credentials:\s*false\s*$/gm)].length)findings.push('checkout-credential-persistence');
 if(/^\s*run:.*\$\{\{\s*github\.event\./m.test(text))findings.push('direct-event-shell-expression');
 return findings;
}
export function auditCounts(report){
 const keys=['info','low','moderate','high','critical'];
 const v=report?.metadata?.vulnerabilities;
 if(report?.error||report?.auditReportVersion!==2||!v||keys.some(k=>!Number.isSafeInteger(v[k])||v[k]<0)||v.total!==keys.reduce((sum,k)=>sum+v[k],0))
  throw Error('Dependency audit unavailable or invalid');
 return Object.fromEntries([...keys,'total'].map(k=>[k,v[k]]));
}
const git=(args,opts={})=>execFileSync('git',args,{maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe'],...opts});
function main(){
 const source=git(['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 if(process.env.GITHUB_REF_NAME!=='feature/new-world-native-foundation'||source!==process.env.GITHUB_SHA)throw Error('Sentinel requires exact hosted draft checkout');
 git(['merge-base','--is-ancestor',LEGACY_ANCHOR,source]);
 const paths=git(['diff','--no-renames','--name-only','-z','--diff-filter=ACMRT',LEGACY_ANCHOR,source,'--'],{encoding:'utf8'}).split('\0').filter(Boolean);
 const secrets=[];let scanned=0,excluded=0;
 for(const path of paths){
  const spec=source+':'+path;
  const size=Number(git(['cat-file','-s',spec],{encoding:'utf8'}).trim());
  if(!Number.isSafeInteger(size)||size<0)throw Error('Invalid candidate blob size');
  const nameKinds=credentialKinds(path);
  if(nameKinds.length)secrets.push({path:'[redacted filename]',kinds:nameKinds});
  if(size>2*1024*1024){excluded++;continue;}
  const bytes=git(['show',spec]),text=bytes.toString('utf8');
  if(text.includes('\0')||text.includes('\ufffd')){excluded++;continue;}
  scanned++;
  const kinds=credentialKinds(text);
  if(kinds.length)secrets.push({path:nameKinds.length?'[redacted filename]':path,kinds});
 }
 const workflows=['ci.yml','native-preview.yml','native-successor.yml','native-security-sentinel.yml','royal-procession.yml','royal-inquisition.yml'];
 const policy=workflows.flatMap(name=>workflowFindings(readFileSync('.github/workflows/'+name,'utf8')).map(kind=>({workflow:name,kind})));
 console.log('NATIVE_SECURITY_LOCAL '+JSON.stringify({source,scanned,excluded,credentialFindings:secrets,workflowFindings:policy}));
 const audit=spawnSync('npm',['audit','--package-lock-only','--include=dev','--omit=optional','--ignore-scripts','--json','--audit-level=high','--registry=https://registry.npmjs.org/'],{cwd:'scripts/development/native-browser-deps',encoding:'utf8',timeout:90000,maxBuffer:4*1024*1024,stdio:['ignore','pipe','pipe']});
 let counts;
 try{
  if(audit.error||![0,1].includes(audit.status))throw Error('Audit command failed');
  counts=auditCounts(JSON.parse(audit.stdout));
  if((audit.status===1)!==(counts.high+counts.critical>0))throw Error('Inconsistent audit exit status');
 }catch{throw Error('Dependency audit unavailable or invalid (raw response withheld)');}
 console.log('NATIVE_SECURITY_DEPENDENCIES '+JSON.stringify({source,...counts}));
 if(secrets.length||policy.length||counts.high||counts.critical)throw Error('Security Sentinel requires remediation or owner-reviewed disposition');
 if(counts.total)console.warn('Security Sentinel: lower-severity dependency advisories require review');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{main();}catch{console.error('Security Sentinel failed; inspect redacted summaries and check audit availability.');process.exitCode=1;}
}

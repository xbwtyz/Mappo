import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {credentialKinds,workflowFindings,auditCounts} from '../scripts/development/native-security-sentinel.mjs';
import {plan,assignment,seedFor} from '../scripts/development/royal-inquisition-plan.mjs';
import {mutants} from '../scripts/development/royal-inquisition-mutants.mjs';
test('Royal Guard active draft workflow external actions and browser containers are immutable',()=>{
 const refs={"checkout":"11d5960a326750d5838078e36cf38b85af677262","setup-node":"49933ea5288caeca8642d1e84afbd3f7d6820020","upload-artifact":"ea165f8d65b6e75b540449e92b4886f43607fa02","download-artifact":"d3f86a106a0bac45b974a628896c90dbdf5c8093"};
 for(const name of ['ci.yml','native-preview.yml','native-successor.yml','native-security-sentinel.yml','royal-procession.yml','royal-inquisition.yml']){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  const actions=[...workflow.matchAll(/\buses:\s*([^\s#]+)/g)].map(m=>m[1]);
  assert(actions.length>0,name);
  for(const action of actions){
   const m=/^actions\/([^@]+)@([0-9a-f]{40})$/.exec(action);
   assert(m&&refs[m[1]]===m[2],name+': unreviewed action '+action);
  }
  const images=[...workflow.matchAll(/^\s*image:\s*(\S+)/gm)].map(m=>m[1]);
  assert.deepEqual(images,Array(['ci.yml','native-security-sentinel.yml'].includes(name)?0:name==='royal-inquisition.yml'?2:1).fill('mcr.microsoft.com/playwright:v1.56.1-noble@sha256:f1e7e01021efd65dd1a2c56064be399f3e4de00fd021ac561325f2bfbb2b837a'));
 }
});



test('Royal Guard every active CI setup-node step pins and verifies the exact toolchain',()=>{
 for(const [name,count] of [['native-preview.yml',2],['native-successor.yml',4],['native-security-sentinel.yml',1],['royal-procession.yml',1],['royal-inquisition.yml',4]]){
  const workflow=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.equal([...workflow.matchAll(/^\s*node-version:\s*'22\.23\.5'\s*$/gm)].length,count,name);
  assert.equal([...workflow.matchAll(/^\s*node-version:/gm)].length,count,name);
  const verified=[...workflow.matchAll(/node-version: '22\.23\.5'\n      - name: Verify qualified Node and npm toolchain\n        run: \|\n          test "\$\(node --version\)" = v22\.23\.5\n          test "\$\(npm --version\)" = 10\.9\.9/g)];
  assert.equal(verified.length,count,name);
 }
});



test('Royal Guard Sentinel recognizes credential patterns without emitting token values',()=>{
 const tokens=[['github-token','gh'+'p_'+'a'.repeat(36)],['aws-access-key','AK'+'IA'+'A'.repeat(16)],['private-key','-----BEGIN '+'PRIVATE KEY-----'],['stripe-live-secret','sk_'+'live_'+'a'.repeat(24)],['openai-project-key','sk-'+'proj-'+'a'.repeat(40)],['slack-token','xox'+'b-'+'a'.repeat(24)],['resend-key','re_'+'a'.repeat(8)+'_'+'b'.repeat(24)]];
 for(const [kind,token] of tokens)assert.deepEqual(credentialKinds(token),[kind]);
 assert.deepEqual(credentialKinds('ordinary documentation and a fake placeholder'),[]);
});

test('Royal Guard Sentinel checks active workflows and fails closed on malformed audit responses',()=>{
 for(const name of ['ci.yml','native-preview.yml','native-successor.yml','native-security-sentinel.yml','royal-procession.yml','royal-inquisition.yml']){
  const text=readFileSync(new URL('../.github/workflows/'+name,import.meta.url),'utf8');
  assert.deepEqual(workflowFindings(text),[],name);
  assert(workflowFindings(text.replace(/actions\/checkout@[a-f0-9]{40}/,'actions/checkout@v4')).includes('unapproved-action-reference'));
  assert(workflowFindings(text.replace('contents: read','contents: write')).includes('non-readonly-permissions'));
  assert(workflowFindings(text.replace('persist-credentials: false','persist-credentials: true')).includes('checkout-credential-persistence'));
 }
 // Block permission declarations must not consume the first read-only entry.
 const base=readFileSync(new URL('../.github/workflows/native-security-sentinel.yml',import.meta.url),'utf8');
 for(const prefix of ['permissions:\n','permissions:  \n','permissions:\r\n'])
  assert.deepEqual(workflowFindings(base.replace('permissions:\n',prefix)),[]);
 for(const value of ['write-all','read-all','{contents: write}','{}'])
  assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions: '+value)).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','permissions:\n  contents: write')).includes('non-readonly-permissions'));
 assert(workflowFindings(base.replace('permissions:\n  contents: read','')).includes('non-readonly-permissions'));
 const v={info:0,low:0,moderate:1,high:0,critical:0,total:1};
 const report={auditReportVersion:2,metadata:{vulnerabilities:v}};
 assert.deepEqual(auditCounts(report),v);
 for(const bad of [null,{}, {...report,error:{}},{...report,metadata:{vulnerabilities:{...v,total:0}}}])assert.throws(()=>auditCounts(bad));
});

test('PR 165 checks and manual gates follow the transferred repository',()=>{
 const workflow=name=>readFileSync(new URL('../.github/workflows/'+name+'.yml',import.meta.url),'utf8');
 const repo='Onyxiadust/Mappo';
 for(const name of ['native-fast','native-successor']){
  const text=workflow(name);
  assert(text.includes('gh api repos/'+repo+'/pulls/165 '));
  assert(text.includes('test "$(git rev-parse HEAD)" = "$GITHUB_SHA"'));
  assert(text.includes('open\\ttrue\\tfeature/new-world-native-foundation\\t%s'));
 }
 const guard="github.repository == '"+repo+"'";
 assert(workflow('native-successor').includes('if: '+guard));
 const gates=workflow('royal-inquisition').split('\n').filter(line=>line.includes('github.repository'));
 assert.equal(gates.length,4);
 for(const gate of gates)for(const check of [guard,"github.actor == 'xbwtyz'","github.triggering_actor == 'xbwtyz'","github.run_attempt == 1","inputs.approval == true"])assert(gate.includes(check),check);
});

test('Royal Inquisition remains owner-dispatched and fail closed before checkout',()=>{
 const text=readFileSync(new URL('../.github/workflows/royal-inquisition.yml',import.meta.url),'utf8');
 const triggers=text.slice(text.indexOf('\non:\n'),text.indexOf('\npermissions:\n'));
 assert.deepEqual([...triggers.matchAll(/^  ([a-z_]+):/gm)].map(m=>m[1]),['workflow_dispatch']);
 for(const fragment of ["github.actor == 'xbwtyz'","github.triggering_actor == 'xbwtyz'","github.run_attempt == 1","inputs.approval == true","github.event_name == 'workflow_dispatch'","environment: royal-inquisition-owner","secrets.ROYAL_INQUISITION_ENABLED","timeout 480s","timeout 180s","timeout 300s","max-parallel: 16","max-parallel: 4","needs.plan.result == 'success'"])assert(text.includes(fragment),fragment);
 assert(text.indexOf('test "$OWNER_GATE" = enabled')<text.indexOf('uses: actions/checkout@'));
 assert.deepEqual(workflowFindings(text),[]);
});

test('Royal Inquisition exact deterministic independent lane plans',()=>{
 for(const [profile,count,shards,browsers,cases] of [['focused',4,4,2,1],['standard',12,8,4,2],['deep',24,16,4,3]]){
  const p=plan(profile);assert.deepEqual(plan(profile),p);
  assert.equal(p.engine.length,shards);assert.equal(p.browsers.length,browsers);
  assert.deepEqual(p.engine.flatMap(r=>r.cases).sort((a,b)=>a-b),Array.from({length:count},(_,i)=>i));
  assert.equal(new Set(p.engine.flatMap(r=>r.cases.map(seedFor))).size,count);
  assert(p.engine.every(r=>r.cases.length>0));
  for(const engine of ['chromium','firefox'])assert.deepEqual(p.browsers.filter(r=>r.engine===engine).flatMap(r=>r.cases).sort((a,b)=>a-b),Array.from({length:cases},(_,i)=>i));
  for(const lane of p.engine)assert.deepEqual(assignment(profile,'engine',String(lane.lane)),lane);
  assert.throws(()=>assignment(profile,'engine','0'));
 }
});

test('Royal Heresy mutation manifest is unique and anchored to current production source',()=>{
 assert.equal(mutants.length,9);
 assert.equal(new Set(mutants.map(m=>m.id)).size,mutants.length);
 for(const m of mutants){
  assert(m.path.startsWith('src/native/'));assert.notEqual(m.from,m.to);
  const source=readFileSync(new URL('../'+m.path,import.meta.url),'utf8');
  assert.equal(source.split(m.from).length,2,m.id);
 }
});

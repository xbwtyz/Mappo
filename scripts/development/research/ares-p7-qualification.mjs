// D-02 shadow contract only: no CI selector or solver authority.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const protocol=JSON.parse(readFileSync(new URL('../../../tests/fixtures/ares-p6-tournament-v1.json',import.meta.url),'utf8'));
import {MATCHED_TRIAL_WORK,EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
const budgets=MATCHED_TRIAL_WORK;
const short8='linear-01 linear-04 linear-08 linear-10 linear-18 linear-19 organic-01 organic-07 organic-10 organic-12 organic-13 organic-16 organic-22 planned-09 planned-14 planned-16 planned-19 radial-01 radial-04 radial-13 radial-16 radial-18 radial-19 radial-22 radial-25'.split(' ');
const short16=[...short8,...'linear-07 linear-16 linear-22 organic-04 organic-19 planned-10 planned-22'.split(' ')];
const key=(id,trialWork)=>id+':'+trialWork;
const shortKey=(s,b)=>key('p7:fresh:p6-'+s,b);
export const LOCKS=Object.freeze([...short8.map(s=>shortKey(s,budgets[0])),...short16.map(s=>shortKey(s,budgets[1]))].sort());
export const UNIVERSE=Object.freeze(protocol.rows.flatMap(r=>budgets.map(b=>key('p7:fresh:'+r.id,b))).sort());
assert.equal(UNIVERSE.length,200);assert.equal(new Set(UNIVERSE).size,200);
assert.equal(LOCKS.length,57);assert.ok(LOCKS.every(k=>UNIVERSE.includes(k)));
export const CURRENT_LOCKS=Object.freeze([...LOCKS,...['linear-13','planned-04'].map(s=>shortKey(s,budgets[1]))].sort());
export const TREASURY_UNIVERSE=Object.freeze(protocol.rows.flatMap(r=>EXPERIMENTAL_TRIAL_WORK.map(b=>key('p7:fresh:'+r.id,b))).sort());
assert.equal(CURRENT_LOCKS.length,59);assert.equal(new Set(CURRENT_LOCKS).size,59);assert.equal(TREASURY_UNIVERSE.length,300);assert.equal(new Set(TREASURY_UNIVERSE).size,300);
// D-06 exact-run archive is a test oracle, never imported by solver code.
const treasuryEvidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-deregulation-d06-46338580342-summary.json',import.meta.url),'utf8'));
assert.equal(treasuryEvidence.head,'b6c2505d3207fadf3a17e4a100672981a56d23bc');assert.equal(treasuryEvidence.run,46338580342);
export const TREASURY_LOCKS=Object.freeze(EXPERIMENTAL_TRIAL_WORK.flatMap(b=>treasuryEvidence.budgets[b].winnerIds.map(s=>shortKey(s,b))).sort());
assert.equal(TREASURY_LOCKS.length,177);assert.equal(new Set(TREASURY_LOCKS).size,177);assert.ok(TREASURY_LOCKS.every(k=>TREASURY_UNIVERSE.includes(k)));
// Qualified source-reuse evidence extends the test-only oracle. Solver code
// never imports this inventory or uses benchmark IDs as selection inputs.
const austerityEvidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-royal-austerity-source-reuse-46347358449-summary.json',import.meta.url),'utf8'));
assert.equal(austerityEvidence.head,'69f6584cca015c59cc6948f9f4a411e95baf6f62');assert.equal(austerityEvidence.run,46347358449);
export const AUSTERITY_TREASURY_LOCKS=Object.freeze([...TREASURY_LOCKS,...austerityEvidence.newWins.map(r=>key(r.id,r.trialWork))].sort());
assert.equal(AUSTERITY_TREASURY_LOCKS.length,178);assert.equal(new Set(AUSTERITY_TREASURY_LOCKS).size,178);assert.ok(AUSTERITY_TREASURY_LOCKS.every(k=>TREASURY_UNIVERSE.includes(k)));
const reconstructionEvidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-royal-austerity-reconstruction-first-46349584894-summary.json',import.meta.url),'utf8'));
assert.equal(reconstructionEvidence.head,'3bd242e13d9aee7a18eac0ebdf84b8ce1f2fd819');assert.equal(reconstructionEvidence.run,46349584894);
export const RECONSTRUCTION_TREASURY_LOCKS=Object.freeze([...AUSTERITY_TREASURY_LOCKS,...reconstructionEvidence.newWins.map(r=>key(r.id,r.trialWork))].sort());
assert.equal(RECONSTRUCTION_TREASURY_LOCKS.length,181);assert.equal(new Set(RECONSTRUCTION_TREASURY_LOCKS).size,181);assert.ok(RECONSTRUCTION_TREASURY_LOCKS.every(k=>TREASURY_UNIVERSE.includes(k)));
const spatialEvidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-royal-austerity-physical-route-46352673568-summary.json',import.meta.url),'utf8'));
assert.equal(spatialEvidence.head,'83c7c2188259115b3e1e207b870a6abcaaa7322e');assert.equal(spatialEvidence.run,46352673568);
export const SPATIAL_MATCHED_LOCKS=Object.freeze([...CURRENT_LOCKS,...spatialEvidence.newWins.filter(r=>MATCHED_TRIAL_WORK.includes(r.trialWork)).map(r=>key(r.id,r.trialWork))].sort());
export const SPATIAL_TREASURY_LOCKS=Object.freeze([...RECONSTRUCTION_TREASURY_LOCKS,...spatialEvidence.newWins.filter(r=>EXPERIMENTAL_TRIAL_WORK.includes(r.trialWork)).map(r=>key(r.id,r.trialWork))].sort());
assert.equal(SPATIAL_MATCHED_LOCKS.length,60);assert.equal(new Set(SPATIAL_MATCHED_LOCKS).size,60);assert.ok(SPATIAL_MATCHED_LOCKS.every(k=>UNIVERSE.includes(k)));
assert.equal(SPATIAL_TREASURY_LOCKS.length,195);assert.equal(new Set(SPATIAL_TREASURY_LOCKS).size,195);assert.ok(SPATIAL_TREASURY_LOCKS.every(k=>TREASURY_UNIVERSE.includes(k)));
const lockSet=new Set(LOCKS), universe=new Set(UNIVERSE);
const controls=['linear-02','organic-02','planned-01','radial-02'].map(s=>shortKey(s,budgets[1]));
const positives=['linear-01','organic-01','planned-09','radial-01'].map(s=>shortKey(s,budgets[0]));
assert.ok(controls.every(k=>universe.has(k)&&!lockSet.has(k)));
assert.ok(positives.every(k=>lockSet.has(k)));
export function qualificationPlan(stage,targets=[],version=1){
 assert.ok([1,2,3,4,5,6].includes(version),'Unknown qualification oracle version');
 if(stage==='treasury'){assert.ok(version>=2);assert.deepEqual(targets,[]);return Object.freeze({version,stage,targets:Object.freeze([]),selected:TREASURY_UNIVERSE,locks:version===6?SPATIAL_TREASURY_LOCKS:version===5?RECONSTRUCTION_TREASURY_LOCKS:version===4?AUSTERITY_TREASURY_LOCKS:version===3?TREASURY_LOCKS:Object.freeze([])});}
 const locks=version>=6?SPATIAL_MATCHED_LOCKS:version>=2?CURRENT_LOCKS:LOCKS,lockSet=new Set(locks);
 assert.ok(['scout','vanguard','grand'].includes(stage),'Unknown qualification stage');
 assert.ok(Array.isArray(targets)&&new Set(targets).size===targets.length&&targets.every(k=>universe.has(k)&&!lockSet.has(k)),'Invalid targeted failure cohort');
 if(stage==='grand')assert.equal(targets.length,0,'Grand always uses the complete matched cohort');
 if(stage==='vanguard')assert.ok(targets.length>0,'Vanguard requires predeclared targeted failures');
 const selected=stage==='grand'?[...UNIVERSE]:[...new Set([...(stage==='vanguard'?locks:positives),...controls,...targets])].sort();
 return Object.freeze({version,stage,targets:Object.freeze([...targets].sort()),selected:Object.freeze(selected),locks:Object.freeze(selected.filter(k=>lockSet.has(k)))});
}
export function verifyCompactEvidence(plan,archive,identity){
 const expected=qualificationPlan(plan.stage,plan.targets,plan.version);
 assert.deepEqual(plan,expected,'Altered selection or lock oracle');
 assert.match(identity.head,/^[0-9a-f]{40}$/);assert.ok(Number.isSafeInteger(identity.run)&&identity.run>0);assert.ok(Number.isSafeInteger(identity.attempt)&&identity.attempt>0);
 for(const field of ['head','run','attempt'])assert.equal(archive[field],identity[field],'Wrong evidence '+field);
 assert.ok(Array.isArray(archive.jobs)&&archive.jobs.length>0);
 assert.equal(new Set(archive.jobs.map(j=>j.id)).size,archive.jobs.length,'Duplicate jobs');
 const selected=new Set(expected.selected);
 const types=['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS'];
 const maps=Object.fromEntries(types.map(t=>[t,new Map()]));
 let detail=0,truncatedDetail=0;
 for(const j of archive.jobs){
  assert.ok(Number.isSafeInteger(j.id)&&j.id>0);
  assert.ok(Number.isSafeInteger(j.detail)&&j.detail>=0&&Number.isSafeInteger(j.truncatedDetail)&&j.truncatedDetail>=0);
  for(const t of types){
   assert.ok(Array.isArray(j.records[t]),'Missing compact record type');
   for(const r of j.records[t]){
    const k=key(r.id,r.trialWork);
    assert.ok(selected.has(k)&&!maps[t].has(k),'Unexpected or duplicate '+t+' '+k);
    maps[t].set(k,r);
   }
  }
  assert.equal(j.detail+j.truncatedDetail,j.records.P7_GRAND_SCORE.length,'Unaccounted detail records');
  detail+=j.detail;truncatedDetail+=j.truncatedDetail;
 }
 for(const t of types)assert.equal(maps[t].size,selected.size,'Incomplete '+t);
 const scores=maps.P7_GRAND_SCORE;
 for(const [k,r] of scores){
  assert.equal(r.configVersion,1);assert.match(r.source,/^[0-9a-f]{64}$/);
  assert.equal(typeof r.landVerified,'boolean');
  assert.ok(r.landVerified?['verified-detached-road-movement','verified-detached-structural-city'].includes(r.status):r.status==='refused','Inconsistent score '+k);
  if(expected.locks.includes(k))assert.equal(r.landVerified,true,'Locked victory lost: '+k);
 }
 return {stage:expected.stage,selected:selected.size,executed:scores.size,locks:expected.locks.length,wins:[...scores.values()].filter(r=>r.landVerified).length,detail,truncatedDetail};
}
export function verifyTournamentEvidence(plan,archive,identity){
 const summary=verifyCompactEvidence(plan,archive,identity);
 const completeness=archive.jobs.flatMap(j=>j.records.FOCUSED_COMPLETENESS??[]);
 assert.equal(completeness.length,1,'Missing or duplicate execution completeness');
 const c=completeness[0];
 assert.equal(c.source,identity.head);assert.equal(String(c.runId),String(identity.run));assert.equal(String(c.attempt),String(identity.attempt));
 assert.ok(Array.isArray(c.files)&&c.files.length>0);
 assert.equal(new Set(c.files.map(f=>f.file)).size,c.files.length);
 // Shadow verifies the actual unchanged full-wrapper execution only.
 if(plan.stage==='grand'){
  const wrappers=c.files.filter(f=>/^tests\/ares-p7-grand-schema11-(linear|organic|planned|radial)-[1-5]\.test\.js$/.test(f.file));
  assert.equal(wrappers.length,20);assert.ok(wrappers.every(f=>f.tests===10));
 }
 return summary;
}


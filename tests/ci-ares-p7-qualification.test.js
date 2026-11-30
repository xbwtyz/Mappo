import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOCKS,UNIVERSE,qualificationPlan,verifyTournamentEvidence} from '../scripts/development/research/ares-p7-qualification.mjs';
const archive=JSON.parse(readFileSync(new URL('../docs/research/evidence/p7-deregulation-d01-46331906404-compact.json',import.meta.url),'utf8'));
const identity={head:'443798a2e7dca8ad85407062252197672bb2b4e2',run:46331906404,attempt:1};
const grand=qualificationPlan('grand');
test('shadow cohorts are exact, deterministic, and preserve all locked cases in Vanguard',()=>{
 assert.equal(UNIVERSE.length,200);assert.equal(LOCKS.length,57);
 const scout=qualificationPlan('scout');assert.equal(scout.selected.length,8);assert.equal(scout.locks.length,4);
 const target=UNIVERSE.find(k=>!LOCKS.includes(k)&&!scout.selected.includes(k));
 const v=qualificationPlan('vanguard',[target]);assert.equal(v.selected.length,62);assert.deepEqual(v.locks,LOCKS);
 assert.equal(grand.selected.length,200);assert.deepEqual(grand.locks,LOCKS);
 for(const args of [['vanguard'],['scout',['bogus']],['vanguard',[target,target]],['vanguard',[LOCKS[0]]],['grand',[target]],['unknown']])assert.throws(()=>qualificationPlan(...args));
});
test('real D-01 exact-run evidence satisfies shadow grand verification',()=>{
 assert.deepEqual(verifyTournamentEvidence(grand,archive,identity),{stage:'grand',selected:200,executed:200,locks:57,wins:57,detail:196,truncatedDetail:4});
 const wins=archive.jobs.flatMap(j=>j.records.P7_GRAND_SCORE).filter(r=>r.landVerified).map(r=>r.id+':'+r.trialWork).sort();
 assert.deepEqual(wins,LOCKS);
});
test('shadow verification refuses missing, duplicate, stale, altered and regressed evidence',()=>{
 const scoreJob=a=>a.jobs.find(j=>j.records.P7_GRAND_SCORE.length);
 for(const mutate of [
 a=>a.head='a'.repeat(40),a=>a.attempt=2,a=>a.jobs.push(a.jobs[0]),
 a=>scoreJob(a).records.P7_GRAND_SCORE.pop(),
 a=>scoreJob(a).records.P7_CD_CENSUS.pop(),
 a=>scoreJob(a).records.P7_RL_CENSUS.push(scoreJob(a).records.P7_RL_CENSUS[0]),
 a=>scoreJob(a).records.P7_GRAND_SCORE[0].configVersion=2,
 a=>scoreJob(a).detail++,
 a=>{const r=a.jobs.flatMap(j=>j.records.P7_GRAND_SCORE).find(r=>r.landVerified);r.landVerified=false;r.status='refused';},
 a=>{const c=a.jobs.find(j=>j.records.FOCUSED_COMPLETENESS.length).records.FOCUSED_COMPLETENESS[0];c.files=c.files.filter(f=>f.file!=='tests/ares-p7-grand-schema11-linear-1.test.js');}
 ]){
  const bad=structuredClone(archive);mutate(bad);assert.throws(()=>verifyTournamentEvidence(grand,bad,identity));
 }
 const bad={...grand,selected:grand.selected.slice(1)};assert.throws(()=>verifyTournamentEvidence(bad,archive,identity));
});

import {assigned,pilotPlan,SHARDS,STAGES,caseName,verifyShard} from '../scripts/development/research/ares-p7-qualification-pilot.mjs';
test('pilot partitions every stage exactly once and preserves 57 Vanguard locks',()=>{
 for(const stage of STAGES){
  const p=pilotPlan(stage),parts=Array.from({length:SHARDS},(_,i)=>assigned(p,i+1)).flat();
  assert.deepEqual(parts.sort(),p.selected);assert.equal(new Set(parts).size,p.selected.length);
 }
 assert.equal(pilotPlan('vanguard').locks.length,57);
 assert.equal(pilotPlan('scout').selected.length,8);assert.equal(pilotPlan('vanguard').selected.length,62);
});
test('pilot rejects skipped native tests, missing evidence and stale shard identity',()=>{
 const stage='scout',shard=Array.from({length:SHARDS},(_,i)=>i+1).find(i=>assigned(pilotPlan(stage),i).length);
 const selected=assigned(pilotPlan(stage),shard);
 const records=Object.fromEntries(['P7_GRAND_SCORE','P7_CD_CENSUS','P7_RL_CENSUS','P7_GRAND_SCHEMA11'].map(t=>[t,selected.map(k=>({id:k.slice(0,k.lastIndexOf(':')),trialWork:Number(k.slice(k.lastIndexOf(':')+1))}))]));
 const report={...identity,stage,shard,selected,exitCode:0,native:selected.map(k=>({type:'test:pass',name:caseName(k),skip:false,todo:false})),records,detail:selected.length,truncatedDetail:0};
 verifyShard(report,identity,stage,shard);
 for(const mutate of [x=>x.native.pop(),x=>x.native[0].skip=true,x=>x.records.P7_GRAND_SCORE.pop(),x=>x.attempt++,x=>x.shard++,x=>x.selected.pop(),x=>x.truncatedDetail++]){const b=structuredClone(report);mutate(b);assert.throws(()=>verifyShard(b,identity,stage,shard));}
});

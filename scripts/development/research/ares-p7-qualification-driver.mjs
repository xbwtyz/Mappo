// Explicit pilot-only native test entrypoint, never part of normal Node inventory.
import assert from 'node:assert/strict';
import {writeFileSync,appendFileSync} from 'node:fs';
import {registerGrandSchema11,GRAND_SCHEMA11_CONFIG} from './ares-p7-grand-schema11-register.mjs';
import {MATCHED_TRIAL_WORK,EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
import {assigned,pilotPlan} from './ares-p7-qualification-pilot.mjs';
const stage=process.env.ARES_PILOT_STAGE,shard=Number(process.env.ARES_PILOT_SHARD),path=process.env.ARES_PILOT_RECORDS;
assert.ok(path&&process.env.GITHUB_ACTIONS==='true');
const selected=new Set(assigned(pilotPlan(stage),shard));assert.ok(selected.size);
writeFileSync(path,'');
const emit=(type,record)=>appendFileSync(path,JSON.stringify({type,record})+'\n');
for(const morphology of ['linear','organic','planned','radial'])for(let part=0;part<5;part++)registerGrandSchema11(morphology,part,GRAND_SCHEMA11_CONFIG,{selected,emit,trialWorks:stage==='treasury'?EXPERIMENTAL_TRIAL_WORK:MATCHED_TRIAL_WORK});

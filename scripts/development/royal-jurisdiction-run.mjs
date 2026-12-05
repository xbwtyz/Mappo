import {mkdir,writeFile} from 'node:fs/promises';
import {jurisdictionCohorts,runJurisdictionCohort} from './royal-jurisdiction-tournament.mjs';
const dir='artifacts/royal-inquisition',rows=[];
await mkdir(dir,{recursive:true});
for(const cohort of jurisdictionCohorts){
 for(const row of runJurisdictionCohort(cohort)){rows.push(row);console.log('ROYAL_JURISDICTION_TOURNAMENT '+JSON.stringify(row));}
 await writeFile(dir+'/royal-jurisdiction-tournament.json',JSON.stringify({source:process.env.GITHUB_SHA,rows},null,2)+'\n');
}

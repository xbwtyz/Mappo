// Detached measurement child; no runtime authority. One fresh process per
// case so peak RSS is not inherited from earlier tournament cases.
import {performance} from 'node:perf_hooks';
import {qualifyP7BudgetTournament} from './ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
const [id,scale]=process.argv.slice(2),multiplier=Number(scale);
if(!P7_ADJUSTED_CONTROLS.includes(id)||![1,2,4,8].includes(multiplier))throw Error('Fixed tournament case and multiplier required.');
const start=performance.now(),result=await qualifyP7BudgetTournament(id,{destruction:true,multiplier}),elapsedMs=performance.now()-start;
const {delta,...summary}=result;
console.log(JSON.stringify({...summary,delta:delta?{modified:delta.modified.length,added:delta.added.length,retired:delta.retired}:null,
 multiplier,elapsedMs,peakRssKiB:process.resourceUsage().maxRSS,node:process.version,platform:process.platform}));

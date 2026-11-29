// Detached measurement child; no runtime authority. One fresh process per
// case so peak RSS is not inherited from earlier tournament cases.
import {performance} from 'node:perf_hooks';
import {qualifyP7BudgetTournament,qualifyP7ClearanceTournament} from './ares-p7-fresh-p4-composition.mjs';
import {P7_ADJUSTED_CONTROLS} from './ares-p7-tournament-lock.mjs';
const [id,scale,depthArg]=process.argv.slice(2),multiplier=Number(scale),depth=depthArg===undefined?null:Number(depthArg);
if(!P7_ADJUSTED_CONTROLS.includes(id)||![1,2,4,8].includes(multiplier))throw Error('Fixed tournament case and multiplier required.');
if(depth!==null&&(multiplier!==2||(![16,24,32,48].includes(depth)&&!(id===P7_ADJUSTED_CONTROLS[2]&&[50,52,54].includes(depth)))))throw Error('Fixed clearance arm required.');
const start=performance.now(),result=depth===null?await qualifyP7BudgetTournament(id,{destruction:true,multiplier}):await qualifyP7ClearanceTournament(id,{destruction:true,depth}),elapsedMs=performance.now()-start;
const {delta,...summary}=result;
console.log(JSON.stringify({...summary,delta:delta?{modified:delta.modified.length,added:delta.added.length,retired:delta.retired}:null,
 multiplier,...(depth!==null?{depth}:{}),elapsedMs,peakRssKiB:process.resourceUsage().maxRSS,node:process.version,platform:process.platform}));

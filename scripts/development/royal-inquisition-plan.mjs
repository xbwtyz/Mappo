// Planning only: no engine execution on import.
import {appendFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export const profiles=Object.freeze({focused:[4,12,4,1,4],standard:[12,24,8,2,8],deep:[24,36,16,3,12]});
export const seedFor=i=>(42+Math.imul(i,2654435761))>>>0;
export const presetFor=i=>['small','medium','large'][i%3];
export function plan(profile){
 if(!Object.hasOwn(profiles,profile))throw Error('Unknown investigation profile');
 const [count,steps,shards,browserCount,keyTrials]=profiles[profile];
 const engine=Array.from({length:shards},(_,i)=>({lane:i+1,cases:[],weight:0}));
 const weight=i=>[1,4,12][i%3];
 for(const i of Array.from({length:count},(_,i)=>i).sort((a,b)=>weight(b)-weight(a)||a-b)){
  const lane=[...engine].sort((a,b)=>a.weight-b.weight||a.lane-b.lane)[0];lane.cases.push(i);lane.weight+=weight(i);
 }
 const browsers=[];
 for(const engine of ['chromium','firefox']){
  const groups=browserCount===1?1:2;
  for(let lane=0;lane<groups;lane++)browsers.push({lane:browsers.length+1,engine,cases:Array.from({length:browserCount},(_,i)=>i).filter(i=>i%groups===lane)});
 }
 return {profile,count,steps,browserCount,keyTrials,engine,browsers};
}
export function assignment(profile,kind,lane){
 const p=plan(profile),rows=kind==='engine'?p.engine:kind==='browser'?p.browsers:null;
 if(!rows||!/^[1-9]\d*$/.test(String(lane)))throw Error('Explicit valid investigation lane required');
 const row=rows.find(r=>r.lane===Number(lane));if(!row)throw Error('Unknown lane');return row;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const p=plan(process.env.MAPPO_INQUISITION_PROFILE);
 if(!process.env.GITHUB_OUTPUT)throw Error('Hosted planner required');
 appendFileSync(process.env.GITHUB_OUTPUT,'engine='+JSON.stringify(p.engine.map(r=>r.lane))+'\nbrowser='+JSON.stringify(p.browsers.map(r=>r.lane))+'\n');
}

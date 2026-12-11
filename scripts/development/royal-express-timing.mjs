// RE-01 measures outer, sequential browser operations only. No page hooks,
// changes to test clocks or qualification decisions depend on these reports.
import {appendFileSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const filename='royal-express-timing.json';
const engines=['chromium','firefox','both'];
const token=value=>typeof value==='string'&&/^[a-z0-9-]+$/i.test(value);
const millis=value=>Math.round(value*1000)/1000;

export function browserClock(lane,manifest,env=process.env,now=()=>performance.now()){
 const start=now(),startedAt=new Date().toISOString(),groups=[];
 const identity={source:manifest.source,sha256:manifest.sha256,runId:env.GITHUB_RUN_ID??'local',
  attempt:env.GITHUB_RUN_ATTEMPT??'local',lane};
 async function measure(name,engine,run){
  const begin=now();
  let passed=false;
  try{
   const result=await run();
   passed=true;
   return result;
  }finally{
   groups.push({name,engine,offsetMs:millis(begin-start),durationMs:millis(now()-begin),passed});
  }
 }
 function report(passed){
  return {version:1,...identity,startedAt,durationMs:millis(now()-start),passed,groups:[...groups]};
 }
 function publish(passed){
  // Never replace an original exception with a telemetry write failure.
  try{
   const row=report(passed);
   console.log('ROYAL_EXPRESS_TIMING '+JSON.stringify(row));
   writeFileSync(resolve('artifacts/native-preview',filename),JSON.stringify(row,null,2)+'\n');
  }catch(error){console.warn('RE-01 timing unavailable',error.message);}
 }
 return {measure,report,publish};
}

export function timingSummary(rows,lanes,identity){
 assert(/^[a-f0-9]{40}$/.test(identity.source)&&/^[a-f0-9]{64}$/.test(identity.sha256));
 for(const k of ['runId','attempt'])assert(/^[1-9]\d*$/.test(identity[k]));
 assert(lanes.length&&new Set(lanes).size===lanes.length);
 assert.equal(rows.length,lanes.length);
 assert.deepEqual(rows.map(r=>r.lane).sort(),[...lanes].sort());
 const result=rows.map(r=>{
  for(const k of ['source','sha256','runId','attempt'])assert.equal(r[k],identity[k],k);
  assert.equal(r.version,1);
  assert.equal(r.passed,true);
  assert(token(r.lane)&&Number.isFinite(r.durationMs)&&r.durationMs>=0&&r.groups.length);
  let end=0,total=0,largest=null;
  const seen=new Set();
  for(const g of r.groups){
   const key=g.engine+'/'+g.name;
   assert(engines.includes(g.engine)&&token(g.name)&&!seen.has(key));
   seen.add(key);
   assert.equal(g.passed,true);
   assert(Number.isFinite(g.offsetMs)&&g.offsetMs>=0&&g.offsetMs+0.002>=end);
   assert(Number.isFinite(g.durationMs)&&g.durationMs>=0);
   end=g.offsetMs+g.durationMs;
   assert(end<=r.durationMs+0.002);
   total+=g.durationMs;
   if(!largest||largest.durationMs<g.durationMs)largest=g;
  }
  return {lane:r.lane,durationMs:r.durationMs,groups:r.groups.length,largest,
   otherMs:millis(Math.max(0,r.durationMs-total))};
 });
 return result.sort((a,b)=>b.durationMs-a.durationMs);
}

export function publishBrowserSummary(directory,prefix,lanes,identity){
 try{
  const rows=lanes.map(lane=>JSON.parse(readFileSync(resolve(directory,prefix+lane,filename),'utf8')));
  const summary=timingSummary(rows,lanes,identity);
  // Expected outer calls for this schedule, including six imagery sessions.
  assert.equal(summary.reduce((sum,r)=>sum+r.groups,0),177);
  const seconds=ms=>(ms/1000).toFixed(2);
  const lines=['## Royal Express browser timings','',
   'Measured inside each browser worker. Queue, runner setup, artifact upload and final verification are excluded.',
   'Other includes browser startup and cleanup. See royal-express-timing.json in each worker artifact for every group.','',
   '| Worker | Seconds | Groups | Longest group | Seconds | Other seconds |',
   '|---|---:|---:|---|---:|---:|'];
  for(const r of summary)lines.push('| '+[r.lane,seconds(r.durationMs),r.groups,
   r.largest.engine+' / '+r.largest.name,seconds(r.largest.durationMs),seconds(r.otherMs)].join(' | ')+' |');
  console.log('ROYAL_EXPRESS_SUMMARY '+JSON.stringify(summary));
  if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
 }catch(error){
  console.warn('RE-01 incomplete timing data. Exclude this sample from scheduling comparisons.',error.message);
 }
}

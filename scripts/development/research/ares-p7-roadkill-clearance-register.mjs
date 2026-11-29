import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureRoadkillClearance} from './ares-p7-roadkill-clearance.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-single-46208814173-'+m+'.json',import.meta.url),'utf8'));
export function registerRoadkillClearance(m){
 const e=read(m);assert.equal(e.runId,46208814173);
 const expected={radial:16,organic:5,planned:4,linear:3}[m];
 assert.ok(expected);assert.equal(e.rows.length,expected);
 assert.equal(new Set(e.rows.map(r=>r.id)).size,expected);
 assert.ok(e.rows.every(r=>r.id.startsWith('p7:strict:p6-'+m+'-')));
 if(m==='radial')test('Total Clearance permission and frozen-source refusal',async()=>{
  const r=await measureRoadkillClearance(e.rows[0].id);assert.equal(r.status,'permission-refused');assert.deepEqual(r.trials,[]);
  await assert.rejects(measureRoadkillClearance('arbitrary',{roadDemolition:true}),/Frozen/);
 });
 for(const original of e.rows)test('RK04BCD Scorched Streets '+original.id,{timeout:240000},async()=>{
  const r=await measureRoadkillClearance(original.id,{roadDemolition:true});
  assert.equal(r.source,original.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.equal(r.eligible,original.trials.length);
  if(!r.eligible){assert.equal(r.status,'no-eligible-road');assert.deepEqual(r.trials,[]);}
  else {
   assert.equal(r.status,'measured');assert.equal(r.baseline.conflicts,original.baseline.conflicts);
   assert.deepEqual(r.strategies.map(s=>s.strategy),['connected-4-8','disconnected-4-8','adaptive-clearance']);
  }
  const {project,context}=materializeP7TournamentCase(original.id),eligible=new Set(original.trials.map(t=>t.road)),selected=new Set(context.operation.editedRefs.map(x=>x.id)),roadMap=new Map(project.city.roads.map(x=>[x.id,x]));
  const connected=ids=>{const seen=new Set([ids[0]]);let changed=true;while(changed){changed=false;for(const id of ids)if(!seen.has(id)&&[...seen].some(a=>{const x=roadMap.get(a),z=roadMap.get(id);return [x.a,x.b].some(n=>n===z.a||n===z.b);})){seen.add(id);changed=true;}}return seen.size===ids.length;};
  const keys=new Set();
  for(const t of r.trials){
   assert.ok(t.roads.length>0&&t.roads.every(id=>eligible.has(id)&&!selected.has(id)));assert.equal(new Set(t.roads).size,t.roads.length);
   const key=t.strategy+':'+t.roads.join('|');assert.ok(!keys.has(key));keys.add(key);
   if(t.strategy==='connected-4-8'){assert.ok(t.roads.length>=4&&t.roads.length<=8);assert.ok(connected(t.roads));}
   if(t.strategy==='disconnected-4-8'){assert.ok(t.roads.length>=4&&t.roads.length<=8);assert.equal(connected(t.roads),false);}
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   if(t.verifiedGraph){assert.equal(t.status,'verified-graph-only');assert.equal(t.conflicts,0);assert.equal(t.reason,null);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   else{assert.equal(t.status,'refused');assert.ok(t.reason);}
  }
  for(const arm of r.strategies){const ts=r.trials.filter(t=>t.strategy===arm.strategy);assert.equal(arm.trials,ts.length);assert.ok(arm.stats.work>=ts.reduce((n,t)=>n+t.stats.work,0));assert.ok(arm.stats.expansions>=ts.reduce((n,t)=>n+t.stats.expansions,0));}
  assert.ok(r.stats.work>=r.audit.stats.work+r.strategies.reduce((n,s)=>n+s.stats.work,0));
  console.log('P7_ROADKILL_CLEARANCE '+JSON.stringify(r));
 });
}

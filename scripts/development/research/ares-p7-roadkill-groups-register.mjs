import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureRoadkillGroups} from './ares-p7-roadkill-groups.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-single-46208814173-'+m+'.json',import.meta.url),'utf8'));
function expectedGroups(roads){
 const adjacent=(a,b)=>a.a===b.a||a.a===b.b||a.b===b.a||a.b===b.b;
 const result=new Set(),key=(...r)=>r.map(x=>x.id).sort().join('|');
 for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){
  const a=roads[i],b=roads[j],ab=adjacent(a,b);
  if(ab)result.add(key(a,b));
  for(let k=j+1;k<roads.length;k++){
   const c=roads[k],ac=adjacent(a,c),bc=adjacent(b,c);
   if(Number(ab)+Number(ac)+Number(bc)>=2)result.add(key(a,b,c));
  }
 }
 return result;
}
export function registerRoadkillGroups(m){
 const e=read(m);assert.equal(e.source,'1a6ce2e69b3a12f32f071246bb3ed639d31739a8');assert.equal(e.runId,46208814173);
 if(m==='radial')test('Roadkill groups require explicit permission and frozen source',async()=>{
  const r=await measureRoadkillGroups(e.rows[0].id);assert.equal(r.status,'permission-refused');assert.equal(r.delta,null);assert.deepEqual(r.trials,[]);
  await assert.rejects(measureRoadkillGroups('arbitrary',{roadDemolition:true}),/Frozen/);
 });
 for(const original of e.rows)test('RK04A connected road groups '+original.id,{timeout:240000},async()=>{
  const r=await measureRoadkillGroups(original.id,{roadDemolition:true});
  assert.equal(r.id,original.id);assert.equal(r.source,original.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  const {project}=materializeP7TournamentCase(original.id);
  const eligible=new Set(original.trials.map(x=>x.road));
  const expected=expectedGroups(project.city.roads.filter(x=>eligible.has(x.id)));
  assert.equal(r.eligible,eligible.size);
  assert.ok(['measured','no-eligible-road','budget-refused','unsupported-landscape'].includes(r.status));
  const actual=r.trials.map(x=>x.roads.join('|'));
  assert.equal(new Set(actual).size,actual.length);
  assert.ok(actual.every(x=>expected.has(x)));
  if(r.potentialGroups){assert.equal(r.potentialGroups.pairs,[...expected].filter(x=>x.split('|').length===2).length);assert.equal(r.potentialGroups.triples,[...expected].filter(x=>x.split('|').length===3).length);}
  if(r.status==='measured'){assert.equal(actual.length,expected.size);assert.deepEqual([...actual].sort(),[...expected].sort());assert.equal(r.baseline.conflicts,original.baseline.conflicts);}
  if(r.status==='no-eligible-road')assert.equal(eligible.size,0);
  let work=r.audit.stats.work,expansions=r.audit.stats.expansions;
  for(const x of r.trials){
   assert.ok(x.stats.work<=4000000&&x.stats.expansions<=16384);
   work+=x.stats.work;expansions+=x.stats.expansions;
   if(x.verifiedGraph){assert.equal(x.status,'verified-graph-only');assert.equal(x.reason,null);assert.equal(x.conflicts,0);assert.deepEqual(x.issues,[]);assert.match(x.fingerprint,/^[a-f0-9]{64}$/);}
   else{assert.equal(x.status,'refused');assert.ok(x.reason);}
  }
  assert.ok(r.stats.work>=work&&r.stats.expansions>=expansions);
  console.log('P7_ROADKILL_GROUP '+JSON.stringify(r));
 });
}

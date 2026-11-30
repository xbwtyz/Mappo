import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {measureRoadkillNetworkBridges} from './ares-p7-roadkill-network-bridges.mjs';
import {materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {classifyRoad} from '../../../src/core/road-graph.js';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-clearance-46214093291-'+m+'.json',import.meta.url),'utf8'));
export function registerRoadkillNetworkBridges(m){
 const e=read(m),expected={radial:16,organic:5,planned:4,linear:3}[m];
 assert.equal(e.rows.length,expected);assert.equal(new Set(e.rows.map(r=>r.id)).size,expected);
 if(m==='radial')test('Network reconstruction permission and frozen source controls',async()=>{
  const r=await measureRoadkillNetworkBridges(e.rows[0].id);assert.equal(r.status,'permission-refused');assert.deepEqual(r.trials,[]);
  await assert.rejects(measureRoadkillNetworkBridges('arbitrary',{roadDemolition:true,majorRoadDemolition:true}),/Frozen/);
 });
 for(const original of e.rows)test('RK05 direct paired bridge reconstruction '+original.id,{timeout:240000},async()=>{
  const r=await measureRoadkillNetworkBridges(original.id,{roadDemolition:true,majorRoadDemolition:true});
  assert.equal(r.source,original.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,64000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,262144);
  assert.ok(['measured','budget-refused','unsupported-landscape'].includes(r.status));
  if(r.status==='measured')assert.deepEqual(r.audits.map(a=>a.major),[false,true]);
  if(r.status==='measured')assert.ok(r.priorNetwork&&Number.isFinite(r.priorNetwork.best));
  const {project,context}=materializeP7TournamentCase(original.id),roads=new Map(project.city.roads.map(x=>[x.id,x])),nodes=new Set(project.city.nodes.map(n=>n.id)),selected=new Set(context.operation.editedRefs.map(x=>x.id)),moved=new Set(project.city.roads.filter(x=>selected.has(x.id)).flatMap(x=>[x.a,x.b]));
  for(const t of r.trials){
   const allowed=new Set(r.audits.find(a=>a.major===t.major).eligible),removed=new Set(t.removed);
   assert.equal(removed.size,t.removed.length);
   for(const id of removed){assert.ok(allowed.has(id)&&!selected.has(id)&&!classifyRoad(roads.get(id)).protected);if(!t.major)assert.notEqual(roads.get(id).kind,'primary');}
   for(const id of t.retired){assert.ok(nodes.has(id)&&!moved.has(id));assert.ok(project.city.roads.filter(x=>x.a===id||x.b===id).every(x=>removed.has(x.id)));}
   for(const road of t.added){assert.ok(!roads.has(road.id)&&nodes.has(road.a)&&nodes.has(road.b)&&!t.retired.includes(road.a)&&!t.retired.includes(road.b));assert.notEqual(road.a,road.b);}
   assert.ok(t.stats.work<=4000000&&t.stats.expansions<=16384);
   assert.ok(t.clearance.graphBuilds<=1);assert.ok(t.added.length<=8);
   assert.ok(t.reconnect.pairAccepted*2<=t.added.length&&t.reconnect.pairAccepted<=t.reconnect.pairTrials);
   if(Number.isFinite(t.conflicts)){assert.equal(t.clearance.parity,true);assert.equal(t.forensics.residual.length,t.conflicts);assert.equal(t.forensics.stage,'verification');}
   assert.ok(t.reconnect.pool>=0&&t.reconnect.collisionHeld>=0);
   for(const ref of t.forensics.heldNodes)assert.ok(!t.retired.includes(ref.node));
   if(t.verifiedGraph){assert.equal(t.status,'verified-graph-only');assert.equal(t.conflicts,0);assert.deepEqual(t.issues,[]);assert.equal(t.components,1);assert.match(t.fingerprint,/^[a-f0-9]{64}$/);}
   else{assert.equal(t.status,'refused');assert.ok(t.reason);}
  }
  assert.ok(r.stats.work>=r.audits.reduce((n,a)=>n+a.stats.work,0)+r.trials.reduce((n,t)=>n+t.stats.work,0));
  console.log('P7_ROADKILL_NETWORK_BRIDGES '+JSON.stringify(r));
 });
}

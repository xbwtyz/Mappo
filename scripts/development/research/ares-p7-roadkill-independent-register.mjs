import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditRoadkillSource} from './ares-p7-roadkill-independent.mjs';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-eligibility-46207850915-'+m+'.json',import.meta.url),'utf8'));
const key=x=>x.collection+':'+x.id;
export function registerRoadkillIndependent(m){
 const e=read(m);assert.equal(e.source,'913f67d0e9cd10dd497643d63c56e92618da2d88');assert.equal(e.runId,46207850915);
 if(m==='radial')test('Independent screen requires explicit road permission',async()=>{
  const denied=await auditRoadkillSource(e.rows[0].id);assert.equal(denied.status,'permission-refused');assert.equal(denied.delta,null);assert.deepEqual(denied.roads,[]);
 });
 for(const row of e.rows)test('RK02B independent source '+row.id,{timeout:240000},async()=>{
  const r=await auditRoadkillSource(row.id,{roadDemolition:true});
  assert.equal(r.source,row.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,8000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,32768);
  if(row.status==='preflight-held'){assert.equal(r.status,'preflight-held');assert.ok(r.codes.includes('boundary-escape'));assert.deepEqual(r.roads,[]);}
  else if(r.status==='budget-refused'){assert.deepEqual(r.roads,[]);}
  else{
   assert.equal(r.status,'observed');
   assert.deepEqual(r.roads.map(x=>x.id).sort(),row.roads.map(x=>x.id).sort());
   for(const a of r.roads){
    const original=row.roads.find(x=>x.id===a.id);
    assert.equal(a.preliminaryReason,original.reason);assert.equal(a.kind,original.kind);
    assert.deepEqual(a.dependencies.direct.map(key).sort(),original.dependencies.direct.map(d=>key(d.ref)).sort());
    assert.deepEqual([...a.dependencies.blocks].sort(),[...original.dependencies.adjacentBlocks].sort());
    if(a.status==='single-edge-review'){
     assert.equal(a.reason,null);assert.equal(a.preliminaryReason,null);
     assert.equal(a.dependencies.unknown.length,0);assert.equal(a.dependencies.blocks.length,2);
     assert.equal(a.connectivity.connected,true);assert.equal(a.connectivity.endpointsRetainRoads,true);
     assert.ok(a.dependencies.affected.every(x=>['properties','plots','buildings','openSpaces'].includes(x.collection)));
    }else assert.ok(a.reason);
   }
  }
  console.log('P7_ROADKILL_INDEPENDENT '+JSON.stringify({...r,roads:r.roads.map(x=>({...x,dependencies:{...x.dependencies,affectedCount:x.dependencies.affected.length,affected:undefined}}))}));
 });
}

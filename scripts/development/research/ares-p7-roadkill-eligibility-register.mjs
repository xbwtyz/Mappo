import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspectRoadkillEligibility,roadkillPreliminaryReason,roadkillAuthorshipAllows} from './ares-p7-roadkill-eligibility.mjs';
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-census-46207452494-'+m+'.json',import.meta.url),'utf8'));
export function registerRoadkillEligibility(m){
 const evidence=read(m);assert.equal(evidence.source,'bb2038b4e1dd35cf7e9af538b8095b3d00c3d808');assert.equal(evidence.runId,46207452494);
 const rows=evidence.rows;
 if(m==='radial')test('Roadkill policy is explicit, fail-closed and separate from hard protection',async()=>{
  const base={roadDemolition:true,policy:'generated-only',provenance:'independently-generated',hardProtected:false,selected:false,terminal:false,protectedEndpoint:false,primary:false,inScope:true,knownFields:true};
  assert.equal(roadkillPreliminaryReason(base),null);
  for(const [key,value] of [['roadDemolition',false],['hardProtected',true],['selected',true],['terminal',true],['protectedEndpoint',true],['primary',true],['inScope',false],['knownFields',false],['provenance','authored'],['provenance','unknown'],['policy','all-unlocked'],['policy','explicit-selection']]){
   assert.ok(roadkillPreliminaryReason({...base,[key]:value}));assert.ok(roadkillPreliminaryReason({...base,[key]:undefined}));
  }
  assert.equal(roadkillAuthorshipAllows('generated-only','independently-generated'),true);
  const denied=await inspectRoadkillEligibility(rows[0].id);assert.equal(denied.status,'permission-refused');assert.equal(denied.delta,null);assert.deepEqual(denied.roads,[]);
  await assert.rejects(inspectRoadkillEligibility(rows[0].id,{roadDemolition:true,policy:'all-unlocked'}),/Inactive/);
 });
 for(const row of rows)test('RK02 preliminary road scope '+row.id,{timeout:240000},async()=>{
  const r=await inspectRoadkillEligibility(row.id,{roadDemolition:true});
  assert.equal(r.id,row.id);assert.equal(r.source,row.source);assert.equal(r.authority,'none');assert.equal(r.delta,null);
  assert.equal(r.stats.work+r.stats.remainingWork,8000000);assert.equal(r.stats.expansions+r.stats.remainingExpansions,32768);
  if(row.diagnostic.status==='preflight-refused'){
   assert.equal(r.status,'preflight-held');assert.ok(r.codes.includes('boundary-escape'));assert.deepEqual(r.roads,[]);
  }else if(r.status==='budget-refused'){assert.deepEqual(r.roads,[]);}
  else{
   assert.equal(r.status,'observed');assert.equal(r.dependencyCoverage,'known-typed-and-block-edge-only');
   const expected=[...new Set(row.diagnostic.issues.filter(d=>['unnormalized-crossing','overlapping-roads'].includes(d.code)).flatMap(d=>d.refs.filter(x=>x.collection==='roads').map(x=>x.id)))].sort();
   assert.deepEqual(r.roads.map(x=>x.id).sort(),expected);
   for(const road of r.roads){
    const original=row.obstructions.find(o=>o.id===road.id);assert.ok(original);assert.equal(road.kind,original.kind);assert.equal(road.facts.hardProtected,original.hardProtected);assert.equal(road.facts.selected,original.selected);
    assert.equal(road.reason,roadkillPreliminaryReason(road.facts));assert.equal(road.status,road.reason?'held':'preliminary-review');
    assert.ok(Array.isArray(road.dependencies.direct)&&Array.isArray(road.dependencies.adjacentBlocks));
   }
  }
  console.log('P7_ROADKILL_ELIGIBILITY '+JSON.stringify(r));
 });
}

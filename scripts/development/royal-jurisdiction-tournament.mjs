// Detached composition experiment, not a mounted Review/Apply benchmark.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwCreateResearchLocalRelationships} from '../../src/native/world-relationships.js';
import {nwCreateResearchCanonicalScribe,nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {nwGeometryWorldPolygons} from '../../src/native/world-geometry.js';
import {buildUnitedCityDocument,withUnitedAdmissionGrid,assertUnitedRoadNetwork} from './royal-connected-fixture.mjs';
import {createRoyalChronicle} from './royal-chronicle.mjs';
export const jurisdictionCohorts=Object.freeze([[1,1,false],[1,1,true],...[16,64,128].flatMap(tiles=>[2,8].map(columns=>[tiles,columns,false]))].map(([tiles,columns,reverse])=>Object.freeze({tiles,columns,reverse})));
export const jurisdictionKinds=c=>c.reverse?['reverse-obstruction']:['clear','terminal','overlap'];
export const jurisdictionKey=r=>[r.tiles,r.columns,r.reverse,r.kind].join('|');
export const jurisdictionExpected=c=>c==='clear'?'passed':c==='overlap'?'GEOMETRIC_CONFLICT':'RELATIONSHIP_CONFLICT';
const freeze=v=>{if(v&&typeof v==='object'&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;};
const hash=b=>createHash('sha256').update(b).digest('hex');
const measure=(limit,run)=>{
 const m=nwCreateStructureMeter(limit),start=performance.now();let value=null,status='passed',diagnostic=null;
 try{value=run(m);}catch(e){diagnostic=nwGetDiagnostic(e);if(!diagnostic)throw e;status=diagnostic.code;}
 return {value,diagnostic,evidence:{status,limit,work:m.snapshot().spent,ms:performance.now()-start}};
};
const canonical=(project,m)=>withUnitedAdmissionGrid(m,()=>nwCanonicalWorldBytes(project,m));
export function runJurisdictionCohort(c){
 const {document,requests,counts}=buildUnitedCityDocument(c.tiles,{columns:c.columns}),base=document.project;
 const target=base.world.entities.find(e=>e.id===requests.move.targetId),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===target.id),path=base.world.entities.find(e=>e.id===binding.targetId),neighbor=base.world.entities.find(e=>e.kind==='building'&&e.id!==target.id);
 const tr=target.geometry.transform,other=neighbor.geometry.transform;
 let obstacleId=null;
 if(c.reverse){
  const poly=nwGeometryWorldPolygons(target,nwCreateStructureMeter()).flatMap(p=>p.outer),x=(Math.min(...poly.map(p=>p.x))+Math.max(...poly.map(p=>p.x)))/2,y=Math.max(...poly.map(p=>p.y))+.5;
  const ns=base.world.allocation.namespaces[0];obstacleId='e:'+ns.namespace+':'+(++ns.highWater);
  base.world.entities.push({...structuredClone(path),id:obstacleId,geometry:{kind:'freePath',points:[{x:x-.25,y,z:0},{x:x+.25,y,z:0}]},payload:{...path.payload,width:.1}});
 }
 freeze(base);
 const stage=(dx,dy)=>freeze({...base,world:{...base.world,entities:base.world.entities.map(e=>{
  if(e===target)return {...e,geometry:{...e.geometry,transform:{...tr,x:tr.x+dx,y:tr.y+dy}}};
  if(e===path)return {...e,geometry:{...e.geometry,points:e.geometry.points.map((p,i)=>i===(binding.payload.providerPort.end==='start'?0:e.geometry.points.length-1)?{...p,x:p.x+dx,y:p.y+dy}:p)}};
  return e;
 })}});
 // Separate independently charged preparation; not hidden in edit timing.
 const district=measure(6000000,m=>nwCreateResearchLocalRelationships(base,m));
 const scribe=measure(6000000,m=>nwCreateResearchCanonicalScribe(base,m));
 const chronicle=measure(6000000,m=>createRoyalChronicle(base,m));
 const baseline=measure(6000000,m=>canonical(base,m));
 for(const setup of [district,scribe,chronicle,baseline])assert.equal(setup.evidence.status,'passed');
 const rows=[];
 for(const kind of jurisdictionKinds(c)){
  const next=kind==='overlap'?stage(other.x-tr.x,other.y-tr.y):kind==='terminal'?stage(1,0):stage(0,1),expected=jurisdictionExpected(kind);
  const liveBefore=chronicle.value.current(),historyBefore=chronicle.value.history();
  // 6M independent oracle, 2M local composition; no mounted budget change.
  const reference=measure(6000000,m=>canonical(next,m));
  const local=measure(2000000,m=>{
   const proof=district.value.validate(next,m);assert(proof,'unexpected unsupported local scope');
   return scribe.value.encode(next,m);
  });
  assert.equal(reference.evidence.status,expected);assert.equal(local.evidence.status,expected);
  const row={...c,kind,buildings:counts.buildings,status:expected,preparation:{district:district.evidence,scribe:scribe.evidence,chronicle:chronicle.evidence,baseline:baseline.evidence},reference:reference.evidence,local:local.evidence,baseSha256:hash(baseline.value)};
  if(expected==='passed'){
   assert.deepEqual(local.value.bytes,reference.value);assert.deepEqual(assertUnitedRoadNetwork(next),counts);
   row.bytes=reference.value.length;row.referenceSha256=hash(reference.value);row.localSha256=hash(local.value.bytes);row.reused=local.value.reused;row.records=scribe.value.records;
   const ch=chronicle.value,commit=measure(4000000,m=>ch.commit(base,next,m));assert.equal(commit.value,next);
   const history=ch.history(),undo=measure(4000000,m=>ch.undo(next,m));assert.deepEqual(undo.value,base);
   const redo=measure(4000000,m=>ch.redo(undo.value,m));assert.deepEqual(redo.value,next);
   assert.deepEqual(canonical(undo.value,nwCreateStructureMeter()),baseline.value);
   assert.deepEqual(canonical(redo.value,nwCreateStructureMeter()),reference.value);
   row.history={commit:commit.evidence,undo:undo.evidence,redo:redo.evidence,exact:true,deltaBytes:history.bytes,snapshotBytes:baseline.value.length+reference.value.length,changedRecords:history.lastRecords};
  }else{
   assert.equal(chronicle.value.current(),liveBefore);assert.deepEqual(chronicle.value.history(),historyBefore);
   if(c.reverse){assert(local.diagnostic.affectedRecordIds.includes(obstacleId));assert(reference.diagnostic.affectedRecordIds.includes(obstacleId));row.reverseWitness=true;}
  }
  rows.push(row);
 }
 return rows;
}

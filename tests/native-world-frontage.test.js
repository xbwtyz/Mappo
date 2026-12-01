import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwNormalizeFrontage,nwChooseFrontage,nwBuildReviewedFrontage,nwVerifyFrontageDelta } from '../src/native/world-frontage.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwPosePoint } from '../src/native/world-pose.js';

const city=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Frontage',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const code=c=>e=>e.diagnostic?.code===c;
function fixture(){
 const base=city(),building=base.world.entities.find(e=>e.kind==='building'),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),path=base.world.entities.find(e=>e.id===binding.targetId);
 const connection=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 return {base,building,path,binding,connection,q:{operation:'frontage',targetId:building.id,polygonIndex:0,edgeIndex:1}};
}
test('frontage selection is canonical and rejects invalid fields without reading accessors',()=>{
 const {q}=fixture(),m=nwCreateStructureMeter(),intent=nwNormalizeFrontage(q,m);
 assert.deepEqual(intent,q);assert(Object.isFrozen(intent));
 const accessor={...q};Object.defineProperty(accessor,'edgeIndex',{enumerable:true,get(){throw Error('getter');}});
 for(const bad of [{...q,edgeIndex:-1},{...q,edgeIndex:1.5},{...q,polygonIndex:-1},{...q,point:{x:0,y:0}},accessor])
  assert.throws(()=>nwNormalizeFrontage(bad,m),code('INVALID_INPUT'));
});
test('choosing a side moves the named entrance and reconnects the same access path without changing footprint',()=>{
 const {base,building,binding,path,q}=fixture(),before=structuredClone(base),m=nwCreateStructureMeter();
 const {proposal,plan}=nwChooseFrontage(base,q,m),w=proposal.project.world,b=w.entities.find(e=>e.id===building.id),p=w.entities.find(e=>e.id===path.id);
 const ring=building.geometry.polygons[0].outer,a=ring[1],d=ring[2],point={x:(a.x+d.x)/2,y:(a.y+d.y)/2};
 assert.deepEqual(b.geometry,building.geometry);assert.equal(b.payload.ports[0].key,building.payload.ports[0].key);
 assert.deepEqual(b.payload.ports[0].point,point);
 const points=binding.payload.providerPort.end==='start'?p.geometry.points:[...p.geometry.points].reverse();
 assert.deepEqual(points[0],{...nwPosePoint(point,b.geometry.transform),z:0});
 assert(points[1].x>points[0].x);assert.equal(points[1].y,points[0].y);
 assert(points.length<=4);
 assert.deepEqual(w.entities.map(e=>e.id),base.world.entities.map(e=>e.id));
 assert.deepEqual(w.relations.map(e=>e.id),base.world.relations.map(e=>e.id));
 assert.deepEqual(w.allocation,base.world.allocation);assert.deepEqual(w.relations.find(r=>r.id===binding.id),binding);
 assert.deepEqual(base,before);
 nwValidateRelationships(proposal.project,nwCreateStructureMeter());
 assert.deepEqual(nwBuildReviewedFrontage(base,q,plan,nwCreateStructureMeter()).project,proposal.project);
 assert.deepEqual(nwVerifyFrontageDelta(base,proposal.project,q,plan,proposal.effects,nwCreateStructureMeter()),proposal.effects);
 const forged=structuredClone(proposal.project);forged.world.entities.find(e=>e.id===building.id).payload.ports[0].point.x-=1;
 assert.throws(()=>nwVerifyFrontageDelta(base,forged,q,plan,proposal.effects,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwBuildReviewedFrontage(base,q,{...plan,distance:plan.distance+1},nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyFrontageDelta(base,proposal.project,q,plan,[],nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('frontage cannot bypass functional locks, route protection, invalid faces or the shared meter',()=>{
 const {base,building,path,q}=fixture();
 for(const [id,aspect] of [[building.id,'function'],[path.id,'geometry']]){
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:id,aspect});
  const before=structuredClone(locked);
  assert.throws(()=>nwChooseFrontage(locked,q,nwCreateStructureMeter()),code('AUTHORITY_RESTRICTION'));assert.deepEqual(locked,before);
 }
 assert.throws(()=>nwChooseFrontage(base,{...q,edgeIndex:99},nwCreateStructureMeter()),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseFrontage(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});

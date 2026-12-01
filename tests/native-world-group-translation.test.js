import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildGroupTranslation } from '../src/native/world-group-translation.js';
import { nwBuildTranslation } from '../src/native/world-transformation.js';
const gen=(preset='small')=>nwGenerateTown({preset,seed:42,name:'First Procession',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const req=(ids,dx=1,dy=0)=>({operation:'group-translate',targetIds:ids,dx,dy});
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k);
const get=(p,id)=>p.world.entities.find(e=>e.id===id);
const shift=(p,dx,dy)=>({...p,x:p.x+dx||0,y:p.y+dy||0});
const effect=(r,id)=>r.effects.find(e=>e.id===id);
test('independent parcels translate together and preserve all unrelated records',()=>{
 const p=gen(),before=structuredClone(p),[a,b]=es(p,'parcel'),r=nwBuildGroupTranslation(p,req([b.id,a.id],12,-2));
 assert.deepEqual(r.effects.map(x=>x.id),[a.id,b.id].sort());
 for(const e of [a,b])assert.deepEqual(get(r.project,e.id).geometry.polygons,e.geometry.polygons.map(q=>({outer:q.outer.map(x=>shift(x,12,-2)),holes:q.holes.map(h=>h.map(x=>shift(x,12,-2)))})));
 for(const e of p.world.entities)if(![a.id,b.id].includes(e.id))assert.equal(get(r.project,e.id),e);
 assert.deepEqual(r.project.world.relations,p.world.relations);assert.equal(r.project.world.allocation,p.world.allocation);assert.equal(r.project.world.policies,p.world.policies);assert.deepEqual(p,before);
});
test('whole street and served buildings move in one candidate even through former occupied positions',()=>{
 const p=gen(),before=structuredClone(p),ids=p.world.entities.filter(e=>['road','junction','building','parcel'].includes(e.kind)).map(e=>e.id);
 const [b,other]=es(p,'building');
 // Use actual generated poses; variable setbacks need not share a Y coordinate.
 // A shift onto another old footprint would fail if validated one building at a time.
 assert(b&&other);const dx=other.geometry.transform.x-b.geometry.transform.x,dy=other.geometry.transform.y-b.geometry.transform.y;
 assert(dx!==0||dy!==0);assert(Math.abs(dx)<=100&&Math.abs(dy)<=100);
 assert.throws(()=>nwBuildTranslation(p,{targetId:b.id,dx,dy}),/overlap|touch|road|access|entrance/);
 const r=nwBuildGroupTranslation(p,req(ids,dx,dy));
 for(const e of p.world.entities){
  const n=get(r.project,e.id);
  if(e.kind==='junction')assert.deepEqual(n.geometry.position,shift(e.geometry.position,dx,dy));
  else if(e.kind==='building')assert.deepEqual(n.geometry.transform,shift(e.geometry.transform,dx,dy));
  else if(e.kind==='accessPath')assert.deepEqual(n.geometry.points,e.geometry.points.map(x=>shift(x,dx,dy)));
  else if(e.kind==='road'){assert.equal(n,e);assert.equal(effect(r,e.id).action,'translate');}
  else if(e.kind==='parcel')assert.deepEqual(n.geometry.polygons[0].outer,e.geometry.polygons[0].outer.map(x=>shift(x,dx,dy)));
  else assert.equal(n,e);
  assert.equal(n.payload,e.payload);assert.equal(n.origin,e.origin);
 }
 for(let i=0;i<p.world.relations.length;i++)assert.equal(r.project.world.relations[i],p.world.relations[i]);
 assert.equal(new Set(r.effects.map(e=>e.id)).size,r.effects.length);assert.deepEqual(p,before);
 assert.deepEqual(nwBuildGroupTranslation(p,req([...ids].reverse(),dx,dy)),r);
});
test('connected roads and explicitly selected shared junction move only once; stationary access remaps',()=>{
 const p=gen(),[a,b]=es(p,'road'),shared=[a.payload.startId,a.payload.endId].find(id=>[b.payload.startId,b.payload.endId].includes(id));
 assert(shared);const r=nwBuildGroupTranslation(p,req([a.id,b.id,shared]));
 for(const e of es(p,'junction')){
  assert.deepEqual(get(r.project,e.id).geometry.position,shift(e.geometry.position,1,0));
  assert.equal(r.effects.filter(x=>x.id===e.id).length,1);
  assert.equal(effect(r,e.id).actor,e.id===shared?'manual':'automated');
 }
 for(const e of es(p,'building').concat(es(p,'accessPath')))assert.equal(get(r.project,e.id),e);
 for(const edge of p.world.relations.filter(e=>e.kind==='connection')){
  const next=r.project.world.relations.find(e=>e.id===edge.id);
  assert.equal(next.payload.targetPort.distance,edge.payload.targetPort.distance-1);
  assert.equal(next.targetId,edge.targetId);assert.equal(next.payload.targetPort.side,edge.payload.targetPort.side);
  assert.equal(effect(r,edge.id).action,'rebind');
 }
});
test('selected buildings with stationary providers alter only entrance endpoints',()=>{
 const p=gen(),buildings=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),r=nwBuildGroupTranslation(p,req(buildings.map(e=>e.id),0,1));
 for(const b of buildings){
  const edge=p.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===b.id),path=get(p,edge.targetId),next=get(r.project,path.id);
  assert.deepEqual(get(r.project,b.id).geometry.transform,shift(b.geometry.transform,0,1));
  assert.deepEqual(next.geometry.points,[shift(path.geometry.points[0],0,1),path.geometry.points[1]]);
  assert.equal(effect(r,path.id).actor,'automated');
 }
 assert.deepEqual(r.project.world.relations,p.world.relations);
});
test('final collision and disconnected terminal refuse the complete candidate without writes',()=>{
 const p=gen(),before=structuredClone(p),[a,b,c]=es(p,'building'),parcel=es(p,'parcel')[0],dx=b.geometry.transform.x-a.geometry.transform.x,dy=b.geometry.transform.y-a.geometry.transform.y;
 assert.throws(()=>nwBuildGroupTranslation(p,req([a.id,parcel.id],dx,dy)),/overlap|touch|road|access|entrance/);
 const road=es(p,'road')[0];
 assert.throws(()=>nwBuildGroupTranslation(p,req([road.id,parcel.id],0,1)),/station|disconnect|road/);
 assert.deepEqual(p,before);
});
test('hard locks and automated companion denial still refuse, even with explicit selected roots',()=>{
 const p=gen(),[a,b]=es(p,'road'),id=a.payload.startId;
 p.world.policies.rules.push({targetId:id,actor:'automated',action:'translate',decision:'deny'});
 assert.throws(()=>nwBuildGroupTranslation(p,req([a.id,b.id])),/permission denied/);
 assert(nwBuildGroupTranslation(p,req([a.id,b.id,id])));
 p.world.policies.locks.push({targetId:id,aspect:'pose'});
 assert.throws(()=>nwBuildGroupTranslation(p,req([a.id,b.id,id])),/hard-protected/);
 const q=gen(),[x,y]=es(q,'building').filter(e=>e.geometry.transform.y>0),binding=q.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===x.id);
 q.world.policies.locks.push({targetId:binding.id,aspect:'function'});
 assert.throws(()=>nwBuildGroupTranslation(q,req([x.id,y.id],0,1)),/hard-protected/);
});
test('one meter covers closure, construction, authority and final validation',()=>{
 const p=gen(),before=structuredClone(p),[a,b]=es(p,'parcel'),q=req([a.id,b.id]),m=nwCreateStructureMeter();
 const r=nwBuildGroupTranslation(p,q,m),spent=m.snapshot().spent;
 assert.equal(r.evidence.stage,'relationships');assert.equal(r.evidence.work.spent,spent);
 assert.throws(()=>nwBuildGroupTranslation(p,q,nwCreateStructureMeter(spent-1)),/work exhausted/);
 assert.throws(()=>nwBuildGroupTranslation(p,req([a.id,b.id],Number.MIN_VALUE,0)),/representable precision/);
 assert.deepEqual(p,before);
});
test('inventory entrance descriptor is detached from base and immutable',async()=>{
 const {nwInventoryGroupTranslation}=await import('../src/native/world-group-intent.js');
 const p=gen(),b=es(p,'building')[0],a=es(p,'parcel')[0],binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),r=nwInventoryGroupTranslation(p,req([b.id,a.id]));
 const loc=r.affectedAccessPaths[0].entrances[0].entrance;
 assert.notEqual(loc,binding.payload.entrance);assert(Object.isFrozen(loc));assert(!Object.isFrozen(binding.payload.entrance));
});

test('equivalent group orders have identical direct candidate admission at the exact work limit',()=>{
 const p=gen(),ids=p.world.entities.filter(e=>['road','junction','building','parcel'].includes(e.kind)).map(e=>e.id),m=nwCreateStructureMeter();
 const r=nwBuildGroupTranslation(p,req(ids,22,2),m),cost=m.snapshot().spent;
 for(const order of [[...ids].reverse(),[...ids].sort(),ids.slice(7).concat(ids.slice(0,7))]){
  const budget=nwCreateStructureMeter(cost),next=nwBuildGroupTranslation(p,req(order,22,2),budget);
  assert.deepEqual(next.project,r.project);assert.deepEqual(next.effects,r.effects);
  assert.equal(budget.snapshot().remaining,0);
  assert.throws(()=>nwBuildGroupTranslation(p,req(order,22,2),nwCreateStructureMeter(cost-1)),/work exhausted/);
 }
});

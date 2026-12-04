import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwCreateAuthority } from '../src/native/world-authority.js';
import { nwNormalizeGroupIntent,nwInventoryGroupTranslation } from '../src/native/world-group-intent.js';
const gen=()=>nwGenerateTown({preset:'medium',seed:42,name:'Royal Procession',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const req=(ids,dx=1,dy=0)=>({operation:'group-translate',targetIds:ids,dx,dy});
const entities=(p,kind)=>p.world.entities.filter(e=>e.kind===kind);
const find=(rows,id)=>rows.find(r=>r.id===id);
function connected(p){const roads=entities(p,'road');for(const a of roads)for(const b of roads){if(a===b)continue;const shared=[a.payload.startId,a.payload.endId].find(id=>[b.payload.startId,b.payload.endId].includes(id));if(shared)return {a,b,shared};}throw Error('fixture needs connected roads');}
test('canonical immutable group intent refuses malformed roots and displacement',()=>{
 const p=gen(),[a,b]=entities(p,'parcel'),q=req([b.id,a.id],-0,100),before=structuredClone(q);
 const i=nwNormalizeGroupIntent(q);
 assert.deepEqual(i.targetIds,[a.id,b.id].sort());assert.equal(i.dx,0);assert.equal(i.dy,100);
 assert(Object.isFrozen(i)&&Object.isFrozen(i.targetIds));assert.deepEqual(q,before);
 for(const bad of [req([a.id]),req([a.id,a.id]),req([a.id,b.id],0,0),req([a.id,b.id],Infinity,0),req([a.id,b.id],0,Infinity),req([a.id,b.id],NaN,1),req([a.id,,b.id]),req([a.id,42]),{...req([a.id,b.id]),extra:1}])assert.throws(()=>nwNormalizeGroupIntent(bad),/Native group/);
 assert.throws(()=>nwInventoryGroupTranslation(p,req([a.id,'unknown'])),/unknown selected root/);
 assert.throws(()=>nwInventoryGroupTranslation(p,req([a.id,entities(p,'accessPath')[0].id])),/unsupported selected root/);
 const territories=['region','settlement'].map(kind=>entities(p,kind)[0]);
 const territoryInventory=nwInventoryGroupTranslation(p,req(territories.map(e=>e.id)));
 assert.deepEqual(territoryInventory.mandatoryEffects,territories.map(e=>({id:e.id,kind:e.kind,action:'translate',actor:'manual'})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
 assert.deepEqual(territoryInventory.affectedRoads,[]);assert.deepEqual(territoryInventory.affectedAccessPaths,[]);
 const road=entities(p,'road')[0];road.geometry.interior.push({x:1,y:2,z:0});
 const bent=nwInventoryGroupTranslation(p,req([a.id,road.id]));assert.equal(bent.affectedRoads.find(r=>r.id===road.id).rigid,true);
});
test('connected roads and selected shared endpoint have one canonical closure and explicit actor wins',()=>{
 const p=gen(),before=structuredClone(p),{a,b,shared}=connected(p),q=req([b.id,shared,a.id]),r=nwInventoryGroupTranslation(p,q);
 const expected=[...new Set([a.payload.startId,a.payload.endId,b.payload.startId,b.payload.endId])].sort();
 assert.deepEqual(r.movedJunctionIds,expected);
 assert.equal(r.mandatoryEffects.filter(x=>x.id===shared).length,1);
 assert.equal(find(r.mandatoryEffects,shared).actor,'manual');
 for(const id of expected){assert(r.protectedIds.includes(id));assert.equal(find(r.mandatoryEffects,id).actor,id===shared?'manual':'automated');}
 for(const road of entities(p,'road')){
  const incident=expected.includes(road.payload.startId)||expected.includes(road.payload.endId);
  assert.equal(!!find(r.affectedRoads,road.id),incident);
  if(incident){const e=find(r.mandatoryEffects,road.id),explicit=[a.id,b.id].includes(road.id);assert.equal(e.actor,explicit?'manual':'automated');assert.equal(e.action,explicit?'translate':'reshape');}
 }
 assert.equal(new Set(r.mandatoryEffects.map(x=>x.id)).size,r.mandatoryEffects.length);
 assert.deepEqual(nwInventoryGroupTranslation(p,req([...q.targetIds].reverse())),r);
 const reordered=structuredClone(p);reordered.world.entities.reverse();reordered.world.relations.reverse();
 assert.deepEqual(nwInventoryGroupTranslation(reordered,q),r);
 assert.deepEqual(p,before);assert(Object.isFrozen(r)&&Object.isFrozen(r.mandatoryEffects)&&Object.isFrozen(r.mandatoryEffects[0]));
});
test('building and its serving road produce one path with both original terminal constraints',()=>{
 const p=gen(),b=entities(p,'building')[0],binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),connection=p.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId),r=nwInventoryGroupTranslation(p,req([b.id,connection.targetId]));
 const path=find(r.affectedAccessPaths,binding.targetId);
 assert.equal(r.affectedAccessPaths.filter(x=>x.id===path.id).length,1);
 assert.deepEqual(path.entrances,[{id:binding.id,buildingId:b.id,end:binding.payload.providerPort.end,entrance:binding.payload.entrance,moves:true}]);
 assert.deepEqual(path.terminals,[{id:connection.id,roadId:connection.targetId,end:connection.payload.sourcePort.end,side:connection.payload.targetPort.side,distance:connection.payload.targetPort.distance,roadMotion:'rigid'}]);
 assert.equal(find(r.mandatoryEffects,path.id).actor,'automated');
 assert.equal(find(r.potentialEffects,connection.id).action,'rebind');
 for(const id of [b.id,path.id,binding.id,connection.id])assert(r.protectedIds.includes(id));
 assert(find(r.relationGuards,connection.id));assert(Object.isFrozen(path.entrances[0])&&Object.isFrozen(path.terminals[0]));
 const [parcel]=entities(p,'parcel'),onlyBuilding=nwInventoryGroupTranslation(p,req([b.id,parcel.id]));
 assert.equal(find(onlyBuilding.affectedAccessPaths,path.id).terminals[0].roadMotion,'stationary');
 const onlyRoad=nwInventoryGroupTranslation(p,req([connection.targetId,parcel.id]));
 assert.equal(find(onlyRoad.affectedAccessPaths,path.id).entrances[0].moves,false);
 assert(!find(onlyRoad.mandatoryEffects,b.id));assert(find(onlyRoad.potentialEffects,path.id));
});
test('independent parcels do not implicitly move buildings or roads',()=>{
 const p=gen(),[a,b]=entities(p,'parcel'),r=nwInventoryGroupTranslation(p,req([a.id,b.id]));
 assert.deepEqual(r.protectedIds,[a.id,b.id].sort());assert.deepEqual(r.mandatoryEffects.map(x=>x.id),r.intent.targetIds);
 assert(!r.movedJunctionIds.length&&!r.affectedRoads.length&&!r.affectedAccessPaths.length&&!r.potentialEffects.length);
});
test('classification preserves original authority rather than promoting implicit endpoints',()=>{
 const p=gen(),{a,b,shared}=connected(p);p.world.policies.rules.push({targetId:shared,actor:'automated',action:'translate',decision:'deny'});
 const authority=nwCreateAuthority(p.world),check=e=>authority.resolve({...e,targetId:e.id,defaultAllowed:true});
 assert.equal(check(find(nwInventoryGroupTranslation(p,req([a.id,b.id])).mandatoryEffects,shared)).allowed,false);
 assert.equal(check(find(nwInventoryGroupTranslation(p,req([a.id,b.id,shared])).mandatoryEffects,shared)).allowed,true);
 p.world.policies.locks.push({targetId:shared,aspect:'pose'});
 assert.equal(nwCreateAuthority(p.world).resolve({targetId:shared,actor:'manual',action:'translate',defaultAllowed:true}).allowed,false);
});
test('one supplied meter bounds the whole operation and refusal cannot mutate inputs',()=>{
 const p=gen(),before=structuredClone(p),{a,b}=connected(p),q=req([a.id,b.id]),qb=structuredClone(q),m=nwCreateStructureMeter(100000);
 const full=nwInventoryGroupTranslation(p,q,m),spent=m.snapshot().spent;
 assert(spent>10);assert(full.mandatoryEffects.length>2);
 const short=nwCreateStructureMeter(spent-1);
 assert.throws(()=>nwInventoryGroupTranslation(p,q,short),/work exhausted/);
 const shared=nwCreateStructureMeter(spent+3);shared.spend(4);
 assert.throws(()=>nwInventoryGroupTranslation(p,q,shared),/work exhausted/);
 assert.deepEqual(p,before);assert.deepEqual(q,qb);
});

test('canonical sort meters equal work for all selection orders and exact-budget boundaries',()=>{
 const p=gen(),ids=entities(p,'parcel').slice(0,13).map(e=>e.id),orders=[ids,[...ids].reverse(),[...ids].sort(),ids.slice(5).concat(ids.slice(0,5))];
 const m=nwCreateStructureMeter(),first=nwNormalizeGroupIntent(req(ids),m),cost=m.snapshot().spent;
 for(const order of orders){
  const budget=nwCreateStructureMeter(cost);
  assert.deepEqual(nwNormalizeGroupIntent(req(order),budget),first);
  assert.equal(budget.snapshot().remaining,0);
  assert.throws(()=>nwNormalizeGroupIntent(req(order),nwCreateStructureMeter(cost-1)),/work exhausted/);
 }
 const baseMeter=nwCreateStructureMeter(),inventory=nwInventoryGroupTranslation(p,req(ids),baseMeter),fullCost=baseMeter.snapshot().spent;
 for(const order of orders){
  const budget=nwCreateStructureMeter(fullCost);
  assert.deepEqual(nwInventoryGroupTranslation(p,req(order),budget),inventory);
  assert.equal(budget.snapshot().remaining,0);
 }
 const reordered=structuredClone(p);reordered.world.entities.reverse();reordered.world.relations.reverse();
 const budget=nwCreateStructureMeter(fullCost);
 assert.deepEqual(nwInventoryGroupTranslation(reordered,req(ids),budget),inventory);
 assert.equal(budget.snapshot().remaining,0);
});

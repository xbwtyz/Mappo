import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { nwGenerateTown,NW_GENERATOR_VERSION,NW_TOWN_PRESETS } from '../src/native/town-generator.js';
import { nwCreateStructureMeter,NW_LIMITS } from '../src/native/world-structure.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
const ns='0123456789abcdef0123456789abcdef',wn='fedcba9876543210fedcba9876543210';
const input=(preset='small',seed=42)=>({preset,seed,name:'Genesis',worldNamespace:wn,allocationNamespace:ns});
const counts=p=>p.world.entities.reduce((out,e)=>(out[e.kind]=(out[e.kind]||0)+1,out),{});
test('native generator emits a qualified inhabited world in each preset',t=>{
 const rows=[];
 for(const [preset,shape] of Object.entries(NW_TOWN_PRESETS)){
  const start=performance.now(),r=nwGenerateTown(input(preset)),w=r.project.world,c=counts(r.project);
  const homes=shape.rows*shape.columns*4;
  assert.equal(r.project.schemaVersion,12);assert.equal(w.units,'m');
  assert.equal(c.settlement,1);assert.equal(c.region,shape.rows);
  assert.equal(c.junction,shape.rows*(shape.columns+1));
  assert.equal(c.road,shape.rows*shape.columns+shape.rows-1);
  assert.equal(c.parcel,homes);assert.equal(c.building,homes);assert.equal(c.accessPath,homes);
  assert.equal(r.evidence.requiredBindings,homes);
  assert.equal(w.relations.length,shape.rows+4*homes);
  assert.equal(w.allocation.namespaces[0].highWater,w.entities.length+w.relations.length);
  assert.equal(new Set([...w.entities,...w.relations].map(e=>e.id)).size,w.entities.length+w.relations.length);
  assert.equal(r.generator.version,NW_GENERATOR_VERSION);
  assert(r.evidence.work.spent<NW_LIMITS.work);
  const verify=nwValidateRelationships(JSON.parse(JSON.stringify(r.project)));
  assert.equal(verify.requiredBindings,homes);
  rows.push({preset,entities:w.entities.length,relations:w.relations.length,homes,work:r.evidence.work.spent,validationWork:verify.work.spent,elapsedMs:performance.now()-start});
 }
 t.diagnostic('NW02_GENERATION '+JSON.stringify(rows));
});
test('seeded geometry, relationships and allocation are deterministic with injected identities',()=>{
 const a=nwGenerateTown(input('small',123)),b=nwGenerateTown(input('small',123));
 assert.deepEqual(a,b);
 const c=nwGenerateTown(input('small',124));
 assert.notDeepEqual(a.project,c.project);
 assert.deepEqual(a.project.world.entities.map(e=>e.id),c.project.world.entities.map(e=>e.id));
 assert.deepEqual(a.project.world.relations.map(r=>r.id),c.project.world.relations.map(r=>r.id));
 const otherNs='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',otherWorld='bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
 const d=nwGenerateTown({...input('small',123),worldNamespace:otherWorld,allocationNamespace:otherNs});
 assert.notEqual(d.project.world.id,a.project.world.id);
 assert(d.project.world.entities.every(e=>e.id.startsWith('e:'+otherNs+':')));
 const normalized=JSON.parse(JSON.stringify(d.project).replaceAll(otherNs,ns).replaceAll(otherWorld,wn));
 assert.deepEqual(normalized,a.project);
});
test('native road graph is connected and land can overlap a street without losing identity',()=>{
 const {project}=nwGenerateTown(input('medium')),es=project.world.entities;
 const junctions=es.filter(e=>e.kind==='junction'),roads=es.filter(e=>e.kind==='road');
 const visited=new Set([junctions[0].id]);let changed=true;
 while(changed){changed=false;for(const r of roads){
  const {startId,endId}=r.payload;
  if(visited.has(startId)&&!visited.has(endId)){visited.add(endId);changed=true;}
  if(visited.has(endId)&&!visited.has(startId)){visited.add(startId);changed=true;}
 }}
 assert.equal(visited.size,junctions.length);
 assert(es.some(e=>e.kind==='parcel'&&e.geometry.polygons[0].outer.some(p=>p.y===2)));
 assert(es.filter(e=>e.kind==='parcel').every(e=>e.payload.role==='independent'));
 assert(es.filter(e=>e.kind==='building').every(e=>e.payload.functionalClass==='access-required'));
});
test('native generation refuses unknown input, unsafe seed and budget exhaustion',()=>{
 for(const change of [{seed:-1},{seed:2**32},{seed:1.5},{seed:NaN},{preset:'unknown'},{preset:'constructor'},{legacyCity:{}},{worldNamespace:ns}]){
  assert.throws(()=>nwGenerateTown({...input(),...change}));
 }
 const q=input(),before=structuredClone(q),r=nwGenerateTown(q);
 assert.deepEqual(q,before);
 assert.equal(nwGenerateTown(q,nwCreateStructureMeter(r.evidence.work.spent)).evidence.work.remaining,0);
 assert.throws(()=>nwGenerateTown(q,nwCreateStructureMeter(r.evidence.work.spent-1)),/work exhausted/);
 assert.deepEqual(q,before);
});
test('seed extremes and several deterministic variations remain independently valid',()=>{
 for(const seed of [0,1,7,123456789,0xffffffff]){
  const r=nwGenerateTown(input('small',seed));
  assert.equal(r.evidence.requiredBindings,8);
 }
});

test('Royal Playground: every preset is connected, deterministic, editable native road geometry',()=>{
 for(const [preset,shape] of Object.entries(NW_TOWN_PRESETS)){
  const q={...input(preset),mode:'roads-only'},r=nwGenerateTown(q),w=r.project.world,c=counts(r.project);
  assert.deepEqual(nwGenerateTown(q),r);assert.equal(r.generator.mode,'roads-only');
  assert.equal(c.road,shape.rows*shape.columns+shape.rows-1);assert.equal(c.junction,shape.rows*(shape.columns+1));
  assert(!c.building&&!c.parcel&&!c.accessPath);assert.equal(w.relations.length,shape.rows);
  const roads=w.entities.filter(e=>e.kind==='road'),junctions=w.entities.filter(e=>e.kind==='junction');
  assert(roads.some(e=>e.geometry.interior.length));assert(roads.some(e=>!e.geometry.interior.length));
  const visited=new Set([junctions[0].id]);for(let i=0;i<junctions.length;i++)for(const r of roads){
   if(visited.has(r.payload.startId))visited.add(r.payload.endId);if(visited.has(r.payload.endId))visited.add(r.payload.startId);
  }
  assert.equal(visited.size,junctions.length);assert.equal(nwValidateRelationships(r.project).requiredBindings,0);
  assert.equal(w.allocation.namespaces[0].highWater,w.entities.length+w.relations.length);
  const varied=nwGenerateTown({...q,seed:43});assert.notDeepEqual(varied.project,r.project);
  assert.deepEqual(varied.project.world.entities.map(e=>e.id),w.entities.map(e=>e.id));
  for(const seed of [0,1,7,123456789,0xffffffff])assert.equal(nwValidateRelationships(nwGenerateTown({...q,seed}).project).requiredBindings,0);
  assert.deepEqual(nwGenerateTown({...input(preset),mode:'city'}),nwGenerateTown(input(preset)));
 }
 assert.throws(()=>nwGenerateTown({...input(),mode:'unknown'}),/unsupported generation mode/);
 assert.throws(()=>nwGenerateTown({...input(),mode:'roads-only'},nwCreateStructureMeter(1)),/work exhausted/);
});

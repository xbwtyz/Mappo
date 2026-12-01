import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateFactCache,nwAttachFacts,nwPureFact } from '../src/native/world-facts.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function rfHost(mode,preset='small'){
 let n=0;const h=nwCreatePreviewHost({factMode:mode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 h.generate({preset,seed:42,name:'Foreknowledge'});return h;
}
function rfApply(h,r){return h.applyMove(r,r.effects.map(e=>e.id)).document.project;}
function rfSequence(mode,preset){
 const h=rfHost(mode,preset),w=h.view().document.project.world,parcel=w.entities.find(e=>e.kind==='parcel'),building=w.entities.find(e=>e.kind==='building');
 const work=[],results=[],start=h.factStats();
 for(const q of [{targetId:parcel.id,dx:1,dy:0},{targetId:building.id,dx:1,dy:0},{targetId:parcel.id,dx:1,dy:0}]){
  const r=h.previewCoordinated({...q,allowClearance:false});work.push(r.work);results.push({effects:r.effects,strategy:r.strategy,bytes:nwCanonicalWorldBytes(rfApply(h,r))});
 }
 return {work,results,start,stats:h.factStats()};
}
test('matched cold/demand/warm native sequences preserve exact outcomes and reduce metered review work',()=>{
 for(const preset of ['small','large']){
  const cold=rfSequence('off',preset),demand=rfSequence('demand',preset),warm=rfSequence('warm',preset);
  assert.deepEqual(demand.results,cold.results);assert.deepEqual(warm.results,cold.results);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  assert(sum(warm.work)<sum(cold.work));assert(sum(demand.work)<sum(cold.work));
  assert(warm.stats.hits>0);assert(warm.stats.estimatedBytes<=warm.stats.maxEstimatedBytes);assert(warm.stats.entries<=warm.stats.maxEntries);
  console.log('FOREKNOWLEDGE '+JSON.stringify({preset,cold:{review:cold.work,adoption:cold.start.adoptionWork,maintenance:cold.stats.maintenanceWork},demand:{review:demand.work,adoption:demand.start.adoptionWork,maintenance:demand.stats.maintenanceWork,...demand.stats},warm:{review:warm.work,adoption:warm.start.adoptionWork,maintenance:warm.stats.maintenanceWork,...warm.stats}}));
 }
});
test('changed geometry, hard locks, cancellation, undo and redo do not reuse approval',()=>{
 const h=rfHost('warm'),base=h.view().document.project,w=base.world,b=w.entities.find(e=>e.kind==='building'),q={targetId:b.id,dx:1,dy:0,allowClearance:false};
 const r=h.previewCoordinated(q);h.cancelMove();assert.throws(()=>rfApply(h,r),/Stale/);
 const p=rfApply(h,h.previewCoordinated(q));assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 rfApply(h,h.previewPolicy({kind:'lock',targetId:b.id,aspect:'pose',enabled:true}));
 assert.throws(()=>h.previewCoordinated(q),/no verified.*protected/);
 const before=h.view(),stats=h.factStats();assert.throws(()=>h.open(new Uint8Array([0])));assert.equal(h.view(),before);assert.deepEqual(h.factStats(),stats);
 h.open(nwEncodeNativeDocument(before.document));assert.notEqual(h.view().session,before.session);assert.throws(()=>h.previewCoordinated(q),/no verified.*protected/);
});
test('cache uses only registered deep immutable keys, refuses mutable geometry and caps retained entries',()=>{
 const c=nwCreateFactCache(),m=nwAttachFacts(nwCreateStructureMeter(),c),g={kind:'area',polygons:[]};
 assert.throws(()=>c.registerWorld({world:{entities:[{geometry:Object.freeze(g)}]}},m),/immutable/);
 Object.freeze(g.polygons);c.registerWorld({world:{entities:[{geometry:g}]}},m);
 let computed=0;const calc=()=>{m.spend(20);computed++;return false;};
 assert.equal(nwPureFact(m,'test-v1',[g],0,calc),false);assert.equal(nwPureFact(m,'test-v1',[g],0,calc),false);assert.equal(computed,1);
 const changed={...g};assert.equal(nwPureFact(m,'test-v1',[changed],0,calc),false);assert.equal(computed,2);
 for(let i=1;i<8300;i++)nwPureFact(m,'test-v1',[g],i,calc);
 const s=c.stats();assert(s.evictions>0);assert(s.entries<=s.maxEntries);assert(s.estimatedBytes<=s.maxEstimatedBytes);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwChooseRotation,nwBuildRotation,nwVerifyRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const doc=structuredClone(host.generate({preset:'small',seed:42,name:'Alternate Rotation'}).document),w=doc.project.world;
 const road=w.entities.find(e=>e.kind==='road');
 const connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id),path=w.entities.find(e=>e.id===connection.sourceId),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===path.id),building=w.entities.find(e=>e.id===binding.sourceId);
 // Keep one north-side consumer and its original provider. A second road
 // below the old provider becomes reachable after the original turns away.
 const keep=new Set([road.id,road.payload.startId,road.payload.endId,building.id,path.id]);
 w.entities=w.entities.filter(e=>!['road','building','accessPath','junction'].includes(e.kind)||keep.has(e.id));
 const ids=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));
 const allocation=w.allocation.namespaces[0],id=()=> 'e:'+allocation.namespace+':'+(++allocation.highWater),a=id(),b=id(),alternate=id();
 for(const [entityId,x] of [[a,-10],[b,20]])w.entities.push({id:entityId,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y:-10,z:0}},payload:{}});
 w.entities.push({id:alternate,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:a,endId:b,width:6,class:'ordinary',rights:'public'}});
 host.open(nwEncodeNativeDocument(doc));return {host,road,alternate,connection,path,building,q:{operation:'rotate',targetIds:[road.id],angleDegrees:-90}};
}
const code=name=>e=>e.diagnostic?.code===name;
test('road rotation can preserve a consumer through an explicitly reviewed alternate provider',()=>{
 const {host:h,alternate,connection,q}=fixture(),base=h.view();
 const review=h.previewRotation(q);assert.equal(review.strategy,'alternate-provider');assert.equal(h.view(),base);
 assert(review.effects.some(e=>e.id===connection.id&&e.action==='rebind'));
 const after=h.applyMove(review,review.effects.map(e=>e.id));
 assert.equal(after.document.project.world.relations.find(r=>r.id===connection.id).targetId,alternate);
 assert.deepEqual(after.document.project.world.entities.map(e=>e.id),base.document.project.world.entities.map(e=>e.id));
 assert.deepEqual(after.document.project.world.allocation,base.document.project.world.allocation);
 h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
});
test('alternate provider replay is fixed and rejects forged, duplicated or unused reviewed rows',()=>{
 const {host,q}=fixture(),base=host.view().document.project,chosen=nwChooseRotation(base,q,nwCreateStructureMeter());
 assert.equal(chosen.strategy,'alternate-provider');assert.equal(chosen.reassignments.length,1);
 const replay=nwBuildRotation(base,q,nwCreateStructureMeter(),chosen.strategy,chosen.reassignments);
 assert.deepEqual(replay.project,chosen.proposal.project);
 nwVerifyRotationDelta(base,replay.project,q,replay.effects,nwCreateStructureMeter(),chosen.strategy,chosen.reassignments);
 const row=chosen.reassignments[0];
 for(const rows of [[{...row,distance:row.distance+1}],[row,row],[]])assert.throws(()=>nwBuildRotation(base,q,nwCreateStructureMeter(),chosen.strategy,rows),code('INTERNAL_VERIFICATION_DEFECT'));
 const forged=structuredClone(replay.project);forged.world.relations.find(r=>r.id===row.connectionId).targetId=q.targetIds[0];
 assert.throws(()=>nwVerifyRotationDelta(base,forged,q,replay.effects,nwCreateStructureMeter(),chosen.strategy,chosen.reassignments),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('new provider protection and denied connection rebinding leave the accepted city unchanged',()=>{
 for(const mode of ['road','connection']){
  const {host:h,alternate,connection,q}=fixture();
  const policy=mode==='road'?{kind:'lock',targetId:alternate,aspect:'function',enabled:true}:{kind:'rule',targetId:connection.id,actor:'automated',action:'rebind',decision:'deny'};
  const p=h.previewPolicy(policy);h.applyMove(p,p.effects.map(e=>e.id));const base=h.view(),history=h.history();
  assert.throws(()=>h.previewRotation(q));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
 }
});

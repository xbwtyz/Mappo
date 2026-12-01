import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwNormalizeClearance,nwPlanClearance,nwBuildClearance,nwVerifyClearanceDelta } from '../src/native/world-clearance.js';
function clearFixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const view=host.generate({preset:'small',seed:42,name:'Clearance'}),document=structuredClone(view.document),w=document.project.world;
 const obstacle=w.entities.filter(e=>e.kind==='building').sort((a,b)=>b.geometry.transform.y-a.geometry.transform.y)[0];
 const a=w.allocation.namespaces[0],target=structuredClone(obstacle);target.id='e:'+a.namespace+':'+(++a.highWater);target.origin='authored';
 target.geometry.transform.y+=30;target.payload.functionalClass='decorative';target.payload.ports=[];w.entities.push(target);
 const base=host.open(nwEncodeNativeDocument(document)).document.project;
 return {host,base,target,obstacle,intent:{operation:'adaptive-move',targetId:target.id,dx:0,dy:-30}};
}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
const canonical=p=>nwCanonicalWorldBytes(p);
test('manual parcel retirement leaves buildings, access and permanent allocation untouched',()=>{
 const {host:h,base}=clearFixture(),parcel=base.world.entities.find(e=>e.kind==='parcel');
 const r=h.previewClearance({operation:'retire',targetId:parcel.id});
 assert(r.effects.some(e=>e.id===parcel.id&&e.actor==='manual'));
 assert.equal(h.view().document.project,base);
 const p=apply(h,r);assert(!p.world.entities.some(e=>e.id===parcel.id));
 assert.deepEqual(p.world.entities.filter(e=>e.kind!=='parcel'),base.world.entities.filter(e=>e.kind!=='parcel'));
 assert.deepEqual(p.world.allocation,base.world.allocation);
 assert.deepEqual(canonical(h.undo().document.project),canonical(base));
 assert.deepEqual(canonical(h.redo().document.project),canonical(p));
});
test('adaptive building movement retires only exact generated obstruction and its exclusive path',()=>{
 const {host:h,base,target,obstacle,intent}=clearFixture();
 assert.throws(()=>h.previewMove(intent),/building overlap|touch/);
 const r=h.previewClearance(intent),binding=base.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===obstacle.id);
 assert.deepEqual(r.effects.filter(e=>e.kind==='building'&&e.action==='retire').map(e=>e.id),[obstacle.id]);
 assert(r.effects.some(e=>e.id===binding.targetId&&e.actor==='automated'));
 assert.equal(h.view().document.project,base);h.cancelMove();assert.throws(()=>apply(h,r),/Stale/);
 const r2=h.previewClearance(intent);assert.throws(()=>h.applyMove(r2,[]),/consent/);assert.equal(h.view().document.project,base);
 const p=apply(h,h.previewClearance(intent)),removed=new Set(r.effects.filter(e=>e.action==='retire').map(e=>e.id));
 for(const e of base.world.entities)if(e.id!==target.id&&!removed.has(e.id))assert.deepEqual(p.world.entities.find(x=>x.id===e.id),e);
 assert(!p.world.entities.some(e=>e.id===obstacle.id||e.id===binding.targetId));
 assert.equal(p.world.entities.find(e=>e.id===target.id).geometry.transform.y,obstacle.geometry.transform.y);
 assert.deepEqual(p.world.allocation,base.world.allocation);
 assert.deepEqual(canonical(nwDecodeNativeDocument(h.save()).document.project),canonical(p));
 assert.deepEqual(canonical(h.undo().document.project),canonical(base));assert.deepEqual(canonical(h.redo().document.project),canonical(p));
});
test('clear direct move never retires anything',()=>{
 const {host:h,intent}=clearFixture(),r=h.previewClearance({...intent,dy:-1});
 assert(r.effects.every(e=>e.action!=='retire'));
 apply(h,r);
});
test('authored blockers, hard locks and explicit policy-bearing retirement refuse',()=>{
 const {base,obstacle,intent}=clearFixture();
 const authored=structuredClone(base);authored.world.entities.find(e=>e.id===obstacle.id).origin='authored';
 assert.throws(()=>nwPlanClearance(authored,intent),/authored or ineligible/);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:obstacle.id,aspect:'existence'});
 assert.throws(()=>nwPlanClearance(locked,intent),/hard-protected/);
 const policy=structuredClone(base);policy.world.policies.rules.push({targetId:obstacle.id,actor:'automated',action:'retire',decision:'deny'});
 assert.throws(()=>nwPlanClearance(policy,intent),/permission denied/);
 policy.world.policies.rules[0].decision='allow';
 assert.throws(()=>nwPlanClearance(policy,intent),/explicit policy/);
});
test('independent retirement verifier rejects missing effects, unexpected retirement and altered intent',()=>{
 const {base,intent,target}=clearFixture(),i=nwNormalizeClearance(intent),plan=nwPlanClearance(base,i),r=nwBuildClearance(base,i,plan);
 assert.deepEqual(nwVerifyClearanceDelta(base,r.project,i,plan,r.effects),r.effects);
 assert.throws(()=>nwVerifyClearanceDelta(base,r.project,i,plan,r.effects.filter(e=>e.action!=='retire')),/effect inventory/);
 const bad=structuredClone(r.project);bad.world.entities=bad.world.entities.filter(e=>e.id!==base.world.entities.find(x=>x.kind==='parcel').id);
 assert.throws(()=>nwVerifyClearanceDelta(base,bad,i,plan,r.effects),/retirement inventory/);
 const moved=structuredClone(r.project);moved.world.entities.find(e=>e.id===target.id).geometry.transform.y+=1;
 assert.throws(()=>nwVerifyClearanceDelta(base,moved,i,plan,r.effects),/displacement/);
});
test('manual building retirement includes the generated exclusive route and all incident relations',()=>{
 const {host:h,base,obstacle}=clearFixture(),binding=base.world.relations.find(e=>e.kind==='access-binding'&&e.sourceId===obstacle.id);
 const r=h.previewClearance({operation:'retire',targetId:obstacle.id}),p=apply(h,r);
 assert(r.effects.some(e=>e.id===obstacle.id&&e.actor==='manual'));
 assert(r.effects.some(e=>e.id===binding.targetId&&e.actor==='automated'));
 assert(!p.world.relations.some(e=>[obstacle.id,binding.targetId].includes(e.sourceId)||[obstacle.id,binding.targetId].includes(e.targetId)));
 assert.deepEqual(p.world.entities.filter(e=>e.kind==='parcel'),base.world.entities.filter(e=>e.kind==='parcel'));
});

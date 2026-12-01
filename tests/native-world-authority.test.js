import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreateAuthority,nwNormalizePolicy,nwBuildPolicy,nwVerifyPolicyDelta } from '../src/native/world-authority.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwBuildTranslation } from '../src/native/world-transformation.js';
function authFixture(){let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});const base=host.generate({preset:'medium',seed:42,name:'Authority'}).document.project;const parcel=base.world.entities.find(e=>e.kind==='parcel'),region=base.world.entities.find(e=>e.id===base.world.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===parcel.id).targetId),root=base.world.entities.find(e=>e.kind==='settlement');return {host,base,parcel,region,root};}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
const rule=(targetId,decision,actor='manual',action='translate')=>({targetId,actor,action,decision});
test('nearest explicit scope wins, direct overrides ordinary deny but never inherited hard lock',()=>{
 const {base,parcel,region,root}=authFixture(),w=structuredClone(base.world),q={targetId:parcel.id,actor:'manual',action:'translate'};
 w.policies.rules.push(rule(root.id,'deny'),rule(region.id,'allow'));
 assert.equal(nwCreateAuthority(w).resolve(q).allowed,true);
 w.policies.rules.push(rule(parcel.id,'deny'));assert.equal(nwCreateAuthority(w).resolve(q).reason,'direct-rule');
 w.policies.rules.at(-1).decision='allow';w.policies.locks.push({targetId:root.id,aspect:'pose'});
 assert.equal(nwCreateAuthority(w).resolve(q).reason,'hard-lock');
 assert.equal(nwCreateAuthority(w).resolve({...q,action:'reshape'}).allowed,true);
});
test('incomparable membership scopes deny on tie, independent of rule or relation order',()=>{
 const {base,parcel,region}=authFixture(),w=structuredClone(base.world),other=w.entities.find(e=>e.kind==='region'&&e.id!==region.id);
 const a=w.allocation.namespaces[0];w.relations.push({id:'e:'+a.namespace+':'+(++a.highWater),kind:'member-of',sourceId:parcel.id,targetId:other.id,payload:{role:'member'}});
 w.policies.rules.push(rule(region.id,'allow'),rule(other.id,'deny'));
 const q={targetId:parcel.id,actor:'manual',action:'translate'},first=nwCreateAuthority(w).resolve(q);assert.equal(first.allowed,false);
 w.policies.rules.reverse();w.relations.reverse();assert.deepEqual(nwCreateAuthority(w).resolve(q),first);
 w.policies.rules.push(rule(parcel.id,'allow'));assert.equal(nwCreateAuthority(w).resolve(q).allowed,true);
});
test('owner policy edit is reviewed, reversible, persisted and cannot change geometry',()=>{
 const {host:h,base,parcel}=authFixture(),q={kind:'lock',targetId:parcel.id,aspect:'pose',enabled:true};
 const r=h.previewPolicy(q);assert.equal(h.view().document.project,base);assert.throws(()=>h.applyMove(r,[]),/consent/);
 const locked=apply(h,h.previewPolicy(q));assert.deepEqual(locked.world.entities,base.world.entities);
 assert.throws(()=>h.previewMove({targetId:parcel.id,dx:1,dy:0}),/protected/);
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(locked));
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(locked));
 apply(h,h.previewPolicy({...q,enabled:false}));assert(h.previewMove({targetId:parcel.id,dx:1,dy:0}));
});
test('inherited deny blocks actual geometry, direct override and actor separation are enforced',()=>{
 const {base,parcel,region}=authFixture(),p=structuredClone(base),intent={targetId:parcel.id,dx:1,dy:0};
 p.world.policies.rules.push(rule(region.id,'deny'));assert.throws(()=>nwBuildTranslation(p,intent),/permission denied/);
 p.world.policies.rules.push(rule(parcel.id,'allow'));assert(nwBuildTranslation(p,intent));
 p.world.policies.rules.push(rule(parcel.id,'deny','automated'));
 assert(nwBuildTranslation(p,intent));
});
test('policy verifier rejects unrelated facts and false inventory',()=>{
 const {base,parcel}=authFixture(),i=nwNormalizePolicy({kind:'rule',...rule(parcel.id,'deny')}),r=nwBuildPolicy(base,i);
 assert.deepEqual(nwVerifyPolicyDelta(base,r.project,i,r.effects),r.effects);
 assert.throws(()=>nwVerifyPolicyDelta(base,r.project,i,[]),/inventory/);
 const bad=structuredClone(r.project);bad.world.entities.find(e=>e.id===parcel.id).geometry.polygons[0].outer[0].x++;
 assert.throws(()=>nwVerifyPolicyDelta(base,bad,i,r.effects),/non-policy/);
});

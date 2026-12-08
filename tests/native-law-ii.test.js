import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorHost} from '../src/native/engine/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/engine/world-structure.js';
import {nwAdministrativeImpact,nwVerifyLandDelta,nwReserveLand,nwBuildLand,nwNormalizeLandIntent} from '../src/native/engine/world-land.js';
import {nwCreateAuthority,nwVerifyPolicyDelta} from '../src/native/engine/world-authority.js';
import {nwCreatePublicApi} from '../src/native/public-api.js';
function fixture(){let n=800000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.generate({preset:'small',seed:42,name:'Royal Law II'});const w=h.view().document.project.world,p=w.entities.find(e=>e.kind==='parcel'),link=w.relations.find(r=>r.kind==='admin-owner'&&r.sourceId===p.id);const q=h.previewLand({operation:'container-create',containerKind:'region',minX:500,minY:500,maxX:510,maxY:510}),out=h.applyMove(q,q.effects.map(e=>e.id)),other=out.document.project.world.entities.find(e=>!w.entities.some(x=>x.id===e.id));return {h,p,link,other};}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
const policy=(h,id,decision,actor='manual',action='translate')=>apply(h,h.previewPolicy({kind:'rule',targetId:id,actor,action,decision}));
const move=(f)=>({operation:'admin-reassign',relationId:f.link.id,targetId:f.other.id});
function integration(h){return nwCreatePublicApi({view:()=>h.view(),requestReview:q=>q.operation==='policy'?h.previewPolicy(q):h.previewLand(q),isReviewCurrent:r=>h.isReviewCurrent(r),requestApply:(r,ids)=>h.applyMove(r,ids),requestCancel:()=>h.cancelMove(),requestHistory:d=>h[d](),getHistory:()=>h.history(),getWork:()=>h.attemptWork(),requestSave:()=>h.save(),requestOpen:b=>h.open(b),requestAuthorityAudit:id=>h.authorityAudit(id),requestAdministrativeImpact:q=>h.administrativeImpact(q),normalizeLawIntent:q=>h.normalizeLawIntent(q)});}
test('RW-1B read-only impact reports descendant and incident changes, preserves pending review, and refuses exhausted proof',()=>{
 const f=fixture(),{h,p,link}=f;policy(h,link.targetId,'deny');const base=h.view(),history=h.history(),pending=h.previewPolicy({kind:'rule',targetId:p.id,actor:'automated',action:'rotate',decision:'deny'});
 const r=h.administrativeImpact(move(f));assert.equal(r.authorization,false);assert.equal(r.revision,base.revision);assert.equal(r.authorityPreserved,false);assert(r.records.some(x=>x.id===p.id&&x.changes.some(d=>d.action==='translate'&&d.actor==='manual')));assert(r.records.some(x=>x.id===link.id));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);assert(h.isReviewCurrent(pending));
 assert.throws(()=>nwAdministrativeImpact(base.document.project,move(f),nwCreateStructureMeter(10)),/work exhausted/);assert.equal(h.view(),base);
});
test('RW-1C explicit preserving transfer supports equal policy scopes, exact consent, replay and archive; changed permissions refuse',()=>{
 const f=fixture(),{h,p,link,other}=f;policy(h,link.targetId,'deny');const base=h.view();assert.throws(()=>h.previewLand({...move(f),preserveAuthority:true}),/changes effective permissions/);assert.equal(h.view(),base);
 policy(h,other.id,'deny');const before=h.view().document.project;assert.throws(()=>h.previewLand(move(f)),/policy reconciliation/);
 const r=h.previewLand({...move(f),preserveAuthority:true});assert.equal(r.authorityImpact.authorityPreserved,true);assert.throws(()=>h.applyMove(r,[]),/consent/);h.cancelMove();assert.deepEqual(h.view().document.project,before);
 const after=apply(h,h.previewLand({...move(f),preserveAuthority:true}));assert.equal(after.world.relations.find(x=>x.id===link.id).targetId,other.id);assert.deepEqual(after.world.entities,before.world.entities);h.undo();assert.deepEqual(h.view().document.project,before);h.redo();assert.deepEqual(h.view().document.project,after);const bytes=h.save();h.open(bytes);assert.equal(h.view().document.project.world.relations.find(x=>x.id===link.id).targetId,other.id);
 const locked=fixture();apply(locked.h,locked.h.previewPolicy({kind:'lock',targetId:locked.p.id,aspect:'geometry',enabled:true}));assert.throws(()=>locked.h.previewLand({...move(locked),preserveAuthority:true}),/protected/);
});
test('RW-1D explicit split copies direct rules and merge reconciles them without loss; tampering and incompatible rules refuse',()=>{
 const {h,p}=fixture();policy(h,p.id,'deny');const before=h.view().document.project,ring=p.geometry.polygons[0].outer,cut=(Math.min(...ring.map(v=>v.x))+Math.max(...ring.map(v=>v.x)))/2,q={operation:'split',targetId:p.id,axis:'x',cut,policyLineage:'preserve'};
 assert.throws(()=>h.previewLand({...q,policyLineage:'drop'}),/lineage/);const r=h.previewLand(q);assert.equal(r.policyTransfers.length,1);const after=apply(h,r),fresh=after.world.entities.find(e=>!before.world.entities.some(x=>x.id===e.id));assert(after.world.policies.rules.some(x=>x.targetId===fresh.id&&x.decision==='deny'));assert.equal(after.world.policies.rules.filter(x=>x.targetId===p.id).length,1);
 const merged=apply(h,h.previewLand({operation:'land-merge',targetId:p.id,otherId:fresh.id,policyLineage:'preserve'}));assert(!merged.world.entities.some(x=>x.id===fresh.id));assert.equal(merged.world.policies.rules.filter(x=>x.targetId===p.id).length,1);assert(!merged.world.policies.rules.some(x=>x.targetId===fresh.id));h.undo();assert(h.view().document.project.world.entities.some(x=>x.id===fresh.id));
 policy(h,fresh.id,'allow');assert.throws(()=>h.previewLand({operation:'land-merge',targetId:p.id,otherId:fresh.id,policyLineage:'preserve'}),/conflicting direct rules/);
});
test('RW-1D retired unruled container preserves contents and permissions; rule-bearing retirement remains explicit refusal',()=>{
 const f=fixture(),{h,p,link,other}=f;policy(h,link.targetId,'deny');apply(h,h.previewLand({operation:'admin-attach',sourceId:p.id,targetId:other.id,relationKind:'member-of',preserveAuthority:true}));const before=h.view().document.project;
 const after=apply(h,h.previewLand({operation:'container-retire',targetId:other.id,policyLineage:'preserve'}));assert(after.world.entities.some(x=>x.id===p.id));assert.equal(nwCreateAuthority(after.world).resolve({targetId:p.id,actor:'manual',action:'translate'}).allowed,false);assert.deepEqual(after.world.policies,before.world.policies);h.undo();policy(h,other.id,'allow');assert.throws(()=>h.previewLand({operation:'container-retire',targetId:other.id,policyLineage:'preserve'}),/policy reconciliation/);
});
test('RW-1E owner recovery presets preserve manual decisions and hard locks, verify independently and roundtrip',()=>{
 const {h,p}=fixture();policy(h,p.id,'deny','manual','rotate');apply(h,h.previewPolicy({kind:'lock',targetId:p.id,aspect:'pose',enabled:true}));const before=h.view().document.project,q={operation:'policy',kind:'recovery-preset',targetId:p.id,mode:'adapt'},r=h.previewPolicy(q),after=apply(h,r);assert.equal(after.world.policies.rules.filter(x=>x.targetId===p.id&&x.actor==='automated').length,9);assert.deepEqual(after.world.policies.locks,before.world.policies.locks);assert.equal(nwCreateAuthority(after.world).resolve({targetId:p.id,actor:'automated',action:'translate'}).reason,'hard-lock');
 const bad=structuredClone(after);bad.world.policies.locks=[];assert.throws(()=>nwVerifyPolicyDelta(before,bad,q,r.effects),/differs/);h.undo();assert.deepEqual(h.view().document.project,before);h.redo();const bytes=h.save();h.open(bytes);assert.equal(h.view().document.project.world.policies.rules.filter(x=>x.actor==='automated').length,9);apply(h,h.previewPolicy({...q,mode:'inherit'}));assert.equal(h.view().document.project.world.policies.rules.filter(x=>x.actor==='automated').length,0);
});
test('RW-1F public Law requests are immutable, reject getters/unknown flags, and use the same host consent and stale rules',()=>{
 const f=fixture(),{h,p}=f,{api}=integration(h);const base=h.view();const report=api.world.getAdministrativeImpact(move(f));assert(Object.isFrozen(report));assert.equal(h.view(),base);const audit=api.world.getAuthorityAudit(p.id);assert.equal(audit.recovery.recommendedPreset,p.origin==='generated'?'adapt':'protect');
 let touched=false;assert.throws(()=>api.edit.previewLaw({get operation(){touched=true;return 'policy';}}));assert.equal(touched,false);assert.throws(()=>api.edit.previewLaw({...move(f),preserveAuthority:true,unknown:true}),/fields/);
 const q=api.edit.previewLaw({...move(f),preserveAuthority:true});assert.equal(q.authorityImpact.authorityPreserved,true);assert.throws(()=>api.edit.apply(q.reviewId,[]),/consent/);api.edit.cancel(q.reviewId);assert.equal(h.view(),base);assert.throws(()=>api.edit.apply(q.reviewId,q.effects.map(x=>x.id)),/review/);
 const preset=api.edit.previewLaw({operation:'policy',kind:'recovery-preset',targetId:p.id,mode:'protect'});api.edit.apply(preset.reviewId,preset.effects.map(x=>x.id));assert.equal(api.world.getAuthorityAudit(p.id).decisions.find(x=>x.actor==='automated'&&x.action==='translate').allowedWithDefaultAllowance,false);
});

test('RW-1D independent lineage verifier rejects missing rules, unrelated geometry and incomplete effects',()=>{
 const {h,p}=fixture();policy(h,p.id,'deny');const base=h.view().document.project,x=p.geometry.polygons[0].outer.map(v=>v.x),i=nwNormalizeLandIntent({operation:'split',targetId:p.id,axis:'x',cut:(Math.min(...x)+Math.max(...x))/2,policyLineage:'preserve'}),res=nwReserveLand(base,i,nwCreateStructureMeter()),built=nwBuildLand(base,i,res);
 assert.deepEqual(nwVerifyLandDelta(base,built.project,i,res,built.effects),built.effects);
 const fresh=built.project.world.entities.find(e=>!base.world.entities.some(a=>a.id===e.id));
 const missing=structuredClone(built.project);missing.world.policies.rules=missing.world.policies.rules.filter(r=>r.targetId!==fresh.id);assert.throws(()=>nwVerifyLandDelta(base,missing,i,res,built.effects),/lineage policy delta/);
 const geometry=structuredClone(built.project);geometry.world.entities.find(e=>e.id===fresh.id).geometry.polygons[0].outer[0].x+=.1;assert.throws(()=>nwVerifyLandDelta(base,geometry,i,res,built.effects),/unexpected new parcel|incorrect|unexpected new entity/);
 assert.throws(()=>nwVerifyLandDelta(base,built.project,i,res,[]),/inventory/);
});
test('Royal Law receipt refuses false green source, browser, proof, consent and recovery substitutions',async()=>{
 const {verifyRoyalLawReceipt}=await import('../scripts/development/royal-law-browser.mjs'),m={source:'a'.repeat(40),sha256:'b'.repeat(64),engine:'firefox',runId:'12',attempt:'1',inputSha256:'c'.repeat(64)},r={...m,version:1,kind:'royal-law-ii',status:'passed',qualification:false,offline:true,errors:[],network:[],initialImports:1,impactReadOnly:true,cancelExact:true,transferExact:true,historyExact:true,presets:true,lineageSplit:true,lineageMerge:true,hardLockPreserved:true,savedReopened:true,elapsedMs:1,proofs:Array.from({length:6},()=>({review:{limit:2000000,success:true,spent:1},apply:{limit:4000000,success:true,spent:1},independent:{status:'passed',limit:6000000,spent:1}}))};assert(verifyRoyalLawReceipt(r,m));
 for(const change of [x=>x.source='d'.repeat(40),x=>x.engine='chromium',x=>x.attempt='2',x=>x.initialImports=2,x=>x.qualification=true,x=>x.cancelExact=false,x=>x.savedReopened=false,x=>x.hardLockPreserved=false,x=>x.proofs.pop(),x=>x.proofs[0].apply.spent=4000001,x=>delete x.proofs[0].independent.status,x=>x.errors.push('failure')]){const bad=structuredClone(r);change(bad);assert.throws(()=>verifyRoyalLawReceipt(bad,m));}
});

test('RW-1E recovery presets govern real coordinated access repair without changing manual rules or budgets',()=>{
 const {h}=fixture(),id=h.view().document.project.world.entities.find(e=>e.kind==='building').id,q={targetId:id,dx:0,dy:1,allowClearance:false},original=h.previewCoordinated(q),path=original.effects.find(e=>e.kind==='accessPath');assert(path);h.cancelMove();
 apply(h,h.previewPolicy({operation:'policy',kind:'recovery-preset',targetId:path.id,mode:'protect'}));const before=h.view(),history=h.history();assert.throws(()=>h.previewCoordinated(q),/no verified coordinated movement/);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 apply(h,h.previewPolicy({operation:'policy',kind:'recovery-preset',targetId:path.id,mode:'adapt'}));const r=h.previewCoordinated(q);apply(h,r);const work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
});

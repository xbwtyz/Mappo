import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwChooseAccessService} from '../src/native/world-access-service.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwNormalizeConnectivityPolicy,nwNewConnectivityLossIds,nwAssertExactConnectivityLoss,nwReviewConnectivity,nwVerifyConnectivityReview} from '../src/native/world-connectivity-policy.js';
const meter=()=>nwCreateStructureMeter(),code=c=>e=>e.diagnostic?.code===c;
function fixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const base=h.generate({preset:'small',seed:42,name:'Common Law'}).document.project;
 const [a,b]=base.world.entities.filter(e=>e.kind==='building');
 const cut=(p,id)=>nwChooseAccessService(p,{operation:'access-disconnect',targetId:id},meter()).proposal;
 const one=cut(base,a.id),two=cut(one.project,b.id);
 return {base,a,b,one,two};
}
test('Common Law: strict default, exact explicit/permissive authorization, canonical loss set',()=>{
 const {base,a,b,one,two}=fixture(),strict={operation:'coordinated-move',targetId:a.id},permissive={...strict,allowAccessLoss:true};
 assert.deepEqual(nwNormalizeConnectivityPolicy(strict),{mode:'strict',scope:[],explicit:false});
 assert.deepEqual(nwReviewConnectivity(base,base,strict,[],[],meter()),{mode:'strict',authorizedLossIds:[]});
 assert.deepEqual(nwNewConnectivityLossIds(base,two.project,meter()),[a.id,b.id].sort());
 assert.deepEqual(nwAssertExactConnectivityLoss(base,two.project,[b.id,a.id],meter()),[a.id,b.id].sort());
 assert.throws(()=>nwReviewConnectivity(base,one.project,strict,[],one.effects,meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(base,one.project,strict,[a.id],one.effects,meter()),code('RELATIONSHIP_CONFLICT'));
 const r=nwReviewConnectivity(base,one.project,permissive,[a.id],one.effects,meter());
 assert.deepEqual(r,{mode:'permissive',authorizedLossIds:[a.id]});assert(Object.isFrozen(r.authorizedLossIds));
 assert.deepEqual(nwReviewConnectivity(base,one.project,one.intent,one.accessLossIds,one.effects,meter()),r);
 assert.deepEqual(nwVerifyConnectivityReview(base,one.project,permissive,[a.id],one.effects,r,meter()),r);
 assert.throws(()=>nwReviewConnectivity(base,two.project,permissive,[a.id],one.effects,meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(base,two.project,permissive,[a.id,b.id],[...one.effects,...two.effects],meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(base,base,one.intent,[],[],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwReviewConnectivity(base,base,permissive,[a.id],one.effects,meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(base,one.project,permissive,[a.id,a.id],one.effects,meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwReviewConnectivity(base,one.project,permissive,[a.id],[],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwReviewConnectivity(base,one.project,permissive,[a.id],[...one.effects,...one.effects],meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyConnectivityReview(base,one.project,permissive,[a.id],one.effects,{...r,authorizedLossIds:[]},meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyConnectivityReview(base,one.project,permissive,[a.id],one.effects,{...r,mode:'strict'},meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwReviewConnectivity(base,one.project,permissive,[a.id],one.effects,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('Common Law: prior disconnection is not new loss; retiring the consumer is not disconnecting it',()=>{
 const {base,a,b,one,two}=fixture(),strict={targetId:a.id},permissive={targetId:b.id,allowAccessLoss:true};
 assert.deepEqual(nwReviewConnectivity(one.project,one.project,strict,[],[],meter()),{mode:'strict',authorizedLossIds:[]});
 assert.deepEqual(nwReviewConnectivity(one.project,two.project,permissive,[b.id],two.effects,meter()).authorizedLossIds,[b.id]);
 const retired=structuredClone(one.project);
 retired.world.entities=retired.world.entities.filter(e=>e.id!==a.id);
 retired.world.relations=retired.world.relations.filter(e=>e.sourceId!==a.id&&e.targetId!==a.id);
 assert.deepEqual(nwNewConnectivityLossIds(base,retired,meter()),[]);
 // This is an admission-policy unit witness, not an accepted world: a
 // newly created disconnected functional building must never be treated
 // as an authorized existing consumer.
 const created=structuredClone(one.project);created.world.entities.push({...a,id:b.id.replace(/:\d+$/,':999999')});
 const id=created.world.entities.at(-1).id;
 assert.throws(()=>nwReviewConnectivity(one.project,created,{targetId:id,allowAccessLoss:true},[id],[{id,kind:'building',action:'create'}],meter()),code('RELATIONSHIP_CONFLICT'));
});

test('RP-1 ratified draft validity differs from strict functional completeness, not structural integrity',()=>{
 const {base,a,one}=fixture();
 nwValidateRelationships(base,meter(),{strictConnectivity:true});nwValidateRelationships(one.project,meter());
 assert.equal(one.project.world.entities.find(e=>e.id===a.id).payload.functionalClass,'access-required');
 assert.throws(()=>nwValidateRelationships(one.project,meter(),{strictConnectivity:true}),code('RELATIONSHIP_CONFLICT'));
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const generated=host.generate({preset:'small',seed:42,name:'Royal Protection'}).document;
 const bytes=nwEncodeNativeDocument({...generated,project:one.project}),decoded=nwDecodeNativeDocument(bytes).document;
 assert.deepEqual(nwCanonicalWorldBytes(decoded.project),nwCanonicalWorldBytes(one.project));
 const invalid=structuredClone(one.project),decor=invalid.world.entities.filter(e=>e.kind==='building');
 decor[0].geometry.transform.x=decor[1].geometry.transform.x;decor[0].geometry.transform.y=decor[1].geometry.transform.y;
 assert.throws(()=>nwValidateRelationships(invalid,meter()),code('GEOMETRIC_CONFLICT'));
 assert.throws(()=>nwEncodeNativeDocument({...generated,project:invalid}),code('GEOMETRIC_CONFLICT'));
});

test('disconnected replication admission separates new creation from existing loss',()=>{
 const {a,b,one,two}=fixture(),before=one.project,after=structuredClone(before);
 const id=b.id.replace(/:\d+$/,':999999');
 after.world.entities.push({...a,id});
 const q={operation:'replicate',mode:'copy',targetIds:[a.id]},effects=[{id,kind:'building',action:'create'}];
 const r=nwReviewConnectivity(before,after,q,[],effects,meter());
 assert.deepEqual(r,{mode:'strict',authorizedLossIds:[],createdDisconnectedIds:[id]});
 assert.deepEqual(nwVerifyConnectivityReview(before,after,q,[],effects,r,meter()),r);
 assert.throws(()=>nwVerifyConnectivityReview(before,after,q,[],effects,{mode:'strict',authorizedLossIds:[]},meter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwReviewConnectivity(before,after,{...q,targetIds:[b.id]},[],effects,meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(before,two.project,q,[],[{id:b.id,kind:'building',action:'create'}],meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(before,after,q,[],[],meter()),code('RELATIONSHIP_CONFLICT'));
 assert.throws(()=>nwReviewConnectivity(before,after,{operation:'building-create'},[],effects,meter()),code('RELATIONSHIP_CONFLICT'));
});

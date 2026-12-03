import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwChooseAccessService} from '../src/native/world-access-service.js';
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

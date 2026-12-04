import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwBuildScale,nwChooseScale,nwVerifyReviewedScaleDelta,nwBuildReviewedScale } from '../src/native/world-scale-edit.js';
import { nwChooseRotation,nwBuildReviewedRotation,nwVerifyReviewedRotationDelta } from '../src/native/world-rotation-edit.js';
import { nwValidateRelationships } from '../src/native/world-relationships.js';
import { nwPosePoint } from '../src/native/world-pose.js';
import { nwTransformRouteAdmission } from '../src/native/world-access.js';
const city=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Reconnection',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const code=name=>error=>error.diagnostic?.code===name;
const request=(ids,mode='resize',factor=0.5)=>({operation:'scale',mode,targetIds:ids,factor});
function records(project){
 const w=project.world,building=w.entities.find(e=>e.kind==='building'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId),path=w.entities.find(e=>e.id===binding.targetId);
 return {building,binding,connection,path};
}
function verify(base,proposal){
 nwValidateRelationships(proposal.project,nwCreateStructureMeter());
 assert.deepEqual(proposal.project.world.entities.map(e=>e.id),base.world.entities.map(e=>e.id));
 assert.deepEqual(proposal.project.world.relations.map(r=>r.id),base.world.relations.map(r=>r.id));
 assert.deepEqual(proposal.project.world.allocation,base.world.allocation);
 const {building,binding,path}=records(proposal.project),port=building.payload.ports.find(p=>p.key===binding.payload.entrance.key);
 assert.deepEqual(path.geometry.points[binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1],{...nwPosePoint(port.point,building.geometry.transform),z:0});
}
test('resizing a functional building preserves its provider and straight access, without publishing',()=>{
 const base=city(),before=structuredClone(base),{building,connection,path}=records(base);
 const chosen=nwChooseScale(base,request([building.id]),nwCreateStructureMeter());
 assert.equal(chosen.strategy,'direct');verify(base,chosen.proposal);
 const next=records(chosen.proposal.project);
 assert.equal(next.connection.targetId,connection.targetId);assert.equal(next.path.geometry.points.length,2);
 assert.equal(next.path.payload.width,path.payload.width);assert.deepEqual(base,before);
 assert(chosen.proposal.effects.some(e=>e.id===path.id&&e.action==='reshape'));
});
test('rotated entrance is repaired against the staged resized footprint',()=>{
 const initial=city(),{building}=records(initial);
 const base=nwChooseRotation(initial,{operation:'rotate',targetIds:[building.id],angleDegrees:90},nwCreateStructureMeter()).proposal.project;
 const before=structuredClone(base),q=request([building.id]),p=nwBuildScale(base,q,nwCreateStructureMeter(),'same-provider');
 verify(base,p);assert.equal(records(p.project).connection.targetId,records(base).connection.targetId);
 const plan={strategy:'same-provider',reassignments:[]};
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,p.project,q,plan,p.effects,nwCreateStructureMeter()),p.effects);
 assert.deepEqual(nwBuildReviewedScale(base,q,plan,nwCreateStructureMeter()).project,p.project);
 assert.equal(records(p.project).building.geometry.transform.rotation,Math.PI/2);
 assert.deepEqual(base,before);
});
function alternateFixture(){
 const base=city(),w=base.world,{building,path,connection}=records(base);
 // Keep one consumer, two contiguous generated roads and their junctions.
 const kept=new Set([building.id,path.id]);
 w.entities=w.entities.filter(e=>!['building','accessPath'].includes(e.kind)||kept.has(e.id));
 const ids=new Set(w.entities.map(e=>e.id));
 w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));
 const parcel=w.entities.find(e=>e.kind==='parcel'),p=building.geometry.polygons[0].outer,t=building.geometry.transform;
 const x=t.x+p[2].x/2-96,y=t.y+p[2].y/2;
 parcel.geometry.polygons=[{outer:[{x:x-2,y:y-2},{x:x+2,y:y-2},{x:x+2,y:y+2},{x:x-2,y:y+2}],holes:[]}];
 nwValidateRelationships(base,nwCreateStructureMeter());
 return {base,building,parcel,connection};
}
test('spacing can reassign to a neighbouring road, with stable identity and fixed reviewed replay',()=>{
 const {base,building,parcel,connection}=alternateFixture(),before=structuredClone(base);
 // Make the anchor bounds symmetrical with the building's footprint so
 // the common pivot is exactly 48 metres left of the building centre.
 const p=building.geometry.polygons[0].outer,t=building.geometry.transform;
 const x=t.x+p[2].x/2-96,y=t.y+p[2].y/2,hw=p[2].x/2,hh=p[2].y/2;
 parcel.geometry.polygons=[{outer:[{x:x-hw,y:y-hh},{x:x+hw,y:y-hh},{x:x+hw,y:y+hh},{x:x-hw,y:y+hh}],holes:[]}];
 const accepted=structuredClone(base),q=request([parcel.id,building.id],'spacing',2);
 const chosen=nwChooseScale(base,q,nwCreateStructureMeter());
 assert.equal(chosen.strategy,'alternate-provider');assert.equal(chosen.plan.reassignments.length,1);
 verify(base,chosen.proposal);
 assert.notEqual(records(chosen.proposal.project).connection.targetId,connection.targetId);
 assert.deepEqual(records(chosen.proposal.project).building.geometry.polygons,building.geometry.polygons);
 const replay=nwBuildScale(base,q,nwCreateStructureMeter(),chosen.strategy,chosen.plan.reassignments);
 assert.deepEqual(replay.project,chosen.proposal.project);assert.deepEqual(replay.effects,chosen.proposal.effects);
 assert.deepEqual(base,accepted);
});
test('pose, geometry, functional and route protections fail closed; exhaustion is not a refusal',()=>{
 for(const [target,aspect] of [['building','pose'],['building','geometry'],['building','function'],['path','geometry']]){
  const base=city(),r=records(base);base.world.policies.locks.push({targetId:r[target].id,aspect});
  const before=structuredClone(base);
  assert.throws(()=>nwChooseScale(base,request([r.building.id]),nwCreateStructureMeter()),code('AUTHORITY_RESTRICTION'));
  assert.deepEqual(base,before);
 }
 const base=city();assert.throws(()=>nwChooseScale(base,request([records(base).building.id]),nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});

import { nwCreatePreviewHost } from '../src/native/preview-host.js';
test('independent scaling verification rejects forged geometry, effects and metadata',()=>{
 const base=city(),{building,path}=records(base),q=request([building.id]),m=nwCreateStructureMeter();
 const {proposal,plan}=nwChooseScale(base,q,m);
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,proposal.project,q,plan,proposal.effects,m),proposal.effects);
 assert.deepEqual(nwBuildReviewedScale(base,q,plan,m).project,proposal.project);
 for(const mutate of [
  p=>{records(p).building.geometry.transform.x+=1;},
  p=>{records(p).path.geometry.points[0].x+=1;},
  p=>{p.world.name+=' forged';}
 ]){
  const forged=structuredClone(proposal.project);mutate(forged);
  assert.throws(()=>nwVerifyReviewedScaleDelta(base,forged,q,plan,proposal.effects,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 }
 assert.throws(()=>nwVerifyReviewedScaleDelta(base,proposal.project,q,plan,proposal.effects.filter(e=>e.id!==path.id),nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('fixed alternate review verifies and refuses a changed station',()=>{
 const {base,building,parcel}=alternateFixture(),p=building.geometry.polygons[0].outer,t=building.geometry.transform;
 const x=t.x+p[2].x/2-96,y=t.y+p[2].y/2,hw=p[2].x/2,hh=p[2].y/2;
 parcel.geometry.polygons=[{outer:[{x:x-hw,y:y-hh},{x:x+hw,y:y-hh},{x:x+hw,y:y+hh},{x:x-hw,y:y+hh}],holes:[]}];
 const q=request([parcel.id,building.id],'spacing',2),{proposal,plan}=nwChooseScale(base,q,nwCreateStructureMeter());
 assert.equal(plan.strategy,'alternate-provider');
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,proposal.project,q,plan,proposal.effects,nwCreateStructureMeter()),proposal.effects);
 assert.deepEqual(nwBuildReviewedScale(base,q,plan,nwCreateStructureMeter()).project,proposal.project);
 const forged=structuredClone(plan);forged.reassignments[0].distance+=1;
 assert.throws(()=>nwBuildReviewedScale(base,q,forged,nwCreateStructureMeter()));
 assert.throws(()=>nwVerifyReviewedScaleDelta(base,proposal.project,q,forged,proposal.effects,nwCreateStructureMeter()));
});
test('scale uses atomic host consent, stale review and shared history',()=>{
 let n=0;
 const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const initial=host.generate({preset:'small',seed:42,name:'Royal host'}),q=request([records(initial.document.project).building.id]);
 let review=host.previewScale(q);
 assert.equal(host.view(),initial);
 assert.throws(()=>host.applyMove(review,[]),code('CONSENT_REQUIRED'));
 assert.equal(host.view(),initial);assert.equal(host.history().undo,0);
 review=host.previewScale(q);const stale=review;review=host.previewScale(q);
 assert.throws(()=>host.applyMove(stale,stale.effects.map(e=>e.id)),code('STALE_REVIEW'));
 assert.equal(host.view(),initial);
 review=host.previewScale(q);
 const accepted=host.applyMove(review,review.effects.map(e=>e.id));
 assert.notDeepEqual(accepted.document.project,initial.document.project);
 assert.equal(host.history().undo,1);
 assert.deepEqual(host.undo().document.project,initial.document.project);
 assert.deepEqual(host.redo().document.project,accepted.document.project);
 assert.equal(host.history().undo,1);
});

test('rotation, resize and subsequent building movement preserve named access and one reversible history',()=>{
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const first=host.generate({preset:'small',seed:42,name:'Royal composition'}),id=records(first.document.project).building.id,states=[first.document.project];
 function commit(review){
  const before=host.view().document.project,after=host.applyMove(review,review.effects.map(e=>e.id)).document.project;
  verify(before,{project:after});states.push(after);
 }
 commit(host.previewRotation({operation:'rotate',targetIds:[id],angleDegrees:90}));
 commit(host.previewScale(request([id])));
 commit(host.previewCoordinated({targetId:id,dx:0.5,dy:0,allowClearance:false}));
 assert.equal(records(host.view().document.project).building.geometry.transform.rotation,Math.PI/2);
 for(let i=states.length-2;i>=0;i--)assert.deepEqual(host.undo().document.project,states[i]);
 for(let i=1;i<states.length;i++)assert.deepEqual(host.redo().document.project,states[i]);
 const lock=host.previewPolicy({kind:'lock',targetId:id,aspect:'geometry',enabled:true});
 host.applyMove(lock,lock.effects.map(e=>e.id));
 const base=host.view(),history=host.history();
 assert.throws(()=>host.previewScale(request([id])),code('AUTHORITY_RESTRICTION'));
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
});

test('independent building resize repairs access, verifies replay and history and respects protection',()=>{
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const initial=host.generate({preset:'small',seed:42,name:'Royal axis scale'}),base=initial.document.project,{building}=records(base);
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX:.5,factorY:.75};
 const chosen=nwChooseScale(base,q,nwCreateStructureMeter());verify(base,chosen.proposal);
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,chosen.proposal.project,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
 assert.deepEqual(nwBuildReviewedScale(base,q,chosen.plan,nwCreateStructureMeter()).project,chosen.proposal.project);
 const forged=structuredClone(chosen.proposal.project);records(forged).building.geometry.polygons[0].outer[1].x+=.125;
 assert.throws(()=>nwVerifyReviewedScaleDelta(base,forged,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 const r=host.previewScale(q);assert.equal(host.view(),initial);assert.throws(()=>host.applyMove(r,[]),code('CONSENT_REQUIRED'));assert.equal(host.view(),initial);
 const fresh=host.previewScale(q),after=host.applyMove(fresh,fresh.effects.map(e=>e.id));verify(base,{project:after.document.project});
 assert.deepEqual(host.undo().document.project,base);assert.deepEqual(host.redo().document.project,after.document.project);
 const lock=host.previewPolicy({kind:'lock',targetId:building.id,aspect:'geometry',enabled:true});host.applyMove(lock,lock.effects.map(e=>e.id));const locked=host.view();
 assert.throws(()=>host.previewScale(q),code('AUTHORITY_RESTRICTION'));assert.equal(host.view(),locked);
});

test('local-axis building resize uses existing reviewed recovery and atomic history',()=>{
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const initial=host.generate({preset:'small',seed:42,name:'Royal local scale'}),base=initial.document.project,{building}=records(base);
 const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX:.5,factorY:.75,axisSpace:'local'};
 const chosen=nwChooseScale(base,q,nwCreateStructureMeter());verify(base,chosen.proposal);
 assert.deepEqual(nwVerifyReviewedScaleDelta(base,chosen.proposal.project,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
 const r=host.previewScale(q);assert.equal(host.view(),initial);
 const after=host.applyMove(r,r.effects.map(e=>e.id));verify(base,{project:after.document.project});
 assert.deepEqual(host.undo().document.project,base);assert.deepEqual(host.redo().document.project,after.document.project);
});

// Owner archive, December 2: medium seed 42, building ordinal 65,
// path 17 and connection 89. Reproduce exact accepted edited records
// atop the original complete city, not an empty-world approximation.
test('owner oblique lateral expansion recomputes the staged entrance normal and preserves the access provider',()=>{
 const base=nwGenerateTown({preset:'medium',seed:42,name:'First Living City',worldNamespace:'83b62c272ef82b3347cd334316bb014d',allocationNamespace:'b532dfbd88dea83ef6e8154168dd4ec3'}).project;
 const id=n=>'e:b532dfbd88dea83ef6e8154168dd4ec3:'+n,w=base.world,building=w.entities.find(e=>e.id===id(65)),path=w.entities.find(e=>e.id===id(17)),connection=w.relations.find(e=>e.id===id(89));
 assert.equal(building.kind,'building');assert.equal(path.kind,'accessPath');assert.equal(connection.sourceId,path.id);assert.equal(connection.targetId,id(187));
 building.geometry={kind:'localArea',polygons:[{holes:[],outer:[{x:0,y:0},{x:6.297000000000001,y:0},{x:6.297000000000001,y:8.396},{x:0,y:8.396}]}],transform:{rotation:-0.6318615490995072,x:55.61084286043308,y:56.622165406840374,z:0}};
 building.payload.ports[0].point={x:3.1485000000000003,y:0};
 path.geometry.points=[{x:58.1514600353938,y:54.762510433385714,z:0},{x:55.368972684637704,y:50.96114122600558,z:0},{x:55.368972684637704,y:47,z:0}];
 connection.payload.targetPort.distance=7.368972684637704;
 nwValidateRelationships(base,nwCreateStructureMeter());
 const before=structuredClone(base),points=building.geometry.polygons[0].outer.map(p=>nwPosePoint(p,building.geometry.transform));
 const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x)),y=(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2;
 // The screenshots show a world-aligned frame; the exact failed
 // pointer sample was not saved. Test both opposing edge anchors at a
 // representative 35% expansion and a smaller 20% expansion.
 for(const factorX of [1.2,1.35])for(const x of [minX,maxX]){
  const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX,factorY:1,pivot:{x,y}};
  assert.throws(()=>nwBuildScale(base,q,nwCreateStructureMeter(),'direct'),code('RELATIONSHIP_CONFLICT'));
  const chosen=nwChooseScale(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(nwVerifyReviewedScaleDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
  assert.deepEqual(nwBuildReviewedScale(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
  assert.deepEqual(after.world.allocation,base.world.allocation);
  const next=after.world.entities.find(e=>e.id===building.id),route=after.world.entities.find(e=>e.id===path.id),edge=after.world.relations.find(e=>e.id===connection.id);
  assert.equal(edge.targetId,connection.targetId);assert.equal(edge.payload.targetPort.side,'left');
  assert.equal(next.geometry.transform.rotation,building.geometry.transform.rotation);
  const ring=next.geometry.polygons[0].outer,a=nwPosePoint(ring[0],next.geometry.transform),b=nwPosePoint(ring[1],next.geometry.transform),p=route.geometry.points[0],r=route.geometry.points[1];
  assert(Math.abs((b.x-a.x)*(r.x-p.x)+(b.y-a.y)*(r.y-p.y))<1e-9);
  assert.deepEqual(p,{...nwPosePoint(next.payload.ports[0].point,next.geometry.transform),z:0});
  assert(chosen.proposal.effects.some(e=>e.id===path.id&&e.action==='reshape'));
  const affected=new Set(chosen.proposal.effects.map(e=>e.id));
  for(const entity of base.world.entities)if(!affected.has(entity.id))assert.deepEqual(after.world.entities.find(e=>e.id===entity.id),entity);
  for(const relation of base.world.relations)if(!affected.has(relation.id))assert.deepEqual(after.world.relations.find(e=>e.id===relation.id),relation);
  assert.deepEqual(base,before);
 }
});

// Dec 3 owner save: large seed 42 (47 unmodified generated buildings
// matched); exact rotated root, connected path and station restored.
test('owner near-quarter-turn left edge resize repairs the actual saved entrance and preserves reviewed replay',()=>{
 const ns='b643cf6e91bbb77ef45ff39c4877cc38',id=n=>'e:'+ns+':'+n;
 const base=nwGenerateTown({preset:'large',seed:42,name:'First Living City',worldNamespace:'2876e81a8f9d35cfc2deb013d6be208f',allocationNamespace:ns}).project,w=base.world;
 const building=w.entities.find(e=>e.id===id(144)),path=w.entities.find(e=>e.id===id(48)),edge=w.relations.find(e=>e.id===id(192));
 assert.equal(building.kind,'building');assert.equal(path.kind,'accessPath');assert.equal(edge.sourceId,path.id);assert.equal(edge.targetId,id(372));
 building.geometry={kind:'localArea',polygons:[{holes:[],outer:[{x:0,y:0},{x:8,y:0},{x:8,y:7},{x:0,y:7}]}],transform:{rotation:1.5870453421309638,x:178.84064304747514,y:71.7451970884115,z:0}};
 building.payload.ports[0].point={x:4,y:7};
 path.geometry.points=[{x:171.77657393266554,y:75.63093093688767,z:0},{x:169.77683795735564,y:75.59843433627518,z:0},{x:169.77683795735564,y:85,z:0}];
 edge.payload.targetPort.distance=25.77683795735564;
 // The generator freezes allocation reservations; reconstruct only the detached fixture.
 w.allocation=structuredClone(w.allocation);
 w.allocation.namespaces[0].highWater=376;
 w.entities.push({id:id(373),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{holes:[],outer:[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}]}],transform:{rotation:0,x:190.1868598836797,y:51.5016725051985,z:0}},payload:{functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:0,y:5},role:'entrance'}]}},
 {id:id(376),kind:'accessPath',origin:'reconstructed',geometry:{kind:'freePath',points:[{x:190.1868598836797,y:56.5016725051985,z:0},{x:188.1868598836797,y:56.5016725051985,z:0},{x:188.1868598836797,y:47,z:0}]},payload:{rights:'public',width:1}});
 w.relations.push({id:id(374),kind:'access-binding',sourceId:id(373),targetId:id(376),payload:{entrance:{key:'entry',kind:'port'},mode:'pedestrian',providerPort:{end:'start',kind:'endpoint'},slot:'pedestrian'}},
 {id:id(375),kind:'connection',sourceId:id(376),targetId:id(368),payload:{mode:'pedestrian',sourcePort:{end:'end',kind:'endpoint'},targetPort:{distance:44.18685988367969,kind:'roadStation',side:'left'}}});
 nwValidateRelationships(base,nwCreateStructureMeter());
 const before=structuredClone(base),points=building.geometry.polygons[0].outer.map(p=>nwPosePoint(p,building.geometry.transform)),pivot={x:Math.max(...points.map(p=>p.x)),y:(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2};
 // Screenshot ratio is approximately 1.53; original pointer sample not saved.
 for(const factorX of [1.2,1.53]){
  const q={operation:'scale',mode:'resize',targetIds:[building.id],factorX,factorY:1,pivot};
  const chosen=nwChooseScale(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(nwVerifyReviewedScaleDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
  assert.deepEqual(nwBuildReviewedScale(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
  const next=after.world.entities.find(e=>e.id===building.id),route=after.world.entities.find(e=>e.id===path.id);
  assert.equal(next.geometry.transform.rotation,building.geometry.transform.rotation);
  assert.deepEqual(route.geometry.points[0],{...nwPosePoint(next.payload.ports[0].point,next.geometry.transform),z:0});
  assert.equal(after.world.relations.find(e=>e.id===edge.id).targetId,edge.targetId);
  const affected=new Set(chosen.proposal.effects.map(e=>e.id));
  for(const e of w.entities)if(!affected.has(e.id))assert.deepEqual(after.world.entities.find(n=>n.id===e.id),e);
  for(const r of w.relations)if(!affected.has(r.id))assert.deepEqual(after.world.relations.find(n=>n.id===r.id),r);
  assert.deepEqual(after.world.allocation,w.allocation);assert.deepEqual(base,before);
 }
});

// RR-B07: reconstruct the accepted owner archive, not the failed intent.
function trappedEntranceFixture(){
 const ns='81b50437df4abdb74e7f16b106c75881',id=n=>'e:'+ns+':'+n;
 const base=nwGenerateTown({preset:'medium',seed:42,name:'First Living City',worldNamespace:'78a1a5058dccdfef66b4f7da5a697b12',allocationNamespace:ns}).project,w=base.world;
 const building=w.entities.find(e=>e.id===id(70)),path=w.entities.find(e=>e.id===id(22)),edge=w.relations.find(e=>e.id===id(94));
 assert.equal(building.kind,'building');assert.equal(path.kind,'accessPath');assert.equal(edge.sourceId,path.id);
 building.geometry={kind:'localArea',polygons:[{holes:[],outer:[{x:-7.046,y:0},{x:15.369,y:0},{x:15.369,y:15.036},{x:-7.046,y:15.036}]}],transform:{rotation:0,x:173.70600000000002,y:18.578000000000003,z:0}};
 building.payload.ports[0].point={x:4.161499999999999,y:0};
 path.geometry.points=[{x:177.8675,y:18.578000000000003,z:0},{x:177.8675,y:18.068,z:0},{x:143.48000000000002,y:3.51,z:0},{x:143.48000000000002,y:3,z:0}];
 edge.targetId=id(185);edge.payload.targetPort={distance:47.480000000000004,kind:'roadStation',side:'left'};
 assert.equal(w.entities.length,90);assert.equal(w.relations.length,98);
 nwValidateRelationships(base,nwCreateStructureMeter());
 return {base,w,building,path,edge};
}
test('owner two-bend access survives representative proportional expansions through validated station recovery',()=>{
 const {base,w,building,path,edge}=trappedEntranceFixture();
 const before=structuredClone(base);
 for(const factor of [1.1,1.25,1.5]){
  const q={operation:'scale',mode:'resize',targetIds:[building.id],factor};
  assert.throws(()=>nwBuildScale(base,q,nwCreateStructureMeter(),'direct'),code('RELATIONSHIP_CONFLICT'));
  const chosen=nwChooseScale(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(nwVerifyReviewedScaleDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
  assert.deepEqual(nwBuildReviewedScale(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
  const next=after.world.entities.find(e=>e.id===building.id),route=after.world.entities.find(e=>e.id===path.id),connection=after.world.relations.find(e=>e.id===edge.id);
  assert.equal(connection.targetId,edge.targetId);assert.equal(connection.payload.targetPort.side,'left');
  assert.deepEqual(route.geometry.points[0],{...nwPosePoint(next.payload.ports[0].point,next.geometry.transform),z:0});
  assert.equal(route.geometry.points.length<=4,true);
  assert.deepEqual(after.world.allocation,w.allocation);
  const affected=new Set(chosen.proposal.effects.map(e=>e.id));
  for(const e of w.entities)if(!affected.has(e.id))assert.deepEqual(after.world.entities.find(n=>n.id===e.id),e);
  for(const r of w.relations)if(!affected.has(r.id))assert.deepEqual(after.world.relations.find(n=>n.id===r.id),r);
  assert.deepEqual(base,before);
 }
});

test('RR-B07b: oblique derivative of the owner archive retains strict reviewed proportional scaling',()=>{
 const {base,w,building,path,edge}=trappedEntranceFixture();
 // Screenshot suggests approximately +17 degrees. Construct an admitted
 // derivative with a perpendicular first leg, not an invented exact replay.
 const angle=17*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),g=building.geometry;
 const pivot={x:g.transform.x+4.1615,y:g.transform.y+7.518};
 const x=g.transform.x-pivot.x,y=g.transform.y-pivot.y;
 building.geometry={...g,transform:{...g.transform,x:pivot.x+cos*x-sin*y,y:pivot.y+sin*x+cos*y,rotation:angle}};
 const entry={...nwPosePoint(building.payload.ports[0].point,building.geometry.transform),z:0};
 path.geometry.points=[entry,{x:entry.x+8*sin,y:entry.y-8*cos,z:0},...path.geometry.points.slice(2)];
 nwValidateRelationships(base,nwCreateStructureMeter());
 const before=structuredClone(base);
 for(const factor of [1.1,1.25,1.5]){
  const q={operation:'scale',mode:'resize',targetIds:[building.id],factor};
  const chosen=nwChooseScale(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(nwVerifyReviewedScaleDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
  assert.deepEqual(nwBuildReviewedScale(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
  const b=after.world.entities.find(e=>e.id===building.id),p=after.world.entities.find(e=>e.id===path.id);
  assert.deepEqual(p.geometry.points[0],{...nwPosePoint(b.payload.ports[0].point,b.geometry.transform),z:0});
  assert.equal(b.geometry.transform.rotation,angle);
  assert.equal(after.world.relations.find(e=>e.id===edge.id).targetId,edge.targetId);
  assert.deepEqual(after.world.allocation,w.allocation);assert.deepEqual(base,before);
 }
});

test('RR-B08: isolated near-quarter rotations of the owner two-bend approach use verified access admission',()=>{
 const {base,w,building,path,edge}=trappedEntranceFixture(),before=structuredClone(base);
 // Representative clockwise turns from the previous accepted archive;
 // the new screenshot does not contain the exact failed rotation.
 for(const angleDegrees of [-80,-90]){
  const q={operation:'rotate',targetIds:[building.id],angleDegrees};
  const chosen=nwChooseRotation(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
  nwValidateRelationships(after,nwCreateStructureMeter());
  assert.deepEqual(nwVerifyReviewedRotationDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
  assert.deepEqual(nwBuildReviewedRotation(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
  const b=after.world.entities.find(e=>e.id===building.id),p=after.world.entities.find(e=>e.id===path.id),c=after.world.relations.find(e=>e.id===edge.id);
  assert.deepEqual(b.geometry.polygons,building.geometry.polygons);
  assert.deepEqual(p.geometry.points[0],{...nwPosePoint(b.payload.ports[0].point,b.geometry.transform),z:0});
  if(c.targetId!==edge.targetId||c.payload.targetPort.side!==edge.payload.targetPort.side){
   assert(chosen.plan.reassignments.some(r=>r.connectionId===edge.id&&r.roadId===c.targetId&&r.side===c.payload.targetPort.side&&r.distance===c.payload.targetPort.distance));
  }
  assert.deepEqual(after.world.allocation,w.allocation);
  assert.deepEqual(after.world.entities.map(e=>e.id),w.entities.map(e=>e.id));
  assert.deepEqual(after.world.relations.map(r=>r.id),w.relations.map(r=>r.id));
  const affected=new Set(chosen.proposal.effects.map(e=>e.id));
  for(const e of w.entities)if(!affected.has(e.id))assert.deepEqual(after.world.entities.find(n=>n.id===e.id),e);
  for(const r of w.relations)if(!affected.has(r.id))assert.deepEqual(after.world.relations.find(n=>n.id===r.id),r);
  assert.deepEqual(base,before);
 }
});

test('RR-B09: saved enlarged rotated building admits bounded far-face turnaround without losing access',()=>{
 const {base,w,building,path,edge}=trappedEntranceFixture();
 // Exact accepted records from owner new-world.mappo(9).json.
 building.geometry={kind:'localArea',polygons:[{holes:[],outer:[{x:-13.6706492,y:0},{x:29.8189338,y:0},{x:29.8189338,y:29.1728472},{x:-13.6706492,y:29.1728472}]}],transform:{rotation:-0.3910584722018495,x:164.84303987395558,y:15.68836022220381,z:0}};
 building.payload.ports[0].point={x:8.074142299999998,y:0};
 path.geometry.points=[{x:172.3076338678469,y:12.610762069908644,z:0},{x:172.1132385996745,y:12.139263947205928,z:0},{x:143.48000000000002,y:3.51,z:0},{x:143.48000000000002,y:3,z:0}];
 nwValidateRelationships(base,nwCreateStructureMeter());const before=structuredClone(base);
 // Screenshot suggests nearly reversed frontage; exact request missing.
 // A half-turn tests the far-face class using the actual accepted pose.
 const q={operation:'rotate',targetIds:[building.id],angleDegrees:180};
 const chosen=nwChooseRotation(base,q,nwCreateStructureMeter()),after=chosen.proposal.project;
 nwValidateRelationships(after,nwCreateStructureMeter());
 assert.deepEqual(nwVerifyReviewedRotationDelta(base,after,q,chosen.plan,chosen.proposal.effects,nwCreateStructureMeter()),chosen.proposal.effects);
 assert.deepEqual(nwBuildReviewedRotation(base,q,chosen.plan,nwCreateStructureMeter()).project,after);
 const b=after.world.entities.find(e=>e.id===building.id),p=after.world.entities.find(e=>e.id===path.id),c=after.world.relations.find(e=>e.id===edge.id);
 assert.deepEqual(b.geometry.polygons,building.geometry.polygons);
 assert.deepEqual(p.geometry.points[0],{...nwPosePoint(b.payload.ports[0].point,b.geometry.transform),z:0});
 assert(p.geometry.points.length<=4);
 if(c.targetId!==edge.targetId||c.payload.targetPort.side!==edge.payload.targetPort.side)assert(chosen.plan.reassignments.some(r=>r.connectionId===edge.id&&r.roadId===c.targetId&&r.side===c.payload.targetPort.side&&r.distance===c.payload.targetPort.distance));
 assert.deepEqual(after.world.allocation,w.allocation);
 assert.deepEqual(after.world.entities.map(e=>e.id),w.entities.map(e=>e.id));
 assert.deepEqual(after.world.relations.map(r=>r.id),w.relations.map(r=>r.id));
 const affected=new Set(chosen.proposal.effects.map(e=>e.id));
 for(const e of w.entities)if(!affected.has(e.id))assert.deepEqual(after.world.entities.find(n=>n.id===e.id),e);
 for(const r of w.relations)if(!affected.has(r.id))assert.deepEqual(after.world.relations.find(n=>n.id===r.id),r);
 assert.deepEqual(base,before);
});

test('Royal Passage P1: shared staged transform admission preserves qualified family boundaries',()=>{
 const flags=(validateRoutes,stagedFace,farFace=false)=>({validateRoutes,stagedFace,farFace});
 const path=n=>({geometry:{points:Array.from({length:n},()=>({}))}}),building=rotation=>({geometry:{transform:{rotation}}});
 for(const n of [2,3,4])for(const angle of [0,Math.PI/2,.391,-.391]){
  const p=path(n),b=building(angle);
  assert.deepEqual(nwTransformRouteAdmission({operation:'scale',factor:1.25},p,b),flags(n>2||angle!==0,angle!==0));
  assert.deepEqual(nwTransformRouteAdmission({operation:'scale',factorX:1.25,factorY:.75},p,b),flags(true,true));
  assert.deepEqual(nwTransformRouteAdmission({operation:'scale',factorX:1.25,factorY:1.25},p,b),flags(true,false));
  assert.deepEqual(nwTransformRouteAdmission({operation:'scale',axisSpace:'local',factorX:1.25,factorY:.75},p,b),flags(true,false));
  assert.deepEqual(nwTransformRouteAdmission({operation:'rotate'},p,b,true),flags(n>2,n>2,n>2));
  assert.deepEqual(nwTransformRouteAdmission({operation:'rotate'},p,b,false),flags(false,false));
 }
 assert.throws(()=>nwTransformRouteAdmission({operation:'translate'},path(2),building(0)),code('INTERNAL_VERIFICATION_DEFECT'));
});

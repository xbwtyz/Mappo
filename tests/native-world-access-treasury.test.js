import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwChooseAccessService,nwBuildAccessService,nwVerifyAccessServiceDelta} from '../src/native/world-access-service.js';
import {NW_ACCESS_TREASURY,nwAccessTuning,nwAccessSearchLease,nwOptionalAccessComparisonLease} from '../src/native/world-access-treasury.js';
import {nwInventoryAccessRecovery,nwRecoveryCandidateScores,nwRecoveryCandidateImproves,nwChooseAccessRecoveryStrategy,nwChooseAccessRecoveryCollection,nwComparePreservedAccessRecovery} from '../src/native/world-access-recovery.js';
import {nwStageGroupRoots,nwBuildGroupTranslation} from '../src/native/world-group-translation.js';
import {nwVerifyGroupMovementDelta} from '../src/native/world-group-delta.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {NwDiagnosticError} from '../src/native/world-diagnostic.js';
const meter=()=>nwCreateStructureMeter(),code=c=>e=>e.diagnostic?.code===c;
function fixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const base=h.generate({preset:'small',seed:42,name:'Royal Treasury'}).document.project,north=base.world.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const i={operation:'group-translate',targetIds:[north[0].id,north[1].id],dx:0,dy:1};
 const stage=(base,m)=>{const s=nwStageGroupRoots(base,i,m);return {...base,world:{...base.world,entities:base.world.entities.map(e=>s.after.get(e.id))}};};
 const build=(base,m)=>nwBuildGroupTranslation(base,i,m);
 const verify=(base,after,effects,m)=>nwVerifyGroupMovementDelta(base,after,i,{strategy:'direct'},effects,m);
 return {base,north,stage,build,verify};
}
test('Treasury central bounds and nonrenewable lease preserve verification reserve',()=>{
 assert.deepEqual(nwAccessTuning(),NW_ACCESS_TREASURY);
 assert.equal(nwAccessTuning({providerAttempts:1}).providerAttempts,1);
 for(const options of [{providerAttempts:9},{retainedCandidates:9},{searchWork:1400001},{verificationReserve:599999},{providerAttempts:0},{unknown:1}])assert.throws(()=>nwAccessTuning(options),code('INVALID_INPUT'));
 const root=nwCreateStructureMeter(1000000),m=nwAccessSearchLease(root,{searchWork:200000});
 m.spend(200000);assert.equal(root.snapshot().remaining,800000);assert.throws(()=>m.spend(),code('RESOURCE_EXHAUSTED'));
 const small=nwAccessSearchLease(root);small.spend(200000);assert.equal(root.snapshot().remaining,600000);assert.throws(()=>small.spend(),code('RESOURCE_EXHAUSTED'));
});
test('Treasury service search telemetry, fixed replay and exact effect verification',()=>{
 const {base,north}=fixture(),q={operation:'access-regenerate',targetId:north[0].id},m=meter(),r=nwChooseAccessService(base,q,m);
 assert(r.search.attempts>=1&&r.search.attempts<=8);assert(r.search.validated>=1);assert.equal(r.search.work,m.snapshot().spent);assert(r.search.score.length>0);
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildAccessService(base,q,r.plan,meter()).project),nwCanonicalWorldBytes(r.proposal.project));
 assert.deepEqual(nwVerifyAccessServiceDelta(base,r.proposal.project,q,r.plan,r.proposal.effects,meter()),r.proposal.effects);
 assert.throws(()=>nwChooseAccessService(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('Treasury compares connectivity and route quality by consumer, not replacement IDs',()=>{
 const {base,north}=fixture(),inventory=north.slice(0,2).map(b=>({targetId:b.id}));
 const q={operation:'access-regenerate',targetId:north[0].id},r=nwChooseAccessService(base,q,meter());
 const a=nwRecoveryCandidateScores(base,base,inventory,meter()),b=nwRecoveryCandidateScores(base,r.proposal.project,inventory,meter());
 assert.equal(b.scores.get(north[0].id).retained,false);
 assert.equal(nwRecoveryCandidateImproves(a,a,meter()),false);
 const lost={scores:new Map(a.scores)};lost.scores.set(north[0].id,null);
 assert.equal(nwRecoveryCandidateImproves(a,lost,meter()),false);assert.equal(nwRecoveryCandidateImproves(lost,a,meter()),true);
 const equal={scores:new Map(a.scores)};equal.scores.set(north[0].id,{...a.scores.get(north[0].id),retained:false});
 assert.equal(nwRecoveryCandidateImproves(a,equal,meter()),false);
 const improved={scores:new Map(a.scores)},row=a.scores.get(north[0].id);
 improved.scores.set(north[0].id,{...row,score:{...row.score,length:row.score.length/2}});
 assert.equal(nwRecoveryCandidateImproves(a,improved,meter()),true);
});
test('Treasury strategy keeps an equally good preserved route and reports collection work',()=>{
 const {base,stage,build,verify}=fixture(),root=nwCreateStructureMeter(2000000);
 const preserve=(p,m)=>({plan:{strategy:'direct'},proposal:build(p,m)}),vp=(p,a,plan,e,m)=>verify(p,a,e,m);
 const r=nwChooseAccessRecoveryStrategy(base,stage,build,verify,preserve,vp,root);
 assert.equal(r.plan.strategy,'direct');assert.equal(r.proposal.effects.filter(e=>e.action==='retire').length,0);
 assert(root.snapshot().remaining>=600000);
 const collection=nwChooseAccessRecoveryCollection(base,stage,build,meter());
 assert.equal(collection.research.consumers.length,2);assert(collection.research.work>=collection.research.detachWork+collection.research.rootWork);
 assert(collection.research.consumers.every(c=>c.connected&&c.work>0&&c.search.attempts<=8));
});

test('U-06B optional comparison cap is local, nonrenewable and leaves required work available',()=>{
 const parent=nwCreateStructureMeter(1000),lease=nwOptionalAccessComparisonLease(parent);
 lease.meter.spend(500);assert.equal(parent.snapshot().remaining,500);
 assert.throws(()=>lease.meter.spend(),e=>lease.isCap(e)&&code('OPTIONAL_RECONSTRUCTION_CAP')(e));
 const unrelated=new NwDiagnosticError('OPTIONAL_RECONSTRUCTION_CAP','unrelated cap');
 assert.equal(lease.isCap(unrelated),false);parent.spend(500);assert.equal(parent.snapshot().remaining,0);
});
test('U-06B actual preserved detour loses to independently verified shorter regeneration',()=>{
 const {base,north,stage,build,verify}=fixture(),p=structuredClone(base),w=p.world,id=north[0].id;
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id),path=w.entities.find(e=>e.id===binding.targetId),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 const [a,b]=path.geometry.points,mid=(a.y+b.y)/2,offset=3;
 path.geometry.points=[a,{...a,y:mid},{...a,x:a.x+offset,y:mid},{...b,x:b.x+offset}];
 edge.payload.targetPort.distance+=offset;
 nwValidateRelationships(p,meter());
 const incumbent={plan:{strategy:'direct'},proposal:build(p,meter())};
 verify(p,incumbent.proposal.project,incumbent.proposal.effects,meter());
 const result=nwComparePreservedAccessRecovery(p,incumbent,stage,build,verify,nwCreateStructureMeter(1400000));
 assert.equal(result.reason,'improved');assert.equal(result.winner.plan.strategy,'access-lifecycle-collection');
 assert.deepEqual(result.winner.proposal.accessLossIds,[]);
});

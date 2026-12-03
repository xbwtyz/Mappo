import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCreateStructureMeter} from '../src/native/world-structure.js';
import {nwCanonicalWorldBytes} from '../src/native/world-archive.js';
import {nwDisconnectedIds} from '../src/native/world-access-service.js';
import {nwBuildTranslation} from '../src/native/world-transformation.js';
import {nwVerifyTranslationDelta} from '../src/native/world-transaction-delta.js';
import {nwStageGroupRoots,nwBuildGroupTranslation} from '../src/native/world-group-translation.js';
import {nwVerifyGroupMovementDelta} from '../src/native/world-group-delta.js';
import {nwInventoryAccessRecovery,nwChooseAccessRecoveryCollection,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection} from '../src/native/world-access-recovery.js';
const meter=()=>nwCreateStructureMeter(),code=c=>e=>e.diagnostic?.code===c;
const sort=xs=>[...xs].sort();
function fixture(){
 let n=0;const h=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0')});
 const base=h.generate({preset:'small',seed:42,name:'The Many'}).document.project,w=base.world,bs=w.entities.filter(e=>e.kind==='building');
 const north=bs.filter(e=>e.geometry.transform.y>0),south=bs.filter(e=>e.geometry.transform.y<0);
 const path=b=>w.entities.find(e=>e.id===w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id).targetId);
 return {h,base,bs,north,south,path};
}
function group(f){
 const {north}=f,i={operation:'group-translate',targetIds:[north[0].id,north[1].id],dx:1,dy:0};
 const stage=(base,m)=>{const s=nwStageGroupRoots(base,i,m);return {...base,world:{...base.world,entities:base.world.entities.map(e=>s.after.get(e.id))}};};
 const build=(base,m)=>nwBuildGroupTranslation(base,i,m);
 const verify=(base,after,effects,m)=>nwVerifyGroupMovementDelta(base,after,i,{strategy:'direct'},effects,m);
 return {i,stage,build,verify};
}
test('The Many: two staged group roots, cumulative new IDs, deterministic fixed replay',()=>{
 const f=fixture(),{base,h,north}=f,{stage,build,verify}=group(f),before=nwCanonicalWorldBytes(base);
 const inventory=nwInventoryAccessRecovery(base,stage(base,meter()),meter());
 assert.deepEqual(inventory.map(x=>x.targetId),sort([north[0].id,north[1].id]));
 const m=meter(),{plan,proposal}=nwChooseAccessRecoveryCollection(base,stage,build,m);
 assert.equal(plan.rows.length,2);assert(plan.rows.every(r=>r.route!==null));assert.deepEqual(proposal.accessLossIds,[]);
 assert.equal(proposal.effects.filter(e=>e.action==='retire').length,6);assert.equal(proposal.effects.filter(e=>e.action==='create').length,6);
 assert.equal(new Set(proposal.effects.map(e=>e.id)).size,proposal.effects.length);
 assert.equal(proposal.project.world.allocation.namespaces[0].highWater,base.world.allocation.namespaces[0].highWater+6);
 assert.deepEqual(nwCanonicalWorldBytes(nwBuildAccessRecoveryCollection(base,stage,build,plan,meter()).project),nwCanonicalWorldBytes(proposal.project));
 assert.deepEqual(nwVerifyAccessRecoveryCollection(base,proposal.project,stage,build,verify,plan,proposal.effects,meter()),proposal.effects);
 assert.equal(h.view().document.project,base);assert.deepEqual(nwCanonicalWorldBytes(base),before);
 const shuffled=structuredClone(base);shuffled.world.entities.reverse();shuffled.world.relations.reverse();
 const again=nwChooseAccessRecoveryCollection(shuffled,stage,build,meter());
 assert.deepEqual(again.plan,plan);assert.deepEqual(nwCanonicalWorldBytes(again.proposal.project),nwCanonicalWorldBytes(proposal.project));
 // Invalid geometry must be rejected even before canonical comparison.
 const bad=structuredClone(proposal.project);bad.world.entities.find(e=>e.id===north[0].id).geometry.transform.x+=1;
 assert.throws(()=>nwVerifyAccessRecoveryCollection(base,bad,stage,build,verify,plan,proposal.effects,meter()),e=>code('RELATIONSHIP_CONFLICT')(e)&&/entrance and path endpoint do not coincide/.test(e.message));
 // A geometrically valid but unreviewed payload change must reach the
 // exact final-candidate comparison rather than the relationship guard.
 const changed=structuredClone(proposal.project);changed.world.entities.find(e=>e.id===north[0].id).payload.height+=1;
 assert.notDeepEqual(nwCanonicalWorldBytes(changed),nwCanonicalWorldBytes(proposal.project));
 assert.throws(()=>nwVerifyAccessRecoveryCollection(base,changed,stage,build,verify,plan,proposal.effects,meter()),e=>code('INTERNAL_VERIFICATION_DEFECT')(e)&&/final candidate differs/.test(e.message));
 assert.throws(()=>nwBuildAccessRecoveryCollection(base,stage,build,{...plan,rows:[...plan.rows].reverse()},meter()),/inventory differs/);
 assert.throws(()=>nwVerifyAccessRecoveryCollection(base,proposal.project,stage,build,verify,plan,proposal.effects.slice(1),meter()),/inventory differs/);
 assert.throws(()=>nwChooseAccessRecoveryCollection(base,stage,build,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});
test('The Many: original authority prevents partial retirement, even when another consumer is eligible',()=>{
 const f=fixture(),{base,north,path,h}=f,{stage,build}=group(f),locked=structuredClone(base);
 locked.world.policies.locks.push({targetId:path(north[1]).id,aspect:'existence'});
 const before=nwCanonicalWorldBytes(locked);
 assert.throws(()=>nwChooseAccessRecoveryCollection(locked,stage,build,meter(),true),code('AUTHORITY_RESTRICTION'));
 assert.deepEqual(nwCanonicalWorldBytes(locked),before);assert.equal(h.view().document.project,base);
});
test('The Many: inventory detects provider endpoint motion and unrelated corridor obstruction',()=>{
 const {base,north,path}=fixture(),w=base.world,b=north[0],p=path(b),edge=w.relations.find(r=>r.kind==='connection'&&r.sourceId===p.id),road=w.entities.find(e=>e.id===edge.targetId);
 const staged=structuredClone(base);staged.world.entities.find(e=>e.id===road.payload.endId).geometry.position.y+=1;
 assert(nwInventoryAccessRecovery(base,staged,meter()).find(x=>x.targetId===b.id).causes.includes('provider'));
 // Inventory only: intentionally stage an unrelated footprint across the
 // corridor before full root geometry/authority admission.
 const ob=structuredClone(base),other=ob.world.entities.find(e=>e.id===north[1].id),pt=p.geometry.points[0];
 other.geometry.transform.x=pt.x-2;other.geometry.transform.y=pt.y-2;
 assert(nwInventoryAccessRecovery(base,ob,meter()).find(x=>x.targetId===b.id).causes.includes('obstruction'));
});
test('The Many: mixed regeneration and authorized disconnection, strict refusal and exact loss inventory',()=>{
 const f=fixture(),{base,north,south}=f,[a,neighbor]=north,b=south[0];
 const port=x=>x.payload.ports[0].point,top=Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y));
 const qa={targetId:a.id,dx:neighbor.geometry.transform.x+port(neighbor).x-a.geometry.transform.x-port(a).x,dy:neighbor.geometry.transform.y+top+.1-a.geometry.transform.y};
 const qb={targetId:b.id,dx:1,dy:0},qs=[qa,qb];
 const stage=(base,m)=>({...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();const q=qs.find(x=>x.targetId===e.id);return q?{...e,geometry:{...e.geometry,transform:{...e.geometry.transform,x:e.geometry.transform.x+q.dx||0,y:e.geometry.transform.y+q.dy||0}}}:e;})}});
 const build=(base,m)=>{const x=nwBuildTranslation(base,qa,m),y=nwBuildTranslation(x.project,qb,m);return {...y,effects:[...x.effects,...y.effects]};};
 const verify=(base,after,effects,m)=>{const x=nwBuildTranslation(base,qa,m),y=nwBuildTranslation(x.project,qb,m);nwVerifyTranslationDelta(base,x.project,qa,x.effects,m);nwVerifyTranslationDelta(x.project,after,qb,y.effects,m);assert.deepEqual(effects,[...x.effects,...y.effects]);};
 assert.throws(()=>nwChooseAccessRecoveryCollection(base,stage,build,meter()),code('CANDIDATE_UNAVAILABLE'));
 const {plan,proposal}=nwChooseAccessRecoveryCollection(base,stage,build,meter(),true);
 assert.equal(plan.rows.find(r=>r.targetId===a.id).route,null);
 assert(plan.rows.find(r=>r.targetId===b.id).route);
 assert.deepEqual(proposal.accessLossIds,[a.id]);assert.deepEqual([...nwDisconnectedIds(proposal.project,meter())],[a.id]);
 assert.equal(proposal.effects.filter(e=>e.action==='retire').length,6);assert.equal(proposal.effects.filter(e=>e.action==='create').length,3);
 assert.throws(()=>nwBuildAccessRecoveryCollection(base,stage,build,plan,meter()),code('CONSENT_REQUIRED'));
 assert.deepEqual(nwVerifyAccessRecoveryCollection(base,proposal.project,stage,build,verify,plan,proposal.effects,meter(),true),proposal.effects);
});

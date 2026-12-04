import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwChooseGroupCandidate,nwBuildReviewedGroup } from '../src/native/world-coordinator.js';
import { nwVerifyGroupDelta } from '../src/native/world-group-delta.js';
const es=(p,k)=>p.world.entities.filter(e=>e.kind===k),get=(p,id)=>p.world.entities.find(e=>e.id===id);
const req=(ids,dx,dy)=>({operation:'group-translate',targetIds:ids,dx,dy});
const bytes=p=>nwCanonicalWorldBytes(p);
const approve=r=>r.effects.map(e=>e.id);
function fixture(factMode='warm'){
 let n=0;const h=nwCreatePreviewHost({factMode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const base=h.generate({preset:'small',seed:42,name:'Royal Seal'}).document.project;
 return {h,base};
}
function cases(p){
 const roads=es(p,'road'),parcel=es(p,'parcel')[0],bs=es(p,'building').filter(e=>e.geometry.transform.y>0).slice(0,2);
 return [
 ['direct',req(p.world.entities.filter(e=>['road','junction','building','parcel'].includes(e.kind)).map(e=>e.id),22,2)],
 ['same-provider',req(roads.map(e=>e.id),0,1)],
 ['same-provider',req(bs.map(e=>e.id),1,0)],
 ['alternate-provider',req([roads[0].payload.endId,parcel.id],16,0)]
 ];
}
test('host group direct and recovery commit once, preserve exact bytes, undo redo and save load',()=>{
 for(const mode of ['off','warm'])for(let k=0;k<4;k++){
  const {h,base}=fixture(mode),[strategy,q]=cases(base)[k],before=h.view(),history=h.history(),r=h.previewGroup(q);
  assert.equal(r.strategy,strategy);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
  assert(Object.isFrozen(r)&&Object.isFrozen(r.intent.targetIds)&&Object.isFrozen(r.effects));
  const chosen=nwChooseGroupCandidate(base,q),accepted=h.applyMove(r,approve(r));
  assert.deepEqual(bytes(accepted.document.project),bytes(chosen.proposal.project));
  assert.equal(accepted.revision,before.revision+1);assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
  assert.equal(h.attemptWork().review.limit,2000000);assert.equal(h.attemptWork().apply.limit,4000000);assert(h.attemptWork().apply.success);
  assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.equal(h.history().redo,1);
  assert.deepEqual(bytes(h.redo().document.project),bytes(accepted.document.project));
  assert.deepEqual(bytes(nwDecodeNativeDocument(h.save()).document.project),bytes(accepted.document.project));
  assert.deepEqual(bytes(h.open(h.save()).document.project),bytes(accepted.document.project));assert.equal(h.history().undo,0);
 }
});
test('clearance requires explicit permission, retires only reviewed obstructions and undo restores all',()=>{
 const {h}=fixture(),doc=structuredClone(h.view().document),p=doc.project,b=es(p,'building').find(e=>e.geometry.transform.y>0),binding=p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=get(p,binding.targetId);
 b.geometry.transform.y=4.5;path.geometry.points[0].y=4.5;
 const base=h.open(nwEncodeNativeDocument(doc)).document.project,q=req(es(base,'road').map(e=>e.id),0,2),before=h.view();
 assert.throws(()=>h.previewGroup(q),/no group candidate/);assert.equal(h.view(),before);
 const r=h.previewGroup(q,true);assert.equal(r.strategy,'clearance-same-provider');assert.equal(r.allowClearance,true);
 assert(r.effects.some(e=>e.id===b.id&&e.action==='retire'));assert.equal(h.view(),before);
 const after=h.applyMove(r,approve(r)).document.project;assert(!get(after,b.id)&&!get(after,path.id));assert.equal(h.history().undo,1);
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));
 assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});
test('stale, forged, canceled and incomplete consent refuse atomically with unchanged history',()=>{
 const {h,base}=fixture(),q=cases(base)[0][1],before=h.view(),history=h.history();
 const reject=(r,ids,reason)=>{assert.throws(()=>h.applyMove(r,ids),reason);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};
 let r=h.previewGroup(q);reject({...r},approve(r),/Stale/);
 r=h.previewGroup(q);reject(r,approve(r).slice(1),/consent/);
 r=h.previewGroup(q);reject(r,[...approve(r)].reverse(),/consent/);
 r=h.previewGroup(q);h.cancelMove();reject(r,approve(r),/Stale/);
 r=h.previewGroup(q);h.previewGroup(q);reject(r,approve(r),/Stale/);
 assert.throws(()=>h.previewGroup(req([q.targetIds[0],q.targetIds[0]],1,0)),/duplicate/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
});
test('cold alternate replay binds exact rows, rejects altered plans and exhausted meter',()=>{
 const {base}=fixture(),q=cases(base)[3][1],chosen=nwChooseGroupCandidate(base,q),r=nwBuildReviewedGroup(base,q,chosen.plan);
 assert.deepEqual(bytes(r.project),bytes(chosen.proposal.project));assert.deepEqual(r.effects,chosen.proposal.effects);
 nwVerifyGroupDelta(base,r.project,q,chosen.plan,r.effects);
 const rows=chosen.plan.reassignments;
 for(const bad of [[],rows.slice(1),[...rows,rows[0]],rows.map(x=>({...x,distance:x.distance+1}))])assert.throws(()=>nwBuildReviewedGroup(base,q,{...chosen.plan,reassignments:bad}),/reviewed alternate|reviewed group reassignment/);
 assert.throws(()=>nwBuildReviewedGroup(base,q,chosen.plan,nwCreateStructureMeter(1)),/work exhausted/);
});
test('failed group review preserves redo; successful group commit clears redo once',()=>{
 const {h,base}=fixture(),q=cases(base)[0][1],r=h.previewGroup(q);h.applyMove(r,approve(r));h.undo();
 const before=h.view(),history=h.history();assert.equal(history.redo,1);
 assert.throws(()=>h.previewGroup(req([q.targetIds[0],q.targetIds[0]],1,0)),/duplicate/);
 assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
 const next=h.previewGroup(q);h.applyMove(next,approve(next));assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
});

test('U-06 group permissive movement commits exact pocket disconnection with unchanged root geometry contract',()=>{
 const {h,base}=fixture(),north=es(base,'building').filter(e=>e.geometry.transform.y>0),first=north[0];
 const route=b=>{const binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);return base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);};
 const neighbor=north.find(b=>b.id!==first.id&&route(b).targetId===route(first).targetId),parcel=es(base,'parcel')[0];
 const entry=first.payload.ports[0].point,other=neighbor.payload.ports[0].point,top=Math.max(...neighbor.geometry.polygons[0].outer.map(p=>p.y));
 const q=req([first.id,parcel.id],neighbor.geometry.transform.x+other.x-first.geometry.transform.x-entry.x,neighbor.geometry.transform.y+top+.1-first.geometry.transform.y),before=h.view();
 assert.throws(()=>h.previewGroup(q),/no group candidate/);assert.equal(h.view(),before);
 const i={...q,allowAccessLoss:true},r=h.previewGroup(i);
 assert.equal(r.strategy,'access-lifecycle-collection');assert.deepEqual(r.connectivity,{mode:'permissive',authorizedLossIds:[first.id]});
 assert.equal(h.view(),before);assert.equal(h.history().undo,0);
 assert.throws(()=>h.applyMove(r,approve(r).slice(1)),/consent/);assert.equal(h.view(),before);
 const fresh=h.previewGroup(i),accepted=h.applyMove(fresh,approve(fresh)).document.project;
 assert.equal(get(accepted,first.id).geometry.transform.y,first.geometry.transform.y+q.dy);
 assert.equal(accepted.world.relations.filter(x=>x.kind==='access-binding'&&x.sourceId===first.id).length,0);
 assert.deepEqual(bytes(h.undo().document.project),bytes(base));assert.deepEqual(bytes(h.redo().document.project),bytes(accepted));
 assert.throws(()=>h.previewGroup(i,false,true),/direct-only/);
});
test('U-06 valid preservation remains preferred for opt-in group; root locks still refuse',()=>{
 const {h,base}=fixture(),north=es(base,'building').filter(e=>e.geometry.transform.y>0).slice(0,2),q=req(north.map(e=>e.id),1,0);
 const strict=h.previewGroup(q),permissive=h.previewGroup({...q,allowAccessLoss:true});
 assert.equal(strict.strategy,permissive.strategy);assert.deepEqual(strict.effects,permissive.effects);
 assert.deepEqual(permissive.connectivity,{mode:'permissive',authorizedLossIds:[]});
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:north[0].id,aspect:'pose'});
 assert.throws(()=>nwChooseGroupCandidate(locked,{...q,allowAccessLoss:true}),/hard-protected/);
});

test('U-06B repeated 250 metre group movement uses accepted positions and preserves exact history',t=>{
 const {h,base}=fixture(),ids=es(base,'building').filter(e=>e.geometry.transform.y>0).slice(0,2).map(e=>e.id);
 const observations=[];
 for(let step=1;step<=2;step++){
  const q={...req(ids,250,0),allowAccessLoss:true},before=h.view(),r=h.previewGroup(q);
  assert.equal(h.view(),before);const after=h.applyMove(r,approve(r)).document.project;
  for(const id of ids)assert.equal(get(after,id).geometry.transform.x,get(base,id).geometry.transform.x+250*step);
  assert.equal(h.history().undo,step);
  const connected=ids.filter(id=>after.world.relations.some(x=>x.kind==='access-binding'&&x.sourceId===id)).length;
  observations.push({step,metres:250,strategy:r.strategy,connected,disconnected:ids.length-connected,reviewWork:h.attemptWork().review.spent,applyWork:h.attemptWork().apply.spent});
  assert(h.attemptWork().apply.success);
 }
 const accepted=h.view().document.project,undo=h.undo().document.project;
 for(const id of ids)assert.equal(get(undo,id).geometry.transform.x,get(base,id).geometry.transform.x+250);
 assert.deepEqual(bytes(h.redo().document.project),bytes(accepted));
 t.diagnostic(JSON.stringify(observations));
});
test('U-06B repeated 250 metre single movement retains truthful connectivity and fixed root displacement',t=>{
 const {h,base}=fixture(),id=es(base,'building').find(e=>e.geometry.transform.y>0).id,observations=[];
 for(let step=1;step<=2;step++){
  const r=h.previewCoordinated({targetId:id,dx:250,dy:0,allowClearance:false,allowAccessLoss:true}),after=h.applyMove(r,approve(r)).document.project;
  assert.equal(get(after,id).geometry.transform.x,get(base,id).geometry.transform.x+250*step);
  observations.push({step,metres:250,strategy:r.strategy,connected:after.world.relations.some(x=>x.kind==='access-binding'&&x.sourceId===id),reviewWork:h.attemptWork().review.spent,applyWork:h.attemptWork().apply.spent});
 }
 assert.equal(h.history().undo,2);t.diagnostic(JSON.stringify(observations));
});


test('DC-3B network-only group translation forges multiple intersections with direct-only refusal and exact replay',()=>{
 const {h}=fixture(),add=q=>{const r=h.previewRoad(q);h.applyMove(r,approve(r));return r.effects.find(e=>e.action==='create').id;};
 const j=(x,y)=>add({operation:'junction-create',x,y});
 const a=j(400,400),b=j(500,400),r=add({operation:'road-create',startId:a,endId:b,width:6});
 for(const x of [430,470])add({operation:'road-create',startId:j(x,430),endId:j(x,490),width:6});
 const before=h.view(),q=req([a,r],0,60);
 assert.throws(()=>h.previewGroup(q,false,true),/no group candidate/);assert.equal(h.view(),before);
 const winner=nwChooseGroupCandidate(before.document.project,q);
 assert.equal(winner.plan.strategy,'dynamic-crossroads');
 const rview=h.previewGroup(q);assert.equal(rview.strategy,'dynamic-crossroads');assert.equal(rview.effects.filter(e=>e.action==='create').length,6);
 assert.equal(h.view(),before);assert.throws(()=>h.applyMove(rview,[r]),/consent/);
 const after=h.applyMove(h.previewGroup(q),approve(rview)).document.project;
 assert.deepEqual(bytes(after),bytes(winner.proposal.project));
 assert.throws(()=>nwVerifyGroupDelta(before.document.project,after,q,winner.plan,winner.proposal.effects.slice(1)),/effect inventory differs/);
 assert.equal(h.undo().document.project.world.entities.length,before.document.project.world.entities.length);
 assert.deepEqual(bytes(h.redo().document.project),bytes(after));
});

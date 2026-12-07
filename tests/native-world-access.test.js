import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes,nwEncodeNativeDocument,nwDecodeNativeDocument } from '../src/native/world-archive.js';
import { nwNormalizeAccess,nwChooseAccess,nwBuildAccess,nwVerifyAccessDelta,nwAccessPlans,nwAccessProviderDistances,nwAccessRouteScore,nwCompareAccessScores,nwAccessProviderRows,nwAccessBetterThanDirect,nwAccessGroupReassign,nwAccessGroupReviewed,nwImproveTransformAccess } from '../src/native/world-access.js';
import { nwCreateAuthority } from '../src/native/world-authority.js';
import { nwGetDiagnostic } from '../src/native/world-diagnostic.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function accessFixture(remote=false){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const view=host.generate({preset:'small',seed:42,name:'Access'}),doc=structuredClone(view.document),w=doc.project.world;
 const building=w.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0).sort((a,b)=>b.geometry.transform.x-a.geometry.transform.x)[0];
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),path=w.entities.find(e=>e.id===binding.targetId);
 const connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 let roadId=null,dx=1;
 if(remote){
  const a=w.allocation.namespaces[0],id=()=> 'e:'+a.namespace+':'+(++a.highWater),j1=id(),j2=id();roadId=id();
  for(const [i,x] of [[j1,110],[j2,150]])w.entities.push({id:i,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y:0,z:0}},payload:{}});
  w.entities.push({id:roadId,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:j1,endId:j2,width:6,class:'ordinary',rights:'public'}});
  dx=130-path.geometry.points[0].x;
 }
 const base=host.open(nwEncodeNativeDocument(doc)).document.project;
 return {host,base,building,binding,path,connection,roadId,intent:{targetId:building.id,dx,dy:0}};
}
const apply=(h,r)=>h.applyMove(r,r.effects.map(e=>e.id)).document.project;
test('lateral move repairs exact entrance and road station without demolition',()=>{
 const {host:h,base,building,path,connection,intent}=accessFixture();
 assert.throws(()=>h.previewMove(intent),/approach|corridor|road/);
 const r=h.previewAccess(intent);assert.equal(h.view().document.project,base);
 assert.deepEqual(new Set(r.effects.map(e=>e.id)),new Set([building.id,path.id,connection.id]));
 assert(r.effects.some(e=>e.id===connection.id&&e.actor==='automated'));
 const p=apply(h,r),b=p.world.entities.find(e=>e.id===building.id),c=p.world.relations.find(e=>e.id===connection.id);
 assert.equal(b.geometry.transform.x,building.geometry.transform.x+1);assert.equal(c.targetId,connection.targetId);
 assert.equal(p.world.entities.length,base.world.entities.length);assert.deepEqual(p.world.allocation,base.world.allocation);
 assert.deepEqual(nwCanonicalWorldBytes(h.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(p));
 assert.deepEqual(nwCanonicalWorldBytes(nwDecodeNativeDocument(h.save()).document.project),nwCanonicalWorldBytes(p));
});
test('repair selects alternate service road while preserving all record identities',()=>{
 const {host:h,base,building,path,binding,connection,roadId,intent}=accessFixture(true);
 const r=h.previewAccess(intent),p=apply(h,r),c=p.world.relations.find(e=>e.id===connection.id);
 assert.equal(c.targetId,roadId);assert.equal(c.payload.targetPort.distance,20);
 assert.deepEqual(p.world.relations.find(e=>e.id===binding.id),base.world.relations.find(e=>e.id===binding.id));
 assert.deepEqual(p.world.entities.map(e=>e.id),base.world.entities.map(e=>e.id));
 assert.deepEqual(p.world.relations.map(e=>e.id),base.world.relations.map(e=>e.id));
 for(const e of base.world.entities)if(![building.id,path.id].includes(e.id))assert.deepEqual(p.world.entities.find(x=>x.id===e.id),e);
});
test('hard protections, explicit route policy, no provider and bounded exhaustion refuse',()=>{
 const {base,path,intent}=accessFixture(),i=nwNormalizeAccess(intent);
 const locked=structuredClone(base);locked.world.policies.locks.push({targetId:path.id,aspect:'geometry'});
 assert.throws(()=>nwChooseAccess(locked,i),/protected/);
 const denied=structuredClone(base);denied.world.policies.rules.push({targetId:path.id,actor:'automated',action:'reshape',decision:'deny'});
 assert.throws(()=>nwChooseAccess(denied,i),/policy/);
 // The expanded turn family can now reach a road after this 100 m move.
 const distant=nwNormalizeAccess({...intent,dx:100}),recovered=nwChooseAccess(base,distant);
 nwVerifyAccessDelta(base,recovered.proposal.project,distant,recovered.plan,recovered.proposal.effects);
 assert(recovered.proposal.effects.every(e=>!['create','retire'].includes(e.action)));
 // A genuine impossible destination: place the entrance on the original
 // road centreline, with its building intersecting the physical corridor.
 const entry=path.geometry.points[0];
 assert.throws(()=>nwChooseAccess(base,nwNormalizeAccess({...intent,dx:0,dy:-entry.y})),/no verified/);
 assert.throws(()=>nwChooseAccess(base,i,nwCreateStructureMeter(1)),/work exhausted/);
});
test('review is cancelable, stale and requires exact consent; verifier rejects altered geometry and omitted effects',()=>{
 const {host:h,base,intent,building}=accessFixture(),i=nwNormalizeAccess(intent),chosen=nwChooseAccess(base,i),p=nwBuildAccess(base,i,chosen.plan);
 nwVerifyAccessDelta(base,p.project,i,chosen.plan,p.effects);
 assert.throws(()=>nwVerifyAccessDelta(base,p.project,i,chosen.plan,p.effects.slice(1)),/inventory/);
 const bad=structuredClone(p.project);bad.world.entities.find(e=>e.id===building.id).geometry.transform.x+=1;
 assert.throws(()=>nwVerifyAccessDelta(base,bad,i,chosen.plan,p.effects),/displacement/);
 const r=h.previewAccess(intent);h.cancelMove();assert.throws(()=>apply(h,r),/Stale/);
 const r2=h.previewAccess(intent);assert.throws(()=>h.applyMove(r2,[]),/consent/);assert.equal(h.view().document.project,base);
});

test('building access recovery remains repeatable after its provider is slanted by a junction edit',()=>{
 const {host:h,building,path,connection}=accessFixture(),w=h.view().document.project.world,road=w.entities.find(e=>e.id===connection.targetId);
 const tilt=h.previewCoordinated({targetId:road.payload.endId,dx:0,dy:1,allowClearance:false});
 apply(h,tilt);
 const base=h.view().document.project;
 assert.equal(base.world.entities.find(e=>e.id===path.id).geometry.points.length,3);
 for(const dx of [-1,1,1]){
  const before=h.view().document.project,old=before.world.entities.find(e=>e.id===building.id);
  const r=h.previewCoordinated({targetId:building.id,dx,dy:0,allowClearance:false});
  assert.equal(r.strategy,'access');assert(r.effects.every(e=>e.action!=='retire'));
  assert.equal(h.view().document.project,before);
  const after=apply(h,r),moved=after.world.entities.find(e=>e.id===building.id);
  assert.equal(moved.geometry.transform.x,old.geometry.transform.x+dx);
  assert.equal(after.world.entities.find(e=>e.id===path.id).geometry.points.length,3);
  assert.equal(after.world.relations.find(e=>e.id===connection.id).targetId,road.id);
  assert.deepEqual(after.world.allocation,before.world.allocation);
  for(const e of before.world.entities)if(![building.id,path.id].includes(e.id))assert.deepEqual(after.world.entities.find(x=>x.id===e.id),e);
 }
 const after=h.view().document.project;h.undo();assert.deepEqual(nwCanonicalWorldBytes(h.redo().document.project),nwCanonicalWorldBytes(after));
});


test('movement recovery orders eligible providers by moved entrance distance, not old identity',()=>{
 const {base,connection,intent,roadId}=accessFixture(true),i=nwNormalizeAccess(intent),m=nwCreateStructureMeter();
 const {original,distances}=nwAccessProviderDistances(base,i,m),plans=nwAccessPlans(base,i,m);
 assert.equal(original,connection.targetId);assert(distances.get(roadId)<distances.get(original));
 assert.equal(plans[0].roadId,roadId);
 for(let k=1;k<plans.length;k++)assert(distances.get(plans[k-1].roadId)<=distances.get(plans[k].roadId));
});
test('coordinated move rebinds to nearer eligible road, preserving path and binding IDs',()=>{
 const {host,base,building,path,binding,connection,roadId,intent}=accessFixture(true);
 const r=host.previewCoordinated({...intent,allowClearance:false});
 assert.equal(host.view().document.project,base);assert(r.effects.every(e=>!['create','retire'].includes(e.action)));
 const p=apply(host,r),edge=p.world.relations.find(e=>e.id===connection.id);
 assert.equal(edge.targetId,roadId);assert.deepEqual(p.world.relations.find(e=>e.id===binding.id),binding);
 assert.equal(p.world.entities.find(e=>e.id===path.id).kind,'accessPath');
 assert.equal(p.world.entities.find(e=>e.id===building.id).geometry.transform.x,building.geometry.transform.x+intent.dx);
 assert.deepEqual(nwCanonicalWorldBytes(host.undo().document.project),nwCanonicalWorldBytes(base));
 assert.deepEqual(nwCanonicalWorldBytes(host.redo().document.project),nwCanonicalWorldBytes(p));
});

test('Royal Access A: metered physical route score, true bends, continuity and deterministic ties',()=>{
 const m=nwCreateStructureMeter(),p=(x,y)=>({x,y,z:0});
 const straight=[p(0,0),p(2,0),p(4,0)],angle=[p(0,0),p(2,0),p(2,2)],long=[p(0,0),p(5,0)];
 const a=nwAccessRouteScore(straight,'a','old',m,1),b=nwAccessRouteScore(angle,'old','old',m,1),c=nwAccessRouteScore(long,'old','old',m,1);
 assert.equal(a.length,4);assert.equal(a.bends,0);assert.equal(b.length,4);assert.equal(b.bends,1);
 assert(nwCompareAccessScores(a,b)<0);assert(nwCompareAccessScores(b,c)<0);
 const same=nwAccessRouteScore(straight,'old','old',m,1);assert(nwCompareAccessScores(same,a)<0);
 const z=nwAccessRouteScore(straight,'z','old',m,1);assert(nwCompareAccessScores(a,z)<0);
 const near=nwAccessRouteScore(long,'z','old',m,0);assert(nwCompareAccessScores(near,a)<0);
 assert.throws(()=>nwAccessRouteScore(straight,'a','old',nwCreateStructureMeter(1)),/work exhausted/);
});
test('Royal Access A: public provider discovery is order independent and excludes private roads',()=>{
 const {base,connection}=accessFixture(true),es=new Map(base.world.entities.map(e=>[e.id,e]));
 const original=es.get(connection.targetId);es.set(original.id,{...original,payload:{...original.payload,rights:'private'}});
 const entry={x:130,y:10},m=nwCreateStructureMeter(),rows=nwAccessProviderRows(es,entry,m);
 assert(rows.length>0);assert(!rows.some(r=>r.road.id===original.id));assert(rows.every(r=>Number.isFinite(r.proximity)));
 assert.deepEqual(nwAccessProviderRows(new Map([...es].reverse()),entry,nwCreateStructureMeter()),rows);
});

test('Royal Access B1: direct comparison uses physical path geometry rather than the plan length field',()=>{
 const {base,intent,path,connection}=accessFixture(),i=nwNormalizeAccess(intent),m=nwCreateStructureMeter();
 const plans=nwAccessPlans(base,i,m),original=plans.find(p=>p.roadId===connection.targetId);assert(original);
 const proposal=nwBuildAccess(base,i,original,m).project;
 assert(!nwAccessBetterThanDirect(base,i,proposal,[original],m).length,'an identical route must not replace direct');
 const longer=structuredClone(proposal),record=longer.world.entities.find(e=>e.id===path.id),points=record.geometry.points;
 const a=points[0],b=points.at(-1);
 // Synthetic incumbent is a scoring-only fixture; real coordinator inputs
 // must already be verified. Detour has same endpoints, larger length.
 record.geometry.points=[a,{...a,x:a.x+10},b];
 assert(nwAccessBetterThanDirect(base,i,longer,[{...original,length:1e9}],m).length===1);
 assert.throws(()=>nwAccessBetterThanDirect(base,i,proposal,[original],nwCreateStructureMeter(1)),/work exhausted/);
});

 // B2a is a detached station-kernel fixture, deliberately not a validated
 // city: parallel providers isolate strict improvement and exact replay.
function groupRankingFixture(){
 const ns='0123456789abcdef0123456789abcdef';let n=0;const id=()=> 'e:'+ns+':'+(++n),pt=(x,y)=>({x,y,z:0});
 const entities=[],road=y=>{
  const startId=id(),endId=id();
  entities.push({id:startId,kind:'junction',geometry:{position:pt(-30,y)}},{id:endId,kind:'junction',geometry:{position:pt(30,y)}});
  const r={id:id(),kind:'road',geometry:{interior:[]},payload:{startId,endId,width:6,rights:'public'}};entities.push(r);return r;
 };
 const old=road(0),near=road(8),far=road(-10),tie=road(0);
 const path={id:id(),kind:'accessPath',origin:'generated',geometry:{points:[pt(0,20),pt(0,3)]},payload:{width:2,rights:'public'}};
 entities.push(path);
 const binding={id:id(),kind:'access-binding',sourceId:id(),targetId:path.id,payload:{providerPort:{end:'start'}}};
 const edge={id:id(),kind:'connection',sourceId:path.id,targetId:old.id,payload:{sourcePort:{end:'end'},targetPort:{kind:'roadStation',distance:30,side:'left'}}};
 const w={entities,relations:[binding,edge],policies:{rules:[],locks:[]}},es=new Map(entities.map(e=>[e.id,e]));
 const choose=(prefer=true,m=nwCreateStructureMeter(),map=es)=>nwAccessGroupReassign(path,binding,edge,old,map,0,0,nwCreateAuthority(w,m),m,false,false,prefer);
 const replay=(row,prefer=true,m=nwCreateStructureMeter())=>nwAccessGroupReviewed(path,binding,edge,old,es,0,0,row,m,false,false,prefer);
 return {w,es,old,near,far,tie,path,edge,choose,replay};
}
test('Royal Access B2a: opt-in nearer provider beats eligible original and cold replay is exact',()=>{
 const f=groupRankingFixture(),before=structuredClone(f.w),old=f.choose(false),better=f.choose();
 assert.equal(old.roadId,f.old.id);assert.equal(better.roadId,f.near.id);
 assert.equal(old.points.at(-1).y,3);assert.equal(better.points.at(-1).y,11);
 const row={connectionId:f.edge.id,roadId:better.roadId,side:better.station.side,distance:better.station.distance};
 assert.deepEqual(f.replay(row),better);assert.deepEqual(f.replay(null),old);
 assert.throws(()=>f.replay(row,false),/replaces eligible original/);
 assert.throws(()=>f.replay({...row,distance:31}),/station differs/);
 assert.deepEqual(f.choose(true,nwCreateStructureMeter(),new Map([...f.es].reverse())),better);
 assert.deepEqual(f.w,before);
});
test('Royal Access B2a: denied optional provider retains original; worse and equal replay refused',()=>{
 const f=groupRankingFixture();
 f.w.policies.rules.push({targetId:f.near.id,actor:'automated',action:'rebind',decision:'deny'});
 assert.equal(f.choose().roadId,f.old.id);
 for(const road of [f.far,f.tie]){
  assert.throws(()=>f.replay({connectionId:f.edge.id,roadId:road.id,side:'left',distance:30}),/does not improve original/);
 }
 f.w.policies.rules=[];f.w.policies.locks.push({targetId:f.path.id,aspect:'geometry'});
 assert.equal(f.choose().roadId,f.old.id);
 assert.throws(()=>f.choose(true,nwCreateStructureMeter(1)),e=>nwGetDiagnostic(e)?.code==='RESOURCE_EXHAUSTED');
});

test('Royal Access B2c: shared transform comparison admits only verified improvement and respects reserve',()=>{
 const f=groupRankingFixture(),base={world:f.w},paths=new Map([[f.path.id,{connectionId:f.edge.id,originalId:f.old.id,entranceEnd:'start'}]]);
 const candidate=(strategy,route)=>{
  const entities=f.w.entities.map(e=>e.id===f.path.id?{...e,geometry:{...e.geometry,points:route.points}}:e);
  const relations=f.w.relations.map(e=>e.id===f.edge.id?{...e,targetId:route.roadId,payload:{...e.payload,targetPort:route.station}}:e);
  return {strategy,proposal:{project:{world:{...f.w,entities,relations}}}};
 };
 const original=candidate('same-provider',f.choose(false)),better=candidate('alternate-provider',f.choose());
 const root=nwCreateStructureMeter(2000000),verified=[];
 const winner=nwImproveTransformAccess(base,original,root,100,()=>paths,()=>better,c=>verified.push(c.strategy),()=>false);
 assert.equal(winner,better);assert.deepEqual(verified,['same-provider','alternate-provider']);assert(root.snapshot().remaining>=600000);
 const low=nwCreateStructureMeter(600100);
 assert.equal(nwImproveTransformAccess(base,original,low,100,()=>{throw Error('unexpected inventory');},()=>better,()=>{},()=>false),original);
 assert.throws(()=>nwImproveTransformAccess(base,original,nwCreateStructureMeter(2000000),100,()=>paths,()=>better,c=>{if(c===better)throw Error('verification witness');},()=>false),e=>nwGetDiagnostic(e)?.code==='INTERNAL_VERIFICATION_DEFECT');
});

test('Inactive native F exact2048operation matrix retains complete lifecycle and original independent law',async()=>{
 const {measureInactiveFOperations}=await import('../scripts/development/native-inactive-f.mjs'),r=await measureInactiveFOperations();assert.equal(r.rows.length,30);assert.equal(r.active,false);assert.equal(r.rectangles,false);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.independent.limit,6000000);assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert.equal(x[k].limit,4000000);assert(x[k].success);}}console.log('NATIVE_F_OPERATIONS '+JSON.stringify(r));
});

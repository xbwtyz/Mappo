import test from 'node:test';
import assert from 'node:assert/strict';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
import { nwNormalizeFrontage,nwChooseFrontage,nwBuildReviewedFrontage,nwVerifyFrontageDelta,nwCompareFrontageRoutes } from '../src/native/world-frontage.js';
import { nwValidateRelationships,nwValidateExclusiveAccessRoute } from '../src/native/world-relationships.js';
import { nwPosePoint } from '../src/native/world-pose.js';

const city=()=>nwGenerateTown({preset:'small',seed:42,name:'Royal Frontage',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
const code=c=>e=>e.diagnostic?.code===c;
function fixture(){
 const base=city(),building=base.world.entities.find(e=>e.kind==='building'),binding=base.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),path=base.world.entities.find(e=>e.id===binding.targetId);
 const connection=base.world.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);
 return {base,building,path,binding,connection,q:{operation:'frontage',targetId:building.id,polygonIndex:0,edgeIndex:1}};
}
test('frontage selection is canonical and rejects invalid fields without reading accessors',()=>{
 const {q}=fixture(),m=nwCreateStructureMeter(),intent=nwNormalizeFrontage(q,m);
 assert.deepEqual(intent,q);assert(Object.isFrozen(intent));
 const accessor={...q};Object.defineProperty(accessor,'edgeIndex',{enumerable:true,get(){throw Error('getter');}});
 for(const bad of [{...q,edgeIndex:-1},{...q,edgeIndex:1.5},{...q,polygonIndex:-1},{...q,point:{x:0,y:0}},accessor])
  assert.throws(()=>nwNormalizeFrontage(bad,m),code('INVALID_INPUT'));
});
test('choosing a side moves the named entrance and reconnects the same access path without changing footprint',()=>{
 const {base,building,binding,path,q}=fixture(),before=structuredClone(base),m=nwCreateStructureMeter();
 const {proposal,plan}=nwChooseFrontage(base,q,m),w=proposal.project.world,b=w.entities.find(e=>e.id===building.id),p=w.entities.find(e=>e.id===path.id);
 const ring=building.geometry.polygons[0].outer,a=ring[1],d=ring[2],point={x:(a.x+d.x)/2,y:(a.y+d.y)/2};
 assert.deepEqual(b.geometry,building.geometry);assert.equal(b.payload.ports[0].key,building.payload.ports[0].key);
 assert.deepEqual(b.payload.ports[0].point,point);
 const points=binding.payload.providerPort.end==='start'?p.geometry.points:[...p.geometry.points].reverse();
 assert.deepEqual(points[0],{...nwPosePoint(point,b.geometry.transform),z:0});
 assert(points[1].x>points[0].x);assert.equal(points[1].y,points[0].y);
 assert(points.length<=4);
 assert.deepEqual(w.entities.map(e=>e.id),base.world.entities.map(e=>e.id));
 assert.deepEqual(w.relations.map(e=>e.id),base.world.relations.map(e=>e.id));
 assert.deepEqual(w.allocation,base.world.allocation);assert.deepEqual(w.relations.find(r=>r.id===binding.id),binding);
 assert.deepEqual(base,before);
 nwValidateRelationships(proposal.project,nwCreateStructureMeter());
 assert.deepEqual(nwBuildReviewedFrontage(base,q,plan,nwCreateStructureMeter()).project,proposal.project);
 assert.deepEqual(nwVerifyFrontageDelta(base,proposal.project,q,plan,proposal.effects,nwCreateStructureMeter()),proposal.effects);
 const forged=structuredClone(proposal.project);forged.world.entities.find(e=>e.id===building.id).payload.ports[0].point.x-=1;
 assert.throws(()=>nwVerifyFrontageDelta(base,forged,q,plan,proposal.effects,nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwBuildReviewedFrontage(base,q,{...plan,distance:plan.distance+1},nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
 assert.throws(()=>nwVerifyFrontageDelta(base,proposal.project,q,plan,[],nwCreateStructureMeter()),code('INTERNAL_VERIFICATION_DEFECT'));
});
test('frontage cannot bypass functional locks, route protection, invalid faces or the shared meter',()=>{
 const {base,building,path,q}=fixture();
 for(const [id,aspect] of [[building.id,'function'],[path.id,'geometry']]){
  const locked=structuredClone(base);locked.world.policies.locks.push({targetId:id,aspect});
  const before=structuredClone(locked);
  assert.throws(()=>nwChooseFrontage(locked,q,nwCreateStructureMeter()),code('AUTHORITY_RESTRICTION'));assert.deepEqual(locked,before);
 }
 assert.throws(()=>nwChooseFrontage(base,{...q,edgeIndex:99},nwCreateStructureMeter()),code('INVALID_INPUT'));
 assert.throws(()=>nwChooseFrontage(base,q,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
});

import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwCanonicalWorldBytes } from '../src/native/world-archive.js';

function hostFixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-01T00:00:00.000Z'});
 const base=host.generate({preset:'small',seed:42,name:'Royal Frontage Host'}),building=base.document.project.world.entities.find(e=>e.kind==='building');
 return {host,base,building,q:{operation:'frontage',targetId:building.id,polygonIndex:0,edgeIndex:1}};
}
test('frontage host reviews immutable selected face and exact station, commits only with exact consent',()=>{
 const {host,base,building,q}=hostFixture(),history=host.history();
 let review=host.previewFrontage(q);
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 assert.deepEqual(review.intent,q);assert(Object.isFrozen(review)&&Object.isFrozen(review.intent)&&Object.isFrozen(review.frontageStation)&&Object.isFrozen(review.effects));
 assert(host.isReviewCurrent(review));assert(host.attemptWork().review.success);
 assert.throws(()=>host.applyMove(review,[]),code('CONSENT_REQUIRED'));
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 assert(!host.isReviewCurrent(review));
 review=host.previewFrontage(q);
 const stale=review;review=host.previewFrontage(q);
 assert.throws(()=>host.applyMove(stale,stale.effects.map(e=>e.id)),code('STALE_REVIEW'));
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);
 review=host.previewFrontage(q);
 const expected=nwBuildReviewedFrontage(base.document.project,q,review.frontageStation,nwCreateStructureMeter());
 const after=host.applyMove(review,review.effects.map(e=>e.id));
 assert.equal(after.revision,base.revision+1);assert.deepEqual(after.document.project,expected.project);
 assert.deepEqual(after.plan,review.plan);assert(host.attemptWork().apply.success);
 assert.equal(host.history().undo,1);assert.equal(host.history().redo,0);
 assert.throws(()=>host.applyMove(review,review.effects.map(e=>e.id)),code('STALE_REVIEW'));
 assert.equal(host.view(),after);
 assert.deepEqual(host.undo().document.project,base.document.project);
 assert.deepEqual(host.redo().document.project,after.document.project);
 // Native archive preserves the real port and route, not an independent frontage flag.
 const saved=host.save(),reopened=host.open(saved);
 const record=p=>p.world.entities.find(e=>e.id===building.id);
 assert.deepEqual(record(reopened.document.project),record(after.document.project));
 // Archive ordering is canonical by ID; render records follow entity order.
 // Only sort the top-level record collections, retaining complete records,
 // ordered polygon rings, path points, widths and bounds.
 const byId=records=>[...records].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 const canonicalPlan=plan=>({...plan,areas:byId(plan.areas),roads:byId(plan.roads),paths:byId(plan.paths),junctions:byId(plan.junctions)});
 assert.deepEqual(canonicalPlan(reopened.plan),canonicalPlan(after.plan));
 assert.deepEqual(nwCanonicalWorldBytes(reopened.document.project),nwCanonicalWorldBytes(after.document.project));
 assert.deepEqual(host.save(),saved); // Fixed fixture clock: exact portable archive round-trip.
 assert.equal(host.history().undo,0);
 nwValidateRelationships(reopened.document.project,nwCreateStructureMeter());
});
test('invalid and canceled frontage previews preserve accepted geometry and redo history',()=>{
 const {host,base,q}=hostFixture();
 const first=host.previewFrontage(q);
 host.applyMove(first,first.effects.map(e=>e.id));host.undo();
 const accepted=host.view(),history=host.history();
 const preview=host.previewFrontage(q);host.cancelMove();
 assert(!host.isReviewCurrent(preview));
 assert.throws(()=>host.applyMove(preview,preview.effects.map(e=>e.id)),code('STALE_REVIEW'));
 assert.throws(()=>host.previewFrontage({...q,edgeIndex:99}),code('INVALID_INPUT'));
 assert.equal(host.view(),accepted);assert.deepEqual(host.history(),history);
 assert.deepEqual(accepted.document.project,base.document.project);
 host.redo();assert.equal(host.history().undo,1);
});
test('frontage host refuses protected entrance atomically',()=>{
 const {host,building,q}=hostFixture(),lock=host.previewPolicy({kind:'lock',targetId:building.id,aspect:'function',enabled:true});
 host.applyMove(lock,lock.effects.map(e=>e.id));
 const base=host.view(),history=host.history();
 assert.throws(()=>host.previewFrontage(q),code('AUTHORITY_RESTRICTION'));
 assert.equal(host.view(),base);assert.deepEqual(host.history(),history);assert.equal(host.attemptWork().review.success,false);
});


import {nwAccessFrontageProvider} from '../src/native/world-access.js';
import {nwGeometryWorldPolygons,nwValidateCandidatePath} from '../src/native/world-geometry.js';
import {nwIsEngineRefusal} from '../src/native/world-diagnostic.js';
test('frontage length takes precedence over bends and old provider',()=>{
 const long={length:20,n:2,old:0,roadId:'a'},short={length:9,n:4,old:1,roadId:'b'};
 assert(nwCompareFrontageRoutes(short,long)<0);
 assert(nwCompareFrontageRoutes(long,short)>0);
 assert(nwCompareFrontageRoutes({...short,n:3},short)<0);
 assert(nwCompareFrontageRoutes({...short,old:0},short)<0);
});
test('frontage selects the shortest eligible provider route and exact replay retains it',()=>{
 const {base,building,path,binding,connection,q}=fixture(),before=structuredClone(base),ring=building.geometry.polygons[0].outer;
 const a=ring[q.edgeIndex],b=ring[(q.edgeIndex+1)%ring.length],len=Math.hypot(b.x-a.x,b.y-a.y),direction={x:(b.y-a.y)/len,y:-(b.x-a.x)/len};
 const staged={...building,payload:{...building.payload,ports:[{...building.payload.ports[0],point:{x:(a.x+b.x)/2,y:(a.y+b.y)/2}}]}},es=new Map(base.world.entities.map(e=>[e.id,e]));es.set(staged.id,staged);
 const points=nwGeometryWorldPolygons(staged,nwCreateStructureMeter()).flatMap(p=>p.outer),bounds={minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y))};
 const length=points=>points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0),valid=[];
 for(const road of base.world.entities.filter(e=>e.kind==='road')){
  try{const route=nwAccessFrontageProvider(path,binding,connection,road,es,direction,bounds,nwCreateStructureMeter());valid.push({roadId:road.id,length:length(route.points),n:route.points.length,old:road.id===connection.targetId?0:1,route});}
  catch(e){if(!nwIsEngineRefusal(e,'access','geometry','relationships'))throw e;}
 }
 assert(valid.length>0);valid.sort(nwCompareFrontageRoutes);
 const {proposal,plan}=nwChooseFrontage(base,q,nwCreateStructureMeter()),route=proposal.project.world.entities.find(e=>e.id===path.id).geometry.points;
 assert.equal(plan.roadId,valid[0].roadId);assert.deepEqual(route,valid[0].route.points);assert.equal(length(route),valid[0].length);
 assert.deepEqual(nwBuildReviewedFrontage(base,q,plan,nwCreateStructureMeter()).project,proposal.project);
 nwValidateRelationships(proposal.project,nwCreateStructureMeter());assert.deepEqual(base,before);
});


test('Royal Curvature B1 admits a direct frontage ray to a later bent-road segment, without mutating records',()=>{
 const {base,building,path,binding,connection}=fixture(),road=base.world.entities.find(e=>e.id===connection.targetId);
 const entranceEnd=binding.payload.providerPort.end,oldPoints=entranceEnd==='start'?path.geometry.points:[...path.geometry.points].reverse();
 const entry=oldPoints[0],next=oldPoints[1],length=Math.hypot(next.x-entry.x,next.y-entry.y),direction={x:(next.x-entry.x)/length,y:(next.y-entry.y)/length};
 const side={x:-direction.y,y:direction.x},point=(along,away)=>({x:entry.x+side.x*along+direction.x*away||0,y:entry.y+side.y*along+direction.y*away||0,z:0});
 const from=point(-20,28),bend=point(-20,14),to=point(20,14);
 const start=base.world.entities.find(e=>e.id===road.payload.startId),end=base.world.entities.find(e=>e.id===road.payload.endId);
 const shaped={...road,geometry:{...road.geometry,interior:[bend]}};
 const es=new Map([building,path,shaped,{...start,geometry:{...start.geometry,position:from}},{...end,geometry:{...end.geometry,position:to}}].map(e=>[e.id,e]));
 const verts=nwGeometryWorldPolygons(building,nwCreateStructureMeter()).flatMap(p=>p.outer),bounds={minX:Math.min(...verts.map(p=>p.x)),maxX:Math.max(...verts.map(p=>p.x)),minY:Math.min(...verts.map(p=>p.y)),maxY:Math.max(...verts.map(p=>p.y))};
 const before=structuredClone([...es]),route=nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter());
 assert.equal(route.roadId,road.id);assert.equal(route.station.distance,34);assert.equal(route.station.side,'left');
 assert.equal(route.points.length,2);
 const oriented=entranceEnd==='start'?route.points:[...route.points].reverse();
 assert.deepEqual(oriented[0],{...entry,z:0});assert.deepEqual(oriented[1],point(0,14-road.payload.width/2));
 assert.deepEqual([...es],before);
 assert.deepEqual(nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter()),route);
 assert.throws(()=>nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
 const nearBend=point(-.0005,14),nearStart=point(-.0005,14.001),nearEnd=point(.0005,14),nearRoad={...shaped,geometry:{...shaped.geometry,interior:[nearBend]}};
 const blocked=new Map(es);blocked.set(road.id,nearRoad);blocked.set(start.id,{...start,geometry:{...start.geometry,position:nearStart}});blocked.set(end.id,{...end,geometry:{...end.geometry,position:nearEnd}});
 assert.throws(()=>nwAccessFrontageProvider(path,binding,connection,nearRoad,blocked,direction,bounds,nwCreateStructureMeter()),code('RELATIONSHIP_CONFLICT'));
 assert.deepEqual([...es],before);
});


test('Royal Curvature B2 finds a verified bent-road approach when the entrance ray is not perpendicular to any reachable segment',()=>{
 const {base,building,path,binding,connection}=fixture(),road=base.world.entities.find(e=>e.id===connection.targetId);
 const old=binding.payload.providerPort.end==='start'?path.geometry.points:[...path.geometry.points].reverse(),entry=old[0],d=old[1],len=Math.hypot(d.x-entry.x,d.y-entry.y);
 const direction={x:(d.x-entry.x)/len,y:(d.y-entry.y)/len},side={x:-direction.y,y:direction.x};
 const point=(along,away)=>({x:entry.x+side.x*along+direction.x*away||0,y:entry.y+side.y*along+direction.y*away||0,z:0});
 const start=base.world.entities.find(e=>e.id===road.payload.startId),end=base.world.entities.find(e=>e.id===road.payload.endId);
 const verts=nwGeometryWorldPolygons(building,nwCreateStructureMeter()).flatMap(p=>p.outer),bounds={minX:Math.min(...verts.map(p=>p.x)),maxX:Math.max(...verts.map(p=>p.x)),minY:Math.min(...verts.map(p=>p.y)),maxY:Math.max(...verts.map(p=>p.y))};
 // A parallel departure can simplify to an L-shaped route: do not
 // require an unnecessary corner. Offset transverse segments, in contrast,
 // need a lateral middle leg because the entrance ray misses their span.
 const cases=[
  ['oblique',point(-20,40),point(-20,14),point(20,24),3],
  ['parallel',point(28,-15),point(14,-15),point(14,35),3],
  ['offset transverse',point(14,14),point(28,14),point(42,17),4]
 ];
 for(const [label,from,bend,to,minPoints] of cases){
  const shaped={...road,geometry:{...road.geometry,interior:[bend]}};
  const es=new Map([building,path,shaped,{...start,geometry:{...start.geometry,position:from}},{...end,geometry:{...end.geometry,position:to}}].map(e=>[e.id,e]));
  const before=structuredClone([...es]),route=nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter());
  assert.equal(route.roadId,road.id);
  assert(route.points.length>=minPoints&&route.points.length<=4,label+': '+JSON.stringify(route));
  nwValidateCandidatePath(route.points,nwCreateStructureMeter());
  nwValidateExclusiveAccessRoute({...path,geometry:{...path.geometry,points:route.points}},binding,{...connection,targetId:road.id,payload:{...connection.payload,targetPort:route.station}},es,nwCreateStructureMeter());
  const oriented=binding.payload.providerPort.end==='start'?route.points:[...route.points].reverse();
  assert.deepEqual(oriented[0],{...entry,z:0});
  assert.deepEqual(nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter()),route);
  assert.deepEqual([...es],before);
  assert.throws(()=>nwAccessFrontageProvider(path,binding,connection,shaped,es,direction,bounds,nwCreateStructureMeter(1)),code('RESOURCE_EXHAUSTED'));
 }
});

test('Inactive native F stretched actual2Klayout preserves all six lifecycles and original independent law',async()=>{
 const {inactiveFRuntime}=await import('../scripts/development/native-inactive-f.mjs'),{measureCoronationLayout}=await import('../scripts/development/royal-coronation.mjs'),r=await measureCoronationLayout('stretched',{runtime:inactiveFRuntime});assert.equal(r.status,'passed');assert.equal(r.rows.length,6);for(const x of r.rows){assert.equal(x.status,'passed',x.id);assert.equal(x.independent.status,'passed');assert.equal(x.work.review.limit,2000000);assert.equal(x.work.apply.limit,4000000);for(const k of ['undoWork','redoWork']){assert(x[k].success);assert.equal(x[k].limit,4000000);}}console.log('NATIVE_F_LAYOUT '+JSON.stringify(r));
});

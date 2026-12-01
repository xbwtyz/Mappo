import test from 'node:test';
import assert from 'node:assert/strict';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwEncodeNativeDocument } from '../src/native/world-archive.js';
import { nwPosePoint,nwPoseBasis } from '../src/native/world-pose.js';
import { nwAccessGroupSameProvider } from '../src/native/world-access.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';
function fixture(){
 let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const doc=structuredClone(host.generate({preset:'small',seed:42,name:'Turned Door'}).document),w=doc.project.world;
 const building=w.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0).sort((a,b)=>a.geometry.transform.x-b.geometry.transform.x)[0];
 const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId),road=w.entities.find(e=>e.id===connection.targetId);
 const keep=new Set([building.id,binding.targetId,road.id,road.payload.startId,road.payload.endId]);
 w.entities=w.entities.filter(e=>!['road','junction','building','accessPath'].includes(e.kind)||keep.has(e.id));const ids=new Set(w.entities.map(e=>e.id));w.relations=w.relations.filter(r=>ids.has(r.sourceId)&&ids.has(r.targetId));
 const allocation=w.allocation.namespaces[0],id=()=> 'e:'+allocation.namespace+':'+(++allocation.highWater),a=id(),b=id(),alternate=id();
 const x=building.geometry.transform.x+24;
 for(const [entityId,y] of [[a,4],[b,40]])w.entities.push({id:entityId,kind:'junction',origin:'authored',geometry:{kind:'point',position:{x,y,z:0}},payload:{}});
 w.entities.push({id:alternate,kind:'road',origin:'authored',geometry:{kind:'path',interior:[]},payload:{startId:a,endId:b,width:6,class:'ordinary',rights:'public'}});
 host.open(nwEncodeNativeDocument(doc));return {host,building,binding,connection,alternate};
}
test('quarter-turn building entrance projects exactly and preserves its original road',()=>{
 const {host:h,building,binding,connection,alternate}=fixture(),base=h.view(),q={operation:'rotate',targetIds:[building.id],angleDegrees:90};
 const r=h.previewRotation(q);assert.equal(r.strategy,'same-provider');assert.equal(h.view(),base);
 const after=h.applyMove(r,r.effects.map(e=>e.id)),w=after.document.project.world,b=w.entities.find(e=>e.id===building.id),path=w.entities.find(e=>e.id===binding.targetId);
 const port=b.payload.ports.find(p=>p.key===binding.payload.entrance.key),entry=nwPosePoint(port.point,b.geometry.transform),endpoint=path.geometry.points[binding.payload.providerPort.end==='start'?0:path.geometry.points.length-1];
 assert.deepEqual({x:endpoint.x,y:endpoint.y},entry);assert.equal(w.relations.find(e=>e.id===connection.id).targetId,connection.targetId);
 assert.deepEqual(b.geometry.polygons,building.geometry.polygons);assert.equal(b.geometry.transform.rotation,Math.PI/2);
 const saved=h.save();h.undo();assert.deepEqual(h.view().document.project,base.document.project);h.redo();assert.deepEqual(h.view().document.project,after.document.project);h.open(saved);assert.deepEqual(h.view().document.project,after.document.project);
});
test('direction-aware access construction supports a noncardinal departure without changing legacy admission',()=>{
 const id=n=>'e:'+ '1'.repeat(32)+':'+n,road={id:id(1),kind:'road',geometry:{interior:[]},payload:{startId:id(2),endId:id(3),width:6,rights:'public'}};
 const es=new Map([[road.id,road],[id(2),{geometry:{position:{x:-20,y:0,z:0}}}],[id(3),{geometry:{position:{x:20,y:0,z:0}}}]]);
 const path={id:id(4),kind:'accessPath',origin:'generated',geometry:{points:[{x:0,y:10,z:0},{x:1,y:9,z:0}]},payload:{width:1,rights:'public'}};
 const binding={kind:'access-binding',targetId:path.id,payload:{providerPort:{end:'start'}}},connection={kind:'connection',sourceId:path.id,targetId:road.id,payload:{sourcePort:{end:'end'},targetPort:{side:'left'}}};
 const args=[path,binding,connection,road,es,0,0,nwCreateStructureMeter()];
 assert.throws(()=>nwAccessGroupSameProvider(...args),e=>e.diagnostic?.code==='CANDIDATE_UNSUPPORTED');
 const repaired=nwAccessGroupSameProvider(...args,true);assert.equal(repaired.points.length,3);assert.deepEqual(repaired.points[0],path.geometry.points[0]);
 const [a,b]=repaired.points;assert(Math.abs((b.x-a.x)+(b.y-a.y))<1e-12);assert.equal(repaired.points.at(-1).y,3);
});
test('pose projection preserves exact quarter turns and leaves arbitrary-angle projection explicit',()=>{
 for(const [angle,expected] of [[0,{x:13,y:24}],[Math.PI/2,{x:6,y:23}],[-Math.PI/2,{x:14,y:17}],[Math.PI,{x:7,y:16}],[-Math.PI,{x:7,y:16}]])assert.deepEqual(nwPosePoint({x:3,y:4},{x:10,y:20,rotation:angle}),expected);
 const angle=0.37;assert.deepEqual(nwPoseBasis(angle),{cos:Math.cos(angle),sin:Math.sin(angle)});
});

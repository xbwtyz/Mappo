import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {nwEmptyProject,nwCreateStructureMeter} from '../../src/native/engine/world-structure.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwDecodeNativeDocument} from '../../src/native/engine/world-archive.js';
import {nwRoadSegmentLength} from '../../src/native/engine/world-geometry.js';
import {waters2kCanonicalProject} from './royal-waters-2k-browser.mjs';

export const BRIDGE_MATRIX_SPECS=Object.freeze([1,2,3].flatMap(legs=>[false,true].flatMap(reverse=>[0,37].flatMap(angle=>[4,8].map(width=>Object.freeze({id:`${legs}-${reverse?'reverse':'forward'}-${angle}-${width}`,legs,reverse,angle,width}))))));
export const BRIDGE_MATRIX_FAMILIES=Object.freeze(['carrier-cycle','water-cycle','length-cycle','junction-cycle','topology-cycle','overlap-cycle','protected-carrier','protected-water','narrow-deck','path-bend-cycle','path-protection']);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function bridgeMatrixFixture(spec,{overlap=false,lock=false}={}){
 const project=nwEmptyProject('a'.repeat(32),'b'.repeat(32),'Bridge lifecycle matrix'),w=project.world,theta=spec.angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),offset=spec.angle?{x:4096.25,y:-8192.5}:{x:0,y:0};
 const point=(x,y)=>({x:offset.x+c*x-s*y,y:offset.y+s*x+c*y,z:0}),vector=(x,y)=>({dx:c*x-s*y||0,dy:s*x+c*y||0}),ring=(x,y,x2,y2)=>[point(x,y),point(x2,y),point(x2,y2),point(x,y2)].map(({x,y})=>({x,y}));
 const add=(kind,geometry,payload)=>{const e={id:'e:'+'b'.repeat(32)+':'+(++w.allocation.namespaces[0].highWater),kind,origin:'authored',geometry,payload};w.entities.push(e);return e;};
 const water=add('waterBody',{kind:'area',z:0,polygons:[{outer:ring(30,-12,90,12),holes:[]}]},{waterKind:['river','lake','ocean'][spec.legs-1],name:'Matrix water'}),second=overlap?add('waterBody',structuredClone(water.geometry),{waterKind:'lake',name:'Overlapping water'}):null;
 const junctions=Array.from({length:spec.legs+1},(_,k)=>add('junction',{kind:'point',position:point(k*120/spec.legs,0)},{})),roads=junctions.slice(1).map((b,k)=>add('road',{kind:'path',interior:[]},{startId:junctions[k].id,endId:b.id,width:spec.width,class:'ordinary',rights:'public'}));
 const intervals=roads.map((r,k)=>({carrierId:r.id,fromDistance:k===0?20:0,toDistance:nwRoadSegmentLength(junctions[k].geometry.position,junctions[k+1].geometry.position)-(k===roads.length-1?20:0)}));if(spec.reverse)intervals.reverse().forEach(a=>[a.fromDistance,a.toDistance]=[a.toDistance,a.fromDistance]);
 const bridge=add('bridgeSpan',{kind:'carrierIntervals',intervals},{name:'Customized continuous crossing',deckWidth:spec.width,appearance:'iron'}),path=add('accessPath',{kind:'freePath',points:[point(0,80),point(120,80)]},{width:2,rights:'public'}),dry=add('bridgeSpan',{kind:'carrierIntervals',intervals:[{carrierId:path.id,fromDistance:10,toDistance:110}]},{name:'Unrelated authored dry bridge',deckWidth:2,appearance:'stone'});
 const decoration=add('building',{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{...point(-30,-40),rotation:theta}},{functionalClass:'decorative',height:3,ports:[]});
 if(lock)w.policies.locks.push({targetId:bridge.id,aspect:'existence'});
 const document={format:'mappo-project',formatVersion:2,requiredDomains:['mappo.waters/1','mappo.bridges/1','mappo.bridge-appearance/1'],documentId:'d:'+'c'.repeat(32),appVersion:'0.4.0-dev',createdAt:'2026-12-08T00:00:00.000Z',savedAt:'2026-12-08T00:00:00.000Z',project};
 return {document,vector,ids:{water:water.id,second:second?.id,roads:roads.map(r=>r.id),junctions:junctions.map(j=>j.id),bridge:bridge.id,dry:dry.id,decoration:decoration.id},inputSha256:hash(document)};
}
export function bridgePathMatrixFixture(spec,{lock=false}={}){
 const f=bridgeMatrixFixture(spec),es=f.document.project.world.entities,start=es.find(e=>e.id===f.ids.junctions[0]).geometry.position,end=es.find(e=>e.id===f.ids.junctions[1]).geometry.position,v=f.vector(60,0),middle={x:start.x+v.dx,y:start.y+v.dy,z:0};
 f.document.project.world.entities=es.filter(e=>!f.ids.junctions.includes(e.id)).map(e=>e.id===f.ids.roads[0]?{...e,kind:'accessPath',geometry:{kind:'freePath',points:[start,middle,end]},payload:{width:spec.width,rights:'public'}}:e);
 if(lock)f.document.project.world.policies.locks.push({targetId:f.ids.bridge,aspect:'geometry'});f.inputSha256=hash(f.document);return f;
}
export function bridgeMatrixSteps(spec,f){
 const move=(x,y,targetId=null)=>({kind:'move',request:targetId?{targetId,...f.vector(x,y),allowClearance:false,allowReconstruction:false}:spec.legs===1?{targetId:f.ids.roads[0],...f.vector(x,y),allowClearance:false,allowReconstruction:false}:{operation:'group-translate',targetIds:f.ids.roads,...f.vector(x,y)}}),water=(id,x,y)=>({kind:'water',request:{operation:'water-translate',targetId:id,...f.vector(x,y)}});
 return {
  'carrier-cycle':Array.from({length:6},(_,k)=>({...move(0,k%2?-36:36),expectedBridges:k%2?spec.legs:0})),
  'water-cycle':Array.from({length:6},(_,k)=>({...water(f.ids.water,0,k%2?-36:36),expectedBridges:k%2?spec.legs:0})),
  'length-cycle':[[-30,0],[30,0],[-15,0],[15,0]].map(([x,y])=>({...move(x,y,f.ids.junctions.at(-1)),keepOriginal:true})),
  'junction-cycle':spec.legs===1?[]:[[10,24],[-10,-24],[-(120/spec.legs-10),10],[120/spec.legs-10,-10]].map(([x,y])=>({...move(x,y,f.ids.junctions[1]),keepOriginal:true})),
  'overlap-cycle':[{...water(f.ids.water,0,36),keepOriginal:true},{...water(f.ids.second,0,-36),expectedBridges:0},{...water(f.ids.water,0,-36),expectedBridges:spec.legs},{...water(f.ids.second,0,36),expectedBridges:spec.legs}],
  'protected-carrier':[{...move(0,36),refusal:true}],
  'protected-water':[{...water(f.ids.water,0,36),refusal:true}],
  'narrow-deck':[{kind:'water',request:{operation:'bridge-customize',targetId:f.ids.bridge,deckWidth:spec.width/2},refusal:true}],
  'path-bend-cycle':[[0,20],[0,-20],[15,10],[-15,-10]].map(([x,y])=>({kind:'vertex',request:{operation:'path-point-move',targetId:f.ids.roads[0],pointIndices:[1],...f.vector(x,y)},keepOriginal:true})),
  'path-protection':[{kind:'vertex',request:{operation:'path-point-move',targetId:f.ids.roads[0],pointIndices:[1],...f.vector(0,20)},refusal:true}]
 };
}
function logical(project){const {allocation,...world}=project.world;return {...project,world};}
export function inspectBridgeMatrixState(project,spec,f,step){
 const es=new Map(project.world.entities.map(e=>[e.id,e]));assert.equal(es.size,project.world.entities.length);for(const id of [f.ids.dry,f.ids.decoration])assert.deepEqual(es.get(id),f.document.project.world.entities.find(e=>e.id===id));
 for(const id of f.ids.roads)if(!step.topology||id!==f.ids.roads[0])assert(es.has(id),'continuing carrier lost');if(step.topology)assert.equal(project.world.entities.filter(e=>e.kind==='road').length,step.roadCount);assert.deepEqual(project.world.relations,f.document.project.world.relations);
 const bridges=project.world.entities.filter(e=>e.kind==='bridgeSpan'&&e.id!==f.ids.dry);if(step.expectedBridges!==undefined)assert.equal(bridges.length,step.expectedBridges,'unexpected wet/dry crossing inventory');
 if(step.keepOriginal){assert(es.has(f.ids.bridge),'continuing wet bridge identity lost');assert.deepEqual(es.get(f.ids.bridge).payload,f.document.project.world.entities.find(e=>e.id===f.ids.bridge).payload);}
 return {entities:es.size,bridges:bridges.length};
}
export function bridgeTopologySteps(spec,f){
 const o=f.document.project.world.entities.find(e=>e.id===f.ids.junctions[0]).geometry.position,v=f.vector(120,5);
 return [{kind:'road',request:{operation:'road-split',targetId:f.ids.roads[0],distance:(120/spec.legs)*.75},keepOriginal:true},{kind:'road',request:ctx=>({operation:'road-merge',targetId:ctx.createdJunctionId}),keepOriginal:true},{kind:'road',request:{operation:'junction-create',x:o.x+v.dx,y:o.y+v.dy}},{kind:'road',request:ctx=>({operation:'junction-weld',sourceId:f.ids.junctions.at(-1),targetId:ctx.createdJunctionId}),keepOriginal:true}].map((step,k)=>({...step,topology:true,roadCount:spec.legs+(k===0?1:0)}));
}
export async function runBridgeMatrixCase(spec,family,createHost=nwCreateEditorHost){
 const f=family.startsWith('path-')?bridgePathMatrixFixture(spec,{lock:family==='path-protection'}):bridgeMatrixFixture(spec,{overlap:family==='overlap-cycle',lock:family.startsWith('protected-')}),h=createHost();h.open(new TextEncoder().encode(JSON.stringify(f.document)));let steps=bridgeMatrixSteps(spec,f)[family],splitId=null;
 if(family==='topology-cycle')steps=bridgeTopologySteps(spec,f);
 assert(steps?.length,'empty matrix scenario');const row={id:spec.id+'/'+family,spec,family,inputSha256:f.inputSha256,actions:[],refusals:0};
 for(let k=0;k<steps.length;k++){
  const step=steps[k],request=typeof step.request==='function'?step.request({createdJunctionId:splitId}):step.request,before=h.view(),history=structuredClone(h.history());let review;
  try{review=step.kind==='vertex'?h.previewVertex(request):step.kind==='road'?h.previewRoad(request):step.kind==='water'?h.previewLand(request):request.operation==='group-translate'?h.previewGroup(request):h.previewCoordinated(request);}catch(error){if(!step.refusal)throw Object.assign(error,{matrix:{id:row.id,step:k,request}});assert(error.diagnostic,'non-engine refusal');assert.equal(h.view(),before);assert.deepEqual(h.history(),history);row.refusals++;continue;}
  assert(!step.refusal,'negative scenario unexpectedly accepted');assert.equal(h.view(),before,'Review mutated accepted state');const reviewWork=h.attemptWork().review;assert.equal(reviewWork.limit,2000000);assert(reviewWork.spent<=reviewWork.limit);
  if(step.kind==='road')splitId=review.effects.find(e=>e.kind==='junction'&&e.action==='create')?.id??splitId;
  assert.equal(new Set(review.effects.map(e=>e.id)).size,review.effects.length,'duplicate companion effects');h.cancelMove();assert.equal(h.view(),before);review=step.kind==='vertex'?h.previewVertex(request):step.kind==='road'?h.previewRoad(request):step.kind==='water'?h.previewLand(request):request.operation==='group-translate'?h.previewGroup(request):h.previewCoordinated(request);
  if(step.kind==='road')splitId=review.effects.find(e=>e.kind==='junction'&&e.action==='create')?.id??splitId;
  h.applyMove(review,review.effects.map(e=>e.id));const after=h.view(),applyWork=h.attemptWork().apply;assert.equal(applyWork.limit,4000000);assert(applyWork.spent<=applyWork.limit);const counts=inspectBridgeMatrixState(after.document.project,spec,f,step),bytes=h.save(),m=nwCreateStructureMeter();nwDecodeNativeDocument(bytes,m);assert(m.snapshot().spent<=6000000);
  h.undo();assert.deepEqual(logical(h.view().document.project),logical(before.document.project));h.redo();assert.deepEqual(h.view().document.project,after.document.project);const reopened=createHost();reopened.open(bytes);assert.deepEqual(waters2kCanonicalProject(reopened.view().document.project),waters2kCanonicalProject(after.document.project));row.actions.push({step:k,request,...counts,review:reviewWork.spent,apply:applyWork.spent,admission:m.snapshot().spent});
 }
 return row;
}
export const BRIDGE_MATRIX_CASES=Object.freeze(BRIDGE_MATRIX_SPECS.flatMap(spec=>BRIDGE_MATRIX_FAMILIES.filter(f=>(f!=='junction-cycle'||spec.legs>1)&&(!f.startsWith('path-')||spec.legs===1)).map(family=>({spec,family}))));
export async function runBridgeLifecycleMatrix(){const rows=[],failures=[];for(const c of BRIDGE_MATRIX_CASES)try{rows.push(await runBridgeMatrixCase(c.spec,c.family));}catch(e){failures.push({id:c.spec.id+'/'+c.family,message:e.message,diagnostic:e.diagnostic??null,context:e.matrix??null});}return {version:1,kind:'royal-bridge-lifecycle-matrix',cases:BRIDGE_MATRIX_CASES.length,passed:rows.length,failed:failures.length,actions:rows.reduce((n,r)=>n+r.actions.length,0),refusals:rows.reduce((n,r)=>n+r.refusals,0),rows,failures};}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const report=await runBridgeLifecycleMatrix();await writeFile(resolve('artifacts/native-preview/bridge-lifecycle-matrix.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({cases:report.cases,passed:report.passed,failed:report.failed,actions:report.actions,refusals:report.refusals,failures:report.failures}));process.exitCode=report.failed?1:0;}

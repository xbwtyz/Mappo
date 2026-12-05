// Research fixtures only. Real native entities and explicit road endpoints.
// No change to production generation, admission, meters or connectivity policy.
import assert from 'node:assert/strict';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument,nwDecodeNativeDocument} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwCreateGeometryIndexContext,nwOpenGeometryReview,nwResetGeometryIndexContext} from '../../src/native/world-geometry.js';
import {nwWithResearchRelationshipGrid} from '../../src/native/world-relationships.js';

// Fresh, full-world admission contender: no localBase, no seal, no prior
// validation receipt. All exact geometry, relationship and archive checks run.
// Each encode or decode receives its own ordinary 6M meter and fresh index.
export function withUnitedAdmissionGrid(m,run){
 const token=nwCreateGeometryIndexContext(),scope=nwOpenGeometryReview(m,token);
 try{return nwWithResearchRelationshipGrid(m,run);}
 finally{scope.close();nwResetGeometryIndexContext(token);}
}
export function encodeUnitedAdmission(document,m=nwCreateStructureMeter(),mode='scan'){
 assert(['scan','grid'].includes(mode));
 const run=()=>nwEncodeNativeDocument(document,m);
 return mode==='grid'?withUnitedAdmissionGrid(m,run):run();
}
export function decodeUnitedAdmission(bytes,m=nwCreateStructureMeter(),mode='scan'){
 assert(['scan','grid'].includes(mode));
 const run=()=>nwDecodeNativeDocument(bytes,m);
 return mode==='grid'?withUnitedAdmissionGrid(m,run):run();
}

// A separate graph witness: relationship validity alone does not require
// all independent road components to be connected to one another.
export function assertUnitedRoadNetwork(project){
 const w=project.world,byId=new Map(w.entities.map(e=>[e.id,e]));
 const junctions=w.entities.filter(e=>e.kind==='junction'),roads=w.entities.filter(e=>e.kind==='road'),buildings=w.entities.filter(e=>e.kind==='building'),paths=w.entities.filter(e=>e.kind==='accessPath');
 assert(junctions.length>0&&roads.length>0);assert.equal(byId.size,w.entities.length);
 const adjacent=new Map(junctions.map(e=>[e.id,[]]));
 for(const road of roads){
  const {startId,endId}=road.payload;assert(adjacent.has(startId)&&adjacent.has(endId));assert.notEqual(startId,endId);
  adjacent.get(startId).push(endId);adjacent.get(endId).push(startId);
 }
 const seen=new Set([junctions[0].id]),queue=[junctions[0].id];
 for(let i=0;i<queue.length;i++)for(const id of adjacent.get(queue[i]))if(!seen.has(id)){seen.add(id);queue.push(id);}
 assert.equal(seen.size,junctions.length,'Road network is not a single connected component');
 const bindings=new Map(),connections=new Map();
 for(const r of w.relations){
  if(r.kind==='access-binding'){assert(!bindings.has(r.sourceId));bindings.set(r.sourceId,r);}
  if(r.kind==='connection'){assert(!connections.has(r.sourceId));connections.set(r.sourceId,r);}
 }
 const servedPaths=new Set();
 for(const b of buildings){
  assert.equal(b.payload.functionalClass,'access-required');
  const binding=bindings.get(b.id);assert(binding);assert.equal(byId.get(binding.targetId)?.kind,'accessPath');
  const connection=connections.get(binding.targetId);assert(connection);
  const road=byId.get(connection.targetId);assert.equal(road?.kind,'road');assert(seen.has(road.payload.startId)&&seen.has(road.payload.endId));
  assert(!servedPaths.has(binding.targetId));servedPaths.add(binding.targetId);
 }
 assert.equal(servedPaths.size,paths.length);assert.equal(bindings.size,buildings.length);assert.equal(connections.size,paths.length);
 return {components:1,reachableJunctions:seen.size,servedBuildings:buildings.length,entities:w.entities.length,relations:w.relations.length,buildings:buildings.length,roads:roads.length,junctions:junctions.length,accessPaths:paths.length};
}

// Explicit research-only capacity audit may construct oversized raw fixtures.
// It cannot admit them; ordinary fixture callers retain the 128-tile bound.
export function buildUnitedCityDocument(tiles,{columns=Math.min(4,tiles),capacityAudit=false}={}){
 assert.equal(typeof capacityAudit,'boolean');
 assert(Number.isSafeInteger(tiles)&&tiles>=1&&tiles<=(capacityAudit?512:128));assert(Number.isSafeInteger(columns)&&columns>=1&&columns<=tiles);
 let n=0;const host=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
 const doc=structuredClone(host.generate({preset:'small',seed:42,name:'United Kingdom'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 const originalEntities=w.entities,originalRelations=w.relations,template=originalEntities.find(e=>e.kind==='road');
 const left=originalEntities.find(e=>e.kind==='junction'&&e.geometry.position.x===0&&e.geometry.position.y===0),right=originalEntities.find(e=>e.kind==='junction'&&e.geometry.position.x===96&&e.geometry.position.y===0);
 assert(left&&right);
 w.entities=[];w.relations=[];const anchors=[],bridges=[];
 const allocate=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
 for(let tile=0;tile<tiles;tile++){
  const dx=tile%columns*200,dy=Math.floor(tile/columns)*64,ids=new Map([...originalEntities,...originalRelations].map(e=>[e.id,allocate()]));
  const point=p=>({...p,x:p.x+dx,y:p.y+dy}),poly=p=>({outer:p.outer.map(point),holes:p.holes.map(h=>h.map(point))});
  for(const original of originalEntities){
   const e=structuredClone(original),g=e.geometry;e.id=ids.get(e.id);
   if(g.kind==='localArea'){g.transform.x+=dx;g.transform.y+=dy;}
   else if(g.kind==='area')g.polygons=g.polygons.map(poly);
   else if(g.kind==='point')g.position=point(g.position);
   else if(g.kind==='freePath')g.points=g.points.map(point);
   else if(g.kind==='path'){g.interior=g.interior.map(point);e.payload.startId=ids.get(e.payload.startId);e.payload.endId=ids.get(e.payload.endId);}
   else throw Error('Unexpected generated geometry '+g.kind);
   w.entities.push(e);
  }
  for(const original of originalRelations){const r=structuredClone(original);r.id=ids.get(r.id);r.sourceId=ids.get(r.sourceId);r.targetId=ids.get(r.targetId);w.relations.push(r);}
  anchors.push({left:ids.get(left.id),right:ids.get(right.id)});
 }
 function bridge(startId,endId){
  const road={...structuredClone(template),id:allocate(),geometry:{kind:'path',interior:[]},payload:{...template.payload,startId,endId}};
  w.entities.push(road);bridges.push(road.id);return road.id;
 }
 // Tile roads share actual junction IDs with connectors, not just locations.
 for(let tile=1;tile<tiles;tile++){
  if(tile%columns)bridge(anchors[tile-1].right,anchors[tile].left);
  else bridge(anchors[tile-columns].left,anchors[tile].left);
 }
 const counts=assertUnitedRoadNetwork(doc.project);assert.equal(counts.buildings,tiles*8);assert.equal(bridges.length,tiles-1);
 const road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id&&r.payload.targetPort.side==='left'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);
 assert(binding);
 const requests={move:{targetId:binding.sourceId,dx:1,dy:0,allowClearance:false},copy:{operation:'replicate',targetIds:[binding.sourceId],mode:'copy',dx:24-connection.payload.targetPort.distance,dy:0},split:{operation:'road-split',targetId:road.id,distance:24}};
 return {document:doc,counts,requests,bridges,columns};
}
export function unitedCityFixture(tiles,{columns=Math.min(4,tiles),admission='scan'}={}){
 const input=buildUnitedCityDocument(tiles,{columns});
 return {...input,bytes:encodeUnitedAdmission(input.document,nwCreateStructureMeter(),admission)};
}

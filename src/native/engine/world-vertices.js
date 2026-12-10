// RE-12A: detached, read-only addressing and entrance-face witnesses.
// All indices refer to one validated accepted project; not persistent IDs,
// selection authority, geometry validation, or permission to edit.
import { NwDiagnosticError,nwGetDiagnostic,nwIsEngineRefusal,nwCreateCandidateFailure } from './world-diagnostic.js';
import { nwChooseTransformAccessLifecycle,nwBuildAccessRecoveryCollection,nwVerifyAccessRecoveryCollection } from './world-access-recovery.js';
import { nwRecoveryEqual } from './world-access-inventory.js';
import { nwDeformImageBoundary,NW_LIMITS,nwParseAddress,nwCreateStructureMeter } from './world-structure.js';
import { nwOrientation,nwValidateAreaShape,nwEntranceFacePosition,nwInteriorSplitPoint } from './world-geometry.js';
import { nwChooseReshapedFrontage,nwBuildReviewedReshapedFrontage,nwVerifyReshapedFrontageDelta } from './world-frontage.js';
import { nwPosePoint,nwPoseBasis } from './world-pose.js';
import { NW_DEFAULT_RECONNECT_WIDTH } from './world-access-service.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwVertexFail(message,code='INVALID_INPUT',id,geometryRefs){
 throw new NwDiagnosticError(code,'Native vertices: '+message,id?{affectedRecordIds:[id],...(geometryRefs?{geometryRefs}:{})}:{},'vertices');
}
function nwVertexIndex(value,max){
 if(!Number.isSafeInteger(value)||Object.is(value,-0)||value<0||value>=max)nwVertexFail('invalid vertex address index');
 return value;
}
export function nwNormalizeVertexAddress(q,m=nwCreateStructureMeter()){
 m.spend(5);
 const keys=['targetId','polygonIndex','ringIndex','vertexIndex'];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||
    Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwVertexFail('invalid vertex address fields');
 nwParseAddress(q.targetId);
 return Object.freeze({targetId:q.targetId,polygonIndex:nwVertexIndex(q.polygonIndex,NW_LIMITS.polygons),ringIndex:nwVertexIndex(q.ringIndex,NW_LIMITS.rings),vertexIndex:nwVertexIndex(q.vertexIndex,NW_LIMITS.vertices)});
}
function nwVertexEntity(project,id,m){
 for(const e of project.world.entities){m.spend();if(e.id===id)return e;}
 nwVertexFail('unknown selected entity','INVALID_INPUT',id);
}
function nwVertexRing(entity,address){
 if(!['parcel','building','waterBody'].includes(entity.kind))nwVertexFail('polygon vertex selection requires a parcel or building','UNSUPPORTED_CAPABILITY',entity.id);
 const poly=entity.geometry.polygons[address.polygonIndex],ring=address.ringIndex===0?poly?.outer:poly?.holes[address.ringIndex-1];
 if(!ring||address.vertexIndex>=ring.length)nwVertexFail('polygon, ring or vertex does not exist','INVALID_INPUT',entity.id);
 return ring;
}
function nwVertexWitness(entity,address,m){
 m.spend();const ring=nwVertexRing(entity,address),i=address.vertexIndex,n=ring.length,v=ring[i];
 const point=Object.freeze({x:v.x,y:v.y}),local=entity.kind==='building';
 const worldPoint=Object.freeze(local?nwPosePoint(point,entity.geometry.transform):{...point});
 return Object.freeze({address,frame:local?'local':'world',point,worldPoint,previousIndex:(i+n-1)%n,nextIndex:(i+1)%n});
}
export function nwResolveVertexAddress(project,q,m=nwCreateStructureMeter()){
 const address=nwNormalizeVertexAddress(q,m);
 return nwVertexWitness(nwVertexEntity(project,address.targetId,m),address,m);
}
// Multi-vertex selection within one entity: one inventory lookup, strict
// duplicate rejection, deterministic numeric ordering. No topology edits.
export function nwResolveVertexSelection(project,requests,m=nwCreateStructureMeter()){
 m.spend();
 const max=NW_LIMITS.polygons*NW_LIMITS.rings*NW_LIMITS.vertices;
 if(!Array.isArray(requests)||Object.getPrototypeOf(requests)!==Array.prototype||requests.length<1||requests.length>max)nwVertexFail('invalid vertex selection');
 m.spend(requests.length);
 if(Reflect.ownKeys(requests).length!==requests.length+1)nwVertexFail('invalid vertex selection fields');
 const seen=new Set(),rows=[];let entity=null;
 for(let i=0;i<requests.length;i++){
  m.spend();const d=Object.getOwnPropertyDescriptor(requests,String(i));
  if(!d?.enumerable||!Object.hasOwn(d,'value'))nwVertexFail('sparse or accessor vertex selection');
  const a=nwNormalizeVertexAddress(d.value,m);
  if(!entity)entity=nwVertexEntity(project,a.targetId,m);
  if(entity.id!==a.targetId)nwVertexFail('one polygon entity per vertex selection','UNSUPPORTED_CAPABILITY');
  const key=a.polygonIndex+':'+a.ringIndex+':'+a.vertexIndex;
  if(seen.has(key))nwVertexFail('duplicate vertex selection');seen.add(key);
  rows.push(nwVertexWitness(entity,a,m));
 }
 // Bounded sort, charged for every comparison and result.
 rows.sort((a,b)=>{m.spend();const x=a.address,y=b.address;return x.polygonIndex-y.polygonIndex||x.ringIndex-y.ringIndex||x.vertexIndex-y.vertexIndex;});
 return Object.freeze(rows);
}
// Exact local face witness for the existing bound named entrance. A vertex
// hit shared by two edges or a hole boundary cannot be treated as an
// unambiguous exterior frontage. No inferred replacement or nearest edge.
export function nwVertexFrontageWitness(project,id,m=nwCreateStructureMeter()){
 nwParseAddress(id);const e=nwVertexEntity(project,id,m);
 if(e.kind!=='building'||e.payload.functionalClass!=='access-required'||e.payload.ports.length!==1)
  return Object.freeze({status:'unsupported'});
 const port=e.payload.ports[0],bindings=[];
 for(const r of project.world.relations){m.spend();if(r.kind==='access-binding'&&r.sourceId===id)bindings.push(r);}
 if(bindings.length>1)return Object.freeze({status:'unsupported'});
 const binding=bindings[0]??null;
 let path=null;
 if(binding){
  if(binding.payload.entrance.key!==port.key)return Object.freeze({status:'unsupported'});
  path=nwVertexEntity(project,binding.targetId,m);
  if(path.kind!=='accessPath')return Object.freeze({status:'unsupported'});
  let consumers=0,terminals=0;
  for(const r of project.world.relations){m.spend();if(r.kind==='access-binding'&&r.targetId===path.id)consumers++;if(r.kind==='connection'&&r.sourceId===path.id)terminals++;}
  if(consumers!==1||terminals!==1)return Object.freeze({status:'unsupported'});
 }
 const p=port.point,matches=[];
 for(const [polygonIndex,poly] of e.geometry.polygons.entries()){
  for(const [ringIndex,ring] of [poly.outer,...poly.holes].entries()){
   for(let edgeIndex=0;edgeIndex<ring.length;edgeIndex++){
    m.spend();const a=ring[edgeIndex],b=ring[(edgeIndex+1)%ring.length];
    const position=nwEntranceFacePosition(a,b,p,m);if(!position)continue;
    const fraction=position.fraction;
    matches.push({polygonIndex,ringIndex,edgeIndex,fraction});
   }
  }
 }
 if(matches.length!==1||matches[0].ringIndex!==0)return Object.freeze({status:'replacement-required'});
 const face=matches[0];
 return Object.freeze({status:'unique-exterior',targetId:id,portKey:port.key,bindingId:binding?.id??null,pathId:path?.id??null,...face});
}


// RE-12B: topology-preserving displacement of exterior vertices only.
// A detached direct candidate, not a host operation or a commit receipt.
function nwVertexMoveContext(base,q,m,allowFrontage=false){
 m.spend(4);
 const keys=['operation','vertices','dx','dy'];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||
    Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwVertexFail('invalid displacement intent');
 if(q.operation!=='vertex-move'||![q.dx,q.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=100)||(!q.dx&&!q.dy))nwVertexFail('nonzero world displacement up to 100 m per axis required');
 const selection=nwResolveVertexSelection(base,q.vertices,m),id=selection[0].address.targetId,entity=nwVertexEntity(base,id,m);
 if(entity.geometry.polygons.length!==1||entity.geometry.polygons[0].holes.length||selection.some(v=>v.address.polygonIndex!==0||v.address.ringIndex!==0))nwVertexFail('single exterior ring required in this family','UNSUPPORTED_CAPABILITY',id);
 const indices=new Set(selection.map(v=>v.address.vertexIndex));
 if(!allowFrontage&&entity.kind==='building'&&entity.payload.ports.length){
  const front=nwVertexFrontageWitness(base,id,m),n=entity.geometry.polygons[0].outer.length;
  if(front.status!=='unique-exterior'||indices.has(front.edgeIndex)||indices.has((front.edgeIndex+1)%n))
   nwVertexFail('entrance face changes require functional frontage recovery','UNSUPPORTED_CAPABILITY',id);
 }
 const authority=nwCreateAuthority(base.world,m);
 nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'});
 for(const relation of base.world.relations){m.spend();if(relation.sourceId===id||relation.targetId===id)nwRequireAuthority(authority,{id:relation.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 const intent=Object.freeze({operation:'vertex-move',vertices:Object.freeze(selection.map(v=>v.address)),dx:q.dx||0,dy:q.dy||0});
 const basis=entity.kind==='building'?nwPoseBasis(entity.geometry.transform.rotation):{cos:1,sin:0};
 // Inverse rigid rotation of a vector, no translation.
 const dx=basis.cos*intent.dx+basis.sin*intent.dy,dy=-basis.sin*intent.dx+basis.cos*intent.dy;
 return {entity,indices,intent,dx,dy};
}
function nwVertexMovedPoint(p,dx,dy,id,m){
 m.spend();const x=p.x+dx||0,y=p.y+dy||0;
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>NW_LIMITS.coordinate||Math.abs(y)>NW_LIMITS.coordinate)nwVertexFail('coordinate outside world envelope','GEOMETRIC_CONFLICT',id);
 if(x===p.x&&y===p.y)nwVertexFail('selected vertex has no representable displacement','GEOMETRIC_CONFLICT',id);
 return {x,y};
}
export function nwBuildVertexMove(base,request,m=nwCreateStructureMeter()){
 const c=nwVertexMoveContext(base,request,m),g=c.entity.geometry,id=c.entity.id;
 const outer=g.polygons[0].outer.map((p,i)=>{m.spend();return c.indices.has(i)?nwVertexMovedPoint(p,c.dx,c.dy,id,m):p;});
 const next=nwDeformImageBoundary(c.entity,{...g,polygons:[{outer,holes:[]}]},base.world.entities,m);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===id?next:e;})}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:c.intent,effects:[{id,kind:c.entity.kind,action:'reshape',actor:'manual'}],evidence};
}
// Compare every record and every ordered coordinate against the intent.
// Re-derive the expected delta, never trust the producer write inventory.
export function nwVerifyVertexMoveDelta(base,after,request,reported,m=nwCreateStructureMeter()){
 const c=nwVertexMoveContext(base,request,m),id=c.entity.id,a=base.world,b=after.world;
 const fail=()=>nwVertexFail('vertex displacement delta mismatch','INTERNAL_VERIFICATION_DEFECT',id);
 function eq(x,y){if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil(((s?.length||0)+(t?.length||0))/32));return s===t;}
 if(!eq({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}})||a.entities.length!==b.entities.length)fail();
 for(let i=0;i<a.entities.length;i++){
  m.spend();const old=a.entities[i],next=b.entities[i];
  if(old.id!==id){if(!eq(old,next))fail();continue;}
  if(!next)fail();const expectedGeometry={...old.geometry,polygons:[{outer:old.geometry.polygons[0].outer.map((v,j)=>c.indices.has(j)?{x:v.x+c.dx||0,y:v.y+c.dy||0}:v),holes:[]}]};
  if(!eq(nwDeformImageBoundary(old,expectedGeometry,base.world.entities,m),next))fail();
  const poly=next.geometry.polygons;if(poly.length!==1||poly[0].holes.length||poly[0].outer.length!==old.geometry.polygons[0].outer.length)fail();
  for(let j=0;j<poly[0].outer.length;j++){
   m.spend();const v=old.geometry.polygons[0].outer[j],expected=c.indices.has(j)?{x:v.x+c.dx||0,y:v.y+c.dy||0}:v;
   if(!eq(poly[0].outer[j],expected)||c.indices.has(j)&&eq(v,expected))fail();
  }
 }
 const effects=[{id,kind:c.entity.kind,action:'reshape',actor:'manual'}];
 if(!eq(effects,reported))fail();
 nwValidateRelationships(after,m);
 return effects;
}


// RE-12C: explicit outer-ring topology edits. An edge address is the
// address of its starting vertex in the exact accepted ring. The lineage
// is transient evidence, not persistent vertex IDs or edit authority.
function nwTopologyContext(base,q,m,allowFrontage=false){
 m.spend();
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwVertexFail('invalid topology request');
 const op=Object.getOwnPropertyDescriptor(q,'operation');
 if(!op?.enumerable||!Object.hasOwn(op,'value'))nwVertexFail('invalid topology operation');
 const operation=op.value,keys=operation==='vertex-insert'?['operation','edge','fraction']:operation==='vertex-delete'?['operation','vertices']:operation==='edge-move'?['operation','edge','dx','dy']:null;
 if(!keys||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwVertexFail('invalid topology intent fields');
 const selection=nwResolveVertexSelection(base,operation==='vertex-delete'?q.vertices:[q.edge],m),entity=nwVertexEntity(base,selection[0].address.targetId,m),id=entity.id;
 if(entity.geometry.polygons.length!==1||entity.geometry.polygons[0].holes.length||selection.some(v=>v.address.polygonIndex!==0||v.address.ringIndex!==0))nwVertexFail('one exterior ring required','UNSUPPORTED_CAPABILITY',id);
 const ring=entity.geometry.polygons[0].outer,n=ring.length,i=selection[0].address.vertexIndex,indices=new Set(selection.map(v=>v.address.vertexIndex));
 let intent,point,move;
 if(operation==='vertex-insert'){
  if(!Number.isFinite(q.fraction)||q.fraction<=0||q.fraction>=1)nwVertexFail('split fraction must be strictly within the edge');
  if(n>=NW_LIMITS.vertices)nwVertexFail('vertex limit reached','GEOMETRIC_CONFLICT',id);
  const a=ring[i],b=ring[(i+1)%n];
  point=nwInteriorSplitPoint(a,b,q.fraction,m);
  if(!point)nwVertexFail('split must retain two nondegenerate child edges','GEOMETRIC_CONFLICT',id,[{recordId:id,part:'edge',polygonIndex:0,ringIndex:0,index:i}]);
  intent=Object.freeze({operation,edge:selection[0].address,fraction:q.fraction});
 }else if(operation==='vertex-delete'){
  if(n-indices.size<3)nwVertexFail('a polygon must retain at least three vertices','GEOMETRIC_CONFLICT',id);
  intent=Object.freeze({operation,vertices:Object.freeze(selection.map(v=>v.address))});
 }else{
  const a=selection[0].address;
  move={operation:'vertex-move',vertices:[a,{...a,vertexIndex:(i+1)%n}],dx:q.dx,dy:q.dy};
  // Delegate to the existing exact two-vertex displacement family.
  const normalized=nwVertexMoveContext(base,move,m,allowFrontage).intent;
  intent=Object.freeze({operation,edge:a,dx:normalized.dx,dy:normalized.dy});
  move=normalized;
 }
 const authority=nwCreateAuthority(base.world,m);
 nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'});
 for(const relation of base.world.relations){m.spend();if(relation.sourceId===id||relation.targetId===id)nwRequireAuthority(authority,{id:relation.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 const front=entity.kind==='building'&&entity.payload.ports.length?nwVertexFrontageWitness(base,id,m):null;
 if(front&&front.status!=='unique-exterior')nwVertexFail('ambiguous or unsupported functional frontage','UNSUPPORTED_CAPABILITY',id);
 return {entity,ring,n,i,indices,point,move,intent,front};
}
// For each new edge, enumerate old edges it descends from, in ring order.
// Insertion uses the same old source for both children; deleting vertices
// merges consecutive old edges. Wraparound is explicit, not index identity.
function nwTopologyLineage(c,m){
 const rows=[];
 if(c.intent.operation==='vertex-insert'){
  for(let k=0;k<c.n;k++){m.spend();rows.push([k]);if(k===c.i)rows.push([k]);}
 }else if(c.intent.operation==='vertex-delete'){
  const kept=[];
  for(let k=0;k<c.n;k++){m.spend();if(!c.indices.has(k))kept.push(k);}
  for(let j=0;j<kept.length;j++){
   const old=[];let k=kept[j],end=kept[(j+1)%kept.length];
   do{m.spend();old.push(k);k=(k+1)%c.n;}while(k!==end);
   rows.push(old);
  }
 }else for(let k=0;k<c.n;k++){m.spend();rows.push([k]);}
 return Object.freeze(rows.map((oldEdgeIndices,edgeIndex)=>Object.freeze({edgeIndex,oldEdgeIndices:Object.freeze(oldEdgeIndices)})));
}
function nwTopologyCheckFront(c,project,lineage,m){
 if(!c.front)return;
 const next=nwVertexFrontageWitness(project,c.entity.id,m);
 if(next.status!=='unique-exterior'||next.portKey!==c.front.portKey||next.bindingId!==c.front.bindingId||next.pathId!==c.front.pathId||!lineage[next.edgeIndex]?.oldEdgeIndices.includes(c.front.edgeIndex))
  nwVertexFail('frontage requires explicit replacement and access repair','UNSUPPORTED_CAPABILITY',c.entity.id);
 // Full relationship validation below checks unchanged entrance, corridor
 // clearance and departure. If a continuing face is not usable, refuse.
}
export function nwBuildVertexTopology(base,request,m=nwCreateStructureMeter()){
 const c=nwTopologyContext(base,request,m),id=c.entity.id,lineage=nwTopologyLineage(c,m);
 if(c.move){
  const result=nwBuildVertexMove(base,c.move,m);
  nwTopologyCheckFront(c,result.project,lineage,m);
  return {...result,intent:c.intent,lineage};
 }
 const outer=[];
 for(let k=0;k<c.n;k++){
  m.spend();
  if(c.intent.operation==='vertex-delete'&&c.indices.has(k))continue;
  outer.push(c.ring[k]);
  if(c.intent.operation==='vertex-insert'&&k===c.i)outer.push(c.point);
 }
 const next=nwDeformImageBoundary(c.entity,{...c.entity.geometry,polygons:[{outer,holes:[]}]},base.world.entities,m);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===id?next:e;})}};
 nwTopologyCheckFront(c,project,lineage,m);
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:c.intent,lineage,effects:[{id,kind:c.entity.kind,action:'reshape',actor:'manual'}],evidence};
}
export function nwVerifyVertexTopologyDelta(base,after,request,reported,lineage,m=nwCreateStructureMeter()){
 const c=nwTopologyContext(base,request,m),id=c.entity.id;
 const fail=()=>nwVertexFail('vertex topology delta mismatch','INTERNAL_VERIFICATION_DEFECT',id);
 function eq(x,y){if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil(((s?.length||0)+(t?.length||0))/32));return s===t;}
 const expectedLineage=nwTopologyLineage(c,m);
 if(!eq(expectedLineage,lineage))fail();
 if(c.move){const effects=nwVerifyVertexMoveDelta(base,after,c.move,reported,m);nwTopologyCheckFront(c,after,expectedLineage,m);return effects;}
 // Independently reconstruct the required ordered ring by splicing the
 // original, not by reading the producer's output or effect inventory.
 m.spend(c.n);const expected=[...c.ring];
 if(c.intent.operation==='vertex-insert')expected.splice(c.i+1,0,c.point);
 else for(let k=c.n-1;k>=0;k--){m.spend();if(c.indices.has(k)){m.spend(expected.length);expected.splice(k,1);}}
 const a=base.world,b=after.world;
 if(!eq({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}})||a.entities.length!==b.entities.length)fail();
 for(let k=0;k<a.entities.length;k++){
  m.spend();const old=a.entities[k],next=b.entities[k];
  const wanted=old.id===id?nwDeformImageBoundary(old,{...old.geometry,polygons:[{outer:expected,holes:[]}]},base.world.entities,m):old;
  if(!eq(wanted,next))fail();
 }
 const effects=[{id,kind:c.entity.kind,action:'reshape',actor:'manual'}];
 if(!eq(effects,reported))fail();
 nwTopologyCheckFront(c,after,expectedLineage,m);nwValidateRelationships(after,m);return effects;
}


// RE-12D: detached shape + actual entrance + access repair. Use one
// original accepted world and one meter; the intermediate shape is never
// an accepted project. Only the complete verified candidate is returned.
function nwVertexFaceContains(a,b,p,width,m){
 m.spend();
 const f=nwEntranceFacePosition(a,b,p,m);
 return !!f&&f.along>=width/2&&f.len-f.along>=width/2;
}
// One atomic two-edge displacement. The shared vertex receives both
// normal components; the two neighbouring vertices receive only one.
// The original edge addresses and exact world displacement are replayed.
function nwCornerContext(base,q,m,allowFrontage=false){
 const keys=['operation','edges','dx','dy'];m.spend(4);
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');})||q.operation!=='corner-move'||!Array.isArray(q.edges)||q.edges.length!==2||![q.dx,q.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=100)||(!q.dx&&!q.dy))nwVertexFail('invalid corner displacement');
 const selection=nwResolveVertexSelection(base,q.edges,m),a=selection[0].address,b=selection[1].address,id=a.targetId,entity=nwVertexEntity(base,id,m);
 if(a.polygonIndex!==b.polygonIndex||a.ringIndex!==0||b.ringIndex!==0)nwVertexFail('one exterior corner required','UNSUPPORTED_CAPABILITY',id);
 const ring=nwVertexRing(entity,a),n=ring.length,edgeIndices=[a.vertexIndex,b.vertexIndex];
 if(!((a.vertexIndex+1)%n===b.vertexIndex||(b.vertexIndex+1)%n===a.vertexIndex))nwVertexFail('corner edges must be adjacent','INVALID_INPUT',id);
 const basis=entity.kind==='building'?nwPoseBasis(entity.geometry.transform.rotation):{cos:1,sin:0};
 const dx=basis.cos*q.dx+basis.sin*q.dy,dy=-basis.sin*q.dx+basis.cos*q.dy,axes=edgeIndices.map(i=>{
  const p=ring[i],r=ring[(i+1)%n],len=Math.hypot(r.x-p.x,r.y-p.y);m.spend();
  if(!len)nwVertexFail('degenerate corner edge','GEOMETRIC_CONFLICT',id);
  return {x:(r.y-p.y)/len,y:-(r.x-p.x)/len};
 });
 if(Math.abs(axes[0].x*axes[1].x+axes[0].y*axes[1].y)>1e-9)nwVertexFail('orthogonal corner edges required','UNSUPPORTED_CAPABILITY',id);
 const deltas=new Map();
 for(let j=0;j<2;j++){
  const axis=axes[j],d=dx*axis.x+dy*axis.y;
  for(const i of [edgeIndices[j],(edgeIndices[j]+1)%n]){
   m.spend();const prior=deltas.get(i)??{x:0,y:0};deltas.set(i,{x:prior.x+d*axis.x,y:prior.y+d*axis.y});
  }
 }
 const front=entity.kind==='building'&&entity.payload.ports.length?nwVertexFrontageWitness(base,id,m):null;
 if(front&&(front.status!=='unique-exterior'||!allowFrontage&&front.polygonIndex===a.polygonIndex&&[front.edgeIndex,(front.edgeIndex+1)%n].some(i=>deltas.has(i))))nwVertexFail('corner affects functional frontage; use frontage recovery','UNSUPPORTED_CAPABILITY',id);
 const authority=nwCreateAuthority(base.world,m);nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'});
 for(const r of base.world.relations){m.spend();if(r.sourceId===id||r.targetId===id)nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 const outer=ring.map((p,i)=>{m.spend();const d=deltas.get(i);return d&&(d.x||d.y)?nwVertexMovedPoint(p,d.x,d.y,id,m):p;});
 const geometry={...entity.geometry,polygons:entity.geometry.polygons.map((p,i)=>{m.spend();return i===a.polygonIndex?{...p,outer}:p;})};
 const intent=Object.freeze({operation:'corner-move',edges:Object.freeze(selection.map(v=>v.address)),dx:q.dx||0,dy:q.dy||0});
 return {id,entity,front,ring,n,outer,geometry,intent,polygonIndex:a.polygonIndex};
}
export function nwBuildCornerMove(base,q,m){
 const c=nwCornerContext(base,q,m),next=nwDeformImageBoundary(c.entity,c.geometry,base.world.entities,m);
 nwValidateAreaShape(next,m);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===c.id?next:e;})}};
 return {project,intent:c.intent,effects:[{id:c.id,kind:c.entity.kind,action:'reshape',actor:'manual'}],evidence:nwValidateRelationships(project,m)};
}
export function nwVerifyCornerMoveDelta(base,after,q,reported,m){
 const c=nwCornerContext(base,q,m),a=base.world,b=after.world,fail=()=>nwVertexFail('corner displacement delta mismatch','INTERNAL_VERIFICATION_DEFECT',c.id);
 if(!nwRecoveryEqual({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}},m)||a.entities.length!==b.entities.length)fail();
 for(let i=0;i<a.entities.length;i++){m.spend();const old=a.entities[i];if(!nwRecoveryEqual(old.id===c.id?nwDeformImageBoundary(old,c.geometry,base.world.entities,m):old,b.entities[i],m))fail();}
 const effects=[{id:c.id,kind:c.entity.kind,action:'reshape',actor:'manual'}];
 if(!nwRecoveryEqual(effects,reported,m))fail();
 nwValidateRelationships(after,m);return effects;
}
function nwVertexRecoveryStage(base,q,m){
 m.spend();
 const keys=['operation','edit',...(q&&Object.hasOwn(q,'replacementEdge')?['replacementEdge']:[]),...(q&&Object.hasOwn(q,'allowAccessLoss')?['allowAccessLoss']:[])];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');})||q.operation!=='vertex-frontage')
  nwVertexFail('invalid vertex frontage intent');
 if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwVertexFail('invalid access loss permission');
 const op=Object.getOwnPropertyDescriptor(q.edit||{},'operation');
 if(!op?.enumerable||!Object.hasOwn(op,'value'))nwVertexFail('invalid nested edit operation');
 let c,outer,lineage;
 if(op.value==='corner-move'){
  c=nwCornerContext(base,q.edit,m,true);
  if(c.polygonIndex!==0||c.entity.geometry.polygons.length!==1||c.entity.geometry.polygons[0].holes.length)nwVertexFail('corner frontage recovery requires a single exterior ring','UNSUPPORTED_CAPABILITY',c.id);
  outer=c.outer;lineage=nwTopologyLineage(c,m);
 }else if(op.value==='vertex-move'){
  const move=nwVertexMoveContext(base,q.edit,m,true),ring=move.entity.geometry.polygons[0].outer;
  c={...move,ring,n:ring.length,front:nwVertexFrontageWitness(base,move.entity.id,m)};
  outer=ring.map((p,i)=>{m.spend();return move.indices.has(i)?nwVertexMovedPoint(p,move.dx,move.dy,move.entity.id,m):p;});
  lineage=Object.freeze(ring.map((_,edgeIndex)=>{m.spend();return Object.freeze({edgeIndex,oldEdgeIndices:Object.freeze([edgeIndex])});}));
 }else{
  c=nwTopologyContext(base,q.edit,m,true);lineage=nwTopologyLineage(c,m);
  if(c.move){
   const move=nwVertexMoveContext(base,c.move,m,true);
   outer=c.ring.map((p,i)=>{m.spend();return move.indices.has(i)?nwVertexMovedPoint(p,move.dx,move.dy,c.entity.id,m):p;});
  }else{
   outer=[];
   for(let i=0;i<c.n;i++){
    m.spend();if(c.intent.operation==='vertex-delete'&&c.indices.has(i))continue;
    outer.push(c.ring[i]);if(c.intent.operation==='vertex-insert'&&i===c.i)outer.push(c.point);
   }
  }
 }
 const id=c.entity.id,front=c.front;
 if(c.entity.kind!=='building'||front?.status!=='unique-exterior')nwVertexFail('one functional exterior frontage required','UNSUPPORTED_CAPABILITY',id);
 const geometry={...c.entity.geometry,polygons:[{outer,holes:[]}]};
 nwValidateAreaShape({...c.entity,geometry},m);
 const port=c.entity.payload.ports[0].point,width=front.pathId===null?NW_DEFAULT_RECONNECT_WIDTH:nwVertexEntity(base,front.pathId,m).payload.width;
 const same=(a,b)=>a.x===b.x&&a.y===b.y,lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t||0,y:a.y+(b.y-a.y)*t||0});
 let edgeIndex,point;
 const explicit=Object.hasOwn(q,'replacementEdge');
 if(explicit){
  edgeIndex=nwVertexIndex(q.replacementEdge,NW_LIMITS.vertices);
  if(edgeIndex>=outer.length)nwVertexFail('replacement edge does not exist','INVALID_INPUT',id);
  point=lerp(outer[edgeIndex],outer[(edgeIndex+1)%outer.length],.5);
 }else{
  const descendants=lineage.filter(row=>{m.spend();return row.oldEdgeIndices.includes(front.edgeIndex);});
  const choices=[];
  for(const row of descendants){
   m.spend();const i=row.edgeIndex,a=outer[i],b=outer[(i+1)%outer.length];
   const oldA=c.ring[front.edgeIndex],oldB=c.ring[(front.edgeIndex+1)%c.n];
   // Same-topology movement retains the old relative position; split and
   // merge retain the old actual port only on its uniquely valid child.
   const displaced=['vertex-move','edge-move','corner-move'].includes(c.intent.operation);
   let p=displaced&&(!same(a,oldA)||!same(b,oldB))?lerp(a,b,front.fraction):{...port};
   // For a continuing moved face, preserve the fraction if it fits; if
   // shortening leaves insufficient end clearance, recenter on that face.
   // Do not silently replace a user-selected frontage with a different side.
   if(displaced&&!nwVertexFaceContains(a,b,p,width,m))p=lerp(a,b,.5);
   if(nwVertexFaceContains(a,b,p,width,m))choices.push({i,p});
  }
  if(choices.length!==1){
   if(['vertex-move','edge-move','corner-move'].includes(c.intent.operation))nwVertexFail('reshaped frontage cannot accommodate the full-width entrance','GEOMETRIC_CONFLICT',id,[{recordId:id,part:'edge',polygonIndex:front.polygonIndex,ringIndex:front.ringIndex,index:front.edgeIndex}]);
   nwVertexFail('frontage continuity is ambiguous or too narrow; explicitly select a replacement edge','UNSUPPORTED_CAPABILITY',id);
  }
  edgeIndex=choices[0].i;point=choices[0].p;
 }
 if(!nwVertexFaceContains(outer[edgeIndex],outer[(edgeIndex+1)%outer.length],point,width,m))
  nwVertexFail('selected frontage cannot contain an exactly represented full-width entrance','GEOMETRIC_CONFLICT',id);
 const intent=Object.freeze({operation:'vertex-frontage',edit:c.intent,...(explicit?{replacementEdge:edgeIndex}:{}),...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
 const face={operation:'frontage',targetId:id,polygonIndex:0,edgeIndex};
 return {face,stage:{geometry,point,intent},lineage};
}
export function nwChooseVertexFrontage(base,request,m=nwCreateStructureMeter()){
 const c=nwVertexRecoveryStage(base,request,m),result=nwChooseReshapedFrontage(base,c.face,c.stage,m);
 return {proposal:{...result.proposal,lineage:c.lineage},plan:result.plan};
}
export function nwBuildReviewedVertexFrontage(base,request,plan,m=nwCreateStructureMeter()){
 const c=nwVertexRecoveryStage(base,request,m);
 return {...nwBuildReviewedReshapedFrontage(base,c.face,c.stage,plan,m),lineage:c.lineage};
}
export function nwVerifyVertexFrontageDelta(base,after,request,plan,reported,lineage,m=nwCreateStructureMeter()){
 const c=nwVertexRecoveryStage(base,request,m),a=JSON.stringify(c.lineage),b=JSON.stringify(lineage);
 m.spend(1+Math.ceil((a.length+(b?.length||0))/32));
 if(a!==b)nwVertexFail('frontage lineage differs from accepted intent','INTERNAL_VERIFICATION_DEFECT');
 return nwVerifyReshapedFrontageDelta(base,after,c.face,c.stage,plan,reported,m);
}


// RE-12E: ring-scoped vertex operations on an existing complex footprint.
// No ring creation/retirement or changed functional entrance in this family.
// All polygons and holes retain their relative ordering and identity.
function nwComplexVertexContext(base,q,m){
 m.spend();
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q)))nwVertexFail('invalid complex edit');
 const op=Object.getOwnPropertyDescriptor(q,'operation');
 if(!op?.enumerable||!Object.hasOwn(op,'value'))nwVertexFail('invalid complex operation');
 const operation=op.value,keys=operation==='vertex-insert'?['operation','edge','fraction']:operation==='vertex-delete'?['operation','vertices']:operation==='vertex-move'?['operation','vertices','dx','dy']:operation==='edge-move'?['operation','edge','dx','dy']:null;
 if(keys&&Object.hasOwn(q,'allowAccessLoss'))keys.push('allowAccessLoss');
 if(!keys||Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwVertexFail('invalid complex edit fields');
 if(Object.hasOwn(q,'allowAccessLoss')&&typeof q.allowAccessLoss!=='boolean')nwVertexFail('invalid access loss permission');
 const selection=nwResolveVertexSelection(base,operation.startsWith('vertex-')&&operation!=='vertex-insert'?q.vertices:[q.edge],m);
 const entity=nwVertexEntity(base,selection[0].address.targetId,m),id=entity.id,edits=new Map();
 const authority=nwCreateAuthority(base.world,m);
 nwRequireAuthority(authority,{id,actor:'manual',action:'reshape'});
 for(const relation of base.world.relations){m.spend();if(relation.sourceId===id||relation.targetId===id)nwRequireAuthority(authority,{id:relation.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 const front=entity.kind==='building'&&entity.payload.ports.length?nwVertexFrontageWitness(base,id,m):null;
 if(front&&front.status!=='unique-exterior')nwVertexFail('unsupported functional frontage','UNSUPPORTED_CAPABILITY',id);
 const moving=operation==='vertex-move'||operation==='edge-move';
 let dx=0,dy=0;
 if(moving){
  if(![q.dx,q.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=100)||(!q.dx&&!q.dy))nwVertexFail('nonzero world displacement up to 100 m per axis required');
  const b=entity.kind==='building'?nwPoseBasis(entity.geometry.transform.rotation):{cos:1,sin:0};
  dx=b.cos*q.dx+b.sin*q.dy;dy=-b.sin*q.dx+b.cos*q.dy;
 }
 if(operation==='vertex-insert'&&(!Number.isFinite(q.fraction)||q.fraction<=0||q.fraction>=1))nwVertexFail('split fraction must be strictly within edge');
 for(const {address:a} of selection){
  m.spend();const key=a.polygonIndex+':'+a.ringIndex;
  if(!edits.has(key))edits.set(key,{ring:nwVertexRing(entity,a),indices:new Set(),polygonIndex:a.polygonIndex,ringIndex:a.ringIndex});
  const c=edits.get(key);c.indices.add(a.vertexIndex);
  if(operation==='edge-move')c.indices.add((a.vertexIndex+1)%c.ring.length);
 }
 for(const c of edits.values()){
  m.spend();const n=c.ring.length;
  if(operation==='vertex-delete'&&n-c.indices.size<3)nwVertexFail('each ring must retain three vertices','GEOMETRIC_CONFLICT',id,[{recordId:id,part:'ring',polygonIndex:c.polygonIndex,ringIndex:c.ringIndex}]);
  if(operation==='vertex-insert'){
   if(n>=NW_LIMITS.vertices)nwVertexFail('vertex limit reached','GEOMETRIC_CONFLICT',id,[{recordId:id,part:'ring',polygonIndex:c.polygonIndex,ringIndex:c.ringIndex}]);
   const i=selection[0].address.vertexIndex,a=c.ring[i],b=c.ring[(i+1)%n];
   c.point=nwInteriorSplitPoint(a,b,q.fraction,m);
   if(!c.point)nwVertexFail('split must retain two nondegenerate child edges','GEOMETRIC_CONFLICT',id,[{recordId:id,part:'edge',polygonIndex:c.polygonIndex,ringIndex:c.ringIndex,index:i}]);
  }
  if(moving&&front&&c.polygonIndex===front.polygonIndex&&c.ringIndex===0&&(c.indices.has(front.edgeIndex)||c.indices.has((front.edgeIndex+1)%n)))nwVertexFail('complex footprint entrance movement requires recovery','UNSUPPORTED_CAPABILITY',id);
 }
 const intent=Object.freeze({operation,...(operation==='vertex-delete'||operation==='vertex-move'?{vertices:Object.freeze(selection.map(v=>v.address))}:{edge:selection[0].address}),...(moving?{dx:q.dx||0,dy:q.dy||0}:operation==='vertex-insert'?{fraction:q.fraction}:{}),...(q.allowAccessLoss===true?{allowAccessLoss:true}:{})});
 return {entity,id,edits,intent,dx,dy,front};
}
function nwComplexLineage(c,m){
 const rows=[];
 for(const edit of c.edits.values()){
  m.spend();const n=edit.ring.length,i=edit.indices.values().next().value;
  const lineage=nwTopologyLineage({intent:c.intent,n,i,indices:edit.indices},m);
  rows.push(Object.freeze({polygonIndex:edit.polygonIndex,ringIndex:edit.ringIndex,edges:lineage}));
 }
 return Object.freeze(rows);
}
function nwComplexGeometry(c,m,verify=false){
 const op=c.intent.operation,moving=op==='vertex-move'||op==='edge-move';
 function editRing(r,p,h){
  m.spend();const e=c.edits.get(p+':'+h);if(!e)return r;
  // The verifier reconstructs the ordered ring by original index and
  // splices; the producer streams the new boundary from the same intent.
  if(verify){
   m.spend(r.length);const out=[...r];
   if(op==='vertex-insert')out.splice(c.intent.edge.vertexIndex+1,0,e.point);
   else for(let i=r.length-1;i>=0;i--){
    m.spend();if(!e.indices.has(i))continue;
    if(op==='vertex-delete'){m.spend(out.length);out.splice(i,1);}
    else{const v=r[i],point={x:v.x+c.dx||0,y:v.y+c.dy||0};if(point.x===v.x&&point.y===v.y)nwVertexFail('no representable displacement','GEOMETRIC_CONFLICT',c.id);out[i]=point;}
   }
   return out;
  }
  const out=[];
  for(let i=0;i<r.length;i++){
   m.spend();const selected=e.indices.has(i);
   if(selected&&op==='vertex-delete')continue;
   out.push(selected&&moving?nwVertexMovedPoint(r[i],c.dx,c.dy,c.id,m):r[i]);
   if(selected&&op==='vertex-insert')out.push(e.point);
  }
  return out;
 }
 const g=c.entity.geometry;
 return {...g,polygons:g.polygons.map((p,i)=>{m.spend();return {outer:editRing(p.outer,i,0),holes:p.holes.map((ring,j)=>editRing(ring,i,j+1))};})};
}
function nwComplexFront(c,after,lineage,m){
 if(!c.front)return;
 const next=nwVertexFrontageWitness(after,c.id,m),old=c.front,changed=lineage.find(r=>r.polygonIndex===old.polygonIndex&&r.ringIndex===0);
 const traced=changed?changed.edges[next.edgeIndex]?.oldEdgeIndices.includes(old.edgeIndex):next.edgeIndex===old.edgeIndex;
 if(next.status!=='unique-exterior'||next.polygonIndex!==old.polygonIndex||next.portKey!==old.portKey||next.pathId!==old.pathId||next.bindingId!==old.bindingId||!traced)
  nwVertexFail('complex footprint frontage requires explicit replacement and repair','UNSUPPORTED_CAPABILITY',c.id);
}
export function nwBuildComplexVertexEdit(base,q,m=nwCreateStructureMeter()){
 const c=nwComplexVertexContext(base,q,m),geometry=nwComplexGeometry(c,m),lineage=nwComplexLineage(c,m);
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===c.id?nwDeformImageBoundary(e,geometry,base.world.entities,m):e;})}};
 nwComplexFront(c,project,lineage,m);
 const evidence=nwValidateRelationships(project,m);
 return {project,intent:c.intent,lineage,effects:[{id:c.id,kind:c.entity.kind,action:'reshape',actor:'manual'}],evidence};
}
export function nwVerifyComplexVertexDelta(base,after,q,reported,lineage,m=nwCreateStructureMeter()){
 const c=nwComplexVertexContext(base,q,m),geometry=nwComplexGeometry(c,m,true),expectedLineage=nwComplexLineage(c,m),a=base.world,b=after.world;
 const fail=()=>nwVertexFail('complex vertex delta mismatch','INTERNAL_VERIFICATION_DEFECT',c.id);
 function eq(x,y){if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil(((s?.length||0)+(t?.length||0))/32));return s===t;}
 if(!eq(expectedLineage,lineage)||!eq({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}})||a.entities.length!==b.entities.length)fail();
 for(let i=0;i<a.entities.length;i++){m.spend();const old=a.entities[i];if(!eq(old.id===c.id?nwDeformImageBoundary(old,geometry,base.world.entities,m):old,b.entities[i]))fail();}
 const effects=[{id:c.id,kind:c.entity.kind,action:'reshape',actor:'manual'}];
 if(!eq(effects,reported))fail();
 nwComplexFront(c,after,expectedLineage,m);nwValidateRelationships(after,m);return effects;
}


// U-08D1: preserve the original functional face witness and independent
// lineage reconstruction, even when the shared collection detaches access.
// A staged polygon is never accepted without the ordinary root validation.
function nwComplexLifecycleArgs(original,q){
 const root=(base,m,verify=false)=>{
  const c=nwComplexVertexContext(original,q,m);
  if(c.intent.allowAccessLoss!==true)nwVertexFail('polygon lifecycle not authorized','CONSENT_REQUIRED',c.id);
  const geometry=nwComplexGeometry(c,m,verify),lineage=nwComplexLineage(c,m),record=nwDeformImageBoundary(c.entity,geometry,original.world.entities,m);
  nwValidateAreaShape(record,m);
  const replace=p=>({...p,world:{...p.world,entities:p.world.entities.map(e=>{m.spend();return e.id===c.id?record:e;})}});
  // Keep the original graph solely as a frontage witness, never as a
  // candidate after detachment. The named port and its edge ancestry
  // cannot be inferred from a missing or regenerated binding.
  const witness=replace(original);
  nwComplexFront(c,witness,lineage,m);
  if(c.front&&c.front.pathId!==null){
   const next=nwVertexFrontageWitness(witness,c.id,m),ring=geometry.polygons[next.polygonIndex].outer;
   const width=nwVertexEntity(original,c.front.pathId,m).payload.width;
   if(!nwVertexFaceContains(ring[next.edgeIndex],ring[(next.edgeIndex+1)%ring.length],record.payload.ports[0].point,width,m))
    nwVertexFail('continuing frontage cannot contain the original entrance width','GEOMETRIC_CONFLICT',c.id);
  }
  const current=nwVertexEntity(base,c.id,m);
  if(!nwRecoveryEqual(current,c.entity,m))nwVertexFail('detached polygon root differs','INTERNAL_VERIFICATION_DEFECT',c.id);
  const authority=nwCreateAuthority(base.world,m);
  nwRequireAuthority(authority,{id:c.id,actor:'manual',action:'reshape'});
  for(const r of base.world.relations){m.spend();if(r.sourceId===c.id||r.targetId===c.id)nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
  return {project:base===original?witness:replace(base),intent:c.intent,lineage,effects:[{id:c.id,kind:c.entity.kind,action:'reshape',actor:'manual'}]};
 };
 const stage=(p,m)=>root(p,m).project;
 const build=(p,m)=>{const result=root(p,m);return {...result,evidence:nwValidateRelationships(result.project,m)};};
 const verify=(p,a,e,m)=>{
  const expected=root(p,m,true);
  if(!nwRecoveryEqual(expected.project,a,m)||!nwRecoveryEqual(expected.effects,e,m))nwVertexFail('exact detached polygon delta differs','INTERNAL_VERIFICATION_DEFECT');
  nwValidateRelationships(a,m);return expected.effects;
 };
 return {stage,build,verify,root};
}
export function nwChooseComplexVertexLifecycle(base,q,m){
 const {stage,build,verify,root}=nwComplexLifecycleArgs(base,q);
 const selected=nwChooseTransformAccessLifecycle(base,stage,build,verify,(p,m)=>{
  // Shape, original face and authority admission occur outside the catch.
  const proposal=root(p,m);
  try{return {proposal:{...proposal,evidence:nwValidateRelationships(proposal.project,m)},plan:{lineage:proposal.lineage}};}
  catch(e){
   if(nwIsEngineRefusal(e,'geometry','relationships','access'))throw nwCreateCandidateFailure('Native polygon: no verified preservation candidate',[nwGetDiagnostic(e)]);
   throw e;
  }
 },(p,a,plan,e,m)=>nwVerifyComplexVertexDelta(p,a,q,e,plan.lineage,m),m);
 const lineage=selected.plan.lineage??root(base,m,true).lineage;
 return {proposal:{...selected.proposal,lineage},plan:{lineage,...(selected.plan.strategy==='access-lifecycle-collection'?{lifecycle:selected.plan}:{})}};
}
export function nwBuildReviewedComplexVertexLifecycle(base,q,plan,m){
 const {stage,build,root}=nwComplexLifecycleArgs(base,q);
 const expected=root(base,m,true);
 if(!nwRecoveryEqual(expected.lineage,plan.lineage,m))nwVertexFail('reviewed polygon lineage differs','INTERNAL_VERIFICATION_DEFECT');
 return {...nwBuildAccessRecoveryCollection(base,stage,build,plan.lifecycle,m,true),lineage:expected.lineage};
}
export function nwVerifyComplexVertexLifecycleDelta(base,after,q,plan,reported,m){
 const {stage,build,verify,root}=nwComplexLifecycleArgs(base,q);
 if(!nwRecoveryEqual(root(base,m,true).lineage,plan.lineage,m))nwVertexFail('reviewed polygon lineage differs','INTERNAL_VERIFICATION_DEFECT');
 return nwVerifyAccessRecoveryCollection(base,after,stage,build,verify,plan.lifecycle,reported,m,true);
}

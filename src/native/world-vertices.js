// RE-12A: detached, read-only addressing and entrance-face witnesses.
// All indices refer to one validated accepted project; not persistent IDs,
// selection authority, geometry validation, or permission to edit.
import { NwDiagnosticError } from './world-diagnostic.js';
import { NW_LIMITS,nwParseAddress,nwCreateStructureMeter } from './world-structure.js';
import { nwOrientation } from './world-geometry.js';
import { nwPosePoint,nwPoseBasis } from './world-pose.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwVertexFail(message,code='INVALID_INPUT',id){
 throw new NwDiagnosticError(code,'Native vertices: '+message,id?{affectedRecordIds:[id]}:{},'vertices');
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
 if(!['parcel','building'].includes(entity.kind))nwVertexFail('polygon vertex selection requires a parcel or building','UNSUPPORTED_CAPABILITY',entity.id);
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
 if(bindings.length!==1||bindings[0].payload.entrance.key!==port.key)return Object.freeze({status:'unsupported'});
 const path=nwVertexEntity(project,bindings[0].targetId,m);
 if(path.kind!=='accessPath')return Object.freeze({status:'unsupported'});
 let consumers=0,terminals=0;
 for(const r of project.world.relations){m.spend();if(r.kind==='access-binding'&&r.targetId===path.id)consumers++;if(r.kind==='connection'&&r.sourceId===path.id)terminals++;}
 if(consumers!==1||terminals!==1)return Object.freeze({status:'unsupported'});
 const p=port.point,matches=[];
 for(const [polygonIndex,poly] of e.geometry.polygons.entries()){
  for(const [ringIndex,ring] of [poly.outer,...poly.holes].entries()){
   for(let edgeIndex=0;edgeIndex<ring.length;edgeIndex++){
    m.spend();const a=ring[edgeIndex],b=ring[(edgeIndex+1)%ring.length];
    if(p.x<Math.min(a.x,b.x)||p.x>Math.max(a.x,b.x)||p.y<Math.min(a.y,b.y)||p.y>Math.max(a.y,b.y)||nwOrientation(a,b,p,m)!==0)continue;
    const axis=Math.abs(b.x-a.x)>=Math.abs(b.y-a.y)?'x':'y';
    const fraction=(p[axis]-a[axis])/(b[axis]-a[axis]);
    matches.push({polygonIndex,ringIndex,edgeIndex,fraction});
   }
  }
 }
 if(matches.length!==1||matches[0].ringIndex!==0)return Object.freeze({status:'replacement-required'});
 const face=matches[0];
 return Object.freeze({status:'unique-exterior',targetId:id,portKey:port.key,bindingId:bindings[0].id,pathId:path.id,...face});
}


// RE-12B: topology-preserving displacement of exterior vertices only.
// A detached direct candidate, not a host operation or a commit receipt.
function nwVertexMoveContext(base,q,m){
 m.spend(4);
 const keys=['operation','vertices','dx','dy'];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||
    Reflect.ownKeys(q).length!==keys.length||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwVertexFail('invalid displacement intent');
 if(q.operation!=='vertex-move'||![q.dx,q.dy].every(n=>Number.isFinite(n)&&Math.abs(n)<=100)||(!q.dx&&!q.dy))nwVertexFail('nonzero world displacement up to 100 m per axis required');
 const selection=nwResolveVertexSelection(base,q.vertices,m),id=selection[0].address.targetId,entity=nwVertexEntity(base,id,m);
 if(entity.geometry.polygons.length!==1||entity.geometry.polygons[0].holes.length||selection.some(v=>v.address.polygonIndex!==0||v.address.ringIndex!==0))nwVertexFail('single exterior ring required in this family','UNSUPPORTED_CAPABILITY',id);
 const indices=new Set(selection.map(v=>v.address.vertexIndex));
 if(entity.kind==='building'&&entity.payload.ports.length){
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
 const next={...c.entity,geometry:{...g,polygons:[{outer,holes:[]}]}};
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
  if(!next||!eq({...old,geometry:{...old.geometry,polygons:[]}},{...next,geometry:{...next.geometry,polygons:[]}}))fail();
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
function nwTopologyContext(base,q,m){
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
  point={x:a.x+(b.x-a.x)*q.fraction||0,y:a.y+(b.y-a.y)*q.fraction||0};
  // No approximate collinearity, implicit snapping or degenerate split.
  if(nwOrientation(a,b,point,m)!==0||point.x===a.x&&point.y===a.y||point.x===b.x&&point.y===b.y)nwVertexFail('split point is not exactly representable inside edge','GEOMETRIC_CONFLICT',id);
  intent=Object.freeze({operation,edge:selection[0].address,fraction:q.fraction});
 }else if(operation==='vertex-delete'){
  if(n-indices.size<3)nwVertexFail('a polygon must retain at least three vertices','GEOMETRIC_CONFLICT',id);
  intent=Object.freeze({operation,vertices:Object.freeze(selection.map(v=>v.address))});
 }else{
  const a=selection[0].address;
  move={operation:'vertex-move',vertices:[a,{...a,vertexIndex:(i+1)%n}],dx:q.dx,dy:q.dy};
  // Delegate to the existing exact two-vertex displacement family.
  const normalized=nwVertexMoveContext(base,move,m).intent;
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
 const next={...c.entity,geometry:{...c.entity.geometry,polygons:[{outer,holes:[]}]}};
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
  const wanted=old.id===id?{...old,geometry:{...old.geometry,polygons:[{outer:expected,holes:[]}]}}:old;
  if(!eq(wanted,next))fail();
 }
 const effects=[{id,kind:c.entity.kind,action:'reshape',actor:'manual'}];
 if(!eq(effects,reported))fail();
 nwTopologyCheckFront(c,after,expectedLineage,m);nwValidateRelationships(after,m);return effects;
}

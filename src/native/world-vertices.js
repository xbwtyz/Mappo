// RE-12A: detached, read-only addressing and entrance-face witnesses.
// All indices refer to one validated accepted project; not persistent IDs,
// selection authority, geometry validation, or permission to edit.
import { NwDiagnosticError } from './world-diagnostic.js';
import { NW_LIMITS,nwParseAddress,nwCreateStructureMeter } from './world-structure.js';
import { nwOrientation } from './world-geometry.js';
import { nwPosePoint } from './world-pose.js';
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

// RE-12G1: a single dispatcher for detached vertex families.
// No caller-supplied stage or route plan is accepted at review time.
import { NwDiagnosticError } from './world-diagnostic.js';
import { NW_LIMITS } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwBuildCornerMove,nwVerifyCornerMoveDelta,nwBuildComplexVertexEdit,nwVerifyComplexVertexDelta,nwChooseComplexVertexLifecycle,nwBuildReviewedComplexVertexLifecycle,nwVerifyComplexVertexLifecycleDelta,nwChooseVertexFrontage,nwBuildReviewedVertexFrontage,nwVerifyVertexFrontageDelta } from './world-vertices.js';
import { nwBuildPathPointEdit,nwVerifyPathPointDelta } from './world-path-vertices.js';
const pathOps=['path-point-insert','path-point-delete','path-point-move'];
const polygonOps=['vertex-insert','vertex-delete','vertex-move','edge-move','corner-move'];
export const NW_VERTEX_OPERATIONS=Object.freeze([...polygonOps,...pathOps,'vertex-frontage','building-ring-add']);
function field(q,k){const d=q&&Object.getOwnPropertyDescriptor(q,k);return d&&Object.hasOwn(d,'value')&&d.enumerable?d.value:undefined;}
export function nwVertexOperation(q){return field(q,'operation');}
export function nwVertexTarget(q){
 const op=nwVertexOperation(q);
 if(op==='vertex-frontage'){const edit=field(q,'edit');return polygonOps.includes(nwVertexOperation(edit))?nwVertexTarget(edit):undefined;}
 if(pathOps.includes(op)||op==='building-ring-add')return field(q,'targetId');
 if(polygonOps.includes(op)){
  const a=op==='corner-move'?field(field(q,'edges'),'0'):op==='vertex-move'||op==='vertex-delete'?field(field(q,'vertices'),'0'):field(q,'edge');
  return field(a,'targetId');
 }
 return undefined;
}
function family(q){
 const op=nwVertexOperation(q);
 if(pathOps.includes(op))return 'path';
 if(op==='building-ring-add')return 'building-ring';
 if(op==='corner-move')return 'corner';
 if(polygonOps.includes(op))return 'polygon';
 if(op==='vertex-frontage')return 'frontage';
 throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Native vertex edit: unsupported operation',{},'vertices');
}
// Append exactly one ring in building-local coordinates. No original
// geometry, port, allocation, pose, relationship or access path may change.
function nwBuildingRingContext(base,q,m){
 const fail=s=>{throw new NwDiagnosticError('INVALID_INPUT','Native building ring: '+s,{},'vertices');};
 const exact=(v,keys)=>v&&[Object.prototype,null].includes(Object.getPrototypeOf(v))&&Reflect.ownKeys(v).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(v,k);return d?.enumerable&&Object.hasOwn(d,'value');});
 if(!exact(q,['operation','targetId','polygonIndex','points'])||q.operation!=='building-ring-add'||typeof q.targetId!=='string'||q.targetId.length>51)fail('invalid request');
 const points=q.points;if(!Array.isArray(points)||Object.getPrototypeOf(points)!==Array.prototype||points.length<3||points.length>NW_LIMITS.vertices||Reflect.ownKeys(points).length!==points.length+1)fail('invalid ring');
 const ring=[];for(let i=0;i<points.length;i++){m.spend();const p=field(points,String(i));if(!exact(p,['x','y'])||![p.x,p.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=NW_LIMITS.coordinate))fail('invalid ring point');ring.push(Object.freeze({x:p.x||0,y:p.y||0}));}
 let entity=null;for(const e of base.world.entities){m.spend();if(e.id===q.targetId)entity=e;}
 if(entity?.kind!=='building')fail('select one building');
 const polygons=entity.geometry.polygons,index=q.polygonIndex;
 if(index===null?polygons.length>=NW_LIMITS.polygons:!Number.isInteger(index)||index<0||index>=polygons.length||polygons[index].holes.length>=NW_LIMITS.rings-1)fail('invalid polygon index or ring capacity');
 const authority=nwCreateAuthority(base.world,m);nwRequireAuthority(authority,{id:entity.id,actor:'manual',action:'reshape'});
 for(const r of base.world.relations){m.spend();if(r.sourceId===entity.id||r.targetId===entity.id)nwRequireAuthority(authority,{id:r.id,actor:'automated',action:'rebind'},{defaultAllowed:true,guard:true});}
 return {entity,index,ring:Object.freeze(ring),intent:Object.freeze({operation:'building-ring-add',targetId:entity.id,polygonIndex:index,points:Object.freeze(ring)})};
}
function nwBuildBuildingRing(base,q,m){
 const c=nwBuildingRingContext(base,q,m),{entity,index,ring}=c;
 const polygons=entity.geometry.polygons.map((p,i)=>{m.spend();return i===index?{...p,holes:[...p.holes,ring]}:p;});
 if(index===null)polygons.push({outer:ring,holes:[]});
 const project={...base,world:{...base.world,entities:base.world.entities.map(e=>{m.spend();return e.id===entity.id?{...e,geometry:{...e.geometry,polygons}}:e;})}};
 return {project,intent:c.intent,effects:[{id:entity.id,kind:'building',action:'reshape',actor:'manual'}],evidence:nwValidateRelationships(project,m)};
}
function nwVerifyBuildingRing(base,after,q,reported,m){
 const {entity,index,ring}=nwBuildingRingContext(base,q,m),a=base.world,b=after.world;
 const fail=()=>{throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native building ring: delta mismatch',{},'vertices');};
 const eq=(x,y)=>{if(x===y)return true;const s=JSON.stringify(x),t=JSON.stringify(y);m.spend(1+Math.ceil((s.length+t.length)/32));return s===t;};
 if(!eq({...base,world:{...a,entities:[]}},{...after,world:{...b,entities:[]}})||a.entities.length!==b.entities.length)fail();
 const expected=[...entity.geometry.polygons];
 if(index===null)expected.splice(expected.length,0,{outer:ring,holes:[]});else expected[index]={...expected[index],holes:[...expected[index].holes,ring]};
 for(let i=0;i<a.entities.length;i++){m.spend();const e=a.entities[i];if(!eq(e.id===entity.id?{...e,geometry:{...e.geometry,polygons:expected}}:e,b.entities[i]))fail();}
 const effects=[{id:entity.id,kind:'building',action:'reshape',actor:'manual'}];if(!eq(effects,reported))fail();
 nwValidateRelationships(after,m);return effects;
}
export function nwChooseVertexEdit(base,q,m){
 const kind=family(q);
 if(kind==='frontage'){
  const {proposal,plan}=nwChooseVertexFrontage(base,q,m);
  return {proposal,plan:Object.freeze({family:kind,station:plan,lineage:proposal.lineage})};
 }
 if(kind==='polygon'&&field(q,'allowAccessLoss')===true){
  const {proposal,plan}=nwChooseComplexVertexLifecycle(base,q,m);
  return {proposal,plan:Object.freeze({family:kind,...plan})};
 }
 const proposal=kind==='building-ring'?nwBuildBuildingRing(base,q,m):kind==='corner'?nwBuildCornerMove(base,q,m):kind==='path'?nwBuildPathPointEdit(base,q,m):nwBuildComplexVertexEdit(base,q,m);
 return {proposal,plan:Object.freeze({family:kind,...(kind==='polygon'?{lineage:proposal.lineage}:{})})};
}
function requireFamily(q,plan){
 const kind=family(q);
 if(!plan||plan.family!==kind)throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native vertex edit: reviewed family differs');
 return kind;
}
export function nwBuildReviewedVertexEdit(base,q,plan,m){
 const kind=requireFamily(q,plan);
 if(kind==='polygon'&&plan.lifecycle)return nwBuildReviewedComplexVertexLifecycle(base,q,plan,m);
 return kind==='building-ring'?nwBuildBuildingRing(base,q,m):kind==='corner'?nwBuildCornerMove(base,q,m):kind==='frontage'?nwBuildReviewedVertexFrontage(base,q,plan.station,m):kind==='path'?nwBuildPathPointEdit(base,q,m):nwBuildComplexVertexEdit(base,q,m);
}
export function nwVerifyVertexEditDelta(base,after,q,plan,reported,m){
 const kind=requireFamily(q,plan);
 if(kind==='polygon'&&plan.lifecycle)return nwVerifyComplexVertexLifecycleDelta(base,after,q,plan,reported,m);
 return kind==='building-ring'?nwVerifyBuildingRing(base,after,q,reported,m):kind==='corner'?nwVerifyCornerMoveDelta(base,after,q,reported,m):kind==='frontage'?nwVerifyVertexFrontageDelta(base,after,q,plan.station,reported,plan.lineage,m):kind==='path'?nwVerifyPathPointDelta(base,after,q,reported,m):nwVerifyComplexVertexDelta(base,after,q,reported,plan.lineage,m);
}

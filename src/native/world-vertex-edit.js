// RE-12G1: a single dispatcher for detached vertex families.
// No caller-supplied stage or route plan is accepted at review time.
import { NwDiagnosticError } from './world-diagnostic.js';
import { nwBuildCornerMove,nwVerifyCornerMoveDelta,nwBuildComplexVertexEdit,nwVerifyComplexVertexDelta,nwChooseComplexVertexLifecycle,nwBuildReviewedComplexVertexLifecycle,nwVerifyComplexVertexLifecycleDelta,nwChooseVertexFrontage,nwBuildReviewedVertexFrontage,nwVerifyVertexFrontageDelta } from './world-vertices.js';
import { nwBuildPathPointEdit,nwVerifyPathPointDelta } from './world-path-vertices.js';
const pathOps=['path-point-insert','path-point-delete','path-point-move'];
const polygonOps=['vertex-insert','vertex-delete','vertex-move','edge-move','corner-move'];
export const NW_VERTEX_OPERATIONS=Object.freeze([...polygonOps,...pathOps,'vertex-frontage']);
function field(q,k){const d=q&&Object.getOwnPropertyDescriptor(q,k);return d&&Object.hasOwn(d,'value')&&d.enumerable?d.value:undefined;}
export function nwVertexOperation(q){return field(q,'operation');}
export function nwVertexTarget(q){
 const op=nwVertexOperation(q);
 if(op==='vertex-frontage'){const edit=field(q,'edit');return polygonOps.includes(nwVertexOperation(edit))?nwVertexTarget(edit):undefined;}
 if(pathOps.includes(op))return field(q,'targetId');
 if(polygonOps.includes(op)){
  const a=op==='corner-move'?field(field(q,'edges'),'0'):op==='vertex-move'||op==='vertex-delete'?field(field(q,'vertices'),'0'):field(q,'edge');
  return field(a,'targetId');
 }
 return undefined;
}
function family(q){
 const op=nwVertexOperation(q);
 if(pathOps.includes(op))return 'path';
 if(op==='corner-move')return 'corner';
 if(polygonOps.includes(op))return 'polygon';
 if(op==='vertex-frontage')return 'frontage';
 throw new NwDiagnosticError('UNSUPPORTED_CAPABILITY','Native vertex edit: unsupported operation',{},'vertices');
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
 const proposal=kind==='corner'?nwBuildCornerMove(base,q,m):kind==='path'?nwBuildPathPointEdit(base,q,m):nwBuildComplexVertexEdit(base,q,m);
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
 return kind==='corner'?nwBuildCornerMove(base,q,m):kind==='frontage'?nwBuildReviewedVertexFrontage(base,q,plan.station,m):kind==='path'?nwBuildPathPointEdit(base,q,m):nwBuildComplexVertexEdit(base,q,m);
}
export function nwVerifyVertexEditDelta(base,after,q,plan,reported,m){
 const kind=requireFamily(q,plan);
 if(kind==='polygon'&&plan.lifecycle)return nwVerifyComplexVertexLifecycleDelta(base,after,q,plan,reported,m);
 return kind==='corner'?nwVerifyCornerMoveDelta(base,after,q,reported,m):kind==='frontage'?nwVerifyVertexFrontageDelta(base,after,q,plan.station,reported,plan.lineage,m):kind==='path'?nwVerifyPathPointDelta(base,after,q,reported,m):nwVerifyComplexVertexDelta(base,after,q,reported,plan.lineage,m);
}

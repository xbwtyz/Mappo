// Compact diagnostic evidence, never an identity assignment or permission.
export function summarizeP7LandRefusal(result,b){
 const e=result?.evidence;
 if(!e)return null;
 b.spend();
 const rows=e.unmatchedGeometry?.rows??[],pairs=[];
 for(const r of rows){b.spend(1+r.sharedVertices.length+r.sharedRoads.length);if(r.sameVertexSet||r.sameRoadSet)pairs.push({oldId:r.oldId,candidateKey:r.candidateKey,oldArea:r.oldArea,newArea:r.newArea,overlap:r.overlap,sameVertexSet:r.sameVertexSet,sameRoadSet:r.sameRoadSet,meanDisplacement:r.meanDisplacement});}
 const issues=(e.issues??[]).map(r=>{b.spend();return {code:r.code,message:r.message};});
 const capacity=e.capacity?.status==='capacity-observed'?{blockId:e.capacity.blockId,faceArea:e.capacity.faceArea,areaUpperBound:e.capacity.areaUpperBound,buildingArea:e.capacity.buildingArea,propertyArea:e.capacity.propertyArea,rigidInBlockAreaImpossible:e.capacity.rigidInBlockAreaImpossible}:null;
 return {issues,added:e.added?.length??null,removed:e.removed?.length??null,split:e.split?.length??null,merged:e.merged?.length??null,ambiguous:e.ambiguous?.length??null,matchedBoundaryPairs:pairs,topology:e.topologyIdentity?.status??null,topologyReason:e.topologyIdentity?.reason??null,capacity};
}

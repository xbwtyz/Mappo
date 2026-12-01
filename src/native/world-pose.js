// Shared building pose projection. Exact represented quarter turns retain
// exact axis alignment for footprints and their named entrance ports.
export function nwPoseBasis(rotation){
 if(rotation===0)return {cos:1,sin:0};
 if(rotation===Math.PI/2)return {cos:0,sin:1};
 if(rotation===-Math.PI/2)return {cos:0,sin:-1};
 if(rotation===Math.PI||rotation===-Math.PI)return {cos:-1,sin:0};
 return {cos:Math.cos(rotation),sin:Math.sin(rotation)};
}
export function nwPosePoint(point,transform){
 const {cos,sin}=nwPoseBasis(transform.rotation);
 return {x:transform.x+(cos*point.x-sin*point.y)||0,y:transform.y+(sin*point.x+cos*point.y)||0};
}

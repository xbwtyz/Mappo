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

// Creation orientation is an optional degree value, not a new persistent
// schema field. Bounds describe the unrotated rectangle about its center.
export function nwPlacementAngle(degrees){
 if(!Number.isFinite(degrees)||Math.abs(degrees)>360)return null;
 let angle=degrees%360;
 if(angle>=180)angle-=360;if(angle< -180)angle+=360;
 return angle||0;
}
export function nwBuildingPlacementPose(b,angleDegrees=0){
 const angle=nwPlacementAngle(angleDegrees);if(angle===null)return null;
 if(angle===0)return {x:b.minX,y:b.minY,z:0,rotation:0};
 const rotation=angle*(Math.PI/180),{cos,sin}=nwPoseBasis(rotation),w=b.maxX-b.minX,h=b.maxY-b.minY,cx=b.minX+w/2,cy=b.minY+h/2;
 return {x:cx-(cos*w/2-sin*h/2)||0,y:cy-(sin*w/2+cos*h/2)||0,z:0,rotation};
}

// This is a representation refusal on an already extracted valid face census,
// never a graph/land acceptance certificate or a geometry approximation.
export function schema11VirtualFaceBlocker(extraction,virtual,budget){
 if(extraction.valid!==true||!virtual.size)return null;
 for(const face of extraction.faces){
  budget.spend();
  for(const roadId of face.roadIds){
   budget.spend();
   if(virtual.has(roadId))return Object.freeze({faceKey:face.key,roadId});
  }
 }
 return null;
}

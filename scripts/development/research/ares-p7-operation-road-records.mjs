export function buildP7OperationRoadCandidate(project,operation,witness,b){
 const positions=new Map();
 const selected=new Set(operation.editedRefs.map(r=>r.id)),nodes=new Map(project.city.nodes.map(n=>[n.id,n]));
 b.spend(Math.max(1,selected.size+nodes.size));
 const offset=operation.geometry.offset;
 for(const r of project.city.roads){b.spend();if(selected.has(r.id))for(const id of [r.a,r.b]){
  b.spend();const n=nodes.get(id);positions.set(id,{x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y});
 }}
 for(const n of witness?.neighbors??[]){b.spend();positions.set(n.id,n.point);}
 return {nodes:project.city.nodes.map(n=>{b.spend();return positions.has(n.id)?{...n,...positions.get(n.id)}:{...n};}),roads:project.city.roads};
}

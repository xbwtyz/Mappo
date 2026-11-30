export function projectPhysicalGraph(nodes,roads,b){
 b.spend(Math.max(1,roads.length+nodes.length));
 const incident=new Set(roads.flatMap(r=>[r.a,r.b]));
 return {nodes:nodes.filter(n=>incident.has(n.id)),roads};
}

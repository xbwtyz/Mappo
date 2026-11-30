export function buildP5OperationRoadRecords(city,w,b){
 const moved=new Map(),parts=new Map();
 for(const n of w.requested){b.spend();moved.set(n.ref.id,n.point);}
 for(const n of w.neighbors){b.spend();moved.set(n.id,n.point);}
 for(const row of w.lineage){b.spend();parts.set(row.parent,row.children);}
 const nodes=city.nodes.map(n=>{b.spend();const p=moved.get(n.id);return p?{...n,x:p.x,y:p.y}:{...n};});
 for(const c of w.contacts){b.spend();nodes.push({...c.node});}
 const roads=city.roads.flatMap(r=>{
  const children=parts.get(r.id);b.spend(Math.max(1,children?.length??1));
  return children??[{...r}];
 });
 return {nodes,roads};
}

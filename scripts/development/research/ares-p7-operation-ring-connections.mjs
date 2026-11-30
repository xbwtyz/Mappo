const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function chooseRingConnections(nodes,mandatory,optional,b){
 b.spend(Math.max(1,nodes.length+mandatory.length+optional.length));
 const parent=new Map(nodes.map(n=>[n.id,n.id])),rank=new Map(nodes.map(n=>[n.id,0]));
 function find(id){if(!parent.has(id))throw Error('Missing endpoint');while(parent.get(id)!==id){b.spend();parent.set(id,parent.get(parent.get(id)));id=parent.get(id);}return id;}
 function join(a,z){a=find(a);z=find(z);if(a===z)return false;if(rank.get(a)<rank.get(z))[a,z]=[z,a];parent.set(z,a);if(rank.get(a)===rank.get(z))rank.set(a,rank.get(a)+1);return true;}
 const required=new Set(mandatory.flatMap(r=>[r.a,r.b])),edges=new Map(),incidence=new Map(nodes.map(n=>[n.id,new Set()]));
 for(const r of mandatory){b.spend();join(r.a,r.b);}
 b.spend(Math.max(1,optional.length*Math.ceil(Math.log2(optional.length+1))*4));
 for(const r of [...optional].sort((a,z)=>cmp(a.id,z.id))){b.spend();if(join(r.a,r.b)){edges.set(r.id,r);incidence.get(r.a).add(r.id);incidence.get(r.b).add(r.id);}}
 const queue=nodes.filter(n=>!required.has(n.id)&&incidence.get(n.id).size===1).map(n=>n.id);
 for(let i=0;i<queue.length;i++){b.spend();const id=queue[i],inc=incidence.get(id);if(required.has(id)||inc.size!==1)continue;const rid=[...inc][0],r=edges.get(rid),z=r.a===id?r.b:r.a;edges.delete(rid);inc.delete(rid);incidence.get(z).delete(rid);if(!required.has(z)&&incidence.get(z).size===1)queue.push(z);}
 return [...edges.keys()].sort(cmp);
}

// Independent source-bound second screen. No preliminary constructor import,
// no caller-supplied road records, no candidate, no removal or Apply authority.
import {createHash} from 'node:crypto';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {inspectFreshRtreNeighborhood} from './ares-rtre-fresh-neighborhood.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const sha=p=>createHash('sha256').update(aresReplayJson(p)).digest('hex');
const roadFields=new Set('id a b kind boundary plaza bank bridgeId waterBoundary foothill passId terrainBoundary'.split(' '));
const protection=['boundary','plaza','bank','waterBoundary','foothill','terrainBoundary','bridgeId','passId'];
const land=['properties','plots','buildings','openSpaces'];
const compare=(a,b)=>a<b?-1:a>b?1:0;
export async function auditNetworkReconstruction(id,{roadDemolition=false,majorRoadDemolition=false}={},shared=null){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',roads:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),before=sha(project),city=project.city;
 if(before!==lock.source)throw Error('Independent roadkill source mismatch.');
 const b=shared??createLareBudget(LARE_PRESERVATION_LIMITS,{ceiling:LARE_PRESERVATION_LIMITS});
 const cap=b.snapshot();if(cap.work+cap.remainingWork>8000000||cap.expansions+cap.remainingExpansions>32768)throw Error('Independent roadkill observation exceeds allowance.');
 const finish=(status,roads=[],extra={})=>{
  if(sha(project)!==before)throw Error('Independent roadkill source mutated.');
  return riFreeze({id,source:before,status,authority:'none',roads,delta:null,...extra,stats:b.snapshot()});
 };
 try{
  const report=await inspectFreshRtreNeighborhood(id,{mode:'adaptive',maxObjects:10000,maxHops:6},b);
  if(report.snapshotFingerprint!==before||aresReplayJson(report.context,b)!==aresReplayJson(context,b))throw Error('Independent preflight binding mismatch.');
  if(!['research-eligible','no-eligible-neighbors'].includes(report.status))return finish('preflight-held',[],{codes:report.geometryDiagnostics.map(d=>d.code)});
  const nodes=new Map(city.nodes.map(n=>[n.id,n])),roads=new Map(city.roads.map(r=>[r.id,r])),selected=new Set(context.operation.editedRefs.map(r=>r.id));
  const adjacent=new Map(city.nodes.map(n=>[n.id,[]])),anchors=new Set(city.plaza?.vertices??[]);
  b.spend(Math.max(1,nodes.size+roads.size+selected.size+anchors.size));
  const hard=r=>protection.some(k=>!!r[k]);
  for(const r of city.roads){
   b.spend(1+protection.length);adjacent.get(r.a).push([r.b,r.id]);adjacent.get(r.b).push([r.a,r.id]);
   if(hard(r)){anchors.add(r.a);anchors.add(r.b);}
  }
  // Independently peel leaf edges, retaining both endpoints as anchors.
  const degree=new Map([...adjacent].map(([id,a])=>[id,a.length])),queue=[...degree].filter(([,n])=>n===1).map(([id])=>id),terminal=new Set();
  b.spend(Math.max(1,degree.size+queue.length));
  for(let i=0;i<queue.length;i++){
   const n=queue[i];b.spend();if(degree.get(n)!==1)continue;
   for(const [other,rid] of adjacent.get(n)){
    b.spend();if(terminal.has(rid))continue;
    terminal.add(rid);degree.set(n,0);degree.set(other,degree.get(other)-1);if(degree.get(other)===1)queue.push(other);
    anchors.add(n);anchors.add(other);
   }
  }
  for(const g of city.gates??[]){b.spend();if(g.connection?.cityNodeId!=null)anchors.add(g.connection.cityNodeId);}
  for(const collection of ['waterFaces','terrainFaces'])for(const f of city[collection]??[]){b.spend(1+(f.vertices??[]).length);for(const id of f.vertices??[])anchors.add(id);}
  const admitted=new Set(report.entries.map(e=>e.ref.collection+':'+e.ref.id)),obstructions=new Set();
  b.spend(Math.max(1,admitted.size));
  for(const d of report.geometryDiagnostics){b.spend(1+d.refs.length);if(['unnormalized-crossing','overlapping-roads'].includes(d.code))for(const ref of d.refs)if(ref.collection==='roads')obstructions.add(ref.id);}
  const refs=new Map(),blocksByEdge=new Map(),key=(a,z)=>a<z?a+'|'+z:z+'|'+a;
  // Raw recursive scan (not discoverSpatialDependencies): observe all exact
  // string values equal to an obstruction road ID, including nested fields.
  // Unknown paths are held, not assumed safe. This is not geometric coverage.
  function scan(value,collection,owner,path){
   b.spend();
   if(typeof value==='string'&&obstructions.has(value)){
    if(collection==='roads'&&owner===value&&path==='id')return;
    if(!refs.has(value))refs.set(value,[]);
    refs.get(value).push({collection,owner,path,known:['properties','plots','buildings'].includes(collection)&&path==='frontageRoadId'});
   }else if(value&&typeof value==='object'){
    for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
   }
  }
  for(const [collection,value] of Object.entries(city)){
   b.spend();
   if(Array.isArray(value))for(let i=0;i<value.length;i++){const record=value[i];scan(record,collection,record?.id??String(i),'');}
   else scan(value,collection,value?.id??collection,'');
  }
  for(const block of city.blocks){
   const v=block.vertices;b.spend(1+v.length);
   for(let i=0;i<v.length;i++){const k=key(v[i],v[(i+1)%v.length]);if(!blocksByEdge.has(k))blocksByEdge.set(k,[]);blocksByEdge.get(k).push(block.id);}
  }
  const landByBlock=new Map();
  for(const c of land)for(const row of city[c]??[]){
   b.spend();if(!landByBlock.has(row.blockId))landByBlock.set(row.blockId,[]);
   landByBlock.get(row.blockId).push({collection:c,id:row.id});
  }
  const result=[];
  b.spend(Math.max(1,obstructions.size*Math.ceil(Math.log2(obstructions.size+1))));
  for(const rid of [...obstructions].sort(compare)){
   b.spend();const road=roads.get(rid);if(!road)throw Error('Unknown obstruction identity.');
   // Explicit original-source conditions; never accept an archived fact or
   // the preliminary module's output as authority.
   const known=Object.keys(road).every(k=>roadFields.has(k))&&[road.a,road.b].every(n=>Object.keys(nodes.get(n)).every(k=>['id','x','y'].includes(k)));
   let reason=null;
   if(selected.has(rid)||hard(road)||terminal.has(rid)||anchors.has(road.a)||anchors.has(road.b))reason='hard-protection';
   else if(road.kind==='primary'&&majorRoadDemolition!==true)reason='major-road-held';
   else if(!known||!['roads:'+rid,'nodes:'+road.a,'nodes:'+road.b].every(k=>admitted.has(k)))reason='incomplete-or-opaque-scope';
   const found=refs.get(rid)??[],blocks=blocksByEdge.get(key(road.a,road.b))??[];
   const direct=found.filter(x=>x.known).map(x=>({collection:x.collection,id:x.owner}));
   const unknown=found.filter(x=>!x.known);
   const affected=blocks.flatMap(id=>landByBlock.get(id)??[]);
   b.spend(Math.max(1,found.length+blocks.length+affected.length));
   let connectivity=null,screen=reason;
   if(!reason){
    // Simulate reachability by ignoring one edge in adjacency traversal.
    // No mutation or new graph, no face or land feasibility claim.
    const seen=new Set([road.a]),q=[road.a];
    for(let i=0;i<q.length;i++){
     b.spend();
     for(const [other,edgeId] of adjacent.get(q[i])){b.spend();if(edgeId!==rid&&!seen.has(other)){seen.add(other);q.push(other);}}
    }
    connectivity={connected:seen.size===nodes.size,endpointsRetainRoads:adjacent.get(road.a).length>1&&adjacent.get(road.b).length>1,reached:seen.size,nodes:nodes.size};
    if(unknown.length)screen='unclassified-reference';
    else if(blocks.length!==2)screen='block-edge-ambiguity';
    // Temporary disconnection is research-only; the final graph must reconnect.
   }
   result.push({id:rid,kind:road.kind,preliminaryReason:reason,status:screen?'held':'network-review',reason:screen,dependencies:{direct,unknown,blocks,affected},connectivity});
  }
  aresReplayJson(result,b);
  return finish('observed',result,{coverage:'detached reconstruction scope; original reference/block inventory; no geometric or write authority'});
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',[],{resource:e.resource});}
}

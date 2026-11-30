// RK05C follow-up — direct paired bridge search and residual forensics. No live IDs, land mutation or Apply authority.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {auditNetworkReconstruction} from './ares-p7-roadkill-network-audit.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {buildP6BudgetedRoadGraph} from './ares-p6-budgeted-graph.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,insideOrOn,lerpPoint} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
const limit={work:64000000,stateExpansions:262144};
const sha=(p,b)=>{const s=aresReplayJson(p,b);if(b)b.spend(Math.max(1,Math.ceil(Buffer.byteLength(s)/64)));return createHash('sha256').update(s).digest('hex');};
const shape=g=>({valid:g.valid,issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size,components:g.components.length});
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
function legacyGraph(city,b){
 b.spend(Math.max(1,city.nodes.length+city.roads.length));
 const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
  if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();
 }}finally{it.return();}
}
function contained(a,z,boundary,b){
 b.spend(2*boundary.length);if(!insideOrOn(a,boundary)||!insideOrOn(z,boundary))return false;
 const cuts=[0,1];for(let i=0;i<boundary.length;i++){b.spend();cuts.push(...segmentCuts(a,z,boundary[i],boundary[(i+1)%boundary.length]));}
 b.spend(Math.max(1,cuts.length*Math.ceil(Math.log2(cuts.length+1))));cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++){b.spend(boundary.length);if(!insideOrOn(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),boundary))return false;}
 return true;
}
const countConflicts=g=>g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)).length;
const issueCodes=g=>[...new Set(g.issues.map(i=>i.code))].sort();
function retainedConnected(nodes,roads,b){
 const adj=new Map();for(const n of nodes){b.spend();adj.set(n.id,[]);}
 for(const r of roads){b.spend(3);if(!adj.has(r.a)||!adj.has(r.b))return false;adj.get(r.a).push(r.b);adj.get(r.b).push(r.a);}
 b.spend(nodes.length);if(!nodes.length||[...adj.values()].some(x=>!x.length))return false;
 const seen=new Set([nodes[0].id]),queue=[nodes[0].id];
 for(let i=0;i<queue.length;i++){b.spend();for(const n of adj.get(queue[i])){b.spend();if(!seen.has(n)){seen.add(n);queue.push(n);}}}
 return seen.size===nodes.length;
}

const cmp=(a,z)=>a<z?-1:a>z?1:0;
const obstruction=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
const topology=i=>['orphan-junction','dangling-junction','disconnected-graph'].includes(i.code);
const collisionKeys=g=>new Set(g.issues.filter(obstruction).map(i=>i.code+':'+[...i.roadIds].sort().join('|')));
const penalty=g=>g.issues.filter(topology).length+Math.max(0,g.components.length-1);
const read=m=>JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-clearance-46214093291-'+m+'.json',import.meta.url),'utf8'));
export async function measureRoadkillNetworkBridges(id,{roadDemolition=false,majorRoadDemolition=false}={}){
 const lock=p7TournamentLock(id);
 if(lock.control||lock.smallControl||lock.permissions.alternativeFrontage)throw Error('Frozen strict roadkill corpus required.');
 if(roadDemolition!==true)return {id,status:'permission-refused',authority:'none',trials:[],delta:null};
 const {project,context}=materializeP7TournamentCase(id),city=project.city,before=sha(project);
 if(before!==lock.source)throw Error('Network original source mismatch.');
 const root=createLareBudget(limit,{ceiling:limit}),trials=[],audits=[];
 let baseline=null,seedBest=null,priorNetwork=null;
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Network source mutated.');return riFreeze({id,source:before,status,reason,authority:'none',delta:null,baseline,seedBest,priorNetwork,audits,trials,stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
  const originalRoads=new Map(city.roads.map(r=>[r.id,r])),originalNodes=new Map(city.nodes.map(n=>[n.id,n]));
  const incident=new Map(city.nodes.map(n=>[n.id,[]]));
  root.spend(Math.max(1,city.nodes.length+city.roads.length+selected.size));
  for(const r of city.roads){root.spend(4);incident.get(r.a).push(r.id);incident.get(r.b).push(r.id);if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const nodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n});
  const translated={nodes,roads:city.roads},base=buildP6BudgetedRoadGraph(translated,root);
  baseline={conflicts:countConflicts(base),issues:issueCodes(base),valid:base.valid};
  const e=read(id.match(/p6-(radial|organic|planned|linear)-/)[1]);
  if(e.version!==1||e.source!=='b03d7137b96c788be8235ee5f78fb8fe50cda9da'||e.runId!==46214093291||e.completenessJob!==141194449600)throw Error('Network seed archive identity mismatch.');
  const prior=e.rows.find(r=>r.id===id);
  if(!prior||prior.source!==before||prior.authority!=='none'||prior.delta!==null||prior.baseline&&prior.baseline.conflicts!==baseline.conflicts)throw Error('Network seed binding mismatch.');
  const measured=prior.trials.filter(t=>Number.isFinite(t.conflicts)&&t.reason==='translated-graph-invalid');
  root.spend(Math.max(1,prior.trials.length*8+measured.length*Math.ceil(Math.log2(measured.length+1))*8));
  measured.sort((a,z)=>a.conflicts-z.conflicts||a.roads.length-z.roads.length||cmp(a.roads.join('|'),z.roads.join('|')));
  seedBest=measured[0]?.conflicts??baseline.conflicts;
  const network=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-roadkill-network-refined-46216333384-'+id.match(/p6-(radial|organic|planned|linear)-/)[1]+'.json',import.meta.url),'utf8'));
  if(network.version!==1||network.source!=='daca0d059463a504e9faaabf6b1a7d4367789bc6'||network.runId!==46216333384||network.completenessJob!==141201585602)throw Error('Prior network evidence identity mismatch.');
  const old=network.rows.find(r=>r.id===id);
  if(!old||old.source!==before||old.authority!=='none'||old.delta!==null||old.baseline.conflicts!==baseline.conflicts)throw Error('Prior network evidence source mismatch.');
  root.spend(Math.max(1,old.trials.length*8));
  priorNetwork={best:Math.min(baseline.conflicts,...old.trials.filter(t=>Number.isFinite(t.conflicts)).map(t=>t.conflicts)),verified:old.trials.filter(t=>t.verifiedGraph).map(t=>({major:t.major,fingerprint:t.fingerprint}))};
  const variants=majorRoadDemolition===true?[false,true]:[false];
  for(const major of variants){
   const ab=createLareBudget(LARE_PRESERVATION_LIMITS,{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
   const audit=await auditNetworkReconstruction(id,{roadDemolition:true,majorRoadDemolition:major},ab);
   if(audit.source!==before)throw Error('Network audit source mismatch.');
   const eligible=new Set(audit.roads.filter(r=>r.status==='network-review').map(r=>r.id));
   audits.push({major,status:audit.status,eligible:[...eligible].sort(cmp),majorEligible:audit.roads.filter(r=>r.status==='network-review'&&r.kind==='primary').map(r=>r.id),stats:audit.stats});
   if(audit.status!=='observed'||!eligible.size)continue;
   // All seed IDs are checked against fresh source authority. Include the best
   // measured seed, one connectivity-held extension, and an unseeded control.
   const seed=measured[0]?.roads??[];
   if(seed.some(id=>!eligible.has(id)))throw Error('Prior qualified seed outside network screen.');
   const blocked=prior.trials.filter(t=>t.reason==='group-connectivity-refused'&&t.roads.every(id=>eligible.has(id))&&seed.every(id=>t.roads.includes(id)));
   root.spend(Math.max(1,prior.trials.length*(seed.length+1)+blocked.length*Math.ceil(Math.log2(blocked.length+1))*8));
   blocked.sort((a,z)=>z.score-a.score||cmp(a.roads.join('|'),z.roads.join('|')));
   const previous=old.trials.filter(t=>t.major===major&&Number.isFinite(t.conflicts)&&t.removed.every(id=>eligible.has(id)));
   root.spend(Math.max(1,old.trials.length*(eligible.size+1)+previous.length*Math.ceil(Math.log2(previous.length+1))*8));
   previous.sort((a,z)=>Number(z.verifiedGraph)-Number(a.verifiedGraph)||a.conflicts-z.conflicts||a.removed.length-z.removed.length||cmp(a.removed.join('|'),z.removed.join('|')));
   const seeds=[previous[0]?.removed??seed,seed,blocked[0]?.roads??seed,[]].map(ids=>[...ids].sort(cmp)).filter((x,i,all)=>all.findIndex(y=>y.join('|')===x.join('|'))===i);
   for(const initial of seeds){
    const remain=root.snapshot();if(!remain.remainingWork||!remain.remainingExpansions)return finish('budget-refused','root');
    const b=createLareBudget({work:Math.min(4000000,remain.remainingWork),stateExpansions:Math.min(16384,remain.remainingExpansions)},{parent:root,ceiling:LARE_PRESERVATION_LIMITS});
    const row={major,seed:[...initial],removed:[],retired:[],added:[],deferredBlockRefs:[],clearance:{steps:0,graphBuilds:0,parity:false},reconnect:{singleTrials:0,pairTrials:0,pairAccepted:0,pool:0,collisionHeld:0,boundaryHeld:0,duplicateHeld:0,pairCollisionHeld:0},forensics:{residual:[],topology:[],heldNodes:[],stage:'clearance'},status:'refused',reason:null,conflicts:null,issues:null,components:null,verifiedGraph:false,stats:null};
    trials.push(row);
    try{
     b.expand();
     const removed=new Set(initial),allowedNodes=new Set();
     const validateRemoval=rid=>{const road=originalRoads.get(rid);if(!road||!eligible.has(rid)||selected.has(rid)||classifyRoad(road).protected||(!major&&road.kind==='primary'))throw Error('Network hard road policy violation.');};
     for(const rid of removed)validateRemoval(rid);
     let roads=city.roads.filter(r=>!removed.has(r.id)),g=buildP6BudgetedRoadGraph({nodes,roads},b);
     // Road deletion does not change surviving road coordinates. Reduce the
     // exact collision incidence list first, then rebuild once and verify that
     // the remaining collision multiset matches the graph oracle.
     let residual=g.issues.filter(obstruction);
     b.spend(Math.max(1,g.issues.length));
     while(removed.size<eligible.size&&residual.length){
      const weight=new Map();
      for(const issue of residual){b.spend(1+issue.roadIds.length);for(const rid of issue.roadIds){b.spend();if(eligible.has(rid)&&!removed.has(rid))weight.set(rid,(weight.get(rid)??0)+1);}}
      if(!weight.size)break;
      b.spend(Math.max(1,weight.size*Math.ceil(Math.log2(weight.size+1))*8));
      const rid=[...weight.keys()].sort((a,z)=>weight.get(z)-weight.get(a)||Number(originalRoads.get(a).kind==='primary')-Number(originalRoads.get(z).kind==='primary')||cmp(a,z))[0];
      validateRemoval(rid);removed.add(rid);b.expand();row.clearance.steps++;
      b.spend(Math.max(1,residual.length*4));residual=residual.filter(i=>!i.roadIds.includes(rid));
     }
     b.spend(Math.max(1,city.roads.length));roads=city.roads.filter(r=>!removed.has(r.id));
     g=buildP6BudgetedRoadGraph({nodes,roads},b);row.clearance.graphBuilds++;
     const keys=issues=>issues.filter(obstruction).map(i=>i.code+':'+[...i.roadIds].sort(cmp).join('|')).sort(cmp);
     b.spend(Math.max(1,(residual.length+g.issues.length)*Math.ceil(Math.log2(residual.length+g.issues.length+1))*8));
     if(!equal(keys(residual),keys(g.issues)))throw Error('Batched clearance collision multiset differs from graph oracle.');
     row.clearance.parity=true;
     // Retire only isolated, plain generated nodes whose entire original incident
     // inventory was eligible and removed. Block vertices are deferred land
     // dependencies, not claimed reconciled. All other unknown references hold.
     for(const rid of removed){const r=originalRoads.get(rid);allowedNodes.add(r.a);allowedNodes.add(r.b);}
     const degree=new Map(nodes.map(n=>[n.id,0]));b.spend(Math.max(1,nodes.length+roads.length));
     for(const r of roads){degree.set(r.a,degree.get(r.a)+1);degree.set(r.b,degree.get(r.b)+1);}
     const candidates=new Set(nodes.filter(n=>degree.get(n.id)===0&&allowedNodes.has(n.id)&&!moved.has(n.id)&&Object.keys(originalNodes.get(n.id)).every(k=>['id','x','y'].includes(k))&&incident.get(n.id).length&&incident.get(n.id).every(r=>removed.has(r)&&eligible.has(r))).map(n=>n.id));
     const held=new Set(),deferred=new Map(),heldRefs=[];
     function scan(value,collection,owner,path){
      b.spend();
      if(typeof value==='string'&&candidates.has(value)){
       if(collection==='nodes'&&owner===value&&path==='id')return;
       if(collection==='roads'&&removed.has(owner)&&['a','b'].includes(path))return;
       if(collection==='blocks'&&/^vertices\.[0-9]+$/.test(path)){if(!deferred.has(value))deferred.set(value,new Set());deferred.get(value).add(owner);return;}
       held.add(value);heldRefs.push({node:value,collection,owner,path});
      }else if(value&&typeof value==='object')for(const [k,v] of Object.entries(value))scan(v,collection,owner,path?path+'.'+k:k);
     }
     if(candidates.size)for(const [collection,value] of Object.entries(city)){
      b.spend();
      if(Array.isArray(value))for(let i=0;i<value.length;i++)scan(value[i],collection,value[i]?.id??String(i),'');
      else scan(value,collection,value?.id??collection,'');
     }
     row.forensics.heldNodes=heldRefs;
     const retired=new Set([...candidates].filter(id=>!held.has(id)));
     const retained=nodes.filter(n=>!retired.has(n.id)),byId=new Map(retained.map(n=>[n.id,n]));
     row.removed=[...removed].sort(cmp);row.retired=[...retired].sort(cmp);
     row.deferredBlockRefs=row.retired.flatMap(id=>[...(deferred.get(id)??[])].sort(cmp).map(block=>({node:id,block})));
     g=buildP6BudgetedRoadGraph({nodes:retained,roads},b);
     // Try short straight links only between surviving endpoints of removed
     // roads, within the longest removed original edge length (or its translated
     // length). Temporary research IDs never enter a persisted project.
     let maxLength=0;
     for(const rid of removed){b.spend();const r=originalRoads.get(rid),a=originalNodes.get(r.a),z=originalNodes.get(r.b);maxLength=Math.max(maxLength,Math.hypot(a.x-z.x,a.y-z.y));}
     row.forensics.stage='reconnect';
     const endpoints=[...allowedNodes].filter(id=>byId.has(id)).sort(cmp),pairs=[];
     for(let i=0;i<endpoints.length;i++)for(let j=i+1;j<endpoints.length;j++){
      b.spend();const a=byId.get(endpoints[i]),z=byId.get(endpoints[j]),length=Math.hypot(a.x-z.x,a.y-z.y);
      if(length>1e-6&&length<=maxLength)pairs.push({a:a.id,b:z.id,length});
     }
     b.spend(Math.max(1,pairs.length*Math.ceil(Math.log2(pairs.length+1))*8));pairs.sort((a,z)=>a.length-z.length||cmp(a.a,z.a)||cmp(a.b,z.b));
     // Exact segment collision screen (same predicates/tolerances as graph oracle).
     // This is a proposal filter only; every tested pair still uses the full graph.
     const intersects=(p,q)=>{
      b.spend(8);const a=byId.get(p.a),z=byId.get(p.b),c=byId.get(q.a),d=byId.get(q.b);
      const shared=[p.a,p.b].filter(id=>id===q.a||id===q.b);
      if(shared.length===2)return true;
      if(Math.max(a.x,z.x)+1e-6<Math.min(c.x,d.x)||Math.max(c.x,d.x)+1e-6<Math.min(a.x,z.x)||Math.max(a.y,z.y)+1e-6<Math.min(c.y,d.y)||Math.max(c.y,d.y)+1e-6<Math.min(a.y,z.y))return false;
      const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
      return !!(ab.length||ba.length)&&(!shared.length||[...ab,...ba].some(t=>t>1e-9&&t<1-1e-9));
     };
     while(row.added.length<8&&penalty(g)>0){
      const component=new Map();g.components.forEach((c,i)=>c.forEach(id=>component.set(id,i)));
      const need=new Set(g.issues.filter(i=>['orphan-junction','dangling-junction'].includes(i.code)).flatMap(i=>i.nodeIds));
      const current=collisionKeys(g),priorPenalty=penalty(g);let improved=false,attempts=0;
      const pool=[];
      const legalGraph=next=>{b.spend(Math.max(1,next.issues.length*4));return ![...collisionKeys(next)].some(key=>!current.has(key))&&!next.issues.some(i=>!obstruction(i)&&!topology(i));};
      const makeRoad=(pair,index)=>{const road={id:'RK05-TEMP-'+(row.added.length+index),a:pair.a,b:pair.b,kind:'secondary'};if(originalRoads.has(road.id))throw Error('Temporary research identity collision.');return road;};
      for(const pair of pairs){
       b.spend(roads.length+1);
       if(component.get(pair.a)===component.get(pair.b)&&!need.has(pair.a)&&!need.has(pair.b))continue;
       if(roads.some(r=>r.a===pair.a&&r.b===pair.b||r.a===pair.b&&r.b===pair.a)){row.reconnect.duplicateHeld++;continue;}
       if(!contained(byId.get(pair.a),byId.get(pair.b),city.survey.boundary,b)){row.reconnect.boundaryHeld++;continue;}
       if(roads.some(r=>intersects(pair,r))){row.reconnect.collisionHeld++;continue;}
       pool.push(pair);
       // Bound proposal inventory independently of graph evaluations.
       if(pool.length===32)break;
      }
      row.reconnect.pool+=pool.length;
      const weight=p=>Number(component.get(p.a)!==component.get(p.b))*4+Number(need.has(p.a))+Number(need.has(p.b));
      b.spend(Math.max(1,pool.length*Math.ceil(Math.log2(pool.length+1))*8));pool.sort((a,z)=>weight(z)-weight(a)||a.length-z.length||cmp(a.a,z.a)||cmp(a.b,z.b));
      // Reserve the majority of the same evaluation allowance for actual pairs.
      for(const pair of pool.slice(0,8)){
       attempts++;b.expand();row.reconnect.singleTrials++;
       const road=makeRoad(pair,1),candidate=[...roads,road],next=buildP6BudgetedRoadGraph({nodes:retained,roads:candidate},b);
       if(!legalGraph(next)||penalty(next)>=priorPenalty)continue;
       roads=candidate;g=next;row.added.push(road);improved=true;break;
      }
      if(!improved&&row.added.length<=6){
       const combinations=[];
       for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
        b.spend();const a=pool[i],z=pool[j];
        if(intersects(a,z)){row.reconnect.pairCollisionHeld++;continue;}
        const shared=[a.a,a.b].find(id=>id===z.a||id===z.b);
        const score=weight(a)+weight(z)+(shared&&need.has(shared)?8:0);
        combinations.push({a,z,score});
       }
       b.spend(Math.max(1,combinations.length*Math.ceil(Math.log2(combinations.length+1))*8));
       combinations.sort((a,z)=>z.score-a.score||a.a.length+a.z.length-z.a.length-z.z.length||cmp(a.a.a+'|'+a.a.b+'|'+a.z.a+'|'+a.z.b,z.a.a+'|'+z.a.b+'|'+z.z.a+'|'+z.z.b));
       for(const pair of combinations){
        if(attempts>=24)break;attempts++;b.expand();row.reconnect.pairTrials++;
        const a=makeRoad(pair.a,1),z=makeRoad(pair.z,2),candidate=[...roads,a,z],next=buildP6BudgetedRoadGraph({nodes:retained,roads:candidate},b);
        if(!legalGraph(next)||penalty(next)>=priorPenalty)continue;
        roads=candidate;g=next;row.added.push(a,z);row.reconnect.pairAccepted++;improved=true;break;
       }
      }
      if(!improved)break;
     }
     row.forensics.stage='verification';
     const heldRoads=new Map(audit.roads.map(r=>[r.id,r.reason]));
     b.spend(Math.max(1,g.issues.length*8+audit.roads.length));
     row.forensics.residual=g.issues.filter(obstruction).map(i=>({code:i.code,roads:i.roadIds.map(id=>({id,reason:selected.has(id)?'selected':originalRoads.has(id)&&classifyRoad(originalRoads.get(id)).protected?'protected':eligible.has(id)?'eligible-survivor':heldRoads.get(id)??'outside-audited-obstructions'}))}));
     row.forensics.topology=g.issues.filter(i=>!obstruction(i)).map(i=>({code:i.code,nodeIds:i.nodeIds,roadIds:i.roadIds}));
     row.conflicts=countConflicts(g);row.issues=issueCodes(g);row.components=g.components.length;
     if(!g.valid){row.reason='reconstructed-graph-invalid';continue;}
     // Independent reconstruction from original records + explicit delta and
     // independent graph oracle; whole city and new identities remain unqualified.
     const independentlyMoved=new Set();
     for(const r of city.roads){b.spend();if(selected.has(r.id)){independentlyMoved.add(r.a);independentlyMoved.add(r.b);}}
     const independentNodes=city.nodes.filter(n=>!retired.has(n.id)).map(n=>{b.spend();return independentlyMoved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n};});
     const independentRoads=[...city.roads.filter(r=>!removed.has(r.id)),...row.added];
     for(const rid of removed){b.spend();validateRemoval(rid);}
     for(const n of retired){b.spend(incident.get(n).length+1);if(moved.has(n)||held.has(n)||!incident.get(n).every(r=>removed.has(r)))throw Error('Retired junction verification mismatch.');}
     const independent={nodes:independentNodes,roads:independentRoads};
     if(sha(independent,b)!==sha({nodes:retained,roads},b)||!retainedConnected(independentNodes,independentRoads,b))throw Error('Independent network record mismatch.');
     const oracle=legacyGraph(independent,b);if(!equal(shape(g),shape(oracle)))throw Error('Independent network graph parity mismatch.');
     if(!oracle.valid||oracle.components.length!==1){row.reason='independent-graph-refused';continue;}
     for(const road of independentRoads){
      b.spend();if(!moved.has(road.a)&&!moved.has(road.b)&&originalRoads.has(road.id))continue;
      if(classifyRoad(road).protected||!contained(byId.get(road.a),byId.get(road.b),city.survey.boundary,b)){row.reason='boundary-or-protection-refused';break;}
     }
     if(row.reason)continue;
     row.fingerprint=sha(independent,b);row.status='verified-graph-only';row.verifiedGraph=true;
    }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;row.reason='budget-exhausted:'+err.resource;}
    finally{row.stats=b.snapshot();}
   }
  }
  return finish('measured');
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}

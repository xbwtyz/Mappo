import {p7DistrictConnectivityBlocker} from './ares-p7-district-preflight.mjs';
import {createP7FirstReconstructionBudget} from './ares-p7-reconstruction-first.mjs';
import {schema11VirtualFaceBlocker} from './ares-p7-schema11-preflight.mjs';
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
// Operation New Lands: detached virtual arrangement and block ancestry pilot.
import {createHash} from 'node:crypto';
import {treasuryOrder,treasuryPhases,treasuryAllowsProjection,treasuryStructuralPortfolio} from './ares-p7-treasury-reform.mjs';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshGraphMemo,freshExactIntentPreparation} from './ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {measureBoundaryAnchorRelaxation} from './ares-p7-boundary-anchor-relax.mjs';
import {measureHistoricalEnvelope} from './ares-p7-border-broadening-historical.mjs';
import {iterateRoadGraph,classifyRoad} from '../../../src/core/road-graph.js';
import {segmentCuts,lerpPoint,validateBoundary,distanceToSegment} from '../../../src/core/boundary.js';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {createFailedParcelProposalMemo} from './ares-p6-parcel-reshapes.mjs';
import {observeUrbanRenewal,createUrbanParcelClearanceMemo} from './ares-p7-border-broadening-urban-renewal.mjs';
import {verifyUnifiedLand,assembleUnifiedLand,createUnifiedLocalGeometryMemo} from './ares-p7-border-broadening-unification.mjs';
import {prepareDependentRetirement,retryDependentAdaptation} from './ares-p7-dependent-retirement.mjs';
import {prepareP7StructuralTransport} from './ares-p7-structural-transport.mjs';
import {reconstructP7Blocks,reassignP7Land} from './ares-p7-structural-blocks.mjs';
import {prepareP7RegionalRegeneration} from './ares-p7-regional-regeneration.mjs';
import {assembleP7StructuralCity} from './ares-p7-structural-assembly.mjs';
import {verifyP7StructuralCity} from './ares-p7-structural-verification.mjs';
import {measureFrontageContinuity} from './ares-p7-border-broadening-frontage-continuity.mjs';
import {observeTerminalBuildingAdaptation} from './ares-p7-border-broadening-terminal-building-adaptation.mjs';
import {observeTerminalParcelAdaptation} from './ares-p7-border-broadening-terminal-adaptation.mjs';
import {observeTerminalFrontage,terminalFrontageGeometry,segmentInFace} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {treasuryRootLimits,treasuryTrialExpansions,EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
const equal=(a,z)=>aresReplayJson(a)===aresReplayJson(z);
const cmp=(a,z)=>a<z?-1:a>z?1:0;
const charge=(b,n)=>b.spend(Math.max(1,n));
const shape=g=>({valid:g.valid,issues:g.issues.map(i=>({code:i.code,roadIds:i.roadIds,nodeIds:i.nodeIds})),nodes:g.nodesById.size,roads:g.roadsById.size,components:g.components.length});
const edge=(a,z)=>a<z?a+'|'+z:z+'|'+a;
const conflict=i=>['unnormalized-crossing','overlapping-roads'].includes(i.code);
function oracle(city,b){
 charge(b,city.nodes.length+city.roads.length);const it=iterateRoadGraph(city);let charged=0;
 try{for(;;){const s=it.next();if(s.done){if(s.value.work>charged)b.spend(s.value.work-charged);return s.value;}
 if(s.value.stage==='road-graph-intersections'){b.spend(64);charged+=64;}else b.spend();}}finally{it.return();}
}
function onRing(p,ring,b){charge(b,ring.length);return ring.some((a,i)=>distanceToSegment(p,a,ring[(i+1)%ring.length])<1e-6);}
function segmentOnRing(a,z,ring,b){
 if(!onRing(a,ring,b)||!onRing(z,ring,b))return false;
 const cuts=[0,1];
 for(let i=0;i<ring.length;i++){b.spend();cuts.push(...segmentCuts(a,z,ring[i],ring[(i+1)%ring.length]));}
 charge(b,cuts.length*Math.ceil(Math.log2(cuts.length+1))*8);cuts.sort((x,y)=>x-y);
 for(let i=1;i<cuts.length;i++)if(!onRing(lerpPoint(a,z,(cuts[i-1]+cuts[i])/2),ring,b))return false;
 return true;
}


const topology=i=>['orphan-junction','dangling-junction','disconnected-graph','protected-terminal-corridor'].includes(i.code);
const penalty=g=>Math.max(0,g.components.length-1)*4+g.issues.filter(topology).length;
const keys=g=>new Set(g.issues.filter(conflict).map(i=>i.code+':'+[...i.roadIds].sort(cmp).join('|')));
function read(m,kind,identity){
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-'+kind+'-'+identity.run+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==identity.source||e.runId!==identity.run||e.completenessJob!==identity.job)throw Error('Connector archive identity mismatch.');
 return e;
}
function intersects(p,q,index,b){
 b.spend(8);const a=index.get(p.a),z=index.get(p.b),c=index.get(q.a),d=index.get(q.b);
 const shared=[p.a,p.b].filter(id=>id===q.a||id===q.b);
 if(shared.length===2)return true;
 if(Math.max(a.x,z.x)+1e-6<Math.min(c.x,d.x)||Math.max(c.x,d.x)+1e-6<Math.min(a.x,z.x)||Math.max(a.y,z.y)+1e-6<Math.min(c.y,d.y)||Math.max(c.y,d.y)+1e-6<Math.min(a.y,z.y))return false;
 const ab=segmentCuts(a,z,c,d),ba=segmentCuts(c,d,a,z);
 return !!(ab.length||ba.length)&&(!shared.length||[...ab,...ba].some(t=>t>1e-9&&t<1-1e-9));
}
import {envelope} from './ares-p7-boundary-expansion.mjs';
import {projectPhysicalGraph} from './ares-p7-border-broadening.mjs';
import {chooseRingConnections} from './ares-p7-border-broadening-topology.mjs';
import {strokeFits,strokeSupport} from './ares-p7-border-broadening-clearance.mjs';
import {buildingExteriorRingsS10} from '../../../src/core/building-geometry-adapter-s10.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH} from '../../../src/core/placement.js';
import {polygonSignedArea} from '../../../src/core/geometry.js';
const area=p=>Math.abs(polygonSignedArea(p));
import {extractP6BudgetedDryFaces} from './ares-p6-budgeted-dry-faces.mjs';
import {roadFaceOverlapArea} from '../../../src/core/road-face-geometry.js';
import {boundsOf} from '../../../src/core/geometry.js';

const closeArea=(a,z)=>Math.abs(a-z)<=Math.max(0.02,Math.max(Math.abs(a),Math.abs(z))*1e-8);
const newId=(prefix,i)=>'BB-VIRTUAL-'+prefix+'-'+i;
function rayHit(p,ring,axis,sign,b){
 const other=axis==='x'?'y':'x';let best=null;
 for(let i=0;i<ring.length;i++){
  b.spend();const a=ring[i],z=ring[(i+1)%ring.length],d=z[other]-a[other];
  if(Math.abs(d)<1e-10)continue;
  const t=(p[other]-a[other])/d;
  if(t< -1e-9||t>1+1e-9)continue;
  const v=t<1e-9?{...a}:t>1-1e-9?{...z}:lerpPoint(a,z,t);
  const distance=sign*(v[axis]-p[axis]);if(distance<=1e-6)continue;
  if(!best||distance<best.distance)best={i,t:Math.max(0,Math.min(1,t)),p:v,distance};
 }
 return best;
}
// The padded convex domain is outside all physical strokes. Two opposite
// non-traversable partition seams can open the annulus into simple polygons.
// Reject an unsuccessful arrangement; never repair the physical network here.
export function virtualArrangement(physical,ring,axis,b){
 if(!['x','y'].includes(axis))throw Error('Unsupported partition axis');
 b.spend(Math.max(1,physical.nodes.length+physical.roads.length+ring.length));
 let low=null,high=null;
 for(const n of physical.nodes){
  b.spend();
  if(!low||n[axis]<low[axis]||n[axis]===low[axis]&&cmp(n.id,low.id)<0)low=n;
  if(!high||n[axis]>high[axis]||n[axis]===high[axis]&&cmp(n.id,high.id)<0)high=n;
 }
 if(!low||!high||low.id===high.id)return {reason:'no-distinct-extremes'};
 const hits=[rayHit(low,ring,axis,-1,b),rayHit(high,ring,axis,1,b)];
 if(hits.some(x=>!x))return {reason:'no-envelope-intersection'};
 const vertices=ring.map((p,i)=>({...p,id:newId('N',i)})),insertions=new Map(),links=[];
 for(let i=0;i<2;i++){
  const hit=hits[i],node=i?high:low;let target;
  if(hit.t<=1e-9)target=vertices[hit.i];
  else if(hit.t>=1-1e-9)target=vertices[(hit.i+1)%vertices.length];
  else{target={...hit.p,id:newId('H',i)};if(!insertions.has(hit.i))insertions.set(hit.i,[]);insertions.get(hit.i).push({t:hit.t,node:target});}
  links.push({id:newId('S',i),a:node.id,b:target.id,kind:'lane'});
 }
 if(links[0].b===links[1].b)return {reason:'same-envelope-attachment'};
 const expanded=[];for(let i=0;i<vertices.length;i++){b.spend();expanded.push(vertices[i],...(insertions.get(i)??[]).sort((a,z)=>a.t-z.t).map(x=>x.node));}
 const closure=expanded.map((a,i)=>({id:newId('R',i),a:a.id,b:expanded[(i+1)%expanded.length].id,kind:'lane',boundary:true}));
 const ids=new Set([...physical.nodes,...expanded].map(n=>n.id)),roadIds=new Set([...physical.roads,...closure,...links].map(r=>r.id));
 if(ids.size!==physical.nodes.length+expanded.length||roadIds.size!==physical.roads.length+closure.length+links.length)throw Error('Virtual identity collision');
 return {nodes:[...physical.nodes,...expanded],roads:[...physical.roads,...closure,...links],virtualIds:[...closure,...links].map(r=>r.id),seams:links,ring:expanded.map(({x,y})=>({x,y}))};
}
function overlapBounds(a,z){return a.minX<=z.maxX&&z.minX<=a.maxX&&a.minY<=z.maxY&&z.minY<=a.maxY;}
export function measureBlockAncestry(city,faces,b){
 const nodes=new Map(city.nodes.map(n=>[n.id,n]));
 const old=city.blocks.map(r=>{b.spend(Math.max(1,r.vertices.length));const polygon=r.vertices.map(id=>nodes.get(id));return {id:r.id,polygon,area:area(polygon),bounds:boundsOf(polygon),usage:r.usage,districtId:r.districtId??null};});
 const totals=new Map(old.map(r=>[r.id,0])),out=[];
 for(const f of faces.filter(f=>f.kind==='block')){
  b.spend(Math.max(1,f.polygon.length));const bounds=boundsOf(f.polygon),predecessors=[];let covered=0;
  for(const r of old){
   b.spend();if(!overlapBounds(bounds,r.bounds))continue;
   const overlap=roadFaceOverlapArea(r.polygon,f.polygon,n=>b.spend(n??1));
   if(overlap<=1e-6)continue;
   covered+=overlap;totals.set(r.id,totals.get(r.id)+overlap);predecessors.push({id:r.id,overlap,usage:r.usage,districtId:r.districtId});
  }
  if(covered>f.area+Math.max(0.02,f.area*1e-8))return {valid:false,reason:'overlapping-ancestry'};
  out.push({key:f.key,area:f.area,predecessors,newArea:Math.max(0,f.area-covered)});
 }
 const missing=old.filter(r=>!closeArea(totals.get(r.id),r.area)).map(r=>({id:r.id,area:r.area,covered:totals.get(r.id)}));
 const counts=new Map();for(const f of out)for(const r of f.predecessors){b.spend();counts.set(r.id,(counts.get(r.id)??0)+1);}
 for(const f of out){b.spend();f.identityCandidate=f.predecessors.length===1&&counts.get(f.predecessors[0].id)===1?f.predecessors[0].id:null;}
 return {valid:missing.length===0,reason:missing.length?'incomplete-old-block-coverage':null,faces:out,missing,newArea:out.reduce((n,f)=>n+f.newArea,0)};
}
// Detached research-only Treasury allocation. Preparation cannot spend
// the verification reserve; the final verifier may use all remaining work.
// Both debit the same cumulative operation parent.
export function createP7BoundaryTrialBudget(root,requestedWork=4000000,{physical=false,fresh=true,landAllocation=false,experimentalTreasury=false}={}){
 treasuryRootLimits(requestedWork,experimentalTreasury);
 const expanded=physical&&fresh&&requestedWork>4000000;
 const ceiling={work:expanded?requestedWork:4000000,stateExpansions:treasuryTrialExpansions(requestedWork,expanded,experimentalTreasury)};
 const remaining=root.snapshot();
 const work=fresh?Math.min(ceiling.work,remaining.remainingWork):ceiling.work;
 const stateExpansions=fresh?Math.min(ceiling.stateExpansions,remaining.remainingExpansions):ceiling.stateExpansions;
 if(work<1||stateExpansions<1)throw new LareBudgetExceeded(work<1?'work':'stateExpansions');
 const trial=createLareBudget({work,stateExpansions},{parent:root,ceiling});
 // LL-2: protect a conservative minimum verifier allowance for full
 // trials, while retaining the original quarter on small clipped trials.
 // Verification still debits the same parent and can spend ALL remaining work.
 const originalReserve=expanded?Math.floor(work/4):0;
 const verificationReserve=expanded&&landAllocation?Math.min(originalReserve,Math.max(1000000,Math.floor(work/8))):originalReserve;
 const preparationWork=work-verificationReserve;
 const verificationExpansionReserve=experimentalTreasury&&expanded?Math.floor(stateExpansions/4):0;
 const preparationExpansions=stateExpansions-verificationExpansionReserve;
 if(verificationReserve&&preparationExpansions<1)throw new LareBudgetExceeded('stateExpansions');
 const preparation=verificationReserve?createLareBudget({work:preparationWork,stateExpansions:preparationExpansions},{parent:trial,ceiling}):trial;
 return {trial,preparation,allocation:{requestedWork:ceiling.work,work,stateExpansions,preparationWork,verificationReserve,...(experimentalTreasury?{preparationExpansions,verificationExpansionReserve}:{})}};
}
// One bounded early reconstruction attempt. Never borrow the reserved
// independent-verification work or consume the entire fallback allowance.
export function createP7EarlyReconstructionBudget(preparation,initial,requestedWork,experimentalTreasury=false){
 // The 8M matched trial cannot fund two competing preparation paths
 // without risking its qualified fallback. Keep the original path intact.
 // This is a uniform resource-tier policy, not a corpus-ID exception.
 if(requestedWork!==16000000&&!(experimentalTreasury===true&&EXPERIMENTAL_TRIAL_WORK.includes(requestedWork)))return null;
 if(!initial||!['land-refused','assembly-refused'].includes(initial.status)||!initial.adaptationFailures?.length)return null;
 const left=preparation.snapshot();
 const limits={work:Math.floor(left.remainingWork/2),stateExpansions:Math.floor(left.remainingExpansions/2)};
 return limits.work>=1000000&&limits.stateExpansions>=1?createLareBudget(limits,{parent:preparation,ceiling:limits}):null;
}
export async function measureNewLands(id,{research=false,urbanRenewal=false,unification=false,frontageContinuity=false,terminalFrontage=false,terminalAdaptation=false,terminalBuildingAdaptation=false,combinedFrontage=false,optimizedFrontage=false,wholeLand=false,dependentDemolition=false,adaptationDemolition=false,repairWholeRoutes=false,schema11Screen=false,physicalDemolitionBridge=false,structuralTransport=false,structuralBlocks=false,structuralAssembly=false,structuralVerification=false,generatedRedistricting=false,repeatedAdaptationDemolition=false,structuralTrialWork=4000000,retainedTerminalFrontage=false,treasuryReform=false,treasuryEfficiency=false,landLiberation=false,landAllocation=false,wholeLandReuse=false,coordinatedFailureCensus=false,roadLiberation=false,royalReconstruction=false,regionalLandClearance=false,regionalRegeneration=false,experimentalTreasury=false,profileTreasury=false,reconstructionFirst=false,structuralCandidatesOnly=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 if(reconstructionFirst&&(!experimentalTreasury||!regionalRegeneration||!structuralVerification))throw Error('Reconstruction-first requires complete experimental regional verification');
 if(regionalRegeneration&&(!regionalLandClearance||!structuralVerification||!dependentDemolition))throw Error('Regional regeneration requires complete authorized structural research');
 if(regionalLandClearance&&!royalReconstruction)throw Error('Regional land clearance requires approved road reconstruction');
 if(royalReconstruction&&!roadLiberation)throw Error('Regional reconstruction requires Road Liberation');
 if(roadLiberation&&(!fresh||!schema11Screen||!structuralVerification||!physicalDemolitionBridge))throw Error('Road Liberation requires detached Schema 11 verification');
 const m=typeof id==='string'&&id.match(/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/)?.[1];
 if(!fresh&&!m)throw Error('Frozen boundary recipe required.');
 const control=id==='p7:strict:p6-radial-16',historical=fresh?null:boundaryCorpus(m).find(r=>r.id===id);
 if(!fresh&&!historical&&!control)throw Error('Outside frozen boundary corpus.');
 if(research!==true)return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 if(coordinatedFailureCensus===true&&(!wholeLandReuse||!adaptationDemolition||!repeatedAdaptationDemolition))throw Error('Coordinated census requires qualified repeated adaptation path.');
 if(wholeLandReuse===true&&(!landLiberation||landAllocation))throw Error('LL-4 requires LL-1 and original allocation.');
 if(landAllocation===true&&!landLiberation)throw Error('Land allocation requires LL-1.');
 if(landLiberation===true&&!treasuryEfficiency)throw Error('Land Liberation requires Treasury Efficiency.');
 if(treasuryEfficiency===true&&!treasuryReform)throw Error('Treasury efficiency requires reform.');
 if(treasuryReform===true&&(!fresh||!structuralVerification||!retainedTerminalFrontage||structuralTrialWork<8000000))throw Error('Treasury reform requires complete fresh structural research');
 if(physicalDemolitionBridge===true&&(!fresh||!schema11Screen||!dependentDemolition||!adaptationDemolition||!wholeLand||!combinedFrontage))throw Error('Physical demolition bridge requires cumulative fresh Schema 11 land recovery');
 if(retainedTerminalFrontage===true&&(!fresh||!structuralVerification||!physicalDemolitionBridge))throw Error('Retained terminal frontage requires fresh detached structural verification');
 const limits=treasuryRootLimits(structuralTrialWork,experimentalTreasury);
 if(experimentalTreasury&&(!fresh||!treasuryReform||!regionalRegeneration))throw Error('Expanded Treasury requires complete detached reconstruction');
 if(structuralTrialWork!==4000000&&(!fresh||!physicalDemolitionBridge||!structuralVerification||!repeatedAdaptationDemolition||!generatedRedistricting))throw Error('Treasury requires complete fresh structural research');
 if(repeatedAdaptationDemolition===true&&(!fresh||!structuralVerification||!adaptationDemolition))throw Error('Repeated adaptation demolition requires fresh complete structural verification and existing demolition permissions');
 if(generatedRedistricting===true&&(!fresh||!structuralVerification))throw Error('Generated redistricting requires fresh complete structural verification');
 if(structuralVerification===true&&structuralAssembly!==true)throw Error('Structural verification requires complete assembly');
 if(structuralAssembly===true&&structuralBlocks!==true)throw Error('Structural assembly requires block reconstruction');
 if(structuralBlocks===true&&structuralTransport!==true)throw Error('Structural blocks require structural transport');
 if(structuralTransport===true&&physicalDemolitionBridge!==true)throw Error('Structural transport requires verified fresh physical demolition');
 if(schema11Screen===true&&!fresh)throw Error('Schema 11 screen requires a fresh case');
 if(adaptationDemolition===true&&(!dependentDemolition||!fresh||!wholeLand||!combinedFrontage))throw Error('Adaptation demolition requires fresh dependent demolition and combined whole land');
 if(dependentDemolition===true&&(!fresh||!wholeLand))throw Error('Dependent demolition requires opt-in fresh whole-land research');
 if(wholeLand===true&&optimizedFrontage!==true)throw Error('Whole land requires optimized combined frontage');
 if(optimizedFrontage===true&&combinedFrontage!==true)throw Error('Optimization requires combined frontage');
 if(combinedFrontage===true&&terminalAdaptation!==true)throw Error('Combined frontage requires terminal proposals');
 if(terminalBuildingAdaptation===true&&terminalAdaptation!==true)throw Error('Terminal building adaptation requires parcel proposals');
 if(terminalAdaptation===true&&terminalFrontage!==true)throw Error('Terminal adaptation requires baseline frontage');
 if((frontageContinuity===true||terminalFrontage===true)&&unification!==true)throw Error('Frontage continuity requires the unified portfolio');
 const input=fresh?materializeFreshBoundaryCase(id,parent):materializeP7TournamentCase(id);
 const {project,context}=input,city=project.city,source=sha(project),lock=fresh?input:p7TournamentLock(id);
 if(fresh&&!context)return {id,source,status:'selection-unavailable',reason:input.reason,authority:'none',delta:null,trials:[]};
 if(source!==lock.source||historical&&historical.source!==source)throw Error('Source mismatch');
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];let roadCensus=null,virtualPortfolio=null;
 const structuralOnly=treasuryStructuralPortfolio({requested:structuralCandidatesOnly,research,fresh,exact:freshExactIntentPreparation(root),schema11Screen,treasuryReform,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification});
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const profileStart=profileTreasury?root.snapshot():null,phaseCosts={};
 const profilePrior=async(name,fn)=>{if(!profileStart)return fn();const before=root.snapshot(),started=performance.now();try{return await fn();}finally{const after=root.snapshot();phaseCosts[name]={work:after.work-before.work,expansions:after.expansions-before.expansions,elapsedMs:Math.round(performance.now()-started)};}};
 const treasuryProfile=()=>{const end=root.snapshot();const totalWork=end.work-profileStart.work,totalExpansions=end.expansions-profileStart.expansions;const trialWork=trials.reduce((n,t)=>n+(t.stats?.work??0),0),trialExpansions=trials.reduce((n,t)=>n+(t.stats?.expansions??0),0);const priorWork=Object.values(phaseCosts).reduce((n,t)=>n+t.work,0),priorExpansions=Object.values(phaseCosts).reduce((n,t)=>n+t.expansions,0);return {totalWork,totalExpansions,prior:phaseCosts,trialWork,trialExpansions,otherWork:totalWork-priorWork-trialWork,otherExpansions:totalExpansions-priorExpansions-trialExpansions};};
 const finish=(status,reason=null)=>{if(sha(project)!==source)throw Error('Source mutated');return riFreeze({id,source,control,status,reason,authority:'none',delta:null,trials,...(roadLiberation?{roadCensus}:{}),...(virtualPortfolio?{virtualPortfolio}:{}),...(profileStart?{treasuryProfile:treasuryProfile()}:{}),stats:root.snapshot()});};
 try{
  if(['waterFeatures','bridges','waterFaces','terrainFeatures','terrainPasses','terrainFaces','walls','gates','towers'].some(k=>(city[k]??[]).length))return finish('unsupported-landscape');
  let retention,outline,base,combined;
  if(fresh){
   retention=await profilePrior('perimeter-retention',()=>freshPrior(root,id,measurePerimeterRetention));
   if(profileStart&&retention.prefixReused!==undefined)phaseCosts['perimeter-retention'].prefixReused=retention.prefixReused;
   outline=await profilePrior('boundary-reclaim',()=>freshPrior(root,id,measureBoundaryReclaim));
   base=await profilePrior('anchor-relaxation',()=>freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true}));
   combined=await profilePrior('combined-road-recovery',()=>freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true,looseyGooseyMode:'combined',relaxAdditionalProtections:true,...(roadLiberation?{roadLiberation:true,...(royalReconstruction?{royalReconstruction:true}:{})}:{})}));
   if(roadLiberation)roadCensus={stages:[retention,outline,base,combined].map(r=>({status:r.status,reason:r.reason??null})),strategies:combined.trials.map(t=>({strategy:t.strategy,reason:t.reason??null,verifiedGraph:t.verifiedGraph??false,conflicts:t.conflicts??null,components:t.components??null,issues:t.issues??null,graphTrials:t.screen?.graphTrials??0,pairTrials:t.screen?.pairTrials??0,pairs:t.coordinatedPairs??[],regional:t.regionalReconstruction??null,residual:t.residual??[],held:t.extraHeld??[]}))};
   for(const r of [retention,outline,base,combined]){
    if(r.source!==source||r.authority!=='none'||r.delta!==null)throw Error('Fresh road source mismatch');
    if(r.status!=='measured')return finish(r.status,r.reason);
   }
  }else{
  const readRow=(kind,identity)=>{const r=read(m,kind,identity).rows.find(x=>x.id===id);if(!r||r.source!==source)throw Error('Archived row source mismatch');return r;};
  retention=readRow('retention',{source:'c9eb95364a2bce35d2212e91b509ab6f1ed67530',run:46219162203,job:141210172717});
  outline=readRow('reclaim',{source:'bc14912f739c35578f9a3cab20b4b57586e2f7c1',run:46218274902,job:141207582663});
  base=readRow('anchor-relax',{source:'e1d2c6867ab59594177cff705da6c3aabc85b88d',run:46222381063,job:141220112185});
  const final=readRow('loosey-goosey',{source:'2dc4523f800f36fd28a50da2b025444c594de7af',run:46223135323,job:141222505004});
  if([retention,outline,base].some(r=>r.authority!=='none'||r.delta!==null||r.status!=='measured'))throw Error('Historical authority mismatch');
  combined=final.results.find(r=>r.mode==='combined');if(combined?.status!=='measured')throw Error('Combined archive missing');
  }
  const selected=new Set(context.operation.editedRefs.map(r=>r.id)),moved=new Set(),original=new Map(city.roads.map(r=>[r.id,r]));
  root.spend(city.roads.length+city.nodes.length);
  for(const r of city.roads){root.spend();if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}}
  const off=context.operation.geometry.offset,translated=city.nodes.map(n=>moved.has(n.id)?{...n,x:off.x===0?n.x:n.x+off.x,y:off.y===0?n.y:n.y+off.y}:n);
  const frontage=new Set();for(const k of ['plots','properties','buildings'])for(const r of city[k]??[]){root.spend();if(r.frontageRoadId)frontage.add(r.frontageRoadId);}
  const footprints=city.buildings.flatMap(buildingExteriorRingsS10);

  const positive=combined.trials.filter(t=>t.verifiedGraph);
  if(fresh&&!positive.length)return finish('road-refused','no-verified-road-candidate');
  let incumbent;
  const deferHistorical=fresh&&treasuryReform&&physicalDemolitionBridge;
  // Physical candidates use the independently verified combined road result
  // and reclaimed outline, not the historical virtual projection portfolio.
  for(const phase of treasuryPhases(treasuryReform)){
   if(structuralOnly&&phase==='virtual'){
    root.spend();
    virtualPortfolio={status:'not-evaluated',reason:'no-structural-verification-path',physicalStrategies:positive.length};
    break;
   }
   if(!incumbent&&(!deferHistorical||phase!=='physical')){
    if(fresh){
     incumbent=await profilePrior('historical-envelope',()=>freshPrior(root,id,measureHistoricalEnvelope,roadLiberation?{roadLiberation:true,...(royalReconstruction?{royalReconstruction:true}:{})}:{}));
     if(incumbent.source!==source||incumbent.authority!=='none'||incumbent.delta!==null)throw Error('Fresh physical source mismatch');
     if(incumbent.status!=='measured')return finish(incumbent.status,incumbent.reason);
    }else{
    const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-historical-envelope-46227844590-'+m+'.json',import.meta.url),'utf8'));
    if(ev.version!==1||ev.source!=='b1dad3252885daddc373a91ff88b484c2cf42756'||ev.runId!==46227844590||ev.completenessJob!==141237142211)throw Error('BB05B archive identity mismatch');
    incumbent=ev.rows.find(r=>r.id===id);
    if(!incumbent||incumbent.source!==source||incumbent.status!=='measured'||incumbent.authority!=='none'||incumbent.delta!==null)throw Error('BB05B case mismatch');
    }
    if(positive.length!==incumbent.trials.length)throw Error('Historical trial count mismatch');
   }
   for(const saved of treasuryOrder(positive,treasuryReform)){
   const projections=incumbent?.trials.find(t=>t.strategy===saved.strategy)?.projections;
   if(!fresh&&!projections?.some(q=>q.mode==='retain-all'&&q.status==='graph-and-envelope-only'))throw Error('Missing verified retain-all candidate');
   if(fresh&&!physicalDemolitionBridge&&!projections?.some(q=>q.status==='graph-and-envelope-only')){
    trials.push({strategy:saved.strategy,status:'refused',reason:'physical-envelope-unavailable',projectionRefusals:(projections??[]).map(q=>({mode:q.mode,reason:q.reason}))});continue;
   }
   const prior=retention.trials.find(x=>x.strategy===saved.strategy),proposal=outline.proposals.find(x=>x.strategy===saved.strategy),anchor=base.trials.find(x=>x.strategy===saved.strategy);
   const removed=new Set([...prior.removed,...saved.removedInterior]),reclass=new Set(prior.reclassified),retired=new Set([...prior.retired,...(saved.regionalRetiredNodes??[])]),offRing=new Set(proposal.perimeterRoadsOffNewOutline);
   const nodes=[...translated.filter(n=>!retired.has(n.id)),...prior.addedNodes];
   const roads=[...city.roads.filter(r=>!offRing.has(r.id)&&!removed.has(r.id)),...prior.addedRoads,...[...reclass].sort(cmp).filter(id=>!removed.has(id)).map(id=>{const {boundary,...r}=original.get(id);return r;}),...[...anchor.links,...anchor.repairLinks,...saved.additionalLinks].filter(r=>!saved.removedConnectors.includes(r.id))];
   if(sha({nodes,roads})!==saved.fingerprint)throw Error('Historical fingerprint mismatch');
   const eligible=roads.filter(r=>classifyRoad(r).reasons.join('|')==='boundary'&&!selected.has(r.id));
   const optionalIds=new Set(eligible.map(r=>r.id));
   const candidates=(projections??[]).filter(q=>q.status==='graph-and-envelope-only'&&(unification||q.mode==='retain-all'));
   if(unification)candidates.sort((a,z)=>a.missingFrontageIds.length-z.missingFrontageIds.length||cmp(a.mode,z.mode));
   // Replay the existing independently verified road-demolition result
   // WITH its actual physical perimeter before any virtual projection.
   // No synthetic streets or extra road-search permissions are introduced.
   if(physicalDemolitionBridge){
    const physicalIds=new Set(roads.map(r=>r.id));
    const actualRemoved=city.roads.filter(r=>!physicalIds.has(r.id)).map(r=>r.id);
    charge(root,city.roads.length+roads.length+actualRemoved.length);
    if(actualRemoved.some(id=>!removed.has(id)||selected.has(id)))throw Error('Physical demolition membership mismatch');
    if(actualRemoved.length)candidates.unshift({mode:'physical-perimeter',outline:proposal.outline,fingerprint:saved.fingerprint,missingFrontageIds:[...frontage].filter(id=>!physicalIds.has(id)),actualRemoved});
   }
   for(const archive of candidates){
    if(!treasuryAllowsProjection(phase,archive.mode))continue;
   const mandatory=roads.filter(r=>!optionalIds.has(r.id)||frontage.has(r.id)),optional=eligible.filter(r=>!frontage.has(r.id));
   const kept=new Set(archive.mode==='physical-perimeter'?[]:archive.mode==='retain-all'?eligible.map(r=>r.id):[...eligible.filter(r=>frontage.has(r.id)).map(r=>r.id),...chooseRingConnections(nodes,mandatory,optional,root)]);
   const real=archive.mode==='physical-perimeter';
   const physical=real?{nodes,roads}:projectPhysicalGraph(nodes,roads.filter(r=>!optionalIds.has(r.id)||kept.has(r.id)).map(r=>{if(!kept.has(r.id))return r;const {boundary,...rest}=r;return rest;}),root);
   if(sha(physical)!==archive.fingerprint)throw Error('Physical fingerprint mismatch');
   const g=oracle(physical,root);if(!g.valid||g.components.length!==1)throw Error('Physical graph invalid');
   const ids=new Set(physical.roads.map(r=>r.id));
   for(const axis of (real?['physical']:['x','y'])){
    const remaining=root.snapshot();if(fresh&&(!remaining.remainingWork||!remaining.remainingExpansions))return finish('budget-refused','root');
    const {trial,preparation:b,allocation}=createP7BoundaryTrialBudget(root,structuralTrialWork,{physical:real,fresh,landAllocation,experimentalTreasury});
    const t={strategy:saved.strategy,axis,routeSpatial:[],...(unification?{projection:archive.mode}:{}),status:'refused',reason:null,physicalFingerprint:archive.fingerprint,missingFrontageIds:archive.missingFrontageIds,...(structuralTrialWork!==4000000?{budgetAllocation:allocation}:{})};trials.push(t);
    const clearanceMemo=treasuryEfficiency&&real?createUrbanParcelClearanceMemo():null;
    const failedMemo=landLiberation&&real?createFailedParcelProposalMemo():null;
    const localGeometryMemo=wholeLandReuse&&real?createUnifiedLocalGeometryMemo():null;
    const landProfile=failedMemo?{passes:0,work:0,stages:{}}:null;
    const record=(name,work)=>{if(landProfile)landProfile.stages[name]=(landProfile.stages[name]??0)+work;};
    const measured=(name,fn)=>{if(!landProfile)return fn();const start=b.snapshot().work;try{return fn();}finally{record(name,b.snapshot().work-start);}};
    try{
     b.expand();
     if(real)t.roadDemolition={status:'independently-verified-graph-only',retired:archive.actualRemoved,added:physical.roads.filter(r=>!original.has(r.id)).map(r=>r.id)};
     const arr=real?{...physical,virtualIds:[],seams:[],ring:archive.outline}:virtualArrangement(physical,archive.outline,axis,b);
     if(arr.reason){t.reason=arr.reason;continue;}
     const vg=buildGraph({nodes:arr.nodes,roads:arr.roads},b),independent=oracle({nodes:arr.nodes,roads:arr.roads},b);
     if(!equal(shape(vg),shape(independent)))throw Error('Arrangement verifier mismatch');
     t.virtualEdges=arr.virtualIds.length;t.seams=arr.seams;t.arrangementFingerprint=sha({nodes:arr.nodes,roads:arr.roads});
     if(!vg.valid){t.reason='arrangement-graph-invalid';t.issues=vg.issues.map(i=>i.code);continue;}
     const extraction=extractP6BudgetedDryFaces(vg,{...city,survey:{...city.survey,boundary:archive.outline}},b);
     t.coverage=extraction.coverage;t.faceCount=extraction.faces.length;
     if(!extraction.valid){t.reason='face-extraction-refused';t.issues=extraction.issues.map(i=>i.code);continue;}
     const virtual=new Set(arr.virtualIds),oldNodes=new Map(city.nodes.map(n=>[n.id,n]));
     if(arr.virtualIds.some(id=>ids.has(id))||physical.roads.some(r=>virtual.has(r.id)))throw Error('Virtual physical identity overlap');
     const plaza=extraction.faces.find(f=>f.kind==='plaza'),oldPlaza=city.plaza.vertices.map(id=>oldNodes.get(id));
     if(!plaza||!closeArea(plaza.area,area(oldPlaza))||!closeArea(roadFaceOverlapArea(oldPlaza,plaza.polygon,n=>b.spend(n??1)),area(oldPlaza))){t.reason='plaza-change-held';continue;}
     t.faces=extraction.faces.filter(f=>f.kind==='block').map(f=>({key:f.key,area:f.area,physicalRoadIds:f.roadIds.filter(id=>ids.has(id)),virtualEdgeIds:f.roadIds.filter(id=>virtual.has(id))}));
     if(t.faces.some(f=>f.physicalRoadIds.some(id=>virtual.has(id))))throw Error('Virtual frontage leak');
     t.noPhysicalFrontage=t.faces.filter(f=>!f.physicalRoadIds.length).length;
     // The exact existing Schema 11 predicate needs only valid extraction.
     // Run it before polygon ancestry; no lineage or land witness is claimed.
     const blocker=schema11Screen===true?schema11VirtualFaceBlocker(extraction,virtual,b):null;
     if(blocker){
      t.status='arrangement-only';t.schema11Preflight=blocker;
      t.schema11Gate='virtual-face-edges';t.reason='schema11-virtual-face-edges';continue;
     }
     const ancestry=measureBlockAncestry(city,extraction.faces,b);
     t.lineage=ancestry;
     if(!ancestry.valid){t.reason=ancestry.reason;continue;}
     const growth=area(archive.outline)-area(city.survey.boundary);
     if(!closeArea(ancestry.newArea,growth)){t.reason='new-land-area-mismatch';continue;}
     t.status='arrangement-and-lineage-only';t.reason=null;t.newArea=growth;t.outline=archive.outline;
     if(real&&structuralTransport===true){
      t.structuralTransport=prepareP7StructuralTransport(project,context.operation,physical,{physicalFingerprint:archive.fingerprint,outline:archive.outline,retiredRoads:archive.actualRemoved,retiredNodes:[...retired],reclassified:[...reclass]},b);
     }
     if(real&&structuralBlocks===true)t.structuralBlocks=reconstructP7Blocks(project,t.structuralTransport,extraction,ancestry,b,{generatedRedistricting});
     // In the scored opt-in path, do not spend land work on a refused storage
     // structure. This remains a refusal, not permission to demolish owners.
     if(real&&structuralVerification===true&&t.structuralBlocks.status!=='blocks-reconstructed'){t.reason=t.structuralBlocks.reason;continue;}
     // Batch B: all land arms assemble this same block plan. A disconnected
     // assigned district cannot become connected by changing only its land.
     // Refuse this physical candidate, not the operation or other candidates.
     if(real&&fresh&&freshExactIntentPreparation(root)&&structuralVerification===true){
      const start=b.snapshot().work;
      const proof=p7DistrictConnectivityBlocker(city,t.structuralBlocks,b);
      t.districtPreflight={work:b.snapshot().work-start,proof};
      if(proof){t.reason=proof.reason;continue;}
     }
     let landSource=city,regionalFallback=null;const acceptedRetirements=[];
     if(dependentDemolition===true){
      const retirement=prepareDependentRetirement(project,physical,real?archive.actualRemoved:[...removed],b,{approved:true});
      t.dependentRetirement=retirement.plan;
      if(!retirement.city){t.reason=retirement.plan.status;continue;}
      landSource=retirement.city;acceptedRetirements.push(retirement.plan);
     }
     if(terminalFrontage===true){
      const adapt=(sourceCity,target,collect=false)=>{
       const start=landProfile?b.snapshot().work:0;
       if(landProfile)landProfile.passes++;
       try{
       target.terminalFrontage=measured('terminal-frontage',()=>observeTerminalFrontage(sourceCity,physical,extraction,ancestry,virtual,g,b));
       if(terminalAdaptation===true)target.terminalAdaptation=measured('terminal-parcels',()=>observeTerminalParcelAdaptation(sourceCity,physical,extraction,ancestry,virtual,target.terminalFrontage,b));
       if(terminalBuildingAdaptation===true)target.terminalBuildingAdaptation=measured('terminal-buildings',()=>observeTerminalBuildingAdaptation(sourceCity,physical,extraction,virtual,target.terminalAdaptation,b));
       if(combinedFrontage===true)target.combinedFrontage=observeUrbanRenewal(sourceCity,physical,extraction,ancestry,virtual,b,{optimize:optimizedFrontage,clearanceMemo,failedMemo,onStage:landProfile?record:null,terminal:{baseline:target.terminalFrontage,adaptation:target.terminalAdaptation,roadIds:g.terminalRoadIds??[],geometry:terminalFrontageGeometry,segmentInFace},complete:wholeLand?(w)=>measured('whole-land',()=>assembleUnifiedLand(sourceCity,physical,arr,extraction,ancestry,virtual,g,w,b,{terminalGeometry:terminalFrontageGeometry,segmentInFace,collectAdaptationFailures:collect,repairWholeRoutes,retainLand:real&&structuralBlocks===true,localGeometryMemo,coordinatedFailureCensus:coordinatedFailureCensus&&real})):null});
       }finally{if(landProfile)landProfile.work+=b.snapshot().work-start;}
      };
      const runReconstruction=(early,field,initialReason)=>{
       const start=early.snapshot();
       const diagnostic=t[field]={status:'started',initialReason,allowance:start.remainingWork,expansionAllowance:start.remainingExpansions};
       try{
        const regional=prepareDependentRetirement({...project,city:landSource},physical,archive.actualRemoved,early,{approved:true,regionalClearance:true,expandedRegionalClearance:true});
        diagnostic.clearance={status:regional.plan.status,groups:regional.plan.groups.length,held:regional.plan.held??[],blocks:regional.plan.regionalBlocks??[],seedBlocks:regional.plan.seedRegionalBlocks??[]};
        diagnostic.status=regional.plan.status;
        if(regional.plan.status==='retirement-verified-on-source'){
         const basePlans=[...acceptedRetirements,regional.plan];
         const rebuilt=prepareP7RegionalRegeneration(project,t.structuralTransport,t.structuralBlocks,regional.city,basePlans,early,{approved:true,spatialRoutes:true,onSpatial:p=>t.routeSpatial.push(p)});
         diagnostic.status=rebuilt.status;diagnostic.reason=rebuilt.reason??null;
         if(rebuilt.status==='land-reassigned'){
          const additions=rebuilt.additionalRetirements??[],plans=[...basePlans,...additions];
          const assembled=assembleP7StructuralCity(project,t.structuralTransport,t.structuralBlocks,rebuilt,plans,early);
          const before=trial.snapshot();
          const checked=verifyP7StructuralCity(project,context.operation,t.structuralTransport,t.structuralBlocks,rebuilt,assembled,plans,early,{retainedTerminalFrontage,regionalRegeneration:true,expandedRegionalClearance:true});
          diagnostic.status=checked.status;diagnostic.reason=checked.reason??null;diagnostic.detail=checked.detail??null;
          if(checked.status==='verified-detached-structural-city'){
           t.structuralLand=rebuilt;t.structuralAssembly=assembled;t.structuralVerification=checked;t.reason=null;
           t.verificationStart=before;t.verificationEnd=trial.snapshot();
           t.regionalClearance={...diagnostic.clearance,result:{status:checked.status,reason:null}};
           t.regionalRegeneration={status:rebuilt.status,reason:null,added:Object.fromEntries(Object.entries(rebuilt.regeneration.added).map(([k,v])=>[k,v.length])),strandedRetired:additions.filter(p=>p.regenerationStranded===true).reduce((n,p)=>n+p.groups.length,0),accessRetired:additions.filter(p=>p.regenerationAccess===true).reduce((n,p)=>n+p.groups.length,0),repairedSurvivors:rebuilt.regeneration.repairedSurvivors,rejectedStreet:rebuilt.regeneration.rejectedStreet,rejectedAccess:rebuilt.regeneration.rejectedAccess,streetRetired:additions.flatMap(p=>p.groups).filter(g=>g.adaptationFailures?.includes('property-road-clearance')).length,verification:{status:checked.status,reason:null,detail:null}};
          }
         }
        }
       }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;diagnostic.status='budget-refused';diagnostic.reason=e.resource;}
       finally{diagnostic.stats=early.snapshot();}
      };
      const first=reconstructionFirst&&real&&archive.actualRemoved.length&&t.structuralBlocks?.status==='blocks-reconstructed'?createP7FirstReconstructionBudget(b,structuralTrialWork,{enabled:true,experimentalTreasury}):null;
      if(first)runReconstruction(first,'firstReconstruction',null);
      if(t.structuralVerification?.status!=='verified-detached-structural-city'){
      adapt(landSource,t,adaptationDemolition);
      const initial=t.combinedFrontage?.completeCandidate;
      // D-03/D-04: generated neighbours of a genuinely removed physical
      // block edge are disposable under the existing regional permission.
      // On an actual obstruction, offer regeneration before repeated retries.
      // Hold authored, opaque, hard and unrelated records using the existing
      // retirement and independent verification contracts. An unsuccessful
      // branch cannot modify the source or consume the full fallback budget.
      const early=regionalRegeneration&&real&&archive.actualRemoved.length&&t.structuralBlocks?.status==='blocks-reconstructed'?createP7EarlyReconstructionBudget(b,initial,structuralTrialWork,experimentalTreasury):null;
      if(early)runReconstruction(early,'earlyReconstruction',initial.reason??null);
      if(t.structuralVerification?.status!=='verified-detached-structural-city'){
      if(repeatedAdaptationDemolition===true&&initial?.status!=='complete-detached-land-witness'){
       const replay=retryDependentAdaptation({...project,city:landSource},physical,real?archive.actualRemoved:[...removed],b,t.combinedFrontage,adapt);
       t.adaptationRetry={status:replay.status,reason:replay.reason,initialStatus:initial?.status??null,initialReason:initial?.reason??null,rounds:replay.rounds,finalStatus:replay.finalStatus,finalLandStatus:replay.finalLandStatus,finalLandReason:replay.finalLandReason};
       if(replay.status==='complete-detached-land-witness'){
        acceptedRetirements.push(...replay.plans);
        t.combinedFrontage=replay.target.combinedFrontage;t.terminalFrontage=replay.target.terminalFrontage;t.terminalAdaptation=replay.target.terminalAdaptation;
        if(terminalBuildingAdaptation===true)t.terminalBuildingAdaptation=replay.target.terminalBuildingAdaptation;
       }else if(replay.status==='budget-refused')t.reason='budget-exhausted:'+replay.reason;
       else t.reason=replay.finalLandReason??replay.reason;
      }else if(adaptationDemolition===true&&t.combinedFrontage?.status==='local-witnesses-observed'&&['land-refused','assembly-refused'].includes(initial?.status)&&initial.adaptationFailures?.length){
       t.adaptationRetry={status:'started',initialStatus:initial.status,initialReason:initial.reason,failures:initial.adaptationFailures};
       try{
        const reduction=prepareDependentRetirement({...project,city:landSource},physical,real?archive.actualRemoved:[...removed],b,{approved:true,adaptationDemolition:true,adaptationFailures:initial.adaptationFailures});
        t.adaptationRetry.plan=reduction.plan;
        if(reduction.plan.status==='retirement-verified-on-source'){
         const retry={};adapt(reduction.city,retry,true);
         const complete=retry.combinedFrontage?.completeCandidate;
         t.adaptationRetry.status=complete?.status==='complete-detached-land-witness'?'complete-detached-land-witness':'retry-refused';
         t.adaptationRetry.result={status:retry.combinedFrontage?.status??null,reason:retry.combinedFrontage?.reason??null,complete:complete??null};
         if(complete?.status==='complete-detached-land-witness'){
          acceptedRetirements.push(reduction.plan);
          t.combinedFrontage=retry.combinedFrontage;t.terminalFrontage=retry.terminalFrontage;t.terminalAdaptation=retry.terminalAdaptation;
          if(terminalBuildingAdaptation===true)t.terminalBuildingAdaptation=retry.terminalBuildingAdaptation;
         }
        }else t.adaptationRetry.status=reduction.plan.status;
       }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t.adaptationRetry.status='budget-refused';t.adaptationRetry.reason=e.resource;}
      }
      // Keep qualified preservation/retry paths first. Only a failed land
      // witness on independently verified physical demolition may clear a region.
      if(regionalLandClearance&&real&&t.structuralBlocks?.status==='blocks-reconstructed'&&t.combinedFrontage?.completeCandidate?.status!=='complete-detached-land-witness'&&t.adaptationRetry?.status!=='budget-refused'&&b.snapshot().remainingWork&&b.snapshot().remainingExpansions){
       const regional=prepareDependentRetirement({...project,city:landSource},physical,archive.actualRemoved,b,{approved:true,regionalClearance:true});
       t.regionalClearance={status:regional.plan.status,blocks:regional.plan.regionalBlocks??[],groups:regional.plan.groups.length,held:regional.plan.held??[],result:null};
       if(regional.plan.status==='retirement-verified-on-source'){
        if(regionalRegeneration)regionalFallback={city:regional.city,plans:[...acceptedRetirements,regional.plan]};
        const retry={};adapt(regional.city,retry,true);
        const complete=retry.combinedFrontage?.completeCandidate;
        t.regionalClearance.result={status:complete?.status??null,reason:complete?.reason??retry.combinedFrontage?.reason??null};
        if(complete?.status==='complete-detached-land-witness'){
         acceptedRetirements.push(regional.plan);
         t.combinedFrontage=retry.combinedFrontage;t.terminalFrontage=retry.terminalFrontage;t.terminalAdaptation=retry.terminalAdaptation;
         if(terminalBuildingAdaptation===true)t.terminalBuildingAdaptation=retry.terminalBuildingAdaptation;
         t.reason=null;
        }
       }
      }
      if(real&&structuralBlocks===true){const complete=t.combinedFrontage?.completeCandidate;t.structuralLand=reassignP7Land(t.structuralBlocks,complete?.detachedLand,complete,b,project);
       if(structuralAssembly===true)t.structuralAssembly=assembleP7StructuralCity(project,t.structuralTransport,t.structuralBlocks,t.structuralLand,acceptedRetirements,b);
       if(structuralVerification===true){
        const before=trial.snapshot();
        if(structuralTrialWork!==4000000)t.verificationStart=before;
        try{t.structuralVerification=verifyP7StructuralCity(project,context.operation,t.structuralTransport,t.structuralBlocks,t.structuralLand,t.structuralAssembly,acceptedRetirements,trial,{retainedTerminalFrontage});}
        finally{if(structuralTrialWork!==4000000)t.verificationEnd=trial.snapshot();}
        if(regionalFallback&&t.structuralAssembly?.status!=='structural-city-assembled'&&t.structuralVerification?.status!=='verified-detached-structural-city'&&b.snapshot().remainingWork&&b.snapshot().remainingExpansions){
         try{
         const rebuilt=prepareP7RegionalRegeneration(project,t.structuralTransport,t.structuralBlocks,regionalFallback.city,regionalFallback.plans,b,{approved:true,spatialRoutes:true,onSpatial:p=>t.routeSpatial.push(p)});
         t.regionalRegeneration={status:rebuilt.status,reason:rebuilt.reason??null,added:rebuilt.regeneration?Object.fromEntries(Object.entries(rebuilt.regeneration.added).map(([k,v])=>[k,v.length])):null};
         if(rebuilt.status==='land-reassigned'){
          const additions=rebuilt.additionalRetirements??[];
          const reconstructionPlans=[...regionalFallback.plans,...additions];
          t.regionalRegeneration.strandedRetired=additions.filter(p=>p.regenerationStranded===true).reduce((n,p)=>n+p.groups.length,0);
          t.regionalRegeneration.accessRetired=additions.filter(p=>p.regenerationAccess===true).reduce((n,p)=>n+p.groups.length,0);
          t.regionalRegeneration.repairedSurvivors=rebuilt.regeneration.repairedSurvivors;
          t.regionalRegeneration.rejectedStreet=rebuilt.regeneration.rejectedStreet;
          t.regionalRegeneration.rejectedAccess=rebuilt.regeneration.rejectedAccess;
          t.regionalRegeneration.streetRetired=additions.flatMap(p=>p.groups).filter(g=>g.adaptationFailures?.includes('property-road-clearance')).length;
          const assembled=assembleP7StructuralCity(project,t.structuralTransport,t.structuralBlocks,rebuilt,reconstructionPlans,b);
          const checked=verifyP7StructuralCity(project,context.operation,t.structuralTransport,t.structuralBlocks,rebuilt,assembled,reconstructionPlans,trial,{retainedTerminalFrontage,regionalRegeneration:true});
          t.regionalRegeneration.verification={status:checked.status,reason:checked.reason??null,detail:checked.detail??null};
          t.verificationEnd=trial.snapshot();
          if(checked.status==='verified-detached-structural-city'){t.structuralLand=rebuilt;t.structuralAssembly=assembled;t.structuralVerification=checked;t.reason=null;}
         }
         }finally{t.verificationEnd=trial.snapshot();}
        }
       }
      }
      } // fall back to the unchanged late portfolio only without an early verified city
      } // adaptation fallback after an unsuccessful reconstruction-first attempt
     }else if(frontageContinuity===true){
      t.frontageContinuity=measureFrontageContinuity(city,physical,extraction,ancestry,virtual,g,context.operation,b);
     }else if(unification===true){
      t.unified=verifyUnifiedLand(city,city,physical,arr,extraction,ancestry,virtual,g,b);
      // Missing physical references cannot be solved by the same-frontage
      // P6 solver. Keep earlier local evidence rather than waste this arm.
      if(t.unified.status==='land-refused'&&t.unified.reason!=='missing-physical-frontage'&&t.unified.dualVerified){
       t.urbanRenewal=observeUrbanRenewal(city,physical,extraction,ancestry,virtual,b,{complete:(w)=>assembleUnifiedLand(city,physical,arr,extraction,ancestry,virtual,g,w,b)});
      }
     }else if(urbanRenewal===true)t.urbanRenewal=observeUrbanRenewal(city,physical,extraction,ancestry,virtual,b);
    }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;t.reason='budget-exhausted:'+e.resource;}
    finally{t.stats=trial.snapshot();if(clearanceMemo)t.clearanceMemo=clearanceMemo.snapshot();if(localGeometryMemo)t.wholeMemo=localGeometryMemo.snapshot();if(failedMemo){t.failedMemo=failedMemo.snapshot();t.landProfile=landProfile;}}
    if(t.structuralVerification?.status==='verified-detached-structural-city')return finish('verified-detached-structural-city');
   }
   }
   }
  }
  return finish('measured');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}


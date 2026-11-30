import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {boundaryCorpus,fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {p7TournamentLock,materializeP7TournamentCase} from './ares-p7-tournament-lock.mjs';
import {isFreshBoundaryId,materializeFreshBoundaryCase,freshStageBudget,freshPrior,freshGraphMemo,freshExactIntentPreparation} from './ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {measureBoundaryAnchorRelaxation} from './ares-p7-boundary-anchor-relax.mjs';
import {measureHistoricalEnvelope} from './ares-p7-border-broadening-historical.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
import {treasuryRootLimits,treasuryTrialExpansions,EXPERIMENTAL_TRIAL_WORK} from './ares-p7-treasury-tiers.mjs';
import {runOperationNewLands} from './ares-p7-operation-new-lands.mjs';
export {virtualArrangement,measureBlockAncestry,createP7BoundaryTrialBudget,createP7EarlyReconstructionBudget} from './ares-p7-operation-new-lands.mjs';
const sha=x=>createHash('sha256').update(aresReplayJson(x)).digest('hex');
function read(m,kind,identity){
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-'+kind+'-'+identity.run+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==identity.source||e.runId!==identity.run||e.completenessJob!==identity.job)throw Error('Connector archive identity mismatch.');
 return e;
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
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits});
 const loadPrior=name=>{
  if(name==='retention')return freshPrior(root,id,measurePerimeterRetention);
  if(name==='reclaim')return freshPrior(root,id,measureBoundaryReclaim);
  if(name==='anchor')return freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true});
  if(name==='reconstruction')return freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true,looseyGooseyMode:'combined',relaxAdditionalProtections:true,...(roadLiberation?{roadLiberation:true,...(royalReconstruction?{royalReconstruction:true}:{})}:{})});
  throw Error('Unknown New Lands prior stage');
 };
 const loadArchivedPriors=()=>{
  let retention,outline,base,combined;
  const readRow=(kind,identity)=>{const r=read(m,kind,identity).rows.find(x=>x.id===id);if(!r||r.source!==source)throw Error('Archived row source mismatch');return r;};
  retention=readRow('retention',{source:'c9eb95364a2bce35d2212e91b509ab6f1ed67530',run:46219162203,job:141210172717});
  outline=readRow('reclaim',{source:'bc14912f739c35578f9a3cab20b4b57586e2f7c1',run:46218274902,job:141207582663});
  base=readRow('anchor-relax',{source:'e1d2c6867ab59594177cff705da6c3aabc85b88d',run:46222381063,job:141220112185});
  const final=readRow('loosey-goosey',{source:'2dc4523f800f36fd28a50da2b025444c594de7af',run:46223135323,job:141222505004});
  if([retention,outline,base].some(r=>r.authority!=='none'||r.delta!==null||r.status!=='measured'))throw Error('Historical authority mismatch');
  combined=final.results.find(r=>r.mode==='combined');if(combined?.status!=='measured')throw Error('Combined archive missing');

  return {retention,outline,base,combined};
 };
 const loadEnvelope=async()=>{
  if(fresh)return freshPrior(root,id,measureHistoricalEnvelope,roadLiberation?{roadLiberation:true,...(royalReconstruction?{royalReconstruction:true}:{})}:{});
  let incumbent;
    const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-historical-envelope-46227844590-'+m+'.json',import.meta.url),'utf8'));
    if(ev.version!==1||ev.source!=='b1dad3252885daddc373a91ff88b484c2cf42756'||ev.runId!==46227844590||ev.completenessJob!==141237142211)throw Error('BB05B archive identity mismatch');
    incumbent=ev.rows.find(r=>r.id===id);
    if(!incumbent||incumbent.source!==source||incumbent.status!=='measured'||incumbent.authority!=='none'||incumbent.delta!==null)throw Error('BB05B case mismatch');

  return incumbent;
 };
 return runOperationNewLands({id,fresh,control,input,source,root,loadPrior,loadArchivedPriors,loadEnvelope},{research,urbanRenewal,unification,frontageContinuity,terminalFrontage,terminalAdaptation,terminalBuildingAdaptation,combinedFrontage,optimizedFrontage,wholeLand,dependentDemolition,adaptationDemolition,repairWholeRoutes,schema11Screen,physicalDemolitionBridge,structuralTransport,structuralBlocks,structuralAssembly,structuralVerification,generatedRedistricting,repeatedAdaptationDemolition,structuralTrialWork,retainedTerminalFrontage,treasuryReform,treasuryEfficiency,landLiberation,landAllocation,wholeLandReuse,coordinatedFailureCensus,roadLiberation,royalReconstruction,regionalLandClearance,regionalRegeneration,experimentalTreasury,profileTreasury,reconstructionFirst,structuralCandidatesOnly});
}

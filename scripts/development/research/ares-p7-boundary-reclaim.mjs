// Historical boundary reclaim adapter: recipe admission and prior-result
// dispatch only; operation computation remains separately reusable.
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {readFileSync} from 'node:fs';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {admitBoundaryResearchSource} from './ares-p7-boundary-admission.mjs';
import {isFreshBoundaryId,freshStageBudget,freshPrior,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryExpansion} from './ares-p7-boundary-expansion.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {sha,runOperationBoundaryReclaim} from './ares-p7-operation-boundary-reclaim.mjs';
export {reclaimOutlineArcs} from './ares-p7-operation-boundary-reclaim.mjs';
const limits={work:64000000,stateExpansions:262144};
export async function measureBoundaryReclaim(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const admitted=admitBoundaryResearchSource(id,{fresh,consent:research===true,parent,sha,collection:'proposals',sourceMismatch:'Expansion source mismatch.'});
 if(admitted.refusal)return admitted.refusal;
 const {m,control,input,project,context,city,before}=admitted;
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),proposals=[];
 let exact=null,prior=null,previous=null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Expansion source mutated.');return riFreeze({id,source:before,status,reason,control,authority:'none',delta:null,exact,prior,previous,proposals,stats:root.snapshot()});};
 try{
  if(fresh){
   const earlier=await freshPrior(root,id,measureBoundaryExpansion);
   if(earlier.source!==before||earlier.authority!=='none'||earlier.delta!==null)throw Error('Fresh expansion source mismatch.');
   if(earlier.status!=='measured')return finish(earlier.status,earlier.reason);
   prior=earlier.prior;
   previous=earlier.proposals.map(p=>({strategy:p.strategy,status:p.status,area:p.addedAreaRatio,off:p.perimeterRoadsOffNewOutline.length}));
  }else{
  const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-fixed-46217372285-'+m+'.json',import.meta.url),'utf8'));
  if(evidence.version!==1||evidence.source!=='cec8ddc461286ef5f843c4578729edf4c20a7cac'||evidence.runId!==46217372285||evidence.completenessJob!==141204745169)throw Error('Fixed-boundary evidence mismatch.');
  const row=evidence.rows.find(r=>r.id===id);
  if(!row||row.source!==before||row.authority!=='none'||row.delta!==null||row.status!=='measured')throw Error('Fixed-boundary source evidence mismatch.');
  prior={fraction:row.trials.find(t=>t.verifiedGraph)?.fraction??0,geometryFraction:row.geometry.maxTestedFraction};
  const expansion=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-expansion-46217764510-'+m+'.json',import.meta.url),'utf8'));
  if(expansion.version!==1||expansion.source!=='1cb1055040fa369b37f0b809702b445f47270ec2'||expansion.runId!==46217764510||expansion.completenessJob!==141205936837)throw Error('Expansion archive identity mismatch.');
  const earlier=expansion.rows.find(r=>r.id===id);
  if(!earlier||earlier.source!==before||earlier.authority!=='none'||earlier.delta!==null)throw Error('Expansion archive source mismatch.');
  previous=earlier.proposals.map(p=>({strategy:p.strategy,status:p.status,area:p.addedAreaRatio,off:p.perimeterRoadsOffNewOutline.length}));
  }
  return runOperationBoundaryReclaim({city,context,root,fresh,buildGraph,finish,proposals,recordExact:value=>{exact=value;}});
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


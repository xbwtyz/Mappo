// Historical boundary expansion adapter: recipe admission and prior-result
// dispatch only; operation computation remains separately reusable.
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {readFileSync} from 'node:fs';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {admitBoundaryResearchSource} from './ares-p7-boundary-admission.mjs';
import {isFreshBoundaryId,freshStageBudget,freshPrior,freshExactIntentPreparation,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measureFixedBoundary} from './ares-p7-boundary-fixed.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {sha,runOperationBoundaryExpansion} from './ares-p7-operation-boundary-expansion.mjs';
export {envelope,localOutwardExtension} from './ares-p7-operation-boundary-expansion.mjs';
const limits={work:64000000,stateExpansions:262144};
export async function measureBoundaryExpansion(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const admitted=admitBoundaryResearchSource(id,{fresh,consent:research===true,parent,sha,collection:'proposals',sourceMismatch:'Expansion source mismatch.'});
 if(admitted.refusal)return admitted.refusal;
 const {m,control,input,project,context,city,before}=admitted;
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),proposals=[];
 let exact=null,prior=null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Expansion source mutated.');return riFreeze({id,source:before,status,reason,control,authority:'none',delta:null,exact,prior,proposals,stats:root.snapshot()});};
 try{
  if(fresh){
   if(freshExactIntentPreparation(root)){
    // These fractional-movement diagnostics are not consumed by any exact
    // expansion/reclaim/reconstruction decision. Do not report zero as a
    // measured result; standalone diagnostics retain their original path.
    prior={status:'not-requested',reason:'exact-intent-preparation',fraction:null,geometryFraction:null};
   }else{
   const row=await freshPrior(root,id,measureFixedBoundary);
   if(row.source!==before||row.authority!=='none'||row.delta!==null)throw Error('Fresh fixed-boundary source mismatch.');
   if(row.status!=='measured')return finish(row.status,row.reason);
   prior={fraction:row.trials.find(t=>t.verifiedGraph)?.fraction??0,geometryFraction:row.geometry.maxTestedFraction};
   }
  }else{
  const evidence=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-fixed-46217372285-'+m+'.json',import.meta.url),'utf8'));
  if(evidence.version!==1||evidence.source!=='cec8ddc461286ef5f843c4578729edf4c20a7cac'||evidence.runId!==46217372285||evidence.completenessJob!==141204745169)throw Error('Fixed-boundary evidence mismatch.');
  const row=evidence.rows.find(r=>r.id===id);
  if(!row||row.source!==before||row.authority!=='none'||row.delta!==null||row.status!=='measured')throw Error('Fixed-boundary source evidence mismatch.');
  prior={fraction:row.trials.find(t=>t.verifiedGraph)?.fraction??0,geometryFraction:row.geometry.maxTestedFraction};
  }
  return runOperationBoundaryExpansion({city,context,root,fresh,buildGraph,finish,proposals,recordExact:value=>{exact=value;}});
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


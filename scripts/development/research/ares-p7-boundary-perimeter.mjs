// Historical boundary perimeter adapter: recipe admission and prior-result
// dispatch only; operation computation remains separately reusable.
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {readFileSync} from 'node:fs';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {admitBoundaryResearchSource} from './ares-p7-boundary-admission.mjs';
import {isFreshBoundaryId,freshStageBudget,freshPrior,freshBoundaryGeometryMemo,freshGraphMemo,freshSourceReferenceMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {sha,runOperationBoundaryPerimeter,segmentOnRing} from './ares-p7-operation-boundary-perimeter.mjs';
export {buildPerimeterRing} from './ares-p7-operation-boundary-perimeter.mjs';
const limits={work:64000000,stateExpansions:262144};
export async function measurePerimeterReconstruction(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const admitted=admitBoundaryResearchSource(id,{fresh,consent:research===true,parent,sha,collection:'trials',sourceMismatch:'Perimeter source mismatch.'});
 if(admitted.refusal)return admitted.refusal;
 const {m,control,input,project,context,city,before}=admitted;
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];let baseline=null;
 const sourceReferenceMemo=fresh?freshSourceReferenceMemo(root):null;
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const outlineMemo=fresh?freshBoundaryGeometryMemo(root):null;
 const outlineFits=(a,z,ring,b)=>outlineMemo?outlineMemo.check(fixedOutlineSegment,a,z,ring,b):fixedOutlineSegment(a,z,ring,b);
 const outlineOnRing=(a,z,ring,b)=>outlineMemo?outlineMemo.check(segmentOnRing,a,z,ring,b):segmentOnRing(a,z,ring,b);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Perimeter source mutated.');return riFreeze({id,source:before,control,status,reason,authority:'none',delta:null,baseline,trials,stats:root.snapshot()});};
 try{
  let prior;
  if(fresh){
   prior=await freshPrior(root,id,measureBoundaryReclaim);
   if(prior.source!==before||prior.authority!=='none'||prior.delta!==null)throw Error('Fresh reclaim source mismatch.');
   if(prior.status!=='measured')return finish(prior.status,prior.reason);
  }else{
  const ev=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-reclaim-46218274902-'+m+'.json',import.meta.url),'utf8'));
  if(ev.version!==1||ev.source!=='bc14912f739c35578f9a3cab20b4b57586e2f7c1'||ev.runId!==46218274902||ev.completenessJob!==141207582663)throw Error('Reclaim archive identity mismatch.');
   prior=ev.rows.find(r=>r.id===id);
  if(!prior||prior.source!==before||prior.authority!=='none'||prior.delta!==null||prior.status!=='measured')throw Error('Reclaim source evidence mismatch.');
  }
  return runOperationBoundaryPerimeter({city,context,root,fresh,buildGraph,finish,trials,outlineFits,outlineOnRing,prior,recordBaseline:value=>{baseline=value;},sourceReferenceMemo});
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


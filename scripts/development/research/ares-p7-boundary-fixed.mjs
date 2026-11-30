// BC01/02A — fixed-outline diagnostic and alternative movement research only.
import {admitBoundaryResearchSource} from './ares-p7-boundary-admission.mjs';
import {isFreshBoundaryId,freshStageBudget,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {createLareBudget} from '../../../src/core/reconciliation-budget.js';
import {sha,measureOperationFixedBoundary} from './ares-p7-operation-fixed-boundary.mjs';
export {boundaryCorpus} from './ares-p7-boundary-admission.mjs';
export {fixedOutlineSegment,perimeterViolations} from './ares-p7-operation-fixed-boundary.mjs';
const limit={work:64000000,stateExpansions:262144};
export async function measureFixedBoundary(id,{research=false,parent=null}={}){
 const fresh=isFreshBoundaryId(id);
 const admitted=admitBoundaryResearchSource(id,{fresh,consent:research===true,parent,sha,collection:'trials',sourceMismatch:'Boundary source mismatch.'});
 if(admitted.refusal)return admitted.refusal;
 const {m,control,input,project,context,city,before}=admitted;
 const root=fresh?freshStageBudget(limit,parent):createLareBudget(limit,{ceiling:limit});
 const graphMemo=fresh?freshGraphMemo(root):null;
 return measureOperationFixedBoundary({id,project,context,before,control,fresh,root,graphMemo});
}

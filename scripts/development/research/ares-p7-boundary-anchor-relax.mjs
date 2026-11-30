// Historical boundary anchor-relax adapter: recipe admission and prior-result
// dispatch only; operation computation remains separately reusable.
import {buildP7MemoGraph} from './ares-p7-graph-memo.mjs';
import {readFileSync} from 'node:fs';
import {fixedOutlineSegment,perimeterViolations} from './ares-p7-boundary-fixed.mjs';
import {admitBoundaryResearchSource} from './ares-p7-boundary-admission.mjs';
import {isFreshBoundaryId,freshStageBudget,freshPrior,freshBoundaryGeometryMemo,freshSourceReferenceMemo,freshGraphMemo} from './ares-p7-fresh-boundary-input.mjs';
import {measurePerimeterRetention} from './ares-p7-boundary-retention.mjs';
import {measureBoundaryReclaim} from './ares-p7-boundary-reclaim.mjs';
import {measurePerimeterReconnect} from './ares-p7-boundary-reconnect.mjs';
import {measurePerimeterInterior} from './ares-p7-boundary-interior.mjs';
import {measurePerimeterInteriorRepair} from './ares-p7-boundary-interior-repair.mjs';
import {measurePerimeterResidual} from './ares-p7-boundary-residual.mjs';
import {createLareBudget,LARE_PRESERVATION_LIMITS,LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
import {sha,runOperationBoundaryAnchorRelax,segmentOnRing,looseyGooseyModes} from './ares-p7-operation-boundary-anchor-relax.mjs';
export {searchRoadPair,regionalRetirableJunctions,reconstructConflictRegion,looseyGooseyModes} from './ares-p7-operation-boundary-anchor-relax.mjs';
const limits={work:64000000,stateExpansions:262144};
function read(m,kind,identity){
 const e=JSON.parse(readFileSync(new URL('../../../docs/research/evidence/p7-boundary-'+kind+'-'+identity.run+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==identity.source||e.runId!==identity.run||e.completenessJob!==identity.job)throw Error('Connector archive identity mismatch.');
 return e;
}
export async function measureBoundaryAnchorRelaxation(id,{research=false,relaxBoundaryAnchors=false,looseyGooseyMode=null,relaxAdditionalProtections=false,roadLiberation=false,royalReconstruction=false,parent=null}={}){
 if(looseyGooseyMode!==null&&(!looseyGooseyModes.includes(looseyGooseyMode)||relaxAdditionalProtections!==true))return {id,status:'permission-refused',authority:'none',delta:null,trials:[]};
 const extra=looseyGooseyMode!==null;
 const enabled=k=>looseyGooseyMode===k||looseyGooseyMode==='combined';
 const fresh=isFreshBoundaryId(id);
 if(royalReconstruction&&!roadLiberation)throw Error('Regional reconstruction requires the qualified Road Liberation path.');
 if(roadLiberation&&(!fresh||!extra||looseyGooseyMode!=='combined'||!research))throw Error('Road Liberation requires fresh combined detached research.');
 const admitted=admitBoundaryResearchSource(id,{fresh,consent:research===true&&relaxBoundaryAnchors===true,parent,sha,collection:'trials',sourceMismatch:'Connector source mismatch.'});
 if(admitted.refusal)return admitted.refusal;
 const {m,control,input,project,context,city,before}=admitted;
 const root=fresh?freshStageBudget(limits,parent):createLareBudget(limits,{ceiling:limits}),trials=[];
 const graphMemo=fresh?freshGraphMemo(root):null;
 const buildGraph=(city,budget)=>buildP7MemoGraph(city,budget,graphMemo);
 const sourceReferenceMemo=fresh?freshSourceReferenceMemo(root):null;
 const outlineMemo=fresh?freshBoundaryGeometryMemo(root):null;
 const outlineFits=(a,z,ring,b)=>outlineMemo?outlineMemo.check(fixedOutlineSegment,a,z,ring,b):fixedOutlineSegment(a,z,ring,b);
 const outlineOnRing=(a,z,ring,b)=>outlineMemo?outlineMemo.check(segmentOnRing,a,z,ring,b):segmentOnRing(a,z,ring,b);
 const finish=(status,reason=null)=>{if(sha(project)!==before)throw Error('Connector source mutated.');return riFreeze({id,source:before,control,status,reason,authority:'none',delta:null,trials,stats:root.snapshot()});};
 try{
  let old,outlineEvidence,reconnect,interior,repair,census,baseline;
  if(fresh){
   old=await freshPrior(root,id,measurePerimeterRetention);
   if(old.source!==before||old.authority!=='none'||old.delta!==null)throw Error('Fresh retention source mismatch.');
   if(old.status!=='measured')return finish(old.status,old.reason);
   outlineEvidence=await freshPrior(root,id,measureBoundaryReclaim);
   if(outlineEvidence.source!==before||outlineEvidence.authority!=='none'||outlineEvidence.delta!==null)throw Error('Fresh reclaim source mismatch.');
   if(outlineEvidence.status!=='measured')return finish(outlineEvidence.status,outlineEvidence.reason);
   reconnect=await freshPrior(root,id,measurePerimeterReconnect);
   if(reconnect.source!==before||reconnect.authority!=='none'||reconnect.delta!==null)throw Error('Fresh reconnect source mismatch.');
   if(reconnect.status!=='measured')return finish(reconnect.status,reconnect.reason);
   interior=await freshPrior(root,id,measurePerimeterInterior);
   if(interior.source!==before||interior.authority!=='none'||interior.delta!==null)throw Error('Fresh interior source mismatch.');
   if(interior.status!=='measured')return finish(interior.status,interior.reason);
   repair=await freshPrior(root,id,measurePerimeterInteriorRepair);
   if(repair.source!==before||repair.authority!=='none'||repair.delta!==null)throw Error('Fresh interior-repair source mismatch.');
   if(repair.status!=='measured')return finish(repair.status,repair.reason);
   census=await freshPrior(root,id,measurePerimeterResidual);
   if(census.source!==before||census.authority!=='none'||census.delta!==null)throw Error('Fresh residual source mismatch.');
   if(census.status!=='measured')return finish(census.status,census.reason);
   baseline=extra?await freshPrior(root,id,measureBoundaryAnchorRelaxation,{relaxBoundaryAnchors:true}):null;
   if(extra&&(baseline.source!==before||baseline.authority!=='none'||baseline.delta!==null))throw Error('Fresh anchor source mismatch.');
   if(extra&&baseline.status!=='measured')return finish(baseline.status,baseline.reason);
  }else{
   baseline=extra?read(m,'anchor-relax',{source:'e1d2c6867ab59594177cff705da6c3aabc85b88d',run:46222381063,job:141220112185}).rows.find(r=>r.id===id):null;
  if(extra&&(!baseline||baseline.source!==before||baseline.authority!=='none'||baseline.delta!==null||baseline.status!=='measured'))throw Error('BC03I baseline mismatch.');
   old=read(m,'retention',{source:'c9eb95364a2bce35d2212e91b509ab6f1ed67530',run:46219162203,job:141210172717}).rows.find(r=>r.id===id);
   outlineEvidence=read(m,'reclaim',{source:'bc14912f739c35578f9a3cab20b4b57586e2f7c1',run:46218274902,job:141207582663}).rows.find(r=>r.id===id);
   reconnect=read(m,'reconnect',{source:'8e14a4bfdb7cb803c2af551a38a60a2f4a9ce90f',run:46220382852,job:141213835694}).rows.find(r=>r.id===id);
   interior=read(m,'interior',{source:'a7abbb7f14c430ba008c1b8026b123714d305eb1',run:46221309997,job:141216732854}).rows.find(r=>r.id===id);
   repair=read(m,'interior-repair',{source:'a7e6988305956e44a7e50327ac64674fb411f6ef',run:46221541518,job:141217414580}).rows.find(r=>r.id===id);
   census=read(m,'residual',{source:'e848e9c831c4c69c947d2fc0b12862506182bf8f',run:46221864275,job:141218492394}).rows.find(r=>r.id===id);
  if([old,outlineEvidence,reconnect,interior,repair,census].some(r=>!r||r.source!==before||r.authority!=='none'||r.delta!==null||r.status!=='measured'))throw Error('Connector evidence mismatch.');
  }
  return runOperationBoundaryAnchorRelax({project,city,context,root,fresh,buildGraph,finish,trials,outlineFits,outlineOnRing,input,old,outlineEvidence,reconnect,sourceReferenceMemo,interior,repair,census,baseline,extra,enabled,looseyGooseyMode,roadLiberation,royalReconstruction});
 }catch(err){if(!(err instanceof LareBudgetExceeded))throw err;return finish('budget-refused',err.resource);}
}


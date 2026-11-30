// Composition of internally searched and independently audited road
// geometry with P6 land assembly. All arms share the supplied operation root.
// Generated authority is bound by the enclosing research adapter, never by
// external recovery requests. Topology identity changes remain diagnostic.
import {dispatchOperationRtre,dispatchOperationP5,operationChild} from './ares-p7-operation-road-dispatch.mjs';
import {buildP7OperationRoadCandidate} from './ares-p7-operation-road-records.mjs';
import {buildP5OperationRoadRecords} from './ares-p5-operation-road-records.mjs';
import {digestAresValue} from './ares-p7-operation-digest.mjs';
import {observeP6DryPipeline} from './ares-p6-budgeted-pipeline.mjs';
import {verifyAdaptiveAssembly} from './ares-p7-operation-adaptive-verification.mjs';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
import {riFreeze} from '../../../src/core/road-impact-model.js';
export async function qualifyOperationRoadLand(input,root,generated,kind){
 if(!['p4','p5'].includes(kind))throw Error('Invalid operation road composition arm');
 const {project,context,source}=input,op=context.operation;
 const b=operationChild(root);
 let stage='road-search',road=null,land=null;
 const finish=(reason,verified=null)=>riFreeze({id:context.sessionId,source,authority:'none',status:verified?'verified-detached-road-movement':'refused',
  stage,reason,road,land,landVerified:!!verified,delta:verified?.delta??null,counts:verified?.counts??null,witness:verified?{version:1,kind,source,operation:op,generated,road:kind==='p4'?road.search:road.construction,delta:verified.delta}:null,stats:b.snapshot()});
 try{
  const roadBudget=operationChild(b,{work:4000000,stateExpansions:16384});
  road=kind==='p4'?await dispatchOperationRtre(input,roadBudget,generated):await dispatchOperationP5(input,roadBudget,generated);
  if(road.source!==source||road.authority!=='none'||road.delta!==null)throw Error('Operation road admission mismatch');
  if(road.status!==(kind==='p4'?'geometry-verified':'verified'))return finish(road.reason??road.status);
  stage='road-binding';
  let records,audit,sameTopology=true;
  if(kind==='p4'){
   audit=road.audit;
   if(audit?.status!=='geometry-verified'||audit.sweptUnresolved!==0||!audit.p7RoadFingerprint)throw Error('Operation P4 audit mismatch');
   records=buildP7OperationRoadCandidate(project,op,road.search.adjustedWitness,b);
  }else{
   const a=road.audit;
   if(a?.source!==source||a.status!=='topology-final-verified'||a.reason!==null||a.sweptUnresolved.length||
    a.rotationDiagnostic.finalChanged!==0||!a.p6RoadFingerprint||!road.construction?.witness)throw Error('Operation P5 audit mismatch');
   records=buildP5OperationRoadRecords(project.city,road.construction.witness,b);
   audit={status:'geometry-verified',sweptUnresolved:0,p7RoadFingerprint:a.p6RoadFingerprint};
   sameTopology=a.contacts===0;
  }
  if(await digestAresValue(records,b)!==audit.p7RoadFingerprint)throw Error('Operation audited road fingerprint mismatch');
  stage='land-reconstruction';
  const result=observeP6DryPipeline(project.city,records,b,{collective:true,landscape:true,sameTopology,efficientStrict:true});
  land={diagnosticsComplete:result.diagnosticsComplete,reason:result.reason??null,assembly:result.assembly?.status??null,assemblyReason:result.assembly?.reason??null,unresolved:Array.isArray(result.relocationExtension?.unresolved)?[...result.relocationExtension.unresolved]:[]};
  if(!result.diagnosticsComplete)return finish(result.reason??'land-diagnostics-refused');
  if(result.assembly?.status!=='candidate-assembled')return finish(result.assembly?.reason??'missing-assembly');
  stage='independent-verification';
  if(!sameTopology)return finish('structural-topology-storage-gate-required');
  const checked=await verifyAdaptiveAssembly(project,op,result.assembly,audit,b);
  stage='complete';return finish(null,checked);
 }catch(e){
  if(e instanceof LareBudgetExceeded)return finish('budget-exhausted:'+e.resource);
  if(stage==='independent-verification')return finish(e.message);
  throw e;
 }
}

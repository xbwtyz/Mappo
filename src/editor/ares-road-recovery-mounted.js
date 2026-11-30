// Host-owned Roads recovery gate. Review binds the final allocated candidate;
// Apply consumes consent and independently replays before a single host commit.
import {aresReplayJson} from '../core/ares-diagnostic-replay.js';
import {ROAD_IMPACT_COLLECTIONS,riEqual,riFreeze} from '../core/road-impact-model.js';
import {copyJson,roundTripProjectDocument} from '../data/project-format.js';
import {prepareAresRoadCommitPlan} from './ares-road-commit-plan.js';
import {reconcileRoadWorkspace,reconcileRoadBoundaryWorkspace} from './road-workspace.js';
import {roadReconciliationPreviewB3} from '../core/road-inspection.js';
import {spatialRoadReviewSummary,spatialRoadReviewFingerprint} from '../core/spatial-recovery-review-summary.js';
import {createAresRecoveryWorkerClient} from './ares-recovery-worker-client.js';

function aresMountedChanges(before,after){
 const modified=[],retired=[],added=[],changed=[];
 for(const [collection,kind] of ROAD_IMPACT_COLLECTIONS){
  const a=new Map((before.city[collection]??[]).map(row=>[row.id,row]));
  const b=new Map((after.city[collection]??[]).map(row=>[row.id,row]));
  for(const [id,row] of a){
   if(!b.has(id)){retired.push({collection,id});changed.push({kind,id,fields:[]});}
   else if(!riEqual(row,b.get(id))){modified.push({collection,id});changed.push({kind,id,fields:[]});}
  }
  for(const id of b.keys())if(!a.has(id)){added.push({collection,id});changed.push({kind,id,fields:[]});}
 }
 return {modified,retired,added,changed};
}

export function createMountedAresRoadRecovery(host,readDraft,changed=()=>{},
 {makeClient=createAresRecoveryWorkerClient}={}){
 let task=null,sequence=0,disposed=false;
 const draftKey=d=>aresReplayJson({draftRevision:d.draftRevision,roadIds:d.roadIds,offset:d.offset,
  workspace:d.workspace,savedDistrictCount:d.savedDistrictCount});
 const bound=t=>{
  if(!t||task!==t||host.view()!==t.view)return false;
  const d=readDraft();
  try{return !!d&&draftKey(d)===t.draftKey;}catch{return false;}
 };
 const notify=()=>changed();
 const need=(ok,message)=>{if(!ok)throw Error(message);};
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const current=()=>bound(task)?task:null;
 const clear=()=>{
  const old=task;task=null;old?.client?.dispose();
 };
 const fail=(t,error)=>{
  if(!bound(t))return;
  t.client?.dispose();t.phase='error';t.message=String(error?.message??error);
  t.preview=null;t.geometry=null;t.authorization=null;t.evidence=null;notify();
 };
 const start=async({destruction=false,trialWork=16000000}={})=>{
  clear();
  if(disposed)throw Error('ARES mounted recovery disposed');
  if(typeof destruction!=='boolean'||![4000000,8000000,16000000].includes(trialWork))
   throw Error('Unsupported mounted ARES policy');
  const d=readDraft();if(!d)return false;
  const view=host.view();
  if(!Number.isSafeInteger(d.draftRevision)||!Number.isSafeInteger(view.context.revision)||
     typeof view.context.projectId!=='string'||!Array.isArray(d.roadIds)||!d.roadIds.length||
     !Number.isFinite(d.offset?.x)||!Number.isFinite(d.offset?.y))
   throw Error('Invalid mounted ARES draft');
  if(sequence===Number.MAX_SAFE_INTEGER)throw Error('ARES mounted session sequence exhausted');
  const input={version:1,research:true,operation:{sessionId:view.context.projectId+':ares:'+ ++sequence,
   revision:view.context.revision,selectedRoadIds:[...d.roadIds],offset:{...d.offset},permissions:{destruction}},
   budgetProfile:{trialWork,experimental:false}};
  const binding=riFreeze({projectJson:aresReplayJson(view.project),input});
  const t={view,draft:riFreeze(copyJson(d)),draftKey:draftKey(d),binding,client:null,phase:'searching',
   message:'Searching detached ARES recovery…',progress:null,preview:null,geometry:null,authorization:null,evidence:null};
  task=t;
  try{
   t.client=makeClient(()=>bound(t)?binding:null,{onProgress:p=>{
    if(bound(t)&&t.phase==='searching'){t.progress=p;notify();}
   }});
   notify();
   const found=await t.client.search();
   if(!bound(t))return false;
   if(!['verified-detached-road-movement','verified-detached-structural-city'].includes(found.result?.status)){
    t.phase='refused';t.message=found.result?.reason??'No verified detached recovery.';notify();return false;
   }
   t.phase='verifying';t.message='Independently replaying detached ARES recovery…';notify();
   const checked=await t.client.replay(found.resultJson);
   if(!bound(t))return false;
   const result=checked.result;
   if(result?.authority!=='none'||result.status!=='verified-detached-candidate'||!result.candidate||
      result.candidate.schemaVersion!==view.project.schemaVersion||
      !riEqual(result.counts,found.result.counts)){
    t.phase='refused';t.message=result?.reason??'Detached replay did not verify the candidate.';notify();return false;
   }
   // Review the final host allocation, never provisional research IDs.
   const plan=prepareAresRoadCommitPlan(view,result.candidate);
   const candidate=plan.candidate;
   if((candidate.id??candidate.city.id)!==(view.project.id??view.project.city.id))
    throw Error('Detached candidate project identity differs');
   const inventory=aresMountedChanges(view.project,candidate);
   if(!destruction&&(inventory.retired.length||inventory.added.length))
    throw Error('Unexpected detached membership change without destruction permission');
   const land=spatialRoadReviewSummary(view.project,candidate);
   const summary=riFreeze({...land,modified:inventory.modified,retired:inventory.retired,added:inventory.added,boundaryChanged:plan.boundaryChanged});
   const geometry=roadReconciliationPreviewB3(view.project,{candidateProject:candidate,
    validation:{project:'valid'},unresolved:[],changed:inventory.changed});
   // Bind the complete independently replayed snapshot, not only the
   // search witness or selected membership changes. Preserve signed zero.
   const candidateJson=aresReplayJson(candidate);
   const candidateFingerprint=await spatialRoadReviewFingerprint(candidateJson);
   if(!bound(t))return false;
   t.evidence=riFreeze({binding,resultJson:found.resultJson,candidateJson,candidateFingerprint,summary,plan});
   t.preview=riFreeze({authority:'none',candidate,summary,counts:result.counts,candidateFingerprint});
   t.geometry=riFreeze(geometry);t.phase='preview-ready';
   t.message='Review the exact host-allocated recovery changes before authorizing Apply.';notify();return true;
  }catch(error){fail(t,error);return false;}
  finally{t.client?.dispose();}
 };
 // Consent is a private, revocable, one-use review record. Keep the worker,
 // accepted view and evidence outside the public projection.
 const authorize=preview=>{
  const t=current();
  if(!t||t.phase!=='preview-ready'||!t.evidence||t.authorization||preview!==t.preview||
     preview.authority!=='none'||preview.candidateFingerprint!==t.evidence.candidateFingerprint||
     preview.summary!==t.evidence.summary)return false;
  t.authorization=Object.freeze({evidence:t.evidence,preview:t.preview});
  t.message='Exact recovery changes authorized. Apply will independently verify them again.';notify();return true;
 };
 const revoke=()=>{
  const t=current();if(!t?.authorization)return false;
  t.authorization=null;t.message='Review authorization revoked. Apply is not available.';notify();return true;
 };
 const apply=async()=>{
  const t=current();
  need(t?.phase==='preview-ready'&&t.authorization?.evidence===t.evidence&&
    t.authorization?.preview===t.preview,'Current exact ARES review authorization required.');
  const evidence=t.evidence;
  t.authorization=null;t.phase='applying';t.message='Independently verifying authorized ARES recovery…';
  let client;
  try{
   notify();
   need(bound(t),'Stale ARES recovery draft.');
   client=makeClient(()=>bound(t)?t.binding:null,{});
   t.client=client;
   const checked=await client.replay(evidence.resultJson);
   need(bound(t),'Accepted project or ARES draft changed during Apply.');
   const result=checked.result;
   need(result?.authority==='none'&&result.status==='verified-detached-candidate'&&
     riEqual(result.counts,t.preview.counts),'Fresh ARES replay refused or changed.');
   const plan=prepareAresRoadCommitPlan(t.view,result.candidate);
   need(riEqual(plan,evidence.plan)&&aresReplayJson(plan.candidate)===evidence.candidateJson,
     'Fresh host allocation differs from the authorized ARES candidate.');
   const original=t.view.project,candidate=plan.candidate;
   let workspace=reconcileRoadWorkspace(t.draft.workspace,original.city,candidate.city);
   workspace=reconcileRoadBoundaryWorkspace(workspace,original.city,candidate.city);
   need(same(t.draft.workspace.fortificationEditor?.history??[],workspace.fortificationEditor?.history??[]),
     'ARES recovery changed defense restoration history.');
   const transaction={family:'road',operation:'ares-road-recovery',label:'Apply ARES road recovery',
     targetIds:[...t.draft.roadIds]};
   const before=t.draft.workspace.districtEditor?.history??[],after=workspace.districtEditor?.history??[];
   if(!same(before,after)){
    const count=t.draft.savedDistrictCount;
    need(Number.isSafeInteger(count)&&count>=0&&count<=before.length&&after.length<=before.length,
      'Trusted district saved-history count required.');
    transaction.editorHistory={key:'districtEditor',before:{history:copyJson(before),savedCount:count},
      after:{history:copyJson(after),savedCount:Math.max(0,count-(before.length-after.length))}};
   }
   const canonical=roundTripProjectDocument(candidate,workspace);
   need(same(canonical.project,candidate)&&same(canonical.workspace,workspace),
     'ARES portable roundtrip changed the authorized result.');
   need(bound(t),'Stale ARES recovery draft before commitment.');
   const beforeJson=JSON.stringify(original),afterJson=JSON.stringify(candidate);
   const accepted=host.commit({requests:plan.landRequests,receipt:plan.landReceipt,
     aresCommit:{structuralRequests:plan.structuralRequests,structuralReceipt:plan.structuralReceipt},
     candidateCity:candidate.city,transaction,historyPolicy:'required',
     validateDomain:(a,b)=>bound(t)&&JSON.stringify(a)===beforeJson&&JSON.stringify(b)===afterJson});
   // The existing publication bridge reconciles the new view synchronously.
   // Do not notify the outgoing render alias after the host commits.
   if(task===t)task=null;
   return {...accepted,workspace:canonical.workspace,summary:evidence.summary};
  }catch(error){fail(t,error);throw error;}
  finally{client?.dispose();}
 };
 return Object.freeze({start,authorize,revoke,apply,get state(){
   const t=current();if(!t)return null;
   return Object.freeze({phase:t.phase,message:t.message,progress:t.progress,preview:t.preview,
    geometry:t.geometry,authorized:!!t.authorization});
  },
  get busy(){return ['searching','verifying','applying'].includes(current()?.phase);},
  cancel(){const had=!!task;clear();notify();return had;},
  invalidate(){clear();},dispose(){disposed=true;clear();}});
}

// Single explicit recovery mode. Each gate owns its consent; a missing
// or stale ARES preview must never borrow ordinary/SRE Apply.
export function createRoadRecoveryModes(spatial,ares){
 let mode='spatial';
 const invalidate=()=>{mode='spatial';ares.invalidate();spatial.invalidate();};
 const supportsAres=()=>{const p=spatial.policy.permissions;
  return !p.alternativeFrontage&&!p.uniformScaling&&!p.regeneration;};
 return Object.freeze({
  get mode(){return mode;},get policy(){return spatial.policy;},
  get state(){return mode==='ares'?ares.state:spatial.state;},
  get busy(){return mode==='ares'?ares.busy:spatial.busy;},
  get aresAllowed(){return supportsAres();},
  setPolicy(input){ares.invalidate();mode='spatial';spatial.setPolicy(input);},
  start(){if(mode==='ares'&&ares.busy)return false;ares.invalidate();mode='spatial';return spatial.start();},
  startAres(){if(!supportsAres()||spatial.busy||ares.busy)return false;
   ares.invalidate();spatial.cancel();mode='ares';
   return ares.start({destruction:spatial.policy.permissions.destruction,trialWork:16000000});},
  stop(){return mode==='ares'?false:spatial.stop();},
  resume(){return mode==='ares'?false:spatial.resume();},
  reviewBest(){return mode==='ares'?false:spatial.reviewBest();},
  authorizeAres(preview){return mode==='ares'&&ares.authorize(preview);},
  revokeAres(){return mode==='ares'&&ares.revoke();},
  cancel(){if(mode==='ares'){mode='spatial';return ares.cancel();}return spatial.cancel();},
  invalidate,
  async apply(){if(mode==='ares')return ares.apply();return spatial.apply();}
 });
}

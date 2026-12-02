import { NW_TRANSLATION_MAX } from './world-primitives.js';
// RE-15: one bounded, detached formation. Existing coordinated movement
// stages are independently verified; no intermediate state is published.
import {NwDiagnosticError} from './world-diagnostic.js';
import {nwGroupCanonicalSort} from './world-group-intent.js';
import {nwGeometryWorldPolygons} from './world-geometry.js';
import {nwChooseCoordinated,nwBuildCoordinated,nwVerifyCoordinatedDelta} from './world-coordinator.js';
import {nwCreateStructureMeter} from './world-structure.js';
export const NW_FORMATION_LIMIT=12;
export const NW_FORMATION_MODES=Object.freeze(['left','center-x','right','bottom','center-y','top','centers-x','centers-y','gaps-x','gaps-y']);
function nwFormationFail(s,code='INVALID_INPUT',ids=[]){throw new NwDiagnosticError(code,'Native formation: '+s,{affectedRecordIds:ids},'formation');}
const nwFormationEq=(a,b,m)=>{if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;};
export function nwNormalizeFormation(q,m=nwCreateStructureMeter()){
 m.spend();const keys=['operation','targetIds','mode'];
 if(!q||typeof q!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(q))||Reflect.ownKeys(q).length!==3||keys.some(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return !d?.enumerable||!Object.hasOwn(d,'value');}))nwFormationFail('invalid intent fields');
 if(q.operation!=='formation'||!NW_FORMATION_MODES.includes(q.mode))nwFormationFail('unknown formation mode');
 const ids=q.targetIds,min=q.mode.startsWith('centers-')||q.mode.startsWith('gaps-')?3:2;
 if(!Array.isArray(ids)||Object.getPrototypeOf(ids)!==Array.prototype||ids.length<min||ids.length>NW_FORMATION_LIMIT||Reflect.ownKeys(ids).length!==ids.length+1)nwFormationFail('select '+min+'–'+NW_FORMATION_LIMIT+' distinct areas');
 const seen=new Set();for(let i=0;i<ids.length;i++){m.spend();const d=Object.getOwnPropertyDescriptor(ids,String(i)),id=d?.value;if(!d?.enumerable||!Object.hasOwn(d,'value')||typeof id!=='string'||!id.length||id.length>51||seen.has(id))nwFormationFail('invalid or duplicate target ID');seen.add(id);}
 return Object.freeze({operation:'formation',targetIds:Object.freeze(nwGroupCanonicalSort(seen,x=>x,m)),mode:q.mode});
}
export function nwFormationMoves(base,request,m=nwCreateStructureMeter()){
 const i=nwNormalizeFormation(request,m),ids=new Set(i.targetIds),rows=[],axis=['left','center-x','right','centers-x','gaps-x'].includes(i.mode)?'x':'y';
 for(const e of base.world.entities){
  m.spend();if(!ids.has(e.id))continue;
  if(!['parcel','building'].includes(e.kind))nwFormationFail('only parcel and building areas supported','UNSUPPORTED_CAPABILITY',[e.id]);
  let lo=Infinity,hi=-Infinity;
  for(const p of nwGeometryWorldPolygons(e,m))for(const v of p.outer){m.spend();lo=Math.min(lo,v[axis]);hi=Math.max(hi,v[axis]);}
  rows.push({id:e.id,lo,hi,center:(lo+hi)/2});
 }
 if(rows.length!==ids.size)nwFormationFail('unknown selected area');
 const moves=[],shift=(r,delta)=>{m.spend();if(!Number.isFinite(delta)||Math.abs(delta)>NW_TRANSLATION_MAX)nwFormationFail('displacement outside native translation envelope','INVALID_INPUT',[r.id]);if(Math.abs(delta)>1e-9)moves.push({operation:'coordinated-move',targetId:r.id,dx:axis==='x'?delta:0,dy:axis==='y'?delta:0,allowClearance:false});};
 const compare=(a,b)=>a.center-b.center||(a.id<b.id?-1:a.id>b.id?1:0);
 rows.sort((a,b)=>{m.spend();return compare(a,b);});
 if(i.mode.startsWith('centers-')){
  const lo=rows[0].center,span=rows.at(-1).center-lo;
  for(let k=1;k<rows.length-1;k++)shift(rows[k],lo+span*k/(rows.length-1)-rows[k].center);
 }else if(i.mode.startsWith('gaps-')){
  // Keep outer roots fixed. Refuse impossible negative uniform clearance.
  const lo=rows[0].lo,hi=rows.at(-1).hi,gap=(hi-lo-rows.reduce((s,r)=>s+r.hi-r.lo,0))/(rows.length-1);
  if(gap<0)nwFormationFail('equal nonnegative gaps do not fit within the outer anchors');
  let cursor=lo;
  for(let k=0;k<rows.length-1;k++){const r=rows[k];if(k)shift(r,cursor-r.lo);cursor+=r.hi-r.lo+gap;}
 }else{
  const lo=Math.min(...rows.map(r=>r.lo)),hi=Math.max(...rows.map(r=>r.hi)),field=['left','bottom'].includes(i.mode)?'lo':['right','top'].includes(i.mode)?'hi':'center',target=field==='lo'?lo:field==='hi'?hi:(lo+hi)/2;
  for(const r of rows)shift(r,target-r[field]);
 }
 if(!moves.length)nwFormationFail('selection is already in formation');
 // Canonical order, no factorial search or per-root budget.
 return nwGroupCanonicalSort(moves,r=>r.targetId,m);
}
function nwFormationMerge(effects,added,m){
 for(const e of added){m.spend();if(effects.has(e.id))nwFormationFail('shared dependent effect needs a joint solver','CANDIDATE_UNSUPPORTED',[e.id]);if(['create','retire'].includes(e.action))nwFormationFail('formation lifecycle effect','INTERNAL_VERIFICATION_DEFECT',[e.id]);effects.set(e.id,e);}
}
function nwFormationRun(base,i,m,reservation=null){
 const moves=nwFormationMoves(base,i,m),steps=[],trace=[],effects=new Map();let project=base;
 if(reservation&&(!Array.isArray(reservation.steps)||reservation.steps.length!==moves.length))nwFormationFail('reviewed formation steps differ','INTERNAL_VERIFICATION_DEFECT');
 for(const [k,q] of moves.entries()){
  m.spend();let plan,proposal;
  if(reservation){const step=reservation.steps[k];if(!nwFormationEq(step.intent,q,m))nwFormationFail('reviewed displacement differs','INTERNAL_VERIFICATION_DEFECT');plan=step.plan;proposal=nwBuildCoordinated(project,q,plan,m);}
  else{const chosen=nwChooseCoordinated(project,q,m);plan=chosen.plan;proposal=chosen.proposal;}
  nwFormationMerge(effects,proposal.effects,m);steps.push({intent:q,plan});trace.push({project:proposal.project,effects:proposal.effects});project=proposal.project;
 }
 return {plan:{strategy:'formation',steps},proposal:{project,intent:i,effects:nwGroupCanonicalSort(effects.values(),e=>e.id,m),formationTrace:trace}};
}
export function nwChooseFormation(base,i,m){return nwFormationRun(base,i,m);}
export function nwBuildReviewedFormation(base,i,plan,m){return nwFormationRun(base,i,m,plan).proposal;}
export function nwVerifyFormationDelta(base,after,i,plan,reported,trace,m){
 const moves=nwFormationMoves(base,i,m),effects=new Map();
 if(plan?.strategy!=='formation'||plan.steps.length!==moves.length||trace.length!==moves.length)nwFormationFail('formation trace differs','INTERNAL_VERIFICATION_DEFECT');
 let current=base;
 for(const [k,q] of moves.entries()){
  m.spend();const step=plan.steps[k],next=trace[k];
  if(!nwFormationEq(q,step.intent,m))nwFormationFail('formation intent differs','INTERNAL_VERIFICATION_DEFECT');
  nwVerifyCoordinatedDelta(current,next.project,q,step.plan,next.effects,m);nwFormationMerge(effects,next.effects,m);current=next.project;
 }
 if(!nwFormationEq(current,after,m)||!nwFormationEq(nwGroupCanonicalSort(effects.values(),e=>e.id,m),reported,m))nwFormationFail('formation final delta differs','INTERNAL_VERIFICATION_DEFECT');
 return reported;
}

// Frozen mounted-native cohort V1; not a substitute for historical ARES cases.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nwCreatePreviewHost} from '../src/native/preview-host.js';
import {nwCanonicalWorldBytes,nwDecodeNativeDocument} from '../src/native/world-archive.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
import {qualificationTier,qualificationWorlds} from './native-world-qualification-tiers.test.js';
const PRESETS=['small','medium','large'],SEEDS=[42,2026],CASES=['parcel','access','combined','no-clearance','protected','road'];
const canonical=p=>nwCanonicalWorldBytes(p),digest=p=>createHash('sha256').update(canonical(p)).digest('hex');
function fixture(preset,seed,mode){
 let n=0;const h=nwCreatePreviewHost({factMode:mode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});
 const w=h.generate({preset,seed,name:'Native qualification'}).document.project.world;
 const bs=w.entities.filter(e=>e.kind==='building'&&e.geometry.transform.y>0);
 const route=b=>{const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id),path=w.entities.find(e=>e.id===binding.targetId),connection=w.relations.find(r=>r.kind==='connection'&&r.sourceId===path.id);return {path,connection};};
 const first=bs[0],a=route(first),neighbor=bs.find(b=>b.id!==first.id&&route(b).connection.targetId===a.connection.targetId),b=route(neighbor);
 const dx=b.path.geometry.points[0].x-a.path.geometry.points[0].x,dy=b.path.geometry.points[0].y-a.path.geometry.points[0].y;
 return {h,first,neighbor,parcel:w.entities.find(e=>e.kind==='parcel'),road:w.entities.find(e=>e.id===a.connection.targetId),dx,dy};
}
function trial(preset,seed,kind,mode){
 const {h,first,neighbor,parcel,road,dx,dy}=fixture(preset,seed,mode);
 const setup=h.factStats().adoptionWork;
 let q={targetId:first.id,dx,dy,allowClearance:true};
 if(kind==='parcel')q={targetId:parcel.id,dx:1,dy:0,allowClearance:false};
 if(kind==='access')q={targetId:first.id,dx:1,dy:0,allowClearance:false};
 if(kind==='road')q={targetId:road.id,dx:0,dy:1,allowClearance:true};
 if(kind==='no-clearance')q={...q,allowClearance:false};
 if(kind==='protected'){
  const r=h.previewPolicy({kind:'lock',targetId:neighbor.id,aspect:'existence',enabled:true});
  h.applyMove(r,r.effects.map(e=>e.id));
 }
 const before=h.view(),base=before.document.project,baseHash=digest(base),history=h.history(),maintenance=h.factStats().maintenanceWork;
 let review=null,after=null,error=null;
 try{review=h.previewCoordinated(q);assert.equal(h.view(),before);after=h.applyMove(review,review.effects.map(e=>e.id)).document.project;}
 catch(e){
  // Failed assertions, internal verifier errors and unexpected exceptions
  // fail the gate, never become ordinary refusals.
  if(e.code==='ERR_ASSERTION'||/independent verification failed|delta|differs|stale|consent/i.test(e.message)||!/^Native (coordination|world structure):/.test(e.message))throw e;
  error=e.message;
 }
 const work=h.attemptWork(),row={preset,seed,kind,mode,intent:q,base:baseHash,adoptionWork:setup,review:work.review,apply:work.apply,outcome:after?'committed':'refused',strategy:review?.strategy||null};
 assert(work.review);assert(work.review.spent<=2000000);
 if(work.apply)assert(work.apply.spent<=4000000);
 if(!after){
  assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.equal(digest(h.view().document.project),baseHash);
  row.reason=error;row.result=baseHash;
 }else{
  assert(!['protected','no-clearance'].includes(kind),'unauthorized destructive success');
  nwValidateRelationships(after);
  assert.deepEqual(after.world.policies,base.world.policies);assert.deepEqual(after.world.allocation,base.world.allocation);
  const retired=base.world.entities.filter(e=>!after.world.entities.some(n=>n.id===e.id));
  if(!q.allowClearance)assert.equal(retired.length,0);
  assert(retired.every(e=>e.origin==='generated'&&['building','accessPath'].includes(e.kind)));
  assert(!retired.some(e=>e.id===q.targetId));
  assert.equal(work.review.success,true);assert.equal(work.apply.success,true);
  const expected=canonical(after);
  assert.deepEqual(canonical(nwDecodeNativeDocument(h.save()).document.project),expected);
  assert.deepEqual(canonical(h.undo().document.project),canonical(base));
  assert.deepEqual(canonical(h.redo().document.project),expected);
  row.result=digest(after);row.effects=review.effects;
 }
 row.maintenanceWork=h.factStats().maintenanceWork-maintenance;
 return row;
}
const tier=qualificationTier(),worlds=qualificationWorlds(tier);
for(const preset of PRESETS)for(const seed of SEEDS)if(worlds.includes(preset+':'+seed))test('NW-10 cohort V1 '+preset+' seed '+seed+' '+tier,()=>{
 const rows=[];
 for(const kind of CASES){
  const cold=trial(preset,seed,kind,'off'),warm=trial(preset,seed,kind,'warm');
  for(const r of [cold,warm]){
   if(['protected','no-clearance'].includes(kind))assert.equal(r.outcome,'refused');
   // Explicit frozen first-city wins; do not silently raise budgets.
   if(preset==='small'&&seed===42&&['parcel','access','combined'].includes(kind))assert.equal(r.outcome,'committed');
   console.log('NATIVE_QUAL_CASE '+JSON.stringify(r));rows.push(r);
  }
  assert.equal(cold.base,warm.base);
  if(cold.outcome==='committed'&&warm.outcome==='committed'){
   assert.equal(cold.result,warm.result);assert.deepEqual(cold.effects,warm.effects);
  }
  if(cold.outcome==='committed'&&warm.outcome==='refused')assert.fail('warm cache lost a verified cold win: '+kind);
 }
 assert.equal(rows.length,12);
 console.log('NATIVE_QUAL_GROUP '+JSON.stringify({tier,preset,seed,scheduled:12,executed:rows.length,committed:rows.filter(r=>r.outcome==='committed').length,refused:rows.filter(r=>r.outcome==='refused').length,reviewWork:rows.reduce((s,r)=>s+r.review.spent,0),applyWork:rows.reduce((s,r)=>s+(r.apply?.spent||0),0)}));
});

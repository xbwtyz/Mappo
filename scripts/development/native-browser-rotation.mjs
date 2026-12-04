// Shared existing rotation oracle. Grand retains its exact three-world corpus.
import assert from 'node:assert/strict';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwGeometryWorldPolygons} from '../../src/native/world-geometry.js';
export function rotationWorlds(scope){
 if(scope==='vanguard')return [['small',42]];
 if(scope==='grand')return [['small',42],['medium',2026],['large',42]];
 throw Error('Invalid rotation witness scope');
}
export function rotationCases(scope){
 if(scope==='scout')return [{preset:'small',seed:42,group:'first-building',angleDegrees:90}];
 return rotationWorlds(scope).flatMap(([preset,seed])=>
  ['parcels','first-building','last-building','building-provider','roads','junctions'].flatMap(group=>
   [15,90,-135,180].map(angleDegrees=>({preset,seed,group,angleDegrees}))));
}
export async function qualifyRotationApi(page,browser,scope='grand'){
 const cases=rotationCases(scope),rows=[];
 for(const {preset,seed,group,angleDegrees} of cases){
  const trial=await page.evaluate(({preset,seed,group,angleDegrees})=>{
   const a=window.Mappo;
   a.world.generate({preset,seed,name:'Rotation Qualification',replace:true});
   const base=a.world.getSnapshot(),all=a.world.getEntities(),kind=k=>all.filter(e=>e.kind===k);
   const building=kind('building')[0];let targetIds;
   if(group==='parcels')targetIds=kind('parcel').slice(0,2).map(e=>e.id);
   if(group==='first-building')targetIds=[building.id];
   if(group==='last-building')targetIds=[kind('building').at(-1).id];
   if(group==='building-provider'){
    const binding=base.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id);
    const connection=base.project.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);
    targetIds=[building.id,connection.targetId];
   }
   if(group==='roads')targetIds=kind('road').map(e=>e.id);
   if(group==='junctions')targetIds=kind('junction').slice(0,2).map(e=>e.id);
   let review;
   const started=performance.now();
   try{review=a.edit.preview({operation:'rotate',targetIds,angleDegrees,allowClearance:false});}
   catch(error){return {targetIds,base,after:a.world.getSnapshot(),history:a.edit.history(),diagnostic:error.diagnostic,attempt:a.edit.lastAttempt(),elapsedMs:performance.now()-started};}
   const preview=a.world.getSnapshot(),receipt=a.edit.apply(review.reviewId,review.effects.map(e=>e.id)),after=a.world.getSnapshot();
   a.edit.undo();const undone=a.world.getSnapshot();a.edit.redo();const redone=a.world.getSnapshot();
   return {targetIds,base,preview,review,receipt,after,undone,redone,history:a.edit.history(),elapsedMs:performance.now()-started};
  },{preset,seed,group,angleDegrees});
  const label=[browser,preset,seed,group,angleDegrees].join('/');
  if(!trial.review){
   assert(trial.diagnostic,label+' missing typed refusal');
   assert(!['INTERNAL_VERIFICATION_DEFECT','RESOURCE_EXHAUSTED','INVALID_INPUT','CONSENT_REQUIRED','STALE_REVIEW'].includes(trial.diagnostic.code),label+' unexpected failure '+trial.diagnostic.code);
   assert.deepEqual(trial.after,trial.base,label+' refusal mutated accepted city');
   assert.equal(trial.history.undo,0);assert.equal(trial.history.redo,0);
   assert.equal(trial.attempt.success,false);assert.equal(trial.attempt.stage,'review');
   assert(trial.attempt.work.spent<=trial.attempt.work.limit);
   assert.notEqual(group,'parcels',label+' independent parcel rotation must qualify');
   assert(!(preset==='small'&&group==='first-building'&&angleDegrees===90),label+' owner regression');
   rows.push({preset,seed,group,angleDegrees,accepted:false,code:trial.diagnostic.code,causes:trial.attempt.diagnosticCauses||[],work:trial.attempt.work,elapsedMs:trial.elapsedMs});
   continue;
  }
  const {base,preview,after,review,receipt}=trial;
  assert.deepEqual(preview,base,label+' review changed accepted city');
  assert.equal(after.revision,base.revision+1);assert.equal(receipt.history.undo,1);assert.equal(receipt.history.redo,0);
  assert.deepEqual(trial.undone.project,base.project,label+' undo differs');assert.deepEqual(trial.redone.project,after.project,label+' redo differs');
  assert.deepEqual(after.project.world.allocation,base.project.world.allocation);
  assert.deepEqual(after.project.world.entities.map(e=>e.id),base.project.world.entities.map(e=>e.id));
  assert.deepEqual(after.project.world.relations.map(e=>e.id),base.project.world.relations.map(e=>e.id));
  assert(!review.effects.some(e=>e.action==='retire'||e.action==='create'),label+' unauthorized lifecycle');
  assert(review.work<=2000000);assert(receipt.work.apply.spent<=4000000);
  nwValidateRelationships(after.project,nwCreateStructureMeter());
  // Independently calculate the pivot from the public pre-edit geometry.
  const old=new Map(base.project.world.entities.map(e=>[e.id,e])),next=new Map(after.project.world.entities.map(e=>[e.id,e]));
  const points=[];
  for(const id of trial.targetIds){
   const e=old.get(id),g=e.geometry;
   if(e.kind==='building'||e.kind==='parcel')for(const p of nwGeometryWorldPolygons(e,nwCreateStructureMeter()))points.push(...p.outer);
   else if(e.kind==='junction')points.push(g.position);
   else points.push(old.get(e.payload.startId).geometry.position,...g.interior,old.get(e.payload.endId).geometry.position);
  }
  const pivot={x:(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2,y:(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2};
  const radians=angleDegrees*Math.PI/180,c=Math.cos(radians),sin=Math.sin(radians);
  const expected=p=>({x:pivot.x+c*(p.x-pivot.x)-sin*(p.y-pivot.y),y:pivot.y+sin*(p.x-pivot.x)+c*(p.y-pivot.y)});
  const near=(p,q)=>assert(Math.hypot(p.x-q.x,p.y-q.y)<1e-8,label+' selected geometry differs from requested rotation');
  for(const id of trial.targetIds){
   const a=old.get(id),b=next.get(id);assert(b,label+' selected root lost');
   if(a.kind==='building'){
    near(b.geometry.transform,expected(a.geometry.transform));assert.deepEqual(b.geometry.polygons,a.geometry.polygons);assert.deepEqual(b.payload,a.payload);
    const delta=b.geometry.transform.rotation-a.geometry.transform.rotation-radians;assert(Math.abs(Math.sin(delta))<1e-12&&Math.cos(delta)>0,label+' orientation differs');
   }else if(a.kind==='parcel')for(let i=0;i<a.geometry.polygons.length;i++){
    const ar=[a.geometry.polygons[i].outer,...a.geometry.polygons[i].holes],br=[b.geometry.polygons[i].outer,...b.geometry.polygons[i].holes];
    for(let j=0;j<ar.length;j++)for(let k=0;k<ar[j].length;k++)near(br[j][k],expected(ar[j][k]));
   }else if(a.kind==='junction')near(b.geometry.position,expected(a.geometry.position));
   else{
    for(const endpoint of [a.payload.startId,a.payload.endId])near(next.get(endpoint).geometry.position,expected(old.get(endpoint).geometry.position));
    for(let i=0;i<a.geometry.interior.length;i++)near(b.geometry.interior[i],expected(a.geometry.interior[i]));
   }
  }
  rows.push({preset,seed,group,angleDegrees,accepted:true,strategy:review.strategy,effects:review.effects.map(e=>({kind:e.kind,action:e.action})),reviewWork:review.work,applyWork:receipt.work.apply.spent,elapsedMs:trial.elapsedMs});
 }
 assert.equal(rows.length,cases.length);return {browser,trials:rows};
}

export function verifyRotationWitnesses(results,scope){
 const expected=rotationCases(scope);
 assert.deepEqual(results.map(r=>r.browser),['chromium','firefox'],'Rotation browser inventory differs');
 const keys=({preset,seed,group,angleDegrees})=>({preset,seed,group,angleDegrees});
 const outcomes=({preset,seed,group,angleDegrees,accepted,code,strategy,effects})=>({preset,seed,group,angleDegrees,accepted,code,strategy,effects});
 for(const r of results){
  assert.deepEqual(r.trials.map(keys),expected,'Rotation trial inventory differs');
  assert(r.trials.every(t=>typeof t.accepted==='boolean'),'Missing rotation outcome');
  if(scope==='scout')assert.equal(r.trials[0].accepted,true,'Representative mounted building rotation must succeed');
 }
 assert.deepEqual(results[0].trials.map(outcomes),results[1].trials.map(outcomes),'rotation outcomes differ between browsers');
 return expected.length*results.length;
}

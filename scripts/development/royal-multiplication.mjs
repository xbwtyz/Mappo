// Research only: actual mounted host admission, nested ledger and isolated geometry comparison.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwCreateRoyalLedger} from '../../src/native/world-ledger.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwValidateGeometry} from '../../src/native/world-geometry.js';
import {multiplicationCases,multiplicationKey} from './royal-multiplication-plan.mjs';
const dir='artifacts/royal-inquisition',rows=[];
await mkdir(dir,{recursive:true});
const save=()=>writeFile(dir+'/multiplication-study.json',JSON.stringify({source:process.env.GITHUB_SHA??null,rows},null,2)+'\n');
function fixture({cohort,count,background}){
 let n=0;
 const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'});
 const doc=structuredClone(h.generate({preset:'small',seed:42,name:'Royal Multiplication'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 const allocate=()=> 'e:'+ns.namespace+':'+(++ns.highWater);
 const building=(i,extra=false)=>({id:allocate(),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%32)*4,y:Math.floor(i/32)*4+(extra?-250:0),z:0,rotation:0}},payload:{functionalClass:cohort==='decorative'||extra?'decorative':'access-required',height:3,ports:cohort==='decorative'||extra?[]:[{key:'entry',point:{x:1,y:0},role:'entrance'}]}});
 const roots=Array.from({length:count},(_,i)=>building(i));w.entities=[...roots,...Array.from({length:background},(_,i)=>building(i,true))];
 h.open(nwEncodeNativeDocument(doc));
 return {h,ids:roots.map(e=>e.id)};
}
function profile(run){
 const ledger=nwCreateRoyalLedger(),start=performance.now();let result,error;
 try{result=ledger.observe(run);}catch(e){error=e;}
 const elapsedMs=performance.now()-start,stats=ledger.stats();assert.equal(stats.dropped,0);
 const events=stats.events.map((e,i)=>({...e,exclusiveWork:e.work-stats.events.filter(v=>v.parent===i).reduce((n,v)=>n+v.work,0)}));
 assert(events.every(e=>e.exclusiveWork>=0));
 return {result,error,measurement:{elapsedMs,events,geometryWork:events.filter(e=>e.kind==='geometry').reduce((n,e)=>n+e.exclusiveWork,0),geometryCalls:events.filter(e=>e.kind==='geometry').length,skippedSnapshots:stats.skippedSnapshots}};
}
function geometryComparison(project){
 const result={};
 for(const mode of ['scan','adaptive']){
  const m=nwCreateStructureMeter(2000000),start=performance.now();
  const e=nwValidateGeometry(project,m,{pairTelemetry:true,broadPhase:mode});
  const {work,pairTelemetry,...admission}=e;
  result[mode]={work:m.snapshot().spent,pairs:pairTelemetry,admission,elapsedMs:performance.now()-start};
 }
 assert.deepEqual(result.scan.admission,result.adaptive.admission);
 // No fixture touches or overlaps, hence every exact narrow-phase counter agrees.
 for(const key of ['buildingBuildingNarrow','roadBuildingNarrow','roadRoadNarrow'])assert.equal(result.scan.pairs[key],result.adaptive.pairs[key]);
 assert.equal(result.scan.pairs.buildingBuilding,project.world.entities.length*(project.world.entities.length-1)/2);
 return result;
}
for(const c of multiplicationCases){
 const row={...c,key:multiplicationKey(c),offset:250,status:'started'};
 try{
  const {h,ids}=fixture(c),base=h.view(),history=h.history(),q={operation:'replicate',targetIds:ids,mode:'copy',dx:0,dy:250};
  // Independently construct the same occupied footprint for the isolated
  // geometry tournament, including unaffected background buildings.
  // This is not a replacement for the transaction's independent proof.
  const synthetic=structuredClone(base.document.project),w=synthetic.world,ns=w.allocation.namespaces[0],selected=new Set(ids);
  const copies=w.entities.filter(e=>selected.has(e.id)).map(e=>({...e,id:'e:'+ns.namespace+':'+(++ns.highWater),geometry:{...e.geometry,transform:{...e.geometry.transform,y:e.geometry.transform.y+250}}}));
  w.entities.push(...copies);
  const r=profile(()=>h.previewReplication(q));row.review=r.measurement;row.work=h.attemptWork();assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  if(r.error){assert.equal(nwGetDiagnostic(r.error)?.code,'RESOURCE_EXHAUSTED');row.status='resource-refusal';row.phase='review';}
  else{
   const review=r.result;assert.equal(review.effects.length,c.count);
   const a=profile(()=>h.applyMove(review,review.effects.map(e=>e.id)));row.apply=a.measurement;row.work=h.attemptWork();
   if(a.error){assert.equal(nwGetDiagnostic(a.error)?.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),base);assert.deepEqual(h.history(),history);row.status='resource-refusal';row.phase='apply';}
   else{
    const after=a.result,entities=after.document.project.world.entities,byId=new Map(entities.map(e=>[e.id,e]));assert.equal(entities.length,c.count*2+c.background);assert.equal(byId.size,entities.length);
    for(const e of base.document.project.world.entities)assert.deepEqual(byId.get(e.id),e);
    const pos=new Set(copies.map(e=>JSON.stringify([e.geometry,e.payload])));
    for(const effect of review.effects){assert.equal(effect.action,'create');const e=byId.get(effect.id);assert(e);assert(pos.delete(JSON.stringify([e.geometry,e.payload])));}
    assert.equal(pos.size,0);assert.equal(after.document.project.world.relations.length,0);
    assert.deepEqual(h.undo().document.project.world.entities,base.document.project.world.entities);
    assert.deepEqual(h.redo().document.project,after.document.project);
    row.status='accepted';
   }
  }
  row.geometry=geometryComparison(synthetic);
  if(c.background===0&&c.count===256)assert.equal(row.status,'accepted');
  if(c.background===0&&c.count===512)assert.equal(row.status,'resource-refusal');
 }catch(e){row.status='defect';row.error=String(e.stack??e);rows.push(row);await save();throw e;}
 rows.push(row);await save();
 console.log('ROYAL_MULTIPLICATION '+JSON.stringify({key:row.key,status:row.status,phase:row.phase,review:row.work.review,apply:row.work.apply,reviewGeometry:row.review.geometryWork,reviewGeometryCalls:row.review.geometryCalls,scanWork:row.geometry.scan.work,indexWork:row.geometry.adaptive.work,scanPairs:row.geometry.scan.pairs.buildingBuilding,indexPairs:row.geometry.adaptive.pairs.buildingBuilding}));
}
assert.equal(rows.length,multiplicationCases.length);

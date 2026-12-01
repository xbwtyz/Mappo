// RE-7G: actual compiled offline application. No native-engine or host
// imports; all world reads and mutations use window.Mappo public API.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium,firefox} from 'playwright';
const spec=JSON.parse(await readFile(new URL('../../docs/development/checkpoints/schema-12-royal-procession-cohort-v1.json',import.meta.url),'utf8'));
const tier=process.env.MAPPO_GROUP_TIER||'calibration',engineName=process.env.MAPPO_GROUP_BROWSER||'firefox';
if(!Object.hasOwn(spec.cohorts,tier)||!['firefox','chromium'].includes(engineName))throw Error('Invalid Royal Procession tier or browser');
const byId=new Map(spec.cases.map(c=>[c.id,c]));
assert.equal(byId.size,spec.cases.length);
const levels=['calibration','scout','vanguard','grand'];
for(const [i,k] of levels.entries()){
 const ids=spec.cohorts[k];assert.equal(new Set(ids).size,spec.counts[k]);assert.equal(ids.length,spec.counts[k]);
 assert(ids.every(id=>byId.has(id)));
 if(i)assert(spec.cohorts[levels[i-1]].every(id=>ids.includes(id)));
}
assert.equal(spec.counts.grand,432);
assert.deepEqual(spec.divisions,['unassisted','preservation','full']);
const ids=spec.cohorts[tier],expected=ids.flatMap(id=>spec.divisions.map(d=>id+'|'+d)),rows=[];
// Compare each frozen scenario/division against the permanent Grand ledger.
const ledgerText=await readFile(new URL('../../docs/development/checkpoints/schema-12-royal-procession-grand-baseline.md',import.meta.url),'utf8');
const ledger=new Map();
for(const line of ledgerText.split('\n')){
 const match=/^\| ((?:small|medium|large)\/[^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/.exec(line);
 if(!match)continue;
 const caseId=match[1].replaceAll('/','|');assert(byId.has(caseId));assert(!ledger.has(caseId));
 ledger.set(caseId,match.slice(2).map(cell=>cell.trim()));
}
assert.equal(ledger.size,432);
const baselineCell=row=>row.outcome==='refused'?'refused':row.strategy+' ('+row.retiredBuildings+'/'+row.retiredPaths+')';
const browser=await ({firefox,chromium})[engineName].launch({headless:true});
const dir=new URL('../../artifacts/royal-procession/',import.meta.url);
await mkdir(dir,{recursive:true});
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
function verify(t,c,division){
 const {base,after,historyBefore,historyAfter,review,receipt,refusal,evidence,undo,redo,targetIds,vector,events}=t;
 assert.equal(historyBefore.undo,0);assert.equal(historyBefore.redo,0);
 assert(targetIds.length>=2&&new Set(targetIds).size===targetIds.length);
 assert.equal(evidence.stage,refusal?'review':'apply');assert(evidence.work);
 assert.equal(evidence.work.limit,refusal?2000000:4000000);
 assert(evidence.work.spent<=evidence.work.limit);
 assert.deepEqual(base.project.world.policies,after.project.world.policies);
 assert.deepEqual(base.project.world.allocation,after.project.world.allocation);
 if(refusal){
  // An unexpected exception, invalid intent, independent verifier failure or
  // Apply failure is a broken tournament, never an ordinary refused move.
  assert(['NO_VERIFIED_CANDIDATE','RESOURCE_EXHAUSTED'].includes(evidence.diagnostic?.code),'unexpected typed refusal: '+refusal);
  assert.equal(evidence.diagnostic.version,1);assert.equal(evidence.diagnostic.message,refusal);
  assert.deepEqual(t.refusalDiagnostic,evidence.diagnostic);
  assert.deepEqual(t.refusalCauses,evidence.diagnosticCauses||[]);
  assert.equal(evidence.success,false);assert.deepEqual(after,base);assert.deepEqual(historyAfter,historyBefore);
  assert.deepEqual(events,[]);assert.equal(review,null);
  return {outcome:'refused',reason:refusal,diagnostic:evidence.diagnostic,reviewWork:evidence.work,applyWork:null,retiredBuildings:0,retiredPaths:0};
 }
 assert(review&&receipt&&undo&&redo);assert.equal(evidence.success,true);
 assert.equal(receipt.baseRevision,base.revision);assert.equal(after.revision,base.revision+1);assert.equal(receipt.revision,after.revision);
 assert.equal(historyAfter.undo,1);assert.equal(historyAfter.redo,0);assert.deepEqual(receipt.history,historyAfter);
 assert.deepEqual(review.effects,receipt.effects);assert.equal(receipt.work.review.success,true);assert.equal(receipt.work.apply.success,true);
 assert(receipt.work.review.spent<=2000000);assert(receipt.work.apply.spent<=4000000);
 assert.deepEqual(undo.project,base.project);assert.deepEqual(redo.project,after.project);
 assert.equal(undo.revision,after.revision+1);assert.equal(redo.revision,undo.revision+1);
 assert.deepEqual(events,['apply','undo','redo']);
 const old=new Map(base.project.world.entities.map(e=>[e.id,e])),next=new Map(after.project.world.entities.map(e=>[e.id,e]));
 const shift=p=>({...p,x:p.x+vector.dx||0,y:p.y+vector.dy||0}),junctions=new Set();
 for(const id of targetIds){
  const e=old.get(id),a=next.get(id);assert(e&&a,'selected root retired');
  assert.equal(a.origin,e.origin);assert.equal(a.kind,e.kind);
  if(e.kind==='road'){assert.deepEqual(a,e);junctions.add(e.payload.startId);junctions.add(e.payload.endId);}
  else if(e.kind==='junction')junctions.add(id);
  else if(e.kind==='building')assert.deepEqual(a,{...e,geometry:{...e.geometry,transform:shift(e.geometry.transform)}});
  else if(e.kind==='parcel')assert.deepEqual(a,{...e,geometry:{...e.geometry,polygons:e.geometry.polygons.map(p=>({outer:p.outer.map(shift),holes:p.holes.map(r=>r.map(shift))}))}});
  else throw Error('unsupported fixture root');
 }
 for(const id of junctions)assert.deepEqual(next.get(id),{...old.get(id),geometry:{...old.get(id).geometry,position:shift(old.get(id).geometry.position)}});
 const allBefore=[...base.project.world.entities,...base.project.world.relations],allAfter=[...after.project.world.entities,...after.project.world.relations],afterIds=new Set(allAfter.map(e=>e.id)),beforeIds=new Set(allBefore.map(e=>e.id));
 const retired=allBefore.filter(e=>!afterIds.has(e.id)),reported=review.effects.filter(e=>e.action==='retire').map(e=>e.id).sort();
 assert.deepEqual(reported,retired.map(e=>e.id).sort());assert(allAfter.every(e=>beforeIds.has(e.id)),'unexpected record creation');
 if(division!=='full'||c.group==='parcels')assert.equal(retired.length,0);
 if(division==='unassisted')assert.equal(review.strategy,'direct');
 if(division!=='full')assert(!review.strategy.startsWith('clearance-'));
 for(const e of retired.filter(e=>old.has(e.id)))assert(e.origin==='generated'&&['building','accessPath'].includes(e.kind));
 assert(!retired.some(e=>targetIds.includes(e.id)||junctions.has(e.id)));
 return {outcome:'committed',strategy:review.strategy,attempts:review.attempts,reviewWork:receipt.work.review,applyWork:receipt.work.apply,effects:review.effects.length,retiredBuildings:retired.filter(e=>e.kind==='building').length,retiredPaths:retired.filter(e=>e.kind==='accessPath').length};
}
try{
 const page=await browser.newPage({viewport:{width:1280,height:800},offline:true});
 const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 await page.goto(new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href);
 assert.equal(await page.evaluate(()=>window.Mappo.apiVersion),'0.7.0');
 assert(await page.evaluate(()=>window.Mappo.diagnosticVersion===1&&window.Mappo.capabilities.includes('edit.structuredDiagnostics')));
 for(const id of ids){
  const c=byId.get(id);
  for(const division of spec.divisions){
   const started=performance.now();
   const t=await page.evaluate(async({c,division})=>{
    const a=window.Mappo,events=[];
    a.world.generate({preset:c.preset,seed:c.seed,name:'Royal Procession',replace:true});
    const base=a.world.getSnapshot(),historyBefore=a.edit.history(),w=base.project.world;
    const parcels=a.world.getEntities('parcel'),buildings=a.world.getEntities('building'),roads=a.world.getEntities('road'),junctions=a.world.getEntities('junction');
    // Deterministic semantic fixture: first horizontal street, its next
    // connected horizontal street, and first two consumers of the street.
    const pos=new Map(junctions.map(j=>[j.id,j.geometry.position]));
    const horizontal=roads.filter(r=>pos.get(r.payload.startId).y===pos.get(r.payload.endId).y);
    const road=horizontal[0],other=horizontal.find(r=>r.id!==road.id&&r.payload.startId===road.payload.endId);
    if(!road||!other)throw Error('Missing connected road fixture');
    const served=buildings.filter(b=>{const binding=w.relations.find(r=>r.kind==='access-binding'&&r.sourceId===b.id);return w.relations.some(r=>r.kind==='connection'&&r.sourceId===binding?.targetId&&r.targetId===road.id);});
    if(served.length<2||parcels.length<2)throw Error('Missing served fixture');
    const targets={parcels:[parcels[0].id,parcels[1].id],buildings:served.slice(0,2).map(b=>b.id),'connected-roads':[road.id,other.id],'road-junction':[road.id,road.payload.endId],'road-served-buildings':[road.id,...served.map(b=>b.id)],'mixed-neighborhood':[road.id,other.id,road.payload.endId,served[0].id,parcels[0].id]};
    const targetIds=targets[c.group],d=c.distance,vector=c.direction==='longitudinal'?{dx:d,dy:0}:c.direction==='perpendicular'?{dx:0,dy:d}:{dx:d/Math.SQRT2,dy:d/Math.SQRT2};
    const q={operation:'group-translate',targetIds,...vector,directOnly:division==='unassisted',allowClearance:division==='full'&&c.group!=='parcels'};
    const off=a.events.on('worldChanged',e=>events.push(e.reason));
    let review=null,receipt=null,refusal=null,refusalDiagnostic=null,refusalCauses=[],undo=null,redo=null;
    try{
     try{review=a.edit.preview(q);}catch(e){refusal=e.message;refusalDiagnostic=e.diagnostic??null;refusalCauses=e.diagnosticCauses??[];}
     if(a.world.getSnapshot().revision!==base.revision||a.edit.history().undo!==0)throw Error('Preview changed accepted world');
     if(review)receipt=a.edit.apply(review.reviewId,review.effects.map(e=>e.id));
     const after=a.world.getSnapshot(),historyAfter=a.edit.history(),evidence=a.edit.lastAttempt();
     if(receipt){a.edit.undo();undo=a.world.getSnapshot();a.edit.redo();redo=a.world.getSnapshot();}
     await Promise.resolve();
     return {base,after,historyBefore,historyAfter,review,receipt,refusal,refusalDiagnostic,refusalCauses,evidence,undo,redo,targetIds,vector,events};
    }finally{off();}
   },{c,division});
   const result=verify(t,c,division),elapsedMs=performance.now()-started;
   const row={id:id+'|'+division,caseId:id,division,...c,id:id+'|'+division,engine:engineName,roots:t.targetIds.length,vector:t.vector,...result,elapsedMs:Math.round(elapsedMs),baseHash:hash(t.base.project),resultHash:hash(t.after.project)};
   assert.equal(baselineCell(row),ledger.get(id)[spec.divisions.indexOf(division)],'Frozen baseline mismatch: '+row.id);
   rows.push(row);console.log('ROYAL_PROCESSION_CASE '+JSON.stringify(row));
  }
 }
 assert.deepEqual(rows.map(r=>r.id),expected);assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 const summary={tier,engine:engineName,baselineMatched:rows.length,expected:expected.length,executed:rows.length,elapsedMs:rows.reduce((n,r)=>n+r.elapsedMs,0),divisions:Object.fromEntries(spec.divisions.map(d=>{const rs=rows.filter(r=>r.division===d);return [d,{accepted:rs.filter(r=>r.outcome==='committed').length,refused:rs.filter(r=>r.outcome==='refused').length,retiredBuildings:rs.reduce((n,r)=>n+r.retiredBuildings,0),reviewWork:rs.reduce((n,r)=>n+r.reviewWork.spent,0),applyWork:rs.reduce((n,r)=>n+(r.applyWork?.spent||0),0)}];}))};
 await writeFile(new URL(engineName+'-'+tier+'.json',dir),JSON.stringify({summary,expected,rows},null,2)+'\n');
 console.log('ROYAL_PROCESSION_SUMMARY '+JSON.stringify(summary));
}finally{await browser.close();}

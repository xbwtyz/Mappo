// Owner-authorized measurement only; no admission or meter changes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {cpus,platform,arch} from 'node:os';
const timing={version:1,unit:'ms',clock:'performance.now',scope:'synchronous-engine-call',reviewApply:'ledger-instrumented',node:process.version,platform:platform(),arch:arch(),cpu:cpus()[0]?.model??'unknown',logicalCpus:cpus().length};
import {nwCreateEditorHost,nwCreatePreviewHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwGetDiagnostic} from '../../src/native/world-diagnostic.js';
import {nwCreateStructureMeter,NW_LIMITS} from '../../src/native/world-structure.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateRoyalLedger} from '../../src/native/world-ledger.js';
import {unitedCityFixture,assertUnitedRoadNetwork,buildUnitedCityDocument,encodeUnitedAdmission,decodeUnitedAdmission,withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';
import {createHash} from 'node:crypto';
const rows=[],dir='artifacts/royal-inquisition';
await mkdir(dir,{recursive:true});
const save=()=>writeFile(dir+'/living-cities.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,rows},null,2)+'\n');
const code=e=>nwGetDiagnostic(e)?.code;
function host(research,locality=false,historyLocality=false,geometryMode='adaptive-apply',connectedLocality=false,radius=null,relationshipGrid=false,highwayProofGrid=false,doubleWork=false,admissionGrid=false,movementBounds=false,movementGrid=false,movementProofGrid=false,movementDiscovery=null,gridSeal=false,historyGrid=false,movementPreflight=false,gridSize=null){
 let n=0;const options={entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-04T00:00:00.000Z'};
 return research?nwCreatePreviewHost({...options,geometryMode,researchReplicationIndex:true,researchHistoryIndex:true,researchCanonicalHistory:true,researchThousand:true,researchImmortal:true,researchLiving:true,researchLocality:locality,researchHistoryLocality:historyLocality,researchConnectedLocality:connectedLocality,researchAccessRadius:radius,researchRelationshipGrid:relationshipGrid,researchHighwayProofGrid:highwayProofGrid,researchDoubleWork:doubleWork,researchAdmissionGrid:admissionGrid,researchMovementBounds:movementBounds,researchMovementGrid:movementGrid,researchMovementProofGrid:movementProofGrid,researchMovementDiscovery:movementDiscovery,researchGridSeal:gridSeal,researchHistoryGrid:historyGrid,researchMovementPreflight:movementPreflight,researchGridSize:gridSize}):nwCreateEditorHost(options);
}
function fixture(population){
 const doc=structuredClone(host(false).generate({preset:'small',seed:42,name:'Living Cities'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 w.entities=[];w.relations=[];w.policies.rules=[];w.policies.locks=[];
 for(let i=0;i<population;i++)w.entities.push({id:'e:'+ns.namespace+':'+(++ns.highWater),kind:'building',origin:'authored',geometry:{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:2,y:0},{x:2,y:2},{x:0,y:2}],holes:[]}],transform:{x:(i%64)*4,y:Math.floor(i/64)*4,z:0,rotation:0}},payload:{functionalClass:'decorative',height:3,ports:[]}});
 return {bytes:nwEncodeNativeDocument(doc),id:w.entities[0].id};
}
// Time attempted calls even on refusal, excluding outer assertions and report aggregation.
function timed(row,phase,fn){
 const start=performance.now();
 try{return fn();}finally{row[phase+'Ms']=performance.now()-start;}
}
function measured(row,phase,fn){
 const ledger=nwCreateRoyalLedger({detail:true});
 try{return ledger.observe(()=>timed(row,phase,fn));}
 finally{
  const report=ledger.stats();assert.equal(report.dropped,0);
  const exclusiveByKind={};for(const [i,e] of report.events.entries()){
   const exclusive=e.work-report.events.filter(v=>v.parent===i).reduce((n,v)=>n+v.work,0);
   assert(Number.isSafeInteger(exclusive)&&exclusive>=0);
   exclusiveByKind[e.kind]=(exclusiveByKind[e.kind]??0)+exclusive;
  }
  row.accounting??={};row.accounting[phase]={exclusiveByKind,observedWork:Object.values(exclusiveByKind).reduce((n,v)=>n+v,0),events:report.events.length,detailByKind:report.detailByKind};
 }
}
// Separate research witnesses: preserve the original transaction meters and parity result.
// Expected resource refusals are measurements, never successful endurance qualification.
function replayWitness(h,base,after){
 const life={replay:{status:'started',steps:[]}};
 const committed=after.document.project,allocation=committed.world.allocation;
 const expectedUndo={...base.document.project,world:{...base.document.project.world,allocation}};
 let phase='undo',before=h.view(),history=h.history();
 try{
  assert.deepEqual(timed(life.replay,'undo',()=>h.undo()).document.project,expectedUndo);
  life.replay.steps.push('undo');life.replay.undo=h.historyWork();
  assert.equal(h.history().undo,0);assert.equal(h.history().redo,1);
  phase='redo';before=h.view();history=h.history();
  assert.deepEqual(timed(life.replay,'redo',()=>h.redo()).document.project,committed);
  life.replay.steps.push('redo');life.replay.redo=h.historyWork();
  assert.equal(h.history().undo,1);assert.equal(h.history().redo,0);
  life.replay.status='passed';
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  assert.equal(h.view(),before);assert.deepEqual(h.history(),history);
  life.replay.status='resource-refusal';life.replay.phase=phase;life.replay.refusalWork=h.historyWork();
  assert.equal(life.replay.refusalWork?.success,false);
 }
 return life.replay;
}
function endurance(row,h,base,after,input){
 const committed=after.document.project,life=row.endurance={replay:replayWitness(h,base,after),persistence:{status:'started',steps:[]}};
 // Fresh host, identical input and transaction, separate replay contender.
 const rival=host(true,true,true);rival.open(input.bytes);const rivalBase=rival.view();
 const q0=row.operation==='move'?{targetId:input.id,dx:-10,dy:0}:{operation:'replicate',targetIds:[input.id],mode:'copy',dx:-10,dy:0};
 const review=row.operation==='move'?rival.previewMove(q0):rival.previewReplication(q0),result=rival.applyMove(review,review.effects.map(e=>e.id));
 assert.deepEqual(result.document.project,committed);assert.deepEqual(rival.attemptWork(),row.work);
 life.localReplay=replayWitness(rival,rivalBase,result);
 if(life.replay.status==='passed')assert.equal(life.localReplay.status,'passed','History Locality regression');
 if(life.localReplay.status==='passed')for(const w of [life.localReplay.undo,life.localReplay.redo])assert(w.scopes.filter(s=>s.index).every(s=>s.index.localCalls>0));
 // Independently exercise persistence of the originally accepted result, even if replay refuses.
 // Use its exact canonical bytes rather than the possibly undone live state.
 const p=life.persistence,opened=host(true,true);
 let phase='save';
 try{
  const bytes=timed(p,'save',()=>nwEncodeNativeDocument(after.document));
  p.saveBytes=typeof bytes==='string'?Buffer.byteLength(bytes):bytes.byteLength;
  p.steps.push('encode');phase='open';
  timed(p,'open',()=>opened.open(bytes));
  // Archive order is canonical code-unit ID order, not live insertion order.
  // These fixtures have no relations or policy rules/locks and a single namespace.
  assert.equal(committed.world.relations.length,0);
  assert.equal(committed.world.policies.rules.length,0);
  assert.equal(committed.world.policies.locks.length,0);
  assert.equal(committed.world.allocation.namespaces.length,1);
  const entities=[...committed.world.entities].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  assert.deepEqual(opened.view().document.project,{...committed,world:{...committed.world,entities}});
  assert.equal(opened.history().undo,0);assert.equal(opened.history().redo,0);
  p.steps.push('open');
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  p.status='resource-refusal';p.phase=phase;return;
 }
 const prior=opened.view(),priorHistory=opened.history(),world=prior.document.project.world;
 const old=world.entities.find(e=>e.id===input.id),q={operation:'replicate',targetIds:[input.id],mode:'copy',dx:0,dy:-10};
 phase='review';
 try{
  const r=timed(p,'review',()=>opened.previewReplication(q));assert.equal(opened.view(),prior);assert.deepEqual(opened.history(),priorHistory);
  phase='apply';const next=timed(p,'apply',()=>opened.applyMove(r,r.effects.map(e=>e.id)));
  const result=next.document.project.world,ids=new Set(world.entities.map(e=>e.id)),map=new Map(result.entities.map(e=>[e.id,e]));
  assert.equal(map.size,world.entities.length+1);
  for(const e of world.entities)assert.deepEqual(map.get(e.id),e);
  const added=result.entities.filter(e=>!ids.has(e.id));assert.equal(added.length,1);
  assert.deepEqual({...added[0],id:old.id},{...old,geometry:{...old.geometry,transform:{...old.geometry.transform,y:old.geometry.transform.y-10}}});
  assert.deepEqual(result.relations,world.relations);assert.equal(opened.history().undo,1);
  p.steps.push('subsequent-copy');p.editWork=opened.attemptWork();
  assert(p.editWork.indexReview?.localCalls>0);assert(p.editWork.indexApply?.localCalls>0);
  phase='oracle';timed(p,'oracle',()=>nwValidateRelationships(next.document.project,nwCreateStructureMeter()));p.steps.push('oracle');p.status='passed';
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  if(phase!=='oracle'){assert.equal(opened.view(),prior);assert.deepEqual(opened.history(),priorHistory);}
  p.status='resource-refusal';p.phase=phase;p.editWork=opened.attemptWork();
 }
}
function trial(row,input){
 const h=host(row.contender!=='reference',row.contender==='locality');row.phase='open';
 try{timed(row,'open',()=>h.open(input.bytes));}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.status='resource-refusal';row.code=code(e);return null;}
 const base=h.view(),history=h.history(),q=row.operation==='move'?{targetId:input.id,dx:-10,dy:0}:{operation:'replicate',targetIds:[input.id],mode:'copy',dx:-10,dy:0};
 let r,after;row.phase='review';
 try{
  r=measured(row,'review',()=>row.operation==='move'?h.previewMove(q):h.previewReplication(q));assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  row.phase='apply';after=measured(row,'apply',()=>h.applyMove(r,r.effects.map(e=>e.id)));
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);row.status='resource-refusal';row.code=code(e);row.work=h.attemptWork();return null;
 }
 row.status='accepted';row.work=h.attemptWork();
 if(row.contender==='locality'){assert(row.work.indexReview?.localCalls>0);assert(row.work.indexApply?.localCalls>0);}
 assert.equal(after.revision,base.revision+1);assert.equal(h.history().undo,1);
 const before=base.document.project.world,world=after.document.project.world,old=before.entities.find(e=>e.id===input.id);
 const map=new Map(world.entities.map(e=>[e.id,e]));assert.equal(map.size,world.entities.length);
 const changed={...old,geometry:{...old.geometry,transform:{...old.geometry.transform,x:old.geometry.transform.x-10}}};
 if(row.operation==='move'){
  assert.equal(world.entities.length,before.entities.length);assert.deepEqual(map.get(input.id),changed);
  for(const e of before.entities)if(e.id!==input.id)assert.deepEqual(map.get(e.id),e);
 }else{
  assert.equal(world.entities.length,before.entities.length+1);for(const e of before.entities)assert.deepEqual(map.get(e.id),e);
  const ids=new Set(before.entities.map(e=>e.id)),added=world.entities.filter(e=>!ids.has(e.id));assert.equal(added.length,1);assert.deepEqual({...added[0],id:old.id},changed);
 }
 assert.deepEqual(world.relations,before.relations);
 const m=nwCreateStructureMeter();
 try{timed(row,'oracle',()=>nwValidateRelationships(after.document.project,m));row.oracle='passed';}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.oracle='resource-refusal';}
 row.oracleWork=m.snapshot().spent;
 if(row.contender==='locality'&&[1024,2048].includes(row.population))endurance(row,h,base,after,input);
 return {project:after.document.project,effects:r.effects,connectivity:r.connectivity};
}
for(const population of [128,256,512,1024,2048,4096]){
 let input,fixtureRefusal=false;const preparation={};
 try{input=timed(preparation,'fixture',()=>fixture(population));}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;fixtureRefusal=true;}
 for(const operation of ['move','copy']){
  let reference=null,research=null;
  for(const contender of ['reference','research','locality']){
   const row={population,operation,contender,fixtureMs:preparation.fixtureMs};
   if(fixtureRefusal)Object.assign(row,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
   else{
    const outcome=trial(row,input);
    if(contender==='reference')reference=outcome;
    else{
     const prior=reference??research;
     if(prior){assert(outcome,'Research admission regression');assert.deepEqual(outcome,prior);row.parity='exact';}
     if(contender==='research')research=outcome;
     if(contender==='locality'&&outcome)assert.equal(row.oracle,'passed','Locality independent oracle must pass');
    }
   }
   rows.push(row);await save();console.log('ROYAL_LIVING_CITY '+JSON.stringify(row));
  }
 }
}
assert.equal(rows.length,36);

// VII-08-A: connected neighborhood baseline. Each tile has internally
// connected roads and real functional access; tiles are separate networks.
// No production Locality eligibility extension.
const neighborhoods=[],treasury=[];
const saveTreasury=()=>writeFile(dir+'/royal-treasury.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,rows:treasury},null,2)+'\n');
const treasuryContenders={move:['research'],copy:['research','connected-locality','radius-100'],split:['research','highway-proof-grid']};
const saveNeighborhoods=()=>writeFile(dir+'/united-neighborhoods.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,rows:neighborhoods},null,2)+'\n');
function neighborhoodFixture(tiles){
 const doc=structuredClone(host(false).generate({preset:'small',seed:42,name:'United Neighborhoods'}).document),w=doc.project.world,ns=w.allocation.namespaces[0];
 const originalEntities=w.entities,originalRelations=w.relations;
 w.entities=[];w.relations=[];
 for(let tile=0;tile<tiles;tile++){
  const offset=tile*200,ids=new Map([...originalEntities,...originalRelations].map(e=>[e.id,'e:'+ns.namespace+':'+(++ns.highWater)]));
  const point=p=>({...p,x:p.x+offset}),poly=p=>({outer:p.outer.map(point),holes:p.holes.map(h=>h.map(point))});
  for(const original of originalEntities){
   const e=structuredClone(original),g=e.geometry;e.id=ids.get(e.id);
   if(g.kind==='localArea')g.transform.x+=offset;
   else if(g.kind==='area')g.polygons=g.polygons.map(poly);
   else if(g.kind==='point')g.position=point(g.position);
   else if(g.kind==='freePath')g.points=g.points.map(point);
   else if(g.kind==='path'){g.interior=g.interior.map(point);e.payload.startId=ids.get(e.payload.startId);e.payload.endId=ids.get(e.payload.endId);}
   else throw Error('Unexpected generated neighborhood geometry '+g.kind);
   w.entities.push(e);
  }
  for(const original of originalRelations){const e=structuredClone(original);e.id=ids.get(e.id);e.sourceId=ids.get(e.sourceId);e.targetId=ids.get(e.targetId);w.relations.push(e);}
 }
 const road=w.entities.find(e=>e.kind==='road'),connection=w.relations.find(r=>r.kind==='connection'&&r.targetId===road.id&&r.payload.targetPort.side==='left'),binding=w.relations.find(r=>r.kind==='access-binding'&&r.targetId===connection.sourceId);
 assert(binding);
 const counts={entities:w.entities.length,relations:w.relations.length,buildings:w.entities.filter(e=>e.kind==='building').length,roads:w.entities.filter(e=>e.kind==='road').length,junctions:w.entities.filter(e=>e.kind==='junction').length,accessPaths:w.entities.filter(e=>e.kind==='accessPath').length};
 assert.equal(counts.buildings,tiles*8);assert.equal(counts.accessPaths,counts.buildings);
 assert.equal(w.relations.filter(r=>r.kind==='access-binding').length,counts.buildings);
 assert.equal(w.relations.filter(r=>r.kind==='connection').length,counts.buildings);
 const requests={move:{targetId:binding.sourceId,dx:1,dy:0,allowClearance:false},copy:{operation:'replicate',targetIds:[binding.sourceId],mode:'copy',dx:24-connection.payload.targetPort.distance,dy:0},split:{operation:'road-split',targetId:road.id,distance:24}};
 return {bytes:nwEncodeNativeDocument(doc),counts,requests};
}
function neighborhoodTrial(row,input){
 const research=row.contender!=='reference';const h=host(research,research,research,'adaptive-seal',row.contender==='connected-locality'||row.radius!==undefined,row.radius??null,['highway-grid','highway-proof-grid','highway-grid-seal','highway-grid-seal-history'].includes(row.contender),['highway-proof-grid','highway-grid-seal','highway-grid-seal-history'].includes(row.contender),row.budgetFactor===2,row.liveAdmission===true,row.contender.startsWith('movement-'),row.contender.startsWith('movement-')&&row.contender!=='movement-bounds',['movement-proof-grid','movement-combined','movement-seal-bounds','movement-seal-grid','movement-vanguard-bounds','movement-vanguard-grid','movement-vanguard-grid-8','movement-vanguard-grid-32'].includes(row.contender),['movement-discovery-bounds','movement-seal-bounds','movement-vanguard-bounds'].includes(row.contender)?'bounds':['movement-discovery-grid','movement-combined','movement-seal-grid','movement-vanguard-grid','movement-vanguard-grid-8','movement-vanguard-grid-32'].includes(row.contender)?'grid':null,row.contender.includes('-seal')||row.contender.startsWith('movement-vanguard-'),row.contender.endsWith('-history')||row.contender.startsWith('movement-vanguard-'),row.contender.startsWith('movement-vanguard-'),row.contender==='movement-vanguard-grid-8'?8:row.contender==='movement-vanguard-grid-32'?32:null);row.phase='open';
 try{timed(row,'open',()=>h.open(input.bytes));}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.status='resource-refusal';row.code=code(e);return null;}
 const base=h.view(),history=h.history(),q=input.requests[row.operation];
 if(row.connected===true)assert.deepEqual(assertUnitedRoadNetwork(base.document.project),input.counts);
 let review,after;row.phase='review';
 try{
  review=measured(row,'review',()=>row.operation==='move'?h.previewCoordinated(q):row.operation==='copy'?h.previewReplication(q):h.previewRoad(q));
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);
  row.phase='apply';after=measured(row,'apply',()=>h.applyMove(review,review.effects.map(e=>e.id)));
 }catch(e){
  const c=code(e);if(!['RESOURCE_EXHAUSTED','GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','AUTHORITY_RESTRICTION','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','NO_VERIFIED_CANDIDATE','MOVE_STATION_CONFLICT','MOVE_ALTERNATE_CONFLICT'].includes(c))throw e;
  assert.equal(h.view(),base);assert.deepEqual(h.history(),history);row.status=c==='RESOURCE_EXHAUSTED'?'resource-refusal':'semantic-refusal';row.code=c;row.work=h.attemptWork();return null;
 }
 row.status='accepted';row.work=h.attemptWork();assert.equal(after.revision,base.revision+1);assert.equal(h.history().undo,1);
 const before=base.document.project.world,world=after.document.project.world;
 const byId=new Map(world.entities.map(e=>[e.id,e]));assert.equal(byId.size,world.entities.length);
 if(row.operation==='move'){
  const old=before.entities.find(e=>e.id===q.targetId),next=byId.get(q.targetId);
  assert.equal(next.geometry.transform.x,old.geometry.transform.x+q.dx);assert.equal(next.geometry.transform.y,old.geometry.transform.y+q.dy);
  assert(world.relations.some(r=>r.kind==='access-binding'&&r.sourceId===q.targetId));
 }else if(row.operation==='copy'){
  const original=new Set(before.entities.map(e=>e.id)),added=world.entities.filter(e=>!original.has(e.id)&&e.kind==='building');
  assert.equal(added.length,1);const old=before.entities.find(e=>e.id===q.targetIds[0]);
  assert.deepEqual(added[0].geometry,{...old.geometry,transform:{...old.geometry.transform,x:old.geometry.transform.x+q.dx,y:old.geometry.transform.y+q.dy}});
  const binding=world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===added[0].id);assert(binding);
  const connection=world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding.targetId);assert(connection);
  const points=byId.get(binding.targetId).geometry.points,first=points[0],last=points.at(-1);row.serviceDistance=Math.hypot(last.x-first.x,last.y-first.y);row.providerId=connection.targetId;
  if(row.radius!==undefined)assert(row.serviceDistance<=row.radius,'Copied route terminal outside discovery radius');
  for(const e of before.entities)assert.deepEqual(byId.get(e.id),e);
 }else{
  assert.equal(world.entities.filter(e=>e.kind==='road').length,before.entities.filter(e=>e.kind==='road').length+1);
  assert.equal(world.entities.filter(e=>e.kind==='junction').length,before.entities.filter(e=>e.kind==='junction').length+1);
  assert.equal(world.relations.filter(r=>r.kind==='access-binding').length,before.relations.filter(r=>r.kind==='access-binding').length);
  assert.equal(world.relations.filter(r=>r.kind==='connection').length,before.relations.filter(r=>r.kind==='connection').length);
 }
 const m=nwCreateStructureMeter();
 try{timed(row,'oracle',()=>nwValidateRelationships(after.document.project,m));row.oracle='passed';}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.oracle='resource-refusal';}
 row.oracleWork=m.snapshot().spent;
 if(row.liveAdmission===true&&row.oracle==='resource-refusal'){
  const fresh=nwCreateStructureMeter();
  try{timed(row,'gridOracle',()=>withUnitedAdmissionGrid(fresh,()=>nwValidateRelationships(after.document.project,fresh)));row.gridOracle='passed';}
  catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;row.gridOracle='resource-refusal';}
  row.gridOracleWork=fresh.snapshot().spent;
 }
 if(row.connected===true){row.network=assertUnitedRoadNetwork(after.document.project);assert.equal(row.network.servedBuildings,input.counts.buildings+(row.operation==='copy'?1:0));}
 row.replay=replayWitness(h,base,after);
 if(row.connected===true&&row.replay.status==='passed')assert.deepEqual(assertUnitedRoadNetwork(h.view().document.project),row.network);
 return {project:after.document.project,effects:review.effects,connectivity:review.connectivity};
}
for(const tiles of [1,4,16,32]){
 let input;const preparation={};try{input=timed(preparation,'fixture',()=>neighborhoodFixture(tiles));}catch(e){if(code(e)!=='RESOURCE_EXHAUSTED')throw e;}
 for(const operation of ['move','copy','split']){
  let reference=null,prior=null,researchOutcome=null,researchRow=null,localOutcome=null,localRow=null,highwayOutcome=null,highwayRow=null;
  for(const contender of operation==='copy'?['reference','research','connected-locality','radius-25','radius-50','radius-100','radius-200']:operation==='split'?['reference','research','highway-grid','highway-proof-grid']:['reference','research']){
   const row={tiles,buildings:tiles*8,operation,contender,fixtureMs:preparation.fixtureMs};if(contender.startsWith('radius-'))row.radius=Number(contender.slice(7));
   let treasuryControl=null;
   if(!input)Object.assign(row,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
   else{
    row.counts=input.counts;const outcome=neighborhoodTrial(row,input);treasuryControl=outcome;
    if(contender==='reference'){reference=outcome;prior=row;}
    else if(row.radius===undefined&&reference){if(!outcome){neighborhoods.push(row);await saveNeighborhoods();console.log('ROYAL_UNITED_NEIGHBORHOOD '+JSON.stringify(row));}assert(outcome,'Connected research admission regression');assert.deepEqual(outcome,reference);row.parity='exact';if(prior.replay.status==='passed')assert.equal(row.replay.status,'passed','Connected replay regression');}
    else if(row.radius===undefined&&prior?.status==='semantic-refusal'&&row.status!=='resource-refusal'){assert.equal(row.status,prior.status);assert.equal(row.code,prior.code);row.parity='semantic';}
    if(contender==='research'){researchOutcome=outcome;researchRow=row;}
    if(contender==='connected-locality'){
     if(researchOutcome){assert(outcome,'Connected Locality admission regression');assert.deepEqual(outcome,researchOutcome);row.researchParity='exact';if(researchRow.replay.status==='passed')assert.equal(row.replay.status,'passed','Connected Locality replay regression');}
     else if(researchRow.status==='semantic-refusal'&&row.status!=='resource-refusal'){assert.equal(row.status,researchRow.status);assert.equal(row.code,researchRow.code);row.researchParity='semantic';}
     if(outcome)assert.equal(row.oracle,'passed','Connected Locality requires independent reference oracle');localOutcome=outcome;localRow=row;
    }
    if(['highway-grid','highway-proof-grid'].includes(contender)){
     if(researchOutcome){if(!outcome){neighborhoods.push(row);await saveNeighborhoods();console.log('ROYAL_UNITED_NEIGHBORHOOD '+JSON.stringify(row));}assert(outcome,'Highway grid admission regression');assert.deepEqual(outcome,researchOutcome);row.researchParity='exact';if(researchRow.replay.status==='passed')assert.equal(row.replay.status,'passed','Highway grid replay regression');}
     else if(researchRow.status==='semantic-refusal'&&row.status!=='resource-refusal'){assert.equal(row.status,researchRow.status);assert.equal(row.code,researchRow.code);row.researchParity='semantic';}
     if(outcome)assert.equal(row.oracle,'passed','Highway grid requires independent reference oracle');
     if(contender==='highway-grid'){highwayOutcome=outcome;highwayRow=row;}
     else{
      if(highwayOutcome){if(!outcome){neighborhoods.push(row);await saveNeighborhoods();console.log('ROYAL_UNITED_NEIGHBORHOOD '+JSON.stringify(row));}assert(outcome,'Highway proof grid admission regression');assert.deepEqual(outcome,highwayOutcome);row.highwayParity='exact';if(highwayRow.replay.status==='passed')assert.equal(row.replay.status,'passed','Highway proof grid replay regression');}
      else if(highwayRow.status==='semantic-refusal'&&row.status!=='resource-refusal'){assert.equal(row.status,highwayRow.status);assert.equal(row.code,highwayRow.code);row.highwayParity='semantic';}
     }
    }
    if(row.radius!==undefined){
     if(outcome)assert.equal(row.oracle,'passed','Radius contender requires independent reference oracle');
     row.controlComparison=localOutcome?(outcome?(JSON.stringify(outcome)===JSON.stringify(localOutcome)?'exact':'changed-result'):'lost-accepted-control'):(outcome?'new-acceptance':'both-refused');
     row.controlStatus=localRow.status;
    }
   }
   neighborhoods.push(row);await saveNeighborhoods();console.log('ROYAL_UNITED_NEIGHBORHOOD '+JSON.stringify(row));
   if(tiles>=16&&treasuryContenders[operation].includes(contender)){
    const doubled={tiles,buildings:tiles*8,operation,contender,fixtureMs:preparation.fixtureMs,budgetFactor:2,controlStatus:row.status};if(row.radius!==undefined)doubled.radius=row.radius;
    let result=null;
    if(!input)Object.assign(doubled,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
    else{doubled.counts=input.counts;result=neighborhoodTrial(doubled,input);}
    doubled.controlComparison=row.status==='accepted'?(doubled.status==='accepted'?'exact':'lost-accepted-control'):(doubled.status==='accepted'?'new-acceptance':'both-refused');
    treasury.push(doubled);await saveTreasury();console.log('ROYAL_TREASURY '+JSON.stringify(doubled));
    if(row.status==='accepted'){
     assert(result,'Doubled allowance admission regression');
     // Exact committed outcome is retained outside the control trial's local block.
     assert.deepEqual(result,treasuryControl,'Doubled allowance result regression');
     if(row.replay?.status==='passed')assert.equal(doubled.replay.status,'passed','Doubled allowance replay regression');
    }
   }
  }
 }
}
assert.equal(neighborhoods.length,52);assert.equal(treasury.length,12);

 
// VII-09B: independent connected-city frontier, retain the original isolated
// neighborhood and Treasury controls unchanged. Never raise native limits.
const united=[],unitedPreparation=[];
const saveUnited=()=>writeFile(dir+'/united-kingdom.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,preparation:unitedPreparation,rows:united},null,2)+'\n');
const unitedContenders={move:['reference','research'],copy:['reference','research','radius-100'],split:['reference','research','highway-proof-grid'],'connector-split':['reference','highway-proof-grid']};
for(const tiles of [16,32,64,128]){
 const preparation={tiles,buildings:tiles*8};let input;
 try{
  input=timed(preparation,'fixture',()=>unitedCityFixture(tiles));preparation.status='prepared';preparation.counts=input.counts;
  input.requests['connector-split']={operation:'road-split',targetId:input.bridges[0],distance:52};
 }catch(e){
  if(code(e)!=='RESOURCE_EXHAUSTED')throw e;
  preparation.status='resource-refusal';preparation.code=code(e);preparation.diagnosticWork=nwGetDiagnostic(e)?.work??null;
 }
 unitedPreparation.push(preparation);await saveUnited();
 // At 1024 buildings, 4095 entities leave no room for two-entity edits.
 for(const [operation,contenders] of Object.entries(unitedContenders)){
  if(tiles===128&&operation!=='move')continue;
  let reference=null,referenceRow=null,research=null,researchRow=null;
  for(const contender of contenders){
   const row={tiles,buildings:tiles*8,operation,contender,connected:true,fixtureMs:preparation.fixtureMs};
   if(contender==='radius-100')row.radius=100;
   let outcome=null;
   if(!input)Object.assign(row,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
   else{row.counts=input.counts;outcome=neighborhoodTrial(row,input);}
   // Exact result comparison for unchanged policy. Radius is a separate
   // discovery policy, and its differences must remain visible.
   function compare(prior,priorRow,key){
    if(!priorRow)return;
    if(prior){assert(outcome,'United Kingdom admission regression');assert.deepEqual(outcome,prior);row[key]='exact';if(priorRow.replay?.status==='passed')assert.equal(row.replay.status,'passed','United Kingdom replay regression');}
    else if(priorRow.status==='semantic-refusal'&&row.status!=='resource-refusal'){assert.equal(row.status,priorRow.status);assert.equal(row.code,priorRow.code);row[key]='semantic';}
   }
   if(contender==='reference'){reference=outcome;referenceRow=row;}
   else if(contender==='radius-100'){
    row.controlStatus=researchRow.status;row.controlComparison=research?(outcome?(JSON.stringify(outcome)===JSON.stringify(research)?'exact':'changed-result'):'lost-accepted-control'):(outcome?'new-acceptance':'both-refused');
   }else{
    compare(reference,referenceRow,'parity');
    if(contender==='research'){research=outcome;researchRow=row;}
    else compare(research,researchRow,'researchParity');
   }
   united.push(row);await saveUnited();console.log('ROYAL_UNITED_KINGDOM '+JSON.stringify(row));
  }
 }
}
assert.equal(united.length,32);assert.equal(unitedPreparation.length,4);


// VII-09D: one detached document per population. Identical inputs to both
// encoders; both decoders receive identical bytes from a successful encoder.
// No host adoption, scope reuse, changed limits, or skipped validation.
const gatehouse=[],gatehousePreparation=[],liveGatehouse=[],march=[];
const saveMarch=()=>writeFile(dir+'/royal-march.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,rows:march},null,2)+'\n');
const saveLiveGatehouse=()=>writeFile(dir+'/royal-live-gatehouse.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,rows:liveGatehouse},null,2)+'\n');
const saveGatehouse=()=>writeFile(dir+'/royal-gatehouse.json',JSON.stringify({source:process.env.GITHUB_SHA,timing,preparation:gatehousePreparation,rows:gatehouse},null,2)+'\n');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function gatehouseAttempt(row,fn){
 const m=nwCreateStructureMeter();let result=null;
 try{result=timed(row,'admission',()=>fn(m));row.status='accepted';}
 catch(e){const d=nwGetDiagnostic(e);if(d?.code!=='RESOURCE_EXHAUSTED')throw e;row.status='resource-refusal';row.code=d.code;row.diagnosticWork=d.work??null;}
 row.work={limit:6000000,...m.snapshot()};
 return result;
}
for(const tiles of [16,32,64,128]){
 const preparation={tiles,buildings:tiles*8};
 const input=timed(preparation,'fixture',()=>buildUnitedCityDocument(tiles));preparation.counts=input.counts;
 gatehousePreparation.push(preparation);await saveGatehouse();
 let scanBytes=null,gridBytes=null,scanDocument=null,gridDocument=null;
 for(const contender of ['scan','grid']){
  const row={tiles,buildings:tiles*8,phase:'encode',contender};
  const bytes=gatehouseAttempt(row,m=>encodeUnitedAdmission(input.document,m,contender));
  if(bytes){row.bytes=bytes.byteLength;row.sha256=digest(bytes);if(contender==='scan')scanBytes=bytes;else gridBytes=bytes;}
  if(contender==='grid'&&scanBytes){
   assert(bytes,'Grid encode admission regression');assert.deepEqual(bytes,scanBytes,'Canonical archive bytes changed');row.parity='exact';
  }
  gatehouse.push(row);await saveGatehouse();console.log('ROYAL_GATEHOUSE '+JSON.stringify(row));
 }
 const bytes=scanBytes??gridBytes;
 for(const contender of ['scan','grid']){
  const row={tiles,buildings:tiles*8,phase:'decode',contender};
  if(!bytes){row.status='blocked';row.reason='no-encoded-archive';}
  else{
   row.bytes=bytes.byteLength;row.sha256=digest(bytes);row.encodedBy=scanBytes?'scan':'grid';
   const result=gatehouseAttempt(row,m=>decodeUnitedAdmission(bytes,m,contender));
   if(result){
    row.network=assertUnitedRoadNetwork(result.document.project);assert.deepEqual(row.network,input.counts);
    // Independently compare every native record against the source, ignoring
    // only canonical inventory ordering, never vertex or route ordering.
    const normalize=d=>{const x=structuredClone(d),w=x.project.world;const order=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;w.entities.sort(order);w.relations.sort(order);return x;};
    assert.deepEqual(normalize(result.document),normalize(input.document),'Decoded source changed');row.sourceParity='exact';
    if(contender==='scan')scanDocument=result.document;else gridDocument=result.document;
   }
   if(contender==='grid'&&scanDocument){assert(result,'Grid decode admission regression');assert.deepEqual(result.document,scanDocument);row.parity='exact';}
  }
  gatehouse.push(row);await saveGatehouse();console.log('ROYAL_GATEHOUSE '+JSON.stringify(row));
 }

 // VII-09F: identical incoming bytes; the qualified host is the control.
 // Warm fact registration, independent adoption and render plan creation
 // are included. Save and reopen are separate synchronous timings.
 let control=null,controlRow=null;
 for(const contender of ['reference','live-grid']){
  const row={tiles,buildings:tiles*8,contender,steps:[]};
  const expected=scanDocument??gridDocument;
  let outcome=null;
  if(!bytes||!expected){row.status='blocked';row.reason=!bytes?'no-encoded-archive':'no-decoded-archive';}
  else{
   row.bytes=bytes.byteLength;row.sha256=digest(bytes);
   const h=contender==='reference'?host(false):host(true,true,true,'adaptive-seal',false,null,false,false,false,true);
   h.generate({preset:'small',seed:42,name:'Gatehouse control'});
   let before=h.view(),history=h.history(),facts=h.factStats(),opened=null,saved=null;
   try{
    row.phase='open';opened=timed(row,'open',()=>h.open(bytes));
    assert.equal(h.view(),opened);assert.equal(opened.revision,before.revision+1);assert.notEqual(opened.session,before.session);
    assert.deepEqual(opened.document,expected);assert.deepEqual(assertUnitedRoadNetwork(opened.document.project),input.counts);
    assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);
    row.adoptionWork=h.factStats().adoptionWork;row.network=input.counts;
    row.renderPlan={areas:opened.plan.areas.length,roads:opened.plan.roads.length,paths:opened.plan.paths.length,junctions:opened.plan.junctions.length};
    assert.equal(row.renderPlan.roads,input.counts.roads);assert.equal(row.renderPlan.paths,input.counts.accessPaths);assert.equal(row.renderPlan.junctions,input.counts.junctions);
    row.steps.push('open');before=h.view();history=h.history();facts=h.factStats();
    row.phase='save';saved=timed(row,'save',()=>h.save());assert.deepEqual(saved,bytes);
    assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.deepEqual(h.factStats(),facts);
    row.savedSha256=digest(saved);row.steps.push('save');
    row.phase='reopen';const reopened=timed(row,'reopen',()=>h.open(saved));
    assert.equal(h.view(),reopened);assert.equal(reopened.revision,before.revision+1);assert.notEqual(reopened.session,before.session);
    assert.deepEqual(reopened.document,opened.document);assert.deepEqual(reopened.plan,opened.plan);assert.deepEqual(assertUnitedRoadNetwork(reopened.document.project),input.counts);
    assert.equal(h.history().undo,0);assert.equal(h.history().redo,0);
    row.reopenWork=h.factStats().adoptionWork;row.steps.push('reopen');row.status='accepted';row.exactRoundTrip=true;
    outcome={document:reopened.document,plan:reopened.plan};
   }catch(e){
    const d=nwGetDiagnostic(e);if(d?.code!=='RESOURCE_EXHAUSTED')throw e;
    assert.equal(h.view(),before);assert.deepEqual(h.history(),history);assert.deepEqual(h.factStats(),facts);
    row.status='resource-refusal';row.code=d.code;row.diagnosticWork=d.work??null;row.atomic=true;
   }
  }
  if(contender==='reference'){control=outcome;controlRow=row;}
  else if(control){assert(outcome,'Live Gatehouse admission regression');assert.deepEqual(outcome,control);row.parity='exact';}
  else if(controlRow.steps.includes('open'))assert(row.steps.includes('open'),'Live Gatehouse open regression');
  liveGatehouse.push(row);await saveLiveGatehouse();console.log('ROYAL_LIVE_GATEHOUSE '+JSON.stringify(row));
 }

 // VII-10B: preserve existing controls; isolate movement bounds against
 // the same research host, with live admission enabled for both contenders.
 const editInput={...input,bytes,requests:{...input.requests,'connector-split':{operation:'road-split',targetId:input.bridges[0],distance:52}}};
 const study={move:['research','movement-bounds','movement-candidate-grid','movement-proof-grid','movement-discovery-bounds','movement-discovery-grid','movement-combined','movement-seal-bounds','movement-seal-grid','movement-vanguard-bounds','movement-vanguard-grid','movement-vanguard-grid-8','movement-vanguard-grid-32'],copy:['radius-100','radius-100-seal','radius-100-seal-history'],split:['highway-proof-grid','highway-grid-seal','highway-grid-seal-history'],'connector-split':['highway-proof-grid','highway-grid-seal','highway-grid-seal-history']};
 for(const [operation,contenders] of Object.entries(study)){
  const controls=new Map();let acceptedOutcome=null;
  for(const contender of contenders){
   const row={tiles,buildings:tiles*8,operation,contender,connected:true,liveAdmission:true,fixtureMs:preparation.fixtureMs,counts:input.counts};
   if(['radius-100-seal','radius-100-seal-history'].includes(contender))row.radius=100;
   if(contender==='radius-100')row.radius=100;
   // These three exact operations add two entities (building + access path,
   // or road + junction). Do not attempt an impossible oversized fixture or
   // mislabel this preflight as a measured engine refusal.
   if(bytes&&operation!=='move'&&input.counts.entities+2>NW_LIMITS.entities){
    Object.assign(row,{archiveSha256:digest(bytes),phase:'capacity',status:'capacity-blocked',capacity:{entities:input.counts.entities,added:2,limit:NW_LIMITS.entities}});
    march.push(row);await saveMarch();console.log('ROYAL_MARCH '+JSON.stringify(row));continue;
   }
   let outcome=null;
   if(!bytes)Object.assign(row,{phase:'fixture',status:'resource-refusal',code:'RESOURCE_EXHAUSTED'});
   else{row.archiveSha256=digest(bytes);outcome=neighborhoodTrial(row,editInput);}
   if(operation==='move'||contender.includes('-seal')){
    if(contender!=='research'){
     const key=/^movement-vanguard-grid-(8|32)$/.test(contender)?'movement-vanguard-grid':contender.startsWith('movement-vanguard-')?contender.replace('vanguard','seal'):contender.endsWith('-history')?contender.slice(0,-8):operation==='copy'?'radius-100':operation!=='move'?'highway-proof-grid':contender==='movement-bounds'?'research':contender==='movement-candidate-grid'?'movement-bounds':contender==='movement-seal-bounds'?'movement-discovery-bounds':contender==='movement-seal-grid'?'movement-combined':'movement-candidate-grid';
     const {outcome:prior,row:priorRow}=controls.get(key);
     const cellTrial=/^movement-vanguard-grid-(8|32)$/.test(contender);
     const editResourceRegression=cellTrial&&!!prior&&!outcome&&row.status==='resource-refusal'&&row.code==='RESOURCE_EXHAUSTED'&&['review','apply'].includes(row.phase)&&row.work?.[row.phase]?.success===false;
     if(editResourceRegression){
      // A losing experimental cell size is not ratified. The transaction
      // runner already asserted unchanged accepted view and history.
      row.capacityRegression='edit';
     }else if(prior){
      if(!outcome)console.log('ROYAL_MARCH_REJECTED '+JSON.stringify(row));
      assert(outcome,contender+' admission regression');assert.deepEqual(outcome,prior);row.parity='exact';
      if(priorRow.replay?.status==='passed'){
       if(cellTrial&&row.replay?.status==='resource-refusal'&&['undo','redo'].includes(row.replay.phase)&&row.replay.refusalWork?.success===false&&row.replay.refusalWork.limit===4000000)row.capacityRegression='history';
       else assert.equal(row.replay.status,'passed',contender+' replay regression');
      }
      if(priorRow.oracle==='passed')assert.equal(row.oracle,'passed',contender+' scan oracle regression');
       if(priorRow.gridOracle==='passed')assert.equal(row.gridOracle,'passed',contender+' grid oracle regression');
       if(contender.endsWith('-history'))assert.deepEqual(row.work,priorRow.work,'History-only contender must preserve exact edit work');
       if(['movement-vanguard-bounds','movement-vanguard-grid'].includes(contender))assert.deepEqual(row.work.apply,priorRow.work.apply,'Preflight must not alter Apply work');
      if(['movement-candidate-grid','movement-discovery-bounds','movement-discovery-grid'].includes(contender))assert.deepEqual(row.work.apply,priorRow.work.apply,'Discovery-only optimization must leave Apply work unchanged');
     }else if(priorRow.status==='semantic-refusal'&&row.status!=='resource-refusal'){
      assert.equal(row.status,priorRow.status);assert.equal(row.code,priorRow.code);row.parity='semantic';
     }
     row.comparedTo=key;
    }
    if(outcome){if(acceptedOutcome){assert.deepEqual(outcome,acceptedOutcome);row.acceptedParity='exact';}else acceptedOutcome=outcome;}
    controls.set(contender,{row,outcome});
   }
   if(operation!=='move'&&!contender.includes('-seal')){controls.set(contender,{row,outcome});if(outcome)acceptedOutcome=outcome;}
   march.push(row);await saveMarch();console.log('ROYAL_MARCH '+JSON.stringify(row));
  }
 }
}
assert.equal(gatehouse.length,16);assert.equal(gatehousePreparation.length,4);assert.equal(liveGatehouse.length,8);assert.equal(march.length,88);

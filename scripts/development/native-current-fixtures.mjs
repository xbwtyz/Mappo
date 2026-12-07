// Current F fixtures retain the exact established Coronation inputs and sequence.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nwCreateEditorHost as nwCreateInactiveTwoKHost} from '../../src/native/engine/preview-host.js';
import {nwGetDiagnostic} from '../../src/native/engine/world-diagnostic.js';
import {buildUnitedCityDocument,assertUnitedRoadNetwork} from './royal-connected-fixture.mjs';
import {twoThousandOperationCases,accelerationLawFactory} from './royal-memory-baseline.mjs';
const hash=s=>createHash('sha256').update(s).digest('hex'),bytes=d=>new TextEncoder().encode(JSON.stringify(d));
export const CORONATION_LAYOUTS=Object.freeze(['compact','stretched','sparse','complex']);
export const CORONATION_CASES=Object.freeze(['direct-far','copy-functional','access-repair','rotate-parcel-15','road-bend','move-region']);
const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id<b.id?-1:1),relations:[...p.world.relations].sort((a,b)=>a.id<b.id?-1:1)}});
const clock=run=>{const start=performance.now();try{return {value:run(),ms:performance.now()-start};}catch(error){error.coronationElapsedMs=performance.now()-start;throw error;}};
export async function coronationFixture(layout,{buildings=2048}={}){
 assert(CORONATION_LAYOUTS.includes(layout));assert([32,2048].includes(buildings));const tiles=buildings/8,columns=layout==='stretched'?1:Math.min(layout==='compact'||layout==='sparse'?16:4,tiles),input=buildUnitedCityDocument(tiles,{columns,capacityAudit:true});
 if(layout==='sparse'){
  const perTile=(input.document.project.world.entities.length-input.bridges.length)/tiles;assert(Number.isInteger(perTile));
  for(let tile=0;tile<tiles;tile++){const dx=tile%columns*400,dy=Math.floor(tile/columns)*64,point=p=>({...p,x:p.x+dx,y:p.y+dy});for(const e of input.document.project.world.entities.slice(tile*perTile,(tile+1)*perTile)){const g=e.geometry;if(g.kind==='localArea'){g.transform.x+=dx;g.transform.y+=dy;}else if(g.kind==='area')g.polygons=g.polygons.map(p=>({outer:p.outer.map(point),holes:p.holes.map(r=>r.map(point))}));else if(g.kind==='point')g.position=point(g.position);else if(g.kind==='freePath')g.points=g.points.map(point);else if(g.kind==='path')g.interior=g.interior.map(point);else throw Error('Unknown fixture geometry');}}
 }
 if(layout==='complex'){
  const b=input.document.project.world.entities.find(e=>e.id===input.requests.move.targetId);b.geometry.polygons=[{outer:[{x:0,y:0},{x:6,y:0},{x:6,y:7},{x:5,y:8},{x:0,y:8}],holes:[[{x:1,y:2},{x:1,y:4},{x:2,y:4},{x:2,y:2}]]}];
  let n=910000;const h=nwCreateInactiveTwoKHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(bytes(input.document));for(const id of ['rotate-parcel-15','road-bend']){const c=twoThousandOperationCases({...input,document:h.view().document}).find(x=>x.id===id);if(id==='road-bend')c.request.interior[0].y+=.125;const r=h[c.method](c.request,...c.args);h.applyMove(r,r.effects.map(e=>e.id));}input.document=structuredClone(h.view().document);
 }
 input.counts=assertUnitedRoadNetwork(input.document.project);assert.equal(input.counts.buildings,buildings);input.layout=layout;input.synthetic=true;return input;
}
export async function measureCoronationSession({buildings=2048,runtime=null,beforeStep=null}={}){
 const input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true}),oracle=await accelerationLawFactory({numbers:true});let n=740000;const diagnosticOf=runtime?.diagnostic??nwGetDiagnostic,h=(runtime?.create??nwCreateInactiveTwoKHost)({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-06T00:00:00.000Z'});h.open(bytes(input.document));const initial=['group-buildings-8','rotate-parcel-15','resize-parcel','vertex-parcel','split-local','road-width','road-bend','junction-create','road-draw','land-create','move-region','move-settlement','container-create','copy-functional','direct-far'],tail=['direct-far','move-region','vertex-parcel','road-width','container-create'],snapshots=[h.view().document.project],rows=[],blocked=[],proofs=[];
 for(let i=0;i<40;i++){
  const id=i<15?initial[i]:tail[(i-15)%tail.length],c=twoThousandOperationCases({...input,document:h.view().document}).find(x=>x.id===id),q=c.request,offset=i<15?10000+i*1000:50000+i*1000;
  if(['land-create','container-create'].includes(id))Object.assign(q,{minX:offset,minY:offset,maxX:offset+10,maxY:offset+10});if(id==='junction-create')Object.assign(q,{x:offset,y:offset});if(id==='road-draw')q.nodes=[{x:offset,y:offset},{x:offset+40,y:offset}];
  if(i>=15){const sign=Math.floor((i-15)/5)%2?-1:1;if(id==='direct-far'){q.dx=0;q.dy=sign;}if(id==='move-region'){q.dx=sign;q.dy=0;}if(id==='vertex-parcel'){q.dx=sign*.125;q.dy=0;}if(id==='road-width')q.width+=sign<0?-.5:0;}
  if(beforeStep!==null){assert.equal(typeof beforeStep,'function');beforeStep(h.view().document,c,i+1);}const before=h.view(),history=h.history();let preview,apply;try{preview=clock(()=>h[c.method](q,...c.args));assert.equal(h.view(),before);h.cancelMove();assert.equal(h.view(),before);const r=h[c.method](q,...c.args);apply=clock(()=>h.applyMove(r,r.effects.map(e=>e.id)));}catch(e){const diagnostic=diagnosticOf(e);assert.equal(diagnostic?.code,'RESOURCE_EXHAUSTED');assert.equal(h.view(),before);assert.deepEqual(h.history(),history);blocked.push({step:i+1,id,request:q,diagnostic,work:h.attemptWork(),atomic:true,elapsedMs:e.coronationElapsedMs??null});break;}
  snapshots.push(h.view().document.project);rows.push({step:i+1,id,request:q,reviewMs:preview.ms,applyMs:apply.ms,work:h.attemptWork(),history:h.history()});if(i%5===4){const m=oracle.meter();assert.deepEqual(oracle.decodeAdmission(bytes(h.view().document),m,'grid').document.project,h.view().document.project);proofs.push({step:i+1,status:'passed',limit:6000000,...m.snapshot()});}
 }
 const retained=h.history().undo,allocation=h.view().document.project.world.allocation,replays=[];
 for(const direction of ['undo','redo'])for(let i=0;i<retained;i++){const run=clock(()=>h[direction]()),index=direction==='undo'?snapshots.length-2-i:snapshots.length-retained+i,expected=structuredClone(snapshots[index]);expected.world.allocation=allocation;assert.deepEqual(run.value.document.project,expected);assert(h.historyWork().success);replays.push({direction,ms:run.ms,work:h.historyWork()});}
 const q={...input.requests.move,dx:0,dy:1},refusal=(run,code)=>{const before=h.view(),history=h.history();assert.throws(run,e=>diagnosticOf(e)?.code===code);assert.equal(h.view(),before);assert.deepEqual(h.history(),history);};let r=h.previewCoordinated(q);refusal(()=>h.applyMove(r,[]),'CONSENT_REQUIRED');h.cancelMove();refusal(()=>h.applyMove(r,r.effects.map(e=>e.id)),'STALE_REVIEW');h.undo();r=h.previewCoordinated(q);h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().redo,0);assert.deepEqual(h.view().document.project.world.allocation,allocation);refusal(()=>h.open(bytes({format:999})),'INVALID_INPUT');const after=h.view().document.project,saved=h.save();h.open(saved);assert.deepEqual(sorted(h.view().document.project),sorted(after));assert.equal(h.history().undo,0);const m=oracle.meter();assert.deepEqual(oracle.decodeAdmission(bytes(h.view().document),m,'grid').document.project,h.view().document.project);
 return {version:1,source:process.env.GITHUB_SHA??null,buildings,planned:40,status:rows.length===40?'passed':'partial',rows,blocked,proofs,retained,evicted:rows.length-retained,notAttempted:40-rows.length-blocked.length,replays,consent:true,stale:true,branch:true,invalidImport:true,reopened:true,consumedAllocation:true,independent:{status:'passed',limit:6000000,...m.snapshot()},archiveBytes:saved.length};
}


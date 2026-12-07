import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {buildNativePreviewGraph} from './native-standalone.mjs';
// Bounded editing audit, not a performance optimization or permission change.
import assert from 'node:assert/strict';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {buildUnitedCityDocument} from './royal-connected-fixture.mjs';
import {nwDecodeNativeDocument} from '../../src/native/world-archive.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {withUnitedAdmissionGrid} from './royal-connected-fixture.mjs';
import {nwGetDiagnostic,nwGetDiagnosticCauses} from '../../src/native/engine/world-diagnostic.js';
import {nwAdminFocus} from '../../src/native/preview-administration.js';
export const REALITY_ANGLES=Object.freeze([15,30,45,90,135,180,225,270,315,345]);
export function realityCases(input){
 const target=input.requests.move.targetId,cases=[];
 for(const angleDegrees of REALITY_ANGLES)cases.push({id:'building-rotate-'+angleDegrees,method:'previewRotation',request:{operation:'rotate',targetIds:[target],angleDegrees}});
 for(const [dx,dy]of [[1,0],[0,1],[1,1],[-1,-1],[10,10]])cases.push({id:'building-move-'+dx+','+dy,method:'previewCoordinated',request:{targetId:target,dx,dy,allowClearance:false}});
 for(const factor of [.9,1.1,1.5])cases.push({id:'building-scale-'+factor,method:'previewScale',request:{operation:'scale',mode:'resize',targetIds:[target],factor}});
 const w=input.document.project.world,parcel=w.entities.find(e=>e.kind==='parcel').id;
 cases.push({id:'parcel-direct-move',method:'previewMove',request:{targetId:parcel,dx:5000,dy:0}},{id:'parcel-unified-move',method:'previewCoordinated',request:{targetId:parcel,dx:5000,dy:0,allowClearance:false}});
 for(const kind of ['region','settlement'])cases.push({id:kind+'-unified-move',method:'previewCoordinated',request:{targetId:w.entities.find(e=>e.kind===kind).id,dx:1,dy:0,allowClearance:false}});
 return cases;
}
export function auditRealityEngine({buildings=32}={}){
 assert([32,2048].includes(buildings));const input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true}),rows=[];
 for(const c of realityCases(input)){
  let n=100000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-07T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),history=h.history(),times={},clock=(k,f)=>{const t=performance.now();try{return f();}finally{times[k]=performance.now()-t;}};
  let r=clock('review',()=>h[c.method](c.request));assert.equal(h.view(),before);h.cancelMove();assert.equal(h.view(),before);assert.deepEqual(h.history(),history);r=h[c.method](c.request);const after=clock('apply',()=>h.applyMove(r,r.effects.map(e=>e.id))),work=h.attemptWork();assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
  clock('undo',()=>h.undo());const expected=structuredClone(before.document.project);expected.world.allocation=after.document.project.world.allocation;assert.deepEqual(h.view().document.project,expected);clock('redo',()=>h.redo());assert.deepEqual(h.view().document.project,after.document.project);rows.push({id:c.id,status:'passed',times,work:{review:work.review,apply:work.apply},cancel:true,exactReplay:true});
 }
 return {buildings,rows};
}
export function auditRealityFocus(){
 const input=buildUnitedCityDocument(256,{columns:4,capacityAudit:true});let n=120000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0')});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const before=h.view(),id=before.document.project.world.entities.find(e=>e.kind==='parcel').id,r=h.previewMove({targetId:id,dx:5000,dy:0}),accepted=nwAdminFocus(before.plan,[id],1600,800),expected=nwAdminFocus(r.plan,[id],1600,800),actual=nwAdminFocus(before.plan,[id],1600,800,r.plan);assert.equal(expected.x-accepted.x,5000);assert.deepEqual(actual,expected);assert.equal(h.view(),before);assert.equal(h.history().undo,0);h.cancelMove();assert.equal(h.view(),before);
 const q={targetId:id,dx:5000,dy:0},next=h.previewCoordinated({...q,allowClearance:false}),after=h.applyMove(next,next.effects.map(e=>e.id)),work=h.attemptWork();
 assert(work.review.success&&work.apply.success);assert.equal(work.review.limit,2000000);assert.equal(work.apply.limit,4000000);
 assert.deepEqual(after.document.project.world.entities.filter(e=>e.id!==id),before.document.project.world.entities.filter(e=>e.id!==id));assert.deepEqual(after.document.project.world.relations,before.document.project.world.relations);
 const m=nwCreateStructureMeter();assert.deepEqual(withUnitedAdmissionGrid(m,()=>nwDecodeNativeDocument(new TextEncoder().encode(JSON.stringify(after.document)),m)).document.project,after.document.project);
 h.undo();const undone=structuredClone(before.document.project);undone.world.allocation=after.document.project.world.allocation;assert.deepEqual(h.view().document.project,undone);h.redo();assert.deepEqual(h.view().document.project,after.document.project);
 const locked=structuredClone(input.document);locked.project.world.policies.locks.push({targetId:id,aspect:'pose'});h.open(new TextEncoder().encode(JSON.stringify(locked)));const lockBase=h.view(),lockHistory=h.history();
 for(const method of ['previewMove','previewCoordinated']){assert.throws(()=>h[method]({...q,...(method==='previewCoordinated'?{allowClearance:false}:{})}),e=>nwGetDiagnostic(e)?.code==='AUTHORITY_RESTRICTION'||nwGetDiagnostic(e)?.code==='NO_VERIFIED_CANDIDATE'&&nwGetDiagnosticCauses(e).some(d=>d.code==='AUTHORITY_RESTRICTION'&&d.affectedRecordIds.includes(id)));assert.equal(h.view(),lockBase);assert.deepEqual(h.history(),lockHistory);}
 return {buildings:2048,id,accepted,expected,actual,reviewAtomic:true,cancelAtomic:true,work,independent:{limit:6000000,...m.snapshot()},unrelatedPreserved:true,lockedRefusalAtomic:true};
}

export function auditRealityChain({buildings=32}={}){
 const input=buildUnitedCityDocument(buildings/8,{columns:4,capacityAudit:true});let n=130000;const h=nwCreateEditorHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-07T00:00:00.000Z'});h.open(new TextEncoder().encode(JSON.stringify(input.document)));const initial=h.view().document.project,source=initial.world.entities.find(e=>e.kind==='parcel').id,snapshots=[initial],rows=[];let copied=null;
 for(const step of ['copy','move','rotate','resize']){
  const before=h.view(),history=h.history();let preview;
  if(step==='copy')preview=()=>h.previewReplication({operation:'replicate',mode:'copy',targetIds:[source],dx:5000,dy:0});
  if(step==='move')preview=()=>h.previewCoordinated({targetId:copied,dx:10,dy:1,allowClearance:false});
  if(step==='rotate')preview=()=>h.previewRotation({operation:'rotate',targetIds:[copied],angleDegrees:15});
  if(step==='resize')preview=()=>h.previewScale({operation:'scale',mode:'resize',targetIds:[copied],factor:1.1});
  const t=performance.now();let r=preview();h.cancelMove();assert.equal(h.view(),before);assert.deepEqual(h.history(),history);r=preview();h.applyMove(r,r.effects.map(e=>e.id));const project=h.view().document.project;
  if(step==='copy'){const prior=new Set(initial.world.entities.map(e=>e.id));copied=project.world.entities.find(e=>e.kind==='parcel'&&!prior.has(e.id))?.id;assert(copied);}
  snapshots.push(project);const work=h.attemptWork();assert(work.review.success&&work.apply.success);rows.push({step,status:'passed',ms:performance.now()-t,work:{review:work.review,apply:work.apply}});
 }
 const allocation=h.view().document.project.world.allocation;assert.equal(h.history().undo,4);
 for(let i=3;i>=0;i--){h.undo();const expected=structuredClone(snapshots[i]);expected.world.allocation=allocation;assert.deepEqual(h.view().document.project,expected);}
 for(let i=1;i<=4;i++){h.redo();assert.deepEqual(h.view().document.project,snapshots[i]);}
 h.undo();let r=h.previewScale({operation:'scale',mode:'resize',targetIds:[copied],factor:.95});h.applyMove(r,r.effects.map(e=>e.id));assert.equal(h.history().redo,0);const final=h.view().document.project,saved=h.save();h.open(saved);const sorted=p=>({...p,world:{...p.world,entities:[...p.world.entities].sort((a,b)=>a.id.localeCompare(b.id)),relations:[...p.world.relations].sort((a,b)=>a.id.localeCompare(b.id))}});assert.deepEqual(sorted(h.view().document.project),sorted(final));return {buildings,rows,retained:4,replays:8,branch:true,reopened:true,archiveBytes:saved.length};
}

export const REALITY_BASELINE='4181456ab16afb16edb8e57ae33ad8b2f69e09a7';
export async function buildRealityBaseline(){
 const root=resolve(fileURLToPath(new URL('../../src/native/',import.meta.url))),overlay=resolve(root,'engine'),cache=new Map(),hash=x=>createHash('sha256').update(x).digest('hex'),source=p=>{if(!cache.has(p))cache.set(p,execFileSync('git',['show',REALITY_BASELINE+':src/native/'+p],{encoding:'utf8',maxBuffer:8*1024*1024}));return cache.get(p);};
 const m=JSON.parse(source('engine/manifest.json')),names=new Set(m.modules.map(x=>x.name));for(const row of m.modules)assert.equal(hash(source('engine/'+row.name)),row.sha256);
 const html=await buildNativePreviewGraph(file=>dirname(file)===root&&names.has(basename(file))?resolve(overlay,basename(file)):file,file=>dirname(file)===overlay?source('engine/'+basename(file)):dirname(file)===root?source(basename(file)):readFile(file,'utf8'));assert.equal(hash(html),'abae181ee442b750cff444e5cbefaafa8875094d7d142af32f868e1ef2944ed8');return html;
}

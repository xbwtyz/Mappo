import test from 'node:test';
import assert from 'node:assert/strict';
import { NwDiagnosticError,nwCreateCandidateFailure,nwGetDiagnostic,nwGetDiagnosticCauses } from '../src/native/world-diagnostic.js';
import { nwBuildDiagnosticOverlay,nwDrawDiagnosticOverlay,nwDiagnosticAdvice } from '../src/native/preview-diagnostics.js';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
function fixture(preset='small'){let n=0;const host=nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});return {host,view:host.generate({preset,seed:42,name:'Eyes'})};}
test('terminal evidence keeps genuine strategy causes and resolves accepted records without guessing',()=>{
 const {view}=fixture(),id=view.plan.areas.find(a=>a.kind==='building').id,road=view.plan.roads[0].id,rel=view.document.project.world.relations[0].id;
 const geometry=new NwDiagnosticError('GEOMETRIC_CONFLICT','collision',{affectedRecordIds:[id,road]}),authority=new NwDiagnosticError('AUTHORITY_RESTRICTION','protected',{affectedRecordIds:[road,rel]});
 const error=nwCreateCandidateFailure('no candidate',[nwGetDiagnostic(geometry),nwGetDiagnostic(authority),{affectedRecordIds:[id]}]);
 assert.deepEqual(nwGetDiagnostic(error).affectedRecordIds,[id,road,rel]);assert.equal(nwGetDiagnosticCauses(error).length,2);
 assert(Object.isFrozen(error.diagnosticCauses));assert.equal(nwGetDiagnosticCauses(new Error('collision')).length,0);
 const overlay=nwBuildDiagnosticOverlay(view,error);assert.equal(overlay.records.length,2);assert.equal(overlay.unlocatedCount,1);assert(overlay.bounds);
 assert.equal(overlay.records.find(r=>r.row.id===road).category,'authority');assert.equal(overlay.records.find(r=>r.row.id===id).category,'geometry');
 const calls=[];const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...a)=>calls.push([k,...a])),set:(o,k,v)=>(o[k]=v,true)});
 nwDrawDiagnosticOverlay(ctx,overlay,{x:0,y:0,zoom:1},100,100);assert(calls.some(c=>c[0]==='stroke'));assert.equal(calls.at(-1)[0],'restore');
});
test('unlocated diagnostics and proposed retirements are distinct read-only evidence',()=>{
 const {host,view}=fixture(),id=view.plan.areas.find(a=>a.kind==='parcel').id;
 const unknown=new NwDiagnosticError('RESOURCE_EXHAUSTED','work exhausted');
 assert.equal(nwBuildDiagnosticOverlay(view,unknown).bounds,null);
 assert.equal(nwBuildDiagnosticOverlay(view,Error('collision '+id)),null);
 const review=host.previewClearance({operation:'retire',targetId:id}),overlay=nwBuildDiagnosticOverlay(view,null,review);
 assert(overlay.retirementCount>0);assert(overlay.records.some(r=>r.row.id===id&&r.category==='retirement'));assert.equal(host.view(),view);assert.equal(host.history().undo,0);
});

test('terminal overlay cannot expand beyond the bounded aggregate evidence',()=>{
 const {view}=fixture('medium'),ids=[...view.plan.areas,...view.plan.roads,...view.plan.paths,...view.plan.junctions].map(e=>e.id);
 assert(ids.length>32);
 const causes=[new NwDiagnosticError('GEOMETRIC_CONFLICT','first',{affectedRecordIds:ids.slice(0,32)}),new NwDiagnosticError('RELATIONSHIP_CONFLICT','second',{affectedRecordIds:ids.slice(32,64)})];
 const e=nwCreateCandidateFailure('no candidate',causes.map(nwGetDiagnostic)),o=nwBuildDiagnosticOverlay(view,e);
 assert.equal(o.records.length,32);assert(o.records.every(r=>e.diagnostic.affectedRecordIds.includes(r.row.id)));
});

import {nwValidateGeometry} from '../src/native/world-geometry.js';
import {nwValidateRelationships} from '../src/native/world-relationships.js';
test('Royal Clarity identifies actual records and their cause codes, with honest absence of evidence',()=>{
 const {view}=fixture(),building=view.document.project.world.entities.find(e=>e.kind==='building'),binding=view.document.project.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===building.id),road=view.plan.roads[0];
 const error=nwCreateCandidateFailure('no candidate',[nwGetDiagnostic(new NwDiagnosticError('RELATIONSHIP_CONFLICT','bad entrance',{affectedRecordIds:[building.id,binding.id]})),nwGetDiagnostic(new NwDiagnosticError('GEOMETRIC_CONFLICT','obstruction',{affectedRecordIds:[building.id,road.id]}))]);
 const o=nwBuildDiagnosticOverlay(view,error),entry=o.evidence.find(e=>e.id===binding.id);
 assert.equal(entry.kind,'access-binding');assert.equal(entry.sourceId,binding.sourceId);assert.equal(entry.targetId,binding.targetId);
 assert.deepEqual(o.evidence.find(e=>e.id===building.id).codes,['NO_VERIFIED_CANDIDATE','RELATIONSHIP_CONFLICT','GEOMETRIC_CONFLICT']);
 assert.match(nwDiagnosticAdvice(o.diagnostic),/attempted strategies/);
 const empty=nwBuildDiagnosticOverlay(view,new NwDiagnosticError('INVALID_INPUT','bad number'));assert.deepEqual(empty.evidence,[]);assert.match(nwDiagnosticAdvice(empty.diagnostic),/entered values/);
});
test('shape and relationship checks preserve the genuine failure code and identify their actual inputs',()=>{
 const {view}=fixture(),shape=structuredClone(view.document.project),parcel=shape.world.entities.find(e=>e.kind==='parcel');
 const v=parcel.geometry.polygons[0].outer[0],x=v.x+1000,y=v.y+1000;
 parcel.geometry.polygons[0].holes.push([{x,y},{x,y:y+2},{x:x+2,y:y+2},{x:x+2,y}]);
 assert.throws(()=>nwValidateGeometry(shape),e=>nwGetDiagnostic(e)?.code==='GEOMETRIC_CONFLICT'&&nwGetDiagnostic(e).affectedRecordIds.includes(parcel.id));
 const relation=structuredClone(view.document.project),binding=relation.world.relations.find(r=>r.kind==='access-binding');
 binding.payload.entrance.key='missing-port';
 assert.throws(()=>nwValidateRelationships(relation),e=>nwGetDiagnostic(e)?.code==='RELATIONSHIP_CONFLICT'&&[binding.id,binding.sourceId,binding.targetId].every(id=>nwGetDiagnostic(e).affectedRecordIds.includes(id)));
});

test('Playability work exhaustion explains non-application and concrete recovery without changing the diagnostic',()=>{const error=new NwDiagnosticError('RESOURCE_EXHAUSTED','Native world structure: work exhausted'),d=error.diagnostic;assert.match(nwDiagnosticAdvice(d),/not applied/);assert.match(nwDiagnosticAdvice(d),/Cancel the preview/);assert.match(nwDiagnosticAdvice(d),/shorter road/);assert.equal(d.code,'RESOURCE_EXHAUSTED');});

// Real-city adversarial cohort. Independent witnesses use only accepted record
// data and ordinary arithmetic; production validation is an additional check.
import assert from 'node:assert/strict';
import {nwCreateEditorHost} from '../../src/native/preview-host.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwCanonicalWorldBytes} from '../../src/native/world-archive.js';
import {verifyRequestedGeometry} from './royal-inquisition-witness.mjs';

export const urbanTrials=Object.freeze(['small-served-move','toward-road','group-served-move','building-collision','road-footprint-collision','alternate-provider','rotate-served','resize-served','width-served','split-merge-served','reshape-served','move-shared-junction']);
const get=(p,id)=>p.world.entities.find(e=>e.id===id),project=h=>h.view().document.project;
const eq=(a,b)=>assert.deepEqual(nwCanonicalWorldBytes(a),nwCanonicalWorldBytes(b));
const pos=(p,t)=>({x:t.x+p.x*Math.cos(t.rotation)-p.y*Math.sin(t.rotation),y:t.y+p.x*Math.sin(t.rotation)+p.y*Math.cos(t.rotation)});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b,label,tol=.001001)=>assert(distance(a,b)<=tol,label+' distance '+distance(a,b));
const ring=e=>e.geometry.polygons[0].outer.map(p=>pos(p,e.geometry.transform));
const center=e=>{const r=ring(e);return {x:r.reduce((s,p)=>s+p.x,0)/r.length,y:r.reduce((s,p)=>s+p.y,0)/r.length};};
const roads=p=>p.world.entities.filter(e=>e.kind==='road');
const buildings=p=>p.world.entities.filter(e=>e.kind==='building');
const binding=(p,id)=>p.world.relations.find(r=>r.kind==='access-binding'&&r.sourceId===id);
const connection=(p,id)=>p.world.relations.find(r=>r.kind==='connection'&&r.sourceId===binding(p,id)?.targetId);
const end=(path,loc)=>path.geometry.points[loc.end==='start'?0:path.geometry.points.length-1];
const line=(p,r)=>[get(p,r.payload.startId).geometry.position,...r.geometry.interior,get(p,r.payload.endId).geometry.position];
function station(p,road,locator){
 const points=line(p,road);let left=locator.distance;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=distance(a,b);
  if(left<len&&left>0){const ux=(b.x-a.x)/len,uy=(b.y-a.y)/len,sign=locator.side==='left'?1:-1,r=road.payload.width/2;return {x:a.x+ux*left-uy*r*sign,y:a.y+uy*left+ux*r*sign};}
  left-=len;
 }
 throw Error('Independent witness: road station not interior');
}
// SAT for the generated city's convex rectangular/affinely transformed roots.
function overlap(a,b){
 for(const r of [a,b])for(let i=0;i<r.length;i++){
  const x=r[(i+1)%r.length].x-r[i].x,y=r[(i+1)%r.length].y-r[i].y,len=Math.hypot(x,y);
  assert(len>0);const project=p=>p.x*(-y/len)+p.y*(x/len),u=a.map(project),v=b.map(project);
  if(Math.min(...u)>=Math.max(...v)-1e-7||Math.min(...v)>=Math.max(...u)-1e-7)return false;
 }
 return true;
}
function independentCity(p){
 const bs=buildings(p),rings=bs.map(ring);
 for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++)assert(!overlap(rings[i],rings[j]),'Overlapping building interiors '+bs[i].id+' / '+bs[j].id);
 for(const b of bs){
  assert.equal(b.payload.functionalClass,'access-required');
  const link=binding(p,b.id),c=connection(p,b.id);assert(link&&c,'lost functional service '+b.id);
  const path=get(p,link.targetId),road=get(p,c.targetId);assert(path?.kind==='accessPath'&&road?.kind==='road');
  assert.equal(path.payload.rights,'public');assert.equal(road.payload.rights,'public');
  const port=b.payload.ports.find(x=>x.key===link.payload.entrance.key);assert(port);
  near(pos(port.point,b.geometry.transform),end(path,link.payload.providerPort),'entrance endpoint',1e-7);
  near(end(path,c.payload.sourcePort),station(p,road,c.payload.targetPort),'road station');
 }
}
function rootWitness(before,after,q,ids){
 // The strict isolated oracle expects unchanged relationships and inventory.
 // Here give it only the selected roots; the other records have their own
 // reviewed-effects and service-integrity checks below.
 const subset=p=>({world:{entities:ids.map(id=>get(p,id)),relations:[],policies:{},allocation:{}}});
 verifyRequestedGeometry(subset(before),subset(after),q,ids);
}
function preserve(before,after,review,ids,roadTopology){
 const effects=new Set(review.effects.map(e=>e.id)),selected=new Set(ids);
 const old=new Map(before.world.entities.map(e=>[e.id,e])),next=new Map(after.world.entities.map(e=>[e.id,e]));
 for(const e of before.world.entities){
  const n=next.get(e.id);
  if(!effects.has(e.id))assert.deepEqual(n,e,'unreviewed effect '+e.id);
  if(['building','parcel','region','settlement'].includes(e.kind)&&!selected.has(e.id))assert.deepEqual(n,e,'unselected land changed '+e.id);
  if(!roadTopology&&e.kind!=='accessPath')assert(n,'unexpected retirement '+e.id);
 }
 for(const e of after.world.entities)if(!old.has(e.id)){assert(effects.has(e.id),'unreviewed creation');assert(roadTopology?['road','junction','accessPath'].includes(e.kind):e.kind==='accessPath','unexpected creation '+e.kind);}
 for(const r of before.world.relations)if(!effects.has(r.id)||!['access-binding','connection'].includes(r.kind))assert.deepEqual(after.world.relations.find(x=>x.id===r.id),r,'unreviewed or administrative relation changed');
 for(const r of after.world.relations)if(!before.world.relations.some(x=>x.id===r.id))assert(effects.has(r.id)&&['access-binding','connection'].includes(r.kind),'unexpected relation created');
 assert.deepEqual(after.world.policies,before.world.policies);
 independentCity(after);nwValidateRelationships(after,nwCreateStructureMeter());
}
const cleanRefusal=e=>['GEOMETRIC_CONFLICT','RELATIONSHIP_CONFLICT','NO_VERIFIED_CANDIDATE','CANDIDATE_UNAVAILABLE','CANDIDATE_UNSUPPORTED','MOVE_STATION_CONFLICT','MOVE_ALTERNATE_CONFLICT','AUTHORITY_RESTRICTION'].includes(e?.diagnostic?.code);
function preview(h,q){
 if(q.operation==='coordinated-move')return h.previewCoordinated(q);
 if(q.operation==='group-translate')return h.previewGroup(q,false,false);
 if(q.operation==='rotate')return h.previewRotation(q,false);
 if(q.operation==='scale')return h.previewScale(q);
 return h.previewRoad(q);
}
function spec(p,seed){
 const bs=buildings(p),rs=roads(p);
 // Pick from all generated horizontal served roads; choose a second root
 // on the same side and a distinct adjacent same-row street.
 const horizontal=rs.filter(r=>{const l=line(p,r);return l.length===2&&l[0].y===l[1].y&&bs.some(b=>connection(p,b.id)?.targetId===r.id);});
 const road=horizontal[seed%horizontal.length],served=bs.filter(b=>connection(p,b.id)?.targetId===road.id),b=served[(seed>>>8)%served.length],c=center(b),side=connection(p,b.id).payload.targetPort.side;
 const peer=served.find(e=>e.id!==b.id&&connection(p,e.id).payload.targetPort.side===side);assert(peer);
 const rline=line(p,road),mid={x:(rline[0].x+rline[1].x)/2,y:rline[0].y},pc=center(peer);
 const adjacent=horizontal.filter(r=>r.id!==road.id&&line(p,r)[0].y===mid.y).sort((a,b)=>Math.abs(line(p,a)[0].x-mid.x)-Math.abs(line(p,b)[0].x-mid.x))[0];assert(adjacent);
 const adj=line(p,adjacent),otherX=(adj[0].x+adj[1].x)/2,sign=c.x<mid.x?1:-1;
 const move=(dx,dy)=>({operation:'coordinated-move',targetId:b.id,dx,dy,allowClearance:false});
 return [
  {name:'small-served-move',expect:'accept',q:move(sign,0),ids:[b.id]},
  {name:'toward-road',expect:'accept',q:move(0,c.y>mid.y?-1:1),ids:[b.id]},
  {name:'group-served-move',expect:'accept',q:{operation:'group-translate',targetIds:[b.id,peer.id],dx:1,dy:0},ids:[b.id,peer.id]},
  {name:'building-collision',expect:'refuse',q:move(pc.x-c.x,pc.y-c.y),ids:[b.id]},
  {name:'road-footprint-collision',expect:'refuse',q:move(mid.x-c.x,mid.y-c.y),ids:[b.id]},
  {name:'alternate-provider',expect:'accept',q:move(otherX-c.x,0),ids:[b.id],provider:adjacent.id},
  {name:'rotate-served',expect:'explore',q:{operation:'rotate',targetIds:[b.id],angleDegrees:seed%2?37:-37,pivot:c},ids:[b.id]},
  {name:'resize-served',expect:'explore',q:{operation:'scale',mode:'resize',targetIds:[b.id],factorX:1.15,factorY:.85,pivot:c},ids:[b.id]},
  {name:'width-served',expect:'accept',q:{operation:'road-width',targetId:road.id,width:5},ids:[]},
  {name:'split-merge-served',expect:'accept',q:{operation:'road-split',targetId:road.id,distance:24},ids:[],topology:true,merge:true},
  {name:'reshape-served',expect:'explore',q:{operation:'road-reshape',targetId:road.id,interior:[{x:mid.x,y:mid.y+(seed%2?.5:-.5)}]},ids:[],topology:true},
  {name:'move-shared-junction',expect:'explore',q:{operation:'coordinated-move',targetId:road.payload.endId,dx:0,dy:1,allowClearance:false},ids:[road.payload.endId],topology:true}
 ];
}
function operation(h,q,trial,row){
 const before=h.view(),base=before.document.project,history=h.history();let r;
 try{r=preview(h,q);}catch(e){
  assert.equal(h.view(),before,'failed Review changed accepted state');assert.deepEqual(h.history(),history);
  if(!cleanRefusal(e))throw e;
  row.code=e.diagnostic.code;row.message=e.message;
  return {refused:true};
 }
 assert.equal(h.view(),before,'Review changed accepted state');
 if(trial.expect==='refuse'){h.cancelMove();assert.equal(h.view(),before);return {unexpectedAcceptance:true};}
 const after=h.applyMove(r,r.effects.map(e=>e.id));assert.equal(after.revision,before.revision+1);
 const out=after.document.project;
 preserve(base,out,r,trial.ids,!!trial.topology);
 if(trial.ids.length&&trial.ids.every(id=>get(base,id).kind==='building')){
  rootWitness(base,out,q.operation==='coordinated-move'?{...q,operation:'translate'}:q,trial.ids);
 }else if(q.operation==='coordinated-move'){
  const a=get(base,q.targetId).geometry.position,b=get(out,q.targetId).geometry.position;near({x:a.x+q.dx,y:a.y+q.dy},b,'junction destination',1e-7);
 }else if(q.operation==='road-width')assert.equal(get(out,q.targetId).payload.width,q.width);
 else if(q.operation==='road-split'){
  const newJ=r.effects.find(e=>e.kind==='junction'&&e.action==='create');assert(newJ);
  const l=line(base,get(base,q.targetId)),a=l[0],b=l.at(-1),len=distance(a,b);
  near({x:a.x+(b.x-a.x)*q.distance/len,y:a.y+(b.y-a.y)*q.distance/len},get(out,newJ.id).geometry.position,'split location',1e-7);
 }else if(q.operation==='road-reshape'){
  assert.deepEqual(get(out,q.targetId).geometry.interior.map(({x,y})=>({x,y})),q.interior);
 }
 const work=h.attemptWork();assert(work.review.spent<=2000000&&work.apply.spent<=4000000);
 row.operations.push({q,strategy:r.strategy??null,attempts:r.attempts??[],effects:r.effects.map(e=>({id:e.id,kind:e.kind,action:e.action})),review:work.review.spent,apply:work.apply.spent});
 return {r,before:base,after:out};
}
export function runUrban({seed,preset,caseId,capture,progress,onRow}){
 const h=nwCreateEditorHost();h.generate({preset,seed,name:'Urban warfare '+seed});
 independentCity(project(h));
 const fixture=h.save(),original=project(h),trials=spec(original,seed);
 assert.deepEqual(trials.map(t=>t.name),urbanTrials);
 for(let j=0;j<trials.length;j++){
  const trial=trials[j],row={case:caseId,seed,preset,trial:trial.name,expect:trial.expect,q:trial.q,operations:[],status:'incomplete'};
  let before;
  try{
   h.open(fixture);before=project(h);progress('urban-'+trial.name,trial.q);
   const result=operation(h,trial.q,trial,row);
   if(result.refused)row.status=trial.expect==='refuse'?'expected-refusal':trial.expect==='explore'?'exploratory-refusal':'unexpected-refusal';
   else if(result.unexpectedAcceptance){row.status='unexpected-acceptance';row.message='Known colliding destination received an executable Review';}
   else{
    if(trial.provider){const provider=connection(project(h),trial.ids[0])?.targetId;row.provider=provider;assert.equal(provider,trial.provider,'Did not switch to adjacent road with independently identified legal station');}
    if(trial.merge){
     const id=result.r.effects.find(e=>e.kind==='junction'&&e.action==='create').id,q={operation:'road-merge',targetId:id};
     row.lastIntent=q;progress('urban-served-merge',q);
     const merged=operation(h,q,trial,row);
     if(merged.refused){row.status='unexpected-refusal';row.message='Served split accepted but merge refused: '+row.message;}
     else{
      assert.equal(roads(project(h)).length,roads(before).length,'split/merge road count');assert(!get(project(h),id),'merge junction survived');
      row.status='accepted';
     }
    }else row.status='accepted';
    if(row.status==='accepted'){
     const committed=project(h),undo=h.undo().document.project,redo=h.redo().document.project;
     // Allocating topology operations intentionally retain high-water IDs.
     if(!trial.topology)eq(undo,before);
     else independentCity(undo);
     eq(redo,committed);
     const copy=nwCreateEditorHost();copy.open(h.save());eq(project(copy),committed);
    }
   }
  }catch(e){row.status='failure';row.code=e.diagnostic?.code??null;row.message=String(e.message).slice(0,2000);row.stack=String(e.stack).slice(0,3000);}
  if(!['accepted','expected-refusal'].includes(row.status)){
   Object.assign(row,capture(h,'engine-'+caseId+'-urban-'+j+'-failure.mappo.json'));
   // Keep the exact pre-trial world as well for post-Apply failures.
   if(before){try{const originalHost=nwCreateEditorHost();originalHost.open(fixture);Object.assign(row,{initialArchive:capture(originalHost,'engine-'+caseId+'-urban-'+j+'-initial.mappo.json').archive});}catch{}}
  }
  onRow(row);
 }
}

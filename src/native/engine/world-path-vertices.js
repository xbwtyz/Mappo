import {nwCompleteCarrierEdit} from './world-water.js';
// RE-12F: detached planar path control-point edits. Index 0 and the last
// index are terminals, never editable by this operation. Road endpoint
// junctions, access terminal coordinates, identities, widths and provenance
// remain authoritative. No allocation, no accepted-world write authority.
import { NwDiagnosticError } from './world-diagnostic.js';
import { NW_LIMITS,nwCreateStructureMeter,nwParseAddress } from './world-structure.js';
import { nwInteriorSplitPoint,nwRoadCentreline } from './world-geometry.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
import { nwRepairReshapedRoadDependents } from './world-access.js';
function nwPathVerticesFail(message,code='INVALID_INPUT',id,geometryRefs){
 throw new NwDiagnosticError(code,'Native path points: '+message,id?{affectedRecordIds:[id],...(geometryRefs?{geometryRefs}:{})}:{},'path-vertices');
}
function eq(a,b,m){
 if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil(((x?.length||0)+(y?.length||0))/32));return x===y;
}
function fields(q,keys){
 return !!q&&typeof q==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(q))&&Reflect.ownKeys(q).length===keys.length&&keys.every(k=>{const d=Object.getOwnPropertyDescriptor(q,k);return d?.enumerable&&Object.hasOwn(d,'value');});
}
function index(v,min,max){if(!Number.isSafeInteger(v)||Object.is(v,-0)||v<min||v>max)nwPathVerticesFail('invalid point or segment index');return v;}
function context(base,q,m){
 m.spend();
 const op=q&&Object.getOwnPropertyDescriptor(q,'operation');
 if(!op?.enumerable||!Object.hasOwn(op,'value'))nwPathVerticesFail('invalid operation');
 const operation=op.value,insert=operation==='path-point-insert',move=operation==='path-point-move',remove=operation==='path-point-delete';
 if(!insert&&!move&&!remove)nwPathVerticesFail('unsupported path edit','UNSUPPORTED_CAPABILITY');
 const keys=['operation','targetId',...(insert?['segmentIndex','fraction']:move?['pointIndices','dx','dy']:['pointIndices'])];
 if(!fields(q,keys))nwPathVerticesFail('invalid intent fields');
 nwParseAddress(q.targetId);
 const es=new Map();let waters=false;for(const e of base.world.entities){m.spend();es.set(e.id,e);if(e.kind==='bridgeSpan'||e.kind==='waterBody')waters=true;}
 const root=es.get(q.targetId);
 if(!root)nwPathVerticesFail('unknown target');
 if(!['road','accessPath'].includes(root.kind))nwPathVerticesFail('path target required','UNSUPPORTED_CAPABILITY',root.id);
 const road=root.kind==='road',points=road?nwRoadCentreline(root,es):root.geometry.points,n=points.length;
 let intent,point,indices=new Set();
 if(insert){
  const i=index(q.segmentIndex,0,n-2),f=q.fraction;
  if(!Number.isFinite(f)||f<=0||f>=1)nwPathVerticesFail('split fraction must be within segment');
  if(n>=NW_LIMITS.path)nwPathVerticesFail('path point limit reached','GEOMETRIC_CONFLICT',root.id);
  const a=points[i],b=points[i+1],split=nwInteriorSplitPoint(a,b,f,m);
  if(!split)nwPathVerticesFail('split must retain two nondegenerate child segments','GEOMETRIC_CONFLICT',root.id,[{recordId:root.id,part:'path-segment',index:i}]);
  point={...split,z:0};
  intent=Object.freeze({operation,targetId:root.id,segmentIndex:i,fraction:f});
 }else{
  const list=q.pointIndices;
  if(!Array.isArray(list)||Object.getPrototypeOf(list)!==Array.prototype||!list.length||list.length>n-2)nwPathVerticesFail('select one or more interior points');
  m.spend(list.length);if(Reflect.ownKeys(list).length!==list.length+1)nwPathVerticesFail('invalid point list fields');
  for(let i=0;i<list.length;i++){
   m.spend();const d=Object.getOwnPropertyDescriptor(list,String(i));
   if(!d?.enumerable||!Object.hasOwn(d,'value'))nwPathVerticesFail('sparse or accessor point selection');
   const k=index(d.value,1,n-2);if(indices.has(k))nwPathVerticesFail('duplicate point');indices.add(k);
  }
  if(move&&(![q.dx,q.dy].every(v=>Number.isFinite(v)&&Math.abs(v)<=100)||(!q.dx&&!q.dy)))nwPathVerticesFail('nonzero displacement up to 100 m per axis required');
  const ordered=Object.freeze([...indices].sort((a,b)=>{m.spend();return a-b;}));
  intent=Object.freeze({operation,targetId:root.id,pointIndices:ordered,...(move?{dx:q.dx||0,dy:q.dy||0}:{})});
 }
 const authority=nwCreateAuthority(base.world,m),check=(id,action,actor='automated',options={})=>nwRequireAuthority(authority,{id,action,actor},{defaultAllowed:true,...options});
 check(root.id,'reshape','manual');
 if(road)for(const id of [root.payload.startId,root.payload.endId])check(id,'connect','manual',{guard:true});
 for(const r of base.world.relations){
  m.spend();if(r.sourceId===root.id||r.targetId===root.id)check(r.id,'rebind','automated',{guard:true});
 }
 return {base,es,root,road,points,indices,point,intent,check,waters};
}
function moved(p,c,m){
 m.spend();const x=p.x+c.intent.dx||0,y=p.y+c.intent.dy||0;
 if(Math.abs(x)>NW_LIMITS.coordinate||Math.abs(y)>NW_LIMITS.coordinate||(x===p.x&&y===p.y))nwPathVerticesFail('point displacement not representable','GEOMETRIC_CONFLICT',c.root.id);
 return {x,y,z:p.z};
}
function nextRoot(c,points){
 return {...c.root,geometry:c.road?{...c.root.geometry,interior:points.slice(1,-1)}:{...c.root.geometry,points}};
}
function nwPathDependentChanges(c,next,m){
 return c.road?nwRepairReshapedRoadDependents(c.base,c.root,next,m,c.intent.operation==='path-point-insert'):{entityChanges:new Map(),relationChanges:new Map(),effects:[]};
}
function effects(c,changes,m){
 return [{id:c.root.id,kind:c.root.kind,action:'reshape',actor:'manual'},...changes.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
}
export function nwBuildPathPointEdit(base,request,m=nwCreateStructureMeter()){
 const c=context(base,request,m),points=[],op=c.intent.operation;
 for(let i=0;i<c.points.length;i++){
  m.spend();if(op==='path-point-delete'&&c.indices.has(i))continue;
  points.push(op==='path-point-move'&&c.indices.has(i)?moved(c.points[i],c,m):c.points[i]);
  if(op==='path-point-insert'&&i===c.intent.segmentIndex)points.push(c.point);
 }
 const next=nextRoot(c,points),changes=nwPathDependentChanges(c,next,m),w=base.world;
 const project={...base,world:{...w,entities:w.entities.map(e=>{m.spend();return e.id===c.root.id?next:changes.entityChanges.get(e.id)||e;}),relations:w.relations.map(r=>{m.spend();return changes.relationChanges.get(r.id)||r;})}};
 const completion=c.waters?nwCompleteCarrierEdit(base,project,m):{project,effects:[]},evidence=nwValidateRelationships(completion.project,m),all=[...effects(c,changes,m),...completion.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});
 return {project:completion.project,intent:c.intent,effects:all,evidence};
}
export function nwVerifyPathPointDelta(base,after,request,reported,m=nwCreateStructureMeter()){
 const c=context(base,request,m),a=base.world,b=after.world,op=c.intent.operation;
 const bad=()=>nwPathVerticesFail('path edit delta mismatch','INTERNAL_VERIFICATION_DEFECT',c.root.id);
 // Reconstruct the ordered point sequence from the accepted intent, not
 // the proposal's geometry, using reverse splices rather than streaming.
 m.spend(c.points.length);const points=[...c.points];
 if(op==='path-point-insert')points.splice(c.intent.segmentIndex+1,0,c.point);
 else for(let i=c.points.length-2;i>=1;i--){
  m.spend();if(!c.indices.has(i))continue;
  if(op==='path-point-delete'){m.spend(points.length);points.splice(i,1);}
  else{const p=c.points[i],x=p.x+c.intent.dx||0,y=p.y+c.intent.dy||0;if(x===p.x&&y===p.y)bad();points[i]={x,y,z:p.z};}
 }
 const next=nextRoot(c,points),changes=nwPathDependentChanges(c,next,m);
 if(c.waters){const root={...base,world:{...a,entities:a.entities.map(e=>{m.spend();return e.id===c.root.id?next:changes.entityChanges.get(e.id)||e;}),relations:a.relations.map(r=>{m.spend();return changes.relationChanges.get(r.id)||r;})}},completion=nwCompleteCarrierEdit(base,root,m),actual=[...effects(c,changes,m),...completion.effects].sort((a,b)=>{m.spend();return a.id<b.id?-1:a.id>b.id?1:0;});if(!eq(completion.project,after,m)||!eq(actual,reported,m))bad();nwValidateRelationships(after,m);return actual;}
 if(!eq({...base,world:null},{...after,world:null},m)||!eq({...a,entities:null,relations:null},{...b,entities:null,relations:null},m)||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)bad();
 for(let i=0;i<a.entities.length;i++){m.spend();const old=a.entities[i];if(!eq(old.id===c.root.id?next:changes.entityChanges.get(old.id)||old,b.entities[i],m))bad();}
 for(let i=0;i<a.relations.length;i++){m.spend();const old=a.relations[i];if(!eq(changes.relationChanges.get(old.id)||old,b.relations[i],m))bad();}
 const expected=effects(c,changes,m);if(!eq(expected,reported,m))bad();
 nwValidateRelationships(after,m);return expected;
}

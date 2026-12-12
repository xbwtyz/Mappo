import { NwDiagnosticError } from './world-diagnostic.js';
import { nwGroupCanonicalSort } from './world-group-intent.js';
import { nwResolveRotationPivot,nwNormalizeTransformPivot } from './world-rotation.js';
import { nwGeometryWorldPolygons,nwValidateAreaShape,nwGeometryPointLocation,nwEntranceFacePosition } from './world-geometry.js';
import { NW_LIMITS,nwParseAddress,nwValidateImagePlacement } from './world-structure.js';
import { nwPoseBasis } from './world-pose.js';

// RE-10A detached uniform planar scaling. Not a transaction or API entry.
const NW_SCALE_MIN=0.01,NW_SCALE_MAX=100;
function nwScaleIntentFail(message,code='INVALID_INPUT',id){
 return new NwDiagnosticError(code,'Native scale: '+message,id?{affectedRecordIds:[id]}:{});
}
export function nwNormalizeScaleIntent(request,m){
 m.spend();
 const independent=!!request&&(Object.hasOwn(request,'factorX')||Object.hasOwn(request,'factorY'));
 const keys=['operation','mode','targetIds',...(independent?['factorX','factorY']:['factor'])];
 if(request&&Object.hasOwn(request,'pivot'))keys.push('pivot');
 if(independent&&Object.hasOwn(request,'axisSpace'))keys.push('axisSpace');
 if(request&&Object.hasOwn(request,'allowAccessLoss'))keys.push('allowAccessLoss');
 if(!request||typeof request!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(request))||
   Reflect.ownKeys(request).length!==keys.length||keys.some(k=>{
    const d=Object.getOwnPropertyDescriptor(request,k);return !d?.enumerable||!Object.hasOwn(d,'value');
   }))throw nwScaleIntentFail('invalid intent fields');
 if(Object.hasOwn(request,'allowAccessLoss')&&typeof request.allowAccessLoss!=='boolean')throw nwScaleIntentFail('invalid access loss permission');
 const {operation,mode,targetIds,factor,factorX,factorY}=request;
 if(operation!=='scale'||!['resize','group','spacing'].includes(mode))throw nwScaleIntentFail('unsupported scale mode','UNSUPPORTED_CAPABILITY');
 const valid=f=>Number.isFinite(f)&&f>=NW_SCALE_MIN&&f<=NW_SCALE_MAX;
 if(independent){
  if(mode==='spacing')throw nwScaleIntentFail('independent footprint scaling requires resize or group mode','UNSUPPORTED_CAPABILITY');
  if(Object.hasOwn(request,'axisSpace')&&(request.axisSpace!=='local'||mode!=='resize'))throw nwScaleIntentFail('local axes require independent single-building resize');
  if(!valid(factorX)||!valid(factorY)||factorX===1&&factorY===1)throw nwScaleIntentFail('axis factors must be between 0.01 and 100, with at least one change');
 }else if(!valid(factor)||factor===1)throw nwScaleIntentFail('factor must be between 0.01 and 100, excluding 1');
 if(!Array.isArray(targetIds)||Object.getPrototypeOf(targetIds)!==Array.prototype||targetIds.length>NW_LIMITS.entities||
   (mode==='resize'?targetIds.length!==1:targetIds.length<2))throw nwScaleIntentFail('invalid target count');
 m.spend(targetIds.length);
 if(Reflect.ownKeys(targetIds).length!==targetIds.length+1)throw nwScaleIntentFail('invalid target list fields');
 const unique=new Set();
 for(let i=0;i<targetIds.length;i++){
  m.spend();const d=Object.getOwnPropertyDescriptor(targetIds,String(i));
  if(!d?.enumerable||!Object.hasOwn(d,'value'))throw nwScaleIntentFail('invalid target ID');
  nwParseAddress(d.value);
  if(unique.has(d.value))throw nwScaleIntentFail('duplicate selected root','INVALID_INPUT',d.value);
  unique.add(d.value);
 }
 return Object.freeze({operation,mode,targetIds:Object.freeze(nwGroupCanonicalSort(unique,id=>id,m)),...(independent?{factorX,factorY,...(Object.hasOwn(request,'axisSpace')?{axisSpace:request.axisSpace}:{})}:{factor}),...(Object.hasOwn(request,'pivot')?{pivot:nwNormalizeTransformPivot(request.pivot,m)}:{}),...(request.allowAccessLoss===true?{allowAccessLoss:true}:{})});
}
// Initial root family: parcels and buildings only. Other geometry families
// need explicit width, endpoint closure and dependency semantics before admission.
export function nwResolveScalePivot(project,intent,m){
 const selected=new Set(intent.targetIds),found=new Set();
 for(const e of project.world.entities){
  m.spend();if(!selected.has(e.id))continue;
  if(!['parcel','building','region','settlement'].includes(e.kind))throw nwScaleIntentFail('unsupported selected root','UNSUPPORTED_CAPABILITY',e.id);
  if(intent.axisSpace==='local'&&e.kind!=='building')throw nwScaleIntentFail('local axes require a building pose','UNSUPPORTED_CAPABILITY',e.id);
  found.add(e.id);
 }
 for(const id of selected){m.spend();if(!found.has(id))throw nwScaleIntentFail('unknown selected root','INVALID_INPUT',id);}
 return nwResolveRotationPivot(project,intent,m);
}
export function nwScalePoint(point,pivot,factor,m,factorY=factor){
 m.spend();
 const x=pivot.x+(point.x-pivot.x)*factor,y=pivot.y+(point.y-pivot.y)*factorY;
 if(!Number.isFinite(x)||!Number.isFinite(y))throw nwScaleIntentFail('non-finite transformed point','INTERNAL_VERIFICATION_DEFECT');
 if(Math.abs(x)>NW_LIMITS.coordinate||Math.abs(y)>NW_LIMITS.coordinate)throw nwScaleIntentFail('coordinate outside world envelope','GEOMETRIC_CONFLICT');
 return {...point,x:x||0,y:y||0};
}
// For spacing-only scaling, translate each root's accepted centre rather
// than multiplying its footprint. Z and rotation remain unchanged.
export function nwScaleSpacingDelta(center,pivot,factor,m){
 const p=nwScalePoint(center,pivot,factor,m);
 return {dx:p.x-center.x||0,dy:p.y-center.y||0};
}

// Root staging is detached: do not repair access or grant commit authority.
function areaCenter(entity,m){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of nwGeometryWorldPolygons(entity,m))for(const v of p.outer){
  m.spend();minX=Math.min(minX,v.x);minY=Math.min(minY,v.y);maxX=Math.max(maxX,v.x);maxY=Math.max(maxY,v.y);
 }
 return {x:(minX+maxX)/2||0,y:(minY+maxY)/2||0};
}
function mapPolygons(polygons,point,m){
 const ring=r=>r.map(point);
 return polygons.map(p=>{m.spend();return {outer:ring(p.outer),holes:p.holes.map(ring)};});
}
function stageRoot(entity,intent,pivot,m){
 const g=entity.geometry,building=entity.kind==='building';
 let geometry,payload=entity.payload;
 if(intent.mode==='spacing'){
  const {dx,dy}=nwScaleSpacingDelta(areaCenter(entity,m),pivot,intent.factor,m);
  const translate=p=>nwScalePoint({...p,x:p.x+dx||0,y:p.y+dy||0},{x:0,y:0},1,m);
  geometry=building?{...g,transform:translate(g.transform)}:{...g,polygons:mapPolygons(g.polygons,translate,m)};
 }else{
  const fx=intent.factorX??intent.factor,fy=intent.factorY??intent.factor;
  const localAxes=intent.axisSpace==='local';
  const basis=localAxes?nwPoseBasis(g.transform.rotation):null;
  const world=p=>{
   if(!basis)return nwScalePoint(p,pivot,fx,m,fy);
   const {cos:c,sin:s}=basis,x=p.x-pivot.x,y=p.y-pivot.y,dx=(c*x+s*y)*fx,dy=(-s*x+c*y)*fy;
   return nwScalePoint({...p,x:pivot.x+c*dx-s*dy,y:pivot.y+s*dx+c*dy},{x:0,y:0},1,m);
  };
  let local=p=>nwScalePoint(p,{x:0,y:0},fx,m,fy);
  if(building&&fx!==fy&&!localAxes){
   // World-axis affine scale represented in original building pose:
   // R^-1 diag(fx,fy) R. Rings and ports use identical coefficients.
   const {cos:c,sin:s}=nwPoseBasis(g.transform.rotation);
   const xx=fx*c*c+fy*s*s,yy=fx*s*s+fy*c*c,xy=(fy-fx)*c*s;
   local=p=>nwScalePoint({...p,x:xx*p.x+xy*p.y,y:xy*p.x+yy*p.y},{x:0,y:0},1,m);
  }
  geometry=building?{...g,transform:world(g.transform),polygons:mapPolygons(g.polygons,local,m)}:{...g,polygons:mapPolygons(g.polygons,world,m)};
  if(building)payload={...payload,ports:payload.ports.map(port=>{m.spend();return {...port,point:local(port.point)};})};
  if(building&&payload.imagePlacement){const p=payload.imagePlacement,c=local({x:p.x,y:p.y}),u=local({x:p.ux,y:p.uy}),v=local({x:p.vx,y:p.vy});payload.imagePlacement={...p,x:c.x,y:c.y,ux:u.x,uy:u.y,vx:v.x,vy:v.y};nwValidateImagePlacement(payload.imagePlacement,m);}

 }
 const next={...entity,geometry,payload};
 // Validate intrinsic shapes, not interactions between staged roots and
 // their neighbours. Those conflicts belong to the later coordinator.
 nwValidateAreaShape(next,m);
 if(building)for(let i=0;i<payload.ports.length;i++){
  m.spend();
  const previous=entity.payload.ports[i].point,point=payload.ports[i].point;
  if(nwGeometryPointLocation(point,geometry.polygons,m)==='boundary')continue;
  // An affine image of an entrance can be a few binary64 ulps off
  // an oblique face. Require the same uniquely witnessed indexed face
  // before and after; reuse the existing narrow entrance-only predicate.
  // Do not change the stored point, polygon topology or collision tolerance.
  let sourceFaces=0,matchingFaces=0;
  for(const [pi,polygon] of g.polygons.entries())for(const [ri,ring] of [polygon.outer,...polygon.holes].entries()){
   const nextPolygon=geometry.polygons[pi],nextRing=[nextPolygon.outer,...nextPolygon.holes][ri];
   for(let j=0;j<ring.length;j++){
    m.spend();const k=(j+1)%ring.length;
    if(!nwEntranceFacePosition(ring[j],ring[k],previous,m))continue;
    sourceFaces++;
    if(nwEntranceFacePosition(nextRing[j],nextRing[k],point,m))matchingFaces++;
   }
  }
  if((sourceFaces||nwGeometryPointLocation(previous,g.polygons,m)==='boundary')&&(sourceFaces!==1||matchingFaces!==1))
   throw nwScaleIntentFail('scaled entrance loses its local boundary','GEOMETRIC_CONFLICT',entity.id);
 }
 const before=JSON.stringify(entity),after=JSON.stringify(next);
 m.spend(1+Math.ceil((before.length+after.length)/32));
 return before===after?entity:next;
}
export function nwStageScaleRoots(project,request,m){
 const intent=nwNormalizeScaleIntent(request,m),pivot=nwResolveScalePivot(project,intent,m),selected=new Set(intent.targetIds),changedIds=[];
 const entities=project.world.entities.map(e=>{
  m.spend();if(!selected.has(e.id))return e;
  const next=stageRoot(e,intent,pivot,m);if(next!==e)changedIds.push(e.id);return next;
 });
 if(!changedIds.length)throw nwScaleIntentFail('no representable scale change','GEOMETRIC_CONFLICT');
 return {intent,pivot,changedIds:nwGroupCanonicalSort(changedIds,id=>id,m),project:{...project,world:{...project.world,entities}}};
}

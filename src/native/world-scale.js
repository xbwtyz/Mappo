import { NwDiagnosticError } from './world-diagnostic.js';
import { nwGroupCanonicalSort } from './world-group-intent.js';
import { nwResolveRotationPivot } from './world-rotation.js';
import { NW_LIMITS,nwParseAddress } from './world-structure.js';

// RE-10A detached uniform planar scaling. Not a transaction or API entry.
const NW_SCALE_MIN=0.01,NW_SCALE_MAX=100;
function fail(message,code='INVALID_INPUT',id){
 return new NwDiagnosticError(code,'Native scale: '+message,id?{affectedRecordIds:[id]}:{});
}
export function nwNormalizeScaleIntent(request,m){
 m.spend();
 const keys=['operation','mode','targetIds','factor'];
 if(!request||typeof request!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(request))||
   Reflect.ownKeys(request).length!==keys.length||keys.some(k=>{
    const d=Object.getOwnPropertyDescriptor(request,k);return !d?.enumerable||!Object.hasOwn(d,'value');
   }))throw fail('invalid intent fields');
 const {operation,mode,targetIds,factor}=request;
 if(operation!=='scale'||!['resize','group','spacing'].includes(mode))throw fail('unsupported scale mode','UNSUPPORTED_CAPABILITY');
 if(!Number.isFinite(factor)||factor<NW_SCALE_MIN||factor>NW_SCALE_MAX||factor===1)throw fail('factor must be between 0.01 and 100, excluding 1');
 if(!Array.isArray(targetIds)||Object.getPrototypeOf(targetIds)!==Array.prototype||targetIds.length>NW_LIMITS.entities||
   (mode==='resize'?targetIds.length!==1:targetIds.length<2))throw fail('invalid target count');
 m.spend(targetIds.length);
 if(Reflect.ownKeys(targetIds).length!==targetIds.length+1)throw fail('invalid target list fields');
 const unique=new Set();
 for(let i=0;i<targetIds.length;i++){
  m.spend();const d=Object.getOwnPropertyDescriptor(targetIds,String(i));
  if(!d?.enumerable||!Object.hasOwn(d,'value'))throw fail('invalid target ID');
  nwParseAddress(d.value);
  if(unique.has(d.value))throw fail('duplicate selected root','INVALID_INPUT',d.value);
  unique.add(d.value);
 }
 return Object.freeze({operation,mode,targetIds:Object.freeze(nwGroupCanonicalSort(unique,id=>id,m)),factor});
}
// Initial root family: parcels and buildings only. Other geometry families
// need explicit width, endpoint closure and dependency semantics before admission.
export function nwResolveScalePivot(project,intent,m){
 const selected=new Set(intent.targetIds),found=new Set();
 for(const e of project.world.entities){
  m.spend();if(!selected.has(e.id))continue;
  if(!['parcel','building'].includes(e.kind))throw fail('unsupported selected root','UNSUPPORTED_CAPABILITY',e.id);
  found.add(e.id);
 }
 for(const id of selected){m.spend();if(!found.has(id))throw fail('unknown selected root','INVALID_INPUT',id);}
 return nwResolveRotationPivot(project,intent,m);
}
export function nwScalePoint(point,pivot,factor,m){
 m.spend();
 const x=pivot.x+(point.x-pivot.x)*factor,y=pivot.y+(point.y-pivot.y)*factor;
 if(!Number.isFinite(x)||!Number.isFinite(y))throw fail('non-finite transformed point','INTERNAL_VERIFICATION_DEFECT');
 if(Math.abs(x)>NW_LIMITS.coordinate||Math.abs(y)>NW_LIMITS.coordinate)throw fail('coordinate outside world envelope','GEOMETRIC_CONFLICT');
 return {...point,x:x||0,y:y||0};
}
// For spacing-only scaling, translate each root's accepted centre rather
// than multiplying its footprint. Z and rotation remain unchanged.
export function nwScaleSpacingDelta(center,pivot,factor,m){
 const p=nwScalePoint(center,pivot,factor,m);
 return {dx:p.x-center.x||0,dy:p.y-center.y||0};
}

import { NwDiagnosticError,nwRequireIndependentVerification } from './world-diagnostic.js';
// NW-02 A: native seeded town generation. No Schema 11 model or adapter.
// Entropy is supplied by a future trusted host; no accepted-world mutation.
import { nwEmptyProject,nwPlanAddresses,nwCreateStructureMeter } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';

export const NW_GENERATOR_VERSION=1;
export const NW_TOWN_PRESETS=Object.freeze({
 small:Object.freeze({rows:1,columns:2}),
 medium:Object.freeze({rows:2,columns:3}),
 large:Object.freeze({rows:3,columns:4})
});
function nwGenFail(message,code='INVALID_INPUT'){throw new NwDiagnosticError(code,'Native town generator: '+message,{},'generation');}
function nwGenInputs(input){
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype)nwGenFail('input record');
 const keys=['seed','preset','name','worldNamespace','allocationNamespace'];if(Object.hasOwn(input,'mode'))keys.push('mode');
 if(Reflect.ownKeys(input).length!==keys.length)nwGenFail('input keys');
 for(const key of keys){const d=Object.getOwnPropertyDescriptor(input,key);if(!d||!Object.hasOwn(d,'value')||!d.enumerable)nwGenFail('input field '+key);}
 if(!Number.isSafeInteger(input.seed)||input.seed<0||input.seed>0xffffffff||Object.is(input.seed,-0))nwGenFail('seed must be uint32');
 if(typeof input.preset!=='string'||!Object.hasOwn(NW_TOWN_PRESETS,input.preset))nwGenFail('unsupported preset','UNSUPPORTED_CAPABILITY');
 if(Object.hasOwn(input,'mode')&&!['city','roads-only'].includes(input.mode))nwGenFail('unsupported generation mode','UNSUPPORTED_CAPABILITY');
 return input;
}
function nwGenRandom(seed){
 // Fixed unsigned 32-bit integer recurrence; no platform entropy, time,
 // sorting ties or floating-point random comparisons.
 let state=seed>>>0;
 return (lo,hi)=>{
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return lo+(state%(hi-lo+1));
 };
}
function nwGenXY(x,y){return {x,y};}
function nwGenXYZ(x,y){return {x,y,z:0};}
function nwGenRect(x,y,w,h){return [nwGenXY(x,y),nwGenXY(x+w,y),nwGenXY(x+w,y+h),nwGenXY(x,y+h)];}
function nwGenArea(x,y,w,h){return {kind:'area',z:0,polygons:[{outer:nwGenRect(x,y,w,h),holes:[]}]};}
function nwGenKey(...parts){return parts.join(':');}

// Bounded topology: parallel 48m street segments, connected by one spine.
// Every address allocated from stable logical role keys in one detached plan.
// Every occupied building has an independent land parcel and real access path.
// A generated result is checked by the independent native validation entry
// point before it is returned; it is not a host adoption receipt.
export function nwGenerateTown(input,m=nwCreateStructureMeter()){
 const {seed,preset,name,worldNamespace,allocationNamespace,mode='city'}=nwGenInputs(input),roadsOnly=mode==='roads-only';
 const {rows,columns}=NW_TOWN_PRESETS[preset],random=nwGenRandom(seed);
 const project=nwEmptyProject(worldNamespace,allocationNamespace,name),w=project.world;
 const specs=[],links=[];
 function entity(key,kind,geometry,payload){
  m.spend();specs.push({key,kind,geometry,payload});
 }
 function relation(key,kind,source,target,payload){
  m.spend();links.push({key,kind,source,target,payload});
 }
 const streetStep=48,rowStep=44,roadWidth=6;
 entity('settlement','settlement',nwGenArea(-10,-22,columns*streetStep+20,(rows-1)*rowStep+44),{});
 for(let row=0;row<rows;row++){
  m.spend();const y=row*rowStep,region=nwGenKey('region',row);
  entity(region,'region',nwGenArea(-9,y-21,columns*streetStep+18,42),{role:'conceptual'});
  relation(nwGenKey('owner',region),'admin-owner',region,'settlement',{});
  for(let col=0;col<=columns;col++){
   m.spend();entity(nwGenKey('junction',row,col),'junction',{kind:'point',position:nwGenXYZ(col*streetStep,y)},{});
  }
  if(row>0)entity(nwGenKey('spine',row-1),'road',{kind:'path',interior:[]},{
   startKey:nwGenKey('junction',row-1,0),endKey:nwGenKey('junction',row,0),width:roadWidth,class:'ordinary',rights:'public'
  });
  for(let col=0;col<columns;col++){
   m.spend();const road=nwGenKey('street',row,col),x=col*streetStep;
   // Playground uses the same connected graph and allocator; alternate
   // straight and bent segments, with seeded bounded interior offsets.
   // Use upper bits for the five offset choices: the LCG multiplier is
   // divisible by five, so a low-bit modulo draw can alias nearby seeds.
   const interior=roadsOnly&&(row+col)%2===0?[nwGenXYZ(x+streetStep/2,y+(5+((random(0,0xffffffff)>>>16)%5))*(row%2===0?1:-1))]:[];
   entity(road,'road',{kind:'path',interior},{
    startKey:nwGenKey('junction',row,col),endKey:nwGenKey('junction',row,col+1),width:roadWidth,class:'ordinary',rights:'public'
   });
   if(roadsOnly)continue;
   for(const side of ['north','south'])for(let lot=0;lot<2;lot++){
    m.spend();
    const tag=nwGenKey(row,col,side,lot),parcel='parcel:'+tag,building='building:'+tag,path='access:'+tag;
    const north=side==='north',sign=north?1:-1;
    const station=12+lot*24+random(-2,2),center=x+station;
    const width=random(3,4)*2,depth=random(6,8),setback=random(8,10),height=random(3,6);
    const entranceY=y+sign*setback,buildingY=north?entranceY:entranceY-depth;
    // Land extends across the road edge by one metre on purpose. It is not
    // cut from road faces and is not the source of building identity.
    entity(parcel,'parcel',nwGenArea(x+lot*24+2,north?y+2:y-20,20,18),{role:'independent'});
    entity(building,'building',{kind:'localArea',polygons:[{outer:nwGenRect(0,0,width,depth),holes:[]}],
     transform:{x:center-width/2,y:buildingY,z:0,rotation:0}},
     {functionalClass:'access-required',height,ports:[{key:'entry',point:nwGenXY(width/2,north?0:depth),role:'entrance'}]});
    entity(path,'accessPath',{kind:'freePath',points:[nwGenXYZ(center,entranceY),nwGenXYZ(center,y+sign*roadWidth/2)]},{width:1,rights:'public'});
    relation('owner:'+parcel,'admin-owner',parcel,region,{});
    relation('owner:'+building,'admin-owner',building,region,{});
    relation('binding:'+tag,'access-binding',building,path,{
     slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'
    });
    relation('connection:'+tag,'connection',path,road,{
     sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:station,side:north?'left':'right'},mode:'pedestrian'
    });
   }
  }
 }
 const plan=nwPlanAddresses(w.allocation,allocationNamespace,[...specs.map(s=>s.key),...links.map(s=>s.key)],m);
 const ids=new Map();
 for(const a of plan.addresses){m.spend();ids.set(a.key,a.id);}
 w.allocation=plan.allocation;
 // Emit in deterministic semantic order; identity does not depend on index.
 for(const s of specs){
  m.spend();let payload=s.payload;
  if(s.kind==='road'){
   const {startKey,endKey,...rest}=payload;
   payload={startId:ids.get(startKey),endId:ids.get(endKey),...rest};
  }
  w.entities.push({id:ids.get(s.key),kind:s.kind,origin:'generated',geometry:s.geometry,payload});
 }
 for(const s of links){
  m.spend();w.relations.push({id:ids.get(s.key),kind:s.kind,sourceId:ids.get(s.source),targetId:ids.get(s.target),payload:s.payload});
 }
 const evidence=nwRequireIndependentVerification(()=>nwValidateRelationships(project,m));
 return {project,evidence,generator:Object.freeze({version:NW_GENERATOR_VERSION,seed,preset,...(roadsOnly?{mode}: {})})};
}

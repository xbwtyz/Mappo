// RC-1A frozen native benchmark fixtures. Research only, never imported by runtime.
import {nwCreatePreviewHost} from '../../src/native/preview-host.js';
import {nwEncodeNativeDocument} from '../../src/native/world-archive.js';
import {nwValidateRelationships} from '../../src/native/world-relationships.js';
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
export const RC_COHORT=Object.freeze([
 Object.freeze({id:'small-native',preset:'small',seed:42,extra:0,spacing:0}),
 Object.freeze({id:'large-native',preset:'large',seed:42,extra:0,spacing:0}),
 Object.freeze({id:'sparse-96',preset:'small',seed:42,extra:96,spacing:48}),
 Object.freeze({id:'dense-96',preset:'small',seed:42,extra:96,spacing:8})
]);
export function rcHost(mode){
 let n=0;
 return nwCreatePreviewHost({factMode:mode,entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-12-03T00:00:00.000Z'});
}
const p=(x,y)=>({x,y,z:0});
export function rcFixture(spec){
 const h=rcHost('off'),document=structuredClone(h.generate({preset:spec.preset,seed:spec.seed,name:'Royal Census '+spec.id}).document),w=document.project.world;
 // Use existing authored native records, no new type or generator semantics.
 // Same 96 decorative buildings plus 8 independent roads in sparse/dense
 // fixtures; keep them far from the ordinary generated local edit roots.
 const a=w.allocation.namespaces[0];
 const add=(kind,geometry,payload)=>{
  const e={id:'e:'+a.namespace+':'+(++a.highWater),kind,origin:'authored',geometry,payload};w.entities.push(e);return e;
 };
 for(let i=0;i<spec.extra;i++){
  const x=-(400+(i%12)*spec.spacing),y=400+Math.floor(i/12)*spec.spacing;
  add('building',{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}],transform:{x,y,z:0,rotation:0}},{functionalClass:'decorative',height:3,ports:[]});
 }
 if(spec.extra)for(let i=0;i<8;i++){
  const y=400+i*spec.spacing;
  const j=add('junction',{kind:'point',position:p(-200,y)},{}),k=add('junction',{kind:'point',position:p(-100,y)},{});
  add('road',{kind:'path',interior:[]},{startId:j.id,endId:k.id,width:6,class:'ordinary',rights:'public'});
 }
 nwValidateRelationships(document.project,nwCreateStructureMeter(),{strictConnectivity:true});
 return nwEncodeNativeDocument(document);
}
export function rcCases(project){
 const w=project.world,parcel=w.entities.find(e=>e.kind==='parcel'),bs=w.entities.filter(e=>e.kind==='building'&&e.payload.functionalClass==='access-required'&&e.geometry.transform.y>0).slice(0,2),road=w.entities.find(e=>e.kind==='road');
 if(!parcel||bs.length!==2||!road)throw Error('Royal Census root inventory differs');
 return [
  {id:'parcel-local',method:'previewCoordinated',intent:{targetId:parcel.id,dx:1,dy:0,allowClearance:false},expect:'committed'},
  {id:'building-access',method:'previewCoordinated',intent:{targetId:bs[0].id,dx:1,dy:0,allowClearance:false},expect:'committed'},
  {id:'group-access',method:'previewGroup',intent:{operation:'group-translate',targetIds:bs.map(e=>e.id),dx:1,dy:0},expect:'committed'},
  {id:'road-local',method:'previewRoad',intent:{operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500}],width:6},expect:'committed'},
  {id:'road-refusal',method:'previewRoad',intent:{operation:'road-draw',nodes:[{x:500,y:500},{x:540,y:500},{x:500,y:500}],width:6},expect:'refused'}
 ];
}
// Mathematical count of the complete full geometry-stage outer pair loops,
// not observed exact predicates and not the number of whole-transaction scans.
export function rcFullPairInventory(project){
 const r=project.world.entities.filter(e=>e.kind==='road').length,b=project.world.entities.filter(e=>e.kind==='building').length;
 const roadRoad=r*(r-1)/2,buildingBuilding=b*(b-1)/2,roadBuilding=r*b;
 return {roads:r,buildings:b,roadRoad,buildingBuilding,roadBuilding,total:roadRoad+buildingBuilding+roadBuilding};
}

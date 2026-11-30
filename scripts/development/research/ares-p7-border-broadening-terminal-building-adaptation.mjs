// U4-B: conservative detached terminal-property building and route witnesses.
import {observeP6FixedBuildings} from './ares-p6-fixed-buildings.mjs';
import {observeP6RigidTranslations} from './ares-p6-rigid-translations.mjs';
import {observeP6RelocatedAccess} from './ares-p6-same-frontage-access.mjs';
import {urbanPhysicalEdges,urbanRouteClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {segmentInFace} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {shapeWellFormed,shapesOverlapInterior} from '../../../src/core/building-validation.js';
import {LareBudgetExceeded} from '../../../src/core/reconciliation-budget.js';
const charge=(b,n)=>b.spend(Math.max(1,n));
function pack(r,b){
 const n=r?.length??0;charge(b,8*n*n+n);
 if(!shapeWellFormed(r))return null;
 const box=[Infinity,Infinity,-Infinity,-Infinity];
 for(const p of r){b.spend();box[0]=Math.min(box[0],p.x);box[1]=Math.min(box[1],p.y);box[2]=Math.max(box[2],p.x);box[3]=Math.max(box[3],p.y);}
 return {ring:r,box};
}
export function terminalParcelOverlap(a,c,b){
 b.spend();
 if(a.box[2]<c.box[0]-1e-6||c.box[2]<a.box[0]-1e-6||a.box[3]<c.box[1]-1e-6||c.box[3]<a.box[1]-1e-6)return false;
 charge(b,32*a.ring.length*c.ring.length+8*(a.ring.length+c.ring.length));
 return shapesOverlapInterior(a.ring,c.ring);
}
export function observeTerminalBuildingAdaptation(city,physical,extraction,virtual,adapt,b){
 const out={status:'refused',reason:null,authority:'none',landVerified:false,counts:{candidateOwners:0,fixedOccupancy:0,rigidPlacement:0,selectedFixed:0,selectedRigid:0,localFixed:0,localRigid:0,routeRefused:0},rows:[]};
 const finish=(status,reason=null)=>Object.assign(out,{status,reason});
 if(adapt?.status!=='terminal-parcel-adaptation-observed'||!extraction?.valid)return finish('refused','unqualified-input');
 try{
  const {roads,nodes,edges}=urbanPhysicalEdges(physical,virtual,b);
  const properties=new Map(),faces=new Map(),originals=new Map();
  for(const p of city.properties){b.spend();if(properties.has(p.id))throw Error('Duplicate property');properties.set(p.id,p);const shape=pack(p.boundary,b);if(!shape)return finish('refused','unknown-original-parcel');originals.set(p.id,shape);}
  for(const f of extraction.faces){b.spend();if(f.kind==='block')faces.set(f.key,f);}
  const rows=[];
  for(const r of adapt.rows){b.spend();if(!r.options.length)continue;
   rows.push({id:r.id,options:r.options.filter(q=>!q.requiresRigidPlacement),conditionalOptions:r.options.filter(q=>q.requiresRigidPlacement)});
  }
  out.counts.candidateOwners=rows.length;
  if(!rows.length)return finish('terminal-building-adaptation-observed');
  const reshapes={status:'parcel-reshape-observed',authority:'none',rows};
  const choices=rows.filter(r=>r.options.length).map(r=>({id:r.id,key:r.options[0].key,index:0}));
  const fixed=observeP6FixedBuildings(city,reshapes,{status:'cooperative-parcels-observed',authority:'none',selected:choices},b);
  if(fixed.status!=='fixed-buildings-observed')return finish('refused','fixed:'+fixed.reason);
  const rigid=observeP6RigidTranslations(city,reshapes,fixed,b);
  if(rigid.status!=='rigid-translations-observed')return finish('refused','rigid:'+rigid.reason);
  const fixedById=new Map(fixed.rows.map(r=>[r.id,r])),rigidByOwner=new Map(rigid.rows.map(r=>[r.id,r]));
  charge(b,fixed.rows.length+rigid.rows.length);
  const selected=[],selectedShapes=new Map(),terminalOwners=new Map();
  for(const r of rows){
   b.spend();const p=properties.get(r.id);if(!p)throw Error('Missing U4 owner');
   const row={id:r.id,roadId:p.frontageRoadId,status:'placement-refused',reason:null,kind:null,optionIndex:null,key:null,routeCount:0};out.rows.push(row);
   const w=rigidByOwner.get(r.id)?.witness;
   let o,index,kind;
   charge(b,p.buildingIds.length);
   if(r.options.length&&p.buildingIds.every(id=>fixedById.get(id)?.classification==='fixedPreserved')){o=r.options[0];index=0;kind='ordinary';out.counts.fixedOccupancy++;}
   else if(w){o=r.conditionalOptions[w.optionIndex];index=w.optionIndex;kind='relocated';out.counts.rigidPlacement++;}
   if(!o){row.reason='building-placement-or-occupancy';continue;}
   if(o.frontageRoadId!==p.frontageRoadId||!roads.has(p.frontageRoadId)||virtual.has(p.frontageRoadId)||!faces.has(o.key))throw Error('Invalid terminal placement binding');
   row.kind=kind;row.optionIndex=index;row.key=o.key;
   const shape=pack(o.boundary,b);if(!shape)throw Error('Invalid qualified parcel');
   // Retain even other selected owners' original boundaries as conservative obstacles.
   let blocked=false;
   for(const context of [originals,selectedShapes])for(const [id,other] of context){b.spend();if(id!==r.id&&terminalParcelOverlap(shape,other,b)){blocked=true;break;}}
   if(blocked){row.status='placement-witness-only';row.reason='property-interior-conflict';continue;}
   selectedShapes.set(r.id,shape);selected.push({id:r.id,key:o.key,index,kind});terminalOwners.set(r.id,{key:o.key,roadId:p.frontageRoadId});
   row.status='selected';out.counts[kind==='ordinary'?'selectedFixed':'selectedRigid']++;
  }
  if(!selected.length)return finish('terminal-building-adaptation-observed');
  const physicalExtraction={...extraction,graph:{nodesById:nodes,roadsById:roads},faces:extraction.faces.map(f=>({...f,roadIds:f.roadIds.filter(id=>roads.has(id))}))};
  const chosen=new Set(selected.map(s=>s.id));charge(b,rows.length+selected.length);
  const ext={status:'relocation-extension-observed',authority:'none',selected,unresolved:rows.filter(r=>!chosen.has(r.id)).map(r=>r.id)};
  const routes=observeP6RelocatedAccess(city,physicalExtraction,reshapes,rigid,ext,b,{terminalOwners});
  if(routes.status!=='relocated-access-observed')return finish('refused','access:'+routes.reason);
  const byId=new Map(routes.rows.map(r=>[r.id,r]));charge(b,routes.rows.length);
  for(const row of out.rows){
   b.spend();if(row.status!=='selected')continue;
   const p=properties.get(row.id),face=faces.get(row.key);let failed=false;
   for(const id of p.buildingIds){
    b.spend();const r=byId.get(id);
    if(!r?.route||r.route.frontageRoadId!==p.frontageRoadId||!urbanRouteClear(r.route,edges,b)||r.route.accessPath.some((v,i,path)=>i>0&&!segmentInFace(path[i-1],v,face.polygon,b))){failed=true;continue;}
    row.routeCount++;
   }
   if(failed){row.status='route-refused';row.reason='physical-access';out.counts.routeRefused++;continue;}
   row.status='local-witness';out.counts[row.kind==='ordinary'?'localFixed':'localRigid']++;
  }
  // A route can depend on another selected but route-refused proposal. Never
  // promote individual successes to an independently accepted subset.
  return finish('terminal-building-adaptation-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

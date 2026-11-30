import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {buildingPrimaryRouteViewS10} from '../src/core/building-geometry-adapter-s10.js';
import {createLareBudget,LareBudgetExceeded} from '../src/core/reconciliation-budget.js';
import {resolveSameFrontageAccessB1R} from '../src/editor/building-application.js';
import {createP7PhysicalRouteIndex,P7_ROUTE_INDEX_LIMITS} from '../scripts/development/research/ares-p7-physical-route-index.mjs';
import {repairP7SurvivorAccess} from '../scripts/development/research/ares-p7-regional-regeneration.mjs';
const budget=(work=128000000)=>createLareBudget({work,stateExpansions:1000},{ceiling:{work:128000000,stateExpansions:1000}});
const rect=(x,y,w=4,h=4)=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
const building=(id,x,y)=>({id,propertyId:'P-'+id,frontageRoadId:'street',footprint:rect(x,y),entrance:{x:x+2,y},accessPath:[{x:x+2,y},{x:x+2,y:0}]});
function scene(){const h=building('own',-2,5);return {nodes:[{id:'a',x:-20,y:0},{id:'z',x:20,y:0}],roads:[{id:'street',a:'a',b:'z',kind:'secondary'}],buildings:[h],properties:[{id:h.propertyId,boundary:rect(-4,3,8,8)}]};}
const resolve=(city,candidate,b,repair=false)=>resolveSameFrontageAccessB1R(city,candidate,{allowRepair:repair,allowEntranceMove:repair,spend:(n=1)=>b.spend(n)});
test('Full resolver parity on real S10 retained and repair searches, including derived primary footprints',()=>{
 const project=createProject({seed:'p7-physical-route-index',size:'small',morphology:'planned'}),b=budget(),index=createP7PhysicalRouteIndex(project.city,b);
 assert.ok(project.city.buildings.length>0);
 for(const h of project.city.buildings.slice(0,12)){
  const primary=buildingPrimaryRouteViewS10(h);
  for(const candidate of [primary,{...primary,accessPath:[]}]){
   assert.deepEqual(resolve(index.view(candidate),candidate,b,true),resolve(project.city,candidate,budget(),true));
  }
 }
 assert.equal(index.snapshot().fallbacks,0);assert.ok(index.snapshot().queries>=2);
 assert.deepEqual(repairP7SurvivorAccess(project.city,budget(),{spatialRoutes:true}),repairP7SurvivorAccess(project.city,budget()));
});
test('Multi-root blockers, inclusive contacts and distant retained waypoints remain visible',()=>{
 const city=scene(),h=city.buildings[0];
 const blocker={...building('multi',100,100),geometry:{regions:[{parentId:null,ring:rect(100,100)},{parentId:null,ring:rect(-1,2,2,1)}]}};
 city.buildings.push(blocker);
 let b=budget(),index=createP7PhysicalRouteIndex(city,b);
 assert.deepEqual(resolve(index.view(h),h,b),resolve(city,h,budget()));assert.equal(resolve(city,h,budget()).route,null);
 const waypoint=scene(),target={...waypoint.buildings[0],accessPath:[{x:0,y:5},{x:100,y:5},{x:100,y:0},{x:0,y:0}]};
 waypoint.buildings.push(building('distant-path-blocker',80,3));b=budget();index=createP7PhysicalRouteIndex(waypoint,b);
 assert.ok(index.view(target).buildings.some(r=>r.id==='distant-path-blocker'));
 assert.deepEqual(resolve(index.view(target),target,b),resolve(waypoint,target,budget()));assert.equal(resolve(waypoint,target,budget()).route,null);
 const touch=scene();touch.buildings.push({...building('touch',0,2),footprint:rect(0,2,2,1)});b=budget();index=createP7PhysicalRouteIndex(touch,b);
 assert.deepEqual(resolve(index.view(touch.buildings[0]),touch.buildings[0],b),resolve(touch,touch.buildings[0],budget()));
});
test('Immutable occupancy snapshots are rebuilt for changed geometry and preserve source order',()=>{
 const city=scene(),h=city.buildings[0];
 for(let i=0;i<256;i++){const q=building('far-'+i,1000+i*10,1000);city.buildings.push(q);city.properties.push({id:q.propertyId,boundary:rect(999+i*10,999,6,6)});}
 const old=structuredClone(city),b=budget(),index=createP7PhysicalRouteIndex(city,b),view=index.view(h);
 assert.ok(view.buildings.length<city.buildings.length/10);assert.ok(view.properties.length<city.properties.length/10);
 assert.ok(Object.isFrozen(view.buildings[0].footprint));assert.throws(()=>{view.buildings[0].footprint[0].x=999;},TypeError);
 city.buildings[1].footprint=rect(-1,2,2,1);
 assert.deepEqual(resolve(index.view(h),h,b),resolve(old,h,budget()));
 const freshBudget=budget(),fresh=createP7PhysicalRouteIndex(city,freshBudget);
 assert.deepEqual(resolve(fresh.view(h),h,freshBudget),resolve(city,h,budget()));assert.equal(resolve(city,h,budget()).route,null);
 const near=scene();near.buildings.push(building('later',1,2),building('earlier',-3,2));const ordered=createP7PhysicalRouteIndex(near,budget()).view(near.buildings[0]);
 assert.deepEqual(ordered.buildings.map(h=>h.id),['own','later','earlier']);
});
test('Global courtyard dependencies and unsupported or oversized inventories use the complete city',()=>{
 const city=scene(),h=city.buildings[0];city.buildings.push({...building('host',1000,1000),geometry:{version:2,courtyardAccess:{occupants:[{buildingId:h.id,portalId:'p'}],portals:[{id:'p'}]}}});
 const b=budget(),index=createP7PhysicalRouteIndex(city,b);assert.equal(index.view(h),city);
 assert.deepEqual(resolve(index.view(h),h,b),resolve(city,h,budget()));assert.equal(resolve(city,h,budget()).code,'courtyard-dependency');
 const huge=scene();huge.buildings=Array(P7_ROUTE_INDEX_LIMITS.records+1).fill(h);const limited=createP7PhysicalRouteIndex(huge,budget());
 assert.equal(limited.view(h),huge);assert.equal(limited.snapshot().indexedRecords,0);
 assert.throws(()=>createP7PhysicalRouteIndex(scene(),budget(1)),LareBudgetExceeded);
 const aborted=[];
 assert.throws(()=>repairP7SurvivorAccess(scene(),budget(1),{spatialRoutes:true,onSpatial:p=>aborted.push(p)}),LareBudgetExceeded);
 assert.equal(aborted.length,1);assert.equal(aborted[0].aborted,1);assert.equal(aborted[0].buildWork,1);
});

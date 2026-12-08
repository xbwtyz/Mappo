import test from 'node:test';
import assert from 'node:assert/strict';
import { nwAreaHandleLayout,nwPickAreaHandle,nwSampleAreaHandle } from '../src/native/preview-handles.js';
import { nwGenerateTown } from '../src/native/town-generator.js';
import { nwRenderPlan } from '../src/native/preview-renderer.js';
import { nwResolveScalePivot } from '../src/native/world-scale.js';
import { nwCreateStructureMeter } from '../src/native/world-structure.js';

const plan={areas:[{id:'a',kind:'parcel',polygons:[{outer:[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}],holes:[]}]}]};
test('area instruments are immutable CSS-pixel guides with a world pivot',()=>{
 const camera={x:10,y:5,zoom:2},before=structuredClone(plan),layout=nwAreaHandleLayout(plan,['a'],camera,200,100);
 assert.deepEqual(layout.pivot,{x:10,y:5});assert.deepEqual(layout.bounds,{left:80,top:40,right:120,bottom:60});
 assert(Object.isFrozen(layout)&&Object.isFrozen(layout.handles)&&Object.isFrozen(layout.handles[0]));
 for(const h of layout.handles){assert.equal(nwPickAreaHandle(layout,h),h);assert.equal(nwPickAreaHandle(layout,{x:h.x+8,y:h.y}),h);}
 assert.equal(nwPickAreaHandle(layout,{x:0,y:0}),null);assert.deepEqual(plan,before);
 const small=nwAreaHandleLayout(plan,['a'],{...camera,zoom:.01},200,100);
 assert.deepEqual(small.pivot,layout.pivot);
 for(const h of small.handles.slice(1))assert(Math.hypot(h.x-small.handles[0].x,h.y-small.handles[0].y)>=31.99);
});
test('empty, unknown, duplicate and unsupported selections do not advertise area controls',()=>{
 for(const ids of [[],['a','a'],['a','missing'],['missing']])assert.equal(nwAreaHandleLayout(plan,ids,{x:0,y:0,zoom:1},100,100),null);
 assert.equal(nwAreaHandleLayout({areas:[{...plan.areas[0],kind:'unsupported'}]},['a'],{x:0,y:0,zoom:1},100,100),null);
 assert.equal(nwAreaHandleLayout(plan,['a'],{x:0,y:0,zoom:0},100,100),null);
});
test('RL-A1 single territory handles match parcel controls without changing the render plan',()=>{
 const camera={x:10,y:5,zoom:2},expected=nwAreaHandleLayout(plan,['a'],camera,200,100);
 for(const kind of ['region','settlement']){
  const territory={areas:[{...plan.areas[0],kind}]},before=structuredClone(territory);
  const layout=nwAreaHandleLayout(territory,['a'],camera,200,100);
  assert.deepEqual(layout,expected);
  assert.equal(layout.handles.filter(h=>h.kind==='rotate').length,1);assert.equal(layout.handles.find(h=>h.kind==='rotate').corner,'ne');
  assert.equal(layout.handles.filter(h=>h.kind==='scale'&&h.corner).length,4);
  assert.equal(layout.handles.filter(h=>h.kind==='scale'&&h.edge).length,4);
  assert.deepEqual(layout.handles.filter(h=>h.kind==='move').map(h=>h.axis),['x','y']);
  assert.deepEqual(territory,before);
 }
});
test('generated selection guides share the authoritative accepted scaling pivot',()=>{
 const project=nwGenerateTown({preset:'small',seed:42,name:'Royal Instruments',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
 const render=nwRenderPlan(project),ids=project.world.entities.filter(e=>e.kind==='building').slice(0,2).map(e=>e.id),camera={x:0,y:0,zoom:2};
 const first=nwAreaHandleLayout(render,ids,camera,1000,600),reverse=nwAreaHandleLayout(render,[...ids].reverse(),camera,1000,600);
 assert.deepEqual(first,reverse);assert.deepEqual(first.pivot,nwResolveScalePivot(project,{targetIds:ids},nwCreateStructureMeter()));
});

test('frozen handle sampling returns world CCW angles and uniform positive ratios',()=>{
 const c={x:100,y:100},start={x:100,y:60};
 assert.deepEqual(nwSampleAreaHandle('rotate',c,start,{x:60,y:100}),{angleDegrees:90});
 assert.deepEqual(nwSampleAreaHandle('rotate',c,start,{x:140,y:100}),{angleDegrees:-90});
 assert.deepEqual(nwSampleAreaHandle('rotate',c,start,start),{angleDegrees:0});
 assert.equal(nwSampleAreaHandle('rotate',c,start,c),null);
 assert.deepEqual(nwSampleAreaHandle('scale',c,start,{x:100,y:80}),{factor:.5});
 assert.deepEqual(nwSampleAreaHandle('scale',c,start,c),{factor:.01});
 assert.deepEqual(nwSampleAreaHandle('scale',c,start,{x:100,y:-10000}),{factor:100});
 assert.equal(nwSampleAreaHandle('scale',c,c,start),null);
});

test('custom handle pivot matches explicit world coordinates, including a bounds corner',()=>{
 const camera={x:10,y:5,zoom:2},pivot={x:20,y:0},layout=nwAreaHandleLayout(plan,['a'],camera,200,100,pivot);
 assert.deepEqual(layout.pivot,pivot);assert.deepEqual(layout.bounds,{left:80,top:40,right:120,bottom:60});
 assert.deepEqual(layout.handles[0],{kind:'pivot',x:120,y:60});
 assert.equal(nwAreaHandleLayout(plan,['a'],camera,200,100,{x:NaN,y:0}),null);
});


import {nwSnapInventory,nwSnapAnchor,nwSnapDisplacement,NW_SNAP_LIMIT,nwWeldSnapInventory,nwWeldSnap} from '../src/native/preview-snap.js';
test('RE-13A snap ranks actual nearby geometry, respects axis lock, zoom and excluded moving records',()=>{
 const p={areas:[{id:'a',kind:'parcel',polygons:[{outer:[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}],holes:[]}]}],roads:[],paths:[],junctions:[{id:'j',position:{x:10,y:0}}]};
 const before=structuredClone(p),cam={x:10,y:5,zoom:10},inv=nwSnapInventory(p,[],cam,400,300,1);
 const a={x:2,y:2},hit=nwSnapDisplacement(inv,a,{dx:7.8,dy:-1.8},'all');
 assert.equal(hit.kind,'vertex');assert.equal(hit.targetId,'j');assert.deepEqual([hit.dx,hit.dy],[8,-2]);
 const edge=nwSnapDisplacement(inv,a,{dx:4,dy:-1.7},'all');assert.equal(edge.kind,'edge');assert.deepEqual([edge.dx,edge.dy],[4,-2]);
 assert.equal(nwSnapDisplacement(inv,a,{dx:4,dy:0},'all','x'),null);
 const locked=nwSnapDisplacement(inv,{x:2,y:0},{dx:7.8,dy:0},'points','x');assert.deepEqual([locked.dx,locked.dy],[8,0]);
 assert.equal(nwSnapDisplacement(nwSnapInventory(p,['a','j'],cam,400,300,1),a,{dx:8,dy:-2},'all'),null);
 assert.deepEqual(nwSnapDisplacement(nwSnapInventory(p,[],{...cam,zoom:100},4000,3000,1),a,{dx:4,dy:-1.7},'all'),edge);
 assert.equal(nwSnapDisplacement(nwSnapInventory(p,[],{...cam,zoom:100},4000,3000,1,10),a,{dx:4,dy:-1.7},'all'),null);
 assert.deepEqual(nwSnapAnchor([{x:3,y:2},{x:1,y:2}],a),{x:1,y:2});assert.deepEqual(p,before);
});
test('snap inventory is bounded, omits offscreen geometry and disables rather than truncates dense targets',()=>{
 const cam={x:0,y:0,zoom:1},p={areas:[],roads:[],paths:[],junctions:Array.from({length:NW_SNAP_LIMIT+1},(_,i)=>({id:String(i),position:{x:0,y:0}}))};
 const inv=nwSnapInventory(p,[],cam,100,100,1);assert(inv.overflow);assert.equal(inv.rows.length,0);assert.equal(nwSnapDisplacement(inv,{x:0,y:0},{dx:0,dy:0},'all'),null);
 p.junctions.forEach(j=>j.position={x:1000,y:1000});const far=nwSnapInventory(p,[],cam,100,100,1);assert.equal(far.overflow,false);assert.equal(far.rows.length,0);
});


test('point capture zone prevents nearby edge projection from starving vertices or midpoints',()=>{
 const p={areas:[],roads:[{id:'road',points:[{x:0,y:0},{x:20,y:0}]}],paths:[],junctions:[{id:'j',position:{x:10,y:0}}]};
 const cam={x:10,y:0,zoom:10},anchor={x:0,y:0},inv=nwSnapInventory(p,[],cam,400,200,1),sample=(dx,dy,mode='all',inventory=inv)=>nwSnapDisplacement(inventory,anchor,{dx,dy},mode);
 const vertex=sample(9.8,.2);assert.equal(vertex.kind,'vertex');assert.deepEqual([vertex.dx,vertex.dy],[10,0]);
 const midpoint=sample(9.8,.2,'all',nwSnapInventory(p,['j'],cam,400,200,1));assert.equal(midpoint.kind,'midpoint');assert.deepEqual([midpoint.dx,midpoint.dy],[10,0]);
 const outside=sample(9.4,.2);assert.equal(outside.kind,'edge');assert.deepEqual([outside.dx,outside.dy],[9.4,0]);
 assert.equal(sample(9.8,.2,'edges').kind,'edge');assert.equal(sample(9.4,.2,'points').kind,'vertex');
 assert.deepEqual(sample(9.8,.2,'all',{...inv,rows:[...inv.rows].reverse()}),vertex);
 assert.equal(sample(9.8,1.1),null);
});


test('world-space snap radius stays fixed across zoom and optional screen cap never expands it',()=>{
 const p={areas:[],roads:[{id:'edge',points:[{x:-10,y:0},{x:10,y:0}]}],paths:[],junctions:[{id:'j',position:{x:0,y:0}}]},anchor={x:0,y:1};
 const sample=(zoom,cap,dx,dy)=>nwSnapDisplacement(nwSnapInventory(p,[],{x:0,y:0,zoom},Math.max(200,zoom*24),Math.max(200,zoom*24),1,cap),anchor,{dx,dy},'all');
 const expected=sample(10,0,.2,-.7);assert.equal(expected.kind,'vertex');
 for(const zoom of [.1,1,10,100,1000]){
  assert.deepEqual(sample(zoom,0,.2,-.7),expected);
  assert.equal(sample(zoom,0,0,.1),null);
 }
 assert.deepEqual(sample(.1,10,.2,-.7),expected);assert.equal(sample(.1,10,0,.1),null);
 assert.equal(sample(100,10,.2,-.7),null);
 // Point priority is based on half the world radius, not half the
 // effective pixel cap. The cap filters eligibility first.
 assert.equal(sample(100,40,.2,-.7).kind,'vertex');
 for(const bad of [0,-1,101,NaN,Infinity])assert.equal(nwSnapInventory(p,[],{x:0,y:0,zoom:1},100,100,bad),null);
 assert.equal(nwSnapInventory(p,[],{x:0,y:0,zoom:1},100,100,1,1),null);
});


import {nwAngularReference,nwAngularSnap} from '../src/native/preview-snap.js';
test('Royal Compass angular increments and parallel/perpendicular directions are bounded and deterministic',()=>{
 const inv={rows:[{id:'r',key:'e',a:{x:0,y:0},b:{x:10,y:10}}],overflow:false};
 assert.equal(nwAngularReference(plan.areas),0);
 assert.equal(nwAngularSnap(43,'increment',15,5,0,inv).angleDegrees,45);
 assert.equal(nwAngularSnap(41,'geometry',15,5,0,inv).kind,'parallel');
 assert.equal(nwAngularSnap(132,'geometry',15,5,0,inv).kind,'perpendicular');
 assert.equal(nwAngularSnap(-134,'geometry',15,5,0,inv).angleDegrees,-135);
 assert.equal(nwAngularSnap(30,'geometry',15,5,0,inv),null);
 assert.equal(nwAngularSnap(43,'off',15,5,0,inv),null);
 assert.equal(nwAngularSnap(43,'geometry',15,5,0,{...inv,overflow:true}),null);
 assert.equal(nwAngularSnap(43,'both',15,5,0,inv).kind,'parallel');
});

test('active transform only picks its visible handle; legacy combined mode remains available',()=>{
 const layout=nwAreaHandleLayout(plan,['a'],{x:10,y:5,zoom:2},200,100);
 const rotate=layout.handles.find(h=>h.kind==='rotate'),scale=layout.handles.find(h=>h.kind==='scale');
 assert.equal(nwPickAreaHandle(layout,rotate,9,'rotate'),rotate);
 assert.equal(nwPickAreaHandle(layout,scale,9,'rotate'),null);
 assert.equal(nwPickAreaHandle(layout,scale,9,'scale'),scale);
 assert.equal(nwPickAreaHandle(layout,rotate,9,'scale'),null);
 assert.equal(nwPickAreaHandle(layout,rotate,9,'unsupported'),null);
 assert.equal(nwPickAreaHandle(layout,rotate),rotate);
 assert.equal(nwPickAreaHandle(layout,scale),scale);
});

test('Royal Dexterity D1: four resize corners and a single top-right rotation target share one pivot',()=>{
 const camera={x:10,y:5,zoom:2};
 for(const zoom of [.01,2,100])for(const pivot of [null,{x:20,y:0},{x:-10,y:30}]){
  const layout=nwAreaHandleLayout(plan,['a'],{...camera,zoom},1000,600,pivot),center=layout.handles[0];
  for(const kind of ['rotate','scale']){
   const corners=layout.handles.filter(h=>h.kind===kind&&h.corner);
   assert.deepEqual(corners.map(h=>h.corner).sort(),kind==='rotate'?['ne']:['ne','nw','se','sw']);
   for(const h of corners){
    assert.equal(nwPickAreaHandle(layout,h,9,kind),h);
    assert.equal(nwPickAreaHandle(layout,h,9,kind==='rotate'?'scale':'rotate'),null);
    const dx=h.x-center.x,dy=h.y-center.y;
    const sample=kind==='rotate'?{x:center.x+dy,y:center.y-dx}:{x:center.x+dx*.5,y:center.y+dy*.5};
    assert.deepEqual(nwSampleAreaHandle(kind,center,h,sample),kind==='rotate'?{angleDegrees:90}:{factor:.5});
    for(const other of layout.handles)if(other!==h)assert(Math.hypot(h.x-other.x,h.y-other.y)>=19);
   }
  }
 }
});

import {nwResolveRotationPivot} from '../src/native/world-rotation.js';
test('Royal Instruments II: mixed, road and junction gizmos use the native rotation pivot and never offer road scaling',()=>{
 const project=nwGenerateTown({preset:'small',seed:42,name:'Network instruments',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
 const render=nwRenderPlan(project),road=project.world.entities.find(e=>e.kind==='road'),j=project.world.entities.find(e=>e.kind==='junction'),parcel=project.world.entities.find(e=>e.kind==='parcel');
 const camera={x:0,y:0,zoom:2};
 for(const ids of [[road.id],[road.id,parcel.id],[road.id,j.id],[j.id]]){
  const layout=nwAreaHandleLayout(render,ids,camera,1000,600);
  assert(layout);assert(!layout.handles.some(h=>h.kind==='scale'));
  if(ids.length===1&&ids[0]===j.id){assert.deepEqual(layout.pivot,{x:j.geometry.position.x,y:j.geometry.position.y});assert(!layout.handles.some(h=>h.kind==='rotate'));}
  else{assert.deepEqual(layout.pivot,nwResolveRotationPivot(project,{targetIds:ids},nwCreateStructureMeter()));assert.equal(layout.handles.filter(h=>h.kind==='rotate').length,1);assert.equal(layout.handles.find(h=>h.kind==='rotate').corner,'ne');}
  const arrows=layout.handles.filter(h=>h.kind==='move');assert.deepEqual(arrows.map(h=>h.axis),['x','y']);
  for(const h of arrows){assert.equal(nwPickAreaHandle(layout,h),h);assert.equal(nwPickAreaHandle(layout,h,9,'rotate'),null);}
  assert.deepEqual(layout,nwAreaHandleLayout(render,[...ids].reverse(),camera,1000,600));
 }
});

import {nwAxisScaleGrip,nwSampleAxisScale} from '../src/native/preview-handles.js';
test('four edge grips and free corner resize freeze opposing world anchors and prevent inversion',()=>{
 const camera={x:10,y:5,zoom:8},layout=nwAreaHandleLayout(plan,['a'],camera,400,300);
 assert.equal(layout.handles.filter(h=>h.edge).length,4);
 for(const h of layout.handles.filter(h=>h.edge||h.kind==='scale'&&h.corner)){
  const grip=nwAxisScaleGrip(layout,h,camera,400,300);assert(grip);
  assert.equal(nwPickAreaHandle(layout,h,9,'scale'),h);
  const point={x:grip.center.x+(h.x-grip.center.x)*.5,y:grip.center.y+(h.y-grip.center.y)*.75};
  assert.deepEqual(nwSampleAxisScale(grip,h,point),{factorX:grip.axisX ? .5:1,factorY:grip.axisY ? .75:1});
  const cross={x:grip.center.x-(h.x-grip.center.x),y:grip.center.y-(h.y-grip.center.y)};
  assert.deepEqual(nwSampleAxisScale(grip,h,cross),{factorX:grip.axisX ? .01:1,factorY:grip.axisY ? .01:1});
  if(h.edge==='e')assert.deepEqual(grip.pivot,{x:0,y:5});
 }
});

import {nwSamplePivotDrag} from '../src/native/preview-handles.js';
test('Transformer pivot drag keeps pointer offset, frozen camera scale and coordinate limits',()=>{
 const p={x:10,y:5},start={x:103,y:96};
 for(const zoom of [.1,1,10,100]){
  const q=nwSamplePivotDrag(p,start,{x:start.x+2*zoom,y:start.y-3*zoom},zoom,1000);assert(Math.hypot(q.x-12,q.y-8)<1e-10);
  assert.deepEqual(nwSamplePivotDrag(p,start,start,zoom,1000),p);
 }
 assert.deepEqual(p,{x:10,y:5});
 assert.equal(nwSamplePivotDrag(p,start,{x:10000,y:0},1,100),null);
 for(const zoom of [0,-1,Infinity,NaN])assert.equal(nwSamplePivotDrag(p,start,start,zoom,1000),null);
});

import {nwLocalScaleLayout,nwBoundaryHandleLayout} from '../src/native/preview-handles.js';
test('local frame rotates edge grips and samples projected displacement without changing world pivot',()=>{
 const p={areas:[{...plan.areas[0],kind:'building'}],roads:[],junctions:[]},camera={x:10,y:5,zoom:8},w=400,h=300;
 const layout=nwLocalScaleLayout(p,['a'],camera,w,h,Math.PI/2);
 assert.deepEqual(layout.pivot,nwAreaHandleLayout(p,['a'],camera,w,h).pivot);
 assert(layout.handles.every(v=>v.kind==='scale'||v.kind==='pivot'));
 const east=layout.handles.find(v=>v.edge==='e'),grip=nwAxisScaleGrip(layout,east,camera,w,h);
 assert(grip);assert.equal(grip.axisX,true);assert.equal(grip.axisY,false);
 // In screen coordinates local X points upward for +90 degrees.
 const anchor={x:w/2+(grip.pivot.x-camera.x)*camera.zoom,y:h/2-(grip.pivot.y-camera.y)*camera.zoom};
 assert.deepEqual(nwSampleAxisScale(grip,east,{x:east.x,y:(anchor.y+east.y)/2}),{factorX:.5,factorY:1});
 assert.equal(nwPickAreaHandle(layout,east,9,'scale'),east);
});

test('dense area selection retains a single bounded deterministic handle inventory at desktop and ultrawide sizes',()=>{
 const project=nwGenerateTown({preset:'medium',seed:42,name:'Dense Transformer',worldNamespace:'fedcba9876543210fedcba9876543210',allocationNamespace:'0123456789abcdef0123456789abcdef'}).project;
 const render=nwRenderPlan(project),ids=render.areas.filter(a=>a.kind==='parcel'||a.kind==='building').map(a=>a.id);
 assert(ids.length>=40);
 for(const [width,height] of [[1920,1080],[2560,720]])for(const zoom of [.01,1,10]){
  const camera={x:0,y:0,zoom},layout=nwAreaHandleLayout(render,ids,camera,width,height);
  assert(layout);assert.equal(layout.handles.length,12);
  assert.deepEqual(layout,nwAreaHandleLayout(render,[...ids].reverse(),camera,width,height));
  for(const handle of layout.handles)assert.equal(nwPickAreaHandle(layout,handle),handle);
 }
});

test('junction drag weld attraction is identity-bound, bounded, axis-respecting and unambiguous',()=>{
 const p={junctions:[{id:'source',position:{x:0,y:0}},{id:'target',position:{x:8.123456789,y:2}},{id:'hidden',position:{x:8,y:2}}]},cam={x:5,y:0,zoom:10},allowed=new Set(['source','target']),before=structuredClone(p);
 const inv=nwWeldSnapInventory(p,'source',allowed,cam,400,300);
 const hit=nwWeldSnap(inv,{x:0,y:0},{dx:8,dy:2});
 assert.equal(hit.targetId,'target');assert.equal(hit.dx,8.123456789);assert.equal(hit.dy,2);
 assert.equal(nwWeldSnap(inv,{x:0,y:0},{dx:8,dy:0},'x'),null);
 assert.equal(nwWeldSnap(inv,{x:0,y:0},{dx:6,dy:2}),null);
 assert.equal(nwWeldSnap(nwWeldSnapInventory(p,'source',new Set(['source','target','hidden']),cam,400,300),{x:0,y:0},{dx:8,dy:2}),null);
 assert.deepEqual(p,before);
});

test('Royal Dexterity D1: removed rotation targets do not intercept pointer hits',()=>{
 for(const zoom of [.01,2,100]){
  const camera={x:10,y:5,zoom},layout=nwAreaHandleLayout(plan,['a'],camera,1000,600),b=layout.bounds,c=layout.handles[0];
  const cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2,hx=Math.max(24,(b.right-b.left)/2),hy=Math.max(24,(b.bottom-b.top)/2);
  const removed=[{x:c.x,y:Math.min(b.top-24,c.y-32)},...[[1,1],[-1,-1],[-1,1]].map(([x,y])=>({x:cx+x*(hx+24),y:cy+y*(hy+24)}))];
  assert.deepEqual(layout.handles.filter(h=>h.kind==='rotate').map(h=>h.corner),['ne']);
  for(const p of removed){assert.equal(nwPickAreaHandle(layout,p,9,'rotate'),null);assert.notEqual(nwPickAreaHandle(layout,p)?.kind,'rotate');}
  for(const h of layout.handles.filter(h=>h.kind==='scale'&&h.corner))assert.equal(nwPickAreaHandle(layout,h),h);
 }
});

test('Royal Dexterity D2: expanded pivot capture retains nearest handle priority',()=>{
 const camera={x:10,y:5,zoom:2},layout=nwAreaHandleLayout(plan,['a'],camera,200,100),p=layout.handles[0];
 assert.equal(nwPickAreaHandle(layout,{x:p.x+12,y:p.y}),p);
 assert.equal(nwPickAreaHandle(layout,{x:p.x+14,y:p.y},9,'rotate'),null);
 const custom=nwAreaHandleLayout(plan,['a'],camera,200,100,{x:20,y:0});
 for(const h of custom.handles)assert.equal(nwPickAreaHandle(custom,h),h);
 assert.equal(nwPickAreaHandle(layout,{x:p.x+12,y:p.y},5),null);
});

import {nwVertexGuide,nwVertexInsertFraction,nwVertexInsertionHit,nwVertexMovementPoints,nwBoundarySide,nwPhysicalBoundarySide,nwExteriorGripLayout,nwBoundaryDisplacement,nwBoundaryIntent,nwVertexVisual,nwBoundaryCorner,nwCornerIntent,nwCornerVisual} from '../src/native/preview-vertices.js';
test('Royal Boundary B1: only the selected supporting edge moves, not intermediate features or holes',()=>{
 const ring=[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:12,y:10},{x:12,y:6},{x:0,y:6}],hole=[{x:2,y:2},{x:4,y:2},{x:4,y:4},{x:2,y:4}];
 const entity={id:'r',kind:'region',geometry:{polygons:[{outer:ring,holes:[hole]}]}},p={areas:[{id:'r',kind:'region',polygons:entity.geometry.polygons}],roads:[],paths:[]},g=nwVertexGuide(p,'r'),east=nwBoundarySide(g,'e');
 assert.equal(east.edge.address.vertexIndex,1);assert.deepEqual(nwBoundaryDisplacement(east,3,7),{dx:3,dy:0});
 const q=nwBoundaryIntent(entity,east,3,0),expected=ring.map((v,i)=>i===1||i===2?{x:v.x+3,y:v.y}:v);
 assert.deepEqual(q.polygons[0],{outer:expected,holes:[hole]});assert.deepEqual(nwVertexVisual(p,g,[east.edge.key],3,0).areas[0].polygons,q.polygons);
 assert.deepEqual(entity.geometry.polygons[0].outer,ring);
 const split={...p,areas:[{...p.areas[0],polygons:[{outer:[ring[0],ring[1],{x:20,y:5},...ring.slice(2)],holes:[hole]}]}]};
 const splitGuide=nwVertexGuide(split,'r'),splitSide=nwBoundarySide(splitGuide,'e');
 assert.equal(splitSide.edges.length,2);assert.equal(splitSide.vertices.length,3);
 const splitEntity={...entity,geometry:{polygons:split.areas[0].polygons}},qSplit=nwBoundaryIntent(splitEntity,splitSide,3,0);
 assert.deepEqual(qSplit.polygons[0],{outer:splitEntity.geometry.polygons[0].outer.map(v=>v.x===20?{x:23,y:v.y}:v),holes:[hole]});
 assert.deepEqual(nwVertexVisual(split,splitGuide,splitSide.edges.map(e=>e.key),3,0).areas[0].polygons,qSplit.polygons);
 assert.equal(nwBoundaryCorner(splitGuide,'ne'),null);
 const angle=Math.PI/4,c=Math.cos(angle),s=Math.sin(angle),rotated={...p,areas:[{...p.areas[0],polygons:[{outer:ring.map(v=>({x:v.x*c-v.y*s,y:v.x*s+v.y*c})),holes:[]}]}]};
 const local=nwBoundarySide(nwVertexGuide(rotated,'r'),'e',angle);assert.equal(local.edge.address.vertexIndex,1);
 const d=nwBoundaryDisplacement(local,3*c,3*s);assert(Math.abs(d.dx-3*c)<1e-9&&Math.abs(d.dy-3*s)<1e-9);
 const rect=nwVertexGuide({...plan,roads:[],paths:[]},'a');
 for(const [side,index] of [['e',1],['w',3],['n',2],['s',0]])assert.equal(nwBoundarySide(rect,side).edge.address.vertexIndex,index);
});

test('Royal Diagonals: adjacent supporting sides move independently, holes and opposite corner stay fixed',()=>{
 const ring=[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}],hole=[{x:3,y:3},{x:5,y:3},{x:5,y:5},{x:3,y:5}],entity={id:'r',kind:'region',geometry:{polygons:[{outer:ring,holes:[hole]}]}},p={areas:[{id:'r',kind:'region',polygons:entity.geometry.polygons}],roads:[],paths:[]},g=nwVertexGuide(p,'r');
 for(const name of ['ne','nw','se','sw']){
  const c=nwBoundaryCorner(g,name),dx=name[1]==='e'?3:-3,dy=name[0]==='n'?2:-2,expected=ring.map(v=>({x:v.x+(v.x===(dx>0?20:0)?dx:0),y:v.y+(v.y===(dy>0?10:0)?dy:0)}));
  assert(c);const q=nwCornerIntent(entity,c,dx,dy);
  assert.deepEqual(q.polygons,[{outer:expected,holes:[hole]}]);assert.deepEqual(nwCornerVisual(p,g,c,dx,dy).areas[0].polygons,q.polygons);
 }
 assert.deepEqual(entity.geometry.polygons[0].outer,ring);
 const angle=Math.PI/4,c=Math.cos(angle),s=Math.sin(angle),rotated={...p,areas:[{...p.areas[0],polygons:[{outer:ring.map(v=>({x:v.x*c-v.y*s,y:v.x*s+v.y*c})),holes:[]}]}]};
 assert(nwBoundaryCorner(nwVertexGuide(rotated,'r'),'ne',angle));assert.equal(nwBoundaryCorner(nwVertexGuide(rotated,'r'),'ne'),null);
});

test('Royal Instruments IV: rotated building automatically exposes eight physical boundary grips and distinct world controls',()=>{
 const camera={x:10,y:5,zoom:2},w=500,h=400;
 for(const angle of [Math.PI/2,-Math.PI/2,Math.PI/4,-.3910584722018495,Math.PI]){
  const c=Math.cos(angle),s=Math.sin(angle),p={areas:[{...plan.areas[0],kind:'building',polygons:plan.areas[0].polygons.map(poly=>({outer:poly.outer.map(v=>({x:c*v.x-s*v.y,y:s*v.x+c*v.y})),holes:[]}))}],roads:[],paths:[]};
  const layout=nwBoundaryHandleLayout(p,['a'],camera,w,h,null,angle),guide=nwVertexGuide(p,'a');
  assert.equal(layout.localFrame.angle,angle);assert.equal(layout.handles.filter(h=>h.kind==='scale').length,8);
  for(const grip of layout.handles){
   assert.equal(nwPickAreaHandle(layout,grip),grip);
   if(grip.edge)assert(nwBoundarySide(guide,grip.edge,angle));
   if(grip.kind==='scale'&&grip.corner)assert(nwBoundaryCorner(guide,grip.corner,angle));
  }
  for(let i=0;i<layout.handles.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(layout.handles[i].x-layout.handles[j].x,layout.handles[i].y-layout.handles[j].y)>=18.999999);
 }
 assert.deepEqual(nwBoundaryHandleLayout(plan,['a'],camera,w,h,null,0),nwAreaHandleLayout(plan,['a'],camera,w,h));
});

test('Royal Instruments IV P2C: split support chains wrap ring origin but disjoint extrema are withheld',()=>{
 const ring=[{x:20,y:5},{x:20,y:10},{x:0,y:10},{x:0,y:0},{x:20,y:0}],entity={id:'r',kind:'parcel',geometry:{polygons:[{outer:ring,holes:[]}]}},p={areas:[{id:'r',kind:'parcel',polygons:entity.geometry.polygons}],roads:[],paths:[]},g=nwVertexGuide(p,'r');
 const side=nwBoundarySide(g,'e');assert.deepEqual(side.vertices.map(v=>v.vertexIndex),[0,1,4]);
 assert.deepEqual(nwBoundaryIntent(entity,side,2,0),{operation:'vertex-move',vertices:side.vertices,dx:2,dy:0,allowAccessLoss:false});
 const disjoint=[{x:0,y:0},{x:20,y:0},{x:20,y:3},{x:15,y:3},{x:15,y:7},{x:20,y:7},{x:20,y:10},{x:0,y:10}];
 assert.equal(nwBoundarySide(nwVertexGuide({...p,areas:[{...p.areas[0],polygons:[{outer:disjoint,holes:[]}]}]},'r'),'e'),null);
 const multipart={...p,areas:[{...p.areas[0],polygons:[...entity.geometry.polygons,{outer:ring.map(v=>({x:v.x,y:v.y+20})),holes:[]}]}]};
 assert.equal(nwBoundarySide(nwVertexGuide(multipart,'r'),'e'),null);
});

test('Royal Sculptor II: edge insertion follows the projected click, not the midpoint',()=>{
 const camera={x:0,y:0,zoom:4},width=200,height=200;
 const edge={a:{x:0,y:0},b:{x:20,y:0}};
 assert.equal(nwVertexInsertFraction(edge,{x:120,y:106},camera,width,height),.25);
 assert.equal(nwVertexInsertFraction(edge,{x:160,y:95},camera,width,height),.75);
 assert.equal(nwVertexInsertFraction(edge,{x:100,y:100},camera,width,height),null);
 assert.equal(nwVertexInsertFraction(edge,{x:181,y:100},camera,width,height),null);
 const diagonal={a:{x:0,y:0},b:{x:20,y:20}};
 assert.equal(nwVertexInsertFraction(diagonal,{x:120,y:80},camera,width,height),.25);
 assert.equal(nwVertexInsertFraction({a:edge.a,b:edge.a},{x:120,y:100},camera,width,height),null);
 const reverse={a:edge.b,b:edge.a};assert.equal(nwVertexInsertFraction(reverse,{x:120,y:100},camera,width,height),.75);
});

test('vertex insertion hit zone is forgiving in screen pixels, excludes endpoints and ambiguous edges',()=>{
 const camera={x:0,y:0,zoom:4},w=200,h=200,edge={key:'e',a:{x:0,y:0},b:{x:20,y:0}},g={edges:[edge]};
 for(const dy of [-14,-8,0,8,14]){
  const hit=nwVertexInsertionHit(g,{x:120,y:100+dy},camera,w,h);assert.equal(hit.edge,edge);assert.equal(hit.fraction,.25);
 }
 assert.equal(nwVertexInsertionHit(g,{x:120,y:115},camera,w,h),null);
 assert.equal(nwVertexInsertionHit(g,{x:103,y:100},camera,w,h),null);
 assert.equal(nwVertexInsertionHit(g,{x:98,y:100},camera,w,h),null);
 const other={key:'other',a:{x:0,y:2},b:{x:20,y:2}};
 assert.equal(nwVertexInsertionHit({edges:[edge,other]},{x:120,y:96},camera,w,h),null);
 assert.equal(nwVertexInsertionHit({edges:[edge,other]},{x:120,y:99},camera,w,h).edge,edge);
 assert.equal(nwVertexInsertionHit(g,{x:110,y:112},{...camera,zoom:2},w,h).fraction,.25);
});

test('Royal Chisel: selected edges share one deduplicated movement endpoint inventory',()=>{
 const ring=[{x:0,y:0},{x:20,y:0},{x:20,y:10},{x:0,y:10}],hole=[{x:3,y:3},{x:3,y:6},{x:6,y:6},{x:6,y:3}];
 const plan={areas:[{id:'a',kind:'parcel',polygons:[{outer:ring,holes:[hole]}]}],roads:[],paths:[]},guide=nwVertexGuide(plan,'a'),keys=['e:0:0:0','e:0:0:1','e:0:0:0'];
 assert.deepEqual(nwVertexMovementPoints(guide,keys).map(p=>p.address.vertexIndex),[0,1,2]);
 const visual=nwVertexVisual(plan,guide,keys,2,1).areas[0].polygons[0];
 assert.deepEqual(visual.outer,[{x:2,y:1},{x:22,y:1},{x:22,y:11},ring[3]]);assert.deepEqual(visual.holes,[hole]);
 assert.deepEqual(plan.areas[0].polygons[0].outer,ring);
 const mixed=nwVertexMovementPoints(guide,['e:0:0:0','e:0:1:0']);assert.equal(mixed.length,4);
 const pathPlan={areas:[],roads:[{id:'r',points:ring}],paths:[]},pg=nwVertexGuide(pathPlan,'r');
 assert.deepEqual(nwVertexMovementPoints(pg,['e:0:0:0','e:0:0:2']).map(p=>p.address),[1,2]);
});

test('Royal Angles: physical grips cover skew edges, track exact identity and project perpendicular motion',()=>{
 const outer=[{x:0,y:0},{x:30,y:0},{x:40,y:35},{x:0,y:20}],camera={x:20,y:15,zoom:6},width=600,height=400;
 for(const angle of [0,.37]){
  const points=outer.map(p=>({x:p.x*Math.cos(angle)-p.y*Math.sin(angle),y:p.x*Math.sin(angle)+p.y*Math.cos(angle)}));
  const plan={areas:[{id:'a',kind:'building',polygons:[{outer:points,holes:[]}]}],roads:[],paths:[]},guide=nwVertexGuide(plan,'a'),base=nwBoundaryHandleLayout(plan,['a'],camera,width,height,null,angle),layout=nwExteriorGripLayout(base,guide,camera,width,height);
  const edges=layout.handles.filter(h=>h.boundaryKey);assert.equal(edges.length,2);assert.deepEqual(edges.map(h=>h.boundaryKey),['e:0:0:1','e:0:0:2']);
  for(const h of edges){
   const side=nwPhysicalBoundarySide(guide,h.boundaryKey),e=side.edge,d=nwBoundaryDisplacement(side,3,4);
   assert(Math.abs(d.dx*(e.b.x-e.a.x)+d.dy*(e.b.y-e.a.y))<1e-9);
   assert.equal(nwPickAreaHandle(layout,h),h);assert.equal(nwPickAreaHandle({handles:[h]},{x:h.x+13,y:h.y}),h);
   const entity={id:'a',kind:'building',geometry:{polygons:plan.areas[0].polygons}},q=nwBoundaryIntent(entity,side,d.dx,d.dy);
   assert.deepEqual(q,{operation:'edge-move',edge:e.address,dx:d.dx,dy:d.dy,allowAccessLoss:false});
  }
  assert.equal(nwExteriorGripLayout(base,guide,camera,width,height,true).handles.filter(h=>h.kind==='scale').length,8);
  assert(!nwExteriorGripLayout(base,guide,camera,width,height,false,{scale:true}).handles.some(h=>h.kind==='scale'));
 }
});

test('Bridge widgets expose outer and paired internal chain ends with width grips without mutating geometry',async()=>{
 const {nwBridgeHandleLayout,nwPickBridgeHandle,nwBridgeWidthSample}=await import('../src/native/preview-bridge-handles.js'),decks=[{points:[{x:0,y:0},{x:30,y:0}],width:6},{points:[{x:30,y:0},{x:50,y:20}],width:6}],before=structuredClone(decks);
 for(const zoom of [.1,1,5,20]){const layout=nwBridgeHandleLayout(decks,{x:0,y:0,zoom},500,400);assert.equal(layout.handles.length,6);assert.equal(layout.handles.filter(h=>h.internal).length,2);assert(Object.isFrozen(layout)&&Object.isFrozen(layout.handles));const start=layout.handles.find(h=>h.kind==='start'),end=layout.handles.find(h=>h.kind==='end');assert.equal(start.intervalIndex,0);assert.equal(end.intervalIndex,1);assert.equal(nwPickBridgeHandle(layout,start),start);for(const h of layout.handles.filter(h=>h.kind==='width')){assert(Math.hypot(h.x-h.center.x,h.y-h.center.y)>=20);assert.equal(nwBridgeWidthSample(6,h,h,h,zoom),6);assert.equal(nwBridgeWidthSample(6,h,h,{x:h.x+h.normal.x*h.side*2,y:h.y-h.normal.y*h.side*2},zoom),6+4/zoom);}}
 assert.deepEqual(decks,before);assert.equal(nwBridgeHandleLayout(decks,{zoom:0},500,400),null);assert.equal(nwPickBridgeHandle({handles:[{kind:'start',x:0,y:0},{kind:'end',x:0,y:0}]},{x:0,y:0}),null);assert.equal(nwBridgeWidthSample(6,{kind:'end'},{x:0,y:0},{x:1,y:1},1),null);
});

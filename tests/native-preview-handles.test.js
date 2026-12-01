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
test('mixed, unknown, duplicate and unsupported selections do not advertise area controls',()=>{
 for(const ids of [[],['a','a'],['a','missing'],['missing']])assert.equal(nwAreaHandleLayout(plan,ids,{x:0,y:0,zoom:1},100,100),null);
 assert.equal(nwAreaHandleLayout({areas:[{...plan.areas[0],kind:'region'}]},['a'],{x:0,y:0,zoom:1},100,100),null);
 assert.equal(nwAreaHandleLayout(plan,['a'],{x:0,y:0,zoom:0},100,100),null);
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

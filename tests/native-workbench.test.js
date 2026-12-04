import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateWorkbenchTools} from '../src/native/preview-tools.js';
import {nwWorkbenchFit} from '../src/native/preview-workbench.js';
import {nwFitCamera,nwWorldToScreen} from '../src/native/preview-renderer.js';

test('workbench preserves active tool while a proposal or gesture is busy',()=>{
 const tools=nwCreateWorkbenchTools();assert.equal(tools.current(),'select');
 assert(tools.choose('road-create'));assert.equal(tools.current(),'road-create');
 assert.equal(tools.choose('select',true),false);assert.equal(tools.current(),'road-create');
 assert(tools.choose('road-create',true));assert(tools.choose('select',false));
 assert.throws(()=>tools.choose('weld'),/Unsupported/);assert.equal(tools.current(),'select');
});
test('workbench fit centers geometry in unobscured screen space without changing bounds',()=>{
 const bounds={minX:0,minY:-20,maxX:96,maxY:64},before=structuredClone(bounds);
 for(const viewport of [{width:1280,height:580},{width:2560,height:580}]){
  const safe={x:viewport.width>1900?336:16,y:12,width:viewport.width>1900?1500:900,height:430};
  const camera=nwWorkbenchFit(bounds,safe,viewport,nwFitCamera);
  const center=nwWorldToScreen({x:48,y:22},camera,viewport.width,viewport.height);
  assert(Math.abs(center.x-(safe.x+safe.width/2))<1e-9);
  assert(Math.abs(center.y-(safe.y+safe.height/2))<1e-9);
  for(const point of [{x:0,y:-20},{x:96,y:64}]){
   const p=nwWorldToScreen(point,camera,viewport.width,viewport.height);
   assert(p.x>=safe.x&&p.x<=safe.x+safe.width);assert(p.y>=safe.y&&p.y<=safe.y+safe.height);
  }
 }
 assert.deepEqual(bounds,before);
});
test('workbench camera offset remains within archive coordinate limits',()=>{
 const camera=nwWorkbenchFit({}, {x:0,y:0,width:100,height:100},{width:10000,height:10000},()=>({x:100000,y:-100000,zoom:.001}));
 assert.equal(camera.x,100000);assert.equal(camera.y,-100000);
});

test('unified editor has no separate transformation modes',()=>{
 const tools=nwCreateWorkbenchTools();
 for(const tool of ['move','rotate','scale'])assert.throws(()=>tools.choose(tool),/Unsupported/);
 assert.equal(tools.current(),'select');assert(tools.choose('select',true));
 for(const tool of ['vertices','road-shape','measure']){assert(tools.choose(tool));assert.equal(tools.choose(tool),true);assert(tools.choose('select'));}
});

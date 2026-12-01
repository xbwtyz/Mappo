import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { nwCreatePreviewHost } from '../src/native/preview-host.js';
import { nwFitCamera,nwWorldToScreen,nwScreenToWorld,nwDrawNative } from '../src/native/preview-renderer.js';
import { buildNativePreview } from '../scripts/development/native-standalone.mjs';
function host(){let n=0;return nwCreatePreviewHost({entropy:()=>String(++n).padStart(32,'0'),now:()=> '2026-11-30T00:00:00.000Z'});}
const opts={preset:'medium',seed:42,name:'First Living City'};
test('native host publishes immutable validated world and real render plan',()=>{
 const h=host(),a=h.generate(opts);
 assert(Object.isFrozen(a.document.project.world.entities));
 assert(Object.isFrozen(a.plan.areas));assert.equal(a.plan.roads.length,7);assert.equal(a.plan.paths.length,24);
 const bytes=h.save(),b=h.generate({...opts,preset:'large'});assert.notEqual(a.session,b.session);
 assert.equal(b.plan.roads.length,14);
 const c=h.open(bytes);assert.equal(c.document.project.world.id,a.document.project.world.id);assert.notEqual(c.session,a.session);
 assert.equal(c.revision,3);assert.deepEqual(c.plan.roads.map(r=>r.id).sort(),a.plan.roads.map(r=>r.id).sort());
 assert.throws(()=>h.open(new Uint8Array([0xff])));assert.equal(h.view(),c);
 assert.throws(()=>h.generate({...opts,seed:-1}));assert.equal(h.view(),c);
});
test('camera fits and inverts Y exactly once; render reads native geometry',()=>{
 const a=host().generate(opts),camera=nwFitCamera(a.plan.bounds,1600,800);
 const p={x:12,y:23},s=nwWorldToScreen(p,camera,1600,800),q=nwScreenToWorld(s,camera,1600,800);
 assert(Math.abs(q.x-p.x)<1e-9&&Math.abs(q.y-p.y)<1e-9);
 assert(nwWorldToScreen({x:12,y:24},camera,1600,800).y<s.y);
 const calls=[];const ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args])),set:(o,k,v)=>(o[k]=v,true)});
 nwDrawNative(ctx,a.plan,camera,1600,800);
 assert.equal(calls.filter(c=>c[0]==='stroke').length,a.plan.areas.length+a.plan.roads.length+a.plan.paths.length);
 assert(calls.some(c=>c[0]==='fill'&&c[1]==='evenodd'));
});
test('native standalone is deterministic, self-contained and executable syntax',async()=>{
 const a=await buildNativePreview(),b=await buildNativePreview();
 assert.equal(a,b);assert.match(a,/Mappo — New World/);
 assert.doesNotMatch(a,/<script[^>]+src=|<link[^>]+href=|https?:\/\//i);
 const script=a.match(/<script>([\s\S]*?)<\/script>/)[1];
 new vm.Script(script);
});

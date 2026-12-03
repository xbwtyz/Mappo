import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nwExpectedApiInventory,nwExpectedEffectText,nwCaptureCameraFrame,nwFramePoint} from '../scripts/development/native-browser-helpers.mjs';
test('Fireproof manifest inventory is exact, immutable, and rejects duplicates',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../docs/api/0.35.0/manifest.json',import.meta.url),'utf8')),inventory=nwExpectedApiInventory(manifest);
 assert.deepEqual(inventory.methods,Object.keys(manifest.methods));assert.deepEqual(inventory.capabilities,manifest.capabilities);
 assert(Object.isFrozen(inventory)&&Object.isFrozen(inventory.methods)&&Object.isFrozen(inventory.capabilities));
 assert.throws(()=>nwExpectedApiInventory({...manifest,capabilities:[...manifest.capabilities,manifest.capabilities[0]]}));
 assert.throws(()=>nwExpectedApiInventory({...manifest,methods:{}}));
});
test('Fireproof effect text preserves order, identity, action, kind and optional actor',()=>{
 const a={id:'a',kind:'junction',action:'translate'},b={id:'b',kind:'road',action:'reshape',actor:'automated'};
 assert.equal(nwExpectedEffectText([a,b]),'translate junction a\nautomated reshape road b');
 assert.equal(nwExpectedEffectText([b,a]),'automated reshape road b\ntranslate junction a');
 assert.throws(()=>nwExpectedEffectText([a],{requireActor:true}));
 assert.equal(nwExpectedEffectText([b],{requireActor:true}),'automated reshape road b');
 assert.equal(nwExpectedEffectText([a,b],{legacyPrefix:true}),'undefined translate junction a\nautomated reshape road b');
 for(const e of [{...a,id:''},{...a,actor:undefined},{...a,action:null}])assert.throws(()=>nwExpectedEffectText([e]));
});
test('Fireproof current camera capture resamples after layout and maps screen positions',async()=>{
 let camera={x:10,y:20,zoom:2},rect={x:100,y:30,width:400,height:200},order=[];
 const archive=async()=>{order.push('archive');return {workspace:{view:{camera}}};},bounds=async()=>{order.push('bounds');return rect;};
 const first=await nwCaptureCameraFrame(archive,bounds);assert.deepEqual(nwFramePoint(first,{x:12,y:24}),{x:304,y:122});
 camera={x:20,y:30,zoom:4};rect={x:10,y:20,width:300,height:100};
 const next=await nwCaptureCameraFrame(archive,bounds);assert.deepEqual(nwFramePoint(next,{x:12,y:24}),{x:128,y:94});
 assert.deepEqual(nwFramePoint(first,{x:12,y:24}),{x:304,y:122});assert.deepEqual(order,['archive','bounds','archive','bounds']);
 await assert.rejects(nwCaptureCameraFrame(archive,async()=>null));await assert.rejects(nwCaptureCameraFrame(async()=>({workspace:{view:{camera:{...camera,zoom:0}}}}),bounds));
});

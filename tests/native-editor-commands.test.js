import {nwContextSelection} from '../src/native/preview-inspection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorCommands} from '../src/native/preview-editor-commands.js';
import {nwInspectorFacts} from '../src/native/preview-contextual-inspector.js';

test('all command surfaces recheck availability and reject stale selection/revision tokens',()=>{
 let state={session:'a',revision:1,ids:['parcel'],review:false,gesture:false},denied=false,runs=0,reason='';
 const commands=nwCreateEditorCommands({context:()=>state,onRefused:r=>{reason=r;},definitions:[{id:'move',label:'Move',reason:()=>denied?'Permission denied':'',run:()=>runs++}]});
 const first=commands.token();assert(commands.describe('move').enabled);denied=true;
 assert.equal(commands.run('move',first),false);assert.equal(runs,0);assert.equal(reason,'Permission denied');
 denied=false;state={...state,revision:2};assert.equal(commands.run('move',first),false);assert.equal(runs,0);assert.match(reason,/changed/);
 const second=commands.token();state={...state,ids:['other']};assert.equal(commands.run('move',second),false);
 const third=commands.token();state={...state,session:'b'};assert.equal(commands.run('move',third),false);
 assert(commands.run('move',commands.token()));assert.equal(runs,1);assert.equal(commands.run('unknown'),false);
});
test('pending reviews allow navigation and same-tool no-op while blocking different edits',()=>{
 let state={session:'a',revision:1,ids:['parcel'],review:true,gesture:false},ran=[];
 const commands=nwCreateEditorCommands({context:()=>state,definitions:[
  {id:'rotate',label:'Rotate',reviewSafe:()=>true,run:()=>ran.push('rotate')},
  {id:'delete',label:'Delete',run:()=>ran.push('delete')},
  {id:'focus',label:'Focus',reviewSafe:true,run:()=>ran.push('focus')}
 ]});
 assert(commands.run('rotate'));assert(commands.run('focus'));assert.equal(commands.run('delete'),false);
 state={...state,gesture:true};assert.equal(commands.run('focus'),false);assert.deepEqual(ran,['rotate','focus']);
});
test('hidden commands cannot execute and descriptors cannot grant themselves authority',()=>{
 let ran=false;const commands=nwCreateEditorCommands({context:()=>({ids:[],session:'a',revision:0}),definitions:[{id:'copy',label:'Copy',visible:c=>c.ids.length>0,run:()=>{ran=true;}}]});
 const descriptor=commands.describe('copy');assert(Object.isFrozen(descriptor));assert.equal(descriptor.visible,false);assert.equal(commands.run('copy'),false);assert.equal(ran,false);
 assert.throws(()=>nwCreateEditorCommands({context:()=>({}),definitions:[{id:'a',run(){}},{id:'a',run(){}}]}),/Invalid/);
});
test('contextual facts show accepted kind-specific information without modifying records',()=>{
 const info={id:'j',kind:'junction',origin:'authored',geometry:{position:{x:1,y:2}},payload:{},relations:[],locks:['pose']};
 const world={entities:[{id:'r1',kind:'road',payload:{startId:'j',endId:'other'}},{id:'r2',kind:'road',payload:{startId:'other',endId:'j'}}]};
 const before=structuredClone({info,world});const rows=new Map(nwInspectorFacts(info,[],world));assert.equal(rows.get('Position'),'1, 2 m');assert.equal(rows.get('Incident roads'),'2');assert.equal(rows.get('Direct locks'),'pose');
 assert.deepEqual({info,world},before);
 const group=new Map(nwInspectorFacts(null,[{kind:'parcel'},{kind:'parcel'},{kind:'building'}],world));assert.equal(group.get('Kinds'),'2 parcel · 1 building');
 assert.match(new Map(nwInspectorFacts(null,[],world)).get('Selection'),/Click an object/);
});


test('pending review context picking preserves targets and command token when proposed geometry omits them',()=>{
 for(const ids of [Object.freeze(['parcel']),Object.freeze(['parcel','other'])]){
  let state={session:'city',revision:7,ids,review:true,gesture:false},focused=0;
  const commands=nwCreateEditorCommands({context:()=>state,definitions:[{id:'focus',label:'Focus',reviewSafe:true,visible:c=>c.ids.length>0,run:()=>focused++},{id:'copy',label:'Copy',run:()=>assert.fail('pending copy must stay blocked')}]});
  const token=commands.token();
  for(const hits of [[],[{id:'underlying-building',kind:'building'}]]){
   state={...state,ids:nwContextSelection(state.ids,hits,state.review)};
   assert.equal(state.ids,ids);assert.equal(commands.token(),token);assert(commands.describe('focus').enabled);assert.equal(commands.describe('copy').enabled,false);assert(commands.run('focus',token));
  }
  assert.equal(focused,2);
  state={...state,review:false,ids:nwContextSelection(ids,[{id:'new-parcel',kind:'parcel'}])};
  assert.deepEqual(state.ids,['new-parcel']);assert.equal(commands.run('focus',token),false);assert.deepEqual(nwContextSelection(state.ids,[]),[]);
 }
});

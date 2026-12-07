import {nwContextSelection} from '../src/native/preview-inspection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {nwCreateEditorCommands,nwCreateCommandMenu} from '../src/native/preview-editor-commands.js';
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


test('scrolling command menu reveals End, Home and wrapped arrow targets without document scrolling',()=>{
 const byId=new Map(),doc={activeElement:null,getElementById:id=>byId.get(id),createElement:tag=>element(tag)};
 function element(tag){
  return {tag,style:{},dataset:{},children:[],hidden:false,disabled:false,scrollTop:0,clientTop:1,clientHeight:158,events:new Map(),
   setAttribute(){},append(...items){this.children.push(...items);},prepend(...items){this.children.unshift(...items);},
   addEventListener(type,fn){this.events.set(type,fn);},contains(item){return this.children.includes(item);},
   focus(options){assert.deepEqual(options,{preventScroll:true});doc.activeElement=this;},
   getBoundingClientRect(){
    const top=Number.parseFloat(menu.style.top)||0,left=Number.parseFloat(menu.style.left)||0;
    if(this===menu)return {top,left,width:200,height:160};
    const items=menu.children.filter(e=>e.tag==='button'&&!e.hidden),index=items.indexOf(this);
    assert(index>=0);return {top:top+menu.clientTop+index*30-menu.scrollTop,bottom:top+menu.clientTop+(index+1)*30-menu.scrollTop};
   }
  };
 }
 const menu=element('div'),canvas=element('canvas');byId.set('nw-context-menu',menu);byId.set('nw-map',canvas);
 const controller=nwCreateCommandMenu(doc,{innerHeight:720,innerWidth:1280});
 const commands=nwCreateEditorCommands({context:()=>({session:'s',revision:1,ids:['parcel']}),definitions:Array.from({length:24},(_,i)=>({id:'command'+i,label:'Command '+i,visible:()=>i!==5,reason:()=>i===9?'Unavailable':'',run(){}}))});
 controller.connect(commands);controller.open(1200,650);
 const key=key=>{let prevented=false;menu.events.get('keydown')({key,preventDefault(){prevented=true;},stopPropagation(){}});assert(prevented);};
 const visible=()=>{const r=doc.activeElement.getBoundingClientRect(),m=menu.getBoundingClientRect();assert(r.top>=m.top+menu.clientTop&&r.bottom<=m.top+menu.clientTop+menu.clientHeight);};
 assert.equal(doc.activeElement.dataset.command,'command0');visible();
 key('End');assert.equal(doc.activeElement.dataset.command,'command23');assert(menu.scrollTop>0);visible();
 key('Home');assert.equal(doc.activeElement.dataset.command,'command0');assert.equal(menu.scrollTop,0);visible();
 key('ArrowUp');assert.equal(doc.activeElement.dataset.command,'command23');visible();
 key('ArrowDown');assert.equal(doc.activeElement.dataset.command,'command0');visible();
 key('Escape');assert(menu.hidden);assert.equal(doc.activeElement,canvas);
});

test('Focus selection follows reviewed geometry and retains accepted fallback for retired roots',async()=>{
 const {nwAdminFocus}=await import('../src/native/preview-administration.js');
 const area=(id,x)=>({id,kind:'parcel',polygons:[{outer:[{x,y:0},{x:x+8,y:0},{x:x+8,y:8},{x,y:8}],holes:[]}]});
 const accepted={areas:[area('moved',0),area('retired',20)],roads:[],paths:[],junctions:[]},review={...accepted,areas:[area('moved',5000)]},before=JSON.stringify({accepted,review});
 assert.deepEqual(nwAdminFocus(accepted,['moved'],800,600,review),nwAdminFocus(review,['moved'],800,600));
 assert.deepEqual(nwAdminFocus(accepted,['retired'],800,600,review),nwAdminFocus(accepted,['retired'],800,600));
 assert.deepEqual(nwAdminFocus(accepted,['moved','retired'],800,600,review),nwAdminFocus({...review,areas:[review.areas[0],accepted.areas[1]]},['moved','retired'],800,600));
 assert.equal(nwAdminFocus(accepted,['missing'],800,600,review),null);assert.equal(JSON.stringify({accepted,review}),before);
});

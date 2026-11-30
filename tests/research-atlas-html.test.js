import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {atlasViewBox,buildAtlasHtml,ATLAS_LAYERS} from '../scripts/development/research/visualization/atlas-html.mjs';
import {replayRoadkillComparison} from '../scripts/development/research/visualization/roadkill-replay.mjs';
test('RC07 shared viewport math preserves matching pan and zoom',()=>{
 assert.equal(atlasViewBox(1000,800,1,0,100),'0 0 1000 800');
 assert.equal(atlasViewBox(1000,800,2,50,50),'250 200 500 400');
 assert.equal(atlasViewBox(1000,800,4,100,0),'750 0 250 200');
 assert.throws(()=>atlasViewBox(1000,800,0,50,50),/Invalid/);
});
test('RC07 real frozen geometry embedded offline and interactive controls execute',()=>{
 const r=replayRoadkillComparison('p7:strict:p6-radial-01'),svgs=new Map();
 const c={...r,panels:r.panels.map(p=>{const file=p.key+'.svg';svgs.set(file,p.svg);return {...p,images:[{file}]};})};
 const html=buildAtlasHtml({width:1000,height:800,rendererSource:'a'.repeat(40),researchRun:46209538230,cases:[c]},i=>svgs.get(i.file));
 assert.equal((html.match(/<svg xmlns=/g)||[]).length,3);assert.match(html,/Original land context only/);assert.doesNotMatch(html,/<script[^>]+src=/);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
 const node=(value='')=>({value,events:{},style:{},addEventListener(k,fn){this.events[k]=fn;}});
 const svg=[0,1,2].map(()=>({setAttribute(k,v){this[k]=v;}})),layer={style:{}};
 const controls=ATLAS_LAYERS.map(([id])=>({...node(),dataset:{toggle:id},checked:true}));
 const elements={'case-select':node('0'),zoom:node('1'),'pan-x':node('50'),'pan-y':node('50'),'zoom-value':node(),reset:node(),'case-0':{content:{cloneNode(){return 'panel';}}},mount:{replaceChildren(v){this.child=v;},querySelectorAll(q){return q==='svg'?svg:q.includes('buildings')?[layer]:[];}}};
 vm.runInNewContext(script,{document:{getElementById:id=>elements[id],querySelectorAll:()=>controls}});
 assert.equal(elements.mount.child,'panel');assert.ok(svg.every(s=>s.viewBox==='0 0 1000 800'));
 elements.zoom.value='2';elements.zoom.events.input();assert.ok(svg.every(s=>s.viewBox==='250 200 500 400'));
 const buildings=controls.find(c=>c.dataset.toggle==='buildings');buildings.checked=false;buildings.events.input();assert.equal(layer.style.display,'none');
 elements.reset.events.click();assert.ok(svg.every(s=>s.viewBox==='0 0 1000 800'));
});

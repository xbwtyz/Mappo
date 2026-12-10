// Read-only call submission audit. Fake drawing context: NOT pixel or timing evidence.
import {writeFile} from 'node:fs/promises';
import {rp10Fixture,rp10Pack,RP10_SLOTS} from './royal-palette-rp10-fixture.mjs';
import {nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwDrawNative,nwRenderPlan} from '../../src/native/engine/preview-renderer.js';
const f=rp10Fixture('connected'),project=JSON.parse(JSON.stringify(f.document.project)),palette=nwPackCityDefaults(nwPaletteInstall(null,[rp10Pack()],['a'],project),'a',RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;
const counts={stroke:0,fill:0,patterns:0,offscreenStroke:0,offscreenFill:0},width=1800,height=900;
function canvas(id){const c={width,height,id,ownerDocument:{createElement(){return canvas('aux');}},getContext(){return ctx;}};let points=[];const outside=()=>points.length&&((Math.max(...points.map(p=>p[0]))<0)||(Math.min(...points.map(p=>p[0]))>width)||(Math.max(...points.map(p=>p[1]))<0)||(Math.min(...points.map(p=>p[1]))>height));const ctx=new Proxy({canvas:c,miterLimit:10,beginPath(){points=[];},moveTo(x,y){points.push([x,y]);},lineTo(x,y){points.push([x,y]);},arc(x,y,r){points.push([x-r,y-r],[x+r,y+r]);},stroke(){counts.stroke++;if(outside())counts.offscreenStroke++;},fill(){counts.fill++;if(outside())counts.offscreenFill++;},createPattern(){counts.patterns++;return {setTransform(){}};},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0};}},{get(t,k){return k in t?t[k]:()=>{};},set(t,k,v){t[k]=v;return true;}});return c;}
const original=globalThis.ImageData;
try{
 if(!original)globalThis.ImageData=class{constructor(data,width,height){this.data=data;this.width=width;this.height=height;}};
 const ctx=canvas('nw-map').getContext('2d');nwDrawNative(ctx,nwRenderPlan(project),f.document.workspace.view.camera,width,height,null,null,null,null,palette,project.world.entities);
 const result={kind:'RP10 draw submission audit',qualification:false,inputSha256:f.inputSha256,counts,offscreenShare:(counts.offscreenStroke+counts.offscreenFill)/(counts.stroke+counts.fill),limitations:'Unclipped path-bounds submission counts in a non-raster fake context, including auxiliary buffers. Not proof of GPU time, rendered pixel equivalence, compositor performance or a safe culling implementation.'};
 await writeFile(process.argv[2]??'artifacts/native-preview/rp10-draw-submissions-current.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{if(!original)delete globalThis.ImageData;}

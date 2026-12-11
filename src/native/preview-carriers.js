import {nwAppearanceRGB} from './preview-appearance-paint.js';
import {nwGroundSeed} from './preview-ground.js';
// Bounded, read-only appearance. Physical carrier geometry is borrowed only.
export const NW_CARRIER_TILE_PIXELS=128,NW_CARRIER_REPEAT_METRES=8,NW_CARRIER_CACHE_ENTRIES=4;
const NW_CARRIER_CACHES=new WeakMap(),COLORS={stone:[187,174,151],earth:[172,151,113],wood:[168,128,79],iron:[113,133,138]};
const mod=(v,n)=>(v%n+n)%n;
function noise(seed,x,y){let n=seed^Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
export function nwCarrierPixel(seed,kind,x,y,options={}){
 if(!COLORS[kind]||!Number.isSafeInteger(seed)||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid carrier sample');x=mod(Math.floor(x),128);y=mod(Math.floor(y),128);const variation=options.variation??1;let shade=(noise(seed,x,y)-.5)*5*variation,base=nwAppearanceRGB(options.color)??COLORS[kind];
 if(kind==='stone'){const row=Math.floor(y/8),u=mod(x+(row%2)*8,128),cx=Math.floor(u/16),lx=u%16,ly=y%8;shade+=(noise(seed^93,cx,row)-.5)*14*variation;if(lx<1||lx>14||ly<1||ly>6||((lx<2||lx>13)&&(ly<2||ly>5)))shade-=28;else if(ly===1)shade+=10;}
 else if(kind==='earth'){shade+=(noise(seed^31,Math.floor(x/4),Math.floor(y/4))-.5)*10*variation;if(noise(seed^71,x,y)>.985)shade-=18*variation;}
 else if(kind==='wood')shade+=(noise(seed^51,x,Math.floor(y/3))-.5)*12*variation;
 else{shade+=(noise(seed^17,Math.floor(x/16),Math.floor(y/16))-.5)*9*variation;if(x%32===0||y%32===0)shade-=12;}
 return [...base.map(v=>Math.max(0,Math.min(255,Math.round(v+shade)))),255];
}
export function nwCarrierCacheInfo(ctx){const entries=NW_CARRIER_CACHES.get(ctx)?.size??0;return {entries,tileBytes:entries*128*128*4,entryLimit:4};}
function pattern(ctx,worldId,kind,view,options={}){
 const doc=ctx.canvas?.ownerDocument;if(!doc?.createElement)return COLORS[kind]?`rgb(${COLORS[kind]})`:null;let cache=NW_CARRIER_CACHES.get(ctx);if(!cache){cache=new Map();NW_CARRIER_CACHES.set(ctx,cache);}const seed=nwGroundSeed(worldId),key=seed+':'+kind+':'+JSON.stringify(options);let row=cache.get(key);
 if(!row){const tile=doc.createElement('canvas');tile.width=tile.height=128;const target=tile.getContext('2d'),pixels=target.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++)pixels.data.set(nwCarrierPixel(seed,kind,x,y,options),(y*128+x)*4);target.putImageData(pixels,0,0);const paint=ctx.createPattern(tile,'repeat');if(!paint)return `rgb(${COLORS[kind]})`;row={tile,paint};}else cache.delete(key);cache.set(key,row);while(cache.size>4)cache.delete(cache.keys().next().value);
 const {camera,width,height}=view,s=8*camera.zoom/128;row.paint.setTransform({a:s,b:0,c:0,d:-s,e:width/2-camera.x*camera.zoom,f:height/2+camera.y*camera.zoom});return row.paint;
}
const xy=(p,v)=>({x:v.width/2+(p.x-v.camera.x)*v.camera.zoom,y:v.height/2-(p.y-v.camera.y)*v.camera.zoom});
function trace(ctx,record,view){ctx.beginPath();record.points.forEach((p,i)=>{const q=xy(p,view);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});}
function corridor(ctx,records,view){ctx.beginPath();for(const record of records){const r=record.width*view.camera.zoom/2,ps=record.points.map(p=>xy(p,view));for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],len=Math.hypot(b.x-a.x,b.y-a.y);if(!len)continue;const nx=-(b.y-a.y)/len*r,ny=(b.x-a.x)/len*r;ctx.moveTo(a.x+nx,a.y+ny);ctx.lineTo(a.x-nx,a.y-ny);ctx.lineTo(b.x-nx,b.y-ny);ctx.lineTo(b.x+nx,b.y+ny);ctx.closePath();}for(const p of ps){ctx.moveTo(p.x+r,p.y);ctx.arc(p.x,p.y,r,0,2*Math.PI);ctx.closePath();}}}
function bridgeMarks(ctx,record,kind,view){
 const zoom=view.camera.zoom;if(zoom<1||record.width*zoom<8)return;const step=Math.max(kind==='wood'?.75:1.5,8/zoom),half=record.width/2;let distance=record.textureDistance??0,marks=0;ctx.strokeStyle=kind==='wood'?'rgba(69,45,27,.48)':'rgba(39,57,63,.65)';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=Math.max(.5,.06*zoom);
 for(let i=1;i<record.points.length;i++){const a=record.points[i-1],b=record.points[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!len)continue;const qa=xy(a,view),qb=xy(b,view);if(Math.hypot(qb.x-qa.x,qb.y-qa.y)>10000||record.width*zoom>view.width+view.height){distance+=len;continue;}
  for(let station=Math.ceil(distance/step)*step;station<=distance+len&&marks<1024;station+=step){marks++;const t=(station-distance)/len,p={x:a.x+t*dx,y:a.y+t*dy},q=xy(p,view),pad=half*zoom;if(q.x+pad<0||q.y+pad<0||q.x-pad>view.width||q.y-pad>view.height)continue;const nx=-dy/len*half*.8,ny=dx/len*half*.8,c=xy({x:p.x+nx,y:p.y+ny},view),d=xy({x:p.x-nx,y:p.y-ny},view);ctx.beginPath();if(kind==='wood'){ctx.moveTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.stroke();}else{ctx.arc(c.x,c.y,Math.max(.6,.07*zoom),0,2*Math.PI);ctx.moveTo(d.x+Math.max(.6,.07*zoom),d.y);ctx.arc(d.x,d.y,Math.max(.6,.07*zoom),0,2*Math.PI);ctx.fill();}}
  distance+=len;
 }
}
export function nwDrawCarrier(ctx,record,kind,view,worldId,incident=[],options={}){
 if(kind==='junction'){
  if(!incident.length)return false;ctx.save();try{corridor(ctx,incident,view);ctx.clip();const p=xy(record.position,view),radius=Math.max(...incident.map(r=>r.width/2))*view.camera.zoom;ctx.fillStyle=pattern(ctx,worldId,options.material==='packed-earth'?'earth':'stone',view,options);ctx.beginPath();ctx.arc(p.x,p.y,radius,0,2*Math.PI);ctx.fill();}finally{ctx.restore();}return true;
 }
 if(!record.points?.length||!Number.isFinite(record.width)||record.width<=0)return false;const screen=record.points.map(p=>xy(p,view)),pad=record.width*view.camera.zoom/2;if(Math.max(...screen.map(p=>p.x))+pad<0||Math.min(...screen.map(p=>p.x))-pad>view.width||Math.max(...screen.map(p=>p.y))+pad<0||Math.min(...screen.map(p=>p.y))-pad>view.height)return true;const material=kind==='road'||kind==='path'?(options.material?options.material==='worn-stone'?'stone':'earth':kind==='road'?'stone':'earth'):record.appearance??'wood',paint=pattern(ctx,worldId,material,view,options),rim=options.rimColor??(material==='stone'?'#817965':material==='earth'?'#8b795c':material==='wood'?'#684b32':'#3e535c'),inset=Math.min(record.width*.2,options.rimInsetMetres??(kind==='bridge'?.3:.18));
 ctx.save();try{corridor(ctx,[record],view);ctx.clip();ctx.lineJoin=ctx.lineCap='round';trace(ctx,record,view);ctx.lineWidth=record.width*view.camera.zoom;ctx.strokeStyle=rim;ctx.stroke();trace(ctx,record,view);ctx.lineWidth=Math.max(.01,record.width-2*inset)*view.camera.zoom;ctx.strokeStyle=paint;ctx.stroke();if(kind==='bridge'&&material!=='stone')bridgeMarks(ctx,record,material,view);}finally{ctx.restore();}return true;
}

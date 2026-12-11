import {nwAppearanceRGB} from './preview-appearance-paint.js';
import {nwGroundSeed,nwGroundPixel} from './preview-ground.js';
// Disposable static presentation only. Accepted wet geometry remains Engine F's.
export const NW_WATER_TILE_PIXELS=128,NW_WATER_REPEAT_METRES=64,NW_WATER_CACHE_ENTRIES=8;
const NW_WATER_CONTEXTS=new WeakMap(),NW_WATER_COLORS=Object.freeze({lake:[62,132,153],river:[69,143,151],ocean:[48,112,145]});
export function nwWaterPixel(seed,kind,x,y){
 const base=NW_WATER_COLORS[kind];if(!base)throw Error('Unsupported derived water kind');
 const variation=nwGroundPixel(seed,'ground',x,y)[0]-224,u=((x%128)+128)%128,v=((y%128)+128)%128;
 const ripple=Math.sin(2*Math.PI*(u*3+v*8)/128)*Math.sin(2*Math.PI*v*2/128)*1.8;
 return base.map(n=>Math.round(n+variation*.6+ripple)).concat(255);
}
export function nwWaterCacheInfo(ctx){const c=NW_WATER_CONTEXTS.get(ctx);return Object.freeze({entries:c?.tiles.size??0,tileBytes:(c?.tiles.size??0)*128*128*4,entryLimit:8,viewportBytes:c?.edge?c.edge.width*c.edge.height*4:0});}
export function nwDrawWaterScene(ctx,bodies,view,worldId){
 if(!bodies.length)return false;const doc=ctx.canvas?.ownerDocument;if(!doc?.createElement)return false;
 let cache=NW_WATER_CONTEXTS.get(ctx);if(!cache){cache={tiles:new Map(),edge:doc.createElement('canvas')};NW_WATER_CONTEXTS.set(ctx,cache);}
 const {camera,width,height}=view,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom}),seed=nwGroundSeed(worldId),origin=xy({x:0,y:0});
 const visible=bodies; // Culling remains conservative; no shoreline is discarded.
 function trace(target,rows){target.beginPath();for(const body of rows)for(const polygon of body.polygons)for(const ring of [polygon.outer,...polygon.holes]){const p=xy(ring[0]);target.moveTo(p.x,p.y);for(const v of ring.slice(1)){const q=xy(v);target.lineTo(q.x,q.y);}target.closePath();}}
 for(const kind of ['lake','river','ocean']){
  const kindRows=visible.filter(b=>(b.waterKind??'lake')===kind);if(!kindRows.length)continue;
 const groups=new Map();for(const body of kindRows){const options=view.waterOptions?.(kind,body.id)??{},k=JSON.stringify(options);if(!groups.has(k))groups.set(k,{rows:[],options});groups.get(k).rows.push(body);}
 for(const {rows,options} of groups.values()){
  const key=seed+':'+kind+':'+JSON.stringify(options);let entry=cache.tiles.get(key);
  if(entry){cache.tiles.delete(key);cache.tiles.set(key,entry);}else{
   const tile=doc.createElement('canvas');tile.width=tile.height=128;const target=tile.getContext('2d'),image=target.createImageData(128,128);
   for(let y=0;y<128;y++)for(let x=0;x<128;x++){const p=nwWaterPixel(seed,kind,x,y),base=NW_WATER_COLORS[kind],color=nwAppearanceRGB(options.color)??base;image.data.set(p.map((v,i)=>i===3?255:Math.max(0,Math.min(255,Math.round(color[i]+(v-base[i])*(options.variation??1))))),(y*128+x)*4);}
   target.putImageData(image,0,0);const pattern=ctx.createPattern(tile,'repeat');if(!pattern)return false;entry={tile,pattern};cache.tiles.set(key,entry);while(cache.tiles.size>8)cache.tiles.delete(cache.tiles.keys().next().value);
  }
  entry.pattern.setTransform({a:camera.zoom/2,b:0,c:0,d:-camera.zoom/2,e:origin.x,f:origin.y});
  ctx.save();trace(ctx,rows);ctx.clip('nonzero');ctx.fillStyle=entry.pattern;ctx.fillRect(0,0,width,height);ctx.restore();
 }}
 const edge=cache.edge;if(edge.width!==ctx.canvas.width||edge.height!==ctx.canvas.height){edge.width=ctx.canvas.width;edge.height=ctx.canvas.height;}const target=edge.getContext('2d');
 // Each body's shoreline excludes every other wet polygon. This retains islands
 // and concave boundaries while suppressing seams inside overlapping water.
 for(const body of visible)for(const side of ['land','water']){
  const options=view.waterOptions?.(body.waterKind??'lake',body.id)??{},bank=options.bankStrength??1,bankColor=nwAppearanceRGB(options.bankColor)??[177,157,111];
  target.resetTransform();target.clearRect(0,0,edge.width,edge.height);target.setTransform(ctx.getTransform());
  target.save();target.lineJoin='round';target.lineCap='round';
  for(let layer=10;layer>=1;layer--){trace(target,[body]);target.lineWidth=(side==='land'?3:6)*layer/10*camera.zoom;target.strokeStyle=side==='land'?'rgba('+bankColor.join(',')+','+(.065*bank)+')':'rgba(154,211,191,'+(.075*bank)+')';target.stroke();}
  target.globalCompositeOperation='destination-out';trace(target,bodies.filter(other=>other!==body));target.fill('nonzero');
  target.globalCompositeOperation=side==='land'?'destination-out':'destination-in';trace(target,bodies);target.fill('nonzero');target.restore();
  ctx.save();ctx.resetTransform();ctx.drawImage(edge,0,0);ctx.restore();
 }
 return true;
}

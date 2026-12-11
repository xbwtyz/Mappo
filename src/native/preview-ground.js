import {nwAppearanceRGB} from './preview-appearance-paint.js';
// Derived Royal Canvas ground. Nothing here is accepted, serialized, picked,
// allocated as a physical entity, or allowed to alter an imported material.
export const NW_GROUND_TILE_PIXELS=128,NW_GROUND_REPEAT_METRES=64,NW_GROUND_CACHE_ENTRIES=8;
const NW_GROUND_CONTEXTS=new WeakMap();
const NW_GROUND_COLORS=Object.freeze({ground:[224,218,190],settlement:[201,210,174],region:[187,202,159],parcel:[215,207,173]});
export function nwGroundSeed(worldId=''){
 let seed=2166136261;for(const char of worldId??'')seed=Math.imul(seed^char.charCodeAt(0),16777619);return seed>>>0;
}
function nwGroundHash(seed,x,y){let n=seed^Math.imul(x,374761393)^Math.imul(y,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function nwGroundNoise(seed,x,y,period){
 x=((x%period)+period)%period;y=((y%period)+period)%period;const ix=Math.floor(x),iy=Math.floor(y),tx=x-ix,ty=y-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),a=nwGroundHash(seed,ix,iy),b=nwGroundHash(seed,(ix+1)%period,iy),c=nwGroundHash(seed,ix,(iy+1)%period),d=nwGroundHash(seed,(ix+1)%period,(iy+1)%period);
 return (a+(b-a)*sx)*(1-sy)+(c+(d-c)*sx)*sy;
}
export function nwGroundPixel(seed,kind,x,y){
 const color=NW_GROUND_COLORS[kind];if(!color||!Number.isSafeInteger(seed)||!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid derived ground sample');
 const size=NW_GROUND_TILE_PIXELS,u=((x%size)+size)%size,v=((y%size)+size)%size;
 const broad=nwGroundNoise(seed,u*4/size,v*4/size,4),fine=nwGroundNoise(seed^0x6d2b79f5,u*16/size,v*16/size,16),grain=nwGroundHash(seed,Math.floor(u),Math.floor(v));
 const variation=(broad-.5)*18+(fine-.5)*5+(grain-.5)*2;
 return [Math.round(color[0]+variation),Math.round(color[1]+variation),Math.round(color[2]+variation),255];
}
export function nwGroundCacheInfo(ctx){const cache=NW_GROUND_CONTEXTS.get(ctx);return Object.freeze({entries:cache?.size??0,rgbaBytes:(cache?.size??0)*NW_GROUND_TILE_PIXELS**2*4,entryLimit:NW_GROUND_CACHE_ENTRIES});}
function nwGroundPattern(ctx,seed,kind,options={}){
 const doc=ctx.canvas?.ownerDocument;if(!doc?.createElement)return null;
 let cache=NW_GROUND_CONTEXTS.get(ctx);if(!cache){cache=new Map();NW_GROUND_CONTEXTS.set(ctx,cache);}const key=seed+':'+kind+':'+JSON.stringify(options);
 if(cache.has(key)){const entry=cache.get(key);cache.delete(key);cache.set(key,entry);return entry.pattern;}
 const tile=doc.createElement('canvas');tile.width=tile.height=NW_GROUND_TILE_PIXELS;const target=tile.getContext('2d'),pixels=target.createImageData(tile.width,tile.height);
 for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){const p=nwGroundPixel(seed,kind,x,y),base=NW_GROUND_COLORS[kind],color=nwAppearanceRGB(options.color)??base,variation=options.variation??1;pixels.data.set(p.map((v,i)=>i===3?255:Math.max(0,Math.min(255,Math.round(color[i]+(v-base[i])*variation)))),(y*tile.width+x)*4);}
 target.putImageData(pixels,0,0);const pattern=ctx.createPattern(tile,'repeat');if(!pattern)return null;cache.set(key,{tile,pattern});while(cache.size>NW_GROUND_CACHE_ENTRIES)cache.delete(cache.keys().next().value);return pattern;
}
export function nwDrawGroundSurface(ctx,surface,{camera,width,height},worldId,options={}){
 const kind=surface.kind;if(!NW_GROUND_COLORS[kind])return false;const pattern=nwGroundPattern(ctx,nwGroundSeed(worldId),kind,options);if(!pattern)return false;
 const scale=NW_GROUND_REPEAT_METRES*camera.zoom/NW_GROUND_TILE_PIXELS,xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom});
 const origin=xy({x:0,y:0});pattern.setTransform({a:scale,b:0,c:0,d:-scale,e:origin.x,f:origin.y});ctx.fillStyle=pattern;ctx.fillRect(0,0,width,height);
 // Inward-only transitions: the caller's exact even-odd mask remains active.
 // Blend to the parent terrain tone; do not expand or rewrite physical rings.
 if(surface.polygons&&kind!=='ground'){
  const parent=NW_GROUND_COLORS[kind==='region'?'settlement':kind==='parcel'?'region':'ground'],rgb=parent.join(','),distance=kind==='parcel'?.6:2;
  for(const polygon of surface.polygons)for(const ring of [polygon.outer,...polygon.holes])for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!len)continue;const nx=-dy/len*distance,ny=dx/len*distance,p=xy(a),q=xy(b),r=xy({x:b.x+nx,y:b.y+ny}),s=xy({x:a.x+nx,y:a.y+ny}),m=xy({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),n=xy({x:(a.x+b.x)/2+nx,y:(a.y+b.y)/2+ny}),fade=ctx.createLinearGradient(m.x,m.y,n.x,n.y);
   fade.addColorStop(0,'rgba('+rgb+',0.72)');fade.addColorStop(1,'rgba('+rgb+',0)');ctx.fillStyle=fade;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.lineTo(r.x,r.y);ctx.lineTo(s.x,s.y);ctx.closePath();ctx.fill();
  }
 }
 return true;
}

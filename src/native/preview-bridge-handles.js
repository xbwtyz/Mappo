import {nwWorldToScreen} from './preview-renderer.js';
// Presentation only. A sampled handle never admits a bridge or changes its carrier.
export function nwBridgeHandleLayout(decks,camera,width,height){
 if(!decks?.length||!camera||!Number.isFinite(camera.zoom)||camera.zoom<=0)return null;
 const first=decks[0],last=decks.at(-1);if(!first.points?.length||!last.points?.length)return null;
 const screen=p=>nwWorldToScreen(p,camera,width,height),handles=[{kind:'start',intervalIndex:0,...screen(first.points[0])},{kind:'end',intervalIndex:decks.length-1,...screen(last.points.at(-1))}];
 for(let k=1;k<decks.length;k++){
  const left=decks[k-1].points,right=decks[k].points;
  for(const [points,index,kind,anchor,neighbor]of [[left,k-1,'end',left.at(-1),left.at(-2)],[right,k,'start',right[0],right[1]]]){
   if(!neighbor)continue;const center=screen(anchor),dx=neighbor.x-anchor.x,dy=neighbor.y-anchor.y,len=Math.hypot(dx,dy);if(!len)continue;
   handles.push({kind,intervalIndex:index,internal:true,x:center.x+dx/len*22,y:center.y-dy/len*22,center});
  }
 }
 let longest=null;
 for(const deck of decks)for(let k=1;k<deck.points.length;k++){const a=deck.points[k-1],b=deck.points[k],length=Math.hypot(b.x-a.x,b.y-a.y);if(length&&(!longest||length>longest.length))longest={a,b,length,width:deck.width};}
 if(longest){const {a,b,length}=longest,normal={x:-(b.y-a.y)/length,y:(b.x-a.x)/length},center=screen({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),offset=Math.max(20,longest.width*camera.zoom/2);for(const side of [-1,1])handles.push({kind:'width',side,normal,x:center.x+normal.x*offset*side,y:center.y-normal.y*offset*side,center});}
 return Object.freeze({handles:Object.freeze(handles.map(h=>Object.freeze(h)))});
}
export function nwPickBridgeHandle(layout,p,radius=9){
 const hits=(layout?.handles??[]).map(h=>({h,d:Math.hypot(h.x-p.x,h.y-p.y)})).filter(x=>x.d<=radius).sort((a,b)=>a.d-b.d);
 return hits.length&&(!hits[1]||hits[1].d-hits[0].d>1)?hits[0].h:null;
}
export function nwBridgeWidthSample(width,handle,start,current,zoom){
 if(handle?.kind!=='width'||!Number.isFinite(zoom)||zoom<=0)return null;
 return width+2*handle.side*((current.x-start.x)*handle.normal.x-(current.y-start.y)*handle.normal.y)/zoom;
}

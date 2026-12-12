import {nwEvaluateScatter,nwScatterStampBounds} from './engine/world-scatter.js';
import {nwCreateStructureMeter,nwResolveImagery,nwImagePlacement} from './engine/world-structure.js';
import {nwGeometryWorldPolygons} from './engine/world-geometry.js';
import {nwDrawImageFacade} from './engine/preview-renderer.js';
const NW_SCATTER_SCENES=new WeakMap();
export function nwScatterPresentation(state,project,palette=null){
 if(!state||!project)return {instances:[],summary:{instances:0,candidates:0}};
 let cache=NW_SCATTER_SCENES.get(state);if(cache?.has(project))return cache.get(project);const value=nwEvaluateScatter(state,project,nwCreateStructureMeter(),palette);
 if(Object.isFrozen(state)&&Object.isFrozen(project)){if(!cache){cache=new WeakMap();NW_SCATTER_SCENES.set(state,cache);}for(const row of value.instances)Object.freeze(row);Object.freeze(value.instances);cache.set(project,value);}return value;
}
export function nwScatterDrawRotation(instance){return instance.appearance.kind==='builtin'&&instance.appearance.key==='pine'?0:-instance.rotationDegrees*Math.PI/180;}
export function nwDrawScatter(ctx,state,project,palette,view){
 const data=nwScatterPresentation(state,project,palette);nwDrawScatterInstances(ctx,data.instances,project,view);return data.summary;
}
// Keep placement evidence untouched. Draw and inspect with the actual extent
// even when a v1 stamp would have been culled. Resolve each warp once per pass.
function nwScatterDisplay(project,meter){
 let entities=null;
 const bounds=new Map();
 return i=>{
  if(i.appearance.kind!=='stamp')return {radius:i.radius};
  entities??=new Map(project.world.entities.map(e=>[e.id,e]));
  const def=entities.get(i.appearance.definitionId);
  if(!def.payload.imagePlacement?.warp)return {radius:i.radius,def,entities};
  if(!bounds.has(def))bounds.set(def,nwScatterStampBounds(def,entities,meter));
  const {radius,mesh}=bounds.get(def);
  return {radius:Math.ceil(radius*i.scale*1000)/1000,def,entities,mesh};
 };
}
export function nwScatterPick(instances,project,key,p){
 const display=nwScatterDisplay(project,nwCreateStructureMeter()),distance=i=>Math.hypot(i.x-p.x,i.y-p.y);
 return instances.filter(i=>i.sourceKey===key&&distance(i)<=display(i).radius).sort((a,b)=>distance(a)-distance(b))[0]??null;
}
export function nwDrawScatterInstances(ctx,instances,project,view){
 const {camera,width,height}=view,meter=nwCreateStructureMeter(),zoom=camera.zoom,display=nwScatterDisplay(project,meter);
 for(const i of instances){const {radius,def,entities,mesh}=display(i),x=width/2+(i.x-camera.x)*zoom,y=height/2-(i.y-camera.y)*zoom,r=radius*zoom;if(x+r<0||x-r>width||y+r<0||y-r>height)continue;
  if(i.appearance.kind==='stamp'){
   const local=def.geometry.polygons.map(p=>({outer:p.outer.map(v=>({x:v.x*i.scale,y:v.y*i.scale})),holes:p.holes.map(ring=>ring.map(v=>({x:v.x*i.scale,y:v.y*i.scale})))})),pose={x:i.x,y:i.y,z:0,rotation:i.rotationDegrees*Math.PI/180},visual={geometry:{kind:'localArea',polygons:local,transform:pose}},polygons=nwGeometryWorldPolygons(visual,meter),image=nwResolveImagery(def,entities,meter);
   if(image){const original=nwImagePlacement(def,meter,image),placement={...original,...Object.fromEntries(['x','y','ux','uy','vx','vy'].map(k=>[k,original[k]*i.scale]))};nwDrawImageFacade(ctx,{polygons,imagery:image,imagePlacement:placement,imageWarpMesh:mesh,imageAngle:pose.rotation,imagePose:pose},camera,width,height);}else{ctx.save();ctx.beginPath();for(const p of polygons)for(const ring of [p.outer,...p.holes]){ring.forEach((v,k)=>{const px=width/2+(v.x-camera.x)*zoom,py=height/2-(v.y-camera.y)*zoom;k?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.closePath();}ctx.fillStyle='#7f8263';ctx.fill('evenodd');ctx.restore();}continue;
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(nwScatterDrawRotation(i));ctx.scale(r,r);const circle=(x,y,r,color)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();};
  circle(.1,.1,.8,'rgba(43,51,35,.14)');const key=i.appearance.key;
  if(key==='oak'){circle(0,0,.92,'#426744');circle(-.2,-.22,.58,'#668747');circle(.24,-.12,.55,'#789651');circle(.03,.25,.53,'#527a47');circle(-.1,-.28,.29,'#87a75c');}
  else if(key==='pine'){ctx.beginPath();ctx.moveTo(0,-.92);ctx.lineTo(.72,.58);ctx.lineTo(.18,.45);ctx.lineTo(.48,.8);ctx.lineTo(-.48,.8);ctx.lineTo(-.18,.45);ctx.lineTo(-.72,.58);ctx.closePath();ctx.fillStyle='#356b5b';ctx.fill();ctx.beginPath();ctx.moveTo(0,-.75);ctx.lineTo(.1,.6);ctx.lineTo(-.55,.5);ctx.closePath();ctx.fillStyle='#568c68';ctx.fill();}
  else if(key==='shrub'){circle(0,0,.82,'#6b8051');circle(-.25,-.18,.52,'#8c9e58');circle(.25,.18,.48,'#7d9450');}
  else{ctx.beginPath();for(let n=0;n<6;n++){const a=n*Math.PI/3,rad=n%2?.72:.88;n?ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad):ctx.moveTo(Math.cos(a)*rad,Math.sin(a)*rad);}ctx.closePath();ctx.fillStyle='#8a8e88';ctx.fill();ctx.beginPath();ctx.moveTo(-.7,-.25);ctx.lineTo(-.45,-.75);ctx.lineTo(.55,-.3);ctx.lineTo(.1,.1);ctx.closePath();ctx.fillStyle='#afb3a4';ctx.fill();}ctx.restore();
 }

}

import {nwCanvasResolved,nwCanvasPoint} from './engine/world-canvas.js';
export function nwAppearanceRGB(color){return color?[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)):null;}
export function nwAppearanceOptions(c,family,id,cell=null){
 if(!c)return {};const settings={...(c.state.defaults.surfaces?.[family]??{})};for(const row of c.regions)if(cell?.regions.includes(row.regionId))Object.assign(settings,row.settings.surfaces?.[family]);Object.assign(settings,c.objects.get(id)?.surfaces?.[family]);
 if(family.startsWith('ground.')){if(c.palette?.city.some(b=>b.slot==='ground.fill')||c.palette?.regions.some(r=>cell?.regions.includes(r.regionId)&&r.bindings.some(b=>b.slot==='ground.fill')))return {};}
 return settings;
}
export function nwAppearanceLayers(ctx,c,family,id,view,paint){
 if(!c)return paint({});const regional=c.regions.some(r=>r.settings.surfaces?.[family]),masked=family.startsWith('ground.')&&c.palette?.regions.some(r=>r.bindings.some(b=>b.slot==='ground.fill'));
 if(!regional&&!masked)return paint(nwAppearanceOptions(c,family,id));const {width,height,camera}=view,z=camera.zoom,b={x0:camera.x-width/2/z,x1:camera.x+width/2/z,y0:camera.y-height/2/z,y1:camera.y+height/2/z};let done=false;
 for(const cell of c.cells){if(cell.x1<b.x0||cell.x0>b.x1||cell.y1<b.y0||cell.y0>b.y1)continue;ctx.save();try{ctx.beginPath();cell.points.forEach((p,i)=>{const x=width/2+(p.x-camera.x)*z,y=height/2-(p.y-camera.y)*z;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.clip();paint(nwAppearanceOptions(c,family,id,cell),cell);done=true;}finally{ctx.restore();}}
 return done;
}
export function nwAppearanceRoof(c,id){return nwCanvasResolved(c,null,id,nwCanvasPoint(c,id),'roof');}
export function nwAppearanceWaterLayers(ctx,c,view,paint){
 const regionalFamily=c?.regions.flatMap(r=>Object.keys(r.settings.surfaces??{})).find(k=>k.startsWith('water.'));
 if(!regionalFamily)return paint((kind,id)=>nwAppearanceOptions(c,'water.'+kind,id));
 return nwAppearanceLayers(ctx,c,regionalFamily,null,view,(_,cell)=>paint((kind,id)=>nwAppearanceOptions(c,'water.'+kind,id,cell)));
}

import {NW_LIMITS} from './engine/world-structure.js';
import {NwDiagnosticError} from './world-diagnostic.js';

export function nwTranslatePaintPolygons(polygons,dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||dx===0&&dy===0){
  throw new NwDiagnosticError('INVALID_INPUT','Enter a nonzero move in world metres');
 }
 const shift=ring=>ring.map(({x,y})=>({x:x+dx||0,y:y+dy||0}));
 return polygons.map(p=>({outer:shift(p.outer),holes:p.holes.map(shift)}));
}

export function nwAppendBrushSample(points,point,radius){
 const {x,y}=point;
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)+radius>NW_LIMITS.coordinate||Math.abs(y)+radius>NW_LIMITS.coordinate){
  throw new NwDiagnosticError('INVALID_INPUT','Brush footprint is outside the world bounds');
 }
 const next={x:x||0,y:y||0},last=points.at(-1),prior=points.at(-2);
 if(last?.x===next.x&&last.y===next.y)return;
 // Axis-aligned forward samples cover precisely the same swept segment.
 // Keep every other delivered point, and refuse the whole oversized stroke.
 if(prior&&(prior.x===last.x&&last.x===next.x&&((prior.y<=last.y&&last.y<=next.y)||(next.y<=last.y&&last.y<=prior.y))||
            prior.y===last.y&&last.y===next.y&&((prior.x<=last.x&&last.x<=next.x)||(next.x<=last.x&&last.x<=prior.x)))){
  points[points.length-1]=next;return;
 }
 if(points.length>=NW_LIMITS.path)throw new NwDiagnosticError('RESOURCE_EXHAUSTED','Stroke reached the point limit. Use shorter strokes.');
 points.push(next);
}

export function nwMountGroundPaint({doc,view,busy,identity,begin,beginBrush,review,onError}){
 const make=(tag,text,id)=>{
  const node=doc.createElement(tag);
  if(text)node.textContent=text;
  if(id)node.id='nw-paint-'+id;
  return node;
 };
 function button(label,id,parent,action){
  const node=make('button',label,id);node.type='button';
  node.addEventListener('click',()=>{try{action();}catch(error){onError(error);message.textContent=error.message;}});
  parent.append(node);
  return node;
 }
 function field(label,id,type){
  const row=make('label',label),node=make(type==='select'?'select':'input',null,id);
  if(type!=='select')node.type=type;
  row.append(node);desk.append(row);return node;
 }
 function options(select,rows,value=''){
  select.replaceChildren(...rows.map(([key,label])=>{
   const option=make('option',label);option.value=key;return option;
  }));
  if(rows.some(([key])=>key===value))select.value=value;
 }
 const desk=make('dialog',null,'desk'),message=make('p',null,'status');
 const heading=make('h2','Ground Paint','title');desk.append(heading);
 desk.setAttribute('aria-labelledby',heading.id);
 desk.style.cssText='width:min(470px,90vw);max-height:85vh;border:1px solid #7e9078;border-radius:8px;background:#faf9f3;color:#303b32';
 doc.body.append(desk);
 const launcher=make('span');doc.getElementById('nw-palette-open').after(launcher);
 const launch=button('Ground Paint','open',launcher,open);
 const layer=field('Layer','layer','select'),name=field('New layer name','name','text');
 name.maxLength=256;name.value='Ground paint';
 const fill=field('Paint mark','fill','select'),material=field('Material','material','select'),color=field('New solid color','color','color');
 color.value='#81935d';
 const part=field('Polygon part for new hole','part','select');
 const diameter=field('Brush diameter (m)','size','number');
 diameter.step='any';diameter.min='.01';diameter.max=String(2*NW_LIMITS.coordinate);diameter.required=true;diameter.value='6';
 const dx=field('Move east (m)','dx','number'),dy=field('Move north (m)','dy','number');
 dx.step=dy.step='any';dx.value=dy.value='0';
 const order=make('p',null,'order');message.setAttribute('role','status');desk.append(order,message);
 const draw=button('Draw new fill','draw',desk,()=>drawShape('new'));
 const brush=button('Brush','brush',desk,()=>armBrush(false));
 const eraser=button('Eraser','eraser',desk,()=>armBrush(true));
 const redraw=button('Redraw selected fill','redraw',desk,()=>drawShape('redraw'));
 const hole=button('Add hole','hole',desk,()=>drawShape('hole'));
 const separate=button('Add separate part','part-add',desk,()=>drawShape('part'));
 const move=button('Review move','move',desk,()=>mutateFill('Move ground fill',operation=>({
  ...operation,shape:{kind:'polygon',polygons:nwTranslatePaintPolygons(operation.shape.polygons,dx.valueAsNumber,dy.valueAsNumber)}
 })));
 const restyle=button('Review restyle','restyle',desk,()=>{
  validate();
  const style=styleChoice();
  mutateFill('Restyle ground fill',operation=>({...operation,binding:style.binding}),style.libraries);
 });
 const remove=button('Review removal','remove',desk,()=>mutateFill('Remove ground fill',()=>null));
 const lower=button('Review lower layer','lower',desk,()=>reorder(-1)),higher=button('Review raise layer','higher',desk,()=>reorder(1));
 button('Cancel','cancel',desk,()=>desk.close());

 let base=null,selectedLayer='',selectedFill='';
 const libraries=()=>base.document.palette?.libraries??[];
 const layers=()=>base.document.palette?.paintLayers??[];
 const currentLayer=()=>layers().find(row=>row.key===layer.value);
 const currentFill=()=>currentLayer()?.operations.find(operation=>operation.key===fill.value);
 function validate(){
  if(!base||base!==view()||busy())throw new NwDiagnosticError('STALE_REVIEW','Finish the current edit before changing ground paint');
 }
 function open(){
  if(busy())throw new NwDiagnosticError('STALE_REVIEW','Finish or cancel the current edit first');
  base=view();if(!base)return;
  message.textContent='';
  options(layer,[['','New layer'],...layers().map(row=>[row.key,row.name])],selectedLayer);
  refreshLayer();desk.showModal();
 }
 function refreshLayer(){
  const operations=currentLayer()?.operations??[];
  options(fill,[['','No fill selected'],...operations.map((operation,i)=>{
   if(operation.mode==='erase')return [operation.key,'Eraser stroke '+(i+1)];
   const {libraryKey,recipeKey}=operation.binding;
   const pack=libraries().find(row=>row.key===libraryKey)?.pack;
   return [operation.key,(operation.shape.kind==='stroke'?'Brush stroke ':'Fill ')+(i+1)+' · '+(pack?.recipes.find(recipe=>recipe.key===recipeKey)?.name??'Ground')];
  })],selectedFill);
  name.parentElement.hidden=!!currentLayer();
  refreshFill();
 }
 function refreshFill(){
  const chosen=currentFill();
  const rows=libraries().flatMap(row=>row.pack.recipes.filter(recipe=>recipe.slot==='ground.fill').map(recipe=>[row.key+'/'+recipe.key,recipe.name]));
  options(material,[['','New solid color'],...rows],chosen?.binding?chosen.binding.libraryKey+'/'+chosen.binding.recipeKey:'');
  options(part,(chosen?.shape.polygons??[]).map((_,i)=>[String(i),'Part '+(i+1)]));
  const polygon=chosen?.shape.kind==='polygon';
  for(const control of [redraw,hole,separate,move,part,dx,dy])control.disabled=!polygon;
  restyle.disabled=!chosen?.binding;
  remove.disabled=!chosen;
  const index=layers().indexOf(currentLayer());
  order.textContent=layers().length?'Layer order (bottom to top) · '+layers().map(row=>row.name).join(' → '):'No paint layers';
  lower.disabled=index<=0;higher.disabled=index<0||index>=layers().length-1;
  color.parentElement.hidden=!!material.value;
  syncBrush();
 }
 function syncBrush(){
  const unnamed=!currentLayer()&&!name.value.trim();
  draw.disabled=unnamed;
  brush.disabled=unnamed||!diameter.checkValidity();
  eraser.disabled=!currentLayer()||!diameter.checkValidity();
 }
 function armBrush(erase){
  validate();
  if(!diameter.checkValidity())throw new NwDiagnosticError('INVALID_INPUT','Enter a positive brush diameter in metres');
  const before=base,rows=layers(),current=currentLayer();
  if(erase&&!current)throw new NwDiagnosticError('INVALID_INPUT','Choose a layer to erase');
  const target=current??{key:'layer-'+identity(),name:name.value.trim()};
  if(!target.name)throw new NwDiagnosticError('INVALID_INPUT','Enter a layer name');
  const operationKey='stroke-'+identity();
  const choice=erase?{libraries:libraries(),binding:null}:styleChoice();
  const radius=diameter.valueAsNumber/2;
  selectedLayer=target.key;selectedFill=operationKey;
  beginBrush({before,radius,erase,finish(points){
   const operation={key:operationKey,mode:erase?'erase':'paint',shape:{kind:'stroke',points,radius},binding:choice.binding};
   return textFor(before,choice.libraries,replace(rows,target,operation));
  }});
  desk.close();
 }
 function styleChoice(){
  const current=libraries();
  if(material.value){
   const [libraryKey,recipeKey]=material.value.split('/');
   return {libraries:current,binding:{slot:'ground.fill',libraryKey,recipeKey}};
  }
  const lineage=identity(),key='paint-'+lineage,recipeKey='fill',label='Paint '+color.value.toUpperCase();
  const recipe={key:recipeKey,name:label,slot:'ground.fill',material:{kind:'solid',color:color.value+'ff'},opacity:1,edge:null};
  const pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1'],lineage,revision:1,name:label,
   metadata:{author:'',description:'',license:''},recipes:[recipe],resources:[]};
  return {libraries:[...current,{key,pack}],binding:{slot:'ground.fill',libraryKey:key,recipeKey}};
 }
 function textFor(accepted,nextLibraries,paintLayers){
  const {city=[],regions=[],objects=[]}=accepted.document.palette??{};
  const requiredDomains=['mappo.palette/1'];
  if(nextLibraries.some(row=>row.pack.resources.length))requiredDomains.push('mappo.imagery/1','mappo.shared-imagery/1');
  if(paintLayers.length)requiredDomains.push('mappo.palette-paint/1');
  return JSON.stringify({format:'mappo-palette-state',formatVersion:1,requiredDomains,libraries:nextLibraries,city,regions,objects,paintLayers});
 }
 function replace(rows,target,operation,oldKey){
  const existing=rows.find(row=>row.key===target.key);
  if(!existing)return [...rows,{...target,operations:[operation]}];
  const operations=oldKey?existing.operations.flatMap(item=>item.key===oldKey?(operation?[operation]:[]):[item]):[...existing.operations,operation];
  return rows.flatMap(row=>row.key===target.key?(operations.length?[{...row,operations}]:[]):[row]);
 }
 function drawShape(mode){
  validate();
  const before=base,rows=layers(),old=mode==='new'?null:currentFill();
  if(mode!=='new'&&!old)throw new NwDiagnosticError('INVALID_INPUT','Select a fill first');
  const target=currentLayer()??{key:'layer-'+identity(),name:name.value.trim()};
  if(!target.name)throw new NwDiagnosticError('INVALID_INPUT','Enter a layer name');
  const operationKey=old?.key??'fill-'+identity(),choice=old?{libraries:libraries(),binding:old.binding}:styleChoice();
  selectedLayer=target.key;selectedFill=operationKey;
  const append=mode==='hole'||mode==='part';
  begin({
   before,polygons:append?old.shape.polygons:[],append,
   ring:mode==='hole'?'hole':'outer',holePolygonIndex:mode==='hole'?Number(part.value):null,
   finish(polygons){
    const operation={key:operationKey,mode:'paint',shape:{kind:'polygon',polygons},binding:choice.binding};
    return textFor(before,choice.libraries,replace(rows,target,operation,old?.key));
   }
  });
  desk.close();
 }
 function mutateFill(description,transform,nextLibraries=libraries()){
  validate();
  const target=currentLayer(),operation=currentFill();
  if(!target||!operation)throw new NwDiagnosticError('INVALID_INPUT','Select a fill first');
  review(textFor(base,nextLibraries,replace(layers(),target,transform(operation),operation.key)),base,description);
  desk.close();
 }
 function reorder(step){
  validate();
  const rows=[...layers()],index=rows.indexOf(currentLayer()),next=index+step;
  if(index<0||next<0||next>=rows.length)return;
  [rows[index],rows[next]]=[rows[next],rows[index]];
  review(textFor(base,libraries(),rows),base,'Reorder ground paint layers');
  desk.close();
 }
 layer.addEventListener('change',()=>{selectedLayer=layer.value;selectedFill='';refreshLayer();});
 fill.addEventListener('change',()=>{selectedFill=fill.value;refreshFill();});
 material.addEventListener('change',()=>{color.parentElement.hidden=!!material.value;});
 name.addEventListener('input',syncBrush);
 diameter.addEventListener('input',syncBrush);
 return {get open(){return desk.open;},launch};
}

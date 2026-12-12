import {nwMountScatterPresetEditor} from './preview-scatter-preset-editor.js';
import {nwValidatePaletteShape} from './engine/world-palette.js';
import {nwCreateStructureMeter} from './engine/world-structure.js';
import {NW_SCATTER_CURRENT} from './engine/world-scatter.js';
import {nwScatterPresentation,nwScatterPick} from './preview-scatter.js';
export function nwCreateScatterSource(key,name='New grove'){
 return {key,name,algorithm:NW_SCATTER_CURRENT,seed:42,cellMetres:8,density:.65,minSpacingMetres:1,operations:[],variants:[{key:'oak',weight:3,appearance:{kind:'builtin',key:'oak'},scale:{min:.8,max:1.2},rotationDegrees:{min:0,max:360}},{key:'pine',weight:1,appearance:{kind:'builtin',key:'pine'},scale:{min:.8,max:1.2},rotationDegrees:{min:0,max:360}}],exclusions:{buildingClearanceMetres:1,roadClearanceMetres:1,pathClearanceMetres:.5,waterClearanceMetres:.5,protectedAreas:true,custom:[]},suppressed:[]};
}
// Drawing direction is a UI choice. Store the canonical outer-ring winding
// before the unchanged strict geometry validator sees an authored mask.
export function nwScatterPolygonShape(points){
 const outer=points.map(({x,y})=>({x,y})),origin=outer[0];let twiceArea=0;
 if(origin)for(let i=1;i+1<outer.length;i++)twiceArea+=(outer[i].x-origin.x)*(outer[i+1].y-origin.y)-(outer[i+1].x-origin.x)*(outer[i].y-origin.y);
 if(twiceArea<0)outer.reverse();
 const shape={kind:'polygon',polygons:[{outer,holes:[]}]};nwValidatePaletteShape(shape,nwCreateStructureMeter(2000000));return shape;
}
export function nwDrawScatterMask(ctx,mask,mode,{camera,width,height}){
 const color=mode==='erase'?'169,75,52':mode==='exclude'?'126,72,149':'71,126,64',xy=p=>({x:width/2+(p.x-camera.x)*camera.zoom,y:height/2-(p.y-camera.y)*camera.zoom});ctx.save();
 try{ctx.beginPath();ctx.lineJoin=ctx.lineCap='round';ctx.fillStyle='rgba('+color+',.16)';ctx.strokeStyle='rgba('+color+',.65)';
  if(mask.kind==='polygon'){for(const polygon of mask.polygons)for(const ring of [polygon.outer,...polygon.holes]){ring.forEach((p,i)=>{const q=xy(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.closePath();}ctx.fill('evenodd');ctx.lineWidth=2;ctx.stroke();}
  else if(mask.points.length===1){const q=xy(mask.points[0]);ctx.arc(q.x,q.y,mask.radius*camera.zoom,0,Math.PI*2);ctx.fill();}
  else{mask.points.forEach((p,i)=>{const q=xy(p);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y);});ctx.lineWidth=2*mask.radius*camera.zoom;ctx.strokeStyle='rgba('+color+',.16)';ctx.stroke();}
 }finally{ctx.restore();}
}
export function nwMountScatterEditor({doc,canvas,view,camera,busy,api,currentReview,cancel,repaint,status,onError}){
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;},button=(id,text,fn,parent=panel)=>{const b=make('button',id,text);b.type='button';b.addEventListener('click',()=>{try{fn();}catch(e){onError(e);}});parent.append(b);return b;};
 const style=make('style');style.textContent='#nw-scatter-panel{position:fixed;right:12px;top:64px;bottom:42px;width:330px;overflow:auto;z-index:35;background:#f6f3e8;color:#283b36;border:1px solid #7b9187;border-radius:8px;padding:14px;box-sizing:border-box;box-shadow:0 6px 24px #0003}#nw-scatter-panel[hidden]{display:none}#nw-scatter-panel label{display:block;margin:8px 0}#nw-scatter-panel input:not([type=checkbox]),#nw-scatter-panel select{box-sizing:border-box;width:100%}#nw-scatter-panel fieldset{min-width:0}#nw-scatter-panel h2{margin:0;font-size:18px}#nw-scatter-panel .nw-scatter-variant{border-top:1px solid #bbc5b6;padding-top:8px;margin-top:8px}';doc.head.append(style);
 const toggle=make('button','nw-scatter-toggle','Visual detail');toggle.type='button';toggle.setAttribute('aria-controls','nw-scatter-panel');toggle.setAttribute('aria-expanded','false');doc.getElementById('nw-save').after(toggle);
 const panel=make('section','nw-scatter-panel');panel.hidden=true;panel.setAttribute('aria-label','Vegetation and props');doc.body.append(panel);panel.append(make('h2',null,'Vegetation and props'));button('nw-scatter-close','Close',()=>{pauseDrawing();panel.hidden=true;toggle.setAttribute('aria-expanded','false');repaint();});panel.append(make('p',null,'Visual only. Paint distributions, then Review and Apply to save them with your city. Ordinary map picking still selects physical objects.'));
 const message=make('p','nw-scatter-message'),form=make('fieldset','nw-scatter-fields');
 message.setAttribute('role','status');panel.append(message,form);
 const sourceSelect=make('select','nw-scatter-source');form.append(sourceSelect);
 let draft=null,base=null,selected=null,dirty=false,displayed=null,pendingReceipt=null;
 let mode=null,stroke=null,shape='brush',picked=null,brushRadius=10,cursor=null,pendingMasks=[];
 const current=()=>draft?.sources.find(s=>s.key===selected);
 const counts=make('p','nw-scatter-counts');
 function updateCounts(){
  const s=current();
  if(s)counts.textContent=s.operations.length+' paint/erase shapes · '+s.exclusions.custom.length+' custom exclusions · '+s.suppressed.length+' hidden identities';
 }
 const mark=()=>{dirty=true;picked=null;updateCounts();message.textContent='Draft changes — Review and Apply to save';repaint();};
 const field=(parent,id,label,type,value,update,min,max,step,markChange=true)=>{const l=make('label',null,label),e=make('input',id);e.type=type;if(type==='checkbox')e.checked=value;else e.value=value;if(min!==undefined)e.min=min;if(max!==undefined)e.max=max;if(step!==undefined)e.step=step;l.append(e);parent.append(l);e.addEventListener('change',()=>{update(type==='checkbox'?e.checked:type==='number'?Number(e.value):e.value);if(markChange)mark();});return e;};
 const props=make('section','nw-scatter-properties');
 button('nw-scatter-new','New source',()=>{if(busy())return;let n=1;while(draft.sources.some(s=>s.key==='grove-'+n)||base.document.scatter?.sources.some(s=>s.key==='grove-'+n))n++;const s=nwCreateScatterSource('grove-'+n,'Grove '+n);draft.sources.push(s);selected=s.key;mark();render();},form);
 button('nw-scatter-remove','Remove source',()=>{if(busy()||!current())return;draft.sources=draft.sources.filter(s=>s.key!==selected);pendingMasks=pendingMasks.filter(p=>p.sourceKey!==selected);selected=draft.sources[0]?.key??null;mark();render();},form);form.append(props);
 const tools=make('section','nw-scatter-tools');form.append(tools);
 const shapeLabel=make('label',null,'Paint shape'),shapeSelect=make('select','nw-scatter-shape');for(const [value,title] of [['brush','Brush'],['polygon','Polygon']]){const o=make('option',null,title);o.value=value;shapeSelect.append(o);}shapeLabel.append(shapeSelect);tools.append(shapeLabel);shapeSelect.addEventListener('change',()=>{shape=shapeSelect.value;stroke=null;repaint();});
 field(tools,'nw-scatter-radius','Brush radius (m)','number',brushRadius,v=>{brushRadius=v;},.1,100,1,false);
 function arm(next){if(busy()||!current())return;mode=next;stroke=null;cursor=null;picked=null;message.textContent=next==='inspect'?'Click a visible instance to inspect it':shape==='polygon'?'Click polygon corners; E, Enter or Finish shape completes it':'Drag on the map; release to add a draft shape';canvas.focus({preventScroll:true});repaint();}
 for(const [key,title] of [['paint','Paint'],['erase','Erase'],['exclude','Exclude'],['inspect','Inspect instances']])button('nw-scatter-'+key,title,()=>arm(key),tools);
 function addShape(){const s=current();if(!s||!stroke||stroke.aborted)return;let mask;if(shape==='polygon'){if(stroke.points.length<3){message.textContent='A polygon needs at least three corners';return;}mask=nwScatterPolygonShape(stroke.points);}else mask={kind:'stroke',points:stroke.points,radius:brushRadius};
  if(mode==='exclude')s.exclusions.custom.push(mask);else{let n=1;while(s.operations.some(o=>o.key==='op-'+n))n++;s.operations.push({key:'op-'+n,mode,shape:mask});}pendingMasks.push({sourceKey:s.key,mode,shape:mask});stroke=null;cursor=null;mark();message.textContent='Shape added to draft — Review to preview the distribution';repaint();}
 button('nw-scatter-finish','Finish shape',addShape,tools);button('nw-scatter-stop','Stop drawing',()=>{mode=null;stroke=null;repaint();},tools);
 const instance=make('section','nw-scatter-instance');form.append(instance);const instanceName=make('p','nw-scatter-instance-name');instance.append(instanceName);
 button('nw-scatter-suppress','Hide selected instance',()=>{if(!picked||!current())return;if(!current().suppressed.includes(picked.id))current().suppressed.push(picked.id);mark();message.textContent='Instance hidden in draft — Review and Apply';},instance);
 button('nw-scatter-restore','Restore all hidden instances',()=>{if(!current())return;current().suppressed=[];mark();},instance);
 const stampLabel=make('label',null,'Physical conversion stamp'),stampSelect=make('select','nw-scatter-conversion-stamp');stampLabel.append(stampSelect);instance.append(stampLabel);
 // The immutable base owns this editor's drawing. A review is a separate,
 // temporary capability, attached only when the host accepts a preview.
 const hasDraft=()=>dirty||!!stroke;
 const ownsReview=()=>!!pendingReceipt&&pendingReceipt.review===currentReview()&&pendingReceipt.base===view();
 function attach(receipt,owner){
  const review=currentReview();
  if(!review||owner!==view()||receipt.baseRevision!==owner.revision)throw Error('Review changed. Review this draft again.');
  pendingReceipt={receipt,review,base:owner};
 }
 function endReview(){
  pendingReceipt=null;
  message.textContent=dirty?'Review ended. Drawing retained. Review again or discard the draft.':'Review ended.';
 }
 function accepted(review,result){
  if(!pendingReceipt||pendingReceipt.review!==review||pendingReceipt.base!==base||
     result.session!==base.session||result.document.documentId!==base.document.documentId)return;
  if(review.intent.operation==='scatter-edit'){
   const expected=review.scatterState.sources.length?review.scatterState:null;
   if(JSON.stringify(expected)!==JSON.stringify(result.document.scatter??null))return;
   load();
  }
 }
 button('nw-scatter-convert','Convert using stamp',()=>{
  if(!picked||!stampSelect.value||busy())return;
  if(hasDraft())throw Error('Apply or reload draft changes before physical conversion');
  mode=null;
  attach(api.edit.previewScatterConversion({sourceKey:selected,instanceId:picked.id,definitionId:stampSelect.value,expectedRevision:base.revision}),base);
  repaint();
 },instance);
 function preview(revalidate){
  if(!dirty||busy()||presets.open)return;
  if(stroke){message.textContent='Finish the current shape before reviewing.';return;}
  mode=null;cursor=null;
  const owner=view();
  if(owner!==base){
   if(!revalidate){message.textContent='City changed. Drawing retained. Choose Revalidate and review.';return;}
   if(owner.session!==base.session||owner.document.documentId!==base.document.documentId)return;
   // A scatter edit replaces the entire collection. Even an unrelated source
   // change could be lost if we simply advanced the revision on the draft.
   if(JSON.stringify(owner.document.scatter??null)!==JSON.stringify(base.document.scatter??null)){
    message.textContent='City changed. Saved sources changed too. Draft retained. Undo the conflicting edit or discard the draft to use saved sources.';
    return;
   }
  }
  const definitions=new Set(owner.document.project.world.entities.filter(isProp).map(e=>e.id));
  for(const source of draft.sources){
   if(source.variants.some(v=>v.appearance.kind==='stamp'&&!definitions.has(v.appearance.definitionId))){
    message.textContent='Missing stamp in “'+source.name+'”. Choose a replacement variant or restore the stamp. Draft retained.';
    return;
   }
  }
  try{
   const receipt=api.edit.previewScatter({text:JSON.stringify(draft),expectedRevision:owner.revision});
   attach(receipt,owner);
   base=owner;
   const s=receipt.scatter;
   message.textContent=s.instances+' visual instances · '+s.sourceBytes+' source bytes · '+s.historyBytes+' history bytes · '+s.jointSummary.combinedRecords+'/9216 joint records · '+s.jointSummary.totalDecodedPixels+'/4194304 pixels. Preview only — Apply or Cancel.';
  }catch(error){
   pendingReceipt=null;
   message.textContent='Review refused. Drawing retained. Check the reported problem and review again.';
   onError(error);
  }
  repaint();
 }
 const reviewButton=button('nw-scatter-review','Review distribution',()=>preview(false));
 const revalidateButton=button('nw-scatter-revalidate','Revalidate and review',()=>preview(true));
 const applyButton=button('nw-scatter-apply','Apply reviewed detail',()=>{
  if(!ownsReview())return;
  const {receipt}=pendingReceipt;
  api.edit.apply(receipt.reviewId,receipt.effects.map(e=>e.id));
 });
 const cancelButton=button('nw-scatter-cancel','Cancel review',()=>{if(ownsReview())cancel();});
 applyButton.disabled=cancelButton.disabled=true;
 const reloadButton=button('nw-scatter-reload','Reload saved sources',()=>{if(busy()||presets.open)return;load();repaint();});
 doc.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden&&ownsReview()&&!presets.open){
   e.preventDefault();e.stopPropagation();cancel();
  }
 });
 const isProp=e=>e.kind==='assetDefinition'&&e.payload.assetKind==='decorative-building';
 function load(){
  base=view();if(!base)return;
  draft=structuredClone(base.document.scatter??{format:'mappo-scatter-state',formatVersion:1,requiredDomains:['mappo.canvas-scatter/1'],sources:[]});
  selected=draft.sources.some(s=>s.key===selected)?selected:draft.sources[0]?.key??null;
  dirty=false;displayed=base;pendingReceipt=null;mode=null;stroke=null;cursor=null;pendingMasks=[];picked=null;
  render();message.textContent='Saved sources loaded. New sources remain drafts until Apply.';
 }
 function render(){if(!draft)return;sourceSelect.replaceChildren();for(const s of draft.sources){const o=make('option',null,s.name);o.value=s.key;sourceSelect.append(o);}sourceSelect.value=selected??'';props.replaceChildren();const s=current();if(s){field(props,'nw-scatter-name','Name','text',s.name,v=>{s.name=v;sourceSelect.selectedOptions[0].textContent=v;});field(props,'nw-scatter-seed','Seed','number',s.seed,v=>s.seed=v,0,4294967295,1);field(props,'nw-scatter-cell','Cell size (m)','number',s.cellMetres,v=>s.cellMetres=v,2,100,1);field(props,'nw-scatter-density','Density','number',s.density,v=>s.density=v,0,1,.05);field(props,'nw-scatter-spacing','Minimum canopy gap (m)','number',s.minSpacingMetres,v=>s.minSpacingMetres=v,0,32,.5);
   for(const [key,title] of [['buildingClearanceMetres','Building clearance (m)'],['roadClearanceMetres','Road clearance (m)'],['pathClearanceMetres','Path clearance (m)'],['waterClearanceMetres','Water clearance (m)']])field(props,'nw-scatter-'+key,title,'number',s.exclusions[key],v=>s.exclusions[key]=v,0,32,.5);field(props,'nw-scatter-protected','Exclude protected areas','checkbox',s.exclusions.protectedAreas,v=>s.exclusions.protectedAreas=v);
   updateCounts();props.append(counts);
   props.append(make('small','nw-scatter-placement',s.algorithm===NW_SCATTER_CURRENT?
    'Current spacing and exclusions. Older builds may refuse this city.':
    'Original spacing and exclusions preserved. Create a new source for corrected warped stamp spacing.'));
   const defs=view().document.project.world.entities.filter(isProp);
   for(const [index,v] of s.variants.entries()){const card=make('section',null);card.className='nw-scatter-variant';card.append(make('strong',null,'Variant '+(index+1)));const appearance=make('select','nw-scatter-variant-'+index);for(const [key,title] of [['oak','Oak'],['pine','Pine'],['shrub','Shrub'],['rock','Rock'],...defs.map(d=>['stamp:'+d.id,d.payload.name])]){const o=make('option',null,title);o.value=key;appearance.append(o);}if(v.appearance.kind==='stamp'&&!defs.some(d=>d.id===v.appearance.definitionId)){
    const missing=make('option',null,'Missing stamp · choose a replacement');missing.value='stamp:'+v.appearance.definitionId;missing.disabled=true;appearance.append(missing);
   }
   appearance.value=v.appearance.kind==='stamp'?'stamp:'+v.appearance.definitionId:v.appearance.key;card.append(appearance);appearance.addEventListener('change',()=>{v.appearance=appearance.value.startsWith('stamp:')?{kind:'stamp',definitionId:appearance.value.slice(6)}:{kind:'builtin',key:appearance.value};mark();render();});field(card,'nw-scatter-weight-'+index,'Weight','number',v.weight,n=>v.weight=n,1,100,1);field(card,'nw-scatter-min-scale-'+index,'Minimum scale','number',v.scale.min,n=>v.scale.min=n,.25,4,.05);field(card,'nw-scatter-max-scale-'+index,'Maximum scale','number',v.scale.max,n=>v.scale.max=n,.25,4,.05);const pine=v.appearance.kind==='builtin'&&v.appearance.key==='pine';field(card,'nw-scatter-min-rotation-'+index,'Minimum rotation (degrees)','number',pine?0:v.rotationDegrees.min,n=>v.rotationDegrees.min=n,0,360,1);field(card,'nw-scatter-max-rotation-'+index,'Maximum rotation (degrees)','number',pine?0:v.rotationDegrees.max,n=>v.rotationDegrees.max=n,0,360,1);for(const k of ['min','max'])card.querySelector('#nw-scatter-'+k+'-rotation-'+index).disabled=pine;if(pine)card.append(make('p',null,'Pines always point north.'));button('nw-scatter-remove-variant-'+index,'Remove variant',()=>{s.variants.splice(index,1);mark();render();},card);props.append(card);}
   button('nw-scatter-add-variant','Add variant',()=>{if(s.variants.length>=8)throw Error('A source supports up to eight variants');let n=1;while(s.variants.some(v=>v.key==='variant-'+n))n++;s.variants.push({key:'variant-'+n,weight:1,appearance:{kind:'builtin',key:'shrub'},scale:{min:1,max:1},rotationDegrees:{min:0,max:360}});mark();render();},props);
  }
  stampSelect.replaceChildren();const option=make('option',null,'Choose a decorative stamp');option.value='';stampSelect.append(option);for(const e of view().document.project.world.entities)if(e.kind==='assetDefinition'&&e.payload.assetKind==='decorative-building'){const o=make('option',null,e.payload.name);o.value=e.id;stampSelect.append(o);}tools.hidden=instance.hidden=!s;instanceName.textContent=picked?'Selected visual variant: '+picked.variantKey:'Inspect an instance to hide or convert it';
 }
 sourceSelect.addEventListener('change',()=>{selected=sourceSelect.value;mode=null;stroke=null;picked=null;render();repaint();});toggle.addEventListener('click',()=>{if(busy()&&!ownsReview()){status('Finish or cancel the current edit before opening visual detail');return;}panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden&&!draft)load();if(panel.hidden)pauseDrawing();repaint();});
 function pauseDrawing(){
  cursor=null;
  if(!stroke)mode=null;
 }
 function point(e){const rect=canvas.getBoundingClientRect(),c=camera();return{x:Math.round((c.x+(e.clientX-rect.left-rect.width/2)/c.zoom)*1000)/1000||0,y:Math.round((c.y-(e.clientY-rect.top-rect.height/2)/c.zoom)*1000)/1000||0};}
 const intercept=e=>{e.preventDefault();e.stopImmediatePropagation();};
 canvas.addEventListener('pointerdown',e=>{if(panel.hidden||!mode||busy()||e.button!==0)return;intercept(e);const p=point(e);cursor=p;if(mode==='inspect'){if(dirty){message.textContent='Apply or reload draft changes before inspecting accepted instances';return;}const data=nwScatterPresentation(base.document.scatter,base.document.project,base.document.palette??null);picked=nwScatterPick(data.instances,base.document.project,selected,p);render();repaint();return;}if(shape==='polygon'){stroke??={points:[]};stroke.points.push(p);}else{stroke={points:[p],pointerId:e.pointerId};canvas.setPointerCapture(e.pointerId);}canvas.focus({preventScroll:true});repaint();},true);
 canvas.addEventListener('pointermove',e=>{if(!panel.hidden&&mode&&mode!=='inspect'&&shape==='polygon'&&!busy()){cursor=point(e);repaint();return;}if(!stroke||shape!=='brush'||stroke.pointerId!==e.pointerId||stroke.aborted)return;intercept(e);const p=point(e),last=stroke.points.at(-1);if(Math.hypot(p.x-last.x,p.y-last.y)<Math.max(.25,brushRadius/6))return;if(stroke.points.length>=128){stroke.aborted=true;message.textContent='Stroke exceeds 128 points; it was discarded. Draw a shorter stroke.';repaint();return;}stroke.points.push(p);repaint();},true);
 canvas.addEventListener('pointerup',e=>{if(!stroke||shape!=='brush'||stroke.pointerId!==e.pointerId)return;intercept(e);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(stroke.aborted){stroke=null;repaint();return;}addShape();},true);
 canvas.addEventListener('pointercancel',e=>{if(stroke?.pointerId===e.pointerId){stroke=null;mode=null;repaint();}},true);
 canvas.addEventListener('keydown',e=>{if(panel.hidden||!mode||busy())return;if(e.key==='Escape'){intercept(e);mode=null;stroke=null;repaint();}else if((e.key==='Enter'||e.key.toLowerCase()==='e')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&stroke&&shape==='polygon'){intercept(e);if(!e.repeat)try{addShape();}catch(error){onError(error);}}},true);
 canvas.addEventListener('contextmenu',e=>{if(panel.hidden||!mode)return;intercept(e);mode=null;stroke=null;message.textContent='Drawing stopped';repaint();},true);
 const presets=nwMountScatterPresetEditor({doc,parent:panel,view,busy,api,clean:()=>!hasDraft()&&!pendingReceipt&&(!base||base===view()),selected:()=>selected,stop:()=>{mode=null;stroke=null;},add:(state,key,original)=>{if(dirty||busy()||view()!==original)throw Error('City or draft changed');base=original;draft=structuredClone(state);selected=key;mode=null;stroke=null;mark();render();message.textContent='No area painted yet — Paint, then Review and Apply.';},repaint,status,onError});
 function sync(){
  presets.sync();
  const v=view();
  if(!v)return;
  if(pendingReceipt&&!ownsReview())endReview();
  if(!base){if(panel.hidden)return;load();}
  else if(base.session!==v.session||base.document.documentId!==v.document.documentId){
   // A confirmed replacement (even an Open of the same file) starts fresh.
   selected=null;load();
  }else if(v!==base&&!hasDraft())load();
  applyButton.disabled=cancelButton.disabled=!ownsReview();
  if(panel.hidden)return;
  if(busy()&&mode&&!stroke)mode=null;
  if(v!==displayed){
   displayed=v;
   if(v!==base){
    picked=null;render();
    message.textContent='City changed. Draft retained. Choose Revalidate and review to check it against the current city.';
   }
  }
  const locked=busy()||presets.open;
  form.disabled=locked;
  reviewButton.disabled=locked||!dirty;
  revalidateButton.hidden=v===base||!dirty;
  revalidateButton.disabled=locked;
  reloadButton.disabled=locked;
  reloadButton.textContent=hasDraft()?'Discard draft and reload saved sources':'Reload saved sources';
 }
 return Object.freeze({get open(){return !panel.hidden||presets.open;},get dirty(){return hasDraft();},get pending(){return hasDraft();},openSource(key){if(busy()||hasDraft())return status('Apply or Reload saved sources before opening another source');load();if(!draft.sources.some(s=>s.key===key))return status('Source no longer exists');selected=key;mode=null;stroke=null;panel.hidden=false;toggle.setAttribute('aria-expanded','true');render();message.textContent='No area painted yet — Paint, then Review and Apply.';repaint();},beforeReview(){presets.beforeReview();},presetOwnership(){return presets.ownership();},accepted,sync,
  draw(ctx,{camera:c,width,height}){if(panel.hidden)return;ctx.save();for(const pending of pendingMasks)nwDrawScatterMask(ctx,pending.shape,pending.mode,{camera:c,width,height});if(stroke){const points=shape==='polygon'&&cursor?[...stroke.points,cursor]:stroke.points;nwDrawScatterMask(ctx,shape==='polygon'?{kind:'polygon',polygons:[{outer:points,holes:[]}]}:{kind:'stroke',points,radius:brushRadius},mode,{camera:c,width,height});}if(picked){ctx.beginPath();ctx.arc(width/2+(picked.x-c.x)*c.zoom,height/2-(picked.y-c.y)*c.zoom,picked.radius*c.zoom+3,0,2*Math.PI);ctx.strokeStyle='#087b83';ctx.lineWidth=2;ctx.stroke();}ctx.restore();}});
}

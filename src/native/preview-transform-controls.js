// R3 presentation only: borrow canonical controls, retaining their listeners,
// preferences and public-API dispatch. Restore them for the full workspace.
export function nwCreateTransformControls(doc,{header,toolbar,moveOptions,onLayout}){
 const get=id=>doc.getElementById(id),homes=new Map(),nodes=new Map();
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 function borrow(ids,parent){for(const id of ids){let node=nodes.get(id);if(!node){const e=get(id);node=e.closest('label')||e;nodes.set(id,node);const mark=doc.createComment('Home: '+id);node.before(mark);homes.set(id,mark);}if(node.parentNode!==parent)parent.append(node);}}
 function restore(){for(const [id,node] of nodes){const mark=homes.get(id);mark.after(node);}}
 const rotate=make('div','nw-rotate-options'),scale=make('div','nw-scale-options');
 for(const row of [rotate,scale]){row.className='nw-options';row.dataset.nwToolUi='';row.hidden=true;header.append(row);}
 const extras=make('div','nw-transform-extras');extras.className='nw-transform-extras';
 function popup(id,label){const e=make('details',id);e.className='nw-tool-popup';e.dataset.nwToolUi='';e.append(make('summary',null,label));const body=make('div');e.append(body);extras.append(e);return {element:e,body};}
 const snap=popup('nw-tool-snapping','Snapping'),pivot=popup('nw-tool-pivot','Pivot');
 const moveSnap=make('div'),angleSnap=make('div');moveSnap.dataset.nwToolUi='';angleSnap.dataset.nwToolUi='';snap.body.append(moveSnap,angleSnap);
 const availability=make('span','nw-tool-availability');availability.setAttribute('role','status');availability.className='nw-tool-availability';toolbar.append(extras,availability);
 const info=make('p',null,'Snap settings guide dragging; numeric values remain exact.');snap.body.append(info);
 const rotation=['nw-angle','nw-rotate','nw-rotation-clearance'];
 const scaling=['nw-scale-factor','nw-resize','nw-group-scale','nw-spacing-scale','nw-scale-space','nw-scale-x','nw-scale-y','nw-axis-scale'];
 const pivotFields=['nw-pivot-mode','nw-pivot-x','nw-pivot-y'];
 const movementSnap=['nw-live-snap','nw-grid-step','nw-geometry-snap','nw-snap-radius','nw-snap-pixel-cap'];
 const angularSnap=['nw-angle-snap','nw-angle-step','nw-angle-tolerance'];
 let presentation=null,visibleTool=null;
 const style=make('style');style.textContent=`
 [data-nw-tool-ui][hidden]{display:none!important}.nw-options{min-height:32px}
 .nw-transform-extras{display:flex;gap:8px}.nw-tool-popup{position:relative;font-size:12px}
 .nw-tool-popup>summary{cursor:pointer;border:1px solid #9aa68f;border-radius:4px;padding:6px 9px;list-style-position:inside}
 .nw-tool-popup>div{position:absolute;top:34px;left:0;z-index:40;background:#faf9f3;border:1px solid #9aa68f;border-radius:6px;box-shadow:0 5px 20px #303b3230;padding:12px;width:300px;max-width:calc(100vw - 40px);max-height:50vh;overflow:auto}
 .nw-tool-popup label{display:grid;margin-bottom:9px}.nw-tool-popup input,.nw-tool-popup select{max-width:100%;min-width:0;box-sizing:border-box}
 .nw-options label:has(input[type=checkbox]){max-width:320px;font-size:11px}.nw-options label:has(input[type=checkbox]) input{width:auto}
 .nw-tool-availability{font-size:11px;color:#566255}.nw-tools button:disabled{cursor:default;opacity:.55}
 `;doc.head.append(style);
 function allowed(tool){return tool==='rotate'?!get('nw-rotate').disabled:tool==='scale'?['nw-resize','nw-group-scale','nw-spacing-scale'].some(id=>!get(id).disabled):true;}
 function close(){snap.element.open=false;pivot.element.open=false;}
 // Popups do not resize the canvas. Clicking elsewhere dismisses them.
 doc.addEventListener('pointerdown',e=>{for(const p of [snap,pivot])if(p.element.open&&!p.element.contains(e.target))p.element.open=false;});
 return Object.freeze({allowed,close,
  render(tool,{advanced=false,busy=false}={}){
   const mode=advanced?'advanced':'compact';
   if(mode!==presentation){
    if(advanced)restore();else{
     borrow(rotation,rotate);borrow(scaling,scale);borrow(pivotFields,pivot.body);
     borrow(movementSnap,moveSnap);borrow(angularSnap,angleSnap);borrow(['nw-transform-guides'],extras);
    }
    presentation=mode;
   }
   const numeric=tool==='rotate'||tool==='scale';
   moveOptions.hidden=!advanced&&(numeric||tool.startsWith('road-')||['groups','vertices','frontage','land','measure','protections','workspace'].includes(tool));moveOptions.dataset.nwToolUi='';
   rotate.hidden=advanced||tool!=='rotate';scale.hidden=advanced||tool!=='scale';
   snap.element.hidden=advanced||tool==='scale'||tool==='road-create'||tool==='road-topology'||['groups','frontage','land','protections','workspace'].includes(tool);pivot.element.hidden=advanced||!numeric;
   moveSnap.hidden=tool==='rotate';angleSnap.hidden=tool!=='rotate';
   get('nw-transform-guides').disabled=busy;
   for(const id of ['nw-resize','nw-group-scale','nw-spacing-scale','nw-axis-scale'])get(id).hidden=!advanced&&get(id).disabled;
   for(const kind of ['rotate','scale']){
    const b=get('nw-tool-'+kind);b.disabled=!allowed(kind);b.title=b.disabled?(kind==='scale'?'Scaling requires eligible areas':'Select a supported rotation target'):kind==='scale'?'Scale eligible footprints or group spacing':'Rotate using degrees or eligible area handles';
    b.setAttribute('aria-describedby','nw-tool-availability');
   }
   const kind=get('nw-selected-kind').textContent;
   const description=kind==='road'?'Road: rotation and translation handles; scaling unavailable.':kind==='junction'?'Junction: translation handles; select a network for rotation.':['parcel','building','region','settlement'].includes(kind)?'Area: numeric transforms and drag handles.':kind==='Multiple selection'?'Group transforms depend on the selected object kinds.':'Select an object to see supported transforms.';
   if(availability.textContent!==description)availability.textContent=description;
   if(visibleTool!==tool){visibleTool=tool;close();if(!busy)onLayout();}
  }
 });
}

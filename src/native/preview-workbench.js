import {nwCreateContextualInspector} from './preview-contextual-inspector.js';
import {nwCreateCommandMenu} from './preview-editor-commands.js';
import {nwCreateTransformControls} from './preview-transform-controls.js';
import {nwCreateRoadControls} from './preview-road-controls.js';
import {nwCreateGroupControls} from './preview-group-controls.js';
import {nwCreateWorkspaceControls} from './preview-workspace-controls.js';
import {NW_LIMITS} from './world-structure.js';
import {nwCreateWorkbenchTools} from './preview-tools.js';
// First Renaissance shell. Relocate existing nodes instead of duplicating
// IDs, event handlers, geometry, state, or transaction authority.
export function nwCreateWorkbench(doc,win,{busy,onBlocked,onLayout,onToolChange=()=>{}}){
 const get=id=>doc.getElementById(id),tools=nwCreateWorkbenchTools();let commandSet=null;
 const make=(tag,id,text)=>{const node=doc.createElement(tag);if(id)node.id=id;if(text)node.textContent=text;return node;};
 const take=(id,to)=>{const node=get(id);to.append(node.closest('label')||node);};
 const header=doc.querySelector('header'),aside=doc.querySelector('aside'),map=get('nw-map').parentElement;
 const style=make('style');style.textContent=`
 body{grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden}
 header{display:block;padding:8px max(16px,calc((100vw - 1888px)/2));border-bottom:1px solid #b8c0ac}
 .nw-document,.nw-tools,.nw-options{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
 .nw-document h1{font-size:16px;margin-right:auto}.nw-tools{margin-top:7px}.nw-options{margin-top:6px;font-size:12px}
 .nw-options label{display:flex;gap:5px;margin:0}.nw-options input{width:76px}.nw-options input[type=checkbox]{width:auto} #nw-next-disconnected[data-count]:not([data-count='0']){background:#fff0d9;color:#873b17;border-color:#b85a21} #nw-connectivity-review{font-weight:600;overflow-wrap:anywhere;max-height:8em;overflow:auto} #nw-connectivity-review[data-loss=true]{color:#873b17;background:#fff0d9;border-left:3px solid #b85a21;padding:5px 8px}.nw-options select{max-width:150px}
 .nw-options button,.nw-options input,.nw-options select{padding:4px 6px}
 body.nw-show-all #nw-generation{display:contents}body.nw-show-all #nw-generation>summary{display:none}body.nw-show-all #nw-generation>div{position:static;display:flex;gap:8px;width:auto;padding:0;border:0;box-shadow:none}body.nw-show-all #nw-generation label{display:flex;margin:0}body.nw-show-all #nw-generation input{width:110px}
 header button{padding:5px 9px}.nw-tools button[aria-pressed=true]{background:#285e4e;color:white}
 #nw-generation{position:relative}#nw-generation>div{position:absolute;z-index:30;right:0;top:28px;background:#faf9f3;padding:12px;border:1px solid #9aa68f;width:280px;box-shadow:0 4px 18px #303b3230}
 #nw-generation label{display:grid;margin-bottom:8px}#nw-generation input,#nw-generation select{min-width:0;max-width:100%}
 body.nw-show-all main{display:grid;grid-template-columns:minmax(0,1fr) 320px}
 body.nw-show-all aside{position:static;width:320px;min-width:0;max-width:none;resize:none;border-radius:0}
 body.nw-show-all .map-wrap{display:grid;grid-template-rows:minmax(0,1fr) 148px}
 body.nw-show-all #nw-review-strip{position:static;margin:6px 8px;overflow:auto;min-height:0}
 body.nw-show-all.nw-inspector-hidden main{grid-template-columns:minmax(0,1fr)}
 main{display:block;min-height:0}.map-wrap{height:100%;width:100%}#nw-map{height:100%;width:100%}
 #nw-map:focus-visible{outline:2px solid #087b83;outline-offset:-3px}
 aside{position:absolute;z-index:5;right:max(16px,calc((100vw - 1888px)/2));top:12px;bottom:12px;width:320px;box-sizing:border-box;resize:horizontal;min-width:280px;max-width:420px;padding:14px;border:1px solid #b8c0ac;border-radius:8px;box-shadow:0 2px 12px #303b3215}
 aside h2{margin-bottom:8px}aside p{margin:7px 0}aside button{padding:5px 7px}aside summary{cursor:pointer;font-weight:600;padding:7px 0}
 #nw-details{font-size:12px}#nw-selected-id{max-height:30px;overflow:auto}#nw-advanced{margin-top:10px;border-top:1px solid #b8c0ac}
 #nw-advanced>div>section{border-top:1px solid #d5dccd;padding-top:8px}#nw-advanced h3{font-size:14px;margin:8px 0}
 #nw-review-strip{position:absolute;z-index:6;bottom:14px;left:max(16px,calc((100vw - 1888px)/2));right:calc(max(16px,calc((100vw - 1888px)/2)) + var(--nw-inspector-reserve,352px));background:#fafdf8;border:1px solid #91ad91;border-radius:8px;padding:9px 12px;box-shadow:0 2px 10px #303b3215}
 #nw-review-main{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#nw-review-state{font-weight:700;margin-right:auto;font-size:13px}
 #nw-review-strip p{margin:5px 0;font-size:12px}#nw-review-strip details{max-height:30vh;overflow:auto}#nw-effects{font-size:11px;margin:6px 0}
 #nw-preview-label,#nw-live-feedback{font-size:12px}#nw-preview-label{margin:4px 0}#nw-diagnostic{max-height:24vh;overflow:auto;margin:6px 0!important;padding:6px!important}
 #nw-review-strip[data-state=live]{border-color:#c58d2c}#nw-review-strip[data-state=refused]{border-color:#ac3f35}#nw-review-strip[data-state=review]{border-color:#087b83}
 footer{padding:5px max(16px,calc((100vw - 1888px)/2));font-size:11px;gap:9px}#nw-status{max-width:min(750px,55vw);overflow-wrap:anywhere}#nw-identity{display:none}
 #nw-hover{position:absolute;left:16px;top:2px;pointer-events:none;background:#faf9f3dd;border-radius:4px;padding:3px 6px}
 #nw-inspector-collapse{float:right}body.nw-inspector-hidden aside{display:none}body.nw-inspector-hidden #nw-review-strip{right:max(16px,calc((100vw - 1888px)/2))}
 #nw-tool-hint{font-size:12px;color:#566255}.nw-document label{font-size:12px}#nw-history{font-size:11px}
 @media(max-height:760px){header{padding-top:5px;padding-bottom:5px}.nw-tools{margin-top:4px}.nw-options{margin-top:4px}aside{top:8px;bottom:8px}#nw-review-strip{bottom:8px}}
 @media(max-width:1100px){aside{width:280px;right:8px}#nw-review-strip{left:8px;right:var(--nw-inspector-reserve,304px)}.nw-document h1{font-size:14px}.nw-options label{font-size:11px}#nw-tool-hint{flex-basis:100%}}
 `;doc.head.append(style);
 const documentRow=make('div');documentRow.className='nw-document';
 documentRow.append(header.querySelector('h1'));
 for(const id of ['nw-save','nw-open','nw-undo','nw-redo','nw-history'])take(id,documentRow);
 const generation=make('details','nw-generation');generation.append(make('summary',null,'Generation settings'));
 const settings=make('div');for(const id of ['nw-name','nw-seed','nw-preset'])take(id,settings);generation.append(settings);documentRow.append(generation);
 for(const id of ['nw-playground','nw-generate'])take(id,documentRow);
 const inspectorToggle=make('button','nw-inspector-toggle','Inspector');inspectorToggle.setAttribute('aria-expanded','true');documentRow.append(inspectorToggle);
 const advancedButton=make('button','nw-all-controls','Advanced tools');advancedButton.setAttribute('aria-expanded','false');documentRow.append(advancedButton);
 const apiButton=make('button','nw-open-api-playground','API Playground');apiButton.addEventListener('click',()=>commandSet?.run('api-playground'));documentRow.append(apiButton);
 const toolbar=make('div');toolbar.className='nw-tools';toolbar.setAttribute('role','toolbar');toolbar.setAttribute('aria-label','Editing tools');
 const hint=make('span','nw-tool-hint');
 const toolIds=['select','move','rotate','scale','road-create','road-shape','road-topology','groups','vertices','frontage','land','measure','protections','workspace'];
 for(const [id,label] of [['select','Select'],['move','Move'],['rotate','Rotate'],['scale','Scale'],['road-create','Create road'],['road-shape','Road shape'],['road-topology','Topology'],['groups','Groups'],['vertices','Vertices'],['frontage','Frontage'],['land','Land'],['measure','Measure'],['protections','Protections'],['workspace','Workspace']]){
  const button=make('button','nw-tool-'+id,label);button.setAttribute('aria-pressed',String(id==='select'));
  button.addEventListener('click',()=>commandSet?commandSet.run(id):activate(id));toolbar.append(button);
 }
 for(const id of ['nw-fit','nw-zoom-out','nw-zoom-in','nw-zoom'])take(id,toolbar);toolbar.append(hint);
 const options=make('div','nw-move-options');options.className='nw-options';
 for(const id of ['nw-dx','nw-dy','nw-nudge-step','nw-drag-axis','nw-preview','nw-allow-access-loss','nw-next-disconnected'])take(id,options);
 const weldNodes=['nw-junction-weld','nw-weld-hint'].map(get);
 header.replaceChildren(documentRow,toolbar,options);
 // Keep the old sections intact and reachable until their own migration.
 const advanced=make('details','nw-advanced');advanced.append(make('summary',null,'Advanced tools and workspace'));
 const legacy=make('div','nw-advanced-content');advanced.append(legacy);
 let group=null;
 for(const node of [...aside.childNodes]){
  if(node.nodeName==='H3'){group=make('section');legacy.append(group);}
  (group||legacy).append(node);
 }
 aside.append(advanced);
 aside.prepend(make('h2',null,'Inspector'));
 for(const id of ['nw-kind','nw-entity','nw-clear','nw-selection-count','nw-selection-summary','nw-selected-id'])take(id,aside);
 const selectedKind=get('nw-selected-kind').parentElement;aside.insertBefore(selectedKind,aside.children[1]);
 const entityDetails=get('nw-details').closest('details');entityDetails.open=true;aside.append(entityDetails);
 aside.append(advanced);
 // These are the actual existing nodes, including the full exact effects.
 const strip=make('section','nw-review-strip');strip.setAttribute('aria-label','Current edit');
 const row=make('div','nw-review-main'),state=make('span','nw-review-state','Accepted city');state.setAttribute('role','status');row.append(state);
 const routineLabel=make('label',null),routine=make('input','nw-auto-commit-gesture');routine.type='checkbox';routine.checked=true;routineLabel.append(routine,doc.createTextNode(' Commit routine drags'));routineLabel.title='Apply a validated selected-area-only transform on release; collateral changes still require explicit Apply.';row.append(routineLabel);
 for(const id of ['nw-cancel','nw-apply'])take(id,row);strip.append(row);
 for(const id of ['nw-preview-label','nw-live-feedback','nw-connectivity-review'])take(id,strip);
 const effects=make('details','nw-review-details');effects.append(make('summary',null,'Affected records and exact effects'));take('nw-effects',effects);strip.append(effects);take('nw-diagnostic',strip);map.append(strip);take('nw-hover',map);
 const technical=make('details');technical.append(make('summary',null,'Runtime diagnostics'));for(const id of ['nw-facts','nw-pref-help','nw-pref-nudge-help','nw-pref-axis-help'])take(id,technical);legacy.prepend(technical);
 legacy.append(...weldNodes);
 const contextual=nwCreateContextualInspector(doc,{aside,details:entityDetails}),commandMenu=nwCreateCommandMenu(doc,win);
 const controls=nwCreateTransformControls(doc,{header,toolbar,moveOptions:options,onLayout});
 const roadControls=nwCreateRoadControls(doc,aside,advanced);
 const groupControls=nwCreateGroupControls(doc,aside,advanced);
 const workspaceControls=nwCreateWorkspaceControls(doc,aside,advanced);
 let workspaceContext={count:0,frontage:false};
 let groupContext={count:0,areaCount:0,movable:false};
 const roadContext=()=>({kind:get('nw-selected-kind').textContent,count:Number.parseInt(get('nw-selection-count').textContent,10)||0});
 function activate(id){const previous=tools.current();if(!tools.choose(id,busy())){onBlocked();return false;}if((id.startsWith('road-')||['groups','vertices','frontage','land','measure','protections','workspace'].includes(id))&&doc.body.classList.contains('nw-inspector-hidden')){doc.body.classList.remove('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded','true');onLayout();}if(previous!==id){controls.close();onToolChange(id);}syncTools();return true;}
 function syncTools(){
  for(const id of toolIds)get('nw-tool-'+id).setAttribute('aria-pressed',String(tools.current()===id));
  const key=get('nw-pref-move').value.toUpperCase()||'Q';hint.textContent=tools.current()==='move'?'Drag selection · arrows / WASD nudge':tools.current()==='rotate'?'Enter degrees or drag the rotation circle':tools.current()==='scale'?'Enter factor or drag the scale square':tools.current()==='road-create'?'Use the inspector to create junctions and connect them':tools.current()==='road-shape'?'Use the inspector for width, bends and fixed-endpoint control points':tools.current()==='road-topology'?'Split or cross a road · merge or weld a junction':tools.current()==='groups'?'Shift + click toggles · Shift + drag selects · use inspector for group tools':tools.current()==='vertices'?'Choose point, edge or insert mode in inspector':tools.current()==='frontage'?'Choose entrance face on map or by index':tools.current()==='land'?'Draw land on the map, or use exact numeric coordinates':tools.current()==='measure'?'Choose survey mode; measurement does not edit city':tools.current()==='protections'?'Review entity or relationship rules and locks':tools.current()==='workspace'?'Choose layers, preferences or diagnostics':key+' + drag moves · click selects · drag pans';
 }
 function panel(open){
  advanced.open=open;doc.body.classList.toggle('nw-show-all',open);generation.open=open;advancedButton.setAttribute('aria-expanded',String(open));
  if(open){doc.body.classList.remove('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded','true');}
  // Relocate controls in the action itself, before queued canvas rendering.
  controls.close();controls.render(tools.current(),{advanced:open,busy:busy()});roadControls.render(tools.current(),{advanced:open,busy:busy(),...roadContext()});groupControls.render(tools.current(),{advanced:open,busy:busy(),...groupContext});workspaceControls.render(tools.current(),{advanced:open,busy:busy(),...workspaceContext});onLayout();
 }
 advancedButton.addEventListener('click',()=>panel(!advanced.open));
 advanced.addEventListener('toggle',()=>{if(doc.body.classList.contains('nw-show-all')!==advanced.open)panel(advanced.open);else advancedButton.setAttribute('aria-expanded',String(advanced.open));});
 inspectorToggle.addEventListener('click',()=>{const hidden=doc.body.classList.toggle('nw-inspector-hidden');inspectorToggle.setAttribute('aria-expanded',String(!hidden));onLayout();});
 function syncInspectorReserve(){const width=aside.getBoundingClientRect().width;if(width>0){const reserve=Math.ceil(width)+32+'px';if(doc.body.style.getPropertyValue('--nw-inspector-reserve')!==reserve)doc.body.style.setProperty('--nw-inspector-reserve',reserve);}}
 const ro=typeof win.ResizeObserver==='function'?new win.ResizeObserver(()=>{syncInspectorReserve();onLayout();}):null;ro?.observe(aside,{box:'border-box'});
 syncTools();
 return Object.freeze({
  activate,active:()=>tools.current(),
  setCommands(registry){commandSet=registry;commandMenu.connect(registry);contextual.connect(registry);},
  openContext:(x,y)=>commandMenu.open(x,y),closeContext:()=>commandMenu.close(),
  moving:()=>tools.current()==='move',
  canTranslate:()=>['select','move'].includes(tools.current()),
  canModifierTranslate:()=>['select','move','rotate','scale'].includes(tools.current()),
  handleMode:()=>['rotate','scale'].includes(tools.current())?tools.current():'all',
  handlesActive:()=>['rotate','scale'].includes(tools.current()),
  render({review,gesture,roadDraft=false,error,inspection=null,roots=[],world=null}){
   workspaceContext={count:roots.length,frontage:!get('nw-frontage-pick').disabled};
   if(!review&&!gesture&&(!controls.allowed(tools.current())||!roadControls.allowed(tools.current(),inspection?.kind,roots.length)||!workspaceControls.allowed(tools.current(),workspaceContext)))tools.choose('select');
   controls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft});
   roadControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,kind:inspection?.kind,count:roots.length});
   groupContext={count:roots.length,areaCount:roots.filter(e=>['parcel','building'].includes(e.kind)).length,movable:roots.length>0&&roots.every(e=>['parcel','building','road','junction'].includes(e.kind))};
   groupControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,...groupContext});
   workspaceControls.render(tools.current(),{advanced:doc.body.classList.contains('nw-show-all'),busy:!!review||!!gesture||roadDraft,...workspaceContext});
   const live=!!(roadDraft||gesture?.edit||gesture?.vertex),kind=live?'live':review?'review':error?'refused':'accepted';strip.dataset.state=kind;
   const label=live?'Unvalidated preview':review?'Ready to apply · '+review.effects.length+' affected record(s)':error?'Edit refused · accepted city preserved':'Accepted city';
   if(state.textContent!==label)state.textContent=label;
   // Keep relevant facts visible; IDs and the API remain the authority.
   contextual.render(inspection,roots,world,doc.body.classList.contains('nw-show-all'));
   if(commandSet)for(const id of toolIds){const b=get('nw-tool-'+id),a=commandSet.describe(id);b.disabled=!a.enabled;b.title=a.reason||a.label;}
   if(commandSet){const a=commandSet.describe('api-playground');apiButton.disabled=!a.enabled;apiButton.title=a.reason||a.label;}
   syncInspectorReserve();syncTools();
  },
  // Reserve unobscured screen space only. This cannot alter world geometry.
  safeRect(){
   const c=get('nw-map').getBoundingClientRect(),a=aside.getBoundingClientRect(),rail=Math.max(16,(c.width-1888)/2);
   const right=doc.body.classList.contains('nw-inspector-hidden')?c.width-rail:a.left-c.left-16;
   const b=strip.getBoundingClientRect();return {x:rail,y:12,width:Math.max(100,right-rail),height:Math.max(100,b.top-c.top-24)};
  },
  fit(bounds,fitCamera){
   return nwWorkbenchFit(bounds,this.safeRect(),get('nw-map').getBoundingClientRect(),fitCamera);
  }
 });
}

export function nwWorkbenchFit(bounds,safe,viewport,fitCamera){
 const next=fitCamera(bounds,safe.width,safe.height),limit=NW_LIMITS.coordinate;
 next.x=Math.max(-limit,Math.min(limit,next.x-(safe.x+safe.width/2-viewport.width/2)/next.zoom));
 next.y=Math.max(-limit,Math.min(limit,next.y+(safe.y+safe.height/2-viewport.height/2)/next.zoom));
 return next;
}

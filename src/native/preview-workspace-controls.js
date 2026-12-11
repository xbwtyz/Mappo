import {NW_PRESENTATION_MODES} from './preview-scene.js';
// R8a: relocate canonical controls, preserving existing dispatch and authority.
export function nwCreateWorkspaceControls(doc,aside,advancedPanel){
 const get=id=>doc.getElementById(id),homes=new Map();
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 function field(id,title,help,parent=aside){const e=make('fieldset',id);e.className='nw-road-panel';e.append(make('legend',null,title));if(help)e.append(make('p',null,help));e.hidden=true;if(parent===aside)aside.insertBefore(e,advancedPanel);else parent.append(e);return e;}
 const frontage=field('nw-frontage-panel','Functional frontage','Choose an exterior face by index or enable map picking. Review entrance and access changes before applying.');
 const land=field('nw-land-panel','Land','Create an independent rectangle or reshape/split a selected eligible parcel. Coordinates are exact world metres.');
 const measure=field('nw-measure-panel','Measure','Read-only map surveying. Click points or measure selected objects; Escape exits targeting. Apply is not a survey command.');
 const protection=field('nw-protection-panel','Protections','Select an entity or relationship. Eligibility is guidance; rule and lock changes require exact review.');
 const recovery=make('details','nw-move-recovery');recovery.className='nw-road-panel';recovery.hidden=true;recovery.append(make('summary',null,'Movement recovery and clearance'));aside.insertBefore(recovery,advancedPanel);
 const recoveryFields=make('fieldset');recoveryFields.append(make('p',null,'Choose explicit movement authority. Clearance can retire eligible generated records; reconstruction is optional. Review every affected record.'));recovery.append(recoveryFields);
 const workspace=make('section','nw-workspace-panel');workspace.hidden=true;workspace.className='nw-road-panel';workspace.append(make('h3',null,'Workspace'));aside.insertBefore(workspace,advancedPanel);
 const chooser=make('select','nw-workspace-section'),label=make('label',null,'Workspace panel');label.append(chooser);workspace.append(label);
 for(const [value,title] of [['layers','Layers'],['preferences','Preferences'],['diagnostics','Diagnostics and recovery']]){const o=make('option',null,title);o.value=value;chooser.append(o);}
 const layers=field('nw-workspace-layers','Visible layers','Hidden layers are excluded from map picking, marquee and snap targets. Explicit selection reveals its layer.',workspace);
 const prefs=field('nw-workspace-preferences','Editor preferences','Save explicitly to remember bindings and current snap/nudge settings; edit authority is never saved.',workspace);
 const diagnostics=field('nw-workspace-diagnostics','Diagnostics and local recovery','Reports remain local; world data is excluded by default. Restore requires explicit replacement consent.',workspace);
 const displayLabel=make('label',null,'Display'),display=make('select','nw-display-mode');display.setAttribute('aria-label','Map display');
 for(const mode of NW_PRESENTATION_MODES){const option=make('option',null,mode[0].toUpperCase()+mode.slice(1));option.value=mode;display.append(option);}
 display.value='artistic';display.title='Artistic: current artwork. Hybrid: artwork and physical outlines. Physical: geometry without artwork. Session only.';
 displayLabel.append(display);get('nw-layer-settlement').closest('label').before(displayLabel);
 const groundLabel=make('label',null,'Ground detail'),ground=make('input','nw-ground-detail');ground.type='checkbox';ground.checked=true;ground.title='Procedural built-in terrain; turn off for the original technical appearance. Session only.';groundLabel.prepend(ground);displayLabel.after(groundLabel);
 const waterLabel=make('label',null,'Water detail'),water=make('input','nw-water-detail');water.type='checkbox';water.checked=true;water.title='Static built-in water and banks; imported water styles keep their original appearance. Session only.';waterLabel.prepend(water);groundLabel.after(waterLabel);
 const roadLabel=make('label',null,'Road detail'),road=make('input','nw-road-detail');road.type='checkbox';road.checked=true;road.title='Built-in stone roads, earth paths and bridge decks. Imported carrier styles retain their original appearance. Session only.';roadLabel.prepend(road);waterLabel.after(roadLabel);
 const roofFields=[];const roofField=(id,title,type,value,min,max,step)=>{const label=make('label',null,title),input=make('input',id);input.type=type;input.value=value;if(type==='checkbox')input.checked=true;if(min!==undefined)input.min=min;if(max!==undefined)input.max=max;if(step!==undefined)input.step=step;input.title='Display only; session settings are not stored in the city.';label.prepend(input);waterLabel.after(label);roofFields.push(id);return input;};
 roofField('nw-roof-detail','Building detail','checkbox','on');
 const profileLabel=make('label',null,'Roof profile'),profile=make('select','nw-roof-profile');for(const value of ['auto','flat','gabled','hipped']){const option=make('option',null,value[0].toUpperCase()+value.slice(1));option.value=value;profile.append(option);}profileLabel.append(profile);waterLabel.after(profileLabel);roofFields.push('nw-roof-profile');
 const materialLabel=make('label',null,'Roof material'),material=make('select','nw-roof-material');for(const value of ['auto','tile','slate','thatch','stone']){const option=make('option',null,value[0].toUpperCase()+value.slice(1));option.value=value;material.append(option);}materialLabel.append(material);waterLabel.after(materialLabel);roofFields.push('nw-roof-material');
 roofField('nw-roof-height','Visual height (m)','number','3',0,30,.5);roofField('nw-light-angle','Light direction (degrees)','number','135',0,360,1);roofField('nw-light-intensity','Light intensity','number','0.6',0,1,.1);roofField('nw-light-color','Light color','color','#fff1d0');roofField('nw-roof-shadows','Building shadows','checkbox','on');
 const previewLabel=make('label',null,'Temporary roof/light preview override'),previewToggle=make('input','nw-preview-architecture');previewToggle.type='checkbox';previewToggle.checked=false;previewLabel.prepend(previewToggle);waterLabel.after(previewLabel);const previewReset=make('button','nw-reset-preview-architecture','Reset temporary preview');previewReset.type='button';previewLabel.after(previewReset);
 const scatterLabel=make('label',null,'Vegetation and props'),scatter=make('input','nw-scatter-detail');scatter.type='checkbox';scatter.checked=true;scatter.title='Display visual distributions; hiding them does not remove saved sources.';scatterLabel.prepend(scatter);waterLabel.after(scatterLabel);
 const rows=[
  [workspace,['nw-display-mode','nw-ground-detail','nw-water-detail','nw-road-detail','nw-scatter-detail','nw-preview-architecture','nw-reset-preview-architecture',...roofFields]],
  [frontage,['nw-frontage-current','nw-frontage-pick','nw-frontage-edge','nw-frontage-preview']],
  [land,['nw-land-operation','nw-land-load','nw-land-minx','nw-land-miny','nw-land-maxx','nw-land-maxy','nw-land-axis','nw-land-cut','nw-land-preview']],
  [measure,['nw-surveyor']],
  [protection,['nw-policy-target','nw-policy-actor','nw-policy-action','nw-policy-result','nw-policy-decision','nw-policy-rule','nw-policy-aspect','nw-policy-enabled','nw-policy-lock']],
  [recoveryFields,['nw-unified','nw-adaptive','nw-reconstruct','nw-access-repair']],
  [layers,['nw-layer-settlement','nw-layer-region','nw-layer-parcel','nw-layer-building','nw-layer-road','nw-layer-accessPath','nw-layer-junction','nw-layers-all']],
  [prefs,['nw-preferences','nw-transform-guides','nw-pref-help','nw-pref-nudge-help','nw-pref-axis-help']],
  [diagnostics,['nw-report-download','nw-facts']]
 ];
 const style=make('style');style.textContent=`
 #nw-workspace-panel[hidden],#nw-move-recovery[hidden]{display:none!important}
 #nw-workspace-panel fieldset,#nw-move-recovery fieldset{min-width:0}
 .nw-road-panel input[type=checkbox]{width:auto}
 #nw-workspace-panel select{width:100%;box-sizing:border-box}
 #nw-workspace-panel pre{max-height:180px;overflow:auto}
 `;doc.head.append(style);
 let compact=null;
 function borrow(){for(const [parent,ids] of rows)for(const id of ids){let entry=homes.get(id);if(!entry){const e=get(id),node=id==='nw-report-download'?e.closest('details'):e.closest('label')||e,mark=doc.createComment('Workspace home: '+id);node.before(mark);entry={node,mark};homes.set(id,entry);}if(entry.node.tagName==='DETAILS'){entry.open=entry.node.open;entry.node.open=true;}parent.append(entry.node);}}
 function restore(){for(const {node,mark,open} of homes.values()){mark.after(node);if(open!==undefined)node.open=open;}}
 function selectPanel(){layers.hidden=chooser.value!=='layers';prefs.hidden=chooser.value!=='preferences';diagnostics.hidden=chooser.value!=='diagnostics';}
 chooser.addEventListener('change',selectPanel);selectPanel();
 const allowed=(tool,{count=0,frontage=false}={})=>tool==='frontage'?frontage:tool==='land'?count<=1:tool==='protections'?count===1:true;
 return Object.freeze({allowed,
  render(tool,{advanced=false,busy=false,count=0,frontage:eligible=false}={}){
   if(compact!==!advanced){if(advanced)restore();else borrow();compact=!advanced;}
   frontage.hidden=advanced||tool!=='frontage';land.hidden=advanced||tool!=='land';measure.hidden=advanced||tool!=='measure';protection.hidden=advanced||tool!=='protections';
   recovery.hidden=advanced||!['select','move'].includes(tool);workspace.hidden=advanced||tool!=='workspace';
   frontage.disabled=busy||!eligible;land.disabled=busy||count>1;measure.disabled=busy;protection.disabled=busy||count!==1;
   recoveryFields.disabled=busy;layers.disabled=prefs.disabled=diagnostics.disabled=busy;chooser.disabled=busy;
  }
 });
}

// Shared presentation commands. Availability is guidance, never Apply authority.
export function nwCreateEditorCommands({context,definitions,onRefused=()=>{}}){
 const entries=new Map();
 for(const d of definitions){if(!d.id||entries.has(d.id)||typeof d.run!=='function')throw Error('Invalid editor command');entries.set(d.id,d);}
 const stamp=c=>JSON.stringify([c.session,c.revision,c.ids]);
 function describe(id,c=context()){
  const d=entries.get(id);if(!d)return null;
  const visible=d.visible?!!d.visible(c):true;
  const reason=c.gesture?'Finish the current gesture':c.review&&!(typeof d.reviewSafe==='function'?d.reviewSafe(c):d.reviewSafe)?'Apply or cancel this edit first':d.reason?.(c)||'';
  return Object.freeze({id,label:d.label,visible,enabled:visible&&!reason,reason});
 }
 return Object.freeze({ids:Object.freeze([...entries.keys()]),describe,token:()=>stamp(context()),
  run(id,expected=null){
   const c=context();if(expected!==null&&expected!==stamp(c)){onRefused('Selection or world changed; reopen commands');return false;}
   const action=describe(id,c);if(!action||!action.enabled){onRefused(action?.reason||'Command unavailable');return false;}
   entries.get(id).run(c);return true;
  }
 });
}

export function nwCreateCommandButtons(doc,parent,prefix,commands,run){
 const buttons=[];
 for(const id of commands.ids){
  if((id.startsWith('insert-')||['select-overlap','add-overlap','vertex-insert-context','add-hole-context','add-part-context','split-road-context'].includes(id))&&prefix!=='nw-context-')continue;
  let button=doc.getElementById(prefix+id);
  if(!button){button=doc.createElement('button');button.id=prefix+id;}
  parent.append(button);
  button.dataset.command=id;button.addEventListener('click',()=>run(id));buttons.push(button);
 }
 const reasons=doc.createElement('p');reasons.id=prefix+'reasons';reasons.className='nw-command-reasons';parent.append(reasons);
 return Object.freeze({buttons,
  refresh(){
   const unavailable=[];
   for(const button of buttons){
    const a=commands.describe(button.dataset.command);button.hidden=!a.visible;button.disabled=!a.enabled;button.textContent=a.label;button.title=a.reason||a.label;
    button.setAttribute('aria-describedby',reasons.id);
    if(a.visible&&!a.enabled)unavailable.push(a.label+': '+a.reason);
   }
   const text=unavailable.join(' · ');if(reasons.textContent!==text)reasons.textContent=text;reasons.hidden=!text;
  }
 });
}

export function nwCreateCommandMenu(doc,win){
 const menu=doc.getElementById('nw-context-menu'),canvas=doc.getElementById('nw-map');let commands=null,surface=null,token=null,insertToggle=null,insertGroup=null;
 const close=()=>{menu.hidden=true;token=null;if(insertGroup){insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');}};
 const enabledButtons=()=>[...(insertToggle&&!insertToggle.hidden&&!insertToggle.disabled?[insertToggle]:[]),...surface.buttons.filter(b=>!b.hidden&&!b.disabled&&(!b.dataset.command.startsWith('insert-')||!insertGroup?.hidden))];
 function focus(index){const enabled=enabledButtons();if(!enabled.length)return;for(const b of [...surface.buttons,insertToggle].filter(Boolean))b.tabIndex=-1;const b=enabled[(index+enabled.length)%enabled.length];b.tabIndex=0;b.focus({preventScroll:true});
  // Keep keyboard navigation inside the menu's own scrollport. Moving focus
  // must reveal the command without scrolling the document or city canvas.
  const item=b.getBoundingClientRect(),frame=menu.getBoundingClientRect(),top=frame.top+menu.clientTop,bottom=top+menu.clientHeight;
  if(item.top<top)menu.scrollTop-=Math.ceil(top-item.top);
  else if(item.bottom>bottom)menu.scrollTop+=Math.ceil(item.bottom-bottom);
 }
 menu.setAttribute('role','menu');
 menu.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();canvas.focus({preventScroll:true});return;}
  if(e.key==='ArrowRight'&&doc.activeElement===insertToggle&&!insertToggle.disabled){e.preventDefault();insertToggle.click();return;}
  if(e.key==='ArrowLeft'&&insertGroup?.contains(doc.activeElement)){e.preventDefault();insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');insertToggle.focus();return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();e.stopPropagation();const enabled=enabledButtons(),i=enabled.indexOf(doc.activeElement);
  focus(e.key==='Home'?0:e.key==='End'?enabled.length-1:i+(e.key==='ArrowDown'?1:-1));
 });
 return Object.freeze({close,
  connect(registry){commands=registry;surface=nwCreateCommandButtons(doc,menu,'nw-context-',commands,id=>{const expected=token;close();canvas.focus({preventScroll:true});commands.run(id,expected);});for(const b of surface.buttons)b.setAttribute('role','menuitem');
    insertToggle=doc.createElement('button');insertToggle.id='nw-context-insert';insertToggle.textContent='Insert ▸';insertToggle.setAttribute('role','menuitem');insertToggle.setAttribute('aria-haspopup','menu');insertToggle.setAttribute('aria-expanded','false');
    insertGroup=doc.createElement('div');insertGroup.id='nw-context-insert-submenu';insertGroup.setAttribute('role','menu');insertGroup.setAttribute('aria-label','Insert');insertGroup.hidden=true;insertGroup.style.paddingLeft='12px';
    for(const b of surface.buttons.filter(b=>b.dataset.command.startsWith('insert-')))insertGroup.append(b);
    menu.prepend(insertToggle,insertGroup);insertToggle.addEventListener('click',()=>{if(insertToggle.disabled)return;insertGroup.hidden=!insertGroup.hidden;insertToggle.setAttribute('aria-expanded',String(!insertGroup.hidden));if(!insertGroup.hidden){const item=surface.buttons.find(b=>b.dataset.command.startsWith('insert-')&&!b.hidden&&!b.disabled);if(item)item.focus({preventScroll:true});}});
   },
  open(x,y){if(!commands)return;token=commands.token();surface.refresh();insertGroup.hidden=true;insertToggle.setAttribute('aria-expanded','false');const items=surface.buttons.filter(b=>b.dataset.command.startsWith('insert-'));insertToggle.hidden=!items.some(b=>!b.hidden);insertToggle.disabled=!items.some(b=>!b.hidden&&!b.disabled);menu.style.maxHeight=Math.max(80,win.innerHeight-12)+'px';menu.style.overflowY='auto';menu.hidden=false;const r=menu.getBoundingClientRect();menu.style.left=Math.max(4,Math.min(x,win.innerWidth-r.width-4))+'px';menu.style.top=Math.max(4,Math.min(y,win.innerHeight-r.height-4))+'px';focus(0);}
 });
}

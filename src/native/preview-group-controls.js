// R7: session selection and atomic group-operation presentation.
// Keep canonical controls and their existing public API handlers.
export function nwCreateGroupControls(doc,aside,advancedPanel){
 const get=id=>doc.getElementById(id),homes=new Map();
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 const panel=make('section','nw-group-panel');panel.hidden=true;panel.className='nw-road-panel';panel.append(make('h3',null,'Selection and groups'));
 const help=make('p',null,'Shift + click toggles objects. Shift + drag adds enclosed objects; use Find or filter selection for object kinds. Move, Rotate and Scale operate on the selected group when eligible.');panel.append(help);aside.insertBefore(panel,advancedPanel);
 function fields(id,title,help){const box=make('fieldset',id);box.append(make('legend',null,title),make('p',null,help));panel.append(box);return box;}
 const selection=fields('nw-group-selection-panel','Bulk selection','Uses current kind, origin and visible layers. Select all replaces the selection; Invert toggles matching objects.');
 const saved=fields('nw-group-saved-panel','Saved selections','Session-only named selections. Recall skips missing members; undo can restore them.');
 const formation=fields('nw-group-formation-panel','Arrange footprints','Align 2–12 parcels/buildings; distribute 3–12. All changes are reviewed together.');
 const replication=fields('nw-group-replication-panel','Copy, duplicate and mirror','Supports 1–8 parcels, buildings, regions or settlements. Only selected objects are copied. Selected parent/child links are remapped to copies; unselected members stay with originals and unselected parents remain linked. Copy remains reusable across unrelated edits in this city session. Changed or missing sources require recopy or undo. Ctrl/Cmd+C copies, Ctrl/Cmd+V positions on the map, Ctrl/Cmd+Shift+V previews numeric offsets. Click or E reviews, E applies.');
 const guidance=make('p','nw-group-availability');guidance.setAttribute('role','status');panel.insertBefore(guidance,formation);
 const rows=[
  [selection,['nw-origin-filter','nw-select-all','nw-select-invert']],
  [saved,['nw-group-name','nw-group-save','nw-saved-groups','nw-group-recall','nw-group-delete']],
  [formation,['nw-formation-mode','nw-formation-preview']],
  [replication,['nw-copy-dx','nw-copy-dy','nw-copy-mode','nw-copy','nw-paste-map','nw-paste','nw-duplicate','nw-clipboard-status','nw-mirror-x','nw-mirror-y']]
 ];
 const style=make('style');style.textContent=`
 #nw-group-panel fieldset{min-width:0;border:1px solid #d5dccd;border-radius:5px;padding:8px;margin:9px 0}
 #nw-group-panel fieldset legend{font-size:12px;font-weight:600}
 #nw-group-panel label{display:grid;gap:4px;margin:6px 0}
 #nw-group-panel input,#nw-group-panel select{width:100%;min-width:0;box-sizing:border-box}
 #nw-group-panel button{margin:3px 3px 3px 0}
 #nw-group-availability{font-size:12px;color:#795330;overflow-wrap:anywhere}
 `;doc.head.append(style);
 let compact=null;
 function borrow(){for(const [parent,ids] of rows)for(const id of ids){let entry=homes.get(id);if(!entry){const e=get(id),node=e.closest('label')||e,mark=doc.createComment('Group control home: '+id);node.before(mark);entry={node,mark};homes.set(id,entry);}parent.append(entry.node);}}
 function restore(){for(const {node,mark} of homes.values())mark.after(node);}
 return Object.freeze({
  render(tool,{advanced=false,busy=false,count=0,areaCount=0,replicationCount=0,movable=false}){
   if(compact!==!advanced){if(advanced)restore();else borrow();compact=!advanced;}
   panel.hidden=advanced||tool!=='groups';
   selection.disabled=saved.disabled=formation.disabled=replication.disabled=busy;
   const area=count>0&&areaCount===count;
   const message=!count?'Select objects first. Saved groups and bulk selection remain available.':
    !area?(replicationCount===count&&count<=8?'Area and selected hierarchy replication available; unselected members remain with originals. Formation and in-place mirror are unavailable.':movable?'Mixed/network selection: Move or Rotate if eligible. Formation and replication are unavailable.':'Selection includes an unsupported transform root or exceeds replication limits.'):
    count===1?'One area: use Copy or Duplicate, or select another area for group formation.':
    count>12?'Formation supports at most 12 areas; replication at most 8. Group transforms remain subject to their own limits.':
    count>8?'Formation available; replication supports at most 8 areas.':
    count===2?'Two areas: alignment available; distribution requires a third.':'Area group: formation and replication available, subject to validation.';
   if(guidance.textContent!==message)guidance.textContent=message;
  }
 });
}

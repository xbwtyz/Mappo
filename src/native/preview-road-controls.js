// R5 presentation only. Move the canonical controls, never copy their IDs,
// listeners, requests or authority. The advanced workspace keeps its homes.
export function nwCreateRoadControls(doc,aside,advancedPanel){
 const get=id=>doc.getElementById(id),homes=new Map();
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 const create=make('fieldset','nw-road-create-panel'),shape=make('fieldset','nw-road-shape-panel');
 for(const [panel,label] of [[create,'Create road network'],[shape,'Shape selected road']]){
  panel.className='nw-road-panel';panel.hidden=true;panel.append(make('legend',null,label));aside.insertBefore(panel,advancedPanel);
 }
 const section=(panel,label,help)=>{const e=make('section');e.append(make('h3',null,label),make('p',null,help));panel.append(e);return e;};
 const junction=section(create,'1. Junction coordinates','Create a junction at exact world coordinates (metres), then review and apply it.');
 const connection=section(create,'2. Connect junctions','Choose two existing junctions and a width. This creates an ordinary straight road; crossings and welding remain in Advanced tools.');
 const width=section(shape,'Width','Change the selected road width in metres. Access and dependent changes require review.');
 const points=section(shape,'Control points','Endpoints are fixed junctions. Choose Insert on edge / segment and click a segment, or use its indexed control. Choose Control points to drag, move or delete interior points. Whole road segments cannot be dragged in this mode.');
 const numeric=make('details','nw-road-numeric');numeric.append(make('summary',null,'Exact interior coordinates'),make('p',null,'One x, y pair per line in metres. Blank makes a straight road. Junction endpoints are not included.'));shape.append(numeric);
 const groups=[
  [junction,['nw-junction-x','nw-junction-y','nw-junction-create']],
  [connection,['nw-road-start','nw-road-end','nw-road-width','nw-road-create']],
  [width,['nw-road-edit-width','nw-road-width-preview']],
  [points,['nw-vertex-mode','nw-vertex-count','nw-vertex-index','nw-vertex-dx','nw-vertex-dy','nw-vertex-fraction','nw-vertex-move','nw-vertex-insert','nw-vertex-delete']],
  [numeric,['nw-road-interior','nw-road-reshape']]
 ];
 const style=make('style');style.textContent=`
 .nw-road-panel[hidden]{display:none!important}.nw-road-panel{min-width:0;margin:12px 0;padding:10px;border:1px solid #b8c0ac;border-radius:6px;font-size:12px}
 .nw-road-panel legend{font-weight:700}.nw-road-panel h3{font-size:13px;margin:8px 0 4px}
 .nw-road-panel section+section,.nw-road-panel details{border-top:1px solid #d5dccd;margin-top:10px;padding-top:5px}
 .nw-road-panel label{display:grid;gap:4px;margin:6px 0}.nw-road-panel input,.nw-road-panel select,.nw-road-panel textarea{width:100%;box-sizing:border-box;min-width:0}
 .nw-road-panel button{margin:3px 3px 3px 0}.nw-road-panel:disabled{opacity:.8}
 `;doc.head.append(style);
 let compact=null;
 function borrow(){
  for(const [parent,ids] of groups)for(const id of ids){
   let entry=homes.get(id);if(!entry){const e=get(id),node=e.closest('label')||e,mark=doc.createComment('Road control home: '+id);node.before(mark);entry={node,mark};homes.set(id,entry);}
   parent.append(entry.node);
  }
 }
 function restore(){for(const {node,mark} of homes.values())mark.after(node);}
 function allowed(tool,kind,count){return tool==='road-shape'?kind==='road':tool==='road-create'?count<=1:true;}
 return Object.freeze({allowed,
  render(tool,{advanced=false,busy=false,kind,count}){
   if(compact!==!advanced){if(advanced)restore();else borrow();compact=!advanced;}
   create.hidden=advanced||tool!=='road-create';shape.hidden=advanced||tool!=='road-shape';
   create.disabled=busy||count>1;shape.disabled=busy||kind!=='road';
   const edges=get('nw-vertex-mode').querySelector('option[value="edges"]');
   edges.disabled=!advanced&&tool==='road-shape';
  }
 });
}

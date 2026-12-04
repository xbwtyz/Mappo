// R5/R6 presentation only. Move the canonical controls, never copy their IDs,
// listeners, requests or authority. The advanced workspace keeps its homes.
export function nwCreateRoadControls(doc,aside,advancedPanel){
 const get=id=>doc.getElementById(id),homes=new Map();
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 const create=make('fieldset','nw-road-create-panel'),shape=make('fieldset','nw-road-shape-panel'),topology=make('fieldset','nw-road-topology-panel'),vertices=make('fieldset','nw-vertices-panel');
 for(const [panel,label] of [[create,'Create road network'],[shape,'Shape selected road'],[topology,'Road and junction topology'],[vertices,'Area and access-path vertices']]){
  panel.className='nw-road-panel';panel.hidden=true;panel.append(make('legend',null,label));aside.insertBefore(panel,advancedPanel);
 }
 const section=(panel,label,help)=>{const e=make('section');e.append(make('h3',null,label),make('p',null,help));panel.append(e);return e;};
 const junction=section(create,'1. Junction coordinates','Create a junction at exact world coordinates (metres), then review and apply it.');
 const connection=section(create,'2. Connect junctions','Choose two existing junctions and a width. This creates an ordinary straight road. For a crossing or weld, choose Topology.');
 const width=section(shape,'Width','Change the selected road width in metres. Access and dependent changes require review.');
 const points=section(shape,'Control points','Endpoints are fixed junctions. Choose Insert on edge / segment and click a segment, or use its indexed control. Choose Control points to drag, move or delete interior points. Whole road segments cannot be dragged in this mode.');
 const numeric=make('details','nw-road-numeric');numeric.append(make('summary',null,'Exact interior coordinates'),make('p',null,'One x, y pair per line in metres. Blank makes a straight road. Junction endpoints are not included.'));shape.append(numeric);
 const split=section(topology,'Split selected road','Enter distance from the road start along its path (metres). The existing engine decides whether this split and its dependent changes are supported.');
 const crossing=section(topology,'Create straight crossing','Selected road is the crossing target. Choose two existing junctions and a width for the new road. Only the existing bounded straight crossing is supported; proximity alone never connects roads.');
 const crossFields=make('div','nw-topology-crossing-fields');crossing.append(crossFields);
 const merge=section(topology,'Merge through selected junction','Requires exactly two compatible incident roads; geometry, permissions and access are checked by the engine. Review which junction and road retire.');
 const weld=section(topology,'Weld selected junction','Drag a selected junction onto a distinct visible destination in coordinated movement mode, or arm Weld and click the destination. Release reviews the weld; Apply retains the destination and reconnects source roads. Served-road and other unsupported cases may refuse.');
 const shared=['nw-road-start','nw-road-end','nw-road-width'];
 const vertexIds=['nw-vertex-mode','nw-vertex-count','nw-vertex-index','nw-vertex-dx','nw-vertex-dy','nw-vertex-fraction','nw-vertex-move','nw-vertex-insert','nw-vertex-delete'];
 vertices.append(make('p',null,'Areas support point and edge movement; paths support interior points and insertion on segments. Path endpoints stay fixed. Shift toggles points while in point mode. Use the replacement frontage field only for eligible building edits.'));
 const areaFields=make('div','nw-area-vertex-fields');vertices.append(areaFields);
 const groups=[
  [junction,['nw-junction-x','nw-junction-y','nw-junction-create']],
  [connection,['nw-road-start','nw-road-end','nw-road-width','nw-road-create']],
  [width,['nw-road-edit-width','nw-road-width-preview']],
  [points,vertexIds],
  [vertices,['nw-vertex-replacement']],
  [numeric,['nw-road-interior','nw-road-reshape']],
  [split,['nw-road-split-distance','nw-road-split']],
  [crossing,['nw-road-crossroads']],
  [merge,['nw-road-merge']],
  [weld,['nw-junction-weld','nw-weld-hint']]
 ];
 const style=make('style');style.textContent=`
 .nw-road-panel[hidden],.nw-road-panel section[hidden]{display:none!important}.nw-road-panel{min-width:0;margin:12px 0;padding:10px;border:1px solid #b8c0ac;border-radius:6px;font-size:12px}
 .nw-road-panel legend{font-weight:700}.nw-road-panel h3{font-size:13px;margin:8px 0 4px}
 .nw-road-panel section+section,.nw-road-panel details{border-top:1px solid #d5dccd;margin-top:10px;padding-top:5px}
 .nw-road-panel label{display:grid;gap:4px;margin:6px 0}.nw-road-panel input,.nw-road-panel select,.nw-road-panel textarea{width:100%;box-sizing:border-box;min-width:0}
 .nw-road-panel button{margin:3px 3px 3px 0}.nw-road-panel:disabled{opacity:.8}
 `;doc.head.append(style);
 let compact=null,sharedAt=null,vertexAt=null;
 function borrow(){
  for(const [parent,ids] of groups)for(const id of ids){
   let entry=homes.get(id);if(!entry){const e=get(id),node=e.closest('label')||e,mark=doc.createComment('Road control home: '+id);node.before(mark);entry={node,mark};homes.set(id,entry);}
   parent.append(entry.node);
  }
 }
 function restore(){for(const {node,mark} of homes.values())mark.after(node);sharedAt=null;vertexAt=null;}
 function routeVertices(parent){if(vertexAt===parent)return;for(const id of vertexIds)parent.append(homes.get(id).node);vertexAt=parent;}
 function routeShared(parent){if(sharedAt===parent)return;for(const id of shared){const node=homes.get(id).node;if(parent===connection)parent.insertBefore(node,get('nw-road-create'));else parent.append(node);}sharedAt=parent;}
 function allowed(tool,kind,count){return tool==='road-shape'?kind==='road':tool==='road-create'?count<=1:tool==='road-topology'?['road','junction'].includes(kind):tool==='vertices'?['parcel','building','accessPath','region','settlement'].includes(kind):true;}
 return Object.freeze({allowed,
  render(tool,{advanced=false,busy=false,kind,count}){
   if(compact!==!advanced){if(advanced)restore();else borrow();compact=!advanced;}
   create.hidden=advanced||tool!=='road-create';shape.hidden=advanced||tool!=='road-shape';
   create.disabled=busy||count>1;shape.disabled=busy||kind!=='road';
   topology.hidden=advanced||tool!=='road-topology';topology.disabled=busy||!['road','junction'].includes(kind);
   split.hidden=crossing.hidden=kind!=='road';merge.hidden=weld.hidden=kind!=='junction';
   if(!advanced)routeShared(tool==='road-topology'&&kind==='road'?crossFields:connection);
   vertices.hidden=advanced||tool!=='vertices';vertices.disabled=busy||!['parcel','building','accessPath','region','settlement'].includes(kind);
   if(!advanced)routeVertices(tool==='vertices'?areaFields:points);
   const edges=get('nw-vertex-mode').querySelector('option[value="edges"]');
   edges.disabled=!advanced&&(tool==='road-shape'||tool==='vertices'&&kind==='accessPath');
  }
 });
}

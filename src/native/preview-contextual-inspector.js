import {nwCreateCommandButtons} from './preview-editor-commands.js';
// Read-only projection of accepted selection data. Numeric edits stay in tools.
export function nwInspectorFacts(info,roots,world){
 const number=n=>Number(n.toFixed(3)).toString(),point=p=>number(p.x)+', '+number(p.y)+' m';
 if(!info){if(!roots.length)return [['Selection','Click an object on the map']];const counts=new Map();for(const e of roots)counts.set(e.kind,(counts.get(e.kind)||0)+1);return [['Selection',roots.length+' objects'],['Kinds',[...counts].map(([k,n])=>n+' '+k).join(' · ')]];}
 const g=info.geometry,p=info.payload,rows=[['Type',info.kind],['Origin',info.origin]];
 if(g.position)rows.push(['Position',point(g.position)]);
 if(g.transform)rows.push(['Position',point(g.transform)],['Rotation',number(g.transform.rotation*180/Math.PI)+'°']);
 if(info.kind==='road')rows.push(['Width',number(p.width)+' m'],['Interior controls',String(g.interior.length)],['Endpoints','2 junctions']);
 if(info.kind==='junction')rows.push(['Incident roads',String(world.entities.filter(e=>e.kind==='road'&&(e.payload.startId===info.id||e.payload.endId===info.id)).length)]);
 if(g.polygons)rows.push(['Footprint',g.polygons.length+' part(s) · '+g.polygons.reduce((n,q)=>n+q.outer.length,0)+' exterior vertices']);
 if(info.kind==='waterBody')rows.push(['Water type',p.waterKind],['Name',p.name]);
 if(p.height!==undefined)rows.push(['Height',number(p.height)+' m']);
 if(p.functionalClass)rows.push(['Function',p.functionalClass]);
 rows.push(['Relationships',String(info.relations.length)],['Direct locks',info.locks.length?info.locks.join(', '):'None']);
 return rows;
}

export function nwCreateContextualInspector(doc,{aside,details}){
 const make=(tag,id,text)=>{const e=doc.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;return e;};
 const facts=make('dl','nw-selection-properties'),actions=make('section','nw-selection-actions');actions.setAttribute('aria-label','Selection commands');
 const primary=make('div','nw-primary-commands'),more=make('details','nw-more-commands'),secondary=make('div','nw-secondary-commands');
 more.append(make('summary',null,'More commands'),secondary);actions.append(primary,more);
 const primaryIds=new Set(['vertices','frontage','road-shape','road-topology','focus','copy','stamp','duplicate','retire']);
 const picker=make('details','nw-selection-picker');picker.append(make('summary',null,'Find or filter selection'));
 for(const id of ['nw-kind','nw-entity']){const e=doc.getElementById(id);picker.append(e.closest('label')||e);}
 const clear=doc.getElementById('nw-clear');picker.append(clear);
 const id=doc.getElementById('nw-selected-id');details.insertBefore(id,details.children[1]||null);
 aside.insertBefore(facts,details);aside.insertBefore(actions,details);aside.insertBefore(picker,details);
 let surface=null,priorInfo=null,priorWorld=null,priorRoots=null,advanced=null;
 const style=make('style');style.textContent=`
 #nw-selection-properties{display:grid;grid-template-columns:1fr 1.3fr;gap:6px;font-size:12px;margin:12px 0}
 #nw-selection-properties dt{font-weight:600;color:#566255}#nw-selection-properties dd{margin:0;overflow-wrap:anywhere}
 #nw-selection-actions{display:grid;gap:6px;margin:10px 0}
 #nw-primary-commands,#nw-secondary-commands{display:flex;flex-wrap:wrap;gap:5px}
 #nw-more-commands{border-top:1px solid #d5dccd}
 #nw-more-commands[hidden],#nw-primary-commands[hidden]{display:none!important}
 #nw-more-commands summary{font-size:12px;color:#566255}
 #nw-selection-actions .nw-command-reasons{margin:4px 0}
 .nw-command-reasons{font-size:11px;color:#795330;line-height:1.4;overflow-wrap:anywhere}
 #nw-context-menu button[hidden],#nw-selection-actions button[hidden]{display:none!important}
 #nw-context-menu .nw-command-reasons{max-width:300px;padding:5px;margin:3px}
 #nw-selection-picker{border-top:1px solid #d5dccd;margin-top:10px}#nw-selection-picker label{margin:7px 0}
 `;doc.head.append(style);
 return Object.freeze({
  connect(commands){
   surface=nwCreateCommandButtons(doc,actions,'nw-inspector-',commands,id=>commands.run(id));
   for(const button of surface.buttons)(primaryIds.has(button.dataset.command)?primary:secondary).append(button);
  },
  render(info,roots,world,isAdvanced){
   if(priorInfo!==info||priorRoots!==roots||priorWorld!==world){
    facts.replaceChildren();for(const [label,value] of nwInspectorFacts(info,roots,world))facts.append(make('dt',null,label),make('dd',null,value));
    priorInfo=info;priorRoots=roots;priorWorld=world;
   }
   if(advanced!==isAdvanced){picker.open=isAdvanced;details.open=isAdvanced;advanced=isAdvanced;}
   surface?.refresh();
   primary.hidden=!Array.from(primary.children).some(b=>!b.hidden);
   more.hidden=!Array.from(secondary.children).some(b=>!b.hidden);
  }
 });
}

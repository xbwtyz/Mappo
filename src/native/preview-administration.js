// RE-16/17: presentation-only selection administration. Never supply a
// filtered project to an engine, validator, authority resolver or archive.
import {NwDiagnosticError} from './world-diagnostic.js';
import {NW_INSPECT_KINDS} from './preview-inspection.js';
import {nwFitCamera} from './preview-renderer.js';
export const NW_ADMIN_LAYERS=Object.freeze(NW_INSPECT_KINDS.slice(1));
export const NW_ADMIN_GROUP_LIMIT=32;
function nwAdminFail(s){throw new NwDiagnosticError('INVALID_INPUT','Royal administration: '+s,{},'inspection');}
export function nwAdminLayerPlan(plan,hidden){
 if(!hidden.size)return plan;
 return {...plan,areas:plan.areas.filter(a=>!hidden.has(a.kind)),roads:hidden.has('road')?[]:plan.roads,paths:plan.paths.filter(p=>!hidden.has(p.kind==='bridgeSpan'?'bridgeSpan':'accessPath')),junctions:hidden.has('junction')?[]:plan.junctions};
}
export function nwAdminFilter(project,hidden,kind='auto',origin='all'){
 if(!NW_INSPECT_KINDS.includes(kind)||!['all','generated','authored','imported','duplicated','reconstructed'].includes(origin))nwAdminFail('invalid selection filter');
 const allowed=new Set();
 for(const e of project.world.entities)if(!hidden.has(e.kind)&&(kind==='auto'||kind===e.kind)&&(origin==='all'||origin===e.origin))allowed.add(e.id);
 return allowed;
}
export function nwAdminBulk(project,hidden,kind,origin,selected,invert=false){
 const allowed=nwAdminFilter(project,hidden,kind,origin),prior=new Set(selected);
 // Automatic bulk selection matches automatic marquee, excluding
 // administrative containers and dependent access paths.
 const editable=new Set(['parcel','building','road','junction']);
 return project.world.entities.filter(e=>allowed.has(e.id)&&(kind!=='auto'||editable.has(e.kind))&&(!invert||!prior.has(e.id))).map(e=>e.id).sort();
}
export function nwAdminRelated(project,ids){
 const entities=new Set(project.world.entities.map(e=>e.id)),roots=new Set(ids.filter(id=>entities.has(id))),result=new Set(roots);
 // One-hop typed relationships and explicit road endpoints, never spatial
 // inference or transitive expansion. Relation IDs are not selection roots.
 for(const r of project.world.relations){if(roots.has(r.sourceId)&&entities.has(r.targetId))result.add(r.targetId);if(roots.has(r.targetId)&&entities.has(r.sourceId))result.add(r.sourceId);}
 for(const e of project.world.entities)if(e.kind==='road'){
  if(roots.has(e.id)){result.add(e.payload.startId);result.add(e.payload.endId);}
  if(roots.has(e.payload.startId)||roots.has(e.payload.endId))result.add(e.id);
 }
 return [...result].sort();
}
export function nwAdminFocus(plan,ids,width,height,reviewPlan=null){
 // Focus the geometry currently displayed by Review. A retirement can omit
 // a selected root: keep its accepted geometry as a navigation fallback.
 // This presentation overlay never enters an edit, validator or archive.
 if(reviewPlan){
  const overlay={};
  for(const key of ['areas','roads','paths','junctions']){
   const visible=new Set(reviewPlan[key].map(row=>row.id));
   overlay[key]=[...reviewPlan[key],...plan[key].filter(row=>!visible.has(row.id))];
  }
  plan=overlay;
 }
 const targets=new Set(ids);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 function add(p,pad=0){minX=Math.min(minX,p.x-pad);minY=Math.min(minY,p.y-pad);maxX=Math.max(maxX,p.x+pad);maxY=Math.max(maxY,p.y+pad);}
 for(const a of plan.areas)if(targets.has(a.id))for(const p of a.polygons)for(const v of p.outer)add(v);
 for(const rows of [plan.roads,plan.paths])for(const a of rows)if(targets.has(a.id))for(const p of a.points)add(p,a.width/2);
 for(const j of plan.junctions)if(targets.has(j.id))add(j.position);
 if(!Number.isFinite(minX))return null;
 const x=(minX+maxX)/2,y=(minY+maxY)/2,rx=Math.max(6,(maxX-minX)/2),ry=Math.max(6,(maxY-minY)/2);
 return nwFitCamera({minX:x-rx,maxX:x+rx,minY:y-ry,maxY:y+ry},width,height);
}
export function nwCreateSavedGroups(){
 let session=null;const groups=new Map();
 function adopt(next){if(next!==session){session=next;groups.clear();}}
 function nameOf(name){if(typeof name!=='string')nwAdminFail('invalid group name');const n=name.trim();if(!n||n.length>64||/[\u0000-\u001f\u007f]/.test(n))nwAdminFail('group name must contain 1–64 printable characters');return n;}
 function save(name,ids,existing){const n=nameOf(name),set=new Set(ids.filter(id=>existing.has(id)));if(!set.size)nwAdminFail('select objects first');if(!groups.has(n)&&groups.size>=NW_ADMIN_GROUP_LIMIT)nwAdminFail('maximum 32 groups');if(groups.has(n))nwAdminFail('group already exists; delete it first');groups.set(n,Object.freeze([...set].sort()));return n;}
 function recall(name,existing){const ids=groups.get(name);if(!ids)return [];return ids.filter(id=>existing.has(id));}
 function list(existing){return [...groups].map(([name,ids])=>({name,count:ids.length,available:ids.filter(id=>existing.has(id)).length}));}
 return Object.freeze({adopt,save,recall,list,remove:name=>groups.delete(name)});
}

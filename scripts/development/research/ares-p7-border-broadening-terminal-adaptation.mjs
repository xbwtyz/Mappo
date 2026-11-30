// U4-A: individual, same physical terminal road parcel proposals only.
import {terminalFrontageGeometry} from './ares-p7-border-broadening-terminal-frontage.mjs';
import {urbanPhysicalEdges,urbanParcelClear} from './ares-p7-border-broadening-urban-renewal.mjs';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {shapeWellFormed,shapeContained} from '../../../src/core/building-validation.js';
import {larePlotAdjacency,verifyLarePlotDeformation} from '../../../src/core/reconciliation-plots.js';
import {LareBudgetExceeded,LARE_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK} from '../../../src/core/placement.js';
const eps=1e-6, charge=(b,n)=>b.spend(Math.max(1,n));
const dot=(p,o,t)=>(p.x-o.x)*t.x+(p.y-o.y)*t.y;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// Positive affine map; maintain frontage direction and avoid reflection.
// Match existing P6 width/depth scales, never change physical road identity.
export function* terminalParcelMaps(boundary,a,z,kind){
 const f=boundary[0],g=boundary[1],w=Math.hypot(g.x-f.x,g.y-f.y),len=Math.hypot(z.x-a.x,z.y-a.y);
 if(!(w>eps&&len>eps&&Object.hasOwn(STREET_WIDTHS,kind)))return;
 const old={x:(g.x-f.x)/w,y:(g.y-f.y)/w},on={x:-old.y,y:old.x};
 let t={x:(z.x-a.x)/len,y:(z.y-a.y)/len};
 if(old.x*t.x+old.y*t.y<0){[a,z]=[z,a];t={x:-t.x,y:-t.y};}
 if(old.x*t.x+old.y*t.y<=eps)return;
 const n={x:-t.y,y:t.x},margin=(STREET_WIDTHS[kind]+STREET_EDGE_WIDTH)/2+PROPERTY_SETBACK;
 const center=(dot(f,a,t)+dot(g,a,t))/2,front=dot(f,a,n);
 for(const su of [1,.9,.75])for(const sv of [1,.8]){
  const span=w*su;if(span>len+eps||span<Math.min(7,w)-eps)continue;
  const left=clamp(center-span/2,0,Math.max(0,len-span));
  for(const offset of new Set([Math.max(margin+.05,front),margin+.05]))
   yield p=>{const u=left+dot(p,f,old)*su,v=offset+dot(p,f,on)*sv;return {...p,x:a.x+t.x*u+n.x*v,y:a.y+t.y*u+n.y*v};};
 }
}
export function observeTerminalParcelAdaptation(city,physical,extraction,ancestry,virtual,baseline,b){
 const out={status:'refused',reason:null,authority:'none',landVerified:false,counts:{targeted:0,held:0,fixedGeometry:0,conditionalGeometry:0,unresolved:0},rows:[]};
 const finish=(status,reason=null)=>Object.assign(out,{status,reason});
 if(baseline?.status!=='terminal-frontage-observed'||!extraction?.valid||!ancestry?.valid)return finish('refused','unqualified-input');
 try{
  const index=(rows,key='id')=>{const m=new Map();for(const r of rows){b.spend();if(m.has(r[key]))throw Error('Duplicate U4 inventory');m.set(r[key],r);}return m;};
  const {roads,nodes,edges}=urbanPhysicalEdges(physical,virtual,b);
  const props=index(city.properties),plots=index(city.plots),buildings=index(city.buildings),faces=index(extraction.faces.filter(f=>f.kind==='block'),'key');
  const successors=new Map(),dependent=new Set();
  for(const l of ancestry.faces)for(const p of l.predecessors){b.spend();if(!faces.has(l.key))throw Error('Missing successor');if(!successors.has(p.id))successors.set(p.id,new Set());successors.get(p.id).add(l.key);}
  for(const q of buildings.values()){b.spend();const g=q.geometry?.courtyardAccess;if(g){dependent.add(q.id);for(const o of g.occupants??[]){b.spend();dependent.add(o.buildingId);}}}
  for(const p of props.values())for(const c of p.buildingCompounds??[]){b.spend();for(const id of c.memberBuildingIds??[]){b.spend();dependent.add(id);}}
  for(const old of baseline.rows){
   b.spend();
   if(!['frontage-alignment-or-span','physical-corridor-clearance','parcel-outside-successor','street-on-interior-side','frontage-strip-outside-successor'].includes(old.reason))continue;
   out.counts.targeted++;
   const p=props.get(old.id),road=roads.get(old.roadId);
   const row={id:old.id,roadId:old.roadId,reason:old.reason,status:'unresolved',options:[]};out.rows.push(row);
   const hold=()=>{row.status='policy-held';out.counts.held++;};
   if(!p||!road||virtual.has(road.id)||p.frontageRoadId!==road.id)throw Error('Invalid terminal owner');
   const own=p.plotIds.map(id=>plots.get(id)),members=p.buildingIds.map(id=>buildings.get(id));charge(b,own.length+members.length);
   if(!own.length||[...own,...members].some(q=>!q||q.propertyId!==p.id||q.blockId!==p.blockId||q.frontageRoadId!==road.id)){hold();continue;}
   const policy=classifyLareProperty(p,own);
   if(policy.mode!=='adaptive'||policy.provenance!=='generated'||p.buildingCompounds?.length){hold();continue;}
   let allMovable=members.length>0,supported=true;const fixed=[];
   for(const q of members){
    b.spend();const permission=classifyLareBuilding(q,policy,dependent.has(q.id)),regions=q.geometry?.regions;
    if(permission.mode!=='rigid'||permission.provenance!=='generated'||regions?.length!==1||regions[0].kind!=='solid'||regions[0].parentId!==null||q.components?.length!==1)allMovable=false;
    if(!regions?.length){supported=false;continue;}
    for(const r of regions){const ring=r.ring,n=ring?.length??0;charge(b,8*n*n+n);if(!shapeWellFormed(ring)&&!shapeWellFormed(Array.isArray(ring)?[...ring].reverse():[]))supported=false;else fixed.push(ring);}
   }
   const original=p.boundary,n=original?.length??0;charge(b,8*n*n+n);
   if(!supported||!shapeWellFormed(original)){hold();continue;}
   let adj;
   try{adj=larePlotAdjacency(own,b);verifyLarePlotDeformation(original,own,own,b,adj);}
   catch(e){if(e instanceof LareBudgetExceeded)throw e;hold();continue;}
   const a=nodes.get(road.a),z=nodes.get(road.b),keys=[...(successors.get(p.blockId)??[])];
   const seen=new Set();
   for(const map of terminalParcelMaps(original,a,z,road.kind)){
    if(row.options.length>=LARE_LIMITS.parcelCandidates)break;
    b.expand();charge(b,n);const boundary=original.map(map),signature=JSON.stringify(boundary);charge(b,Math.ceil(signature.length/64));if(seen.has(signature))continue;seen.add(signature);
    const matching=[];
    for(const key of keys){b.spend();const f=faces.get(key);if(terminalFrontageGeometry({...p,boundary},road,a,z,f,b).valid)matching.push(key);}
    if(matching.length!==1||!urbanParcelClear(boundary,edges,b))continue;
    let obstructed=false;
    for(const ring of fixed){charge(b,8*n*ring.length);if(!shapeContained(ring,boundary))obstructed=true;}
    if(obstructed&&!allMovable)continue;
    const next=own.map(q=>{charge(b,q.boundary.length);return {...q,boundary:q.boundary.map(map)};});
    try{verifyLarePlotDeformation(boundary,own,next,b,adj);}
    catch(e){if(e instanceof LareBudgetExceeded)throw e;continue;}
    const option={key:matching[0],boundary,plots:next.map(q=>({id:q.id,boundary:q.boundary})),frontageRoadId:road.id,requiresRigidPlacement:obstructed,authority:'none'};
    charge(b,Math.ceil(JSON.stringify(option).length/64));row.options.push(option);
   }
   if(row.options.some(q=>!q.requiresRigidPlacement)){row.status='fixed-geometry-candidate';out.counts.fixedGeometry++;}
   else if(row.options.length){row.status='conditional-geometry-candidate';out.counts.conditionalGeometry++;}
   else out.counts.unresolved++;
  }
  return finish('terminal-parcel-adaptation-observed');
 }catch(e){if(!(e instanceof LareBudgetExceeded))throw e;return finish('budget-refused',e.resource);}
}

import {utf8Size} from '../../../src/data/project-format.js';
// Detached C1b2 first-pass same-frontage, positive affine parcel candidates.
// Every existing building is held fixed in this pass. No assignment or Apply.
import {shapeWellFormed,shapeContained} from '../../../src/core/building-validation.js';
import {propertyFits,STREET_WIDTHS,STREET_EDGE_WIDTH,PROPERTY_SETBACK} from '../../../src/core/placement.js';
import {classifyLareProperty,classifyLareBuilding} from '../../../src/core/reconciliation-policy.js';
import {larePlotAdjacency,verifyLarePlotDeformation} from '../../../src/core/reconciliation-plots.js';
import {LareBudgetExceeded,LARE_LIMITS} from '../../../src/core/reconciliation-budget.js';
import {aresReplayJson} from '../../../src/core/ares-diagnostic-replay.js';
const charge=(b,n)=>b.spend(Math.max(1,n));
const eps=1e-6;
// Trial-local exact, completed negative individual proposals only. Global
// selection, retirement and final verification never consume this cache.
export function createFailedParcelProposalMemo(){
 const cache=new Map();let bytes=0,hits=0,misses=0,replayedAttempts=0,grossWorkAvoided=0;
 return Object.freeze({
  key(input,b){const key=aresReplayJson(input,b);b.spend(Math.max(1,Math.ceil(utf8Size(key)/64)));return key;},
  read(key,b){
   b.spend();const entry=cache.get(key);if(!entry){misses++;return null;}
   const start=b.snapshot().work;
   for(let i=0;i<entry.attempts;i++)b.expand();
   b.spend(Math.max(1,Math.ceil(utf8Size(entry.json)/64)));
   const row=JSON.parse(entry.json);
   hits++;replayedAttempts+=entry.attempts;grossWorkAvoided+=Math.max(0,entry.work-(b.snapshot().work-start));
   return row;
  },
  store(key,row,work,b){
   if(row.classification!=='noCandidate'||row.options.length||row.conditionalOptions.length||!row.attempts||cache.has(key))return;
   const json=aresReplayJson(row,b),size=utf8Size(key)+utf8Size(json);
   b.spend(Math.max(1,Math.ceil(size/64)));
   if(cache.size>=4096||bytes+size>4194304)return;
   cache.set(key,{json,attempts:row.attempts,work});bytes+=size;
  },
  snapshot:()=>({hits,misses,replayedAttempts,grossWorkAvoided,entries:cache.size,bytes})
 });
}
const dot=(p,o,t)=>(p.x-o.x)*t.x+(p.y-o.y)*t.y;
const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function observeP6ParcelReshapes(source,extraction,fit,b,{collective=false,stageCharges=false,failedMemo=null}={}){
 if(!b?.spend||!b?.expand||!b?.snapshot)throw Error('Shared P6 budget required.');
 b.spend();
 const refuse=reason=>({status:'refused',reason,valid:false,authority:'none',landVerified:false});
 if(!extraction?.valid||fit?.status!=='property-fit-observed'||fit.authority!=='none')return refuse('unqualified-input');
 const index=(records,field='id')=>{const map=new Map();for(const r of records){b.spend();const key=r[field];if(typeof key!=='string'||map.has(key))return null;map.set(key,r);}return map;};
 const properties=index(source.properties),plots=index(source.plots),buildings=index(source.buildings),faces=index(extraction.faces.filter(f=>f.kind==='block'),'key');
 if(!properties||!plots||!buildings||!faces)return refuse('duplicate-inventory');
 const dependent=new Set();
 for(const building of buildings.values()){
  b.spend();const g=building.geometry?.courtyardAccess;
  if(g){dependent.add(building.id);for(const o of g.occupants??[]){b.spend();dependent.add(o.buildingId);}}
 }
 for(const p of properties.values())for(const c of p.buildingCompounds??[]){
  b.spend();for(const id of c.memberBuildingIds??[]){b.spend();dependent.add(id);}
 }
 const rows=[],seen=new Set(),counts={worldPreserved:0,reshaped:0,noCandidate:0,protected:0,unsupported:0};
 for(const item of fit.rows){
  b.spend();const p=properties.get(item.id);
  if(!p||seen.has(p.id)||p.blockId!==item.oldBlockId)return refuse('invalid-property-census');
  seen.add(p.id);
  const own=[],fixed=[];
  for(const id of p.plotIds){b.spend();const plot=plots.get(id);if(!plot||plot.propertyId!==p.id)return refuse('invalid-plot-owner');own.push(plot);}
  aresReplayJson([p,own],b);
  const policy=classifyLareProperty(p,own);
  const row={id:p.id,policy,options:[],conditionalOptions:[],attempts:0,rejections:{frontage:0,boundary:0,setback:0,fixedBuilding:0,plotTiling:0},classification:'noCandidate'};
  const optionCap=collective?8:LARE_LIMITS.parcelCandidates,attemptedGeometry=new Set();
  let memoKey=null,memoStart=0;
  const finish=classification=>{row.classification=classification;counts[classification]++;rows.push(row);
   if(memoKey!==null)failedMemo.store(memoKey,row,b.snapshot().work-memoStart,b);
  };
  if(policy.mode!=='adaptive'){finish('protected');continue;}
  if(failedMemo){
   // Inventory checks and dependency census remain fresh. Bind all local
   // inputs actually read by this individual proposal generator.
   const houses=p.buildingIds.map(id=>buildings.get(id));
   const faceInputs=item.options.map(option=>{
    const face=faces.get(option.key);
    return face?{key:face.key,polygon:face.polygon,roadIds:face.roadIds,roads:face.roadIds.map(id=>extraction.graph.roadsById.get(id))}:null;
   });
   if(houses.every(q=>q&&q.propertyId===p.id)&&faceInputs.every(f=>f&&f.roads.every(Boolean))){
    memoKey=failedMemo.key({p,own,houses,dependent:p.buildingIds.map(id=>dependent.has(id)),item,faceInputs,collective,stageCharges},b);
    const prior=failedMemo.read(memoKey,b);
    if(prior){counts.noCandidate++;rows.push(prior);continue;}
    memoStart=b.snapshot().work;
   }
  }
  let supported=true,allMovable=p.buildingIds.length>0&&!p.buildingCompounds?.length;
  for(const id of p.buildingIds){
   b.spend();const building=buildings.get(id);
   if(!building||building.propertyId!==p.id)return refuse('invalid-building-owner');
   aresReplayJson(building,b);
   const regions=building.geometry?.regions;
   const permission=classifyLareBuilding(building,policy,dependent.has(id));
   if(permission.mode!=='rigid'||permission.provenance!=='generated'||regions?.length!==1||regions[0].kind!=='solid'||regions[0].parentId!==null||building.components?.length!==1)allMovable=false;
   if(!Array.isArray(regions)||!regions.length){supported=false;continue;}
   for(const region of regions){
    b.spend();const ring=region.ring,n=Array.isArray(ring)?ring.length:0;
    charge(b,8*n*n+n);
    if(!shapeWellFormed(ring)&&!shapeWellFormed(Array.isArray(ring)?[...ring].reverse():[])){supported=false;continue;}
    // Include all regions as a conservative fixed footprint constraint.
    fixed.push(ring);
   }
  }
  const original=p.boundary,n=Array.isArray(original)?original.length:0;
  charge(b,8*n*n+n);
  if(!supported||!shapeWellFormed(original)||!own.length||own.some(q=>!Array.isArray(q.boundary))){finish('unsupported');continue;}
  let adjacency;
  try{
   adjacency=larePlotAdjacency(own,b);
   verifyLarePlotDeformation(original,own,own,b,adjacency);
  }catch(error){if(error instanceof LareBudgetExceeded)throw error;finish('unsupported');continue;}
  const f0=original[0],f1=original[1],width=Math.hypot(f1.x-f0.x,f1.y-f0.y);
  if(width<=eps){finish('unsupported');continue;}
  const oldT={x:(f1.x-f0.x)/width,y:(f1.y-f0.y)/width},oldN={x:-oldT.y,y:oldT.x};
  const minWidth=Math.min(7,width);
  const keys=new Set();
  for(const option of item.options){
   b.spend();const face=faces.get(option.key);
   if(!face||keys.has(option.key))return refuse('invalid-successor-face');keys.add(option.key);
   if(!option.originalFrontagePresent)continue;
   const points=face.polygon,m=points.length,edges=[];
   for(let i=0;i<m;i++){b.spend();const road=extraction.graph.roadsById.get(face.roadIds[i]);if(!road)return refuse('missing-boundary-road');edges.push({a:points[i],c:points[(i+1)%m],road});}
   const edge=edges.find(e=>e.road.id===p.frontageRoadId);
   if(!edge)return refuse('frontage-evidence-mismatch');
   const {a,c}=edge,length=Math.hypot(c.x-a.x,c.y-a.y);
   if(length<=eps)continue;
   const t={x:(c.x-a.x)/length,y:(c.y-a.y)/length},inward={x:-t.y,y:t.x};
   if(oldT.x*t.x+oldT.y*t.y<=0)continue;
   const setback=(STREET_WIDTHS[edge.road.kind]+STREET_EDGE_WIDTH)/2+PROPERTY_SETBACK;
   if(!Number.isFinite(setback))return refuse('unsupported-frontage');
   const local=p=>({u:dot(p,f0,oldT),v:dot(p,f0,oldN)});
   const project=p=>({u:dot(p,a,t),v:dot(p,a,inward)});
   const leftOld=project(f0),rightOld=project(f1),center=(leftOld.u+rightOld.u)/2;
   const fixedCorners=fixed.reduce((sum,r)=>sum+r.length,0),plotCorners=own.reduce((sum,r)=>sum+r.boundary.length,0);
   const streetEdges=edges.map(e=>({a:e.a,b:e.c,road:e.road}));
   const attempt=(family,map)=>{
    if(row.options.length>=optionCap&&(!collective||row.conditionalOptions.length>=optionCap))return false;
    b.expand();row.attempts++;
    // In the experimental arm, charge the work actually reached, before
    // each expensive predicate. Keep the same conservative per-predicate
    // allowances and every state expansion, including rejected duplicates.
    if(stageCharges)charge(b,n);
    else charge(b,8*n*n+24*n*m+8*n*fixedCorners+n+plotCorners);
    const boundary=original.map(map),l=project(boundary[0]),r=project(boundary[1]);
    if(collective){
     const key=JSON.stringify(boundary);charge(b,Math.ceil(utf8Size(key)/64));
     if(attemptedGeometry.has(key))return false;attemptedGeometry.add(key);
    }
    // First failing predicate only; retain original evaluation order.
    if(l.u< -eps||r.u>length+eps||r.u-l.u<minWidth-eps||Math.abs(l.v-r.v)>1e-5||l.v<setback-eps){row.rejections.frontage++;return false;}
    if(stageCharges)charge(b,8*n*n+24*n*m);
    if(!shapeWellFormed(boundary)||!shapeContained(boundary,points)){row.rejections.boundary++;return false;}
    if(!propertyFits(boundary,points,streetEdges)){row.rejections.setback++;return false;}
    if(stageCharges&&fixedCorners)charge(b,8*n*fixedCorners);
    const obstructed=fixed.some(ring=>!shapeContained(ring,boundary));
    if(obstructed){row.rejections.fixedBuilding++;if(!allMovable||row.conditionalOptions.length>=optionCap)return false;}
    if(stageCharges&&plotCorners)charge(b,plotCorners);
    const next=own.map(q=>({...q,boundary:q.boundary.map(map)}));
    try{verifyLarePlotDeformation(boundary,own,next,b,adjacency);}
    catch(error){if(error instanceof LareBudgetExceeded)throw error;if(!obstructed)row.rejections.plotTiling++;return false;}
    const geometry={key:option.key,family,boundary,plots:next.map(q=>({id:q.id,boundary:q.boundary})),frontageRoadId:p.frontageRoadId,authority:'none'};
    if(obstructed){row.conditionalOptions.push({...geometry,requiresRigidPlacement:true});return false;}
    if(row.options.length<optionCap)row.options.push(geometry);return true;
   };
   // Preserve exact coordinates and plot layout first. Do not speculate
   // on reshapes for this face if the unchanged candidate already works.
   if(attempt('world-preserved',q=>({...q}))&&!collective)continue;
   // Limited positive affine family from the existing LARE approach:
   // no reflection, retiling, changed frontage, or building movement.
   for(const su of [1,.9,.75])for(const sv of [1,.8]){
    const span=width*su;if(span>length||span<minWidth-eps)continue;
    const left=clip(center-span/2,0,length-span);
    for(const front of new Set([Math.max(setback+.05,leftOld.v),setback+.05])){
     attempt('positive-affine',q=>{
      const uv=local(q);return {...q,x:a.x+t.x*(left+uv.u*su)+inward.x*(front+uv.v*sv),y:a.y+t.y*(left+uv.u*su)+inward.y*(front+uv.v*sv)};
     });
    }
   }
   if(collective){
    // Give neighboring owners alternate allocations along their existing
    // street, not a single first-fit parcel. Preserve plot connectivity.
    for(const su of [.9,.75,.6])for(const sv of [1,.75,.55]){
     const span=width*su;if(span>length||span<minWidth-eps)continue;
     for(const shift of [-.25,.25,-.5,.5,0]){
      const left=clip(center-span/2+span*shift,0,length-span),front=setback+.05;
      attempt('collective-affine',q=>{
       const uv=local(q);return {...q,x:a.x+t.x*(left+uv.u*su)+inward.x*(front+uv.v*sv),y:a.y+t.y*(left+uv.u*su)+inward.y*(front+uv.v*sv)};
      });
     }
    }
   }
  }
  finish(row.options.some(o=>o.family==='world-preserved')?'worldPreserved':row.options.length?'reshaped':'noCandidate');
 }
 const result={status:'parcel-reshape-observed',authority:'none',valid:false,landVerified:false,rows,counts,coverage:'same-frontage-individual-fixed-building-candidates-only',
  ownership:'not-assigned',collision:'not-evaluated',buildings:'held-fixed',allocation:'not-performed'};
 const json=aresReplayJson(result,b);charge(b,Math.ceil(utf8Size(json)/64));return JSON.parse(json);
}

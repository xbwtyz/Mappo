// RE-8C: presentation only. Resolve evidence against accepted world/plan,
// never reconstruct failed candidate geometry or infer relation endpoints.
import { nwGetDiagnostic,nwGetDiagnosticCauses } from './world-diagnostic.js';
import { nwWorldToScreen } from './preview-renderer.js';
const nwDiagnosticColors=Object.freeze({geometry:'#c43531',relationship:'#a76612',authority:'#526d99',candidate:'#8b4b8f',retirement:'#bb5425'});
const nwDiagnosticPriority=['retirement','authority','geometry','relationship','candidate'];
// Presentation guidance only; a strategy refusal is not a global proof.
const nwDiagnosticGuidance=Object.freeze({
 INVALID_INPUT:'Check the entered values or selected controls, then try again.',
 UNSUPPORTED_CAPABILITY:'This edit is not supported for the current selection or shape. Try a supported tool or a smaller edit.',
 GEOMETRIC_CONFLICT:'The proposed geometry violates a rule. Adjust the boundary or placement and review again.',
 RELATIONSHIP_CONFLICT:'The edit conflicts with a connection or relationship. Inspect the involved entrance, route or linked objects.',
 AUTHORITY_RESTRICTION:'A permission or protection prevents this edit. Inspect the relevant rules and locks.',
 RESOURCE_EXHAUSTED:'This edit was not applied: it reached the work allowance. Cancel the preview, then try a shorter road, smaller selection or simpler edit. Save your city before retrying a complex change.',
 STALE_REVIEW:'The edit no longer matches the current city. Select the current geometry and create a fresh review.',
 CONSENT_REQUIRED:'Review the listed changes and explicitly approve the current edit if intended.',
 INTERNAL_VERIFICATION_DEFECT:'Independent verification could not confirm this edit. Preserve the city and report the exact failed request.',
 CANDIDATE_UNSUPPORTED:'One attempted strategy does not support this edit. Inspect the rejection details.',
 CANDIDATE_UNAVAILABLE:'No eligible candidate was found for this strategy. Try a different position or shape.',
 MOVE_STATION_CONFLICT:'The attempted access station could not be preserved. Check its approach and available space.',
 MOVE_ALTERNATE_CONFLICT:'The alternate access connection did not pass validation. Check nearby eligible routes.',
 OPTIONAL_RECONSTRUCTION_CAP:'The optional reconstruction reached its bounded limit. Try a smaller edit.',
 NO_VERIFIED_CANDIDATE:'None of the attempted strategies passed validation. Inspect the individual causes; another position or shape may work.'
});
export function nwDiagnosticAdvice(d){if(d?.message?.startsWith('Royal Waters:'))return 'Use Bridges to declare or adjust an explicit span with dry ends and sufficient deck width, or reshape the shoreline / move the highlighted object. Wet junctions remain unsupported. Review again; Cancel preserves the accepted city.';return d?nwDiagnosticGuidance[d.code]??'Inspect the technical details before retrying.':'Review the proposed retirements before applying.';}
export function nwDiagnosticEvidence(view,diagnostic,causes=[],retired=[]){
 const ids=[...new Set([...(diagnostic?.affectedRecordIds??[]),...retired.map(e=>e.id)])],wanted=new Set(ids),world=view.document.project.world,found=new Map();
 for(const e of [...world.entities,...world.relations])if(wanted.has(e.id))found.set(e.id,e);
 return Object.freeze(ids.map(id=>{
  const e=found.get(id),codes=[...new Set([...(diagnostic?.affectedRecordIds.includes(id)?[diagnostic.code]:[]),...causes.filter(c=>c.affectedRecordIds.includes(id)).map(c=>c.code),...(retired.some(r=>r.id===id)?['REVIEW_RETIREMENT']:[])])];
  return Object.freeze({id,kind:e?.kind??'unlocated record',codes:Object.freeze(codes),...(e&&Object.hasOwn(e,'sourceId')?{sourceId:e.sourceId,targetId:e.targetId}:{})});
 }));
}
export function nwBuildDiagnosticOverlay(view,error=null,review=null){
 if(!view)return null;
 const diagnostic=nwGetDiagnostic(error),causes=nwGetDiagnosticCauses(error);
 const categories=new Map(),unlocated=new Set();
 const add=(id,category)=>{
  const old=categories.get(id);
  if(!old||nwDiagnosticPriority.indexOf(category)<nwDiagnosticPriority.indexOf(old))categories.set(id,category);
 };
 if(diagnostic){
  const allowed=new Set(diagnostic.affectedRecordIds);
  for(const d of causes)if(Object.hasOwn(nwDiagnosticColors,d.category))for(const id of d.affectedRecordIds)if(allowed.has(id))add(id,d.category);
  for(const id of diagnostic.affectedRecordIds)if(!categories.has(id))add(id,Object.hasOwn(nwDiagnosticColors,diagnostic.category)?diagnostic.category:'candidate');
 }
 const retired=review?.effects.filter(e=>e.action==='retire')||[];
 for(const e of retired)add(e.id,'retirement');
 if(!diagnostic&&!retired.length)return null;
 const plan=view.plan,records=[];
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 const include=(p,r=0)=>{minX=Math.min(minX,p.x-r);minY=Math.min(minY,p.y-r);maxX=Math.max(maxX,p.x+r);maxY=Math.max(maxY,p.y+r);};
 for(const [kind,rows] of [['area',plan.areas],['line',plan.roads],['line',plan.paths],['point',plan.junctions]])for(const row of rows){
  if(!categories.has(row.id))continue;
  records.push(Object.freeze({kind,row,category:categories.get(row.id)}));categories.delete(row.id);
  if(kind==='area')for(const p of row.polygons)for(const q of p.outer)include(q);
  else if(kind==='line')for(const p of row.points)include(p,row.width/2);
  else include(row.position,2);
 }
 for(const id of categories.keys())unlocated.add(id);
 const bounds=records.length?Object.freeze({minX,minY,maxX,maxY}):null;
 return Object.freeze({diagnostic,causes,evidence:nwDiagnosticEvidence(view,diagnostic,causes,retired),records:Object.freeze(records),unlocatedCount:unlocated.size,retirementCount:retired.length,bounds});
}
export function nwDrawDiagnosticOverlay(ctx,overlay,camera,width,height){
 if(!overlay?.records.length)return;
 const xy=p=>nwWorldToScreen(p,camera,width,height);
 function trace(points,close=false){
  const p=xy(points[0]);ctx.moveTo(p.x,p.y);
  for(const v of points.slice(1)){const q=xy(v);ctx.lineTo(q.x,q.y);}
  if(close)ctx.closePath();
 }
 ctx.save();
 for(const {kind,row,category} of overlay.records){
  ctx.beginPath();ctx.strokeStyle=nwDiagnosticColors[category];ctx.fillStyle=nwDiagnosticColors[category];
  ctx.setLineDash(category==='retirement'?[6,4]:[4,3]);ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
  if(kind==='area'){for(const p of row.polygons){trace(p.outer,true);for(const hole of p.holes)trace(hole,true);}ctx.globalAlpha=.14;ctx.fill('evenodd');ctx.globalAlpha=1;ctx.stroke();}
  else if(kind==='line'){trace(row.points);ctx.lineWidth=Math.max(4,row.width*camera.zoom+4);ctx.globalAlpha=.65;ctx.stroke();ctx.globalAlpha=1;}
  else{const p=xy(row.position);ctx.arc(p.x,p.y,10,0,2*Math.PI);ctx.stroke();}
 }
 ctx.restore();
}

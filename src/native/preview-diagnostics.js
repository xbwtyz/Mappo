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
export function nwDiagnosticAdvice(d){if(d?.message?.startsWith('Royal Waters:'))return 'Road and path crossings generate bridges automatically. Wet endpoints and junctions need complete bridge coverage on each connected arm. Adjust the highlighted road, water or bridge, then review again. Cancel preserves the accepted city.';return d?nwDiagnosticGuidance[d.code]??'Inspect the technical details before retrying.':'Review the proposed retirements before applying.';}
export function nwDiagnosticEvidence(view,diagnostic,causes=[],retired=[]){
 const ids=[...new Set([...(diagnostic?.affectedRecordIds??[]),...retired.map(e=>e.id)])],wanted=new Set(ids),world=view.document.project.world,found=new Map();
 for(const e of [...world.entities,...world.relations])if(wanted.has(e.id))found.set(e.id,e);
 return Object.freeze(ids.map(id=>{
  const e=found.get(id),codes=[...new Set([...(diagnostic?.affectedRecordIds.includes(id)?[diagnostic.code]:[]),...causes.filter(c=>c.affectedRecordIds.includes(id)).map(c=>c.code),...(retired.some(r=>r.id===id)?['REVIEW_RETIREMENT']:[])])];
  return Object.freeze({id,kind:e?.kind??'unlocated record',...(typeof e?.payload?.name==='string'?{name:e.payload.name}:{}),codes:Object.freeze(codes),...(e&&Object.hasOwn(e,'sourceId')?{sourceId:e.sourceId,targetId:e.targetId}:{})});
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
 for(const [index,{kind,row,category}] of overlay.records.entries()){
  ctx.beginPath();ctx.strokeStyle=nwDiagnosticColors[category];ctx.fillStyle=nwDiagnosticColors[category];
  ctx.setLineDash(category==='retirement'?[6,4]:[4,3]);ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
  if(kind==='area'){for(const p of row.polygons){trace(p.outer,true);for(const hole of p.holes)trace(hole,true);}ctx.globalAlpha=.14;ctx.fill('evenodd');ctx.globalAlpha=1;ctx.stroke();}
  else if(kind==='line'){trace(row.points);ctx.lineWidth=Math.max(4,row.width*camera.zoom+4);ctx.globalAlpha=.65;ctx.stroke();ctx.globalAlpha=1;}
  else{const p=xy(row.position);ctx.arc(p.x,p.y,10,0,2*Math.PI);ctx.stroke();}
  const bounds=nwDiagnosticRecordBounds({kind,row}),label=xy({x:(bounds.minX+bounds.maxX)/2,y:(bounds.minY+bounds.maxY)/2});ctx.globalAlpha=1;ctx.setLineDash([]);ctx.fillStyle=nwDiagnosticColors[category];ctx.beginPath();ctx.arc(label.x,label.y,10,0,2*Math.PI);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(index+1),label.x,label.y);
 }
 ctx.restore();
}

// Explanations summarize one genuine refusal. Suggested edits are not verified
// replacement candidates and never grant mutation, consent or recovery rights.
function nwRoadPairLabel(ids){
 const [a,b]=ids.map(id=>'Road #'+id.split(':').at(-1));
 return a===b?'Road '+ids[0]+' and Road '+ids[1]:a+' and '+b;
}
export function nwRoadReviewMessage(contact){
 if(!contact)return '';
 if(contact.incomplete)return 'Road width check incomplete. Inspect nearby road edges before applying. Widening needs extra clearance.';
 return nwRoadPairLabel(contact.ids)+' touch or overlap at their current widths. This edit is allowed because the centerlines can stay separate. Widening needs more space. Move the roads farther apart first.';
}
export function nwDiagnosticExplanation(d){
 const message=d?.message??'',issue=(title,detail,fix)=>Object.freeze({title,detail,fix});
 if(message.includes('widened road corridor conflicts with another road')&&d.affectedRecordIds?.length===2)return issue(nwRoadPairLabel(d.affectedRecordIds)+' need more space to widen','Moving a road can leave the centerlines separate even when the road edges touch or overlap. Widening checks the full proposed widths.','Move the roads farther apart or keep the current width.');
 if(/wet junction unsupported/.test(message))return issue('Check bridge coverage at this junction or endpoint','Every wet connected arm needs its own complete bridge coverage.','Draw or reconnect the intended road with automatic bridges, or move an isolated junction onto dry land.');
 if(/wet junction requires/.test(message))return issue('This wet junction has no supporting road','A standalone junction cannot provide a bridge deck.','Draw a road to this junction so the editor can generate its bridge, or move or delete the isolated junction.');
 if(/wet bridge abutment|no supported dry bridge approaches/.test(message))return issue('The bridge ends before its wet road or path does','A bridge may end in water only at its actual carrier endpoint.','Extend the bridge to the road or path endpoint, or to a dry approach. Keep every wet section covered, then review again.');
 if(/building overlaps water/.test(message))return issue('Water would cover a building','A highlighted building footprint overlaps the water.','Move the shoreline away from the building or move the building to dry land first.');
 if(/junction corridor contact reaches|junction contact|local junction contact/.test(message))return issue('Connected roads overlap beyond their junction','One attempted move would bring a connected road too close to another road outside the permitted junction area.','Try a smaller move, or reposition or reshape the highlighted branch so the roads separate beyond their shared junction.');
 if(/road corridor contact outside permitted shared junction/.test(message))return issue('Roads touch without a valid junction','The road widths overlap without a permitted shared connection.','Start from an existing endpoint and wait for “connect junction”, or enable geometry snapping and look for “connect road” when drawing onto a road.');
 if(d?.code==='MOVE_STATION_CONFLICT'||/entrance or terminal clearance|access station|alternate road station|entrance cannot reach|road station outside/.test(message))return issue('Building access cannot follow this move','An attempted move could not keep an entrance connected to a usable place on its road with enough clearance.','Try a shorter move, keep the served road near its entrances, or adjust the highlighted access path before reviewing again.');
 if(d?.code==='AUTHORITY_RESTRICTION')return issue('A protected object blocks this edit','A lock or permission rule prevents a required change.','Inspect the highlighted object’s protections and permissions. Change them only if you intend to authorize that edit, then review again.');
 if(d?.code==='RESOURCE_EXHAUSTED')return issue('This edit reached its work allowance','The edit was not applied. The checks did not finish, so the highlighted objects are not a complete list of blockers.','Cancel the preview and try a shorter road, smaller selection or simpler edit.');
 if(d?.code==='INTERNAL_VERIFICATION_DEFECT')return issue('The editor could not verify this edit','The independent check did not confirm the proposed result.','Keep your save and download the exact failed request for a bug report.');
 if(/deck narrower|unbridged wet corridor|deck conflicts|bridge station outside/.test(message))return issue('The crossing does not fit this edit','Bridge coverage, its carrier or nearby geometry failed a crossing check.','Adjust the road or shoreline and review again. Bridge width or length controls can help only when their proposed change passes Review.');
 const title={INVALID_INPUT:'Check the edit values',STALE_REVIEW:'This review is out of date',CONSENT_REQUIRED:'This edit needs your review',GEOMETRIC_CONFLICT:'The proposed shapes conflict',RELATIONSHIP_CONFLICT:'A required connection cannot be preserved',UNSUPPORTED_CAPABILITY:'This edit is not supported here',CANDIDATE_UNSUPPORTED:'One attempted method does not support this edit',CANDIDATE_UNAVAILABLE:'An attempted method found no usable placement',MOVE_ALTERNATE_CONFLICT:'An access recovery attempt did not fit'}[d?.code]??'This edit could not be verified';
 return issue(title,'This check refused the proposed edit. The accepted city is unchanged.',nwDiagnosticAdvice(d));
}
export function nwDiagnosticIssues(overlay){
 if(!overlay?.diagnostic)return Object.freeze([]);
 const allowed=new Set(overlay.diagnostic.affectedRecordIds),causes=overlay.causes.length?overlay.causes:[overlay.diagnostic],groups=new Map();
 for(const d of causes){const explanation=nwDiagnosticExplanation(d),ids=d.affectedRecordIds.filter(id=>allowed.has(id)),prior=groups.get(explanation.title);if(prior){for(const id of ids)prior.ids.add(id);}else groups.set(explanation.title,{...explanation,priority:nwDiagnosticPriority.indexOf(d.category)<0?nwDiagnosticPriority.length:nwDiagnosticPriority.indexOf(d.category),ids:new Set(ids)});}
 return Object.freeze([...groups.values()].sort((a,b)=>a.priority-b.priority).map(({priority,...g})=>Object.freeze({...g,ids:Object.freeze([...g.ids])})));
}
export function nwDiagnosticRecordLabel(record,entityKind=record.row.kind,name=record.row.name||record.row.payload?.name){
 const kind={building:'Building',parcel:'Parcel',road:'Road',junction:'Junction',accessPath:'Access path',region:'Region',settlement:'Settlement',waterBody:'Water',bridgeSpan:'Bridge'}[entityKind]??(record.kind==='line'?'Road or path':record.kind==='point'?'Junction':'Area');
 let text=(name?String(name):kind+' #'+record.row.id.split(':').at(-1));
 if(record.kind==='line'){let length=0;for(let k=1;k<record.row.points.length;k++)length+=Math.hypot(record.row.points[k].x-record.row.points[k-1].x,record.row.points[k].y-record.row.points[k-1].y);text+=' · '+length.toFixed(2)+' m';}
 return text;
}
export function nwDiagnosticRecordBounds(record){
 const points=record.kind==='area'?record.row.polygons.flatMap(p=>p.outer):record.kind==='line'?record.row.points:[record.row.position],radius=record.kind==='line'?record.row.width/2:record.kind==='point'?2:0;let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const p of points){minX=Math.min(minX,p.x-radius);minY=Math.min(minY,p.y-radius);maxX=Math.max(maxX,p.x+radius);maxY=Math.max(maxY,p.y+radius);}return Object.freeze({minX,minY,maxX,maxY});
}

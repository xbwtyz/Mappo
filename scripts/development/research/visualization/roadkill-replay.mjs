// RC03/04: reproduce recorded geometry, not an accepted city or new search.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {materializeP7TournamentCase,p7TournamentLock} from '../ares-p7-tournament-lock.mjs';
import {buildRoadGraph,classifyRoad} from '../../../../src/core/road-graph.js';
import {aresReplayJson} from '../../../../src/core/ares-diagnostic-replay.js';
import {renderResearchCitySvg,researchLandGeometry} from './city-svg.mjs';
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const hash=x=>createHash('sha256').update(aresReplayJson(x),'utf8').digest('hex');
const stats=g=>({valid:g.valid,conflicts:g.issues.filter(i=>['unnormalized-crossing','overlapping-roads'].includes(i.code)).length,issues:[...new Set(g.issues.map(i=>i.code))].sort(cmp)});
export const ROADKILL_ATLAS_CAMPAIGNS=Object.freeze({
 groups:Object.freeze({file:'groups-46209538230',source:'b3725cbebdb8c52d9373640788a264b40a0b3369',runId:46209538230,completenessJob:141180247200,total:488}),
 clearance:Object.freeze({file:'clearance-46214093291',source:'b03d7137b96c788be8235ee5f78fb8fe50cda9da',runId:46214093291,completenessJob:141194449600,total:135})
});
export function readRoadkillAtlasEvidence(m,campaign='groups'){
 if(!['radial','organic','planned','linear'].includes(m)||!Object.hasOwn(ROADKILL_ATLAS_CAMPAIGNS,campaign))throw Error('Unknown atlas campaign.');
 const spec=ROADKILL_ATLAS_CAMPAIGNS[campaign],e=JSON.parse(readFileSync(new URL('../../../../docs/research/evidence/p7-roadkill-'+spec.file+'-'+m+'.json',import.meta.url),'utf8'));
 if(e.version!==1||e.source!==spec.source||e.runId!==spec.runId||e.completenessJob!==spec.completenessJob)throw Error('Roadkill replay evidence identity mismatch.');
 return e;
}
export function replayRoadkillComparison(id,{width=1000,height=800,includeLand=true,campaign='groups'}={}){
 if(typeof id!=='string'||!/^p7:strict:p6-(radial|organic|planned|linear)-\d{2}$/.test(id))throw Error('Frozen Roadkill replay ID required.');
 const morphology=id.match(/p6-(radial|organic|planned|linear)-/)[1],e=readRoadkillAtlasEvidence(morphology,campaign);
 const matches=e.rows.filter(r=>r.id===id);
 if(matches.length!==1)throw Error('Roadkill case is outside archived experiment.');
 const row=matches[0],lock=p7TournamentLock(id),{project,context}=materializeP7TournamentCase(id);
 const before=hash(project);if(before!==lock.source||before!==row.source||row.authority!=='none'||row.delta!==null)throw Error('Roadkill replay source mismatch.');
 const city=project.city,selected=new Set(context.operation.editedRefs.map(r=>r.id)),offset=context.operation.geometry.offset,moved=new Set();
 for(const r of city.roads)if(selected.has(r.id)){moved.add(r.a);moved.add(r.b);}
 const translatedNodes=city.nodes.map(n=>moved.has(n.id)?{...n,x:offset.x===0?n.x:n.x+offset.x,y:offset.y===0?n.y:n.y+offset.y}:{...n});
 const original={nodes:city.nodes,roads:city.roads,survey:city.survey};
 const requested={...original,nodes:translatedNodes};
 const originalGraph=buildRoadGraph(original),requestedGraph=buildRoadGraph(requested);
 if(!originalGraph.valid)throw Error('Roadkill original graph invalid.');
 const requestedStats=stats(requestedGraph);
 if(row.baseline&&!equal(requestedStats,{valid:row.baseline.valid,conflicts:row.baseline.conflicts,issues:row.baseline.issues}))throw Error('Roadkill baseline replay differs from archive.');
 if(!row.baseline&&row.status!=='no-eligible-road')throw Error('Roadkill baseline unavailable.');
 const eligibleTrials=row.trials.filter(t=>Number.isFinite(t.conflicts)&&['translated-graph-invalid','verified-graph-only'].includes(t.reason??t.status));
 eligibleTrials.sort((a,b)=>a.conflicts-b.conflicts||a.roads.length-b.roads.length||cmp(a.roads.join('|'),b.roads.join('|')));
 const best=eligibleTrials[0]??null;
 let attempt=null,attemptGraph=null,removed=[];
 if(best){
  const ids=new Set(best.roads);
  removed=city.roads.filter(r=>ids.has(r.id));
  if(ids.size!==best.roads.length||removed.length!==ids.size||removed.some(r=>selected.has(r.id)||classifyRoad(r).protected||r.kind==='primary'))throw Error('Replay removal mismatch.');
  attempt={...requested,roads:city.roads.filter(r=>!ids.has(r.id))};
  attemptGraph=buildRoadGraph(attempt);
  const actual=stats(attemptGraph);
  if(!equal(actual,{valid:best.verifiedGraph,conflicts:best.conflicts,issues:best.issues}))throw Error('Roadkill attempt replay differs from archive.');
  if(best.verifiedGraph&&hash({nodes:attempt.nodes,roads:attempt.roads})!==best.fingerprint)throw Error('Roadkill graph fingerprint mismatch.');
 }
 const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
 for(const p of [...city.nodes,...translatedNodes,...(city.survey?.boundary??[])]){bounds.minX=Math.min(bounds.minX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.maxY=Math.max(bounds.maxY,p.y);}
 if(typeof includeLand!=='boolean')throw Error('Invalid land layer selection.');
 if(includeLand)for(const records of Object.values(researchLandGeometry(city)))for(const record of records)for(const ring of record.rings)for(const p of ring){
  bounds.minX=Math.min(bounds.minX,p.x);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.minY=Math.min(bounds.minY,p.y);bounds.maxY=Math.max(bounds.maxY,p.y);
 }
 const panel=(key,title,geometry,graph,ghosts=[])=>{
  const retained=new Set(geometry.roads.map(r=>r.id));
  const protectedIds=geometry.roads.filter(r=>classifyRoad(r).protected).map(r=>r.id);
  return {key,title,stats:stats(graph),...renderResearchCitySvg(geometry,{title,issues:graph.issues,width,height,bounds,selectedRoadIds:[...selected].filter(id=>retained.has(id)),protectedRoadIds:protectedIds,removedRoads:ghosts,land:includeLand?city:null,landStatus:includeLand?(key==='original'?'original':'original-context-only'):null})};
 };
 const panels=[panel('original','Original city road graph',original,originalGraph),panel('requested','Exact requested road movement',requested,requestedGraph)];
 if(attempt)panels.push(panel('attempt','Best recorded removal attempt — '+(best.verifiedGraph?'graph only':'refused')+(best.strategy?' · '+best.strategy:''),attempt,attemptGraph,removed));
 if(hash(project)!==before)throw Error('Replay mutated original project.');
 return {id,source:before,evidence:{source:e.source,runId:e.runId,baselineArchived:!!row.baseline},offset:{...offset},selectedRoadIds:[...selected].sort(cmp),removedRoadIds:removed.map(r=>r.id).sort(cmp),attemptStatus:best?.status??'no-recorded-attempt',attemptReason:best?.reason??null,attemptStrategy:best?.strategy??null,authority:'none',panels};
}

// Research-only boundary discovery for one functional building edit.
// A returned inventory is NOT a proof, acceptance receipt, or authority to
// skip validation. Unsupported topology/metadata changes return null.
import {nwCreateStructureMeter} from '../../src/native/world-structure.js';
import {nwGeometryWorldPolygons,nwRoadCentreline,nwBuildObstructionGrid,nwQueryObstructionGrid} from '../../src/native/world-geometry.js';
import {buildRoyalRegistry,scanRoyalNeighbors} from './royal-dependency-registry.mjs';
function equal(a,b,m){
 m.spend();if(a===b)return true;
 const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil(((x?.length??0)+(y?.length??0))/32));return x===y;
}
function sorted(xs,m){return Object.freeze([...xs].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;}));}
function box(rings,pad,m){
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
 for(const ring of rings)for(const p of ring){m.spend();minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);}
 if(![minX,minY,maxX,maxY,pad].every(Number.isFinite)||pad<0)return null;
 const b={minX:minX-pad,minY:minY-pad,maxX:maxX+pad,maxY:maxY+pad};
 return Object.values(b).every(Number.isFinite)?b:null;
}
const intersects=(a,b)=>a.maxX+1e-7>=b.minX&&b.maxX+1e-7>=a.minX&&a.maxY+1e-7>=b.minY&&b.maxY+1e-7>=a.minY;
function rowsFor(project,m){
 const es=new Map(),rows=[];
 for(const e of project.world.entities){m.spend();if(es.has(e.id))return null;es.set(e.id,e);}
 for(const e of es.values()){
  m.spend();let b;
  if(e.kind==='building')b=box(nwGeometryWorldPolygons(e,m).flatMap(p=>[p.outer,...p.holes]),0,m);
  else if(e.kind==='accessPath')b=box([e.geometry.points],e.payload.width/2,m);
  else if(e.kind==='road')b=box([nwRoadCentreline(e,es)],e.payload.width/2,m);
  else continue;
  if(!b)return null;rows.push({id:e.id,kind:e.kind,box:b});
 }
 return rows;
}
// Detect actual changed records rather than trusting a caller's effect list.
function scope(before,after,m){
 const a=before.world,b=after.world;
 if(!equal({...before,world:null},{...after,world:null},m)||!equal({...a,entities:null,relations:null},{...b,entities:null,relations:null},m)||a.entities.length!==b.entities.length||a.relations.length!==b.relations.length)return null;
 const changed=new Set(),changedRelations=new Set(),paths=new Set();let building=null;
 for(let i=0;i<a.entities.length;i++){
  m.spend();const x=a.entities[i],y=b.entities[i];
  if(x.id!==y.id||x.kind!==y.kind)return null;
  if(equal(x,y,m))continue;
  if(!equal({...x,geometry:null},{...y,geometry:null},m))return null;
  if(x.kind==='building'&&x.payload.functionalClass==='access-required'&&!building&&x.geometry.kind==='localArea'&&y.geometry.kind==='localArea'){
   if(!equal({...x.geometry,transform:null},{...y.geometry,transform:null},m))return null;
   const u=x.geometry.transform,v=y.geometry.transform;
   if(!equal({...u,x:null,y:null},{...v,x:null,y:null},m))return null;
   building=x.id;
  }else if(x.kind==='accessPath'&&x.geometry.kind==='freePath'&&y.geometry.kind==='freePath')paths.add(x.id);
  else return null;
  changed.add(x.id);
 }
 if(!building||paths.size>1)return null;
 const bound=a.relations.filter(r=>{m.spend();return r.kind==='access-binding'&&r.sourceId===building;});
 if(bound.length!==1||a.entities.find(e=>{m.spend();return e.id===bound[0].targetId;})?.kind!=='accessPath'||[...paths].some(id=>id!==bound[0].targetId))return null;
 // Include the consumer's actual path even if its points are unchanged.
 paths.add(bound[0].targetId);
 for(let i=0;i<a.relations.length;i++){
  m.spend();const x=a.relations[i],y=b.relations[i];if(x.id!==y.id||x.kind!==y.kind)return null;
  if(equal(x,y,m))continue;
  if(x.kind!=='connection'||x.sourceId!==y.sourceId||!paths.has(x.sourceId))return null;
  changedRelations.add(x.id);
 }
 return {building,paths,changed,changedRelations};
}
export function royalJurisdiction(before,after,m=nwCreateStructureMeter(),{mode='grid'}={}){
 if(!['grid','scan'].includes(mode))throw Error('Unknown jurisdiction mode');
 const s=scope(before,after,m);if(!s)return null;
 const oldRows=rowsFor(before,m),newRows=rowsFor(after,m);if(!oldRows||!newRows)return null;
 const affectedPaths=new Set(s.paths),geometryPairs=new Set(),routePairs=new Set(),readEntities=new Set(s.changed),readRelations=new Set(s.changedRelations);
 const pair=(a,b)=>a<b?a+'|'+b:b+'|'+a;
 let queries=0,fallbacks=0,visits=0;
 // Compare both old and new envelopes: old contact is a dependency too.
 for(const rows of [oldRows,newRows]){
  const index=mode==='grid'?nwBuildObstructionGrid(rows,m):null;
  const byId=new Map();for(const r of rows){m.spend();byId.set(r.id,r);}
  for(const id of new Set([s.building,...s.paths])){
   m.spend();const target=byId.get(id);if(!target)return null;
   const hits=index?nwQueryObstructionGrid(index,target.box,0,m):null;queries++;if(hits===null)fallbacks++;
   const candidates=hits===null?rows:hits.map(i=>{m.spend();return rows[i];});
   for(const r of candidates){
    m.spend();visits++;if(r.id===id||!intersects(target.box,r.box))continue;
    if(id===s.building){
     if(r.kind==='accessPath'){affectedPaths.add(r.id);routePairs.add(pair(id,r.id));}
     else if(r.kind==='building'||r.kind==='road')geometryPairs.add(pair(id,r.id));
    }else if(r.kind==='building'||r.kind==='road')routePairs.add(pair(id,r.id));
    readEntities.add(r.id);
   }
  }
 }
 // Collect explicit dependencies in both snapshots. Do not traverse the
 // entire connected road graph: terminals read provider endpoints, not
 // arbitrary roads beyond the junction. Global law remains outside scope.
 for(const project of [before,after]){
  const registry=mode==='grid'?buildRoyalRegistry(project,m):null;
  const es=new Map(),rs=new Map();
  for(const e of project.world.entities){m.spend();es.set(e.id,e);}
  for(const r of project.world.relations){m.spend();rs.set(r.id,r);}
  for(const id of new Set([s.building,...affectedPaths])){
   const n=registry?registry.neighbors(id,m):scanRoyalNeighbors(project,id,m);
   readEntities.add(id);
   for(const rid of [...n.incoming,...n.outgoing]){
    m.spend();const r=rs.get(rid);readRelations.add(rid);readEntities.add(r.sourceId);readEntities.add(r.targetId);
    for(const eid of [r.sourceId,r.targetId]){
     m.spend();const e=es.get(eid);if(e?.kind==='road'){readEntities.add(e.payload.startId);readEntities.add(e.payload.endId);}
    }
   }
  }
 }
 return Object.freeze({boundary:Object.freeze({changed:sorted(s.changed,m),changedRelations:sorted(s.changedRelations,m),affectedPaths:sorted(affectedPaths,m),geometryPairs:sorted(geometryPairs,m),routePairs:sorted(routePairs,m),readEntities:sorted(readEntities,m),readRelations:sorted(readRelations,m)}),telemetry:Object.freeze({queries,fallbacks,visits})});
}

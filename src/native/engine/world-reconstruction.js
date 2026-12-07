import { NwDiagnosticError } from './world-diagnostic.js';
// RL-N4: one bounded replacement in a retired building's former footprint.
// No mandatory rebuilding, no recursive demolition or speculative topology.
import { nwCreateStructureMeter,nwPlanAddresses,nwIsProceduralOrigin } from './world-structure.js';
import { nwCreateAuthority,nwRequireAuthority } from './world-authority.js';
import { nwValidateRelationships } from './world-relationships.js';
function nwReconFail(s,code='CANDIDATE_UNAVAILABLE',evidence={}){throw new NwDiagnosticError(code,('Native reconstruction: '+s).slice(0,1000),evidence,'reconstruction');}
function nwReconEqual(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwReconSort(es){return [...es].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}
function nwReconSpec(base,cleared,rootId,m){
 const w=base.world,v=cleared.world,old=new Map(),live=new Map();
 for(const e of w.entities){m.spend();old.set(e.id,e);}
 for(const e of v.entities){m.spend();live.set(e.id,e);}
 const b=old.get(rootId),g=b?.geometry,p=b?.payload;
 if(b?.kind!=='building'||!nwIsProceduralOrigin(b.origin)||live.has(rootId)||p.functionalClass!=='access-required'||g.transform.rotation!==0||g.transform.z!==0||g.polygons.length!==1||g.polygons[0].holes.length||g.polygons[0].outer.length!==4||p.ports.length!==1)nwReconFail('unsupported retired building','CANDIDATE_UNSUPPORTED');
 const ring=g.polygons[0].outer,W=Math.max(...ring.map(q=>q.x)),D=Math.max(...ring.map(q=>q.y)),port=p.ports[0];
 if(W<3||D<4||![[0,0],[W,0],[W,D],[0,D]].every(([x,y])=>ring.some(q=>q.x===x&&q.y===y))||port.point.x<=0||port.point.x>=W||![0,D].includes(port.point.y))nwReconFail('unsupported rectangular entrance','CANDIDATE_UNSUPPORTED');
 const links=[],owners=[];
 for(const r of w.relations){m.spend();if(r.sourceId===rootId){if(r.kind==='access-binding')links.push(r);else if(r.kind==='admin-owner')owners.push(r);else nwReconFail('unsupported reconstruction relationship','CANDIDATE_UNSUPPORTED');}}
 if(links.length!==1||owners.length!==1||!live.has(owners[0].targetId))nwReconFail('missing exclusive owner or access','RELATIONSHIP_CONFLICT');
 const binding=links[0],path=old.get(binding.targetId),connections=[];
 for(const r of w.relations){m.spend();if(r.sourceId===path?.id&&r.kind==='connection')connections.push(r);}
 if(path?.kind!=='accessPath'||!nwIsProceduralOrigin(path.origin)||path.payload.rights!=='public'||path.geometry.points.length!==2||live.has(path.id)||connections.length!==1||binding.payload.providerPort.end!=='start'||binding.payload.entrance.key!==port.key)nwReconFail('unsupported retired access','CANDIDATE_UNSUPPORTED');
 const connection=connections[0],road=live.get(connection.targetId);
 if(road?.kind!=='road'||road.payload.rights!=='public'||road.geometry.interior.length||connection.payload.sourcePort.end!=='end')nwReconFail('unsupported reconstruction provider','CANDIDATE_UNSUPPORTED');
 const a=live.get(road.payload.startId).geometry.position,z=live.get(road.payload.endId).geometry.position;
 if(a.y!==z.y||a.x===z.x||a.z!==0||z.z!==0)nwReconFail('reconstruction requires horizontal provider','CANDIDATE_UNSUPPORTED');
 const sign=port.point.y===0?1:-1,ux=Math.sign(z.x-a.x),half=D/2;
 const x=g.transform.x+port.point.x,y=g.transform.y+(sign===1?half:D-half),distance=(x-a.x)*ux;
 const side=sign===ux?'left':'right',terminalY=a.y+sign*road.payload.width/2;
 if(distance<=path.payload.width/2+0.001||Math.abs(z.x-a.x)-distance<=path.payload.width/2+0.001||(y-terminalY)*sign<=path.payload.width/2+0.001)nwReconFail('no room for replacement entrance','GEOMETRIC_CONFLICT');
 const authority=nwCreateAuthority(w,m);
 nwRequireAuthority(authority,{id:rootId,actor:'automated',action:'reconstruct'},{defaultAllowed:true});
 for(const action of ['create','reconstruct'])nwRequireAuthority(authority,{id:owners[0].targetId,actor:'automated',action},{defaultAllowed:true});
 nwRequireAuthority(authority,{id:road.id,actor:'automated',action:'connect'},{defaultAllowed:true,guard:true});
 const reservation=nwPlanAddresses(v.allocation,v.allocation.namespaces[0].namespace,['building','path','owner','binding','connection'],m),ids=new Map(reservation.addresses.map(r=>[r.key,r.id]));
 const newBuilding={...b,id:ids.get('building'),origin:'reconstructed',geometry:{...g,transform:{...g.transform,y:g.transform.y+(sign===1?half:0)},polygons:[{outer:[{x:0,y:0},{x:W,y:0},{x:W,y:half},{x:0,y:half}],holes:[]}]},payload:{...p,ports:[{...port,point:{x:port.point.x,y:sign===1?0:half}}]}};
 const newPath={...path,id:ids.get('path'),origin:'reconstructed',geometry:{...path.geometry,points:[{x,y,z:0},{x,y:terminalY,z:0}]}};
 const entities=[newBuilding,newPath],relations=[
  {...owners[0],id:ids.get('owner'),sourceId:newBuilding.id},
  {...binding,id:ids.get('binding'),sourceId:newBuilding.id,targetId:newPath.id},
  {...connection,id:ids.get('connection'),sourceId:newPath.id,payload:{...connection.payload,targetPort:{...connection.payload.targetPort,distance,side}}}
 ];
 return {reservation,entities,relations,effects:nwReconSort([...entities,...relations].map(e=>({id:e.id,kind:e.kind,action:'create',actor:'automated'})))};
}
function nwReconCheckNewAuthority(project,spec,m){
 const authority=nwCreateAuthority(project.world,m);
 for(const e of spec.effects){m.spend();nwRequireAuthority(authority,e,{defaultAllowed:true});}
 nwRequireAuthority(authority,{id:spec.entities[0].id,actor:'automated',action:'reconstruct'},{defaultAllowed:true});
}
export function nwBuildReconstruction(base,cleared,rootId,m=nwCreateStructureMeter()){
 const s=nwReconSpec(base,cleared,rootId,m),w=cleared.world;
 const project={...cleared,world:{...w,allocation:s.reservation.allocation,entities:[...w.entities,...s.entities],relations:[...w.relations,...s.relations]}};
 nwReconCheckNewAuthority(project,s,m);
 const evidence=nwValidateRelationships(project,m);
 return {project,effects:s.effects,evidence};
}
// Actual records, not the generator write list, determine the projection.
// Prove exact fresh allocation, bounded replacement recipe and untouched
// cleared world; the coordinator separately verifies the whole old delta.
export function nwVerifyReconstructionDelta(base,after,rootId,reported,m=nwCreateStructureMeter()){
 const a=base.world,b=after.world,prior=new Set();
 for(const e of [...a.entities,...a.relations]){m.spend();prior.add(e.id);}
 const newEntities=[],newRelations=[],oldEntities=[],oldRelations=[];
 for(const [records,added,existing] of [[b.entities,newEntities,oldEntities],[b.relations,newRelations,oldRelations]])for(const e of records){m.spend();(prior.has(e.id)?existing:added).push(e);}
 const cleared={...after,world:{...b,allocation:a.allocation,entities:oldEntities,relations:oldRelations}};
 const expected=nwReconSpec(base,cleared,rootId,m);
 if(!nwReconEqual(newEntities,expected.entities,m)||!nwReconEqual(newRelations,expected.relations,m)||!nwReconEqual(b.allocation,expected.reservation.allocation,m)||!nwReconEqual(reported,expected.effects,m))nwReconFail('new record or allocation inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwReconCheckNewAuthority(after,expected,m);
 nwValidateRelationships(after,m);
 return cleared;
}

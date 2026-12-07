import {nwCreateAuthority} from './world-authority.js';
import {nwCreateStructureMeter,nwIsProceduralOrigin} from './world-structure.js';
import {NwDiagnosticError} from './world-diagnostic.js';

// AE-1: a common read-only policy seam. Origin supplies a default, not
// authority. No new persistent classification, lock system or permission.
export function nwAccessOriginClass(path){
 if(path?.kind!=='accessPath')return null;
 return nwIsProceduralOrigin(path.origin)?'automatic':'manual';
}
export function nwIsAutomaticPublicAccess(path){
 return nwAccessOriginClass(path)==='automatic'&&path.payload.rights==='public';
}
function nwAccessPolicyFail(message,id){
 throw new NwDiagnosticError('INVALID_INPUT','Native access policy: '+message,{affectedRecordIds:[id]},'access-policy');
}

// Inspect the original accepted dependency closure. This is advisory:
// actual transaction effects, replacement endpoints, creation scopes,
// exact consent and independent validation must still be checked by the
// coordinator. Do not use this result as Apply authorization.
export function nwInspectAccessPolicy(project,pathId,m=nwCreateStructureMeter()){
 const w=project.world,es=new Map(),bindings=[],connections=[],other=[];
 for(const e of w.entities){m.spend();es.set(e.id,e);}
 const path=es.get(pathId),originClass=nwAccessOriginClass(path);
 if(!originClass)nwAccessPolicyFail('select an access path',pathId);
 for(const r of w.relations){
  m.spend();if(r.kind==='access-binding'&&r.targetId===pathId)bindings.push(r);
  else if(r.kind==='connection'&&r.sourceId===pathId)connections.push(r);
  else if(r.sourceId===pathId||r.targetId===pathId)other.push(r);
 }
 const binding=bindings[0],edge=connections[0],consumer=es.get(binding?.sourceId),road=es.get(edge?.targetId);
 // The initial lifecycle slice is only an exclusive complete route.
 // Shared, closed, externally referenced or detached infrastructure is
 // not eligible for automatic lifecycle changes via this contract.
 const exclusive=bindings.length===1&&connections.length===1&&other.length===0&&consumer?.kind==='building'&&consumer.payload.functionalClass==='access-required'&&road?.kind==='road'&&path.payload.rights==='public'&&road.payload.rights==='public'&&binding.payload.providerPort.end!==edge.payload.sourcePort.end;
 const auth=nwCreateAuthority(w,m),automatic=originClass==='automatic';
 const decisions={};
 const hard=new Set(),explicit=new Set();
 function inspect(name,effects){
  const refused=[];
  for(const {id,action,guard=false,defaultAllowed=automatic} of effects){
   m.spend();
   const result=auth.resolve({targetId:id,actor:'automated',action,guard,defaultAllowed});
   if(!result.allowed){
    refused.push(Object.freeze({id,action,reason:result.reason,sources:result.sources}));
    if(result.reason==='hard-lock')for(const id of result.sources)hard.add(id);
    else if(result.reason!=='profile-default')for(const id of result.sources)explicit.add(id);
   }
  }
  decisions[name]=Object.freeze({allowed:refused.length===0,refused:Object.freeze(refused)});
 }
 // No lifecycle permission inferred from reshape permission. Read all
 // applicable action decisions; keep guard/default-denial distinct.
 const dependencyGuards=[
  ...bindings.map(r=>({id:r.id,action:'rebind',guard:true,defaultAllowed:true})),
  ...connections.map(r=>({id:r.id,action:'rebind',guard:true,defaultAllowed:true})),
  ...connections.map(r=>({id:r.targetId,action:'rebind',guard:true,defaultAllowed:true})),
  ...bindings.map(r=>({id:r.sourceId,action:'rebind',guard:true,defaultAllowed:true}))
 ];
 const links=[...bindings,...connections];
 const reshape=[{id:pathId,action:'reshape'},...dependencyGuards];
 const rebind=[{id:pathId,action:'rebind'},...links.map(r=>({id:r.id,action:'rebind'})),...dependencyGuards];
 const disconnect=[{id:pathId,action:'retire'},...links.flatMap(r=>[{id:r.id,action:'detach'},{id:r.id,action:'retire'}]),...bindings.map(r=>({id:r.sourceId,action:'detach',defaultAllowed:true})),...dependencyGuards];
 const rebuild=[...disconnect,{id:pathId,action:'reconstruct'},...bindings.map(r=>({id:r.sourceId,action:'connect',defaultAllowed:true}))];
 inspect('reshape',reshape);inspect('rebind',rebind);inspect('disconnect',disconnect);inspect('reconstruct',rebuild);
 const sorted=set=>Object.freeze([...set].sort((a,b)=>{m.spend();return a<b?-1:a>b?1:0;}));
 // A protection can be action-specific. Classification is a conservative
 // display summary, not a blanket denial of otherwise allowed actions.
 const classification=hard.size||explicit.size?'protected':originClass;
 return Object.freeze({pathId,originClass,classification,exclusive,
  eligibleForAutomaticLifecycle:automatic&&exclusive&&decisions.disconnect.allowed&&decisions.reconstruct.allowed,
  eligibleForAuthorizedLifecycle:exclusive&&decisions.disconnect.allowed&&decisions.reconstruct.allowed,
  hardProtections:sorted(hard),explicitDenials:sorted(explicit),decisions:Object.freeze(decisions)});
}

// U-05: permission and supported topology are independent of provenance.
// This does not grant permission to discard attached rules or locks.
export function nwRequireAccessLifecycle(policy,action){
 if(!['disconnect','reconstruct'].includes(action))throw new NwDiagnosticError('INTERNAL_VERIFICATION_DEFECT','Native access policy: invalid lifecycle action',{},'access-policy');
 const evidence={affectedRecordIds:[policy.pathId]};
 if(!policy.exclusive)throw new NwDiagnosticError('CANDIDATE_UNSUPPORTED','Native access policy: requires exclusive complete public access closure',evidence,'access-policy');
 if(!policy.decisions[action].allowed)throw new NwDiagnosticError('AUTHORITY_RESTRICTION','Native access policy: access lifecycle authority denied',evidence,'access-policy');
}

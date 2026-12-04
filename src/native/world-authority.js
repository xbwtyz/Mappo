import { NwDiagnosticError } from './world-diagnostic.js';
// NW-07: shared native permission resolution. Eligibility is not Apply authority.
import { nwCreateStructureMeter } from './world-structure.js';
import { nwValidateRelationships } from './world-relationships.js';
const NW_AUTH_ACTIONS=Object.freeze({rotate:['pose','geometry'],translate:['pose'],reshape:['geometry'],connect:['function'],detach:['function'],rebind:['function'],create:['existence'],retire:['existence','pose','geometry','function'],reconstruct:['existence','pose','geometry','function']});
const NW_AUTH_ASPECTS=['pose','geometry','existence','function'];
function nwAuthFail(s,code='INVALID_INPUT',evidence={}){throw new NwDiagnosticError(code,('Native authority: '+s).slice(0,1000),evidence,'authority');}
function nwAuthEq(a,b,m){if(a===b)return true;const x=JSON.stringify(a),y=JSON.stringify(b);m.spend(1+Math.ceil((x.length+y.length)/32));return x===y;}
function nwAuthIndex(w,m){
 const records=new Map(),scopes=new Set(),parents=new Map(),rules=new Map(),locks=new Map();
 for(const e of w.entities){m.spend();records.set(e.id,e);if(['region','settlement'].includes(e.kind))scopes.add(e.id);}
 for(const r of w.relations){m.spend();records.set(r.id,r);if(['admin-owner','member-of'].includes(r.kind)){const p=parents.get(r.sourceId)||new Set();p.add(r.targetId);parents.set(r.sourceId,p);}}
 for(const r of w.policies.rules){m.spend();const key=r.targetId+'|'+r.actor+'|'+r.action;rules.set(key,r);}
 for(const l of w.policies.locks){m.spend();const list=locks.get(l.targetId)||[];list.push(l);locks.set(l.targetId,list);}
 return {records,scopes,parents,rules,locks};
}
function nwAuthAncestors(index,starts,m){
 const visited=new Set(),todo=[...starts],out=new Set();
 while(todo.length){m.spend();const id=todo.pop();if(visited.has(id))continue;visited.add(id);
  if(index.scopes.has(id))out.add(id);
  for(const p of index.parents.get(id)||[]){m.spend();if(!visited.has(p))todo.push(p);}
 }
 return out;
}
function nwAuthScopes(index,record,m){
 const starts=Object.hasOwn(record,'sourceId')?[record.sourceId,record.targetId]:[record.id];
 const scopes=nwAuthAncestors(index,starts,m);scopes.delete(record.id);return scopes;
}
function nwAuthResult(allowed,reason,sources){return Object.freeze({allowed,reason,sources:Object.freeze([...sources].sort())});}
// Scope defaults are explicit administrative associations, never inferred
// from polygon area or physical proximity. Ambiguous scope cycles tie/deny.
export function nwCreateAuthority(w,m=nwCreateStructureMeter()){
 const index=nwAuthIndex(w,m);
 function resolve({targetId,actor,action,defaultAllowed=false,guard=false,recordOverride=null}){
  if(!['manual','automated'].includes(actor)||!Object.hasOwn(NW_AUTH_ACTIONS,action))nwAuthFail('unsupported effect');
  const r=recordOverride||index.records.get(targetId);if(!r)nwAuthFail('unknown target');
  const scopes=nwAuthScopes(index,r,m),ids=[targetId,...scopes],hard=[];
  for(const id of ids)for(const l of index.locks.get(id)||[]){m.spend();if(guard||NW_AUTH_ACTIONS[action].includes(l.aspect))hard.push(id);}
  if(hard.length)return nwAuthResult(false,'hard-lock',new Set(hard));
  const get=id=>index.rules.get(id+'|'+actor+'|'+action);
  const direct=get(targetId);if(direct)return nwAuthResult(direct.decision==='allow','direct-rule',[targetId]);
  const matches=[...scopes].filter(id=>{m.spend();return !!get(id);}),ancestry=new Map();
  for(const id of matches){const set=nwAuthAncestors(index,[id],m);set.delete(id);ancestry.set(id,set);}
  const maximal=matches.filter(id=>!matches.some(other=>{m.spend();return other!==id&&ancestry.get(other).has(id)&&!ancestry.get(id).has(other);}));
  if(maximal.length)return nwAuthResult(!maximal.some(id=>get(id).decision==='deny'),'inherited-rule',maximal);
  return nwAuthResult(defaultAllowed||actor==='manual','profile-default',[]);
 }
 return Object.freeze({resolve,scopesFor(targetId){const r=index.records.get(targetId);if(!r)nwAuthFail('unknown target');return Object.freeze([...nwAuthScopes(index,r,m)].sort());}});
}
export function nwRequireAuthority(authority,effect,options={}){
 const result=authority.resolve({...effect,targetId:effect.id,...options});
 if(!result.allowed)nwAuthFail((result.reason==='hard-lock'?'hard-protected':'permission denied by '+result.reason+' policy')+': '+effect.id,'AUTHORITY_RESTRICTION',{affectedRecordIds:[effect.id]});
 return result;
}
// Dedicated owner policy administration: one exact semantic row, no
// geometry or allocation authority. Candidate engines cannot invoke this
// host command as part of their proposals.
export function nwNormalizePolicy(q){
 if(!q||typeof q.targetId!=='string'||!['rule','lock'].includes(q.kind))nwAuthFail('invalid policy intent');
 if(q.kind==='rule'){
  if(!['manual','automated'].includes(q.actor)||!Object.hasOwn(NW_AUTH_ACTIONS,q.action)||!['allow','deny','inherit'].includes(q.decision))nwAuthFail('invalid rule');
  return Object.freeze({operation:'policy',targetId:q.targetId,kind:q.kind,actor:q.actor,action:q.action,decision:q.decision});
 }
 if(!NW_AUTH_ASPECTS.includes(q.aspect)||typeof q.enabled!=='boolean')nwAuthFail('invalid lock');
 return Object.freeze({operation:'policy',targetId:q.targetId,kind:q.kind,aspect:q.aspect,enabled:q.enabled});
}
function nwAuthPolicyKey(r,kind){return kind==='rule'?[r.targetId,r.actor,r.action].join('|'):[r.targetId,r.aspect].join('|');}
function nwAuthPolicyRows(w,i,m){
 const field=i.kind==='rule'?'rules':'locks',rows=w.policies[field],key=nwAuthPolicyKey(i,i.kind),out=[];
 for(const r of rows){m.spend();if(nwAuthPolicyKey(r,i.kind)!==key)out.push(r);}
 if(i.kind==='rule'&&i.decision!=='inherit')out.push({targetId:i.targetId,actor:i.actor,action:i.action,decision:i.decision});
 if(i.kind==='lock'&&i.enabled)out.push({targetId:i.targetId,aspect:i.aspect});
 const sorted=xs=>[...xs].sort((a,b)=>{m.spend();const x=nwAuthPolicyKey(a,i.kind),y=nwAuthPolicyKey(b,i.kind);return x<y?-1:x>y?1:0;});
 if(nwAuthEq(sorted(rows),sorted(out),m))nwAuthFail('no actual policy change');
 return {...w.policies,[field]:out};
}
export function nwBuildPolicy(base,intent,m=nwCreateStructureMeter()){
 const w=base.world,index=nwAuthIndex(w,m);
 if(!index.records.has(intent.targetId))nwAuthFail('unknown policy target');
 const policies=nwAuthPolicyRows(w,intent,m),project={...base,world:{...w,policies}};
 const evidence=nwValidateRelationships(project,m);
 return {project,intent,effects:[{id:intent.targetId,kind:'policy',action:intent.kind==='rule'?'set rule '+intent.actor+' '+intent.action+' '+intent.decision:(intent.enabled?'set ':'remove ')+'lock '+intent.aspect,actor:'owner'}],evidence};
}
export function nwVerifyPolicyDelta(base,after,i,reported,m=nwCreateStructureMeter()){
 const a=base.world,b=after.world;
 if(base.schemaVersion!==after.schemaVersion||!nwAuthEq({...a,policies:null},{...b,policies:null},m))nwAuthFail('policy edit changed non-policy facts','INTERNAL_VERIFICATION_DEFECT');
 const expected=nwAuthPolicyRows(a,i,m);
 if(!nwAuthEq(expected,b.policies,m))nwAuthFail('policy delta differs','INTERNAL_VERIFICATION_DEFECT');
 const action=i.kind==='rule'?'set rule '+i.actor+' '+i.action+' '+i.decision:(i.enabled?'set ':'remove ')+'lock '+i.aspect;
 if(!nwAuthEq(reported,[{id:i.targetId,kind:'policy',action,actor:'owner'}],m))nwAuthFail('policy effect inventory differs','INTERNAL_VERIFICATION_DEFECT');
 nwValidateRelationships(after,m);
 return reported;
}

// RW-1A: read-only accepted-revision policy audit. An explanation is not
// transaction authorization. Engine-specific default allowances are not inferred.
export function nwAuthorityAudit(project,targetId,revision,m=nwCreateStructureMeter()){
 const w=project.world,authority=nwCreateAuthority(w,m),scopes=authority.scopesFor(targetId),ids=new Set([targetId,...scopes]),rules=[],locks=[],decisions=[];
 for(const row of w.policies.rules){m.spend();if(ids.has(row.targetId))rules.push({...row});}
 for(const row of w.policies.locks){m.spend();if(ids.has(row.targetId))locks.push({...row});}
 for(const actor of ['manual','automated'])for(const action of Object.keys(NW_AUTH_ACTIONS)){
  m.spend();const restrictive=authority.resolve({targetId,actor,action,defaultAllowed:false}),permissive=authority.resolve({targetId,actor,action,defaultAllowed:true});
  decisions.push({actor,action,allowedWithoutOptIn:restrictive.allowed,allowedWithDefaultAllowance:permissive.allowed,reason:restrictive.reason,sources:[...restrictive.sources]});
 }
 const compare=(a,b)=>a<b?-1:a>b?1:0;
 rules.sort((a,b)=>{m.spend();return compare(nwAuthPolicyKey(a,'rule'),nwAuthPolicyKey(b,'rule'));});
 locks.sort((a,b)=>{m.spend();return compare(nwAuthPolicyKey(a,'lock'),nwAuthPolicyKey(b,'lock'));});
 return {targetId,revision,scopes:[...scopes],rules,locks,decisions};
}

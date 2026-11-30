import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {SecureIdentityHost} from '../src/core/secure-identity-host.js';
import {defaultWorkspace,roundTripProjectDocument} from '../src/data/project-format.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
import {createMountedAresRoadRecovery,createRoadRecoveryModes} from '../src/editor/ares-road-recovery-mounted.js';
import {recoverAresDetachedCity} from '../scripts/development/research/ares-p7-browser-recovery.mjs';
import {replayAresDetachedCity} from '../scripts/development/research/ares-p7-detached-replay.mjs';
import {materializeFreshBoundaryCase} from '../scripts/development/research/ares-p7-fresh-boundary-input.mjs';
import {createHash} from 'node:crypto';

function fixture(){
 const accepted=new SecureIdentityHost();
 accepted.adopt(createProject({seed:'c2-planned',size:'small',morphology:'planned'}));
 const project=accepted.view().project;
 let override=null;
 let draft={draftRevision:1,roadIds:['RD-0113','RD-0114'],offset:{x:.05,y:0},workspace:defaultWorkspace(project),savedDistrictCount:0};
 return {project,host:{view:()=>override??accepted.view(),commit:cmd=>accepted.commit(cmd),replay:cmd=>accepted.replay(cmd)},
  read:()=>draft,changeDraft(){draft={...draft,draftRevision:2};},
  changeView(){const view=accepted.view();override={...view,context:{...view.context,revision:1}};}};
}
test('mounted ARES binds host-allocated preview and applies preserving recovery exactly once',{timeout:240000},async()=>{
 const f=fixture(),original=aresReplayJson(f.project),phases=[];
 let binding,disposed=0,replays=0;
 const session=createMountedAresRoadRecovery(f.host,f.read,()=>phases.push(session.state?.phase),{
  makeClient:(getBinding,{onProgress})=>{
   binding=getBinding();return {
    async search(){const result=await recoverAresDetachedCity(JSON.parse(binding.projectJson),binding.input,{onProgress});return {result,resultJson:aresReplayJson(result)};},
    async replay(json){replays++;const result=await replayAresDetachedCity(JSON.parse(binding.projectJson),binding.input,JSON.parse(json));return {result};},
    dispose(){disposed++;}
   };
  }
 });
 assert.equal(await session.start({destruction:true}),true);
 assert.equal(binding.input.operation.revision,0);
 assert.equal(binding.input.operation.permissions.destruction,true);
 assert.equal(replays,1);assert.ok(disposed);
 assert.ok(phases.includes('searching')&&phases.includes('verifying'));
 assert.equal(session.state.phase,'preview-ready');assert.equal(session.state.preview.authority,'none');
 assert.equal(session.state.geometry.verified,true);
 assert.ok(session.state.preview.summary.modified.length>0);
 const preview=session.state.preview;
 assert.equal(session.state.authorized,false);
 assert.equal(preview.candidateFingerprint,createHash('sha256').update(aresReplayJson(preview.candidate)).digest('hex'));
 assert.equal(session.authorize({...preview}),false);
 assert.equal(session.authorize(preview),true);assert.equal(session.state.authorized,true);
 assert.equal(session.authorize(preview),false);assert.equal(session.revoke(),true);
 assert.equal(session.state.authorized,false);
 await assert.rejects(session.apply(),/authorization required/);
 assert.equal(session.authorize(preview),true);
 assert.ok(Object.isFrozen(session.state));assert.equal(session.state.evidence,undefined);
 assert.equal(aresReplayJson(f.project),original);assert.equal(f.host.view().context.revision,0);
 const accepted=await session.apply();
 assert.equal(replays,2);assert.equal(f.host.view().context.revision,1);
 assert.equal(f.host.view().history.length,1);
 assert.equal(JSON.stringify(accepted.project),JSON.stringify(preview.candidate));
 assert.equal(session.state,null);
 await assert.rejects(session.apply(),/authorization required/);
 assert.equal(f.host.view().context.revision,1);
});
test('mounted ARES cancels and rejects stale search and replay completions',async()=>{
 for(const stage of ['search','replay']){
  const f=fixture();let resolveSearch,resolveReplay,replayCalls=0,disposed=0;
  const search=new Promise(r=>{resolveSearch=r;});const replay=new Promise(r=>{resolveReplay=r;});
  const session=createMountedAresRoadRecovery(f.host,f.read,()=>{},{
   makeClient:()=>({search:()=>search,replay:()=>{replayCalls++;return replay;},dispose(){disposed++;}})
  });
  const pending=session.start();
  if(stage==='search'){f.changeDraft();session.invalidate();resolveSearch({result:{status:'verified-detached-road-movement'},resultJson:'{}'});}
  else{
   resolveSearch({result:{status:'verified-detached-road-movement'},resultJson:'{}'});
   await Promise.resolve();assert.equal(replayCalls,1);f.changeView();session.invalidate();resolveReplay({result:{status:'verified-detached-candidate'}});
  }
  assert.equal(await pending,false);assert.equal(session.state,null);assert.ok(disposed);
  if(stage==='search')assert.equal(replayCalls,0);
 }
});
test('mounted ARES refusal and unsupported policy never expose a candidate',async()=>{
 const f=fixture();let replayCalls=0;
 const session=createMountedAresRoadRecovery(f.host,f.read,()=>{},{
  makeClient:()=>({search:async()=>({result:{status:'refused',reason:'bounded refusal'}}),replay(){replayCalls++;},dispose(){}})
 });
 assert.equal(await session.start(),false);assert.equal(session.state.phase,'refused');
 assert.equal(session.state.preview,null);assert.equal(replayCalls,0);
 await assert.rejects(session.start({trialWork:128000000}),/Unsupported/);
 assert.equal(session.state,null);
});

test('recovery mode routes explicit preview, keeps ordinary SRE Apply, and never borrows its token',async()=>{
 let spatialState=null,aresState=null,policy={permissions:{destruction:true}},applyCalls=0,invalidations=0;
 const spatial={get state(){return spatialState;},get policy(){return policy;},busy:false,
  start(){spatialState={phase:'ready',review:{token:'sre-only'}};return true;},
  cancel(){spatialState=null;},invalidate(){spatialState=null;invalidations++;},
  setPolicy(input){policy=input;spatialState=null;},stop:()=>true,resume:()=>true,reviewBest:()=>true,
  async apply(){applyCalls++;return {ok:true};}};
 const ares={get state(){return aresState;},busy:false,
  async start(input){assert.deepEqual(input,{destruction:true,trialWork:16000000});aresState={phase:'preview-ready',preview:{authority:'none'}};return true;},
  async apply(){throw Error('Current exact ARES review authorization required.');},
  invalidate(){aresState=null;},cancel(){aresState=null;return true;}};
 const modes=createRoadRecoveryModes(spatial,ares);
 assert.equal(modes.start(),true);assert.equal((await modes.apply()).ok,true);assert.equal(applyCalls,1);
 assert.equal(await modes.startAres(),true);assert.equal(modes.mode,'ares');assert.equal(spatialState,null);
 assert.equal(modes.state.phase,'preview-ready');assert.equal(modes.stop(),false);assert.equal(modes.resume(),false);
 await assert.rejects(modes.apply(),/authorization required/);assert.equal(applyCalls,1);
 aresState=null;await assert.rejects(modes.apply(),/authorization required/);assert.equal(applyCalls,1);
 assert.equal(modes.cancel(),true);assert.equal(modes.mode,'spatial');assert.equal(modes.state,null);
 modes.setPolicy({permissions:{destruction:true,alternativeFrontage:true}});assert.equal(modes.aresAllowed,false);assert.equal(modes.startAres(),false);
 modes.invalidate();assert.equal(invalidations,1);
});

test('real structural recovery commits exact host IDs and supports chronological Undo/Redo',{timeout:240000},async()=>{
 const f=materializeFreshBoundaryCase('p7:fresh:p6-linear-01'),op=f.context.operation;
 const host=new SecureIdentityHost();host.adopt(f.project);
 const view=host.view(),project=view.project;
 let draft={draftRevision:1,roadIds:op.editedRefs.map(r=>r.id),offset:op.geometry.offset,workspace:defaultWorkspace(project),savedDistrictCount:0};
 const before=aresReplayJson(project);
 const session=createMountedAresRoadRecovery(host,()=>draft,()=>{},{
  makeClient:getBinding=>({
   async search(){const b=getBinding(),result=await recoverAresDetachedCity(JSON.parse(b.projectJson),b.input);return {result,resultJson:aresReplayJson(result)};},
   async replay(json){const b=getBinding();return {result:await replayAresDetachedCity(JSON.parse(b.projectJson),b.input,JSON.parse(json))};},
   dispose(){}
  })
 });
 assert.equal(await session.start({destruction:true}),true,session.state?.message);
 const preview=session.state.preview,summary=preview.summary;
 assert.ok(summary.retired.length>0&&summary.added.length>0&&summary.modified.length>0);
 for(const row of summary.retired){
  assert.ok(project.city[row.collection].some(r=>r.id===row.id));
  assert.ok(!preview.candidate.city[row.collection].some(r=>r.id===row.id));
 }
 for(const row of summary.added){
  assert.ok(!project.city[row.collection].some(r=>r.id===row.id));
  assert.ok(preview.candidate.city[row.collection].some(r=>r.id===row.id));
 }
 assert.equal(session.authorize({...preview,summary:{...summary,retired:[]}}),false);
 assert.equal(session.authorize(preview),true);assert.equal(session.state.authorized,true);
 assert.equal(aresReplayJson(project),before);
 assert.equal(session.revoke(),true);assert.equal(session.authorize(preview),true);
 const accepted=await session.apply();
 assert.equal(host.view().context.revision,1);
 assert.equal(host.view().history.length,1);
 assert.equal(JSON.stringify(accepted.project),JSON.stringify(preview.candidate));
 assert.ok(Object.keys(accepted.project.identityAllocation.namespaces).includes(view.context.namespace));
 assert.deepEqual(accepted.project.options.boundary,accepted.project.city.survey.boundary);
 assert.equal(JSON.stringify(roundTripProjectDocument(accepted.project,accepted.workspace).project),JSON.stringify(accepted.project));
 const undo=host.replay({direction:'undo',context:host.view().context,workspace:accepted.workspace});
 assert.equal(JSON.stringify(undo.project.city),JSON.stringify(project.city));
 assert.deepEqual(undo.project.options,project.options);
 assert.deepEqual(undo.project.identityAllocation,accepted.project.identityAllocation);
 const redo=host.replay({direction:'redo',context:host.view().context,workspace:undo.workspace});
 assert.equal(JSON.stringify(redo.project),JSON.stringify(accepted.project));
 assert.equal(host.view().context.revision,3);
 assert.equal(aresReplayJson(project),before);
 draft={...draft,draftRevision:2};
 assert.equal(session.state,null);assert.equal(session.authorize(preview),false);assert.equal(session.revoke(),false);
 session.invalidate();assert.equal(session.state,null);
});

test('authorized ARES Apply refuses a stale draft during independent replay without consuming accepted state',async()=>{
 const f=fixture(),view=f.host.view();
 let release,clients=0;
 const hold=new Promise(resolve=>{release=resolve;});
 const session=createMountedAresRoadRecovery(f.host,f.read,()=>{},{
  makeClient:getBinding=>{
   const nth=++clients,b=getBinding();
   return {
    async search(){const result=await recoverAresDetachedCity(JSON.parse(b.projectJson),b.input);return {result,resultJson:aresReplayJson(result)};},
    async replay(json){if(nth===2)await hold;return {result:await replayAresDetachedCity(JSON.parse(b.projectJson),b.input,JSON.parse(json))};},
    dispose(){}
   };
  }
 });
 assert.equal(await session.start(),true,session.state?.message);
 const preview=session.state.preview;
 assert.equal(session.authorize(preview),true);
 const applying=session.apply();
 f.changeDraft();
 assert.equal(session.state,null);
 assert.equal(session.authorize(preview),false);
 assert.equal(session.revoke(),false);
 release();
 await assert.rejects(applying,/changed during Apply/);
 assert.equal(f.host.view(),view);
 assert.equal(view.history.length,0);
 await assert.rejects(session.apply(),/authorization required/);
 session.invalidate();
});

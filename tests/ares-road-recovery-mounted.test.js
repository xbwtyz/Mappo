import test from 'node:test';
import assert from 'node:assert/strict';
import {createProject} from '../src/core/city-model.js';
import {aresReplayJson} from '../src/core/ares-diagnostic-replay.js';
import {createMountedAresRoadRecovery} from '../src/editor/ares-road-recovery-mounted.js';
import {recoverAresDetachedCity} from '../scripts/development/research/ares-p7-browser-recovery.mjs';
import {replayAresDetachedCity} from '../scripts/development/research/ares-p7-detached-replay.mjs';

function fixture(){
 const project=createProject({seed:'c2-planned',size:'small',morphology:'planned'});
 let view={project,context:{projectId:'mounted-ares-test',revision:17}};
 let draft={draftRevision:1,roadIds:['RD-0113','RD-0114'],offset:{x:.05,y:0},workspace:{},savedDistrictCount:0};
 return {project,host:{view:()=>view},read:()=>draft,changeDraft(){draft={...draft,draftRevision:2};},
  changeView(){view={...view,context:{...view.context,revision:18}};}};
}
test('mounted detached ARES binds a real Roads draft, independently replays and previews without Apply',{timeout:240000},async()=>{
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
 assert.equal(binding.input.operation.revision,17);
 assert.equal(binding.input.operation.permissions.destruction,true);
 assert.equal(replays,1);assert.ok(disposed);
 assert.ok(phases.includes('searching')&&phases.includes('verifying'));
 assert.equal(session.state.phase,'preview-ready');assert.equal(session.state.preview.authority,'none');
 assert.equal(session.state.geometry.verified,true);
 assert.ok(session.state.preview.summary.modified.length>0);
 assert.equal(typeof session.apply,'undefined');assert.equal(aresReplayJson(f.project),original);
 assert.equal(session.cancel(),true);assert.equal(session.state,null);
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

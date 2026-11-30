import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {observeBuildingApp} from '../tests/helpers/building-app.js';
import {materializeFreshBoundaryCase} from './development/research/ares-p7-fresh-boundary-input.mjs';
import {createProjectDocument} from '../src/data/project-format.js';
import {buildRoadGraph} from '../src/core/road-graph.js';
import {resolveRoadGroupB1} from '../src/core/road-group-b1.js';

const fixture=materializeFreshBoundaryCase('p7:fresh:p6-linear-01'),op=fixture.context.operation;
const ids=op.editedRefs.map(r=>r.id),offset=op.geometry.offset;
const dir=new URL('../artifacts/ares-royal-inspection/',import.meta.url);
await mkdir(dir,{recursive:true});
const html=await readFile(new URL('../index.html',import.meta.url),'utf8'),file=new URL('mappo.html',dir);
await writeFile(file,observeBuildingApp(html,`
globalThis.royalInspection={
 choose:ids=>{const s=roadWorkspace.session;for(const [i,id] of ids.entries())
  if(!s.requestSelectionA1({kind:'road',id},{toggle:i>0}))throw Error('Inspection road unavailable: '+id);},
 eligible:()=>roadWorkspace.sreEligible(),
 phase:()=>roadWorkspace.sre.state?.phase,
 summary:()=>roadWorkspace.sre.state?.preview?.summary,
 candidate:()=>JSON.stringify(roadWorkspace.sre.state.preview.candidate),
 project:()=>JSON.stringify(project),
 nativeFixture:options=>JSON.stringify(createProjectDocument(createProject(options))),
 intent:()=>({ids:roadWorkspace.session.roadGroupB1?.selectedRoadIds,offset:roadWorkspace.session.roadIntentOffset}),
 workspace:()=>captureWorkspace().workspace,
 revision:()=>secureIdentityHost.view().context.revision,
 history:()=>secureIdentityHost.view().history.length,
 undo:()=>d01MoveHistory('undo'),redo:()=>d01MoveHistory('redo')
};`,{legacy:false}));
const engines={chromium,firefox},failures=[];
for(const name of process.env.MAPPO_QA_ENGINE?[process.env.MAPPO_QA_ENGINE]:Object.keys(engines)){
 const browser=await engines[name].launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:true,acceptDownloads:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  // Test-only observations of worker lifecycle and existing transport stats.
  // Never intercept or modify inputs, results, or application authorization.
  await page.addInitScript(()=>{
   const NativeWorker=globalThis.Worker,rows=[],active=new Set();
   globalThis.royalMetrics={rows,peakActive:0,maxHeartbeatGapMs:0};
   let previous=performance.now();
   setInterval(()=>{const now=performance.now();royalMetrics.maxHeartbeatGapMs=Math.max(royalMetrics.maxHeartbeatGapMs,now-previous);previous=now;},25);
   globalThis.Worker=class extends NativeWorker{
    constructor(url,options){
     super(url,options);if(options?.name!=='mappo-ares-recovery')return;
     const row={start:performance.now(),kind:null,finished:false};rows.push(row);active.add(row);
     royalMetrics.peakActive=Math.max(royalMetrics.peakActive,active.size);this.royalRow=row;
     this.addEventListener('message',({data})=>{
      if(typeof data?.resultJson==='string'){
       const result=JSON.parse(data.resultJson);
       row.status=result.status;row.reason=result.reason;row.provenance=result.provenance;row.verification=result.verification??null;row.counts=result.counts;
       row.stats=result.stats;row.attempts=result.attempts?.map(a=>({arm:a.arm,status:a.status,reason:a.reason,stage:a.stage}));
       row.resultBytes=new TextEncoder().encode(data.resultJson).length;
      }
     });
    }
    postMessage(data,...args){if(this.royalRow){this.royalRow.kind=data.kind;this.royalRow.operation=data.input?.operation;}return super.postMessage(data,...args);}
    terminate(){const row=this.royalRow;if(row&&!row.finished){row.finished=true;row.elapsedMs=performance.now()-row.start;active.delete(row);}return super.terminate();}
   };
  });
  await page.goto(file.href+'?seed=c2-planned&size=small&shape=planned');
  await page.waitForFunction(()=>__buildingQA.state().files.ready);
  const el=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>royalInspection.project());
  const open=async (bytes,label)=>{
   await el('projectFileInput').setInputFiles({name:label+'.mappo.json',mimeType:'application/json',buffer:Buffer.from(bytes)});
   await el('loadPreview').waitFor({state:'visible'});
   await el('openProjectButton').click();
   await page.waitForFunction(()=>!__buildingQA.state().files.busy&&!__buildingQA.state().files.opening&&document.getElementById('fileStatus').textContent.startsWith('Opened '));
  };
  const edit=async (roadIds,delta)=>{
   await page.getByRole('tab',{name:'Roads',exact:true}).click();
   await page.waitForFunction(()=>__buildingQA.state().roadWorkspace.active);
   await page.evaluate(ids=>royalInspection.choose(ids),roadIds);
   await el('roadMenuEdit').click();
   await el('roadIntentDxC1').fill(String(delta.x));
   await el('roadIntentDyC1').fill(String(delta.y));
   await page.waitForFunction(()=>royalInspection.eligible(),null,{timeout:120000});
   await el('roadMenuReview').click();
  };
  const nodeDoc=JSON.stringify(createProjectDocument(fixture.project));
  const nativeDoc=await page.evaluate(options=>royalInspection.nativeFixture(options),{
   seed:fixture.project.seed,size:fixture.project.options.size,morphology:fixture.project.options.morphology});
  const native=JSON.parse(nativeDoc).project,node=JSON.parse(nodeDoc).project;
  const differences=[];
  function diff(a,b,path='project'){
   if(differences.length>=8||Object.is(a,b))return;
   if(a&&b&&typeof a==='object'&&typeof b==='object'){
    for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],path+'.'+k);
   }else differences.push({path,node:a,browser:b});
  }
  diff(node,native);
  console.log('ROYAL_SOURCE_DIAGNOSTIC '+JSON.stringify({browser:name,ids,offset,identical:JSON.stringify(node)===JSON.stringify(native),differences}));
  // Exact source reproduction is a safety constraint; run the structural
  // acceptance on the current browser's own deterministic generator output.
  // No caller-provided provenance, relaxed equality, or fabricated witness.
  await open(nativeDoc,'structural-browser-native-source');
  const before=await snapshot(),original=JSON.parse(before);
  assert.deepEqual(original,native);
  await edit(ids,offset);
  const intent=await page.evaluate(()=>royalInspection.intent());
  console.log('ROYAL_INTENT '+JSON.stringify({browser:name,intent,expected:{ids,offset}}));
  assert.deepEqual([...intent.ids].sort(),[...ids].sort());
  assert.deepEqual(intent.offset,offset);
  await el('roadSreDestruction').setChecked(true);
  await el('roadAresStart').click();
  await page.waitForFunction(()=>['preview-ready','refused','error'].includes(royalInspection.phase()),null,{timeout:240000});
  console.log('ROYAL_SEARCH_DIAGNOSTIC '+JSON.stringify({browser:name,phase:await page.evaluate(()=>royalInspection.phase()),status:await el('roadSreStatus').textContent(),metrics:await page.evaluate(()=>royalMetrics)}));
  assert.equal(await page.evaluate(()=>royalInspection.phase()),'preview-ready',await el('roadSreStatus').textContent());
  const summary=await page.evaluate(()=>royalInspection.summary());
  assert.ok(summary.retired.length&&summary.added.length&&summary.modified.length,'Actual structural changes required');
  const reviewed=await page.evaluate(()=>royalInspection.candidate()),expected=JSON.parse(reviewed);
  assert.equal(await snapshot(),before);
  assert.equal(await el('roadApplyB4').isDisabled(),true);
  await el('roadAresAuthorize').click();
  await el('roadAresAuthorize').click();
  assert.equal(await el('roadApplyB4').isDisabled(),true);
  await el('roadAresAuthorize').click();
  const revision=await page.evaluate(()=>royalInspection.revision());
  await el('roadApplyB4').click();
  await page.waitForFunction(r=>royalInspection.revision()===r+1,revision,{timeout:240000});
  assert.equal(await snapshot(),reviewed);
  assert.equal(await page.evaluate(()=>royalInspection.history()),1);
  assert.deepEqual(expected.options.boundary,expected.city.survey.boundary);
  assert.deepEqual(await page.evaluate(()=>royalInspection.workspace().editor.boundary),expected.city.survey.boundary);
  assert.equal(await page.evaluate(()=>royalInspection.undo()),true);
  const undo=JSON.parse(await snapshot());
  assert.deepEqual(undo.city,original.city);assert.deepEqual(undo.options,original.options);
  assert.deepEqual(undo.identityAllocation,expected.identityAllocation);
  assert.deepEqual(await page.evaluate(()=>royalInspection.workspace().editor.boundary),original.city.survey.boundary);
  assert.equal(await page.evaluate(()=>royalInspection.redo()),true);
  assert.equal(await snapshot(),reviewed);
  // Actual portable download and reopen, not a synthetic host replacement.
  if(!await el('projectMenu').isVisible())await el('projectMenuButton').click();
  const download=page.waitForEvent('download',{timeout:20000});
  await el('saveProjectButton').click();
  const exported=await readFile(await (await download).path(),'utf8');
  assert.deepEqual(JSON.parse(exported).project,expected);
  await open(exported,'structural-roundtrip');
  assert.equal(await snapshot(),reviewed);
  assert.equal(await page.evaluate(()=>royalInspection.history()),0);
  console.log('PASS '+name+' destructive structural Apply, paired boundary, Undo/Redo, high-water and real portable download/reopen');
  // A second edit on the already edited city must rebind and not import
  // stale authorization or destructively regenerate unknown source data.
  assert.ok(ids.every(id=>expected.city.roads.some(r=>r.id===id)));
  // Reconstructing the neighborhood can change the selected roads' adjacency
  // or protected attachments even when all original IDs survive. Resolve
  // a legal group against the actual reopened graph, not the old topology.
  const graph=buildRoadGraph(expected.city);
  const originalGroup=resolveRoadGroupB1(graph,ids);
  let followup=originalGroup.eligible?ids:null;
  if(!followup){
   for(const road of expected.city.roads){
    const neighbors=new Set([...(graph.incidentRoads.get(road.a)??[]),...(graph.incidentRoads.get(road.b)??[])]);
    for(const neighbor of neighbors){
     if(neighbor===road.id)continue;
     const pair=[road.id,neighbor];
     if(resolveRoadGroupB1(graph,pair).eligible){followup=pair;break;}
    }
    if(followup)break;
   }
  }
  assert.ok(followup,'Expected an eligible group in reopened reconstructed city');
  console.log('ROYAL_FOLLOWUP '+JSON.stringify({browser:name,originalEligible:originalGroup.eligible,issues:originalGroup.issues,followup}));
  await edit(followup,{x:0.05,y:0});
  const nextIntent=await page.evaluate(()=>royalInspection.intent());
  assert.deepEqual([...nextIntent.ids].sort(),[...followup].sort());
  assert.deepEqual(nextIntent.offset,{x:0.05,y:0});
  await el('roadSreDestruction').setChecked(false);
  await el('roadAresStart').click();
  await page.waitForFunction(()=>['preview-ready','refused','error'].includes(royalInspection.phase()),null,{timeout:240000});
  const second=await page.evaluate(()=>royalInspection.phase());
  assert.ok(['preview-ready','refused'].includes(second),await el('roadSreStatus').textContent());
  if(second==='preview-ready'){
   const next=await page.evaluate(()=>royalInspection.summary());
   assert.equal(next.retired.length,0);assert.equal(next.added.length,0);
  }
  assert.equal(await page.evaluate(()=>__buildingQA.state().roadWorkspace.sre.state?.authorized??false),false);
  assert.equal(await el('roadApplyB4').isDisabled(),true);
  await el('roadSreCancel').click();
  assert.equal(await snapshot(),reviewed);
  assert.equal(await page.evaluate(()=>royalInspection.history()),0);
  const metrics=await page.evaluate(()=>royalMetrics);
  assert.equal(metrics.peakActive,1);
  assert.ok(metrics.rows.length>=4&&metrics.rows.every(r=>r.finished));
  for(const row of metrics.rows.filter(r=>r.stats)){
   assert.ok(row.stats.work<=64000000&&row.stats.expansions<=262144);
  }
  assert.deepEqual(errors,[]);
  console.log('ROYAL_INSPECTION '+JSON.stringify({browser:name,fixture:'p7:fresh:p6-linear-01',summary:{retired:summary.retired.length,added:summary.added.length,modified:summary.modified.length,boundaryChanged:summary.boundaryChanged},second,metrics}));
  console.log('PASS '+name+' destructive structural browser Apply, boundary, Undo/Redo, portable save/reopen, second non-destructive review and cancellation');
 }catch(error){failures.push(name+': '+(error.stack??error.message));console.error(failures.at(-1));}
 finally{await browser.close();}
}
if(failures.length)throw Error('Royal Inspection failed: '+failures.length+' browser(s)');

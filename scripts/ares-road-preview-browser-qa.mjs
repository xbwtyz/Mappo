import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {chromium,firefox} from 'playwright';
import {observeBuildingApp} from '../tests/helpers/building-app.js';
const dir=new URL('../artifacts/ares-road-preview/',import.meta.url);
await mkdir(dir,{recursive:true});
const file=new URL('mappo.html',dir);
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
await writeFile(file,observeBuildingApp(html,`
globalThis.aresRoadQA={
 choose:()=>{const s=roadWorkspace.session;
  if(!s.requestSelectionA1({kind:'road',id:'RD-0113'}))throw Error('First ARES road unavailable');
  if(!s.requestSelectionA1({kind:'road',id:'RD-0114'},{toggle:true}))throw Error('Second ARES road unavailable');
 },
 snapshot:()=>JSON.stringify(project),phase:()=>roadWorkspace.sre.state?.phase,
 eligible:()=>roadWorkspace.sreEligible(),
 candidate:()=>JSON.stringify(roadWorkspace.sre.state.preview.candidate),
 revision:()=>secureIdentityHost.view().context.revision,
 history:()=>secureIdentityHost.view().history.length,
 undo:()=>d01MoveHistory('undo'),redo:()=>d01MoveHistory('redo')
};`,{legacy:false}));
const engines={chromium,firefox};
for(const name of process.env.MAPPO_QA_ENGINE?[process.env.MAPPO_QA_ENGINE]:Object.keys(engines)){
 const browser=await engines[name].launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(file.href+'?seed=c2-planned&size=small&shape=planned');
  await page.waitForFunction(()=>__buildingQA.state().files.ready);
  const el=id=>page.locator('#'+id),snapshot=()=>page.evaluate(()=>aresRoadQA.snapshot());
  const before=await snapshot();
  await page.getByRole('tab',{name:'Roads',exact:true}).click();
  await page.waitForFunction(()=>__buildingQA.state().roadWorkspace.active);
  await page.evaluate(()=>aresRoadQA.choose());
  await el('roadMenuEdit').click();
  await el('roadIntentDxC1').fill('0.05');
  await page.waitForFunction(()=>aresRoadQA.eligible(),null,{timeout:120000});
  await el('roadMenuReview').click();
  await el('roadSreFrontage').setChecked(true);
  assert.equal(await el('roadAresStart').isDisabled(),true);
  await el('roadSreFrontage').setChecked(false);
  await el('roadSreDestruction').setChecked(true);
  await el('roadAresStart').click();
  // Cancel a real in-flight or completed request; never allow it to Apply.
  await el('roadSreCancel').click();
  assert.equal(await snapshot(),before);
  assert.equal(await page.evaluate(()=>aresRoadQA.phase()),undefined);
  await el('roadAresStart').click();
  await page.waitForFunction(()=>['preview-ready','refused','error'].includes(aresRoadQA.phase()),null,{timeout:240000});
  assert.equal(await page.evaluate(()=>aresRoadQA.phase()),'preview-ready',await el('roadSreStatus').textContent());
  assert.equal(await el('roadApplyB4').isDisabled(),true);
  assert.equal(await page.evaluate(()=>__buildingQA.state().roadWorkspace.session.previewGeometry?.verified),true);
  assert.equal(await page.evaluate(()=>__buildingQA.state().roadWorkspace.sre.state.preview.authority),'none');
  assert.equal(await snapshot(),before);
  await el('roadComparisonToggle').click();
  assert.equal(await page.evaluate(()=>!!__buildingQA.state().roadWorkspace.comparisonCandidate()),true);
  const reviewed=await page.evaluate(()=>aresRoadQA.candidate());
  const revision=await page.evaluate(()=>aresRoadQA.revision());
  await el('roadAresAuthorize').click();
  assert.equal(await page.evaluate(()=>__buildingQA.state().roadWorkspace.sre.state.authorized),true);
  assert.equal(await el('roadApplyB4').isDisabled(),false);
  assert.equal(await snapshot(),before);
  await el('roadAresAuthorize').click();
  assert.equal(await page.evaluate(()=>__buildingQA.state().roadWorkspace.sre.state.authorized),false);
  assert.equal(await el('roadApplyB4').isDisabled(),true);
  await el('roadAresAuthorize').click();
  await el('roadApplyB4').click();
  await page.waitForFunction(r=>aresRoadQA.revision()===r+1,revision,{timeout:240000});
  assert.equal(await snapshot(),reviewed);
  assert.equal(await page.evaluate(()=>aresRoadQA.history()),1);
  assert.equal(await page.evaluate(()=>aresRoadQA.undo()),true);
  const undone=JSON.parse(await snapshot()),original=JSON.parse(before);
  assert.deepEqual(undone.city,original.city);assert.deepEqual(undone.options,original.options);
  assert.equal(await page.evaluate(()=>aresRoadQA.redo()),true);
  assert.equal(await snapshot(),reviewed);
  assert.deepEqual(errors,[]);
  console.log('PASS '+name+' ARES offline preview, cancellation, exact authorization/revocation, independently verified Apply, Undo and Redo');
 }finally{await browser.close();}
}

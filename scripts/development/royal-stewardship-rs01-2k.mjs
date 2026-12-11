// Focused local reproduction. The longer waterfront journey remains in qualification.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium,firefox} from 'playwright';
import {verifyNativePreview} from './native-playable.mjs';
import {waters2kInputs} from './royal-waters-2k-browser.mjs';

const build=await verifyNativePreview();
const input=waters2kInputs().document;
const file={name:'waterfront.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(input))};
const fixture=createHash('sha256').update(file.buffer).digest('hex');
const url=new URL('../../artifacts/native-preview/mappo-new-world.html',import.meta.url).href;
for(const engine of [chromium,firefox]){
 const browser=await engine.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1600,height:1000}});
  const get=id=>page.locator('#nw-'+id);
  const snapshot=()=>page.evaluate(()=>{
   const {project:{world},revision}=Mappo.world.getSnapshot();
   return {id:world.id,revision,buildings:world.entities.filter(e=>e.kind==='building').length,
    water:world.entities.filter(e=>e.kind==='waterBody').map(e=>e.id),history:Mappo.edit.history()};
  });
  async function load(expectDecision){
   await get('open').setInputFiles(file);
   await page.waitForFunction(()=>!document.querySelector('#nw-open').hasAttribute('aria-busy'));
   assert.equal(await get('replace').isVisible(),expectDecision,await get('status').textContent());
  }
  async function cancelThenReplace(before){
   await load(true);
   await get('replace-cancel').click();
   assert.deepEqual(await snapshot(),before);
   await load(true);
   await get('replace-discard').click();
   assert.equal(await get('status').textContent(),'Native archive opened');
   const after=await snapshot();
   assert.equal(after.id,input.project.world.id);
   assert.equal(after.revision,before.revision+1);
   assert.equal(after.buildings,2048);
   assert.equal(after.history.undo+after.history.redo,0);
   return after;
  }
  await page.goto(url);
  await load(false);
  const clean=await snapshot();
  assert.equal(clean.buildings,2048);
  await get('generate').click();
  const generated=await snapshot();
  assert.equal(generated.buildings,24);
  await cancelThenReplace(generated);
  await page.evaluate(()=>{
   const outer=[{x:120,y:-20},{x:160,y:-20},{x:160,y:20},{x:120,y:20}];
   const review=Mappo.edit.preview({operation:'automatic-crossing',edit:{
    operation:'container-create',containerKind:'waterBody',waterKind:'lake',
    name:'The 2K Waterfront',polygons:[{outer,holes:[]}]
   }});
   Mappo.edit.apply(review.reviewId,review.effects.map(effect=>effect.id));
  });
  const edited=await snapshot();
  assert.equal(edited.history.undo,1);
  assert.equal(edited.water.length,clean.water.length+1);
  const restored=await cancelThenReplace(edited);
  assert.deepEqual(restored.water,clean.water);
  console.log('RS01_REOPEN',engine.name(),browser.version(),build.sha256,fixture,edited.water,restored.revision);
 }finally{await browser.close();}
}

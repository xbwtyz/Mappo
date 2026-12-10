// Detached read/one-edit diagnostic. Never earns cumulative RP-10 credit.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {rp10Fixture,rp10Pack,rp10Bytes,RP10_SLOTS} from './royal-palette-rp10-fixture.mjs';
import {nwPaletteInstall} from '../../src/native/engine/world-palette.js';
import {nwCreateEditorHost} from '../../src/native/engine/preview-host.js';
import {nwPackCityDefaults} from '../../src/native/preview-style-exchange.js';
import {nwReadMountedArchive} from './native-browser-helpers.mjs';
import {verifyNativePreview} from './native-playable.mjs';
export async function profileRp10(browser,engine,directory='artifacts/native-preview'){
 const manifest=await verifyNativePreview(directory),f=rp10Fixture('connected'),h=nwCreateEditorHost();h.open(rp10Bytes(f.document));const s=nwPackCityDefaults(nwPaletteInstall(null,[rp10Pack()],['a'],f.document.project),'a',RP10_SLOTS.map(slot=>({slot,recipeKey:slot}))).state;h.applyPalette(h.previewPalette(JSON.stringify(s),h.view()));
 const page=await browser.newPage({viewport:{width:1800,height:1100},offline:true}),get=id=>page.locator('#nw-'+id),r={kind:'RP10 detached timing',qualification:false,...manifest,engine,rows:[]};
 const measure=async(label,run)=>{const t=performance.now(),result=await run();r.rows.push({label,ms:performance.now()-t});console.log(label,r.rows.at(-1).ms);return result;};
 try{await page.goto(pathToFileURL(resolve(directory,'mappo-new-world.html')).href);await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native city generated');await get('open').setInputFiles({name:'profile.json',mimeType:'application/json',buffer:Buffer.from(h.save())});await page.waitForFunction(()=>document.getElementById('nw-status').textContent==='Native archive opened');
  await measure('publicSnapshot',()=>page.evaluate(()=>Mappo.world.getSnapshot()));
  await measure('publicArchive',()=>page.evaluate(()=>Mappo.world.exportArchive()));
  await measure('mountedSaveRead',()=>page.evaluate(nwReadMountedArchive));
  await measure('preparePalette',async()=>{await get('palette-open').click();await get('palette-scope').selectOption('city');await get('palette-slot').selectOption('ground.fill');await get('palette-opacity').fill('60');await get('palette-review').click();});
  await measure('reviewAcceptedSaveRead',()=>page.evaluate(nwReadMountedArchive));
  await measure('applyControl',()=>get('apply').click());
  await measure('postApplySaveRead',()=>page.evaluate(nwReadMountedArchive));
  await get('map').focus();await measure('keyboardUndo',()=>page.keyboard.press('Control+z'));await measure('keyboardRedo',()=>page.keyboard.press('Control+Shift+z'));
  await measure('buttonUndo',()=>get('undo').click());await measure('buttonRedo',()=>get('redo').click());
  assert.equal(await page.evaluate(()=>Mappo.world.getSnapshot().project.world.entities.filter(e=>e.kind==='building').length),2048);
  await writeFile(resolve(directory,'rp10-detached-profile-'+engine+'.json'),JSON.stringify(r,null,2)+'\n');return r;
 }finally{await page.close();}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){const engine=process.argv[2]??'chromium',types=await import('playwright'),browser=await types[engine].launch({headless:true});try{await profileRp10(browser,engine);}finally{await browser.close();}}

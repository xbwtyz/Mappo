// Retained journeys which deliberately switch fixtures must make that choice in the UI.
// Invalid input and clean sessions have no decision. Keep the caller’s outcome checks.
async function discardIfAsked(control){
 const dialog=control.page().locator('#nw-replace[open]');
 if(await dialog.count()){
  await dialog.getByRole('button',{name:'Discard and continue',exact:true}).click();
  if(await dialog.count())throw Error('The replacement dialog did not accept Discard');
 }
}
export async function openReplacingCity(picker,file){
 await picker.setInputFiles(file);
 await picker.page().waitForFunction(()=>!document.getElementById('nw-open').hasAttribute('aria-busy'));
 await discardIfAsked(picker);
}
export async function clickReplacingCity(button){
 await button.click();
 await discardIfAsked(button);
}

// RS-02 displays the active revision even while its checkpoint is queued.
// Pin the intended revision before polling. Each journey starts with empty
// storage and verifies both restored projects after the two confirmed writes.
export async function waitForSavedRevision(page,generation){
 const revision=await page.evaluate(()=>Mappo.world.getSnapshot().revision);
 await page.waitForFunction(({revision,generation})=>{
  const lines=document.getElementById('nw-recovery-status').textContent.split('\n');
  return lines.includes('Local checkpoint saved')&&
   lines.some(line=>line.endsWith(' · revision '+revision+' protected by generation '+generation));
 },{revision,generation});
}

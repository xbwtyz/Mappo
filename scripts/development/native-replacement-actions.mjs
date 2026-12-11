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

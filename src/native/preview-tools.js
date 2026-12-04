// Presentation-only tool state. Requests and consent remain with the public facade.
export function nwCreateWorkbenchTools(){
 let active='select';
 return Object.freeze({current:()=>active,choose(tool,busy=false){
  if(!['select','move','rotate','scale','road-create','road-shape','road-topology','groups','vertices','frontage','land','measure','protections','workspace'].includes(tool))throw Error('Unsupported workbench tool');
  if(busy&&tool!==active)return false;
  active=tool;return true;
 }});
}

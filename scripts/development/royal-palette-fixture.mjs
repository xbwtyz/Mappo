import {createHash} from 'node:crypto';
import {functionalAssetsFixture} from './royal-assets-fixture.mjs';
export async function paletteBrowserInput(){
 const document=await functionalAssetsFixture(),pack={format:'mappo-style-pack',formatVersion:1,requiredDomains:['mappo.palette/1','mappo.imagery/1','mappo.shared-imagery/1'],lineage:'1'.repeat(32),revision:1,name:'Palette foundation fixture',metadata:{author:'MappoStudio tests',description:'Original synthetic red pixel',license:'Test fixture'},recipes:[{key:'ground',name:'Ground',slot:'ground.fill',material:{kind:'image',resourceKey:'red',size:{x:2,y:2},offset:{x:0,y:0},rotationDegrees:0,anchor:'world'},opacity:1,edge:null},{key:'road',name:'Road',slot:'road.surface',material:{kind:'solid',color:'#888888ff'},opacity:1,edge:null}],resources:[{key:'red',imagery:{format:'rgba8',width:1,height:1,rgba:['/wAA/w==']}}]},state={format:'mappo-palette-state',formatVersion:1,requiredDomains:pack.requiredDomains,libraries:[{key:'example',pack}],city:[{slot:'ground.fill',libraryKey:'example',recipeKey:'ground'},{slot:'road.surface',libraryKey:'example',recipeKey:'road'}],regions:[],objects:[],paintLayers:[]};
 document.savedAt=document.createdAt;return {document,pack,state};
}
export async function paletteBrowserIdentity(){return {inputSha256:createHash('sha256').update(JSON.stringify(await paletteBrowserInput())).digest('hex')};}

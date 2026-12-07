// Operation Fireproof: test-only helpers. Never import the runtime API
// implementation as an expected contract, or loosen comparison tolerance.
export function nwExpectedApiInventory(manifest){
 if(manifest?.format!=='mappo-local-js-api'||manifest.manifestVersion!==1||!manifest.methods||!Array.isArray(manifest.capabilities))throw Error('Invalid public API contract');
 const methods=Object.keys(manifest.methods),capabilities=[...manifest.capabilities];
 if(!methods.length||!capabilities.length||new Set(capabilities).size!==capabilities.length||!methods.every(n=>/^(world|edit|events)\.[A-Za-z][A-Za-z0-9]*$/.test(n))||!capabilities.every(n=>typeof n==='string'&&n.length))throw Error('Invalid API inventory');
 return Object.freeze({methods:Object.freeze(methods),capabilities:Object.freeze(capabilities)});
}
export function nwExpectedEffectText(effects,{requireActor=false,legacyPrefix=false}={}){
 if(!Array.isArray(effects))throw Error('Missing expected effect inventory');
 return effects.map(e=>{
  if(!e||!['action','kind','id'].every(k=>typeof e[k]==='string'&&e[k].length)||Object.hasOwn(e,'actor')&&(typeof e.actor!=='string'||!e.actor.length)||requireActor&&!e.actor)throw Error('Invalid expected effect record');
  // Historical road/formation/playground display interpolates the actor
  // even when absent. Preserve its exact text until an authorized UI change.
  return (legacyPrefix?String(e.actor)+' ':e.actor?e.actor+' ':'')+e.action+' '+e.kind+' '+e.id;
 }).join('\n');
}
// Caller captures the actual saved camera after selection/layout changes,
// then the current canvas rectangle. Reinvoke after every tool or view change
// and before successive drags. Archive capture remains the existing mounted
// serialization probe, not an app test backdoor.
export async function nwCaptureCameraFrame(readArchive,readRect){
 const archive=await readArchive(),c=archive?.workspace?.view?.camera,r=await readRect();
 if(!c||![c.x,c.y,c.zoom].every(Number.isFinite)||c.zoom<=0||!r||![r.x,r.y,r.width,r.height].every(Number.isFinite)||r.width<=0||r.height<=0)throw Error('Invalid mounted camera frame');
 return Object.freeze({camera:Object.freeze({...c}),rect:Object.freeze({...r})});
}
export function nwFramePoint({camera:c,rect:r},point){
 if(!Number.isFinite(point?.x)||!Number.isFinite(point?.y))throw Error('Invalid world point');
 return {x:r.x+r.width/2+(point.x-c.x)*c.zoom,y:r.y+r.height/2-(point.y-c.y)*c.zoom};
}


// DC-5 exact deterministic served-road crossing fixture. Ordinary
// archive import validates the records; no runtime test-only bypass.
export function nwDc5Fixture(archive){
 const w=archive.project.world,a=w.allocation.namespaces[0],id=()=> 'e:'+a.namespace+':'+(++a.highWater),p=(x,y)=>({x,y,z:0});
 w.entities=[];w.relations=[];w.policies={...w.policies,rules:[],locks:[]};
 const add=(kind,geometry,payload,origin='authored')=>{const e={id:id(),kind,origin,geometry,payload};w.entities.push(e);return e.id;};
 const j=(x,y)=>add('junction',{kind:'point',position:p(x,y)},{});
 const road=(startId,endId)=>add('road',{kind:'path',interior:[]},{startId,endId,width:6,class:'ordinary',rights:'public'});
 const start=j(0,0),end=j(100,0),targetId=road(start,end);
 road(j(40,8),j(40,70));
 const buildingId=add('building',{kind:'localArea',polygons:[{outer:[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:0,y:4}],holes:[]}],transform:{x:70,y:35,z:0,rotation:0}},{functionalClass:'access-required',height:3,ports:[{key:'entry',point:{x:2,y:0},role:'entrance'}]});
 const pathId=add('accessPath',{kind:'freePath',points:[p(72,35),p(72,3)]},{width:1,rights:'public'},'generated');
 const relation=(kind,sourceId,targetId,payload)=>{const r={id:id(),kind,sourceId,targetId,payload};w.relations.push(r);return r.id;};
 relation('access-binding',buildingId,pathId,{slot:'pedestrian',entrance:{kind:'port',key:'entry'},providerPort:{kind:'endpoint',end:'start'},mode:'pedestrian'});
 const connectionId=relation('connection',pathId,targetId,{sourcePort:{kind:'endpoint',end:'end'},targetPort:{kind:'roadStation',distance:72,side:'left'},mode:'pedestrian'});
 return {targetId,start,buildingId,pathId,connectionId};
}

// Private harness witness:full snapshot equality stays exact while guards and
// replay comparisons avoid returning multi-megabyte projects over Playwright.
// No app host,validation receipt or mutable accepted record is exposed.
export function nwCreateSnapshotWitness(snapshot){
 const states=new Map(),encoder=new TextEncoder();let failure=null;
 function equal(a,b){
  if(Object.is(a,b))return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b)||Object.getPrototypeOf(a)!==Object.getPrototypeOf(b))return false;
  if(![Object.prototype,Array.prototype,null].includes(Object.getPrototypeOf(a)))return false;
  const ak=Reflect.ownKeys(a),bk=Reflect.ownKeys(b);if(ak.length!==bk.length)return false;
  for(const k of ak)if(!Object.hasOwn(b,k)||!equal(a[k],b[k]))return false;return true;
 }
 function run(label,full,projectOnly,allocationLabel,remember){
  const start=performance.now(),copyStart=performance.now(),actual=snapshot(),snapshotMs=performance.now()-copyStart;
  let compareMs=0;
  if(!remember){
   if(!states.has(label)||allocationLabel!==null&&!states.has(allocationLabel))throw Error('Unknown snapshot witness state');
   const prior=states.get(label);let expected=projectOnly?prior.project:prior;
   if(allocationLabel!==null)expected={...expected,world:{...expected.world,allocation:states.get(allocationLabel).project.world.allocation}};
   const value=projectOnly?actual.project:actual,t=performance.now(),exact=equal(value,expected);compareMs=performance.now()-t;
   if(!exact){failure={label,projectOnly,allocationLabel,expected,actual:value};throw Error('Exact browser snapshot differs: '+label);}
  }else states.set(label,actual);
  const bytesStart=performance.now(),snapshotBytes=encoder.encode(JSON.stringify(actual)).byteLength,byteCountMs=performance.now()-bytesStart;
  return {revision:actual.revision,exact:true,...(full?{snapshot:actual}:{}),metrics:{snapshotMs,compareMs,byteCountMs,snapshotBytes,full,browserMs:performance.now()-start}};
 }
 return {capture:(label,full=false)=>run(label,full,false,null,true),unchanged:label=>run(label,false,false,null,false),project:(label,allocationLabel=null)=>run(label,false,true,allocationLabel,false),failure:()=>failure};
}
export async function nwInstallSnapshotWitness(page){
 await page.evaluate(source=>{window.__nwSnapshotWitness=Function('return ('+source+')')()(()=>window.Mappo.world.getSnapshot());},nwCreateSnapshotWitness.toString());
 const rows=[];
 const call=async(kind,label,full=false,allocationLabel=null)=>{
  const start=performance.now(),result=await page.evaluate(({kind,label,full,allocationLabel})=>{
   const w=window.__nwSnapshotWitness;return kind==='capture'?w.capture(label,full):kind==='unchanged'?w.unchanged(label):w.project(label,allocationLabel);
  },{kind,label,full,allocationLabel});
  rows.push({kind,label,hostMs:performance.now()-start,...result.metrics});return full?result.snapshot:result;
 };
 return {capture:(label,full=false)=>call('capture',label,full),unchanged:label=>call('unchanged',label),project:(label,allocationLabel=null)=>call('project',label,false,allocationLabel),rows};
}

// Read live editor workspace through its real Save serialization. Only the
// download transport is intercepted; hooks are always restored.
export async function nwReadMountedArchive({beforeSave=null,cameraOnly=false}={}){
   const browserStart=performance.now();
   const create=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
   let blob=null,filename=null,anchorUrl=null,createdUrl=null;
   try{
    URL.createObjectURL=function(value){if(blob)throw Error('multiple camera archive blobs');blob=value;createdUrl=create.call(URL,value);return createdUrl;};
    HTMLAnchorElement.prototype.click=function(){if(this.href!==createdUrl)throw Error('unexpected camera download anchor');filename=this.download;anchorUrl=this.href;};
    if(beforeSave)document.getElementById(beforeSave).click();
    document.getElementById('nw-save').click();
   }finally{URL.createObjectURL=create;HTMLAnchorElement.prototype.click=click;}
   const status=document.getElementById('nw-status').textContent;
   if(!(blob instanceof Blob)||filename!=='new-world.mappo.json'||anchorUrl!==createdUrl||status!=='Native download prepared')throw Error('Camera archive serialization failed: '+status);
   const archive=JSON.parse(await blob.text());
   if(!cameraOnly)return archive;
   return {workspace:{view:{camera:archive.workspace?.view?.camera}},harness:{browserMs:performance.now()-browserStart,archiveBytes:blob.size}};
  }

import {nwEmptyProject} from '../../src/native/engine/world-structure.js';

// Two independent public roads. Keep the allocation order stable for ID checks.
export function rs06City(){
 const ns='b'.repeat(32),project=nwEmptyProject('a'.repeat(32),ns,'Geometry');
 const add=(kind,geometry,payload)=>{
  const id='e:'+ns+':'+(++project.world.allocation.namespaces[0].highWater);
  project.world.entities.push({id,kind,origin:'authored',geometry,payload});
  return id;
 };
 for(const y of [0,10]){
  const junction=x=>add('junction',{kind:'point',position:{x,y,z:0}},{});
  add('road',{kind:'path',interior:[]},{
   startId:junction(0),endId:junction(100),width:4,class:'ordinary',rights:'public'
  });
 }
 const time='2026-12-07T00:00:00.000Z';
 return {format:'mappo-project',formatVersion:1,documentId:'d:'+'c'.repeat(32),
  appVersion:'0.4.0-dev',createdAt:time,savedAt:time,project};
}
